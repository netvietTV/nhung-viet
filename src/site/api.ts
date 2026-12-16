// API công khai của site Nhung Việt (server/routes/catalog.js, posts.js, leads.js).

import { api } from '../lib/api.ts';
import type { PostCard, PostCategory, PostDetailResponse, PostListResponse } from '../types/index.ts';

export interface Product {
  id: string;
  slug: string;
  name: string;
  categorySlug: string;
  brand: string;
  price: number;
  priceOld: number | null;
  finalPrice: number;
  /** true = chưa công bố giá → "Liên hệ báo giá". */
  contactPrice: boolean;
  discountPercent: number;
  thumb: string;
  images: string[];
  badge: string;
  short: string;
  description: string;
  stock: number;
  /** Mỗi dòng "Tên: Giá trị". */
  specs: string;
}

export interface Category {
  slug: string;
  name: string;
  icon: string;
  tint: string;
  productCount?: number;
}

export interface Banner {
  id: string;
  placement: 'hero' | 'side';
  eyebrow: string;
  title: string;
  sub: string;
  image: string;
  tone: string;
  icon: string;
  cta: { label: string; href: string }[];
}

export interface HomeData {
  categories: Category[];
  banners: { hero: Banner[]; side: Banner[] };
  products: Product[];
}

export interface ProductList {
  items: Product[];
  total: number;
  page: number;
  hasMore: boolean;
}

export interface LeadInput {
  type: string;
  name: string;
  phone: string;
  email?: string;
  company?: string;
  area?: string;
  productId?: string;
  quantity?: number;
  message?: string;
  source?: string;
  /** Bẫy bot — luôn để trống. */
  website?: string;
}

export const fetchHome = () => api<HomeData>('/home');

let categoriesPromise: Promise<Category[]> | null = null;
/** Danh mục kèm số sản phẩm; dùng chung cho header, footer, trang danh mục (gọi API một lần mỗi lần tải trang). */
export function fetchCategories(): Promise<Category[]> {
  if (!categoriesPromise) {
    categoriesPromise = api<{ categories: Category[] }>('/categories')
      .then((data) => data.categories || [])
      .catch((error) => {
        categoriesPromise = null;
        throw error;
      });
  }
  return categoriesPromise;
}

export function fetchProducts(query: { page?: number; pageSize?: number; category?: string; q?: string; sort?: string }): Promise<ProductList> {
  const params = new URLSearchParams();
  if (query.page) params.set('page', String(query.page));
  if (query.pageSize) params.set('pageSize', String(query.pageSize));
  if (query.category) params.set('category', query.category);
  if (query.q) params.set('q', query.q);
  if (query.sort) params.set('sort', query.sort);
  return api<ProductList>('/products?' + params.toString());
}

export const fetchProduct = (id: string) =>
  api<{ product: Product; related: Product[] }>('/products/' + encodeURIComponent(id));

export function fetchPosts(query: { page?: number; pageSize?: number; category?: string; tag?: string; q?: string } = {}): Promise<PostListResponse> {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value) params.set(key, String(value));
  });
  return api<PostListResponse>('/posts?' + params.toString());
}

export const fetchPost = (slug: string) => api<PostDetailResponse>('/posts/' + encodeURIComponent(slug));
export const fetchPostCategories = () => api<{ categories: PostCategory[] }>('/posts/categories');

export const submitLead = (input: LeadInput) => api<{ ok: boolean; id?: string }>('/leads', { method: 'POST', body: input });

export type { PostCard, PostCategory };

/** "Quy cách: Hộp 3 lọ" → [["Quy cách", "Hộp 3 lọ"]]. Dòng không có dấu ":" bị bỏ qua. */
export function parseSpecs(specs: string): [string, string][] {
  return String(specs || '')
    .split(/\r?\n/)
    .map((line) => {
      const at = line.indexOf(':');
      return at > 0 ? ([line.slice(0, at).trim(), line.slice(at + 1).trim()] as [string, string]) : null;
    })
    .filter((row): row is [string, string] => !!row && !!row[0] && !!row[1]);
}

// ------------------------------------------------------------------ đặt hàng (server/routes/shop.js)
export interface ShopConfig {
  shippingFee: number;
  freeShipFrom: number;
  payments: Record<string, string>;
  /** Admin đã cấu hình tài khoản nhận tiền → hiện VietQR sau khi đặt. */
  bankQr?: boolean;
}

export interface OrderInput {
  items: { id: string; qty: number }[];
  name: string;
  phone: string;
  email?: string;
  address: string;
  note?: string;
  payment: string;
}

export interface BankTransfer {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  branch: string;
  amount: number;
  content: string;
  qrSvg: string;
  autoConfirm: boolean;
}

export interface Order {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  note: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  payment: string;
  paymentLabel: string;
  paymentStatus: string;
  paidAt?: number | null;
  /** Thông tin chuyển khoản + VietQR (chỉ đơn chuyển khoản chưa thanh toán, Admin đã cấu hình tài khoản nhận tiền). */
  bankTransfer?: BankTransfer | null;
  status: string;
  statusLabel: string;
  createdAt: number;
  items: { productId: string; name: string; thumb: string; price: number; qty: number }[];
}

let configPromise: Promise<ShopConfig> | null = null;
export function fetchShopConfig(): Promise<ShopConfig> {
  if (!configPromise) configPromise = api<ShopConfig>('/shop/config').catch((e) => { configPromise = null; throw e; });
  return configPromise;
}
export const createOrder = (input: OrderInput) => api<{ ok: boolean; code: string; phone: string }>('/orders', { method: 'POST', body: input });
export const fetchOrder = (code: string, phone: string) =>
  api<{ order: Order }>('/orders/' + encodeURIComponent(code) + '?phone=' + encodeURIComponent(phone));
