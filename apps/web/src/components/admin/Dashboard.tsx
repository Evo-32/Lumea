'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { AlertCircle, ArrowDownRight, ArrowRight, ArrowUpRight, FileDown, Minus, Table2, BarChart3 } from 'lucide-react';
import { errorMessage, type adminApi, type Dashboard as DashboardData, type DashboardKpis } from '@/lib/api';
import { formatRWF } from '@/lib/format';

type Api = ReturnType<typeof adminApi>;

/* ------------------------------------------------------------------
   Business dashboard (admin). Paid orders only, so figures match the
   invoices and the VAT summary. Single-series charts use one validated
   plum (--color-chart, stepped separately for dark mode).
   ------------------------------------------------------------------ */

const pad = (n: number) => String(n).padStart(2, '0');
const localIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (n: number) => localIso(new Date(Date.now() - n * 86400000));

const PRESETS = [
  { key: '7d', label: 'Last 7 days', from: () => daysAgo(6) },
  { key: '30d', label: 'Last 30 days', from: () => daysAgo(29) },
  { key: '90d', label: 'Last 90 days', from: () => daysAgo(89) },
  { key: 'year', label: 'This year', from: () => `${new Date().getFullYear()}-01-01` },
] as const;

const compact = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n);

const dateLabel = (date: string, granularity: 'day' | 'month', long = false) => {
  const d = new Date(`${granularity === 'month' ? `${date}-01` : date}T00:00:00`);
  return granularity === 'month'
    ? d.toLocaleDateString('en-GB', { month: long ? 'long' : 'short', year: long ? 'numeric' : undefined })
    : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(long ? { weekday: 'short' } : {}) });
};

