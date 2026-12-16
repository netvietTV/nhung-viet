// Danh sách sản phẩm: /san-pham, /danh-muc/:category, /tim-kiem?q=, sắp xếp ?sort=.

import { Icon } from '../../components/icon.tsx';
import { useLoad } from '../../hooks/use-load.ts';
import { HOTLINE_HREF, BRAND } from '../../lib/brand.ts';
import { navigate } from '../../lib/router.ts';
import { setSeo } from '../../lib/seo.ts';
import type { PageProps } from '../../types/index.ts';
import { fetchCategories, fetchProducts, fetchShopConfig } from '../api.ts';
import type { Category, ProductList, ShopConfig } from '../api.ts';
import { money } from '../cart.ts';
import { ProductGrid } from '../components/product.tsx';
import { Container, Empty, ErrorState, Loading, cx } from '../components/ui.tsx';

const PAGE_SIZE = 12;
const SORT_OPTIONS: [string, string][] = [
  ['featured', 'Nổi bật'],
  ['newest', 'Mới nhất'],
  ['price-asc', 'Giá thấp → cao'],
  ['price-desc', 'Giá cao → thấp'],
];

/** Mô tả ngắn từng danh mục (theo slide / bao bì). */
const CATEGORY_NOTE: Record<string, string> = {
  'nhung-nai-mat-ong': 'Hộp quà 3, 6 và 10 lọ × 30 ml — mật ong 90%, nhung nai 5%, đông trùng hạ thảo 5%.',
  'nhung-nai': 'Nhung nai tươi và nhung nai khô cắt lát từ trang trại 200 ha tại Đắk Lắk.',
  'mat-ong': 'Mật ong Safari và phấn hoa mật ong.',
};

