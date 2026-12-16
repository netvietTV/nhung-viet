// Đặt hàng KHÔNG cần tài khoản (khách vãng lai) — giỏ hàng lưu ở trình duyệt, gửi lên khi thanh toán.
//   GET  /api/shop/config                 phí ship, ngưỡng miễn phí, phương thức thanh toán
//   POST /api/orders                      tạo đơn { items:[{id, qty}], name, phone, email?, address, note?, payment }
//   GET  /api/orders/:code?phone=         xem đơn (phải khớp số điện thoại đặt hàng)
//
// Giá LUÔN lấy lại từ database (không tin giá trình duyệt gửi). Sản phẩm giá 0 ("Liên hệ báo giá") không đặt được.
// Dùng lại bảng orders / order_items có sẵn; user_id = id khách nếu đang đăng nhập, ngược lại 'guest'.

import { json, bad, cleanText, clampInt, checkRateLimit, clientIp } from '../lib/http.js';
import { notify } from '../lib/notify.js';
import { currentUser } from '../lib/auth.js';
import { paymentTarget, snapshotStatement, transferInfo } from '../lib/payments.js';

export const SHIPPING_FEE = 30000;
export const FREE_SHIP_FROM = 1000000;
export const PAYMENT_METHODS = {
  cod: 'Thanh toán khi nhận hàng (COD)',
  bank: 'Chuyển khoản ngân hàng',
};
export const ORDER_STATUSES = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao',
  done: 'Hoàn tất',
  cancelled: 'Đã hủy',
};

const PHONE_RE = /^(\+?84|0)\d{8,10}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const normPhone = (v) => cleanText(v, 20).replace(/[\s.()-]/g, '');

export function shippingFor(subtotal) {
  return subtotal >= FREE_SHIP_FROM || subtotal <= 0 ? 0 : SHIPPING_FEE;
}

function orderCode() {
  const d = new Date(Date.now() + 7 * 3600 * 1000);
  const ymd = String(d.getUTCFullYear()).slice(2) + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
  return 'NV' + ymd + rand;
}

export function mapOrder(row, items) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    phone: row.phone,
    email: row.email || '',
    address: row.address,
    note: row.note || '',
    subtotal: Number(row.subtotal),
    shippingFee: Number(row.shipping_fee),
    total: Number(row.total),
    payment: row.payment_method,
    paymentLabel: PAYMENT_METHODS[row.payment_method] || row.payment_method,
    paymentStatus: row.payment_status || 'unpaid',
    paidAt: row.paid_at === null || row.paid_at === undefined ? null : Number(row.paid_at),
    status: row.status,
    statusLabel: ORDER_STATUSES[row.status] || row.status,
    createdAt: Number(row.created_at),
    items: (items || []).map((i) => ({ productId: i.product_id, name: i.name, thumb: i.thumb || '', price: Number(i.price), qty: Number(i.qty) })),
  };
}

