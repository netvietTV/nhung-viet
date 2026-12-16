// Danh mục + sản phẩm (công khai). Site Nhung Việt không bán online: không giỏ hàng, Flash Sale, voucher hay
// đánh giá. Giá = 0 nghĩa là "Liên hệ báo giá" (chưa công bố giá).

import { json, bad, cleanText, clampInt, cacheGet, cacheSet } from '../lib/http.js';

const SORTS = {
  featured: 'p.sort_index ASC, p.created_at ASC',
  newest: 'p.created_at DESC, p.sort_index ASC',
  // Giá 0 = "liên hệ báo giá" → luôn xếp cuối.
  'price-asc': '(p.price <= 0) ASC, p.price ASC, p.sort_index ASC',
  'price-desc': '(p.price <= 0) ASC, p.price DESC, p.sort_index ASC',
};

export const PRODUCT_COLUMNS = 'SELECT p.* FROM products p';

export function mapProduct(row) {
  let images = [];
  try { images = JSON.parse(row.images || '[]'); } catch (_) { images = []; }
  if (!Array.isArray(images) || images.length === 0) images = row.thumb ? [row.thumb] : [];
  const price = Number(row.price) || 0;
  const old = Number(row.price_old) || 0;
  return {
    id: row.id,
    slug: row.slug || row.id,
    name: row.name,
    categorySlug: row.category_slug,
    brand: row.brand || 'Nhung Việt',
    price,
    priceOld: old || null,
    finalPrice: price,
    /** true = chưa công bố giá → hiện "Liên hệ báo giá". */
    contactPrice: price <= 0,
    discountPercent: price > 0 && old > price ? Math.round(((old - price) / old) * 100) : 0,
    thumb: row.thumb,
    images,
    badge: row.badge || '',
    short: row.short || '',
    description: row.description || '',
    /** Thông số: mỗi dòng "Tên: Giá trị" (admin nhập) → bảng ở trang sản phẩm. */
    specs: row.specs || '',
    stock: Number(row.stock) || 0,
    active: Number(row.active) !== 0,
    sortIndex: Number(row.sort_index) || 0,
  };
}

export async function loadCategories(env) {
  const cached = await cacheGet(env, 'cache:categories');
  if (Array.isArray(cached) && cached.length) return cached;
  const { results } = await env.DB.prepare('SELECT slug, name, icon, tint FROM categories ORDER BY sort_order ASC').all();
  const list = results || [];
  if (list.length) await cacheSet(env, 'cache:categories', list, 600);
  return list;
}

export function mapBanner(b) {
  return {
    id: b.id, placement: b.placement, eyebrow: b.eyebrow || '', title: b.title, sub: b.sub || '',
    image: b.image || '', tone: b.tone || 'red', icon: b.icon || '',
    cta: [
      b.cta1_label && b.cta1_href ? { label: b.cta1_label, href: b.cta1_href } : null,
      b.cta2_label && b.cta2_href ? { label: b.cta2_label, href: b.cta2_href } : null,
    ].filter(Boolean),
  };
}

async function handleHome(env) {
  const cached = await cacheGet(env, 'cache:home');
  if (cached && cached.categories && cached.banners) return json(cached);

  const now = Math.floor(Date.now() / 1000);
  const [categories, bannerRes, featuredRes] = await Promise.all([
    loadCategories(env),
    env.DB.prepare(
      `SELECT * FROM banners WHERE active = 1
         AND (starts_at IS NULL OR starts_at <= ?) AND (ends_at IS NULL OR ends_at >= ?)
       ORDER BY placement, sort_order ASC, created_at ASC`,
    ).bind(now, now).all(),
    env.DB.prepare(PRODUCT_COLUMNS + ' WHERE p.active = 1 ORDER BY ' + SORTS.featured + ' LIMIT 12').all(),
  ]);
  const banners = (bannerRes.results || []).map(mapBanner);
  const payload = {
    categories,
    banners: {
      hero: banners.filter((b) => b.placement === 'hero'),
      side: banners.filter((b) => b.placement === 'side').slice(0, 2),
    },
    products: (featuredRes.results || []).map(mapProduct),
  };
  await cacheSet(env, 'cache:home', payload, 60);
  return json(payload);
}

