import React from 'react';
import type { Metadata } from 'next';
import PublicNavbar from '../components/PublicNavbar';
import PublicFooter from '../components/PublicFooter';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy policy for ScopeSync by Buildstead Studio.',
  alternates: { canonical: 'https://scopesync.buildsteadstudio.com/privacy' },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white text-[#0F172A]">
      <PublicNavbar />

      <main className="mx-auto max-w-3xl px-4 pb-20 pt-16 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-4 py-3 text-[13px] leading-relaxed text-[#475569]">
          <strong className="text-[#0F172A]">Early-Access Notice:</strong> This policy reflects ScopeSync&rsquo;s current free early-access setup. Buildstead Studio recommends formal legal review before introducing paid commercial plans.
        </div>

        <h1 className="mt-8 text-[34px] font-semibold tracking-[-0.03em] text-[#0F172A]">Privacy Policy</h1>
        <p className="mt-2 text-[14px] text-[#64748B]">
          Product: ScopeSync by Buildstead Studio &middot; Last updated: December 21, 2026
        </p>

        <div className="mt-8 space-y-8 text-[15px] leading-relaxed text-[#334155]">
          <section>
            <h2 className="text-[18px] font-semibold text-[#0F172A]">1. Data Controller</h2>
            <p className="mt-2 text-[#475569]">
              ScopeSync is operated by <strong className="text-[#0F172A]">Buildstead Studio</strong>, an independent software studio based in Kolkata, West Bengal, India, serving users globally (
              <a href="https://buildsteadstudio.com" target="_blank" rel="noopener noreferrer" className="text-[#2563EB] hover:underline">
                buildsteadstudio.com
              </a>
              ).
            </p>
            <p className="mt-2 text-[#475569]">
              Privacy &amp; data requests:{' '}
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
            <h2 className="text-[18px] font-semibold text-[#0F172A]">2. Information Stored by the Application</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[#475569]">
              <li>Account details: name, email address, bcrypt-hashed password (never plaintext), role, department, and workspace identifier.</li>
              <li>Workspace records: projects, scope versions, deliverable URLs, tasks, leads, contacts, invoices, payment logs, daily work reports, attendance timestamps, and team messages.</li>
              <li>Client approval logs: action (approve / request changes), optional comments, IP address, user-agent header, and timestamp.</li>
              <li>Session data: signed JWT stored in an HttpOnly cookie, plus browser <code className="rounded bg-[#F1F5F9] px-1 py-0.5 text-[12px]">localStorage</code> (<code className="rounded bg-[#F1F5F9] px-1 py-0.5 text-[12px]">token</code> / user profile) and <code className="rounded bg-[#F1F5F9] px-1 py-0.5 text-[12px]">sessionStorage</code> (temporary client-portal OTP unlock token).</li>
            </ul>
            <p className="mt-3 text-[#475569]">
              Contact information and workspace data are never sold, rented, or traded to third parties.
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-semibold text-[#0F172A]">3. Service Providers (Sub-Processors)</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[#475569]">
              <li><strong className="text-[#0F172A]">Vercel</strong> &mdash; web application and serverless API hosting.</li>
              <li><strong className="text-[#0F172A]">Neon (PostgreSQL)</strong> &mdash; managed relational database storage (AWS <code className="rounded bg-[#F1F5F9] px-1 py-0.5 text-[12px]">us-east-1</code>).</li>
              <li><strong className="text-[#0F172A]">Resend</strong> (or configured SMTP provider) &mdash; transactional email delivery.</li>
              <li><strong className="text-[#0F172A]">Google Identity Services</strong> &mdash; optional Google OAuth sign-in authentication.</li>
              <li><strong className="text-[#0F172A]">AWS S3 / Cloudflare R2</strong> (when configured) &mdash; optional direct deliverable file storage.</li>
              <li><strong className="text-[#0F172A]">Google Gemini / OpenAI</strong> (when configured) &mdash; optional LLM processing for AI Studio prompts, briefs, and meeting notes.</li>
              <li><strong className="text-[#0F172A]">Meta WhatsApp Cloud API</strong> (when configured) &mdash; optional automated WhatsApp notifications triggered by workspace admins.</li>
              <li><strong className="text-[#0F172A]">YouTube (<code className="rounded bg-[#F1F5F9] px-1 py-0.5 text-[12px]">youtube-nocookie.com</code>)</strong> &mdash; privacy-enhanced video walkthrough embeds on <code className="rounded bg-[#F1F5F9] px-1 py-0.5 text-[12px]">/demos</code>, loaded only when clicked.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-[18px] font-semibold text-[#0F172A]">4. Retention &amp; Deletion</h2>
            <p className="mt-2 text-[#475569]">
              Workspace records are retained while your account remains active. One-time verification and password reset codes expire within 10&ndash;15 minutes. Verified deletion requests sent to{' '}
              <a href="mailto:buildsteadstudio@gmail.com" className="text-[#2563EB] hover:underline">
                buildsteadstudio@gmail.com
              </a>{' '}
              are processed within 30 days. Residual copies in automated provider backups roll off according to host retention schedules.
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-semibold text-[#0F172A]">5. Your Rights</h2>
            <p className="mt-2 text-[#475569]">
              Depending on your jurisdiction, you may have rights to access, export, correct, or delete personal data. Submit inquiries to{' '}
              <a href="mailto:buildsteadstudio@gmail.com" className="text-[#2563EB] hover:underline">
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