export function Dashboard({ api, onOpenTab }: { api: Api; onOpenTab: (tab: 'invoices' | 'unpaid') => void }) {
  const [preset, setPreset] = useState<string>('30d');
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(localIso(new Date()));
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    api
      .dashboard(from, to)
      .then(setData)
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to]);
  useEffect(load, [load]);

  const choose = (key: string) => {
    const p = PRESETS.find((x) => x.key === key)!;
    setPreset(key);
    setFrom(p.from());
    setTo(localIso(new Date()));
  };

  const prevLabel = data ? `previous ${data.range.days} days` : '';

  return (
    <div className="space-y-6">
      {/* Filters: one row above the charts */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap gap-1 rounded-full border border-line bg-card p-1" role="group" aria-label="Period">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => choose(p.key)}
              aria-pressed={preset === p.key}
              className={clsx('rounded-full px-4 py-1.5 text-13 font-medium transition-colors', preset === p.key ? 'bg-primary text-white' : 'text-muted hover:text-accent')}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex items-end gap-2">
          <label>
            <span className="label">From</span>
            <input type="date" className="field py-2" value={from} max={to} onChange={(e) => (setPreset('custom'), setFrom(e.target.value))} />
          </label>
          <label>
            <span className="label">To</span>
            <input type="date" className="field py-2" value={to} min={from} onChange={(e) => (setPreset('custom'), setTo(e.target.value))} />
          </label>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950/50 dark:text-red-200">
          {error}
        </p>
      )}

      {data && (
        <div className={clsx('space-y-6 transition-opacity', loading && 'opacity-60')} aria-busy={loading}>
          {data.awaiting.orders > 0 && (
            <button
              type="button"
              onClick={() => onOpenTab('unpaid')}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50 px-5 py-3.5 text-left text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100"
            >
              <span className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
                <span>
                  <strong>{data.awaiting.orders} orders</strong> awaiting payment ({formatRWF(data.awaiting.value)}). Not counted below until paid.
                </span>
              </span>
              <span className="inline-flex items-center gap-1 font-semibold">
                Review <ArrowRight className="h-4 w-4" />
              </span>
            </button>
          )}

          {/* KPI tiles */}
          <section aria-label="Key figures" className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
            <Kpi label="Sales (incl. VAT)" value={formatRWF(data.kpis.revenue)} k="revenue" data={data} prevLabel={prevLabel} hero />
            <Kpi label="Paid orders" value={String(data.kpis.orders)} k="orders" data={data} prevLabel={prevLabel} />
            <Kpi label="Average order" value={formatRWF(data.kpis.avgOrder)} k="avgOrder" data={data} prevLabel={prevLabel} />
            <Kpi label="Products sold" value={String(data.kpis.itemsSold)} k="itemsSold" data={data} prevLabel={prevLabel} />
            <Kpi label="Customers" value={String(data.kpis.customers)} k="customers" data={data} prevLabel={prevLabel} />
            <Kpi label="VAT collected (18%)" value={formatRWF(data.kpis.vat)} k="vat" data={data} prevLabel={prevLabel} />
          </section>

          <SalesChart data={data} />

          <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
            <TopProducts data={data} />
            <div className="space-y-6">
              <BarList
                title="Sales by category"
                subtitle="Products and coffret contents, before discounts"
                rows={data.categories.map((c) => ({ key: c.slug, label: c.name, value: c.revenue, note: `${c.units} sold` }))}
                format={formatRWF}
              />
              <BarList
                title="How customers pay"
                subtitle="Share of paid sales"
                rows={data.payments
                  .filter((p) => p.orders > 0)
                  .map((p) => ({
                    key: p.method,
                    label: { MTN: 'MTN MoMo', AIRTEL: 'Airtel Money', CARD: 'Card', CASH: 'Cash on delivery' }[p.method],
                    value: p.revenue,
                    note: `${p.orders} orders`,
                  }))}
                format={(v) => `${data.kpis.revenue ? Math.round((v / data.kpis.revenue) * 100) : 0}% · ${formatRWF(v)}`}
              />
            </div>
          </div>

          <section className="card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="h-display text-xl">Latest invoices</h2>
                <p className="text-13 text-muted">
                  {data.kpis.giftBoxes} coffrets sold · {formatRWF(data.kpis.discounts)} in promo discounts this period
                </p>
              </div>
              <button type="button" onClick={() => onOpenTab('invoices')} className="btn-outline">
                All invoices & CSV <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[40rem] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-muted">
                    <th className="py-2.5 font-semibold">Invoice</th>
                    <th className="py-2.5 font-semibold">Date</th>
                    <th className="py-2.5 font-semibold">Customer</th>
                    <th className="py-2.5 font-semibold">Payment</th>
                    <th className="py-2.5 text-right font-semibold">Total</th>
                    <th className="py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {data.recentInvoices.map((inv) => (
                    <tr key={inv.id} className="border-b border-line/60">
                      <td className="py-2.5 font-semibold">{inv.number}</td>
                      <td className="py-2.5">{new Date(inv.issuedAt).toLocaleDateString('en-GB')}</td>
                      <td className="py-2.5">{inv.buyer.name}</td>
                      <td className="py-2.5 text-muted">{inv.paymentMethod}</td>
                      <td className="py-2.5 text-right tabular-nums">{formatRWF(inv.totalInclVat)}</td>
                      <td className="py-2.5 text-right">
                        <button type="button" onClick={() => api.pdf(inv.number).catch((e) => setError(errorMessage(e)))} className="btn-outline px-3 py-1 text-xs">
                          <FileDown className="h-3.5 w-3.5" /> PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {data.recentInvoices.length === 0 && <p className="py-8 text-center text-sm text-muted">No paid orders in this period yet.</p>}
            </div>
          </section>
        </div>
      )}

      {!data && loading && <div className="h-96 animate-pulse rounded-tile bg-surface" />}
    </div>
  );
}

/* ---------------- KPI tile with change vs previous period ---------------- */

function Kpi({
  label,
  value,
  k,
  data,
  prevLabel,
  hero,
}: {
  label: string;
  value: string;
  k: keyof DashboardKpis;
  data: DashboardData;
  prevLabel: string;
  hero?: boolean;
}) {
  const now = data.kpis[k];
  const before = data.previous[k];
  const change = before ? (now - before) / before : now ? 1 : 0;
  const pct = Math.round(Math.abs(change) * 100);
  const dir = !before && !now ? 'flat' : pct === 0 ? 'flat' : change > 0 ? 'up' : 'down';
  const Icon = dir === 'up' ? ArrowUpRight : dir === 'down' ? ArrowDownRight : Minus;
  return (
    <div className={clsx('min-w-0 rounded-tile border border-line/60 bg-card p-5 shadow-soft', hero && 'border-primary-600/40')}>
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-2 text-xl font-semibold tracking-tight whitespace-nowrap tabular-nums">{value}</p>
      <p className="mt-2 flex items-center gap-1 text-xs text-muted" title={`Previous: ${k === 'orders' || k === 'itemsSold' || k === 'customers' ? before : formatRWF(before)}`}>
        <Icon
          className={clsx('h-3.5 w-3.5 shrink-0', dir === 'up' && 'text-emerald-600 dark:text-emerald-400', dir === 'down' && 'text-red-600 dark:text-red-400')}
          aria-hidden
        />
        <span>
          {dir === 'flat' ? 'No change' : `${dir === 'up' ? 'Up' : 'Down'} ${pct}%`} vs {prevLabel}
        </span>
      </p>
    </div>
  );
}

