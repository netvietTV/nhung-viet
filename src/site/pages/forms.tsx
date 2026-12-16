// Trang có form gửi yêu cầu (không cần tài khoản): /koc, /yeu-cau-bao-gia, /lien-he.

import { Icon } from '../../components/icon.tsx';
import { BRAND, HOTLINE_HREF, ZALO_HREF } from '../../lib/brand.ts';
import { setSeo } from '../../lib/seo.ts';
import { CORPORATE_CLIENTS, IMG, KOC, RETAIL_LOGOS } from '../../constants/nv-content.ts';
import type { PageProps } from '../../types/index.ts';
import { LeadForm } from '../components/lead-form.tsx';
import { Container, LogoMarquee, SectionHead, cx } from '../components/ui.tsx';
import { useStore } from '../../hooks/use-store.ts';
import { getSession, subscribeSession } from '../../features/auth/store.ts';
import { useKocStatus } from './auth.tsx';
import { errorMessage } from '../../lib/api.ts';
import { navigate } from '../../lib/router.ts';
import { fetchProducts, submitLead } from '../api.ts';
import type { Product } from '../api.ts';
import { money } from '../cart.ts';

function FormCard({ title, sub, children }: { title: string; sub?: string; children?: any }) {
  return (
    <div className="rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8">
      <h2 className="font-display text-2xl font-bold text-brand-800">{title}</h2>
      {sub ? <p className="mt-1 text-sm text-stone-500">{sub}</p> : null}
      <span className="gold-rule mt-3 mb-6 bg-gold-500" />
      {children}
    </div>
  );
}

