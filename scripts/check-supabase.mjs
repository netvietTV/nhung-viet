// Kiểm tra cấu hình Supabase trong .env.local:
//   npm run supabase:check
// 1. Kết nối Postgres (DATABASE_URL) và chạy migration (tạo bảng nếu còn trống)
// 2. Ghi / đọc / xoá thử một file nhỏ trong Supabase Storage (bucket SUPABASE_STORAGE_BUCKET)
// Không đụng tới dữ liệu nghiệp vụ.

import { getEnv } from '../server/platform/env.js';
import { migrate } from '../server/lib/db.js';

const ok = (msg) => console.log('  ✓ ' + msg);
const bad = (msg) => { console.log('  ✗ ' + msg); process.exitCode = 1; };

const url = process.env.DATABASE_URL || '';
let host = '';
try { host = new URL(url).host; } catch (_) {}
console.log('Database: ' + (host || '(chưa đặt DATABASE_URL)'));
if (!/supabase\.(co|com)/.test(host)) console.log('  (lưu ý: DATABASE_URL không trỏ tới Supabase — đang kiểm tra DB khác)');

let env;
try {
  env = getEnv();
} catch (error) {
  bad(error.message);
  process.exit(1);
}

// ---------- 1. Postgres ----------
try {
  const row = await env.DB.prepare('SELECT version() AS v, current_database() AS db').first();
  ok('kết nối được: ' + row.db + ' — ' + String(row.v).split(' ').slice(0, 2).join(' '));
  await migrate(env);
  const { n } = await env.DB.prepare('SELECT COUNT(*)::int AS n FROM _nx_migrations').first();
  const { t } = await env.DB.prepare(
    "SELECT COUNT(*)::int AS t FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'",
  ).first();
  ok('migration xong: ' + n + ' phiên bản, ' + t + ' bảng');
  const { c } = await env.DB.prepare('SELECT COUNT(*)::int AS c FROM categories').first();
  ok('danh mục: ' + c);
} catch (error) {
  bad('Postgres lỗi: ' + error.message);
  if (/ENOTFOUND|getaddrinfo/.test(error.message)) {
    console.log('    → Dùng chuỗi "Session pooler" hoặc "Transaction pooler" (host *.pooler.supabase.com).');
    console.log('      Chuỗi "Direct connection" (db.<ref>.supabase.co) chỉ có IPv6, nhiều mạng không vào được.');
  }
  if (/password authentication/.test(error.message)) console.log('    → Sai mật khẩu database (mật khẩu đặt lúc tạo project, không phải mật khẩu tài khoản).');
}

// ---------- 2. Storage ----------
const storage = env.SHARED_STORAGE;
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  bad('chưa đặt SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY → ảnh đang lưu ở ' + (process.env.LOCAL_STORAGE_DIR || '(không có)'));
} else {
  const key = 'healthcheck/' + Date.now() + '.txt';
  try {
    // Tạo bucket ảnh nếu project mới chưa có (riêng tư: ảnh được phục vụ qua /api/media/<key>).
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'media';
    const root = process.env.SUPABASE_URL.replace(/\/+$/, '') + '/storage/v1/';
    const found = await fetch(root + 'bucket/' + encodeURIComponent(bucket), { headers: storage.headers });
    if (!found.ok) {
      const made = await fetch(root + 'bucket', {
        method: 'POST',
        headers: { ...storage.headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: bucket, name: bucket, public: false }),
      });
      if (made.ok || made.status === 409) ok('đã tạo bucket "' + bucket + '"');
      else bad('không tạo được bucket "' + bucket + '": ' + made.status + ' ' + (await made.text()).slice(0, 160));
    }
    await storage.put(key, new TextEncoder().encode('ok'), { httpMetadata: { contentType: 'text/plain' } });
    const obj = await storage.get(key);
    const text = obj ? await new Response(obj.body).text() : null;
    if (text === 'ok') ok('Storage bucket "' + (process.env.SUPABASE_STORAGE_BUCKET || 'media') + '": ghi + đọc được');
    else bad('Storage: ghi được nhưng đọc lại không khớp');
    await fetch(storage.objectUrl(key), { method: 'DELETE', headers: storage.headers }).catch(() => {});
  } catch (error) {
    bad('Storage lỗi: ' + error.message);
    if (/Bucket not found|404/.test(error.message)) console.log('    → Tạo bucket tên "media" trong Supabase → Storage.');
  }
}

if (env._sql && typeof env._sql.end === 'function') await env._sql.end().catch(() => {});
