// Chi tiết sản phẩm /san-pham/:id — ảnh, chọn quy cách (hộp 3/6/10 lọ), giá + giỏ hàng (hoặc "Liên hệ báo giá"),
// tab Mô tả / Thông số / Thành phần / Cách dùng, form báo giá số lượng lớn, thanh mua nhanh trên điện thoại.

import { Icon } from '../../components/icon.tsx';
import { useLoad } from '../../hooks/use-load.ts';
import { BRAND, HOTLINE_HREF, ZALO_HREF } from '../../lib/brand.ts';
import { setSeo } from '../../lib/seo.ts';
import { navigate } from '../../lib/router.ts';
import { addToCart, money } from '../cart.ts';
import { FOOD_DISCLAIMER, IMG, INGREDIENTS, NUTRITION, USAGE } from '../../constants/nv-content.ts';
import type { PageProps } from '../../types/index.ts';
import { fetchProduct, fetchProducts, fetchShopConfig, parseSpecs } from '../api.ts';
import type { Product, ShopConfig } from '../api.ts';
import { LeadForm } from '../components/lead-form.tsx';
import { ProductGrid } from '../components/product.tsx';
import { Container, DocZoom, ErrorState, Loading, PriceTag, SectionHead, cx } from '../components/ui.tsx';

const HONEY = 'nhung-nai-mat-ong';
const jarsOf = (p: Product) => Number((p.name.match(/(\d+)\s*lọ/i) || [])[1]) || 0;

