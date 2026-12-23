import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Clock,
  FileSignature,
  LayoutTemplate,
  Lock,
  PlayCircle,
  Receipt,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Webhook,
} from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';

export const metadata: Metadata = {
  title: 'Feature Guide — Everything in ScopeSync',
  description:
    'A complete plain-English text guide to every feature in ScopeSync: CRM pipeline, proposals and e-sign, locked scopes, tasks, Gantt, time and margin tracking, client portal, invoicing, team ops, reports, AI Studio, and integrations.',
  alternates: { canonical: 'https://scopesync.buildsteadstudio.com/guide' },
  openGraph: {
    url: 'https://scopesync.buildsteadstudio.com/guide',
    title: 'Feature Guide — Everything in ScopeSync',
    description: 'Plain-English step-by-step guide to CRM, proposals, locked scopes, tasks, client portals, invoicing, time tracking, reports, AI Studio, and integrations.',
  },
};

interface GuideSection {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  badge: string;
  title: string;
  summary: string;
  whatItDoes: string[];
  howToUse: string[];
  note?: string;
  videoLabel?: string;
}

const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'crm-pipeline',
    icon: Target,
    badge: 'CRM & Sales',
    title: 'CRM Pipeline, Deal Board & Follow-Ups',
    summary:
      'Track every incoming inquiry from first conversation to signed project without losing context in spreadsheets or chat threads.',
    whatItDoes: [
      'Organizes leads across five stages: New, Discussion, Proposal, Won, and Lost.',
      'Provides a drag-and-drop Deal Board showing stage counts and deal totals in your workspace currency.',
      'Stores a timestamped Activity Timeline on each lead (notes, calls, emails, stage changes, and creation events).',
      'Displays a Scheduled Follow-Ups reminder strip at the top of the Deal Board highlighting overdue and upcoming follow-ups.',
      'Converts won leads into active projects and client contact records inside a single atomic action.',
    ],
    howToUse: [
      'Open CRM & Clients → Pipeline (or Deal Board) from the left sidebar.',
      'Add a lead with contact name, company, email, priority, and estimated deal value.',
      'Drag any card between columns to update its stage — the stage change is recorded automatically in the lead history.',
      'Click a lead card to log a call, email, or note and set a next follow-up date.',
    ],
    videoLabel: 'ScopeSync Sales',
  },
  {
    id: 'proposals',
    icon: FileSignature,
    badge: 'CRM & Sales',
    title: 'Proposals & SOW E-Sign',
    summary:
      'Turn any CRM lead into a clean, shareable client proposal. When the client approves and signs, ScopeSync sets up the entire engagement automatically.',
    whatItDoes: [
      'Creates branded proposals with an executive summary, itemized deliverables, exclusions, total fee, and deposit percentage.',
      'Generates a unique public signing link (/proposal/[token]) that clients can open without creating an account.',
      'On client acceptance and signature, atomically creates the active project, a locked Scope v1 baseline, a signed approval record, and a deposit draft invoice.',
      'Marks the linked CRM lead as Won and fires configured outbound webhooks (for example, Slack).',
    ],
    howToUse: [
      'Open CRM & Clients → Proposals and click New proposal.',
      'Optionally import details directly from an existing CRM lead.',
      'Add deliverable lines (format "Title: cost") and exclusions, set your deposit %, and save.',
      'Click Send to email the link, or Copy link to share it directly with your client.',
    ],
    videoLabel: 'ScopeSync Proposals',
  },
  {
    id: 'projects-templates',
    icon: LayoutTemplate,
    badge: 'Delivery',
    title: 'Projects & Reusable Templates',
    summary:
      'Run every client engagement inside a dedicated workspace with overview metrics, tasks, boards, deliverables, scopes, time logs, and invoices.',
    whatItDoes: [
      'Centralizes each client project at /projects/[id] with task progress, contract scope value, collected revenue, and pending balance.',
      'Saves reusable Project Templates with a default summary, starter tasks, and default fee.',
      'Includes quick-fill starter blueprints (Website Redesign, SaaS MVP Build, Monthly Growth Retainer).',
      'Spins up a brand-new project complete with pre-populated tasks and Scope v1 deliverables from any template in one click.',
    ],
    howToUse: [
      'Open Overview → Templates to save your repeatable agency engagements.',
      'Click any quick-fill blueprint or fill in your own name, summary, default fee, and tasks (one per line).',
      'Click Create project on a saved template card, enter the project name and optional client email, and start delivering immediately.',
    ],
  },
  {
    id: 'scopes',
    icon: Lock,
    badge: 'Core Wedge',
    title: 'Versioned Scopes & Change Requests',
    summary:
      'Prevent silent scope creep by locking agreed baselines, keeping full version history, and routing every extra request through client approval.',
    whatItDoes: [
      'Records structured Scope v2 baselines with itemized deliverables, exclusions, assumptions, milestones, due dates, and costs.',
      'Captures client e-sign approvals linked to the exact scope version, approver name, email, and timestamp.',
      'Locks approved versions as read-only so historical commitments cannot be quietly edited.',
      'Tracks Change Requests with added cost and schedule impact (+days). Approved change requests record their decision and can append to billing.',
    ],
    howToUse: [
      'Open any project and switch to the Scope of Work tab.',
      'Add deliverables, exclusions, and assumptions, then share the client portal link for e-signature.',
      'When a client asks for extra work outside the locked baseline, submit a Change Request instead of editing old scope items.',
    ],
    videoLabel: 'ScopeSync Scope',
  },
  {
    id: 'tasks-boards',
    icon: Briefcase,
    badge: 'Delivery',
    title: 'Tasks, Kanban Board, Gantt Timeline & Recurrence',
    summary:
      'Coordinate delivery with subtasks, drag-and-drop Kanban columns, timeline bars, recurring task rules, dependencies, and comment threads.',
    whatItDoes: [
      'Tracks tasks across To Do, In Progress, and Done with assignees, priorities, subtasks, and due dates.',
      'Provides a drag-and-drop Kanban Board and a visual Gantt Timeline inside each project (Board & Gantt tab).',
      'Supports recurring tasks (Daily, Weekly, Monthly) — marking a recurring task Done automatically spawns the next scheduled copy.',
      'Supports task-level comment threads so team discussion stays attached to the work item.',
      'Supports task dependencies so downstream work waits on prerequisite tasks in the same project.',
    ],
    howToUse: [
      'Open a project and use the Tasks tab to create tasks and subtasks.',
      'Switch to Board & Gantt to drag cards across columns, set recurrence frequency, open Comments, or view due dates on the timeline.',
    ],
    videoLabel: 'ScopeSync Tasks',
  },
  {
    id: 'deliverables',
    icon: ShieldCheck,
    badge: 'Delivery',
    title: 'Deliverables, Reviews & Approval Audit Log',
    summary:
      'Publish versioned work to your client, gather structured sign-off or revision requests, and keep a verifiable audit trail.',
    whatItDoes: [
      'Tracks numbered deliverable versions with notes, file metadata, and optional direct uploads (PNG, JPG, WebP, GIF, PDF, MP4, ZIP up to 50 MB).',
      'Lets clients approve a deliverable or request changes directly from the Client Portal.',
      'Logs every approval decision with action type, comments, performer, timestamp, and IP metadata in the Client Approvals view.',
    ],
    howToUse: [
      'Inside a project, open the Deliverables tab to attach a file URL or upload directly (when S3 / Cloudflare R2 is configured).',
      'Share the Client Portal link so the client can review and approve or request revisions.',
      'Monitor all sign-offs across every project from CRM & Clients → Approvals.',
    ],
    note: 'Direct browser file uploads require optional S3 or Cloudflare R2 environment variables on the server. External links work out of the box with zero extra setup.',
    videoLabel: 'ScopeSync Delivery',
  },
  {
    id: 'client-portal',
    icon: Users,
    badge: 'Client Experience',
    title: 'Branded Client Portal & Security Controls',
    summary:
      'Give every client a clean, focused portal showing only their own project — never internal notes, private drafts, or other agencies.',
    whatItDoes: [
      'Applies your workspace display name, logo, and brand accent color configured in Workspace Settings.',
      'Shows project progress, locked scopes, change requests, published deliverables, and sent invoices — draft invoices are never exposed.',
      'Supports custom link expiration dates, one-click link revocation/rotation, and optional email OTP verification for sensitive projects.',
      'Prevents search engine indexing of private portal and proposal URLs via robots.txt.',
    ],
    howToUse: [
      'Customize branding under System → Settings.',
      'Open any project, configure expiry or OTP requirement inside Scope & Portal controls, and copy the portal link (/client/access/[token]).',
      'Rotate the link anytime to immediately revoke an old URL.',
    ],
    videoLabel: 'ScopeSync Client',
  },
  {
    id: 'time-margin',
    icon: Clock,
    badge: 'Profitability',
    title: 'Time Tracking & Live Margin Control',
    summary:
      'Compare real team hours and labor cost against each project’s fixed scope fee before budgets slip.',
    whatItDoes: [
      'Provides a live start/stop timer and manual time logging per project with hourly rates and billable flags.',
      'Calculates Budget Used vs. Remaining, billable hours, labor cost, and status (Healthy, At Risk, Over Budget).',
      'Feeds logged hours directly into Reports & Profitability and CSV time exports.',
    ],
    howToUse: [
      'Open any project and click the Time & Margin tab.',
      'Enter what you are working on plus an hourly rate, then click Start for a live timer or enter hours/minutes and click Log.',
    ],
  },
  {
    id: 'finance',
    icon: Receipt,
    badge: 'Finance',
    title: 'Invoices, Multi-Currency, GST Fields & Recurring Billing',
    summary:
      'Issue numbered invoices in your agency’s currency, track partial payments accurately, and automate recurring schedules without payment gateway fees.',
    whatItDoes: [
      'Supports workspace currency selection (USD, EUR, GBP, INR, CAD, AUD), custom tax label/rate, and sequential invoice numbering (INV-2026-001).',
      'Tracks Draft, Sent, Paid, and Overdue statuses with partial payment recording and accurate remaining balances.',
      'Sends client invoice emails over HTTPS via Resend (when configured) with direct links back to the Client Portal.',
      'Supports optional GSTIN and UPI ID settings so agencies in India can generate zero-fee UPI deep links (upi://pay?...).',
      'Schedules recurring invoices (Weekly, Monthly, Quarterly) with one-click Run Due Now draft generation.',
    ],
    howToUse: [
      'Set currency, tax label/rate, invoice prefix, and optional GSTIN/UPI ID under System → Settings.',
      'Create invoices inside Finance → Invoices or from a project’s Invoices tab.',
      'Configure repeatable retainers under Settings → Recurring Invoices.',
    ],
    note: 'ScopeSync does not process online card/gateway checkouts directly — record bank transfers, UPI, or external payment references cleanly with full balance tracking.',
  },
  {
    id: 'team-ops',
    icon: Users,
    badge: 'Team',
    title: 'Team Management, Workload, Leaves & Permissions',
    summary:
      'Organize departments, balance open task load, review leave requests, and keep access clearly separated by role.',
    whatItDoes: [
      'Manages team members across Sales, Development, Design, Operations, and Leadership departments.',
      'Tracks live Workload & Capacity (open tasks, overdue tasks, logged hours, available/busy/overloaded status, and active approved leaves).',
      'Lets team members submit leave requests and lets workspace admins approve or reject them.',
      'Displays an authoritative Role Permissions Matrix showing exactly what Owner/Admin, Sales, Developer/Designer, and Operations roles can access.',
      'Includes Attendance check-ins, Daily Reports feed, and internal Team Chat.',
    ],
    howToUse: [
      'Add or manage staff under Team → Members.',
      'Open Team → Workload & Leave to check capacity, approve leave requests, and review role permissions.',
    ],
    videoLabel: 'ScopeSync Team',
  },
  {
    id: 'reports',
    icon: BarChart3,
    badge: 'Analytics',
    title: 'Monthly Performance, Profitability & Productivity Reports',
    summary:
      'Understand which projects make money, how your sales pipeline converts, and how team hours translate into completed work.',
    whatItDoes: [
      'Summarizes active projects, collected revenue, labor cost logged, lead win rate, and task completion percentage.',
      'Charts the last 6 months of collected revenue vs. labor cost.',
      'Lists per-project margin (scope budget minus logged labor cost) and margin percentage.',
      'Shows member productivity (hours logged and tasks completed) with one-click CSV exports.',
    ],
    howToUse: [
      'Open Finance → Reports from the left sidebar to inspect live calculations directly from your workspace database.',
      'Use Invoices CSV and Time CSV buttons to move figures into Excel, Google Sheets, or accounting tools.',
    ],
  },
  {
    id: 'ai-studio',
    icon: Sparkles,
    badge: 'AI Copilot',
    title: 'AI Copilot Studio (6 Built-In Tools)',
    summary:
      'Draft proposals, structure scopes, summarize client calls, pick the right assignee, spot delay risk, and write weekly updates in seconds.',
    whatItDoes: [
      'Proposal Generator: creates title, summary, itemized deliverables, exclusions, and deposit % — with one-click Save as Draft Proposal.',
      'Scope Generator: turns a short brief into deliverables, milestones, exclusions, and assumptions.',
      'Meeting Summary: extracts summary, key decisions, action items, and risks from pasted meeting notes.',
      'Task Assignee Suggestions: scores actual workspace members by department fit, open task load, and approved leave status.',
      'Delay Predictions: flags Low, Medium, or High risk across active projects from live overdue tasks, blocked dependencies, and budget burn.',
      'Client Progress Update Draft: writes a ready-to-send weekly email using real completed tasks, upcoming work, and pending change requests.',
    ],
    howToUse: [
      'Open Overview → AI Studio and switch between any of the 6 tool tabs.',
      'The built-in Smart Engine works immediately with zero API keys. Set GEMINI_API_KEY or OPENAI_API_KEY on the server to switch to Gemini 2.0 Flash or GPT-4o mini.',
    ],
    note: 'AI endpoints are rate-limited to 20 requests/minute per user for safety and cost control.',
  },
  {
    id: 'integrations',
    icon: Webhook,
    badge: 'Integrations & Security',
    title: 'Exports, Webhooks, Slack, WhatsApp, GitHub & Calendar',
    summary:
      'Connect ScopeSync to the tools your agency already uses without vendor lock-in.',
    whatItDoes: [
      'CSV / Accounting Exports for invoices, projects, and time logs with formula-injection protection.',
      'Outbound HMAC-SHA256 webhooks (X-ScopeSync-Signature) and Slack incoming webhook formatting with a Test button and SSRF protections.',
      'One-click .ics calendar exports per project and across the entire workspace for Google Calendar, Apple Calendar, and Outlook.',
      'WhatsApp quick-notify click-to-chat links (wa.me), plus optional admin-only WhatsApp Cloud API delivery.',
      'GitHub repository linking inside each project (Board & Gantt → GitHub Activity) to inspect recent commits and open pull requests.',
    ],
    howToUse: [
      'Open System → Settings to download CSVs, download your workspace .ics calendar, manage webhooks, or check integration readiness badges.',
      'Link a repository inside any project’s Board & Gantt → GitHub Activity tab.',
    ],
    note: 'Two-way Google Calendar OAuth sync, private GitHub repos, and automated WhatsApp Cloud API delivery activate only when their optional server credentials are configured.',
  },
];