async function create(request, env) {
  let body;
  try { body = await request.json(); } catch (_) { return bad('Dữ liệu không hợp lệ'); }

  const name = cleanText(body.name, 120);
  const phone = normPhone(body.phone);
  const email = cleanText(body.email, 160);
  const address = cleanText(body.address, 400);
  const note = cleanText(body.note, 1000);
  const payment = PAYMENT_METHODS[body.payment] ? body.payment : 'cod';
  if (name.length < 2) return bad('Vui lòng nhập họ tên người nhận');
  if (!PHONE_RE.test(phone)) return bad('Số điện thoại chưa đúng (VD: 0938 133 830)');
  if (email && !EMAIL_RE.test(email)) return bad('Email chưa đúng định dạng');
  if (address.length < 10) return bad('Vui lòng nhập địa chỉ nhận hàng đầy đủ (số nhà, đường, phường/xã, tỉnh/thành)');

  // Gộp dòng trùng sản phẩm, tối đa 30 dòng, mỗi dòng 1–99.
  const wanted = new Map();
  for (const line of Array.isArray(body.items) ? body.items.slice(0, 30) : []) {
    const id = cleanText(line && line.id, 80);
    const qty = clampInt(line && line.qty, 1, 99, 0);
    if (id && qty) wanted.set(id, Math.min(99, (wanted.get(id) || 0) + qty));
  }
  if (!wanted.size) return bad('Giỏ hàng đang trống');

  if (!(await checkRateLimit(request, 'order:' + clientIp(request), 6, 600))) {
    return bad('Bạn đặt hơi nhiều đơn, vui lòng thử lại sau ít phút hoặc gọi hotline', 429);
  }

  const ids = [...wanted.keys()];
  const { results } = await env.DB.prepare(
    `SELECT id, name, thumb, price, stock, active FROM products WHERE id IN (${ids.map(() => '?').join(',')})`,
  ).bind(...ids).all();
  const byId = new Map((results || []).map((r) => [r.id, r]));
  const lines = [];
  for (const [id, qty] of wanted) {
    const p = byId.get(id);
    if (!p || Number(p.active) !== 1) return bad('Có sản phẩm trong giỏ đã ngừng bán, vui lòng tải lại giỏ hàng', 409);
    if (!(Number(p.price) > 0)) return bad('"' + p.name + '" chưa có giá bán — vui lòng gửi yêu cầu báo giá', 409);
    if (Number(p.stock) < qty) return bad('"' + p.name + '" chỉ còn ' + Number(p.stock) + ' sản phẩm', 409);
    lines.push({ id, name: p.name, thumb: p.thumb, price: Number(p.price), qty });
  }

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const shippingFee = shippingFor(subtotal);
  const total = subtotal + shippingFee;
  const orderId = crypto.randomUUID();
  const now = Math.floor(Date.now() / 1000);
  let code = orderCode();

  // Khách đã đăng nhập (token cửa hàng): đơn hiện trong "Tài khoản → Đơn hàng của tôi".
  const member = await currentUser(request, env, ['shop']);
  const statements = [
    env.DB.prepare(
      `INSERT INTO orders (id, code, user_id, name, phone, email, address, note, subtotal, shipping_fee, discount, total, payment_method, status, order_type, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,0,?,?,'pending','retail',?)`,
    ).bind(orderId, code, member ? member.id : 'guest', name, phone, email || null, address, note || null, subtotal, shippingFee, total, payment, now),
    ...lines.map((l) => env.DB.prepare('INSERT INTO order_items (id, order_id, product_id, name, thumb, price, qty) VALUES (?,?,?,?,?,?,?)')
      .bind(crypto.randomUUID(), orderId, l.id, l.name, l.thumb || null, l.price, l.qty)),
    // Trừ tồn có điều kiện: hai khách mua cùng lúc không làm tồn âm (lô bị huỷ nếu không đủ).
    ...lines.map((l) => env.DB.prepare('UPDATE products SET stock = stock - ?, sold = sold + ? WHERE id = ? AND stock >= ?').bind(l.qty, l.qty, l.id, l.qty)),
  ];
  // Chuyển khoản: chụp tài khoản nhận tiền hiện hành vào đơn (Admin đổi tài khoản sau đó không ảnh hưởng đơn cũ).
  if (payment === 'bank') {
    const target = await paymentTarget(env);
    if (target) statements.push(snapshotStatement(env, orderId, target));
  }
  try {
    await env.DB.batch(statements);
  } catch (error) {
    console.error('[shop] tạo đơn lỗi: ' + String((error && error.message) || error));
    return bad('Không tạo được đơn hàng, vui lòng thử lại hoặc gọi hotline', 500);
  }

  await notify(env, {
    type: 'order.new', module: 'don-hang', ref: orderId, link: '/admin/don-hang',
    title: 'Đơn mới ' + code + ' · ' + total.toLocaleString('vi-VN') + '₫',
    body: name + ' · ' + phone + ' · ' + lines.map((l) => l.name + ' × ' + l.qty).join(', '),
  }).catch(() => {});

  return json({ ok: true, code, phone });
}

async function show(env, code, url) {
  const phone = normPhone(url.searchParams.get('phone'));
  if (!phone) return bad('Vui lòng nhập số điện thoại đặt hàng', 400);
  const row = await env.DB.prepare('SELECT * FROM orders WHERE code = ?').bind(cleanText(code, 30).toUpperCase()).first();
  // Cùng một thông báo cho "không có mã" và "sai số điện thoại" — không để lộ mã nào tồn tại.
  if (!row || row.phone !== phone) return bad('Không tìm thấy đơn hàng với mã và số điện thoại này', 404);
  const [{ results }, bankTransfer] = await Promise.all([
    env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?').bind(row.id).all(),
    transferInfo(env, row).catch(() => null),
  ]);
  return json({ order: { ...mapOrder(row, results), bankTransfer } }, 200, { 'Cache-Control': 'private, no-store' });
}

export async function handle(request, env, segments, url) {
  if (segments[0] === 'shop' && segments[1] === 'config' && request.method === 'GET') {
    // bankQr: đã có tài khoản nhận tiền → khách được quét VietQR ngay sau khi đặt.
    const target = await paymentTarget(env).catch(() => null);
    return json({ shippingFee: SHIPPING_FEE, freeShipFrom: FREE_SHIP_FROM, payments: PAYMENT_METHODS, bankQr: Boolean(target) });
  }
  if (segments[0] !== 'orders') return null;
  if (!segments[1] && request.method === 'POST') return create(request, env);
  if (segments[1] && !segments[2] && request.method === 'GET') return show(env, segments[1], url);
  return null;
}
