export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">Loading…</span>
      <div className="h-9 w-48 animate-pulse rounded bg-parchment" />
      <div className="h-20 animate-pulse rounded-md bg-parchment" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-xl bg-parchment" />)}
      </div>
    </div>
  );
}
