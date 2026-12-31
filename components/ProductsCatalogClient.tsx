'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Search, ArrowRight, X, MessageCircle, ArrowUpDown } from 'lucide-react';
import type { Category } from '@/lib/catalog';
import { COMPANY_INFO, HERO_IMAGES } from '@/lib/categories-data';
import ProductImage from './ProductImage';
import AddToQuoteButton from './AddToQuoteButton';

type SortOption = 'featured' | 'name-asc' | 'category';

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
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (selectedSlug !== 'all') params.set('category', selectedSlug);
    const trimmed = searchQuery.trim();
    if (trimmed) params.set('q', trimmed);
    const nextUrl = params.toString()
      ? `${window.location.pathname}?${params.toString()}`
      : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [selectedSlug, searchQuery]);

  const allProducts = useMemo(() => {
    return categories.flatMap((category) =>
      (category.products || []).map((product, index) => ({
        ...product,
        categoryName: category.name,
        categorySlug: category.slug,
        orderIndex: index,
      }))
    );
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matches = allProducts.filter((product) => {
      const matchesCat = selectedSlug === 'all' || product.categorySlug === selectedSlug;
      if (!matchesCat) return false;
      if (!q) return true;
      const featuresText = Array.isArray(product.features)
        ? product.features.join(' ').toLowerCase()
        : '';
      return (
        product.name.toLowerCase().includes(q) ||
        product.categoryName.toLowerCase().includes(q) ||
        (product.description || '').toLowerCase().includes(q) ||
        (product.sku || '').toLowerCase().includes(q) ||
        featuresText.includes(q)
      );
    });

    if (sortBy === 'name-asc') {
      return [...matches].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === 'category') {
      return [...matches].sort(
        (a, b) =>
          a.categoryName.localeCompare(b.categoryName) || a.name.localeCompare(b.name)
      );
    }
    return matches;
  }, [allProducts, selectedSlug, searchQuery, sortBy]);

  const activeCategoryObj = categories.find((c) => c.slug === selectedSlug);
  const hasActiveFilters = selectedSlug !== 'all' || Boolean(searchQuery.trim());

  const resetFilters = () => {
    setSelectedSlug('all');
    setSearchQuery('');
    setSortBy('featured');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-4 border-b border-slate-200 pb-6">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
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
              All ({allProducts.length})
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

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search uniforms, fabrics, SKU..."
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

            <div className="relative shrink-0">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full sm:w-auto pl-8 pr-7 py-2.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="name-asc">Sort: Name (A–Z)</option>
                <option value="category">Sort: Category</option>
              </select>
            </div>
          </div>
        </div>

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
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-2.5 py-1 text-brand-blue font-semibold hover:underline whitespace-nowrap"
            >
              Reset All
            </button>
          )}
        </div>
      </div>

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
                  <ProductImage
                    src={category.image || HERO_IMAGES.teamUniforms}
                    alt={category.name}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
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

      <section aria-label="Product Lines" className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {selectedSlug === 'all'
              ? 'All Custom Product Lines'
              : `${activeCategoryObj?.name} Lineup`}
          </h2>
          <span className="font-mono tabular-nums text-xs text-slate-500">
            Showing {filteredProducts.length} items
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="border border-slate-200 bg-slate-50 rounded-xl p-12 text-center space-y-4">
            <p className="text-sm font-medium text-slate-700">
              No products match &ldquo;{searchQuery}&rdquo;. We still manufacture custom OEM specs on request.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-brand-blue transition-colors"
              >
                Reset Filters
              </button>
              <a
                href={`${COMPANY_INFO.whatsappHref}?text=${encodeURIComponent(
                  `Hello RayanSports, do you manufacture custom ${searchQuery || 'sportswear'}?`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-emerald-600 bg-white text-emerald-700 hover:bg-emerald-600 hover:text-white text-xs font-semibold rounded-lg transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Ask Factory on WhatsApp</span>
              </a>
            </div>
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
                    <ProductImage
                      src={product.image || HERO_IMAGES.teamUniforms}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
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
                          className="inline-flex items-center justify-center p-2 border border-emerald-600/30 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white rounded-lg transition-colors"
                          aria-label={`Inquire about ${product.name} on WhatsApp`}
                          title="Inquire on WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                        <AddToQuoteButton
                          id={product.id}
                          name={product.name}
                          categoryName={product.categoryName}
                          categorySlug={product.categorySlug}
                          slug={product.slug}
                          sku={product.sku}
                          image={product.image}
                          variant="card"
                        />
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
