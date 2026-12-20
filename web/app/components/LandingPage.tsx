'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileCheck2,
  FolderKanban,
  GitBranch,
  History,
  Layers,
  Lock,
  Receipt,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react';
import PublicNavbar from './PublicNavbar';
import PublicFooter from './PublicFooter';

const DEMO_PROJECTS = [
  { name: 'Northwind Redesign', client: 'Northwind Retail', scope: 'v2 Locked', status: 'In Review', value: '$14,500' },
  { name: 'Kestrel Mobile App', client: 'Kestrel Labs', scope: 'v1 Locked', status: 'Active', value: '$28,000' },
  { name: 'Harbor Brand System', client: 'Harbor Health', scope: 'v1 Draft', status: 'Draft', value: '$8,200' },
];

const CHALLENGES = [
  {
    icon: GitBranch,
    title: 'Silent scope creep',
    description: 'Extra requests arrive in Slack or email with no agreed baseline, eroding project margins and timelines.',
  },
  {
    icon: History,
    title: 'Scattered approvals',
    description: 'Sign-offs buried in email threads make it hard to prove which deliverable version a client actually approved.',
  },
  {
    icon: FolderKanban,
    title: 'Disconnected agency tools',
    description: 'Leads live in one sheet, tasks in another, and invoices in a third — leaving teams and clients out of sync.',
  },
];

const CORE_FEATURES = [
  {
    icon: Lock,
    title: 'Versioned, lockable scopes',
    description: 'Create scope baselines with pricing, lock approved versions to prevent silent edits, and track every new version.',
  },
  {
    icon: FileCheck2,
    title: 'Deliverable review & audit trail',
    description: 'Share versioned deliverable links, capture approvals or revision requests, and log timestamped client decisions.',
  },
  {
    icon: Users,
    title: 'Tokenized client portal',
    description: 'Give clients a clean link to review deliverables, scope versions, and sent invoices — without creating another password.',
  },
  {
    icon: Target,
    title: 'CRM pipeline & conversion',
    description: 'Track leads from New through Discussion and Proposal, then convert won deals directly into active projects.',
  },
  {
    icon: FolderKanban,
    title: 'Tasks, subtasks & team tracking',
    description: 'Assign tasks with due dates, track subtasks, submit daily work reports, and record team check-ins by workspace.',
  },
  {
    icon: Receipt,
    title: 'Invoices & partial payments',
    description: 'Create invoices linked to projects, track remaining balances across partial payments, and export PDF records.',
  },
];

const WORKFLOW_STEPS = [
  { step: '01', title: 'Capture & qualify', desc: 'Log incoming leads, assign owners, and move deals through your pipeline.' },
  { step: '02', title: 'Lock the scope', desc: 'Document scope terms and pricing, then lock the approved baseline version.' },
  { step: '03', title: 'Ship deliverables', desc: 'Assign project tasks and publish versioned deliverable links for review.' },
  { step: '04', title: 'Collect sign-off', desc: 'Clients approve or request revisions through the portal with an audit log.' },
  { step: '05', title: 'Track invoices', desc: 'Issue invoices, share optional payment links, and record partial or full payments.' },
];

