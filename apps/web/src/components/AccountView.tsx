'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { FileDown, LayoutDashboard, LogOut, Package } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { downloadMyInvoice, errorMessage, getMyOrders } from '@/lib/api';
import { useI18n } from '@/i18n/I18nProvider';
import type { Order } from '@/lib/types';

export function AccountView() {
  const { t } = useI18n();
  const { user, token, loading, logout } = useAuth();
  if (loading) return <div className="h-64 animate-pulse rounded-tile bg-surface" />;
  if (!user || !token) return <AuthForms />;

  return (
    <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
      <aside className="card h-fit">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-primary font-display text-2xl text-white">
          {user.name.charAt(0).toUpperCase()}
        </div>
        <h2 className="mt-4 font-display text-2xl">{user.name}</h2>
        <p className="text-sm text-muted">{user.email}</p>
        {user.phone && <p className="text-sm text-muted">{user.phone}</p>}
        {user.isAdmin && (
          <Link href="/admin" className="btn-primary mt-6 w-full">
            <LayoutDashboard className="h-4 w-4" /> Business dashboard
          </Link>
        )}
        <button type="button" onClick={logout} className="btn-outline mt-6 w-full">
          <LogOut className="h-4 w-4" /> {t('account.signOut')}
        </button>
      </aside>
      <OrderHistory token={token} />
    </div>
  );
}

const PAYMENT_STYLES: Record<Order['paymentStatus'], string> = {
  UNPAID: 'bg-surface text-muted',
  PENDING: 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200',
  PAID: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200',
  FAILED: 'bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-200',
};

function OrderHistory({ token }: { token: string }) {
  const { t, formatPrice, locale } = useI18n();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getMyOrders(token).then(setOrders).catch((e) => setError(errorMessage(e, t('errors.network'))));
  }, [token, t]);

  return (
    <section className="card">
      <h2 className="h-display text-2xl">{t('account.orders')}</h2>
      {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}
      {!orders && !error && <p className="mt-4 text-sm text-muted">{t('common.loading')}</p>}
      {orders?.length === 0 && (
        <div className="mt-6 flex flex-col items-center py-10 text-center">
          <Package className="h-8 w-8 text-accent" />
          <p className="mt-3 text-muted">{t('account.noOrders')}</p>
          <Link href="/shop" className="btn-primary mt-5">{t('account.startShopping')}</Link>
        </div>
      )}
      <ul className="mt-4 divide-y divide-line">
        {orders?.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div>
              <Link href={`/order/${o.number}`} className="font-semibold hover:text-accent">{o.number}</Link>
              <p className="text-xs text-muted">
                {new Date(o.createdAt).toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} ·{' '}
                {t('common.items', { count: o.items.reduce((n, i) => n + i.quantity, 0) + o.giftBoxes.length })}
              </p>
            </div>
            <span className={clsx('rounded-full px-3 py-1 text-xs font-semibold', PAYMENT_STYLES[o.paymentStatus])}>{t(`order.payment.${o.paymentStatus}`)}</span>
            <span className="font-semibold text-accent">{formatPrice(o.total)}</span>
            {o.paymentStatus === 'PAID' && (
              <button
                type="button"
                onClick={() => downloadMyInvoice(token, o.number).catch((e) => setError(errorMessage(e, t('errors.network'))))}
                className="btn-outline px-3.5 py-1.5 text-xs"
              >
                <FileDown className="h-3.5 w-3.5" /> {t('account.invoice')}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function AuthForms() {
  const { t } = useI18n();
  const { login, register } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get('next');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') {
        const signedIn = await login(form.email, form.password);
        if (signedIn.isAdmin && !next) return router.push('/admin');
      } else await register({ name: form.name, email: form.email, phone: form.phone || undefined, password: form.password });
      if (next?.startsWith('/')) router.push(next);
    } catch (err) {
      setError(errorMessage(err, t('errors.network')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card mx-auto max-w-md">
      <div className="grid grid-cols-2 rounded-full bg-surface p-1 text-sm font-semibold">
        {(['login', 'register'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={clsx('rounded-full py-2 transition', mode === m ? 'bg-card text-accent shadow-soft' : 'text-muted')}
          >
            {m === 'login' ? t('account.signIn') : t('account.register')}
          </button>
        ))}
      </div>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {mode === 'register' && (
          <>
            <label className="block"><span className="label">{t('account.name')}</span><input className="field" required value={form.name} onChange={set('name')} autoComplete="name" /></label>
            <label className="block"><span className="label">{t('account.phone')} ({t('common.optional')})</span><input className="field" type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" /></label>
          </>
        )}
        <label className="block"><span className="label">{t('account.email')}</span><input className="field" type="email" required value={form.email} onChange={set('email')} autoComplete="email" /></label>
        <label className="block">
          <span className="label">{t('account.password')}{mode === 'register' && <span className="font-normal text-subtle"> · {t('account.passwordHint')}</span>}</span>
          <input className="field" type="password" required minLength={mode === 'register' ? 8 : undefined} value={form.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        </label>
        {error && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950/50 dark:text-red-200">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full py-3">
          {busy ? t('account.wait') : mode === 'login' ? t('account.signIn') : t('account.register')}
        </button>
      </form>
    </div>
  );
}
