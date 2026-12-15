// Admin — Tổng quan (phân hệ "dashboard"): số yêu cầu khách gửi theo trạng thái / loại, 7 ngày gần nhất,
// số sản phẩm, bài viết, và 8 yêu cầu mới nhất.
//   GET /admin/overview

import { json } from '../../lib/http.js';
import { nowSeconds } from '../../lib/admin.js';
import { LEAD_TYPES } from '../leads.js';
import { LEAD_STATUSES } from './leads.js';

async function overview(env) {
  const weekAgo = nowSeconds() - 7 * 86400;
  const [byStatus, byType, week, products, posts, recent, ord] = await Promise.all([
    env.DB.prepare('SELECT status, COUNT(*) AS n FROM leads GROUP BY status').all(),
    env.DB.prepare('SELECT type, COUNT(*) AS n FROM leads GROUP BY type').all(),
    env.DB.prepare('SELECT COUNT(*) AS n FROM leads WHERE created_at >= ?').bind(weekAgo).first(),
    env.DB.prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN active = 1 THEN 1 ELSE 0 END) AS active FROM products').first(),
    env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published FROM posts").first(),
    env.DB.prepare('SELECT id, type, name, phone, company, product_name, quantity, status, created_at FROM leads ORDER BY created_at DESC LIMIT 8').all(),
    env.DB.prepare(`SELECT COUNT(*) FILTER (WHERE status = 'pending') AS pending,
        COUNT(*) FILTER (WHERE created_at >= ?) AS week,
        COALESCE(SUM(total) FILTER (WHERE created_at >= ? AND status <> 'cancelled'), 0) AS revenue
      FROM orders WHERE user_id = 'guest'`).bind(weekAgo, weekAgo).first(),
  ]);
  const toMap = (res, key) => Object.fromEntries((res.results || []).map((r) => [r[key], Number(r.n) || 0]));
  return json({
    leads: {
      byStatus: toMap(byStatus, 'status'),
      byType: toMap(byType, 'type'),
      lastWeek: Number((week && week.n) || 0),
      recent: (recent.results || []).map((r) => ({
        id: r.id, type: r.type, typeLabel: LEAD_TYPES[r.type] || r.type, name: r.name, phone: r.phone,
        company: r.company || '', productName: r.product_name || '', quantity: r.quantity ? Number(r.quantity) : null,
        status: r.status, createdAt: Number(r.created_at),
      })),
    },
    orders: { pending: Number((ord && ord.pending) || 0), lastWeek: Number((ord && ord.week) || 0), revenueWeek: Number((ord && ord.revenue) || 0) },
    products: { total: Number((products && products.total) || 0), active: Number((products && products.active) || 0) },
    posts: { total: Number((posts && posts.total) || 0), published: Number((posts && posts.published) || 0) },
    statuses: LEAD_STATUSES,
    types: LEAD_TYPES,
  });
}

export async function handle(request, env, segments) {
  if (segments[0] === 'overview' && !segments[1] && request.method === 'GET') return overview(env);
  return null;
}