const FAQS = [
  {
    q: 'Who is ScopeSync built for?',
    a: 'Software development agencies, digital marketing teams, creative studios, and independent freelancers managing client projects, deliverables, and approvals.',
  },
  {
    q: 'Is ScopeSync free right now?',
    a: 'Yes. During early access, all implemented workspace features are available free of charge with no credit card required.',
  },
  {
    q: 'Do clients need to create an account to approve deliverables?',
    a: 'No. Each project has a scoped client portal link that lets clients review shared deliverables, scope versions, and sent invoices without logging in. Workspace admins can rotate the link anytime to revoke previous access.',
  },
  {
    q: 'Does ScopeSync process Stripe or PayPal payments automatically?',
    a: 'Not yet. You can attach an external payment link to an invoice and manually record partial or full payments inside ScopeSync with transaction references.',
  },
  {
    q: 'How is workspace data isolated?',
    a: 'Every protected API endpoint verifies authentication and enforces server-side workspace scoping so agencies can only read or modify their own records.',
  },
];

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'ScopeSync',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  url: 'https://scopesync.buildsteadstudio.com',
  creator: {
    '@type': 'Organization',
    name: 'Buildstead Studio',
    url: 'https://buildsteadstudio.com',
  },
  description:
    'Agency CRM and scope management workspace for managing projects, tracking deliverables, preventing scope creep, and collecting client sign-offs.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
};

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PublicNavbar />

      <main>
        {/* Hero */}
        <section className="border-b border-white/[0.06]">
          <div className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24 lg:px-8 lg:pb-24">
            <div className="mx-auto max-w-3xl text-center">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#111827] px-3.5 py-1 text-xs font-medium text-slate-300">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
                A product of Buildstead Studio &middot; Free during early access
              </p>

              <h1 className="mt-6 text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
                From project scope to client sign-off.
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
                Manage projects, track deliverables, prevent scope creep and keep your clients informed — all in one workspace.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/login?mode=signup"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#5558E6] sm:w-auto"
                >
                  Create Free Workspace
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#product-preview"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#111827] px-6 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-white/25 hover:text-white sm:w-auto"
                >
                  View Product Demo
                </a>
              </div>
            </div>

            {/* Real UI Preview (clearly labeled demo workspace) */}
            <div id="product-preview" className="mt-14 scroll-mt-24">
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111827]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0B1120] px-4 py-3 sm:px-6">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-600" aria-hidden="true" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-600" aria-hidden="true" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-600" aria-hidden="true" />
                    <span className="ml-3 text-xs font-medium text-slate-400">
                      scopesync.buildsteadstudio.com &mdash; Overview
                    </span>
                  </div>
                  <span className="rounded-md border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-2 py-0.5 text-[11px] font-medium text-[#38BDF8]">
                    Illustrative demo data
                  </span>
                </div>

                <div className="p-4 sm:p-6">
                  <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                    {[
                      { label: 'Active Projects', value: '3', tone: 'text-white' },
                      { label: 'Locked Scope Versions', value: '2', tone: 'text-[#818CF8]' },
                      { label: 'Pending Approvals', value: '1', tone: 'text-[#38BDF8]' },
                      { label: 'Outstanding Invoices', value: '$14,500', tone: 'text-[#10B981]' },
                    ].map((stat) => (
                      <div key={stat.label} className="rounded-xl border border-white/[0.06] bg-[#0B1120] p-4">
                        <p className="text-xs font-medium text-slate-400">{stat.label}</p>
                        <p className={`mt-2 text-2xl font-semibold tracking-tight ${stat.tone}`}>{stat.value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 overflow-x-auto rounded-xl border border-white/[0.06] bg-[#0B1120]">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <caption className="sr-only">Sample projects shown in the ScopeSync demo preview</caption>
                      <thead>
                        <tr className="border-b border-white/[0.06] text-xs uppercase tracking-wider text-slate-400">
                          <th scope="col" className="px-4 py-3 font-medium">Project</th>
                          <th scope="col" className="px-4 py-3 font-medium">Client</th>
                          <th scope="col" className="px-4 py-3 font-medium">Scope Baseline</th>
                          <th scope="col" className="px-4 py-3 font-medium">Status</th>
                          <th scope="col" className="px-4 py-3 text-right font-medium">Scope Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05]">
                        {DEMO_PROJECTS.map((proj) => (
                          <tr key={proj.name} className="text-slate-300">
                            <td className="px-4 py-3 font-medium text-white">{proj.name}</td>
                            <td className="px-4 py-3 text-slate-400">{proj.client}</td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-xs text-slate-200">
                                {proj.scope.includes('Locked') && <Lock className="h-3 w-3 text-[#10B981]" aria-hidden="true" />}
                                {proj.scope}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className="inline-flex rounded-md bg-[#6366F1]/15 px-2 py-0.5 text-xs font-medium text-[#A5B4FC]">
                                {proj.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-slate-200">{proj.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              <p className="mt-3 text-center text-xs text-slate-500">
                Sample records shown for demonstration purposes only.
              </p>
            </div>
          </div>
        </section>

        {/* Agency Challenges */}
        <section className="border-b border-white/[0.06] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">Why agencies switch</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Stop losing context between sales, delivery, and sign-off.
              </h2>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
              {CHALLENGES.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="rounded-xl border border-white/[0.08] bg-[#111827] p-6">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#6366F1]/15 text-[#818CF8]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-white">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Core Features */}
        <section className="border-b border-white/[0.06] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#818CF8]">Core capabilities</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  Everything implemented today — no bloated roadmap promises.
                </h2>
              </div>
              <Link
                href="/features"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#38BDF8] hover:text-sky-300"
              >
                Explore all features
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CORE_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.title} className="rounded-xl border border-white/[0.08] bg-[#111827] p-6">
                    <Icon className="h-5 w-5 text-[#818CF8]" aria-hidden="true" />
                    <h3 className="mt-4 text-base font-semibold text-white">{feat.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">{feat.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Scope-to-Delivery Workflow */}
        <section className="border-b border-white/[0.06] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#10B981]">Workflow</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                A clear scope-to-delivery rhythm.
              </h2>
            </div>

            <ol className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {WORKFLOW_STEPS.map((item) => (
                <li key={item.step} className="rounded-xl border border-white/[0.08] bg-[#111827] p-5">
                  <span className="font-mono text-xs font-semibold text-[#818CF8]">Step {item.step}</span>
                  <h3 className="mt-2 text-sm font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{item.desc}</p>
                </li>
              ))}
            </ol>

            <div className="mt-8">
              <Link
                href="/workflow"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 hover:text-white"
              >
                Read the full workflow guide
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Client Approvals & Change Protection */}
        <section className="border-b border-white/[0.06] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">Client approvals</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  Protect approved baselines and log every decision.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-400 sm:text-base">
                  Once a scope version is locked, ScopeSync rejects direct edits so historical agreements stay intact. When requirements expand, publish a new version and collect recorded client approval on deliverables with timestamps and feedback.
                </p>
                <ul className="mt-6 space-y-3 text-sm text-slate-300">
                  {[
                    'Locked scope versions cannot be silently overwritten',
                    'Timestamped client approval and revision request history',
                    'One-click portal link rotation to revoke old client access',
                    'Internal draft invoices stay hidden from the client portal',
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-6">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Layers className="h-4 w-4 text-[#818CF8]" aria-hidden="true" />
                    Scope History &mdash; Northwind Redesign
                  </div>
                  <span className="rounded bg-[#38BDF8]/10 px-2 py-0.5 text-[11px] font-medium text-[#38BDF8]">Demo</span>
                </div>
                <div className="mt-4 space-y-3 text-sm">
                  <div className="rounded-lg border border-[#10B981]/30 bg-[#10B981]/5 p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-white">Version 2 &mdash; Added Checkout Redesign</span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#10B981]">
                        <Lock className="h-3 w-3" aria-hidden="true" /> Locked
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">Baseline updated from $11,000 to $14,500</p>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-[#0B1120] p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-200">Version 1 &mdash; Initial Storefront Scope</span>
                      <span className="text-xs text-slate-400">Archived baseline</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">Preserved for audit reference &bull; $11,000</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section className="border-b border-white/[0.06] py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#10B981]">Pricing</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Free during early access.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-slate-400 sm:text-base">
              Start running your agency CRM, scope baselines, deliverable approvals, and client portals at $0 while we build with early adopters.
            </p>
            <div className="mt-8 rounded-2xl border border-white/10 bg-[#111827] p-8 text-left">
              <div className="flex flex-col justify-between gap-4 border-b border-white/[0.06] pb-6 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-lg font-semibold text-white">Early Access Workspace</h3>
                  <p className="text-sm text-slate-400">All implemented features included.</p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-3xl font-semibold text-white">$0</span>
                  <span className="ml-1 text-sm text-slate-400">/ month</span>
                </div>
              </div>
              <div className="mt-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <Link href="/pricing" className="text-sm font-medium text-[#38BDF8] hover:text-sky-300">
                  See full feature checklist
                </Link>
                <Link
                  href="/login?mode=signup"
                  className="inline-flex items-center justify-center rounded-lg bg-[#6366F1] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#5558E6]"
                >
                  Create Free Workspace
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Security & Data Privacy */}
        <section className="border-b border-white/[0.06] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-white/[0.08] bg-[#111827] p-8 sm:p-10">
              <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
                <div className="max-w-xl">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#10B981]/15 text-[#10B981]">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-2xl font-semibold tracking-tight text-white">
                    Security and workspace isolation
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-400">
                    ScopeSync derives workspace access strictly on the server, hashes passwords with bcrypt, supports Google OAuth and HttpOnly session cookies, and restricts client portals to non-sensitive project records.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 text-sm text-slate-300 sm:grid-cols-2 lg:min-w-[360px]">
                  {[
                    'Server-side tenant checks on every route',
                    'No plaintext password storage or responses',
                    'Revocable client portal magic links',
                    'Rate-limited authentication & OTP endpoints',
                  ].map((item) => (
                    <div key={item} className="rounded-lg border border-white/[0.06] bg-[#0B1120] p-3.5">
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-b border-white/[0.06] py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-center text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Frequently asked questions
            </h2>
            <div className="mt-8 divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#111827]">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-white hover:bg-white/[0.02]"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm leading-relaxed text-slate-400">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-16 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Bring structure to every client project.
            </h2>
            <p className="mt-4 text-base text-slate-400">
              Create your workspace in under a minute. Built for agencies, studios, and freelancers worldwide.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/login?mode=signup"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-6 py-3 text-sm font-medium text-white hover:bg-[#5558E6] sm:w-auto"
              >
                Create Free Workspace
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/docs"
                className="inline-flex w-full items-center justify-center rounded-lg border border-white/15 bg-[#111827] px-6 py-3 text-sm font-medium text-slate-200 hover:border-white/25 hover:text-white sm:w-auto"
              >
                Read Documentation
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
