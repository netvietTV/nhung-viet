// Nội dung tĩnh của site Nhung Việt — lấy NGUYÊN VĂN từ bộ slide "TAMNONG_Showcase_2026" và bao bì sản phẩm.
// Không tự thêm công dụng, số liệu hay cam kết ngoài hai nguồn này (sản phẩm là thực phẩm, không phải thuốc).
//
// Ảnh trong public/images/nv/ là ảnh TẠM cắt từ slide (độ phân giải thấp). Khi có ảnh gốc, thay file
// cùng tên là xong — không cần sửa code.

export const IMG = '/images/nv/';

/** Câu bắt buộc với thực phẩm có công bố — hiện ở trang sản phẩm và chân trang. */
export const FOOD_DISCLAIMER = 'Sản phẩm này không phải là thuốc, không có tác dụng thay thế thuốc chữa bệnh.';

export const HERO = {
  image: IMG + 'banner-nhung-nai.jpg',
  eyebrow: 'Tam Nông – Thương hiệu Nhung Việt',
  title: 'Nhung nai Mật ong Đông trùng hạ thảo',
  sub: 'Giá trị nguyên liệu – Tâm huyết phát triển sản phẩm Việt. Nhung nai từ trang trại 200 ha tại cao nguyên Đắk Lắk.',
};

/** Slide 2 — Công ty Cổ phần Tam Nông. */
export const COMPANY = {
  years: 'Gần 20 năm',
  yearsNumber: '20',
  yearsText: 'Tam Nông hoạt động trong lĩnh vực cung ứng và phát triển sản vật địa phương.',
  pillars: [
    {
      icon: 'truck',
      title: 'Mạng lưới phân phối',
      text: 'Các mặt hàng thực phẩm mang hương vị Việt của công ty hiện diện tại nhiều hệ thống siêu thị và kênh bán lẻ trên toàn quốc.',
    },
    {
      icon: 'sprout',
      title: 'Nền tảng nguyên liệu',
      text: 'Chú trọng chọn lọc nguồn thực phẩm từ trang trại, kiểm soát quy trình và yêu cầu an toàn trước khi đến tay người tiêu dùng.',
    },
    {
      icon: 'award',
      title: 'Thương hiệu Nhung Việt',
      text: 'Dòng sản phẩm được Tam Nông ấp ủ và phát triển qua nhiều năm.',
    },
  ],
};

/** Slide 5 — Giá trị Tam Nông theo đuổi. */
export const VALUES = [
  { no: '01', icon: 'sprout', title: 'Nguồn nguyên liệu', text: 'Chú trọng nguồn gốc và lựa chọn nguyên liệu.' },
  { no: '02', icon: 'factory', title: 'Quy trình sản xuất', text: 'Kiểm soát các công đoạn chế biến.' },
  { no: '03', icon: 'shield-check', title: 'Chất lượng', text: 'Hướng đến chất lượng ổn định và minh bạch.' },
  { no: '04', icon: 'handshake', title: 'Hợp tác', text: 'Đồng hành cùng khách hàng và đối tác.' },
];

/** Slide 6 — Trang trại. */
export const FARM = {
  area: '200',
  unit: 'ha',
  caption: 'quy mô trang trại tại vùng cao nguyên Đắk Lắk',
  title: 'Chủ động nền tảng nguyên liệu – phát triển giá trị từ trang trại.',
  text: 'Trang trại rộng lớn với quy mô 200 ha tại vùng cao nguyên Đắk Lắk với điều kiện thổ nhưỡng, khí hậu và phương pháp chăn nuôi phù hợp cho sự phát triển của đàn nai.',
  method: 'Nuôi bán hoang dã',
  photos: [IMG + 'trang-trai-1.jpg', IMG + 'trang-trai-2.jpg', IMG + 'trang-trai-3.jpg', IMG + 'trang-trai-4.jpg'],
};

