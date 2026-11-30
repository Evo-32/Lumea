'use client';

import { useState } from 'react';
import Link from 'next/link';
import clsx from 'clsx';
import { Gift, Heart, ShoppingBag } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useI18n } from '@/i18n/I18nProvider';
import type { Product } from '@/lib/types';
import { QuantityStepper } from '@/components/ui/QuantityStepper';

export function ProductActions({ product }: { product: Product }) {
  const { t } = useI18n();
  const { addToCart, toggleWishlist, isWishlisted, toggleGiftBoxItem, inGiftBox } = useStore();
  const [qty, setQty] = useState(1);
  const saved = isWishlisted(product.id);
  const boxed = inGiftBox(product.id);
  const soldOut = product.stock <= 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <QuantityStepper value={qty} onChange={setQty} max={Math.min(20, Math.max(1, product.stock))} />
        <button type="button" disabled={soldOut} onClick={() => addToCart(product, qty)} className="btn-primary min-w-48 flex-1 py-3">
          <ShoppingBag className="h-4 w-4" /> {soldOut ? t('common.soldOut') : t('common.addToBag')}
        </button>
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-pressed={saved}
          aria-label={saved ? t('common.removeWishlist') : t('common.saveWishlist')}
          className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card text-accent hover:border-primary-600"
        >
          <Heart className={clsx('h-4 w-4', saved && 'fill-current')} />
        </button>
      </div>
      {product.giftBoxEligible && (
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" onClick={() => toggleGiftBoxItem(product)} aria-pressed={boxed} className={clsx('btn-soft', boxed && 'text-accent')}>
            <Gift className="h-4 w-4" /> {boxed ? t('common.inGiftBox') : t('common.addToGiftBox')}
          </button>
          {boxed && (
            <Link href="/build-box" className="text-sm font-medium text-accent underline-offset-4 hover:underline">
              {t('product.finishCoffret')} →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
