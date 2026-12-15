// Tài khoản khách hàng (đăng nhập bằng JWT — xem server/lib/auth.js):
//   GET  /api/account/profile    hồ sơ + tóm tắt mua hàng
//   PUT  /api/account/profile    sửa họ tên, số điện thoại (email là định danh đăng nhập, không đổi ở đây)
//   POST /api/account/password   đổi mật khẩu (giữ phiên hiện tại, đăng xuất mọi thiết bị khác)
//   GET  /api/account/orders     đơn hàng đã đặt khi đăng nhập
//   GET  /api/account/koc        trạng thái đăng ký KOC / cộng tác viên

import { json, bad, cleanText, checkRateLimit } from '../lib/http.js';
import { requireUser, hashPassword, verifyPassword, passwordProblem, revokeUserSessions } from '../lib/auth.js';
import { mapOrder } from './shop.js';
import { KOC_STATUSES } from './leads.js';

const nowSec = () => Math.floor(Date.now() / 1000);
const PHONE_RE = /^(\+?84|0)\d{8,10}$/;
const NO_STORE = { 'Cache-Control': 'no-store' };

async function readJson(request) {
  try {
    return await request.json();
  } catch (_) {
    return null;
  }
}

async function getProfile(env, user) {
  const [row, stats] = await Promise.all([
    env.DB.prepare('SELECT id, email, name, phone, created_at FROM app_users WHERE id = ?').bind(user.id).first(),
    env.DB.prepare(
      `SELECT COUNT(*) AS orders,
              COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total ELSE 0 END), 0) AS spend,
              MAX(created_at) AS last_order
       FROM orders WHERE user_id = ?`,
    ).bind(user.id).first(),
  ]);
  return json(
    {
      profile: { id: row.id, email: row.email, name: row.name || '', phone: row.phone || '', createdAt: Number(row.created_at) || 0 },
      stats: {
        orders: Number((stats && stats.orders) || 0),
        spend: Number((stats && stats.spend) || 0),
        lastOrder: Number((stats && stats.last_order) || 0) || null,
      },
    },
    200,
    NO_STORE,
  );
}

async function updateProfile(request, env, user) {
  const body = await readJson(request);
  if (!body) return bad('Dữ liệu không hợp lệ');
  const name = cleanText(body.name, 60);
  const phone = cleanText(body.phone, 20).replace(/[\s.()-]/g, '');
  if (!name) return bad('Vui lòng nhập họ tên');
  if (phone && !PHONE_RE.test(phone)) return bad('Số điện thoại chưa đúng (VD: 0938 133 830)');
  await env.DB.prepare('UPDATE app_users SET name = ?, phone = ?, updated_at = ? WHERE id = ?')
    .bind(name, phone || null, nowSec(), user.id).run();
  return getProfile(env, user);
}

async function changePassword(request, env, user) {
  if (!(await checkRateLimit(request, 'pw-change:' + user.id, 5, 900))) {
    return bad('Bạn thao tác quá nhiều lần, vui lòng thử lại sau ít phút', 429);
  }
  const body = await readJson(request);
  if (!body) return bad('Dữ liệu không hợp lệ');
  const current = String(body.currentPassword || '');
  const next = String(body.newPassword || '');
  const row = await env.DB.prepare('SELECT password_hash, salt FROM app_users WHERE id = ?').bind(user.id).first();
  if (!row || !(await verifyPassword(current, row.salt, row.password_hash))) return bad('Mật khẩu hiện tại không đúng', 400);
  const problem = passwordProblem(next);
  if (problem) return bad(problem);
  if (next === current) return bad('Mật khẩu mới phải khác mật khẩu hiện tại');
  const { hash, salt } = await hashPassword(next);
  await env.DB.prepare('UPDATE app_users SET password_hash = ?, salt = ?, updated_at = ? WHERE id = ?')
    .bind(hash, salt, nowSec(), user.id).run();
  const revoked = await revokeUserSessions(env, user.id, 'password_changed', user.session_id);
  return json({ ok: true, revokedSessions: revoked });
}

async function listOrders(env, user) {
  const { results: rows } = await env.DB.prepare(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
  ).bind(user.id).all();
  if (!rows || !rows.length) return json({ orders: [] }, 200, NO_STORE);
  const ids = rows.map((r) => r.id);
  const { results: items } = await env.DB.prepare(
    'SELECT * FROM order_items WHERE order_id IN (' + ids.map(() => '?').join(',') + ')',
  ).bind(...ids).all();
  const byOrder = {};
  for (const it of items || []) (byOrder[it.order_id] = byOrder[it.order_id] || []).push(it);
  return json({ orders: rows.map((r) => mapOrder(r, byOrder[r.id] || [])) }, 200, NO_STORE);
}

/** Đăng ký KOC mới nhất của khách (theo tài khoản, hoặc email trùng nếu gửi lúc chưa đăng nhập). */
async function kocStatus(env, user) {
  const row = await env.DB.prepare(
    `SELECT id, status, company, area, created_at, updated_at FROM leads
     WHERE type = 'koc' AND (user_id = ? OR (user_id IS NULL AND lower(email) = lower(?)))
     ORDER BY created_at DESC LIMIT 1`,
  ).bind(user.id, user.email).first();
  if (!row) return json({ koc: null }, 200, NO_STORE);
  return json({
    koc: {
      status: row.status,
      statusLabel: KOC_STATUSES[row.status] || row.status,
      channel: row.company || '',
      followers: row.area || '',
      createdAt: Number(row.created_at) || 0,
      updatedAt: Number(row.updated_at) || 0,
    },
  }, 200, NO_STORE);
}

export async function handle(request, env, segments) {
  if (segments[0] !== 'account') return null;
  const { user, response } = await requireUser(request, env);
  if (response) return response;
  const method = request.method;
  const [, section, extra] = segments;
  if (extra) return null;
  if (section === 'profile' && method === 'GET') return getProfile(env, user);
  if (section === 'profile' && method === 'PUT') return updateProfile(request, env, user);
  if (section === 'password' && method === 'POST') return changePassword(request, env, user);
  if (section === 'orders' && method === 'GET') return listOrders(env, user);
  if (section === 'koc' && method === 'GET') return kocStatus(env, user);
  return null;
}
