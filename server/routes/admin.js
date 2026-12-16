// Router khu quản trị Nhung Việt: tổng quan, yêu cầu khách gửi, sản phẩm, banner, bài viết,
// nhân viên, phân quyền, nhật ký, sao lưu.
//
// File này làm 3 việc trước khi giao cho phân hệ: (1) xác thực nhân viên, (2) kiểm tra quyền theo
// bộ phận (server/lib/roles.js), (3) ghi nhật ký mọi thao tác thay đổi dữ liệu (server/lib/audit.js).

import { adminGuard } from '../lib/admin.js';
import { bad } from '../lib/http.js';
import { can, modulesForEndpoint } from '../lib/roles.js';
import { describe, writeAudit } from '../lib/audit.js';
import * as catalog from './admin/catalog.js';
import * as overview from './admin/overview.js';
import * as leads from './admin/leads.js';
import * as orders from './admin/shop-orders.js';
import * as dump from './admin/export.js';
import * as staff from './admin/staff.js';
import * as banners from './admin/banners.js';
import * as posts from './admin/posts.js';
import * as roles from './admin/roles.js';
import * as notifications from './admin/notifications.js';
import * as payments from './admin/payments.js';

const MODULES = [overview, orders, payments, leads, catalog, dump, staff, roles, banners, posts];

/** GET cũng ghi nhật ký với các API nhạy cảm: tải toàn bộ dữ liệu ra ngoài. */
const AUDITED_READS = new Set(['export']);

export async function handle(request, env, segments, url) {
  if (segments[0] !== 'admin') return null;

  const guard = await adminGuard(request, env);
  if (!guard.ok) return guard.response;

  const rest = segments.slice(1);
  if (!rest.length) return null;

  // Thông báo: mọi nhân viên đều gọi được; server tự lọc theo phân hệ được xem. Đánh dấu đã xem không ghi nhật ký.
  if (rest[0] === 'notifications') return notifications.handle(request, env, rest, url, guard);

  const method = request.method;
  const level = method === 'GET' ? 'r' : 'w';
  const modules = modulesForEndpoint(rest, method);
  const allowed = modules.some((key) => can(guard.permissions, key, level));
  const mutating = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';
  const audited = mutating || AUDITED_READS.has(rest[0]);
  const actor = guard.user ? { ...guard.user, role: guard.role } : { id: 'owner', email: 'owner@nexrall', role: 'admin' };

  let body;
  if (audited && mutating && rest[0] !== 'upload') {
    try { body = await request.clone().json(); } catch (_) { body = undefined; }
  }
  const info = describe(method, rest, url);

  if (!allowed) {
    if (audited) {
      await writeAudit(env, request, {
        actor, ...info, summary: 'Bị từ chối: ' + info.summary, detail: body, status: 403,
      });
    }
    return bad(
      level === 'w'
        ? 'Tài khoản của bạn chỉ được xem, không được thay đổi dữ liệu ở mục này'
        : 'Tài khoản của bạn không có quyền truy cập mục này',
      403,
    );
  }

  for (const module of MODULES) {
    const response = await module.handle(request, env, rest, url, guard);
    if (response) {
      if (audited) {
        await writeAudit(env, request, { actor, ...info, detail: body, status: response.status });
      }
      return response;
    }
  }

  return null;
}
