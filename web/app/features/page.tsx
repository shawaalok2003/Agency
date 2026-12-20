import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  Clock,
  FileCheck2,
  FolderKanban,
  Lock,
  MessageSquare,
  Receipt,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';

export const metadata: Metadata = {
  title: 'Features',
  description:
    'Explore ScopeSync features: versioned project scopes, client approval portals, CRM pipeline, tasks, attendance, team chat, and invoice tracking.',
  alternates: { canonical: 'https://scopesync.buildsteadstudio.com/features' },
};

// Illustrative demo revenue bars (rendered with inline styles so Tailwind never purges colors)
const DEMO_MONTHLY_REVENUE = [
  { month: 'Jan', value: 8400 },
  { month: 'Feb', value: 6200 },
  { month: 'Mar', value: 11400 },
  { month: 'Apr', value: 9600 },
  { month: 'May', value: 7800 },
  { month: 'Jun', value: 13800 },
  { month: 'Jul', value: 12200 },
  { month: 'Aug', value: 10100 },
  { month: 'Sep', value: 15200 },
  { month: 'Oct', value: 11800 },
  { month: 'Nov', value: 14100 },
  { month: 'Dec', value: 16400 },
];
const MAX_REV = Math.max(...DEMO_MONTHLY_REVENUE.map((d) => d.value));

const FEATURE_GROUPS = [
  {
    icon: Lock,
    title: 'Scope Versioning & Baseline Lock',
    desc: 'Create numbered scope versions with pricing. Lock an approved baseline so edits are rejected unless published as a new version.',
  },
  {
    icon: FileCheck2,
    title: 'Deliverables & Client Approvals',
    desc: 'Upload versioned deliverable URLs, let clients approve or request revisions, and preserve an audit log with timestamps.',
  },
  {
    icon: Users,
    title: 'Scoped Client Portal Links',
    desc: 'Each project receives a dedicated portal URL showing only deliverables, scope history, and sent invoices — with admin link rotation.',
  },
  {
    icon: Target,
    title: 'CRM Pipeline & Conversion',
    desc: 'Manage leads across New, Discussion, Proposal, Won, and Lost stages, and convert won deals directly into projects.',
  },
  {
    icon: FolderKanban,
    title: 'Tasks & Subtasks',
    desc: 'Organize project work across statuses with assignees, due dates, and checkable subtasks inside each workspace.',
  },
  {
    icon: Receipt,
    title: 'Invoices & Partial Payments',
    desc: 'Create project invoices, attach optional external payment links, record partial or full payments, and download PDF copies.',
  },
  {
    icon: Clock,
    title: 'Attendance & Check-ins',
    desc: 'Team members can check in and out for daily shifts while workspace admins view the current day attendance roster.',
  },
  {
    icon: ClipboardList,
    title: 'Daily Work Reports',
    desc: 'Submit daily progress logs with tasks completed, outreach metrics, blockers, and proof links for admin review.',
  },
  {
    icon: MessageSquare,
    title: 'Workspace Team Chat',
    desc: 'Communicate inside department channels or direct messages scoped strictly to your agency workspace.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access & Tenant Isolation',
    desc: 'Separate views and permissions for owners, admins, sales, developers, designers, and operations — enforced server-side.',
  },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-[#030712] text-slate-100">
      <PublicNavbar />

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-white/[0.08] pb-12 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">Platform Features</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              Practical tooling for modern agencies.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-400">
              Every module listed on this page is implemented in the current ScopeSync application. No unbuilt API claims, no placeholder integrations.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/docs"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#111827] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:border-white/25 hover:bg-white/[0.05]"
            >
              <BookOpen className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
              View Documentation
            </Link>
            <Link
              href="/login?mode=signup"
              className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#5558E6]"
            >
              Create Free Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Fixed Chart Visualization (Explicit inline heights & fills — Tailwind v4 safe) */}
        <section className="mt-12 rounded-2xl border border-white/[0.08] bg-[#111827] p-6 sm:p-8" aria-labelledby="chart-heading">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <span className="inline-block rounded-md border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-2 py-0.5 text-[11px] font-medium text-[#38BDF8]">
                Illustrative demo data
              </span>
              <h2 id="chart-heading" className="mt-3 text-xl font-semibold text-white">
                Invoice Revenue Overview
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Track recorded invoice totals and remaining balances across projects inside your workspace.
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-slate-400">Sample annual total</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-white">
                ${DEMO_MONTHLY_REVENUE.reduce((acc, d) => acc + d.value, 0).toLocaleString('en-US')}
              </p>
            </div>
          </div>

          <div
            className="mt-8 grid h-52 grid-cols-12 items-end gap-2 border-b border-white/[0.08] pb-3 sm:gap-3"
            role="img"
            aria-label="Bar chart illustrating sample monthly invoice revenue from January to December"
          >
            {DEMO_MONTHLY_REVENUE.map((item, idx) => {
              const heightPct = Math.max(8, Math.round((item.value / MAX_REV) * 100));
              return (
                <div key={item.month} className="group flex h-full flex-col items-center justify-end">
                  <span className="mb-1 hidden font-mono text-[10px] text-slate-300 group-hover:inline">
                    ${(item.value / 1000).toFixed(1)}k
                  </span>
                  <div
                    className="w-full rounded-t-md transition-opacity group-hover:opacity-100"
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: idx % 2 === 0 ? '#6366F1' : '#38BDF8',
                      opacity: idx === DEMO_MONTHLY_REVENUE.length - 1 ? 1 : 0.78,
                    }}
                    title={`${item.month}: $${item.value.toLocaleString('en-US')}`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 grid grid-cols-12 gap-2 text-center text-[11px] font-medium text-slate-400 sm:gap-3">
            {DEMO_MONTHLY_REVENUE.map((item) => (
              <span key={item.month}>{item.month}</span>
            ))}
          </div>
        </section>

        {/* Feature Grid */}
        <section className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURE_GROUPS.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="rounded-xl border border-white/[0.08] bg-[#111827] p-6">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#6366F1]/15 text-[#818CF8]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-white">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{feat.desc}</p>
              </div>
            );
          })}
        </section>

        {/* CTA */}
        <section className="mt-16 rounded-2xl border border-white/[0.08] bg-[#111827] p-8 text-center sm:p-12">
          <h2 className="text-2xl font-semibold text-white sm:text-3xl">Ready to try ScopeSync?</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-400 sm:text-base">
            Create your free early-access workspace and set up your first project and client portal in minutes.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/login?mode=signup"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-6 py-3 text-sm font-medium text-white hover:bg-[#5558E6] sm:w-auto"
            >
              Create Free Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/workflow"
              className="inline-flex w-full items-center justify-center rounded-lg border border-white/15 px-6 py-3 text-sm font-medium text-slate-200 hover:bg-white/[0.05] sm:w-auto"
            >
              Explore Workflow
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
