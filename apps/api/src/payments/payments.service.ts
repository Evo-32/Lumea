import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { Repository } from 'typeorm';
import { Order } from '../database/entities';
import { InvoicesService } from '../invoices/invoices.service';

export interface PaymentUpdate {
  paymentStatus: Order['paymentStatus'];
  status: Order['status'];
  paymentReference: string | null;
}

/**
 * Payment flow
 * ------------
 *  MOBILE_MONEY (MTN MoMo / Airtel Money): order created → push prompt sent to the customer's phone
 *    → customer enters PIN → provider calls our webhook → order PAID.
 *  CARD: order created → secure card link → PAID when the provider confirms.
 *  CASH_ON_DELIVERY: order CONFIRMED right away, paid to the courier (cash or MoMo POS).
 *
 * PAYMENT_MODE=sandbox (default) simulates the provider so the full flow works in development:
 * the confirmation page shows "Approve" / "Decline" buttons in place of a real phone prompt.
 *
 * To go live, implement `sendMobileMoneyPrompt` with the MTN MoMo Collections API
 * (https://momodeveloper.mtn.com) and Airtel Money API (https://developers.airtel.africa),
 * or one aggregator such as Flutterwave / PawaPay, and call `markPaid` from the webhook.
 */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger('Payments');

  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    private readonly config: ConfigService,
    private readonly invoices: InvoicesService,
  ) {}

  /**
   * The one place an order becomes PAID: sandbox approval, provider webhook (live),
   * or the admin page (cash on delivery). Issues the invoice.
   */
  async markPaid(order: Order, reference?: string) {
    if (order.paymentStatus !== 'PAID') {
      order.paymentStatus = 'PAID';
      order.status = order.status === 'PENDING' ? 'CONFIRMED' : order.status;
      order.paidAt = new Date().toISOString();
      if (reference) order.paymentReference = reference;
      order = await this.orders.save(order);
    }
    await this.invoices.issueForOrder(order);
    return order;
  }

  get sandbox() {
    return this.config.get('PAYMENT_MODE', 'sandbox') !== 'live';
  }

  /** Called right after an order is saved. Returns the fields to store on the order. */
  async start(order: Order): Promise<PaymentUpdate> {
    switch (order.paymentMethod) {
      case 'MOBILE_MONEY': {
        const reference = `${order.paymentProvider}-${randomBytes(4).toString('hex').toUpperCase()}`;
        await this.sendMobileMoneyPrompt(order, reference);
        return { paymentStatus: 'PENDING', status: 'PENDING', paymentReference: reference };
      }
      case 'CARD':
        return { paymentStatus: 'PENDING', status: 'PENDING', paymentReference: `CARD-${randomBytes(4).toString('hex').toUpperCase()}` };
      default:
        return { paymentStatus: 'UNPAID', status: 'CONFIRMED', paymentReference: null };
    }
  }

  private async sendMobileMoneyPrompt(order: Order, reference: string) {
    if (this.sandbox) {
      this.logger.log(`[sandbox] ${order.paymentProvider} prompt of ${order.total} RWF to ${order.paymentPhone} (${reference})`);
      return;
    }
    // TODO (live): call the provider's "request to pay" endpoint here with
    // amount=order.total, currency=RWF, payer=order.paymentPhone, externalId=reference.
    this.logger.warn(`Live ${order.paymentProvider} payments are not connected yet — order ${order.number} stays PENDING.`);
  }

  /** Sandbox only: pretend the customer approved or declined on their phone. */
  async simulate(number: string, key: string, outcome: 'approve' | 'decline') {
    if (!this.sandbox) throw new ForbiddenException('Payment simulation is only available in sandbox mode');
    const order = await this.findWithKey(number, key);
    if (order.paymentStatus === 'PAID') return order;
    if (outcome === 'approve') return this.markPaid(order);
    order.paymentStatus = 'FAILED';
    order.status = 'PENDING';
    return this.orders.save(order);
  }

  /** Re-send the prompt after a decline or timeout. */
  async retry(number: string, key: string) {
    const order = await this.findWithKey(number, key);
    if (order.paymentStatus === 'PAID') return order;
    Object.assign(order, await this.start(order));
    return this.orders.save(order);
  }

  private async findWithKey(number: string, key: string) {
    const order = await this.orders
      .createQueryBuilder('o')
      .addSelect('o.accessKey')
      .leftJoinAndSelect('o.items', 'items')
      .leftJoinAndSelect('o.giftBoxes', 'giftBoxes')
      .where('o.number = :number', { number })
      .getOne();
    if (!order || order.accessKey !== key) throw new NotFoundException('Order not found');
    return order;
  }
}
