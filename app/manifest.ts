import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'RayanSports – Custom Sportswear & Team Uniforms',
    short_name: 'RayanSports',
    description:
      'Direct OEM & private-label sportswear manufacturer in Sialkot, Pakistan. Browse 33 custom product lines, build a multi-item quote bag, and request factory pricing.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#0f172a',
    theme_color: '#1f5fa8',
    categories: ['business', 'shopping', 'sports'],
    icons: [
      { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
    shortcuts: [
      {
        name: 'Product Catalog',
        short_name: 'Catalog',
        description: 'Browse all 5 categories and 33 custom sportswear lines',
        url: '/products',
        icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }],
      },
      {
        name: 'Request Quote',
        short_name: 'Get Quote',
        description: 'Submit a custom B2B sportswear quote request',
        url: '/request-quote',
        icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }],
      },
      {
        name: 'Contact Export Desk',
        short_name: 'Contact',
        description: 'Reach RayanSports in Sialkot via WhatsApp or email',
        url: '/contact',
        icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }],
      },
    ],
  };
}
