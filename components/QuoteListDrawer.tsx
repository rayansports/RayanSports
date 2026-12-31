'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { X, Trash2, ShoppingBag, MessageCircle, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useQuoteList } from './QuoteListProvider';
import ProductImage from './ProductImage';
import { HERO_IMAGES } from '@/lib/categories-data';

export default function QuoteListDrawer() {
  const {
    items,
    totalCount,
    isDrawerOpen,
    closeDrawer,
    removeItem,
    updateQuantity,
    clearItems,
    buildWhatsAppSummaryHref,
  } = useQuoteList();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDrawer();
    };
    document.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isDrawerOpen, closeDrawer]);

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quote-bag-title"
          className="fixed inset-0 z-[60] flex justify-end print:hidden"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={closeDrawer}
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md bg-white shadow-2xl border-l border-slate-200 flex flex-col h-full"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-brand-blue shrink-0" />
                <div>
                  <h2 id="quote-bag-title" className="font-display text-base font-bold text-slate-900">
                    Quote Bag
                  </h2>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {totalCount} {totalCount === 1 ? 'item' : 'items'} selected
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close quote bag"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {items.length === 0 ? (
                <div className="text-center py-14 space-y-4">
                  <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 text-slate-400 flex items-center justify-center">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-base font-semibold text-slate-900">
                      Your quote bag is empty
                    </p>
                    <p className="text-sm text-slate-500 max-w-xs mx-auto leading-relaxed">
                      Add one or more product lines to request bundled factory pricing in a single message.
                    </p>
                  </div>
                  <Link
                    href="/products"
                    onClick={closeDrawer}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-brand-blue transition-colors"
                  >
                    <span>Browse Catalog</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Adjust target quantities below</span>
                    <button
                      type="button"
                      onClick={clearItems}
                      className="text-red-600 hover:text-red-700 font-medium hover:underline"
                    >
                      Clear all
                    </button>
                  </div>

                  <ul className="space-y-3">
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className="flex gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70"
                      >
                        <Link
                          href={`/products/${item.categorySlug}/${item.slug}`}
                          onClick={closeDrawer}
                          className="relative w-20 h-16 rounded-lg overflow-hidden bg-slate-200 shrink-0"
                        >
                          <ProductImage
                            src={item.image || HERO_IMAGES.teamUniforms}
                            alt={item.name}
                            fill
                            className="object-cover"
                            sizes="80px"
                          />
                        </Link>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/products/${item.categorySlug}/${item.slug}`}
                              onClick={closeDrawer}
                              className="text-sm font-semibold text-slate-900 hover:text-brand-blue truncate"
                            >
                              {item.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              aria-label={`Remove ${item.name} from quote bag`}
                              className="p-1 text-slate-400 hover:text-red-600 transition-colors shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {item.categoryName}
                            {item.sku ? ` · ${item.sku}` : ''}
                          </p>
                          <div className="mt-2 flex items-center gap-2">
                            <label
                              htmlFor={`bag-qty-${item.id}`}
                              className="text-xs font-medium text-slate-600 shrink-0"
                            >
                              Qty:
                            </label>
                            <input
                              id={`bag-qty-${item.id}`}
                              type="text"
                              maxLength={60}
                              value={item.quantity}
                              onChange={(e) => updateQuantity(item.id, e.target.value)}
                              placeholder="e.g. 50 kits"
                              className="w-full px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-brand-blue"
                            />
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            {items.length > 0 && (
              <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-2.5">
                <Link
                  href="/request-quote?fromBag=1"
                  onClick={closeDrawer}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-brand-blue hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                >
                  <span>Proceed to Quote Form</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href={buildWhatsAppSummaryHref()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-emerald-600 bg-white text-emerald-700 hover:bg-emerald-600 hover:text-white text-sm font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send All to WhatsApp</span>
                </a>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
