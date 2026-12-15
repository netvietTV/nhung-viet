// Chi tiết sản phẩm /san-pham/:id — ảnh, giá (hoặc "Liên hệ báo giá"), thông số, mô tả, gọi / Zalo,
// form yêu cầu báo giá ngay trên trang, thông tin thành phần + cách dùng cho dòng Nhung nai Mật ong.

import { Icon } from '../../components/icon.tsx';
import { useLoad } from '../../hooks/use-load.ts';
import { BRAND, HOTLINE_HREF, ZALO_HREF } from '../../lib/brand.ts';
import { setSeo } from '../../lib/seo.ts';
import { navigate } from '../../lib/router.ts';
import { addToCart, money } from '../cart.ts';
import { FOOD_DISCLAIMER, NUTRITION } from '../../constants/nv-content.ts';
import type { PageProps } from '../../types/index.ts';
import { fetchProduct, parseSpecs } from '../api.ts';
import type { Product } from '../api.ts';
import { LeadForm } from '../components/lead-form.tsx';
import { ProductGrid } from '../components/product.tsx';
import { Container, ErrorState, Loading, PriceTag, SectionHead, cx } from '../components/ui.tsx';
import { IngredientsSection, UsageSection } from './home.tsx';

export default function ProductPage({ params }: PageProps) {
  const { data, error, loading, reload } = useLoad<{ product: Product; related: Product[] }>(() => fetchProduct(params.id || ''), [params.id]);

  React.useEffect(() => {
    if (!data) return;
    const p = data.product;
    setSeo({ title: p.name, description: p.short || p.description.slice(0, 160), image: p.thumb, type: 'product', path: '/san-pham/' + p.id });
  }, [data]);

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error || 'Không tìm thấy sản phẩm.'} onRetry={reload} />;
  const { product, related } = data;
  const honeyLine = product.categorySlug === 'nhung-nai-mat-ong';

  return (
    <>
      <Container className="pt-6">
        <nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1.5 text-[13px] text-stone-500">
          <a href="/" className="hover:text-brand-800">Trang chủ</a>
          <Icon name="chevron-right" size={13} />
          <a href="/san-pham" className="hover:text-brand-800">Sản phẩm</a>
          <Icon name="chevron-right" size={13} />
          <span className="line-clamp-1 text-ink">{product.name}</span>
        </nav>

        <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_1fr] lg:gap-12">
          <Gallery product={product} />

          <div>
            <span className="text-sm font-semibold text-gold-600">{product.brand}</span>
            <h1 className="mt-2 font-display text-[28px] leading-tight font-bold text-brand-800 sm:text-[34px]">{product.name}</h1>
            {product.badge ? <span className="mt-3 inline-block rounded-md bg-brand-800 px-2.5 py-1 text-xs font-bold tracking-wide text-gold-200 uppercase">{product.badge}</span> : null}
            {product.short ? <p className="mt-4 text-[15.5px] text-stone-600">{product.short}</p> : null}

            <BuyBox product={product} />

            <Specs specs={product.specs} />

            <p className="mt-5 flex gap-2 rounded-xl border border-wine-100 bg-wine-50 p-3 text-[13px] text-wine-700">
              <Icon name="info" size={16} className="mt-0.5 shrink-0" /> {FOOD_DISCLAIMER}
            </p>
          </div>
        </div>

        <div className="mt-14 grid gap-8 lg:grid-cols-[1fr_400px]">
          <section className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8">
            <h2 className="font-display text-2xl font-bold text-brand-800">Thông tin sản phẩm</h2>
            <span className="gold-rule mt-2 mb-5 bg-gold-500" />
            <Description text={product.description} />
            {honeyLine ? (
              <div className="mt-8">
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
            ) : null}
          </section>

          <aside id="bao-gia" className="scroll-mt-28 self-start rounded-3xl bg-brand-800 p-6 text-white shadow-lift sm:p-7">
            <h2 className="font-display text-2xl font-bold">{product.contactPrice ? 'Nhận báo giá' : 'Mua số lượng lớn?'}</h2>
            <p className="mt-1 mb-5 text-sm text-white/75">{product.contactPrice ? 'Để lại thông tin, Nhung Việt liên hệ trong giờ làm việc.' : 'Đặt quà tặng doanh nghiệp, mua sỉ — để lại thông tin để nhận giá tốt.'}</p>
            <div className="rounded-2xl bg-white p-5 text-ink">
              <LeadForm type="bao-gia" productId={product.id} hideProduct compact source={'san-pham/' + product.id} />
            </div>
          </aside>
        </div>
      </Container>

      {honeyLine ? (
        <>
          <IngredientsSection />
          <UsageSection />
        </>
      ) : null}

      {related.length ? (
        <Container className="mt-20">
          <SectionHead kicker="Có thể bạn quan tâm" title="Sản phẩm khác" />
          <ProductGrid items={related.slice(0, 4)} />
        </Container>
      ) : null}
    </>
  );
}

