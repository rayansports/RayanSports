'use client';

import { useState, useEffect, useSyncExternalStore, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { v4 as uuidv4 } from 'uuid';
import { CheckCircle2, MessageCircle, Mail, Copy, Check, Trash2, ShoppingBag } from 'lucide-react';
import { db } from '@/lib/firebase';
import { COMPANY_INFO, OFFICIAL_PRODUCTS } from '@/lib/categories-data';
import { useQuoteList } from '@/components/QuoteListProvider';

const DRAFT_STORAGE_KEY = 'rayansports_quote_draft_v1';
const noopSubscribe = () => () => {};

interface QuoteFormState {
  productName: string;
  quantity: string;
  size: string;
  fabric: string;
  printingMethod: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  message: string;
}

const DEFAULT_FORM_STATE: QuoteFormState = {
  productName: '',
  quantity: '',
  size: '',
  fabric: '100% Polyester Mesh',
  printingMethod: 'Sublimation',
  name: '',
  email: '',
  phone: '',
  country: '',
  message: '',
};

function computeInitialFormState(
  defaultProduct: string,
  fromBag: boolean,
  bagSummary: { productName: string; quantity: string; notes: string },
  hasBagItems: boolean
): { initial: QuoteFormState; restoredDraft: boolean; importedBag: boolean } {
  let base: QuoteFormState = { ...DEFAULT_FORM_STATE };
  let restoredDraft = false;
  let importedBag = false;

  if (typeof window !== 'undefined') {
    try {
      const savedRaw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw) as Partial<QuoteFormState>;
        if (parsed && typeof parsed === 'object') {
          base = {
            productName: typeof parsed.productName === 'string' ? parsed.productName : '',
            quantity: typeof parsed.quantity === 'string' ? parsed.quantity : '',
            size: typeof parsed.size === 'string' ? parsed.size : '',
            fabric: typeof parsed.fabric === 'string' && parsed.fabric ? parsed.fabric : '100% Polyester Mesh',
            printingMethod:
              typeof parsed.printingMethod === 'string' && parsed.printingMethod
                ? parsed.printingMethod
                : 'Sublimation',
            name: typeof parsed.name === 'string' ? parsed.name : '',
            email: typeof parsed.email === 'string' ? parsed.email : '',
            phone: typeof parsed.phone === 'string' ? parsed.phone : '',
            country: typeof parsed.country === 'string' ? parsed.country : '',
            message: typeof parsed.message === 'string' ? parsed.message : '',
          };
          restoredDraft = Boolean(
            base.productName || base.quantity || base.name || base.email || base.message
          );
        }
      }
    } catch {
      // Ignore corrupt draft storage
    }
  }

  if (fromBag && hasBagItems) {
    base = {
      ...base,
      productName: bagSummary.productName,
      quantity: bagSummary.quantity,
      message: bagSummary.notes,
    };
    importedBag = true;
  } else if (defaultProduct) {
    base = { ...base, productName: defaultProduct };
  }

  return { initial: base, restoredDraft, importedBag };
}

