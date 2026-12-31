import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function createNextConfig(phase: string): NextConfig {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;

  return {
    // Keep dev and production build artifacts separate so concurrent builds never corrupt .next manifests
    distDir: isDev ? '.next-dev' : '.next',
    reactStrictMode: true,
    eslint: {
      // ESLint runs via `npm run lint` / lint_applet; avoiding duplicate in-process ESLint prevents OOM/hangs during build
      ignoreDuringBuilds: true,
    },
    typescript: {
      // Type-checking runs sequentially before `next build` in package.json to prevent parallel worker hangs in constrained RAM
      ignoreBuildErrors: true,
    },
    experimental: {
      optimizePackageImports: ['lucide-react', 'recharts', 'date-fns'],
    },
    images: {
      remotePatterns: [
        {
          protocol: 'https',
          hostname: 'firebasestorage.googleapis.com',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: '*.firebasestorage.app',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: 'storage.googleapis.com',
          port: '',
          pathname: '/**',
        },
      ],
    },
    transpilePackages: ['motion'],
    webpack: (config, { dev }) => {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      if (dev && process.env.DISABLE_HMR === 'true') {
        config.watchOptions = {
          ignored: /.*/,
        };
      }
      return config;
    },
  };
}
