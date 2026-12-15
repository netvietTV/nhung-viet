// SEO phía server: robots.txt, sitemap.xml và HTML dựng sẵn (title, meta, JSON-LD, nội dung chữ) cho các
// trang công khai — Google đọc được ngay khi chưa chạy JavaScript. Giao diện React thay phần <!--ssr-->
// khi tải xong. Các đường dẫn ở đây phải có rewrite tương ứng trong vercel.json.

import { escapeHtml, textOf, truncate } from './lib/html.js';
import { PRODUCT_COLUMNS, mapProduct } from './routes/catalog.js';
import { getPublicPost, listPublicPosts, loadPostCategories, PUBLIC_POST } from './routes/posts.js';
import { BRAND_SEO } from './lib/brand-seo.js';
import { BRAND_DATA } from '../src/lib/brand-data.js';

const DEFAULT_IMAGE = '/images/nv/banner-nhung-nai.jpg';
const SUFFIX = ' | Nhung Việt';

/** Trang nội dung cố định (chữ lấy từ bộ slide TAMNONG_Showcase_2026). */
const STATIC_PAGES = {
  '/gioi-thieu': {
    title: 'Giới thiệu Công ty Cổ phần Tam Nông – Nhung Việt',
    description: 'Gần 20 năm cung ứng và phát triển sản vật địa phương. Trang trại nai 200 ha tại cao nguyên Đắk Lắk, nuôi bán hoang dã. Thương hiệu Nhung Việt.',
    image: '/images/nv/trang-trai-dong-co.jpg',
    body: [
      'Công ty Cổ phần Tam Nông có gần 20 năm hoạt động trong lĩnh vực cung ứng và phát triển sản vật địa phương.',
      'Các mặt hàng thực phẩm mang hương vị Việt của công ty hiện diện tại nhiều hệ thống siêu thị và kênh bán lẻ trên toàn quốc.',
      'Trang trại rộng 200 ha tại vùng cao nguyên Đắk Lắk, phương pháp nuôi bán hoang dã.',
      'Nhung Việt là dòng sản phẩm được Tam Nông ấp ủ và phát triển qua nhiều năm.',
    ],
  },
  '/quy-trinh-san-xuat': {
    title: 'Quy trình sản xuất 13 công đoạn',
    description: 'Quy trình sản xuất Nhung nai Mật ong Đông trùng hạ thảo: nguyên liệu, cắt lát, chế biến, chiết rót mật ong, thanh trùng, chiếu xạ, bảo ôn 15 ngày, đóng gói, thành phẩm.',
    body: [
      'Nguyên liệu → Lựa chọn, cắt lát → Chế biến sơ bộ bằng cơ học → Chế biến bằng nhiệt → Định lượng vào bao bì → Chiết rót mật ong → Thanh trùng → Chiếu xạ → Làm nguội, hạ áp suất → Bảo ôn 15 ngày → Đóng date → Đóng gói → Thành phẩm.',
    ],
  },
  '/ho-so-san-pham': {
    title: 'Hồ sơ sản phẩm',
    description: 'Giấy chứng nhận HACCP, kết quả thử nghiệm VietLabs và bản tự công bố sản phẩm Nhung nai Mật ong Đông trùng hạ thảo.',
    body: ['Giấy chứng nhận đăng ký doanh nghiệp, HACCP CODEX 2023; kết quả thử nghiệm VietLabs; bản tự công bố sản phẩm ngày 25/09/2026.'],
  },
  '/koc': {
    title: 'KOC & Cộng tác viên Nhung Việt',
    description: 'Đăng ký miễn phí làm KOC, cộng tác viên Nhung Việt: chia sẻ Nhung nai Mật ong Đông trùng hạ thảo và nhận hoa hồng trên mỗi đơn hàng.',
    body: ['Giới thiệu Nhung nai Mật ong Đông trùng hạ thảo tới cộng đồng của bạn và nhận hoa hồng trên mỗi đơn hàng thành công. Đăng ký miễn phí, không cần vốn, không cần ôm hàng.'],
  },
  '/yeu-cau-bao-gia': {
    title: 'Yêu cầu báo giá, quà tặng doanh nghiệp',
    description: 'Gửi yêu cầu báo giá Nhung nai Mật ong Đông trùng hạ thảo hộp 3, 6, 10 lọ và đặt quà tặng doanh nghiệp số lượng lớn.',
    body: ['Để lại thông tin, Nhung Việt sẽ gửi báo giá theo số lượng và tư vấn hộp quà phù hợp.'],
  },
  '/lien-he': {
    title: 'Liên hệ',
    description: 'Liên hệ Công ty Cổ phần Tam Nông – Nhung Việt: ' + BRAND_DATA.address + '. Hotline ' + BRAND_DATA.hotline + '.',
    body: [
      BRAND_DATA.officeLabel + ': ' + BRAND_DATA.address + '.',
      BRAND_DATA.companyLabel + ': ' + BRAND_DATA.companyAddress + '.',
      'Hotline: ' + BRAND_DATA.hotline + ' · Điện thoại: ' + BRAND_DATA.phones + ' · Email: ' + BRAND_DATA.email,
    ],
  },
  '/chinh-sach-bao-mat': {
    title: 'Chính sách bảo mật',
    description: 'Cách Nhung Việt thu thập và sử dụng thông tin khách hàng gửi qua website.',
    body: ['Thông tin khách gửi qua form chỉ dùng để liên hệ tư vấn, báo giá; không chia sẻ cho bên thứ ba vì mục đích quảng cáo.'],
  },
};

