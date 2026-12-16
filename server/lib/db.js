import { STAFF_ROLES, CUSTOMER_ROLES, ROLE_LABELS, MODULE_KEYS, permissionsFor } from './roles.js';

let _migratePromise = null;

const MIGRATIONS = [
  // v1 — customer accounts + affiliate fields
  `CREATE TABLE IF NOT EXISTS app_users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'customer',
    ref_code TEXT,
    is_affiliate INTEGER NOT NULL DEFAULT 0,
    tier TEXT NOT NULL DEFAULT 'ctv',
    commission_rate REAL NOT NULL DEFAULT 8,
    social TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_ref ON app_users(ref_code)`,

  // v2 — catalogue
  `CREATE TABLE IF NOT EXISTS categories (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    icon TEXT,
    tint TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL,
    name TEXT NOT NULL,
    category_slug TEXT NOT NULL,
    brand TEXT,
    price INTEGER NOT NULL,
    price_old INTEGER,
    flash_price INTEGER,
    is_flash INTEGER NOT NULL DEFAULT 0,
    thumb TEXT,
    images TEXT,
    badge TEXT,
    short TEXT,
    description TEXT,
    sold INTEGER NOT NULL DEFAULT 0,
    rating REAL NOT NULL DEFAULT 5,
    review_count INTEGER NOT NULL DEFAULT 0,
    stock INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    sort_index INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_products_cat ON products(category_slug, active, sold DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_products_created ON products(active, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_products_flash ON products(is_flash, active, sold DESC)`,

  // v3 — reviews
  `CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    user_id TEXT,
    name TEXT NOT NULL,
    rating INTEGER NOT NULL DEFAULT 5,
    content TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id, created_at DESC)`,

  // v4 — orders
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    idempotency_key TEXT UNIQUE,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT NOT NULL,
    note TEXT,
    subtotal INTEGER NOT NULL,
    shipping_fee INTEGER NOT NULL DEFAULT 0,
    discount INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL,
    payment_method TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    voucher_code TEXT,
    ref_code TEXT,
    affiliate_user_id TEXT,
    commission INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_aff ON orders(affiliate_user_id, created_at DESC)`,

  // v5 — order lines
  `CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    product_id TEXT,
    name TEXT NOT NULL,
    thumb TEXT,
    price INTEGER NOT NULL,
    qty INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id)`,

  // v6 — vouchers
  `CREATE TABLE IF NOT EXISTS vouchers (
    code TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    value INTEGER NOT NULL,
    max_discount INTEGER,
    min_order INTEGER NOT NULL DEFAULT 0,
    label TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    expires_at INTEGER
  )`,

  // v7..v10 — (đã chạy) dọn catalogue của một thương hiệu cũ.
  //  Từ nay KHÔNG còn bước seed sản phẩm nào: catalogue là dữ liệu thật do quản trị viên tạo,
  //  xoá sản phẩm là xoá thật (trước đây `seedIfEmpty()` nạp lại toàn bộ khi bảng rỗng).
  //  Đơn hàng cũ KHÔNG bị ảnh hưởng: order_items đã lưu snapshot tên/giá/ảnh tại thời điểm mua.
  `DELETE FROM reviews`,
  `DELETE FROM products`,
  `DELETE FROM categories`,
  `DELETE FROM vouchers`,

  // v11 — màu nhãn danh mục đổi theo bảng màu của logo (xanh lá + vàng kim).
  //  Chỉ đụng cột tint (màu hiển thị), không đổi slug/tên/danh mục của sản phẩm.
  `UPDATE categories SET tint = CASE slug
     WHEN 'gao-dac-san' THEN '#12763D'
     WHEN 'gao-hang-ngay' THEN '#0E6132'
     WHEN 'gao-lut-gao-mam' THEN '#1B8F4B'
     WHEN 'gao-nep' THEN '#C9A02E'
     WHEN 'combo-tiet-kiem' THEN '#A5811F'
     WHEN 'qua-tang' THEN '#BE8B1D'
     WHEN 'phu-kien-bao-quan' THEN '#667069'
     ELSE tint END`,

  // v12 — màu nhãn danh mục theo bảng màu LOGO VTVSHOP (đỏ · xanh lá · xanh dương).
  //  Chỉ đụng cột tint (màu hiển thị), không đổi slug/tên/danh mục hay sản phẩm.
  `UPDATE categories SET tint = CASE slug
     WHEN 'gao-dac-san' THEN '#E2231A'
     WHEN 'gao-hang-ngay' THEN '#C11A13'
     WHEN 'gao-lut-gao-mam' THEN '#14A44D'
     WHEN 'gao-nep' THEN '#0E8039'
     WHEN 'combo-tiet-kiem' THEN '#1257A8'
     WHEN 'qua-tang' THEN '#0D4180'
     WHEN 'phu-kien-bao-quan' THEN '#6B7280'
     ELSE tint END`,

  // v13 — chương trình bảo hiểm (nguồn cấu hình cho dashboard: hạn mức, ngân sách, phí/suất).
  `CREATE TABLE IF NOT EXISTS insurance_programs (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    partner TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    quota_total INTEGER NOT NULL DEFAULT 0,
    budget_total INTEGER NOT NULL DEFAULT 0,
    premium_fee INTEGER NOT NULL DEFAULT 0,
    benefit_amount INTEGER NOT NULL DEFAULT 0,
    duration_days INTEGER NOT NULL DEFAULT 30,
    min_bags INTEGER NOT NULL DEFAULT 1,
    starts_at INTEGER NOT NULL,
    ends_at INTEGER,
    terms TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_programs_status ON insurance_programs(status, starts_at DESC)`,

  // v14 — suất bảo hiểm được cấp (1 túi hợp lệ = 1 suất = 1 người được bảo hiểm).
  //  seq + order_code UNIQUE: cấp lại nhiều lần cũng không sinh trùng suất cho cùng một túi.
  `CREATE TABLE IF NOT EXISTS insurance_policies (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    program_id TEXT NOT NULL,
    order_code TEXT,
    order_id TEXT,
    seq INTEGER NOT NULL DEFAULT 1,
    product_name TEXT,
    customer_name TEXT,
    customer_phone TEXT,
    customer_email TEXT,
    beneficiary_name TEXT,
    beneficiary_id TEXT,
    beneficiary_dob TEXT,
    status TEXT NOT NULL DEFAULT 'issued',
    premium_fee INTEGER NOT NULL DEFAULT 0,
    premium_status TEXT NOT NULL DEFAULT 'pending',
    premium_paid_at INTEGER,
    benefit_amount INTEGER NOT NULL DEFAULT 0,
    qr_token TEXT UNIQUE NOT NULL,
    agent_code TEXT,
    issued_at INTEGER NOT NULL,
    activated_at INTEGER,
    expires_at INTEGER
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_policies_bag ON insurance_policies(order_code, seq)`,
  `CREATE INDEX IF NOT EXISTS idx_policies_program ON insurance_policies(program_id, status, issued_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_policies_status ON insurance_policies(status, issued_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_policies_order ON insurance_policies(order_code)`,
  `CREATE INDEX IF NOT EXISTS idx_policies_premium ON insurance_policies(premium_status, issued_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_policies_agent ON insurance_policies(agent_code, issued_at DESC)`,

  // v15 — đại lý / điểm bán / KOC phân phối túi gạo kèm quyền lợi.
  `CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'dealer',
    phone TEXT,
    email TEXT,
    region TEXT,
    tier TEXT,
    commission_rate REAL NOT NULL DEFAULT 8,
    credit_limit INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',
    note TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_agents_status ON agents(status, created_at DESC)`,

  // v16 — vận chuyển: 1 đơn ↔ 1 vận đơn (order_code UNIQUE để upsert).
  `CREATE TABLE IF NOT EXISTS shipments (
    id TEXT PRIMARY KEY,
    order_code TEXT UNIQUE NOT NULL,
    carrier TEXT,
    tracking_code TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    fee INTEGER NOT NULL DEFAULT 0,
    province TEXT,
    note TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments(status, created_at DESC)`,

  // v17 — marketing: ngân sách/chi phí/hiệu quả theo kênh.
  `CREATE TABLE IF NOT EXISTS marketing_campaigns (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    channel TEXT NOT NULL DEFAULT 'facebook',
    status TEXT NOT NULL DEFAULT 'planned',
    budget INTEGER NOT NULL DEFAULT 0,
    spent INTEGER NOT NULL DEFAULT 0,
    orders INTEGER NOT NULL DEFAULT 0,
    revenue INTEGER NOT NULL DEFAULT 0,
    starts_at INTEGER,
    ends_at INTEGER,
    note TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_campaigns_status ON marketing_campaigns(status, starts_at DESC)`,

  // v18 — nội dung: trang thông tin / banner / FAQ và trạng thái xuất bản.
  `CREATE TABLE IF NOT EXISTS content_entries (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'page',
    status TEXT NOT NULL DEFAULT 'published',
    summary TEXT,
    body TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_content_type ON content_entries(type, updated_at DESC)`,

  // v19 — tồn kho: mọi biến động nhập/xuất/điều chỉnh đều ghi sổ (audit trail).
  `CREATE TABLE IF NOT EXISTS inventory_movements (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    product_name TEXT,
    kind TEXT NOT NULL,
    qty INTEGER NOT NULL,
    stock_after INTEGER NOT NULL,
    note TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_movements_product ON inventory_movements(product_id, created_at DESC)`,

  // v20 — đối soát doanh thu / phí bảo hiểm theo kỳ với từng đối tác.
  `CREATE TABLE IF NOT EXISTS reconciliations (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    channel TEXT NOT NULL,
    period_from INTEGER NOT NULL,
    period_to INTEGER NOT NULL,
    system_amount INTEGER NOT NULL DEFAULT 0,
    partner_amount INTEGER NOT NULL DEFAULT 0,
    premium_amount INTEGER NOT NULL DEFAULT 0,
    policies INTEGER NOT NULL DEFAULT 0,
    variance INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'draft',
    note TEXT,
    created_at INTEGER NOT NULL,
    confirmed_at INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS idx_recon_status ON reconciliations(status, created_at DESC)`,

  // v21 — index cho danh sách/ báo cáo admin (lọc theo trạng thái + sắp xếp theo thời gian).
  `CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders(status, created_at DESC)`,

  // v22 — chương trình bảo hiểm mặc định, số liệu lấy từ thể lệ đã công bố trên site.
  'SELECT 1' /* Nhung Việt: không có chương trình bảo hiểm */,

  // v23 — mục nội dung tương ứng các trang thông tin đang chạy trên site.
  'SELECT 1' /* Nhung Việt: không dùng content_entries mẫu */,
];

// Migration thêm mới PHẢI khai báo id tường minh ở đây (>= 47).
// Vì sao: bản trước của app đã ghi version 1..46 vào _nx_migrations, còn mảng MIGRATIONS phía trên
// chỉ còn 23 phần tử nên version = index + 1. Thêm phần tử vào mảng đó sẽ trùng version đã ghi và
// bị BỎ QUA vĩnh viễn — nên mọi migration mới khai báo id riêng trong EXTRA_MIGRATIONS.
const SEED_AT = Math.floor(Date.now() / 1000);

const EXTRA_MIGRATIONS = [
  {
    id: 47,
    // v47 — danh mục là CẤU TRÚC site (form tạo sản phẩm bắt buộc chọn danh mục), nạp một lần.
    //  KHÔNG seed sản phẩm / đánh giá / voucher: đó phải là dữ liệu thật của Việt Cam.
    sql: `INSERT INTO categories (slug, name, icon, tint, sort_order) VALUES
      ('nhung-nai-mat-ong', 'Nhung nai Mật ong Đông trùng hạ thảo', 'gift', '#892D2B', 0),
      ('nhung-nai', 'Nhung nai', 'sparkles', '#173C2F', 1),
      ('mat-ong', 'Mật ong & Phấn hoa', 'flower-2', '#B8883A', 2)
     ON CONFLICT (slug) DO NOTHING`,
  },
  {
    id: 48,
    // v48 — ba mảng kinh doanh của Việt Cam lên mục "Danh mục nổi bật" ở trang chủ.
    //  sort_order âm để đứng trước các danh mục gạo mà KHÔNG phải sửa sort_order của chúng.
    //  Chỉ thêm danh mục (cấu trúc site) — không thêm sản phẩm: sản phẩm là dữ liệu thật của chủ shop.
    sql: 'SELECT 1', // Nhung Việt: bỏ danh mục Việt Cam
  },
  {
    id: 49,
    // v49 — gạo lên trước, ba mảng Việt Cam (Credit / Đầu Tư / Bảo Hiểm) xuống cuối;
    //  icon mới hợp với cửa hàng gạo. Mỗi câu một dòng UPDATE để chạy được cả SQLite lẫn Postgres.
    sql: 'SELECT 1', // Nhung Việt: bỏ danh mục Việt Cam
  },
  {
    id: 50,
    // v50 — phân quyền theo bộ phận + nhật ký thao tác + trạng thái thanh toán + chống bán vượt tồn.
    //  - app_users.status: 'active' | 'locked' (khoá tài khoản nhân viên nghỉ việc mà không xoá lịch sử).
    //  - audit_logs: CHỈ được thêm — trigger chặn UPDATE/DELETE, kể cả từ code server.
    //  - orders.payment_*: kế toán xác nhận đã thu tiền, độc lập với trạng thái giao hàng.
    //  - products.weight_kg + insurance_programs.min_bag_kg: điều kiện "túi từ X kg" cho bảo hiểm.
    //  - CHECK stock >= 0: hai khách mua cùng túi cuối → giao dịch thứ hai bị huỷ thay vì bán âm kho.
    sql: `ALTER TABLE app_users ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'unpaid';
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at INTEGER;
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_ref TEXT;
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_by TEXT;
      ALTER TABLE products ADD COLUMN IF NOT EXISTS weight_kg REAL;
      ALTER TABLE insurance_programs ADD COLUMN IF NOT EXISTS min_bag_kg REAL NOT NULL DEFAULT 0;
      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        actor_id TEXT,
        actor_email TEXT,
        actor_role TEXT,
        module TEXT NOT NULL,
        action TEXT NOT NULL,
        target TEXT,
        summary TEXT NOT NULL,
        detail TEXT,
        ip TEXT,
        status INTEGER NOT NULL DEFAULT 200,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs (created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_logs (actor_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_audit_module ON audit_logs (module, created_at DESC);
      CREATE OR REPLACE FUNCTION audit_logs_readonly() RETURNS trigger AS $fn$
        BEGIN RAISE EXCEPTION 'audit_logs là nhật ký chỉ-thêm, không được sửa hoặc xoá'; END
      $fn$ LANGUAGE plpgsql;
      DROP TRIGGER IF EXISTS audit_logs_no_change ON audit_logs;
      CREATE TRIGGER audit_logs_no_change BEFORE UPDATE OR DELETE ON audit_logs
        FOR EACH ROW EXECUTE FUNCTION audit_logs_readonly();
      UPDATE products SET stock = 0 WHERE stock < 0;
      DO $do$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_stock_nonneg') THEN
          ALTER TABLE products ADD CONSTRAINT products_stock_nonneg CHECK (stock >= 0);
        END IF;
      END $do$;`,
  },
  {
    id: 51,
    // v51 — banner trang chủ quản lý từ admin (/admin/banner) thay cho nội dung cố định trong code.
    //  placement 'hero' = slide lớn, 'side' = thẻ nhỏ bên phải. Hẹn giờ bằng starts_at / ends_at.
    //  Nạp sẵn đúng 3 slide + 2 thẻ đang có để trang chủ không đổi sau khi nâng cấp.
    sql: `CREATE TABLE IF NOT EXISTS banners (
        id TEXT PRIMARY KEY,
        placement TEXT NOT NULL DEFAULT 'hero',
        eyebrow TEXT,
        title TEXT NOT NULL,
        sub TEXT,
        image TEXT,
        cta1_label TEXT,
        cta1_href TEXT,
        cta2_label TEXT,
        cta2_href TEXT,
        tone TEXT NOT NULL DEFAULT 'red',
        icon TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        active INTEGER NOT NULL DEFAULT 1,
        starts_at INTEGER,
        ends_at INTEGER,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_banners_place ON banners (placement, active, sort_order);
      INSERT INTO banners (id, placement, eyebrow, title, sub, image, cta1_label, cta1_href, cta2_label, cta2_href, tone, icon, sort_order, active, created_at, updated_at) VALUES
      ('hero-1', 'hero', 'Tam Nông – Thương hiệu Nhung Việt', 'Nhung nai Mật ong Đông trùng hạ thảo',
       'Giá trị nguyên liệu – Tâm huyết phát triển sản phẩm Việt. Nhung nai từ trang trại 200 ha tại cao nguyên Đắk Lắk.',
       '/images/nv/banner-nhung-nai.jpg',
       'Xem sản phẩm', '/san-pham', 'Yêu cầu báo giá', '/yeu-cau-bao-gia', 'red', NULL, 1, 1, 0, 0),
      ('side-1', 'side', NULL, 'Quà tặng doanh nghiệp', 'Hộp quà 3, 6 và 10 lọ × 30 ml', NULL,
       'Nhận báo giá', '/yeu-cau-bao-gia?loai=qua-tang', NULL, NULL, 'red', 'gift', 1, 1, 0, 0),
      ('side-2', 'side', NULL, 'Hợp tác phân phối', 'Tìm kiếm đại lý, nhà phân phối toàn quốc', NULL,
       'Đăng ký đại lý', '/hop-tac', NULL, NULL, 'green', 'handshake', 2, 1, 0, 0)
      ON CONFLICT (id) DO NOTHING;`,
  },
  {
    id: 52,
    // v52 — danh sách quyền lợi hiển thị trên poster giới thiệu bảo hiểm (/bao-hiem):
    //  JSON [{ icon, title, amount, note }]. Trống → poster dùng benefit_amount như trước.
    sql: `ALTER TABLE insurance_programs ADD COLUMN IF NOT EXISTS benefits TEXT;`,
  },
  {
    id: 53,
    // v53 — hệ thống bài viết (Tin tức / Blog). Bảng MỚI, không đụng bảng cũ.
    //  status: draft | published. "Lên lịch" = published + publish_at ở tương lai (tới giờ tự hiện).
    //  body là HTML đã làm sạch (server/lib/html.js) — không bao giờ lưu HTML thô từ trình duyệt.
    //  post_categories: 3 chuyên mục khởi tạo (cấu hình, không phải dữ liệu mẫu) — sửa/xoá trong admin.
    sql: `CREATE TABLE IF NOT EXISTS posts (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        excerpt TEXT,
        body TEXT,
        cover TEXT,
        cover_alt TEXT,
        category TEXT,
        tags TEXT,
        meta_title TEXT,
        meta_description TEXT,
        og_image TEXT,
        status TEXT NOT NULL DEFAULT 'draft',
        publish_at INTEGER,
        author_id TEXT,
        author_name TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_posts_public ON posts (status, publish_at DESC);
      CREATE INDEX IF NOT EXISTS idx_posts_category ON posts (category, publish_at DESC);
      CREATE TABLE IF NOT EXISTS post_categories (
        slug TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0
      );
      INSERT INTO post_categories (slug, name, description, sort_order) VALUES
        ('kien-thuc', 'Kiến thức nhung nai', 'Nguyên liệu, cách dùng và bảo quản sản phẩm từ nhung nai, mật ong.', 1),
        ('tin-nhung-viet', 'Tin Nhung Việt', 'Hoạt động, sự kiện và thông báo của Tam Nông – Nhung Việt.', 2)
      ON CONFLICT (slug) DO NOTHING;`,
  },
  {
    id: 54,
    // v54 — chương trình khuyến mãi: thời gian bắt đầu, giới hạn tổng lượt, giới hạn mỗi khách,
    //  số lượt đã dùng (tăng nguyên tử khi đặt đơn, trả lại khi huỷ đơn). Mã cũ: NULL = không giới hạn.
    sql: `ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS starts_at INTEGER;
      ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS usage_limit INTEGER;
      ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS per_customer_limit INTEGER;
      ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS used_count INTEGER NOT NULL DEFAULT 0;`,
  },
  {
    id: 55,
    // v55 — chặn vượt giới hạn lượt dùng mã ngay trong DB: hai khách dùng lượt cuối cùng lúc thì
    //  giao dịch thứ hai thất bại (giống products_stock_nonneg cho tồn kho).
    sql: `DO $do$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'vouchers_usage_cap') THEN
          ALTER TABLE vouchers ADD CONSTRAINT vouchers_usage_cap CHECK (usage_limit IS NULL OR used_count <= usage_limit);
        END IF;
      END $do$;`,
  },
  {
    id: 56,
    // v56 — Flash Sale theo chương trình (thay cho ô "giá flash" cố định trên từng sản phẩm).
    //  flash_sales: khung giờ + trạng thái do admin đặt (active | paused | ended). "Đang chạy / Sắp diễn ra /
    //   Đã kết thúc" được TÍNH theo giờ hiện tại → tự bật/tắt đúng giờ, không cần tác vụ định kỳ.
    //  flash_sale_items: giá flash + số suất (quota) cho từng sản phẩm; sold tăng nguyên tử khi đặt đơn,
    //   giảm khi huỷ đơn. CHECK chặn bán vượt số suất ngay trong DB (2 khách mua suất cuối cùng lúc).
    //  order_items.flash_item_id: dòng hàng nào mua theo giá flash (để trả suất khi huỷ, báo cáo).
    //  products.flash_price / is_flash: KHÔNG dùng nữa (giữ cột, không xoá dữ liệu).
    sql: `CREATE TABLE IF NOT EXISTS flash_sales (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        starts_at BIGINT NOT NULL,
        ends_at BIGINT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        note TEXT,
        created_at BIGINT NOT NULL,
        updated_at BIGINT NOT NULL,
        CONSTRAINT flash_sales_window CHECK (ends_at > starts_at)
      );
      CREATE INDEX IF NOT EXISTS idx_flash_sales_window ON flash_sales(status, starts_at, ends_at);
      CREATE TABLE IF NOT EXISTS flash_sale_items (
        id TEXT PRIMARY KEY,
        sale_id TEXT NOT NULL REFERENCES flash_sales(id) ON DELETE CASCADE,
        product_id TEXT NOT NULL,
        flash_price INTEGER NOT NULL,
        quota INTEGER NOT NULL,
        sold INTEGER NOT NULL DEFAULT 0,
        per_order_limit INTEGER NOT NULL DEFAULT 0,
        sort INTEGER NOT NULL DEFAULT 0,
        CONSTRAINT flash_item_cap CHECK (sold >= 0 AND sold <= quota),
        CONSTRAINT flash_item_price CHECK (flash_price > 0),
        UNIQUE (sale_id, product_id)
      );
      CREATE INDEX IF NOT EXISTS idx_flash_items_product ON flash_sale_items(product_id);
      ALTER TABLE order_items ADD COLUMN IF NOT EXISTS flash_item_id TEXT;`,
  },
  {
    id: 57,
    // v57 — trang Hệ thống đại lý công khai (/dai-ly). Thêm cột vào bảng agents sẵn có (không tạo bảng
    //  trùng): chỉ đại lý được bật is_public mới hiện trên web; hoa hồng / hạn mức công nợ / ghi chú
    //  nội bộ KHÔNG BAO GIỜ trả ra API công khai.
    sql: `ALTER TABLE agents ADD COLUMN IF NOT EXISTS is_public INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS slug TEXT;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS address TEXT;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS province TEXT;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS district TEXT;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS hours TEXT;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS intro TEXT;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS logo TEXT;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS photo TEXT;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS zalo TEXT;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS map_url TEXT;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS public_order INTEGER NOT NULL DEFAULT 0;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_agents_slug ON agents(slug) WHERE slug IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_agents_public ON agents(is_public, province);`,
  },
  {
    id: 58,
    // v58 — JWT (access + refresh token rotation) & RBAC trong database.
    //  - user_sessions: mỗi lần đăng nhập một phiên (thiết bị); thu hồi được từng phiên.
    //  - refresh_tokens: chỉ lưu BĂM của refresh token; used_at để phát hiện dùng lại (rotation).
    //  - app_users: đếm đăng nhập sai + thời điểm hết tạm khoá; mốc đăng nhập cuối.
    //  - roles / role_permissions / user_roles: vai trò & quyền sửa được trên Admin; một tài khoản
    //    nhiều vai trò. Nạp sẵn đúng bộ quyền đang dùng (không đổi hành vi), chuyển app_users.role
    //    sang user_roles, và cấp thêm 'super_admin' cho các tài khoản đang là 'admin'.
    sql: rbacSeedSql(),
  },
  {
    id: 59,
    // v59 — Hồ sơ khách hàng (GĐ2): loại khách cá nhân / doanh nghiệp do KHÁCH tự khai (sỉ / đại lý /
    // NPP KHÔNG lưu ở đây — chỉ có khi được duyệt, qua user_roles), tên doanh nghiệp, mã số thuế,
    // ghi chú nội bộ; sổ địa chỉ giao hàng (tối đa 1 địa chỉ mặc định mỗi khách, ràng buộc ở DB).
    sql: `ALTER TABLE app_users ADD COLUMN IF NOT EXISTS customer_type TEXT NOT NULL DEFAULT 'individual';
      ALTER TABLE app_users ADD COLUMN IF NOT EXISTS company_name TEXT;
      ALTER TABLE app_users ADD COLUMN IF NOT EXISTS tax_code TEXT;
      ALTER TABLE app_users ADD COLUMN IF NOT EXISTS admin_note TEXT;
      ALTER TABLE app_users ADD COLUMN IF NOT EXISTS updated_at INTEGER;
      CREATE TABLE IF NOT EXISTS customer_addresses (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
        label TEXT,
        recipient TEXT NOT NULL,
        phone TEXT NOT NULL,
        province TEXT NOT NULL,
        district TEXT NOT NULL,
        ward TEXT NOT NULL,
        detail TEXT NOT NULL,
        is_default INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_addresses_user ON customer_addresses(user_id, is_default DESC, updated_at DESC);
      CREATE UNIQUE INDEX IF NOT EXISTS idx_addresses_one_default ON customer_addresses(user_id) WHERE is_default = 1;`,
  },
  {
    id: 60,
    // v60 — Đăng ký trở thành khách sỉ / đại lý / nhà phân phối (GĐ2 mục 3). Hồ sơ gắn với tài khoản
    // người nộp; mỗi tài khoản chỉ 1 hồ sơ đang chờ duyệt (ràng buộc DB). Duyệt → cấp vai trò qua
    // user_roles. agents.user_id / application_id: liên kết mục đại lý công khai với tài khoản được duyệt.
    // Quyền mới 'doi-tac' (duyệt hồ sơ) nạp theo bộ mặc định cho các vai trò hệ thống đang có.
    sql: `CREATE TABLE IF NOT EXISTS partner_applications (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
        requested_type TEXT NOT NULL CHECK (requested_type IN ('wholesale', 'agent', 'distributor')),
        legal_name TEXT NOT NULL,
        store_name TEXT NOT NULL,
        representative TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL,
        business_address TEXT NOT NULL,
        province TEXT NOT NULL,
        tax_code TEXT,
        business_area TEXT NOT NULL,
        demand TEXT NOT NULL,
        monthly_kg INTEGER,
        note TEXT,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'revoked')),
        approved_type TEXT,
        review_note TEXT,
        admin_note TEXT,
        reviewed_by TEXT,
        reviewed_at INTEGER,
        agent_id TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_partner_apps_status ON partner_applications(status, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_partner_apps_user ON partner_applications(user_id, created_at DESC);
      CREATE UNIQUE INDEX IF NOT EXISTS idx_partner_apps_one_pending ON partner_applications(user_id) WHERE status = 'pending';
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS user_id TEXT;
      ALTER TABLE agents ADD COLUMN IF NOT EXISTS application_id TEXT;
      ${newModuleSeedSql('doi-tac')}`,
  },
  {
    id: 61,
    // v61 — Chính sách giá sỉ (GĐ4 mục 2). Mọi mức giá / ngưỡng số lượng do admin nhập, không hardcode.
    //  - price_lists: bảng giá (thời gian áp dụng, bật/tắt), gán cho nhóm khách qua price_list_groups
    //    (role_key: wholesale / agent / distributor — chỉ tài khoản đã được duyệt mới có các vai trò này).
    //  - price_list_items: giá theo bậc số lượng — mỗi dòng là đơn giá MỘT TÚI khi dòng hàng đạt từ min_kg trở lên.
    //  - customer_prices: giá thoả thuận riêng cho từng khách (ưu tiên cao nhất).
    //  - order_items.price_source / retail_price: lưu nguồn giá và giá lẻ tại thời điểm đặt (đối soát).
    sql: `CREATE TABLE IF NOT EXISTS price_lists (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        status TEXT NOT NULL DEFAULT 'inactive' CHECK (status IN ('active', 'inactive')),
        starts_at INTEGER,
        ends_at INTEGER,
        created_by TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
      );
      CREATE TABLE IF NOT EXISTS price_list_groups (
        price_list_id TEXT NOT NULL REFERENCES price_lists(id) ON DELETE CASCADE,
        role_key TEXT NOT NULL CHECK (role_key IN ('wholesale', 'agent', 'distributor')),
        PRIMARY KEY (price_list_id, role_key)
      );
      CREATE TABLE IF NOT EXISTS price_list_items (
        id TEXT PRIMARY KEY,
        price_list_id TEXT NOT NULL REFERENCES price_lists(id) ON DELETE CASCADE,
        product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        min_kg REAL NOT NULL DEFAULT 0 CHECK (min_kg >= 0),
        unit_price INTEGER NOT NULL CHECK (unit_price > 0),
        UNIQUE (price_list_id, product_id, min_kg)
      );
      CREATE INDEX IF NOT EXISTS idx_price_items_product ON price_list_items(product_id);
      CREATE TABLE IF NOT EXISTS customer_prices (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
        product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        unit_price INTEGER NOT NULL CHECK (unit_price > 0),
        starts_at INTEGER,
        ends_at INTEGER,
        note TEXT,
        created_by TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        UNIQUE (user_id, product_id),
        CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
      );
      ALTER TABLE order_items ADD COLUMN IF NOT EXISTS price_source TEXT;
      ALTER TABLE order_items ADD COLUMN IF NOT EXISTS retail_price INTEGER;
      ${newModuleSeedSql('bang-gia')}`,
  },
  {
    id: 62,
    // v62 — Đặt hàng B2B & yêu cầu báo giá (GĐ4 mục 3).
    //  - orders.order_type: retail (giá lẻ) / b2b (có dòng giá sỉ hoặc giá riêng) / quote (từ báo giá);
    //    đơn cũ có dòng giá sỉ được gắn lại b2b. orders.quotation_id: báo giá nguồn.
    //  - quotations / quotation_items: khách gửi yêu cầu → nhân viên lập báo giá (đơn giá, chiết khấu,
    //    phí vận chuyển, hạn hiệu lực) → khách đồng ý thì tạo đơn hàng trong cùng giao dịch.
    //    revision tăng mỗi lần gửi báo giá: khách chỉ đồng ý được đúng bản mình đã xem.
    sql: `ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_type TEXT NOT NULL DEFAULT 'retail';
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS quotation_id TEXT;
      CREATE INDEX IF NOT EXISTS idx_orders_type_created ON orders(order_type, created_at DESC);
      UPDATE orders SET order_type = 'b2b' WHERE order_type = 'retail' AND EXISTS (
        SELECT 1 FROM order_items oi WHERE oi.order_id = orders.id AND oi.price_source IN ('price_list', 'customer'));
      CREATE TABLE IF NOT EXISTS quotations (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'requested'
          CHECK (status IN ('requested', 'processing', 'quoted', 'ordered', 'declined', 'cancelled')),
        contact_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT,
        company_name TEXT,
        tax_code TEXT,
        province TEXT NOT NULL,
        district TEXT NOT NULL,
        ward TEXT NOT NULL,
        detail_address TEXT NOT NULL,
        desired_date TEXT,
        customer_note TEXT,
        subtotal INTEGER NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
        discount INTEGER NOT NULL DEFAULT 0 CHECK (discount >= 0),
        shipping_fee INTEGER NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
        total INTEGER NOT NULL DEFAULT 0 CHECK (total >= 0),
        valid_until INTEGER,
        terms TEXT,
        admin_note TEXT,
        assigned_to TEXT,
        quoted_by TEXT,
        quoted_at INTEGER,
        revision INTEGER NOT NULL DEFAULT 0,
        response_note TEXT,
        responded_at INTEGER,
        order_id TEXT,
        order_code TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        CHECK (discount <= subtotal)
      );
      CREATE INDEX IF NOT EXISTS idx_quotations_user ON quotations(user_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_quotations_status ON quotations(status, created_at DESC);
      CREATE UNIQUE INDEX IF NOT EXISTS idx_quotations_order ON quotations(order_id) WHERE order_id IS NOT NULL;
      CREATE TABLE IF NOT EXISTS quotation_items (
        id TEXT PRIMARY KEY,
        quotation_id TEXT NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
        product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
        name TEXT NOT NULL,
        thumb TEXT,
        weight_kg REAL,
        requested_qty INTEGER NOT NULL CHECK (requested_qty > 0),
        qty INTEGER NOT NULL CHECK (qty > 0),
        retail_price INTEGER,
        suggested_price INTEGER,
        suggested_source TEXT,
        unit_price INTEGER CHECK (unit_price IS NULL OR unit_price > 0),
        sort INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS idx_quotation_items_quote ON quotation_items(quotation_id, sort);
      ${newModuleSeedSql('bao-gia')}`,
  },
  {
    id: 63,
    // v63 — Đăng ký mua hàng công nợ (GĐ5). Website chỉ tiếp nhận hồ sơ và hỗ trợ xét duyệt:
    // KHÔNG chấm điểm tín dụng, KHÔNG tự cấp / đổi hạn mức. Hạn mức đề nghị và hạn mức được duyệt lưu riêng.
    //  - credit_applications: hồ sơ (mỗi tài khoản 1 hồ sơ đang mở — ràng buộc DB).
    //  - credit_files: tài liệu đính kèm, lưu ở kho RIÊNG TƯ (không qua /api/media công khai);
    //    upload_chunks: phần file đang tải (mỗi request ≤ 3MB vì Vercel giới hạn thân request).
    //  - credit_profiles: chính sách công nợ đã duyệt của tài khoản (chỉ tạo khi duyệt hồ sơ).
    sql: `CREATE TABLE IF NOT EXISTS credit_applications (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'new'
          CHECK (status IN ('new', 'pending', 'reviewing', 'needs_info', 'approved', 'rejected', 'cancelled')),
        business_name TEXT NOT NULL,
        tax_code TEXT NOT NULL,
        business_address TEXT NOT NULL,
        representative TEXT NOT NULL,
        contact_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL,
        website TEXT,
        products TEXT NOT NULL,
        monthly_kg INTEGER CHECK (monthly_kg IS NULL OR monthly_kg >= 0),
        monthly_value INTEGER CHECK (monthly_value IS NULL OR monthly_value >= 0),
        requested_limit INTEGER NOT NULL CHECK (requested_limit > 0),
        requested_term_days INTEGER NOT NULL CHECK (requested_term_days > 0),
        note TEXT,
        consent_at INTEGER NOT NULL,
        approved_limit INTEGER CHECK (approved_limit IS NULL OR approved_limit > 0),
        approved_term_days INTEGER CHECK (approved_term_days IS NULL OR approved_term_days > 0),
        review_note TEXT,
        admin_note TEXT,
        reviewed_by TEXT,
        reviewed_at INTEGER,
        approved_by TEXT,
        approved_at INTEGER,
        submitted_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_credit_apps_status ON credit_applications(status, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_credit_apps_user ON credit_applications(user_id, created_at DESC);
      CREATE UNIQUE INDEX IF NOT EXISTS idx_credit_apps_one_open ON credit_applications(user_id)
        WHERE status IN ('new', 'pending', 'reviewing', 'needs_info');
      CREATE TABLE IF NOT EXISTS credit_files (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
        application_id TEXT REFERENCES credit_applications(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        content_type TEXT NOT NULL,
        size INTEGER NOT NULL CHECK (size > 0),
        storage_key TEXT,
        sha256 TEXT,
        status TEXT NOT NULL DEFAULT 'uploading' CHECK (status IN ('uploading', 'ready', 'removed')),
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_credit_files_app ON credit_files(application_id);
      CREATE INDEX IF NOT EXISTS idx_credit_files_user ON credit_files(user_id, created_at DESC);
      CREATE TABLE IF NOT EXISTS upload_chunks (
        file_id TEXT NOT NULL REFERENCES credit_files(id) ON DELETE CASCADE,
        idx INTEGER NOT NULL CHECK (idx >= 0),
        data BYTEA NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (file_id, idx)
      );
      CREATE TABLE IF NOT EXISTS credit_profiles (
        user_id TEXT PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
        application_id TEXT REFERENCES credit_applications(id) ON DELETE SET NULL,
        credit_limit INTEGER NOT NULL CHECK (credit_limit > 0),
        term_days INTEGER NOT NULL CHECK (term_days > 0),
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
        approved_by TEXT NOT NULL,
        approved_at INTEGER NOT NULL,
        status_note TEXT,
        updated_by TEXT,
        updated_at INTEGER NOT NULL
      );
      ${newModuleSeedSql('cong-no')}`,
  },
  {
    id: 64,
    // v64 — Ảnh đại diện tài khoản: link nội bộ /api/media/avatars/<uuid>.<ext> (ảnh đã cắt vuông ở trình duyệt).
    sql: `ALTER TABLE app_users ADD COLUMN IF NOT EXISTS avatar_url TEXT;`,
  },
  {
    id: 65,
    // v65 — Công nợ phải thu (GĐ6). Đơn thanh toán 'credit' chỉ ghi nhận công nợ KHI Việt Cam xác nhận đơn
    // (receivables, mỗi đơn tối đa 1 khoản). Khoản thu do kế toán nhập tay (receivable_payments, huỷ được
    // kèm lý do — không xoá). credit_reconciliations: biên bản đối chiếu công nợ tại một thời điểm.
    sql: `CREATE TABLE IF NOT EXISTS receivables (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE RESTRICT,
        order_id TEXT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE RESTRICT,
        order_code TEXT NOT NULL,
        amount INTEGER NOT NULL CHECK (amount >= 0),
        paid_amount INTEGER NOT NULL DEFAULT 0,
        term_days INTEGER NOT NULL CHECK (term_days > 0),
        recorded_at INTEGER NOT NULL,
        due_at INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'paid', 'cancelled')),
        recorded_by TEXT NOT NULL,
        last_payment_id TEXT,
        updated_at INTEGER NOT NULL,
        CONSTRAINT receivables_paid_range CHECK (paid_amount >= 0 AND paid_amount <= amount)
      );
      CREATE INDEX IF NOT EXISTS idx_receivables_user ON receivables(user_id, status);
      CREATE INDEX IF NOT EXISTS idx_receivables_due ON receivables(status, due_at);
      CREATE TABLE IF NOT EXISTS receivable_payments (
        id TEXT PRIMARY KEY,
        receivable_id TEXT NOT NULL REFERENCES receivables(id) ON DELETE RESTRICT,
        user_id TEXT NOT NULL,
        amount INTEGER NOT NULL CHECK (amount > 0),
        method TEXT NOT NULL CHECK (method IN ('bank', 'cash', 'other')),
        reference TEXT,
        note TEXT,
        paid_at INTEGER NOT NULL,
        recorded_by TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        voided_at INTEGER,
        voided_by TEXT,
        void_reason TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_receivable_payments_rec ON receivable_payments(receivable_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_receivable_payments_user ON receivable_payments(user_id, created_at);
      CREATE TABLE IF NOT EXISTS credit_reconciliations (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE RESTRICT,
        as_of INTEGER NOT NULL,
        credit_limit INTEGER NOT NULL,
        outstanding INTEGER NOT NULL,
        overdue INTEGER NOT NULL,
        open_count INTEGER NOT NULL,
        note TEXT,
        confirmed_by TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_credit_recon_user ON credit_reconciliations(user_id, created_at);`,
  },
  {
    id: 66,
    // v66 — Tài khoản ngân hàng nhận thanh toán + VietQR + webhook SePay.
    //  - bank_accounts: Admin quản lý (Cài đặt → Thanh toán). Chỉ 1 tài khoản mặc định (chỉ mục duy nhất có điều kiện);
    //    tài khoản mặc định phải đang hoạt động. sepay_linked: Super Admin xác nhận đã cấu hình trên SePay Dashboard.
    //  - orders.pay_*: ảnh chụp tài khoản nhận tiền tại lúc đặt đơn (lịch sử không đổi khi Admin sửa tài khoản).
    //  - bank_transactions: giao dịch SePay gửi về; (provider, provider_txn_id) duy nhất → mỗi giao dịch xử lý 1 lần.
    //    Lưu số tài khoản / tên chủ TK nhận tiền tại thời điểm phát sinh. Không lưu khoá bí mật trong database.
    sql: `CREATE TABLE IF NOT EXISTS bank_accounts (
        id TEXT PRIMARY KEY,
        bank_code TEXT NOT NULL,
        bank_bin TEXT NOT NULL,
        bank_name TEXT NOT NULL,
        bank_full_name TEXT,
        account_number TEXT NOT NULL,
        account_holder TEXT NOT NULL,
        branch TEXT,
        is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
        is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
        display_order INTEGER NOT NULL DEFAULT 0,
        sepay_linked INTEGER NOT NULL DEFAULT 0 CHECK (sepay_linked IN (0, 1)),
        sepay_linked_by TEXT,
        sepay_linked_at INTEGER,
        created_by TEXT,
        updated_by TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        CONSTRAINT bank_accounts_default_active CHECK (is_default = 0 OR is_active = 1),
        CONSTRAINT bank_accounts_unique_number UNIQUE (bank_code, account_number)
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_bank_accounts_one_default ON bank_accounts ((1)) WHERE is_default = 1;
      CREATE INDEX IF NOT EXISTS idx_bank_accounts_number ON bank_accounts (account_number);
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS pay_account_id TEXT;
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS pay_bank_code TEXT;
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS pay_bank_bin TEXT;
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS pay_bank_name TEXT;
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS pay_account_number TEXT;
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS pay_account_holder TEXT;
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS pay_branch TEXT;
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_txn_id TEXT;
      CREATE INDEX IF NOT EXISTS idx_orders_pay_account ON orders (pay_account_id);
      CREATE TABLE IF NOT EXISTS bank_transactions (
        id TEXT PRIMARY KEY,
        provider TEXT NOT NULL DEFAULT 'sepay',
        provider_txn_id TEXT NOT NULL,
        bank_account_id TEXT,
        gateway TEXT,
        account_number TEXT,
        sub_account TEXT,
        account_holder TEXT,
        bank_name TEXT,
        transfer_type TEXT NOT NULL,
        amount INTEGER NOT NULL,
        content TEXT,
        reference_code TEXT,
        transaction_at INTEGER,
        payment_code TEXT,
        order_id TEXT,
        order_code TEXT,
        status TEXT NOT NULL CHECK (status IN ('matched', 'review', 'ignored', 'resolved')),
        reason TEXT,
        resolved_by TEXT,
        resolved_at INTEGER,
        resolve_note TEXT,
        raw TEXT,
        created_at INTEGER NOT NULL,
        CONSTRAINT bank_transactions_unique_txn UNIQUE (provider, provider_txn_id)
      );
      CREATE INDEX IF NOT EXISTS idx_bank_txn_status ON bank_transactions (status, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_bank_txn_order ON bank_transactions (order_id);
      CREATE INDEX IF NOT EXISTS idx_bank_txn_account ON bank_transactions (bank_account_id);`,
  },
  {
    id: 67,
    // v67 — Bảo hiểm kép + kích hoạt khi mua ngoài (cửa hàng/đại lý): QR trên bao bì → /kich-hoat → đăng nhập + CCCD.
    //  - benefit_mode: 'all' = mỗi suất hưởng TẤT CẢ quyền lợi (MIC + Bảo Minh); 'choose' = chọn 1.
    //  - quality_title / quality_items: bảo hiểm chất lượng gạo (tự động theo lô, khách không kích hoạt).
    //  - insurance_policies.source: 'order' (cấp theo đơn web, mỗi túi 1 suất) | 'packaging' (tự kích hoạt khi mua ngoài).
    //  - id_hash: SHA-256 của số CCCD đã chuẩn hoá — để giới hạn MỖI CCCD TỐI ĐA 1 SUẤT ĐANG HIỆU LỰC khi tự kích hoạt.
    //    Chỉ mục duy nhất một phần chặn hai lần kích hoạt đồng thời cho cùng một CCCD.
    //  - consent_*: bằng chứng khách đồng ý chia sẻ thông tin cho đơn vị bảo hiểm.
    sql: `ALTER TABLE insurance_programs ADD COLUMN IF NOT EXISTS benefit_mode TEXT NOT NULL DEFAULT 'all';
      ALTER TABLE insurance_programs ADD COLUMN IF NOT EXISTS quality_title TEXT;
      ALTER TABLE insurance_programs ADD COLUMN IF NOT EXISTS quality_items TEXT;
      ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'order';
      ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS user_id TEXT;
      ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS beneficiary_relation TEXT;
      ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS id_hash TEXT;
      ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS consent_at INTEGER;
      ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS consent_version TEXT;
      ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS consent_ip TEXT;
      ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS consent_ua TEXT;
      CREATE INDEX IF NOT EXISTS idx_policies_idhash ON insurance_policies (id_hash, status);
      CREATE INDEX IF NOT EXISTS idx_policies_user ON insurance_policies (user_id, issued_at DESC);
      CREATE UNIQUE INDEX IF NOT EXISTS idx_policies_pkg_active ON insurance_policies (id_hash)
        WHERE source = 'packaging' AND status = 'activated';`,
  },
  {
    id: 68,
    // v68 — Thông báo cho khu quản trị (khách đăng ký, đặt hàng, thanh toán, báo giá, hồ sơ đại lý / công nợ, bảo hiểm…).
    //  - admin_notifications.module: phân hệ được xem thông báo (lọc theo quyền của nhân viên).
    //  - admin_notification_state.seen_at: mốc 'đã xem đến' của từng nhân viên → số chưa đọc = thông báo mới hơn mốc này.
    sql: `CREATE TABLE IF NOT EXISTS admin_notifications (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        module TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT,
        link TEXT,
        ref TEXT,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_admin_notif_created ON admin_notifications (created_at DESC);
      CREATE TABLE IF NOT EXISTS admin_notification_state (
        user_id TEXT PRIMARY KEY,
        seen_at INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      );`,
  },
  {
    id: 100,
    // v100 — Nhung Việt: yêu cầu khách gửi qua form (không cần tài khoản) + cột thông số sản phẩm.
    //  leads.type: bao-gia | qua-tang | dai-ly | lien-he; status: new | contacted | quoted | done | closed.
    //  products.specs: mỗi dòng "Tên: Giá trị" → bảng thông số ở trang sản phẩm.
    sql: `CREATE TABLE IF NOT EXISTS leads (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT,
        company TEXT,
        area TEXT,
        product_id TEXT,
        product_name TEXT,
        quantity INTEGER,
        message TEXT,
        status TEXT NOT NULL DEFAULT 'new',
        note TEXT,
        handled_by TEXT,
        source TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_leads_created ON leads (created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_leads_status ON leads (status, created_at DESC);
      ALTER TABLE products ADD COLUMN IF NOT EXISTS specs TEXT;`,
  },
  {
    id: 101,
    // v101 — 7 sản phẩm Nhung Việt theo bộ slide giới thiệu (giá 0 = "Liên hệ báo giá" cho tới khi có giá).
    //  Ảnh /images/nv/* là ảnh tạm cắt từ slide. Chỉ nạp một lần; sau đó sửa trong /admin/san-pham.
    sql: `INSERT INTO products (id, slug, name, category_slug, brand, price, price_old, thumb, images, badge, short, description, specs, stock, active, sort_index, created_at) VALUES
      ('nhung-nai-mat-ong-hop-3-lo', 'nhung-nai-mat-ong-hop-3-lo', 'Nhung nai Mật ong Đông trùng hạ thảo – Hộp 3 lọ', 'nhung-nai-mat-ong', 'Nhung Việt', 0, NULL, '/images/nv/hop-3-lo.jpg', '["/images/nv/hop-3-lo.jpg"]', 'Quà tặng', 'Hộp quà 3 lọ × 30 ml. Mật ong 90%, nhung nai 5%, đông trùng hạ thảo 5%.', 'Nhung nai Mật ong Đông trùng hạ thảo (Deer Velvet Antler with Honey and Cordyceps Militaris) là sản phẩm của thương hiệu Nhung Việt – Công ty Cổ phần Tam Nông. Nhung nai lấy từ trang trại 200 ha tại cao nguyên Đắk Lắk, nai được nuôi bán hoang dã.

Hướng dẫn sử dụng: Dùng trực tiếp hoặc pha loãng với nước ấm, trà, cháo, soup…

Liều dùng: Người lớn 0,5–1 lọ/ngày. Trẻ em trên 5 tuổi không quá 0,5 lọ/ngày.

Lưu ý: Không dùng cho phụ nữ có thai hoặc đang cho con bú, người đang bị tiêu chảy, người huyết áp cao. Không sử dụng sản phẩm hết hạn sử dụng.

Giá trị dinh dưỡng trung bình trong 100 g: năng lượng 303 kcal; chất đạm 3,81 g; chất béo 0,88 g; đường tổng 69 g; carbohydrat 69,9 g; natri 38,2 mg.

Sản phẩm này không phải là thuốc, không có tác dụng thay thế thuốc chữa bệnh.', 'Quy cách: Hộp 3 lọ × 30 ml
Mã sản phẩm: 8936176871774
Thành phần: Mật ong 90%, nhung nai 5%, đông trùng hạ thảo 5%
Hạn sử dụng: 24 tháng kể từ ngày sản xuất (in trên nắp hũ và bao bì)
Bảo quản: Nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp
Xuất xứ: Việt Nam
Sản xuất bởi: Công ty Cổ phần Tam Nông', 0, 1, 1, ${SEED_AT}),
      ('nhung-nai-mat-ong-hop-6-lo', 'nhung-nai-mat-ong-hop-6-lo', 'Nhung nai Mật ong Đông trùng hạ thảo – Hộp 6 lọ', 'nhung-nai-mat-ong', 'Nhung Việt', 0, NULL, '/images/nv/hop-6-lo.jpg', '["/images/nv/hop-6-lo.jpg"]', 'Quà tặng', 'Hộp quà 6 lọ × 30 ml. Mật ong 90%, nhung nai 5%, đông trùng hạ thảo 5%.', 'Nhung nai Mật ong Đông trùng hạ thảo (Deer Velvet Antler with Honey and Cordyceps Militaris) là sản phẩm của thương hiệu Nhung Việt – Công ty Cổ phần Tam Nông. Nhung nai lấy từ trang trại 200 ha tại cao nguyên Đắk Lắk, nai được nuôi bán hoang dã.

Hướng dẫn sử dụng: Dùng trực tiếp hoặc pha loãng với nước ấm, trà, cháo, soup…

Liều dùng: Người lớn 0,5–1 lọ/ngày. Trẻ em trên 5 tuổi không quá 0,5 lọ/ngày.

Lưu ý: Không dùng cho phụ nữ có thai hoặc đang cho con bú, người đang bị tiêu chảy, người huyết áp cao. Không sử dụng sản phẩm hết hạn sử dụng.

Giá trị dinh dưỡng trung bình trong 100 g: năng lượng 303 kcal; chất đạm 3,81 g; chất béo 0,88 g; đường tổng 69 g; carbohydrat 69,9 g; natri 38,2 mg.

Sản phẩm này không phải là thuốc, không có tác dụng thay thế thuốc chữa bệnh.', 'Quy cách: Hộp 6 lọ × 30 ml
Mã sản phẩm: 8936176871767
Thành phần: Mật ong 90%, nhung nai 5%, đông trùng hạ thảo 5%
Hạn sử dụng: 24 tháng kể từ ngày sản xuất (in trên nắp hũ và bao bì)
Bảo quản: Nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp
Xuất xứ: Việt Nam
Sản xuất bởi: Công ty Cổ phần Tam Nông', 0, 1, 2, ${SEED_AT}),
      ('nhung-nai-mat-ong-hop-10-lo', 'nhung-nai-mat-ong-hop-10-lo', 'Nhung nai Mật ong Đông trùng hạ thảo – Hộp 10 lọ', 'nhung-nai-mat-ong', 'Nhung Việt', 0, NULL, '/images/nv/hop-10-lo.jpg', '["/images/nv/hop-10-lo.jpg"]', 'Quà tặng', 'Hộp quà 10 lọ × 30 ml. Mật ong 90%, nhung nai 5%, đông trùng hạ thảo 5%.', 'Nhung nai Mật ong Đông trùng hạ thảo (Deer Velvet Antler with Honey and Cordyceps Militaris) là sản phẩm của thương hiệu Nhung Việt – Công ty Cổ phần Tam Nông. Nhung nai lấy từ trang trại 200 ha tại cao nguyên Đắk Lắk, nai được nuôi bán hoang dã.

Hướng dẫn sử dụng: Dùng trực tiếp hoặc pha loãng với nước ấm, trà, cháo, soup…

Liều dùng: Người lớn 0,5–1 lọ/ngày. Trẻ em trên 5 tuổi không quá 0,5 lọ/ngày.

Lưu ý: Không dùng cho phụ nữ có thai hoặc đang cho con bú, người đang bị tiêu chảy, người huyết áp cao. Không sử dụng sản phẩm hết hạn sử dụng.

Giá trị dinh dưỡng trung bình trong 100 g: năng lượng 303 kcal; chất đạm 3,81 g; chất béo 0,88 g; đường tổng 69 g; carbohydrat 69,9 g; natri 38,2 mg.

Sản phẩm này không phải là thuốc, không có tác dụng thay thế thuốc chữa bệnh.', 'Quy cách: Hộp 10 lọ × 30 ml
Mã sản phẩm: 8936176871743
Thành phần: Mật ong 90%, nhung nai 5%, đông trùng hạ thảo 5%
Hạn sử dụng: 24 tháng kể từ ngày sản xuất (in trên nắp hũ và bao bì)
Bảo quản: Nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp
Xuất xứ: Việt Nam
Sản xuất bởi: Công ty Cổ phần Tam Nông', 0, 1, 3, ${SEED_AT}),
      ('nhung-nai-tuoi', 'nhung-nai-tuoi', 'Nhung nai tươi – Túi 100 g', 'nhung-nai', 'Nhung Việt', 0, NULL, '/images/nv/nhung-nai-tuoi.jpg', '["/images/nv/nhung-nai-tuoi.jpg"]', NULL, 'Nhung nai tươi (fresh deer velvet), túi 100 g.', 'Nhung nai tươi thuộc dòng sản phẩm thương hiệu Nhung Việt – Công ty Cổ phần Tam Nông. Thông tin chi tiết về thành phần và cách dùng đang được cập nhật; vui lòng gọi hotline 0938 133 830 hoặc gửi yêu cầu để được tư vấn.', 'Quy cách: Túi 100 g
Xuất xứ: Việt Nam
Sản xuất bởi: Công ty Cổ phần Tam Nông', 0, 1, 4, ${SEED_AT}),
      ('nhung-nai-kho-cat-lat', 'nhung-nai-kho-cat-lat', 'Nhung nai khô cắt lát – Hộp 100 g', 'nhung-nai', 'Nhung Việt', 0, NULL, '/images/nv/nhung-nai-kho.jpg', '["/images/nv/nhung-nai-kho.jpg"]', NULL, 'Nhung nai khô cắt lát (dried deer velvet slices), hộp bảo quản 100 g.', 'Nhung nai khô cắt lát thuộc dòng sản phẩm thương hiệu Nhung Việt – Công ty Cổ phần Tam Nông. Thông tin chi tiết về thành phần và cách dùng đang được cập nhật; vui lòng gọi hotline 0938 133 830 hoặc gửi yêu cầu để được tư vấn.', 'Quy cách: Hộp bảo quản 100 g
Xuất xứ: Việt Nam
Sản xuất bởi: Công ty Cổ phần Tam Nông', 0, 1, 5, ${SEED_AT}),
      ('mat-ong-safari', 'mat-ong-safari', 'Mật ong cao cấp Safari – Lọ 250 g', 'mat-ong', 'Nhung Việt', 0, NULL, '/images/nv/mat-ong-safari.jpg', '["/images/nv/mat-ong-safari.jpg"]', NULL, 'Mật ong cao cấp Safari (Safari Premium Honey), lọ thủy tinh 250 g.', 'Mật ong cao cấp Safari thuộc dòng sản phẩm thương hiệu Nhung Việt – Công ty Cổ phần Tam Nông. Thông tin chi tiết về thành phần và cách dùng đang được cập nhật; vui lòng gọi hotline 0938 133 830 hoặc gửi yêu cầu để được tư vấn.', 'Quy cách: Lọ thủy tinh 250 g
Xuất xứ: Việt Nam
Sản xuất bởi: Công ty Cổ phần Tam Nông', 0, 1, 6, ${SEED_AT}),
      ('phan-hoa-mat-ong', 'phan-hoa-mat-ong', 'Phấn hoa – mật ong – Lọ 150 g', 'mat-ong', 'Nhung Việt', 0, NULL, '/images/nv/phan-hoa-mat-ong.jpg', '["/images/nv/phan-hoa-mat-ong.jpg"]', NULL, 'Phấn hoa – mật ong (Bee Pollen – honey), lọ thủy tinh 150 g.', 'Phấn hoa – mật ong thuộc dòng sản phẩm thương hiệu Nhung Việt – Công ty Cổ phần Tam Nông. Thông tin chi tiết về thành phần và cách dùng đang được cập nhật; vui lòng gọi hotline 0938 133 830 hoặc gửi yêu cầu để được tư vấn.', 'Quy cách: Lọ thủy tinh 150 g
Xuất xứ: Việt Nam
Sản xuất bởi: Công ty Cổ phần Tam Nông', 0, 1, 7, ${SEED_AT})
     ON CONFLICT (id) DO NOTHING`,
  },
  {
    // Giá MẪU để chạy thử giỏ hàng (chỉ điền sản phẩm còn giá 0 — không đè giá quản trị đã nhập) + phân hệ Đơn hàng.
    id: 102,
    sql: `UPDATE products SET price = v.price, price_old = v.old FROM (VALUES
        ('nhung-nai-mat-ong-hop-3-lo', 690000, 790000),
        ('nhung-nai-mat-ong-hop-6-lo', 1290000, 1490000),
        ('nhung-nai-mat-ong-hop-10-lo', 1990000, 2290000),
        ('nhung-nai-tuoi', 1200000, NULL),
        ('nhung-nai-kho-cat-lat', 1500000, NULL),
        ('mat-ong-safari', 250000, NULL),
        ('phan-hoa-mat-ong', 220000, NULL)
      ) AS v(id, price, old)
      WHERE products.id = v.id AND products.price = 0;
      UPDATE products SET stock = 100 WHERE stock = 0;
      ${newModuleSeedSql('don-hang')}`,
  },
  {
    // Banner trang chủ dạng slider + 2 thẻ: thêm 2 slide, đổi thẻ "Hợp tác phân phối" thành KOC & Cộng tác viên.
    // Chỉ đổi thẻ side-2 nếu vẫn còn nội dung gốc (không đè chỉnh sửa của quản trị).
    id: 103,
    sql: `INSERT INTO banners (id, placement, eyebrow, title, sub, image, cta1_label, cta1_href, cta2_label, cta2_href, tone, icon, sort_order, active, created_at, updated_at) VALUES
      ('hero-2', 'hero', 'Hộp quà Nhung Việt', 'Món quà sức khỏe trao người thân yêu',
       'Hộp 3, 6 và 10 lọ × 30 ml sang trọng — phù hợp biếu tặng dịp lễ, Tết và làm quà doanh nghiệp.',
       '/images/nv/cach-dung.jpg',
       'Chọn hộp quà', '/#combo', 'Quà tặng doanh nghiệp', '/yeu-cau-bao-gia?loai=qua-tang', 'red', NULL, 2, 1, 0, 0),
      ('hero-3', 'hero', 'Trang trại 200 ha tại Đắk Lắk', 'Từ đàn nai nuôi bán hoang dã trên cao nguyên',
       'Tam Nông chủ động nguồn nguyên liệu và kiểm soát 13 công đoạn từ trang trại đến thành phẩm.',
       '/images/nv/trang-trai-dong-co.jpg',
       'Về Tam Nông', '/gioi-thieu', 'Quy trình 13 bước', '/quy-trinh-san-xuat', 'green', NULL, 3, 1, 0, 0)
      ON CONFLICT (id) DO NOTHING;
      UPDATE banners SET title = 'KOC & Cộng tác viên', sub = 'Chia sẻ sản phẩm, nhận hoa hồng mỗi đơn hàng',
        cta1_label = 'Tham gia miễn phí', cta1_href = '/koc', tone = 'green', icon = 'trending-up'
      WHERE id = 'side-2' AND title = 'Hợp tác phân phối';
      UPDATE banners SET sub = 'Hộp quà 3, 6 và 10 lọ — báo giá theo số lượng', icon = 'gift'
      WHERE id = 'side-1' AND sub = 'Hộp quà 3, 6 và 10 lọ × 30 ml';`,
  },
  {
    // Gắn yêu cầu (đặc biệt đăng ký KOC) với tài khoản khách → khách xem trạng thái duyệt trong /tai-khoan.
    // Yêu cầu cũ: ghép theo email trùng với tài khoản.
    id: 104,
    sql: `ALTER TABLE leads ADD COLUMN IF NOT EXISTS user_id TEXT;
      CREATE INDEX IF NOT EXISTS idx_leads_user ON leads (user_id, type, created_at DESC);
      UPDATE leads SET user_id = u.id FROM app_users u
      WHERE leads.user_id IS NULL AND leads.email IS NOT NULL AND lower(leads.email) = lower(u.email);`,
  },
  {
    // Bài viết mẫu (chỉ dùng nội dung slide TAMNONG_Showcase_2026 + bao bì). Chỉ nạp khi chưa có bài nào; sửa/xoá ở /admin.
    id: 105,
    sql: `INSERT INTO posts (id, slug, title, excerpt, body, cover, cover_alt, category, tags, status, publish_at, author_name, created_at, updated_at)
      SELECT * FROM (VALUES
      ('nv-post-1','nhung-nai-mat-ong-dong-trung-ha-thao-thanh-phan-va-cach-dung','Nhung nai Mật ong Đông trùng hạ thảo: thành phần và cách dùng','Mỗi lọ 30 ml gồm mật ong 90%, nhung nai 5% và đông trùng hạ thảo 5%. Hướng dẫn liều dùng, đối tượng không nên dùng và cách bảo quản theo bao bì.','<p>Nhung nai Mật ong Đông trùng hạ thảo là sản phẩm chủ lực của thương hiệu Nhung Việt do Công ty Cổ phần Tam Nông phát triển. Bài viết tổng hợp thông tin in trên bao bì để anh/chị dùng sản phẩm đúng cách.</p>
<h2>Thành phần trong mỗi lọ</h2>
<ul><li><strong>Mật ong (90%)</strong>: thành phần nền tạo vị ngọt tự nhiên, giúp kết hợp các nguyên liệu, chất bảo quản tự nhiên tốt nhất.</li>
<li><strong>Nhung nai (5%)</strong>: nguyên liệu giàu protein, collagen, acid amin và một số khoáng chất.</li>
<li><strong>Đông trùng hạ thảo (5%)</strong>: chứa các hợp chất được quan tâm nghiên cứu như polysaccharide và adenosine.</li></ul>
<h2>Cách dùng và liều dùng</h2>
<p>Sử dụng trực tiếp hoặc pha với trà, nước ấm, cháo, soup…</p>
<ul><li>Người lớn: 0,5–1 lọ/ngày.</li><li>Trẻ em trên 5 tuổi: không quá 0,5 lọ/ngày.</li></ul>
<h2>Ai không nên dùng?</h2>
<p>Không dùng cho phụ nữ có thai hoặc đang cho con bú, người đang bị tiêu chảy, người huyết áp cao.</p>
<h2>Bảo quản và hạn dùng</h2>
<p>Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp. Hạn sử dụng 24 tháng kể từ ngày sản xuất (in trên nắp hũ và bao bì).</p>
<p><em>Sản phẩm này không phải là thuốc, không có tác dụng thay thế thuốc chữa bệnh.</em></p>','/images/nv/cach-dung.jpg','Nhung nai Mật ong Đông trùng hạ thảo: thành phần và cách dùng','kien-thuc','["nhung nai", "mật ong", "đông trùng hạ thảo", "cách dùng"]','published',EXTRACT(EPOCH FROM now())::bigint-172800,'Nhung Việt',EXTRACT(EPOCH FROM now())::bigint,EXTRACT(EPOCH FROM now())::bigint),
      ('nv-post-2','trang-trai-nai-200-ha-tai-dak-lak','Trang trại nai 200 ha tại cao nguyên Đắk Lắk','Tam Nông chủ động nền tảng nguyên liệu với trang trại 200 ha, nơi đàn nai được nuôi theo phương pháp bán hoang dã.','<p>Để chủ động nguồn nhung nai cho thương hiệu Nhung Việt, Công ty Cổ phần Tam Nông phát triển trang trại riêng tại vùng cao nguyên Đắk Lắk.</p>
<h2>Quy mô 200 ha</h2>
<p>Trang trại rộng lớn với quy mô 200 ha, có điều kiện thổ nhưỡng, khí hậu và phương pháp chăn nuôi phù hợp cho sự phát triển của đàn nai.</p>
<h2>Nuôi bán hoang dã</h2>
<p>Đàn nai được nuôi theo phương pháp bán hoang dã. Đây là mắt xích đầu tiên trong hành trình từ trang trại đến lọ thành phẩm.</p>
<h2>Chủ động nền tảng nguyên liệu</h2>
<p>Với phương châm “Chủ động nền tảng nguyên liệu – phát triển giá trị từ trang trại”, Tam Nông kiểm soát nguồn nhung trước khi đưa vào 13 công đoạn sản xuất.</p>','/images/nv/trang-trai-dong-co.jpg','Trang trại nai 200 ha tại cao nguyên Đắk Lắk','tin-nhung-viet','["trang trại", "Đắk Lắk", "nhung nai"]','published',EXTRACT(EPOCH FROM now())::bigint-518400,'Nhung Việt',EXTRACT(EPOCH FROM now())::bigint,EXTRACT(EPOCH FROM now())::bigint),
      ('nv-post-3','quy-trinh-13-cong-doan-san-xuat-nhung-viet','13 công đoạn làm nên một lọ Nhung Việt','Từ tuyển chọn nhung nai, chế biến, chiết rót mật ong đến thanh trùng, chiếu xạ và bảo ôn 15 ngày trước khi xuất xưởng.','<p>Mỗi lọ Nhung nai Mật ong Đông trùng hạ thảo đi qua 13 công đoạn, chia thành 4 giai đoạn.</p>
<h2>1. Nguyên liệu</h2><p>Nguyên liệu; lựa chọn, cắt lát.</p>
<h2>2. Chế biến &amp; chiết rót</h2><p>Chế biến sơ bộ bằng cơ học; chế biến bằng nhiệt; định lượng vào bao bì; chiết rót mật ong.</p>
<h2>3. Tiệt trùng &amp; bảo ôn</h2><p>Thanh trùng; chiếu xạ; làm nguội, hạ áp suất; bảo ôn 15 ngày.</p>
<h2>4. Hoàn thiện</h2><p>Đóng date; đóng gói; thành phẩm — hộp quà 3, 6 và 10 lọ.</p>','/images/nv/nhung-nai-tuoi.jpg','13 công đoạn làm nên một lọ Nhung Việt','kien-thuc','["quy trình", "sản xuất"]','published',EXTRACT(EPOCH FROM now())::bigint-864000,'Nhung Việt',EXTRACT(EPOCH FROM now())::bigint,EXTRACT(EPOCH FROM now())::bigint),
      ('nv-post-4','ho-so-chat-luong-nhung-nai-mat-ong','Hồ sơ chất lượng: HACCP CODEX 2023, kết quả thử nghiệm và bản tự công bố','Nhung nai Mật ong Đông trùng hạ thảo có đầy đủ giấy chứng nhận, kết quả thử nghiệm của VietLabs và bản tự công bố ngày 25/09/2026.','<p>Tam Nông công khai hồ sơ sản phẩm để khách hàng và đối tác tham khảo.</p>
<h2>Giấy chứng nhận</h2><p>Giấy chứng nhận đăng ký doanh nghiệp, đăng ký địa điểm kinh doanh xưởng sản xuất và chứng nhận HACCP CODEX 2023 của Công ty Cổ phần Tam Nông.</p>
<h2>Kết quả thử nghiệm</h2><p>Báo cáo kết quả thử nghiệm sản phẩm do phòng thí nghiệm VietLabs thực hiện.</p>
<h2>Bản tự công bố</h2><p>Bản tự công bố sản phẩm Nhung nai Mật ong Đông trùng hạ thảo — công bố ngày 25/09/2026.</p>
<p>Xem toàn bộ tài liệu tại trang <a href="/ho-so-san-pham">Hồ sơ sản phẩm</a>.</p>','/images/nv/ho-so-05.jpg','Hồ sơ chất lượng: HACCP CODEX 2023, kết quả thử nghiệm và bản tự công bố','tin-nhung-viet','["hồ sơ", "HACCP", "chất lượng"]','published',EXTRACT(EPOCH FROM now())::bigint-1209600,'Nhung Việt',EXTRACT(EPOCH FROM now())::bigint,EXTRACT(EPOCH FROM now())::bigint),
      ('nv-post-5','tam-nong-hien-dien-tai-he-thong-sieu-thi','Tam Nông hiện diện tại nhiều hệ thống siêu thị toàn quốc','Các mặt hàng thực phẩm của Tam Nông có mặt tại GO!/Big C, MM Mega Market, WinMart, Emart, AEON, Co.op Mart, Lotte Mart, Bách hóa Xanh, Kingfoodmart.','<p>Gần 20 năm hoạt động trong lĩnh vực cung ứng và phát triển sản vật địa phương, các mặt hàng thực phẩm mang hương vị Việt của Tam Nông hiện diện tại nhiều hệ thống siêu thị và kênh bán lẻ trên toàn quốc.</p>
<h2>Hệ thống bán lẻ</h2><p>GO! / Big C, MM Mega Market, WinMart, Emart, AEON, Co.op Mart, Lotte Mart, Bách hóa Xanh, Kingfoodmart.</p>
<h2>Khách hàng doanh nghiệp</h2><p>Ajinomoto, Samsung, Pizza 4P''s.</p>
<h2>Đồng hành cùng đối tác</h2><p>Tam Nông đang tìm kiếm các đối tác phân phối, khách hàng doanh nghiệp và đơn vị có nhu cầu quà tặng cao cấp. Liên hệ qua trang <a href="/lien-he">Liên hệ</a> hoặc đăng ký <a href="/koc">KOC &amp; Cộng tác viên</a>.</p>','/images/nv/banner-nhung-nai.jpg','Tam Nông hiện diện tại nhiều hệ thống siêu thị toàn quốc','tin-nhung-viet','["phân phối", "siêu thị", "đối tác"]','published',EXTRACT(EPOCH FROM now())::bigint-1728000,'Nhung Việt',EXTRACT(EPOCH FROM now())::bigint,EXTRACT(EPOCH FROM now())::bigint)
      ) AS v WHERE NOT EXISTS (SELECT 1 FROM posts);`,
  },
  {
    // Thanh toán chuyển khoản (VietQR + SePay) chuyển từ Việt Cam: phân hệ quyền 'thanh-toan' cho các vai trò hệ thống.
    // Bảng bank_accounts / bank_transactions và các cột pay_* của orders đã có từ migration trước.
    id: 106,
    sql: newModuleSeedSql('thanh-toan') || 'SELECT 1;',
  },
];

/** Nạp quyền mặc định của MỘT phân hệ mới cho các vai trò hệ thống đã có (không đụng vai trò tự tạo). */
function newModuleSeedSql(moduleKey) {
  const rows = STAFF_ROLES
    .map((role) => [role, permissionsFor(role)[moduleKey]])
    .filter(([, level]) => level === 'r' || level === 'w')
    .map(([role, level]) => `SELECT ${sqlText(role)}, ${sqlText(moduleKey)}, ${sqlText(level)}`);
  if (!rows.length) return '';
  return `INSERT INTO role_permissions (role_key, module_key, level)
      SELECT x.* FROM (${rows.join(' UNION ALL ')}) AS x(role_key, module_key, level)
      WHERE EXISTS (SELECT 1 FROM roles r WHERE r.key = x.role_key)
      ON CONFLICT DO NOTHING;`;
}

function sqlText(value) {
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function rbacSeedSql() {
  const roleRows = [...STAFF_ROLES, ...CUSTOMER_ROLES].map((key, index) => {
    const kind = STAFF_ROLES.includes(key) ? 'staff' : 'customer';
    return `(${sqlText(key)}, ${sqlText(ROLE_LABELS[key] || key)}, '${kind}', 1, ${index})`;
  });
  const permRows = [];
  for (const key of STAFF_ROLES) {
    const perms = permissionsFor(key);
    for (const module of MODULE_KEYS) {
      if (perms[module]) permRows.push(`(${sqlText(key)}, ${sqlText(module)}, '${perms[module]}')`);
    }
  }
  const allRoles = [...STAFF_ROLES, ...CUSTOMER_ROLES].map(sqlText).join(',');
  return `CREATE TABLE IF NOT EXISTS user_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
      audience TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      last_used_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      revoked_at INTEGER,
      revoked_reason TEXT,
      ip TEXT,
      user_agent TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON user_sessions(user_id, revoked_at);
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL REFERENCES user_sessions(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      used_at INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_refresh_session ON refresh_tokens(session_id);
    ALTER TABLE app_users ADD COLUMN IF NOT EXISTS failed_logins INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE app_users ADD COLUMN IF NOT EXISTS locked_until INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE app_users ADD COLUMN IF NOT EXISTS last_login_at INTEGER;
    CREATE TABLE IF NOT EXISTS roles (
      key TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('staff', 'customer')),
      description TEXT,
      is_system INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 100,
      created_at INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS role_permissions (
      role_key TEXT NOT NULL REFERENCES roles(key) ON DELETE CASCADE,
      module_key TEXT NOT NULL,
      level TEXT NOT NULL CHECK (level IN ('r', 'w')),
      PRIMARY KEY (role_key, module_key)
    );
    CREATE TABLE IF NOT EXISTS user_roles (
      user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
      role_key TEXT NOT NULL REFERENCES roles(key) ON DELETE RESTRICT,
      granted_by TEXT,
      granted_at INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, role_key)
    );
    CREATE INDEX IF NOT EXISTS idx_user_roles_role ON user_roles(role_key);
    INSERT INTO roles (key, label, kind, is_system, sort_order) VALUES ${roleRows.join(', ')}
      ON CONFLICT (key) DO NOTHING;
    INSERT INTO role_permissions (role_key, module_key, level) VALUES ${permRows.join(', ')}
      ON CONFLICT (role_key, module_key) DO NOTHING;
    INSERT INTO user_roles (user_id, role_key, granted_at)
      SELECT id, 'customer', created_at FROM app_users ON CONFLICT DO NOTHING;
    INSERT INTO user_roles (user_id, role_key, granted_at)
      SELECT id, role, created_at FROM app_users WHERE role IN (${allRoles}) ON CONFLICT DO NOTHING;
    INSERT INTO user_roles (user_id, role_key, granted_at)
      SELECT id, 'super_admin', created_at FROM app_users WHERE role = 'admin' ON CONFLICT DO NOTHING;
    UPDATE app_users SET role = 'super_admin' WHERE role = 'admin';`;
}

export async function migrate(env) {
  // Share ONE in-flight promise so concurrent cold-start requests (e.g. /api/home and
  // /api/products fired together by the first page load) wait for the schema instead of
  // racing ahead against tables that do not exist yet.
  if (!_migratePromise) {
    _migratePromise = runMigrations(env).catch((error) => {
      _migratePromise = null;
      throw error;
    });
  }
  return _migratePromise;
}

async function runMigrations(env) {
  await env.DB.exec(
    'CREATE TABLE IF NOT EXISTS _nx_migrations (version INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL)',
  );
  const { results } = await env.DB.prepare('SELECT version FROM _nx_migrations').all();
  const done = new Set((results || []).map((r) => Number(r.version)));
  let applied = false;

  const pending = [
    ...MIGRATIONS.map((sql, index) => ({ id: index + 1, sql })),
    ...EXTRA_MIGRATIONS,
  ];

  for (const migration of pending) {
    if (done.has(migration.id)) continue;
    try {
      await env.DB.exec(migration.sql);
    } catch (e) {
      const msg = String((e && e.message) || '');
      if (!/already exists|duplicate column name|UNIQUE constraint failed/i.test(msg)) throw e;
    }
    await env.DB.prepare('INSERT INTO _nx_migrations (version, applied_at) VALUES (?,?) ON CONFLICT (version) DO NOTHING')
      .bind(migration.id, Math.floor(Date.now() / 1000))
      .run();
    applied = true;
  }

  // Supabase mở mọi bảng trong schema public qua REST API (khoá publishable là công khai).
  // Bật Row Level Security không kèm policy = chặn toàn bộ truy cập qua REST; server vẫn đọc/ghi
  // bình thường vì kết nối bằng role chủ bảng (bỏ qua RLS). Chạy mỗi lần khởi động: chỉ một câu,
  // và tự bao cả bảng do migration mới tạo ra.
  await env.DB.exec(`DO $$
    DECLARE t record;
    BEGIN
      FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
      END LOOP;
    END $$`);

  // Có migration vừa chạy (vd. đổi tint danh mục) → bỏ cache đọc để UI không phục vụ bản cũ.
  if (applied) {
    try {
      await env.KV.delete('cache:home');
      await env.KV.delete('cache:categories');
    } catch (_) { /* cache là best-effort */ }
  }
}
