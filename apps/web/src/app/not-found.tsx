import Link from 'next/link';
import { LotusIcon } from '@/components/ui/LotusIcon';
import { getT } from '@/i18n/server';

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="container-page flex flex-col items-center py-28 text-center">
      <LotusIcon className="h-10 w-10 text-accent" />
      <h1 className="h-display mt-5 text-4xl">{t('errors.notFoundTitle')}</h1>
      <p className="mt-3 max-w-md text-muted">{t('errors.notFoundText')}</p>
      <Link href="/shop" className="btn-primary mt-8">{t('errors.browse')}</Link>
    </div>
  );
}
