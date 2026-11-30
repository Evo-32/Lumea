import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Category, Invoice, Order, Product } from '../database/entities';
import { InvoicesService, kigaliDate } from '../invoices/invoices.service';

const DAY = 24 * 60 * 60 * 1000;

export interface Kpis {
  revenue: number;
  vat: number;
  revenueExclVat: number;
  orders: number;
  avgOrder: number;
  itemsSold: number;
  customers: number;
  giftBoxes: number;
  discounts: number;
}

/**
 * Business dashboard. Counts only PAID orders (= orders with an invoice), dated by
 * invoice date in Kigali time, so the figures always match the tax summary.
 */
@Injectable()
export class DashboardService {
  constructor(
    private readonly invoices: InvoicesService,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
  ) {}

  /** from / to: "YYYY-MM-DD" in Kigali time, inclusive. Defaults to the last 30 days. */
  async build(fromParam?: string, toParam?: string) {
    const today = kigaliDate(new Date());
    const to = toParam || today;
    const from = fromParam || shiftDate(to, -29);
    const days = Math.round((Date.parse(to) - Date.parse(from)) / DAY) + 1;
    if (!(days > 0) || days > 3700) throw new BadRequestException('Choose a valid date range');

    // Previous period of the same length, for the "vs previous period" comparison
    const prevTo = shiftDate(from, -1);
    const prevFrom = shiftDate(prevTo, -(days - 1));

    const [current, previous] = await Promise.all([this.invoices.list(from, to), this.invoices.list(prevFrom, prevTo)]);
    const [orders, prevOrders] = await Promise.all([this.ordersFor(current), this.ordersFor(previous)]);

    const granularity: 'day' | 'month' = days > 62 ? 'month' : 'day';
    const products = await this.products.find();
    const categories = await this.categories.find({ order: { sortOrder: 'ASC' } });
    const productById = new Map(products.map((p) => [p.id, p]));

    // ---- Product & category sales (gift box contents count as units at their list price)
    const units = new Map<string, { units: number; revenue: number; name: string }>();
    const add = (productId: string, name: string, qty: number, revenue: number) => {
      const row = units.get(productId) ?? { units: 0, revenue: 0, name };
      row.units += qty;
      row.revenue += revenue;
      units.set(productId, row);
    };
    let giftBoxes = 0;
    for (const o of orders) {
      for (const i of o.items) add(i.productId, i.name, i.quantity, i.unitPrice * i.quantity);
      for (const b of o.giftBoxes) {
        giftBoxes += 1;
        b.productIds.forEach((id, idx) => add(id, b.productNames[idx] ?? productById.get(id)?.name ?? 'Unknown', 1, productById.get(id)?.price ?? 0));
      }
    }
    const productRevenue = [...units.values()].reduce((s, r) => s + r.revenue, 0) || 1;
    const topProducts = [...units.entries()]
      .map(([productId, r]) => ({
        productId,
        name: r.name,
        slug: productById.get(productId)?.slug ?? null,
        category: productById.get(productId)?.category?.slug ?? null,
        units: r.units,
        revenue: r.revenue,
        share: r.revenue / productRevenue,
      }))
      .sort((a, b) => b.units - a.units || b.revenue - a.revenue);

    const byCategory = categories
      .map((c) => {
        const rows = topProducts.filter((p) => p.category === c.slug);
        return { slug: c.slug, name: c.name, units: rows.reduce((s, r) => s + r.units, 0), revenue: rows.reduce((s, r) => s + r.revenue, 0) };
      })
      .filter((c) => c.units > 0)
      .sort((a, b) => b.revenue - a.revenue);

    // ---- Payment methods
    const payKey = (o: Order) => (o.paymentMethod === 'MOBILE_MONEY' ? (o.paymentProvider ?? 'MTN') : o.paymentMethod === 'CARD' ? 'CARD' : 'CASH');
    const payments = ['MTN', 'AIRTEL', 'CARD', 'CASH'].map((method) => {
      const rows = orders.filter((o) => payKey(o) === method);
      return { method, orders: rows.length, revenue: rows.reduce((s, o) => s + o.total, 0) };
    });

    // ---- Sales over time (every bucket present, zeros included, so gaps are honest)
    const buckets = new Map<string, { revenue: number; orders: number }>();
    if (granularity === 'day') {
      for (let i = 0; i < days; i++) buckets.set(shiftDate(from, i), { revenue: 0, orders: 0 });
    } else {
      let cursor = from.slice(0, 7);
      while (cursor <= to.slice(0, 7)) {
        buckets.set(cursor, { revenue: 0, orders: 0 });
        cursor = nextMonth(cursor);
      }
    }
    for (const inv of current) {
      const key = granularity === 'day' ? kigaliDate(inv.issuedAt) : kigaliDate(inv.issuedAt).slice(0, 7);
      const b = buckets.get(key);
      if (b) {
        b.revenue += inv.totalInclVat;
        b.orders += 1;
      }
    }

    // ---- Waiting for money right now (not limited to the period)
    const awaiting = await this.orders.find({ where: { paymentStatus: In(['UNPAID', 'PENDING']) }, select: { id: true, total: true } });

    return {
      range: { from, to, days, granularity, previousFrom: prevFrom, previousTo: prevTo },
      kpis: this.kpis(current, orders, giftBoxes),
      previous: this.kpis(previous, prevOrders, prevOrders.reduce((s, o) => s + o.giftBoxes.length, 0)),
      series: [...buckets.entries()].map(([date, v]) => ({ date, ...v })),
      topProducts,
      categories: byCategory,
      payments,
      awaiting: { orders: awaiting.length, value: awaiting.reduce((s, o) => s + o.total, 0) },
      recentInvoices: current.slice(0, 6),
    };
  }

  private async ordersFor(invoices: Invoice[]) {
    if (!invoices.length) return [];
    return this.orders.find({ where: { id: In(invoices.map((i) => i.orderId)) } });
  }

  private kpis(invoices: Invoice[], orders: Order[], giftBoxes: number): Kpis {
    const revenue = invoices.reduce((s, i) => s + i.totalInclVat, 0);
    const vat = invoices.reduce((s, i) => s + i.vatAmount, 0);
    return {
      revenue,
      vat,
      revenueExclVat: revenue - vat,
      orders: invoices.length,
      avgOrder: invoices.length ? Math.round(revenue / invoices.length) : 0,
      itemsSold:
        orders.reduce((s, o) => s + o.items.reduce((n, i) => n + i.quantity, 0) + o.giftBoxes.reduce((n, b) => n + b.productIds.length, 0), 0),
      customers: new Set(invoices.map((i) => (i.buyer.email ?? i.buyer.name).toLowerCase())).size,
      giftBoxes,
      discounts: invoices.reduce((s, i) => s + i.discount, 0),
    };
  }
}

function shiftDate(date: string, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}

function nextMonth(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
}

