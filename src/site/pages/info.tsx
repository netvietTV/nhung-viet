// Trang nội dung tĩnh: /gioi-thieu, /quy-trinh-san-xuat, /ho-so-san-pham, /chinh-sach-bao-mat.
// Nội dung lấy từ slide "TAMNONG_Showcase_2026" (src/constants/nv-content.ts).

import { Icon } from '../../components/icon.tsx';
import { BRAND } from '../../lib/brand.ts';
import { setSeo } from '../../lib/seo.ts';
import {
  COMPANY, DECLARED_AT, DOC_GROUPS, FARM, IMG, PROCESS_PHASES, PROCESS_STEPS, TAM_NONG_PRODUCTS, VALUES,
} from '../../constants/nv-content.ts';
import { Container, PageHero, SectionHead, cx } from '../components/ui.tsx';
import { NetworkSection, PartnerBand } from './home.tsx';

function useStaticSeo(title: string, description: string) {
  React.useEffect(() => setSeo({ title: title + ' | Nhung Việt', description }), []);
}

// ------------------------------------------------------------------ Giới thiệu
// Trang kể chuyện riêng (không lặp khối trang chủ): mở đầu → câu chuyện → từ trang trại đến lọ thành phẩm
// → giá trị → trang trại → sản phẩm Tam Nông → hệ thống phân phối → lời mời.
const ABOUT_STATS = [
  { value: '20', unit: 'năm', label: 'cung ứng & phát triển sản vật địa phương' },
  { value: '200', unit: 'ha', label: 'trang trại nai tại cao nguyên Đắk Lắk' },
  { value: '13', unit: 'công đoạn', label: 'quy trình sản xuất được kiểm soát' },
];

const JOURNEY = [
  { icon: 'trees', title: 'Trang trại', text: 'Đàn nai nuôi bán hoang dã trên 200 ha cao nguyên Đắk Lắk.', href: '#trang-trai' },
  { icon: 'flask-conical', title: 'Nguyên liệu', text: 'Mật ong 90%, nhung nai 5%, đông trùng hạ thảo 5%.', href: '/san-pham/nhung-nai-mat-ong-hop-6-lo' },
  { icon: 'factory', title: 'Sản xuất', text: '13 công đoạn: chế biến, chiết rót, thanh trùng, bảo ôn 15 ngày.', href: '/quy-trinh-san-xuat' },
  { icon: 'shield-check', title: 'Kiểm chứng', text: 'HACCP CODEX 2023, kết quả thử nghiệm và bản tự công bố.', href: '/ho-so-san-pham' },
  { icon: 'store', title: 'Đến tay khách', text: 'Có mặt tại nhiều hệ thống siêu thị và kênh bán lẻ toàn quốc.', href: '#phan-phoi' },
];