const HTML_ROUTES = [/^\/san-pham\/?$/, /^\/san-pham\/[^/]+$/, /^\/danh-muc\/[^/]+$/, /^\/tin-tuc\/?$/, /^\/tin-tuc\/.+/, ...Object.keys(STATIC_PAGES).map((p) => new RegExp('^' + p + '/?$'))];

export function isSeoPath(pathname) {
  return pathname === '/robots.txt' || pathname === '/sitemap.xml' || HTML_ROUTES.some((re) => re.test(pathname));
}

const nowSeconds = () => Math.floor(Date.now() / 1000);

// ------------------------------------------------------------------ template index.html
let templateCache = null;
let templateMtime = 0;

async function loadTemplate(url) {
  try {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const candidate = path.join(process.cwd(), 'dist', 'index.html');
    if (fs.existsSync(candidate)) {
      const mtime = fs.statSync(candidate).mtimeMs;
      if (!templateCache || mtime !== templateMtime) {
        templateCache = fs.readFileSync(candidate, 'utf8');
        templateMtime = mtime;
      }
      return templateCache;
    }
  } catch (_) { /* không có fs → lấy qua HTTP */ }
  if (templateCache) return templateCache;
  const response = await fetch(new URL('/index.html', url), { headers: { 'x-nv-ssr': '1' } });
  if (!response.ok) throw new Error('Không tải được index.html (' + response.status + ')');
  templateCache = await response.text();
  return templateCache;
}

function jsonLd(data) {
  return '<script type="application/ld+json">' + JSON.stringify(data).replace(/</g, '\\u003c') + '</script>';
}

function absolute(origin, src) {
  if (!src) return '';
  if (/^https?:\/\//i.test(src)) return src;
  return origin + (src.startsWith('/') ? '' : '/') + src;
}

function render(template, { title, description, canonical, image, type = 'website', robots, extraHead = '', body = '' }) {
  const head = [
    '<title>' + escapeHtml(title) + '</title>',
    '<meta name="description" content="' + escapeHtml(description) + '" />',
    canonical ? '<link rel="canonical" href="' + escapeHtml(canonical) + '" />' : '',
    robots ? '<meta name="robots" content="' + robots + '" />' : '',
    '<meta property="og:type" content="' + type + '" />',
    '<meta property="og:title" content="' + escapeHtml(title) + '" />',
    '<meta property="og:description" content="' + escapeHtml(description) + '" />',
    canonical ? '<meta property="og:url" content="' + escapeHtml(canonical) + '" />' : '',
    image ? '<meta property="og:image" content="' + escapeHtml(image) + '" />' : '',
    '<meta name="twitter:card" content="' + (image ? 'summary_large_image' : 'summary') + '" />',
    extraHead,
  ].filter(Boolean).join('\n  ');
  return template
    .replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, '<!--seo-->\n  ' + head + '\n  <!--/seo-->')
    .replace(/<!--ssr-->[\s\S]*?<!--\/ssr-->/, '<!--ssr--><div style="max-width:1100px;margin:0 auto;padding:24px 16px">' + body + '</div><!--/ssr-->');
}

function htmlResponse(html, status = 200, maxAge = 300) {
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': status === 200 ? 'public, max-age=0, s-maxage=' + maxAge + ', stale-while-revalidate=86400' : 'no-store',
    },
  });
}

