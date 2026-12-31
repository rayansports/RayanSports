export default function ProductsLoading() {
  return (
    <div className="bg-white min-h-screen font-sans">
      <section className="bg-slate-950 border-b border-slate-800 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 animate-pulse">
          <div className="h-3 w-48 bg-slate-800 rounded" />
          <div className="h-10 w-80 max-w-full bg-slate-800 rounded" />
          <div className="h-4 w-[520px] max-w-full bg-slate-800/80 rounded" />
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10 animate-pulse">
        <div className="flex flex-col lg:flex-row justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-9 w-28 bg-slate-200 rounded-md" />
            ))}
          </div>
          <div className="h-10 w-64 bg-slate-200 rounded-lg" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="border border-slate-200 rounded-xl overflow-hidden bg-white">
              <div className="aspect-[4/3] bg-slate-200" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-24 bg-slate-200 rounded" />
                <div className="h-5 w-48 bg-slate-200 rounded" />
                <div className="h-4 w-full bg-slate-100 rounded" />
                <div className="h-8 w-full bg-slate-100 rounded mt-4" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
