import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

const SITE_URL = 'https://scopesync.buildsteadstudio.com';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'ScopeSync — Agency CRM & Scope Management by Buildstead Studio',
    template: '%s | ScopeSync',
  },
  description:
    'Manage projects, track deliverables, prevent scope creep and keep your clients informed — all in one workspace. A product of Buildstead Studio.',
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: 'website',
    siteName: 'ScopeSync',
    url: SITE_URL,
    title: 'ScopeSync — From project scope to client sign-off',
    description:
      'Agency CRM, scope versioning, deliverable approvals, and client portals in one workspace. Built by Buildstead Studio.',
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
    title: 'ScopeSync — From project scope to client sign-off',
    description:
      'Manage projects, track deliverables, prevent scope creep and keep clients informed — all in one workspace.',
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
      <body className="font-sans antialiased bg-[#030712] text-slate-100">
        {children}
      </body>
    </html>
  );
}