function breadcrumb(origin, items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, item: origin + item.path })),
  };
}

function crumbsHtml(items) {
  return '<nav aria-label="Breadcrumb">' + items
    .map((item, index) => (index < items.length - 1 ? '<a href="' + escapeHtml(item.path) + '">' + escapeHtml(item.name) + '</a> / ' : '<span>' + escapeHtml(item.name) + '</span>'))
    .join('') + '</nav>';
}

const dateVi = (seconds) => {
  const d = new Date(Number(seconds) * 1000 + 7 * 3600 * 1000);
  return String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear();
};
const iso = (seconds) => new Date(Number(seconds) * 1000).toISOString();

function organizationLd(origin) {
  const B = BRAND_DATA;
  const phone = '+84' + B.hotline.replace(/\s/g, '').replace(/^0/, '');
  const postal = (street) => ({ '@type': 'PostalAddress', streetAddress: street, addressLocality: 'Thành phố Hồ Chí Minh', addressCountry: 'VN' });
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': origin + '/#organization',
    name: B.name,
    legalName: B.companyName,
    url: origin + '/',
    logo: origin + '/icon-512.png',
    image: origin + DEFAULT_IMAGE,
    slogan: B.slogan,
    telephone: phone,
    email: B.email,
    taxID: B.taxId,
    address: postal(B.address.replace(/, Thành phố Hồ Chí Minh$/, '')),
    sameAs: [B.facebook],
    contactPoint: [{ '@type': 'ContactPoint', telephone: phone, contactType: 'customer service', areaServed: 'VN', availableLanguage: 'Vietnamese' }],
  };
}

// ------------------------------------------------------------------ robots & sitemap
function robots(origin) {
  return new Response(
    ['User-agent: *', 'Allow: /', 'Allow: /api/media/', 'Disallow: /api/', 'Disallow: /admin', 'Disallow: /tim-kiem', 'Disallow: /gio-hang', 'Disallow: /thanh-toan', 'Disallow: /don-hang', 'Disallow: /tra-cuu-don-hang', 'Disallow: /dang-nhap', 'Disallow: /dang-ky', 'Disallow: /tai-khoan', '', 'Sitemap: ' + origin + '/sitemap.xml', ''].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } },
  );
}

async function sitemap(env, origin) {
  const now = nowSeconds();
  let partial = false;
  const query = async (sql, ...binds) => {
    try {
      const stmt = env.DB.prepare(sql);
      return await (binds.length ? stmt.bind(...binds) : stmt).all();
    } catch (error) {
      partial = true;
      console.error('[seo] sitemap: ' + String((error && error.message) || error));
      return { results: [] };
    }
  };
  const [products, categories, posts, postCats] = await Promise.all([
    query('SELECT id, name, thumb FROM products WHERE active = 1 ORDER BY sort_index ASC'),
    query('SELECT slug FROM categories ORDER BY sort_order ASC'),
    query(`SELECT slug, title, cover, updated_at FROM posts WHERE ${PUBLIC_POST} ORDER BY publish_at DESC`, now),
    query(`SELECT DISTINCT category FROM posts WHERE ${PUBLIC_POST} AND category IS NOT NULL`, now),
  ]);
  const entries = [];
  const add = (path, { lastmod, priority, changefreq, image, imageTitle } = {}) => {
    entries.push(
      '  <url>\n    <loc>' + escapeHtml(origin + path) + '</loc>' +
        (lastmod ? '\n    <lastmod>' + iso(lastmod) + '</lastmod>' : '') +
        (changefreq ? '\n    <changefreq>' + changefreq + '</changefreq>' : '') +
        (priority ? '\n    <priority>' + priority + '</priority>' : '') +
        (image ? '\n    <image:image><image:loc>' + escapeHtml(absolute(origin, image)) + '</image:loc>' + (imageTitle ? '<image:title>' + escapeHtml(imageTitle) + '</image:title>' : '') + '</image:image>' : '') +
        '\n  </url>',
    );
  };
  const postRows = posts.results || [];
  add('/', { priority: '1.0', changefreq: 'weekly' });
  add('/san-pham', { priority: '0.9', changefreq: 'weekly' });
  for (const p of products.results || []) add('/san-pham/' + encodeURIComponent(p.id), { priority: '0.9', changefreq: 'weekly', image: p.thumb, imageTitle: p.name });
  for (const c of categories.results || []) add('/danh-muc/' + c.slug, { priority: '0.7', changefreq: 'weekly' });
  for (const path of Object.keys(STATIC_PAGES)) add(path, { priority: path === '/chinh-sach-bao-mat' ? '0.3' : '0.6', changefreq: 'monthly' });
  add('/tin-tuc', { priority: '0.7', changefreq: 'weekly', lastmod: postRows[0] ? postRows[0].updated_at : undefined });
  for (const p of postRows) add('/tin-tuc/' + p.slug, { priority: '0.6', changefreq: 'monthly', lastmod: p.updated_at, image: p.cover, imageTitle: p.title });
  for (const c of postCats.results || []) add('/tin-tuc/chuyen-muc/' + c.category, { priority: '0.4', changefreq: 'weekly' });

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
    entries.join('\n') + '\n</urlset>\n';
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=' + (partial ? 60 : 600) + ', stale-while-revalidate=86400' },
  });
}

