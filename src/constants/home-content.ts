// Nội dung dự phòng cho phần xem trước banner trong /admin/banner (khi chưa có banner nào).

export interface HeroCta {
  label: string;
  href: string;
  cls: string;
}

export interface HeroSlide {
  image: string;
  eyebrow: string;
  title: string;
  sub: string;
  cta: HeroCta[];
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    image: '/images/nv/banner-nhung-nai.jpg',
    eyebrow: 'Tam Nông – Thương hiệu Nhung Việt',
    title: 'Nhung nai Mật ong Đông trùng hạ thảo',
    sub: 'Giá trị nguyên liệu – Tâm huyết phát triển sản phẩm Việt. Nhung nai từ trang trại 200 ha tại cao nguyên Đắk Lắk.',
    cta: [
      { label: 'Xem sản phẩm', href: '/san-pham', cls: 'btn' },
      { label: 'Yêu cầu báo giá', href: '/yeu-cau-bao-gia', cls: 'btn btn-ghost' },
    ],
  },
];

export interface TrustItem {
  icon: string;
  title: string;
  sub: string;
  cls: string;
}

export const TRUST_ITEMS: TrustItem[] = [
  { icon: 'ear', title: 'Gạo chọn từng lứa', sub: 'Việt Cam tự chọn lô và đóng túi', cls: '' },
  { icon: 'truck', title: 'Freeship từ 500K', sub: 'Giao 1–3 ngày toàn quốc', cls: 'b' },
  { icon: 'home', title: 'Đổi trả tận nhà', sub: 'Không đúng mô tả là đổi', cls: 'g' },
  { icon: 'shield', title: 'Quyền lợi bảo vệ', sub: 'Túi 2kg, 5kg tặng bảo hiểm 1 tháng', cls: 'b' },
];

export const HERO_INTERVAL_MS = 6000;
export const FLASH_TICK_MS = 1000;
