import React from 'react';
import Link from 'next/link';
import { ArrowLeftRight } from 'lucide-react';

export default function PublicFooter() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#030712]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5 text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6366F1] text-white">
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-semibold tracking-tight">
                Scope<span className="text-[#818CF8]">Sync</span>
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">
              Agency CRM, scope versioning, deliverable approvals, and client portals in one workspace. A product of{' '}
              <a
                href="https://buildsteadstudio.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-200 underline decoration-white/30 underline-offset-4 hover:text-white"
              >
                Buildstead Studio
              </a>
              .
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Product</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li><Link href="/features" className="hover:text-white">Features</Link></li>
              <li><Link href="/workflow" className="hover:text-white">Workflow</Link></li>
              <li><Link href="/pricing" className="hover:text-white">Pricing</Link></li>
              <li><Link href="/docs" className="hover:text-white">Documentation</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Company &amp; Legal</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li><Link href="/login?mode=signup" className="hover:text-white">Create Workspace</Link></li>
              <li><Link href="/login" className="hover:text-white">Sign in</Link></li>
              <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
              <li><a href="mailto:buildsteadstudio@gmail.com" className="hover:text-white">buildsteadstudio@gmail.com</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/[0.06] pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} ScopeSync &mdash; A product of{' '}
            <a
              href="https://buildsteadstudio.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-400 hover:text-white"
            >
              Buildstead Studio
            </a>
            . All rights reserved.
          </p>
          <p>Early access &bull; Free for agencies and freelancers</p>
        </div>
      </div>
    </footer>
  );
}
