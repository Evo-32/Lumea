import { FlaskConical, Heart, MapPin, Rabbit } from 'lucide-react';
import { getT } from '@/i18n/server';

export async function StoryBanner() {
  const t = await getT();
  const stats = [
    { icon: Rabbit, value: '100%', label: t('home.statCruelty') },
    { icon: FlaskConical, value: '50+', label: t('home.statFormulas') },
    { icon: Heart, value: '10K+', label: t('home.statClients') },
    { icon: MapPin, value: 'Kigali', label: t('home.statHq') },
  ];
  return (
    <section className="container-page pb-14 md:pb-20">
      <div className="relative overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#4a2468,#6c428e)] px-8 py-14 text-center text-white md:px-16 md:py-16">
        <div aria-hidden className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#eac4fe]/15 blur-3xl" />
        <p className="eyebrow relative text-[#f4d9ff]">{t('home.storyEyebrow')}</p>
        <h2 className="h-display relative mt-3 text-[2rem] md:text-[2.5rem]">{t('home.storyTitle')}</h2>
        <p className="relative mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/85 md:text-[0.9375rem]">{t('home.storyText')}</p>
        <dl className="relative mt-12 grid grid-cols-2 gap-8 md:grid-cols-4">
          {stats.map(({ icon: Icon, value, label }) => (
            <div key={label} className="flex flex-col items-center">
              <Icon className="h-5 w-5 text-[#f4d9ff]" aria-hidden />
              <dd className="mt-3 font-display text-2xl">{value}</dd>
              <dt className="mt-1 text-2xs tracking-[0.1em] text-white/70 uppercase">{label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
