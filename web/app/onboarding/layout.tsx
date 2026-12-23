import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Workspace Setup',
  description: 'Configure your ScopeSync agency workspace.',
  robots: { index: false, follow: false },
};

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