function QuoteFormInner() {
  const searchParams = useSearchParams();
  const defaultProduct = searchParams.get('product') || '';
  const fromBag = searchParams.get('fromBag') === '1';
  const { items: bagItems, buildQuoteFormSummary, clearItems, openDrawer } = useQuoteList();

  const [initialMeta] = useState(() =>
    computeInitialFormState(defaultProduct, fromBag, buildQuoteFormSummary(), bagItems.length > 0)
  );

  const [formData, setFormData] = useState<QuoteFormState>(initialMeta.initial);
  const [draftNoticeVisible, setDraftNoticeVisible] = useState<boolean>(
    initialMeta.restoredDraft && !initialMeta.importedBag
  );
  const [bagNoticeVisible, setBagNoticeVisible] = useState<boolean>(initialMeta.importedBag);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [submittedLinks, setSubmittedLinks] = useState<{
    whatsappHref: string;
    emailHref: string;
    productName: string;
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const hasAnyContent = Boolean(
        formData.productName ||
          formData.quantity ||
          formData.size ||
          formData.name ||
          formData.email ||
          formData.phone ||
          formData.country ||
          formData.message
      );
      if (hasAnyContent) {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(formData));
      } else {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [formData]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleClearDraft = () => {
    setFormData({ ...DEFAULT_FORM_STATE });
    setDraftNoticeVisible(false);
    setBagNoticeVisible(false);
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const buildSummaryText = () =>
    [
      'New Quote Request - RayanSports',
      `Product: ${formData.productName}`,
      `Quantity: ${formData.quantity}`,
      `Sizes: ${formData.size}`,
      `Fabric: ${formData.fabric}`,
      `Printing: ${formData.printingMethod}`,
      `Name: ${formData.name}`,
      `Email: ${formData.email}`,
      `Phone: ${formData.phone}`,
      `Country: ${formData.country}`,
      formData.message ? `Details:\n${formData.message}` : '',
    ]
      .filter(Boolean)
      .join('\n');

  const buildWhatsAppLink = () =>
    `${COMPANY_INFO.whatsappHref}?text=${encodeURIComponent(buildSummaryText())}`;

  const buildEmailLink = () => {
    const subject = `Quote Request: ${formData.productName}`;
    return `mailto:${COMPANY_INFO.email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(buildSummaryText())}`;
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      setCopiedSummary(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) {
      setError('Connection is initializing. Please try submitting again.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    const inquiryId = uuidv4();

    try {
      const payload = {
        productName: formData.productName.trim(),
        quantity: formData.quantity.trim(),
        size: formData.size.trim(),
        fabric: formData.fabric || 'Manufacturer Recommendation',
        printingMethod: formData.printingMethod || 'Sublimation',
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        country: formData.country.trim(),
        message: formData.message.trim(),
        status: 'new',
        createdAt: serverTimestamp(),
      };

      await setDoc(doc(collection(db, 'inquiries'), inquiryId), payload);

      setSubmittedLinks({
        whatsappHref: buildWhatsAppLink(),
        emailHref: buildEmailLink(),
        productName: formData.productName,
      });

      setFormData({ ...DEFAULT_FORM_STATE });
      setDraftNoticeVisible(false);
      setBagNoticeVisible(false);
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore
      }
      if (fromBag && bagItems.length > 0) clearItems();
    } catch (err) {
      console.error('Failed to submit inquiry:', err);
      setError('Failed to submit quote request. Please check your inputs or contact us directly on WhatsApp.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedLinks) {
    return (
      <div className="text-center py-8">
        <div className="mx-auto flex items-center justify-center h-14 w-14 rounded-full bg-emerald-500/20 text-emerald-400 mb-5">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h2 className="font-display text-2xl font-bold text-white mb-2">
          Quote Request Submitted
        </h2>
        <p className="text-slate-300 text-sm max-w-md mx-auto mb-8 leading-relaxed">
          Your inquiry for <strong className="text-white">{submittedLinks.productName}</strong> has been logged with our export desk. For instant artwork sharing, continue via WhatsApp or Email below.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto mb-6">
          <a
            href={submittedLinks.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Continue on WhatsApp</span>
          </a>
          <a
            href={submittedLinks.emailHref}
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-white hover:bg-slate-100 text-slate-900 text-sm font-semibold transition-colors"
          >
            <Mail className="w-4 h-4" />
            <span>Open Email</span>
          </a>
        </div>

        <button
          type="button"
          onClick={() => setSubmittedLinks(null)}
          className="text-xs font-semibold text-blue-400 hover:text-white transition-colors"
        >
          Submit another quote request
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {(bagNoticeVisible || draftNoticeVisible) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-800/80 border border-slate-700 rounded-lg px-4 py-3 text-xs text-slate-200">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-blue-400 shrink-0" />
            <span>
              {bagNoticeVisible
                ? `Loaded ${bagItems.length} item${bagItems.length === 1 ? '' : 's'} from your Quote Bag.`
                : 'Your saved quote draft was restored automatically.'}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {bagItems.length > 0 && (
              <button
                type="button"
                onClick={openDrawer}
                className="text-blue-400 hover:text-white font-semibold hover:underline"
              >
                Edit Bag
              </button>
            )}
            <button
              type="button"
              onClick={handleClearDraft}
              className="inline-flex items-center gap-1 text-slate-400 hover:text-red-300 font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="bg-red-500/15 border border-red-500/30 text-red-200 p-4 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div>
        <h2 className="font-display text-sm font-semibold text-blue-400 border-b border-slate-800 pb-2 mb-5">
          01. Product Specifications
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="col-span-full">
            <label htmlFor="quote-product-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              Product Name / Line *
            </label>
            <input
              id="quote-product-name"
              required
              type="text"
              list="official-product-options"
              name="productName"
              maxLength={200}
              value={formData.productName}
              onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
              placeholder="Choose or type product (e.g., American Football Uniforms)"
            />
            <datalist id="official-product-options">
              {OFFICIAL_PRODUCTS.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>
          </div>
          <div>
            <label htmlFor="quote-quantity" className="block text-xs font-medium text-slate-300 mb-1.5">
              Order Quantity *
            </label>
            <input
              id="quote-quantity"
              required
              type="text"
              name="quantity"
              maxLength={100}
              value={formData.quantity}
              onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
              placeholder="e.g., 50 kits / sets"
            />
          </div>
          <div>
            <label htmlFor="quote-size" className="block text-xs font-medium text-slate-300 mb-1.5">
              Size Breakdown *
            </label>
            <input
              id="quote-size"
              required
              type="text"
              name="size"
              maxLength={80}
              value={formData.size}
              onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
              placeholder="e.g., M-20, L-20, XL-10"
            />
          </div>
          <div>
            <label htmlFor="quote-fabric" className="block text-xs font-medium text-slate-300 mb-1.5">
              Fabric Preference
            </label>
            <select
              id="quote-fabric"
              name="fabric"
              value={formData.fabric}
              onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
            >
              <option value="100% Polyester Mesh">100% Polyester Mesh</option>
              <option value="Polyester/Spandex Blend">Polyester / Spandex Blend</option>
              <option value="Combed Cotton / Fleece">Combed Cotton / Fleece</option>
              <option value="Ripstop Nylon / Ballistic">Ripstop Nylon / Ballistic</option>
              <option value="Manufacturer Recommendation">Let manufacturer recommend</option>
            </select>
          </div>
          <div>
            <label htmlFor="quote-printing" className="block text-xs font-medium text-slate-300 mb-1.5">
              Decoration / Printing Method
            </label>
            <select
              id="quote-printing"
              name="printingMethod"
              value={formData.printingMethod}
              onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
            >
              <option value="Sublimation">Full Dye Sublimation</option>
              <option value="Tackle Twill & Embroidery">Tackle Twill &amp; Embroidery</option>
              <option value="Screen Printing">Screen Printing</option>
              <option value="Silicone / Heat Transfer">Silicone / Heat Transfer</option>
            </select>
          </div>
        </div>
      </div>

      <div>
        <h2 className="font-display text-sm font-semibold text-blue-400 border-b border-slate-800 pb-2 mb-5">
          02. Contact &amp; Shipping Destination
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="quote-name" className="block text-xs font-medium text-slate-300 mb-1.5">
              Full Name *
            </label>
            <input
              id="quote-name"
              autoComplete="name"
              required
              type="text"
              name="name"
              maxLength={100}
              value={formData.name}
              onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
              placeholder="Jordan Ellis"
            />
          </div>
          <div>
            <label htmlFor="quote-email" className="block text-xs font-medium text-slate-300 mb-1.5">
              Email Address *
            </label>
            <input
              id="quote-email"
              autoComplete="email"
              required
              type="email"
              name="email"
              maxLength={150}
              value={formData.email}
              onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
              placeholder="jordan@clubathletics.com"
            />
          </div>
          <div>
            <label htmlFor="quote-phone" className="block text-xs font-medium text-slate-300 mb-1.5">
              Phone / WhatsApp *
            </label>
            <input
              id="quote-phone"
              autoComplete="tel"
              required
              type="tel"
              name="phone"
              maxLength={50}
              value={formData.phone}
              onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
              placeholder="+1 555 234 5678"
            />
          </div>
          <div>
            <label htmlFor="quote-country" className="block text-xs font-medium text-slate-300 mb-1.5">
              Country *
            </label>
            <input
              id="quote-country"
              autoComplete="country-name"
              required
              type="text"
              name="country"
              maxLength={100}
              value={formData.country}
              onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
              placeholder="USA, UK, Canada, Australia..."
            />
          </div>
          <div className="col-span-full">
            <label htmlFor="quote-message" className="block text-xs font-medium text-slate-300 mb-1.5">
              Additional Details / Custom Artwork Notes
            </label>
            <textarea
              id="quote-message"
              name="message"
              rows={4}
              maxLength={2000}
              value={formData.message}
              onChange={handleChange}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg text-white text-sm px-3.5 py-2.5 focus:outline-none focus:border-brand-blue"
              placeholder="Colors, team crest placement, target delivery date, or custom labeling requests..."
            />
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 inline-flex justify-center items-center px-6 py-3.5 rounded-lg text-sm font-semibold text-white bg-brand-blue hover:bg-blue-700 transition-colors disabled:opacity-50"
        >
          {isSubmitting ? 'Submitting Quote Request...' : 'Submit B2B Quote Request'}
        </button>
        <button
          type="button"
          onClick={handleCopySummary}
          className="inline-flex justify-center items-center gap-2 px-5 py-3.5 border border-slate-700 rounded-lg text-sm font-semibold text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          {copiedSummary ? (
            <>
              <Check className="w-4 h-4 text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              <span>Copy Summary</span>
            </>
          )}
        </button>
        <a
          href={buildWhatsAppLink()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex justify-center items-center gap-2 px-6 py-3.5 border border-emerald-500 rounded-lg text-sm font-semibold text-emerald-400 hover:bg-emerald-500 hover:text-white transition-colors whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4" />
          <span>WhatsApp</span>
        </a>
      </div>
    </form>
  );
}

function ClientQuoteForm() {
  const isClient = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!isClient) {
    return <div className="text-center py-10 text-sm text-slate-400">Loading quote form...</div>;
  }
  return <QuoteFormInner />;
}

export default function RequestQuotePage() {
  return (
    <div className="bg-slate-50 min-h-screen py-14 font-sans">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-slate-900 text-white">
          <div className="p-8 sm:p-10 border-b border-slate-800">
            <p className="text-xs font-medium text-blue-400 mb-2">
              RayanSports · Direct Factory Quotation
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              Request a Custom Quote
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Complete the specification form below to receive custom unit pricing and lead times within 24 hours. Drafts save automatically on your device.
            </p>
          </div>
          <div className="p-8 sm:p-10">
            <Suspense
              fallback={
                <div className="text-center py-10 text-sm text-slate-400">
                  Loading quote form...
                </div>
              }
            >
              <ClientQuoteForm />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
