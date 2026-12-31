import Link from 'next/link';
import { Search, ArrowRight, MessageCircle } from 'lucide-react';
import { COMPANY_INFO, OFFICIAL_CATEGORIES } from '@/lib/categories-data';

export default function NotFound() {
  return (
    <div className="bg-slate-50 min-h-[75vh] py-20 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto text-center space-y-8">
        <div className="space-y-3">
          <p className="font-mono tabular-nums text-xs font-semibold text-brand-blue">
            404 · Page Not Found
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight text-balance">
            We couldn&apos;t find that page
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
            Search all 33 custom sportswear product lines below, jump directly into one of our five divisions, or message our export desk on WhatsApp.
          </p>
        </div>

        <form action="/products" method="GET" role="search" className="max-w-lg mx-auto flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              name="q"
              placeholder="Search uniforms, hoodies, bags, caps..."
              aria-label="Search RayanSports products"
              className="w-full pl-10 pr-4 py-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
            />
          </div>
          <button type="submit" className="px-5 py-3 bg-slate-900 hover:bg-brand-blue text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap">
            Search Catalog
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-left pt-2">
          {OFFICIAL_CATEGORIES.map((category) => (
            <Link
              key={category.id}
              href={`/products/${category.slug}`}
              className="group p-4 bg-white border border-slate-200 rounded-xl hover:border-brand-blue hover:shadow-xs transition-all flex items-center justify-between gap-2"
            >
              <span className="text-sm font-semibold text-slate-900 group-hover:text-brand-blue truncate">{category.name}</span>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-brand-blue shrink-0" />
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href="/" className="px-5 py-2.5 rounded-lg bg-brand-blue hover:bg-blue-700 text-white text-xs font-semibold transition-colors">
            Return Home
          </Link>
          <a
            href={COMPANY_INFO.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg border border-emerald-600/40 bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white text-xs font-semibold transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>WhatsApp {COMPANY_INFO.whatsappDisplay}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
