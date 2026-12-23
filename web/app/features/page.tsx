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
  openGraph: {
    url: 'https://scopesync.buildsteadstudio.com/features',
    title: 'Features — Agency CRM, Scopes & Client Portal | ScopeSync',
    description: 'Explore ScopeSync features: versioned project scopes, client approval portals, CRM pipeline, tasks, attendance, team chat, and invoice tracking.',
  },
};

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
  { icon: Lock, title: 'Scope Versioning & Baseline Lock', desc: 'Create numbered scope versions with pricing. Lock an approved baseline so edits are rejected unless published as a new version.' },
  { icon: FileCheck2, title: 'Deliverables & Client Approvals', desc: 'Upload versioned deliverable URLs, let clients approve or request revisions, and preserve an audit log with timestamps.' },
  { icon: Users, title: 'Scoped Client Portal Links', desc: 'Each project receives a dedicated portal URL showing only deliverables, scope history, and sent invoices — with admin link rotation.' },
  { icon: Target, title: 'CRM Pipeline & Conversion', desc: 'Manage leads across New, Discussion, Proposal, Won, and Lost stages, and convert won deals directly into projects.' },
  { icon: FolderKanban, title: 'Tasks & Subtasks', desc: 'Organize project work across statuses with assignees, due dates, and checkable subtasks inside each workspace.' },
  { icon: Receipt, title: 'Invoices & Partial Payments', desc: 'Create project invoices, attach optional external payment links, record partial or full payments, and download PDF copies.' },
  { icon: Clock, title: 'Attendance & Check-ins', desc: 'Team members can check in and out for daily shifts while workspace admins view the current day attendance roster.' },
  { icon: ClipboardList, title: 'Daily Work Reports', desc: 'Submit daily progress logs with tasks completed, outreach metrics, blockers, and proof links for admin review.' },
  { icon: MessageSquare, title: 'Workspace Team Chat', desc: 'Communicate inside department channels or direct messages scoped strictly to your agency workspace.' },
  { icon: ShieldCheck, title: 'Role-Based Access & Tenant Isolation', desc: 'Separate views and permissions for owners, admins, sales, developers, designers, and operations — enforced server-side.' },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-white text-[#0F172A]">
      <PublicNavbar />

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-[#E2E8F0] pb-12 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2563EB]">Features</p>
            <h1 className="mt-3 text-[36px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#0F172A] sm:text-[52px]">
              Practical tooling for modern agencies.
            </h1>
            <p className="mt-4 text-[16px] leading-relaxed text-[#64748B]">
              Every module listed below is implemented in the current ScopeSync application — no placeholder integrations or unbuilt API claims.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/docs"
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-[14px] font-medium text-[#0F172A] transition-colors hover:bg-[#F7F8FA]"
            >
              <BookOpen className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
              View documentation
            </Link>
            <Link
              href="/login?mode=signup"
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#1D4ED8]"
            >
              Get started
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Invoice Revenue Overview Chart */}
        <section className="mt-12 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-8" aria-labelledby="chart-heading">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <span className="inline-block rounded-full border border-[#DBEAFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-medium text-[#2563EB]">
                Illustrative demo data
              </span>
              <h2 id="chart-heading" className="mt-3 text-[20px] font-semibold text-[#0F172A]">
                Invoice Revenue Overview
              </h2>
              <p className="mt-1 text-[14px] text-[#64748B]">
                Track recorded invoice totals and remaining balances across projects inside your workspace.
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[12px] text-[#64748B]">Sample annual total</p>
              <p className="mt-1 font-mono text-[24px] font-semibold text-[#0F172A]">
                ${DEMO_MONTHLY_REVENUE.reduce((acc, d) => acc + d.value, 0).toLocaleString('en-US')}
              </p>
            </div>
          </div>

          <div
            className="mt-8 grid h-52 grid-cols-12 items-end gap-2 border-b border-[#E2E8F0] pb-3 sm:gap-3"
            role="img"
            aria-label="Bar chart illustrating sample monthly invoice revenue from January to December"
          >
            {DEMO_MONTHLY_REVENUE.map((item, idx) => {
              const heightPct = Math.max(8, Math.round((item.value / MAX_REV) * 100));
              return (
                <div key={item.month} className="group flex h-full flex-col items-center justify-end">
                  <span className="mb-1 hidden font-mono text-[10px] text-[#0F172A] group-hover:inline">
                    ${(item.value / 1000).toFixed(1)}k
                  </span>
                  <div
                    className="w-full rounded-t-md transition-opacity group-hover:opacity-100"
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: idx === DEMO_MONTHLY_REVENUE.length - 1 ? '#2563EB' : '#93C5FD',
                    }}
                    title={`${item.month}: $${item.value.toLocaleString('en-US')}`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 grid grid-cols-12 gap-2 text-center text-[11px] font-medium text-[#64748B] sm:gap-3">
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
              <div key={feat.title} className="rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-6 transition-colors hover:border-[#CBD5E1] hover:bg-white">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-[16px] font-semibold text-[#0F172A]">{feat.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#64748B]">{feat.desc}</p>
              </div>
            );
          })}
        </section>

        {/* Bottom CTA */}
        <section className="mt-16 rounded-2xl border border-[#E2E8F0] bg-[#F7F8FA] p-8 text-center sm:p-12">
          <h2 className="text-[28px] font-semibold tracking-tight text-[#0F172A] sm:text-[36px]">
            Ready to try ScopeSync?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#64748B]">
            Free during early access. Set up your first project and client portal in minutes.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/login?mode=signup"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3 text-[14px] font-medium text-white hover:bg-[#1D4ED8] sm:w-auto"
            >
              Get started
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/workflow"
              className="inline-flex w-full items-center justify-center rounded-lg border border-[#E2E8F0] bg-white px-6 py-3 text-[14px] font-medium text-[#0F172A] hover:bg-[#F7F8FA] sm:w-auto"
            >
              Explore workflow
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
