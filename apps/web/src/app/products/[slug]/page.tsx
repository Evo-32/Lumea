import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, Droplets, Leaf, Mountain } from 'lucide-react';
import { ProductActions } from '@/components/product/ProductActions';
import { ProductCard } from '@/components/product/ProductCard';
import { ProductVisual } from '@/components/product/ProductVisual';
import { Stars } from '@/components/ui/Stars';
import { getT } from '@/i18n/server';
import { getProduct } from '@/lib/api';
import { FREE_DELIVERY_THRESHOLD } from '@/lib/config';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  return product ? { title: product.name, description: product.tagline } : { title: 'Not found' };
}

export default async function ProductPage({ params }: Props) {
  const [product, t] = await Promise.all([getProduct((await params).slug), getT()]);
  if (!product) notFound();

  return (
    <>
      <div className="container-page pt-8">
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted" aria-label={t('product.breadcrumb')}>
          <Link href="/shop" className="hover:text-accent">{t('nav.shop')}</Link>
          <ChevronRight className="h-3 w-3" aria-hidden />
          <Link href={`/shop?category=${product.category.slug}`} className="hover:text-accent">
            {t(`categories.${product.category.slug}`)}
          </Link>
          <ChevronRight className="h-3 w-3" aria-hidden />
          <span className="text-ink" aria-current="page">{product.name}</span>
        </nav>
      </div>

      <section className="container-page grid gap-10 py-10 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-16 md:py-12">
        <div className="relative md:sticky md:top-28 md:self-start">
          <ProductVisual
            name={product.name}
            slug={product.slug}
            vessel={product.vessel}
            imageUrl={product.imageUrl}
            priority
            sizes="(min-width: 768px) 40vw, 100vw"
            className="mx-auto aspect-square w-full max-w-[30rem] rounded-[2rem] border border-line/60"
          />
          {product.badge && (
            <span className="absolute top-5 left-5 rounded-full bg-primary px-3 py-1.5 text-[0.625rem] font-bold tracking-[0.08em] text-white uppercase">
              {product.badge}
            </span>
          )}
        </div>

        <div className="flex max-w-xl flex-col">
          <p className="eyebrow text-accent">{t(`categories.${product.category.slug}`)}</p>
          <h1 className="h-display mt-3 text-[2rem] leading-tight md:text-[2.5rem]">{product.name}</h1>
          <div className="mt-3 flex items-center gap-3">
            <Stars rating={product.rating} reviews={product.reviewCount} size={14} />
            <span className="text-xs text-muted">· {product.size}</span>
          </div>
          <p className="mt-6 text-2xl font-semibold text-accent">{t.price(product.price)}</p>
          <p className="mt-5 leading-relaxed text-muted">{product.description}</p>

          <dl className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { icon: Droplets, label: t('product.concern'), value: product.concern },
              { icon: Leaf, label: t('product.base'), value: product.botanicalBase },
              { icon: Mountain, label: t('product.origin'), value: 'Musanze, RW' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-2xl border border-line/60 bg-surface p-4">
                <Icon className="h-4 w-4 text-accent" aria-hidden />
                <dt className="mt-2 text-2xs text-muted">{label}</dt>
                <dd className="text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8">
            <ProductActions product={product} />
          </div>
          <p className="mt-4 text-xs text-muted">{t('product.freeDelivery', { price: t.price(FREE_DELIVERY_THRESHOLD) })}</p>

          <div className="mt-8 divide-y divide-line border-y border-line">
            <details className="group py-5" open>
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
                {t('product.ingredients')} <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" aria-hidden />
              </summary>
              <ul className="mt-4 flex flex-wrap gap-2">
                {product.ingredients.map((i) => (
                  <li key={i} className="chip">{i}</li>
                ))}
              </ul>
            </details>
            <details className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
                {t('product.howToUse')} <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" aria-hidden />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted">{product.howToUse}</p>
            </details>
          </div>
        </div>
      </section>

      {product.related.length > 0 && (
        <section className="container-page pb-16 md:pb-20">
          <h2 className="h-display text-[1.75rem]">{t('product.related')}</h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {product.related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
