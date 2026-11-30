import PDFDocument from 'pdfkit';
import type { Invoice } from '../database/entities';
import { kigaliDate } from './invoices.service';

const PLUM = '#532a75';
const INK = '#1b1b1f';
const MUTED = '#6b6470';
const LINE = '#e4e1e7';

const rwf = (n: number) => `${n < 0 ? '-' : ''}${Math.abs(Math.round(n)).toLocaleString('en-US')} RWF`;

/** A4 invoice PDF. Built-in Helvetica keeps it dependency-free. */
export function renderInvoicePdf(inv: Invoice): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: `Invoice ${inv.number}`, Author: inv.seller.name } });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const left = 50;
    const right = doc.page.width - 50;
    const width = right - left;

    // Header
    doc.fillColor(PLUM).font('Helvetica-Bold').fontSize(20).text('LUMEA SKINCARE', left, 50);
    doc.font('Helvetica').fontSize(8).fillColor(MUTED).text('BOTANICAL ATELIER', left, 74, { characterSpacing: 2 });
    doc.font('Helvetica-Bold').fontSize(18).fillColor(INK).text('INVOICE', left, 50, { width, align: 'right' });
    doc.font('Helvetica').fontSize(9).fillColor(MUTED);
    const meta = [
      ['Invoice no.', inv.number],
      ['Date', kigaliDate(inv.issuedAt)],
      ['Order no.', inv.orderNumber],
      ['Currency', inv.currency],
    ];
    meta.forEach(([k, v], i) => {
      doc.fillColor(MUTED).text(k, right - 200, 76 + i * 13, { width: 90 });
      doc.fillColor(INK).text(v, right - 110, 76 + i * 13, { width: 110, align: 'right' });
    });

    // Parties
    const partyTop = 150;
    const party = (title: string, p: Invoice['seller'], x: number) => {
      doc.font('Helvetica-Bold').fontSize(8).fillColor(PLUM).text(title, x, partyTop, { characterSpacing: 1 });
      doc.font('Helvetica-Bold').fontSize(10).fillColor(INK).text(p.name, x, partyTop + 14, { width: 230 });
      doc.font('Helvetica').fontSize(9).fillColor(MUTED);
      const rows = [p.tin ? `TIN: ${p.tin}` : null, p.address, p.email, p.phone].filter(Boolean) as string[];
      rows.forEach((r, i) => doc.text(r, x, partyTop + 29 + i * 12, { width: 230 }));
    };
    party('FROM', inv.seller, left);
    party('BILL TO', inv.buyer, left + width / 2 + 10);

    // Lines table
    let y = 250;
    const cols = { desc: left, qty: left + 300, unit: left + 345, total: left + 425 };
    doc.rect(left, y, width, 22).fill('#f5f2f8');
    doc.font('Helvetica-Bold').fontSize(8).fillColor(PLUM);
    doc.text('DESCRIPTION', cols.desc + 8, y + 7);
    doc.text('QTY', cols.qty, y + 7, { width: 35, align: 'right' });
    doc.text('UNIT PRICE', cols.unit, y + 7, { width: 75, align: 'right' });
    doc.text('AMOUNT', cols.total, y + 7, { width: right - cols.total - 8, align: 'right' });
    y += 30;

    doc.font('Helvetica').fontSize(9).fillColor(INK);
    for (const line of inv.lines) {
      const h = Math.max(14, doc.heightOfString(line.description, { width: 280 }));
      if (y + h > doc.page.height - 200) {
        doc.addPage();
        y = 60;
      }
      doc.fillColor(INK).text(line.description, cols.desc + 8, y, { width: 280 });
      doc.text(String(line.quantity), cols.qty, y, { width: 35, align: 'right' });
      doc.text(rwf(line.unitPrice), cols.unit, y, { width: 75, align: 'right' });
      doc.text(rwf(line.total), cols.total, y, { width: right - cols.total - 8, align: 'right' });
      y += h + 8;
      doc.moveTo(left, y - 4).lineTo(right, y - 4).strokeColor(LINE).lineWidth(0.5).stroke();
    }

    // Totals
    y += 10;
    const totals: [string, string, boolean?][] = [
      ['Total excl. VAT', rwf(inv.totalExclVat)],
      [`VAT ${inv.vatRate}% (tax band B)`, rwf(inv.vatAmount)],
      ['Total incl. VAT', rwf(inv.totalInclVat), true],
    ];
    totals.forEach(([k, v, strong]) => {
      doc.font(strong ? 'Helvetica-Bold' : 'Helvetica').fontSize(strong ? 11 : 9).fillColor(strong ? PLUM : INK);
      doc.text(k, right - 260, y, { width: 150 });
      doc.text(v, right - 110, y, { width: 110, align: 'right' });
      y += strong ? 18 : 14;
    });

    // Payment & EBM
    y += 16;
    doc.font('Helvetica-Bold').fontSize(8).fillColor(PLUM).text('PAYMENT', left, y, { characterSpacing: 1 });
    doc.font('Helvetica').fontSize(9).fillColor(INK).text(`${inv.paymentMethod}${inv.paymentReference ? ` · Ref. ${inv.paymentReference}` : ''} · Paid`, left, y + 13);
    y += 40;
    doc.font('Helvetica-Bold').fontSize(8).fillColor(PLUM).text('RRA EBM RECEIPT', left, y, { characterSpacing: 1 });
    doc.font('Helvetica').fontSize(9).fillColor(INK);
    if (inv.ebmReceiptNumber) {
      doc.text(`Receipt no. ${inv.ebmReceiptNumber}${inv.ebmSdcId ? ` · SDC ID ${inv.ebmSdcId}` : ''}`, left, y + 13);
      if (inv.ebmSignature) doc.text(`Signature: ${inv.ebmSignature}`, left, y + 26, { width });
    } else {
      doc.fillColor(MUTED).text('The official EBM receipt for this sale is issued separately.', left, y + 13);
    }

    // Footer
    doc.font('Helvetica').fontSize(8).fillColor(MUTED).text(
      `Prices include VAT. Thank you for choosing ${inv.seller.name}.`,
      left,
      doc.page.height - 70,
      { width, align: 'center' },
    );

    doc.end();
  });
}
