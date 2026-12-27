export default function StorefrontLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="h-6 w-32 animate-pulse rounded-full bg-black/10" />
      <div className="mt-4 h-12 w-80 max-w-full animate-pulse rounded-2xl bg-black/10" />
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="aspect-[4/5] animate-pulse rounded-[2rem] bg-black/5" />
        ))}
      </div>
    </div>
  );
}
