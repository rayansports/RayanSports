import Image from 'next/image';
import Link from 'next/link';
import { Metadata } from 'next';
import { Flag, ShieldCheck, Globe } from 'lucide-react';
import { HERO_IMAGES } from '@/lib/categories-data';

import { absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'About RayanSports – Sialkot Factory',
  description:
    'Discover RayanSports in Sialkot, Pakistan—an ISO-standard custom sportswear and private-label apparel manufacturer exporting to teams worldwide.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: 'About RayanSports – Sialkot Sportswear Manufacturer',
    description:
      'Learn about our OEM and private-label sportswear manufacturing capabilities in Sialkot, Pakistan.',
    url: absoluteUrl('/about'),
    images: [HERO_IMAGES.manufacturingFacility],
  },
};

export default function About() {
  return (
    <div className="min-h-screen pb-16 bg-white font-sans text-slate-900 border-b border-slate-200">
      <div className="bg-slate-50 border-b border-slate-200 py-16 mb-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-brand-blue mb-2">
            Sialkot, Pakistan · Manufacturing Partner
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight text-balance">
            About RayanSports
          </h1>
          <p className="mt-3 text-base text-slate-600 max-w-2xl leading-relaxed">
            Your dedicated OEM and private label custom sportswear manufacturer delivering globally from Sialkot.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        <div className="grid lg:grid-cols-2 gap-12 items-stretch">
          <div className="relative h-80 lg:h-auto min-h-[340px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <Image
              src={HERO_IMAGES.manufacturingFacility}
              alt="RayanSports manufacturing facility in Sialkot"
              fill
              className="object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex flex-col justify-center">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mb-4 tracking-tight">
              Craftsmanship Backed by Modern Production
            </h2>
            <p className="text-base text-slate-600 mb-4 leading-relaxed">
              Founded in Sialkot, Pakistan—the world&apos;s established center for athletic apparel and sporting goods manufacturing—RayanSports Manufacturer &amp; Exporters delivers consistent stitch precision, dye-sublimation clarity, and reliable export logistics.
            </p>
            <p className="text-base text-slate-600 mb-6 leading-relaxed">
              We partner with sports clubs, collegiate programs, fitness labels, and wholesale distributors across 5 product divisions spanning 33 specialized product lines.
            </p>
            <div>
              <Link
                href="/request-quote"
                className="inline-flex items-center justify-center px-6 py-3 bg-brand-blue hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                Start a Custom Order
              </Link>
            </div>
          </div>
        </div>

        <div className="bg-slate-50 p-8 md:p-10 rounded-xl border border-slate-200">
          <div className="grid md:grid-cols-3 gap-10">
            <div className="flex flex-col">
              <div className="w-10 h-10 bg-brand-blue rounded-lg flex items-center justify-center mb-4 text-white shrink-0">
                <Flag className="w-5 h-5" />
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 mb-2">
                Our Mission
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Deliver technical, durable custom sportswear that helps teams and private-label brands perform and stand out.
              </p>
            </div>
            <div className="flex flex-col">
              <div className="w-10 h-10 bg-brand-blue rounded-lg flex items-center justify-center mb-4 text-white shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 mb-2">
                Quality Assurance
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Multi-stage inspection across fabric GSM, sublimation colorfastness, seam tensile strength, and size grading.
              </p>
            </div>
            <div className="flex flex-col">
              <div className="w-10 h-10 bg-brand-blue rounded-lg flex items-center justify-center mb-4 text-white shrink-0">
                <Globe className="w-5 h-5" />
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 mb-2">
                Global Export Logistics
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Direct door-to-door air express and ocean freight shipping to the USA, UK, Europe, Australia, and beyond.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
