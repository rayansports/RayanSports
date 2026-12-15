'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Search, ArrowRight, X, MessageCircle } from 'lucide-react';
import type { Category } from '@/lib/catalog';
import { COMPANY_INFO, HERO_IMAGES } from '@/lib/categories-data';

const QUICK_SEARCH_KEYWORDS = [
  'Football',
  'Basketball',
  'Cricket',
  'Compression',
  'Tracksuits',
  'Hoodies',
  'Duffel Bags',
  'Caps',
  'Socks',
] as const;

export default function ProductsCatalogClient({
  categories,
  initialCategory = 'all',
  initialSearch = '',
}: {
  categories: Category[];
  initialCategory?: string;
  initialSearch?: string;
}) {
  const validInitialCategory =
    initialCategory !== 'all' && categories.some((c) => c.slug === initialCategory)
      ? initialCategory
      : 'all';

  const [selectedSlug, setSelectedSlug] = useState<string>(validInitialCategory);
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);

  const allProducts = useMemo(() => {
    return categories.flatMap((category) =>
      (category.products || []).map((product) => ({
        ...product,
        categoryName: category.name,
        categorySlug: category.slug,
      }))
    );
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProducts.filter((product) => {
      const matchesCat = selectedSlug === 'all' || product.categorySlug === selectedSlug;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.categoryName.toLowerCase().includes(q) ||
        (product.description || '').toLowerCase().includes(q) ||
        (product.sku || '').toLowerCase().includes(q)
      );
    });
  }, [allProducts, selectedSlug, searchQuery]);

  const activeCategoryObj = categories.find((c) => c.slug === selectedSlug);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Filter & Search Toolbar */}
      <div className="space-y-4 border-b border-slate-200 pb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter products by category"
            className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedSlug === 'all'}
              onClick={() => setSelectedSlug('all')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedSlug === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Categories ({allProducts.length})
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={selectedSlug === category.slug}
                onClick={() => setSelectedSlug(category.slug)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedSlug === category.slug
                    ? 'bg-white text-brand-blue shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search uniforms, gear, bags..."
              aria-label="Search products"
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* One-Click Popular Keyword Filters */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium mr-1">Quick filter:</span>
          {QUICK_SEARCH_KEYWORDS.map((keyword) => {
            const active = searchQuery.toLowerCase() === keyword.toLowerCase();
            return (
              <button
                key={keyword}
                type="button"
                onClick={() => {
                  setSelectedSlug('all');
                  setSearchQuery(active ? '' : keyword);
                }}
                className={`px-2.5 py-1 rounded-md border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 border-slate-900 text-white font-semibold'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400 hover:text-slate-900'
                }`}
              >
                {keyword}
              </button>
            );
          })}
          {(selectedSlug !== 'all' || searchQuery.trim()) && (
            <button
              type="button"
              onClick={() => {
                setSelectedSlug('all');
                setSearchQuery('');
              }}
              className="px-2.5 py-1 text-brand-blue font-semibold hover:underline whitespace-nowrap"
            >
              Show All
            </button>
          )}
        </div>
      </div>

      {/* Category Summary Cards when viewing All with no search */}
      {selectedSlug === 'all' && !searchQuery.trim() && (
        <section aria-label="Product Divisions" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Manufacturing Divisions
            </h2>
            <span className="font-mono tabular-nums text-xs text-slate-500">
              {categories.length} Categories · {allProducts.length} Lines
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((category, index) => (
              <Link
                key={category.id}
                href={`/products/${category.slug}`}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  <Image
                    src={category.image || HERO_IMAGES.teamUniforms}
                    alt={category.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-5 flex flex-col flex-1 justify-between">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                      <span className="font-mono tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="font-mono tabular-nums">
                        {category.products?.length || 0} products
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 group-hover:text-brand-blue transition-colors">
                      {category.name}
                    </h3>
                    <p className="text-sm text-slate-600 line-clamp-2 mt-1.5 leading-relaxed">
                      {category.description}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-brand-blue">
                    <span>View Division</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Selected Category Header */}
      {activeCategoryObj && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-xl p-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {activeCategoryObj.name}
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              {activeCategoryObj.description}
            </p>
          </div>
          <Link
            href={`/products/${activeCategoryObj.slug}`}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-brand-blue transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open Category Page</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Complete Product Grid */}
      <section aria-label="Product Lines" className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {selectedSlug === 'all' ? 'All Custom Product Lines' : `${activeCategoryObj?.name} Lineup`}
          </h2>
          <span className="font-mono tabular-nums text-xs text-slate-500">
            Showing {filteredProducts.length} items
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="border border-slate-200 bg-slate-50 rounded-xl p-12 text-center">
            <p className="text-sm font-medium text-slate-700 mb-3">
              No products match &ldquo;{searchQuery}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedSlug('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 bg-brand-blue text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const whatsappUrl = `${COMPANY_INFO.whatsappHref}?text=${encodeURIComponent(
                `Hello RayanSports, please send bulk pricing and specs for custom ${product.name}.`
              )}`;

              return (
                <div
                  key={product.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col group transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <Link
                    href={`/products/${product.categorySlug}/${product.slug}`}
                    className="relative aspect-[4/3] bg-slate-100 overflow-hidden block"
                  >
                    <Image
                      src={product.image || HERO_IMAGES.teamUniforms}
                      alt={product.name}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  </Link>
                  <div className="p-5 flex flex-col flex-1 justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                        <span className="truncate">{product.categoryName}</span>
                        {product.sku && (
                          <span className="font-mono tabular-nums shrink-0 ml-2">
                            {product.sku}
                          </span>
                        )}
                      </div>
                      <Link href={`/products/${product.categorySlug}/${product.slug}`}>
                        <h3 className="font-display text-base font-semibold text-slate-900 group-hover:text-brand-blue transition-colors mb-2">
                          {product.name}
                        </h3>
                      </Link>
                      <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <Link
                        href={`/products/${product.categorySlug}/${product.slug}`}
                        className="text-xs font-semibold text-brand-blue hover:underline whitespace-nowrap"
                      >
                        Specs
                      </Link>
                      <div className="flex items-center gap-2">
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-2 border border-emerald-600/30 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                          aria-label={`Inquire about ${product.name} on WhatsApp`}
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                        <Link
                          href={`/request-quote?product=${encodeURIComponent(product.name)}`}
                          className="px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-brand-blue transition-colors whitespace-nowrap"
                        >
                          Quote
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
