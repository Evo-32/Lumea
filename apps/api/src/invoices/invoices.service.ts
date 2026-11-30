import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { Invoice, InvoiceLine, InvoiceParty, Order } from '../database/entities';
import { renderInvoicePdf } from './invoice-pdf';

const PAYMENT_LABELS: Record<string, string> = {
  MOBILE_MONEY: 'Mobile Money',
  CARD: 'Card',
  CASH_ON_DELIVERY: 'Cash on delivery',
};

/** Rwanda is UTC+2 all year (no daylight saving). Invoice dates and months follow Kigali time. */
const TZ_OFFSET_MS = 2 * 60 * 60 * 1000;
export const kigali = (d: Date) => new Date(new Date(d).getTime() + TZ_OFFSET_MS);
export const kigaliDate = (d: Date) => kigali(d).toISOString().slice(0, 10);

/** Everything on an invoice except its number/date. Shared by the live flow and the demo data. */
export function invoiceFields(order: Order, seller: InvoiceParty, rate: number) {
  const lines: InvoiceLine[] = [
    ...(order.items ?? []).map((i) => ({
      description: i.name,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      total: i.unitPrice * i.quantity,
      taxBand: 'B' as const,
    })),
    ...(order.giftBoxes ?? []).map((b) => ({
      description: `Bespoke Coffret: ${b.productNames.join(', ')}${b.monogram ? ` (monogram ${b.monogram})` : ''}`,
      quantity: 1,
      unitPrice: b.price,
      total: b.price,
      taxBand: 'B' as const,
    })),
  ];
  if (order.discount > 0) {
    lines.push({ description: `Discount${order.promoCode ? ` (${order.promoCode})` : ''}`, quantity: 1, unitPrice: -order.discount, total: -order.discount, taxBand: 'B' });
  }
  if (order.deliveryFee > 0) {
    lines.push({ description: 'Delivery', quantity: 1, unitPrice: order.deliveryFee, total: order.deliveryFee, taxBand: 'B' });
  }
  const totalInclVat = order.total;
  const vatAmount = Math.round((totalInclVat * rate) / (100 + rate));
  return {
    orderId: order.id,
    orderNumber: order.number,
    currency: 'RWF',
    seller,
    buyer: {
      name: order.customerName,
      tin: order.buyerTin ?? null,
      address: `${order.address}, ${order.city}`,
      email: order.email,
      phone: order.phone,
    },
    lines,
    subtotal: order.subtotal,
    discount: order.discount,
    promoCode: order.promoCode,
    deliveryFee: order.deliveryFee,
    vatRate: rate,
    totalInclVat,
    vatAmount,
    totalExclVat: totalInclVat - vatAmount,
    paymentMethod: PAYMENT_LABELS[order.paymentMethod] + (order.paymentProvider ? ` (${order.paymentProvider})` : ''),
    paymentReference: order.paymentReference,
  };
}


/**
 * Invoices for tax records.
 *
 * - Shop prices INCLUDE VAT (18% in Rwanda), so VAT = total × 18 / 118.
 * - One invoice per paid order, numbered LUM-<year>-<sequence> without gaps.
 * - Invoices are never edited after they are issued. Only the official RRA EBM receipt
 *   details can be added later (see recordEbm and README → "EBM").
 */
@Injectable()
export class InvoicesService {
  private readonly logger = new Logger('Invoices');

  constructor(
    @InjectRepository(Invoice) private readonly invoices: Repository<Invoice>,
    private readonly config: ConfigService,
  ) {}

  get vatRate() {
    return Number(this.config.get('VAT_RATE', 18));
  }

  private get seller(): InvoiceParty {
    return {
      name: this.config.get('COMPANY_NAME', 'LUMEA Skincare Ltd'),
      tin: this.config.get('COMPANY_TIN', null),
      address: this.config.get('COMPANY_ADDRESS', 'Kigali, Rwanda'),
      email: this.config.get('COMPANY_EMAIL', 'care@lumeaskincare.com'),
      phone: this.config.get('COMPANY_PHONE', null),
    };
  }

  /** Creates the invoice for a paid order (does nothing if it already exists). */
  async issueForOrder(order: Order): Promise<Invoice> {
    const existing = await this.invoices.findOne({ where: { orderId: order.id } });
    if (existing) return existing;

    const fields = invoiceFields(order, this.seller, this.vatRate);
    const { totalInclVat, vatAmount } = fields;
    const prefix = this.config.get('INVOICE_PREFIX', 'LUM');
    const year = kigali(new Date()).getUTCFullYear();

    // Sequential numbering; retry if two invoices are issued at the same instant.
    for (let attempt = 0; attempt < 5; attempt++) {
      const last = await this.invoices.findOne({ where: { year }, order: { sequence: 'DESC' } });
      const sequence = (last?.sequence ?? 0) + 1;
      try {
        const invoice = await this.invoices.save(
          this.invoices.create({
            number: `${prefix}-${year}-${String(sequence).padStart(5, '0')}`,
            year,
            sequence,
            ...fields,
          }),
        );
        this.logger.log(`Issued ${invoice.number} for order ${order.number} (${totalInclVat} RWF, VAT ${vatAmount})`);
        // TODO (EBM): send the sale to RRA here (VSDC "saveSales") and store the receipt with recordEbm().
        return invoice;
      } catch (err) {
        if (attempt === 4) throw err;
      }
    }
    throw new Error('Could not number invoice');
  }

