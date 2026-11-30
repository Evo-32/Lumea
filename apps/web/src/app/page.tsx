import { BestSellers } from '@/components/home/BestSellers';
import { PRICE_BANDS, type PriceBand } from '@/components/home/BestSellersControls';
import { CategoryTiles } from '@/components/home/CategoryTiles';
import { FeatureStrip } from '@/components/home/FeatureStrip';
import { HomeHero } from '@/components/home/HomeHero';
import { PromoFeature } from '@/components/home/PromoFeature';
import { StoryBanner } from '@/components/home/StoryBanner';
import { TrustStrip } from '@/components/shop/TrustStrip';
import { getCategories, getProducts } from '@/lib/api';
import type { ProductSort } from '@/lib/types';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Home page — Figma "Desktop view". */
export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const bandParam = (Array.isArray(sp.price) ? sp.price[0] : sp.price) as PriceBand | undefined;
  const band: PriceBand = bandParam && bandParam in PRICE_BANDS ? bandParam : 'all';
  const sort = (Array.isArray(sp.sort) ? sp.sort[0] : sp.sort) as ProductSort | undefined;

  const [categories, best] = await Promise.all([
    getCategories(),
    getProducts({ ...PRICE_BANDS[band], sort: sort ?? 'rating', limit: 6 }),
  ]);

  return (
    <>
      <HomeHero />
      <FeatureStrip />
      <CategoryTiles categories={categories} />
      <PromoFeature />
      <BestSellers products={best.items} band={band} />
      <StoryBanner />
      <TrustStrip />
    </>
  );
}
