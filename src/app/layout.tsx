import type { Metadata, Viewport } from 'next';
import { Fraunces, Source_Sans_3 } from 'next/font/google';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import './globals.css';

const sans = Source_Sans_3({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  display: 'swap',
  variable: '--font-sans',
});

const serif = Fraunces({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-serif',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: {
    default: 'CultureMap KC',
    template: '%s | CultureMap KC',
  },
  description: 'A community map of museums, galleries, music venues, theaters, murals, and historic places in Kansas City.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body className="min-h-screen font-sans text-ink antialiased">
        <a
          href="#content"
          className="absolute left-4 top-4 z-50 -translate-y-24 rounded-full bg-pine px-4 py-2 text-sm font-semibold text-foam focus:translate-y-0"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="content">{children}</main>
        <footer className="border-t border-mist/80">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm leading-6 text-ink/70 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p>CultureMap KC, a cultural access project of <a className="atlas-link" href="https://kc-capital-atlas.vercel.app/">KC Atlas</a>.</p>
            <div className="flex gap-4 font-semibold">
              <Link href="/about" className="text-pine hover:underline">
                About the demo
              </Link>
              <Link href="/submit" className="text-pine hover:underline">
                Suggest a place
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
