// Cụm nút nổi góc phải dưới (chat Zalo, gọi hotline) + thông báo nhanh (toast) — Tailwind.

import { Icon } from '../../components/icon.tsx';
import { BRAND, HOTLINE_HREF, ZALO_HREF } from '../../lib/brand.ts';
import { useStore } from '../../hooks/use-store.ts';
import { getToasts, subscribeToasts } from '../../features/toast/store.ts';
import { cx } from './ui.tsx';

export function ContactDock() {
  return (
    <div className="float-contact fixed right-4 bottom-5 z-[70] flex flex-col items-center gap-3 transition-[bottom] duration-300 print:hidden">
      <BackToTop />
      {ZALO_HREF ? (
        <a
          href={ZALO_HREF}
          target="_blank"
          rel="noopener"
          aria-label={'Chat Zalo với ' + BRAND.name}
          className="group relative grid h-14 w-14 place-items-center rounded-full bg-[#0068ff] text-[15px] font-extrabold text-white shadow-lift transition hover:scale-105"
        >
          Zalo
          <Tip>Chat Zalo</Tip>
        </a>
      ) : null}
      <a
        href={HOTLINE_HREF}
        aria-label={'Gọi hotline ' + BRAND.hotline}
        className="group relative grid h-14 w-14 place-items-center rounded-full bg-brand-800 text-gold-300 shadow-lift ring-4 ring-brand-800/20 transition hover:scale-105"
      >
        <span className="absolute inset-0 animate-ping rounded-full bg-brand-700/30 motion-reduce:hidden" />
        <Icon name="phone-call" size={24} className="relative" />
        <Tip>Gọi {BRAND.hotline}</Tip>
      </a>
    </div>
  );
}

/** Nút lên đầu trang: hiện khi đã cuộn quá ~1 màn hình; vòng vàng thể hiện phần trang đã đọc. */
function BackToTop() {
  const [progress, setProgress] = React.useState(0);
  const [show, setShow] = React.useState(false);
  React.useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      setShow(y > Math.min(600, window.innerHeight * 0.8));
      setProgress(max > 0 ? Math.min(1, y / max) : 0);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (frame) cancelAnimationFrame(frame); };
  }, []);
  const r = 22;
  const c = 2 * Math.PI * r;
  const toTop = () => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };
  return (
    <button
      type="button"
      onClick={toTop}
      aria-label="Lên đầu trang"
      tabIndex={show ? 0 : -1}
      aria-hidden={show ? undefined : true}
      className={cx(
        'group relative grid h-12 w-12 place-items-center rounded-full bg-white text-brand-800 shadow-lift ring-1 ring-line transition duration-300 hover:bg-cream',
        show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
      )}
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="24" cy="24" r={r} fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="2.5" />
        <circle cx="24" cy="24" r={r} fill="none" stroke="#c8a46a" strokeWidth="2.5" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - progress)} />
      </svg>
      <Icon name="arrow-up" size={20} className="relative transition group-hover:-translate-y-0.5" />
      <Tip>Lên đầu trang</Tip>
    </button>
  );
}

function Tip({ children }: { children: any }) {
  return (
    <span className="pointer-events-none absolute right-[calc(100%+10px)] rounded-lg bg-brand-950 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white opacity-0 transition group-hover:opacity-100">
      {children}
    </span>
  );
}

export function Toasts() {
  const items = useStore(subscribeToasts, getToasts);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4" aria-live="polite">
      {items.map((item) => (
        <div
          key={item.id}
          className={cx(
            'pointer-events-auto flex max-w-md items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lift animate-fade-in',
            item.type === 'err' ? 'bg-wine-600' : item.type === 'ok' ? 'bg-brand-700' : 'bg-brand-950',
          )}
        >
          <Icon name={item.type === 'err' ? 'circle-alert' : item.type === 'ok' ? 'circle-check' : 'info'} size={17} />
          {item.message}
        </div>
      ))}
    </div>
  );
}
