// Thông tin doanh nghiệp Nhung Việt — MỘT nguồn duy nhất, dùng chung cho giao diện (src/lib/brand.ts)
// và máy chủ (server/seo.js: dữ liệu có cấu trúc, trang dựng sẵn cho Google). File JS thuần để server
// đọc được trực tiếp. Đổi hotline/địa chỉ/MST: chỉ sửa ở đây.
//
// Nguồn: bộ slide "TAMNONG_Showcase_2026" và bao bì sản phẩm Nhung nai Mật ong Đông trùng hạ thảo.
// Giờ làm việc và mã số thuế lấy từ website hiện tại của Tam Nông (3nong.vn).

export const BRAND_DATA = {
  name: 'Nhung Việt',
  wordmark: 'NHUNG VIỆT',
  /** Dòng nhận diện dưới wordmark — lấy từ logo (Deer Velvet Antler). */
  tagline: 'Deer Velvet Antler · Tam Nông',
  slogan: 'Giá trị nguyên liệu – Tâm huyết phát triển sản phẩm Việt',
  /** Pháp nhân sở hữu thương hiệu. */
  companyName: 'Công ty Cổ phần Tam Nông',
  hotline: '0938 133 830',
  /** Số máy bàn in trên bao bì. */
  phones: '(028) 6650 9534 / 3636 5467',
  email: 'tamnong.corp@gmail.com',
  website: 'nhungviet.com',
  facebook: 'https://www.facebook.com/nhungviet.official/',
  /** Số Zalo nhận chat (mã QR Zalo trên slide trỏ tới số hotline). Để trống = ẩn nút Zalo. */
  zalo: '0938133830',
  /** Nhãn loại địa điểm — dùng chung cho footer, trang liên hệ. */
  officeLabel: 'Trụ sở',
  /** Địa chỉ đầy đủ, một dòng (dùng cho footer, structured data). */
  address: '59 đường số 03, Thăng Long Home Hưng Phú, Phường Tam Bình, Thành phố Hồ Chí Minh',
  addressLines: [
    '59 đường số 03, Thăng Long Home Hưng Phú',
    'Phường Tam Bình, Thành phố Hồ Chí Minh',
  ],
  workHours: '8:00–18:00, tất cả các ngày trong tuần',
  /** Mã số thuế Công ty CP Tam Nông. */
  taxId: '0305162238',
  /** Nhãn địa chỉ thứ hai: xưởng sản xuất (in trên bao bì). */
  companyLabel: 'Xưởng sản xuất',
  companyAddress: 'Số 131 đường số 24, Phường Tam Bình, Thành phố Hồ Chí Minh',
  companyAddressLines: [
    'Số 131 đường số 24',
    'Phường Tam Bình, Thành phố Hồ Chí Minh',
  ],
};