// ------------------------------------------------------------------ trang HTML
function postCardHtml(post) {
  return '<article><h2><a href="/tin-tuc/' + escapeHtml(post.slug) + '">' + escapeHtml(post.title) + '</a></h2>' +
    (post.publishedAt ? '<p><time datetime="' + iso(post.publishedAt) + '">' + dateVi(post.publishedAt) + '</time></p>' : '') +
    '<p>' + escapeHtml(post.excerpt) + '</p></article>';
}

async function blogListPage(env, url, origin, template, { category, tag }) {
  const page = Math.max(1, Math.min(500, Number(url.searchParams.get('page')) || 1));
  const categories = await loadPostCategories(env);
  let heading = 'Tin tức & kiến thức';
  let intro = 'Kiến thức về nhung nai, mật ong, đông trùng hạ thảo và hoạt động của Tam Nông – Nhung Việt.';
  let path = '/tin-tuc';
  const crumbs = [{ name: 'Trang chủ', path: '/' }, { name: 'Tin tức', path: '/tin-tuc' }];
  if (category) {
    const found = categories.find((c) => c.slug === category);
    if (!found) return null;
    heading = found.name;
    intro = found.description || 'Bài viết chuyên mục ' + found.name + ' — Nhung Việt.';
    path = '/tin-tuc/chuyen-muc/' + category;
    crumbs.push({ name: found.name, path });
  } else if (tag) {
    heading = 'Chủ đề: ' + tag;
    intro = 'Các bài viết về "' + tag + '" từ Nhung Việt.';
    path = '/tin-tuc/the/' + encodeURIComponent(tag);
    crumbs.push({ name: '#' + tag, path });
  }
  const list = await listPublicPosts(env, { page, pageSize: 9, category, tag });
  const canonical = origin + path + (page > 1 ? '?page=' + page : '');
  const body =
    crumbsHtml(crumbs) + '<h1>' + escapeHtml(heading) + '</h1><p>' + escapeHtml(intro) + '</p>' +
    (list.posts.length ? list.posts.map(postCardHtml).join('') : '<p>Chưa có bài viết.</p>') +
    (list.hasMore ? '<p><a href="' + escapeHtml(path + '?page=' + (page + 1)) + '">Trang sau</a></p>' : '');
  return htmlResponse(render(template, {
    title: heading + (page > 1 ? ' — Trang ' + page : '') + SUFFIX, description: intro, canonical, image: absolute(origin, DEFAULT_IMAGE),
    robots: tag || !list.posts.length ? 'noindex, follow' : '',
    extraHead: jsonLd(breadcrumb(origin, crumbs)), body,
  }));
}

