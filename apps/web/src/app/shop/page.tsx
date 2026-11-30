import type { Metadata } from 'next';
import { ShopView, type ShopSearchParams } from '@/components/shop/ShopView';
import { getT } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t('nav.shop') };
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<ShopSearchParams> }) {
  return <ShopView searchParams={await searchParams} />;
}
