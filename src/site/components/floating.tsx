// Cụm nút nổi góc phải dưới (chat Zalo, gọi hotline) + thông báo nhanh (toast) — Tailwind.

import { Icon } from '../../components/icon.tsx';
import { BRAND, HOTLINE_HREF, ZALO_HREF } from '../../lib/brand.ts';
import { useStore } from '../../hooks/use-store.ts';
import { getToasts, subscribeToasts } from '../../features/toast/store.ts';
import { cx } from './ui.tsx';

export function ContactDock() {
  return (
    <div className="float-contact fixed right-4 bottom-5 z-[70] flex flex-col items-end gap-3 transition-[bottom] duration-300 print:hidden">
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
