// Trang có form gửi yêu cầu (không cần tài khoản): /koc, /yeu-cau-bao-gia, /lien-he.

import { Icon } from '../../components/icon.tsx';
import { BRAND, HOTLINE_HREF, ZALO_HREF } from '../../lib/brand.ts';
import { setSeo } from '../../lib/seo.ts';
import { CORPORATE_CLIENTS, IMG, KOC, RETAIL_LOGOS } from '../../constants/nv-content.ts';
import type { PageProps } from '../../types/index.ts';
import { LeadForm } from '../components/lead-form.tsx';
import { Container, LogoMarquee, PageHero, SectionHead } from '../components/ui.tsx';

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
export function QuotePage({ query }: PageProps) {
  const type = ['bao-gia', 'qua-tang', 'koc', 'lien-he'].includes(query.loai) ? query.loai : 'bao-gia';
  React.useEffect(() => setSeo({ title: 'Yêu cầu báo giá | Nhung Việt', description: 'Gửi yêu cầu báo giá sản phẩm Nhung Việt, đặt quà tặng doanh nghiệp số lượng lớn.' }), []);
  return (
    <>
      <PageHero kicker="Báo giá" title={type === 'qua-tang' ? 'Quà tặng doanh nghiệp' : 'Yêu cầu báo giá'} sub="Giá sản phẩm đang được cập nhật. Để lại thông tin, Nhung Việt sẽ gửi báo giá theo số lượng và tư vấn hộp quà phù hợp." crumbs={[['Yêu cầu báo giá']]} />
      <Container className="grid gap-8 py-12 lg:grid-cols-[1fr_380px]">
        <FormCard title="Thông tin yêu cầu" sub="Các ô có dấu * là bắt buộc.">
          <LeadForm type={type} choosable productId={query.sp || ''} />
        </FormCard>
        <aside className="grid content-start gap-5">
          <ContactCard />
          <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
            <img src={IMG + 'hop-nhung-nai-vang.jpg'} alt="Hộp quà Nhung nai Mật ong" loading="lazy" className="mb-4 aspect-[4/3] w-full rounded-2xl object-cover" />
            <h3 className="font-bold text-brand-800">Quà tặng cao cấp</h3>
            <p className="mt-1 text-sm text-stone-600">Hộp 3, 6 và 10 lọ × 30 ml — đã được các doanh nghiệp như {CORPORATE_CLIENTS.join(', ')} lựa chọn.</p>
          </div>
        </aside>
      </Container>
    </>
  );
}

// ------------------------------------------------------------------ KOC & Cộng tác viên (thay trang đại lý)
export function KocPage() {
  React.useEffect(() => setSeo({ title: 'KOC & Cộng tác viên | Nhung Việt', description: KOC.text }), []);
  return (
    <>
      <PageHero kicker={KOC.kicker} title={KOC.title} sub={KOC.text} crumbs={[['KOC & Cộng tác viên']]} image={IMG + 'cach-dung.jpg'} />
      <Container className="py-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {KOC.benefits.map((b) => (
            <div key={b.title} className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-moss-100 text-moss-700"><Icon name={b.icon} size={22} /></span>
              <h3 className="mt-4 font-bold text-brand-800">{b.title}</h3>
              <p className="mt-1 text-sm text-stone-600">{b.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-3xl bg-gradient-to-br from-moss-700 to-moss-900 p-7 text-white sm:p-10">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">Bắt đầu chỉ với 4 bước</h2>
          <ol className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {KOC.steps.map((step, i) => (
              <li key={step.title} className="relative">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-gold-400 font-display text-lg font-extrabold text-brand-950">{i + 1}</span>
                <h3 className="mt-3 font-bold">{step.title}</h3>
                <p className="mt-1 text-sm text-white/75">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-12 grid scroll-mt-28 gap-8 lg:grid-cols-[1fr_380px]" id="dang-ky">
          <FormCard title="Đăng ký KOC / Cộng tác viên" sub="Miễn phí tham gia. Tam Nông sẽ liên hệ để trao đổi chính sách hoa hồng.">
            <LeadForm type="koc" source="koc" />
          </FormCard>
          <aside className="grid content-start gap-5">
            <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
              <h3 className="font-bold text-brand-800">Phù hợp với</h3>
              <ul className="mt-3 grid gap-2.5 text-sm text-stone-600">
                {KOC.fits.map((t) => (
                  <li key={t} className="flex gap-2.5"><Icon name="check" size={17} className="mt-0.5 shrink-0 text-moss-600" /> {t}</li>
                ))}
              </ul>
            </div>
            <ContactCard />
            <div className="rounded-3xl border border-line bg-cream p-6">
              <h3 className="font-bold text-brand-800">Doanh nghiệp cần quà tặng số lượng lớn?</h3>
              <p className="mt-1 text-sm text-stone-600">Hộp 3, 6 và 10 lọ × 30 ml — nhận báo giá riêng theo số lượng.</p>
              <a href="/yeu-cau-bao-gia?loai=qua-tang" className="btn btn-outline mt-4">Quà tặng doanh nghiệp</a>
            </div>
          </aside>
        </div>

        <div className="mt-12">
          <SectionHead center kicker="Mạng lưới" title="Sản phẩm Tam Nông có mặt tại" />
          <LogoMarquee logos={RETAIL_LOGOS} />
        </div>
      </Container>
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
