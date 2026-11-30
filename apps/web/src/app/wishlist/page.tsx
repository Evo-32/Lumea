'use client';

import Link from 'next/link';
import { Heart, ShoppingBag, X } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useI18n } from '@/i18n/I18nProvider';
import { ProductVisual } from '@/components/product/ProductVisual';
import { PageHeader } from '@/components/ui/PageHeader';

export default function WishlistPage() {
  const { t, formatPrice } = useI18n();
  const { wishlist, ready, addToCart, toggleWishlist } = useStore();

  return (
    <>
      <PageHeader eyebrow={t('wishlist.eyebrow')} title={t('wishlist.title')} />
      <div className="container-page py-12 md:py-16">
        {ready && wishlist.length === 0 ? (
          <div className="card mx-auto flex max-w-lg flex-col items-center py-16 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-tint text-accent">
              <Heart className="h-6 w-6" />
            </span>
            <h2 className="h-display mt-5 text-2xl">{t('wishlist.emptyTitle')}</h2>
            <p className="mt-2 text-sm text-muted">{t('wishlist.emptyText')}</p>
            <Link href="/shop" className="btn-primary mt-7">{t('wishlist.browse')}</Link>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {wishlist.map((p) => (
              <li key={p.id} className="relative rounded-card border border-line/60 bg-card p-3.5 shadow-soft">
                <button
                  type="button"
                  onClick={() => toggleWishlist(p)}
                  aria-label={`${t('common.removeWishlist')}: ${p.name}`}
                  className="absolute top-6 right-6 z-10 grid h-9 w-9 place-items-center rounded-full bg-card/95 text-muted shadow-soft hover:text-accent"
                >
                  <X className="h-4 w-4" />
                </button>
                <Link href={`/products/${p.slug}`}>
                  <ProductVisual {...p} className="aspect-[6/5] rounded-[1.25rem]" />
                  <p className="mt-4 px-1.5 font-display text-lg font-semibold hover:text-accent">{p.name}</p>
                </Link>
                <div className="mt-4 flex items-center justify-between px-1.5 pb-1">
                  <span className="font-semibold text-accent">{formatPrice(p.price)}</span>
                  <button type="button" onClick={() => addToCart(p)} className="btn-primary px-4 py-2 text-xs">
                    <ShoppingBag className="h-3.5 w-3.5" /> {t('common.add')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