export default function ProductPage({ params }: PageProps) {
  const { data, error, loading, reload } = useLoad<{ product: Product; related: Product[] }>(() => fetchProduct(params.id || ''), [params.id]);
  const { data: config } = useLoad<ShopConfig>(() => fetchShopConfig(), []);
  const honeyLine = !!data && data.product.categorySlug === HONEY;
  const { data: variants } = useLoad<Product[]>(
    () => (honeyLine ? fetchProducts({ category: HONEY, pageSize: 12 }).then((r) => r.items.filter((p) => jarsOf(p) > 0).sort((a, b) => jarsOf(a) - jarsOf(b))) : Promise.resolve([])),
    [honeyLine],
  );

  React.useEffect(() => {
    if (!data) return;
    const p = data.product;
    setSeo({ title: p.name, description: p.short || p.description.slice(0, 160), image: p.thumb, type: 'product', path: '/san-pham/' + p.id });
  }, [data]);

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error || 'Không tìm thấy sản phẩm.'} onRetry={reload} />;
  const { product, related } = data;

  return (
    <>
      <div className="border-b border-line bg-white">
        <Container className="py-3">
          <nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1.5 text-[13px] text-stone-500">
            <a href="/" className="hover:text-brand-800">Trang chủ</a>
            <Icon name="chevron-right" size={13} />
            <a href="/san-pham" className="hover:text-brand-800">Sản phẩm</a>
            <Icon name="chevron-right" size={13} />
            <span className="line-clamp-1 text-ink">{product.name}</span>
          </nav>
        </Container>
      </div>

      {/* ---------- Ảnh + mua hàng */}
      <Container className="mt-6 grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        <Gallery product={product} extra={honeyLine ? [IMG + 'cach-dung.jpg'] : []} />

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-gold-700">{product.brand}</span>
            {product.badge ? <span className="rounded-full bg-brand-800 px-2.5 py-0.5 text-xs font-bold text-gold-200">{product.badge}</span> : null}
            {product.stock > 0 && !product.contactPrice ? <span className="inline-flex items-center gap-1 rounded-full bg-moss-50 px-2.5 py-0.5 text-xs font-semibold text-moss-700"><span className="h-1.5 w-1.5 rounded-full bg-moss-500" /> Còn hàng</span> : null}
          </div>
          <h1 className="mt-2 font-display text-[26px] leading-tight font-bold text-brand-800 sm:text-[34px]">{product.name}</h1>
          {product.short ? <p className="mt-3 text-[15.5px] text-stone-600">{product.short}</p> : null}

          {variants && variants.length > 1 ? <Variants current={product} items={variants} /> : null}

          <BuyBox product={product} config={config} />

          <ul className="mt-6 grid grid-cols-2 gap-3 text-sm">
            {[
              ['truck', 'Giao hàng toàn quốc', config && config.freeShipFrom > 0 ? 'Miễn phí từ ' + money(config.freeShipFrom) : 'Phí giao theo đơn'],
              ['hand-coins', 'Thanh toán khi nhận', 'COD hoặc chuyển khoản'],
              ['shield-check', 'HACCP CODEX 2023', 'Hồ sơ công khai'],
              ['trees', 'Trang trại 200 ha', 'Đắk Lắk · bán hoang dã'],
            ].map(([icon, t, s]) => (
              <li key={t} className="flex items-start gap-3 rounded-xl border border-line bg-white p-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-cream text-brand-800"><Icon name={icon} size={17} /></span>
                <span className="leading-tight"><b className="block text-ink">{t}</b><small className="text-xs text-stone-500">{s}</small></span>
              </li>
            ))}
          </ul>
        </div>
      </Container>

      {/* ---------- Thông tin chi tiết */}
      <Container className="mt-14 grid gap-8 lg:grid-cols-[1fr_380px]">
        <InfoTabs product={product} honeyLine={honeyLine} />

        <aside id="bao-gia" className="grid scroll-mt-28 content-start gap-5 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-3xl bg-brand-800 p-6 text-white shadow-lift">
            <h2 className="font-display text-xl font-bold">{product.contactPrice ? 'Nhận báo giá' : 'Mua số lượng lớn?'}</h2>
            <p className="mt-1 mb-5 text-sm text-white/75">{product.contactPrice ? 'Để lại thông tin, Nhung Việt liên hệ trong giờ làm việc.' : 'Quà tặng doanh nghiệp, mua sỉ — để lại thông tin để nhận giá tốt.'}</p>
            <div className="rounded-2xl bg-white p-5 text-ink">
              <LeadForm type="bao-gia" productId={product.id} hideProduct compact source={'san-pham/' + product.id} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <a href={HOTLINE_HREF} className="flex flex-col items-center gap-1 rounded-2xl border border-line bg-white p-4 text-center text-sm font-semibold text-brand-800 shadow-card hover:shadow-lift">
              <Icon name="phone-call" size={20} /> {BRAND.hotline}
            </a>
            {ZALO_HREF ? (
              <a href={ZALO_HREF} target="_blank" rel="noopener" className="flex flex-col items-center gap-1 rounded-2xl border border-line bg-white p-4 text-center text-sm font-semibold text-sky-700 shadow-card hover:shadow-lift">
                <Icon name="message-circle" size={20} /> Chat Zalo
              </a>
            ) : null}
          </div>
        </aside>
      </Container>

      {/* ---------- Câu chuyện nguồn gốc */}
      <Container className="mt-16">
        <div className="grid overflow-hidden rounded-3xl bg-moss-800 text-white lg:grid-cols-[1fr_1.2fr]">
          <img src={IMG + 'trang-trai-dong-co.jpg'} alt="Đàn nai tại trang trại Tam Nông, Đắk Lắk" loading="lazy" className="h-56 w-full object-cover lg:h-full" />
          <div className="p-6 sm:p-10">
            <span className="kicker text-gold-300">Nguồn gốc rõ ràng</span>
            <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">Từ trang trại 200 ha đến tay anh/chị</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                ['trees', 'Trang trại', 'Nai nuôi bán hoang dã tại cao nguyên Đắk Lắk.', '/gioi-thieu#trang-trai'],
                ['factory', '13 công đoạn', 'Chế biến, thanh trùng, bảo ôn 15 ngày.', '/quy-trinh-san-xuat'],
                ['file-badge', 'Hồ sơ công khai', 'HACCP CODEX 2023, VietLabs, tự công bố.', '/ho-so-san-pham'],
              ].map(([icon, t, s, href]) => (
                <a key={t} href={href} className="group rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 transition hover:bg-white/10">
                  <Icon name={icon} size={22} className="text-gold-300" />
                  <b className="mt-2 block">{t}</b>
                  <small className="mt-1 block text-[13px] text-white/70">{s}</small>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-gold-300">Xem thêm <Icon name="arrow-right" size={12} /></span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </Container>

      {related.length ? (
        <Container className="mt-16">
          <SectionHead kicker="Có thể bạn quan tâm" title="Sản phẩm khác" action={<a href="/san-pham" className="btn btn-outline">Xem tất cả <Icon name="arrow-right" size={16} /></a>} />
          <ProductGrid items={related.slice(0, 4)} />
        </Container>
      ) : null}

      <StickyBuyBar product={product} />
    </>
  );
}

