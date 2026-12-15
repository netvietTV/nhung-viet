// Trang chủ Nhung Việt — banner, cam kết, sản phẩm, thành phần, Tam Nông & trang trại, quy trình, cách dùng,
// hồ sơ sản phẩm, mạng lưới phân phối, lời mời hợp tác, tin tức. Nội dung tĩnh: src/constants/nv-content.ts.

import { Icon } from '../../components/icon.tsx';
import { useLoad } from '../../hooks/use-load.ts';
import { HOTLINE_HREF, BRAND } from '../../lib/brand.ts';
import {
  COMPANY, DOC_GROUPS, DECLARED_AT, FARM, INGREDIENTS, KOC, PROCESS_STEPS, PROCESS_PHASES, RETAIL_LOGOS, CLIENT_LOGOS,
  TRUST_ITEMS, USAGE, IMG,
} from '../../constants/nv-content.ts';
import { fetchHome, fetchPosts, fetchShopConfig } from '../api.ts';
import type { HomeData, PostCard, Product } from '../api.ts';
import { addToCart, money } from '../cart.ts';
import { navigate } from '../../lib/router.ts';
import { Hero } from '../components/hero.tsx';
import { ProductGrid } from '../components/product.tsx';
import { PostTile } from './blog.tsx';
import { Container, DocZoom, ErrorState, Loading, LogoMarquee, SectionHead, cx } from '../components/ui.tsx';

export default function HomePage() {
  const { data, error, loading, reload } = useLoad<{ home: HomeData; posts: PostCard[] }>(async () => {
    const [home, posts] = await Promise.all([fetchHome(), fetchPosts({ pageSize: 3 }).catch(() => null)]);
    return { home, posts: (posts && posts.posts) || [] };
  }, []);

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error || 'Vui lòng thử lại.'} onRetry={reload} />;
  const { home, posts } = data;

  return (
    <>
      <Hero hero={home.banners.hero} side={home.banners.side} />
      <Container className="mt-4">
        <div className="grid grid-cols-2 overflow-hidden rounded-3xl border border-line bg-white shadow-card lg:grid-cols-4">
          {TRUST_ITEMS.map((item, i) => (
            <div key={item.title} className={cx('flex items-center gap-3 p-4 sm:p-5', i % 2 === 1 && 'border-l border-line', i >= 2 && 'border-t border-line lg:border-t-0', i === 2 && 'lg:border-l')}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-moss-100 text-moss-700">
                <Icon name={item.icon} size={21} />
              </span>
              <span className="grid leading-snug">
                <b className="text-sm">{item.title}</b>
                <small className="text-xs text-stone-500">{item.sub}</small>
              </span>
            </div>
          ))}
        </div>
      </Container>

      <ProductsSection home={home} />
      <ComboSection products={home.products} />
      <IngredientsSection />
      <CompanySection />
      <ProcessSection />
      <UsageSection />
      <DocsSection />
      <NetworkSection />
      <PartnerBand />

      {posts.length ? (
        <Container className="mt-20">
          <SectionHead
            kicker="Tin tức"
            title="Kiến thức & hoạt động"
            action={<a href="/tin-tuc" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-800 hover:text-gold-600">Xem tất cả <Icon name="chevron-right" size={15} /></a>}
          />
          <div className="grid gap-5 md:grid-cols-3">
            {posts.map((post) => <PostTile key={post.slug} post={post} />)}
          </div>
        </Container>
      ) : null}
    </>
  );
}

// ------------------------------------------------------------------ Combo hộp quà 3 / 6 / 10 lọ
/** Số lọ trong hộp, đọc từ tên "… – Hộp 6 lọ". */
const jarsOf = (p: Product) => Number((p.name.match(/(\d+)\s*lọ/i) || [])[1]) || 0;

