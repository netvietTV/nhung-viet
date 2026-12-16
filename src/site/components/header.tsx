// Header site khách — bố cục theo Việt Cam: thanh trên cùng (hotline, liên kết phụ) · thanh chính xanh rêu
// (logo, ô tìm kiếm có gợi ý, nút gọi + báo giá) · vạch vàng đồng · menu điều hướng. Điện thoại: menu trượt.

import { Icon } from '../../components/icon.tsx';
import { BRAND, HOTLINE_HREF } from '../../lib/brand.ts';
import { navigate } from '../../lib/router.ts';
import { useLoad } from '../../hooks/use-load.ts';
import { useStore } from '../../hooks/use-store.ts';
import { cartCount, subscribeCart } from '../cart.ts';
import { getSession, subscribeSession } from '../../features/auth/store.ts';
import { fetchCategories, fetchProducts } from '../api.ts';
import type { Category, Product } from '../api.ts';
import { BrandLockup, Container, cx } from './ui.tsx';

interface NavItem {
  href: string;
  label: string;
  match: (path: string) => boolean;
  children?: { href: string; label: string }[];
}

function buildNav(categories: Category[]): NavItem[] {
  const productLinks = categories
    .filter((c) => (c.productCount || 0) > 0)
    .map((c) => ({ href: '/danh-muc/' + c.slug, label: c.name }));
  return [
    { href: '/', label: 'Trang chủ', match: (p) => p === '/' },
    {
      href: '/san-pham',
      label: 'Sản phẩm',
      match: (p) => p.startsWith('/san-pham') || p.startsWith('/danh-muc') || p.startsWith('/tim-kiem'),
      children: [{ href: '/san-pham', label: 'Tất cả sản phẩm' }, ...productLinks],
    },
    { href: '/gioi-thieu', label: 'Giới thiệu', match: (p) => p === '/gioi-thieu' },
    { href: '/quy-trinh-san-xuat', label: 'Quy trình sản xuất', match: (p) => p === '/quy-trinh-san-xuat' },
    { href: '/ho-so-san-pham', label: 'Hồ sơ sản phẩm', match: (p) => p === '/ho-so-san-pham' },
    { href: '/tin-tuc', label: 'Tin tức', match: (p) => p.startsWith('/tin-tuc') },
    { href: '/koc', label: 'KOC & CTV', match: (p) => /^\/(koc|cong-tac-vien|hop-tac|dai-ly)/.test(p) },
    { href: '/lien-he', label: 'Liên hệ', match: (p) => p === '/lien-he' },
  ];
}

function useDismiss(open: boolean, close: () => void, ref: { current: HTMLElement | null }) {
  React.useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
}

/** Từ khoá gợi ý chạy trong ô tìm kiếm (hiệu ứng gõ chữ). */
const SEARCH_HINTS = ['Nhung nai mật ong', 'Hộp quà 6 lọ', 'Đông trùng hạ thảo', 'Quà biếu Tết', 'Mật ong Safari', 'Nhung nai tươi', 'Phấn hoa mật ong'];

/** Trả về từ khoá đang gõ dở + từ khoá đầy đủ hiện tại. Dừng khi `paused` (ô đang được dùng). */
function useTypingHint(words: string[], paused: boolean) {
  const [state, setState] = React.useState({ i: 0, n: 0, del: false });
  React.useEffect(() => {
    if (paused) return undefined;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const word = words[state.i];
    let delay = state.del ? 35 : 85;
    if (reduce) delay = 2600;
    else if (!state.del && state.n === word.length) delay = 1600;
    else if (state.del && state.n === 0) delay = 300;
    const t = setTimeout(() => {
      setState((st) => {
        const w = words[st.i];
        if (reduce) return { i: (st.i + 1) % words.length, n: words[(st.i + 1) % words.length].length, del: false };
        if (!st.del && st.n < w.length) return { ...st, n: st.n + 1 };
        if (!st.del) return { ...st, del: true };
        if (st.n > 0) return { ...st, n: st.n - 1 };
        return { i: (st.i + 1) % words.length, n: 0, del: false };
      });
    }, delay);
    return () => clearTimeout(t);
  }, [state, paused]);
  return { text: words[state.i].slice(0, state.n), word: words[state.i] };
}

