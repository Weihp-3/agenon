export default function LaporanLoading() {
  return (
    <div className="space-y-5" aria-hidden>
      <div className="space-y-2">
        <div className="h-6 w-48 animate-pulse rounded bg-ink/10" />
        <div className="h-4 w-72 animate-pulse rounded bg-ink/5" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl bg-ink/5" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="h-80 animate-pulse rounded-xl bg-ink/5 lg:col-span-2" />
        <div className="h-80 animate-pulse rounded-xl bg-ink/5" />
      </div>
    </div>
  );
}
