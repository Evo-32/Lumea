'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import clsx from 'clsx';
import { CheckCircle2, CreditCard, FileDown, FlaskConical, Loader2, RotateCcw, Smartphone, Truck, XCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/i18n/I18nProvider';
import { downloadInvoice, downloadMyInvoice, errorMessage, getMyOrder, getOrder, getPaymentMode, retryPayment, simulatePayment } from '@/lib/api';
import { LAST_ORDER_KEY } from '@/lib/config';
import type { Order } from '@/lib/types';

export default function OrderPage() {
  const { number } = useParams<{ number: string }>();
  const { t, formatPrice } = useI18n();
  const { token, loading } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [sandbox, setSandbox] = useState(false);
  const [busy, setBusy] = useState(false);

  // 1) Load: the order saved at checkout (guests) or the account's order (signed in)
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(LAST_ORDER_KEY);
      if (saved) {
        const o = JSON.parse(saved) as Order;
        if (o.number === number) {
          setOrder(o);
          setKey(o.accessKey ?? null);
          return;
        }
      }
    } catch {
      /* ignore */
    }
    if (loading) return;
    if (token) getMyOrder(token, number).then(setOrder).catch((e) => setError(errorMessage(e, t('errors.network'))));
    else setError(t('order.signInToView'));
  }, [number, token, loading, t]);

  useEffect(() => {
    getPaymentMode()
      .then((m) => setSandbox(m.mode === 'sandbox'))
      .catch(() => setSandbox(false));
  }, []);

  // 2) While the payment is pending, check for updates every 4 seconds
  const refresh = useCallback(async () => {
    if (!key) return;
    const fresh = await getOrder(number, key);
    setOrder((o) => ({ ...fresh, accessKey: o?.accessKey }));
  }, [key, number]);

  useEffect(() => {
    if (order?.paymentStatus !== 'PENDING' || !key) return;
    const id = setInterval(() => refresh().catch(() => undefined), 4000);
    return () => clearInterval(id);
  }, [order?.paymentStatus, key, refresh]);

  const act = async (fn: () => Promise<Order>) => {
    setBusy(true);
    try {
      const fresh = await fn();
      setOrder((o) => ({ ...fresh, accessKey: o?.accessKey }));
    } catch (e) {
      setError(errorMessage(e, t('errors.network')));
    } finally {
      setBusy(false);
    }
  };

  if (!order) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="h-display text-3xl">{t('order.number', { number })}</h1>
        <p className="mt-3 text-muted">{error || t('order.loading')}</p>
        {error && (
          <Link href="/account" className="btn-primary mt-8">
            {t('order.goAccount')}
          </Link>
        )}
      </div>
    );
  }

  const amount = formatPrice(order.total);
  const providerName = order.paymentProvider === 'AIRTEL' ? 'Airtel Money' : 'MTN MoMo';
  const status = statusView(order);

  return (
    <div className="container-page max-w-3xl py-12 md:py-16">
      {/* Payment status */}
      <section className="card text-center" aria-live="polite">
        <span className={clsx('mx-auto grid h-16 w-16 place-items-center rounded-full', status.tone)}>
          <status.icon className={clsx('h-8 w-8', status.spin && 'animate-pulse')} aria-hidden />
        </span>
        <p className="eyebrow mt-5 text-accent">{t('order.thanks', { name: order.customerName.split(' ')[0] })}</p>
        <h1 className="h-display mt-2 text-[1.75rem] md:text-[2.25rem]">
          {status.kind === 'waiting' && (order.paymentMethod === 'CARD' ? t('order.cardWaitingTitle') : t('order.waitingTitle'))}
          {status.kind === 'paid' && t('order.paidTitle')}
          {status.kind === 'failed' && t('order.failedTitle')}
          {status.kind === 'cash' && t('order.cashTitle')}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-muted">
          {status.kind === 'waiting' &&
            (order.paymentMethod === 'CARD'
              ? t('order.cardWaitingText', { amount, email: order.email })
              : t('order.waitingText', { provider: providerName, amount, phone: order.paymentPhone ?? order.phone }))}
          {status.kind === 'paid' && t('order.paidText', { amount })}
          {status.kind === 'failed' && t('order.failedText')}
          {status.kind === 'cash' && t('order.cashText', { amount })}
        </p>
        {status.kind === 'waiting' && (
          <p className="mt-4 inline-flex items-center gap-2 text-xs text-subtle">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> {t('order.waitingHint')}
          </p>
        )}
        {order.paymentStatus === 'PAID' && (key || token) && (
          <div className="mt-6">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await (key ? downloadInvoice(order.number, key) : downloadMyInvoice(token!, order.number));
                } catch (e) {
                  setError(errorMessage(e, t('errors.network')));
                } finally {
                  setBusy(false);
                }
              }}
              className="btn-primary"
            >
              <FileDown className="h-4 w-4" /> {t('order.invoice')}
            </button>
            <p className="mt-2 text-xs text-subtle">{t('order.invoiceHint')}</p>
          </div>
        )}
        {status.kind === 'failed' && key && (
          <button type="button" disabled={busy} onClick={() => act(() => retryPayment(order.number, key))} className="btn-primary mt-6">
            <RotateCcw className="h-4 w-4" /> {t('order.resend')}
          </button>
        )}

        {/* Development only: simulate the customer's phone */}
        {sandbox && status.kind === 'waiting' && key && (
          <div className="mx-auto mt-8 max-w-md rounded-2xl border border-dashed border-primary-600/50 bg-tint p-5 text-left">
            <p className="flex items-center gap-2 text-xs font-bold tracking-wide text-accent uppercase">
              <FlaskConical className="h-4 w-4" /> {t('order.sandbox')}
            </p>
            <p className="mt-2 text-xs text-muted">{t('order.sandboxText')}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" disabled={busy} onClick={() => act(() => simulatePayment(order.number, key, 'approve'))} className="btn-primary">
                <CheckCircle2 className="h-4 w-4" /> {t('order.approve')}
              </button>
              <button type="button" disabled={busy} onClick={() => act(() => simulatePayment(order.number, key, 'decline'))} className="btn-outline">
                <XCircle className="h-4 w-4" /> {t('order.decline')}
              </button>
            </div>
          </div>
        )}
        {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}
      </section>

      {/* Details */}
      <section className="card mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="h-display text-xl">{t('order.details')}</h2>
          <span className="text-xs text-muted">
            {t('order.number', { number: order.number })} · {t(`order.payment.${order.paymentStatus}`)}
          </span>
        </div>
        <ul className="mt-5 divide-y divide-line text-sm">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-3">
              <span>
                {i.name} <span className="text-muted">× {i.quantity}</span>
              </span>
              <span className="font-medium whitespace-nowrap">{formatPrice(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
          {order.giftBoxes.map((b) => (
            <li key={b.id} className="flex justify-between gap-4 py-3">
              <span>
                {t('cart.coffret')}
                {b.monogram && ` (${b.monogram})`}
                <span className="block text-xs text-muted">{b.productNames.join(' · ')}</span>
                {(b.skinTone || b.boxStyle) && <span className="block text-xs text-muted">{[b.skinTone, b.boxStyle].filter(Boolean).join(' · ')}</span>}
              </span>
              <span className="font-medium whitespace-nowrap">{formatPrice(b.price)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-2 space-y-1.5 border-t border-line pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">{t('cart.subtotal')}</dt>
            <dd>{formatPrice(order.subtotal)}</dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-accent">
              <dt>{t('checkout.courtesy', { code: order.promoCode ?? '' })}</dt>
              <dd>−{formatPrice(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-muted">{t('cart.delivery')}</dt>
            <dd>{order.deliveryFee ? formatPrice(order.deliveryFee) : t('common.free')}</dd>
          </div>
          <div className="flex justify-between pt-2 text-base font-semibold">
            <dt>{t('cart.total')}</dt>
            <dd className="text-accent">{amount}</dd>
          </div>
        </dl>
        <p className="mt-6 flex gap-2.5 rounded-2xl bg-surface p-4 text-13 text-muted">
          <Truck className="h-4 w-4 shrink-0 text-accent" aria-hidden />
          {t('order.deliveringTo', { address: order.address, city: order.city, phone: order.phone })}
        </p>
        {order.paymentReference && (
          <p className="mt-3 text-xs text-subtle">
            {t('order.paymentRef')}: <span className="font-mono">{order.paymentReference}</span>
          </p>
        )}
      </section>

      <div className="mt-8 text-center">
        <Link href="/shop" className="btn-outline">
          {t('common.continueShopping')}
        </Link>
      </div>
    </div>
  );
}

function statusView(order: Order) {
  if (order.paymentStatus === 'PAID') return { kind: 'paid', icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300', spin: false } as const;
  if (order.paymentStatus === 'FAILED') return { kind: 'failed', icon: XCircle, tone: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300', spin: false } as const;
  if (order.paymentMethod === 'CASH_ON_DELIVERY') return { kind: 'cash', icon: CheckCircle2, tone: 'bg-tint text-accent', spin: false } as const;
  return {
    kind: 'waiting',
    icon: order.paymentMethod === 'CARD' ? CreditCard : Smartphone,
    tone: 'bg-tint text-accent',
    spin: true,
  } as const;
}
