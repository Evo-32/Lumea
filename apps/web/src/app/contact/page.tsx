import type { Metadata } from 'next';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { ContactForm } from '@/components/ContactForm';
import { PageHeader } from '@/components/ui/PageHeader';
import { getT } from '@/i18n/server';
import { CONTACT } from '@/lib/config';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t('nav.contact') };
}

export default async function ContactPage() {
  const t = await getT();
  const items = [
    { icon: MapPin, label: t('contact.atelier'), value: CONTACT.city },
    { icon: Mail, label: t('contact.email'), value: CONTACT.email, href: `mailto:${CONTACT.email}` },
    { icon: Phone, label: t('contact.phone'), value: CONTACT.phone, href: `tel:${CONTACT.phone.replace(/\s/g, '')}` },
    { icon: Clock, label: t('contact.hours'), value: t('contact.hoursValue') },
  ];
  return (
    <>
      <PageHeader eyebrow={t('contact.eyebrow')} title={t('contact.title')} intro={t('contact.intro')} />
      <div className="container-page grid gap-8 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
        <ContactForm />
        <ul className="space-y-4">
          {items.map(({ icon: Icon, label, value, href }) => (
            <li key={label} className="flex items-start gap-4 rounded-tile border border-line/60 bg-card p-5 shadow-soft">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-tint text-accent">
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <p className="text-xs text-muted">{label}</p>
                {href ? <a href={href} className="font-semibold hover:text-accent">{value}</a> : <p className="font-semibold">{value}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
