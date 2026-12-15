// Khối giao diện dùng chung của site khách (Tailwind).

import { Icon } from '../../components/icon.tsx';
import { BRAND, LOGO_RATIO, LOGO_URL } from '../../lib/brand.ts';

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

export function Container({ className = '', id, children }: { className?: string; id?: string; children?: any }) {
  return <div id={id} className={cx('mx-auto w-full max-w-[1240px] px-4', className)}>{children}</div>;
}

/** Logo: ô trắng bo góc chứa logo đầu nai (giống khung logo trên slide) + chữ NHUNG VIỆT. */
export function BrandLockup({ light = true, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-3">
      <span className="grid shrink-0 place-items-center rounded-xl bg-white p-1.5 shadow-[0_8px_20px_rgba(40,8,7,0.3)]">
        <img src={LOGO_URL} alt="" width={LOGO_RATIO.width} height={LOGO_RATIO.height} className={compact ? 'h-9 w-auto' : 'h-9 w-auto sm:h-11'} />
      </span>
      <span className="grid min-w-0 leading-none">
        <span
          className={cx(
            'font-display font-bold tracking-[0.08em] uppercase',
            compact ? 'text-lg' : 'text-lg sm:text-[22px]',
            light ? 'bg-gradient-to-r from-gold-100 via-gold-300 to-gold-400 bg-clip-text text-transparent' : 'text-brand-800',
          )}
        >
          {BRAND.wordmark}
        </span>
        <span className={cx('mt-1 truncate text-[9.5px] font-bold tracking-[0.12em] uppercase', light ? 'text-white/65' : 'text-gold-600')}>
          {BRAND.tagline}
        </span>
      </span>
    </span>
  );
}

export function Breadcrumb({ items }: { items: [string, string?][] }) {
  return (
    <nav aria-label="Đường dẫn" className="mb-4 flex flex-wrap items-center gap-1.5 text-[12.5px] text-stone-500">
      <a href="/" className="hover:text-brand-800">Trang chủ</a>
      {items.map(([label, href], index) => (
        <React.Fragment key={label + index}>
          <Icon name="chevron-right" size={13} className="text-stone-400" />
          {href ? <a href={href} className="hover:text-brand-800">{label}</a> : <span className="text-ink">{label}</span>}
        </React.Fragment>
      ))}
    </nav>
  );
}

/** Tiêu đề khu vực theo phong cách slide: kicker vàng đồng, tiêu đề chữ có chân xanh rêu. */
export function SectionHead({ kicker, title, sub, action, center = false, light = false }: {
  kicker?: string; title: string; sub?: string; action?: any; center?: boolean; light?: boolean;
}) {
  return (
    <div className={cx('mb-7 flex gap-4', center ? 'flex-col items-center text-center' : 'flex-wrap items-end justify-between')}>
      <div className={cx('max-w-2xl', center && 'flex flex-col items-center')}>
        {kicker ? <span className={cx('kicker', light && 'text-gold-300')}>{kicker}</span> : null}
        <span className={cx('gold-rule mt-2.5 mb-3', light && 'bg-gold-400')} />
        <h2 className={cx('section-title', light && 'text-white')}>{title}</h2>
        {sub ? <p className={cx('mt-2.5 text-[15px]', light ? 'text-white/75' : 'text-stone-600')}>{sub}</p> : null}
      </div>
      {action || null}
    </div>
  );
}

/** Dải logo chạy ngang vô tận: nhân đôi danh sách, dịch -50% rồi lặp lại. */
export function LogoMarquee({ logos, duration = 40, className = '' }: {
  logos: { name: string; src: string }[]; duration?: number; className?: string;
}) {
  const item = (logo: { name: string; src: string }, hidden: boolean, key: string) => (
    <li key={key} title={logo.name} aria-hidden={hidden || undefined} className="mr-4 flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-white p-1.5 sm:mr-5 sm:h-24 sm:w-40">
      <img src={logo.src} alt={hidden ? '' : logo.name} loading="lazy" draggable={false} className="h-full w-full rounded-md object-contain" />
    </li>
  );
  return (
    <div
      className={cx('marquee relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)]', className)}
      style={{ ['--marquee-duration' as any]: duration + 's' }}
    >
      <ul className="marquee-track flex w-max animate-marquee py-2" aria-label="Đối tác">
        {logos.map((l) => item(l, false, l.name))}
        {logos.map((l) => item(l, true, l.name + '-2'))}
      </ul>
    </div>
  );
}

