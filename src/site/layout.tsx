// Khung trang: header, nội dung theo route, footer, nút liên hệ nổi, thông báo nhanh.

import { useRoute } from '../lib/router.ts';
import { refreshSession } from '../features/auth/store.ts';
import { RouteView } from './routes.tsx';
import { Header } from './components/header.tsx';
import { Footer } from './components/footer.tsx';
import { ContactDock, Toasts } from './components/floating.tsx';
import { ErrorState } from './components/ui.tsx';

class PageBoundary extends React.Component<{ children?: any }, { error: any }> {
  constructor(props: any) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { error };
  }

  componentDidCatch(error: any) {
    console.error('[nhung-viet] render error: ' + String((error && error.message) || error));
  }

  render() {
    if (this.state.error) {
      return <ErrorState message={(this.state.error && this.state.error.message) || 'Vui lòng thử lại.'} onRetry={() => location.reload()} />;
    }
    return this.props.children;
  }
}

export function SiteLayout() {
  const route = useRoute();
  // Khôi phục phiên đăng nhập của khách (refresh cookie → access token mới) một lần khi mở site.
  React.useEffect(() => { void refreshSession(); }, []);

  React.useEffect(() => {
    if (!location.hash) { window.scrollTo(0, 0); return; }
    // Link có neo sang trang khác (vd. /koc#dang-ky): chờ trang dựng xong (có thể đang tải dữ liệu) rồi cuộn tới.
    const id = decodeURIComponent(location.hash.slice(1));
    let tries = 0;
    const timer = window.setInterval(() => {
      const el = document.getElementById(id);
      if (el || ++tries > 30) {
        window.clearInterval(timer);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [route.href]);

  return (
    <>
      <Header path={route.path} />
      <main id="app" className="min-h-[60vh] pb-20">
        <PageBoundary key={route.href}>
          <RouteView route={route} />
        </PageBoundary>
      </main>
      <Footer />
      <ContactDock />
      <Toasts />
    </>
  );
}
