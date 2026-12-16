// Mua hàng không cần tài khoản: /gio-hang, /thanh-toan, /don-hang/:code?sdt=, /tra-cuu-don-hang.
// Giỏ hàng: src/site/cart.ts (localStorage). Đơn hàng: server/routes/shop.js.

import { getSession, subscribeSession } from '../../features/auth/store.ts';
import { Icon } from '../../components/icon.tsx';
import { useLoad } from '../../hooks/use-load.ts';
import { useStore } from '../../hooks/use-store.ts';
import { errorMessage } from '../../lib/api.ts';
import { BRAND, HOTLINE_HREF, ZALO_HREF } from '../../lib/brand.ts';
import { navigate } from '../../lib/router.ts';
import { setSeo } from '../../lib/seo.ts';
import type { PageProps } from '../../types/index.ts';
import { createOrder, fetchOrder, fetchProducts, fetchShopConfig } from '../api.ts';
import type { Order, Product, ShopConfig } from '../api.ts';
import { addToCart, clearCart, getCart, money, refreshCart, removeFromCart, restoreLine, setQty, subscribeCart, swapLine } from '../cart.ts';
import type { CartLine } from '../cart.ts';
import { toast } from '../../features/toast/store.ts';
import { Container, Empty, ErrorState, Loading, cx } from '../components/ui.tsx';

const PHONE_RE = /^(\+?84|0)\d{8,10}$/;
const STEPS = ['Giỏ hàng', 'Thông tin giao hàng', 'Hoàn tất'];

function Steps({ current }: { current: number }) {
  return (
    <ol className="mx-auto mb-8 flex max-w-xl items-center justify-between gap-2 text-sm">
      {STEPS.map((label, i) => (
        <React.Fragment key={label}>
          {i > 0 ? <span className={cx('h-px flex-1', i <= current ? 'bg-brand-700' : 'bg-line')} /> : null}
          <li className="flex items-center gap-2">
            <span className={cx('grid h-8 w-8 place-items-center rounded-full text-sm font-bold', i < current ? 'bg-brand-700 text-white' : i === current ? 'bg-gold-500 text-brand-950' : 'bg-white text-stone-400 ring-1 ring-line')}>
              {i < current ? <Icon name="check" size={15} /> : i + 1}
            </span>
            <span className={cx('hidden font-semibold sm:inline', i === current ? 'text-brand-800' : 'text-stone-500')}>{label}</span>
          </li>
        </React.Fragment>
      ))}
    </ol>
  );
}

function useShopConfig(): ShopConfig {
  const { data } = useLoad<ShopConfig>(() => fetchShopConfig(), []);
  return data || { shippingFee: 30000, freeShipFrom: 1000000, payments: { cod: 'Thanh toán khi nhận hàng (COD)', bank: 'Chuyển khoản ngân hàng' } };
}

// ------------------------------------------------------------------ /gio-hang
const jarsOf = (name: string) => Number((name.match(/(\d+)\s*lọ/i) || [])[1]) || 0;

