import { ProductCard } from '@/components/product/ProductCard';
import { getT } from '@/i18n/server';
import { getCategories, getFilters, getProducts } from '@/lib/api';
import type { ProductQuery, ProductSort } from '@/lib/types';
import { CategoryPills } from './CategoryPills';
import { CoffretBanner } from './CoffretBanner';
import { FilterBar } from './FilterBar';
import { Pagination } from './Pagination';
import { ShopHero } from './ShopHero';
import { TrustStrip } from './TrustStrip';

export type ShopSearchParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

/** The shop listing from the Figma shop screen. */
export async function ShopView({ searchParams }: { searchParams: ShopSearchParams }) {
  const t = await getT();
  const query: ProductQuery = {
    category: one(searchParams.category),
    concern: one(searchParams.concern),
    base: one(searchParams.base),
    q: one(searchParams.q),
    sort: one(searchParams.sort) as ProductSort | undefined,
    maxPrice: one(searchParams.maxPrice) ? Number(one(searchParams.maxPrice)) : undefined,
    page: Number(one(searchParams.page) ?? 1) || 1,
    limit: 8,
  };

  const [page, categories, filters, cheapest] = await Promise.all([
    getProducts(query),
    getCategories(),
    getFilters(),
    getProducts({ sort: 'price-asc', limit: 4, giftBox: true }),
  ]);
  const boxFrom = cheapest.items.reduce((sum, p) => sum + p.price, 0) || 52000;

  const href = (overrides: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    Object.entries({ ...searchParams, ...overrides }).forEach(([k, v]) => {
      const value = one(v);
      if (value) params.set(k, value);
    });
    const s = params.toString();
    return s ? `/shop?${s}` : '/shop';
  };
  const categoryHrefs: Record<string, string> = { all: href({ category: undefined, page: undefined }) };
  categories.forEach((c) => (categoryHrefs[c.slug] = href({ category: c.slug, page: undefined })));
  const activeName = query.category ? t(`categories.${query.category}`) : undefined;

  return (
    <>
      <ShopHero title={activeName} />

      <section className="container-page space-y-6 pt-10">
        <CategoryPills categories={categories} active={query.category} hrefs={categoryHrefs} />
        <FilterBar filters={filters} shown={page.items.length} total={page.total} />
        {query.q && <p className="text-sm text-muted">{t('shop.resultsFor', { q: query.q })}</p>}
      </section>

      <section className="container-page pt-8" aria-label={t('nav.shop')}>
        {page.items.length ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {page.items.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i < 4} />
            ))}
          </div>
        ) : (
          <div className="rounded-tile border border-line/60 bg-card px-6 py-16 text-center">
            <p className="h-display text-2xl">{t('shop.emptyTitle')}</p>
            <p className="mt-2 text-sm text-muted">{t('shop.emptyText')}</p>
          </div>
        )}
        <Pagination
          page={page.page}
          label={t('shop.pagination')}
          hrefs={Array.from({ length: page.totalPages }, (_, i) => href({ page: i > 0 ? String(i + 1) : undefined }))}
        />
      </section>

      <CoffretBanner fromPrice={boxFrom} />
      <TrustStrip />
    </>
  );
}