// Bảng bỏ dấu tiếng Việt (chữ thường) — dùng chung cho SQL translate() và cho từ khóa khách gõ.
export const VI_FROM = 'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ';
export const VI_TO = 'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd';
export function foldVi(text) {
  let out = '';
  for (const ch of String(text).toLowerCase().normalize('NFC')) {
    const at = VI_FROM.indexOf(ch);
    out += at >= 0 ? VI_TO[at] : ch;
  }
  return out.replace(/[%_\\]/g, '');
}

async function handleList(env, url) {
  const params = url.searchParams;
  const page = clampInt(params.get('page'), 1, 500, 1);
  const pageSize = clampInt(params.get('pageSize'), 1, 40, 12);
  const category = cleanText(params.get('category'), 60);
  const q = cleanText(params.get('q'), 80);
  const sortKey = SORTS[cleanText(params.get('sort'), 20)] ? cleanText(params.get('sort'), 20) : 'featured';

  const where = ['p.active = 1'];
  const binds = [];
  if (category && category !== 'all') { where.push('p.category_slug = ?'); binds.push(category); }
  if (q) {
    // Tìm không phân biệt dấu: "mat ong" khớp "Mật ong" (bỏ dấu cả hai phía bằng translate()).
    const fold = (col) => `translate(lower(${col}), ?, ?)`;
    where.push('(' + fold('p.name') + ' LIKE ? OR ' + fold("COALESCE(p.short, '')") + ' LIKE ?)');
    const pattern = '%' + foldVi(q) + '%';
    binds.push(VI_FROM, VI_TO, pattern, VI_FROM, VI_TO, pattern);
  }

  const whereSql = where.join(' AND ');
  const offset = (page - 1) * pageSize;
  const [rows, totalRow] = await Promise.all([
    env.DB.prepare(`${PRODUCT_COLUMNS} WHERE ${whereSql} ORDER BY ${SORTS[sortKey]} LIMIT ? OFFSET ?`).bind(...binds, pageSize, offset).all(),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM products p WHERE ${whereSql}`).bind(...binds).first(),
  ]);
  const total = Number((totalRow && totalRow.n) || 0);
  return json({
    items: (rows.results || []).map(mapProduct),
    page,
    pageSize,
    total,
    hasMore: offset + (rows.results || []).length < total,
    sort: sortKey,
  });
}

async function handleDetail(env, id) {
  const row = await env.DB.prepare(PRODUCT_COLUMNS + ' WHERE (p.id = ? OR p.slug = ?) AND p.active = 1').bind(id, id).first();
  if (!row) return bad('Sản phẩm không tồn tại hoặc đã ngừng kinh doanh', 404);
  const related = await env.DB.prepare(
    PRODUCT_COLUMNS + ' WHERE p.active = 1 AND p.id <> ? ORDER BY (p.category_slug = ?) DESC, ' + SORTS.featured + ' LIMIT 6',
  ).bind(row.id, row.category_slug).all();
  return json({ product: mapProduct(row), related: (related.results || []).map(mapProduct) });
}

export async function handle(request, env, segments, url) {
  if (request.method !== 'GET') return null;
  if (segments[0] === 'categories') {
    // Kèm số sản phẩm đang bán của từng danh mục để menu ẩn danh mục trống. Không cache phần đếm.
    const [list, countRes] = await Promise.all([
      loadCategories(env),
      env.DB.prepare('SELECT category_slug AS slug, COUNT(*) AS n FROM products WHERE active = 1 GROUP BY category_slug').all(),
    ]);
    const counts = new Map((countRes.results || []).map((r) => [r.slug, Number(r.n) || 0]));
    return json({ categories: list.map((c) => ({ ...c, productCount: counts.get(c.slug) || 0 })) });
  }
  if (segments[0] === 'home') return handleHome(env);
  if (segments[0] === 'products') {
    if (!segments[1]) return handleList(env, url);
    if (segments[1] && !segments[2]) return handleDetail(env, segments[1]);
  }
  return null;
}
