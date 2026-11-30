'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Check, Download, FileDown, KeyRound, LogOut, RefreshCw } from 'lucide-react';
import { adminApi, errorMessage, type Invoice, type TaxSummary } from '@/lib/api';
import { formatRWF } from '@/lib/format';
import type { Order } from '@/lib/types';
import { Dashboard } from '@/components/admin/Dashboard';

/**
 * Internal page for the LUMEA team (English only, not linked from the shop):
 * monthly VAT summary, invoice list + CSV export for the accountant,
 * recording EBM receipt numbers, and marking cash-on-delivery orders as paid.
 */
const KEY_STORAGE = 'lumea:adminKey';
type Tab = 'dashboard' | 'summary' | 'invoices' | 'unpaid';

export default function AdminPage() {
  const [key, setKey] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('dashboard');

  useEffect(() => setKey(sessionStorage.getItem(KEY_STORAGE)), []);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await adminApi(input).ping();
      sessionStorage.setItem(KEY_STORAGE, input);
      setKey(input);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (!key) {
    return (
      <div className="container-page flex justify-center py-20">
        <form onSubmit={signIn} className="card w-full max-w-sm space-y-4">
          <KeyRound className="h-8 w-8 text-accent" />
          <h1 className="h-display text-2xl">LUMEA Admin</h1>
          <label className="block">
            <span className="label">Admin key</span>
            <input type="password" className="field" value={input} onChange={(e) => setInput(e.target.value)} required autoComplete="current-password" />
          </label>
          <p className="text-xs text-muted">
            Set it with <code>ADMIN_API_KEY</code> in <code>apps/api/.env</code>.
          </p>
          {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <button className="btn-primary w-full">Open</button>
        </form>
      </div>
    );
  }

  return (
    <div className="container-page py-10 md:py-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow text-accent">Admin</p>
          <h1 className="h-display mt-1 text-[2rem]">Business dashboard</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            sessionStorage.removeItem(KEY_STORAGE);
            setKey(null);
          }}
          className="btn-outline"
        >
          <LogOut className="h-4 w-4" /> Lock
        </button>
      </div>

      <div className="mt-8 flex max-w-full overflow-x-auto"><div className="inline-flex shrink-0 rounded-full border border-line bg-card p-1" role="tablist">
        {(
          [
            ['dashboard', 'Dashboard'],
            ['summary', 'Tax summary'],
            ['invoices', 'Invoices'],
            ['unpaid', 'Awaiting payment'],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={clsx('rounded-full px-4 py-2 text-sm font-medium transition-colors', tab === id ? 'bg-primary text-white' : 'text-muted hover:text-accent')}
          >
            {label}
          </button>
        ))}
      </div></div>

      <div className="mt-6">
        {tab === 'dashboard' && <Dashboard api={adminApi(key)} onOpenTab={setTab} />}
        {tab === 'summary' && <Summary api={adminApi(key)} />}
        {tab === 'invoices' && <Invoices api={adminApi(key)} />}
        {tab === 'unpaid' && <Unpaid api={adminApi(key)} />}
      </div>
    </div>
  );
}

type Api = ReturnType<typeof adminApi>;