/** Slide 7 — Thành phần sản phẩm (tỉ lệ theo bao bì: mật ong 90%, nhung nai 5%, đông trùng hạ thảo 5%). */
export const INGREDIENTS = [
  { name: 'Nhung nai', share: '5%', text: 'Nguyên liệu giàu protein, collagen, acid amin và một số khoáng chất.' },
  { name: 'Mật ong', share: '90%', text: 'Thành phần nền tạo vị ngọt tự nhiên, giúp kết hợp các nguyên liệu, chất bảo quản tự nhiên tốt nhất.' },
  { name: 'Đông trùng hạ thảo', share: '5%', text: 'Chứa các hợp chất được quan tâm nghiên cứu như polysaccharide và adenosine.' },
];

/** Slide 8 + bao bì — Hướng dẫn sử dụng. */
export const USAGE = {
  image: IMG + 'cach-dung.jpg',
  how: 'Sử dụng trực tiếp hoặc pha với trà, nước ấm, cháo, soup…',
  dose: 'Người lớn: 0,5–1 lọ/ngày. Trẻ em trên 5 tuổi: không quá 0,5 lọ/ngày.',
  caution: 'Không dùng cho phụ nữ có thai hoặc đang cho con bú, người đang bị tiêu chảy, người huyết áp cao.',
  storage: 'Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.',
  shelfLife: '24 tháng kể từ ngày sản xuất (in trên nắp hũ và bao bì sản phẩm).',
};

/** Bao bì — Giá trị dinh dưỡng trung bình trong 100 g. */
export const NUTRITION: [string, string][] = [
  ['Năng lượng', '303 kcal'],
  ['Chất đạm', '3,81 g'],
  ['Chất béo', '0,88 g'],
  ['Đường tổng', '69 g'],
  ['Carbohydrat', '69,9 g'],
  ['Natri', '38,2 mg'],
];

/** Slide 11 — Quy trình sản xuất 13 công đoạn. */
export const PROCESS_STEPS = [
  'Nguyên liệu',
  'Lựa chọn, cắt lát',
  'Chế biến sơ bộ bằng cơ học',
  'Chế biến bằng nhiệt',
  'Định lượng vào bao bì',
  'Chiết rót mật ong',
  'Thanh trùng',
  'Chiếu xạ',
  'Làm nguội, hạ áp suất',
  'Bảo ôn 15 ngày',
  'Đóng date',
  'Đóng gói',
  'Thành phẩm',
];

/** 13 công đoạn gom theo giai đoạn để trình bày trên trang chủ (from/to = vị trí trong PROCESS_STEPS, tính từ 1). */
export const PROCESS_PHASES = [
  {
    icon: 'sprout', title: 'Nguyên liệu', from: 1, to: 2, image: IMG + 'trang-trai-4.jpg', tone: 'moss',
    text: 'Nhung nai từ đàn nai nuôi bán hoang dã tại trang trại 200 ha ở Đắk Lắk được tuyển chọn, rồi cắt lát để đưa vào chế biến.',
  },
  {
    icon: 'flame', title: 'Chế biến & chiết rót', from: 3, to: 6, image: IMG + 'nhung-nai-tuoi.jpg', tone: 'brand',
    text: 'Nhung được sơ chế bằng cơ học, chế biến bằng nhiệt, định lượng vào từng lọ rồi chiết rót mật ong.',
  },
  {
    icon: 'shield-check', title: 'Tiệt trùng & bảo ôn', from: 7, to: 10, image: IMG + 'cach-dung.jpg', tone: 'moss',
    text: 'Sản phẩm được thanh trùng, chiếu xạ, làm nguội và hạ áp suất, sau đó bảo ôn 15 ngày trước khi xuất xưởng.',
  },
  {
    icon: 'package-check', title: 'Hoàn thiện', from: 11, to: 13, image: IMG + 'hop-6-lo.jpg', tone: 'brand',
    text: 'Lọ đạt yêu cầu được đóng date, đóng gói vào hộp quà 3, 6 và 10 lọ và trở thành thành phẩm.',
  },
];

