export function SectionHeading({ eyebrow, title, text, center = true }: { eyebrow?: string; title: React.ReactNode; text?: string; center?: boolean }) {
  return (
    <div className={center ? 'mx-auto max-w-xl text-center' : ''}>
      {eyebrow && <p className="eyebrow mb-3 text-accent">{eyebrow}</p>}
      <h2 className="h-display text-[1.75rem] leading-tight md:text-[2rem]">{title}</h2>
      {text && <p className="mt-3 text-sm leading-relaxed text-muted md:text-[0.9375rem]">{text}</p>}
    </div>
  );
}
