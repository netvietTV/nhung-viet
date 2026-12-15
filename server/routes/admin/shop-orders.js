// Admin — đơn hàng khách đặt trên website. Phân hệ "don-hang".
//   GET   /admin/orders?status=&q=&page=   danh sách + đếm theo trạng thái
//   GET   /admin/orders/:id                chi tiết (kèm dòng hàng)
//   PATCH /admin/orders/:id                { status?, paymentStatus?, note? }
// Huỷ đơn → hoàn lại tồn kho (chỉ một lần, khi chuyển từ trạng thái khác sang "cancelled").

import { json, bad, cleanText } from '../../lib/http.js';
import { paging, searchTerm } from '../../lib/admin.js';
import { ORDER_STATUSES, PAYMENT_METHODS, mapOrder } from '../shop.js';

const PAYMENT_STATUSES = { unpaid: 'Chưa thanh toán', paid: 'Đã thanh toán' };

async function list(env, url) {
  const { page, pageSize, offset } = paging(url, 20);
  const status = cleanText(url.searchParams.get('status'), 20);
  const q = searchTerm(url);
  const where = ["user_id = 'guest'"];
  const binds = [];
  if (status && ORDER_STATUSES[status]) { where.push('status = ?'); binds.push(status); }
  if (q) {
    where.push('(code ILIKE ? OR name ILIKE ? OR phone LIKE ?)');
    binds.push('%' + q + '%', '%' + q + '%', '%' + q.replace(/\s/g, '') + '%');
  }
  const whereSql = 'WHERE ' + where.join(' AND ');
  const [rows, total, counts] = await Promise.all([
    env.DB.prepare(`SELECT * FROM orders ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(...binds, pageSize, offset).all(),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM orders ${whereSql}`).bind(...binds).first(),
    env.DB.prepare("SELECT status, COUNT(*) AS n FROM orders WHERE user_id = 'guest' GROUP BY status").all(),
  ]);
  const orderRows = rows.results || [];
  const items = orderRows.length
    ? (await env.DB.prepare(`SELECT * FROM order_items WHERE order_id IN (${orderRows.map(() => '?').join(',')})`).bind(...orderRows.map((r) => r.id)).all()).results || []
    : [];
  const byStatus = {};
  for (const r of counts.results || []) byStatus[r.status] = Number(r.n) || 0;
  const n = Number((total && total.n) || 0);
  return json({
    orders: orderRows.map((r) => mapOrder(r, items.filter((i) => i.order_id === r.id))),
    total: n,
    hasMore: offset + orderRows.length < n,
    page,
    counts: byStatus,
    statuses: ORDER_STATUSES,
    payments: PAYMENT_METHODS,
    paymentStatuses: PAYMENT_STATUSES,
  });
}

async function detail(env, id) {
  const row = await env.DB.prepare("SELECT * FROM orders WHERE id = ? AND user_id = 'guest'").bind(id).first();
  if (!row) return bad('Không tìm thấy đơn hàng', 404);
  const { results } = await env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?').bind(id).all();
  return json({ order: mapOrder(row, results) });
}

async function update(request, env, id) {
  let body;
  try { body = await request.json(); } catch (_) { return bad('Dữ liệu không hợp lệ'); }
  const row = await env.DB.prepare("SELECT * FROM orders WHERE id = ? AND user_id = 'guest'").bind(id).first();
  if (!row) return bad('Không tìm thấy đơn hàng', 404);

  const status = body.status !== undefined ? cleanText(body.status, 20) : row.status;
  if (!ORDER_STATUSES[status]) return bad('Trạng thái không hợp lệ');
  const paymentStatus = body.paymentStatus !== undefined ? cleanText(body.paymentStatus, 20) : row.payment_status;
  if (!PAYMENT_STATUSES[paymentStatus]) return bad('Trạng thái thanh toán không hợp lệ');
  if (row.status === 'cancelled' && status !== 'cancelled') return bad('Đơn đã huỷ không mở lại được — hãy tạo đơn mới');
  const note = body.note !== undefined ? cleanText(body.note, 1000) : row.note;
  const now = Math.floor(Date.now() / 1000);

  const statements = [
    env.DB.prepare('UPDATE orders SET status = ?, payment_status = ?, paid_at = ?, note = ? WHERE id = ?')
      .bind(status, paymentStatus, paymentStatus === 'paid' ? row.paid_at || now : null, note || null, id),
  ];
  if (status === 'cancelled' && row.status !== 'cancelled') {
    const { results } = await env.DB.prepare('SELECT product_id, qty FROM order_items WHERE order_id = ?').bind(id).all();
    for (const item of results || []) {
      if (item.product_id) statements.push(env.DB.prepare('UPDATE products SET stock = stock + ?, sold = GREATEST(sold - ?, 0) WHERE id = ?').bind(item.qty, item.qty, item.product_id));
    }
  }
  await env.DB.batch(statements);
  return detail(env, id);
}

export async function handle(request, env, segments, url) {
  if (segments[0] !== 'orders') return null;
  if (!segments[1] && request.method === 'GET') return list(env, url);
  if (segments[1] && !segments[2] && request.method === 'GET') return detail(env, segments[1]);
  if (segments[1] && !segments[2] && request.method === 'PATCH') return update(request, env, segments[1]);
  return null;
}
