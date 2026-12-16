// Giỏ hàng lưu ở trình duyệt (localStorage) — không cần tài khoản. Giá chỉ để HIỂN THỊ; khi đặt hàng server
// tính lại toàn bộ từ database. Trang giỏ hàng tải lại giá mới nhất (refreshCart).

import { toast } from '../features/toast/store.ts';
import type { Product } from './api.ts';

export interface CartLine {
  id: string;
  name: string;
  thumb: string;
  price: number;
  priceOld: number | null;
  qty: number;
}

const KEY = 'nv-cart-v1';
const MAX_QTY = 99;
const listeners = new Set<() => void>();

function read(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((l) => l && typeof l.id === 'string' && l.qty > 0) : [];
  } catch (_) {
    return [];
  }
}

let lines: CartLine[] = read();

function save(next: CartLine[]) {
  lines = next;
  try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch (_) { /* hết bộ nhớ / chế độ riêng tư */ }
  listeners.forEach((fn) => fn());
}

// Đồng bộ giữa các tab đang mở.
window.addEventListener('storage', (event) => {
  if (event.key === KEY) {
    lines = read();
    listeners.forEach((fn) => fn());
  }
});

export const subscribeCart = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const getCart = () => lines;
export const cartCount = () => lines.reduce((s, l) => s + l.qty, 0);
export const cartSubtotal = () => lines.reduce((s, l) => s + l.price * l.qty, 0);

export function addToCart(product: Product, qty = 1, silent = false): boolean {
  if (!(product.price > 0)) {
    toast('Sản phẩm này chưa có giá — vui lòng gửi yêu cầu báo giá.', 'err');
    return false;
  }
  const existing = lines.find((l) => l.id === product.id);
  const next = existing
    ? lines.map((l) => (l.id === product.id ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty), price: product.price, priceOld: product.priceOld } : l))
    : [...lines, { id: product.id, name: product.name, thumb: product.thumb, price: product.price, priceOld: product.priceOld, qty: Math.min(MAX_QTY, qty) }];
  save(next);
  if (!silent) toast('Đã thêm “' + product.name + '” vào giỏ hàng', 'ok');
  return true;
}

export function setQty(id: string, qty: number) {
  if (qty <= 0) return removeFromCart(id);
  save(lines.map((l) => (l.id === id ? { ...l, qty: Math.min(MAX_QTY, Math.floor(qty)) } : l)));
}

export function removeFromCart(id: string) {
  save(lines.filter((l) => l.id !== id));
}

/** Đưa lại một dòng vừa bỏ (nút "Hoàn tác") về đúng vị trí cũ. */
export function restoreLine(line: CartLine, index: number) {
  if (lines.some((l) => l.id === line.id)) return;
  const next = lines.slice();
  next.splice(Math.max(0, Math.min(index, next.length)), 0, line);
  save(next);
}

/** Thay một dòng bằng sản phẩm khác, giữ số lượng và vị trí (vd đổi Hộp 3 lọ → Hộp 6 lọ). */
export function swapLine(id: string, product: Product) {
  const at = lines.findIndex((l) => l.id === id);
  if (at < 0 || !(product.price > 0)) return;
  const qty = lines[at].qty;
  const rest = lines.filter((l) => l.id !== id && l.id !== product.id);
  const merged = lines.find((l) => l.id === product.id);
  const line: CartLine = { id: product.id, name: product.name, thumb: product.thumb, price: product.price, priceOld: product.priceOld, qty: Math.min(MAX_QTY, qty + (merged ? merged.qty : 0)) };
  rest.splice(Math.min(at, rest.length), 0, line);
  save(rest);
}

export function clearCart() {
  save([]);
}

/** Cập nhật tên / ảnh / giá theo dữ liệu mới nhất; bỏ dòng đã ngừng bán hoặc chưa có giá. Trả về số dòng bị bỏ. */
export function refreshCart(products: Product[]): number {
  const byId = new Map(products.map((p) => [p.id, p]));
  let dropped = 0;
  const next: CartLine[] = [];
  for (const l of lines) {
    const p = byId.get(l.id);
    if (!p || !(p.price > 0)) { dropped++; continue; }
    next.push({ ...l, name: p.name, thumb: p.thumb, price: p.price, priceOld: p.priceOld });
  }
  if (dropped || JSON.stringify(next) !== JSON.stringify(lines)) save(next);
  return dropped;
}

export const money = (n: number) => Math.round(n).toLocaleString('vi-VN') + '₫';
