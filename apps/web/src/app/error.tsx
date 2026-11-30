'use client';

import { useI18n } from '@/i18n/I18nProvider';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();
  return (
    <div className="container-page py-28 text-center">
      <h1 className="h-display text-3xl">{t('errors.pageTitle')}</h1>
      <p className="mt-3 text-muted">{t('errors.pageText')}</p>
      <button type="button" onClick={reset} className="btn-primary mt-8">{t('common.tryAgain')}</button>
    </div>
  );
}
