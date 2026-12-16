// Danh mục vai trò & phân hệ MẶC ĐỊNH.
//
// Từ v58, vai trò và quyền nằm trong database (roles, role_permissions, user_roles — xem
// server/lib/rbac.js) và quản trị viên sửa được trên /admin/phan-quyen. File này chỉ còn là:
//  - danh sách phân hệ (MODULE_KEYS — khớp /admin/<key>),
//  - bộ quyền KHỞI TẠO cho các vai trò hệ thống (nạp vào database ở migration v58),
//  - hàm can() so một bảng quyền { phân hệ: 'r' | 'w' } với mức cần.
// Mỗi phân hệ một mức: 'r' = chỉ xem, 'w' = xem + thao tác. Không có = không thấy, API trả 403.
// Server là nơi quyết định (routes/admin.js); UI chỉ dùng bảng quyền để ẩn menu — không bao giờ tin UI.

/** Vai trò nhân viên (vào được /admin). super_admin: toàn quyền, kể cả quản lý vai trò quản trị. */
export const STAFF_ROLES = ['super_admin', 'admin', 'manager', 'sales', 'marketing'];
/** Site Nhung Việt không có tài khoản khách; 'customer' giữ lại vì mọi tài khoản đều mang vai trò nền này. */
export const CUSTOMER_ROLES = ['customer'];
export const ALL_ROLES = [...CUSTOMER_ROLES, ...STAFF_ROLES];
/** Vai trò hệ thống: không xoá được; super_admin & admin không sửa được bộ quyền (tránh tự khoá). */
export const SYSTEM_ROLES = ALL_ROLES;
export const LOCKED_PERMISSION_ROLES = ['super_admin', 'admin'];

export const ROLE_LABELS = {
  customer: 'Tài khoản',
  super_admin: 'Quản trị cấp cao',
  admin: 'Quản trị hệ thống',
  manager: 'Ban quản lý',
  sales: 'Kinh doanh',
  marketing: 'Marketing',
};

/** Danh sách phân hệ — key trùng với đường dẫn /admin/<key>. */
export const MODULE_KEYS = [
  'dashboard', 'don-hang', 'thanh-toan', 'yeu-cau', 'san-pham', 'banner', 'bai-viet',
  'nhan-vien', 'phan-quyen', 'nhat-ky', 'sao-luu',
];

const ALL_WRITE = Object.fromEntries(MODULE_KEYS.map((key) => [key, 'w']));

export const ROLE_PERMISSIONS = {
  super_admin: ALL_WRITE,
  // Toàn quyền, kể cả tạo tài khoản nhân viên, xem nhật ký, sao lưu dữ liệu.
  admin: ALL_WRITE,
  // Điều hành mọi nghiệp vụ; xem (không sửa) nhân viên & vai trò; xem nhật ký; không tải bản sao lưu.
  manager: { ...ALL_WRITE, 'nhan-vien': 'r', 'phan-quyen': 'r', 'nhat-ky': 'r', 'sao-luu': undefined },
  // Kinh doanh: xử lý yêu cầu báo giá / đại lý / quà tặng; xem sản phẩm.
  sales: { dashboard: 'r', 'don-hang': 'w', 'thanh-toan': 'r', 'yeu-cau': 'w', 'san-pham': 'r' },
  // Marketing: sản phẩm, banner, bài viết; xem yêu cầu khách gửi.
  marketing: { dashboard: 'r', 'don-hang': 'r', 'yeu-cau': 'r', 'san-pham': 'w', banner: 'w', 'bai-viet': 'w' },
};

export function isStaffRole(role) {
  return STAFF_ROLES.includes(role);
}

/** Bộ quyền MẶC ĐỊNH (dùng để khởi tạo database) của một vai trò hệ thống. */
export function permissionsFor(role) {
  const raw = ROLE_PERMISSIONS[role] || {};
  const out = {};
  for (const key of MODULE_KEYS) {
    if (raw[key] === 'r' || raw[key] === 'w') out[key] = raw[key];
  }
  return out;
}

/** `permissions` là bảng quyền thực tế của người dùng (rbac.loadAccess). */
export function can(permissions, moduleKey, level) {
  const perm = permissions && permissions[moduleKey];
  if (perm !== 'r' && perm !== 'w') return false;
  return level === 'r' ? true : perm === 'w';
}

/**
 * API /api/admin/<rest…> thuộc phân hệ nào. Trả về danh sách phân hệ được chấp nhận
 * (có quyền ở BẤT KỲ phân hệ nào trong danh sách là đủ).
 */
export function modulesForEndpoint(rest, method) {
  const head = rest[0];
  switch (head) {
    case 'overview': return ['dashboard'];
    case 'leads': return ['yeu-cau'];
    case 'orders': return ['don-hang'];
    case 'bank-accounts':
    case 'bank-transactions': return ['thanh-toan'];
    case 'products':
    case 'categories': return ['san-pham'];
    case 'upload': return ['san-pham', 'banner', 'bai-viet'];
    case 'banners': return ['banner'];
    case 'posts':
    case 'post-categories': return ['bai-viet'];
    case 'export': return ['sao-luu'];
    case 'staff': return ['nhan-vien'];
    case 'roles': return ['phan-quyen'];
    case 'audit': return ['nhat-ky'];
    default: return [];
  }
}
