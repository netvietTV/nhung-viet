// Nhận diện thương hiệu NHUNG VIỆT — logo đầu nai + chữ "NHUNG VIỆT / Deer Velvet Antler" (vàng đồng, nền trong).
//
// TẠM: public/images/nv/logo-nhung-viet.png (95×90) cắt từ bộ slide giới thiệu. Khi có file logo gốc
// (PNG nền trong ≥ 512px hoặc SVG), thay file này và sửa LOGO_RATIO cho đúng kích thước mới.
// Logo Tam Nông (công ty mẹ) ở TAM_NONG_LOGO_URL — dùng ở footer và trang giới thiệu.
import { BRAND_DATA } from './brand-data.js';

export const LOGO_URL = '/images/nv/logo-nhung-viet.png';
export const TAM_NONG_LOGO_URL = '/images/nv/logo-tam-nong.jpg';

/** Kích thước file logo gốc — khai báo cho <img> để trang không nhảy layout khi ảnh tải. */
export const LOGO_RATIO = { width: 95, height: 90 } as const;

export const BRAND = BRAND_DATA as {
  readonly name: string; readonly wordmark: string; readonly companyName: string; readonly phones: string;
  readonly website: string; readonly facebook: string; readonly tagline: string; readonly slogan: string;
  readonly hotline: string; readonly email: string; readonly zalo: string; readonly officeLabel: string; readonly address: string;
  readonly addressLines: readonly string[]; readonly workHours: string; readonly taxId: string;
  readonly companyLabel: string; readonly companyAddress: string; readonly companyAddressLines: readonly string[];
};

/** Số hotline dạng bấm gọi được (tel:). */
export const HOTLINE_HREF = 'tel:' + BRAND.hotline.replace(/\s/g, '');

/** Link mở chat Zalo (rỗng nếu chưa cấu hình số Zalo). */
export const ZALO_HREF = BRAND.zalo ? 'https://zalo.me/' + BRAND.zalo.replace(/\D/g, '') : '';
