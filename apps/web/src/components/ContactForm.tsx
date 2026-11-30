'use client';

import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useI18n } from '@/i18n/I18nProvider';
import { errorMessage, sendContact } from '@/lib/api';

export function ContactForm() {
  const { t } = useI18n();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('sending');
    setError('');
    try {
      await sendContact(form);
      setState('sent');
    } catch (err) {
      setError(errorMessage(err, t('errors.network')));
      setState('idle');
    }
  };

  if (state === 'sent') {
    return (
      <div className="card flex flex-col items-center py-14 text-center" role="status">
        <CheckCircle2 className="h-10 w-10 text-accent" />
        <h2 className="h-display mt-4 text-2xl">{t('contact.sentTitle')}</h2>
        <p className="mt-2 text-sm text-muted">{t('contact.sentText', { name: form.name.split(' ')[0] })}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block"><span className="label">{t('contact.name')}</span><input className="field" required value={form.name} onChange={set('name')} autoComplete="name" /></label>
        <label className="block"><span className="label">{t('contact.email')}</span><input className="field" type="email" required value={form.email} onChange={set('email')} autoComplete="email" /></label>
      </div>
      <label className="block"><span className="label">{t('contact.subject')}</span><input className="field" required value={form.subject} onChange={set('subject')} /></label>
      <label className="block">
        <span className="label">{t('contact.message')}</span>
        <textarea className="field min-h-40" required minLength={10} value={form.message} onChange={set('message')} />
      </label>
      {error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950/50 dark:text-red-200">{error}</p>}
      <button type="submit" disabled={state === 'sending'} className="btn-primary px-7 py-3">
        {state === 'sending' ? t('contact.sending') : t('contact.send')}
      </button>
    </form>
  );
}
