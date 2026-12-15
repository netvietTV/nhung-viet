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
export function ContactPage() {
  React.useEffect(() => setSeo({ title: 'Liên hệ | Nhung Việt', description: 'Liên hệ Công ty Cổ phần Tam Nông — Nhung Việt: ' + BRAND.address + '. Hotline ' + BRAND.hotline + '.' }), []);
  const places = [
    { label: BRAND.officeLabel, lines: BRAND.addressLines, query: BRAND.address },
    { label: BRAND.companyLabel, lines: BRAND.companyAddressLines, query: BRAND.companyAddress },
  ];
  return (
    <>
      <PageHero kicker="Liên hệ" title="Liên hệ Nhung Việt" sub={BRAND.companyName + ' — ' + BRAND.slogan} crumbs={[['Liên hệ']]} />
      <Container className="py-12">
        <div className="grid gap-5 md:grid-cols-2">
          {places.map((p) => (
            <div key={p.label} className="flex gap-4 rounded-2xl border border-line bg-white p-6 shadow-card">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-800"><Icon name="map-pin" size={22} /></span>
              <div>
                <h2 className="font-bold text-brand-800">{p.label}</h2>
                <p className="mt-1 text-[15px] text-stone-600">{p.lines.join(', ')}</p>
                <a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.query)} target="_blank" rel="noopener" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-gold-600 hover:text-brand-800">
                  Xem bản đồ <Icon name="external-link" size={14} />
                </a>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
          <FormCard title="Gửi tin nhắn" sub="Câu hỏi về sản phẩm, cách dùng, đặt hàng — chúng tôi trả lời trong giờ làm việc.">
            <LeadForm type="lien-he" choosable source="lien-he" />
          </FormCard>
          <aside className="grid content-start gap-5">
            <ContactCard />
            <a href={BRAND.facebook} target="_blank" rel="noopener" className="flex items-center gap-3 rounded-2xl border border-line bg-white p-5 shadow-card hover:shadow-lift">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 text-brand-800"><Icon name="facebook" size={18} /></span>
              <span className="grid"><b className="text-sm">Facebook</b><small className="text-xs text-stone-500">nhungviet.official</small></span>
            </a>
          </aside>
        </div>
      </Container>
    </>
  );
}
