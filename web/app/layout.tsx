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
    default: 'ScopeSync — Agency CRM, Scope Management & Client Portal | Buildstead Studio',
    template: '%s | ScopeSync',
  },
  description:
    'Free agency CRM and scope management workspace by Buildstead Studio. Manage leads, signed proposals, locked scopes, prevent scope creep, collect deliverable approvals, and share branded client portals.',
  keywords: [
    'ScopeSync',
    'Buildstead Studio',
    'agency CRM',
    'free agency CRM',
    'scope management software',
    'prevent scope creep',
    'client portal for agencies',
    'agency project management',
    'proposal and SOW e-sign',
    'deliverable approval tool',
  ],
  openGraph: {
    type: 'website',
    siteName: 'ScopeSync',
    url: SITE_URL,
    title: 'ScopeSync — Agency CRM, Scope Management & Client Portal',
    description:
      'Manage projects, lock scopes, prevent scope creep, approve deliverables, and share branded client portals — free during early access. A product by Buildstead Studio.',
    images: [
      {
        url: '/og-scopesync.jpg',
        width: 1200,
        height: 630,
        alt: 'ScopeSync agency CRM and scope management workspace by Buildstead Studio',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ScopeSync — Agency CRM, Scope Management & Client Portal',
    description:
      'Manage projects, lock scopes, prevent scope creep, and keep clients informed — free during early access.',
    images: ['/og-scopesync.jpg'],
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
