import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';

export const PAYMENT_METHODS = ['MOBILE_MONEY', 'CARD', 'CASH_ON_DELIVERY'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const MOBILE_PROVIDERS = ['MTN', 'AIRTEL'] as const;
export type MobileProvider = (typeof MOBILE_PROVIDERS)[number];

/** UNPAID → PENDING (prompt sent) → PAID, or FAILED */
export type PaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED';
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Human-friendly number, e.g. "LUM-24A7K9" */
  @Column({ type: 'varchar', unique: true })
  number: string;

  /** Secret that lets a guest view their own order (sent once, at checkout) */
  @Column({ type: 'varchar', select: false })
  accessKey: string;

  @Column({ type: 'varchar' })
  customerName: string;

  @Index()
  @Column({ type: 'varchar' })
  email: string;

  @Column({ type: 'varchar' })
  phone: string;

  @Column({ type: 'varchar' })
  address: string;

  @Column({ type: 'varchar' })
  city: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  /** Buyer's TIN, for business customers who need it on their invoice */
  @Column({ type: 'varchar', nullable: true })
  buyerTin: string | null;

  /** ISO date-time, set when the payment is confirmed */
  @Column({ type: 'varchar', nullable: true })
  paidAt: string | null;

  @Column({ type: 'varchar' })
  paymentMethod: PaymentMethod;

  @Column({ type: 'varchar', nullable: true })
  paymentProvider: MobileProvider | null;

  /** Number that receives the MoMo / Airtel Money prompt */
  @Column({ type: 'varchar', nullable: true })
  paymentPhone: string | null;

  @Column({ type: 'varchar', default: 'UNPAID' })
  paymentStatus: PaymentStatus;

  @Column({ type: 'varchar', nullable: true })
  paymentReference: string | null;

  @Column({ type: 'varchar', default: 'PENDING' })
  status: OrderStatus;

  @Column({ type: 'integer' })
  subtotal: number;

  @Column({ type: 'varchar', nullable: true })
  promoCode: string | null;

  @Column({ type: 'integer', default: 0 })
  discount: number;

  @Column({ type: 'integer' })
  deliveryFee: number;

  @Column({ type: 'integer' })
  total: number;

  @Index()
  @Column({ type: 'varchar', nullable: true })
  userId: string | null;

  @ManyToOne(() => User, (u) => u.orders, { nullable: true })
  user: User | null;

  @OneToMany(() => OrderItem, (i) => i.order, { cascade: true, eager: true })
  items: OrderItem[];

  @OneToMany(() => GiftBox, (b) => b.order, { cascade: true, eager: true })
  giftBoxes: GiftBox[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Order, (o) => o.items, { onDelete: 'CASCADE' })
  order: Order;

  @Column({ type: 'varchar' })
  productId: string;

  /** Name and price are copied at purchase time so later edits don't change old orders */
  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'integer' })
  unitPrice: number;

  @Column({ type: 'integer' })
  quantity: number;
}

@Entity('gift_boxes')
export class GiftBox {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Order, (o) => o.giftBoxes, { onDelete: 'CASCADE' })
  order: Order;

  @Column({ type: 'integer' })
  price: number;

  @Column({ type: 'simple-json' })
  productIds: string[];

  @Column({ type: 'simple-json' })
  productNames: string[];

  @Column({ type: 'varchar', nullable: true })
  skinTone: string | null;

  @Column({ type: 'varchar', nullable: true })
  boxStyle: string | null;

  @Column({ type: 'simple-json' })
  extras: string[];

  @Column({ type: 'varchar', nullable: true })
  monogram: string | null;

  @Column({ type: 'text', nullable: true })
  message: string | null;
}