export default function GuidePage() {
  return (
    <div className="min-h-screen bg-white text-[#0F172A]">
      <PublicNavbar />

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-14 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="border-b border-[#E2E8F0] pb-10">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2563EB]">
            Complete Product Guide
          </p>
          <h1 className="mt-2 max-w-3xl text-[34px] font-semibold tracking-[-0.03em] text-[#0F172A] sm:text-[44px] sm:leading-[1.1]">
            Every feature in ScopeSync, explained in plain English.
          </h1>
          <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-[#64748B]">
            Read through each module below to understand exactly what is implemented today, how agencies use it step by step, and which capabilities work out of the box versus with optional API keys.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/login?mode=signup"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#2563EB] px-5 text-[14px] font-medium text-white shadow-xs transition-colors hover:bg-[#1D4ED8]"
            >
              Create free workspace <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/demos"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-4 text-[14px] font-medium text-[#0F172A] transition-colors hover:bg-[#EFF6FF] hover:text-[#2563EB]"
            >
              <PlayCircle className="h-4 w-4 text-[#2563EB]" /> Watch video walkthroughs
            </Link>
          </div>
        </header>

        {/* Body Layout */}
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Sticky TOC */}
          <aside className="lg:col-span-3">
            <div className="lg:sticky lg:top-24 rounded-2xl border border-[#E2E8F0] bg-[#F7F8FA] p-4">
              <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                On this page
              </p>
              <nav aria-label="Feature guide sections" className="mt-3 space-y-0.5">
                {GUIDE_SECTIONS.map((s) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    className="block rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-[#475569] transition-colors hover:bg-white hover:text-[#2563EB]"
                  >
                    {s.title.split(',')[0].split(' (')[0]}
                  </a>
                ))}
              </nav>
            </div>
          </aside>

          {/* Guide Sections */}
          <div className="space-y-10 lg:col-span-9">
            {GUIDE_SECTIONS.map((section) => {
              const Icon = section.icon;
              return (
                <article
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2 rounded-full bg-[#EFF6FF] px-3 py-1 text-[11px] font-semibold text-[#2563EB]">
                      <Icon className="h-3.5 w-3.5" />
                      {section.badge}
                    </div>
                    {section.videoLabel && (
                      <Link
                        href="/demos"
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[#2563EB] hover:underline"
                      >
                        <PlayCircle className="h-3.5 w-3.5" /> Watch {section.videoLabel}
                      </Link>
                    )}
                  </div>

                  <h2 className="mt-4 text-[22px] font-semibold tracking-tight text-[#0F172A]">
                    {section.title}
                  </h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">
                    {section.summary}
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-4">
                      <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#0F172A]">
                        What it does
                      </h3>
                      <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-[#334155]">
                        {section.whatItDoes.map((item, idx) => (
                          <li key={idx} className="flex gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                      <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#0F172A]">
                        How to use it
                      </h3>
                      <ol className="mt-3 space-y-2 text-[13px] leading-relaxed text-[#334155]">
                        {section.howToUse.map((step, idx) => (
                          <li key={idx} className="flex gap-2.5">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] font-mono text-[10px] font-semibold text-[#2563EB]">
                              {idx + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  {section.note && (
                    <div className="mt-5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-[12px] leading-relaxed text-[#475569]">
                      <strong className="text-[#0F172A]">Good to know:</strong> {section.note}
                    </div>
                  )}
                </article>
              );
            })}

            {/* Security Summary Footer Card */}
            <section className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-6 sm:p-8">
              <h2 className="text-[20px] font-semibold text-[#0F172A]">
                Built with workspace isolation &amp; practical security
              </h2>
              <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[#334155]">
                Every authenticated request verifies the user session and derives tenant context on the server so unrelated workspaces never mix data. Passwords are hashed with bcrypt, session cookies use HttpOnly and SameSite=Lax (Secure in production), OTP codes are HMAC-hashed, CSV exports neutralize formula injection, outbound webhooks check against SSRF targets, and both frontend and API enforce security response headers.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/docs"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-white px-4 text-[13px] font-medium text-[#0F172A] hover:text-[#2563EB]"
                >
                  Technical setup docs
                </Link>
                <Link
                  href="/login?mode=signup"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
                >
                  Start using ScopeSync free <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
