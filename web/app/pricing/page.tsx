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
};

const INCLUDED = [
  'Projects, tasks, and subtask tracking',
  'Versioned and lockable scope baselines',
  'Deliverable versioning and approval audit trail',
  'Tokenized client portal links with rotation',
  'CRM leads pipeline and deal-to-project conversion',
  'Client contacts directory',
  'Manual invoicing, PDF exports, and partial payment tracking',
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
    <div className="min-h-screen bg-[#030712] text-slate-100">
      <PublicNavbar />

      <main className="mx-auto max-w-4xl px-4 pb-20 pt-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#10B981]">Pricing</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            Free during early access.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-400">
            One straightforward workspace with every implemented ScopeSync module unlocked — no credit card required.
          </p>
        </div>

        <section className="mt-12 rounded-2xl border border-white/10 bg-[#111827] p-6 sm:p-10">
          <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-8 sm:flex-row sm:items-end">
            <div>
              <span className="inline-block rounded-md border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-0.5 text-xs font-medium text-[#10B981]">
                Early Access
              </span>
              <h2 className="mt-3 text-2xl font-semibold text-white">ScopeSync Workspace</h2>
              <p className="mt-1 text-sm text-slate-400">
                For software agencies, marketing teams, studios, and freelancers.
              </p>
            </div>
            <div className="text-left sm:text-right">
              <div className="flex items-baseline gap-1.5 sm:justify-end">
                <span className="text-5xl font-semibold tracking-tight text-white">$0</span>
                <span className="text-sm text-slate-400">/ month</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">No credit card required</p>
            </div>
          </div>

          <ul className="mt-8 grid grid-cols-1 gap-3.5 text-sm text-slate-200 sm:grid-cols-2">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/[0.08] pt-6 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-400">
              Need help setting up your workspace? Check the{' '}
              <Link href="/docs" className="text-[#38BDF8] hover:underline">
                documentation
              </Link>
              .
            </p>
            <Link
              href="/login?mode=signup"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-6 py-3 text-sm font-medium text-white hover:bg-[#5558E6] sm:w-auto"
            >
              Create Free Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="mt-16">
          <h2 className="text-center text-2xl font-semibold text-white">Frequently asked questions</h2>
          <div className="mt-8 space-y-4">
            {FAQS.map((faq) => (
              <div key={faq.q} className="rounded-xl border border-white/[0.08] bg-[#111827] p-6">
                <h3 className="text-base font-medium text-white">{faq.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
