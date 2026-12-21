'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, FileCheck2, Lock, Receipt, Target, Users } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';

const SECTIONS = [
  {
    id: 'pipeline',
    label: 'Pipeline',
    step: '01',
    icon: Target,
    title: 'Capture and qualify leads',
    summary: 'Keep incoming inquiries, deal values, priorities, and assigned owners organized inside your workspace pipeline.',
    bullets: [
      'Track leads across New, Discussion, Proposal, Won, and Lost stages',
      'Assign opportunities to team members within your workspace',
      'Convert won leads into active projects in a single transaction',
    ],
  },
  {
    id: 'scope',
    label: 'Scope',
    step: '02',
    icon: Lock,
    title: 'Establish a locked scope baseline',
    summary: 'Document deliverables and pricing as versioned records. Once locked, a scope version becomes read-only so historical terms cannot be silently edited.',
    bullets: [
      'Auto-incremented scope versions per project',
      'Server-enforced immutability on locked scope versions',
      'Clean audit trail when scope expands via a new version',
    ],
  },
  {
    id: 'deliverables',
    label: 'Deliverables',
    step: '03',
    icon: FileCheck2,
    title: 'Coordinate tasks and publish deliverables',
    summary: 'Break work into tasks and subtasks, then share versioned deliverable links (Figma, staging builds, or cloud docs) ready for client review.',
    bullets: [
      'Task tracking with status, assignee, due date, and subtasks',
      'Versioned deliverable records with notes',
      'Email notifications via Resend when configured',
    ],
  },
  {
    id: 'portal',
    label: 'Client Portal',
    step: '04',
    icon: Users,
    title: 'Collect approvals without friction',
    summary: 'Clients open a unique scoped project link to review shared deliverables, inspect scope versions, and submit approvals or revision requests.',
    bullets: [
      'No client login or password required',
      'Timestamped approval and revision history logged per version',
      'Workspace admins can rotate links anytime to revoke previous access',
    ],
  },
  {
    id: 'invoices',
    label: 'Invoices',
    step: '05',
    icon: Receipt,
    title: 'Track invoices and payments transparently',
    summary: 'Issue project invoices, hide drafts from clients until sent, share optional external payment links, and record partial or full payments.',
    bullets: [
      'Only sent, overdue, or paid invoices appear in the client portal',
      'Server-calculated balances across partial payments',
      'Idempotent transaction reference checks to avoid double counting',
    ],
  },
];

export default function WorkflowPage() {
  const [activeId, setActiveId] = useState(SECTIONS[0].id);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) setActiveId(visible[0].target.id);
      },
      { rootMargin: '-25% 0px -50% 0px', threshold: [0.15, 0.4, 0.65] }
    );
    SECTIONS.forEach((sec) => {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#0F172A]">
      <PublicNavbar />

      <main className="mx-auto max-w-5xl px-4 pb-20 pt-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2563EB]">Solutions &amp; Workflow</p>
          <h1 className="mt-3 text-[36px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#0F172A] sm:text-[52px]">
            One workflow from lead to sign-off.
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-[#64748B]">
            Follow how ScopeSync keeps sales, delivery teams, and clients aligned without switching between disconnected spreadsheets and email threads.
          </p>
        </div>

        <nav
          aria-label="Workflow sections"
          className="sticky top-20 z-30 mx-auto mt-10 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-[#E2E8F0] bg-white/95 p-1.5 shadow-[0_2px_8px_rgba(15,23,42,0.05)] backdrop-blur-md"
        >
          {SECTIONS.map((sec) => {
            const isActive = activeId === sec.id;
            return (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                onClick={() => setActiveId(sec.id)}
                aria-current={isActive ? 'true' : undefined}
                className={`whitespace-nowrap rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#64748B] hover:bg-[#F7F8FA] hover:text-[#0F172A]'
                }`}
              >
                {sec.label}
              </a>
            );
          })}
        </nav>

        <div className="mt-12 space-y-6">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <section
                key={sec.id}
                id={sec.id}
                className="scroll-mt-36 rounded-2xl border border-[#E2E8F0] bg-[#F7F8FA] p-6 sm:p-10"
              >
                <div className="flex items-center gap-3 text-[12px] font-semibold uppercase tracking-wider text-[#2563EB]">
                  <span className="rounded border border-[#DBEAFE] bg-[#EFF6FF] px-2 py-0.5 font-mono">
                    Step {sec.step}
                  </span>
                  <span>{sec.label}</span>
                </div>

                <div className="mt-5 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                  <div className="max-w-2xl">
                    <h2 className="text-[24px] font-semibold tracking-tight text-[#0F172A]">{sec.title}</h2>
                    <p className="mt-3 text-[15px] leading-relaxed text-[#64748B]">{sec.summary}</p>
                    <ul className="mt-5 space-y-2.5 text-[14px] text-[#334155]">
                      {sec.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#2563EB]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        <section className="mt-16 rounded-2xl border border-[#E2E8F0] bg-[#F7F8FA] p-8 text-center sm:p-12">
          <h2 className="text-[28px] font-semibold text-[#0F172A] sm:text-[36px]">
            Put this workflow to work in your agency.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[15px] text-[#64748B]">
            Free during early access. No credit card required.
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
              href="/docs"
              className="inline-flex w-full items-center justify-center rounded-lg border border-[#E2E8F0] bg-white px-6 py-3 text-[14px] font-medium text-[#0F172A] hover:bg-[#F7F8FA] sm:w-auto"
            >
              View documentation
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
