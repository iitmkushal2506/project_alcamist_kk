export default function AdminLoading() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-cream lg:flex-row">
      <div className="h-16 w-full shrink-0 bg-espresso lg:h-auto lg:w-64" />
      <div className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-8 sm:px-6">
        <div className="h-8 w-56 animate-pulse rounded-xl bg-black/10" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-lg bg-black/5" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-black/5" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-black/5" />
      </div>
    </div>
  );
}