/* ---------------- Sales over time: single-series bars with hover tooltip ---------------- */

function SalesChart({ data }: { data: DashboardData }) {
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const [hover, setHover] = useState<number | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const series = data.series;
  const g = data.range.granularity;
  const max = Math.max(1, ...series.map((s) => s.revenue));
  const ticks = useMemo(() => niceTicks(max), [max]);
  const top = ticks[ticks.length - 1];

  const height = 260;
  const m = { top: 12, right: 8, bottom: 28, left: 52 };
  const plotW = width - m.left - m.right;
  const plotH = height - m.top - m.bottom;
  const slot = plotW / series.length;
  const gap = 2; // 2px surface gap between adjacent bars
  const barW = Math.max(2, Math.min(42, slot - gap));
  const y = (v: number) => m.top + plotH - (v / top) * plotH;
  const labelEvery = Math.ceil(series.length / Math.max(2, Math.floor(plotW / 64)));
  const best = series.reduce((b, s, i) => (s.revenue > series[b].revenue ? i : b), 0);

  return (
    <section className="card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="h-display text-xl">Sales {g === 'day' ? 'per day' : 'per month'}</h2>
          <p className="text-13 text-muted">
            Paid orders, incl. VAT · {dateLabel(data.range.from, 'day')} – {dateLabel(data.range.to, 'day')}
            {series[best]?.revenue > 0 && <> · best {g}: {dateLabel(series[best].date, g, true)} ({formatRWF(series[best].revenue)})</>}
          </p>
        </div>
        <div className="inline-flex rounded-full border border-line p-0.5" role="group" aria-label="View">
          <button type="button" aria-pressed={view === 'chart'} onClick={() => setView('chart')} className={clsx('rounded-full p-2', view === 'chart' ? 'bg-tint text-accent' : 'text-muted')} aria-label="Chart view">
            <BarChart3 className="h-4 w-4" />
          </button>
          <button type="button" aria-pressed={view === 'table'} onClick={() => setView('table')} className={clsx('rounded-full p-2', view === 'table' ? 'bg-tint text-accent' : 'text-muted')} aria-label="Table view">
            <Table2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {view === 'chart' ? (
        <div ref={wrap} className="relative mt-6" onMouseLeave={() => setHover(null)}>
          <svg width={width} height={height} role="img" aria-label={`Bar chart of sales ${g === 'day' ? 'per day' : 'per month'}. Use the table view for exact numbers.`}>
            {/* recessive grid + y axis */}
            {ticks.map((t) => (
              <g key={t}>
                <line x1={m.left} x2={width - m.right} y1={y(t)} y2={y(t)} stroke="var(--lm-chart-grid)" strokeWidth={1} />
                <text x={m.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-subtle text-[0.6875rem]">
                  {compact(t)}
                </text>
              </g>
            ))}
            {series.map((s, i) => {
              const x = m.left + i * slot + (slot - barW) / 2;
              const h = Math.max(0, y(0) - y(s.revenue));
              const r = Math.min(4, barW / 2, h);
              return (
                <g key={s.date}>
                  {/* hit target: the whole column, bigger than the mark */}
                  <rect x={m.left + i * slot} y={m.top} width={slot} height={plotH} fill="transparent" onMouseEnter={() => setHover(i)} />
                  {h > 0 && (
                    <path
                      d={roundedTop(x, y(s.revenue), barW, h, r)}
                      fill="var(--lm-chart)"
                      opacity={hover === null || hover === i ? 1 : 0.45}
                      pointerEvents="none"
                    />
                  )}
                  {i % labelEvery === 0 && (
                    <text x={m.left + i * slot + slot / 2} y={height - 8} textAnchor="middle" className="fill-subtle text-[0.6875rem]">
                      {dateLabel(s.date, g)}
                    </text>
                  )}
                </g>
              );
            })}
            <line x1={m.left} x2={width - m.right} y1={y(0)} y2={y(0)} stroke="var(--lm-line)" />
          </svg>
          {hover !== null && (
            <div
              className="pointer-events-none absolute z-10 min-w-40 rounded-xl border border-line bg-card px-3.5 py-2.5 text-xs shadow-soft"
              style={{
                left: Math.min(width - 170, Math.max(0, m.left + hover * slot + slot / 2 - 80)),
                top: Math.max(0, y(series[hover].revenue) - 74),
              }}
            >
              <p className="font-semibold">{dateLabel(series[hover].date, g, true)}</p>
              <p className="mt-1 flex justify-between gap-4 text-muted">
                Sales <span className="font-semibold text-ink tabular-nums">{formatRWF(series[hover].revenue)}</span>
              </p>
              <p className="flex justify-between gap-4 text-muted">
                Orders <span className="font-semibold text-ink tabular-nums">{series[hover].orders}</span>
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-5 max-h-80 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card">
              <tr className="border-b border-line text-left text-xs text-muted">
                <th className="py-2 font-semibold">{g === 'day' ? 'Day' : 'Month'}</th>
                <th className="py-2 text-right font-semibold">Orders</th>
                <th className="py-2 text-right font-semibold">Sales incl. VAT</th>
              </tr>
            </thead>
            <tbody>
              {[...series].reverse().map((s) => (
                <tr key={s.date} className={clsx('border-b border-line/60', !s.orders && 'text-subtle')}>
                  <td className="py-2">{dateLabel(s.date, g, true)}</td>
                  <td className="py-2 text-right tabular-nums">{s.orders}</td>
                  <td className="py-2 text-right tabular-nums">{formatRWF(s.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/* ---------------- Top products: ranked table with inline bars ---------------- */

function TopProducts({ data }: { data: DashboardData }) {
  const [all, setAll] = useState(false);
  const rows = all ? data.topProducts : data.topProducts.slice(0, 8);
  const maxUnits = Math.max(1, ...data.topProducts.map((p) => p.units));
  return (
    <section className="card">
      <h2 className="h-display text-xl">Best-selling products</h2>
      <p className="text-13 text-muted">Units sold in this period (coffret contents included). Revenue before order discounts.</p>
      {rows.length ? (
        <table className="mt-5 w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th className="w-8 py-2 font-semibold">#</th>
              <th className="py-2 font-semibold">Product</th>
              <th className="w-[38%] py-2 font-semibold">Units</th>
              <th className="py-2 text-right font-semibold">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p, i) => (
              <tr key={p.productId} className="border-b border-line/60">
                <td className="py-3 text-subtle tabular-nums">{i + 1}</td>
                <td className="py-3 pr-3">
                  {p.slug ? (
                    <a href={`/products/${p.slug}`} target="_blank" rel="noreferrer" className="font-medium hover:text-accent">
                      {p.name}
                    </a>
                  ) : (
                    <span className="font-medium">{p.name}</span>
                  )}
                  <span className="block text-xs text-subtle">{Math.round(p.share * 100)}% of product sales</span>
                </td>
                <td className="py-3 pr-3">
                  <span className="flex items-center gap-2.5">
                    <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-chart-grid">
                      <span className="block h-full rounded-full bg-chart" style={{ width: `${(p.units / maxUnits) * 100}%` }} />
                    </span>
                    <span className="w-7 text-right font-semibold tabular-nums">{p.units}</span>
                  </span>
                </td>
                <td className="py-3 text-right whitespace-nowrap tabular-nums">{formatRWF(p.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="py-10 text-center text-sm text-muted">No products sold in this period.</p>
      )}
      {data.topProducts.length > 8 && (
        <button type="button" onClick={() => setAll((a) => !a)} className="mt-4 text-sm font-medium text-accent hover:underline">
          {all ? 'Show top 8' : `Show all ${data.topProducts.length} products`}
        </button>
      )}
    </section>
  );
}

/* ---------------- Simple labelled horizontal bars ---------------- */

function BarList({
  title,
  subtitle,
  rows,
  format,
}: {
  title: string;
  subtitle: string;
  rows: { key: string; label: string; value: number; note: string }[];
  format: (v: number) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="card">
      <h2 className="h-display text-xl">{title}</h2>
      <p className="text-13 text-muted">{subtitle}</p>
      <ul className="mt-5 space-y-4">
        {rows.map((r) => (
          <li key={r.key}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">
                {r.label} <span className="text-xs font-normal text-subtle">· {r.note}</span>
              </span>
              <span className="text-xs whitespace-nowrap text-muted tabular-nums">{format(r.value)}</span>
            </div>
            <span className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-chart-grid">
              <span className="block h-full rounded-full bg-chart" style={{ width: `${(r.value / max) * 100}%` }} />
            </span>
          </li>
        ))}
        {!rows.length && <li className="py-6 text-center text-sm text-muted">No sales in this period.</li>}
      </ul>
    </section>
  );
}

/* ---------------- helpers ---------------- */

function niceTicks(max: number) {
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

/** Bar with 4px rounded top corners, square at the baseline. */
function roundedTop(x: number, y: number, w: number, h: number, r: number) {
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}
