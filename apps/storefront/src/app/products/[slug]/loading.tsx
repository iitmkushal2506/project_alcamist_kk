export default function ProductPageLoading() {
  return (
    <div className="min-h-[70dvh] bg-white">
      <section className="bg-[#F4F5F7] py-12 lg:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <div className="mx-auto aspect-square max-w-[420px] animate-pulse rounded-[1.75rem] bg-black/10" />
          </div>
          <div className="space-y-4 lg:col-span-6">
            <div className="h-4 w-36 animate-pulse rounded-full bg-black/10" />
            <div className="h-12 w-3/4 animate-pulse rounded-2xl bg-black/10" />
            <div className="h-5 w-5/6 animate-pulse rounded-full bg-black/10" />
            <div className="mt-6 h-10 w-40 animate-pulse rounded-full bg-black/10" />
            <div className="mt-6 flex flex-wrap gap-2">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-11 w-28 animate-pulse rounded-full bg-black/10" />
              ))}
            </div>
            <div className="mt-6 h-12 w-60 animate-pulse rounded-full bg-black/15" />
          </div>
        </div>
      </section>
    </div>
  );
}