function ContactCard() {
  const rows = [
    { icon: 'phone-call', label: 'Hotline / Zalo', value: BRAND.hotline, href: HOTLINE_HREF },
    { icon: 'phone', label: 'Điện thoại', value: BRAND.phones },
    { icon: 'mail', label: 'Email', value: BRAND.email, href: 'mailto:' + BRAND.email },
    { icon: 'clock', label: 'Giờ làm việc', value: BRAND.workHours },
  ];
  return (
    <div className="rounded-3xl bg-brand-800 p-6 text-white sm:p-8">
      <h2 className="font-display text-xl font-bold">Liên hệ trực tiếp</h2>
      <span className="gold-rule mt-2 mb-5 bg-gold-500" />
      <ul className="grid gap-4">
        {rows.map((r) => (
          <li key={r.label} className="flex gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-gold-300"><Icon name={r.icon} size={18} /></span>
            <span className="grid">
              <small className="text-xs text-white/60">{r.label}</small>
              {r.href ? <a href={r.href} className="font-semibold hover:text-gold-300">{r.value}</a> : <b className="font-semibold">{r.value}</b>}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <a href={HOTLINE_HREF} className="btn btn-gold">Gọi ngay</a>
        <a href={ZALO_HREF} target="_blank" rel="noopener" className="btn btn-ghost-light">Chat Zalo</a>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Yêu cầu báo giá
const QUOTE_EXTRAS = ['In logo / thiệp riêng', 'Xuất hoá đơn VAT', 'Giao nhiều địa chỉ', 'Túi quà, gói quà riêng'];
const QUOTE_STEPS = [
  { icon: 'send', title: 'Gửi yêu cầu', text: 'Chọn sản phẩm, số lượng và nhu cầu.' },
  { icon: 'phone-call', title: 'Tư vấn & báo giá', text: 'Nhung Việt liên hệ trong giờ làm việc.' },
  { icon: 'package-check', title: 'Xác nhận & giao hàng', text: 'Chốt đơn, đóng gói và giao tận nơi.' },
];
const QUOTE_FAQ = [
  { q: 'Bao lâu thì nhận được báo giá?', a: 'Nhung Việt liên hệ trong giờ làm việc (' + BRAND.workHours + '). Cần gấp, vui lòng gọi hotline.' },
  { q: 'Đặt số lượng lớn có giá riêng không?', a: 'Có. Báo giá được tính theo sản phẩm và số lượng thực tế của từng yêu cầu.' },
  { q: 'Có in logo, thiệp cho quà tặng doanh nghiệp?', a: 'Anh/chị chọn mục “In logo / thiệp riêng” trong form, nhân viên sẽ tư vấn chi tiết khi liên hệ.' },
];

function QuoteSection({ n, title, sub, children }: { n: number; title: string; sub?: string; children: any }) {
  return (
    <section className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-7">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-800 font-display font-bold text-gold-300">{n}</span>
        <div><h2 className="font-display text-lg font-bold text-brand-800">{title}</h2>{sub ? <p className="text-sm text-stone-500">{sub}</p> : null}</div>
      </div>
      {children}
    </section>
  );
}

function QField({ label, error, required, children, className }: { label: string; error?: string; required?: boolean; children: any; className?: string }) {
  return (
    <label className={cx('grid content-start gap-1.5', className)}>
      <span className="field-label">{label}{required ? <span className="text-wine-600"> *</span> : null}</span>
      {children}
      {error ? <small className="flex items-center gap-1 text-xs font-medium text-wine-600"><Icon name="circle-alert" size={13} /> {error}</small> : null}
    </label>
  );
}

export function QuotePage({ query }: PageProps) {
  const initialKind = query.loai === 'qua-tang' ? 'qua-tang' : 'bao-gia';
  const [kind, setKind] = React.useState(initialKind);
  const [products, setProducts] = React.useState<Product[] | null>(null);
  const [picked, setPicked] = React.useState<Record<string, number>>({});
  const [extras, setExtras] = React.useState<string[]>([]);
  const [form, setForm] = React.useState({ name: '', phone: '', email: '', company: '', area: '', when: '', note: '', website: '' });
  const [errs, setErrs] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [done, setDone] = React.useState<null | { lines: string[]; total: number }>(null);
  const session = useStore(subscribeSession, getSession);
  const user = session.user as { name?: string; phone?: string; email?: string } | null;
  const gift = kind === 'qua-tang';

  const redirect = query.loai === 'koc' ? '/koc#dang-ky' : query.loai === 'lien-he' ? '/lien-he' : '';
  React.useEffect(() => { if (!redirect) setSeo({ title: (gift ? 'Quà tặng doanh nghiệp' : 'Yêu cầu báo giá') + ' | Nhung Việt', description: 'Gửi yêu cầu báo giá sản phẩm Nhung Việt, đặt quà tặng doanh nghiệp số lượng lớn.' }); }, [gift]);
  React.useEffect(() => { if (redirect) navigate(redirect, { replace: true }); }, []);
  React.useEffect(() => {
    fetchProducts({ pageSize: 40 }).then((d) => {
      setProducts(d.items || []);
      if (query.sp && (d.items || []).some((p) => p.id === query.sp)) setPicked({ [query.sp]: initialKind === 'qua-tang' ? 20 : 10 });
    }).catch(() => setProducts([]));
  }, []);
  React.useEffect(() => {
    if (!user) return;
    setForm((f) => ({ ...f, name: f.name || user.name || '', phone: f.phone || user.phone || '', email: f.email || user.email || '' }));
  }, [user && user.email]);

  const set = (key: keyof typeof form) => (e: any) => { const v = e.target.value; setForm((f) => ({ ...f, [key]: v })); if (errs[key]) setErrs((x) => ({ ...x, [key]: '' })); };
  const toggle = (p: Product) => setPicked((m) => { const n = { ...m }; if (n[p.id]) delete n[p.id]; else n[p.id] = gift ? 20 : 10; return n; });
  const setQtyOf = (id: string, q: number) => setPicked((m) => ({ ...m, [id]: Math.max(1, Math.min(100000, q || 1)) }));
  const chosen = (products || []).filter((p) => picked[p.id]);
  const totalQty = chosen.reduce((n, p) => n + picked[p.id], 0);
  const listTotal = chosen.reduce((n, p) => n + (p.price > 0 ? p.price * picked[p.id] : 0), 0);

  const submit = async (e: any) => {
    e.preventDefault();
    setError('');
    const v: Record<string, string> = {};
    if (!chosen.length && form.note.trim().length < 5) v.products = 'Chọn ít nhất 1 sản phẩm, hoặc ghi rõ nhu cầu ở ô ghi chú.';
    if (form.name.trim().length < 2) v.name = 'Vui lòng nhập họ tên.';
    if (!/^(\+?84|0)\d{8,10}$/.test(form.phone.replace(/[\s.()-]/g, ''))) v.phone = 'Số điện thoại chưa đúng (VD: 0938 133 830).';
    if (form.email && !/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(form.email.trim())) v.email = 'Email chưa đúng.';
    setErrs(v);
    if (Object.keys(v).length) {
      const first = document.querySelector('[data-err="1"]');
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const lines = chosen.map((p) => p.name + ' × ' + picked[p.id]);
    const message = [
      lines.length ? 'Sản phẩm:\n' + lines.map((l) => '- ' + l).join('\n') : '',
      listTotal ? 'Tạm tính theo giá niêm yết: ' + money(listTotal) : '',
      form.when ? 'Thời gian cần hàng: ' + form.when.split('-').reverse().join('/') : '',
      extras.length ? 'Yêu cầu thêm: ' + extras.join(', ') : '',
      form.note.trim() ? 'Ghi chú: ' + form.note.trim() : '',
    ].filter(Boolean).join('\n');
    setBusy(true);
    try {
      await submitLead({
        type: kind, name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim(),
        company: form.company.trim(), area: form.area.trim(),
        productId: chosen.length ? chosen[0].id : '', quantity: totalQty, message,
        source: location.pathname + location.search, website: form.website,
      });
      setDone({ lines, total: listTotal });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) { setError(errorMessage(err)); }
    setBusy(false);
  };

  return (
    <>
      {/* ---------- Đầu trang */}
      <section className="relative isolate overflow-hidden bg-brand-900 text-white">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(560px_320px_at_100%_0%,rgba(200,164,106,0.32),transparent_70%)]" />
        <Container className="grid items-end gap-8 py-10 lg:grid-cols-[1fr_auto] lg:py-12">
          <div>
            <nav aria-label="Đường dẫn" className="mb-5 flex items-center gap-1.5 text-[12.5px] text-white/60">
              <a href="/" className="hover:text-white">Trang chủ</a><Icon name="chevron-right" size={13} /><span className="text-white/90">Yêu cầu báo giá</span>
            </nav>
            <span className="kicker text-gold-300">{gift ? 'Quà tặng doanh nghiệp' : 'Báo giá theo số lượng'}</span>
            <h1 className="mt-2 font-display text-[30px] leading-tight font-bold sm:text-[40px]">{gift ? 'Quà tặng cao cấp cho đối tác & nhân viên' : 'Nhận báo giá riêng cho đơn số lượng lớn'}</h1>
            <p className="mt-3 max-w-2xl text-[15.5px] text-white/80">Chọn sản phẩm và số lượng, Nhung Việt sẽ liên hệ tư vấn và gửi báo giá trong giờ làm việc ({BRAND.workHours}).</p>
          </div>
          <div role="tablist" aria-label="Loại yêu cầu" className="grid grid-cols-2 gap-1 rounded-2xl bg-white/10 p-1 ring-1 ring-white/15">
            {([['bao-gia', 'Mua số lượng lớn', 'shopping-bag'], ['qua-tang', 'Quà tặng doanh nghiệp', 'gift']] as const).map(([k, label, ic]) => (
              <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => setKind(k)}
                className={cx('flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition', kind === k ? 'bg-gold-400 text-brand-950' : 'text-white/80 hover:text-white')}>
                <Icon name={ic} size={16} /> {label}
              </button>
            ))}
          </div>
        </Container>
        <div className="h-1 bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" />
      </section>

      {done ? (
        <Container className="py-12">
          <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-white p-8 text-center shadow-card animate-fade-in" role="status">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-moss-600 text-white ring-8 ring-moss-50"><Icon name="check" size={32} /></span>
            <h2 className="mt-5 font-display text-[28px] font-bold text-brand-800">Đã nhận yêu cầu của anh/chị</h2>
            <p className="mt-2 text-stone-600">Nhung Việt sẽ gọi số <b className="text-ink">{form.phone}</b> để tư vấn và gửi báo giá trong giờ làm việc.</p>
            {done.lines.length ? (
              <ul className="mx-auto mt-6 grid max-w-md gap-2 rounded-2xl bg-cream p-4 text-left text-sm">
                {done.lines.map((l) => <li key={l} className="flex gap-2"><Icon name="package" size={15} className="mt-0.5 shrink-0 text-gold-700" /> {l}</li>)}
              </ul>
            ) : null}
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <a href={HOTLINE_HREF} className="btn btn-primary"><Icon name="phone-call" size={16} /> Cần gấp? Gọi {BRAND.hotline}</a>
              <a href="/san-pham" className="btn btn-outline">Xem sản phẩm</a>
            </div>
          </div>
        </Container>
      ) : (
        <Container className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 py-10 lg:grid-cols-[minmax(0,1fr)_360px]">
          <form onSubmit={submit} noValidate className="grid gap-5">
            <QuoteSection n={1} title="Chọn sản phẩm & số lượng" sub="Chọn một hoặc nhiều sản phẩm. Số lượng có thể điều chỉnh khi được tư vấn.">
              <div data-err={errs.products ? '1' : undefined}>
                {!products ? <p className="text-sm text-stone-500">Đang tải sản phẩm…</p> : null}
                <ul className="grid items-start gap-3 sm:grid-cols-2">
                  {(products || []).map((p) => {
                    const on = !!picked[p.id];
                    return (
                      <li key={p.id} className={cx('rounded-2xl border p-3 transition', on ? 'border-brand-800 bg-brand-50/60 ring-1 ring-brand-800' : 'border-line bg-white hover:border-brand-300')}>
                        <button type="button" onClick={() => toggle(p)} aria-pressed={on} className="flex w-full items-center gap-3 text-left">
                          <img src={p.thumb || IMG + 'hop-6-lo.jpg'} alt="" className="h-14 w-14 shrink-0 rounded-xl bg-white object-contain ring-1 ring-line" />
                          <span className="min-w-0 flex-1">
                            <b className="line-clamp-2 text-[13.5px] leading-snug text-ink">{p.name}</b>
                            <small className="text-xs text-stone-500">{p.price > 0 ? money(p.price) + ' / sp' : 'Liên hệ báo giá'}</small>
                          </span>
                          <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 transition', on ? 'border-brand-800 bg-brand-800 text-white' : 'border-stone-300 bg-white')}>{on ? <Icon name="check" size={14} /> : null}</span>
                        </button>
                        {on ? (
                          <div className="mt-3 flex items-center gap-2 border-t border-brand-100 pt-3 animate-fade-in">
                            <span className="text-xs font-semibold text-stone-500">Số lượng</span>
                            <div className="ml-auto flex items-center rounded-xl border border-line bg-white">
                              <button type="button" aria-label="Giảm" onClick={() => setQtyOf(p.id, picked[p.id] - (picked[p.id] > 10 ? 5 : 1))} className="grid h-9 w-9 place-items-center text-stone-500 hover:text-brand-800"><Icon name="minus" size={15} /></button>
                              <input aria-label={'Số lượng ' + p.name} type="number" min={1} value={picked[p.id]} onChange={(e: any) => setQtyOf(p.id, parseInt(e.target.value, 10))} className="h-9 w-16 border-x border-line text-center text-sm font-bold outline-none [appearance:textfield]" />
                              <button type="button" aria-label="Tăng" onClick={() => setQtyOf(p.id, picked[p.id] + (picked[p.id] >= 10 ? 5 : 1))} className="grid h-9 w-9 place-items-center text-stone-500 hover:text-brand-800"><Icon name="plus" size={15} /></button>
                            </div>
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
                {errs.products ? <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-wine-600"><Icon name="circle-alert" size={15} /> {errs.products}</p> : null}
              </div>
            </QuoteSection>

            <QuoteSection n={2} title={gift ? 'Nhu cầu quà tặng' : 'Nhu cầu của anh/chị'}>
              <div className="grid gap-4 sm:grid-cols-2">
                <QField label="Thời gian cần hàng"><input type="date" className="field-input" value={form.when} onChange={set('when')} min={new Date().toISOString().slice(0, 10)} /></QField>
                <QField label="Khu vực giao hàng"><input className="field-input" value={form.area} onChange={set('area')} placeholder="VD: TP. Hồ Chí Minh" /></QField>
              </div>
              <p className="field-label mt-5">Yêu cầu thêm</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {QUOTE_EXTRAS.map((x) => {
                  const on = extras.includes(x);
                  return (
                    <button key={x} type="button" aria-pressed={on} onClick={() => setExtras((l) => (on ? l.filter((y) => y !== x) : [...l, x]))}
                      className={cx('inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition', on ? 'border-moss-600 bg-moss-50 text-moss-800' : 'border-line bg-white text-stone-600 hover:border-moss-300')}>
                      <Icon name={on ? 'check' : 'plus'} size={13} /> {x}
                    </button>
                  );
                })}
              </div>
              <QField label="Ghi chú" className="mt-5"><textarea className="field-input min-h-[96px] resize-y" value={form.note} onChange={set('note')} placeholder={gift ? 'Dịp tặng quà, nội dung thiệp, ngân sách dự kiến…' : 'Mục đích sử dụng, yêu cầu đóng gói…'} /></QField>
            </QuoteSection>

            <QuoteSection n={3} title="Thông tin liên hệ" sub="Nhung Việt gọi lại theo số điện thoại này.">
              <div className="grid gap-4 sm:grid-cols-2">
                <div data-err={errs.name ? '1' : undefined}><QField label="Họ và tên" required error={errs.name}><input className={cx('field-input', errs.name && '!border-wine-400')} value={form.name} onChange={set('name')} autoComplete="name" placeholder="Nguyễn Văn A" /></QField></div>
                <div data-err={errs.phone ? '1' : undefined}><QField label="Số điện thoại" required error={errs.phone}><input className={cx('field-input', errs.phone && '!border-wine-400')} value={form.phone} onChange={set('phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="0938 133 830" /></QField></div>
                <QField label="Email" error={errs.email}><input className={cx('field-input', errs.email && '!border-wine-400')} value={form.email} onChange={set('email')} type="email" autoComplete="email" placeholder="ten@congty.vn" /></QField>
                <QField label={gift ? 'Tên công ty' : 'Tên công ty / cửa hàng'}><input className="field-input" value={form.company} onChange={set('company')} autoComplete="organization" /></QField>
              </div>
              <input type="text" name="website" value={form.website} onChange={set('website')} tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            </QuoteSection>

            {error ? <p className="flex items-center gap-2 rounded-xl border border-wine-100 bg-wine-50 px-4 py-3 text-sm text-wine-700" role="alert"><Icon name="circle-alert" size={16} /> {error}</p> : null}
            <div className="flex flex-wrap items-center gap-4 lg:hidden">
              <button type="submit" disabled={busy} className="btn btn-primary btn-lg w-full">{busy ? 'Đang gửi…' : <>Gửi yêu cầu báo giá <Icon name="send" size={17} /></>}</button>
            </div>
          </form>

          {/* Tóm tắt */}
          <aside className="grid gap-4 lg:sticky lg:top-28">
            <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
              <h2 className="font-display text-lg font-bold text-brand-800">Tóm tắt yêu cầu</h2>
              {chosen.length ? (
                <ul className="mt-4 grid gap-2.5">
                  {chosen.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 text-sm">
                      <img src={p.thumb || IMG + 'hop-6-lo.jpg'} alt="" className="h-10 w-10 shrink-0 rounded-lg bg-cream object-contain" />
                      <span className="line-clamp-2 min-w-0 flex-1">{p.name}</span>
                      <b className="whitespace-nowrap text-brand-800">× {picked[p.id]}</b>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-3 rounded-2xl bg-cream px-4 py-5 text-center text-sm text-stone-500">Chưa chọn sản phẩm nào.</p>}
              <dl className="mt-4 grid gap-2 border-t border-line pt-4 text-sm">
                <div className="flex justify-between"><dt className="text-stone-500">Tổng số lượng</dt><dd className="font-bold">{totalQty}</dd></div>
                {listTotal ? <div className="flex justify-between"><dt className="text-stone-500">Theo giá niêm yết</dt><dd className="font-display text-lg font-bold text-wine-600">{money(listTotal)}</dd></div> : null}
              </dl>
              {listTotal ? <p className="mt-2 text-xs text-stone-500">Chỉ để tham khảo — báo giá chính thức tính theo số lượng thực tế.</p> : null}
              <button type="button" disabled={busy} onClick={(e: any) => { const f = document.querySelector('main form') as HTMLFormElement | null; if (f) f.requestSubmit(); }} className="btn btn-primary btn-lg mt-5 hidden w-full lg:flex">{busy ? 'Đang gửi…' : <>Gửi yêu cầu báo giá <Icon name="send" size={17} /></>}</button>
              <p className="mt-3 text-center text-xs text-stone-400">Thông tin chỉ dùng để liên hệ tư vấn — <a href="/chinh-sach-bao-mat" className="underline">chính sách bảo mật</a>.</p>
            </div>
            <ol className="grid gap-3 rounded-3xl bg-brand-800 p-6 text-white">
              {QUOTE_STEPS.map((st, i) => (
                <li key={st.title} className="flex gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-gold-300"><Icon name={st.icon} size={17} /></span>
                  <span className="text-sm"><b className="block">{i + 1}. {st.title}</b><span className="text-white/70">{st.text}</span></span>
                </li>
              ))}
              <a href={HOTLINE_HREF} className="btn btn-gold mt-2 w-full"><Icon name="phone-call" size={16} /> {BRAND.hotline}</a>
            </ol>
          </aside>
        </Container>
      )}

      <section className="border-t border-line bg-cream-200/50 py-12">
        <Container className="grid gap-10 lg:grid-cols-2">
          <div>
            <span className="kicker text-gold-700">Đã được tin chọn</span>
            <h2 className="section-title mt-2">Quà tặng cho doanh nghiệp</h2>
            <p className="mt-3 text-[15px] text-stone-600">Hộp 3, 6 và 10 lọ × 30 ml — đã được các doanh nghiệp như {CORPORATE_CLIENTS.join(', ')} lựa chọn.</p>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {['hop-3-lo.jpg', 'hop-6-lo.jpg', 'hop-10-lo.jpg'].map((img) => <img key={img} src={IMG + img} alt="" loading="lazy" className="aspect-square w-full rounded-2xl bg-white object-cover ring-1 ring-line" />)}
            </div>
          </div>
          <div className="grid content-start gap-3">
            {QUOTE_FAQ.map((f, i) => (
              <details key={f.q} open={i === 0} className="group rounded-2xl border border-line bg-white p-5 open:border-gold-300">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-brand-800">
                  {f.q}
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cream transition group-open:rotate-45 group-open:bg-gold-400"><Icon name="plus" size={16} /></span>
                </summary>
                <p className="mt-3 text-[14.5px] text-stone-600">{f.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}

// ------------------------------------------------------------------ KOC & Cộng tác viên (thay trang đại lý)
const KOC_FAQ = [
  { q: 'Tham gia có mất phí không?', a: 'Không. Đăng ký KOC / cộng tác viên hoàn toàn miễn phí, không cần vốn và không cần nhập hàng.' },
  { q: 'Hoa hồng được tính như thế nào?', a: 'Tam Nông sẽ trao đổi chính sách hoa hồng cụ thể khi liên hệ xác nhận đăng ký của anh/chị.' },
  { q: 'Tôi có phải tự giao hàng không?', a: 'Không. Khách đặt hàng qua mã giới thiệu của anh/chị, Tam Nông lo xác nhận đơn, đóng gói và giao hàng.' },
  { q: 'Xem trạng thái duyệt ở đâu?', a: 'Đăng nhập rồi vào Tài khoản → KOC & Cộng tác viên. Trạng thái cập nhật ngay khi Tam Nông duyệt hồ sơ.', href: '/tai-khoan?tab=koc', link: 'Mở tài khoản' },
  { q: 'Kênh nào phù hợp để tham gia?', a: 'TikTok, Facebook, YouTube, Zalo, hoặc bán hàng trực tiếp cho người quen — miễn là anh/chị có cộng đồng quan tâm đến sức khỏe và quà tặng.' },
];
const KOC_FIT_ICONS = ['clapperboard', 'store', 'briefcase-business', 'leaf'];
const KOC_SELL_POINTS = [
  { icon: 'trees', title: 'Nguồn gốc rõ ràng', text: 'Trang trại nai 200 ha tại Đắk Lắk.', href: '/gioi-thieu#trang-trai' },
  { icon: 'list-checks', title: 'Quy trình 13 công đoạn', text: 'Từ nhung nai tươi đến lọ thành phẩm.', href: '/quy-trinh-san-xuat' },
  { icon: 'file-check-2', title: 'Hồ sơ công khai', text: 'HACCP CODEX 2023, kiểm nghiệm, tự công bố.', href: '/ho-so-san-pham' },
  { icon: 'gift', title: 'Dễ làm quà tặng', text: 'Hộp 3, 6 và 10 lọ × 30 ml sang trọng.', href: '/danh-muc/nhung-nai-mat-ong' },
];

function KocStatusBanner() {
  const session = useStore(subscribeSession, getSession);
  const koc = useKocStatus(!!session.user);
  if (!session.user || !koc) return null;
  return (
    <a href="/tai-khoan?tab=koc" className="mt-6 inline-flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-sm ring-1 ring-white/20 transition hover:bg-white/15">
      <Icon name="badge-check" size={18} className="text-gold-300" />
      <span>Anh/chị đã đăng ký KOC — trạng thái: <b className="text-gold-300">{koc.statusLabel}</b></span>
      <Icon name="arrow-right" size={15} />
    </a>
  );
}

export function KocPage() {
  React.useEffect(() => setSeo({ title: 'KOC & Cộng tác viên | Nhung Việt', description: KOC.text }), []);
  return (
    <>
      {/* ---------- Đầu trang */}
      <section className="relative isolate overflow-hidden bg-brand-900 text-white">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(620px_360px_at_95%_10%,rgba(200,164,106,0.32),transparent_70%),radial-gradient(520px_360px_at_0%_100%,rgba(62,98,74,0.5),transparent_70%)]" />
        <Container className="grid items-center gap-10 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:py-16">
          <div>
            <nav aria-label="Đường dẫn" className="mb-5 flex items-center gap-1.5 text-[12.5px] text-white/60">
              <a href="/" className="hover:text-white">Trang chủ</a><Icon name="chevron-right" size={13} /><span className="text-white/90">KOC & Cộng tác viên</span>
            </nav>
            <span className="inline-flex items-center gap-2 rounded-full bg-gold-400/15 px-3 py-1 text-xs font-bold text-gold-300 ring-1 ring-gold-400/30"><Icon name="sparkles" size={13} /> Chương trình KOC Nhung Việt</span>
            <h1 className="mt-4 font-display text-[32px] leading-[1.15] font-bold sm:text-[44px]">Chia sẻ món quà sức khỏe, <span className="text-gold-300">nhận hoa hồng</span> mỗi đơn hàng</h1>
            <p className="mt-4 max-w-xl text-[16px] text-white/80">{KOC.text}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {['Miễn phí tham gia', 'Không cần vốn', 'Không ôm hàng', 'Tam Nông lo giao hàng'].map((t) => (
                <li key={t} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[13px] font-semibold"><Icon name="check" size={14} className="text-gold-300" /> {t}</li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#dang-ky" className="btn btn-gold btn-lg">Đăng ký ngay <Icon name="arrow-right" size={17} /></a>
              <a href="#quyen-loi" className="btn btn-ghost-light btn-lg">Xem quyền lợi</a>
            </div>
            <KocStatusBanner />
          </div>

          {/* Thẻ minh hoạ */}
          <div className="relative mx-auto w-full max-w-[400px]">
            <div className="rotate-2 rounded-[28px] bg-white p-5 text-ink shadow-[0_30px_60px_-20px_rgba(0,0,0,0.5)]">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-800 font-display text-sm font-bold text-gold-300">KOC</span>
                <span className="min-w-0 flex-1 text-sm"><b className="block">Kênh của bạn</b><span className="text-stone-500">Chia sẻ hộp quà Nhung Việt</span></span>
                <Icon name="badge-check" size={20} className="text-moss-600" />
              </div>
              <div className="mt-4 overflow-hidden rounded-2xl bg-cream">
                <img src={IMG + 'hop-6-lo.jpg'} alt="Hộp Nhung nai Mật ong 6 lọ" className="aspect-[4/3] w-full object-cover" />
              </div>
              <p className="mt-3 text-[15px] font-bold text-brand-800">Nhung nai Mật ong Đông trùng hạ thảo</p>
              <p className="text-xs text-stone-500">Hộp 3 · 6 · 10 lọ × 30 ml</p>
              <div className="mt-4 flex items-center gap-2 border-t border-line pt-4">
                {[['TikTok', 'music-2'], ['Facebook', 'thumbs-up'], ['YouTube', 'play'], ['Zalo', 'message-circle']].map(([n, ic]) => (
                  <span key={n} title={n} className="grid h-9 w-9 place-items-center rounded-full bg-cream text-brand-800"><Icon name={ic} size={16} /></span>
                ))}
                <span className="ml-auto rounded-full bg-moss-50 px-3 py-1 text-xs font-bold text-moss-700 ring-1 ring-moss-200">Đơn thành công</span>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-4 flex items-center gap-2 rounded-2xl bg-gold-400 px-4 py-2.5 text-sm font-bold text-brand-950 shadow-lift sm:-left-8">
              <Icon name="badge-percent" size={18} /> Hoa hồng mỗi đơn
            </div>
          </div>
        </Container>
        <div className="h-1 bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" />
      </section>

      {/* ---------- Quyền lợi */}
      <section id="quyen-loi" className="scroll-mt-24 py-14 lg:py-20">
        <Container>
          <SectionHead center kicker="Quyền lợi" title="Anh/chị nhận được gì khi tham gia?" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {KOC.benefits.map((b, i) => (
              <div key={b.title} className={cx('group relative overflow-hidden rounded-3xl p-6 transition hover:-translate-y-1', i === 0 ? 'bg-brand-800 text-white shadow-lift' : 'border border-line bg-white shadow-card')}>
                <span className={cx('absolute -top-3 right-3 font-display text-[64px] font-extrabold opacity-10', i === 0 ? 'text-gold-300' : 'text-brand-800')}>0{i + 1}</span>
                <span className={cx('grid h-12 w-12 place-items-center rounded-2xl', i === 0 ? 'bg-gold-400 text-brand-950' : 'bg-moss-50 text-moss-700')}><Icon name={b.icon} size={22} /></span>
                <h3 className={cx('mt-5 font-display text-lg font-bold', i === 0 ? 'text-white' : 'text-brand-800')}>{b.title}</h3>
                <p className={cx('mt-1.5 text-sm', i === 0 ? 'text-white/75' : 'text-stone-600')}>{b.text}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ---------- Sản phẩm sẽ giới thiệu */}
      <section className="bg-cream-200/60 py-14 lg:py-20">
        <Container className="grid items-center gap-10 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="grid grid-cols-3 items-end gap-3">
            {[['hop-3-lo.jpg', 'Hộp 3 lọ'], ['hop-6-lo.jpg', 'Hộp 6 lọ'], ['hop-10-lo.jpg', 'Hộp 10 lọ']].map(([img, label], i) => (
              <a key={img} href="/danh-muc/nhung-nai-mat-ong" className={cx('group rounded-3xl bg-white p-2.5 shadow-card ring-1 ring-line transition hover:-translate-y-1', i === 1 && 'pb-6 ring-2 ring-gold-400')}>
                <img src={IMG + img} alt={label} className="aspect-square w-full rounded-2xl object-cover" />
                <span className="mt-2 block text-center text-[13px] font-bold text-brand-800">{label}</span>
              </a>
            ))}
          </div>
          <div>
            <span className="kicker text-gold-700">Sản phẩm giới thiệu</span>
            <h2 className="section-title mt-2">Sản phẩm có câu chuyện, dễ chia sẻ</h2>
            <p className="mt-3 text-[15.5px] text-stone-600">Nhung nai Mật ong Đông trùng hạ thảo của Tam Nông có nguồn gốc, quy trình và hồ sơ công khai — anh/chị có sẵn nội dung đáng tin để giới thiệu.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {KOC_SELL_POINTS.map((p) => (
                <a key={p.title} href={p.href} className="group flex gap-3 rounded-2xl border border-line bg-white p-4 transition hover:border-gold-400">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-moss-50 text-moss-700"><Icon name={p.icon} size={19} /></span>
                  <span className="min-w-0 text-sm"><b className="block text-brand-800 group-hover:text-gold-700">{p.title}</b><span className="text-stone-500">{p.text}</span></span>
                </a>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* ---------- Lộ trình */}
      <section className="relative overflow-hidden bg-moss-800 py-14 text-white lg:py-20">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(500px_300px_at_90%_0%,rgba(200,164,106,0.22),transparent_70%)]" />
        <Container className="relative">
          <div className="mx-auto max-w-2xl text-center">
            <span className="kicker text-gold-300">Lộ trình tham gia</span>
            <h2 className="mt-2 font-display text-[28px] font-bold sm:text-[34px]">Bắt đầu chỉ với 4 bước</h2>
          </div>
          <ol className="relative mt-12 grid gap-8 lg:grid-cols-4 lg:gap-6">
            <span aria-hidden="true" className="absolute top-7 right-[12%] left-[12%] hidden h-0.5 bg-gradient-to-r from-gold-400/20 via-gold-400/70 to-gold-400/20 lg:block" />
            {KOC.steps.map((step, i) => (
              <li key={step.title} className="relative flex gap-4 lg:flex-col lg:items-center lg:text-center">
                <span className="relative z-10 grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gold-400 font-display text-xl font-extrabold text-brand-950 ring-8 ring-moss-800">{i + 1}</span>
                <span className="lg:mt-4">
                  <b className="block font-display text-lg">{step.title}</b>
                  <span className="mt-1 block text-sm text-white/75">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* ---------- Phù hợp với */}
      <section className="py-14 lg:py-20">
        <Container>
          <SectionHead center kicker="Phù hợp với" title="Ai có thể trở thành KOC Nhung Việt?" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {KOC.fits.map((t, i) => (
              <div key={t} className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-card lg:flex-col lg:items-start">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-800"><Icon name={KOC_FIT_ICONS[i] || 'user-round'} size={22} /></span>
                <p className="text-[15px] font-semibold text-ink">{t}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ---------- Đăng ký */}
      <section id="dang-ky" className="scroll-mt-24 bg-cream-200/60 py-14 lg:py-20">
        <Container className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">
          <FormCard title="Đăng ký KOC / Cộng tác viên" sub="Miễn phí tham gia. Tam Nông sẽ liên hệ để trao đổi chính sách hoa hồng.">
            <LeadForm type="koc" source="koc" />
          </FormCard>
          <aside className="grid content-start gap-5 lg:sticky lg:top-28">
            <div className="rounded-3xl bg-brand-800 p-6 text-white">
              <h3 className="font-display text-lg font-bold">Sau khi gửi đăng ký</h3>
              <ul className="mt-4 grid gap-3 text-sm text-white/85">
                {['Tam Nông liên hệ trong giờ làm việc (' + BRAND.workHours + ').', 'Trao đổi chính sách hoa hồng và kênh chia sẻ.', 'Nhận mã giới thiệu cùng bộ hình ảnh sản phẩm.'].map((t, i) => (
                  <li key={t} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold-400 text-xs font-bold text-brand-950">{i + 1}</span> {t}</li>
                ))}
              </ul>
              <a href="/tai-khoan?tab=koc" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-300 hover:text-gold-200">Theo dõi trạng thái trong tài khoản <Icon name="arrow-right" size={15} /></a>
            </div>
            <ContactCard />
          </aside>
        </Container>
      </section>

      {/* ---------- Hỏi đáp */}
      <section className="py-14 lg:py-20">
        <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <span className="kicker text-gold-700">Hỏi đáp</span>
            <h2 className="section-title mt-2">Câu hỏi thường gặp về KOC</h2>
            <p className="mt-3 text-[15px] text-stone-600">Chưa thấy câu trả lời? Gọi <a href={HOTLINE_HREF} className="font-semibold text-brand-800">{BRAND.hotline}</a>{ZALO_HREF ? <> hoặc <a href={ZALO_HREF} target="_blank" rel="noopener" className="font-semibold text-brand-800">nhắn Zalo</a></> : null}.</p>
          </div>
          <div className="grid gap-3">
            {KOC_FAQ.map((f, i) => (
              <details key={f.q} open={i === 0} className="group rounded-2xl border border-line bg-white p-5 shadow-card open:border-gold-300">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-brand-800">
                  {f.q}
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cream transition group-open:rotate-45 group-open:bg-gold-400 group-open:text-brand-950"><Icon name="plus" size={16} /></span>
                </summary>
                <p className="mt-3 text-[14.5px] text-stone-600">{f.a} {f.href ? <a href={f.href} className="font-semibold text-brand-800 underline">{f.link}</a> : null}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-t border-line pb-14 pt-12">
        <Container>
          <SectionHead center kicker="Mạng lưới" title="Sản phẩm Tam Nông có mặt tại" />
          <LogoMarquee logos={RETAIL_LOGOS} />
        </Container>
      </section>
    </>
  );
}

// ------------------------------------------------------------------ Liên hệ
/** Giờ làm việc 8:00–18:00 mỗi ngày, theo giờ Việt Nam. */
function useOpenNow() {
  const calc = () => {
    const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()));
    return h >= 8 && h < 18;
  };
  const [open, setOpen] = React.useState(calc);
  React.useEffect(() => { const t = setInterval(() => setOpen(calc()), 60000); return () => clearInterval(t); }, []);
  return open;
}

const CONTACT_FAQ = [
  { q: 'Đặt hàng như thế nào?', a: 'Chọn sản phẩm, thêm vào giỏ và điền địa chỉ giao hàng — không cần tạo tài khoản. Anh/chị cũng có thể gọi hoặc nhắn Zalo hotline để được đặt giúp.', href: '/san-pham', link: 'Xem sản phẩm' },
  { q: 'Thanh toán bằng cách nào?', a: 'Thanh toán khi nhận hàng (COD) hoặc chuyển khoản. Nhân viên sẽ xác nhận đơn qua điện thoại trước khi giao.' },
  { q: 'Làm sao kiểm tra đơn đã đặt?', a: 'Nhập mã đơn và số điện thoại tại trang Tra cứu đơn hàng. Nếu đặt khi đã đăng nhập, đơn còn hiện trong mục Tài khoản.', href: '/tra-cuu-don-hang', link: 'Tra cứu đơn hàng' },
  { q: 'Công ty cần đặt quà tặng số lượng lớn?', a: 'Gửi yêu cầu quà tặng doanh nghiệp — Tam Nông tư vấn quy cách hộp, số lượng và báo giá riêng.', href: '/yeu-cau-bao-gia?loai=qua-tang', link: 'Gửi yêu cầu' },
  { q: 'Muốn trở thành KOC / cộng tác viên?', a: 'Đăng ký miễn phí trên trang KOC. Trạng thái duyệt hiển thị ngay trong tài khoản của anh/chị.', href: '/koc', link: 'Tìm hiểu KOC' },
];

export function ContactPage() {
  React.useEffect(() => setSeo({ title: 'Liên hệ | Nhung Việt', description: 'Liên hệ Công ty Cổ phần Tam Nông — Nhung Việt: ' + BRAND.address + '. Hotline ' + BRAND.hotline + '.' }), []);
  const open = useOpenNow();
  const places = [
    { key: 'tru-so', icon: 'building-2', label: BRAND.officeLabel, lines: BRAND.addressLines, query: 'Thăng Long Home Hưng Phú, Tam Bình, Thủ Đức, Hồ Chí Minh' },
    { key: 'xuong', icon: 'factory', label: BRAND.companyLabel, lines: BRAND.companyAddressLines, query: '131 Đường số 24, Tam Bình, Thủ Đức, Hồ Chí Minh' },
  ];
  const [place, setPlace] = React.useState(0);
  const current = places[place];
  const quick = [
    { icon: 'phone-call', title: 'Gọi hotline', value: BRAND.hotline, href: HOTLINE_HREF, tone: 'bg-brand-800 text-white', iconTone: 'bg-white/15 text-gold-300', sub: 'text-white/70' },
    ...(ZALO_HREF ? [{ icon: 'message-circle', title: 'Chat Zalo', value: 'Phản hồi nhanh', href: ZALO_HREF, tone: 'bg-white text-ink', iconTone: 'bg-sky-50 text-sky-600', sub: 'text-stone-500', ext: true }] : []),
    { icon: 'mail', title: 'Gửi email', value: BRAND.email, href: 'mailto:' + BRAND.email, tone: 'bg-white text-ink', iconTone: 'bg-gold-100 text-gold-700', sub: 'text-stone-500' },
    { icon: 'facebook', title: 'Facebook', value: 'nhungviet.official', href: BRAND.facebook, tone: 'bg-white text-ink', iconTone: 'bg-brand-50 text-brand-800', sub: 'text-stone-500', ext: true },
  ];
  return (
    <>
      {/* ---------- Mở đầu */}
      <section className="relative overflow-hidden bg-brand-900 pb-24 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(640px_300px_at_90%_0%,rgba(200,164,106,0.28),transparent_70%),radial-gradient(480px_260px_at_0%_100%,rgba(61,104,74,0.3),transparent_70%)]" />
        <Container className="relative pt-10 sm:pt-14">
          <nav aria-label="Đường dẫn" className="mb-6 flex items-center gap-1.5 text-[12.5px] text-white/60">
            <a href="/" className="hover:text-white">Trang chủ</a>
            <Icon name="chevron-right" size={13} />
            <span className="text-white/90">Liên hệ</span>
          </nav>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <span className="kicker text-gold-300">Liên hệ Nhung Việt</span>
              <h1 className="mt-3 font-display text-[32px] leading-tight font-bold sm:text-[44px]">Chúng tôi luôn sẵn sàng <span className="text-gold-300">lắng nghe</span></h1>
              <p className="mt-4 text-[15.5px] text-white/80">Tư vấn sản phẩm, đặt hàng, quà tặng doanh nghiệp hay hợp tác — chọn cách thuận tiện nhất, Tam Nông phản hồi trong giờ làm việc.</p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-5 py-3 ring-1 ring-white/15">
              <span className="relative flex h-3 w-3">
                {open ? <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-moss-300 opacity-75" /> : null}
                <span className={'relative inline-flex h-3 w-3 rounded-full ' + (open ? 'bg-moss-300' : 'bg-stone-400')} />
              </span>
              <span className="leading-tight">
                <b className="block text-sm">{open ? 'Đang trong giờ làm việc' : 'Ngoài giờ làm việc'}</b>
                <small className="text-xs text-white/70">{BRAND.workHours}</small>
              </span>
            </div>
          </div>
        </Container>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" />
      </section>

      {/* ---------- Kênh liên hệ nhanh */}
      <Container className="relative -mt-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quick.map((c) => (
            <a key={c.title} href={c.href} target={c.ext ? '_blank' : undefined} rel={c.ext ? 'noopener' : undefined}
              className={'group flex items-center gap-4 rounded-2xl p-5 shadow-lift ring-1 ring-black/5 transition hover:-translate-y-0.5 ' + c.tone}>
              <span className={'grid h-12 w-12 shrink-0 place-items-center rounded-xl ' + c.iconTone}><Icon name={c.icon} size={22} /></span>
              <span className="min-w-0 flex-1">
                <b className="block text-[15px]">{c.title}</b>
                <small className={'block truncate text-[13px] ' + c.sub}>{c.value}</small>
              </span>
              <Icon name="arrow-up-right" size={18} className="opacity-40 transition group-hover:opacity-100" />
            </a>
          ))}
        </div>
      </Container>

      {/* ---------- Form + thông tin */}
      <Container className="mt-14 grid gap-8 lg:grid-cols-[1fr_400px]">
        <FormCard title="Gửi tin nhắn cho chúng tôi" sub="Chọn chủ đề phù hợp — yêu cầu được chuyển thẳng tới bộ phận phụ trách.">
          <LeadForm type="lien-he" choosable source="lien-he" />
        </FormCard>

        <aside className="grid content-start gap-5">
          <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
            <h2 className="font-display text-lg font-bold text-brand-800">Thông tin công ty</h2>
            <span className="gold-rule mt-2 mb-4" />
            <dl className="grid gap-4 text-[15px]">
              <div className="flex gap-3">
                <Icon name="landmark" size={18} className="mt-0.5 shrink-0 text-gold-600" />
                <div><dt className="text-xs text-stone-500">Doanh nghiệp</dt><dd className="font-semibold text-ink">{BRAND.companyName}</dd></div>
              </div>
              <div className="flex gap-3">
                <Icon name="phone" size={18} className="mt-0.5 shrink-0 text-gold-600" />
                <div><dt className="text-xs text-stone-500">Điện thoại văn phòng</dt><dd className="font-semibold text-ink">{BRAND.phones}</dd></div>
              </div>
              <div className="flex gap-3">
                <Icon name="clock" size={18} className="mt-0.5 shrink-0 text-gold-600" />
                <div><dt className="text-xs text-stone-500">Giờ làm việc</dt><dd className="font-semibold text-ink">{BRAND.workHours}</dd></div>
              </div>
              {BRAND.taxId ? (
                <div className="flex gap-3">
                  <Icon name="file-text" size={18} className="mt-0.5 shrink-0 text-gold-600" />
                  <div><dt className="text-xs text-stone-500">Mã số thuế</dt><dd className="font-semibold text-ink">{BRAND.taxId}</dd></div>
                </div>
              ) : null}
            </dl>
          </div>

          <div className="rounded-3xl bg-moss-800 p-6 text-white">
            <h2 className="font-display text-lg font-bold">Bạn cần hỗ trợ khác?</h2>
            <ul className="mt-4 grid gap-2">
              {[
                ['receipt-text', 'Yêu cầu báo giá', '/yeu-cau-bao-gia'],
                ['gift', 'Quà tặng doanh nghiệp', '/yeu-cau-bao-gia?loai=qua-tang'],
                ['badge-percent', 'Đăng ký KOC & cộng tác viên', '/koc#dang-ky'],
                ['package-search', 'Tra cứu đơn hàng', '/tra-cuu-don-hang'],
              ].map(([icon, label, href]) => (
                <li key={href}>
                  <a href={href} className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-3 text-[15px] font-semibold ring-1 ring-white/10 transition hover:bg-white/10">
                    <Icon name={icon} size={18} className="text-gold-300" /> <span className="flex-1">{label}</span> <Icon name="chevron-right" size={16} className="opacity-60" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </Container>

      {/* ---------- Bản đồ */}
      <Container className="mt-16">
        <SectionHead kicker="Địa điểm" title="Ghé thăm Tam Nông" />
        <div className="grid overflow-hidden rounded-3xl border border-line bg-white shadow-card lg:grid-cols-[340px_1fr]">
          <div className="grid content-start gap-3 p-5 sm:p-6">
            {places.map((p, i) => (
              <button key={p.key} type="button" onClick={() => setPlace(i)} aria-pressed={place === i}
                className={'flex gap-4 rounded-2xl p-4 text-left transition ' + (place === i ? 'bg-brand-800 text-white shadow-card' : 'bg-cream hover:bg-cream-200')}>
                <span className={'grid h-11 w-11 shrink-0 place-items-center rounded-xl ' + (place === i ? 'bg-white/15 text-gold-300' : 'bg-white text-brand-800')}><Icon name={p.icon} size={20} /></span>
                <span>
                  <b className="block">{p.label}</b>
                  <small className={'mt-0.5 block text-[13.5px] leading-snug ' + (place === i ? 'text-white/75' : 'text-stone-600')}>{p.lines.join(', ')}</small>
                </span>
              </button>
            ))}
            <a href={'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(current.query)} target="_blank" rel="noopener" className="btn btn-outline mt-2">
              <Icon name="navigation" size={16} /> Chỉ đường tới {current.label.toLowerCase()}
            </a>
          </div>
          <iframe
            key={current.key}
            title={'Bản đồ ' + current.label}
            src={'https://www.google.com/maps?q=' + encodeURIComponent(current.query) + '&z=16&output=embed'}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-[320px] w-full border-0 lg:h-full lg:min-h-[380px]"
          />
        </div>
      </Container>

      {/* ---------- Câu hỏi thường gặp */}
      <Container className="mt-16 mb-4">
        <SectionHead center kicker="Hỗ trợ nhanh" title="Câu hỏi thường gặp" />
        <div className="mx-auto grid max-w-3xl gap-3">
          {CONTACT_FAQ.map((f, i) => (
            <details key={f.q} open={i === 0} className="group rounded-2xl border border-line bg-white px-5 py-4 shadow-card open:ring-1 open:ring-gold-300">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-brand-800 [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-cream text-brand-800 transition group-open:rotate-45"><Icon name="plus" size={16} /></span>
              </summary>
              <p className="mt-3 text-[15px] text-stone-600">{f.a}</p>
              {f.href ? <a href={f.href} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-gold-700 hover:text-brand-800">{f.link} <Icon name="arrow-right" size={14} /></a> : null}
            </details>
          ))}
        </div>
      </Container>
    </>
  );
}
