// Bảng route của site Nhung Việt (đường dẫn thật, History API). Trang quản trị là ứng dụng riêng ở /admin.
//
//   /                          → pages/home.tsx
//   /san-pham                  → pages/catalog.tsx   (+ /danh-muc/:category, /tim-kiem?q=)
//   /san-pham/:id              → pages/product.tsx
//   /gioi-thieu                → pages/info.tsx      AboutPage
//   /quy-trinh-san-xuat        → pages/info.tsx      ProcessPage
//   /ho-so-san-pham            → pages/info.tsx      DocsPage
//   /chinh-sach-bao-mat        → pages/info.tsx      PrivacyPage
//   /yeu-cau-bao-gia?loai=&sp= → pages/forms.tsx     QuotePage
//   /koc (/cong-tac-vien, /hop-tac, /dai-ly) → pages/forms.tsx KocPage
//   /lien-he                   → pages/forms.tsx     ContactPage
//   /tin-tuc[...]              → pages/blog.tsx
//   /gio-hang, /thanh-toan, /don-hang/:code?sdt=, /tra-cuu-don-hang → pages/shop.tsx

import type { RouteInfo } from '../lib/router.ts';
import { DEFAULT_SEO, setSeo } from '../lib/seo.ts';
import type { PageProps, RouteParams } from '../types/index.ts';
import HomePage from './pages/home.tsx';
import CatalogPage from './pages/catalog.tsx';
import ProductPage from './pages/product.tsx';
import { AboutPage, DocsPage, PrivacyPage, ProcessPage } from './pages/info.tsx';
import { AccountPage, LoginPage, SignupPage } from './pages/auth.tsx';
import { ContactPage, KocPage, QuotePage } from './pages/forms.tsx';
import { BlogListPage, BlogPostPage } from './pages/blog.tsx';
import { CartPage, CheckoutPage, OrderLookupPage, OrderPage } from './pages/shop.tsx';
import { Container } from './components/ui.tsx';

interface RouteDef {
  pattern: RegExp;
  page: (props: PageProps) => any;
  params?: (match: RegExpMatchArray, query: Record<string, string>) => RouteParams;
}

const one = (key: keyof RouteParams) => (match: RegExpMatchArray) => ({ [key]: decodeURIComponent(match[1]) }) as RouteParams;

const ROUTES: RouteDef[] = [
  { pattern: /^\/?$/, page: HomePage },
  { pattern: /^\/san-pham\/?$/, page: CatalogPage },
  { pattern: /^\/danh-muc\/([^/]+)\/?$/, page: CatalogPage, params: one('category') },
  { pattern: /^\/tim-kiem\/?$/, page: CatalogPage, params: (_m, query) => ({ q: query.q || '' }) },
  { pattern: /^\/san-pham\/([^/]+)\/?$/, page: ProductPage, params: one('id') },
  { pattern: /^\/gioi-thieu\/?$/, page: AboutPage },
  { pattern: /^\/quy-trinh-san-xuat\/?$/, page: ProcessPage },
  { pattern: /^\/ho-so-san-pham\/?$/, page: DocsPage },
  { pattern: /^\/chinh-sach-bao-mat\/?$/, page: PrivacyPage },
  { pattern: /^\/yeu-cau-bao-gia\/?$/, page: QuotePage },
  { pattern: /^\/(koc|cong-tac-vien|hop-tac|dai-ly|dang-ky-dai-ly)\/?$/, page: KocPage },
  { pattern: /^\/lien-he\/?$/, page: ContactPage },
  { pattern: /^\/dang-nhap\/?$/, page: LoginPage },
  { pattern: /^\/dang-ky\/?$/, page: SignupPage },
  { pattern: /^\/tai-khoan\/?$/, page: AccountPage },
  { pattern: /^\/gio-hang\/?$/, page: CartPage },
  { pattern: /^\/thanh-toan\/?$/, page: CheckoutPage },
  { pattern: /^\/tra-cuu-don-hang\/?$/, page: OrderLookupPage },
  { pattern: /^\/don-hang\/([^/]+)\/?$/, page: OrderPage, params: one('code') },
  { pattern: /^\/tin-tuc\/?$/, page: BlogListPage },
  { pattern: /^\/tin-tuc\/chuyen-muc\/([^/]+)\/?$/, page: BlogListPage, params: one('category') },
  { pattern: /^\/tin-tuc\/the\/([^/]+)\/?$/, page: BlogListPage, params: one('tag') },
  { pattern: /^\/tin-tuc\/([^/]+)\/?$/, page: BlogPostPage, params: one('slug') },
];

export function NotFoundPage() {
  React.useEffect(() => setSeo({ title: 'Không tìm thấy trang', noindex: true }), []);
  return (
    <Container className="grid place-items-center py-24 text-center">
      <span className="font-display text-[96px] leading-none font-bold text-gold-400">404</span>
      <h1 className="mt-4 font-display text-3xl font-bold text-brand-800">Không tìm thấy trang</h1>
      <p className="mt-2 text-stone-600">Trang bạn tìm có thể đã đổi địa chỉ hoặc không còn tồn tại.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <a href="/" className="btn btn-primary">Về trang chủ</a>
        <a href="/san-pham" className="btn btn-outline">Xem sản phẩm</a>
      </div>
    </Container>
  );
}

export function RouteView({ route }: { route: RouteInfo }) {
  // Đưa SEO về mặc định khi đổi trang; trang có SEO riêng đặt lại trong useEffect của nó.
  React.useLayoutEffect(() => setSeo(DEFAULT_SEO), [route.path]);
  const def = ROUTES.find((d) => d.pattern.test(route.path));
  if (!def) return <NotFoundPage />;
  const match = route.path.match(def.pattern) as RegExpMatchArray;
  const params = def.params ? def.params(match, route.query) : {};
  const Page = def.page;
  return <Page params={params} query={route.query} />;
}