/** Slide 12 — Hồ sơ sản phẩm. Ảnh là bản thu nhỏ trên slide; thay bằng bản scan rõ khi có. */
export const DOC_GROUPS = [
  {
    icon: 'file-badge',
    title: 'Giấy chứng nhận',
    note: 'Giấy chứng nhận đăng ký doanh nghiệp, đăng ký địa điểm kinh doanh xưởng sản xuất và chứng nhận HACCP CODEX 2023 của Công ty Cổ phần Tam Nông.',
    images: [IMG + 'ho-so-01.jpg', IMG + 'ho-so-02.jpg', IMG + 'ho-so-05.jpg', IMG + 'ho-so-06.jpg'],
  },
  {
    icon: 'flask-conical',
    title: 'Kết quả thử nghiệm',
    note: 'Báo cáo kết quả thử nghiệm sản phẩm do phòng thí nghiệm VietLabs thực hiện.',
    images: [IMG + 'ho-so-03.jpg', IMG + 'ho-so-04.jpg', IMG + 'ho-so-07.jpg', IMG + 'ho-so-08.jpg'],
  },
  {
    icon: 'stamp',
    title: 'Bản tự công bố',
    note: 'Bản tự công bố sản phẩm Nhung nai Mật ong Đông trùng hạ thảo — công bố ngày 25/09/2026.',
    images: [IMG + 'ho-so-09.jpg', IMG + 'ho-so-10.jpg', IMG + 'ho-so-11.jpg'],
  },
];
export const DECLARED_AT = '25/09/2026';

/** Slide 4 — Mạng lưới khách hàng & đối tác (ghi bằng chữ; chưa dùng logo các thương hiệu). */
export const RETAIL_CHAINS = ['GO! / Big C', 'MM Mega Market', 'WinMart', 'Emart', 'AEON', 'Co.op Mart', 'Lotte Mart', 'Bách hóa Xanh', 'Kingfoodmart'];
export const CORPORATE_CLIENTS = ['Ajinomoto', 'Samsung', "Pizza 4P's"];

/** Logo đối tác — cắt từ slide 4 của TAMNONG_Showcase_2026 (thay bằng file gốc khi có). */
const LOGO = '/images/nv/partners/';
export const RETAIL_LOGOS = [
  { name: 'GO! / Big C', src: LOGO + 'go-bigc.webp' },
  { name: 'MM Mega Market', src: LOGO + 'mm-mega-market.webp' },
  { name: 'WinMart', src: LOGO + 'winmart.webp' },
  { name: 'Emart', src: LOGO + 'emart.webp' },
  { name: 'AEON', src: LOGO + 'aeon.webp' },
  { name: 'Co.op Mart', src: LOGO + 'coopmart.webp' },
  { name: 'Lotte Mart', src: LOGO + 'lotte-mart.webp' },
  { name: 'Bách hóa Xanh', src: LOGO + 'bach-hoa-xanh.webp' },
  { name: 'Kingfoodmart', src: LOGO + 'kingfoodmart.webp' },
];
export const CLIENT_LOGOS = [
  { name: 'Ajinomoto', src: LOGO + 'ajinomoto.webp' },
  { name: 'Samsung', src: LOGO + 'samsung.webp' },
  { name: "Pizza 4P's", src: LOGO + 'pizza-4ps.webp' },
];

/** Slide 3 — Sản phẩm thực phẩm khác của công ty Tam Nông (giới thiệu, không bán trên site này). */
export const TAM_NONG_PRODUCTS = [
  { name: 'Gà ta', image: IMG + 'tam-nong-sp-2.jpg' },
  { name: 'Dê rút xương', image: IMG + 'tam-nong-sp-3.jpg' },
  { name: 'Giò bê', image: IMG + 'tam-nong-sp-4.jpg' },
  { name: 'Bồ câu', image: IMG + 'tam-nong-sp-5.jpg' },
  { name: "Gà H'Mông", image: IMG + 'tam-nong-sp-6.jpg' },
  { name: 'Món ăn đóng hộp', image: IMG + 'tam-nong-sp-7.jpg' },
];