export function CartPage() {
  const lines = useStore(subscribeCart, getCart);
  const config = useShopConfig();
  const [catalog, setCatalog] = React.useState<Product[]>([]);
  const [removed, setRemoved] = React.useState<{ line: CartLine; index: number } | null>(null);
  React.useEffect(() => setSeo({ title: 'Giỏ hàng | Nhung Việt', noindex: true }), []);
  // Cập nhật giá / bỏ sản phẩm đã ngừng bán; danh sách này cũng dùng cho gợi ý mua kèm.
  React.useEffect(() => {
    fetchProducts({ pageSize: 40 }).then((list) => {
      const items = list.items || [];
      setCatalog(items);
      if (!getCart().length) return;
      const dropped = refreshCart(items);
      if (dropped) toast(dropped + ' sản phẩm trong giỏ đã ngừng bán hoặc chưa có giá và đã được bỏ ra.', 'err');
    }).catch(() => {});
  }, []);
  React.useEffect(() => {
    if (!removed) return;
    const t = setTimeout(() => setRemoved(null), 6000);
    return () => clearTimeout(t);
  }, [removed]);

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const saved = lines.reduce((s, l) => s + (l.priceOld && l.priceOld > l.price ? (l.priceOld - l.price) * l.qty : 0), 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const ship = subtotal >= config.freeShipFrom || subtotal <= 0 ? 0 : config.shippingFee;
  const missing = Math.max(0, config.freeShipFrom - subtotal);
  const inCart = new Set(lines.map((l) => l.id));
  const hasGift = lines.some((l) => jarsOf(l.name) > 0);
  // Đã có hộp quà → gợi ý sản phẩm khác dòng (gợi ý đổi hộp lớn hơn nằm ngay trên dòng hàng).
  const suggestions = catalog.filter((p) => p.price > 0 && !inCart.has(p.id) && !(hasGift && jarsOf(p.name) > 0)).slice(0, 3);
  // Thanh "Đặt hàng" cố định trên điện thoại → đẩy nút Zalo/Gọi lên.
  React.useEffect(() => {
    if (lines.length) document.body.dataset.buybar = '1'; else delete document.body.dataset.buybar;
    return () => { delete document.body.dataset.buybar; };
  }, [lines.length]);
  const gifts = catalog.filter((p) => jarsOf(p.name) > 0 && p.price > 0).sort((a, b) => jarsOf(a.name) - jarsOf(b.name));

  const remove = (l: CartLine) => {
    setRemoved({ line: l, index: lines.findIndex((x) => x.id === l.id) });
    removeFromCart(l.id);
  };

  /** Gợi ý đổi sang hộp lớn hơn trong cùng dòng hộp quà, nếu giá mỗi lọ rẻ hơn. */
  const upgradeFor = (l: CartLine) => {
    const jars = jarsOf(l.name);
    if (!jars) return null;
    const bigger = gifts.find((p) => jarsOf(p.name) > jars && !inCart.has(p.id));
    if (!bigger) return null;
    const perNow = l.price / jars;
    const perNew = bigger.price / jarsOf(bigger.name);
    return perNew < perNow ? { product: bigger, save: Math.round(perNow - perNew) } : null;
  };

  return (
    <>
      <section className="border-b border-line bg-cream-200/60">
        <Container className="py-8">
          <Steps current={0} />
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h1 className="font-display text-[28px] font-bold text-brand-800 sm:text-[34px]">Giỏ hàng của bạn</h1>
            {lines.length ? <span className="text-sm text-stone-500">{count} sản phẩm · {lines.length} loại</span> : null}
          </div>
        </Container>
      </section>

      <Container className="py-8 pb-28 lg:pb-12">
        {removed ? (
          <div role="status" className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-sm shadow-card animate-fade-in">
            <span className="min-w-0 truncate">Đã bỏ <b>{removed.line.name}</b> khỏi giỏ.</span>
            <button type="button" className="shrink-0 font-semibold text-brand-800 underline" onClick={() => { restoreLine(removed.line, removed.index); setRemoved(null); }}>Hoàn tác</button>
          </div>
        ) : null}

        {!lines.length ? (
          <div className="grid gap-10">
            <div className="rounded-3xl border border-line bg-white px-6 py-12 text-center shadow-card">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-cream text-brand-800"><Icon name="shopping-bag" size={30} /></span>
              <h2 className="mt-4 font-display text-2xl font-bold text-brand-800">Giỏ hàng đang trống</h2>
              <p className="mt-1 text-stone-600">Chọn hộp quà Nhung nai Mật ong hoặc các sản phẩm Nhung Việt khác.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <a href="/san-pham" className="btn btn-primary">Xem sản phẩm</a>
                <a href="/tra-cuu-don-hang" className="btn btn-outline">Tra cứu đơn đã đặt</a>
              </div>
            </div>
            {gifts.length ? (
              <div>
                <h2 className="mb-4 font-display text-xl font-bold text-brand-800">Hộp quà được chọn nhiều</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  {gifts.map((p) => <SuggestCard key={p.id} product={p} />)}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">
            <div className="grid gap-4">
              {/* Thanh miễn phí giao hàng */}
              <div className={cx('rounded-2xl p-4 ring-1', missing > 0 ? 'bg-white ring-line' : 'bg-moss-50 ring-moss-200')}>
                <p className="flex items-center gap-2 text-[15px]">
                  <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full', missing > 0 ? 'bg-gold-100 text-gold-700' : 'bg-moss-600 text-white')}><Icon name={missing > 0 ? 'truck' : 'check'} size={16} /></span>
                  {missing > 0 ? <span>Mua thêm <b className="text-wine-600">{money(missing)}</b> để được <b>miễn phí giao hàng</b></span> : <b className="text-moss-800">Đơn hàng được miễn phí giao hàng</b>}
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-cream-200">
                  <div className="h-full rounded-full bg-gradient-to-r from-moss-500 to-gold-400 transition-all duration-500" style={{ width: Math.min(100, (subtotal / Math.max(config.freeShipFrom, 1)) * 100) + '%' }} />
                </div>
              </div>

              <ul className="grid gap-3">
                {lines.map((l) => {
                  const up = upgradeFor(l);
                  const href = '/san-pham/' + encodeURIComponent(l.id);
                  return (
                    <li key={l.id} className="rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5">
                      <div className="flex gap-4">
                        <a href={href} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-white sm:h-28 sm:w-28">
                          <img src={l.thumb} alt={l.name} className="h-full w-full object-contain p-1" />
                        </a>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-3">
                            <a href={href} className="line-clamp-2 font-semibold leading-snug hover:text-brand-800">{l.name}</a>
                            <button type="button" onClick={() => remove(l)} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-stone-400 hover:bg-wine-50 hover:text-wine-600" aria-label={'Bỏ ' + l.name} title="Bỏ khỏi giỏ">
                              <Icon name="x" size={17} />
                            </button>
                          </div>
                          <div className="mt-1 flex flex-wrap items-baseline gap-2 text-sm">
                            <span className="font-semibold text-wine-600">{money(l.price)}</span>
                            {l.priceOld && l.priceOld > l.price ? <span className="text-stone-400 line-through">{money(l.priceOld)}</span> : null}
                            {jarsOf(l.name) ? <span className="text-xs text-stone-500">· {money(Math.round(l.price / jarsOf(l.name)))}/lọ</span> : null}
                          </div>
                          <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                            <div className="flex h-10 items-center rounded-xl border border-line bg-cream" role="group" aria-label="Số lượng">
                              <button type="button" className="grid h-10 w-9 place-items-center text-stone-600 hover:text-brand-800" onClick={() => (l.qty > 1 ? setQty(l.id, l.qty - 1) : remove(l))} aria-label="Giảm"><Icon name={l.qty > 1 ? 'minus' : 'trash-2'} size={14} /></button>
                              <span className="grid h-10 w-10 place-items-center bg-white font-semibold">{l.qty}</span>
                              <button type="button" className="grid h-10 w-9 place-items-center text-stone-600 hover:text-brand-800" onClick={() => setQty(l.id, l.qty + 1)} aria-label="Tăng"><Icon name="plus" size={14} /></button>
                            </div>
                            <b className="font-display text-lg text-ink">{money(l.price * l.qty)}</b>
                          </div>
                        </div>
                      </div>
                      {up ? (
                        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-gold-50 px-4 py-3 text-sm ring-1 ring-gold-200">
                          <span className="flex min-w-0 items-start gap-2 text-gold-800">
                            <Icon name="sparkles" size={16} className="mt-0.5 shrink-0" />
                            <span>Đổi sang <b>Hộp {jarsOf(up.product.name)} lọ</b>, rẻ hơn {money(up.save)}/lọ</span>
                          </span>
                          <button type="button" className="shrink-0 font-semibold text-brand-800 underline" onClick={() => { swapLine(l.id, up.product); toast('Đã đổi sang ' + up.product.name, 'ok'); }}>Đổi ngay</button>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-sm">
                <a href="/san-pham" className="inline-flex items-center gap-1 font-semibold text-brand-800 hover:text-gold-600"><Icon name="arrow-left" size={15} /> Tiếp tục mua sắm</a>
                <button type="button" className="text-stone-500 hover:text-wine-600" onClick={() => { if (confirm('Xóa toàn bộ giỏ hàng?')) clearCart(); }}>Xóa tất cả</button>
              </div>

              {suggestions.length ? (
                <div className="mt-6">
                  <h2 className="mb-3 font-display text-lg font-bold text-brand-800">Thường được mua kèm</h2>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {suggestions.map((p) => <SuggestCard key={p.id} product={p} compact />)}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Tóm tắt */}
            <div className="grid gap-4 lg:sticky lg:top-28">
              <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
                <h2 className="font-display text-lg font-bold text-brand-800">Tóm tắt đơn hàng</h2>
                <dl className="mt-4 grid gap-2.5 text-[15px]">
                  <div className="flex justify-between"><dt className="text-stone-600">Tạm tính ({count} sản phẩm)</dt><dd className="font-semibold">{money(subtotal)}</dd></div>
                  {saved > 0 ? <div className="flex justify-between text-moss-700"><dt>Đã tiết kiệm</dt><dd className="font-semibold">−{money(saved)}</dd></div> : null}
                  <div className="flex justify-between"><dt className="text-stone-600">Phí giao hàng</dt><dd className={cx('font-semibold', !ship && 'text-moss-700')}>{ship ? money(ship) : 'Miễn phí'}</dd></div>
                  <div className="mt-2 flex items-baseline justify-between border-t border-dashed border-line pt-3">
                    <dt className="font-bold">Tổng cộng</dt>
                    <dd className="font-display text-[26px] font-bold text-wine-600">{money(subtotal + ship)}</dd>
                  </div>
                </dl>
                <a href="/thanh-toan" className="btn btn-primary btn-lg mt-5 w-full">Tiến hành đặt hàng <Icon name="arrow-right" size={17} /></a>
                <ul className="mt-5 grid gap-2 text-[13px] text-stone-600">
                  <li className="flex items-center gap-2"><Icon name="user-round-check" size={15} className="text-moss-600" /> Không cần tạo tài khoản</li>
                  <li className="flex items-center gap-2"><Icon name="hand-coins" size={15} className="text-moss-600" /> Thanh toán khi nhận hàng hoặc chuyển khoản</li>
                  <li className="flex items-center gap-2"><Icon name="phone-call" size={15} className="text-moss-600" /> Nhân viên gọi xác nhận trước khi giao</li>
                </ul>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-brand-800 p-4 text-white">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-gold-300"><Icon name="headset" size={19} /></span>
                <span className="min-w-0 flex-1 text-sm leading-tight">Cần tư vấn chọn quà?<b className="block text-base">{BRAND.hotline}</b></span>
                <a href={HOTLINE_HREF} className="btn btn-gold !px-4 !py-2">Gọi</a>
              </div>
            </div>
          </div>
        )}
      </Container>

      {lines.length ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1 leading-tight">
              <small className="text-xs text-stone-500">Tổng cộng{ship ? '' : ' · miễn phí giao'}</small>
              <b className="block font-display text-xl text-wine-600">{money(subtotal + ship)}</b>
            </div>
            <a href="/thanh-toan" className="btn btn-primary">Đặt hàng <Icon name="arrow-right" size={16} /></a>
          </div>
        </div>
      ) : null}
    </>
  );
}

function SuggestCard({ product, compact = false }: { product: Product; compact?: boolean }) {
  const href = '/san-pham/' + encodeURIComponent(product.id);
  return (
    <div className={cx('group flex items-center gap-3 rounded-2xl border border-line bg-white p-3 shadow-card transition hover:shadow-lift', !compact && 'sm:flex-col sm:items-stretch sm:p-4')}>
      <a href={href} className={cx('shrink-0 overflow-hidden rounded-xl bg-white', compact ? 'h-16 w-16' : 'h-20 w-20 sm:aspect-square sm:h-auto sm:w-full')}>
        <img src={product.thumb} alt={product.name} loading="lazy" className="h-full w-full object-contain transition duration-500 group-hover:scale-105" />
      </a>
      <div className="min-w-0 flex-1">
        <a href={href} className="line-clamp-2 text-sm leading-snug font-semibold hover:text-brand-800">{product.name}</a>
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-wine-600">{money(product.price)}</span>
          <button type="button" onClick={() => addToCart(product)} aria-label={'Thêm ' + product.name}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-800 text-gold-300 transition hover:scale-105"><Icon name="plus" size={15} /></button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ /thanh-toan
/** 34 tỉnh / thành phố (sau sắp xếp đơn vị hành chính 2025). */
const PROVINCES = [
  'TP. Hồ Chí Minh', 'Hà Nội', 'Hải Phòng', 'Đà Nẵng', 'Cần Thơ', 'Huế',
  'An Giang', 'Bắc Ninh', 'Cà Mau', 'Cao Bằng', 'Đắk Lắk', 'Điện Biên', 'Đồng Nai', 'Đồng Tháp', 'Gia Lai', 'Hà Tĩnh',
  'Hưng Yên', 'Khánh Hòa', 'Lai Châu', 'Lâm Đồng', 'Lạng Sơn', 'Lào Cai', 'Nghệ An', 'Ninh Bình', 'Phú Thọ', 'Quảng Ngãi',
  'Quảng Ninh', 'Quảng Trị', 'Sơn La', 'Tây Ninh', 'Thái Nguyên', 'Thanh Hóa', 'Tuyên Quang', 'Vĩnh Long',
];
const NOTE_CHIPS = ['Gọi trước khi giao', 'Giao giờ hành chính', 'Gói quà tặng', 'Cần xuất hoá đơn công ty'];
const ADDRESS_KEY = 'nv-checkout-address-v1';
const EMPTY_FORM = { name: '', phone: '', email: '', street: '', ward: '', province: '', note: '', payment: 'cod' };
type FormKey = keyof typeof EMPTY_FORM;

function loadSavedAddress(): Partial<typeof EMPTY_FORM> {
  try { return JSON.parse(localStorage.getItem(ADDRESS_KEY) || '{}') || {}; } catch (_) { return {}; }
}

function Field({ label, error, hint, className = '', children }: { label: string; error?: string; hint?: string; className?: string; children: any }) {
  return (
    <label className={cx('grid content-start gap-1.5', className)}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <small className="flex items-center gap-1 text-[12.5px] text-wine-600"><Icon name="circle-alert" size={13} /> {error}</small> : hint ? <small className="text-[12.5px] text-stone-500">{hint}</small> : null}
    </label>
  );
}

function SectionCard({ no, title, sub, children }: { no: number; title: string; sub?: any; children: any }) {
  return (
    <section className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-7">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-800 text-sm font-bold text-gold-300">{no}</span>
        <div>
          <h2 className="font-display text-xl font-bold text-brand-800">{title}</h2>
          {sub ? <p className="mt-0.5 text-sm text-stone-500">{sub}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

export function CheckoutPage() {
  const lines = useStore(subscribeCart, getCart);
  const config = useShopConfig();
  const [form, setForm] = React.useState(() => ({ ...EMPTY_FORM, ...loadSavedAddress() }));
  const [remember, setRemember] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [errors, setErrors] = React.useState<Partial<Record<FormKey, string>>>({});
  const session = useStore(subscribeSession, getSession);
  React.useEffect(() => setSeo({ title: 'Thanh toán | Nhung Việt', noindex: true }), []);
  // Lấy tên / ảnh / giá mới nhất trước khi đặt (server vẫn tính lại giá khi tạo đơn).
  React.useEffect(() => {
    if (!getCart().length) return;
    fetchProducts({ pageSize: 40 }).then((list) => {
      const dropped = refreshCart(list.items || []);
      if (dropped) toast(dropped + ' sản phẩm trong giỏ đã ngừng bán hoặc chưa có giá và đã được bỏ ra.', 'err');
    }).catch(() => {});
  }, []);
  // Đã đăng nhập: điền sẵn họ tên / SĐT / email (không ghi đè chữ khách đã gõ).
  React.useEffect(() => {
    const u = session.user;
    if (!u) return;
    setForm((f) => ({ ...f, name: f.name || u.name || '', phone: f.phone || u.phone || '', email: f.email || u.email || '' }));
  }, [session.user && session.user.id]);
  React.useEffect(() => {
    if (lines.length) document.body.dataset.buybar = '1'; else delete document.body.dataset.buybar;
    return () => { delete document.body.dataset.buybar; };
  }, [lines.length]);

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const saved = lines.reduce((s, l) => s + (l.priceOld && l.priceOld > l.price ? (l.priceOld - l.price) * l.qty : 0), 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const ship = subtotal >= config.freeShipFrom || subtotal <= 0 ? 0 : config.shippingFee;
  const missing = Math.max(0, config.freeShipFrom - subtotal);
  const set = (key: FormKey) => (e: any) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: '' }));
  };
  const toggleNote = (chip: string) => setForm((f) => {
    const parts = f.note.split(/\s*;\s*/).filter(Boolean);
    const next = parts.includes(chip) ? parts.filter((p) => p !== chip) : [...parts, chip];
    return { ...f, note: next.join('; ') };
  });

  if (!lines.length) {
    return (
      <Container className="py-10">
        <Empty icon="shopping-bag" title="Giỏ hàng đang trống" sub="Thêm sản phẩm vào giỏ trước khi đặt hàng." action={<a href="/san-pham" className="btn btn-primary">Xem sản phẩm</a>} />
      </Container>
    );
  }

  const validate = () => {
    const phone = form.phone.replace(/[\s.()-]/g, '');
    const next: Partial<Record<FormKey, string>> = {};
    if (form.name.trim().length < 2) next.name = 'Vui lòng nhập họ tên người nhận.';
    if (!PHONE_RE.test(phone)) next.phone = 'Số điện thoại chưa đúng (VD: 0938 133 830).';
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Email chưa đúng định dạng.';
    if (form.street.trim().length < 4) next.street = 'Nhập số nhà và tên đường.';
    if (form.ward.trim().length < 2) next.ward = 'Nhập phường / xã.';
    if (!form.province) next.province = 'Chọn tỉnh / thành phố.';
    return { next, phone };
  };

  const submit = async (e: any) => {
    e.preventDefault();
    setError('');
    const { next, phone } = validate();
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      const el = document.querySelector('[name="' + first + '"]') as HTMLElement | null;
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus({ preventScroll: true }); }
      return;
    }
    const address = [form.street.trim(), form.ward.trim(), form.province].filter(Boolean).join(', ');
    setBusy(true);
    try {
      const result = await createOrder({
        items: lines.map((l) => ({ id: l.id, qty: l.qty })),
        name: form.name.trim(), phone, email: form.email.trim(), address, note: form.note.trim(), payment: form.payment,
      });
      try {
        if (remember) localStorage.setItem(ADDRESS_KEY, JSON.stringify({ name: form.name.trim(), phone, email: form.email.trim(), street: form.street.trim(), ward: form.ward.trim(), province: form.province }));
        else localStorage.removeItem(ADDRESS_KEY);
      } catch (_) { /* bỏ qua */ }
      clearCart();
      navigate('/don-hang/' + result.code + '?sdt=' + encodeURIComponent(result.phone) + '&moi=1');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  const inputCls = (key: FormKey) => cx('field-input', errors[key] && '!border-wine-400 !ring-wine-100');

  return (
    <>
      <section className="border-b border-line bg-cream-200/60">
        <Container className="py-8">
          <Steps current={1} />
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h1 className="font-display text-[28px] font-bold text-brand-800 sm:text-[34px]">Thông tin đặt hàng</h1>
            <span className="inline-flex items-center gap-1.5 text-sm text-stone-500"><Icon name="lock" size={14} /> Thông tin chỉ dùng để giao hàng</span>
          </div>
        </Container>
      </section>

      <Container className="py-8 pb-28 lg:pb-12">
        <form id="checkout-form" onSubmit={submit} className="grid items-start gap-8 lg:grid-cols-[1fr_400px]" noValidate>
          <div className="grid gap-5">
            {!session.user ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-4 text-sm ring-1 ring-line">
                <span className="flex items-center gap-2 text-stone-600"><Icon name="user-round" size={16} className="text-gold-600" /> Đã có tài khoản? Đăng nhập để lưu đơn và theo dõi trong mục Tài khoản.</span>
                <a href="/dang-nhap?next=%2Fthanh-toan" className="font-semibold text-brand-800 underline">Đăng nhập</a>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-2xl bg-moss-50 px-5 py-4 text-sm text-moss-800 ring-1 ring-moss-200">
                <Icon name="badge-check" size={16} /> Đơn sẽ được lưu vào <a href="/tai-khoan" className="font-semibold underline">tài khoản của anh/chị</a>.
              </div>
            )}

            <SectionCard no={1} title="Người nhận" sub="Nhung Việt gọi số này để xác nhận đơn trước khi giao.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Họ tên *" error={errors.name}><input name="name" className={inputCls('name')} autoComplete="name" value={form.name} onChange={set('name')} placeholder="Nguyễn Văn A" /></Field>
                <Field label="Số điện thoại *" error={errors.phone}><input name="phone" className={inputCls('phone')} autoComplete="tel" inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="0938 133 830" /></Field>
                <Field label="Email" error={errors.email} hint="Không bắt buộc — để nhận thông tin đơn hàng." className="sm:col-span-2"><input name="email" className={inputCls('email')} type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="ten@email.com" /></Field>
              </div>
            </SectionCard>

            <SectionCard no={2} title="Địa chỉ giao hàng" sub="Giao hàng toàn quốc.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Số nhà, tên đường *" error={errors.street} className="sm:col-span-2"><input name="street" className={inputCls('street')} autoComplete="address-line1" value={form.street} onChange={set('street')} placeholder="VD: 59 đường số 03, Thăng Long Home Hưng Phú" /></Field>
                <Field label="Phường / Xã *" error={errors.ward}><input name="ward" className={inputCls('ward')} autoComplete="address-level3" value={form.ward} onChange={set('ward')} placeholder="VD: Phường Tam Bình" /></Field>
                <Field label="Tỉnh / Thành phố *" error={errors.province}>
                  <select name="province" className={inputCls('province')} value={form.province} onChange={set('province')} autoComplete="address-level1">
                    <option value="">— Chọn tỉnh / thành —</option>
                    {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </Field>
                <div className="grid content-start gap-1.5 sm:col-span-2">
                  <span className="field-label">Ghi chú cho đơn hàng</span>
                  <div className="flex flex-wrap gap-2">
                    {NOTE_CHIPS.map((chip) => {
                      const on = form.note.split(/\s*;\s*/).includes(chip);
                      return (
                        <button key={chip} type="button" onClick={() => toggleNote(chip)} aria-pressed={on}
                          className={cx('inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition', on ? 'border-brand-800 bg-brand-800 text-white' : 'border-line bg-white text-stone-600 hover:border-brand-300')}>
                          <Icon name={on ? 'check' : 'plus'} size={13} /> {chip}
                        </button>
                      );
                    })}
                  </div>
                  <textarea name="note" rows={2} aria-label="Ghi chú cho đơn hàng" className="field-input mt-1" value={form.note} onChange={set('note')} placeholder="Yêu cầu khác (không bắt buộc)" />
                </div>
              </div>
              <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-stone-600">
                <input type="checkbox" checked={remember} onChange={(e: any) => setRemember(e.target.checked)} className="h-4 w-4 accent-[#6b1d1a]" />
                Lưu thông tin trên trình duyệt này cho lần đặt sau
              </label>
            </SectionCard>

            <SectionCard no={3} title="Phương thức thanh toán">
              <div className="grid gap-3 sm:grid-cols-2">
                {Object.entries(config.payments).map(([key, label]) => {
                  const on = form.payment === key;
                  return (
                    <label key={key} className={cx('relative flex cursor-pointer flex-col gap-2 rounded-2xl border-2 p-4 transition', on ? 'border-brand-800 bg-brand-50' : 'border-line hover:border-brand-300')}>
                      <input type="radio" name="payment" value={key} checked={on} onChange={set('payment')} className="sr-only" />
                      <span className="flex items-center gap-3">
                        <span className={cx('grid h-10 w-10 place-items-center rounded-xl', on ? 'bg-brand-800 text-gold-300' : 'bg-cream text-brand-800')}><Icon name={key === 'bank' ? 'landmark' : 'banknote'} size={19} /></span>
                        <b className="leading-snug">{label}</b>
                      </span>
                      <small className="text-[13px] text-stone-500">{key === 'bank' ? 'Nhân viên gửi số tài khoản qua Zalo / điện thoại khi xác nhận đơn.' : 'Kiểm tra hàng rồi thanh toán cho nhân viên giao hàng.'}</small>
                      <span className={cx('absolute top-3 right-3 grid h-5 w-5 place-items-center rounded-full border-2', on ? 'border-brand-800 bg-brand-800 text-white' : 'border-line')}>{on ? <Icon name="check" size={12} /> : null}</span>
                    </label>
                  );
                })}
              </div>
            </SectionCard>
          </div>

          {/* ---------- Đơn hàng */}
          <div className="grid gap-4 lg:sticky lg:top-28">
            <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-brand-800">Đơn hàng ({count})</h2>
                <a href="/gio-hang" className="text-sm font-semibold text-brand-800 hover:text-gold-600">Sửa</a>
              </div>
              <ul className="mt-4 grid max-h-72 gap-3 overflow-auto">
                {lines.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 text-sm">
                    <span className="relative h-14 w-14 shrink-0 rounded-xl border border-line bg-white">
                      <img src={l.thumb} alt="" className="h-full w-full rounded-xl object-contain p-0.5" />
                      <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-800 px-1 text-[11px] font-bold text-white">{l.qty}</span>
                    </span>
                    <span className="line-clamp-2 flex-1 leading-snug">{l.name}</span>
                    <b className="whitespace-nowrap">{money(l.price * l.qty)}</b>
                  </li>
                ))}
              </ul>
              <dl className="mt-5 grid gap-2.5 border-t border-line pt-4 text-[15px]">
                <div className="flex justify-between"><dt className="text-stone-600">Tạm tính</dt><dd className="font-semibold">{money(subtotal)}</dd></div>
                {saved > 0 ? <div className="flex justify-between text-moss-700"><dt>Đã tiết kiệm</dt><dd className="font-semibold">−{money(saved)}</dd></div> : null}
                <div className="flex justify-between"><dt className="text-stone-600">Phí giao hàng</dt><dd className={cx('font-semibold', !ship && 'text-moss-700')}>{ship ? money(ship) : 'Miễn phí'}</dd></div>
                <div className="mt-2 flex items-baseline justify-between border-t border-dashed border-line pt-3">
                  <dt className="font-bold">Tổng thanh toán</dt>
                  <dd className="font-display text-[26px] font-bold text-wine-600">{money(subtotal + ship)}</dd>
                </div>
              </dl>
              {missing > 0 ? (
                <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-gold-50 px-3 py-2 text-[13px] text-gold-800">
                  <Icon name="truck" size={14} /> Mua thêm {money(missing)} để miễn phí giao — <a href="/san-pham" className="font-semibold underline">thêm sản phẩm</a>
                </p>
              ) : null}
              {error ? <p className="mt-4 flex gap-2 rounded-xl bg-wine-50 p-3 text-sm text-wine-700" role="alert"><Icon name="circle-alert" size={16} className="mt-0.5 shrink-0" /> {error}</p> : null}
              <button type="submit" disabled={busy} className="btn btn-primary btn-lg mt-5 w-full">
                {busy ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Đang đặt hàng…</> : <>Đặt hàng · {money(subtotal + ship)}</>}
              </button>
              <p className="mt-3 text-center text-xs text-stone-500">
                Bấm “Đặt hàng” là anh/chị đồng ý với <a href="/chinh-sach-bao-mat" className="underline">chính sách bảo mật</a> của Nhung Việt.
              </p>
            </div>
            <ul className="grid gap-2 rounded-2xl bg-white p-4 text-[13px] text-stone-600 ring-1 ring-line">
              <li className="flex items-center gap-2"><Icon name="phone-call" size={15} className="text-moss-600" /> Nhân viên gọi xác nhận trước khi giao</li>
              <li className="flex items-center gap-2"><Icon name="package-check" size={15} className="text-moss-600" /> Kiểm tra hàng khi nhận (với đơn COD)</li>
              <li className="flex items-center gap-2"><Icon name="headset" size={15} className="text-moss-600" /> Cần hỗ trợ: <a href={HOTLINE_HREF} className="font-semibold text-brand-800">{BRAND.hotline}</a></li>
            </ul>
          </div>
        </form>
      </Container>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1 leading-tight">
            <small className="text-xs text-stone-500">Tổng thanh toán{ship ? '' : ' · miễn phí giao'}</small>
            <b className="block font-display text-xl text-wine-600">{money(subtotal + ship)}</b>
          </div>
          <button type="submit" form="checkout-form" disabled={busy} className="btn btn-primary">{busy ? 'Đang gửi…' : 'Đặt hàng'}</button>
        </div>
      </div>
    </>
  );
}

// ------------------------------------------------------------------ /don-hang/:code?sdt=
const STATUS_FLOW = ['pending', 'confirmed', 'shipping', 'done'];

export function OrderPage({ params, query }: PageProps) {
  const code = params.code || '';
  const phone = query.sdt || '';
  const { data, error, loading, reload } = useLoad<{ order: Order }>(() => fetchOrder(code, phone), [code, phone]);
  React.useEffect(() => setSeo({ title: 'Đơn hàng ' + code + ' | Nhung Việt', noindex: true }), [code]);

  if (!phone) return <OrderLookupPage params={{}} query={{ ma: code }} />;
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error || 'Không tìm thấy đơn hàng.'} onRetry={reload} />;
  const o = data.order;
  const isNew = query.moi === '1';
  const stepIndex = STATUS_FLOW.indexOf(o.status);

  return (
    <Container className="py-10">
      {isNew ? <Steps current={2} /> : null}
      <div className="mx-auto max-w-3xl">
        {isNew ? (
          <div className="mb-6 rounded-3xl bg-brand-800 p-8 text-center text-white">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gold-500 text-brand-950"><Icon name="check" size={32} /></span>
            <h1 className="mt-4 font-display text-3xl font-bold">Đặt hàng thành công!</h1>
            <p className="mt-2 text-white/80">Cảm ơn {o.name}. Nhung Việt sẽ gọi số <b>{o.phone}</b> để xác nhận đơn trong giờ làm việc.</p>
            <p className="mt-4 inline-block rounded-xl bg-white/10 px-4 py-2 text-sm">Mã đơn: <b className="text-gold-300">{o.code}</b> — lưu lại để tra cứu</p>
          </div>
        ) : (
          <h1 className="mb-6 font-display text-3xl font-bold text-brand-800">Đơn hàng {o.code}</h1>
        )}

        <section className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm text-stone-500">Đặt lúc {new Date(o.createdAt * 1000).toLocaleString('vi-VN')}</div>
              <div className="mt-1 text-lg font-bold">Trạng thái: <span className={o.status === 'cancelled' ? 'text-wine-600' : 'text-moss-700'}>{o.statusLabel}</span></div>
            </div>
            <span className={cx('rounded-full px-3 py-1 text-sm font-semibold', o.paymentStatus === 'paid' ? 'bg-moss-100 text-moss-800' : 'bg-gold-100 text-gold-700')}>
              {o.paymentStatus === 'paid' ? 'Đã thanh toán' : o.paymentLabel}
            </span>
          </div>
          {o.status !== 'cancelled' ? (
            <ol className="mt-6 grid grid-cols-4 gap-2 text-center text-xs">
              {['Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Hoàn tất'].map((label, i) => (
                <li key={label} className="grid gap-2">
                  <span className={cx('h-1.5 rounded-full', i <= stepIndex ? 'bg-gold-500' : 'bg-line')} />
                  <span className={i <= stepIndex ? 'font-semibold text-brand-800' : 'text-stone-400'}>{label}</span>
                </li>
              ))}
            </ol>
          ) : null}

          <ul className="mt-6 divide-y divide-line border-y border-line">
            {o.items.map((item, i) => (
              <li key={i} className="flex items-center gap-3 py-3 text-sm">
                <span className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-cream">{item.thumb ? <img src={item.thumb} alt="" className="h-full w-full object-cover" /> : null}</span>
                <span className="flex-1">{item.name} <span className="text-stone-500">× {item.qty}</span></span>
                <b>{money(item.price * item.qty)}</b>
              </li>
            ))}
          </ul>
          <dl className="mt-4 ml-auto grid max-w-xs gap-2 text-sm">
            <div className="flex justify-between"><dt className="text-stone-600">Tạm tính</dt><dd>{money(o.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-stone-600">Phí giao hàng</dt><dd>{o.shippingFee ? money(o.shippingFee) : 'Miễn phí'}</dd></div>
            <div className="flex justify-between border-t border-line pt-2 text-base"><dt className="font-bold">Tổng cộng</dt><dd className="font-bold text-wine-600">{money(o.total)}</dd></div>
          </dl>

          <div className="mt-6 grid gap-4 rounded-2xl bg-cream p-5 text-sm sm:grid-cols-2">
            <div><div className="text-stone-500">Người nhận</div><b>{o.name}</b> · {o.phone}{o.email ? <div>{o.email}</div> : null}</div>
            <div><div className="text-stone-500">Địa chỉ</div>{o.address}{o.note ? <div className="mt-1 text-stone-500">Ghi chú: {o.note}</div> : null}</div>
          </div>
          {o.payment === 'bank' && o.paymentStatus !== 'paid' && o.status !== 'cancelled' ? (
            <p className="mt-4 flex gap-2 rounded-2xl border border-gold-300 bg-gold-50 p-4 text-sm text-brand-900">
              <Icon name="info" size={17} className="mt-0.5 shrink-0 text-gold-600" />
              Bạn chọn chuyển khoản: nhân viên Nhung Việt sẽ gửi số tài khoản kèm nội dung chuyển khoản <b>{o.code}</b> khi gọi xác nhận đơn.
            </p>
          ) : null}
        </section>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a href="/san-pham" className="btn btn-primary">Tiếp tục mua sắm</a>
          <a href={HOTLINE_HREF} className="btn btn-outline"><Icon name="phone-call" size={16} /> Hỏi về đơn: {BRAND.hotline}</a>
          <a href={ZALO_HREF} target="_blank" rel="noopener" className="btn btn-outline">Chat Zalo</a>
        </div>
      </div>
    </Container>
  );
}

// ------------------------------------------------------------------ /tra-cuu-don-hang
export function OrderLookupPage({ query }: PageProps) {
  const [code, setCode] = React.useState(query.ma || '');
  const [phone, setPhone] = React.useState('');
  const [error, setError] = React.useState('');
  React.useEffect(() => setSeo({ title: 'Tra cứu đơn hàng | Nhung Việt', noindex: true }), []);
  const submit = (e: any) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    const p = phone.replace(/[\s.()-]/g, '');
    if (!c) return setError('Vui lòng nhập mã đơn hàng (VD: NV261215ABCD).');
    if (!PHONE_RE.test(p)) return setError('Vui lòng nhập số điện thoại đã dùng khi đặt hàng.');
    navigate('/don-hang/' + encodeURIComponent(c) + '?sdt=' + encodeURIComponent(p));
  };
  return (
    <Container className="py-14">
      <form onSubmit={submit} className="mx-auto max-w-md rounded-3xl border border-line bg-white p-8 shadow-card" noValidate>
        <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-100 text-brand-800"><Icon name="package-search" size={22} /></span>
        <h1 className="mt-4 font-display text-2xl font-bold text-brand-800">Tra cứu đơn hàng</h1>
        <p className="mt-1 text-sm text-stone-500">Nhập mã đơn và số điện thoại đặt hàng.</p>
        <label className="mt-6 grid gap-1.5"><span className="field-label">Mã đơn hàng</span><input className="field-input uppercase" value={code} onChange={(e: any) => setCode(e.target.value)} placeholder="NV261215ABCD" /></label>
        <label className="mt-4 grid gap-1.5"><span className="field-label">Số điện thoại</span><input className="field-input" inputMode="tel" value={phone} onChange={(e: any) => setPhone(e.target.value)} placeholder="0938 133 830" /></label>
        {error ? <p className="mt-4 text-sm text-wine-600" role="alert">{error}</p> : null}
        <button type="submit" className="btn btn-primary btn-lg mt-6 w-full">Tra cứu</button>
      </form>
    </Container>
  );
}
