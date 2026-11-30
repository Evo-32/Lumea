/**
 * Offline sample catalogue — the same data the API seeds into the database
 * (copied from apps/api/src/database/catalog.json). Used only when the API can't be
 * reached and NEXT_PUBLIC_USE_SAMPLE_DATA_FALLBACK isn't "false".
 */
import catalog from '@/data/catalog.json';
import type { Category, Product, ProductDetail, ProductFilters, ProductPage, ProductQuery } from './types';

const categories: Category[] = catalog.categories.map((c) => ({
  id: `cat_${c.slug}`,
  ...c,
  productCount: catalog.products.filter((p) => p.category === c.slug).length,
}));

const products: Product[] = catalog.products.map((p, i) => {
  const cat = categories.find((c) => c.slug === p.category)!;
  return {
    ...p,
    id: `prd_${p.slug}`,
    badge: p.badge ?? null,
    imageUrl: (p as { imageUrl?: string }).imageUrl ?? null,
    giftBoxEligible: true,
    stock: 100,
    createdAt: new Date(Date.UTC(2025, 0, 1 + i)).toISOString(),
    category: { slug: cat.slug, name: cat.name },
  };
});

export const sample = {
  categories: () => categories,

  filters: (): ProductFilters => ({
    concerns: [...new Set(products.map((p) => p.concern))].sort(),
    bases: [...new Set(products.map((p) => p.botanicalBase))].sort(),
    minPrice: Math.min(...products.map((p) => p.price)),
    maxPrice: Math.max(...products.map((p) => p.price)),
  }),

  products: (q: ProductQuery = {}): ProductPage => {
    const term = q.q?.toLowerCase();
    let list = products.filter(
      (p) =>
        (!q.category || p.category.slug === q.category) &&
        (!q.concern || p.concern === q.concern) &&
        (!q.base || p.botanicalBase === q.base) &&
        (q.maxPrice === undefined || p.price <= q.maxPrice) &&
        (q.minPrice === undefined || p.price >= q.minPrice) &&
        (!term || [p.name, p.tagline, p.concern, p.botanicalBase].some((s) => s.toLowerCase().includes(term))),
    );
    const sorters: Record<string, (a: Product, b: Product) => number> = {
      featured: (a, b) => Number(b.featured) - Number(a.featured) || b.reviewCount - a.reviewCount,
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
      newest: (a, b) => b.id.localeCompare(a.id),
    };
    list = [...list].sort(sorters[q.sort ?? 'featured']);
    const page = q.page ?? 1;
    const limit = q.limit ?? 8;
    return {
      items: list.slice((page - 1) * limit, page * limit),
      total: list.length,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(list.length / limit)),
    };
  },

  product: (slug: string): ProductDetail | null => {
    const p = products.find((x) => x.slug === slug);
    if (!p) return null;
    const related = products
      .filter((x) => x.id !== p.id && (x.category.slug === p.category.slug || x.concern === p.concern))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 4);
    return { ...p, related };
  },
};
