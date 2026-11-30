/** LUMEA lotus mark (drawn from scratch — replace with the final logo SVG when ready). */
export function LotusIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M12 4c2.2 2 3.2 4.6 3.2 7.3 0 2.8-1.4 5.1-3.2 6.7-1.8-1.6-3.2-3.9-3.2-6.7C8.8 8.6 9.8 6 12 4Z" />
      <path d="M8.9 9.6C6.6 8.6 4.3 8.6 2.5 9.3c.3 3.9 2.8 7.6 9.5 8.7" />
      <path d="M15.1 9.6c2.3-1 4.6-1 6.4-.3-.3 3.9-2.8 7.6-9.5 8.7" />
      <path d="M5 20h14" />
    </svg>
  );
}
