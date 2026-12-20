import React from 'react';
import type { Metadata } from 'next';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';

export const metadata: Metadata = {
  title: 'Privacy Policy (Draft)',
  description: 'Draft privacy policy for ScopeSync by Buildstead Studio — pending owner legal review.',
  alternates: { canonical: 'https://scopesync.buildsteadstudio.com/privacy' },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#030712] text-slate-100">
      <PublicNavbar />

      <main className="mx-auto max-w-3xl px-4 pb-20 pt-16 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-white/10 bg-[#111827] px-4 py-3 text-xs leading-relaxed text-slate-300">
          <strong className="text-white">Early-Access Notice:</strong> This policy reflects ScopeSync&rsquo;s current free early-access setup. Buildstead Studio recommends formal legal review before introducing paid commercial plans.
        </div>

        <h1 className="mt-8 text-3xl font-semibold tracking-tight text-white">Privacy Policy</h1>
        <p className="mt-2 text-sm text-slate-400">
          Product: ScopeSync by Buildstead Studio &middot; Last updated: December 21, 2026
        </p>

        <div className="mt-8 space-y-8 text-sm leading-relaxed text-slate-300">
          <section>
            <h2 className="text-lg font-semibold text-white">1. Data Controller</h2>
            <p className="mt-2 text-slate-400">
              ScopeSync is operated by <strong className="text-slate-200">Buildstead Studio</strong>, an independent software studio based in Kolkata, West Bengal, India, serving users globally (
              <a
                href="https://buildsteadstudio.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#38BDF8] hover:underline"
              >
                buildsteadstudio.com
              </a>
              ).
            </p>
            <p className="mt-2 text-slate-400">
              Privacy &amp; data requests:{' '}
              <a href="mailto:buildsteadstudio@gmail.com" className="text-[#38BDF8] hover:underline">
                buildsteadstudio@gmail.com
              </a>{' '}
              &middot; WhatsApp:{' '}
              <a
                href="https://wa.me/916290529857"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#38BDF8] hover:underline"
              >
                +91 62905 29857
              </a>
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white">2. Information Stored by the Application</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-slate-400">
              <li>Account details: name, email address, bcrypt-hashed password (never plaintext), role, department, and workspace identifier.</li>
              <li>Workspace records: projects, scope versions, deliverable URLs, tasks, leads, contacts, invoices, payment logs, daily work reports, attendance timestamps, and team messages.</li>
              <li>Client approval logs: action (approve / request changes), optional comments, IP address, user-agent header, and timestamp.</li>
              <li>Session data: signed JWT stored in an HttpOnly cookie (and optional browser storage for API requests).</li>
            </ul>
            <p className="mt-3 text-slate-400">
              In line with Buildstead Studio&rsquo;s policy, contact information and workspace data are never sold, rented, or traded to third parties.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white">3. Service Providers (Sub-Processors)</h2>
            <p className="mt-2 text-slate-400">
              ScopeSync relies on the following infrastructure providers to operate the service:
            </p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-slate-400">
              <li><strong className="text-slate-200">Vercel</strong> &mdash; web application and serverless API hosting (global edge / default deployment regions).</li>
              <li><strong className="text-slate-200">Neon (PostgreSQL)</strong> &mdash; managed relational database storage (configured in AWS US East / <code className="text-xs text-slate-300">us-east-1</code>).</li>
              <li><strong className="text-slate-200">Resend</strong> (or configured SMTP provider) &mdash; transactional email delivery for OTP verification, password resets, and workflow notifications.</li>
              <li><strong className="text-slate-200">Google Identity Services</strong> &mdash; optional Google OAuth sign-in authentication when chosen by the user.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white">4. Retention &amp; Deletion</h2>
            <p className="mt-2 text-slate-400">
              Workspace records are retained for as long as your account remains active or as needed to provide the service. One-time verification and password reset codes expire automatically within 10&ndash;15 minutes.
            </p>
            <p className="mt-2 text-slate-400">
              You may request updates, export, or permanent deletion of your account and workspace data at any time by emailing{' '}
              <a href="mailto:buildsteadstudio@gmail.com" className="text-[#38BDF8] hover:underline">
                buildsteadstudio@gmail.com
              </a>
              . Verified deletion requests are processed within 30 days. Residual copies in automated provider database backups roll off according to the hosting provider&rsquo;s backup retention cycle.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white">5. Your Rights</h2>
            <p className="mt-2 text-slate-400">
              Depending on your jurisdiction, you may have rights to access, export, correct, or delete personal data. Submit inquiries to{' '}
              <a href="mailto:buildsteadstudio@gmail.com" className="text-[#38BDF8] hover:underline">
                buildsteadstudio@gmail.com
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
