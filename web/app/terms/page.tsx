import React from 'react';
import type { Metadata } from 'next';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';

export const metadata: Metadata = {
  title: 'Terms of Service (Draft)',
  description: 'Draft terms of service for ScopeSync by Buildstead Studio — pending owner legal review.',
  alternates: { canonical: 'https://scopesync.buildsteadstudio.com/terms' },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#030712] text-slate-100">
      <PublicNavbar />

      <main className="mx-auto max-w-3xl px-4 pb-20 pt-16 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-white/10 bg-[#111827] px-4 py-3 text-xs leading-relaxed text-slate-300">
          <strong className="text-white">Early-Access Notice:</strong> These terms apply to ScopeSync&rsquo;s free-to-use early-access edition. Buildstead Studio recommends formal legal review before introducing paid commercial plans.
        </div>

        <h1 className="mt-8 text-3xl font-semibold tracking-tight text-white">Terms of Service</h1>
        <p className="mt-2 text-sm text-slate-400">
          Product: ScopeSync by Buildstead Studio &middot; Last updated: December 21, 2026
        </p>

        <div className="mt-8 space-y-8 text-sm leading-relaxed text-slate-300">
          <section>
            <h2 className="text-lg font-semibold text-white">1. Service Operator</h2>
            <p className="mt-2 text-slate-400">
              ScopeSync is provided by <strong className="text-slate-200">Buildstead Studio</strong>, an independent software studio based in Kolkata, West Bengal, India, operating globally (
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
              Support:{' '}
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
            <h2 className="text-lg font-semibold text-white">2. Free Early-Access Service</h2>
            <p className="mt-2 text-slate-400">
              ScopeSync is currently offered free of charge on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without guaranteed uptime or formal service-level commitments (SLAs). Buildstead Studio may update, modify, or discontinue features and will provide reasonable advance notice via email or in-app notice before introducing any paid pricing for existing workspaces.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white">3. Customer Accounts &amp; Responsibilities</h2>
            <p className="mt-2 text-slate-400">
              Workspace owners are responsible for safeguarding credentials, managing team member permissions, rotating client portal links when needed, maintaining their own copies of critical business records, and ensuring uploaded links or content comply with applicable law.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white">4. Billing &amp; Taxes Disclaimer</h2>
            <p className="mt-2 text-slate-400">
              Invoicing tools in ScopeSync are for record-keeping and workflow tracking only. ScopeSync does not provide tax, accounting, or legal advice, and does not currently process payments directly.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white">5. Limitation of Liability, Indemnification &amp; Governing Law</h2>
            <p className="mt-2 text-slate-400">
              To the maximum extent permitted by applicable law, Buildstead Studio is not liable for indirect, incidental, special, or consequential damages, or loss of data, revenue, or profits arising from use of the free service. Because ScopeSync is offered free of charge during early access, Buildstead Studio&rsquo;s total aggregate liability is capped at the fees actually paid by you to Buildstead Studio for ScopeSync in the preceding 12 months ($0 for free workspaces).
            </p>
            <p className="mt-3 text-slate-400">
              You agree to indemnify and hold Buildstead Studio harmless from third-party claims arising out of your misuse of ScopeSync, violation of these terms, or content/links you submit to your workspace or client portals.
            </p>
            <p className="mt-3 text-slate-400">
              These terms are governed by the laws of India, and any disputes shall be subject to the exclusive jurisdiction of the competent courts in Kolkata, West Bengal, India.
            </p>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
