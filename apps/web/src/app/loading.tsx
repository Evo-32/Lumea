export default function Loading() {
  return (
    <div className="container-page py-14" aria-busy="true">
      <div className="h-44 animate-pulse rounded-[2rem] bg-surface" />
      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-96 animate-pulse rounded-card bg-surface" />
        ))}
      </div>
    </div>
  );
}
