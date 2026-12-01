'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import clsx from 'clsx';
import { ArrowLeft, ArrowRight, Check, Gift, Leaf, Plus, Sparkles, X } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { useI18n } from '@/i18n/I18nProvider';
import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD, GIFT_BOX_SIZE } from '@/lib/config';
import { BOX_EXTRAS, BOX_STYLES, SKIN_TONES } from '@/lib/giftbox';
import type { Product } from '@/lib/types';
import { ProductVisual } from '@/components/product/ProductVisual';

export function BoxBuilder({ products }: { products: Product[] }) {
  const { t, formatPrice } = useI18n();
  const router = useRouter();
  const { giftBox, toggleGiftBoxItem, inGiftBox, setGiftBoxDetails, addGiftBoxToCart } = useStore();
  const [step, setStep] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);

  const chosen = giftBox.products;
  const complete = chosen.length === GIFT_BOX_SIZE;
  const subtotal = chosen.reduce((sum, p) => sum + p.price, 0);
  const delivery = subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0 ? 0 : DELIVERY_FEE;

  const steps = [t('box.step1'), t('box.step2'), t('box.step3'), t('box.step4')];
  const goTo = (n: number) => {
    setStep(n);
    topRef.current?.scrollIntoView({ block: 'start' });
  };
  const toCheckout = () => {
    if (addGiftBoxToCart()) router.push('/checkout');
  };

  return (
    <div ref={topRef} className="container-page scroll-mt-28 pb-16 md:pb-20">
      {/* Stepper */}
      <ol className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 md:grid md:grid-cols-4 md:overflow-visible">
        {steps.map((label, i) => {
          const n = i + 1;
          const done = n < step && (n > 1 || complete);
          const current = n === step;
          return (
            <li key={label} className="min-w-[12rem] flex-1">
              <button
                type="button"
                onClick={() => goTo(n)}
                aria-current={current ? 'step' : undefined}
                className={clsx(
                  'flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors',
                  current ? 'border-primary-600 bg-card shadow-soft' : 'border-line/70 bg-surface hover:border-primary-600/40',
                )}
              >
                <span
                  className={clsx(
                    'grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold',
                    current ? 'bg-primary text-white' : done ? 'bg-tint text-accent' : 'bg-card text-muted',
                  )}
                >
                  {done ? <Check className="h-4 w-4" /> : n}
                </span>
                <span className="leading-tight">
                  <span className="block text-[0.625rem] font-semibold tracking-wide text-subtle uppercase">
                    {current ? t('box.current') : done ? t('box.completed') : t('box.step', { n })}
                  </span>
                  <span className="text-13 font-semibold">{label}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="card">
          <div className="mb-6 flex items-start justify-between gap-4">
            <h2 className="h-display text-[1.375rem] text-accent md:text-[1.5rem]">
              {step === 1 && t('box.chooseTitle', { count: GIFT_BOX_SIZE })}
              {step === 2 && t('box.toneTitle')}
              {step === 3 && t('box.presentationTitle')}
              {step === 4 && t('box.noteTitle')}
            </h2>
            <span className="shrink-0 pt-1.5 text-2xs font-semibold text-subtle uppercase">{t('box.stepOf', { n: step, total: 4 })}</span>
          </div>

          {step === 1 && (
            <>
              <p className="-mt-2 mb-6 text-sm text-muted">
                {t('box.chooseText')} <strong className="text-accent">{t('box.chosen', { n: chosen.length, total: GIFT_BOX_SIZE })}</strong>
              </p>
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {products.map((p) => {
                  const selected = inGiftBox(p.id);
                  const disabled = !selected && complete;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => toggleGiftBoxItem(p)}
                        disabled={disabled}
                        aria-pressed={selected}
                        className={clsx(
                          'w-full rounded-2xl border-2 bg-card p-2.5 text-left transition-colors',
                          selected ? 'border-primary-600' : 'border-line/60 hover:border-primary-600/40',
                          disabled && 'opacity-45',
                        )}
                      >
                        <div className="relative">
                          <ProductVisual name={p.name} slug={p.slug} vessel={p.vessel} imageUrl={p.imageUrl} className="aspect-[5/4] rounded-xl" sizes="200px" />
                          <span className={clsx('absolute top-2 right-2 grid h-7 w-7 place-items-center rounded-full shadow-soft', selected ? 'bg-primary text-white' : 'bg-card text-accent')}>
                            {selected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                          </span>
                        </div>
                        <p className="mt-2.5 px-1 text-13 leading-snug font-semibold">{p.name}</p>
                        <p className="mt-0.5 px-1 pb-1 text-xs font-semibold text-accent">{formatPrice(p.price)}</p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {step === 2 && (
            <>
              <p className="-mt-2 mb-6 text-sm text-muted">{t('box.toneText')}</p>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3" role="radiogroup" aria-label={t('box.step2')}>
                {SKIN_TONES.map((tone) => {
                  const selected = giftBox.skinTone === tone.key;
                  return (
                    <li key={tone.key}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setGiftBoxDetails({ skinTone: tone.key })}
                        className={clsx(
                          'h-full w-full rounded-2xl border-2 p-3.5 text-left transition-colors',
                          selected ? 'border-primary-600 bg-tint' : 'border-line/60 bg-card hover:border-primary-600/40',
                        )}
                      >
                        <span className="block h-12 rounded-xl" style={{ background: tone.color }} />
                        <span className="mt-3 flex items-center justify-between gap-2 text-sm font-semibold">
                          {t(`box.tones.${tone.key}`)}
                          <span className={clsx('grid h-5 w-5 place-items-center rounded-full border', selected ? 'border-primary bg-primary text-white' : 'border-line')}>
                            {selected && <Check className="h-3 w-3" />}
                          </span>
                        </span>
                        <span className="mt-1 block text-xs leading-relaxed text-muted">{t(`box.tones.${tone.key}Text`)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {giftBox.skinTone && (
                <div className="mt-6 flex items-start gap-3 rounded-2xl bg-surface p-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-tint text-accent">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <p className="text-sm">
                    <strong className="text-accent">{t('box.recommended', { name: t(`box.tones.${giftBox.skinTone}`) })}</strong>
                    <span className="block text-xs text-muted">{t('box.recommendedText')}</span>
                  </p>
                </div>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <p className="-mt-2 mb-6 text-sm text-muted">{t('box.presentationText')}</p>
              <ul className="grid grid-cols-2 gap-4 md:grid-cols-4" role="radiogroup" aria-label={t('box.step3')}>
                {BOX_STYLES.map((s) => {
                  const selected = giftBox.boxStyle === s.key;
                  return (
                    <li key={s.key}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setGiftBoxDetails({ boxStyle: s.key })}
                        className={clsx(
                          'h-full w-full rounded-2xl border-2 p-3 text-left transition-colors',
                          selected ? 'border-primary-600 bg-tint' : 'border-line/60 bg-card hover:border-primary-600/40',
                        )}
                      >
                        <span className="rounded-full bg-surface px-2 py-0.5 text-[0.5625rem] font-bold tracking-wide text-accent uppercase">
                          {t(`box.styles.${s.tag}`)}
                        </span>
                        <span className="mt-3 grid h-14 place-items-center rounded-xl" style={{ background: s.color, color: s.ink }}>
                          <Gift className="h-5 w-5" />
                        </span>
                        <span className="mt-3 block text-13 font-semibold">{t(`box.styles.${s.key}`)}</span>
                        <span className="mt-1 block text-[0.6875rem] leading-relaxed text-muted">{t(`box.styles.${s.key}Text`)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <h3 className="mt-8 mb-3 text-2xs font-bold tracking-[0.1em] text-accent uppercase">{t('box.finishing')}</h3>
              <ul className="grid gap-3 sm:grid-cols-2">
                {BOX_EXTRAS.map((key) => {
                  const on = giftBox.extras.includes(key);
                  return (
                    <li key={key}>
                      <label className="flex h-full cursor-pointer items-start gap-3 rounded-2xl border border-line/60 bg-surface p-4">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => setGiftBoxDetails({ extras: on ? giftBox.extras.filter((x) => x !== key) : [...giftBox.extras, key] })}
                          className="mt-0.5 h-4 w-4 accent-primary-600"
                        />
                        <span>
                          <span className="block text-13 font-semibold">{t(`box.extras.${key}`)}</span>
                          <span className="block text-xs text-muted">{t(`box.extras.${key}Text`)}</span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {step === 4 && (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <p className="text-sm text-muted">{t('box.noteText')}</p>
                <label className="block">
                  <span className="label">{t('box.monogram')}</span>
                  <input
                    className="field tracking-[0.3em] uppercase"
                    maxLength={3}
                    value={giftBox.monogram}
                    onChange={(e) => setGiftBoxDetails({ monogram: e.target.value.replace(/[^a-z]/gi, '') })}
                    placeholder="ABC"
                    autoComplete="off"
                  />
                </label>
                <label className="block">
                  <span className="label">
                    {t('box.message')} <span className="font-normal text-subtle">({t('common.optional')})</span>
                  </span>
                  <textarea
                    className="field min-h-28"
                    maxLength={240}
                    value={giftBox.message}
                    onChange={(e) => setGiftBoxDetails({ message: e.target.value })}
                    placeholder={t('box.messagePlaceholder')}
                  />
                  <span className="mt-1 block text-right text-2xs text-subtle">{giftBox.message.length}/240</span>
                </label>
              </div>
              <div>
                <p className="label">{t('box.preview')}</p>
                <div className="relative flex min-h-56 flex-col justify-between rounded-2xl border border-line bg-[#fbf6ee] p-6 text-[#3b2a45] shadow-soft">
                  <span className="font-display text-2xl tracking-[0.3em] text-[#9a7a2e]">{giftBox.monogram.toUpperCase() || 'L ✦ M'}</span>
                  <p className="font-display text-lg leading-relaxed italic">“{giftBox.message || t('box.messagePlaceholder')}”</p>
                  <span className="self-end text-2xs tracking-[0.2em] uppercase opacity-60">LUMEA</span>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 flex items-center justify-between gap-4 border-t border-line/60 pt-6">
            {step > 1 ? (
              <button type="button" onClick={() => goTo(step - 1)} className="btn-outline">
                <ArrowLeft className="h-4 w-4" /> {t('common.back')}
              </button>
            ) : (
              <span />
            )}
            {step < 4 ? (
              <button type="button" onClick={() => goTo(step + 1)} className="btn-primary px-6">
                {t('common.continue')} <ArrowRight className="h-4 w-4" />
              </button>
            ) : complete ? (
              <button type="button" onClick={toCheckout} className="btn-primary px-6">
                {t('box.proceed')} <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              // Box not full yet: send them back to finish choosing products
              <button type="button" onClick={() => goTo(1)} className="btn-primary px-6">
                {t('box.needMore', { n: GIFT_BOX_SIZE - chosen.length })} <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>

        {/* Summary */}
        <aside className="card h-fit space-y-5 lg:sticky lg:top-28">
          <div className="flex items-start justify-between gap-3">
            <h2 className="h-display text-xl">{t('box.summary')}</h2>
            <span className="shrink-0 rounded-full bg-tint px-2.5 py-1 text-2xs font-semibold text-accent">
              {t('box.curated', { n: chosen.length })}
            </span>
          </div>
          <ol className="space-y-3">
            {Array.from({ length: GIFT_BOX_SIZE }).map((_, i) => {
              const p = chosen[i];
              return (
                <li key={p?.id ?? `empty-${i}`} className={clsx('flex items-center gap-3 rounded-xl', !p && 'border border-dashed border-line px-3 py-3 text-xs text-subtle')}>
                  {p ? (
                    <>
                      <ProductVisual name={p.name} slug={p.slug} vessel={p.vessel} imageUrl={p.imageUrl} className="h-11 w-11 shrink-0 rounded-lg" sizes="44px" />
                      <span className="min-w-0 flex-1 truncate text-13 font-medium">{p.name}</span>
                      <span className="text-xs font-semibold text-accent">{formatPrice(p.price)}</span>
                      <button type="button" onClick={() => toggleGiftBoxItem(p)} aria-label={`${t('common.remove')}: ${p.name}`} className="text-subtle hover:text-accent">
                        <X className="h-4 w-4" />
                      </button>
                    </>
                  ) : (
                    <span>{t('box.empty')} {i + 1}</span>
                  )}
                </li>
              );
            })}
          </ol>
          <dl className="space-y-2 rounded-2xl border border-line/60 bg-surface p-4 text-13">
            <div className="flex justify-between">
              <dt className="text-muted">{t('box.subtotal')}</dt>
              <dd>{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">{t('box.courier')}</dt>
              <dd className="font-medium text-accent">{delivery ? formatPrice(delivery) : t('common.complimentary')}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt className="font-display text-lg">{t('box.total')}</dt>
              <dd className="font-display text-xl text-accent">{formatPrice(subtotal + delivery)}</dd>
            </div>
          </dl>
          <button type="button" onClick={complete ? toCheckout : () => goTo(1)} className="btn-primary w-full py-3">
            {complete ? t('box.proceed') : t('box.needMore', { n: GIFT_BOX_SIZE - chosen.length })} <ArrowRight className="h-4 w-4" />
          </button>
          <Link href="/shop" className="btn-outline w-full">
            {t('box.keepBrowsing')}
          </Link>
          <p className="flex items-center gap-2 text-xs text-muted">
            <Leaf className="h-3.5 w-3.5 shrink-0 text-accent" /> {t('box.eco')}
          </p>
        </aside>
      </div>
    </div>
  );
}
