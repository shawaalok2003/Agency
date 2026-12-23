import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, KeyRound, Lock, Mail, ShieldCheck, Users } from 'lucide-react';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';

export const metadata: Metadata = {
  title: 'Documentation',
  description:
    'Learn how to set up ScopeSync workspaces, manage locked scopes, share client portal links, track invoices, and configure Google OAuth and Resend emails.',
  alternates: { canonical: 'https://scopesync.buildsteadstudio.com/docs' },
  openGraph: {
    url: 'https://scopesync.buildsteadstudio.com/docs',
    title: 'Documentation & Setup Guide | ScopeSync',
    description: 'Learn how to set up ScopeSync workspaces, manage locked scopes, share client portal links, track invoices, and configure Google OAuth and Resend emails.',
  },
};

const DOC_SECTIONS = [
  {
    id: 'quickstart',
    icon: BookOpen,
    title: '1. Quickstart',
    body: [
      'Click Get started to create a workspace with email and password or Google Sign-In. Each signup automatically provisions an isolated workspace with Owner permissions.',
      'Use the guided onboarding checklist to add your first client, create a project, define an initial scope version, and preview the client portal link.',
    ],
  },
  {
    id: 'scopes',
    icon: Lock,
    title: '2. Scope versioning & approvals',
    body: [
      'Navigate to any project and create a scope version describing deliverables and pricing. Draft scope versions can be edited freely.',
      'When agreed with the client, lock the baseline version. Locked versions cannot be overwritten directly — any change requires publishing a new version so historical terms stay intact.',
    ],
  },
  {
    id: 'portal',
    icon: Users,
    title: '3. Client portal links',
    body: [
      'Every project includes a scoped access link under /client/access/[token]. Clients can review published deliverables, scope versions, and sent invoices without logging in.',
      'Internal draft invoices are never displayed to clients. If a link is shared accidentally, workspace admins can rotate it via POST /api/projects/:id/client-token/rotate to immediately revoke the previous link.',
    ],
  },
  {
    id: 'security',
    icon: ShieldCheck,
    title: '4. Roles & workspace isolation',
    body: [
      'ScopeSync verifies authentication and derives tenant context on the server for every protected request. Personal email domains (such as gmail.com) never share a workspace key.',
      'Passwords are hashed with bcrypt and never stored or returned in plaintext. Auth cookies use HttpOnly and SameSite=Lax (plus Secure in production).',
    ],
  },
  {
    id: 'google-oauth',
    icon: KeyRound,
    title: '5. Google OAuth setup (self-hosted / deployment)',
    body: [
      'Create a Web Application OAuth Client ID in Google Cloud Console under ScopeSync by Buildstead Studio (support & developer contact: buildsteadstudio@gmail.com) with authorized JavaScript origins https://scopesync.buildsteadstudio.com and http://localhost:3000.',
      'Set the same Client ID in GOOGLE_CLIENT_ID (server environment) and NEXT_PUBLIC_GOOGLE_CLIENT_ID (web environment).',
    ],
  },
  {
    id: 'resend',
    icon: Mail,
    title: '6. Resend email API setup',
    body: [
      'Create an API key in Resend and verify your sending domain (for example, mail.scopesync.buildsteadstudio.com or buildsteadstudio.com).',
      'Configure RESEND_API_KEY, RESEND_FROM, and RESEND_REPLY_TO (buildsteadstudio@gmail.com) on the server. When configured, Resend handles OTP verification, password recovery, and project update emails over HTTPS.',
    ],
  },
];

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-white text-[#0F172A]">
      <PublicNavbar />

      <main className="mx-auto max-w-4xl px-4 pb-20 pt-16 sm:px-6 lg:px-8">
        <div className="border-b border-[#E2E8F0] pb-8">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#2563EB]">Documentation</p>
          <h1 className="mt-2 text-[34px] font-semibold tracking-[-0.03em] text-[#0F172A] sm:text-[42px]">
            ScopeSync User &amp; Setup Guide
          </h1>
          <p className="mt-3 text-[16px] text-[#64748B]">
            Concise reference for everything currently implemented in ScopeSync by Buildstead Studio.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-5 py-4">
          <div>
            <p className="text-[14px] font-semibold text-[#0F172A]">Prefer watching a quick walkthrough?</p>
            <p className="text-[13px] text-[#475569]">Browse all 8 short video guides covering Agency, Client Portal, Sales, Proposals, Scope, Tasks, Delivery, and Team.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/guide"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-white px-4 text-[13px] font-medium text-[#0F172A] transition-colors hover:text-[#2563EB]"
            >
              Read full guide
            </Link>
            <Link
              href="/demos"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#1D4ED8]"
            >
              Watch video guides <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <nav aria-label="Documentation sections" className="mt-8 flex flex-wrap gap-2">
          {DOC_SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="rounded-md border border-[#E2E8F0] bg-[#F7F8FA] px-3 py-1.5 text-[12px] font-medium text-[#334155] hover:border-[#CBD5E1] hover:text-[#0F172A]"
            >
              {s.title}
            </a>
          ))}
        </nav>

        <div className="mt-10 space-y-5">
          {DOC_SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <section key={section.id} id={section.id} className="scroll-mt-24 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-6">
                <div className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                  <h2 className="text-[18px] font-semibold text-[#0F172A]">{section.title}</h2>
                </div>
                <div className="mt-3 space-y-3 text-[14px] leading-relaxed text-[#475569]">
                  {section.body.map((para) => (
                    <p key={para}>{para}</p>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:flex-row sm:items-center">
          <div>
            <h2 className="text-[16px] font-semibold text-[#0F172A]">Need help from Buildstead Studio?</h2>
            <p className="text-[14px] text-[#64748B]">
              Email{' '}
              <a href="mailto:buildsteadstudio@gmail.com" className="font-medium text-[#2563EB] hover:underline">
                buildsteadstudio@gmail.com
              </a>{' '}
              or message{' '}
              <a
                href="https://wa.me/916290529857"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#2563EB] hover:underline"
              >
                +91 62905 29857
              </a>
              .
            </p>
          </div>
          <Link
            href="/login?mode=signup"
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-[14px] font-medium text-white hover:bg-[#1D4ED8]"
          >
            Get started
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
