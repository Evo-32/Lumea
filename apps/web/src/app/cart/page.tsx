'use client';

import Link from 'next/link';
import { ArrowRight, Gift, ShoppingBag, Trash2, Truck } from 'lucide-react';
import { lineKey, linePrice, useStore } from '@/context/StoreContext';
import { useI18n } from '@/i18n/I18nProvider';
import { FREE_DELIVERY_THRESHOLD } from '@/lib/config';
import { ProductVisual } from '@/components/product/ProductVisual';
import { CoffretVisual } from '@/components/shop/CoffretVisual';
import { PageHeader } from '@/components/ui/PageHeader';
import { QuantityStepper } from '@/components/ui/QuantityStepper';

export default function CartPage() {
  const { t, formatPrice } = useI18n();
  const { cart, ready, setQuantity, removeLine, subtotal, deliveryFee, total } = useStore();
  const remaining = FREE_DELIVERY_THRESHOLD - subtotal;

  return (
    <>
      <PageHeader eyebrow={t('cart.eyebrow')} title={t('cart.title')} />
      <div className="container-page py-12 md:py-16">
        {!ready ? (
          <div className="h-48 animate-pulse rounded-tile bg-surface" />
        ) : cart.length === 0 ? (
          <div className="card mx-auto flex max-w-lg flex-col items-center py-16 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-tint text-accent">
              <ShoppingBag className="h-6 w-6" />
            </span>
            <h2 className="h-display mt-5 text-2xl">{t('cart.emptyTitle')}</h2>
            <p className="mt-2 text-sm text-muted">{t('cart.emptyText')}</p>
            <Link href="/shop" className="btn-primary mt-7">{t('cart.explore')}</Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-12">
            <ul className="divide-y divide-line/70 rounded-tile border border-line/60 bg-card px-5 shadow-soft md:px-7">
              {cart.map((line) => (
                <li key={lineKey(line)} className="flex gap-4 py-5 md:gap-5">
                  {line.type === 'product' ? (
                    <>
                      <Link href={`/products/${line.product.slug}`} className="shrink-0">
                        <ProductVisual {...line.product} className="h-20 w-20 rounded-xl md:h-24 md:w-24" sizes="96px" />
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-4">
                          <Link href={`/products/${line.product.slug}`} className="font-display text-[1.0625rem] font-semibold hover:text-accent">
                            {line.product.name}
                          </Link>
                          <p className="shrink-0 font-semibold text-accent">{formatPrice(linePrice(line))}</p>
                        </div>
                        <p className="text-xs text-muted">
                          {formatPrice(line.product.price)} {t('common.each')}
                        </p>
                        <div className="mt-auto flex items-center justify-between pt-3">
                          <QuantityStepper value={line.quantity} onChange={(q) => setQuantity(line.product.id, q)} />
                          <RemoveButton label={t('common.remove')} onClick={() => removeLine(lineKey(line))} />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <CoffretVisual className="h-20 w-20 shrink-0 overflow-hidden rounded-xl md:h-24 md:w-24" />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-4">
                          <p className="flex items-center gap-2 font-display text-[1.0625rem] font-semibold">
                            <Gift className="h-4 w-4 text-accent" /> {t('cart.coffret')}
                          </p>
                          <p className="shrink-0 font-semibold text-accent">{formatPrice(line.price)}</p>
                        </div>
                        <p className="text-xs leading-relaxed text-muted">{line.products.map((p) => p.name).join(' · ')}</p>
                        {(line.monogram || line.message) && (
                          <p className="mt-1 text-xs text-secondary">
                            {line.monogram && <>{t('cart.monogram')}: <strong>{line.monogram}</strong></>}
                            {line.monogram && line.message && ' · '}
                            {line.message && <>{t('cart.card')}: “{line.message}”</>}
                          </p>
                        )}
                        <div className="mt-auto flex justify-end pt-3">
                          <RemoveButton label={t('common.remove')} onClick={() => removeLine(line.id)} />
                        </div>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>

            <aside className="card h-fit space-y-5 lg:sticky lg:top-28">
              <h2 className="h-display text-xl">{t('cart.summary')}</h2>
              <div className="rounded-2xl bg-surface p-4">
                <p className="flex items-center gap-2 text-xs text-muted">
                  <Truck className="h-4 w-4 text-accent" />
                  {remaining > 0 ? t('cart.freeDeliveryLeft', { amount: formatPrice(remaining) }) : t('cart.freeDeliveryUnlocked')}
                </p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100))}>
                  <div className="h-full rounded-full bg-primary-600" style={{ width: `${Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100)}%` }} />
                </div>
              </div>
              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">{t('cart.subtotal')}</dt>
                  <dd className="font-medium">{formatPrice(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">{t('cart.delivery')}</dt>
                  <dd className="font-medium">{deliveryFee === 0 ? t('common.free') : formatPrice(deliveryFee)}</dd>
                </div>
                <div className="flex items-baseline justify-between border-t border-line pt-3">
                  <dt className="font-semibold">{t('cart.total')}</dt>
                  <dd className="font-display text-xl text-accent">{formatPrice(total)}</dd>
                </div>
              </dl>
              <Link href="/checkout" className="btn-primary w-full py-3">
                {t('cart.checkout')} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/shop" className="block text-center text-sm font-medium text-accent hover:underline">
                {t('common.continueShopping')}
              </Link>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium text-muted hover:text-red-600 dark:hover:text-red-400">
      <Trash2 className="h-3.5 w-3.5" /> {label}
    </button>
  );
}
