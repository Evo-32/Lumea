import { getT } from '@/i18n/server';
import type { Product } from '@/lib/types';
import { ProductCard } from '@/components/product/ProductCard';
import { BestSellersControls, type PriceBand } from './BestSellersControls';

export async function BestSellers({ products, band }: { products: Product[]; band: PriceBand }) {
  const t = await getT();
  return (
    <section id="best-sellers" className="container-page pb-14 md:pb-20">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="flex items-center gap-2">
            <span className="eyebrow text-accent">{t('home.bestEyebrow')}</span>
            <span className="rounded-full bg-tint px-2.5 py-0.5 text-[0.625rem] font-semibold text-accent">{t('common.rwf')}</span>
          </p>
          <h2 className="h-display mt-2 text-[1.75rem] md:text-[2rem]">{t('home.bestTitle')}</h2>
        </div>
        <BestSellersControls band={band} />
      </div>
      {products.length ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} variant="home" />
          ))}
        </div>
      ) : (
        <p className="mt-8 rounded-tile bg-surface px-6 py-12 text-center text-muted">{t('home.noMatch')}</p>
      )}
    </section>
  );
}
