import type { Metadata } from 'next';
import './globals.css';

const origin = 'https://keduholdings.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: {
    default: 'Kedu Holdings | Building businesses. Growing together.',
    template: '%s | Kedu Holdings',
  },
  description:
    'Discover Kedu Holdings Limited, a Kenyan business group headquartered in Chala Town, Taveta, Taita Taveta County.',
  keywords: ['Kedu Holdings', 'Taveta', 'Taita Taveta', 'Kenya', 'business group'],
  openGraph: {
    title: 'Kedu Holdings | Building businesses. Growing together.',
    description:
      'Explore Kedu Holdings and its portfolio of businesses across property, retail, fashion, agriculture, milling, media and communications.',
    type: 'website',
    locale: 'en_KE',
    siteName: 'Kedu Holdings',
    images: [
      {
        url: '/images/hero-taveta.webp',
        width: 1920,
        height: 1080,
        alt: 'Illustrative landscape at sunrise',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kedu Holdings | Building businesses. Growing together.',
    description: 'Explore Kedu Holdings and its growing portfolio of Kenyan businesses.',
    images: ['/images/hero-taveta.webp'],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-KE">
      <body>{children}</body>
    </html>
  );
}