  findByOrderId(orderId: string) {
    return this.invoices.findOne({ where: { orderId } });
  }

  async findByNumber(number: string) {
    const invoice = await this.invoices.findOne({ where: { number } });
    if (!invoice) throw new NotFoundException('Invoice not found');
    return invoice;
  }

  pdf(invoice: Invoice) {
    return renderInvoicePdf(invoice);
  }

  /** from / to are "YYYY-MM-DD" (inclusive). */
  list(from?: string, to?: string) {
    const { start, end } = range(from, to);
    return this.invoices.find({ where: { issuedAt: Between(start, end) }, order: { issuedAt: 'DESC' } });
  }

  /** Per-month totals for a year, for VAT returns. */
  async summary(year: number) {
    const rows = await this.list(`${year}-01-01`, `${year}-12-31`);
    const months = Array.from({ length: 12 }, (_, m) => ({ month: `${year}-${String(m + 1).padStart(2, '0')}`, invoices: 0, totalInclVat: 0, vatAmount: 0, totalExclVat: 0 }));
    for (const r of rows) {
      const m = months[kigali(r.issuedAt).getUTCMonth()];
      m.invoices += 1;
      m.totalInclVat += r.totalInclVat;
      m.vatAmount += r.vatAmount;
      m.totalExclVat += r.totalExclVat;
    }
    const total = months.reduce(
      (acc, m) => ({
        invoices: acc.invoices + m.invoices,
        totalInclVat: acc.totalInclVat + m.totalInclVat,
        vatAmount: acc.vatAmount + m.vatAmount,
        totalExclVat: acc.totalExclVat + m.totalExclVat,
      }),
      { invoices: 0, totalInclVat: 0, vatAmount: 0, totalExclVat: 0 },
    );
    return { year, vatRate: this.vatRate, currency: 'RWF', months, total };
  }

  /** Spreadsheet export for the accountant (opens in Excel / Google Sheets). */
  async csv(from?: string, to?: string) {
    const rows = await this.list(from, to);
    const header = [
      'Invoice number',
      'Date',
      'Order number',
      'Customer',
      'Customer TIN',
      'Customer phone',
      'Total excl. VAT (RWF)',
      `VAT ${this.vatRate}% (RWF)`,
      'Total incl. VAT (RWF)',
      'Discount (RWF)',
      'Delivery (RWF)',
      'Payment method',
      'Payment reference',
      'EBM receipt number',
    ];
    const lines = [...rows].reverse().map((r) =>
      [
        r.number,
        kigaliDate(r.issuedAt),
        r.orderNumber,
        r.buyer.name,
        r.buyer.tin ?? '',
        r.buyer.phone ?? '',
        r.totalExclVat,
        r.vatAmount,
        r.totalInclVat,
        r.discount,
        r.deliveryFee,
        r.paymentMethod,
        r.paymentReference ?? '',
        r.ebmReceiptNumber ?? '',
      ]
        .map(csvCell)
        .join(','),
    );
    // BOM so Excel opens accents (é, ’) correctly
    return '﻿' + [header.map(csvCell).join(','), ...lines].join('\r\n');
  }

  /** Store the official RRA EBM receipt details for an invoice. */
  async recordEbm(number: string, data: { receiptNumber: string; sdcId?: string; signature?: string }) {
    const invoice = await this.findByNumber(number);
    if (!data.receiptNumber?.trim()) throw new BadRequestException('EBM receipt number is required');
    invoice.ebmStatus = 'RECORDED';
    invoice.ebmReceiptNumber = data.receiptNumber.trim();
    invoice.ebmSdcId = data.sdcId?.trim() || null;
    invoice.ebmSignature = data.signature?.trim() || null;
    invoice.ebmRecordedAt = new Date().toISOString();
    return this.invoices.save(invoice);
  }
}

function range(from?: string, to?: string) {
  // Day boundaries in Kigali time
  const start = from ? new Date(`${from}T00:00:00+02:00`) : new Date('2000-01-01T00:00:00Z');
  const end = to ? new Date(`${to}T23:59:59.999+02:00`) : new Date('2999-12-31T23:59:59Z');
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) throw new BadRequestException('Dates must be YYYY-MM-DD');
  return { start, end };
}

function csvCell(v: string | number) {
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
