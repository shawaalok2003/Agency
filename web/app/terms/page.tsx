import React from 'react';
import type { Metadata } from 'next';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Terms of service for ScopeSync by Buildstead Studio.',
  alternates: { canonical: 'https://scopesync.buildsteadstudio.com/terms' },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white text-[#0F172A]">
      <PublicNavbar />

      <main className="mx-auto max-w-3xl px-4 pb-20 pt-16 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-4 py-3 text-[13px] leading-relaxed text-[#475569]">
          <strong className="text-[#0F172A]">Early-Access Notice:</strong> These terms apply to ScopeSync&rsquo;s free-to-use early-access edition. Buildstead Studio recommends formal legal review before introducing paid commercial plans.
        </div>

        <h1 className="mt-8 text-[34px] font-semibold tracking-[-0.03em] text-[#0F172A]">Terms of Service</h1>
        <p className="mt-2 text-[14px] text-[#64748B]">
          Product: ScopeSync by Buildstead Studio &middot; Last updated: December 21, 2026
        </p>

        <div className="mt-8 space-y-8 text-[15px] leading-relaxed text-[#334155]">
          <section>
            <h2 className="text-[18px] font-semibold text-[#0F172A]">1. Service Operator</h2>
            <p className="mt-2 text-[#475569]">
              ScopeSync is provided by <strong className="text-[#0F172A]">Buildstead Studio</strong>, an independent software studio based in Kolkata, West Bengal, India, operating globally (
              <a href="https://buildsteadstudio.com" target="_blank" rel="noopener noreferrer" className="text-[#2563EB] hover:underline">
                buildsteadstudio.com
              </a>
              ). Support:{' '}
              <a href="mailto:buildsteadstudio@gmail.com" className="text-[#2563EB] hover:underline">
                buildsteadstudio@gmail.com
              </a>{' '}
              &middot; WhatsApp:{' '}
              <a href="https://wa.me/916290529857" target="_blank" rel="noopener noreferrer" className="text-[#2563EB] hover:underline">
                +91 62905 29857
              </a>
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-semibold text-[#0F172A]">2. Free Early-Access Service</h2>
            <p className="mt-2 text-[#475569]">
              ScopeSync is currently offered free of charge on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without guaranteed uptime or formal service-level commitments. Buildstead Studio will provide reasonable advance notice before introducing any paid pricing for existing workspaces.
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-semibold text-[#0F172A]">3. Customer Accounts &amp; Responsibilities</h2>
            <p className="mt-2 text-[#475569]">
              Workspace owners are responsible for safeguarding credentials, managing team member permissions, rotating client portal links when needed, maintaining their own copies of critical business records, and ensuring uploaded links comply with applicable law.
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-semibold text-[#0F172A]">4. Billing &amp; Taxes Disclaimer</h2>
            <p className="mt-2 text-[#475569]">
              Invoicing tools in ScopeSync are for record-keeping and workflow tracking only. ScopeSync does not provide tax, accounting, or legal advice, and does not currently process payments directly. Electronic proposal and scope sign-offs record workflow intent between agencies and their clients; Buildstead Studio is not a party to those agreements and does not guarantee their legal enforceability in any specific jurisdiction.
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-semibold text-[#0F172A]">5. Limitation of Liability, Indemnification &amp; Governing Law</h2>
            <p className="mt-2 text-[#475569]">
              To the maximum extent permitted by applicable law, Buildstead Studio is not liable for indirect, incidental, special, or consequential damages arising from use of the free service. Total aggregate liability is capped at the fees actually paid by you for ScopeSync in the preceding 12 months ($0 for free workspaces).
            </p>
            <p className="mt-3 text-[#475569]">
              You agree to indemnify and hold Buildstead Studio harmless from third-party claims arising out of your misuse of ScopeSync, violation of these terms, or content/links you submit. These terms are governed by the laws of India, with exclusive jurisdiction of the courts in Kolkata, West Bengal, India.
            </p>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
