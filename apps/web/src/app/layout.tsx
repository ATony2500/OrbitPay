import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers/Providers';

export const metadata: Metadata = {
  title: 'OrbitPay — Intelligent Global Payments',
  description:
    'Stellar-powered payment platform for African freelancers and businesses. Send, receive and verify international payments with programmable escrow.',
  keywords: ['Stellar', 'payments', 'Africa', 'USDC', 'blockchain', 'escrow', 'freelance'],
  openGraph: {
    title: 'OrbitPay',
    description: 'Intelligent Global Payments for African Businesses',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
