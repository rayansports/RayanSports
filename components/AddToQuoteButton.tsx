'use client';

import { Plus, Check } from 'lucide-react';
import { useQuoteList } from './QuoteListProvider';

interface AddToQuoteButtonProps {
  id: string;
  name: string;
  categoryName: string;
  categorySlug: string;
  slug: string;
  sku?: string;
  image?: string;
  variant?: 'card' | 'detail';
}

export default function AddToQuoteButton({
  id,
  name,
  categoryName,
  categorySlug,
  slug,
  sku,
  image,
  variant = 'card',
}: AddToQuoteButtonProps) {
  const { isInBag, addItem, openDrawer } = useQuoteList();
  const added = isInBag(id);

  const handleClick = () => {
    if (added) {
      openDrawer();
      return;
    }
    addItem({ id, name, categoryName, categorySlug, slug, sku, image });
    openDrawer();
  };

  if (variant === 'detail') {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`flex-1 inline-flex justify-center items-center gap-2 px-5 py-3.5 rounded-lg text-sm font-semibold border transition-colors whitespace-nowrap ${
          added
            ? 'bg-emerald-50 border-emerald-600/40 text-emerald-800 hover:bg-emerald-100'
            : 'bg-white border-slate-300 text-slate-900 hover:border-brand-blue hover:text-brand-blue'
        }`}
      >
        {added ? (
          <>
            <Check className="w-4 h-4 shrink-0" />
            <span>In Quote Bag — View</span>
          </>
        ) : (
          <>
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add to Quote Bag</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
        added
          ? 'bg-emerald-50 border-emerald-600/30 text-emerald-700 hover:bg-emerald-100'
          : 'bg-slate-900 border-slate-900 text-white hover:bg-brand-blue hover:border-brand-blue'
      }`}
      aria-label={added ? `View ${name} in quote bag` : `Add ${name} to quote bag`}
    >
      {added ? (
        <>
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>In Bag</span>
        </>
      ) : (
        <>
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>Add Quote</span>
        </>
      )}
    </button>
  );
}
