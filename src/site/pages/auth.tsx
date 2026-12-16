// Tài khoản khách hàng: /dang-nhap, /dang-ky, /tai-khoan.
// Phiên đăng nhập dùng JWT (src/features/auth/store.ts): access token giữ trong bộ nhớ, refresh token trong
// cookie HttpOnly — mở lại trang tự khôi phục phiên. Đặt hàng KHÔNG bắt buộc đăng nhập; đăng nhập thì đơn
// được lưu vào "Đơn hàng của tôi" và form thanh toán tự điền sẵn.

import { Icon } from '../../components/icon.tsx';
import { errorMessage, get, post, api } from '../../lib/api.ts';
import { BRAND, HOTLINE_HREF } from '../../lib/brand.ts';
import { navigate } from '../../lib/router.ts';
import { setSeo } from '../../lib/seo.ts';
import { useStore } from '../../hooks/use-store.ts';
import { getSession, login, logout, refreshSession, signup, subscribeSession } from '../../features/auth/store.ts';
import { fetchMySessions, revokeMySession, revokeOtherSessions } from '../../services/auth.ts';
import type { SessionInfo } from '../../services/auth.ts';
import { IMG } from '../../constants/nv-content.ts';
import type { PageProps } from '../../types/index.ts';
import type { Order } from '../api.ts';
import { money } from '../cart.ts';
import { Container, Loading, cx } from '../components/ui.tsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
const PHONE_RE = /^(\+?84|0)\d{8,10}$/;

/** Chỉ cho quay về đường dẫn nội bộ sau khi đăng nhập (chặn ?next=https://… ra ngoài). */
function safeNext(raw?: string): string {
  const next = String(raw || '');
  return next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/admin') ? next : '/tai-khoan';
}

export function useSession() {
  return useStore(subscribeSession, getSession);
}

// ------------------------------------------------------------------ khung trang đăng nhập / đăng ký
function AuthShell({ title, sub, children }: { title: string; sub: string; children: any }) {
  const perks = [
    { icon: 'package-search', text: 'Theo dõi mọi đơn hàng ở một nơi' },
    { icon: 'zap', text: 'Tự điền thông tin giao hàng khi đặt lần sau' },
    { icon: 'shield-check', text: 'Bảo mật phiên đăng nhập, đăng xuất từ xa' },
  ];
  return (
    <Container className="py-10 sm:py-14">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[32px] border border-line bg-white shadow-lift lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="relative isolate hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 p-10 text-white lg:flex">
          <img src={IMG + 'cach-dung.jpg'} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-20" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(420px_280px_at_80%_10%,rgba(200,164,106,0.3),transparent_70%)]" />
          <div>
            <span className="kicker text-gold-300">Tài khoản {BRAND.name}</span>
            <h2 className="mt-3 font-display text-3xl leading-tight font-bold">Mua sắm nhanh hơn, theo dõi đơn dễ hơn</h2>
          </div>
          <ul className="grid gap-4">
            {perks.map((p) => (
              <li key={p.text} className="flex items-center gap-3 text-[15px] text-white/90">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-gold-300"><Icon name={p.icon} size={19} /></span>
                {p.text}
              </li>
            ))}
          </ul>
          <p className="text-sm text-white/60">Không có tài khoản vẫn đặt hàng được — chỉ cần số điện thoại.</p>
        </aside>
        <div className="p-6 sm:p-10">
          <h1 className="font-display text-[28px] font-bold text-brand-800">{title}</h1>
          <p className="mt-1.5 text-[15px] text-stone-500">{sub}</p>
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </Container>
  );
}

function Field({ label, children, hint }: { label: string; children: any; hint?: string }) {
  return (
    <label className="grid content-start gap-1.5">
      <span className="field-label">{label}</span>
      {children}
      {hint ? <small className="text-xs text-stone-500">{hint}</small> : null}
    </label>
  );
}

function PasswordInput({ value, onChange, autoComplete, placeholder }: { value: string; onChange: (e: any) => void; autoComplete: string; placeholder?: string }) {
  const [show, setShow] = React.useState(false);
  return (
    <div className="relative">
      <input className="field-input pr-12" type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} placeholder={placeholder} />
      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-stone-400 hover:text-brand-800">
        <Icon name={show ? 'eye-off' : 'eye'} size={18} />
      </button>
    </div>
  );
}

function FormError({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p className="flex items-center gap-2 rounded-xl border border-wine-100 bg-wine-50 px-3.5 py-2.5 text-sm text-wine-700" role="alert">
      <Icon name="circle-alert" size={16} /> {text}
    </p>
  );
}

