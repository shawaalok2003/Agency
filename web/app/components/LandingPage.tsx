'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  Clock,
  Code2,
  Compass,
  FileCheck2,
  Layers,
  LayoutGrid,
  Lock,
  Megaphone,
  MessageSquare,
  Palette,
  Receipt,
  RefreshCw,
  Send,
  ShieldCheck,
  Target,
  User,
  Users,
} from 'lucide-react';
import PublicNavbar from './PublicNavbar';
import PublicFooter from './PublicFooter';
import { Reveal } from './MotionPrimitives';
import DemoOverview from './DemoOverview';
import styles from './LandingPage.module.css';

type DemoTab = 'overview' | 'clients' | 'projects' | 'scopes' | 'tasks' | 'billing' | 'team';

const DEMO_TABS: Array<{ id: DemoTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'clients', label: 'Clients', icon: Target },
  { id: 'projects', label: 'Projects', icon: Briefcase },
  { id: 'scopes', label: 'Scopes', icon: Lock },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'billing', label: 'Billing', icon: Receipt },
  { id: 'team', label: 'Team', icon: Users },
];

const EXAMPLES = [
  { icon: MessageSquare, before: 'Was checkout in the quote?', after: 'Scope v2 includes checkout and mobile testing.', detail: '$14,500 approved' },
  { icon: Clock, before: 'Who owns the mobile review?', after: 'Alex is checking the mobile checkout flow.', detail: 'Due Dec 23' },
  { icon: FileCheck2, before: 'Which design did they approve?', after: 'Northwind signed off on the second version.', detail: 'Approved Dec 20' },
];

const WORKFLOW_STAGES = [
  {
    id: 'onboarding',
    step: '01',
    title: 'Client onboarding',
    description:
      'Capture leads in your CRM pipeline, qualify opportunities, and convert won deals straight into structured client projects with zero duplicate entry.',
    highlights: [
      'Pipeline stages: New, Discussion, Proposal, Won, Lost',
      'Transactional deal-to-project conversion',
      'Shared workspace client directory',
    ],
  },
  {
    id: 'planning',
    step: '02',
    title: 'Project planning',
    description:
      'Organize active work inside a unified workspace. Break delivery into tasks, assign teammates, and set clear due dates from day one.',
    highlights: [
      'Project overview with tasks, subtasks, and status',
      'Role-scoped views for leadership, sales, and engineering',
      'Daily work reports and check-in tracking',
    ],
  },
  {
    id: 'scope',
    step: '03',
    title: 'Scope definition',
    description:
      'Publish clear scope versions with agreed pricing. Once approved, lock the baseline so historical agreements cannot be silently overwritten.',
    highlights: [
      'Numbered scope versions per project',
      'Server-enforced immutability on locked baselines',
      'Version history preserved for reference',
    ],
  },
  {
    id: 'execution',
    step: '04',
    title: 'Execution',
    description:
      'Share versioned deliverable links through a clean client portal. Clients review progress, approve work, or submit revision notes without creating a password.',
    highlights: [
      'Scoped magic-link portal with admin link rotation',
      'Timestamped approval and revision request log',
      'Built-in workspace chat across departments',
    ],
  },
  {
    id: 'completion',
    step: '05',
    title: 'Completion',
    description:
      'Keep drafts internal until sent, share optional external payment links, and track accurate partial and full payment balances to project close.',
    highlights: [
      'Draft invoices remain hidden from clients until sent',
      'Server-calculated balances across partial payments',
      'Idempotent transaction reference tracking',
    ],
  },
];

