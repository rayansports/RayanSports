import { Metadata } from 'next';
import { absoluteUrl } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Request a Custom Sportswear Quote',
  description:
    'Submit your product line, quantity, and sizing specs to receive a factory-direct wholesale quotation and free mockup from RayanSports within 24 hours.',
  alternates: {
    canonical: '/request-quote',
  },
  openGraph: {
    title: 'Request a Custom Sportswear Quote | RayanSports',
    description:
      'Fast B2B quotation for custom team uniforms, activewear, casual wear, bags, and headwear.',
    url: absoluteUrl('/request-quote'),
  },
};

export default function RequestQuoteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
