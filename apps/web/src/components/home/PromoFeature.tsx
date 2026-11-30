import Link from 'next/link';
import { ArrowRight, Leaf } from 'lucide-react';
import { getT } from '@/i18n/server';
import { ProductVisual } from '@/components/product/ProductVisual';

export async function PromoFeature() {
  const t = await getT();
  return (
    <section className="container-page pb-14 md:pb-20">
      <div className="grid items-center gap-10 overflow-hidden rounded-[2rem] border border-line/60 bg-surface-2 p-8 md:grid-cols-[1.2fr_1fr] md:p-14">
        <div className="max-w-lg">
          <p className="eyebrow text-accent">{t('home.promoEyebrow')}</p>
          <h2 className="h-display mt-3 text-[2rem] leading-tight md:text-[2.5rem]">
            {t('home.promoTitle1')}
            <br />
            <em className="text-accent">{t('home.promoTitle2')}</em>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted md:text-[0.9375rem]">{t('home.promoText')}</p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Link href="/about" className="btn-primary px-6 py-3">
              {t('home.discoverMore')} <ArrowRight className="h-4 w-4" />
            </Link>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              <Leaf className="h-3.5 w-3.5 text-accent" /> {t('home.zeroSynthetic')}
            </span>
          </div>
        </div>
        <ProductVisual
          name="Velvet Recovery Crème"
          slug="promo-velvet"
          vessel="jar"
          imageUrl="/images/products/6.png"
          className="mx-auto aspect-square w-full max-w-[20rem] rounded-[1.75rem]"
        />
      </div>
    </section>
  );
}
