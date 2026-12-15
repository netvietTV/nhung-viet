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
import type { Order, ShopConfig } from '../api.ts';
import { clearCart, getCart, money, refreshCart, removeFromCart, setQty, subscribeCart } from '../cart.ts';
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

function Summary({ subtotal, config, children }: { subtotal: number; config: ShopConfig; children?: any }) {
  const ship = subtotal >= config.freeShipFrom || subtotal <= 0 ? 0 : config.shippingFee;
  const missing = config.freeShipFrom - subtotal;
  return (
    <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
      <h2 className="font-display text-lg font-bold text-brand-800">Tóm tắt đơn hàng</h2>
      <dl className="mt-4 grid gap-2.5 text-[15px]">
        <div className="flex justify-between"><dt className="text-stone-600">Tạm tính</dt><dd className="font-semibold">{money(subtotal)}</dd></div>
        <div className="flex justify-between"><dt className="text-stone-600">Phí giao hàng</dt><dd className="font-semibold">{ship ? money(ship) : 'Miễn phí'}</dd></div>
        <div className="mt-2 flex items-baseline justify-between border-t border-line pt-3">
          <dt className="font-bold">Tổng cộng</dt>
          <dd className="font-display text-2xl font-bold text-wine-600">{money(subtotal + ship)}</dd>
        </div>
      </dl>
      {missing > 0 && subtotal > 0 ? (
        <div className="mt-4 rounded-xl bg-moss-50 p-3 text-[13px] text-moss-800">
          <div className="flex items-center gap-1.5"><Icon name="truck" size={15} /> Mua thêm <b>{money(missing)}</b> để được miễn phí giao hàng</div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-gold-500" style={{ width: Math.min(100, (subtotal / config.freeShipFrom) * 100) + '%' }} />
          </div>
        </div>
      ) : null}
      {children}
    </div>
  );
}

