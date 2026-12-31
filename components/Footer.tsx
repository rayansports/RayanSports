import Link from 'next/link';
import { Phone, Mail, MapPin, MessageCircle } from 'lucide-react';
import { COMPANY_INFO, OFFICIAL_CATEGORIES } from '@/lib/categories-data';
import PWAInstallButton from './PWAInstallButton';

export default function Footer() {
  return (
    <footer className="bg-slate-950 border-t border-slate-800 text-slate-200 font-sans shrink-0 print:hidden">
      <div className="max-w-7xl mx-auto py-14 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 border-b border-slate-800 pb-12">
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="font-display text-xl font-bold tracking-tight text-white inline-block">
              Rayan<span className="text-brand-blue">Sports</span>
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              OEM &amp; Private Label custom sportswear manufacturer and global exporter based in Sialkot, Pakistan.
            </p>
            <div className="text-xs text-slate-400 flex items-center gap-2 pt-1">
              <span>ISO 9001:2015 Certified</span>
              <span aria-hidden="true">·</span>
              <span>Global B2B Exports</span>
            </div>
            <div className="pt-2">
              <PWAInstallButton variant="footer" />
            </div>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold text-white mb-4">Product Categories</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              {OFFICIAL_CATEGORIES.map((category) => (
                <li key={category.id}>
                  <Link
                    href={`/products/${category.slug}`}
                    className="hover:text-white transition-colors"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/products"
                  className="text-blue-400 hover:text-white font-medium transition-colors"
                >
                  View Full Catalog
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-white mb-4">Company</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-white transition-colors">
                  Catalog
                </Link>
              </li>
              <li>
                <Link href="/request-quote" className="hover:text-white transition-colors">
                  Request Quote
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-white transition-colors">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold text-white mb-4">Factory &amp; Direct Desk</h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <span>{COMPANY_INFO.address}</span>
              </li>
              <li>
                <a
                  href={COMPANY_INFO.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 hover:text-white transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="font-mono tabular-nums">{COMPANY_INFO.whatsappFormatted}</span>
                </a>
              </li>
              <li>
                <a
                  href={`tel:${COMPANY_INFO.whatsappDisplay}`}
                  className="flex items-center gap-2.5 hover:text-white transition-colors"
                >
                  <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                  <span className="font-mono tabular-nums">{COMPANY_INFO.whatsappDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${COMPANY_INFO.email}`}
                  className="flex items-center gap-2.5 hover:text-white transition-colors"
                >
                  <Mail className="w-4 h-4 text-slate-500 shrink-0" />
                  <span className="truncate">{COMPANY_INFO.email}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-4">
          <p>
            &copy; <span suppressHydrationWarning>{new Date().getFullYear()}</span> {COMPANY_INFO.name} Manufacturer &amp; Exporters. All rights reserved.
          </p>
          <div className="flex items-center gap-3 text-slate-400">
            <span>USA</span>
            <span aria-hidden="true">·</span>
            <span>UK &amp; Europe</span>
            <span aria-hidden="true">·</span>
            <span>Australia</span>
            <span aria-hidden="true">·</span>
            <span>Middle East</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
