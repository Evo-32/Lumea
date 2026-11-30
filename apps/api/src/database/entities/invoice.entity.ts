import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export interface InvoiceLine {
  description: string;
  quantity: number;
  /** Price per unit, VAT included (RWF) */
  unitPrice: number;
  /** quantity × unitPrice, VAT included (RWF). Negative for discounts. */
  total: number;
  /** RRA tax band: A = exempt, B = 18% standard, C = zero-rated, D = non-VAT */
  taxBand: 'A' | 'B' | 'C' | 'D';
}

export interface InvoiceParty {
  name: string;
  tin: string | null;
  address: string;
  email: string | null;
  phone: string | null;
}

/**
 * A sales invoice. Issued once, when an order is paid, and never edited afterwards
 * (only the EBM receipt fields can be filled in later). Numbers are sequential per year.
 */
@Entity('invoices')
@Index(['year', 'sequence'], { unique: true })
export class Invoice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** e.g. "LUM-2026-00001" */
  @Column({ type: 'varchar', unique: true })
  number: string;

  @Column({ type: 'integer' })
  year: number;

  @Column({ type: 'integer' })
  sequence: number;

  @Index()
  @Column({ type: 'varchar' })
  orderId: string;

  @Index()
  @Column({ type: 'varchar' })
  orderNumber: string;

  @Index()
  @CreateDateColumn()
  issuedAt: Date;

  @Column({ type: 'varchar', default: 'RWF' })
  currency: string;

  @Column({ type: 'simple-json' })
  seller: InvoiceParty;

  @Column({ type: 'simple-json' })
  buyer: InvoiceParty;

  @Column({ type: 'simple-json' })
  lines: InvoiceLine[];

  /** Products + gift boxes, VAT included, before discount */
  @Column({ type: 'integer' })
  subtotal: number;

  @Column({ type: 'integer', default: 0 })
  discount: number;

  @Column({ type: 'varchar', nullable: true })
  promoCode: string | null;

  @Column({ type: 'integer', default: 0 })
  deliveryFee: number;

  @Column({ type: 'real' })
  vatRate: number;

  /** Amount the customer paid */
  @Column({ type: 'integer' })
  totalInclVat: number;

  @Column({ type: 'integer' })
  vatAmount: number;

  @Column({ type: 'integer' })
  totalExclVat: number;

  @Column({ type: 'varchar' })
  paymentMethod: string;

  @Column({ type: 'varchar', nullable: true })
  paymentReference: string | null;

  /** Official RRA EBM receipt — filled in automatically (EBM integration) or by hand from the admin page */
  @Column({ type: 'varchar', default: 'PENDING' })
  ebmStatus: 'PENDING' | 'RECORDED';

  @Column({ type: 'varchar', nullable: true })
  ebmReceiptNumber: string | null;

  @Column({ type: 'varchar', nullable: true })
  ebmSdcId: string | null;

  @Column({ type: 'varchar', nullable: true })
  ebmSignature: string | null;

  /** ISO date-time string */
  @Column({ type: 'varchar', nullable: true })
  ebmRecordedAt: string | null;
}
