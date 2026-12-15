import { Metadata } from 'next';
import { MapPin, Phone, Mail, MessageCircle } from 'lucide-react';
import { COMPANY_INFO } from '@/lib/categories-data';
import ContactForm from '@/components/ContactForm';

import { absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Contact & WhatsApp Factory Desk',
  description:
    'Contact RayanSports in Sialkot, Pakistan via WhatsApp (+923034707072) or email for wholesale custom sportswear orders, samples, and OEM quotes.',
  alternates: {
    canonical: '/contact',
  },
  openGraph: {
    title: 'Contact RayanSports | Sialkot Export Desk',
    description:
      'Direct WhatsApp and wholesale export contact for RayanSports Manufacturer & Exporters.',
    url: absoluteUrl('/contact'),
  },
};

export default function ContactPage() {
  return (
    <div className="bg-white min-h-screen pb-16 font-sans text-slate-900 border-b border-slate-200">
      <div className="bg-slate-50 border-b border-slate-200 py-16 mb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-brand-blue mb-2">
            Export &amp; Manufacturing Desk
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight text-balance">
            Contact RayanSports
          </h1>
          <p className="mt-3 text-base text-slate-600 max-w-2xl leading-relaxed">
            Reach our Sialkot factory team directly for wholesale orders, private-label samples, or production timelines.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="space-y-6">
            <div className="bg-slate-50 p-8 rounded-xl border border-slate-200">
              <h2 className="font-display text-lg font-bold text-slate-900 mb-5">
                Factory Headquarters
              </h2>
              <div className="space-y-4 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-brand-blue shrink-0 mt-0.5" />
                  <span>{COMPANY_INFO.address}</span>
                </div>
                <div className="flex items-center gap-3">
                  <MessageCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                  <a
                    href={COMPANY_INFO.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono tabular-nums font-semibold text-brand-blue hover:underline"
                  >
                    WhatsApp: {COMPANY_INFO.whatsappFormatted}
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-slate-500 shrink-0" />
                  <a
                    href={`tel:${COMPANY_INFO.whatsappDisplay}`}
                    className="font-mono tabular-nums font-medium hover:text-brand-blue"
                  >
                    {COMPANY_INFO.whatsappDisplay}
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-slate-500 shrink-0" />
                  <a
                    href={`mailto:${COMPANY_INFO.email}`}
                    className="font-medium text-brand-blue hover:underline"
                  >
                    {COMPANY_INFO.email}
                  </a>
                </div>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden h-80 relative border border-slate-200 bg-slate-100">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d107871.32832819875!2d74.45668603417774!3d32.4832598688469!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x391eebf05050a257%3A0x65c6ed11df82a794!2sSialkot%2C%20Punjab%2C%20Pakistan!5e0!3m2!1sen!2s!4v1715617062403!5m2!1sen!2s"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen={false}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="RayanSports Factory Location in Sialkot"
              />
            </div>
          </div>

          <div className="bg-slate-900 rounded-xl overflow-hidden border border-slate-800 text-white">
            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}