export default function CatalogPage({ params, query }: PageProps) {
  const page = Math.max(1, Number(query.page) || 1);
  const q = (params.q || '').trim();
  const sort = SORT_OPTIONS.some(([k]) => k === query.sort) ? String(query.sort) : 'featured';
  const { data, error, loading, reload } = useLoad<{ list: ProductList; categories: Category[] }>(async () => {
    const [list, categories] = await Promise.all([
      fetchProducts({ page, pageSize: PAGE_SIZE, category: params.category, q, sort }),
      fetchCategories().catch(() => [] as Category[]),
    ]);
    return { list, categories };
  }, [params.category, q, page, sort]);
  const { data: config } = useLoad<ShopConfig>(() => fetchShopConfig(), []);

  const categories = data ? data.categories : [];
  const category = categories.find((c) => c.slug === params.category) || null;
  const title = q ? 'Kết quả cho “' + q + '”' : category ? category.name : params.category ? 'Danh mục' : 'Sản phẩm Nhung Việt';
  const sub = q ? '' : category ? CATEGORY_NOTE[category.slug] || '' : 'Nhung nai Mật ong Đông trùng hạ thảo, nhung nai, mật ong và phấn hoa — từ trang trại 200 ha tại cao nguyên Đắk Lắk.';
  const allCount = categories.reduce((n, c) => n + (c.productCount || 0), 0);

  React.useEffect(() => {
    if (!data) return;
    setSeo({
      title: title + ' | Nhung Việt',
      description: 'Nhung nai Mật ong Đông trùng hạ thảo, nhung nai tươi, nhung nai khô, mật ong và phấn hoa — sản phẩm Nhung Việt của Công ty Cổ phần Tam Nông.',
      noindex: !!q,
    });
  }, [data]);

  const base = params.category ? '/danh-muc/' + params.category : q ? '/tim-kiem' : '/san-pham';
  const hrefWith = (over: { page?: number; sort?: string }) => {
    const p = over.page ?? 1;
    const s = over.sort ?? sort;
    const qs = new URLSearchParams({ ...(q ? { q } : {}), ...(s !== 'featured' ? { sort: s } : {}), ...(p > 1 ? { page: String(p) } : {}) }).toString();
    return base + (qs ? '?' + qs : '');
  };
  const totalPages = data ? Math.max(1, Math.ceil(data.list.total / PAGE_SIZE)) : 1;
  const [term, setTerm] = React.useState(q);
  React.useEffect(() => setTerm(q), [q]);

  const perks = [
    { icon: 'truck', text: config && config.freeShipFrom > 0 ? 'Miễn phí giao từ ' + money(config.freeShipFrom) : 'Giao hàng toàn quốc' },
    { icon: 'hand-coins', text: 'Thanh toán khi nhận hàng' },
    { icon: 'shield-check', text: 'HACCP CODEX 2023' },
  ];

  const categoryLink = (c: Category | null) => {
    const active = c ? params.category === c.slug : !params.category && !q;
    return (
      <a key={c ? c.slug : 'all'} href={c ? '/danh-muc/' + c.slug : '/san-pham'} aria-current={active ? 'page' : undefined}
        className={cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition',
          active ? 'bg-brand-800 text-white shadow-card' : 'text-stone-700 hover:bg-cream hover:text-brand-800')}>
        <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-lg', active ? 'bg-white/15 text-gold-300' : 'bg-cream text-brand-800')}>
          <Icon name={c ? c.icon || 'package' : 'layout-grid'} size={17} />
        </span>
        <span className="min-w-0 flex-1 leading-snug">{c ? c.name : 'Tất cả sản phẩm'}</span>
        <span className={cx('rounded-full px-2 py-0.5 text-xs', active ? 'bg-white/15' : 'bg-cream text-stone-500')}>{c ? c.productCount || 0 : allCount}</span>
      </a>
    );
  };

  return (
    <>
      {/* ---------- Đầu trang */}
      <section className="relative overflow-hidden bg-brand-900 text-white">
        <img src="/images/nv/banner-nhung-nai.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950 via-brand-900/90 to-brand-900/40" />
        <Container className="relative py-10 sm:py-12">
          <nav aria-label="Đường dẫn" className="mb-5 flex flex-wrap items-center gap-1.5 text-[12.5px] text-white/60">
            <a href="/" className="hover:text-white">Trang chủ</a>
            <Icon name="chevron-right" size={13} />
            {params.category || q
              ? <><a href="/san-pham" className="hover:text-white">Sản phẩm</a><Icon name="chevron-right" size={13} /><span className="text-white/90">{title}</span></>
              : <span className="text-white/90">Sản phẩm</span>}
          </nav>
          <span className="kicker text-gold-300">Cửa hàng Nhung Việt</span>
          <h1 className="mt-2 max-w-3xl font-display text-[30px] leading-tight font-bold sm:text-[40px]">{title}</h1>
          {sub ? <p className="mt-3 max-w-2xl text-[15.5px] text-white/80">{sub}</p> : null}
          <ul className="mt-6 flex flex-wrap gap-2">
            {perks.map((p) => (
              <li key={p.text} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm ring-1 ring-white/15">
                <Icon name={p.icon} size={15} className="text-gold-300" /> {p.text}
              </li>
            ))}
          </ul>
        </Container>
        <div className="h-1 bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" />
      </section>

      <Container className="grid gap-8 py-10 lg:grid-cols-[270px_1fr]">
        {/* ---------- Cột trái: danh mục */}
        <aside className="hidden content-start gap-5 lg:grid lg:sticky lg:top-28 lg:self-start">
          <nav aria-label="Danh mục sản phẩm" className="rounded-2xl border border-line bg-white p-3 shadow-card">
            <h2 className="px-3 pt-2 pb-3 font-display text-[15px] font-bold text-brand-800">Danh mục</h2>
            <div className="grid gap-1">
              {categoryLink(null)}
              {categories.map((c) => categoryLink(c))}
            </div>
          </nav>
          <div className="rounded-2xl bg-moss-800 p-5 text-white">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-gold-300"><Icon name="headset" size={20} /></span>
            <h2 className="mt-3 font-display text-base font-bold">Cần tư vấn chọn quà?</h2>
            <p className="mt-1 text-sm text-white/75">{BRAND.workHours}</p>
            <a href={HOTLINE_HREF} className="btn btn-gold mt-4 w-full"><Icon name="phone-call" size={16} /> {BRAND.hotline}</a>
          </div>
        </aside>

        <div className="min-w-0">
          {/* Danh mục dạng chip trên điện thoại */}
          <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 lg:hidden">
            <a href="/san-pham" className={chip(!params.category && !q)}>Tất cả</a>
            {categories.map((c) => (
              <a key={c.slug} href={'/danh-muc/' + c.slug} className={chip(params.category === c.slug)}>{c.name}</a>
            ))}
          </div>

          {/* ---------- Thanh công cụ */}
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-line bg-white p-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
            <form role="search" className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-sm"
              onSubmit={(e: any) => { e.preventDefault(); navigate(term.trim() ? '/tim-kiem?q=' + encodeURIComponent(term.trim()) : '/san-pham'); }}>
              <Icon name="search" size={17} className="ml-2 shrink-0 text-stone-400" />
              <input value={term} onChange={(e: any) => setTerm(e.target.value)} type="search" placeholder="Tìm trong cửa hàng…" aria-label="Tìm sản phẩm" className="min-w-0 flex-1 bg-transparent py-2 text-[15px] outline-none" />
            </form>
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span className="text-sm whitespace-nowrap text-stone-500">{data ? data.list.total + ' sản phẩm' : ''}</span>
              <label className="flex items-center gap-2 text-sm">
                <span className="whitespace-nowrap text-stone-500">Sắp xếp</span>
                <select value={sort} onChange={(e: any) => navigate(hrefWith({ sort: e.target.value }))}
                  className="rounded-xl border border-line bg-cream px-3 py-2 font-semibold text-ink outline-none focus:border-brand-300">
                  {SORT_OPTIONS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                </select>
              </label>
            </div>
          </div>

          {loading && !data ? (
            <Loading />
          ) : error || !data ? (
            <ErrorState message={error} onRetry={reload} />
          ) : data.list.items.length ? (
            <>
              <ProductGrid items={data.list.items} columns={3} />
              {totalPages > 1 ? (
                <nav className="mt-10 flex justify-center gap-2" aria-label="Phân trang">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                    <a key={n} href={hrefWith({ page: n })} aria-current={n === page ? 'page' : undefined} className={cx('grid h-10 w-10 place-items-center rounded-full border text-sm font-semibold', n === page ? 'border-brand-800 bg-brand-800 text-white' : 'border-line bg-white hover:border-brand-300')}>
                      {n}
                    </a>
                  ))}
                </nav>
              ) : null}
            </>
          ) : (
            <Empty
              title={q ? 'Không tìm thấy sản phẩm phù hợp' : 'Chưa có sản phẩm'}
              sub={q ? 'Thử từ khóa khác, ví dụ “nhung nai” hoặc “mật ong”.' : 'Danh mục này đang được cập nhật.'}
              action={<button type="button" className="btn btn-primary" onClick={() => navigate('/san-pham')}>Xem tất cả sản phẩm</button>}
            />
          )}

          {/* ---------- Quà tặng doanh nghiệp */}
          <div className="relative mt-12 overflow-hidden rounded-3xl bg-brand-800 p-6 text-white sm:p-8">
            <div className="absolute inset-0 bg-[radial-gradient(420px_220px_at_100%_0%,rgba(200,164,106,0.3),transparent_70%)]" />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/10 text-gold-300"><Icon name="gift" size={22} /></span>
                <div>
                  <h2 className="font-display text-xl font-bold">Đặt quà tặng cho doanh nghiệp?</h2>
                  <p className="mt-1 text-sm text-white/75">Nhung Việt nhận đặt hộp quà số lượng lớn cho đối tác, nhân viên — báo giá theo số lượng.</p>
                </div>
              </div>
              <a href="/yeu-cau-bao-gia?loai=qua-tang" className="btn btn-gold shrink-0">Gửi yêu cầu <Icon name="arrow-right" size={16} /></a>
            </div>
          </div>
        </div>
      </Container>
    </>
  );
}

function chip(active: boolean): string {
  return cx('shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition', active ? 'border-brand-800 bg-brand-800 text-white' : 'border-line bg-white hover:border-brand-300');
}
