// Entry của site Nhung Việt (giao diện Tailwind ở src/site/). Trang quản trị là ứng dụng riêng: /admin (src/admin/main.tsx).

import { SiteLayout } from './site/layout.tsx';
import { interceptLinks } from './lib/router.ts';

// Link nội bộ chuyển trang không tải lại; link sang /admin tải trang quản trị bình thường.
interceptLinks((path) => path !== '/admin' && !path.startsWith('/admin/'));

const container = document.getElementById('root');
if (container) ReactDOM.createRoot(container).render(<SiteLayout />);
