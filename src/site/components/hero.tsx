// Banner trang chủ: slider lớn bên trái (banner "hero" trong /admin/banner) + 2 thẻ bên phải (banner "side":
// Quà tặng doanh nghiệp, KOC & Cộng tác viên). Slider tự chuyển 6 giây/lần, dừng khi rê chuột / focus,
// vuốt được trên điện thoại, không tự chạy khi người dùng bật "giảm chuyển động".

import { Icon } from '../../components/icon.tsx';
import { HERO } from '../../constants/nv-content.ts';
import type { Banner } from '../api.ts';
import { Container, cx } from './ui.tsx';

const INTERVAL = 6000;

const FALLBACK_SLIDE: Banner = {
  id: 'fallback', placement: 'hero', eyebrow: HERO.eyebrow, title: HERO.title, sub: HERO.sub, image: HERO.image,
  tone: 'red', icon: '', cta: [{ label: 'Xem sản phẩm', href: '/san-pham' }, { label: 'Yêu cầu báo giá', href: '/yeu-cau-bao-gia' }],
};

/** Vị trí ảnh nền theo slide — giữ phần đẹp nhất của ảnh khi bị cắt. */
const focusOf = (image: string) =>
  /cach-dung/.test(image) ? 'object-[70%_50%]' : /trang-trai/.test(image) ? 'object-[30%_60%]' : 'object-center';

export function Hero({ hero, side }: { hero: Banner[]; side: Banner[] }) {
  const slides = hero.length ? hero : [FALLBACK_SLIDE];
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const touchX = React.useRef(0);
  const count = slides.length;
  const go = (i: number) => setIndex(((i % count) + count) % count);

  React.useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setTimeout(() => go(index + 1), INTERVAL);
    return () => window.clearTimeout(timer);
  }, [index, paused, count]);

  const slide = slides[index] || slides[0];

  return (
    <Container className="pt-4 sm:pt-6">
      <h1 className="sr-only">Nhung Việt — Nhung nai Mật ong Đông trùng hạ thảo</h1>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(300px,370px)]">
        {/* slider */}
        <section
          aria-roledescription="carousel"
          aria-label="Banner nổi bật"
          className="relative isolate flex min-h-[440px] overflow-hidden rounded-3xl bg-brand-950 text-white shadow-card sm:min-h-[470px]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          onTouchStart={(e: any) => { touchX.current = e.touches[0].clientX; }}
          onTouchEnd={(e: any) => {
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1));
          }}
        >
          {slides.map((s, i) => (
            <div key={s.id} aria-hidden={i !== index} className={cx('absolute inset-0 -z-10 transition-opacity duration-700', i === index ? 'opacity-100' : 'opacity-0')}>
              {s.image ? (
                <img
                  src={s.image}
                  alt=""
                  loading={i === 0 ? 'eager' : 'lazy'}
                  className={cx('h-full w-full object-cover transition-transform duration-[7000ms] ease-out', focusOf(s.image), i === index ? 'scale-105' : 'scale-100')}
                />
              ) : null}
            </div>
          ))}
          {/* lớp phủ đỏ đô để chữ luôn đọc được */}
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-950/95 via-brand-900/75 to-brand-900/5" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-950/70 via-transparent to-transparent sm:hidden" />

          <div key={slide.id} className="flex max-w-[640px] flex-col justify-center p-7 pb-20 animate-fade-in sm:p-12 sm:pb-20">
            {slide.eyebrow ? (
              <span className="flex items-center gap-3 text-sm font-semibold text-gold-200">
                <span className="flex h-[3px] w-9 overflow-hidden rounded-full" aria-hidden="true">
                  <i className="flex-1 bg-gold-400" /><i className="flex-1 bg-wine-500" /><i className="flex-1 bg-moss-400" />
                </span>
                {slide.eyebrow}
              </span>
            ) : null}
            <h2 className="mt-4 font-display text-[30px] leading-[1.12] font-extrabold tracking-[-0.02em] text-balance sm:text-[44px] lg:text-[50px]">
              {slide.title}
            </h2>
            {slide.sub ? <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-white/80 sm:text-[17px]">{slide.sub}</p> : null}
            {slide.cta.length ? (
              <div className="mt-7 flex flex-wrap gap-3">
                {slide.cta.map((c, i) => (
                  <a key={c.href} href={c.href} className={cx('btn btn-lg', i === 0 ? 'btn-gold' : 'btn-ghost-light')}>
                    {c.label} {i === 0 ? <Icon name="arrow-right" size={17} /> : null}
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          {count > 1 ? (
            <div className="absolute inset-x-7 bottom-6 flex items-center justify-between sm:inset-x-12">
              <div className="flex items-center gap-2" role="tablist" aria-label="Chọn banner">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={i === index}
                    aria-label={'Banner ' + (i + 1)}
                    onClick={() => go(i)}
                    className={cx('h-2 rounded-full transition-all', i === index ? 'w-8 bg-gold-300' : 'w-2 bg-white/45 hover:bg-white/80')}
                  />
                ))}
              </div>
              <div className="hidden gap-2 sm:flex">
                <button type="button" aria-label="Banner trước" onClick={() => go(index - 1)} className="grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-white/10 backdrop-blur transition hover:bg-white/20">
                  <Icon name="chevron-left" size={18} />
                </button>
                <button type="button" aria-label="Banner sau" onClick={() => go(index + 1)} className="grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-white/10 backdrop-blur transition hover:bg-white/20">
                  <Icon name="chevron-right" size={18} />
                </button>
              </div>
            </div>
          ) : null}
        </section>

        {/* thẻ bên phải */}
        {side.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-2">
            {side.map((card) => <SideCard key={card.id} card={card} />)}
          </div>
        ) : null}
      </div>
    </Container>
  );
}

const TONES: Record<string, string> = {
  red: 'from-brand-600 via-brand-700 to-brand-900',
  green: 'from-moss-500 via-moss-600 to-moss-800',
  gold: 'from-gold-400 via-gold-500 to-gold-700',
  dark: 'from-brand-900 via-brand-950 to-black',
};

function SideCard({ card }: { card: Banner }) {
  const cta = card.cta[0];
  const Tag: any = cta ? 'a' : 'div';
  return (
    <Tag
      href={cta ? cta.href : undefined}
      className={cx('group relative isolate flex min-h-[190px] flex-col justify-center overflow-hidden rounded-3xl bg-gradient-to-br p-7 text-white shadow-card transition hover:-translate-y-0.5 hover:shadow-lift', TONES[card.tone] || TONES.red)}
    >
      {/* họa tiết */}
      <span aria-hidden="true" className="absolute -top-16 -right-10 -z-10 h-44 w-44 rounded-full bg-white/10" />
      {card.icon ? (
        <Icon name={card.icon} size={112} className="absolute -right-3 -bottom-4 -z-10 text-white/15 transition group-hover:scale-110 group-hover:text-white/20" />
      ) : null}
      <h2 className="font-display text-[21px] leading-snug font-bold">{card.title}</h2>
      {card.sub ? <p className="mt-1.5 max-w-[260px] text-[14.5px] text-white/85">{card.sub}</p> : null}
      {cta ? (
        <span className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-bold">
          {cta.label} <Icon name="arrow-right" size={16} className="transition group-hover:translate-x-1" />
        </span>
      ) : null}
    </Tag>
  );
}