function SearchBox({ onDone }: { onDone?: () => void }) {
  const [term, setTerm] = React.useState('');
  const [items, setItems] = React.useState<Product[] | null>(null);
  const [open, setOpen] = React.useState(false);
  const wrap = React.useRef<HTMLDivElement | null>(null);
  useDismiss(open, () => setOpen(false), wrap);
  const [focused, setFocused] = React.useState(false);
  const hint = useTypingHint(SEARCH_HINTS, focused || term.length > 0);

  React.useEffect(() => {
    const query = term.trim();
    if (query.length < 2) {
      setItems(null);
      setOpen(false);
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const data = await fetchProducts({ q: query, pageSize: 5 });
        setItems(data.items || []);
        setOpen(true);
      } catch (_) {
        setOpen(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [term]);

  const go = (href: string) => {
    setOpen(false);
    setTerm('');
    if (onDone) onDone();
    navigate(href);
  };

  return (
    <div className="relative w-full" ref={wrap}>
      <form
        role="search"
        autoComplete="off"
        className="flex rounded-xl bg-white p-1 shadow-[0_3px_10px_rgba(0,0,0,0.12)]"
        onSubmit={(event: any) => {
          event.preventDefault();
          // Ô trống: tìm theo từ khoá gợi ý đang hiện.
          const query = term.trim() || hint.word;
          go('/tim-kiem?q=' + encodeURIComponent(query));
        }}
      >
        <input
          type="search"
          value={term}
          onChange={(event: any) => setTerm(event.target.value)}
          onFocus={() => { setFocused(true); if (items && items.length) setOpen(true); }}
          onBlur={() => setFocused(false)}
          placeholder={focused ? 'Thử tìm: ' + hint.word + ' (Enter)' : 'Thử tìm: ' + hint.text + '▏'}
          aria-label="Tìm kiếm sản phẩm"
          className="min-w-0 flex-1 bg-transparent px-3 text-[14.5px] text-ink outline-none placeholder:text-stone-400"
        />
        <button type="submit" aria-label="Tìm kiếm" className="grid h-10 w-11 place-items-center rounded-lg bg-gold-500 text-brand-950 transition hover:bg-gold-400">
          <Icon name="search" size={19} />
        </button>
      </form>
      {open && items ? (
        <div className="absolute inset-x-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-xl border border-line bg-white text-ink shadow-lift animate-fade-in">
          {items.length ? (
            items.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => go('/san-pham/' + encodeURIComponent(product.id))}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-cream"
              >
                <img src={product.thumb} alt="" width={40} height={40} className="h-10 w-10 rounded-lg object-cover" />
                <span className="flex-1 font-medium">{product.name}</span>
              </button>
            ))
          ) : (
            <div className="p-4 text-sm text-stone-500">Không tìm thấy sản phẩm phù hợp</div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function ProductsMenu({ item, active }: { item: NavItem; active: boolean }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement | null>(null);
  useDismiss(open, () => setOpen(false), ref);
  return (
    <div className="relative" ref={ref} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        onMouseEnter={() => setOpen(true)}
        className={cx(navLinkClass(active), 'gap-1')}
      >
        {item.label}
        <Icon name="chevron-down" size={14} className={cx('transition', open && 'rotate-180')} />
      </button>
      {open ? (
        <div className="absolute top-full left-0 z-50 w-72 pt-1">
          <div className="overflow-hidden rounded-xl border border-line bg-white p-1.5 shadow-lift animate-fade-in">
            {(item.children || []).map((child) => (
              <a key={child.href} href={child.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-cream hover:text-brand-800">
                {child.label}
              </a>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function navLinkClass(active: boolean): string {
  return cx(
    'relative inline-flex h-12 items-center px-3.5 text-[14.5px] font-semibold whitespace-nowrap transition-colors',
    'after:absolute after:inset-x-3.5 after:bottom-0 after:h-[3px] after:rounded-t after:bg-gold-500 after:transition-transform',
    active ? 'text-brand-800 after:scale-x-100' : 'text-ink/80 after:scale-x-0 hover:text-brand-800',
  );
}

function MobileMenu({ nav, path, onClose }: { nav: NavItem[]; path: string; onClose: () => void }) {
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, []);
  return (
    <div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <button type="button" aria-label="Đóng menu" className="absolute inset-0 bg-brand-950/50" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-cream shadow-lift animate-fade-in">
        <div className="flex items-center justify-between bg-brand-800 px-4 py-3">
          <BrandLockup compact />
          <button type="button" onClick={onClose} aria-label="Đóng menu" className="grid h-10 w-10 place-items-center rounded-lg text-white hover:bg-white/10">
            <Icon name="x" size={22} />
          </button>
        </div>
        <div className="border-b border-line p-4">
          <SearchBox onDone={onClose} />
        </div>
        <nav className="flex-1 overflow-y-auto p-2" aria-label="Menu chính">
          {nav.map((item) => (
            <div key={item.href}>
              <a
                href={item.href}
                onClick={onClose}
                className={cx('block rounded-lg px-3 py-3 font-semibold', item.match(path) ? 'bg-brand-100 text-brand-800' : 'hover:bg-white')}
              >
                {item.label}
              </a>
              {item.children
                ? item.children.slice(1).map((child) => (
                    <a key={child.href} href={child.href} onClick={onClose} className="block rounded-lg py-2 pr-3 pl-7 text-sm text-stone-600 hover:bg-white">
                      {child.label}
                    </a>
                  ))
                : null}
            </div>
          ))}
        </nav>
        <div className="grid gap-2 border-t border-line p-4">
          <a href={HOTLINE_HREF} className="btn btn-primary">
            <Icon name="phone-call" size={17} /> Gọi {BRAND.hotline}
          </a>
          <a href="/gio-hang" onClick={onClose} className="btn btn-gold">
            <Icon name="shopping-bag" size={17} /> Giỏ hàng
          </a>
          <a href="/yeu-cau-bao-gia" onClick={onClose} className="btn btn-outline">
            Yêu cầu báo giá
          </a>
          <a href="/tra-cuu-don-hang" onClick={onClose} className="text-center text-sm font-semibold text-brand-800">
            Tra cứu đơn hàng
          </a>
        </div>
      </div>
    </div>
  );
}

function AccountButton() {
  const session = useStore(subscribeSession, getSession);
  const user = session.user;
  const first = user ? (user.name || user.email).trim().split(/\s+/).pop() : '';
  return (
    <a
      href={user ? '/tai-khoan' : '/dang-nhap'}
      aria-label={user ? 'Tài khoản của ' + (user.name || user.email) : 'Đăng nhập'}
      className="inline-flex h-10 items-center gap-2 rounded-xl px-2.5 text-white transition hover:bg-white/10"
    >
      {user ? (
        <span className="grid h-8 w-8 place-items-center rounded-full bg-gold-400 text-sm font-bold text-brand-950">{(first || '?')[0].toUpperCase()}</span>
      ) : (
        <Icon name="user-round" size={20} className="text-gold-300" />
      )}
      <span className="hidden max-w-[110px] truncate text-left text-[13px] leading-tight lg:grid">
        <small className="text-[11.5px] text-white/65">{user ? 'Xin chào' : 'Tài khoản'}</small>
        <b className="truncate">{user ? first : 'Đăng nhập'}</b>
      </span>
    </a>
  );
}

function CartButton() {
  const count = useStore(subscribeCart, cartCount);
  return (
    <a href="/gio-hang" aria-label={'Giỏ hàng, ' + count + ' sản phẩm'} className="relative inline-flex h-10 items-center gap-2 rounded-xl bg-gold-500 px-3 font-semibold text-brand-950 transition hover:bg-gold-400 sm:px-4">
      <Icon name="shopping-bag" size={19} />
      <span className="hidden text-sm sm:inline">Giỏ hàng</span>
      {count > 0 ? (
        <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-wine-600 px-1 text-[11px] font-bold text-white ring-2 ring-brand-900">
          {count > 99 ? '99+' : count}
        </span>
      ) : null}
    </a>
  );
}

export function Header({ path }: { path: string }) {
  const { data: categories } = useLoad<Category[]>(() => fetchCategories(), []);
  const nav = buildNav(categories || []);
  const [menuOpen, setMenuOpen] = React.useState(false);
  React.useEffect(() => setMenuOpen(false), [path]);
  // Trang tài khoản / đăng nhập / đăng ký là khu vực riêng của khách: không hiện menu danh mục của website.
  const accountArea = /^\/(tai-khoan|dang-nhap|dang-ky|gio-hang|thanh-toan|don-hang|tra-cuu-don-hang)(\/|$)/.test(path);

  return (
    <>
      <div className="hidden bg-brand-950 text-[12.5px] text-white/75 md:block">
        <Container className="flex h-9 items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <a href={HOTLINE_HREF} className="inline-flex items-center gap-1.5 font-semibold text-white">
              <Icon name="phone-call" size={13} /> Hotline {BRAND.hotline}
            </a>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="clock" size={13} /> {BRAND.workHours}
            </span>
          </div>
          <ul className="flex items-center divide-x divide-white/20">
            <li className="px-3.5"><a href="/tra-cuu-don-hang" className="hover:text-white">Tra cứu đơn hàng</a></li>
            <li className="px-3.5"><a href="/yeu-cau-bao-gia" className="hover:text-white">Yêu cầu báo giá</a></li>
            <li className="px-3.5"><a href="/yeu-cau-bao-gia?loai=qua-tang" className="hover:text-white">Quà tặng doanh nghiệp</a></li>
            <li className="px-3.5"><a href="/koc" className="hover:text-white">KOC & Cộng tác viên</a></li>
            <li className="pl-3.5"><a href="/gioi-thieu" className="hover:text-white">Về Tam Nông</a></li>
          </ul>
        </Container>
      </div>

      <header className="sticky top-0 z-[60] bg-gradient-to-br from-brand-800 via-brand-900 to-brand-950 text-white shadow-[0_6px_20px_rgba(40,8,7,0.3)]">
        <Container className="flex items-center gap-2 py-3 sm:gap-4 lg:gap-6 lg:py-3.5">
          <button
            type="button"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg hover:bg-white/10 lg:hidden"
            aria-label="Mở menu"
            onClick={() => setMenuOpen(true)}
          >
            <Icon name="menu" size={24} />
          </button>
          <a href="/" aria-label={BRAND.name + ' — về trang chủ'} className="min-w-0 shrink">
            <BrandLockup />
          </a>
          <div className="hidden flex-1 md:block">
            <SearchBox />
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <a href={HOTLINE_HREF} className="hidden items-center gap-2.5 rounded-xl px-2.5 py-1.5 hover:bg-white/10 xl:inline-flex">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-gold-300">
                <Icon name="phone-call" size={19} />
              </span>
              <span className="grid leading-tight">
                <small className="text-[11.5px] text-white/70">Tư vấn &amp; đặt hàng</small>
                <b className="text-[15px]">{BRAND.hotline}</b>
              </span>
            </a>
            <AccountButton />
            <CartButton />
          </div>
        </Container>
        <div className="h-[3px] bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" />
      </header>

      {accountArea ? null : <nav aria-label="Menu chính" className="hidden border-b border-line bg-white lg:block">
        <Container className="flex items-center">
          {nav.map((item) =>
            item.children ? (
              <ProductsMenu key={item.href} item={item} active={item.match(path)} />
            ) : (
              <a key={item.href} href={item.href} className={navLinkClass(item.match(path))} aria-current={item.match(path) ? 'page' : undefined}>
                {item.label}
              </a>
            ),
          )}
        </Container>
      </nav>}

      {menuOpen ? <MobileMenu nav={nav} path={path} onClose={() => setMenuOpen(false)} /> : null}
    </>
  );
}
