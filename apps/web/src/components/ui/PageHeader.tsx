export function PageHeader({ eyebrow, title, intro, center }: { eyebrow?: string; title: string; intro?: string; center?: boolean }) {
  return (
    <section className="bg-surface">
      <div className={`container-page py-12 md:py-16 ${center ? 'text-center' : ''}`}>
        {eyebrow && <p className="eyebrow mb-3 text-accent">{eyebrow}</p>}
        <h1 className="h-display text-[2rem] leading-tight md:text-[2.5rem]">{title}</h1>
        {intro && <p className={`mt-4 max-w-xl leading-relaxed text-muted ${center ? 'mx-auto' : ''}`}>{intro}</p>}
      </div>
    </section>
  );
}