const AUDIENCES = [
  {
    icon: Code2,
    title: 'Software development agencies',
    description: 'Lock sprint scopes, organize engineering tasks, and ship staging deliverables with auditable sign-offs.',
  },
  {
    icon: Megaphone,
    title: 'Digital marketing agencies',
    description: 'Manage campaign pipelines, creative review rounds, and client communication from one clear hub.',
  },
  {
    icon: Palette,
    title: 'Creative studios',
    description: 'Present versioned design deliverables in a distraction-free portal and capture clear revision notes.',
  },
  {
    icon: User,
    title: 'Freelancers',
    description: 'Look organized for every client with locked scopes, structured task lists, and professional invoices.',
  },
  {
    icon: Compass,
    title: 'Consulting businesses',
    description: 'Keep engagements on track from initial proposal through advisory deliverables and final invoicing.',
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
    'Manage clients, projects, approvals and payments in one connected workspace.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
};

function DemoTabContent({ tab }: { tab: DemoTab }) {
  if (tab === 'overview') return <DemoOverview />;

  if (tab === 'clients') {
    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[580px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F7F8FA] text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
              <th className="px-4 py-2.5">Lead / Client</th>
              <th className="px-4 py-2.5">Company</th>
              <th className="px-4 py-2.5">Stage</th>
              <th className="px-4 py-2.5">Owner</th>
              <th className="px-4 py-2.5 text-right">Est. Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {[
              { name: 'Clara Bennett', company: 'Northwind Retail', stage: 'PROPOSAL', owner: 'Alex R.', value: '$14,500', tone: 'bg-[#EFF6FF] text-[#2563EB]' },
              { name: 'Devon Brooks', company: 'Kestrel Labs', stage: 'WON', owner: 'Sam K.', value: '$28,000', tone: 'bg-[#F0FDF4] text-[#16A34A]' },
              { name: 'Hannah Sato', company: 'Harbor Health', stage: 'DISCUSSION', owner: 'Alex R.', value: '$9,200', tone: 'bg-[#FFFBEB] text-[#D97706]' },
              { name: 'Liam Patel', company: 'Meridian Logistics', stage: 'NEW', owner: 'Maya D.', value: '$18,400', tone: 'bg-[#F1F5F9] text-[#475569]' },
            ].map((row) => (
              <tr key={row.name} className="transition-colors hover:bg-[#F7F8FA]">
                <td data-label="Lead / Client" className="px-4 py-3 font-medium text-[#0F172A]">{row.name}</td>
                <td data-label="Company" className="px-4 py-3 text-[#64748B]">{row.company}</td>
                <td data-label="Stage" className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${row.tone}`}>
                    {row.stage}
                  </span>
                </td>
                <td data-label="Owner" className="px-4 py-3 text-[#64748B]">{row.owner}</td>
                <td data-label="Est. Value" className="px-4 py-3 text-right font-mono font-medium text-[#0F172A]">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (tab === 'projects') {
    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[580px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F7F8FA] text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
              <th className="px-4 py-2.5">Project</th>
              <th className="px-4 py-2.5">Scope</th>
              <th className="px-4 py-2.5">Deliverables</th>
              <th className="px-4 py-2.5">Progress</th>
              <th className="px-4 py-2.5 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {[
              { name: 'Northwind Storefront', scope: 'v2 Locked', deliv: '3 shared', pct: 75, status: 'Active' },
              { name: 'Kestrel Mobile Portal', scope: 'v1 Locked', deliv: '2 shared', pct: 48, status: 'Active' },
              { name: 'Harbor Brand Guidelines', scope: 'v1 Draft', deliv: '1 shared', pct: 25, status: 'In Review' },
              { name: 'Meridian Analytics UI', scope: 'v3 Locked', deliv: '4 shared', pct: 100, status: 'Completed' },
            ].map((p) => (
              <tr key={p.name} className="transition-colors hover:bg-[#F7F8FA]">
                <td data-label="Project" className="px-4 py-3 font-medium text-[#0F172A]">{p.name}</td>
                <td data-label="Scope" className="px-4 py-3">
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#0F172A]">
                    {p.scope.includes('Locked') && <Lock className="h-3 w-3 text-[#16A34A]" aria-hidden="true" />}
                    {p.scope}
                  </span>
                </td>
                <td data-label="Deliverables" className="px-4 py-3 text-[#64748B]">{p.deliv}</td>
                <td data-label="Progress" className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#E2E8F0]">
                      <div className="h-full rounded-full bg-[#2563EB]" style={{ width: `${p.pct}%` }} />
                    </div>
                    <span className="font-mono text-[11px] text-[#64748B]">{p.pct}%</span>
                  </div>
                </td>
                <td data-label="Status" className="px-4 py-3 text-right">
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    p.status === 'Completed' ? 'bg-[#F0FDF4] text-[#16A34A]' : 'bg-[#EFF6FF] text-[#2563EB]'
                  }`}>
                    {p.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (tab === 'scopes') {
    return (
      <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
        <div className="rounded-lg border border-[#16A34A]/30 bg-[#F0FDF4]/60 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[#0F172A]">Version 2 &mdash; Current Baseline</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#16A34A]/10 px-2 py-0.5 text-[11px] font-medium text-[#16A34A]">
              <Lock className="h-3 w-3" aria-hidden="true" /> Locked
            </span>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[#475569]">
            Homepage redesign, checkout flow update, responsive mobile templates, QA pass, and two structured revision rounds.
          </p>
          <div className="mt-4 flex items-center justify-between border-t border-[#16A34A]/15 pt-3 text-[12px]">
            <span className="text-[#64748B]">Agreed budget</span>
            <span className="font-mono font-semibold text-[#0F172A]">$14,500.00</span>
          </div>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[#0F172A]">Version 1 &mdash; Prior Baseline</span>
            <span className="rounded-full bg-[#E2E8F0] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
              Read-only
            </span>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[#64748B]">
            Initial storefront homepage and product listing templates. Preserved permanently for change history.
          </p>
          <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-[12px]">
            <span className="text-[#64748B]">Original budget</span>
            <span className="font-mono font-medium text-[#64748B]">$11,000.00</span>
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'tasks') {
    return (
      <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
        {[
          { heading: 'To do', items: [{ title: 'Finalize mobile header specs', due: 'Dec 26' }, { title: 'Prepare handoff checklist', due: 'Dec 29' }] },
          { heading: 'In progress', items: [{ title: 'Checkout validation states', due: 'Dec 23' }, { title: 'Client portal copy review', due: 'Dec 24' }] },
          { heading: 'Done', items: [{ title: 'Design tokens & typography', due: 'Dec 18' }, { title: 'Scope v2 baseline sign-off', due: 'Dec 19' }] },
        ].map((col) => (
          <div key={col.heading} className="rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-3">
            <div className="mb-2.5 flex items-center justify-between px-1">
              <span className="text-[12px] font-semibold text-[#0F172A]">{col.heading}</span>
              <span className="text-[11px] font-medium text-[#64748B]">{col.items.length}</span>
            </div>
            <div className="space-y-2">
              {col.items.map((item) => (
                <div key={item.title} className="rounded-md border border-[#E2E8F0] bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  <p className="text-[13px] font-medium text-[#0F172A]">{item.title}</p>
                  <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[#64748B]">
                    <Clock className="h-3 w-3" aria-hidden="true" /> Due {item.due}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (tab === 'billing') {
    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F7F8FA] text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
              <th className="px-4 py-2.5">Invoice</th>
              <th className="px-4 py-2.5">Project</th>
              <th className="px-4 py-2.5">Amount</th>
              <th className="px-4 py-2.5">Paid</th>
              <th className="px-4 py-2.5">Balance</th>
              <th className="px-4 py-2.5 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {[
              { id: 'INV-1042', project: 'Northwind Storefront', amount: '$14,500.00', paid: '$7,250.00', balance: '$7,250.00', status: 'SENT' },
              { id: 'INV-1041', project: 'Kestrel Mobile Portal', amount: '$14,000.00', paid: '$14,000.00', balance: '$0.00', status: 'PAID' },
              { id: 'INV-1040', project: 'Harbor Brand Guidelines', amount: '$8,200.00', paid: '$0.00', balance: '$8,200.00', status: 'DRAFT' },
            ].map((inv) => (
              <tr key={inv.id} className="hover:bg-[#F7F8FA]">
                <td data-label="Invoice" className="px-4 py-3 font-mono font-medium text-[#0F172A]">{inv.id}</td>
                <td data-label="Project" className="px-4 py-3 text-[#64748B]">{inv.project}</td>
                <td data-label="Amount" className="px-4 py-3 font-mono text-[#0F172A]">{inv.amount}</td>
                <td data-label="Paid" className="px-4 py-3 font-mono text-[#16A34A]">{inv.paid}</td>
                <td data-label="Balance" className="px-4 py-3 font-mono font-medium text-[#0F172A]">{inv.balance}</td>
                <td data-label="Status" className="px-4 py-3 text-right">
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    inv.status === 'PAID'
                      ? 'bg-[#F0FDF4] text-[#16A34A]'
                      : inv.status === 'SENT'
                      ? 'bg-[#FFFBEB] text-[#D97706]'
                      : 'bg-[#F1F5F9] text-[#475569]'
                  }`}>
                    {inv.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-3">
      {[
        { name: 'Alex Rivera', role: 'Project Lead', dept: 'Management', status: 'Checked in' },
        { name: 'Sam Kapoor', role: 'Full-Stack Dev', dept: 'Engineering', status: 'Checked in' },
        { name: 'Maya Diaz', role: 'Client Partner', dept: 'Sales', status: 'Daily report logged' },
      ].map((m) => (
        <div key={m.name} className="flex items-center gap-3 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-xs font-semibold text-[#2563EB]">
            {m.name.split(' ').map((n) => n[0]).join('')}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-[#0F172A]">{m.name}</p>
            <p className="truncate text-[11px] text-[#64748B]">{m.role} &middot; {m.dept}</p>
            <p className="mt-0.5 text-[11px] font-medium text-[#16A34A]">{m.status}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function WorkflowPreview({ stageId }: { stageId: string }) {
  if (stageId === 'onboarding') {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <span className="text-[13px] font-semibold text-[#0F172A]">Deal converted to project</span>
          <span className="rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-medium text-[#16A34A]">WON</span>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-4 text-[13px]">
          <p className="font-medium text-[#0F172A]">Kestrel Labs &mdash; Mobile Portal</p>
          <p className="mt-1 text-[#64748B]">Owner: Sam Kapoor &middot; Value: $28,000</p>
        </div>
        <div className="flex items-center gap-2 text-[12px] text-[#2563EB]">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Workspace project and unique client link provisioned automatically
        </div>
      </div>
    );
  }
  if (stageId === 'planning') {
    return (
      <div className="space-y-2.5">
        <div className="border-b border-[#E2E8F0] pb-3 text-[13px] font-semibold text-[#0F172A]">
          Sprint Task Checklist
        </div>
        {[
          { label: 'Audit existing checkout flow', done: true },
          { label: 'Wireframes for desktop & mobile', done: true },
          { label: 'Prototype interactive states', done: false },
          { label: 'Publish Deliverable v1 link', done: false },
        ].map((task) => (
          <div key={task.label} className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 py-2.5 text-[13px]">
            <span className={task.done ? 'text-[#64748B] line-through' : 'font-medium text-[#0F172A]'}>
              {task.label}
            </span>
            {task.done && <Check className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />}
          </div>
        ))}
      </div>
    );
  }
  if (stageId === 'scope') {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <span className="text-[13px] font-semibold text-[#0F172A]">Immutable Scope Baseline</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-medium text-[#16A34A]">
            <Lock className="h-3 w-3" aria-hidden="true" /> Locked v2
          </span>
        </div>
        <p className="rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-4 text-[13px] leading-relaxed text-[#475569]">
          &ldquo;Direct modifications to locked versions return HTTP 409 Conflict. Create a new version to record scope changes cleanly.&rdquo;
        </p>
        <div className="flex items-center justify-between text-[12px] text-[#64748B]">
          <span>Previous version: v1 ($11,000)</span>
          <span className="font-mono font-semibold text-[#0F172A]">Current: $14,500</span>
        </div>
      </div>
    );
  }
  if (stageId === 'execution') {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <span className="text-[13px] font-semibold text-[#0F172A]">Client Portal Review</span>
          <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-medium text-[#2563EB]">v2 shared</span>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-4">
          <p className="text-[13px] font-medium text-[#0F172A]">Deliverable v2 &mdash; Final UI Link</p>
          <p className="mt-1 text-[12px] text-[#64748B]">Decision recorded with timestamp &amp; optional reviewer name</p>
        </div>
        <div className="flex gap-2">
          <span className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#16A34A] py-2 text-[12px] font-medium text-white">
            <Check className="h-3.5 w-3.5" aria-hidden="true" /> Approve
          </span>
          <span className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white py-2 text-[12px] font-medium text-[#0F172A]">
            <Send className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" /> Request edits
          </span>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
        <span className="text-[13px] font-semibold text-[#0F172A]">Invoice Balance Summary</span>
        <span className="rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-medium text-[#16A34A]">Tracked</span>
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-3">
          <p className="text-[11px] text-[#64748B]">Total</p>
          <p className="mt-1 font-mono text-[14px] font-semibold text-[#0F172A]">$14,500</p>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-3">
          <p className="text-[11px] text-[#64748B]">Paid</p>
          <p className="mt-1 font-mono text-[14px] font-semibold text-[#16A34A]">$7,250</p>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-3">
          <p className="text-[11px] text-[#64748B]">Balance</p>
          <p className="mt-1 font-mono text-[14px] font-semibold text-[#2563EB]">$7,250</p>
        </div>
      </div>
      <p className="text-[12px] text-[#64748B]">
        Drafts stay hidden from the client portal until you mark them as sent.
      </p>
    </div>
  );
}

export default function LandingPage() {
  const prefersReduced = useReducedMotion();
  const [activeTab, setActiveTab] = useState<DemoTab>('overview');
  const [activeStage, setActiveStage] = useState<string>(WORKFLOW_STAGES[0].id);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          const id = visible[0].target.id.replace('wf-stage-', '');
          setActiveStage(id);
        }
      },
      { rootMargin: '-30% 0px -45% 0px', threshold: [0.2, 0.5, 0.8] }
    );

    WORKFLOW_STAGES.forEach((stage) => {
      const el = document.getElementById(`wf-stage-${stage.id}`);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const currentStageObj = WORKFLOW_STAGES.find((s) => s.id === activeStage) || WORKFLOW_STAGES[0];

  return (
    <div className="min-h-screen bg-white text-[#0F172A]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <PublicNavbar />

      <main>
        {/* Hero */}
        <section className={styles.hero}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto max-w-4xl text-center"
            >
              <Link
                href="/docs"
                className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 py-1 text-[12px] font-medium text-[#0F172A] transition-colors hover:border-[#CBD5E1]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
                Free during early access
                <ChevronRight className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
              </Link>

              <h1 className="mt-5 text-[clamp(28px,9.3vw,48px)] font-semibold leading-[1.06] tracking-[-0.035em] text-[#0F172A] sm:text-[58px] lg:text-[72px]">
                Run your agency.
                <br />
                <span className="text-blue-600">Without the chaos.</span>
              </h1>

              <p className="mx-auto mt-5 max-w-lg text-balance text-[16px] leading-[1.6] text-slate-600 sm:text-[18px]">
                Manage clients, projects, approvals and payments in one connected workspace.
              </p>

              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/login?mode=signup"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3 text-[15px] font-medium text-white shadow-[0_1px_2px_rgba(37,99,235,0.25)] transition-colors hover:bg-[#1D4ED8] sm:w-auto"
                >
                  Get started free
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#product"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-6 py-3 text-[15px] font-medium text-[#0F172A] transition-colors hover:bg-[#F7F8FA] sm:w-auto"
                >
                  Explore product
                </a>
              </div>
            </motion.div>

            {/* Interactive Product Showcase */}
            <motion.div
              id="product"
              initial={prefersReduced ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="mt-10 scroll-mt-24 sm:mt-12"
            >
              <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-[0_20px_60px_-16px_#1e40af40] ring-4 ring-white/60">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-6">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <Layers className="size-5 text-blue-600" /> Studio workspace
                  </span>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">Interactive demo</span>
                </div>
                <label className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-2 text-sm text-slate-600 lg:hidden">
                  View
                  <select className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-blue-700"
                    value={activeTab} onChange={(event) => setActiveTab(event.target.value as DemoTab)}>
                    {DEMO_TABS.map(tab => <option key={tab.id} value={tab.id}>{tab.label}</option>)}
                  </select>
                </label>
                <div role="group" aria-label="ScopeSync workspace views"
                  className="hidden gap-1 border-b border-slate-200 bg-white px-5 pt-1 lg:flex">
                  {DEMO_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setActiveTab(tab.id)}
                        className={`relative inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap px-3.5 py-2.5 text-[13px] font-medium transition-colors duration-150 ${
                          active ? 'text-[#0F172A]' : 'text-[#64748B] hover:text-[#0F172A]'
                        }`}
                      >
                        <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#2563EB]' : 'text-[#94A3B8]'}`} />
                        {tab.label}
                        {active && (
                          <motion.span
                            layoutId="demo-active-tab"
                            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                            className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2563EB]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Tab Content */}
                <div className={styles.preview}>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeTab}
                      initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? undefined : { opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                    >
                      <DemoTabContent tab={activeTab} />
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
              <p className="mt-3 text-center text-[12px] text-[#64748B]">
                Explore the workspace with sample data.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Problem & Solution */}
        <section className="border-y border-[#E2E8F0] bg-[#F7F8FA] py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2563EB]">
                Before and after
              </p>
              <h2 className="mt-3 text-[32px] font-semibold leading-tight tracking-tight sm:text-[44px]">
                From scattered messages to a clear project record.
              </h2>
            </Reveal>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {EXAMPLES.map(({ icon: Icon, before, after, detail }) => (
                <Reveal key={before} className="flex flex-col">
                  <div className="flex flex-1 items-center gap-3 rounded-2xl rounded-bl-sm border border-slate-200 bg-white p-4 text-slate-600">
                    <Icon className="size-5 shrink-0" />{before}
                  </div>
                  <ArrowRight className="my-2 ml-5 size-5 rotate-90 text-blue-500" aria-hidden="true" />
                  <div className="flex flex-1 flex-col justify-between gap-4 rounded-xl border border-blue-100 bg-blue-50 p-5">
                    <p className="font-medium">{after}</p>
                    <span className="flex items-center gap-2 text-sm text-blue-800"><CheckCircle2 className="size-4" />{detail}</span>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Asymmetric Feature Bento Grid */}
        <section className="bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2563EB]">
                  Core features
                </p>
                <h2 className="mt-3 text-[32px] font-semibold leading-[1.12] tracking-[-0.025em] text-[#0F172A] sm:text-[44px]">
                  Keep scope, approvals and billing together.
                </h2>
              </div>
              <Link
                href="/features"
                className="inline-flex items-center gap-1 text-[14px] font-medium text-[#2563EB] hover:text-[#1D4ED8]"
              >
                All features <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Reveal>

            <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-6">
              {/* Large Card: Scope Versioning */}
              <Reveal className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-linear-to-br from-blue-50 to-indigo-100 p-6 sm:p-8 lg:col-span-4">
                <div>
                  <h3 className="text-[19px] font-semibold tracking-tight text-[#0F172A]">
                    See what changed in the quote
                  </h3>
                  <p className="mt-1.5 max-w-lg text-[15px] leading-relaxed text-slate-600">
                    Lock the agreed scope and publish a new version when the work changes.
                  </p>
                </div>
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-semibold text-[#0F172A]">Scope v1</span>
                      <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#475569]">Archived</span>
                    </div>
                    <p className="mt-2 text-[12px] text-[#64748B]">Core marketing site &middot; 5 pages</p>
                    <p className="mt-3 font-mono text-xl font-medium text-[#64748B]">$11,000</p>
                  </div>
                  <div className="rounded-xl border border-[#16A34A]/30 bg-white p-4">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-semibold text-[#0F172A]">Scope v2</span>
                      <span className="inline-flex items-center gap-1 rounded bg-[#F0FDF4] px-1.5 py-0.5 text-[10px] font-medium text-[#16A34A]">
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" /> Locked
                      </span>
                    </div>
                    <p className="mt-2 text-[12px] text-[#64748B]">Added checkout &amp; mobile QA</p>
                    <p className="mt-3 font-mono text-xl font-semibold text-[#0F172A]">$14,500</p>
                  </div>
                </div>
              </Reveal>

              {/* Medium Card: Client Portal */}
              <Reveal delay={0.04} className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F7F8FA] p-6 transition-colors hover:border-[#CBD5E1] lg:col-span-2">
                <div>
                  <h3 className="text-[19px] font-semibold tracking-tight text-[#0F172A]">
                    Revocable client links
                  </h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
                    Share deliverables with zero client sign-up. Rotate links anytime to revoke access.
                  </p>
                </div>
                <div className="mt-6 rounded-xl border border-[#E2E8F0] bg-white p-3.5">
                  <div className="truncate font-mono text-[11px] text-[#64748B]">
                    /client/access/8a4c&bull;&bull;&bull;
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#E2E8F0] pt-2.5 text-[11px]">
                    <span className="font-medium text-[#16A34A]">Active link</span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#2563EB]">
                      <RefreshCw className="h-3 w-3" aria-hidden="true" /> Rotate
                    </span>
                  </div>
                </div>
              </Reveal>

              {/* Medium Card: Approval Audit Log */}
              <Reveal delay={0.06} className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F7F8FA] p-6 transition-colors hover:border-[#CBD5E1] lg:col-span-3">
                <div>
                  <h3 className="text-[19px] font-semibold tracking-tight text-[#0F172A]">
                    Timestamped approval audit log
                  </h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
                    Every approval and revision request is logged with deliverable version, reviewer, and feedback.
                  </p>
                </div>
                <div className="mt-6 space-y-2 rounded-xl border border-[#E2E8F0] bg-white p-4 text-[12px]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A]">
                      <FileCheck2 className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                      Deliverable v2 approved
                    </span>
                    <span className="text-[#64748B]">Dec 20</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-2">
                    <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                      <MessageSquare className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                      v1 revisions addressed
                    </span>
                    <span className="text-[#64748B]">Dec 18</span>
                  </div>
                </div>
              </Reveal>

              {/* Medium Card: Partial Payment Ledger */}
              <Reveal delay={0.08} className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F7F8FA] p-6 transition-colors hover:border-[#CBD5E1] lg:col-span-3">
                <div>
                  <h3 className="text-[19px] font-semibold tracking-tight text-[#0F172A]">
                    Invoices &amp; partial payment balances
                  </h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600">
                    Track remaining balances across multiple manual payments and keep drafts hidden until sent.
                  </p>
                </div>
                <div className="mt-6 rounded-xl border border-[#E2E8F0] bg-white p-4">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-mono font-medium text-[#0F172A]">INV-1042</span>
                    <span className="font-medium text-[#D97706]">SENT</span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                    <div className="h-full w-1/2 rounded-full bg-[#16A34A]" />
                  </div>
                  <div className="mt-2 flex justify-between text-[11px] text-[#64748B]">
                    <span>Paid: $7,250</span>
                    <span>Balance: $7,250</span>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Sticky Scroll-Driven Workflow Section */}
        <section className="border-y border-[#E2E8F0] bg-[#F7F8FA] py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2563EB]">
                How it flows
              </p>
              <h2 className="mt-3 text-[32px] font-semibold leading-[1.12] tracking-[-0.025em] text-[#0F172A] sm:text-[44px]">
                From first inquiry to final invoice.
              </h2>
            </Reveal>

            <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-2 lg:items-start">
              <div className="space-y-6">
                {WORKFLOW_STAGES.map((stage) => {
                  const isActive = activeStage === stage.id;
                  return (
                    <div
                      key={stage.id}
                      id={`wf-stage-${stage.id}`}
                      onClick={() => setActiveStage(stage.id)}
                      className={`cursor-pointer scroll-mt-28 rounded-xl border p-6 transition-all duration-200 ${
                        isActive
                          ? 'border-[#2563EB] bg-white shadow-[0_6px_24px_rgba(37,99,235,0.08)]'
                          : 'border-[#E2E8F0] bg-white/60 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-[#2563EB]">
                        <span className="font-mono">Step {stage.step}</span>
                      </div>
                      <h3 className="mt-2 text-[20px] font-semibold text-[#0F172A]">{stage.title}</h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{stage.description}</p>
                      <ul className="mt-4 space-y-2 text-[13px] text-[#334155]">
                        {stage.highlights.map((h) => (
                          <li key={h} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" aria-hidden="true" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>

              <div className="lg:sticky lg:top-24">
                <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_12px_32px_rgba(15,23,42,0.06)]">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F7F8FA] px-5 py-3">
                    <div className="flex items-center gap-2 text-[12px] font-medium text-[#0F172A]">
                      <Layers className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                      {currentStageObj.title}
                    </div>
                    <span className="font-mono text-[11px] text-[#64748B]">
                      {currentStageObj.step} / 05
                    </span>
                  </div>
                  <div className="min-h-[240px] p-6">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeStage}
                        initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                      >
                        <WorkflowPreview stageId={activeStage} />
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Target Audience */}
        <section className="bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <Reveal className="max-w-2xl">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2563EB]">
                Who it&rsquo;s for
              </p>
              <h2 className="mt-3 text-[32px] font-semibold leading-[1.12] tracking-[-0.025em] text-[#0F172A] sm:text-[44px]">
                Built for teams that work with clients.
              </h2>
            </Reveal>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
              {AUDIENCES.map(({ icon: Icon, title, description }, idx) => (
                <Reveal key={title} delay={idx * 0.04}
                  className={idx < 3 ? 'lg:col-span-2' : 'lg:col-span-3'}>
                  <div className="flex items-center gap-3">
                    <span className={['bg-blue-50 text-blue-700','bg-amber-50 text-amber-700','bg-violet-50 text-violet-700','bg-teal-50 text-teal-700','bg-rose-50 text-rose-700'][idx] + ' rounded-xl p-3'}>
                      <Icon className="size-6" aria-hidden="true" />
                    </span>
                    <h3 className="font-semibold">{title}</h3>
                  </div>
                  <p className="mt-3 mb-4 text-[15px] leading-relaxed text-slate-600">{description}</p>
                </Reveal>
              ))}
            </div>
            <aside className="mt-8 flex items-center gap-4 rounded-xl bg-slate-50 p-6">
              <ShieldCheck className="size-8 shrink-0 text-emerald-700" />
              <div>
                <h3 className="font-semibold">Separate workspaces for each agency</h3>
                <p className="mt-1 text-[15px] text-slate-600">Keep client records, projects and invoices within your agency&rsquo;s workspace.</p>
              </div>
            </aside>
          </div>
        </section>

        <section className="bg-[radial-gradient(ellipse_at_bottom,#183c80,#0b1630_75%)] px-5 py-20 text-center text-white sm:py-24">
          <div className="mx-auto max-w-4xl">
            <Reveal>
              <h2 className="text-[32px] font-semibold leading-tight tracking-tight sm:text-[48px]">
                Bring your next project into ScopeSync.
              </h2>
              <p className="mt-4 text-slate-200">Free during early access. No credit card required.</p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/login?mode=signup"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3 text-[15px] font-medium text-white shadow-[0_1px_2px_rgba(37,99,235,0.25)] transition-colors hover:bg-[#1D4ED8] sm:w-auto"
                >
                  Get started free
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/docs"
                  className="inline-flex w-full items-center justify-center rounded-lg border border-white/30 px-6 py-3 text-[15px] font-medium text-white transition-colors hover:bg-white/10 sm:w-auto"
                >
                  Read documentation
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
