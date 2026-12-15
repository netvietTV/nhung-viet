// Cập nhật <title>, meta description, canonical và Open Graph khi khách chuyển trang trong ứng dụng
// (không tải lại trang). Lần tải đầu, server đã gắn sẵn các thẻ này (server/seo.js) — hàm ở đây chỉ
// giữ cho chúng đúng sau mỗi lần điều hướng phía trình duyệt.

import { BRAND } from './brand.ts';

export interface SeoInput {
  title: string;
  description?: string;
  /** Đường dẫn (vd /tin-tuc/abc) hoặc URL đầy đủ. Bỏ trống = đường dẫn hiện tại. */
  path?: string;
  image?: string;
  type?: 'website' | 'article' | 'product';
  noindex?: boolean;
}

export const DEFAULT_SEO: SeoInput = {
  title: 'Nhung Việt — Nhung nai Mật ong Đông trùng hạ thảo | Tam Nông',
  description:
    'Nhung Việt – thương hiệu của Công ty Cổ phần Tam Nông: Nhung nai Mật ong Đông trùng hạ thảo (hộp 3, 6, 10 lọ × 30 ml), nhung nai tươi, nhung nai khô, mật ong Safari. Nhung nai từ trang trại 200 ha tại Đắk Lắk.',
  image: '/images/nv/banner-nhung-nai.jpg',
};

function absolute(src: string): string {
  if (!src) return '';
  if (/^https?:\/\//i.test(src)) return src;
  return location.origin + (src.startsWith('/') ? '' : '/') + src;
}

function setMeta(attr: 'name' | 'property', key: string, value: string): void {
  let element = document.head.querySelector('meta[' + attr + '="' + key + '"]') as HTMLMetaElement | null;
  if (!value) {
    if (element) element.remove();
    return;
  }
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attr, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', value);
}

function setLink(rel: string, href: string): void {
  let element = document.head.querySelector('link[rel="' + rel + '"]') as HTMLLinkElement | null;
  if (!href) {
    if (element) element.remove();
    return;
  }
  if (!element) {
    element = document.createElement('link');
    element.rel = rel;
    document.head.appendChild(element);
  }
  element.href = href;
}

export function setSeo(input: SeoInput): void {
  const title = /nhung việt/i.test(input.title) ? input.title : input.title + ' | ' + BRAND.name;
  const description = input.description || DEFAULT_SEO.description || '';
  const url = input.path ? absolute(input.path) : location.origin + location.pathname;
  document.title = title;
  setMeta('name', 'description', description);
  setMeta('name', 'robots', input.noindex ? 'noindex, follow' : '');
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:type', input.type || 'website');
  setMeta('property', 'og:url', url);
  setMeta('property', 'og:image', absolute(input.image || DEFAULT_SEO.image || ''));
  setLink('canonical', input.noindex ? '' : url);
}

/** Đặt SEO cho trang hiện tại; chạy lại khi `deps` đổi (vd dữ liệu vừa tải xong). */
export function useSeo(input: SeoInput | null, deps: unknown[]): void {
  React.useEffect(() => {
    if (input) setSeo(input);
  }, deps);
}
