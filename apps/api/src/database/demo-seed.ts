/**
 * npm run demo   (from the repo root)
 *
 * Fills a SEPARATE database (data/demo.sqlite) with ~4 months of realistic sample sales
 * so you can explore the dashboard. It refuses to touch any other database file,
 * so your real orders and tax records are never mixed with demo data.
 */
import 'reflect-metadata';
import { randomBytes } from 'crypto';
import { DataSource } from 'typeorm';
import { invoiceFields } from '../invoices/invoices.service';
import { databaseOptions } from './data-source';
import { GiftBox, Invoice, Order, OrderItem, Product } from './entities';
import { seedCatalog } from './seed-catalog';

const DB_PATH = process.env.DB_PATH ?? '';
if (!/demo/i.test(DB_PATH)) {
  console.error('Refusing to add demo data: DB_PATH must point to a demo database (e.g. data/demo.sqlite).');
  process.exit(1);
}

// Small deterministic random generator, so the demo looks the same every time
let seed = 20261130;
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = <T>(items: T[], weights: number[]) => {
  let r = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) if ((r -= weights[i]) <= 0) return items[i];
  return items[items.length - 1];
};

const NAMES = ['Ariane Umutoni', 'Kalisa Jean', 'Mutesi Grace', 'Habimana Eric', 'Uwase Diane', 'Niyonsaba Claire', 'Mugisha Patrick', 'Ingabire Aline', 'Keza Sandrine', 'Nshuti Olivier', 'Iradukunda Joy', 'Uwimana Alice', 'Gatete Paul', 'Mukamana Rose', 'Bizimana Yves', 'Umutesi Linda', 'Ishimwe Kevin', 'Uwera Chantal', 'Ndayisaba Fred', 'Akaliza Nadia'];
const CITIES = ['Kigali', 'Kigali', 'Kigali', 'Kigali', 'Musanze', 'Huye', 'Rubavu'];
// How popular each product is (by slug); anything not listed gets 1
const POPULARITY: Record<string, number> = {
  'radiance-nectar-serum': 10,
  'lavender-plum-hydrosol-mist': 8,
  'velvet-recovery-creme': 7,
  'sun-shield-botanical-spf-50': 6,
  'highland-melt-cleanser': 5,
  'plum-lavender-lip-elixir': 5,
  'serenity-pillow-vapor': 4,
  'volcanic-ash-clarifying-polish': 3,
  'lavender-oat-body-butter': 3,
  'rosemary-scalp-tonic': 2,
  'plum-bloom-cheek-tint': 2,
  'highland-mineral-bath-soak': 2,
};