async function blogPostPage(env, origin, template, slug) {
  const result = await getPublicPost(env, slug);
  if (!result) return null;
  const { post, related } = result;
  const canonical = origin + '/tin-tuc/' + post.slug;
  const title = (post.metaTitle || post.title) + (post.metaTitle ? '' : SUFFIX);
  const description = post.metaDescription || truncate(post.excerpt, 160);
  const image = absolute(origin, post.ogImage || post.cover) || absolute(origin, DEFAULT_IMAGE);
  const crumbs = [{ name: 'Trang chủ', path: '/' }, { name: 'Tin tức', path: '/tin-tuc' }];
  if (post.category) crumbs.push({ name: post.categoryName || post.category, path: '/tin-tuc/chuyen-muc/' + post.category });
  crumbs.push({ name: post.title, path: '/tin-tuc/' + post.slug });
  const article = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title.slice(0, 110),
    description,
    image: [image],
    datePublished: post.publishedAt ? iso(post.publishedAt) : undefined,
    dateModified: post.updatedAt ? iso(post.updatedAt) : undefined,
    author: { '@type': 'Organization', name: post.authorName || BRAND_SEO.name, url: origin },
    publisher: { '@type': 'Organization', name: BRAND_SEO.name, logo: { '@type': 'ImageObject', url: origin + '/icon-512.png' } },
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    wordCount: textOf(post.body).split(' ').filter(Boolean).length,
    inLanguage: 'vi-VN',
  };
  const body =
    crumbsHtml(crumbs) + '<article><h1>' + escapeHtml(post.title) + '</h1>' +
    (post.cover ? '<img src="' + escapeHtml(post.cover) + '" alt="' + escapeHtml(post.coverAlt) + '" style="max-width:100%" />' : '') +
    '<div>' + post.body + '</div></article>' +
    (related.length ? '<aside><h2>Bài viết liên quan</h2>' + related.map(postCardHtml).join('') + '</aside>' : '');
  return htmlResponse(render(template, {
    title, description, canonical, image, type: 'article',
    extraHead: [jsonLd(article), jsonLd(breadcrumb(origin, crumbs))].join('\n  '), body,
  }));
}

async function productPage(env, origin, template, id) {
  const row = await env.DB.prepare(PRODUCT_COLUMNS + ' WHERE (p.id = ? OR p.slug = ?) AND p.active = 1').bind(id, id).first();
  if (!row) return null;
  const product = mapProduct(row);
  const category = await env.DB.prepare('SELECT slug, name FROM categories WHERE slug = ?').bind(product.categorySlug).first();
  const canonical = origin + '/san-pham/' + encodeURIComponent(product.id);
  const hasPrice = product.finalPrice > 0;
  const description = truncate((product.short || textOf(product.description) || product.name) + (hasPrice ? '' : ' Liên hệ để nhận báo giá.'), 160);
  const images = (product.images.length ? product.images : [product.thumb]).filter(Boolean).map((src) => absolute(origin, src));
  const crumbs = [{ name: 'Trang chủ', path: '/' }, { name: 'Sản phẩm', path: '/san-pham' }];
  if (category) crumbs.push({ name: category.name, path: '/danh-muc/' + category.slug });
  crumbs.push({ name: product.name, path: '/san-pham/' + encodeURIComponent(product.id) });
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: images,
    description: truncate(textOf(product.description) || product.short || product.name, 5000),
    sku: product.id,
    brand: { '@type': 'Brand', name: product.brand || BRAND_SEO.name },
    category: category ? category.name : undefined,
    // Chưa công bố giá → không khai báo Offer (Google yêu cầu giá thật trong Offer).
    offers: hasPrice
      ? { '@type': 'Offer', url: canonical, priceCurrency: 'VND', price: String(product.finalPrice), availability: 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition' }
      : undefined,
  };
  const body =
    crumbsHtml(crumbs) + '<h1>' + escapeHtml(product.name) + '</h1>' +
    '<p><strong>' + (hasPrice ? product.finalPrice.toLocaleString('vi-VN') + '₫' : 'Liên hệ báo giá') + '</strong></p>' +
    (product.thumb ? '<img src="' + escapeHtml(product.thumb) + '" alt="' + escapeHtml(product.name) + '" style="max-width:360px" />' : '') +
    '<p>' + escapeHtml(product.short) + '</p><div style="white-space:pre-line">' + escapeHtml(textOf(product.description)) + '</div>';
  return htmlResponse(render(template, {
    title: product.name + SUFFIX, description, canonical, image: images[0], type: 'product',
    extraHead: [jsonLd(data), jsonLd(breadcrumb(origin, crumbs))].join('\n  '), body,
  }));
}