function ComboSection({ products }: { products: Product[] }) {
  const combos = products
    .filter((p) => p.categorySlug === 'nhung-nai-mat-ong' && jarsOf(p) > 0)
    .sort((a, b) => jarsOf(a) - jarsOf(b));
  const [freeShipFrom, setFreeShipFrom] = React.useState(0);
  React.useEffect(() => { fetchShopConfig().then((c) => setFreeShipFrom(c.freeShipFrom || 0)).catch(() => {}); }, []);
  if (!combos.length) return null;

  const priced = combos.filter((p) => p.price > 0);
  // Hộp có giá/lọ thấp nhất được gắn nhãn "Giá tốt nhất / lọ" (tính từ giá thật, không ghi cứng).
  const bestId = priced.length > 1 ? priced.reduce((a, b) => (b.price / jarsOf(b) < a.price / jarsOf(a) ? b : a)).id : '';
  // Hộp giữa được làm nổi bật làm gợi ý quà biếu.
  const featuredId = combos.length >= 3 ? combos[Math.floor(combos.length / 2)].id : '';

  return (
    <Container className="mt-16 scroll-mt-28" id="combo">
      <SectionHead
        center
        kicker="Combo hộp quà"
        title="Chọn hộp quà vừa ý"
        sub="Cùng công thức 5% nhung nai · 90% mật ong · 5% đông trùng hạ thảo, chỉ khác số lọ trong hộp."
      />
      <div className="grid items-stretch gap-5 md:grid-cols-3 md:gap-6 lg:px-6">
        {combos.map((p) => {
          const jars = jarsOf(p);
          const featured = p.id === featuredId;
          const off = p.priceOld && p.priceOld > p.price && p.price > 0 ? Math.round((1 - p.price / p.priceOld) * 100) : 0;
          const freeShip = freeShipFrom > 0 && p.price >= freeShipFrom;
          const perks = [
            jars + ' lọ × 30 ml · tổng ' + jars * 30 + ' ml',
            'Đủ dùng ' + jars + '–' + jars * 2 + ' ngày (0,5–1 lọ/ngày)',
            freeShip ? 'Miễn phí giao hàng toàn quốc' : 'Hộp quà sang trọng để biếu tặng',
          ];
          return (
            <article
              key={p.id}
              className={cx(
                'relative flex flex-col rounded-3xl border p-6 transition hover:-translate-y-1',
                featured
                  ? 'border-gold-400 bg-gradient-to-b from-brand-800 to-brand-950 text-white shadow-lift md:-my-4 md:py-10'
                  : 'border-line bg-white shadow-card hover:shadow-lift',
              )}
            >
              <div className="absolute -top-3 left-6 flex flex-wrap gap-1.5">
                {featured ? <span className="rounded-full bg-gold-400 px-3 py-1 text-xs font-bold text-brand-950 shadow-card">Gợi ý quà biếu</span> : null}
                {p.id === bestId ? <span className="rounded-full bg-moss-600 px-3 py-1 text-xs font-bold text-white shadow-card">Giá tốt nhất / lọ</span> : null}
              </div>

              <a href={'/san-pham/' + encodeURIComponent(p.id)} className={cx('relative grid aspect-[4/3] place-items-center overflow-hidden rounded-2xl', featured ? 'bg-gradient-to-b from-cream to-[#ead9b8]' : 'bg-cream')}>
                <img src={p.thumb} alt={p.name} loading="lazy" className="h-[88%] w-[88%] object-contain mix-blend-multiply transition duration-500 hover:scale-105" />
                {off ? <span className="absolute top-3 right-3 rounded-full bg-wine-600 px-2.5 py-1 text-xs font-bold text-white">-{off}%</span> : null}
              </a>

              <div className="mt-5 flex items-baseline justify-between gap-3">
                <h3 className="font-display text-2xl font-extrabold">Hộp {jars} lọ</h3>
                <span className={cx('text-sm font-semibold', featured ? 'text-gold-300' : 'text-gold-600')}>{jars * 30} ml</span>
              </div>

              <div className="mt-2">
                {p.price > 0 ? (
                  <>
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <b className={cx('font-display text-[28px] leading-none', featured ? 'text-gold-200' : 'text-wine-600')}>{money(p.price)}</b>
                      {off ? <s className={cx('text-sm', featured ? 'text-white/50' : 'text-stone-400')}>{money(p.priceOld || 0)}</s> : null}
                    </div>
                    <p className={cx('mt-1.5 text-sm', featured ? 'text-white/70' : 'text-stone-500')}>
                      ≈ {money(Math.round(p.price / jars / 1000) * 1000)} / lọ
                      {off ? <> · tiết kiệm {money((p.priceOld || 0) - p.price)}</> : null}
                    </p>
                  </>
                ) : (
                  <b className={cx('font-display text-xl', featured ? 'text-gold-200' : 'text-wine-600')}>Liên hệ báo giá</b>
                )}
              </div>

              <ul className={cx('mt-5 grid gap-2.5 border-t pt-5 text-sm', featured ? 'border-white/15 text-white/85' : 'border-line text-stone-600')}>
                {perks.map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <Icon name="check" size={17} className={cx('mt-0.5 shrink-0', featured ? 'text-gold-300' : 'text-moss-600')} /> {t}
                  </li>
                ))}
              </ul>

              <div className="mt-auto grid grid-cols-[1fr_auto] gap-2 pt-6">
                {p.price > 0 ? (
                  <button
                    type="button"
                    className={cx('btn btn-lg', featured ? 'btn-gold' : 'btn-primary')}
                    onClick={() => { if (addToCart(p, 1, true)) navigate('/gio-hang'); }}
                  >
                    <Icon name="shopping-bag" size={18} /> Mua ngay
                  </button>
                ) : (
                  <a href={'/yeu-cau-bao-gia?sp=' + encodeURIComponent(p.id)} className={cx('btn btn-lg', featured ? 'btn-gold' : 'btn-primary')}>Nhận báo giá</a>
                )}
                <button
                  type="button"
                  aria-label={'Thêm ' + p.name + ' vào giỏ'}
                  title="Thêm vào giỏ"
                  disabled={!(p.price > 0)}
                  onClick={() => addToCart(p, 1)}
                  className={cx('grid h-12 w-12 place-items-center rounded-full border transition disabled:opacity-40', featured ? 'border-white/30 hover:bg-white/10' : 'border-line hover:border-brand-300 hover:bg-brand-50')}
                >
                  <Icon name="plus" size={19} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </Container>
  );
}

function ProductsSection({ home }: { home: HomeData }) {
  const [tab, setTab] = React.useState('');
  const tabs = home.categories.filter((c) => home.products.some((p) => p.categorySlug === c.slug));
  const shown = tab ? home.products.filter((p) => p.categorySlug === tab) : home.products;
  return (
    <Container className="mt-16" >
      <SectionHead
        kicker="Sản phẩm Nhung Việt"
        title="Quà tặng thiết thực, đầy yêu thương"
        sub="Nhung nai Mật ong Đông trùng hạ thảo trong hộp quà 3, 6 và 10 lọ × 30 ml, cùng các sản phẩm khác từ thương hiệu Nhung Việt."
        action={<a href="/san-pham" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-800 hover:text-gold-600">Tất cả sản phẩm <Icon name="chevron-right" size={15} /></a>}
      />
      {tabs.length > 1 ? (
        <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4" role="tablist" aria-label="Lọc theo danh mục">
          {[{ slug: '', name: 'Tất cả' }, ...tabs].map((c) => (
            <button
              key={c.slug || 'all'}
              type="button"
              role="tab"
              aria-selected={tab === c.slug}
              onClick={() => setTab(c.slug)}
              className={cx(
                'shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition',
                tab === c.slug ? 'border-brand-800 bg-brand-800 text-white' : 'border-line bg-white text-ink hover:border-brand-300',
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
      ) : null}
      <ProductGrid items={shown} />
    </Container>
  );
}

export function IngredientsSection() {
  return (
    <section className="mt-20 bg-white py-16">
      <Container className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <SectionHead kicker="Thành phần sản phẩm" title="Ba nguyên liệu quý trong mỗi lọ" />
          <div className="grid gap-4">
            {INGREDIENTS.map((item) => (
              <div key={item.name} className="flex gap-5 rounded-2xl border-l-4 border-gold-500 bg-cream p-5">
                <span className="w-20 shrink-0 font-display text-4xl font-bold text-gold-500">{item.share}</span>
                <div>
                  <h3 className="font-display text-base font-bold text-wine-600">{item.name}</h3>
                  <p className="mt-1 text-sm text-stone-600">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative">
          <img src={USAGE.image} alt="Nhung nai Mật ong pha cùng trà" loading="lazy" className="aspect-[4/3] w-full rounded-3xl object-cover shadow-lift" />
          <div className="absolute -bottom-5 left-5 rounded-2xl bg-brand-800 px-5 py-4 text-white shadow-lift">
            <small className="block text-xs text-white/70">Quy cách</small>
            <b className="font-display text-xl">3 · 6 · 10 lọ × 30 ml</b>
          </div>
        </div>
      </Container>
    </section>
  );
}

export function CompanySection() {
  return (
    <Container className="mt-20">
      <SectionHead kicker="Công ty Cổ phần Tam Nông" title="Gần 20 năm phát triển sản vật địa phương" />
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <div className="flex flex-col justify-between rounded-3xl bg-brand-800 p-8 text-white">
          <div>
            <span className="text-sm font-bold tracking-[0.12em] text-gold-400 uppercase">Gần</span>
            <div className="font-display text-[96px] leading-none font-bold text-gold-400">{COMPANY.yearsNumber}</div>
            <span className="text-2xl font-bold tracking-[0.12em] uppercase">Năm</span>
            <span className="gold-rule mt-6 mb-5 bg-gold-500" />
          </div>
          <p className="text-[15px] text-white/85">{COMPANY.yearsText}</p>
        </div>
        <div className="grid gap-4">
          {COMPANY.pillars.map((pillar, i) => (
            <div key={pillar.title} className={cx('flex gap-5 rounded-2xl border border-line border-l-4 bg-white p-6 shadow-card', i === 2 ? 'border-l-wine-600' : i === 1 ? 'border-l-moss-600' : 'border-l-brand-800')}>
              <span className={cx('grid h-14 w-14 shrink-0 place-items-center rounded-full', i === 2 ? 'bg-wine-50 text-wine-600' : i === 1 ? 'bg-moss-100 text-moss-700' : 'bg-brand-100 text-brand-800')}>
                <Icon name={pillar.icon} size={24} />
              </span>
              <div>
                <h3 className={cx('font-display text-base font-bold', i === 2 ? 'text-wine-600' : 'text-brand-800')}>{pillar.title}</h3>
                <p className="mt-1.5 text-[15px] text-stone-600">{pillar.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[320px_1fr]">
        <div className="rounded-3xl bg-gradient-to-br from-moss-700 to-moss-900 p-8 text-white">
          <div className="font-display text-7xl font-bold text-gold-400">
            {FARM.area}<span className="ml-1 text-3xl">{FARM.unit}</span>
          </div>
          <p className="mt-3 text-[15px] text-white/85">{FARM.caption}</p>
        </div>
        <div className="rounded-2xl border border-line border-l-4 border-l-wine-600 bg-white p-6 shadow-card">
          <h3 className="text-lg font-bold text-wine-600">{FARM.title}</h3>
          <p className="mt-2 text-[15px] text-stone-600">{FARM.text}</p>
          <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-moss-100 px-5 py-2 font-bold text-moss-800"><Icon name="leaf" size={16} /> {FARM.method}</span>
          <div className="mt-5 grid grid-cols-4 gap-2">
            {FARM.photos.map((src) => (
              <img key={src} src={src} alt="Đàn nai tại trang trại" loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
            ))}
          </div>
        </div>
      </div>
      <div className="mt-6 text-center">
        <a href="/gioi-thieu" className="btn btn-outline">Tìm hiểu về Tam Nông <Icon name="arrow-right" size={16} /></a>
      </div>
    </Container>
  );
}

export function ProcessSection() {
  const last = PROCESS_STEPS.length;
  return (
    <section className="relative isolate mt-20 overflow-hidden bg-gradient-to-br from-moss-800 via-moss-900 to-moss-950 py-16 text-white sm:py-20">
      {/* họa tiết nền */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(700px_380px_at_85%_0%,rgba(200,164,106,0.18),transparent_65%)]" />
      <span aria-hidden="true" className="pointer-events-none absolute -right-6 -bottom-10 -z-10 font-display text-[220px] leading-none font-extrabold text-white/[0.04] select-none sm:text-[300px]">13</span>

      <Container>
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-2xl">
            <span className="kicker text-gold-300">Quy trình sản xuất</span>
            <span className="gold-rule mt-2.5 mb-3 bg-gold-400" />
            <h2 className="section-title text-white">13 công đoạn, 4 giai đoạn — từ nhung nai tươi đến lọ thành phẩm</h2>
            <p className="mt-3 text-[15px] text-white/70">Mỗi lọ Nhung Việt đi qua đủ 13 công đoạn, trong đó có thanh trùng, chiếu xạ và 15 ngày bảo ôn trước khi đóng gói.</p>
          </div>
          <a href="/quy-trinh-san-xuat" className="btn btn-gold self-start lg:self-end">Xem chi tiết quy trình <Icon name="arrow-right" size={16} /></a>
        </div>

        <ol className="relative mt-12 grid gap-8 lg:grid-cols-4 lg:gap-5">
          {/* đường nối các giai đoạn (máy tính) */}
          <span aria-hidden="true" className="absolute top-7 right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-gold-400/70 via-gold-300/40 to-gold-400/70 lg:block" />
          {PROCESS_PHASES.map((phase, p) => {
            const steps = PROCESS_STEPS.slice(phase.from - 1, phase.to);
            return (
              <li key={phase.title} className="relative grid grid-cols-[56px_1fr] gap-x-4 lg:block">
                {/* đường nối (điện thoại) */}
                {p < PROCESS_PHASES.length - 1 ? <span aria-hidden="true" className="absolute top-14 bottom-[-2rem] left-7 w-px bg-gold-400/30 lg:hidden" /> : null}
                <div className="relative z-10 grid h-14 w-14 place-items-center rounded-2xl bg-gold-400 text-brand-950 shadow-[0_10px_30px_-8px_rgba(200,164,106,0.6)] ring-4 ring-moss-900 lg:mx-auto">
                  <Icon name={phase.icon} size={24} />
                </div>
                <div className="lg:mt-5 lg:text-center">
                  <span className="text-xs font-semibold text-gold-300">Giai đoạn {String(p + 1).padStart(2, '0')}</span>
                  <h3 className="mt-0.5 font-display text-lg font-bold">{phase.title}</h3>
                  <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-2 text-left backdrop-blur-sm">
                    {steps.map((step, i) => {
                      const no = phase.from + i;
                      const final = no === last;
                      return (
                        <div
                          key={step}
                          className={cx(
                            'flex items-center gap-3 rounded-xl px-3 py-2.5 transition',
                            final ? 'bg-gold-400 text-brand-950' : 'hover:bg-white/[0.06]',
                          )}
                        >
                          <span className={cx('w-6 shrink-0 font-display text-sm font-extrabold tabular-nums', final ? 'text-brand-800' : 'text-gold-300/80')}>
                            {String(no).padStart(2, '0')}
                          </span>
                          <span className="text-[14.5px] font-semibold">{step}</span>
                          {final ? <Icon name="badge-check" size={18} className="ml-auto text-brand-800" /> : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}

export function UsageSection() {
  const cards = [
    { icon: 'coffee', title: 'Cách dùng', text: USAGE.how, tone: 'moss' },
    { icon: 'utensils', title: 'Liều dùng', text: USAGE.dose, tone: 'moss' },
    { icon: 'triangle-alert', title: 'Lưu ý', text: USAGE.caution, tone: 'wine' },
  ];
  return (
    <Container className="mt-20">
      <SectionHead kicker="Hướng dẫn sử dụng" title="Dùng đúng cách, đúng liều" />
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <div key={card.title} className={cx('rounded-2xl border-l-4 p-6 shadow-card', card.tone === 'wine' ? 'border-wine-600 bg-wine-50' : 'border-moss-600 bg-white')}>
            <span className={cx('grid h-12 w-12 place-items-center rounded-full', card.tone === 'wine' ? 'bg-wine-100 text-wine-600' : 'bg-moss-100 text-moss-700')}>
              <Icon name={card.icon} size={22} />
            </span>
            <h3 className={cx('mt-4 text-lg font-bold', card.tone === 'wine' ? 'text-wine-600' : 'text-brand-800')}>{card.title}</h3>
            <p className="mt-1.5 text-[15px] text-stone-600">{card.text}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 flex items-center gap-2 text-sm text-stone-500">
        <Icon name="archive" size={15} /> {USAGE.storage} Hạn sử dụng {USAGE.shelfLife}
      </p>
    </Container>
  );
}

/** Vị trí từng tờ trong "xấp giấy" xòe ra (tối đa 4 tờ). */
const FAN = [
  'z-10 -rotate-[9deg] translate-y-5',
  'z-20 -rotate-[3deg] -translate-y-1',
  'z-30 rotate-[3deg] translate-y-1',
  'z-20 rotate-[9deg] translate-y-6',
];
const FAN3 = ['z-10 -rotate-[7deg] translate-y-4', 'z-30 -translate-y-1', 'z-10 rotate-[7deg] translate-y-4'];
const DOC_HIGHLIGHTS = [
  { icon: 'shield-check', text: 'HACCP CODEX 2023' },
  { icon: 'flask-conical', text: 'Kiểm nghiệm VietLabs' },
  { icon: 'stamp', text: 'Tự công bố ' + DECLARED_AT },
];

export function DocsSection() {
  const [active, setActive] = React.useState(0);
  const [zoom, setZoom] = React.useState(-1);
  const group = DOC_GROUPS[active];
  const shown = group.images.slice(0, 4);
  return (
    <Container className="mt-20">
      <div className="grid overflow-hidden rounded-3xl border border-line bg-white shadow-card lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        {/* trái: giới thiệu + chọn nhóm hồ sơ */}
        <div className="p-6 sm:p-10">
          <span className="kicker">Hồ sơ sản phẩm</span>
          <span className="gold-rule mt-2.5 mb-3" />
          <h2 className="section-title">Minh bạch giấy tờ, kiểm nghiệm</h2>
          <p className="mt-2.5 text-[15px] text-stone-600">Đầy đủ giấy chứng nhận, kết quả thử nghiệm và bản tự công bố cho sản phẩm Nhung nai Mật ong Đông trùng hạ thảo.</p>

          <ul className="mt-5 flex flex-wrap gap-2">
            {DOC_HIGHLIGHTS.map((h) => (
              <li key={h.text} className="inline-flex items-center gap-1.5 rounded-full bg-moss-50 px-3 py-1.5 text-[13px] font-semibold text-moss-800">
                <Icon name={h.icon} size={15} /> {h.text}
              </li>
            ))}
          </ul>

          <div className="mt-7 grid gap-2.5" role="tablist" aria-label="Nhóm hồ sơ">
            {DOC_GROUPS.map((g, i) => {
              const on = i === active;
              return (
                <button
                  key={g.title}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setActive(i)}
                  className={cx(
                    'flex gap-4 rounded-2xl border p-4 text-left transition',
                    on ? 'border-brand-800 bg-brand-800 text-white shadow-lift' : 'border-line bg-cream/60 hover:border-brand-300 hover:bg-white',
                  )}
                >
                  <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-xl', on ? 'bg-gold-400 text-brand-950' : 'bg-white text-brand-800 ring-1 ring-line')}>
                    <Icon name={g.icon} size={21} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-3">
                      <b className="text-[15px]">{g.title}</b>
                      <small className={cx('shrink-0 text-xs font-semibold', on ? 'text-gold-300' : 'text-stone-500')}>{g.images.length} tài liệu</small>
                    </span>
                    {on ? <span className="mt-1 block text-[13.5px] leading-relaxed text-white/75 animate-fade-in">{g.note}</span> : null}
                  </span>
                </button>
              );
            })}
          </div>

          <a href="/ho-so-san-pham" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-800 hover:text-gold-600">
            Xem toàn bộ hồ sơ <Icon name="arrow-right" size={15} />
          </a>
        </div>

        {/* phải: xấp tài liệu xòe ra */}
        <div className="relative isolate flex min-h-[380px] flex-col items-center justify-center overflow-hidden bg-brand-800 px-4 py-12 sm:min-h-[460px]">
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(520px_320px_at_50%_45%,rgba(200,164,106,0.35),transparent_70%)]" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-[0.06] [background-image:linear-gradient(rgba(255,255,255,.7)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.7)_1px,transparent_1px)] [background-size:40px_40px]" />
          <Icon name={group.icon} size={220} className="absolute -right-10 -bottom-12 -z-10 text-white/[0.05]" />

          <div key={group.title} className="flex w-full max-w-[640px] justify-center animate-fade-in">
            {shown.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => setZoom(i)}
                aria-label={'Phóng to ' + group.title + ' ' + (i + 1)}
                className={cx(
                  'relative -mx-[3%] w-[30%] max-w-[180px] shrink-0 rounded-lg bg-white p-1.5 shadow-[0_24px_40px_-18px_rgba(0,0,0,0.65)] transition duration-300 hover:z-40 hover:-translate-y-3 hover:rotate-0 hover:scale-105',
                  (shown.length === 3 ? FAN3 : FAN)[i] || FAN[1],
                )}
              >
                <img src={src} alt={group.title + ' ' + (i + 1)} loading="lazy" className="aspect-[247/355] w-full rounded object-cover" />
              </button>
            ))}
          </div>

          <p className="mt-10 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-[13px] text-white/85 backdrop-blur">
            <Icon name="zoom-in" size={15} className="text-gold-300" /> Bấm vào tài liệu để phóng to
          </p>
        </div>
      </div>

      {zoom >= 0 ? <DocZoom images={group.images} index={zoom} title={group.title} onChange={setZoom} onClose={() => setZoom(-1)} /> : null}
    </Container>
  );
}

export function NetworkSection() {
  return (
    <Container className="mt-20">
      <div className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-10">
        <SectionHead center kicker="Mạng lưới khách hàng & đối tác" title="Hiện diện tại nhiều hệ thống siêu thị toàn quốc" sub="Các mặt hàng thực phẩm của Tam Nông có mặt tại:" />
        <LogoMarquee logos={RETAIL_LOGOS} className="-mx-6 sm:-mx-10" />
        <div className="mt-8 flex flex-col items-center gap-4 border-t border-line pt-7 sm:flex-row sm:justify-center sm:gap-6">
          <span className="text-sm font-semibold text-stone-600">Khách hàng doanh nghiệp tin dùng</span>
          <ul className="flex flex-wrap justify-center gap-3">
            {CLIENT_LOGOS.map((logo) => (
              <li key={logo.name} title={logo.name} className="flex h-16 w-28 items-center justify-center overflow-hidden rounded-xl border border-line bg-white p-1.5">
                <img src={logo.src} alt={logo.name} loading="lazy" className="h-full w-full rounded-md object-contain" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Container>
  );
}

export function PartnerBand() {
  return (
    <Container className="mt-20">
      <div className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-moss-700 to-moss-950 text-white">
        <img src={IMG + 'cach-dung.jpg'} alt="" loading="lazy" className="absolute inset-y-0 right-0 -z-10 hidden h-full w-1/2 object-cover opacity-70 lg:block" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-moss-900 via-moss-900/95 to-moss-900/10" />
        <div className="grid gap-8 p-8 sm:p-12 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="max-w-xl">
            <span className="kicker text-gold-300">{KOC.kicker}</span>
            <h2 className="mt-2 font-display text-[28px] leading-tight font-bold sm:text-4xl">{KOC.title}</h2>
            <p className="mt-3 text-white/80">{KOC.text}</p>
            <ul className="mt-5 grid gap-2 text-sm text-white/85 sm:grid-cols-2">
              {KOC.benefits.map((b) => (
                <li key={b.title} className="flex items-center gap-2"><Icon name={b.icon} size={17} className="text-gold-300" /> {b.title}</li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="/koc#dang-ky" className="btn btn-gold btn-lg">Đăng ký KOC <Icon name="arrow-right" size={17} /></a>
              <a href="/yeu-cau-bao-gia?loai=qua-tang" className="btn btn-ghost-light btn-lg">Quà tặng doanh nghiệp</a>
            </div>
            <a href={HOTLINE_HREF} className="mt-6 inline-flex items-center gap-2 text-sm text-white/80 hover:text-white">
              <Icon name="phone-call" size={16} className="text-gold-300" /> Hotline {BRAND.hotline}
            </a>
          </div>
        </div>
      </div>
    </Container>
  );
}
