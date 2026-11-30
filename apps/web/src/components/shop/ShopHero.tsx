import { getT } from '@/i18n/server';
import { LotusIcon } from '@/components/ui/LotusIcon';

export async function ShopHero({ title }: { title?: string }) {
  const t = await getT();
  const stats = [
    { value: '100%', label: t('shop.statDistilled') },
    { value: '2,400m', label: t('shop.statElevation') },
    { value: '0%', label: t('shop.statSynthetics') },
  ];
  return (
    <section className="bg-surface">
      <div className="container-page flex flex-col gap-8 py-12 md:flex-row md:items-end md:justify-between md:py-16">
        <div className="max-w-2xl">
          <span className="eyebrow inline-flex items-center gap-1.5 rounded-full bg-bg px-3.5 py-1.5 text-accent shadow-soft">
            <LotusIcon className="h-3.5 w-3.5" /> {t('shop.eyebrow')}
          </span>
          <h1 className="h-display mt-4 text-[2rem] leading-tight md:text-[2.5rem]">{title ?? t('shop.title')}</h1>
          <p className="mt-4 max-w-xl leading-relaxed text-muted">{t('shop.text')}</p>
        </div>
        <dl className="flex shrink-0 gap-7 self-start rounded-tile border border-line/60 bg-bg px-6 py-4 shadow-soft md:self-auto">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse">
              <dt className="text-2xs text-muted">{s.label}</dt>
              <dd className="text-lg font-semibold text-accent">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
