import { FlaskConical, Recycle, ShieldCheck, Sparkles } from 'lucide-react';
import { getT } from '@/i18n/server';

export async function FeatureStrip() {
  const t = await getT();
  const items = [
    { icon: ShieldCheck, title: t('home.featureSafe'), text: t('home.featureSafeText') },
    { icon: FlaskConical, title: t('home.featureDerm'), text: t('home.featureDermText') },
    { icon: Sparkles, title: t('home.featurePotency'), text: t('home.featurePotencyText') },
    { icon: Recycle, title: t('home.featureJars'), text: t('home.featureJarsText') },
  ];
  return (
    <section className="border-y border-line/60 bg-surface">
      <ul className="container-page grid grid-cols-1 gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-center gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-card text-accent shadow-soft">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <span>
              <span className="block text-sm font-semibold">{title}</span>
              <span className="block text-xs text-muted">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
