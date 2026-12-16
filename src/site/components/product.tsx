// Thẻ sản phẩm + lưới sản phẩm. Không có giỏ hàng: nút trên thẻ mở form yêu cầu báo giá cho sản phẩm đó.

import { Icon } from '../../components/icon.tsx';
import type { Product } from '../api.ts';
import { PriceTag } from './ui.tsx';
import { addToCart } from '../cart.ts';

export function productHref(product: Product): string {
  return '/san-pham/' + encodeURIComponent(product.id);
}

export function ProductCard({ product }: { product: Product }) {
  const href = productHref(product);
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition duration-200 hover:-translate-y-1 hover:shadow-lift">
      <a href={href} className="relative block aspect-square overflow-hidden bg-cream" aria-label={product.name}>
        <img
          src={product.thumb}
          alt={product.name}
          width={360}
          height={360}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
        />
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {product.discountPercent > 0 ? (
            <span className="rounded-md bg-wine-600 px-2 py-0.5 text-xs font-bold text-white">-{product.discountPercent}%</span>
          ) : null}
          {product.badge ? (
            <span className="rounded-md bg-brand-800 px-2 py-0.5 text-[11px] font-bold tracking-wide text-gold-200 uppercase">{product.badge}</span>
          ) : null}
        </div>
      </a>
      <div className="flex flex-1 flex-col p-4">
        <span className="text-xs font-semibold text-gold-600">{product.brand}</span>
        <a href={href} className="mt-1 line-clamp-2 min-h-[2.8em] text-[15px] leading-snug font-semibold text-ink hover:text-brand-800">
          {product.name}
        </a>
        {product.short ? <p className="mt-1.5 line-clamp-2 text-[13px] text-stone-500">{product.short}</p> : null}
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <PriceTag price={product.price} priceOld={product.priceOld} />
          {product.price > 0 ? (
            <button
              type="button"
              onClick={() => addToCart(product)}
              aria-label={'Thêm ' + product.name + ' vào giỏ'}
              title="Thêm vào giỏ"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-800 text-gold-300 transition hover:scale-105 hover:bg-brand-900 active:scale-95"
            >
              <Icon name="shopping-bag" size={17} />
            </button>
          ) : (
            <a
              href={'/yeu-cau-bao-gia?sp=' + encodeURIComponent(product.id)}
              aria-label={'Yêu cầu báo giá ' + product.name}
              title="Yêu cầu báo giá"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-brand-800 text-brand-800 transition hover:bg-brand-800 hover:text-white"
            >
              <Icon name="file-text" size={16} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ items, columns = 4 }: { items: Product[]; columns?: 3 | 4 }) {
  if (!items.length) return null;
  return (
    <div className={'grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 ' + (columns === 4 ? 'lg:grid-cols-4' : '')}>
      {items.map((product) => <ProductCard key={product.id} product={product} />)}
    </div>
  );
}
