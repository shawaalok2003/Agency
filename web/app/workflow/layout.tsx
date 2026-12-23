import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Workflow',
  description:
    'See how agencies move from lead pipeline and locked scopes to client approvals, change requests, and invoicing in ScopeSync.',
  alternates: {
    canonical: 'https://scopesync.buildsteadstudio.com/workflow',
  },
  openGraph: {
    url: 'https://scopesync.buildsteadstudio.com/workflow',
    title: 'Workflow — Scope to Client Sign-Off | ScopeSync',
    description: 'See how agencies move from lead pipeline and locked scopes to client approvals, change requests, and invoicing in ScopeSync.',
  },
};

export default function WorkflowLayout({ children }: { children: React.ReactNode }) {
  return children;
}
