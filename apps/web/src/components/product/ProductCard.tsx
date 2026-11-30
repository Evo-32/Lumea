'use client';

import Link from 'next/link';
import clsx from 'clsx';
import { Gift, Heart, Plus, ShoppingCart } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useI18n } from '@/i18n/I18nProvider';
import type { Product } from '@/lib/types';
import { Stars } from '@/components/ui/Stars';
import { ProductVisual } from './ProductVisual';

/**
 * variant "shop": the Figma shop grid (Add pill + Add to Gift Box)
 * variant "home": the Figma Best Sellers grid (outline Add to Cart)
 */
export function ProductCard({ product, variant = 'shop', priority }: { product: Product; variant?: 'shop' | 'home'; priority?: boolean }) {
  const { t, formatPrice } = useI18n();
  const { addToCart, toggleWishlist, isWishlisted, toggleGiftBoxItem, inGiftBox } = useStore();
  const saved = isWishlisted(product.id);
  const boxed = inGiftBox(product.id);
  const href = `/products/${product.slug}`;

  return (
    <article className="group flex flex-col rounded-card border border-line/60 bg-card p-3.5 shadow-soft transition-shadow duration-300 hover:shadow-[0_14px_34px_-18px_rgb(83_42_117/0.35)]">
      <div className="relative">
        <Link href={href} tabIndex={-1} aria-hidden>
          <ProductVisual
            name={product.name}
            slug={product.slug}
            vessel={product.vessel}
            imageUrl={product.imageUrl}
            priority={priority}
            sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 90vw"
            className={clsx('rounded-[1.25rem]', variant === 'home' ? 'aspect-[4/3]' : 'aspect-[4/3] sm:aspect-[6/5]')}
          />
        </Link>
        {product.badge && (
          <span className="absolute top-3 left-3 rounded-full bg-primary px-2.5 py-1 text-[0.625rem] font-bold tracking-[0.08em] text-white uppercase">
            {product.badge}
          </span>
        )}
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-pressed={saved}
          aria-label={`${saved ? t('common.removeWishlist') : t('common.saveWishlist')}: ${product.name}`}
          className="absolute top-2.5 right-2.5 grid h-9 w-9 place-items-center rounded-full bg-card/95 text-accent shadow-soft transition-transform hover:scale-105"
        >
          <Heart className={clsx('h-4 w-4', saved && 'fill-current')} />
        </button>
      </div>

      <div className="flex flex-1 flex-col px-1.5 pt-4 pb-1">
        <Stars rating={product.rating} reviews={product.reviewCount} label={t('common.rated', { rating: product.rating.toFixed(1) })} />
        <h3 className="mt-2 font-display text-[1.1875rem] leading-snug font-semibold">
          <Link href={href} className="transition-colors hover:text-accent">
            {product.name}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-13 text-muted">{product.tagline}</p>

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-base font-semibold text-accent">{formatPrice(product.price)}</span>
            {variant === 'home' ? (
              <button type="button" onClick={() => addToCart(product)} className="btn-outline px-3.5 py-2 text-xs">
                <ShoppingCart className="h-3.5 w-3.5" /> {t('common.addToCart')}
              </button>
            ) : (
              <button type="button" onClick={() => addToCart(product)} className="btn-primary px-4 py-2 text-xs" aria-label={`${t('common.add')}: ${product.name}`}>
                <Plus className="h-3.5 w-3.5" strokeWidth={2.5} /> {t('common.add')}
              </button>
            )}
          </div>
          {variant === 'shop' && product.giftBoxEligible && (
            <button
              type="button"
              onClick={() => toggleGiftBoxItem(product)}
              aria-pressed={boxed}
              className={clsx('btn-soft mt-3 w-full py-2 text-xs', boxed && 'border-primary-600/50 text-accent')}
            >
              <Gift className="h-3.5 w-3.5" />
              {boxed ? t('common.inGiftBox') : t('common.addToGiftBox')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
