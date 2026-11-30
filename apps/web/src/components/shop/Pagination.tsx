import Link from 'next/link';
import clsx from 'clsx';

export function Pagination({ page, hrefs, label }: { page: number; hrefs: string[]; label: string }) {
  if (hrefs.length <= 1) return null;
  return (
    <nav className="mt-12 flex justify-center gap-2" aria-label={label}>
      {hrefs.map((href, i) => {
        const n = i + 1;
        return (
          <Link
            key={n}
            href={href}
            aria-current={n === page ? 'page' : undefined}
            className={clsx(
              'grid h-10 w-10 place-items-center rounded-full text-sm font-semibold transition-colors',
              n === page ? 'bg-primary text-white' : 'border border-line bg-card text-ink hover:text-accent',
            )}
          >
            {n}
          </Link>
        );
      })}
    </nav>
  );
}
