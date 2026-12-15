# Nhung Việt — website thương hiệu của Công ty CP Tam Nông

Website bán hàng cho dòng sản phẩm **Nhung nai Mật ong Đông trùng hạ thảo** (hộp 3, 6, 10 lọ × 30 ml).
Chạy trên **Vercel** (giao diện tĩnh + một Vercel Function cho `/api/*`) với **Supabase** (PostgreSQL + Storage).

| Phần | Công nghệ |
|---|---|
| Cửa hàng | React 18 + TypeScript + **Tailwind CSS v4** (`src/site/`, theme trong `src/site.css`), build bằng esbuild ra `dist/` |
| Nội dung tĩnh | `src/constants/nv-content.ts` (lấy từ slide TAMNONG_Showcase_2026 và bao bì) |
| Trang quản trị | `/admin` (`admin.html` + `src/admin/`, `src/features/admin/`) |
| API | `server.js` + `server/routes/*`, chạy trong Vercel Function `api/index.js` |
| Database | Supabase PostgreSQL — route viết kiểu D1 (`env.DB.prepare(...)`), `server/platform/pg-d1.js` dịch sang Postgres |
| Ảnh upload | Supabase Storage (bucket `media`), phục vụ qua `/api/media/<key>` |
| Schema | Migration tự chạy ở request `/api` đầu tiên (`server/lib/db.js`), kèm dữ liệu mẫu |

## Chức năng

- Trang chủ: banner slider + 2 thẻ (quà tặng doanh nghiệp, KOC), sản phẩm, combo hộp quà, thành phần, Tam Nông & trang trại, quy trình 13 công đoạn, hồ sơ sản phẩm, logo đối tác.
- Sản phẩm, danh mục, tìm kiếm (không cần gõ dấu), chi tiết sản phẩm.
- Giỏ hàng cho khách (không cần tài khoản), thanh toán COD / chuyển khoản, tra cứu đơn hàng.
- Form: yêu cầu báo giá, quà tặng doanh nghiệp, đăng ký KOC / cộng tác viên, liên hệ.
- Trang: Giới thiệu, Quy trình sản xuất, Hồ sơ sản phẩm, KOC & Cộng tác viên, Tin tức, Liên hệ, Chính sách bảo mật.
- Quản trị: Tổng quan, Đơn hàng, Yêu cầu khách hàng, Sản phẩm, Banner, Bài viết, Nhân viên, Phân quyền, Nhật ký, Sao lưu.

> Giá sản phẩm hiện là **giá mẫu**; ảnh trong `public/images/nv/` là ảnh tạm cắt từ slide — thay bằng file gốc cùng tên khi có.

## Chạy trên máy

Cần Node.js ≥ 20 và Docker Desktop.

```bash
npm install
npm run db:up                 # Postgres local trong Docker (cổng 54329)
cp .env.example .env.local    # rồi sửa APP_SESSION_SECRET
npm run dev                   # http://localhost:3333 (hoặc PORT trong .env.local)
npm run watch                 # (terminal khác) build lại giao diện khi sửa src/
```

Tạo tài khoản quản trị: `npm run admin -- email@cua-ban.vn`, rồi đăng nhập tại `/admin`.

## Supabase & Vercel

1. Supabase → Project Settings → Database → Connection string → **Transaction pooler** (cổng 6543).
   Chuỗi "Direct connection" (`db.<ref>.supabase.co`) chỉ có IPv6, Vercel không kết nối được.
2. Kiểm tra cấu hình (chạy migration + tạo bucket `media` nếu chưa có):
   `node --env-file=<file env> scripts/check-supabase.mjs`
3. Vercel → Settings → Environment Variables: `DATABASE_URL`, `APP_SESSION_SECRET`, `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET=media`.

Không commit file `.env*` (trừ `.env.example`) — đã có trong `.gitignore`.
