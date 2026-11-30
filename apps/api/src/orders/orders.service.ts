import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { DataSource, In, Repository } from 'typeorm';
import { GiftBox, Order, OrderItem, Product } from '../database/entities';
import { PaymentsService } from '../payments/payments.service';
import { PromoService } from '../promo/promo.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
    private readonly config: ConfigService,
    private readonly promo: PromoService,
    private readonly payments: PaymentsService,
  ) {}

  private get freeDeliveryThreshold() {
    return Number(this.config.get('FREE_DELIVERY_THRESHOLD', 45000));
  }

  private get deliveryFee() {
    return Number(this.config.get('DELIVERY_FEE', 2000));
  }

  async create(dto: CreateOrderDto, userId?: string) {
    const giftBoxes = dto.giftBoxes ?? [];
    if (dto.items.length === 0 && giftBoxes.length === 0) {
      throw new BadRequestException('Your cart is empty');
    }

    // Prices always come from the database, never from the browser.
    const ids = [...new Set([...dto.items.map((i) => i.productId), ...giftBoxes.flatMap((b) => b.productIds)])];
    const found = await this.products.findBy({ id: In(ids) });
    const byId = new Map(found.map((p) => [p.id, p]));
    const missing = ids.filter((id) => !byId.has(id));
    if (missing.length) throw new BadRequestException('Some products in your bag are no longer available. Please refresh your bag.');

    const items = dto.items.map((i) => {
      const p = byId.get(i.productId)!;
      return { productId: p.id, name: p.name, unitPrice: p.price, quantity: i.quantity };
    });

    const boxes = giftBoxes.map((b) => {
      const chosen = b.productIds.map((id) => byId.get(id)!);
      const notEligible = chosen.filter((p) => !p.giftBoxEligible);
      if (notEligible.length) {
        throw new BadRequestException(`Not available for gift boxes: ${notEligible.map((p) => p.name).join(', ')}`);
      }
      return {
        price: chosen.reduce((sum, p) => sum + p.price, 0),
        productIds: chosen.map((p) => p.id),
        productNames: chosen.map((p) => p.name),
        skinTone: b.skinTone ?? null,
        boxStyle: b.boxStyle ?? null,
        extras: b.extras ?? [],
        monogram: b.monogram?.toUpperCase() ?? null,
        message: b.message ?? null,
      };
    });

    // Stock: count every unit, loose or inside a gift box.
    const units = new Map<string, number>();
    items.forEach((i) => units.set(i.productId, (units.get(i.productId) ?? 0) + i.quantity));
    boxes.forEach((b) => b.productIds.forEach((id) => units.set(id, (units.get(id) ?? 0) + 1)));
    for (const [id, qty] of units) {
      const p = byId.get(id)!;
      if (p.stock < qty) throw new BadRequestException(`Only ${p.stock} left of ${p.name}`);
    }

    const subtotal =
      items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0) + boxes.reduce((sum, b) => sum + b.price, 0);
    const promo = dto.promoCode ? this.promo.apply(dto.promoCode, subtotal) : null;
    const discount = promo?.discount ?? 0;
    const deliveryFee = subtotal >= this.freeDeliveryThreshold ? 0 : this.deliveryFee;
    const accessKey = randomBytes(16).toString('hex');

    const saved = await this.ds.transaction(async (tx) => {
      for (const [id, qty] of units) {
        await tx.decrement(Product, { id }, 'stock', qty);
      }
      const order = tx.create(Order, {
        number: this.orderNumber(),
        accessKey,
        customerName: dto.customerName.trim(),
        email: dto.email.toLowerCase().trim(),
        phone: dto.phone.trim(),
        address: dto.address.trim(),
        city: dto.city.trim(),
        notes: dto.notes ?? null,
        buyerTin: dto.buyerTin ?? null,
        paymentMethod: dto.paymentMethod,
        paymentProvider: dto.paymentMethod === 'MOBILE_MONEY' ? dto.paymentProvider! : null,
        paymentPhone: dto.paymentMethod === 'MOBILE_MONEY' ? (dto.paymentPhone ?? dto.phone).trim() : null,
        subtotal,
        promoCode: promo?.code ?? null,
        discount,
        deliveryFee,
        total: subtotal - discount + deliveryFee,
        userId: userId ?? null,
        items: items.map((i) => tx.create(OrderItem, i)),
        giftBoxes: boxes.map((b) => tx.create(GiftBox, b)),
      });
      Object.assign(order, await this.payments.start(order));
      return tx.save(order);
    });

    return { ...this.clean(saved), accessKey };
  }

  /** Guest access: the order number plus the secret key returned at checkout. */
  async findByKey(number: string, key: string) {
    const order = await this.orders
      .createQueryBuilder('o')
      .addSelect('o.accessKey')
      .leftJoinAndSelect('o.items', 'items')
      .leftJoinAndSelect('o.giftBoxes', 'giftBoxes')
      .where('o.number = :number', { number })
      .getOne();
    if (!order || order.accessKey !== key) throw new NotFoundException('Order not found');
    return this.clean(order);
  }

  async findMine(userId: string) {
    const orders = await this.orders.find({ where: { userId }, order: { createdAt: 'DESC' } });
    return orders.map((o) => this.clean(o));
  }

  async findMineByNumber(userId: string, number: string) {
    const order = await this.orders.findOne({ where: { number, userId } });
    if (!order) throw new NotFoundException('Order not found');
    return this.clean(order);
  }

  private clean(order: Order) {
    const { accessKey, user, ...rest } = order;
    return {
      ...rest,
      items: (order.items ?? []).map(({ order: _o, ...i }) => i),
      giftBoxes: (order.giftBoxes ?? []).map(({ order: _o, ...b }) => b),
    };
  }

  private orderNumber() {
    return `LUM-${randomBytes(3).toString('hex').toUpperCase()}`;
  }
}
