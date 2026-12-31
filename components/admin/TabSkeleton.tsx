'use client';

interface TabSkeletonProps {
  variant?: 'dashboard' | 'table' | 'grid' | 'form';
}

/**
 * Lightweight skeleton loader matching each tab's layout geometry so lazy-loaded
 * admin modules transition cleanly without layout shift.
 */
export default function TabSkeleton({ variant = 'table' }: TabSkeletonProps) {
  if (variant === 'dashboard') {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
        <div className="h-14 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (variant === 'grid') {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading catalog">
        <div className="h-16 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="h-96 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'form') {
    return (
      <div className="max-w-4xl mx-auto space-y-5" aria-busy="true" aria-label="Loading settings">
        <div className="h-16 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="h-[28rem] bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading workspace">
      <div className="h-16 bg-white border border-slate-200 rounded-xl animate-pulse" />
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="h-11 bg-slate-50 border-b border-slate-200" />
        <div className="divide-y divide-slate-100 p-4 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