// ------------------------------------------------------------------ /dang-nhap
export function LoginPage({ query }: PageProps) {
  const session = useSession();
  const next = safeNext(query.next);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  React.useEffect(() => setSeo({ title: 'Đăng nhập | Nhung Việt', noindex: true }), []);
  React.useEffect(() => { if (session.user) navigate(next, { replace: true }); }, [session.user]);

  const submit = async (e: any) => {
    e.preventDefault();
    setError('');
    if (!EMAIL_RE.test(email.trim())) return setError('Vui lòng nhập email hợp lệ.');
    if (!password) return setError('Vui lòng nhập mật khẩu.');
    setBusy(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Đăng nhập" sub="Chào mừng anh/chị quay lại Nhung Việt.">
      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field label="Email">
          <input className="field-input" type="email" autoComplete="email" value={email} onChange={(e: any) => setEmail(e.target.value)} placeholder="ten@email.com" />
        </Field>
        <Field label="Mật khẩu">
          <PasswordInput value={password} onChange={(e: any) => setPassword(e.target.value)} autoComplete="current-password" />
        </Field>
        <FormError text={error} />
        <button type="submit" disabled={busy} className="btn btn-primary btn-lg mt-1 w-full">{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
        <p className="text-center text-sm text-stone-500">
          Quên mật khẩu? Gọi <a href={HOTLINE_HREF} className="font-semibold text-brand-800">{BRAND.hotline}</a> để được hỗ trợ.
        </p>
        <div className="mt-2 border-t border-line pt-5 text-center text-[15px]">
          Chưa có tài khoản?{' '}
          <a href={'/dang-ky' + (query.next ? '?next=' + encodeURIComponent(next) : '')} className="font-bold text-brand-800 hover:text-gold-600">Đăng ký miễn phí</a>
        </div>
      </form>
    </AuthShell>
  );
}

// ------------------------------------------------------------------ /dang-ky
export function SignupPage({ query }: PageProps) {
  const session = useSession();
  const next = safeNext(query.next);
  const [form, setForm] = React.useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [agree, setAgree] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  React.useEffect(() => setSeo({ title: 'Đăng ký tài khoản | Nhung Việt', noindex: true }), []);
  React.useEffect(() => { if (session.user) navigate(next, { replace: true }); }, [session.user]);
  const set = (key: keyof typeof form) => (e: any) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: any) => {
    e.preventDefault();
    setError('');
    const phone = form.phone.replace(/[\s.()-]/g, '');
    if (form.name.trim().length < 2) return setError('Vui lòng nhập họ tên.');
    if (!EMAIL_RE.test(form.email.trim())) return setError('Vui lòng nhập email hợp lệ.');
    if (phone && !PHONE_RE.test(phone)) return setError('Số điện thoại chưa đúng (VD: 0938 133 830).');
    if (form.password.length < 8) return setError('Mật khẩu cần tối thiểu 8 ký tự.');
    if (form.password !== form.confirm) return setError('Mật khẩu nhập lại không khớp.');
    if (!agree) return setError('Vui lòng đồng ý với chính sách bảo mật.');
    setBusy(true);
    try {
      await signup({ name: form.name.trim(), email: form.email.trim().toLowerCase(), phone, password: form.password });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Tạo tài khoản" sub="Miễn phí, chỉ mất chưa đến 1 phút.">
      <form onSubmit={submit} noValidate className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Họ và tên *"><input className="field-input" autoComplete="name" value={form.name} onChange={set('name')} placeholder="Nguyễn Văn A" /></Field>
          <Field label="Số điện thoại"><input className="field-input" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} placeholder="0938 133 830" /></Field>
        </div>
        <Field label="Email *" hint="Dùng để đăng nhập."><input className="field-input" type="email" autoComplete="email" value={form.email} onChange={set('email')} placeholder="ten@email.com" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mật khẩu *" hint="Tối thiểu 8 ký tự."><PasswordInput value={form.password} onChange={set('password')} autoComplete="new-password" /></Field>
          <Field label="Nhập lại mật khẩu *"><PasswordInput value={form.confirm} onChange={set('confirm')} autoComplete="new-password" /></Field>
        </div>
        <label className="flex items-start gap-2.5 text-sm text-stone-600">
          <input type="checkbox" checked={agree} onChange={(e: any) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#6b1d1a]" />
          <span>Tôi đồng ý với <a href="/chinh-sach-bao-mat" className="font-semibold text-brand-800 underline">chính sách bảo mật</a> của Nhung Việt.</span>
        </label>
        <FormError text={error} />
        <button type="submit" disabled={busy} className="btn btn-primary btn-lg mt-1 w-full">{busy ? 'Đang tạo tài khoản…' : 'Đăng ký'}</button>
        <div className="mt-2 border-t border-line pt-5 text-center text-[15px]">
          Đã có tài khoản?{' '}
          <a href={'/dang-nhap' + (query.next ? '?next=' + encodeURIComponent(next) : '')} className="font-bold text-brand-800 hover:text-gold-600">Đăng nhập</a>
        </div>
      </form>
    </AuthShell>
  );
}

// ------------------------------------------------------------------ /tai-khoan
interface Profile { id: string; email: string; name: string; phone: string; createdAt: number }
interface ProfileStats { orders: number; spend: number; lastOrder: number | null }

const TAB_GROUPS = [
  { title: 'Mua sắm', tabs: [
    { key: 'tong-quan', label: 'Tổng quan', icon: 'layout-dashboard' },
    { key: 'don-hang', label: 'Đơn hàng của tôi', icon: 'package' },
  ] },
  { title: 'Chương trình', tabs: [
    { key: 'koc', label: 'KOC & Cộng tác viên', icon: 'badge-percent' },
  ] },
  { title: 'Tài khoản & bảo mật', tabs: [
    { key: 'thong-tin', label: 'Thông tin cá nhân', icon: 'user-round' },
    { key: 'mat-khau', label: 'Đổi mật khẩu', icon: 'key-round' },
    { key: 'thiet-bi', label: 'Thiết bị đăng nhập', icon: 'monitor-smartphone' },
  ] },
];
const TABS = TAB_GROUPS.flatMap((g) => g.tabs);

const STATUS_TONE: Record<string, string> = {
  pending: 'bg-gold-50 text-gold-700 ring-gold-200',
  confirmed: 'bg-sky-50 text-sky-700 ring-sky-200',
  shipping: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  done: 'bg-moss-50 text-moss-700 ring-moss-200',
  cancelled: 'bg-stone-100 text-stone-500 ring-stone-200',
};
const ORDER_FLOW = ['pending', 'confirmed', 'shipping', 'done'];
const ORDER_FLOW_LABEL = ['Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Hoàn tất'];

const fmtDate = (sec: number, time = false) =>
  sec ? new Date(sec * 1000).toLocaleString('vi-VN', time ? { dateStyle: 'short', timeStyle: 'short' } : { dateStyle: 'medium' }) : '—';

const orderHref = (o: Order) => '/don-hang/' + o.code + '?sdt=' + encodeURIComponent(o.phone);

function useMyOrders() {
  const [orders, setOrders] = React.useState<Order[] | null>(null);
  const [error, setError] = React.useState('');
  React.useEffect(() => { get<{ orders: Order[] }>('/account/orders').then((d) => setOrders(d.orders)).catch((e) => setError(errorMessage(e))); }, []);
  return { orders, error };
}

export function AccountPage({ query }: PageProps) {
  const session = useSession();
  const tab = TABS.some((t) => t.key === query.tab) ? query.tab : 'tong-quan';
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [stats, setStats] = React.useState<ProfileStats | null>(null);
  React.useEffect(() => setSeo({ title: 'Tài khoản | Nhung Việt', noindex: true }), []);
  React.useEffect(() => {
    if (session.loaded && !session.user) navigate('/dang-nhap?next=' + encodeURIComponent('/tai-khoan' + (query.tab ? '?tab=' + query.tab : '')), { replace: true });
  }, [session.loaded, session.user]);
  const loadProfile = React.useCallback(() => {
    get<{ profile: Profile; stats: ProfileStats }>('/account/profile').then((d) => { setProfile(d.profile); setStats(d.stats); }).catch(() => {});
  }, []);
  React.useEffect(() => { if (session.user) loadProfile(); }, [session.user && session.user.id]);

  if (!session.loaded || !session.user) return <Loading />;
  const user = session.user;
  const name = (profile && profile.name) || user.name || user.email;
  const initials = name.split(/\s+/).filter(Boolean).slice(-2).map((w) => w[0]).join('').toUpperCase();
  const current = TABS.find((t) => t.key === tab)!;
  const doLogout = () => { logout(); navigate('/'); };

  return (
    <>
      {/* ---------- Đầu trang */}
      <section className="border-b border-line bg-cream-200/60">
        <Container className="py-7">
          <nav aria-label="Đường dẫn" className="mb-4 flex items-center gap-1.5 text-[12.5px] text-stone-500">
            <a href="/" className="hover:text-brand-800">Trang chủ</a>
            <Icon name="chevron-right" size={13} />
            <a href="/tai-khoan" className="hover:text-brand-800">Tài khoản</a>
            {tab !== 'tong-quan' ? <><Icon name="chevron-right" size={13} /><span className="text-ink">{current.label}</span></> : null}
          </nav>
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-brand-800 font-display text-xl font-bold text-gold-300 ring-4 ring-white shadow-card">{initials || 'NV'}</span>
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-display text-[24px] font-bold text-brand-800 sm:text-[30px]">Xin chào, {name}</h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-500">
                <span className="truncate">{user.email}</span>
                {profile ? <span className="hidden sm:inline">· Thành viên từ {fmtDate(profile.createdAt)}</span> : null}
              </p>
              <KocBadge />
            </div>
            {session.isStaff ? (
              <a href="/admin" className="btn btn-outline !py-2"><Icon name="shield-check" size={16} /> Trang quản trị</a>
            ) : null}
          </div>
        </Container>
      </section>

      <Container className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 py-8 lg:grid-cols-[264px_minmax(0,1fr)] lg:py-10">
        {/* Điều hướng: thanh cuộn ngang trên điện thoại, cột trái trên máy tính */}
        <nav aria-label="Tài khoản" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:sticky lg:top-28 lg:mx-0 lg:block lg:overflow-visible lg:rounded-3xl lg:border lg:border-line lg:bg-white lg:p-3 lg:shadow-card">
          {TAB_GROUPS.map((g) => (
            <div key={g.title} className="contents lg:mb-2 lg:block">
              <p className="hidden px-3 pt-3 pb-1.5 text-[11.5px] font-bold text-stone-400 lg:block">{g.title}</p>
              {g.tabs.map((t) => (
                <a key={t.key} href={'/tai-khoan?tab=' + t.key} aria-current={tab === t.key ? 'page' : undefined}
                  className={cx('flex shrink-0 items-center gap-3 rounded-2xl px-4 py-2.5 text-[14.5px] font-semibold transition lg:rounded-xl lg:px-3',
                    tab === t.key ? 'bg-brand-800 text-white' : 'border border-line bg-white text-stone-700 hover:bg-cream lg:border-0')}>
                  <Icon name={t.icon} size={18} className={tab === t.key ? 'text-gold-300' : 'text-stone-400'} /> {t.label}
                </a>
              ))}
            </div>
          ))}
          <div className="contents lg:mt-1 lg:block lg:border-t lg:border-line lg:pt-2">
            <button type="button" onClick={doLogout} className="flex shrink-0 items-center gap-3 rounded-2xl border border-line bg-white px-4 py-2.5 text-[14.5px] font-semibold text-wine-700 transition hover:bg-wine-50 lg:w-full lg:rounded-xl lg:border-0 lg:px-3">
              <Icon name="log-out" size={18} /> Đăng xuất
            </button>
          </div>
        </nav>

        <div className="min-w-0">
          {tab === 'tong-quan' ? <OverviewTab stats={stats} profile={profile} /> : null}
          {tab === 'don-hang' ? <OrdersTab /> : null}
          {tab === 'koc' ? <KocTab /> : null}
          {tab === 'thong-tin' ? <ProfileTab profile={profile} onSaved={(p) => { setProfile(p); void refreshSession(true); }} /> : null}
          {tab === 'mat-khau' ? <PasswordTab /> : null}
          {tab === 'thiet-bi' ? <SessionsTab /> : null}
        </div>
      </Container>
    </>
  );
}

// ------------------------------------------------------------------ Tổng quan
function MiniProgress({ status }: { status: string }) {
  if (status === 'cancelled') return <p className="text-xs font-semibold text-stone-500">Đơn đã huỷ</p>;
  const idx = Math.max(0, ORDER_FLOW.indexOf(status));
  return (
    <div>
      <div className="flex gap-1">
        {ORDER_FLOW.map((k, i) => <span key={k} className={cx('h-1.5 flex-1 rounded-full', i <= idx ? (idx === 3 ? 'bg-moss-500' : 'bg-gold-500') : 'bg-line')} />)}
      </div>
      <div className="mt-1.5 hidden justify-between text-[11px] text-stone-400 sm:flex">
        {ORDER_FLOW_LABEL.map((l, i) => <span key={l} className={i === idx ? 'font-bold text-brand-800' : ''}>{l}</span>)}
      </div>
    </div>
  );
}

function OverviewTab({ stats, profile }: { stats: ProfileStats | null; profile: Profile | null }) {
  const { orders } = useMyOrders();
  const koc = useKocStatus();
  const active = (orders || []).filter((o) => o.status !== 'done' && o.status !== 'cancelled').length;
  const latest = orders && orders.length ? orders[0] : null;
  const missingPhone = profile && !profile.phone;
  const cards = [
    { icon: 'package', label: 'Tổng đơn hàng', value: stats ? String(stats.orders) : '—', tone: 'bg-brand-50 text-brand-800' },
    { icon: 'truck', label: 'Đang xử lý', value: orders ? String(active) : '—', tone: 'bg-gold-50 text-gold-700' },
    { icon: 'wallet', label: 'Đã mua', value: stats ? money(stats.spend) : '—', tone: 'bg-moss-50 text-moss-700' },
  ];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 shadow-card">
            <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-xl', c.tone)}><Icon name={c.icon} size={20} /></span>
            <span className="min-w-0"><small className="block text-xs text-stone-500">{c.label}</small><b className="block truncate font-display text-xl text-ink">{c.value}</b></span>
          </div>
        ))}
      </div>

      {missingPhone ? (
        <a href="/tai-khoan?tab=thong-tin" className="flex items-center gap-3 rounded-2xl bg-gold-50 p-4 text-sm ring-1 ring-gold-200 transition hover:bg-gold-100">
          <Icon name="circle-alert" size={18} className="shrink-0 text-gold-700" />
          <span className="flex-1 text-brand-900">Thêm số điện thoại để form đặt hàng được điền sẵn.</span>
          <span className="font-semibold text-brand-800">Cập nhật →</span>
        </a>
      ) : null}

      <Panel title="Đơn hàng gần nhất" action={orders && orders.length ? <a href="/tai-khoan?tab=don-hang" className="text-sm font-semibold text-brand-800 hover:text-gold-700">Xem tất cả ({orders.length}) →</a> : null}>
        {!orders ? <p className="text-sm text-stone-500">Đang tải…</p> : null}
        {orders && !latest ? (
          <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-cream p-5">
            <img src={IMG + 'hop-6-lo.jpg'} alt="" className="h-16 w-16 rounded-xl bg-white object-contain" />
            <div className="min-w-0 flex-1">
              <b className="block text-brand-800">Anh/chị chưa có đơn hàng nào</b>
              <span className="text-sm text-stone-500">Hộp quà Nhung nai Mật ong Đông trùng hạ thảo 3, 6 và 10 lọ.</span>
            </div>
            <a href="/san-pham" className="btn btn-primary">Mua sắm ngay</a>
          </div>
        ) : null}
        {latest ? (
          <a href={orderHref(latest)} className="block rounded-2xl border border-line p-5 transition hover:border-brand-200 hover:shadow-card">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <b className="font-display text-brand-800">#{latest.code}</b>
              <span className="text-stone-500">{fmtDate(latest.createdAt, true)}</span>
              <span className={cx('ml-auto rounded-full px-2.5 py-0.5 text-xs font-bold ring-1', STATUS_TONE[latest.status] || STATUS_TONE.pending)}>{latest.statusLabel}</span>
            </div>
            <div className="mt-4 flex items-center gap-4">
              <div className="flex -space-x-3">
                {latest.items.slice(0, 3).map((it) => <img key={it.productId} src={it.thumb || IMG + 'hop-6-lo.jpg'} alt="" className="h-14 w-14 rounded-xl border-2 border-white bg-cream object-cover" />)}
              </div>
              <p className="line-clamp-2 min-w-0 flex-1 text-sm font-semibold text-ink">{latest.items.map((it) => it.name + ' × ' + it.qty).join(', ')}</p>
              <b className="font-display text-lg text-wine-600">{money(latest.total)}</b>
            </div>
            <div className="mt-4"><MiniProgress status={latest.status} /></div>
          </a>
        ) : null}
      </Panel>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
        <a href="/tai-khoan?tab=koc" className="group flex gap-4 rounded-3xl bg-moss-800 p-6 text-white transition hover:bg-moss-700">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-gold-300"><Icon name="badge-percent" size={22} /></span>
          <span className="min-w-0 flex-1">
            <b className="block font-display text-lg">KOC & Cộng tác viên</b>
            <span className="text-sm text-white/75">{koc === undefined ? 'Đang tải…' : koc ? 'Trạng thái: ' + koc.statusLabel : 'Chia sẻ sản phẩm, nhận hoa hồng. Đăng ký miễn phí.'}</span>
          </span>
          <Icon name="arrow-right" size={18} className="self-center text-gold-300 transition group-hover:translate-x-1" />
        </a>
        <div className="flex gap-4 rounded-3xl border border-line bg-white p-6 shadow-card">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-800"><Icon name="headset" size={22} /></span>
          <span className="min-w-0 flex-1">
            <b className="block font-display text-lg text-brand-800">Cần hỗ trợ?</b>
            <span className="text-sm text-stone-500">Tư vấn chọn quà, đổi thông tin đơn hàng.</span>
            <a href={HOTLINE_HREF} className="mt-2 block font-display text-lg font-bold text-wine-600">{BRAND.hotline}</a>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-3">
        {[
          { href: '/san-pham', icon: 'gift', label: 'Chọn hộp quà' },
          { href: '/tra-cuu-don-hang', icon: 'package-search', label: 'Tra cứu đơn khác' },
          { href: '/tai-khoan?tab=mat-khau', icon: 'key-round', label: 'Đổi mật khẩu' },
        ].map((l) => (
          <a key={l.href} href={l.href} className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 text-sm font-semibold text-stone-700 transition hover:border-brand-200 hover:text-brand-800">
            <Icon name={l.icon} size={18} className="text-gold-600" /> {l.label}
            <Icon name="chevron-right" size={16} className="ml-auto text-stone-300" />
          </a>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ KOC
export interface KocInfo { status: string; statusLabel: string; channel: string; followers: string; createdAt: number; updatedAt: number }

/** Trạng thái đăng ký KOC của khách đang đăng nhập (null = chưa đăng ký, undefined = đang tải). */
export function useKocStatus(enabled = true) {
  const [koc, setKoc] = React.useState<KocInfo | null | undefined>(undefined);
  React.useEffect(() => {
    if (!enabled) return;
    get<{ koc: KocInfo | null }>('/account/koc').then((d) => setKoc(d.koc)).catch(() => setKoc(null));
  }, [enabled]);
  return koc;
}

const KOC_TONE: Record<string, { chip: string; icon: string; title: string; text: string }> = {
  new: {
    chip: 'bg-gold-100 text-gold-800 ring-gold-300', icon: 'hourglass', title: 'Đang chờ duyệt',
    text: 'Tam Nông đã nhận đăng ký và sẽ liên hệ trong giờ làm việc để trao đổi chính sách hoa hồng.',
  },
  contacted: {
    chip: 'bg-sky-100 text-sky-800 ring-sky-300', icon: 'search-check', title: 'Đang xem xét',
    text: 'Đội ngũ Tam Nông đang xem kênh của anh/chị. Kết quả sẽ được thông báo qua điện thoại hoặc email.',
  },
  done: {
    chip: 'bg-moss-100 text-moss-800 ring-moss-300', icon: 'badge-check', title: 'Đã duyệt — anh/chị là KOC Nhung Việt',
    text: 'Tam Nông sẽ gửi mã giới thiệu và bộ tài liệu hình ảnh sản phẩm. Cần hỗ trợ, vui lòng gọi hotline.',
  },
  closed: {
    chip: 'bg-stone-100 text-stone-600 ring-stone-300', icon: 'circle-x', title: 'Chưa được duyệt',
    text: 'Đăng ký lần này chưa phù hợp. Anh/chị có thể liên hệ hotline để được tư vấn thêm.',
  },
};
const kocTone = (status: string) => KOC_TONE[status === 'quoted' ? 'contacted' : status] || KOC_TONE.new;

function KocBadge() {
  const koc = useKocStatus();
  if (!koc) return null;
  const tone = kocTone(koc.status);
  return (
    <a href="/tai-khoan?tab=koc" className={cx('mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1', tone.chip)}>
      <Icon name={tone.icon} size={13} /> KOC: {koc.statusLabel}
    </a>
  );
}

function KocTab() {
  const koc = useKocStatus();
  if (koc === undefined) return <Panel title="KOC & Cộng tác viên"><p className="text-sm text-stone-500">Đang tải…</p></Panel>;
  if (!koc) {
    return (
      <Panel title="KOC & Cộng tác viên" sub="Chia sẻ sản phẩm Nhung Việt và nhận hoa hồng trên mỗi đơn hàng thành công.">
        <div className="grid place-items-center rounded-2xl bg-moss-50 px-6 py-12 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-moss-700 shadow-card"><Icon name="badge-percent" size={26} /></span>
          <h3 className="mt-4 font-bold text-brand-800">Anh/chị chưa đăng ký KOC</h3>
          <p className="mt-1 max-w-md text-sm text-stone-600">Đăng ký miễn phí, không cần vốn. Trạng thái duyệt sẽ hiện ngay tại đây.</p>
          <a href="/koc#dang-ky" className="btn btn-primary mt-5">Đăng ký KOC</a>
        </div>
      </Panel>
    );
  }
  const tone = kocTone(koc.status);
  const stage = koc.status === 'new' ? 0 : koc.status === 'done' || koc.status === 'closed' ? 2 : 1;
  const steps = ['Đã gửi đăng ký', 'Đang xem xét', koc.status === 'closed' ? 'Chưa được duyệt' : 'Đã duyệt'];
  return (
    <Panel title="KOC & Cộng tác viên" sub={'Đăng ký ngày ' + fmtDate(koc.createdAt) + (koc.updatedAt > koc.createdAt ? ' · cập nhật ' + fmtDate(koc.updatedAt, true) : '')}>
      <div className={cx('flex flex-wrap items-start gap-4 rounded-2xl p-5 ring-1', tone.chip)}>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/70"><Icon name={tone.icon} size={24} /></span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-bold">{tone.title}</h3>
          <p className="mt-1 text-sm opacity-90">{tone.text}</p>
        </div>
      </div>

      <ol className="mt-8 grid grid-cols-3 gap-2">
        {steps.map((label, i) => {
          const reached = i <= stage;
          const failed = i === 2 && koc.status === 'closed';
          return (
            <li key={label} className="relative text-center">
              {i > 0 ? <span aria-hidden="true" className={cx('absolute top-4 right-1/2 h-0.5 w-full -translate-x-4', reached ? 'bg-moss-500' : 'bg-line')} /> : null}
              <span className={cx('relative z-10 mx-auto grid h-8 w-8 place-items-center rounded-full text-sm font-bold', failed ? 'bg-stone-400 text-white' : reached ? 'bg-moss-600 text-white' : 'bg-white text-stone-400 ring-1 ring-line')}>
                {failed ? <Icon name="x" size={15} /> : reached ? <Icon name="check" size={15} /> : i + 1}
              </span>
              <span className={cx('mt-2 block text-xs font-semibold sm:text-sm', reached ? 'text-ink' : 'text-stone-400')}>{label}</span>
            </li>
          );
        })}
      </ol>

      {koc.channel || koc.followers ? (
        <dl className="mt-8 grid gap-3 rounded-2xl border border-line p-5 text-sm sm:grid-cols-2">
          {koc.channel ? <div><dt className="text-stone-500">Kênh đã đăng ký</dt><dd className="mt-0.5 font-semibold break-all text-ink">{koc.channel}</dd></div> : null}
          {koc.followers ? <div><dt className="text-stone-500">Lượt theo dõi</dt><dd className="mt-0.5 font-semibold text-ink">{koc.followers}</dd></div> : null}
        </dl>
      ) : null}
      <p className="mt-6 text-sm text-stone-500">
        Cần hỗ trợ về chương trình KOC? Gọi <a href={HOTLINE_HREF} className="font-semibold text-brand-800">{BRAND.hotline}</a>.
      </p>
    </Panel>
  );
}

function Panel({ title, sub, children, action }: { title: string; sub?: string; children: any; action?: any }) {
  return (
    <section className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-brand-800">{title}</h2>
          {sub ? <p className="mt-1 text-sm text-stone-500">{sub}</p> : null}
        </div>
        {action || null}
      </div>
      {children}
    </section>
  );
}

const ORDER_FILTERS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'active', label: 'Đang xử lý' },
  { key: 'done', label: 'Hoàn tất' },
  { key: 'cancelled', label: 'Đã huỷ' },
];

function OrdersTab() {
  const { orders, error } = useMyOrders();
  const [filter, setFilter] = React.useState('all');
  const match = (o: Order) => filter === 'all' || (filter === 'active' ? o.status !== 'done' && o.status !== 'cancelled' : o.status === filter);
  const list = (orders || []).filter(match);
  const countOf = (k: string) => (orders || []).filter((o) => k === 'all' || (k === 'active' ? o.status !== 'done' && o.status !== 'cancelled' : o.status === k)).length;
  return (
    <Panel title="Đơn hàng của tôi" sub="Các đơn đặt khi đã đăng nhập. Đơn đặt không đăng nhập: dùng Tra cứu đơn hàng." action={<a href="/tra-cuu-don-hang" className="btn btn-outline">Tra cứu đơn hàng</a>}>
      {error ? <FormError text={error} /> : null}
      {!orders && !error ? <p className="text-sm text-stone-500">Đang tải…</p> : null}
      {orders && orders.length ? (
        <div className="no-scrollbar -mx-1 mb-5 flex gap-2 overflow-x-auto px-1">
          {ORDER_FILTERS.map((f) => (
            <button key={f.key} type="button" onClick={() => setFilter(f.key)} aria-pressed={filter === f.key}
              className={cx('shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition', filter === f.key ? 'bg-brand-800 text-white' : 'bg-cream text-stone-600 hover:bg-cream-200')}>
              {f.label} <span className={filter === f.key ? 'text-gold-300' : 'text-stone-400'}>{countOf(f.key)}</span>
            </button>
          ))}
        </div>
      ) : null}
      {orders && !orders.length ? (
        <div className="grid place-items-center rounded-2xl bg-cream px-6 py-12 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-white text-brand-800 shadow-card"><Icon name="package" size={26} /></span>
          <h3 className="mt-4 font-bold text-brand-800">Chưa có đơn hàng nào</h3>
          <p className="mt-1 text-sm text-stone-500">Chọn hộp quà Nhung nai Mật ong Đông trùng hạ thảo đầu tiên của anh/chị.</p>
          <a href="/san-pham" className="btn btn-primary mt-5">Xem sản phẩm</a>
        </div>
      ) : null}
      {orders && orders.length && !list.length ? <p className="rounded-2xl bg-cream px-5 py-8 text-center text-sm text-stone-500">Không có đơn nào ở mục này.</p> : null}
      {list.length ? (
        <ul className="grid gap-4">
          {list.map((o) => (
            <li key={o.id} className="overflow-hidden rounded-2xl border border-line transition hover:border-brand-200 hover:shadow-card">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 bg-cream/70 px-5 py-3 text-sm">
                <b className="font-display text-brand-800">#{o.code}</b>
                <span className="text-stone-500">{fmtDate(o.createdAt, true)}</span>
                <span className={cx('ml-auto rounded-full px-2.5 py-0.5 text-xs font-bold ring-1', STATUS_TONE[o.status] || STATUS_TONE.pending)}>{o.statusLabel}</span>
              </div>
              <div className="flex flex-wrap items-center gap-4 px-5 py-4">
                <div className="flex -space-x-3">
                  {o.items.slice(0, 3).map((it) => (
                    <img key={it.productId} src={it.thumb || IMG + 'hop-6-lo.jpg'} alt="" className="h-14 w-14 rounded-xl border-2 border-white bg-cream object-cover" />
                  ))}
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-semibold text-ink">{o.items.map((it) => it.name + ' × ' + it.qty).join(', ')}</p>
                  <p className="text-stone-500">{o.paymentLabel}</p>
                </div>
                <div className="text-right">
                  <b className="block font-display text-lg text-wine-600">{money(o.total)}</b>
                  <a href={orderHref(o)} className="text-sm font-semibold text-brand-800 hover:text-gold-600">Xem chi tiết →</a>
                </div>
              </div>
              <div className="px-5 pb-4"><MiniProgress status={o.status} /></div>
            </li>
          ))}
        </ul>
      ) : null}
    </Panel>
  );
}

function ProfileTab({ profile, onSaved }: { profile: Profile | null; onSaved: (p: Profile) => void }) {
  const [form, setForm] = React.useState({ name: '', phone: '' });
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  const [error, setError] = React.useState('');
  React.useEffect(() => { if (profile) setForm({ name: profile.name, phone: profile.phone }); }, [profile && profile.id]);
  if (!profile) return <Panel title="Thông tin cá nhân"><p className="text-sm text-stone-500">Đang tải…</p></Panel>;

  const submit = async (e: any) => {
    e.preventDefault();
    setError(''); setMsg('');
    const phone = form.phone.replace(/[\s.()-]/g, '');
    if (form.name.trim().length < 2) return setError('Vui lòng nhập họ tên.');
    if (phone && !PHONE_RE.test(phone)) return setError('Số điện thoại chưa đúng (VD: 0938 133 830).');
    setBusy(true);
    try {
      const d = await api<{ profile: Profile }>('/account/profile', { method: 'PUT', body: { name: form.name.trim(), phone } });
      onSaved(d.profile);
      setMsg('Đã lưu thông tin.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Thông tin cá nhân" sub={'Thành viên từ ' + fmtDate(profile.createdAt) + '. Thông tin này được điền sẵn khi đặt hàng.'}>
      <form onSubmit={submit} noValidate className="grid max-w-xl gap-4">
        <Field label="Email đăng nhập"><input className="field-input bg-cream/60 text-stone-500" value={profile.email} disabled /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Họ và tên"><input className="field-input" autoComplete="name" value={form.name} onChange={(e: any) => setForm((f) => ({ ...f, name: e.target.value }))} /></Field>
          <Field label="Số điện thoại"><input className="field-input" type="tel" autoComplete="tel" value={form.phone} onChange={(e: any) => setForm((f) => ({ ...f, phone: e.target.value }))} /></Field>
        </div>
        <FormError text={error} />
        {msg ? <p className="flex items-center gap-2 text-sm font-semibold text-moss-700" role="status"><Icon name="check" size={16} /> {msg}</p> : null}
        <div><button type="submit" disabled={busy} className="btn btn-primary">{busy ? 'Đang lưu…' : 'Lưu thay đổi'}</button></div>
      </form>
    </Panel>
  );
}

function PasswordTab() {
  const [form, setForm] = React.useState({ current: '', next: '', confirm: '' });
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  const [error, setError] = React.useState('');
  const set = (key: keyof typeof form) => (e: any) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const submit = async (e: any) => {
    e.preventDefault();
    setError(''); setMsg('');
    if (!form.current) return setError('Vui lòng nhập mật khẩu hiện tại.');
    if (form.next.length < 8) return setError('Mật khẩu mới cần tối thiểu 8 ký tự.');
    if (form.next !== form.confirm) return setError('Mật khẩu nhập lại không khớp.');
    setBusy(true);
    try {
      const d = await post<{ ok: boolean; revokedSessions: number }>('/account/password', { currentPassword: form.current, newPassword: form.next });
      setForm({ current: '', next: '', confirm: '' });
      setMsg('Đã đổi mật khẩu.' + (d.revokedSessions ? ' Đã đăng xuất ' + d.revokedSessions + ' thiết bị khác.' : ''));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel title="Đổi mật khẩu" sub="Sau khi đổi, các thiết bị khác sẽ bị đăng xuất; thiết bị này vẫn giữ đăng nhập.">
      <form onSubmit={submit} noValidate className="grid max-w-md gap-4">
        <Field label="Mật khẩu hiện tại"><PasswordInput value={form.current} onChange={set('current')} autoComplete="current-password" /></Field>
        <Field label="Mật khẩu mới" hint="Tối thiểu 8 ký tự."><PasswordInput value={form.next} onChange={set('next')} autoComplete="new-password" /></Field>
        <Field label="Nhập lại mật khẩu mới"><PasswordInput value={form.confirm} onChange={set('confirm')} autoComplete="new-password" /></Field>
        <FormError text={error} />
        {msg ? <p className="flex items-center gap-2 text-sm font-semibold text-moss-700" role="status"><Icon name="check" size={16} /> {msg}</p> : null}
        <div><button type="submit" disabled={busy} className="btn btn-primary">{busy ? 'Đang lưu…' : 'Đổi mật khẩu'}</button></div>
      </form>
    </Panel>
  );
}

function SessionsTab() {
  const [list, setList] = React.useState<SessionInfo[] | null>(null);
  const [error, setError] = React.useState('');
  const load = () => fetchMySessions().then((d) => setList(d.sessions)).catch((e) => setError(errorMessage(e)));
  React.useEffect(() => { void load(); }, []);
  const revoke = async (s: SessionInfo) => {
    try {
      const r = await revokeMySession(s.id);
      if (r.current) { logout(); navigate('/dang-nhap'); return; }
      void load();
    } catch (e) { setError(errorMessage(e)); }
  };
  const others = (list || []).filter((s) => !s.current).length;
  return (
    <Panel
      title="Thiết bị đăng nhập"
      sub="Các phiên đang đăng nhập vào tài khoản. Thấy thiết bị lạ? Đăng xuất ngay và đổi mật khẩu."
      action={others ? <button type="button" className="btn btn-outline" onClick={() => revokeOtherSessions().then(load).catch((e) => setError(errorMessage(e)))}>Đăng xuất thiết bị khác</button> : null}
    >
      <FormError text={error} />
      {!list && !error ? <p className="text-sm text-stone-500">Đang tải…</p> : null}
      <ul className="grid gap-3">
        {(list || []).map((s) => (
          <li key={s.id} className={cx('flex flex-wrap items-center gap-4 rounded-2xl border p-4', s.current ? 'border-moss-200 bg-moss-50/60' : 'border-line')}>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-brand-800 ring-1 ring-line"><Icon name={/mobile|android|iphone/i.test(s.device) ? 'smartphone' : 'monitor'} size={20} /></span>
            <div className="min-w-0 flex-1 text-sm">
              <p className="truncate font-semibold text-ink">{s.device || 'Thiết bị không rõ'} {s.current ? <span className="ml-1 rounded-full bg-moss-600 px-2 py-0.5 text-[11px] font-bold text-white">Thiết bị này</span> : null}</p>
              <p className="text-stone-500">{s.audience === 'admin' ? 'Trang quản trị · ' : ''}Hoạt động {fmtDate(s.lastUsedAt, true)}{s.ip ? ' · IP ' + s.ip : ''}</p>
            </div>
            <button type="button" onClick={() => revoke(s)} className="text-sm font-semibold text-wine-700 hover:underline">Đăng xuất</button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
