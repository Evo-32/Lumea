import type { Metadata } from 'next';
import { BoxBuilder } from '@/components/box/BoxBuilder';
import { getT } from '@/i18n/server';
import { getProducts } from '@/lib/api';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t('box.title') };
}

export default async function BuildBoxPage() {
  const [{ items }, t] = await Promise.all([getProducts({ giftBox: true, limit: 100, sort: 'featured' }), getT()]);
  return (
    <>
      <section className="container-page pt-14 pb-10 text-center md:pt-16">
        <p className="eyebrow text-accent">{t('box.eyebrow')}</p>
        <h1 className="h-display mt-3 text-[2.25rem] leading-tight text-accent md:text-[3rem]">{t('box.title')}</h1>
        <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-muted">{t('box.text')}</p>
      </section>
      <BoxBuilder products={items} />
    </>
  );
}
