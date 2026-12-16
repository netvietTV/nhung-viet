import { migrate } from './server/lib/db.js';
import { handle as authRoutes } from './server/routes/auth.js';
import { handle as catalogRoutes } from './server/routes/catalog.js';
import { handle as adminRoutes } from './server/routes/admin.js';
import { handle as mediaRoutes } from './server/routes/media.js';
import { handle as postRoutes } from './server/routes/posts.js';
import { handle as leadRoutes } from './server/routes/leads.js';
import { handle as shopRoutes } from './server/routes/shop.js';
import { handle as accountRoutes } from './server/routes/account.js';
import { handle as webhookRoutes } from './server/routes/webhooks.js';
import { handleSeo, isSeoPath } from './server/seo.js';

// Site Nhung Việt: giới thiệu + danh mục sản phẩm, khách gửi yêu cầu (báo giá / đại lý / liên hệ) qua /api/leads.
// Không có giỏ hàng, đơn hàng, tài khoản khách. /api/auth chỉ phục vụ đăng nhập khu quản trị.
const ROUTES = [webhookRoutes, authRoutes, accountRoutes, catalogRoutes, postRoutes, leadRoutes, shopRoutes, mediaRoutes, adminRoutes];

function notFound() {
  return new Response(JSON.stringify({ error: 'Không tìm thấy API' }), {
    status: 404,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export async function handle(request, env) {
  const url = new URL(request.url);

  // Trang dựng sẵn cho Google (robots.txt, sitemap.xml, tin tức, sản phẩm, danh mục) — xem server/seo.js.
  // Database lỗi thì handleSeo vẫn trả trang gốc: SEO không bao giờ được làm hỏng trang bán hàng.
  if ((request.method === 'GET' || request.method === 'HEAD') && isSeoPath(url.pathname)) {
    try {
      await migrate(env);
    } catch (error) {
      console.error('[seo] migrate thất bại: ' + String((error && error.message) || error));
    }
    try {
      return await handleSeo(request, env, url);
    } catch (error) {
      console.error('[seo] ' + url.pathname + ': ' + String((error && error.message) || error));
      return new Response('Dịch vụ tạm gián đoạn, vui lòng tải lại trang.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '30' } });
    }
  }

  try {
    await migrate(env);
  } catch (error) {
    // Không kết nối/khởi tạo được database: ném tiếp để api/index.js trả mã lỗi.
    console.error('[api] migrate thất bại: ' + String((error && error.message) || error));
    throw error;
  }

  // Platform scheduler gọi route này ~mỗi phút. Hiện chưa có việc định kỳ nào.
  if (url.pathname === '/api/__cron') return Response.json({ notify: [], email: [] });

  if (!url.pathname.startsWith('/api/') && url.pathname !== '/api') return notFound();

  const segments = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);

  try {
    for (const route of ROUTES) {
      const response = await route(request, env, segments, url);
      if (response) return response;
    }
    return notFound();
  } catch (error) {
    console.error('[api] ' + url.pathname + ' failed: ' + String((error && error.message) || error));
    return new Response(JSON.stringify({ error: 'Đã có lỗi xảy ra, vui lòng thử lại' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
}
