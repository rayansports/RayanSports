'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, X, ArrowRight, Search, ShoppingBag } from 'lucide-react';
import { OFFICIAL_CATEGORIES, OFFICIAL_PRODUCTS } from '@/lib/categories-data';
import { useQuoteList } from './QuoteListProvider';
import PWAInstallButton from './PWAInstallButton';

function NavbarInner({ pathname }: { pathname: string }) {
  const { totalCount, openDrawer } = useQuoteList();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [activeCategorySlug, setActiveCategorySlug] = useState(OFFICIAL_CATEGORIES[0].slug);
  const [mobileExpandedCategory, setMobileExpandedCategory] = useState<string | null>(
    OFFICIAL_CATEGORIES[0].slug
  );
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setMegaMenuOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMegaMenuOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const activeProducts = OFFICIAL_PRODUCTS.filter(
    (product) => product.categorySlug === activeCategorySlug
  );
  const activeCategory = OFFICIAL_CATEGORIES.find(
    (category) => category.slug === activeCategorySlug
  );

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-sm border-b border-slate-200 shrink-0 print:hidden">
      <div
        ref={menuContainerRef}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative"
      >
        {/* Top Bar Contract: 3 zones separated by gap-8 */}
        <div className="flex items-center justify-between gap-8 h-16">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            href="/"
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-brand-blue"
          >
            Rayan<span className="text-brand-blue">Sports</span>
          </Link>

          {/* Zone 2: 4 concise single-line nav links with Products dropdown */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <Link
              href="/"
              aria-current={isActive('/') ? 'page' : undefined}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 ${
                isActive('/') ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-brand-blue' : ''
              }`}
            >
              Home
            </Link>
            <Link
              href="/about"
              aria-current={isActive('/about') ? 'page' : undefined}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 ${
                isActive('/about') ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-brand-blue' : ''
              }`}
            >
              About Us
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setMegaMenuOpen(true)}
              onMouseLeave={() => setMegaMenuOpen(false)}
            >
              <div className="flex items-center gap-1">
                <Link
                  href="/products"
                  aria-current={isActive('/products') ? 'page' : undefined}
                  onClick={() => setMegaMenuOpen(false)}
                  className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 ${
                    isActive('/products') ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-brand-blue' : ''
                  }`}
                >
                  Products
                </Link>
                <button
                  type="button"
                  onClick={() => setMegaMenuOpen((prev) => !prev)}
                  aria-expanded={megaMenuOpen}
                  aria-label="Toggle product categories menu"
                  className="p-1 text-slate-500 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-brand-blue"
                >
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-150 ${
                      megaMenuOpen ? 'rotate-180 text-brand-blue' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Products Mega-Menu Dropdown with all 5 categories and 33 product lines */}
              {megaMenuOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-3 w-[820px] max-w-[calc(100vw-2rem)] z-50">
                  <div className="bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden grid grid-cols-12">
                    {/* Left: 5 Official Categories */}
                    <div className="col-span-5 bg-slate-50 border-r border-slate-200 p-4 flex flex-col justify-between">
                      <div>
                        <div className="px-3 pb-2 text-xs font-semibold text-slate-500">
                          Product Categories (5)
                        </div>
                        <ul className="space-y-1">
                          {OFFICIAL_CATEGORIES.map((category) => {
                            const count = OFFICIAL_PRODUCTS.filter(
                              (p) => p.categorySlug === category.slug
                            ).length;
                            const isCurrent = activeCategorySlug === category.slug;
                            return (
                              <li key={category.id}>
                                <Link
                                  href={`/products/${category.slug}`}
                                  onMouseEnter={() => setActiveCategorySlug(category.slug)}
                                  onFocus={() => setActiveCategorySlug(category.slug)}
                                  onClick={() => setMegaMenuOpen(false)}
                                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                                    isCurrent
                                      ? 'bg-white text-brand-blue border border-slate-200 shadow-xs'
                                      : 'text-slate-700 hover:bg-white/70 hover:text-slate-900'
                                  }`}
                                >
                                  <span className="truncate">{category.name}</span>
                                  <span className="font-mono tabular-nums text-xs text-slate-400 ml-2 shrink-0">
                                    {count}
                                  </span>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                      <Link
                        href="/products"
                        onClick={() => setMegaMenuOpen(false)}
                        className="mt-4 inline-flex items-center justify-between px-3 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-brand-blue transition-colors whitespace-nowrap"
                      >
                        <span>Browse All 33 Products</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>

                    {/* Right: Products in hovered/selected category */}
                    <div className="col-span-7 p-5 flex flex-col justify-between bg-white">
                      <div>
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                          <Link
                            href={`/products/${activeCategorySlug}`}
                            onClick={() => setMegaMenuOpen(false)}
                            className="font-display text-base font-semibold text-slate-900 hover:text-brand-blue transition-colors"
                          >
                            {activeCategory?.name}
                          </Link>
                          <Link
                            href={`/products/${activeCategorySlug}`}
                            onClick={() => setMegaMenuOpen(false)}
                            className="text-xs font-medium text-brand-blue hover:underline whitespace-nowrap"
                          >
                            View Category
                          </Link>
                        </div>
                        <div className="grid grid-cols-1 gap-1.5 max-h-[320px] overflow-y-auto pr-1">
                          {activeProducts.map((product) => (
                            <Link
                              key={product.id}
                              href={`/products/${activeCategorySlug}/${product.slug}`}
                              onClick={() => setMegaMenuOpen(false)}
                              className="flex items-center justify-between px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-50 hover:text-brand-blue transition-colors group"
                            >
                              <span className="truncate">{product.name}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-brand-blue shrink-0 ml-2 transition-colors" />
                            </Link>
                          ))}
                        </div>
                      </div>

                      {/* Quick access overview across all 5 categories */}
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                        <span>Custom OEM &amp; Private Label</span>
                        <Link
                          href={`/request-quote?product=${encodeURIComponent(activeCategory?.name || 'Custom Sportswear')}`}
                          onClick={() => setMegaMenuOpen(false)}
                          className="font-semibold text-brand-blue hover:underline whitespace-nowrap"
                        >
                          Request Sample / Quote
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/contact"
              aria-current={isActive('/contact') ? 'page' : undefined}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 ${
                isActive('/contact') ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-brand-blue' : ''
              }`}
            >
              Contact
            </Link>
          </nav>

          {/* Zone 3: 1 Primary CTA + Mobile Hamburger */}
          <div className="flex items-center gap-3 shrink-0">
            {totalCount > 0 ? (
              <button
                type="button"
                onClick={openDrawer}
                className="hidden md:inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-brand-blue rounded-lg hover:bg-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                <span className="tabular-nums">Quote Bag ({totalCount})</span>
              </button>
            ) : (
              <Link
                href="/request-quote"
                className="hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-brand-blue transition-colors whitespace-nowrap shrink-0"
              >
                Get a Quote
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] p-2 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer with all 5 categories and 33 product lines */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-slate-200 max-h-[82vh] overflow-y-auto">
          <div className="px-4 py-4 space-y-2">
            <form
              action="/products"
              method="GET"
              role="search"
              onSubmit={() => setMobileOpen(false)}
              className="flex gap-2 pb-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  name="q"
                  placeholder="Search 33 products..."
                  aria-label="Search products"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
              >
                Find
              </button>
            </form>
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                isActive('/') ? 'bg-slate-100 text-brand-blue' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              Home
            </Link>
            <Link
              href="/about"
              onClick={() => setMobileOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                isActive('/about') ? 'bg-slate-100 text-brand-blue' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              About Us
            </Link>

            <div className="border border-slate-200 rounded-lg p-2 space-y-1">
              <Link
                href="/products"
                onClick={() => setMobileOpen(false)}
                className={`block px-2 py-2 text-sm font-semibold rounded-md ${
                  isActive('/products') ? 'text-brand-blue' : 'text-slate-900'
                }`}
              >
                All Products Catalog (33 Lines)
              </Link>
              {OFFICIAL_CATEGORIES.map((category) => {
                const catProducts = OFFICIAL_PRODUCTS.filter(
                  (p) => p.categorySlug === category.slug
                );
                const expanded = mobileExpandedCategory === category.slug;
                return (
                  <div key={category.id} className="border-t border-slate-100 pt-1">
                    <div className="flex items-center justify-between">
                      <Link
                        href={`/products/${category.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className="flex-1 px-2 py-2 text-sm font-medium text-slate-800 hover:text-brand-blue"
                      >
                        {category.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          setMobileExpandedCategory(expanded ? null : category.slug)
                        }
                        aria-label={`Toggle ${category.name} products`}
                        className="p-2 text-slate-500"
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${
                            expanded ? 'rotate-180 text-brand-blue' : ''
                          }`}
                        />
                      </button>
                    </div>
                    {expanded && (
                      <ul className="pl-3 pb-2 space-y-1">
                        {catProducts.map((product) => (
                          <li key={product.id}>
                            <Link
                              href={`/products/${category.slug}/${product.slug}`}
                              onClick={() => setMobileOpen(false)}
                              className="block px-2 py-1.5 text-xs text-slate-600 hover:text-brand-blue"
                            >
                              {product.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>

            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                isActive('/contact') ? 'bg-slate-100 text-brand-blue' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              Contact
            </Link>

            <div className="pt-2 space-y-2">
              {totalCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openDrawer();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold text-brand-blue bg-blue-50 border border-brand-blue/25 hover:bg-blue-100 transition-colors"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span className="tabular-nums">Open Quote Bag ({totalCount})</span>
                </button>
              )}
              <Link
                href="/request-quote"
                onClick={() => setMobileOpen(false)}
                className="w-full inline-flex items-center justify-center px-4 py-3 rounded-lg text-sm font-semibold text-white bg-brand-blue hover:bg-slate-900 transition-colors"
              >
                Get a Quote
              </Link>
              <PWAInstallButton variant="drawer" />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export default function Navbar() {
  const pathname = usePathname() || '/';
  return <NavbarInner key={pathname} pathname={pathname} />;
}
