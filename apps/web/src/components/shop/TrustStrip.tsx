import { Leaf, Rabbit, ShieldCheck, Truck } from 'lucide-react';
import { getT } from '@/i18n/server';
import { FREE_DELIVERY_THRESHOLD } from '@/lib/config';

export async function TrustStrip() {
  const t = await getT();
  const items = [
    { icon: Leaf, title: t('trust.botanical'), text: t('trust.botanicalText') },
    { icon: Rabbit, title: t('trust.cruelty'), text: t('trust.crueltyText') },
    { icon: Truck, title: t('trust.delivery'), text: t('trust.deliveryText', { price: t.price(FREE_DELIVERY_THRESHOLD) }) },
    { icon: ShieldCheck, title: t('trust.derm'), text: t('trust.dermText') },
  ];
  return (
    <section className="border-t border-line/60">
      <ul className="container-page grid grid-cols-2 gap-x-6 gap-y-8 py-10 md:grid-cols-4">
        {items.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex flex-col items-center text-center">
            <Icon className="mb-2.5 h-5 w-5 text-accent" aria-hidden />
            <p className="text-13 font-semibold">{title}</p>
            <p className="text-xs text-muted">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
