// Yêu cầu từ khách (KHÔNG cần tài khoản): báo giá, quà tặng doanh nghiệp, đăng ký KOC / cộng tác viên, liên hệ.
// POST /api/leads — lưu vào bảng `leads`, báo cho khu quản trị (phân hệ "yeu-cau"). Nhân viên xử lý ở /admin/yeu-cau.
//
// Chống spam: giới hạn 5 lần / 10 phút mỗi IP + ô "website" ẩn (bot điền vào thì bỏ qua, vẫn trả ok).

import { json, bad, cleanText, clampInt, checkRateLimit, clientIp } from '../lib/http.js';
import { notify } from '../lib/notify.js';
import { currentUser } from '../lib/auth.js';

/** Nhãn trạng thái riêng cho đăng ký KOC (cùng mã trạng thái với các yêu cầu khác). */
export const KOC_STATUSES = {
  new: 'Chờ duyệt',
  contacted: 'Đang xem xét',
  quoted: 'Đang xem xét',
  done: 'Đã duyệt',
  closed: 'Từ chối',
};

export const LEAD_TYPES = {
  'bao-gia': 'Yêu cầu báo giá',
  'qua-tang': 'Quà tặng doanh nghiệp',
  koc: 'Đăng ký KOC / Cộng tác viên',
  // Loại cũ (trước khi chuyển sang KOC) — giữ nhãn để hiển thị yêu cầu đã có.
  'dai-ly': 'Đăng ký đại lý / nhà phân phối',
  'lien-he': 'Liên hệ, tư vấn',
};

const PHONE_RE = /^(\+?84|0)\d{8,10}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function submit(request, env) {
  let body;
  try { body = await request.json(); } catch (_) { return bad('Dữ liệu không hợp lệ'); }
  if (!body || typeof body !== 'object') return bad('Dữ liệu không hợp lệ');

  // Bẫy bot: ô ẩn mà người thật không nhìn thấy.
  if (cleanText(body.website, 200)) return json({ ok: true });

  const type = LEAD_TYPES[body.type] ? body.type : 'lien-he';
  const name = cleanText(body.name, 120);
  const phone = cleanText(body.phone, 20).replace(/[\s.()-]/g, '');
  const email = cleanText(body.email, 160);
  const company = cleanText(body.company, 160);
  const area = cleanText(body.area, 120);
  const productId = cleanText(body.productId, 80);
  const quantity = clampInt(body.quantity, 0, 1000000, 0);
  const message = cleanText(body.message, 2000);

  if (name.length < 2) return bad('Vui lòng nhập họ tên');
  if (!PHONE_RE.test(phone)) return bad('Số điện thoại chưa đúng (VD: 0938 133 830)');
  if (email && !EMAIL_RE.test(email)) return bad('Email chưa đúng định dạng');
  if (type === 'lien-he' && message.length < 5) return bad('Vui lòng nhập nội dung cần tư vấn');

  if (!(await checkRateLimit(request, 'lead:' + clientIp(request), 5, 600))) {
    return bad('Bạn gửi hơi nhiều yêu cầu, vui lòng thử lại sau ít phút hoặc gọi hotline', 429);
  }

  let productName = '';
  if (productId) {
    const product = await env.DB.prepare('SELECT name FROM products WHERE id = ?').bind(productId).first();
    productName = product ? product.name : '';
  }

  const id = crypto.randomUUID();
  const now = Math.floor(Date.now() / 1000);
  // Khách đang đăng nhập: gắn yêu cầu vào tài khoản (xem trạng thái đăng ký KOC trong /tai-khoan).
  const member = await currentUser(request, env, ['shop']);
  await env.DB.prepare(
    `INSERT INTO leads (id, type, name, phone, email, company, area, product_id, product_name, quantity, message, status, source, user_id, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  ).bind(
    id, type, name, phone, email || null, company || null, area || null, productName ? productId : null, productName || null,
    quantity || null, message || null, 'new', cleanText(body.source, 200) || null, member ? member.id : null, now, now,
  ).run();

  await notify(env, {
    type: 'lead.new', module: 'yeu-cau', ref: id, link: '/admin/yeu-cau',
    title: LEAD_TYPES[type] + ' · ' + name,
    body: [phone, company, productName && productName + (quantity ? ' × ' + quantity : '')].filter(Boolean).join(' · '),
  });

  return json({ ok: true, id });
}

export async function handle(request, env, segments) {
  if (segments[0] !== 'leads') return null;
  if (!segments[1] && request.method === 'POST') return submit(request, env);
  return null;
}
