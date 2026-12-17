import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@orbitpay/shared'],
  experimental: {
    turbo: {},
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001',
    NEXT_PUBLIC_STELLAR_NETWORK: process.env.NEXT_PUBLIC_STELLAR_NETWORK ?? 'testnet',
  },
};

export default nextConfig;
