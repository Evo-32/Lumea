'use client';

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { errorMessage, subscribe } from '@/lib/api';
import { useI18n } from '@/i18n/I18nProvider';

export function NewsletterForm() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('loading');
    try {
      await subscribe(email);
      setState('done');
      setEmail('');
    } catch (err) {
      setError(errorMessage(err, t('errors.network')));
      setState('error');
    }
  };

  if (state === 'done') {
    return <p className="rounded-full bg-tint px-5 py-3 text-sm font-medium text-accent">{t('footer.joined')}</p>;
  }

  return (
    <form onSubmit={onSubmit} className="max-w-md">
      <div className="flex items-center gap-2 rounded-full border border-line bg-card p-1.5 pl-5">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t('footer.newsletter')}
          aria-label={t('contact.email')}
          className="min-w-0 flex-1 bg-transparent text-13 placeholder:text-subtle focus:outline-none"
        />
        <button type="submit" disabled={state === 'loading'} className="btn bg-primary px-4 py-2 text-xs text-white hover:bg-primary-600">
          {t('footer.join')} <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
      {state === 'error' && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </form>
  );
}