// ------------------------------------------------------------------ /gio-hang
export function CartPage() {
  const lines = useStore(subscribeCart, getCart);
  const config = useShopConfig();
  React.useEffect(() => setSeo({ title: 'Giỏ hàng | Nhung Việt', noindex: true }), []);
  // Cập nhật giá / bỏ sản phẩm đã ngừng bán.
  React.useEffect(() => {
    if (!getCart().length) return;
    fetchProducts({ pageSize: 40 }).then((list) => {
      const dropped = refreshCart(list.items || []);
      if (dropped) alert(dropped + ' sản phẩm trong giỏ đã ngừng bán hoặc chưa có giá và đã được bỏ ra.');
    }).catch(() => {});
  }, []);

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);

  return (
    <Container className="py-10">
      <Steps current={0} />
      <h1 className="mb-6 font-display text-3xl font-bold text-brand-800">Giỏ hàng</h1>
      {!lines.length ? (
        <Empty
          icon="shopping-bag"
          title="Giỏ hàng đang trống"
          sub="Chọn hộp quà Nhung nai Mật ong hoặc các sản phẩm Nhung Việt khác."
          action={<a href="/san-pham" className="btn btn-primary">Xem sản phẩm</a>}
        />
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
          <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-card">
            <ul className="divide-y divide-line">
              {lines.map((l) => (
                <li key={l.id} className="flex gap-4 p-4 sm:p-5">
                  <a href={'/san-pham/' + encodeURIComponent(l.id)} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-cream sm:h-24 sm:w-24">
                    <img src={l.thumb} alt={l.name} className="h-full w-full object-cover" />
                  </a>
                  <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <a href={'/san-pham/' + encodeURIComponent(l.id)} className="line-clamp-2 font-semibold hover:text-brand-800">{l.name}</a>
                      <div className="mt-1 flex items-baseline gap-2 text-sm">
                        <span className="font-semibold text-wine-600">{money(l.price)}</span>
                        {l.priceOld && l.priceOld > l.price ? <span className="text-stone-400 line-through">{money(l.priceOld)}</span> : null}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="flex h-10 items-center rounded-lg border border-line">
                        <button type="button" className="grid h-10 w-9 place-items-center text-stone-600" onClick={() => setQty(l.id, l.qty - 1)} aria-label="Giảm"><Icon name="minus" size={14} /></button>
                        <span className="w-9 text-center font-semibold">{l.qty}</span>
                        <button type="button" className="grid h-10 w-9 place-items-center text-stone-600" onClick={() => setQty(l.id, l.qty + 1)} aria-label="Tăng"><Icon name="plus" size={14} /></button>
                      </div>
                      <b className="w-28 text-right">{money(l.price * l.qty)}</b>
                      <button type="button" onClick={() => removeFromCart(l.id)} className="grid h-9 w-9 place-items-center rounded-full text-stone-400 hover:bg-wine-50 hover:text-wine-600" aria-label={'Bỏ ' + l.name}>
                        <Icon name="trash-2" size={17} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-cream/60 px-5 py-4 text-sm">
              <a href="/san-pham" className="inline-flex items-center gap-1 font-semibold text-brand-800 hover:text-gold-600"><Icon name="arrow-left" size={15} /> Tiếp tục mua sắm</a>
              <button type="button" className="text-stone-500 hover:text-wine-600" onClick={() => { if (confirm('Xóa toàn bộ giỏ hàng?')) clearCart(); }}>Xóa giỏ hàng</button>
            </div>
          </div>
          <div className="lg:sticky lg:top-28">
            <Summary subtotal={subtotal} config={config}>
              <a href="/thanh-toan" className="btn btn-primary btn-lg mt-5 w-full">Tiến hành đặt hàng <Icon name="arrow-right" size={17} /></a>
              <p className="mt-3 text-center text-xs text-stone-500">Không cần tạo tài khoản · Thanh toán khi nhận hàng</p>
            </Summary>
          </div>
        </div>
      )}
    </Container>
  );
}

// ------------------------------------------------------------------ /thanh-toan
const EMPTY_FORM = { name: '', phone: '', email: '', address: '', note: '', payment: 'cod' };

export function CheckoutPage() {
  const lines = useStore(subscribeCart, getCart);
  const config = useShopConfig();
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const session = useStore(subscribeSession, getSession);
  React.useEffect(() => setSeo({ title: 'Thanh toán | Nhung Việt', noindex: true }), []);
  // Đã đăng nhập: điền sẵn họ tên / SĐT / email (không ghi đè chữ khách đã gõ).
  React.useEffect(() => {
    const u = session.user;
    if (!u) return;
    setForm((f) => ({ ...f, name: f.name || u.name || '', phone: f.phone || u.phone || '', email: f.email || u.email || '' }));
  }, [session.user && session.user.id]);

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const set = (key: keyof typeof EMPTY_FORM) => (e: any) => setForm((f) => ({ ...f, [key]: e.target.value }));

  if (!lines.length) {
    return (
      <Container className="py-10">
        <Empty icon="shopping-bag" title="Giỏ hàng đang trống" sub="Thêm sản phẩm vào giỏ trước khi đặt hàng." action={<a href="/san-pham" className="btn btn-primary">Xem sản phẩm</a>} />
      </Container>
    );
  }

  const submit = async (e: any) => {
    e.preventDefault();
    setError('');
    const phone = form.phone.replace(/[\s.()-]/g, '');
    if (form.name.trim().length < 2) return setError('Vui lòng nhập họ tên người nhận.');
    if (!PHONE_RE.test(phone)) return setError('Số điện thoại chưa đúng (VD: 0938 133 830).');
    if (form.address.trim().length < 10) return setError('Vui lòng nhập địa chỉ đầy đủ: số nhà, đường, phường/xã, tỉnh/thành.');
    setBusy(true);
    try {
      const result = await createOrder({
        items: lines.map((l) => ({ id: l.id, qty: l.qty })),
        name: form.name.trim(), phone, email: form.email.trim(), address: form.address.trim(), note: form.note.trim(), payment: form.payment,
      });
      clearCart();
      navigate('/don-hang/' + result.code + '?sdt=' + encodeURIComponent(result.phone) + '&moi=1');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Container className="py-10">
      <Steps current={1} />
      <form onSubmit={submit} className="grid items-start gap-8 lg:grid-cols-[1fr_380px]" noValidate>
        <div className="grid gap-6">
          <section className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8">
            <h1 className="font-display text-2xl font-bold text-brand-800">Thông tin giao hàng</h1>
            {session.user ? (
              <p className="mt-1 text-sm text-stone-500">Đơn sẽ được lưu vào <a href="/tai-khoan" className="font-semibold text-brand-800 underline">tài khoản của anh/chị</a>. Nhung Việt gọi xác nhận đơn trước khi giao.</p>
            ) : (
              <p className="mt-1 text-sm text-stone-500">
                Không cần tài khoản. <a href="/dang-nhap?next=%2Fthanh-toan" className="font-semibold text-brand-800 underline">Đăng nhập</a> để lưu đơn và tự điền thông tin lần sau.
              </p>
            )}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5"><span className="field-label">Họ tên người nhận *</span><input className="field-input" autoComplete="name" value={form.name} onChange={set('name')} placeholder="Nguyễn Văn A" /></label>
              <label className="grid gap-1.5"><span className="field-label">Số điện thoại *</span><input className="field-input" autoComplete="tel" inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="0938 133 830" /></label>
              <label className="grid gap-1.5 sm:col-span-2"><span className="field-label">Địa chỉ nhận hàng *</span><input className="field-input" autoComplete="street-address" value={form.address} onChange={set('address')} placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" /></label>
              <label className="grid gap-1.5"><span className="field-label">Email (để nhận thông tin đơn)</span><input className="field-input" type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="ten@email.com" /></label>
              <label className="grid gap-1.5"><span className="field-label">Ghi chú</span><input className="field-input" value={form.note} onChange={set('note')} placeholder="Giao giờ hành chính, gói quà…" /></label>
            </div>
          </section>

          <section className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8">
            <h2 className="font-display text-xl font-bold text-brand-800">Phương thức thanh toán</h2>
            <div className="mt-4 grid gap-3">
              {Object.entries(config.payments).map(([key, label]) => (
                <label key={key} className={cx('flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition', form.payment === key ? 'border-brand-700 bg-brand-50' : 'border-line hover:border-brand-300')}>
                  <input type="radio" name="payment" value={key} checked={form.payment === key} onChange={set('payment')} className="mt-1 accent-[#6b1d1a]" />
                  <span className="grid gap-0.5">
                    <b className="flex items-center gap-2"><Icon name={key === 'bank' ? 'landmark' : 'banknote'} size={17} className="text-gold-600" /> {label}</b>
                    <small className="text-stone-500">{key === 'bank' ? 'Nhân viên gửi số tài khoản qua Zalo / điện thoại khi xác nhận đơn.' : 'Kiểm tra hàng rồi thanh toán cho nhân viên giao hàng.'}</small>
                  </span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <div className="lg:sticky lg:top-28">
          <Summary subtotal={subtotal} config={config}>
            <ul className="mt-5 grid max-h-64 gap-3 overflow-auto border-t border-line pt-4">
              {lines.map((l) => (
                <li key={l.id} className="flex items-center gap-3 text-sm">
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-cream">
                    <img src={l.thumb} alt="" className="h-full w-full object-cover" />
                  </span>
                  <span className="line-clamp-2 flex-1">{l.name} <span className="text-stone-500">× {l.qty}</span></span>
                  <b>{money(l.price * l.qty)}</b>
                </li>
              ))}
            </ul>
            {error ? <p className="mt-4 rounded-xl bg-wine-50 p-3 text-sm text-wine-700" role="alert">{error}</p> : null}
            <button type="submit" disabled={busy} className="btn btn-primary btn-lg mt-5 w-full">{busy ? 'Đang đặt hàng…' : 'Đặt hàng'}</button>
            <a href="/gio-hang" className="mt-3 block text-center text-sm font-semibold text-brand-800 hover:text-gold-600">← Sửa giỏ hàng</a>
          </Summary>
        </div>
      </form>
    </Container>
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
