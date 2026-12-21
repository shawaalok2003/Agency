import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const SITE_URL = 'https://scopesync.buildsteadstudio.com';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'ScopeSync — Run your agency without the operational chaos',
    template: '%s | ScopeSync',
  },
  description:
    'Manage clients, project scopes, deliverables, approvals, and agency operations in one connected workspace. A product by Buildstead Studio.',
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: 'website',
    siteName: 'ScopeSync',
    url: SITE_URL,
    title: 'ScopeSync — Run your agency without the operational chaos',
    description:
      'Agency operations, client management, versioned scopes, deliverable approvals, and portals in one connected workspace.',
    images: [
      {
        url: '/auth-hero.jpg',
        width: 1200,
        height: 630,
        alt: 'ScopeSync workspace preview',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ScopeSync — Run your agency without the operational chaos',
    description:
      'Manage clients, project scopes, deliverables and business operations in one connected workspace.',
    images: ['/auth-hero.jpg'],
  },
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased bg-white text-[#0F172A] selection:bg-[#EFF6FF] selection:text-[#2563EB]">
        {children}
      </body>
    </html>
  );
}