/** Xem ảnh tài liệu phóng to: Esc để đóng, ← → để chuyển. */
export function DocZoom({ images, index, title, onChange, onClose }: {
  images: string[]; index: number; title: string; onChange: (i: number) => void; onClose: () => void;
}) {
  const count = images.length;
  const go = (i: number) => onChange(((i % count) + count) % count);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; };
  }, [index, count]);
  const nav = 'grid h-12 w-12 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25';
  return (
    <div className="fixed inset-0 z-[80] flex animate-fade-in flex-col items-center justify-center gap-4 bg-black/85 p-4" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <img src={images[index]} alt={title + ' ' + (index + 1)} className="max-h-[78vh] w-auto max-w-full rounded-lg bg-white shadow-2xl" onClick={(e: any) => e.stopPropagation()} />
      <div className="flex items-center gap-4 text-white" onClick={(e: any) => e.stopPropagation()}>
        {count > 1 ? <button type="button" className={nav} aria-label="Tài liệu trước" onClick={() => go(index - 1)}><Icon name="chevron-left" size={22} /></button> : null}
        <span className="min-w-[150px] text-center text-sm"><b className="block">{title}</b>{index + 1} / {count}</span>
        {count > 1 ? <button type="button" className={nav} aria-label="Tài liệu sau" onClick={() => go(index + 1)}><Icon name="chevron-right" size={22} /></button> : null}
      </div>
      <button type="button" className={cx(nav, 'absolute top-4 right-4 h-11 w-11')} aria-label="Đóng" onClick={onClose}><Icon name="x" size={22} /></button>
    </div>
  );
}

export function Loading({ text = 'Đang tải…' }: { text?: string }) {
  return (
    <div role="status" className="grid min-h-[40vh] place-items-center">
      <div className="flex flex-col items-center gap-3 text-sm text-brand-700">
        <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-brand-100 border-t-gold-500" />
        {text}
      </div>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Container className="py-16">
      <div className="mx-auto max-w-md rounded-2xl border border-line bg-white p-8 text-center shadow-card">
        <Icon name="triangle-alert" size={36} className="mx-auto text-wine-600" />
        <h2 className="mt-3 text-lg font-bold">Không tải được nội dung</h2>
        <p className="mt-1.5 text-sm text-stone-500">{message}</p>
        <button type="button" className="btn btn-outline mt-5" onClick={onRetry || (() => location.reload())}>
          Tải lại
        </button>
      </div>
    </Container>
  );
}

export function Empty({ icon = 'package-search', title, sub, action }: { icon?: string; title: string; sub?: string; action?: any }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white/60 px-6 py-12 text-center">
      <Icon name={icon} size={38} className="mx-auto text-brand-400" />
      <h3 className="mt-3 font-bold">{title}</h3>
      {sub ? <p className="mt-1 text-sm text-stone-500">{sub}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/** Khung đầu trang con: nền xanh rêu, tiêu đề chữ có chân, vạch vàng đồng (giống slide). */
export function PageHero({ kicker, title, sub, crumbs, image }: {
  kicker?: string; title: string; sub?: string; crumbs: [string, string?][]; image?: string;
}) {
  return (
    <section className="relative overflow-hidden bg-brand-800 text-white">
      {image ? <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" /> : null}
      <div className="absolute inset-0 bg-[radial-gradient(600px_260px_at_90%_0%,rgba(200,164,106,0.25),transparent_70%)]" />
      <Container className="relative py-10 sm:py-14">
        <nav aria-label="Đường dẫn" className="mb-5 flex flex-wrap items-center gap-1.5 text-[12.5px] text-white/60">
          <a href="/" className="hover:text-white">Trang chủ</a>
          {crumbs.map(([label, href], index) => (
            <React.Fragment key={label + index}>
              <Icon name="chevron-right" size={13} />
              {href ? <a href={href} className="hover:text-white">{label}</a> : <span className="text-white/90">{label}</span>}
            </React.Fragment>
          ))}
        </nav>
        {kicker ? <span className="kicker text-gold-300">{kicker}</span> : null}
        <span className="gold-rule mt-2.5 mb-3 bg-gold-400" />
        <h1 className="max-w-3xl font-display text-[30px] leading-tight font-bold sm:text-[40px]">{title}</h1>
        {sub ? <p className="mt-3 max-w-2xl text-[15.5px] text-white/80">{sub}</p> : null}
      </Container>
      <div className="h-1 bg-gradient-to-r from-gold-500 via-gold-300 to-gold-500" />
    </section>
  );
}

/** Giá: 0 → "Liên hệ báo giá". */
export function PriceTag({ price, priceOld, large = false }: { price: number; priceOld?: number | null; large?: boolean }) {
  if (!(price > 0)) {
    return <span className={cx('font-bold text-wine-600', large ? 'text-2xl' : 'text-[15px]')}>Liên hệ báo giá</span>;
  }
  const fmt = (n: number) => Math.round(n).toLocaleString('vi-VN') + '₫';
  return (
    <span className="inline-flex flex-wrap items-baseline gap-2">
      <span className={cx('font-bold text-wine-600', large ? 'text-3xl' : 'text-base')}>{fmt(price)}</span>
      {priceOld && priceOld > price ? <span className="text-sm text-stone-400 line-through">{fmt(priceOld)}</span> : null}
    </span>
  );
}