/** Chọn quy cách trong cùng dòng Nhung nai Mật ong (hộp 3 / 6 / 10 lọ). */
function Variants({ current, items }: { current: Product; items: Product[] }) {
  return (
    <div className="mt-6">
      <p className="mb-2 text-sm font-semibold text-ink">Chọn quy cách</p>
      <div className="grid grid-cols-3 gap-2">
        {items.map((v) => {
          const active = v.id === current.id;
          const jars = jarsOf(v);
          return (
            <a key={v.id} href={'/san-pham/' + v.id} aria-current={active ? 'true' : undefined}
              className={cx('relative rounded-2xl border-2 p-3 text-center transition', active ? 'border-brand-800 bg-brand-50' : 'border-line bg-white hover:border-brand-300')}>
              {jars === 6 ? <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-gold-500 px-2 py-0.5 text-[10px] font-bold whitespace-nowrap text-brand-950">Phổ biến</span> : null}
              <b className={cx('block font-display text-lg', active ? 'text-brand-800' : 'text-ink')}>Hộp {jars} lọ</b>
              {v.price > 0 ? (
                <>
                  <small className="block text-[13px] font-semibold text-wine-600">{money(v.price)}</small>
                  <small className="block text-[11px] text-stone-500">{money(Math.round(v.price / jars))}/lọ</small>
                </>
              ) : <small className="block text-[12px] text-stone-500">Liên hệ</small>}
              {active ? <Icon name="check-circle-2" size={16} className="absolute top-2 right-2 text-brand-800" /> : null}
            </a>
          );
        })}
      </div>
    </div>
  );
}

function BuyBox({ product, config }: { product: Product; config: ShopConfig | null | undefined }) {
  const [qty, setQty] = React.useState(1);
  React.useEffect(() => setQty(1), [product.id]);
  if (product.contactPrice) {
    return (
      <>
        <div className="mt-6 rounded-2xl border border-line bg-white p-5">
          <PriceTag price={0} large />
          <p className="mt-1 text-sm text-stone-500">Giá đang được cập nhật. Liên hệ để nhận báo giá theo số lượng.</p>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <a href="#bao-gia" className="btn btn-primary btn-lg"><Icon name="file-text" size={18} /> Yêu cầu báo giá</a>
          <a href={HOTLINE_HREF} className="btn btn-gold btn-lg"><Icon name="phone-call" size={18} /> Gọi {BRAND.hotline}</a>
        </div>
      </>
    );
  }
  const step = (d: number) => setQty((q) => Math.max(1, Math.min(99, q + d)));
  const total = product.price * qty;
  const freeFrom = config ? config.freeShipFrom : 0;
  const left = freeFrom > 0 ? Math.max(0, freeFrom - total) : 0;
  return (
    <div className="mt-6 rounded-3xl border border-line bg-white p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
        <span className="font-display text-[34px] leading-none font-bold text-wine-600">{money(product.price)}</span>
        {product.priceOld && product.priceOld > product.price ? (
          <>
            <span className="text-lg text-stone-400 line-through">{money(product.priceOld)}</span>
            <span className="rounded-md bg-wine-600 px-2 py-0.5 text-sm font-bold text-white">-{product.discountPercent}%</span>
          </>
        ) : null}
      </div>
      {product.priceOld && product.priceOld > product.price ? <p className="mt-1.5 text-sm text-moss-700">Tiết kiệm {money(product.priceOld - product.price)}</p> : null}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="flex h-12 items-center rounded-xl border border-line bg-cream" role="group" aria-label="Số lượng">
          <button type="button" className="grid h-12 w-11 place-items-center text-stone-600 hover:text-brand-800 disabled:opacity-40" disabled={qty <= 1} onClick={() => step(-1)} aria-label="Giảm"><Icon name="minus" size={16} /></button>
          <input
            value={qty}
            onChange={(e: any) => setQty(Math.max(1, Math.min(99, Number(e.target.value.replace(/\D/g, '')) || 1)))}
            inputMode="numeric"
            aria-label="Số lượng"
            className="h-12 w-12 bg-white text-center font-semibold outline-none"
          />
          <button type="button" className="grid h-12 w-11 place-items-center text-stone-600 hover:text-brand-800" onClick={() => step(1)} aria-label="Tăng"><Icon name="plus" size={16} /></button>
        </div>
        <div className="text-sm leading-tight text-stone-500">
          Tạm tính <b className="block text-base text-ink">{money(total)}</b>
        </div>
        <span className="ml-auto text-xs text-stone-400">Còn {product.stock} sản phẩm</span>
      </div>

      {freeFrom > 0 ? (
        <div className="mt-4">
          <div className="h-1.5 overflow-hidden rounded-full bg-cream-200">
            <div className="h-full rounded-full bg-gradient-to-r from-moss-500 to-moss-300 transition-all" style={{ width: Math.min(100, (total / freeFrom) * 100) + '%' }} />
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-moss-700">
            <Icon name="truck" size={14} /> {left > 0 ? <>Mua thêm <b>{money(left)}</b> để được miễn phí giao hàng</> : <b>Đơn này được miễn phí giao hàng</b>}
          </p>
        </div>
      ) : null}

      <div id="buy-actions" className="mt-5 grid gap-3 sm:grid-cols-2">
        <button type="button" className="btn btn-outline btn-lg" onClick={() => addToCart(product, qty)}>
          <Icon name="shopping-bag" size={18} /> Thêm vào giỏ
        </button>
        <button type="button" className="btn btn-primary btn-lg" onClick={() => { if (addToCart(product, qty, true)) navigate('/thanh-toan'); }}>
          Mua ngay <Icon name="arrow-right" size={18} />
        </button>
      </div>
    </div>
  );
}

/** Thanh mua nhanh cố định ở đáy màn hình điện thoại khi khối mua đã cuộn khỏi tầm nhìn. */
function StickyBuyBar({ product }: { product: Product }) {
  const [show, setShow] = React.useState(false);
  React.useEffect(() => {
    const on = () => {
      const el = document.getElementById('buy-actions');
      setShow(!!el && el.getBoundingClientRect().bottom < 0);
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => { window.removeEventListener('scroll', on); delete document.body.dataset.buybar; };
  }, [product.id]);
  React.useEffect(() => {
    if (show && !product.contactPrice) document.body.dataset.buybar = '1';
    else delete document.body.dataset.buybar;
  }, [show, product.contactPrice]);
  if (product.contactPrice) return null;
  return (
    <div className={cx('fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur transition-transform lg:hidden', show ? 'translate-y-0' : 'translate-y-full')}>
      <div className="flex items-center gap-3">
        <img src={product.thumb} alt="" className="h-11 w-11 rounded-lg border border-line object-cover" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[13px] text-stone-600">{product.name}</p>
          <b className="text-wine-600">{money(product.price)}</b>
        </div>
        <button type="button" aria-label="Thêm vào giỏ" className="grid h-11 w-11 place-items-center rounded-xl border border-brand-800 text-brand-800" onClick={() => addToCart(product, 1)}><Icon name="shopping-bag" size={18} /></button>
        <button type="button" className="btn btn-primary !py-2.5" onClick={() => { if (addToCart(product, 1, true)) navigate('/thanh-toan'); }}>Mua ngay</button>
      </div>
    </div>
  );
}

function Gallery({ product, extra }: { product: Product; extra: string[] }) {
  const images = [...(product.images.length ? product.images : [product.thumb]), ...extra.filter((x) => !product.images.includes(x))];
  const [active, setActive] = React.useState(0);
  const [zoom, setZoom] = React.useState(false);
  React.useEffect(() => setActive(0), [product.id]);
  const src = images[Math.min(active, images.length - 1)];
  return (
    <div className="lg:sticky lg:top-28 lg:self-start">
      <div className={cx('grid gap-3', images.length > 1 && 'sm:grid-cols-[76px_1fr]')}>
        {images.length > 1 ? (
          <div className="no-scrollbar order-2 flex gap-2 overflow-x-auto sm:order-1 sm:flex-col">
            {images.map((image, i) => (
              <button key={image + i} type="button" onClick={() => setActive(i)} aria-label={'Ảnh ' + (i + 1)}
                className={cx('h-[76px] w-[76px] shrink-0 overflow-hidden rounded-xl border-2 bg-white transition', i === active ? 'border-gold-500' : 'border-line opacity-70 hover:opacity-100')}>
                <img src={image} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        ) : null}
        <button type="button" onClick={() => setZoom(true)} aria-label="Phóng to ảnh"
          className="group relative order-1 aspect-square overflow-hidden rounded-3xl border border-line bg-white sm:order-2">
          <img src={src} alt={product.name} className="h-full w-full object-contain p-4 transition duration-500 group-hover:scale-[1.04]" />
          {product.discountPercent > 0 ? <span className="absolute top-4 left-4 rounded-lg bg-wine-600 px-2.5 py-1 text-sm font-bold text-white">-{product.discountPercent}%</span> : null}
          <span className="absolute right-4 bottom-4 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-brand-800 shadow-card opacity-0 transition group-hover:opacity-100"><Icon name="zoom-in" size={18} /></span>
        </button>
      </div>
      {zoom ? <DocZoom images={images} index={active} title={product.name} onChange={setActive} onClose={() => setZoom(false)} /> : null}
    </div>
  );
}

function InfoTabs({ product, honeyLine }: { product: Product; honeyLine: boolean }) {
  const specs = parseSpecs(product.specs);
  const tabs = [
    { key: 'mo-ta', label: 'Mô tả' },
    ...(specs.length ? [{ key: 'thong-so', label: 'Thông số' }] : []),
    ...(honeyLine ? [{ key: 'thanh-phan', label: 'Thành phần & dinh dưỡng' }, { key: 'cach-dung', label: 'Cách dùng & bảo quản' }] : []),
  ];
  const [tab, setTab] = React.useState(tabs[0].key);
  React.useEffect(() => setTab('mo-ta'), [product.id]);

  return (
    <section className="min-w-0 self-start overflow-hidden rounded-3xl border border-line bg-white shadow-card">
      <div role="tablist" aria-label="Thông tin sản phẩm" className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line bg-cream/60 px-3 pt-3">
        {tabs.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
            className={cx('shrink-0 rounded-t-xl px-4 py-3 text-sm font-semibold transition', tab === t.key ? 'bg-white text-brand-800 shadow-[0_-1px_0_0_#e8dfd0]' : 'text-stone-500 hover:text-brand-800')}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="p-6 sm:p-8" role="tabpanel">
        {tab === 'mo-ta' ? <Description text={product.description} /> : null}

        {tab === 'thong-so' ? (
          <dl className="divide-y divide-line overflow-hidden rounded-2xl border border-line text-[15px]">
            {specs.map(([k, v], i) => (
              <div key={k} className={cx('grid grid-cols-[130px_1fr] gap-3 px-4 py-3 sm:grid-cols-[180px_1fr]', i % 2 ? 'bg-white' : 'bg-cream/50')}>
                <dt className="text-stone-500">{k}</dt>
                <dd className="font-medium text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {tab === 'thanh-phan' ? (
          <div className="grid gap-8">
            <div className="grid gap-3 sm:grid-cols-3">
              {INGREDIENTS.map((it) => (
                <div key={it.name} className="rounded-2xl border border-line p-4">
                  <b className="font-display text-3xl text-gold-600">{it.share}</b>
                  <h3 className="mt-1 font-bold text-brand-800">{it.name}</h3>
                  <p className="mt-1 text-sm text-stone-600">{it.text}</p>
                </div>
              ))}
            </div>
            <div>
              <h3 className="mb-3 font-bold text-brand-800">Giá trị dinh dưỡng trung bình trong 100 g</h3>
              <table className="w-full max-w-md overflow-hidden rounded-xl text-sm">
                <tbody>
                  {NUTRITION.map(([k, v], i) => (
                    <tr key={k} className={i % 2 ? 'bg-white' : 'bg-cream'}>
                      <td className="px-4 py-2 text-stone-600">{k}</td>
                      <td className="px-4 py-2 text-right font-semibold">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {tab === 'cach-dung' ? (
          <div className="grid gap-6 sm:grid-cols-[1fr_220px]">
            <dl className="grid gap-4 text-[15px]">
              {[
                ['utensils', 'Cách dùng', USAGE.how],
                ['scale', 'Liều dùng', USAGE.dose],
                ['triangle-alert', 'Lưu ý', USAGE.caution],
                ['package', 'Bảo quản', USAGE.storage],
                ['calendar-clock', 'Hạn sử dụng', USAGE.shelfLife],
              ].map(([icon, k, v]) => (
                <div key={k} className="flex gap-3">
                  <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-lg', k === 'Lưu ý' ? 'bg-wine-50 text-wine-600' : 'bg-cream text-brand-800')}><Icon name={icon} size={17} /></span>
                  <div><dt className="font-bold text-brand-800">{k}</dt><dd className="text-stone-600">{v}</dd></div>
                </div>
              ))}
            </dl>
            <img src={USAGE.image} alt="Cách dùng Nhung nai Mật ong" loading="lazy" className="hidden h-full w-full rounded-2xl object-cover sm:block" />
          </div>
        ) : null}

        {tab === 'mo-ta' && /không phải là thuốc/i.test(product.description) ? null : (
          <p className="mt-8 flex gap-2 rounded-xl border border-wine-100 bg-wine-50 p-3 text-[13px] text-wine-700">
            <Icon name="info" size={16} className="mt-0.5 shrink-0" /> {FOOD_DISCLAIMER}
          </p>
        )}
      </div>
    </section>
  );
}

/** Mô tả là văn bản thường: dòng trống tách đoạn; dòng bắt đầu "- " thành danh sách; dòng kết thúc ":" thành tiêu đề nhỏ. */
function Description({ text }: { text: string }) {
  const blocks = String(text || '').trim().split(/\n\s*\n/).filter(Boolean);
  if (!blocks.length) return <p className="text-stone-500">Thông tin đang được cập nhật.</p>;
  return (
    <div className="grid gap-4 text-[15px] leading-relaxed text-stone-700">
      {blocks.map((block, i) => {
        const lines = block.split(/\n/).map((l) => l.trim()).filter(Boolean);
        if (lines.every((l) => l.startsWith('- '))) {
          return <ul key={i} className="list-disc space-y-1 pl-5">{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>;
        }
        return (
          <div key={i}>
            {lines.map((l, j) =>
              l.endsWith(':') && l.length < 60 ? <h3 key={j} className="font-bold text-brand-800">{l.slice(0, -1)}</h3> : <p key={j}>{l}</p>,
            )}
          </div>
        );
      })}
    </div>
  );
}