function Summary({ api }: { api: Api }) {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [data, setData] = useState<TaxSummary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setData(null);
    api.summary(year).then(setData).catch((e) => setError(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year]);

  const monthName = (m: string) => new Date(`${m}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long' });

  return (
    <section className="card">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="h-display text-xl">VAT summary by month</h2>
          <p className="text-13 text-muted">Paid orders only. Prices include VAT{data ? ` (${data.vatRate}%)` : ''}.</p>
        </div>
        <div className="flex gap-2">
          <select className="field w-auto rounded-full py-2" value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Year">
            {[thisYear, thisYear - 1, thisYear - 2].map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <button type="button" onClick={() => api.csv(`${year}-01-01`, `${year}-12-31`).catch((e) => setError(errorMessage(e)))} className="btn-outline">
            <Download className="h-4 w-4" /> Year CSV
          </button>
        </div>
      </div>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[36rem] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="py-2.5 font-semibold">Month</th>
              <th className="py-2.5 text-right font-semibold">Invoices</th>
              <th className="py-2.5 text-right font-semibold">Sales excl. VAT</th>
              <th className="py-2.5 text-right font-semibold">VAT to declare</th>
              <th className="py-2.5 text-right font-semibold">Sales incl. VAT</th>
            </tr>
          </thead>
          <tbody>
            {data?.months.map((m) => (
              <tr key={m.month} className={clsx('border-b border-line/60', !m.invoices && 'text-subtle')}>
                <td className="py-2.5">{monthName(m.month)}</td>
                <td className="py-2.5 text-right tabular-nums">{m.invoices}</td>
                <td className="py-2.5 text-right tabular-nums">{formatRWF(m.totalExclVat)}</td>
                <td className="py-2.5 text-right font-semibold tabular-nums">{formatRWF(m.vatAmount)}</td>
                <td className="py-2.5 text-right tabular-nums">{formatRWF(m.totalInclVat)}</td>
              </tr>
            ))}
          </tbody>
          {data && (
            <tfoot>
              <tr className="font-semibold text-accent">
                <td className="pt-4">Total {data.year}</td>
                <td className="pt-4 text-right tabular-nums">{data.total.invoices}</td>
                <td className="pt-4 text-right tabular-nums">{formatRWF(data.total.totalExclVat)}</td>
                <td className="pt-4 text-right tabular-nums">{formatRWF(data.total.vatAmount)}</td>
                <td className="pt-4 text-right tabular-nums">{formatRWF(data.total.totalInclVat)}</td>
              </tr>
            </tfoot>
          )}
        </table>
        {!data && !error && <p className="py-8 text-center text-sm text-muted">Loading…</p>}
      </div>
    </section>
  );
}

function Invoices({ api }: { api: Api }) {
  const today = new Date();
  // local calendar date (toISOString would shift it to UTC)
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const [from, setFrom] = useState(iso(new Date(today.getFullYear(), today.getMonth(), 1)));
  const [to, setTo] = useState(iso(today));
  const [rows, setRows] = useState<Invoice[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setRows(null);
    api.invoices(from, to).then(setRows).catch((e) => setError(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to]);
  useEffect(load, [load]);

  const totals = useMemo(
    () => (rows ?? []).reduce((a, r) => ({ incl: a.incl + r.totalInclVat, vat: a.vat + r.vatAmount }), { incl: 0, vat: 0 }),
    [rows],
  );

  return (
    <section className="card">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <label>
            <span className="label">From</span>
            <input type="date" className="field py-2" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label>
            <span className="label">To</span>
            <input type="date" className="field py-2" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <button type="button" onClick={load} className="btn-outline" aria-label="Refresh">
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
        <button type="button" onClick={() => api.csv(from, to).catch((e) => setError(errorMessage(e)))} className="btn-primary">
          <Download className="h-4 w-4" /> Export CSV for accountant
        </button>
      </div>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {rows && (
        <p className="mt-5 text-13 text-muted">
          {rows.length} invoices · {formatRWF(totals.incl)} incl. VAT · VAT {formatRWF(totals.vat)}
        </p>
      )}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[56rem] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="py-2.5 font-semibold">Invoice</th>
              <th className="py-2.5 font-semibold">Date</th>
              <th className="py-2.5 font-semibold">Customer</th>
              <th className="py-2.5 text-right font-semibold">Total</th>
              <th className="py-2.5 text-right font-semibold">VAT</th>
              <th className="py-2.5 pl-6 font-semibold">EBM receipt</th>
              <th className="py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows?.map((r) => (
              <InvoiceRow key={r.id} invoice={r} api={api} onError={setError} />
            ))}
          </tbody>
        </table>
        {rows?.length === 0 && <p className="py-8 text-center text-sm text-muted">No invoices in this period.</p>}
        {!rows && !error && <p className="py-8 text-center text-sm text-muted">Loading…</p>}
      </div>
    </section>
  );
}

function InvoiceRow({ invoice, api, onError }: { invoice: Invoice; api: Api; onError: (m: string) => void }) {
  const [inv, setInv] = useState(invoice);
  const [ebm, setEbm] = useState('');
  return (
    <tr className="border-b border-line/60 align-middle">
      <td className="py-3">
        <span className="font-semibold">{inv.number}</span>
        <span className="block text-xs text-subtle">{inv.orderNumber}</span>
      </td>
      <td className="py-3">{new Date(inv.issuedAt).toLocaleDateString('en-GB')}</td>
      <td className="py-3">
        {inv.buyer.name}
        {inv.buyer.tin && <span className="block text-xs text-subtle">TIN {inv.buyer.tin}</span>}
      </td>
      <td className="py-3 text-right tabular-nums">{formatRWF(inv.totalInclVat)}</td>
      <td className="py-3 text-right tabular-nums">{formatRWF(inv.vatAmount)}</td>
      <td className="py-3 pl-6">
        {inv.ebmReceiptNumber ? (
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
            <Check className="h-4 w-4" /> {inv.ebmReceiptNumber}
          </span>
        ) : (
          <form
            className="flex gap-1.5"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                setInv(await api.recordEbm(inv.number, ebm));
              } catch (err) {
                onError(errorMessage(err));
              }
            }}
          >
            <input className="field w-36 py-1.5 text-xs" placeholder="Receipt no." value={ebm} onChange={(e) => setEbm(e.target.value)} aria-label={`EBM receipt number for ${inv.number}`} required />
            <button className="btn-outline px-3 py-1.5 text-xs">Save</button>
          </form>
        )}
      </td>
      <td className="py-3 text-right">
        <button type="button" onClick={() => api.pdf(inv.number).catch((e) => onError(errorMessage(e)))} className="btn-outline px-3 py-1.5 text-xs">
          <FileDown className="h-3.5 w-3.5" /> PDF
        </button>
      </td>
    </tr>
  );
}

const METHOD_LABEL: Record<string, string> = { MOBILE_MONEY: 'Mobile Money', CARD: 'Card', CASH_ON_DELIVERY: 'Cash on delivery' };

function Unpaid({ api }: { api: Api }) {
  const [rows, setRows] = useState<Order[] | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.unpaid().then(setRows).catch((e) => setError(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(load, [load]);

  return (
    <section className="card">
      <h2 className="h-display text-xl">Orders awaiting payment</h2>
      <p className="mt-1 text-13 text-muted">When the courier collects cash (or you confirm a payment by hand), mark the order as paid. Its invoice is created automatically.</p>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[44rem] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="py-2.5 font-semibold">Order</th>
              <th className="py-2.5 font-semibold">Customer</th>
              <th className="py-2.5 font-semibold">Payment</th>
              <th className="py-2.5 text-right font-semibold">Total</th>
              <th className="py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows?.map((o) => (
              <tr key={o.id} className="border-b border-line/60">
                <td className="py-3">
                  <span className="font-semibold">{o.number}</span>
                  <span className="block text-xs text-subtle">{new Date(o.createdAt).toLocaleString('en-GB')}</span>
                </td>
                <td className="py-3">
                  {o.customerName}
                  <span className="block text-xs text-subtle">{o.phone}</span>
                </td>
                <td className="py-3">
                  {METHOD_LABEL[o.paymentMethod]}
                  <span className="block text-xs text-subtle">{o.paymentStatus.toLowerCase()}</span>
                </td>
                <td className="py-3 text-right tabular-nums">{formatRWF(o.total)}</td>
                <td className="py-3 text-right">
                  {confirming === o.number ? (
                    <span className="inline-flex gap-1.5">
                      <button
                        type="button"
                        className="btn-primary px-3 py-1.5 text-xs"
                        onClick={async () => {
                          try {
                            await api.markPaid(o.number);
                            setConfirming(null);
                            load();
                          } catch (e) {
                            setError(errorMessage(e));
                          }
                        }}
                      >
                        Confirm paid {formatRWF(o.total)}
                      </button>
                      <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => setConfirming(null)}>
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => setConfirming(o.number)}>
                      Mark as paid
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows?.length === 0 && <p className="py-8 text-center text-sm text-muted">Nothing waiting. All orders are paid.</p>}
      </div>
    </section>
  );
}
