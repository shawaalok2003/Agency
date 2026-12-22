import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In',
  description: 'Sign in or create your free ScopeSync agency workspace by Buildstead Studio.',
  alternates: {
    canonical: 'https://scopesync.buildsteadstudio.com/login',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