async function catalogPage(env, origin, template, slug) {
  let category = null;
  if (slug) {
    category = await env.DB.prepare('SELECT slug, name FROM categories WHERE slug = ?').bind(slug).first();
    if (!category) return null;
  }
  const sql = PRODUCT_COLUMNS + ' WHERE p.active = 1' + (slug ? ' AND p.category_slug = ?' : '') + ' ORDER BY p.sort_index ASC LIMIT 40';
  const { results } = await (slug ? env.DB.prepare(sql).bind(slug) : env.DB.prepare(sql)).all();
  const products = (results || []).map(mapProduct);
  const name = category ? category.name : 'Sản phẩm Nhung Việt';
  const path = category ? '/danh-muc/' + slug : '/san-pham';
  const canonical = origin + path;
  const crumbs = [{ name: 'Trang chủ', path: '/' }, { name: 'Sản phẩm', path: '/san-pham' }];
  if (category) crumbs.push({ name: category.name, path });
  const description = truncate(name + (products.length ? ': ' + products.slice(0, 4).map((p) => p.name).join(', ') : '') + '. Sản phẩm của Công ty Cổ phần Tam Nông.', 160);
  const body =
    crumbsHtml(crumbs) + '<h1>' + escapeHtml(name) + '</h1>' +
    (products.length
      ? '<ul>' + products.map((p) => '<li><a href="/san-pham/' + encodeURIComponent(p.id) + '">' + escapeHtml(p.name) + '</a></li>').join('') + '</ul>'
      : '<p>Danh mục đang cập nhật sản phẩm.</p>');
  return htmlResponse(render(template, {
    title: name + SUFFIX, description, canonical,
    image: products[0] ? absolute(origin, products[0].thumb) : absolute(origin, DEFAULT_IMAGE),
    robots: products.length ? '' : 'noindex, follow',
    extraHead: [
      jsonLd(breadcrumb(origin, crumbs)),
      jsonLd({
        '@context': 'https://schema.org', '@type': 'CollectionPage', name, url: canonical,
        mainEntity: { '@type': 'ItemList', itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: origin + '/san-pham/' + encodeURIComponent(p.id), name: p.name })) },
      }),
    ].join('\n  '),
    body,
  }));
}

function staticPage(origin, template, path) {
  const page = STATIC_PAGES[path];
  const crumbs = [{ name: 'Trang chủ', path: '/' }, { name: page.title, path }];
  const body = crumbsHtml(crumbs) + '<h1>' + escapeHtml(page.title) + '</h1>' + page.body.map((p) => '<p>' + escapeHtml(p) + '</p>').join('');
  const ld = [jsonLd(breadcrumb(origin, crumbs))];
  if (path === '/gioi-thieu' || path === '/lien-he') ld.push(jsonLd(organizationLd(origin)));
  return htmlResponse(render(template, {
    title: page.title + SUFFIX, description: page.description, canonical: origin + path,
    image: absolute(origin, page.image || DEFAULT_IMAGE), extraHead: ld.join('\n  '), body,
  }), 200, 3600);
}

export async function handleSeo(request, env, url) {
  const origin = env.SITE_URL || url.origin;
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (path === '/robots.txt') return robots(origin);
  if (path === '/sitemap.xml') return sitemap(env, origin);

  const template = await loadTemplate(url);
  try {
    let response = null;
    let m;
    if (STATIC_PAGES[path]) response = staticPage(origin, template, path);
    else if (path === '/san-pham') response = await catalogPage(env, origin, template, '');
    else if ((m = path.match(/^\/san-pham\/([^/]+)$/))) response = await productPage(env, origin, template, decodeURIComponent(m[1]));
    else if ((m = path.match(/^\/danh-muc\/([^/]+)$/))) response = await catalogPage(env, origin, template, decodeURIComponent(m[1]));
    else if (path === '/tin-tuc') response = await blogListPage(env, url, origin, template, {});
    else if ((m = path.match(/^\/tin-tuc\/chuyen-muc\/([^/]+)$/))) response = await blogListPage(env, url, origin, template, { category: decodeURIComponent(m[1]) });
    else if ((m = path.match(/^\/tin-tuc\/the\/([^/]+)$/))) response = await blogListPage(env, url, origin, template, { tag: decodeURIComponent(m[1]).toLowerCase().slice(0, 40) });
    else if ((m = path.match(/^\/tin-tuc\/([^/]+)$/))) response = await blogPostPage(env, origin, template, decodeURIComponent(m[1]));
    if (response) return response;
    // Không tìm thấy: mã 404 thật cho Google; giao diện React vẫn hiện trang "không tìm thấy".
    return htmlResponse(render(template, { title: 'Không tìm thấy trang' + SUFFIX, description: 'Trang bạn tìm không tồn tại hoặc đã được gỡ.', robots: 'noindex', canonical: '' }), 404);
  } catch (error) {
    console.error('[seo] ' + path + ': ' + String((error && error.message) || error));
    return htmlResponse(template, 200, 30);
  }
}

export const _internal = { render };
