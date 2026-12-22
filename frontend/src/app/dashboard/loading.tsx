export default function DashboardLoading() {
  return (
    <div role="status" className="wrap grid gap-7 pt-9 lg:grid-cols-[216px_minmax(0,1fr)]">
      <span className="sr-only">Loading dashboard…</span>
      <div className="h-12 animate-pulse rounded-xl bg-ink-2 lg:h-96" />
      <div className="grid gap-5">
        <div className="h-10 w-2/3 animate-pulse rounded-xl bg-surface" />
        <div className="h-40 animate-pulse rounded-xl bg-surface" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((key) => <div key={key} className="h-24 animate-pulse rounded-xl bg-surface" />)}
        </div>
      </div>
    </div>
  );
}