/** Slide 13 — lời mời hợp tác. */
export const PARTNER_PITCH = {
  title: 'Cùng nhau nâng tầm sản vật Việt',
  text: 'Tam Nông đang tìm kiếm các đối tác phân phối, khách hàng doanh nghiệp và đơn vị có nhu cầu quà tặng cao cấp. Chúng tôi mong muốn được kết nối và đồng hành cùng quý anh chị.',
};

/** Chương trình KOC & Cộng tác viên (thay cho đăng ký đại lý). Điều khoản là bản mẫu — Tam Nông xác nhận lại. */
export const KOC = {
  kicker: 'KOC & Cộng tác viên',
  title: 'Chia sẻ món quà sức khỏe, nhận hoa hồng mỗi đơn hàng',
  text: 'Giới thiệu Nhung nai Mật ong Đông trùng hạ thảo tới cộng đồng của bạn. Đăng ký miễn phí, không cần vốn, không cần ôm hàng — Nhung Việt lo đóng gói và giao hàng.',
  benefits: [
    { icon: 'badge-percent', title: 'Hoa hồng mỗi đơn', text: 'Nhận hoa hồng trên mỗi đơn hàng thành công từ mã giới thiệu của bạn.' },
    { icon: 'gift', title: 'Sản phẩm trải nghiệm', text: 'KOC được duyệt nhận sản phẩm dùng thử để review chân thực.' },
    { icon: 'images', title: 'Kho nội dung sẵn có', text: 'Hình ảnh, video, hồ sơ chất lượng để bạn lên bài nhanh.' },
    { icon: 'headset', title: 'Không lo vận hành', text: 'Tam Nông xử lý đơn, giao hàng và chăm sóc khách giúp bạn.' },
  ],
  steps: [
    { title: 'Đăng ký', text: 'Điền form bên dưới, chỉ mất 1 phút.' },
    { title: 'Xác nhận', text: 'Tam Nông liên hệ trao đổi chính sách hoa hồng.' },
    { title: 'Nhận mã & tài liệu', text: 'Mã giới thiệu riêng cùng bộ hình ảnh sản phẩm.' },
    { title: 'Chia sẻ & nhận thưởng', text: 'Mỗi đơn thành công được ghi nhận hoa hồng.' },
  ],
  fits: [
    'KOC, reviewer trên TikTok, Facebook, YouTube',
    'Người bán hàng online, chủ shop',
    'Nhân viên văn phòng muốn có thêm thu nhập',
    'Người yêu thích sản phẩm sức khỏe tự nhiên',
  ],
};

/** Loại yêu cầu khách gửi qua form (khớp server/routes/leads.js). */
export const LEAD_TYPES: { key: string; label: string; hint: string }[] = [
  { key: 'bao-gia', label: 'Yêu cầu báo giá', hint: 'Nhận báo giá sản phẩm theo số lượng' },
  { key: 'qua-tang', label: 'Quà tặng doanh nghiệp', hint: 'Đặt quà tặng cao cấp cho đối tác, nhân viên' },
  { key: 'koc', label: 'Đăng ký KOC / Cộng tác viên', hint: 'Chia sẻ sản phẩm, nhận hoa hồng' },
  { key: 'lien-he', label: 'Liên hệ, tư vấn', hint: 'Câu hỏi về sản phẩm, cách dùng' },
];

/** Ô cam kết dưới banner trang chủ — mỗi ý đều có nguồn trên slide/bao bì. */
export const TRUST_ITEMS = [
  { icon: 'trees', title: 'Trang trại 200 ha', sub: 'Nuôi nai bán hoang dã tại Đắk Lắk' },
  { icon: 'list-checks', title: 'Quy trình 13 công đoạn', sub: 'Từ nguyên liệu đến thành phẩm' },
  { icon: 'file-check-2', title: 'Hồ sơ minh bạch', sub: 'HACCP, kiểm nghiệm, tự công bố' },
  { icon: 'gift', title: 'Quà tặng cao cấp', sub: 'Hộp 3, 6 và 10 lọ × 30 ml' },
];