export function AboutPage() {
  useStaticSeo('Giới thiệu Tam Nông – Nhung Việt', 'Công ty Cổ phần Tam Nông — gần 20 năm cung ứng và phát triển sản vật địa phương; trang trại nai 200 ha tại Đắk Lắk; thương hiệu Nhung Việt.');
  return (
    <>
      {/* ---------- Mở đầu */}
      <section className="relative overflow-hidden bg-brand-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(700px_340px_at_85%_10%,rgba(200,164,106,0.28),transparent_70%),radial-gradient(500px_300px_at_0%_100%,rgba(61,104,74,0.35),transparent_70%)]" />
        <Container className="relative grid items-center gap-10 py-12 lg:grid-cols-[1.1fr_1fr] lg:py-16">
          <div>
            <nav aria-label="Đường dẫn" className="mb-6 flex items-center gap-1.5 text-[12.5px] text-white/60">
              <a href="/" className="hover:text-white">Trang chủ</a>
              <Icon name="chevron-right" size={13} />
              <span className="text-white/90">Giới thiệu</span>
            </nav>
            <span className="kicker text-gold-300">Về Công ty Cổ phần Tam Nông</span>
            <h1 className="mt-3 font-display text-[34px] leading-[1.15] font-bold sm:text-[46px]">
              Gần 20 năm <span className="text-gold-300">nâng tầm sản vật Việt</span>
            </h1>
            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-white/80">
              {COMPANY.yearsText} Nhung Việt là dòng sản phẩm Tam Nông ấp ủ và phát triển qua nhiều năm, từ chính trang trại nai của mình.
            </p>
            <p className="mt-4 font-display text-lg text-gold-300 italic">“{BRAND.slogan}”</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#hanh-trinh" className="btn btn-gold">Hành trình sản phẩm <Icon name="arrow-down" size={16} /></a>
              <a href="/san-pham" className="btn border border-white/30 text-white hover:bg-white/10">Xem sản phẩm</a>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[520px]">
            <img src={IMG + 'trang-trai-dong-co.jpg'} alt="Đàn nai trên đồng cỏ trang trại Tam Nông, Đắk Lắk" className="aspect-[4/3] w-full rounded-[28px] object-cover shadow-lift ring-1 ring-white/15" />
            <div className="absolute -bottom-6 left-3 flex items-center gap-3 rounded-2xl bg-white p-3 pr-5 text-ink shadow-lift sm:-left-8">
              <img src={IMG + 'logo-tam-nong.jpg'} alt="Logo Tam Nông" className="h-12 w-14 rounded-lg object-contain" />
              <div className="leading-tight">
                <b className="block text-sm text-brand-800">Công ty CP Tam Nông</b>
                <small className="text-xs text-stone-500">Chủ sở hữu thương hiệu Nhung Việt</small>
              </div>
            </div>
          </div>
        </Container>
        <div className="relative border-t border-white/10 bg-black/15">
          <Container className="grid divide-y divide-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {ABOUT_STATS.map((s) => (
              <div key={s.value} className="flex items-baseline gap-3 py-5 sm:justify-center sm:px-4">
                <b className="font-display text-4xl font-bold text-gold-300">{s.value}</b>
                <span className="text-sm leading-snug text-white/75"><b className="block text-white">{s.unit}</b>{s.label}</span>
              </div>
            ))}
          </Container>
        </div>
        <div className="h-1 bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" />
      </section>

      {/* ---------- Câu chuyện: 3 trụ cột */}
      <Container className="mt-20">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <span className="kicker text-moss-700">Câu chuyện của chúng tôi</span>
            <span className="gold-rule mt-2.5 mb-4" />
            <h2 className="font-display text-[28px] leading-tight font-bold text-brand-800 sm:text-[34px]">Từ sản vật địa phương đến thương hiệu Nhung Việt</h2>
            <p className="mt-4 text-[15.5px] leading-relaxed text-stone-600">
              Tam Nông bắt đầu từ việc cung ứng thực phẩm mang hương vị Việt cho siêu thị và kênh bán lẻ. Từ nền tảng đó,
              công ty chủ động vùng nguyên liệu với trang trại nai riêng và phát triển dòng sản phẩm Nhung Việt.
            </p>
          </div>
          <ol className="relative grid gap-5 border-l-2 border-gold-300/60 pl-8">
            {COMPANY.pillars.map((pillar, i) => (
              <li key={pillar.title} className="relative rounded-2xl border border-line bg-white p-6 shadow-card">
                <span className="absolute top-6 -left-[45px] grid h-8 w-8 place-items-center rounded-full bg-brand-800 text-sm font-bold text-gold-300 ring-4 ring-cream">{i + 1}</span>
                <div className="flex items-start gap-4">
                  <span className={cx('grid h-12 w-12 shrink-0 place-items-center rounded-xl', i === 1 ? 'bg-moss-100 text-moss-700' : 'bg-brand-50 text-brand-800')}>
                    <Icon name={pillar.icon} size={22} />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-bold text-brand-800">{pillar.title}</h3>
                    <p className="mt-1.5 text-[15px] text-stone-600">{pillar.text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Container>

      {/* ---------- Hành trình: trang trại → lọ thành phẩm */}
      <section id="hanh-trinh" className="mt-20 scroll-mt-28 bg-white py-16">
        <Container>
          <SectionHead center kicker="Hành trình sản phẩm" title="Từ trang trại đến lọ thành phẩm" sub="Tam Nông chủ động từng mắt xích — từ đàn nai, nguyên liệu, sản xuất đến khi sản phẩm lên kệ." />
          <ol className="relative grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-5">
            <span aria-hidden="true" className="absolute top-8 right-[10%] left-[10%] hidden h-0.5 bg-gradient-to-r from-moss-300 via-gold-400 to-brand-300 lg:block" />
            {JOURNEY.map((step, i) => (
              <li key={step.title} className="relative">
                <a href={step.href} className="group flex h-full items-start gap-4 rounded-2xl border border-line p-4 transition hover:bg-cream sm:flex-col sm:items-center sm:gap-0 sm:border-0 sm:text-center">
                  <span className={cx('relative z-10 grid h-14 w-14 shrink-0 place-items-center sm:h-16 sm:w-16 rounded-full ring-4 ring-white transition group-hover:scale-105',
                    i === 0 ? 'bg-moss-700 text-white' : i === JOURNEY.length - 1 ? 'bg-brand-800 text-gold-300' : 'bg-gold-100 text-brand-800')}>
                    <Icon name={step.icon} size={26} />
                  </span>
                  <span className="min-w-0">
                  <small className="block text-xs font-bold text-gold-700 sm:mt-3">Bước {i + 1}</small>
                  <h3 className="mt-0.5 font-display text-base font-bold text-brand-800">{step.title}</h3>
                  <p className="mt-1.5 text-sm text-stone-600">{step.text}</p>
                  <span className="mt-3 hidden items-center gap-1 text-xs font-semibold text-brand-700 opacity-0 transition group-hover:opacity-100 sm:inline-flex">Xem thêm <Icon name="arrow-right" size={13} /></span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* ---------- Giá trị */}
      <section className="relative overflow-hidden bg-brand-800 py-16 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(520px_260px_at_100%_0%,rgba(200,164,106,0.22),transparent_70%)]" />
        <Container className="relative grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <span className="kicker text-gold-300">Giá trị Tam Nông theo đuổi</span>
            <span className="gold-rule mt-2.5 mb-4 bg-gold-400" />
            <h2 className="font-display text-[28px] leading-tight font-bold sm:text-[34px]">Bốn điều chúng tôi giữ vững</h2>
            <p className="mt-4 max-w-md text-[15px] text-white/75">Những nguyên tắc định hướng mọi sản phẩm mang tên Tam Nông và Nhung Việt.</p>
          </div>
          <div className="grid gap-px overflow-hidden rounded-3xl bg-white/10 sm:grid-cols-2">
            {VALUES.map((v) => (
              <div key={v.no} className="bg-brand-800 p-6 transition hover:bg-brand-700">
                <div className="flex items-center gap-3">
                  <span className="font-display text-3xl font-bold text-gold-400">{v.no}</span>
                  <span className="h-px flex-1 bg-white/15" />
                  <Icon name={v.icon} size={22} className="text-gold-300" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold">{v.title}</h3>
                <p className="mt-1 text-[15px] text-white/75">{v.text}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ---------- Trang trại */}
      <Container id="trang-trai" className="mt-20 scroll-mt-28">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="grid grid-cols-6 grid-rows-[repeat(2,minmax(0,150px))] gap-3 sm:grid-rows-[repeat(2,minmax(0,190px))]">
            <img src={IMG + 'trang-trai-3.jpg'} alt="Đàn nai tại trang trại" loading="lazy" className="col-span-4 row-span-2 h-full w-full rounded-3xl object-cover shadow-card" />
            <img src={IMG + 'trang-trai-4.jpg'} alt="Nai trong khu chăn thả" loading="lazy" className="col-span-2 h-full w-full rounded-2xl object-cover shadow-card" />
            <img src={IMG + 'trang-trai-2.jpg'} alt="Khu nuôi nai bán hoang dã" loading="lazy" className="col-span-2 h-full w-full rounded-2xl object-cover shadow-card" />
          </div>
          <div>
            <span className="kicker text-moss-700">Trang trại Tam Nông</span>
            <span className="gold-rule mt-2.5 mb-4 bg-moss-600" />
            <h2 className="font-display text-[26px] leading-tight font-bold text-brand-800 sm:text-[32px]">{FARM.title}</h2>
            <p className="mt-4 text-[15.5px] leading-relaxed text-stone-600">{FARM.text}</p>
            <dl className="mt-6 grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-moss-800 p-5 text-white">
                <dt className="text-xs text-white/70">Quy mô</dt>
                <dd className="font-display text-4xl font-bold text-gold-300">{FARM.area}<span className="ml-1 text-lg">{FARM.unit}</span></dd>
              </div>
              <div className="rounded-2xl border border-moss-200 bg-moss-50 p-5">
                <dt className="text-xs text-moss-700">Phương pháp</dt>
                <dd className="mt-1 font-display text-xl font-bold text-moss-800">{FARM.method}</dd>
              </div>
            </dl>
            <a href="/quy-trinh-san-xuat" className="btn btn-primary mt-6">Xem quy trình sản xuất <Icon name="arrow-right" size={16} /></a>
          </div>
        </div>
      </Container>

      {/* ---------- Sản phẩm khác của Tam Nông */}
      <Container className="mt-20">
        <SectionHead
          kicker="Hệ sinh thái Tam Nông"
          title="Thực phẩm mang hương vị Việt"
          sub="Bên cạnh Nhung Việt, Tam Nông cung ứng các mặt hàng thực phẩm cho hệ thống siêu thị và kênh bán lẻ."
          action={<a href="/lien-he" className="btn btn-outline">Liên hệ tư vấn <Icon name="arrow-right" size={16} /></a>}
        />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {TAM_NONG_PRODUCTS.map((p) => (
            <figure key={p.name} className="group relative overflow-hidden rounded-2xl shadow-card">
              <img src={p.image} alt={p.name} loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-4 pt-10 pb-3 font-display font-bold text-white">{p.name}</figcaption>
            </figure>
          ))}
        </div>
      </Container>

      <div id="phan-phoi" className="scroll-mt-28"><NetworkSection /></div>
      <PartnerBand />
    </>
  );
}

// ------------------------------------------------------------------ Quy trình sản xuất
export function ProcessPage() {
  useStaticSeo('Quy trình sản xuất', 'Quy trình sản xuất Nhung nai Mật ong Đông trùng hạ thảo 13 công đoạn: từ nguyên liệu, chế biến, chiết rót, thanh trùng, bảo ôn đến thành phẩm.');
  const stats = [
    { value: '13', unit: 'công đoạn', icon: 'list-checks' },
    { value: '4', unit: 'giai đoạn', icon: 'layers' },
    { value: '15', unit: 'ngày bảo ôn', icon: 'timer' },
    { value: '200', unit: 'ha trang trại', icon: 'trees' },
  ];
  const last = PROCESS_STEPS.length;
  return (
    <>
      <PageHero
        kicker="Quy trình sản xuất"
        title="Từ trang trại đến lọ thành phẩm: 13 công đoạn được kiểm soát"
        sub="Mỗi lọ Nhung nai Mật ong Đông trùng hạ thảo đi qua 4 giai đoạn, từ tuyển chọn nguyên liệu đến tiệt trùng, bảo ôn và đóng gói."
        crumbs={[['Quy trình sản xuất']]}
        image={IMG + 'trang-trai-dong-co.jpg'}
      />

      {/* số liệu nổi bật */}
      <Container className="relative z-10 -mt-8">
        <dl className="grid grid-cols-2 overflow-hidden rounded-3xl border border-line bg-white shadow-lift lg:grid-cols-4">
          {stats.map((s, i) => (
            <div key={s.unit} className={cx('flex items-center gap-4 p-5 sm:p-6', i % 2 === 1 && 'border-l border-line', i >= 2 && 'border-t border-line lg:border-t-0', i === 2 && 'lg:border-l')}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-moss-50 text-moss-700"><Icon name={s.icon} size={22} /></span>
              <div>
                <dt className="sr-only">{s.unit}</dt>
                <dd className="font-display text-3xl leading-none font-extrabold text-brand-800">{s.value}</dd>
                <dd className="mt-1 text-[13px] text-stone-500">{s.unit}</dd>
              </div>
            </div>
          ))}
        </dl>
      </Container>

      {/* chuyển nhanh giữa các giai đoạn */}
      <Container className="mt-12">
        <nav aria-label="Các giai đoạn" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {PROCESS_PHASES.map((phase, p) => (
            <a key={phase.title} href={'#giai-doan-' + (p + 1)} className="group flex items-center gap-3 rounded-2xl border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:border-gold-400 hover:shadow-card">
              <span className="font-display text-2xl font-extrabold text-gold-500 tabular-nums">{String(p + 1).padStart(2, '0')}</span>
              <span className="min-w-0">
                <b className="block truncate text-sm text-brand-800">{phase.title}</b>
                <small className="text-xs text-stone-500">Bước {phase.from}–{phase.to}</small>
              </span>
              <Icon name="arrow-down" size={16} className="ml-auto shrink-0 text-stone-400 transition group-hover:translate-y-0.5 group-hover:text-gold-600" />
            </a>
          ))}
        </nav>
      </Container>

      {/* từng giai đoạn */}
      <Container className="mt-14 grid gap-16 lg:gap-24">
        {PROCESS_PHASES.map((phase, p) => {
          const steps = PROCESS_STEPS.slice(phase.from - 1, phase.to);
          const flip = p % 2 === 1;
          return (
            <section key={phase.title} id={'giai-doan-' + (p + 1)} className="grid scroll-mt-28 items-center gap-8 lg:grid-cols-2 lg:gap-14">
              {/* hình */}
              <div className={cx('relative isolate overflow-hidden rounded-[32px] p-8 sm:p-12', phase.tone === 'moss' ? 'bg-gradient-to-br from-moss-700 to-moss-950' : 'bg-gradient-to-br from-brand-700 to-brand-950', flip && 'lg:order-2')}>
                <span aria-hidden="true" className="absolute -top-6 -right-2 -z-10 font-display text-[180px] leading-none font-extrabold text-white/[0.07] select-none">{String(p + 1).padStart(2, '0')}</span>
                <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(360px_240px_at_30%_80%,rgba(200,164,106,0.25),transparent_70%)]" />
                <div className="mx-auto max-w-[380px] rotate-[-2deg] rounded-2xl bg-white p-2.5 shadow-[0_30px_60px_-25px_rgba(0,0,0,0.6)] transition hover:rotate-0">
                  <img src={phase.image} alt={phase.title} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
                </div>
                <div className="mt-6 flex items-center justify-center gap-2 text-sm text-white/80">
                  <Icon name={phase.icon} size={17} className="text-gold-300" /> Giai đoạn {String(p + 1).padStart(2, '0')} · {steps.length} công đoạn
                </div>
              </div>

              {/* nội dung */}
              <div className={cx(flip && 'lg:order-1')}>
                <span className="inline-flex items-center gap-2 rounded-full bg-gold-50 px-3 py-1 text-xs font-bold text-gold-700 ring-1 ring-gold-200">
                  <Icon name={phase.icon} size={14} /> Giai đoạn {String(p + 1).padStart(2, '0')}
                </span>
                <h2 className="mt-3 font-display text-[26px] leading-tight font-bold text-brand-800 sm:text-[32px]">{phase.title}</h2>
                <p className="mt-3 text-[15.5px] leading-relaxed text-stone-600">{phase.text}</p>

                <ol className="relative mt-7 grid gap-3">
                  <span aria-hidden="true" className="absolute top-5 bottom-5 left-[21px] w-px bg-gradient-to-b from-gold-400 to-gold-200" />
                  {steps.map((step, i) => {
                    const no = phase.from + i;
                    const final = no === last;
                    return (
                      <li key={step} className="relative flex items-center gap-4">
                        <span className={cx('relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full font-display text-sm font-extrabold tabular-nums ring-4 ring-cream', final ? 'bg-gold-400 text-brand-950' : 'bg-brand-800 text-gold-300')}>
                          {String(no).padStart(2, '0')}
                        </span>
                        <div className={cx('flex flex-1 items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 transition', final ? 'border-gold-300 bg-gold-50' : 'border-line bg-white hover:border-brand-200 hover:shadow-card')}>
                          <span className="text-[15.5px] font-semibold text-ink">{step}</span>
                          {final ? <Icon name="badge-check" size={20} className="shrink-0 text-gold-600" /> : null}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </section>
          );
        })}
      </Container>

      {/* kêu gọi */}
      <Container className="mt-20">
        <div className="grid gap-4 md:grid-cols-2">
          <a href="/ho-so-san-pham" className="group relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-moss-700 to-moss-950 p-8 text-white transition hover:-translate-y-0.5 hover:shadow-lift">
            <Icon name="file-badge" size={120} className="absolute -right-4 -bottom-6 -z-10 text-white/10" />
            <h2 className="font-display text-2xl font-bold">Hồ sơ chất lượng</h2>
            <p className="mt-2 max-w-sm text-white/75">Giấy chứng nhận HACCP, kết quả thử nghiệm VietLabs và bản tự công bố sản phẩm.</p>
            <span className="mt-5 inline-flex items-center gap-1.5 font-bold text-gold-300">Xem hồ sơ <Icon name="arrow-right" size={16} className="transition group-hover:translate-x-1" /></span>
          </a>
          <a href="/san-pham" className="group relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 to-brand-950 p-8 text-white transition hover:-translate-y-0.5 hover:shadow-lift">
            <Icon name="gift" size={120} className="absolute -right-4 -bottom-6 -z-10 text-white/10" />
            <h2 className="font-display text-2xl font-bold">Thành phẩm: hộp quà 3, 6, 10 lọ</h2>
            <p className="mt-2 max-w-sm text-white/75">Nhung nai Mật ong Đông trùng hạ thảo, mỗi lọ 30 ml.</p>
            <span className="mt-5 inline-flex items-center gap-1.5 font-bold text-gold-300">Xem sản phẩm <Icon name="arrow-right" size={16} className="transition group-hover:translate-x-1" /></span>
          </a>
        </div>
      </Container>
    </>
  );
}

// ------------------------------------------------------------------ Hồ sơ sản phẩm
export function DocsPage() {
  useStaticSeo('Hồ sơ sản phẩm', 'Giấy chứng nhận, kết quả thử nghiệm VietLabs và bản tự công bố sản phẩm Nhung nai Mật ong Đông trùng hạ thảo.');
  const [zoom, setZoom] = React.useState('');
  React.useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setZoom('');
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoom]);

  return (
    <>
      <PageHero kicker="Hồ sơ sản phẩm" title="Minh bạch giấy tờ, kiểm nghiệm" sub={'Sản phẩm Nhung nai Mật ong Đông trùng hạ thảo — tự công bố ngày ' + DECLARED_AT + '.'} crumbs={[['Hồ sơ sản phẩm']]} />
      <Container className="grid gap-10 py-14">
        {DOC_GROUPS.map((group) => (
          <section key={group.title}>
            <div className="mb-5 flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-800 text-gold-300"><Icon name={group.icon} size={22} /></span>
              <div>
                <h2 className="font-display text-2xl font-bold text-brand-800">{group.title}</h2>
                <p className="text-[15px] text-stone-600">{group.note}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {group.images.map((src, i) => (
                <button key={src} type="button" onClick={() => setZoom(src)} className="group overflow-hidden rounded-xl border border-line bg-white p-2 shadow-card transition hover:shadow-lift" aria-label={'Xem ' + group.title + ' ' + (i + 1)}>
                  <img src={src} alt={group.title + ' ' + (i + 1)} loading="lazy" className="aspect-[3/4] w-full object-cover" />
                </button>
              ))}
            </div>
          </section>
        ))}
        <p className="rounded-2xl bg-cream-200 p-5 text-sm text-stone-600">
          Cần bản đầy đủ của hồ sơ để làm thủ tục phân phối? <a href="/lien-he" className="font-semibold text-brand-800 underline">Liên hệ Tam Nông</a> — chúng tôi gửi bản scan qua email.
        </p>
      </Container>
      {zoom ? (
        <div className="fixed inset-0 z-[80] grid animate-fade-in place-items-center bg-black/80 p-4" onClick={() => setZoom('')} role="dialog" aria-modal="true">
          <img src={zoom} alt="" className="max-h-[90vh] max-w-full rounded-lg bg-white" />
          <button type="button" className="absolute top-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white" aria-label="Đóng"><Icon name="x" size={22} /></button>
        </div>
      ) : null}
    </>
  );
}

// ------------------------------------------------------------------ Chính sách bảo mật
export function PrivacyPage() {
  useStaticSeo('Chính sách bảo mật', 'Cách Nhung Việt thu thập và sử dụng thông tin khách hàng gửi qua website.');
  return (
    <>
      <PageHero title="Chính sách bảo mật thông tin" crumbs={[['Chính sách bảo mật']]} />
      <Container className="py-12">
        <article className="prose prose-stone mx-auto max-w-3xl rounded-3xl border border-line bg-white p-6 shadow-card prose-headings:font-display prose-headings:text-brand-800 sm:p-10">
          <p>Website {BRAND.website} do {BRAND.companyName} quản lý. Website không yêu cầu tạo tài khoản và không thu tiền trực tuyến.</p>
          <h2>Thông tin chúng tôi thu thập</h2>
          <p>Khi quý khách gửi yêu cầu báo giá, đăng ký đại lý hoặc liên hệ, chúng tôi nhận: họ tên, số điện thoại, email (nếu có), tên công ty, khu vực, sản phẩm quan tâm và nội dung quý khách nhập.</p>
          <h2>Mục đích sử dụng</h2>
          <ul>
            <li>Liên hệ tư vấn, báo giá và xử lý yêu cầu của quý khách.</li>
            <li>Không bán, cho thuê hay chia sẻ thông tin cho bên thứ ba vì mục đích quảng cáo.</li>
          </ul>
          <h2>Lưu trữ và bảo vệ</h2>
          <p>Thông tin được lưu trên hệ thống quản trị nội bộ; chỉ nhân viên được phân quyền mới xem được. Quý khách có thể yêu cầu xem, sửa hoặc xóa thông tin của mình bất kỳ lúc nào.</p>
          <h2>Liên hệ</h2>
          <p>
            {BRAND.companyName} — {BRAND.address}.<br />
            Hotline: {BRAND.hotline} · Email: {BRAND.email}
          </p>
        </article>
      </Container>
    </>
  );
}
