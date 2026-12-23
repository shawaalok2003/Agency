import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';
import DemoVideos from '../components/DemoVideos';

export const metadata: Metadata = {
  title: 'Product Demos & Video Guides',
  description:
    'Watch quick ScopeSync walkthroughs covering the agency dashboard, client portal, CRM sales pipeline, proposals, locked scopes, tasks, deliveries, and team management.',
  alternates: { canonical: 'https://scopesync.buildsteadstudio.com/demos' },
  openGraph: {
    url: 'https://scopesync.buildsteadstudio.com/demos',
    title: 'Product Demos & Video Guides | ScopeSync',
    description: 'Watch 8 short ScopeSync walkthroughs covering Agency Overview, Client Portal, Sales, Proposals, Scope, Tasks, Delivery, and Team.',
  },
};

export default function DemosPage() {
  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A]">
      <PublicNavbar />

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 lg:px-8">
        <header className="mb-10 flex flex-col items-start justify-between gap-4 border-b border-[#E2E8F0] pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2563EB]">
              Video Walkthroughs
            </p>
            <h1 className="mt-2 text-[34px] font-semibold tracking-[-0.03em] text-[#0F172A] sm:text-[42px]">
              See ScopeSync in action
            </h1>
            <p className="mt-3 text-[16px] leading-relaxed text-[#64748B]">
              Short product tours and workflow guides covering every stage from sales pipeline and proposals to locked scopes, client approvals, and team delivery.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <Link
              href="/guide"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 text-[14px] font-medium text-[#0F172A] transition-colors hover:bg-[#EFF6FF] hover:text-[#2563EB]"
            >
              Read text guide
            </Link>
            <Link
              href="/login?mode=signup"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#2563EB] px-5 text-[14px] font-medium text-white shadow-xs transition-colors hover:bg-[#1D4ED8]"
            >
              Get started free <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <DemoVideos />
      </main>

      <PublicFooter />
    </div>
  );
}
