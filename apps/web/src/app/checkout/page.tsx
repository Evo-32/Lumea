'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { ArrowRight, Fingerprint, Leaf, Lock, MapPin, MessageCircle, PenLine, Smartphone, Sparkles, Tag, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { lineKey, linePrice, useStore, type CartLine } from '@/context/StoreContext';
import { useI18n } from '@/i18n/I18nProvider';
import { ApiError, createOrder, errorMessage, validatePromo } from '@/lib/api';
import { LAST_ORDER_KEY } from '@/lib/config';
import { BOX_STYLES, SKIN_TONES } from '@/lib/giftbox';
import en from '@/i18n/messages/en';
import type { MobileProvider, PaymentMethod } from '@/lib/types';
import { ProductVisual } from '@/components/product/ProductVisual';
import { CoffretVisual } from '@/components/shop/CoffretVisual';

/** Checkout — Figma "Html → Body 3:2" (express pills, payment accordion, order review). */
export default function CheckoutPage() {
  const router = useRouter();
  const { t, formatPrice } = useI18n();
  const { user, token } = useAuth();
  const { cart, ready, subtotal, deliveryFee, clearCart } = useStore();
  const phoneRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({ customerName: '', email: '', phone: '', address: '', city: 'Kigali', notes: '', buyerTin: '' });
  const [method, setMethod] = useState<PaymentMethod>('MOBILE_MONEY');
  const [provider, setProvider] = useState<MobileProvider>('MTN');
  const [payDigits, setPayDigits] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<{ code: string; percent: number } | null>(null);
  const [promoError, setPromoError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    setForm((f) => ({ ...f, customerName: f.customerName || user.name, email: f.email || user.email, phone: f.phone || (user.phone ?? '') }));
    if (user.phone) setPayDigits((d) => d || toLocalDigits(user.phone!));
  }, [user]);

  const discount = promo ? Math.round((subtotal * promo.percent) / 100) : 0;
  const total = subtotal - discount + deliveryFee;
  const itemCount = cart.reduce((n, l) => n + (l.type === 'product' ? l.quantity : 1), 0);
  const hasBox = cart.some((l) => l.type === 'box');

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const express = (m: PaymentMethod, p?: MobileProvider) => {
    setMethod(m);
    if (p) {
      setProvider(p);
      setTimeout(() => phoneRef.current?.focus(), 50);
    }
  };

  const applyPromo = async () => {
    setPromoError('');
    try {
      const res = await validatePromo(promoInput, subtotal);
      setPromo({ code: res.code, percent: res.percent });
      setPromoInput('');
    } catch (err) {
      setPromoError(err instanceof ApiError ? t('checkout.promoInvalid') : t('errors.network'));
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const order = await createOrder(
        {
          ...form,
          notes: form.notes || undefined,
          buyerTin: form.buyerTin || undefined,
          paymentMethod: method,
          paymentProvider: method === 'MOBILE_MONEY' ? provider : undefined,
          paymentPhone: method === 'MOBILE_MONEY' ? `+250${payDigits}` : undefined,
          promoCode: promo?.code,
          items: cart.flatMap((l) => (l.type === 'product' ? [{ productId: l.product.id, quantity: l.quantity }] : [])),
          giftBoxes: cart.flatMap((l) => (l.type === 'box' ? [boxPayload(l)] : [])),
        },
        token,
      );
      sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
      clearCart();
      router.push(`/order/${order.number}`);
    } catch (err) {
      setError(errorMessage(err, t('errors.network')));
      setSubmitting(false);
    }
  };

  if (ready && cart.length === 0 && !submitting) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="h-display text-3xl">{t('checkout.title')}</h1>
        <p className="mt-3 text-muted">{t('checkout.emptyBag')}</p>
        <Link href="/shop" className="btn-primary mt-8">{t('cart.explore')}</Link>
      </div>
    );
  }

  const ctaLabel =
    method === 'MOBILE_MONEY'
      ? t(provider === 'MTN' ? 'checkout.sendMomo' : 'checkout.sendAirtel', { amount: formatPrice(total) })
      : method === 'CARD'
        ? t('checkout.payCard', { amount: formatPrice(total) })
        : t('checkout.confirmCash', { amount: formatPrice(total) });

  return (
    <form onSubmit={onSubmit} className="container-page grid gap-8 py-10 md:py-14 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-12">
      <h1 className="sr-only">{t('checkout.title')}</h1>

      {/* ---------- Left column ---------- */}
      <div className="space-y-6">
        {!user && (
          <p className="rounded-2xl bg-surface px-5 py-3.5 text-sm text-muted">
            {t('checkout.signInHint', { link: '\u0000' })
              .split('\u0000')
              .map((part, i) =>
                i === 0 ? (
                  part
                ) : (
                  <span key={i}>
                    <Link href="/account?next=/checkout" className="font-semibold text-accent hover:underline">
                      {t('checkout.signInLink')}
                    </Link>
                    {part}
                  </span>
                ),
              )}
          </p>
        )}

        {/* Express strip */}
        <section className="card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="eyebrow text-accent">{t('checkout.express')}</h2>
            <span className="text-xs text-muted">{t('checkout.fastest')}</span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            <ExpressButton active={method === 'MOBILE_MONEY' && provider === 'MTN'} onClick={() => express('MOBILE_MONEY', 'MTN')} className="bg-[#fff3c4] text-[#5c4300] dark:bg-[#ffcc00] dark:text-[#2b2000]">
              {t('checkout.mtn')}
            </ExpressButton>
            <ExpressButton active={method === 'MOBILE_MONEY' && provider === 'AIRTEL'} onClick={() => express('MOBILE_MONEY', 'AIRTEL')} className="bg-[#fde2e4] text-[#861217] dark:bg-[#e40000] dark:text-white">
              {t('checkout.airtel')}
            </ExpressButton>
            <ExpressButton active={false} onClick={() => express('CARD')} className="bg-black text-white dark:bg-white dark:text-black">
              <Smartphone className="h-4 w-4" /> {t('checkout.applePay')}
            </ExpressButton>
            <ExpressButton active={method === 'CARD'} onClick={() => express('CARD')} className="bg-line text-ink">
              {t('checkout.creditCard')}
            </ExpressButton>
          </div>
        </section>

        <div className="flex items-center gap-4 text-2xs font-semibold tracking-[0.14em] text-subtle uppercase" aria-hidden>
          <span className="h-px flex-1 bg-line" /> {t('checkout.orSelect')} <span className="h-px flex-1 bg-line" />
        </div>

        {/* Payment options */}
        <fieldset className="space-y-4">
          <legend className="sr-only">{t('checkout.orSelect')}</legend>

          <PaymentOption
            checked={method === 'MOBILE_MONEY'}
            onSelect={() => setMethod('MOBILE_MONEY')}
            title={t('checkout.momoTitle')}
            badge={<span className="rounded-full bg-lilac px-2.5 py-0.5 text-[0.625rem] font-bold tracking-wide text-ink uppercase">{t('checkout.momoBadge')}</span>}
            tags={['MTN', 'AIRTEL']}
            text={t('checkout.momoText')}
          >
            <div className="space-y-5">
              <div>
                <p className="label">{t('checkout.provider')}</p>
                <div className="inline-flex rounded-full border border-line bg-bg p-1" role="radiogroup" aria-label={t('checkout.provider')}>
                  {(['MTN', 'AIRTEL'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      role="radio"
                      aria-checked={provider === p}
                      onClick={() => setProvider(p)}
                      className={clsx(
                        'rounded-full px-5 py-2 text-xs font-semibold transition-colors',
                        provider === p ? (p === 'MTN' ? 'bg-[#ffcc00] text-[#2b2000]' : 'bg-[#e40000] text-white') : 'text-muted',
                      )}
                    >
                      {p === 'MTN' ? t('checkout.mtn') : t('checkout.airtel')}
                    </button>
                  ))}
                </div>
              </div>
              <label className="block">
                <span className="label uppercase">{t('checkout.phone')}</span>
                <span className="flex items-center gap-3 rounded-xl border border-line bg-card px-4 focus-within:border-primary-600">
                  <span className={clsx('h-5 w-1.5 rounded-full', provider === 'MTN' ? 'bg-[#ffcc00]' : 'bg-[#e40000]')} aria-hidden />
                  <span className="text-sm font-medium text-muted">+250</span>
                  <input
                    ref={phoneRef}
                    required={method === 'MOBILE_MONEY'}
                    inputMode="numeric"
                    autoComplete="tel-national"
                    pattern="7[0-9]{8}"
                    maxLength={9}
                    placeholder="788 459 210"
                    value={payDigits}
                    onChange={(e) => setPayDigits(e.target.value.replace(/\D/g, '').slice(0, 9))}
                    className="w-full bg-transparent py-3 text-sm tracking-wide focus:outline-none"
                    aria-describedby="momo-info"
                  />
                  <Smartphone className="h-4 w-4 text-subtle" aria-hidden />
                </span>
              </label>
              <p id="momo-info" className="flex gap-3 rounded-xl bg-surface p-4 text-xs leading-relaxed text-muted">
                <Fingerprint className="h-4 w-4 shrink-0 text-accent" aria-hidden />
                <span>{t('checkout.momoInfo', { action: t('checkout.momoAction'), amount: formatPrice(total) })}</span>
              </p>
            </div>
          </PaymentOption>

          <PaymentOption
            checked={method === 'CARD'}
            onSelect={() => setMethod('CARD')}
            title={t('checkout.cardTitle')}
            tags={['VISA', 'MC', 'AMEX']}
            text={t('checkout.cardText')}
          >
            <p className="flex gap-3 rounded-xl bg-surface p-4 text-xs leading-relaxed text-muted">
              <Lock className="h-4 w-4 shrink-0 text-accent" aria-hidden /> {t('checkout.cardInfo')}
            </p>
          </PaymentOption>

          <PaymentOption
            checked={method === 'CASH_ON_DELIVERY'}
            onSelect={() => setMethod('CASH_ON_DELIVERY')}
            title={t('checkout.cashTitle')}
            tags={[t('checkout.cashBadge')]}
            text={t('checkout.cashText')}
          />
        </fieldset>

        {/* Delivery */}
        <section className="card">
          <div className="flex items-center justify-between">
            <h2 className="eyebrow text-accent">{t('checkout.delivery')}</h2>
            <MapPin className="h-4 w-4 text-accent" aria-hidden />
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label={t('checkout.fullName')} required value={form.customerName} onChange={set('customerName')} autoComplete="name" />
            <Field label={t('checkout.contactPhone')} required type="tel" placeholder="+250 7XX XXX XXX" value={form.phone} onChange={set('phone')} autoComplete="tel" />
            <Field className="sm:col-span-2" label={t('checkout.email')} required type="email" value={form.email} onChange={set('email')} autoComplete="email" />
            <Field className="sm:col-span-2" label={t('checkout.address')} required value={form.address} onChange={set('address')} autoComplete="street-address" />
            <label className="block">
              <span className="label">{t('checkout.city')}</span>
              <select className="field" value={form.city} onChange={set('city')}>
                {['Kigali', 'Musanze', 'Huye', 'Rubavu', 'Rwamagana', 'Muhanga', 'Nyagatare', 'Rusizi'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">
                {t('checkout.notes')} <span className="font-normal text-subtle">({t('common.optional')})</span>
              </span>
              <input className="field" value={form.notes} onChange={set('notes')} />
            </label>
            <label className="block sm:col-span-2">
              <span className="label">
                {t('checkout.tin')} <span className="font-normal text-subtle">({t('common.optional')})</span>
              </span>
              <input
                className="field sm:max-w-xs"
                inputMode="numeric"
                pattern="[0-9]{9}"
                maxLength={9}
                value={form.buyerTin}
                onChange={(e) => setForm((f) => ({ ...f, buyerTin: e.target.value.replace(/\D/g, '').slice(0, 9) }))}
                aria-describedby="tin-hint"
              />
              <span id="tin-hint" className="mt-1.5 block text-xs text-subtle">
                {t('checkout.tinHint')}
              </span>
            </label>
          </div>
        </section>

        {hasBox && (
          <section className="flex gap-4 rounded-tile bg-surface p-6 md:p-8">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-lilac text-accent">
              <PenLine className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h2 className="flex flex-wrap items-center gap-2 font-semibold text-accent">
                {t('checkout.calligraphy')}
                <span className="rounded-full border border-line bg-card px-2 py-0.5 text-[0.625rem] font-medium text-muted">{t('common.complimentary')}</span>
              </h2>
              <p className="mt-1.5 text-13 text-muted">{t('checkout.calligraphyText')}</p>
              {cart.map((l) =>
                l.type === 'box' && l.message ? (
                  <p key={l.id} className="mt-3 font-display text-sm text-accent italic">
                    “{l.message}”
                  </p>
                ) : null,
              )}
            </div>
          </section>
        )}
      </div>

      {/* ---------- Right column: order review ---------- */}
      <aside className="card h-fit space-y-6 lg:sticky lg:top-28">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow text-accent">{t('checkout.reviewEyebrow')}</p>
            <h2 className="h-display mt-1 text-[1.375rem] text-accent">{t('checkout.reviewTitle')}</h2>
          </div>
          <span className="rounded-full bg-lilac px-3 py-1 text-xs font-semibold text-ink">
            {t(itemCount === 1 ? 'common.item' : 'common.items', { count: itemCount })}
          </span>
        </div>

        <ul className="space-y-4">
          {cart.map((l) => (
            <li key={lineKey(l)} className="flex gap-3.5">
              <span className="relative shrink-0">
                {l.type === 'product' ? (
                  <ProductVisual {...l.product} className="h-16 w-16 rounded-xl" sizes="64px" />
                ) : (
                  <CoffretVisual className="h-16 w-16 overflow-hidden rounded-xl" />
                )}
                <span className="absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-primary text-[0.625rem] font-bold text-white ring-2 ring-card">
                  {l.type === 'product' ? l.quantity : 1}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold">{l.type === 'product' ? l.product.name : t('cart.coffret')}</span>
                  <span className="shrink-0 text-sm font-semibold text-accent">{formatPrice(linePrice(l))}</span>
                </span>
                {l.type === 'box' && <span className="mt-0.5 line-clamp-2 text-xs text-muted">{l.products.map((p) => p.name).join(' · ')}</span>}
              </span>
            </li>
          ))}
        </ul>

        {/* Promo */}
        {promo ? (
          <div className="flex items-center justify-between gap-3 rounded-full border border-line bg-surface py-1.5 pr-1.5 pl-4 text-sm">
            <span className="flex items-center gap-2 font-semibold text-accent">
              <Tag className="h-4 w-4" /> {promo.code}
            </span>
            <span className="flex items-center gap-1">
              <span className="rounded-full bg-primary px-3 py-1 text-xs text-white">{t('checkout.applied')}</span>
              <button type="button" onClick={() => setPromo(null)} aria-label={t('common.remove')} className="grid h-7 w-7 place-items-center rounded-full text-subtle hover:text-accent">
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2 rounded-full border border-line bg-surface py-1.5 pr-1.5 pl-4 focus-within:border-primary-600">
              <Tag className="h-4 w-4 shrink-0 text-subtle" aria-hidden />
              <input
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), promoInput && applyPromo())}
                placeholder={t('checkout.promoPlaceholder')}
                aria-label={t('checkout.promo')}
                className="min-w-0 flex-1 bg-transparent text-sm uppercase placeholder:normal-case focus:outline-none"
              />
              <button type="button" onClick={applyPromo} disabled={!promoInput} className="btn bg-primary px-4 py-1.5 text-xs text-white">
                {t('checkout.apply')}
              </button>
            </div>
            {promoError && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{promoError}</p>}
          </div>
        )}

        <dl className="space-y-2.5 rounded-2xl bg-surface p-5 text-13">
          <div className="flex justify-between">
            <dt className="text-muted">{t('cart.subtotal')}</dt>
            <dd>{formatPrice(subtotal)}</dd>
          </div>
          {promo && (
            <div className="flex justify-between text-accent">
              <dt>{t('checkout.courtesy', { code: promo.code })}</dt>
              <dd>−{formatPrice(discount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-muted">{t('checkout.courier')}</dt>
            <dd className="font-semibold text-accent">{deliveryFee ? formatPrice(deliveryFee) : `${t('common.complimentary')}`}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">{t('checkout.coop')}</dt>
            <dd>{t('checkout.coopValue')}</dd>
          </div>
          <div className="flex items-end justify-between border-t border-line pt-4">
            <dt>
              <span className="font-display text-xl text-accent">{t('checkout.totalDue')}</span>
              <span className="block text-2xs tracking-[0.1em] text-subtle uppercase">{t('checkout.taxes')}</span>
            </dt>
            <dd className="font-display text-[1.5rem] whitespace-nowrap text-accent">{formatPrice(total)}</dd>
          </div>
        </dl>

        {error && (
          <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950/50 dark:text-red-200">
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting || !ready} className="btn-primary w-full py-3.5 text-[0.9375rem]">
          <Lock className="h-4 w-4" /> {submitting ? t('checkout.placing') : ctaLabel} {!submitting && <ArrowRight className="h-4 w-4" />}
        </button>

        <ul className="space-y-2.5 text-xs text-muted">
          <li className="flex gap-2.5"><Sparkles className="h-4 w-4 shrink-0 text-accent" /> {t('checkout.reassure1')}</li>
          <li className="flex gap-2.5"><MessageCircle className="h-4 w-4 shrink-0 text-accent" /> {t('checkout.reassure2')}</li>
          <li className="flex gap-2.5"><Leaf className="h-4 w-4 shrink-0 text-accent" /> {t('checkout.reassure3')}</li>
        </ul>
      </aside>
    </form>
  );
}

/** Gift box options are stored in English on the order so the team can read them. */
function boxPayload(l: Extract<CartLine, { type: 'box' }>) {
  const tones = en.box.tones as Record<string, string>;
  const styles = en.box.styles as Record<string, string>;
  const extras = en.box.extras as Record<string, string>;
  return {
    productIds: l.products.map((p) => p.id),
    skinTone: l.skinTone && SKIN_TONES.some((s) => s.key === l.skinTone) ? tones[l.skinTone] : undefined,
    boxStyle: l.boxStyle && BOX_STYLES.some((s) => s.key === l.boxStyle) ? styles[l.boxStyle] : undefined,
    extras: (l.extras ?? []).map((k) => extras[k]).filter(Boolean),
    monogram: l.monogram,
    message: l.message,
  };
}

function toLocalDigits(phone: string) {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('250') ? digits.slice(3, 12) : digits.replace(/^0/, '').slice(0, 9);
}

function ExpressButton({ active, onClick, className, children }: { active: boolean; onClick: () => void; className: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={clsx('btn justify-center py-3 text-sm font-semibold ring-offset-2 ring-offset-card', className, active && 'ring-2 ring-primary-600')}
    >
      {children}
    </button>
  );
}

function PaymentOption({
  checked,
  onSelect,
  title,
  badge,
  tags,
  text,
  children,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  badge?: React.ReactNode;
  tags: string[];
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={clsx('rounded-tile border bg-card p-5 transition-colors md:p-7', checked ? 'border-2 border-primary-600 shadow-soft' : 'border-line/70')}>
      <label className="flex cursor-pointer gap-4">
        <input type="radio" name="payment" checked={checked} onChange={onSelect} className="mt-1.5 h-4 w-4 shrink-0 accent-primary-600" />
        <span className="flex-1">
          <span className="flex flex-wrap items-start justify-between gap-3">
            <span className="flex flex-wrap items-center gap-2.5">
              <span className={clsx('text-base font-semibold md:text-[1.0625rem]', checked && 'text-accent')}>{title}</span>
              {badge}
            </span>
            <span className="flex gap-1.5">
              {tags.map((tag) => (
                <span key={tag} className="rounded-full border border-line bg-surface px-2 py-0.5 text-[0.625rem] font-semibold text-muted">
                  {tag}
                </span>
              ))}
            </span>
          </span>
          <span className="mt-1.5 block text-13 text-muted">{text}</span>
        </span>
      </label>
      {checked && children && <div className="mt-6 md:pl-8">{children}</div>}
    </div>
  );
}

function Field({ label, className, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={clsx('block', className)}>
      <span className="label">{label}</span>
      <input className="field" {...props} />
    </label>
  );
}

