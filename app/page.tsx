import Link from 'next/link';
import Image from 'next/image';
import { Metadata } from 'next';
import { ArrowRight, Search, ClipboardList, Palette, Truck, MessageCircle } from 'lucide-react';
import { getCategoriesWithProducts } from '@/lib/catalog';
import { COMPANY_INFO, HERO_IMAGES } from '@/lib/categories-data';
import { B2B_FAQS, buildHomepageFaqJsonLd } from '@/lib/seo';
import HomepageSlider from '@/components/HomepageSlider';

export const metadata: Metadata = {
  title: 'RayanSports – Custom Sportswear & Team Uniforms',
  description:
    'RayanSports manufactures and exports custom team sports uniforms, activewear, leisurewear, sports bags, and headwear from Sialkot, Pakistan.',
  alternates: {
    canonical: '/',
  },
};

export default async function Home() {
  const categories = await getCategoriesWithProducts();
  const faqJsonLd = buildHomepageFaqJsonLd();

  return (
    <div className="flex flex-col bg-white text-slate-900 font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <HomepageSlider />

      {/* 0. Instant Product Search & Quick Category Jump */}
      <section aria-label="Quick Product Finder" className="bg-slate-50 border-b border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Find Your Product Line in Seconds
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Search across 33 custom sportswear, activewear, casual, bag, and accessory lines.
              </p>
            </div>

            <form
              action="/products"
              method="GET"
              role="search"
              className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto lg:min-w-[460px]"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  name="q"
                  placeholder="Search uniforms, hoodies, cricket, duffel bags..."
                  aria-label="Search custom sportswear products"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-slate-900 hover:bg-brand-blue text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Search Catalog
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 1. Featured Categories Grid (All 5 Official Product Divisions) */}
      <section className="py-16 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-10 gap-4">
            <div>
              <p className="text-xs font-medium text-brand-blue mb-2">Manufacturing Divisions</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
                Custom Apparel &amp; Equipment Catalog
              </h2>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              <span>View All 33 Product Lines</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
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
                    alt={`${category.name} – custom manufactured by RayanSports`}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-6 flex flex-col flex-1 justify-between">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                      <span className="font-mono tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="font-mono tabular-nums">
                        {category.products?.length || 0} lines
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 group-hover:text-brand-blue transition-colors mb-2">
                      {category.name}
                    </h3>
                    <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {category.description}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-brand-blue">
                    <span>Explore Category</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Three Simple Steps to Order */}
      <section className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium text-brand-blue mb-2">Simple Ordering Process</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              Custom Team &amp; Brand Orders in 3 Easy Steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="border border-slate-200 rounded-xl p-6 bg-slate-50/70">
              <div className="w-10 h-10 rounded-lg bg-brand-blue text-white flex items-center justify-center mb-4">
                <ClipboardList className="w-5 h-5" />
              </div>
              <p className="font-mono tabular-nums text-xs text-slate-500 mb-1">Step 01</p>
              <h3 className="font-display text-base font-semibold text-slate-900 mb-2">
                Pick Your Product &amp; Quantity
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Choose from 33 custom uniform, activewear, casual, bag, or headwear lines starting from 15–30 pieces.
              </p>
            </div>

            <div className="border border-slate-200 rounded-xl p-6 bg-slate-50/70">
              <div className="w-10 h-10 rounded-lg bg-brand-blue text-white flex items-center justify-center mb-4">
                <Palette className="w-5 h-5" />
              </div>
              <p className="font-mono tabular-nums text-xs text-slate-500 mb-1">Step 02</p>
              <h3 className="font-display text-base font-semibold text-slate-900 mb-2">
                Send Logo, Colors &amp; Size List
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Submit via our Quote Form or WhatsApp ({COMPANY_INFO.whatsappDisplay}) and receive free digital mockups in 24 hours.
              </p>
            </div>

            <div className="border border-slate-200 rounded-xl p-6 bg-slate-50/70">
              <div className="w-10 h-10 rounded-lg bg-brand-blue text-white flex items-center justify-center mb-4">
                <Truck className="w-5 h-5" />
              </div>
              <p className="font-mono tabular-nums text-xs text-slate-500 mb-1">Step 03</p>
              <h3 className="font-display text-base font-semibold text-slate-900 mb-2">
                Approve &amp; Receive Global Delivery
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Production completes in 14–21 days in Sialkot with worldwide DHL/FedEx air courier or sea freight shipping.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Manufacturing Excellence & Adjacent B2B Proof Metrics */}
      <section className="py-16 lg:py-24 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-brand-blue mb-2">Sialkot Production Floor</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance mb-5">
                Built for Clubs, Leagues &amp; Private Labels
              </h2>
              <p className="text-base text-slate-600 leading-relaxed mb-8 max-w-xl">
                Operating out of Sialkot, Pakistan, RayanSports combines pattern engineering, high-definition sublimation, tackle-twill embroidery, and multi-stage inspection under one roof.
              </p>

              <dl className="divide-y divide-slate-200 border-t border-b border-slate-200">
                <div className="py-4">
                  <dt className="font-display text-sm font-semibold text-slate-900">
                    End-to-End OEM Customization
                  </dt>
                  <dd className="mt-1 text-sm text-slate-600">
                    Custom GSM fabric milling, Pantone color matching, woven labels, and retail polybagging.
                  </dd>
                </div>
                <div className="py-4">
                  <dt className="font-display text-sm font-semibold text-slate-900">
                    Export-Standard Quality Control
                  </dt>
                  <dd className="mt-1 text-sm text-slate-600">
                    Four-needle flatlock seams, colorfastness testing, and piece-by-piece sizing verification.
                  </dd>
                </div>
                <div className="py-4">
                  <dt className="font-display text-sm font-semibold text-slate-900">
                    Direct Manufacturer Pricing
                  </dt>
                  <dd className="mt-1 text-sm text-slate-600">
                    Factory-direct unit economics with flexible minimums for startups and volume teams.
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-80 sm:h-96 lg:h-full min-h-[380px] rounded-xl overflow-hidden border border-slate-200 bg-slate-200">
                <Image
                  src={HERO_IMAGES.manufacturingFacility}
                  alt="RayanSports sportswear production line in Sialkot"
                  fill
                  className="object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>

          {/* 4-column B2B KPI Strip aligned cleanly below split */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-6 border border-slate-200 bg-white rounded-xl p-6">
            <div>
              <div className="font-mono tabular-nums text-2xl font-bold text-slate-900">33 Lines</div>
              <div className="text-xs text-slate-500 mt-1">Across 5 sportswear divisions</div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-2xl font-bold text-slate-900">24 Hours</div>
              <div className="text-xs text-slate-500 mt-1">B2B quotation response time</div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-2xl font-bold text-slate-900">ISO 9001</div>
              <div className="text-xs text-slate-500 mt-1">Certified export quality workflow</div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-2xl font-bold text-slate-900">Global</div>
              <div className="text-xs text-slate-500 mt-1">Air &amp; sea courier dispatch</div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Quick Answers (SEO & AI Search Structured FAQ) */}
      <section aria-label="Frequently Asked Questions" className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4">
              <p className="text-xs font-medium text-brand-blue mb-2">Buyer Guide &amp; FAQ</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
                Common Manufacturing Questions
              </h2>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Clear answers on minimum orders, custom fabric specs, turnaround times, and export shipping.
              </p>
              <div className="mt-6">
                <a
                  href={COMPANY_INFO.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Ask on WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-8 divide-y divide-slate-200 border-t border-b border-slate-200">
              {B2B_FAQS.map((item, idx) => (
                <div key={idx} className="py-5">
                  <h3 className="font-display text-base font-semibold text-slate-900 mb-2">
                    {item.question}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {item.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Direct Quote & WhatsApp CTA */}
      <section className="bg-slate-900 py-16 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance mb-4">
            Ready to Start Your Custom Production Run?
          </h2>
          <p className="text-base text-slate-300 mb-8 max-w-2xl mx-auto leading-relaxed">
            Share your tech pack, roster quantities, or sample inquiry to receive factory-direct pricing within 24 hours.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/request-quote"
              className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 bg-brand-blue hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              Request a Free Quote
            </Link>
            <a
              href={COMPANY_INFO.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center px-7 py-3.5 border border-slate-700 hover:border-slate-500 text-slate-100 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              WhatsApp {COMPANY_INFO.whatsappDisplay}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