async function main() {
  const ds = await new DataSource(databaseOptions()).initialize();
  await seedCatalog(ds);
  if ((await ds.getRepository(Invoice).count()) > 0) {
    console.log('Demo database already has sales. Delete data/demo.sqlite to regenerate.');
    await ds.destroy();
    return;
  }

  const products = await ds.getRepository(Product).find();
  const weights = products.map((p) => POPULARITY[p.slug] ?? 1);
  const DAY = 24 * 60 * 60 * 1000;
  const now = Date.now();
  const sales: { order: Order; at: Date }[] = [];

  for (let d = 120; d >= 0; d--) {
    const day = new Date(now - d * DAY);
    const weekend = [5, 6].includes(day.getUTCDay()) ? 1.6 : 1; // Fri/Sat busier
    const growth = 0.6 + (1 - d / 120) * 1.4; // business is growing
    const count = Math.floor(rand() * 2.2 * growth * weekend + (rand() < 0.5 ? 1 : 0));
    for (let n = 0; n < count; n++) {
      const at = new Date(day.getTime() - Math.floor(rand() * 10 * 60 * 60 * 1000));
      if (at.getTime() > now) continue;
      const name = NAMES[Math.floor(rand() * NAMES.length)];
      const order = new Order();
      order.number = `LUM-${randomBytes(3).toString('hex').toUpperCase()}`;
      order.accessKey = randomBytes(16).toString('hex');
      order.customerName = name;
      order.email = `${name.split(' ')[0].toLowerCase()}@example.com`;
      order.phone = `+25078${String(1000000 + Math.floor(rand() * 8999999))}`;
      order.address = `KG ${100 + Math.floor(rand() * 600)} St`;
      order.city = CITIES[Math.floor(rand() * CITIES.length)];
      order.buyerTin = rand() < 0.08 ? String(100000000 + Math.floor(rand() * 899999999)) : null;
      const method = pick(['MTN', 'AIRTEL', 'CARD', 'CASH'], [55, 20, 15, 10]);
      order.paymentMethod = method === 'CARD' ? 'CARD' : method === 'CASH' ? 'CASH_ON_DELIVERY' : 'MOBILE_MONEY';
      order.paymentProvider = method === 'MTN' || method === 'AIRTEL' ? method : null;
      order.paymentPhone = order.paymentProvider ? order.phone : null;
      order.paymentReference = order.paymentProvider ? `${method}-${randomBytes(4).toString('hex').toUpperCase()}` : null;
      order.paymentStatus = 'PAID';
      order.status = 'DELIVERED';
      order.paidAt = at.toISOString();
      order.createdAt = at;
      order.items = [];
      order.giftBoxes = [];

      const lines = 1 + Math.floor(rand() * 2.4);
      for (let l = 0; l < lines; l++) {
        const p = pick(products, weights);
        const existing = order.items.find((i) => i.productId === p.id);
        if (existing) existing.quantity += 1;
        else order.items.push(Object.assign(new OrderItem(), { productId: p.id, name: p.name, unitPrice: p.price, quantity: rand() < 0.2 ? 2 : 1 }));
      }
      if (rand() < 0.12) {
        const chosen = new Set<Product>();
        while (chosen.size < 4) chosen.add(pick(products, weights));
        const list = [...chosen];
        order.giftBoxes.push(
          Object.assign(new GiftBox(), {
            price: list.reduce((s, p) => s + p.price, 0),
            productIds: list.map((p) => p.id),
            productNames: list.map((p) => p.name),
            skinTone: 'Melanin Rich',
            boxStyle: 'Imperial Violet',
            extras: ['Hand-dried Musanze Lavender Sprig'],
            monogram: name.split(' ').map((w) => w[0]).join(''),
            message: null,
          }),
        );
      }
      order.subtotal = order.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0) + order.giftBoxes.reduce((s, b) => s + b.price, 0);
      order.promoCode = rand() < 0.15 ? 'LUMEA15' : null;
      order.discount = order.promoCode ? Math.round(order.subtotal * 0.15) : 0;
      order.deliveryFee = order.subtotal >= 45000 ? 0 : 2000;
      order.total = order.subtotal - order.discount + order.deliveryFee;
      order.notes = null;
      order.userId = null;
      sales.push({ order, at });
    }
  }

  sales.sort((a, b) => a.at.getTime() - b.at.getTime());
  const seller = { name: 'LUMEA Skincare Ltd', tin: '000000000', address: 'KG 7 Ave, Kigali, Rwanda', email: 'care@lumeaskincare.com', phone: '+250 788 000 123' };
  const seqByYear = new Map<number, number>();

  await ds.transaction(async (tx) => {
    for (const { order, at } of sales) {
      const saved = await tx.save(order);
      const year = new Date(at.getTime() + 2 * 60 * 60 * 1000).getUTCFullYear();
      const sequence = (seqByYear.get(year) ?? 0) + 1;
      seqByYear.set(year, sequence);
      await tx.save(
        tx.create(Invoice, {
          number: `LUM-${year}-${String(sequence).padStart(5, '0')}`,
          year,
          sequence,
          issuedAt: at,
          ...invoiceFields(saved, seller, 18),
          ebmStatus: rand() < 0.7 ? 'RECORDED' : 'PENDING',
        }),
      );
    }
  });

  console.log(`Demo data: ${sales.length} paid orders over the last 4 months, in ${DB_PATH}.`);
  await ds.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
