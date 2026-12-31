import type { Metadata, Viewport } from 'next';
import { Outfit, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import { MessageCircle } from 'lucide-react';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AppShellProviders from '@/components/AppShellProviders';
import { COMPANY_INFO, HERO_IMAGES } from '@/lib/categories-data';
import { buildOrganizationAndSiteJsonLd, getBaseUrl } from '@/lib/seo';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

const siteUrl = getBaseUrl();

export const viewport: Viewport = {
  themeColor: '#1f5fa8',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    template: '%s | RayanSports',
    default: 'RayanSports – Custom Sportswear & Team Uniforms',
  },
  description:
    'RayanSports manufactures custom team uniforms, activewear, tracksuits, sports bags, and headwear in Sialkot, Pakistan for global clubs and brands.',
  keywords: [
    'RayanSports',
    'custom sportswear manufacturer',
    'custom team uniforms',
    'OEM sportswear Sialkot',
    'private label activewear',
    'sublimated sports jerseys',
    'wholesale athletic bags',
    'custom headwear manufacturer',
  ],
  authors: [{ name: 'RayanSports' }],
  creator: 'RayanSports',
  publisher: 'RayanSports Manufacturer & Exporters',
  alternates: { canonical: '/' },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'RayanSports',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    title: 'RayanSports – Custom Sportswear & Team Uniforms',
    description:
      'Direct OEM and private-label sportswear manufacturing in Sialkot, Pakistan across 5 categories and 33 custom product lines.',
    siteName: 'RayanSports',
    images: [
      {
        url: HERO_IMAGES.sportswearShowcase,
        width: 1200,
        height: 675,
        alt: 'RayanSports Custom Sportswear & Team Uniforms',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RayanSports – Custom Sportswear & Team Uniforms',
    description:
      'Direct OEM and private-label sportswear manufacturing in Sialkot, Pakistan.',
    images: [HERO_IMAGES.sportswearShowcase],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const organizationJsonLd = buildOrganizationAndSiteJsonLd();

  return (
    <html
      lang="en"
      className={`${outfit.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="flex flex-col min-h-screen font-sans bg-white text-slate-900"
        suppressHydrationWarning
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:px-4 focus:py-2 focus:bg-slate-900 focus:text-white focus:rounded-lg focus:text-xs focus:font-semibold"
        >
          Skip to main content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd).replace(/</g, '\\u003c'),
          }}
        />
        <AppShellProviders>
          <Navbar />
          <main id="main-content" className="flex-grow">
            {children}
          </main>
          <Footer />
          <a
            href={`${COMPANY_INFO.whatsappHref}?text=${encodeURIComponent(
              'Hello RayanSports, I would like to inquire about custom sportswear manufacturing.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex fixed bottom-5 right-5 z-40 items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3 rounded-lg shadow-lg transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap print:hidden"
            aria-label={`Chat with RayanSports on WhatsApp (${COMPANY_INFO.whatsappDisplay})`}
          >
            <MessageCircle className="w-5 h-5 shrink-0" />
            <span className="text-xs font-semibold tracking-wide">
              WhatsApp {COMPANY_INFO.whatsappDisplay}
            </span>
          </a>
        </AppShellProviders>
      </body>
    </html>
  );
}
