import type { Metadata } from 'next';
import { Bricolage_Grotesque, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-bricolage',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: 'Primus Game Asset Passport',
  description:
    'Privacy-preserving cross-game asset and rank proofs powered by Primus zkTLS. Prove Steam, Riot, and Epic achievements without exposing credentials.',
  openGraph: {
    title: 'Primus Game Asset Passport',
    description:
      'Privacy-preserving cross-game asset and rank proofs powered by Primus zkTLS.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Primus Game Asset Passport',
    description:
      'Privacy-preserving cross-game asset and rank proofs powered by Primus zkTLS.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="font-sans bg-canvas text-ink antialiased min-h-screen flex flex-col selection:bg-lime selection:text-lime-ink"
      >
        <SiteHeader />
        <main className="flex-1 bg-drafting-grid">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