function BuyBox({ product }: { product: Product }) {
  const [qty, setQty] = React.useState(1);
  if (product.contactPrice) {
    return (
      <>
        <div className="mt-5 rounded-2xl bg-cream-200 p-5">
          <PriceTag price={0} large />
          <p className="mt-1 text-sm text-stone-500">Giá đang được cập nhật. Liên hệ để nhận báo giá theo số lượng.</p>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <a href="#bao-gia" className="btn btn-primary btn-lg"><Icon name="file-text" size={18} /> Yêu cầu báo giá</a>
          <a href={HOTLINE_HREF} className="btn btn-gold btn-lg"><Icon name="phone-call" size={18} /> Gọi {BRAND.hotline}</a>
        </div>
      </>
    );
  }
  const step = (d: number) => setQty((q) => Math.max(1, Math.min(99, q + d)));
  return (
    <>
      <div className="mt-5 rounded-2xl bg-cream-200 p-5">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="font-display text-3xl font-bold text-wine-600">{money(product.price)}</span>
          {product.priceOld && product.priceOld > product.price ? (
            <>
              <span className="text-lg text-stone-400 line-through">{money(product.priceOld)}</span>
              <span className="rounded-md bg-wine-600 px-2 py-0.5 text-sm font-bold text-white">-{product.discountPercent}%</span>
            </>
          ) : null}
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-moss-700"><Icon name="truck" size={15} /> Miễn phí giao hàng cho đơn từ 1.000.000₫ · Thanh toán khi nhận hàng</p>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="flex h-12 items-center rounded-xl border border-line bg-white" role="group" aria-label="Số lượng">
          <button type="button" className="grid h-12 w-11 place-items-center text-stone-600 hover:text-brand-800" onClick={() => step(-1)} aria-label="Giảm"><Icon name="minus" size={16} /></button>
          <input
            value={qty}
            onChange={(e: any) => setQty(Math.max(1, Math.min(99, Number(e.target.value.replace(/\D/g, '')) || 1)))}
            inputMode="numeric"
            aria-label="Số lượng"
            className="h-12 w-12 border-x border-line text-center font-semibold outline-none"
          />
          <button type="button" className="grid h-12 w-11 place-items-center text-stone-600 hover:text-brand-800" onClick={() => step(1)} aria-label="Tăng"><Icon name="plus" size={16} /></button>
        </div>
        <span className="text-sm text-stone-500">Còn {product.stock} sản phẩm</span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button type="button" className="btn btn-outline btn-lg" onClick={() => addToCart(product, qty)}>
          <Icon name="shopping-bag" size={18} /> Thêm vào giỏ
        </button>
        <button type="button" className="btn btn-primary btn-lg" onClick={() => { if (addToCart(product, qty, true)) navigate('/thanh-toan'); }}>
          Mua ngay
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-brand-800">
        <a href={HOTLINE_HREF} className="inline-flex items-center gap-1.5 hover:text-gold-600"><Icon name="phone-call" size={15} /> Gọi {BRAND.hotline}</a>
        <a href={ZALO_HREF} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 hover:text-gold-600"><Icon name="message-circle" size={15} /> Chat Zalo</a>
        <a href="#bao-gia" className="inline-flex items-center gap-1.5 hover:text-gold-600"><Icon name="gift" size={15} /> Mua số lượng lớn</a>
      </div>
    </>
  );
}

function Gallery({ product }: { product: Product }) {
  const images = product.images.length ? product.images : [product.thumb];
  const [active, setActive] = React.useState(0);
  const src = images[Math.min(active, images.length - 1)];
  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-3xl border border-line bg-white">
        <img src={src} alt={product.name} className="h-full w-full object-contain" />
        {product.discountPercent > 0 ? <span className="absolute top-4 left-4 rounded-md bg-wine-600 px-2.5 py-1 text-sm font-bold text-white">-{product.discountPercent}%</span> : null}
      </div>
      {images.length > 1 ? (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {images.map((image, i) => (
            <button
              key={image + i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={'Ảnh ' + (i + 1)}
              className={cx('h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-white', i === active ? 'border-gold-500' : 'border-transparent opacity-70 hover:opacity-100')}
            >
              <img src={image} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Specs({ specs }: { specs: string }) {
  const rows = parseSpecs(specs);
  if (!rows.length) return null;
  return (
    <dl className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[140px_1fr] gap-3 px-4 py-2.5 sm:grid-cols-[170px_1fr]">
          <dt className="text-stone-500">{k}</dt>
          <dd className="font-medium">{v}</dd>
        </div>
      ))}
    </dl>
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
