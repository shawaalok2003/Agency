import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import HomeClient from './HomeClient';

export const metadata: Metadata = {
  title: 'ScopeSync — Agency CRM, Scope Management & Client Portal | Buildstead Studio',
  description:
    'Free agency CRM and scope management workspace by Buildstead Studio. Turn leads into signed proposals, lock project scopes, prevent scope creep, collect deliverable approvals, and share branded client portals.',
  alternates: {
    canonical: 'https://scopesync.buildsteadstudio.com/',
  },
  openGraph: {
    url: 'https://scopesync.buildsteadstudio.com/',
    title: 'ScopeSync — Agency CRM, Scope Management & Client Portal',
    description:
      'From project scope to client sign-off. Manage leads, locked scopes, deliverables, approvals, and invoices in one free workspace by Buildstead Studio.',
  },
};

export default async function HomePage() {
  const cookieStore = await cookies();
  const hasSession = Boolean(cookieStore.get('scopesync_token')?.value);
  return <HomeClient initialHasSession={hasSession} />;
}
