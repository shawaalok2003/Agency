import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'ScopeSync is free during early access. Run your agency CRM, scope baselines, deliverables, approvals, and client portals at no cost.',
  alternates: { canonical: 'https://scopesync.buildsteadstudio.com/pricing' },
  openGraph: {
    url: 'https://scopesync.buildsteadstudio.com/pricing',
    title: 'Pricing — Free During Early Access | ScopeSync',
    description: 'ScopeSync is free during early access. Run your agency CRM, scope baselines, deliverables, approvals, and client portals at no cost.',
  },
};

const INCLUDED = [
  'Projects, tasks, and subtask tracking',
  'Versioned and lockable scope baselines',
  'Deliverable versioning and approval audit trail',
  'Tokenized client portal links with rotation',
  'CRM leads pipeline and deal-to-project conversion',
  'Client contacts directory',
  'Manual invoicing, CSV exports, and partial payment tracking',
  'Team management, role-based access, and workspace chat',
  'Daily attendance check-ins and work reports',
  'Email/password, Google OAuth, and password recovery',
];

const FAQS = [
  {
    q: 'How long is early access free?',
    a: 'All currently implemented features are free during early access. If paid plans are introduced later, existing workspaces will receive advance notice before any pricing change.',
  },
  {
    q: 'Do I need a credit card to sign up?',
    a: 'No. Create your workspace with email and password or Google Sign-In with no payment details required.',
  },
  {
    q: 'Can I configure taxes or payment gateways?',
    a: 'ScopeSync currently supports manual invoice tracking with optional external payment links. Automated Stripe/PayPal processing and jurisdiction-specific tax engines are not included yet.',
  },
  {
    q: 'Are there seat or project caps during early access?',
    a: 'No artificial caps are enforced on projects, clients, or team members in the early-access edition.',
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white text-[#0F172A]">
      <PublicNavbar />

      <main className="mx-auto max-w-4xl px-4 pb-20 pt-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2563EB]">Pricing</p>
          <h1 className="mt-3 text-[36px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#0F172A] sm:text-[52px]">
            Free during early access.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[16px] leading-relaxed text-[#64748B]">
            One straightforward workspace with every implemented ScopeSync module unlocked — no credit card required.
          </p>
        </div>

        <section className="mt-12 rounded-2xl border border-[#E2E8F0] bg-[#F7F8FA] p-6 sm:p-10">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-8 sm:flex-row sm:items-end">
            <div>
              <span className="inline-block rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-medium text-[#16A34A]">
                Early Access
              </span>
              <h2 className="mt-3 text-[24px] font-semibold text-[#0F172A]">ScopeSync Workspace</h2>
              <p className="mt-1 text-[14px] text-[#64748B]">
                For software agencies, marketing teams, studios, freelancers, and consultants.
              </p>
            </div>
            <div className="text-left sm:text-right">
              <div className="flex items-baseline gap-1.5 sm:justify-end">
                <span className="text-[48px] font-semibold tracking-tight text-[#0F172A]">$0</span>
                <span className="text-[14px] text-[#64748B]">/ month</span>
              </div>
              <p className="mt-1 text-[12px] text-[#64748B]">No credit card required</p>
            </div>
          </div>

          <ul className="mt-8 grid grid-cols-1 gap-3.5 text-[14px] text-[#334155] sm:grid-cols-2">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#E2E8F0] pt-6 sm:flex-row sm:items-center">
            <p className="text-[13px] text-[#64748B]">
              Need setup details? Read the{' '}
              <Link href="/docs" className="font-medium text-[#2563EB] hover:underline">
                documentation
              </Link>
              .
            </p>
            <Link
              href="/login?mode=signup"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3 text-[14px] font-medium text-white hover:bg-[#1D4ED8] sm:w-auto"
            >
              Get started
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="mt-16">
          <h2 className="text-center text-[24px] font-semibold text-[#0F172A]">Frequently asked questions</h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((faq) => (
              <div key={faq.q} className="rounded-xl border border-[#E2E8F0] bg-white p-6">
                <h3 className="text-[15px] font-semibold text-[#0F172A]">{faq.q}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#64748B]">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
