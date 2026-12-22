import React from 'react';
import ScopeMark from './ScopeMark';
import Link from 'next/link';


export default function PublicFooter() {
  return (
    <footer className="border-t border-[#E2E8F0] bg-[#F7F8FA]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5 text-[#0F172A]">
              <ScopeMark />
              <span className="text-[18px] font-semibold tracking-tight">ScopeSync</span>
            </Link>
            <p className="max-w-sm text-[14px] leading-relaxed text-[#64748B]">
              Agency operations, client management, versioned scopes, deliverable approvals, and client portals in one workspace.
            </p>
            <p className="text-[13px] text-[#64748B]">
              A product by{' '}
              <a
                href="https://buildsteadstudio.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#0F172A] underline decoration-[#CBD5E1] underline-offset-4 transition-colors hover:text-[#2563EB]"
              >
                Buildstead Studio
              </a>
              .
            </p>
          </div>

          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#0F172A]">
              Product
            </h3>
            <ul className="mt-4 space-y-2.5 text-[14px] text-[#64748B]">
              <li><Link href="/#product" className="transition-colors hover:text-[#0F172A]">Interactive Demo</Link></li>
              <li><Link href="/demos" className="transition-colors hover:text-[#0F172A]">Video Guides</Link></li>
              <li><Link href="/guide" className="transition-colors hover:text-[#0F172A]">Feature Guide</Link></li>
              <li><Link href="/features" className="transition-colors hover:text-[#0F172A]">Features</Link></li>
              <li><Link href="/workflow" className="transition-colors hover:text-[#0F172A]">Solutions &amp; Workflow</Link></li>
              <li><Link href="/pricing" className="transition-colors hover:text-[#0F172A]">Pricing</Link></li>
              <li><Link href="/docs" className="transition-colors hover:text-[#0F172A]">Documentation</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#0F172A]">
              Company &amp; Legal
            </h3>
            <ul className="mt-4 space-y-2.5 text-[14px] text-[#64748B]">
              <li><Link href="/login?mode=signup" className="transition-colors hover:text-[#0F172A]">Get started</Link></li>
              <li><Link href="/login" className="transition-colors hover:text-[#0F172A]">Sign in</Link></li>
              <li><Link href="/privacy" className="transition-colors hover:text-[#0F172A]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="transition-colors hover:text-[#0F172A]">Terms of Service</Link></li>
              <li>
                <a
                  href="mailto:buildsteadstudio@gmail.com"
                  className="transition-colors hover:text-[#0F172A]"
                >
                  buildsteadstudio@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-[#E2E8F0] pt-6 text-[13px] text-[#64748B] sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} ScopeSync. A product by{' '}
            <a
              href="https://buildsteadstudio.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0F172A] hover:text-[#2563EB] hover:underline"
            >
              Buildstead Studio
            </a>
            .
          </p>
          <p>Kolkata, India &middot; Built for agencies worldwide</p>
        </div>
      </div>
    </footer>
  );
}
