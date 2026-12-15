// Admin — yêu cầu từ khách (báo giá, quà tặng doanh nghiệp, đăng ký đại lý, liên hệ). Phân hệ "yeu-cau".
//   GET    /admin/leads?status=&type=&q=&page=   danh sách + đếm theo trạng thái
//   PATCH  /admin/leads/:id                       { status?, note? } — cập nhật xử lý
//   DELETE /admin/leads/:id                       xoá (spam)

import { json, bad, cleanText } from '../../lib/http.js';
import { nowSeconds, paging, searchTerm } from '../../lib/admin.js';
import { LEAD_TYPES, KOC_STATUSES } from '../leads.js';

export const LEAD_STATUSES = {
  new: 'Mới',
  contacted: 'Đã liên hệ',
  quoted: 'Đã báo giá',
  done: 'Hoàn tất',
  closed: 'Không tiếp tục',
};

function mapLead(row) {
  return {
    id: row.id,
    type: row.type,
    typeLabel: LEAD_TYPES[row.type] || row.type,
    name: row.name,
    phone: row.phone,
    email: row.email || '',
    company: row.company || '',
    area: row.area || '',
    productId: row.product_id || '',
    productName: row.product_name || '',
    quantity: row.quantity ? Number(row.quantity) : null,
    message: row.message || '',
    status: row.status,
    note: row.note || '',
    source: row.source || '',
    handledBy: row.handled_by || '',
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
  };
}

async function list(env, url) {
  const { page, pageSize, offset } = paging(url, 20);
  const status = cleanText(url.searchParams.get('status'), 20);
  const type = cleanText(url.searchParams.get('type'), 20);
  const q = searchTerm(url);
  const where = [];
  const binds = [];
  if (status && LEAD_STATUSES[status]) { where.push('status = ?'); binds.push(status); }
  if (type && LEAD_TYPES[type]) { where.push('type = ?'); binds.push(type); }
  if (q) {
    where.push('(name ILIKE ? OR phone LIKE ? OR company ILIKE ? OR email ILIKE ?)');
    binds.push('%' + q + '%', '%' + q.replace(/\s/g, '') + '%', '%' + q + '%', '%' + q + '%');
  }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const [rows, total, counts] = await Promise.all([
    env.DB.prepare(`SELECT * FROM leads ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(...binds, pageSize, offset).all(),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM leads ${whereSql}`).bind(...binds).first(),
    env.DB.prepare('SELECT status, COUNT(*) AS n FROM leads GROUP BY status').all(),
  ]);
  const byStatus = {};
  for (const r of counts.results || []) byStatus[r.status] = Number(r.n) || 0;
  return json({
    leads: (rows.results || []).map(mapLead),
    total: Number((total && total.n) || 0),
    hasMore: offset + (rows.results || []).length < Number((total && total.n) || 0),
    page,
    pageSize,
    counts: byStatus,
    statuses: LEAD_STATUSES,
    kocStatuses: { new: KOC_STATUSES.new, contacted: KOC_STATUSES.contacted, done: KOC_STATUSES.done, closed: KOC_STATUSES.closed },
    types: LEAD_TYPES,
  });
}

async function update(request, env, id, guard) {
  let body;
  try { body = await request.json(); } catch (_) { return bad('Dữ liệu không hợp lệ'); }
  const existing = await env.DB.prepare('SELECT * FROM leads WHERE id = ?').bind(id).first();
  if (!existing) return bad('Không tìm thấy yêu cầu', 404);
  const status = body.status !== undefined ? cleanText(body.status, 20) : existing.status;
  if (!LEAD_STATUSES[status]) return bad('Trạng thái không hợp lệ');
  const note = body.note !== undefined ? cleanText(body.note, 2000) : existing.note;
  const who = (guard && guard.user && (guard.user.name || guard.user.email)) || existing.handled_by || null;
  await env.DB.prepare('UPDATE leads SET status = ?, note = ?, handled_by = ?, updated_at = ? WHERE id = ?')
    .bind(status, note || null, who, nowSeconds(), id).run();
  // Duyệt / huỷ duyệt KOC → đánh dấu tài khoản là cộng tác viên (nếu đăng ký gắn với tài khoản).
  if (existing.type === 'koc' && existing.user_id && status !== existing.status) {
    await env.DB.prepare('UPDATE app_users SET is_affiliate = ? WHERE id = ?').bind(status === 'done' ? 1 : 0, existing.user_id).run();
  }
  const row = await env.DB.prepare('SELECT * FROM leads WHERE id = ?').bind(id).first();
  return json({ lead: mapLead(row) });
}

async function remove(env, id) {
  const result = await env.DB.prepare('DELETE FROM leads WHERE id = ?').bind(id).run();
  if (!result.meta || !result.meta.changes) return bad('Không tìm thấy yêu cầu', 404);
  return json({ ok: true });
}

export async function handle(request, env, segments, url, guard) {
  if (segments[0] !== 'leads') return null;
  if (!segments[1] && request.method === 'GET') return list(env, url);
  if (segments[1] && !segments[2] && request.method === 'PATCH') return update(request, env, segments[1], guard);
  if (segments[1] && !segments[2] && request.method === 'DELETE') return remove(env, segments[1]);
  return null;
}
