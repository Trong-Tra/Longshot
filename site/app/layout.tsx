import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import './globals.css';

const ui = Space_Grotesk({ subsets: ['latin'], variable: '--font-ui' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'How Longshot works · Longshot Docs',
  description: 'How Longshot prices long-tail Solana tokens: fingerprints, twins, odds, sizing, scoring, and why it stays a longshot when a crowd shows up.',
  icons: { icon: '/favicon.svg' },
};

export const viewport: Viewport = { themeColor: '#0E0F0C', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${ui.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
