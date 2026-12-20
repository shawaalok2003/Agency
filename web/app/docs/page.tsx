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
};

const DOC_SECTIONS = [
  {
    id: 'quickstart',
    icon: BookOpen,
    title: '1. Quickstart',
    body: [
      'Click Create Free Workspace to sign up with email and password or Google Sign-In. Each signup automatically provisions an isolated workspace with Owner permissions.',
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
      'Configure RESEND_API_KEY, RESEND_FROM, and RESEND_REPLY_TO (e.g. buildsteadstudio@gmail.com) on the server. When configured, Resend handles OTP verification, password recovery, and project update emails over HTTPS.',
    ],
  },
];

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-[#030712] text-slate-100">
      <PublicNavbar />

      <main className="mx-auto max-w-4xl px-4 pb-20 pt-16 sm:px-6 lg:px-8">
        <div className="border-b border-white/[0.08] pb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">Documentation</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            ScopeSync User &amp; Setup Guide
          </h1>
          <p className="mt-3 text-base text-slate-400">
            Concise reference for everything currently implemented in ScopeSync by Buildstead Studio.
          </p>
        </div>

        <nav aria-label="Documentation sections" className="mt-8 flex flex-wrap gap-2">
          {DOC_SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="rounded-md border border-white/10 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white"
            >
              {s.title}
            </a>
          ))}
        </nav>

        <div className="mt-10 space-y-6">
          {DOC_SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-24 rounded-xl border border-white/[0.08] bg-[#111827] p-6"
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 text-[#818CF8]" aria-hidden="true" />
                  <h2 className="text-lg font-semibold text-white">{section.title}</h2>
                </div>
                <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-400">
                  {section.body.map((para) => (
                    <p key={para}>{para}</p>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#111827] p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-white">Need help from Buildstead Studio?</h2>
            <p className="text-sm text-slate-400">
              Email{' '}
              <a href="mailto:buildsteadstudio@gmail.com" className="text-[#38BDF8] hover:underline">
                buildsteadstudio@gmail.com
              </a>{' '}
              or message{' '}
              <a
                href="https://wa.me/916290529857"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#38BDF8] hover:underline"
              >
                +91 62905 29857
              </a>
              .
            </p>
          </div>
          <Link
            href="/login?mode=signup"
            className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#5558E6]"
          >
            Create Free Workspace
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
