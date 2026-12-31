'use client';

import { useState } from 'react';
import { Printer, Share2, Check } from 'lucide-react';

interface ProductSpecActionsProps {
  productName: string;
}

export default function ProductSpecActions({ productName }: ProductSpecActionsProps) {
  const [copied, setCopied] = useState(false);

  const handlePrint = () => {
    if (typeof window !== 'undefined') window.print();
  };

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Custom ${productName} | RayanSports`,
          text: `Technical specifications for custom ${productName} manufactured by RayanSports.`,
          url,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <button
        type="button"
        onClick={handlePrint}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
      >
        <Printer className="w-3.5 h-3.5 shrink-0" />
        <span>Print / Save Spec Sheet</span>
      </button>
      <button
        type="button"
        onClick={handleShare}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="text-emerald-700">Link Copied</span>
          </>
        ) : (
          <>
            <Share2 className="w-3.5 h-3.5 shrink-0" />
            <span>Share Link</span>
          </>
        )}
      </button>
    </div>
  );
}
