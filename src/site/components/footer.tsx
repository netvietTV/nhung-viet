// Footer 3 tầng (theo Việt Cam): dải cam kết · thông tin doanh nghiệp + cột liên kết · dòng pháp lý.
// Mọi ý trong dải cam kết đều có nguồn trên slide / bao bì; liên kết chỉ trỏ tới trang có thật.

import { Icon } from '../../components/icon.tsx';
import { BRAND, HOTLINE_HREF, TAM_NONG_LOGO_URL, ZALO_HREF } from '../../lib/brand.ts';
import { useLoad } from '../../hooks/use-load.ts';
import { FOOD_DISCLAIMER, TRUST_ITEMS } from '../../constants/nv-content.ts';
import { fetchCategories } from '../api.ts';
import type { Category } from '../api.ts';
import { BrandLockup, Container } from './ui.tsx';

const COLUMNS: { title: string; links: [string, string][] }[] = [
  {
    title: 'Về Nhung Việt',
    links: [
      ['/gioi-thieu', 'Giới thiệu Tam Nông'],
      ['/quy-trinh-san-xuat', 'Quy trình sản xuất'],
      ['/ho-so-san-pham', 'Hồ sơ sản phẩm'],
      ['/tin-tuc', 'Tin tức'],
    ],
  },
  {
    title: 'Hợp tác & hỗ trợ',
    links: [
      ['/yeu-cau-bao-gia', 'Yêu cầu báo giá'],
      ['/yeu-cau-bao-gia?loai=qua-tang', 'Quà tặng doanh nghiệp'],
      ['/koc', 'KOC & Cộng tác viên'],
      ['/lien-he', 'Liên hệ'],
      ['/chinh-sach-bao-mat', 'Chính sách bảo mật'],
    ],
  },
];

export function Footer() {
  const { data: categories } = useLoad<Category[]>(() => fetchCategories(), []);
  const productLinks: [string, string][] = [
    ...(categories || []).filter((c) => (c.productCount || 0) > 0).map((c) => ['/danh-muc/' + c.slug, c.name] as [string, string]),
    ['/san-pham', 'Tất cả sản phẩm'],
  ];
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 bg-brand-900 text-white/80">
      <div className="h-1 bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" />
      <div className="border-b border-white/10 bg-moss-800">
        <Container className="grid grid-cols-2 lg:grid-cols-4">
          {TRUST_ITEMS.map((item) => (
            <div key={item.title} className="flex items-center gap-3 border-white/10 px-2 py-5 sm:px-4 lg:border-r lg:last:border-r-0">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-gold-300">
                <Icon name={item.icon} size={20} />
              </span>
              <span className="grid leading-snug">
                <b className="text-sm text-white">{item.title}</b>
                <small className="text-xs text-white/60">{item.sub}</small>
              </span>
            </div>
          ))}
        </Container>
      </div>

      <Container className="grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.25fr]">
        <div>
          <BrandLockup />
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            {BRAND.slogan}. Thương hiệu nhung nai của {BRAND.companyName} — gần 20 năm cung ứng và phát triển sản vật địa phương.
          </p>
          <ul className="mt-5 grid gap-3 text-[13.5px]">
            <li className="flex gap-2.5">
              <Icon name="map-pin" size={16} className="mt-0.5 shrink-0 text-gold-300" />
              <span><b className="block text-white">{BRAND.officeLabel}</b>{BRAND.address}</span>
            </li>
            <li className="flex gap-2.5">
              <Icon name="factory" size={16} className="mt-0.5 shrink-0 text-gold-300" />
              <span><b className="block text-white">{BRAND.companyLabel}</b>{BRAND.companyAddress}</span>
            </li>
            <li className="flex gap-2.5">
              <Icon name="mail" size={16} className="mt-0.5 shrink-0 text-gold-300" />
              <a href={'mailto:' + BRAND.email} className="hover:text-white">{BRAND.email}</a>
            </li>
          </ul>
        </div>

        <FooterCol title="Sản phẩm" links={productLinks} />
        {COLUMNS.map((col) => <FooterCol key={col.title} title={col.title} links={col.links} />)}

        <div className="md:col-span-2 lg:col-span-1">
          <h4 className="mb-4 font-display text-[15px] font-bold text-white">Liên hệ đặt hàng</h4>
          <a href={HOTLINE_HREF} className="block rounded-2xl bg-gold-500 px-5 py-4 text-brand-950 transition hover:bg-gold-400">
            <small className="block text-xs font-semibold">Hotline tư vấn, đặt hàng</small>
            <b className="text-2xl tracking-wide">{BRAND.hotline}</b>
          </a>
          <p className="mt-3 text-[13px] text-white/60">Điện thoại: {BRAND.phones}</p>
          <p className="text-[13px] text-white/60">{BRAND.workHours}</p>
          <div className="mt-4 flex gap-2">
            {ZALO_HREF ? (
              <a href={ZALO_HREF} target="_blank" rel="noopener" className="rounded-lg bg-white/10 px-3 py-2 text-[13px] font-semibold text-white hover:bg-white/20">Zalo</a>
            ) : null}
            <a href={BRAND.facebook} target="_blank" rel="noopener" className="rounded-lg bg-white/10 px-3 py-2 text-[13px] font-semibold text-white hover:bg-white/20">Facebook</a>
          </div>
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-3 py-5 text-xs text-white/55 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <img src={TAM_NONG_LOGO_URL} alt="Tam Nông" width={163} height={122} className="h-9 w-auto rounded bg-white p-0.5" />
            <span>
              © {year} {BRAND.companyName}. MST {BRAND.taxId}. Website: {BRAND.website}
            </span>
          </div>
          <span className="max-w-md md:text-right">{FOOD_DISCLAIMER}</span>
        </Container>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <nav aria-label={title}>
      <h4 className="mb-4 font-display text-[15px] font-bold text-white">{title}</h4>
      <ul className="grid gap-2.5 text-[13.5px]">
        {links.map(([href, label]) => (
          <li key={href}>
            <a href={href} className="hover:text-gold-300">{label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
