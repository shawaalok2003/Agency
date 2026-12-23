'use client';

import ScopeLoader from '@/app/components/ScopeLoader';
import ScopeMark from '@/app/components/ScopeMark';
import React, { Suspense, useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { api } from '@/src/api/client';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react';

function AuthFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialSignup = searchParams.get('mode') === 'signup';

  const [isLogin, setIsLogin] = useState(!initialSignup);
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleScriptReady, setGoogleScriptReady] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const googleButtonRef = useRef<HTMLDivElement>(null);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || '';

  const handleGoogleCredential = useCallback(
    async (response: { credential?: string }) => {
      if (!response?.credential) {
        setError('Google Sign-In did not return a valid credential.');
        return;
      }
      setError('');
      setSuccessMessage('');
      setGoogleLoading(true);
      try {
        const { data } = await api.post('/auth/google', { credential: response.credential });
        if (data.token) {
          localStorage.setItem('token', data.token);
          if (data.user) localStorage.setItem('user', JSON.stringify(data.user));
          setSuccessMessage('Signed in with Google. Redirecting...');
          const nextRoute = typeof data.isNewUser === 'boolean' ? (data.isNewUser ? '/onboarding' : '/') : (isLogin ? '/' : '/onboarding');
          setTimeout(() => router.push(nextRoute), 250);
        } else {
          setError('Google authentication failed. No access token received.');
        }
      } catch (err: unknown) {
        const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
        setError(msg || 'Google Sign-In failed. Please try again.');
      } finally {
        setGoogleLoading(false);
      }
    },
    [router, isLogin]
  );

  useEffect(() => {
    if (!googleClientId || !googleScriptReady || !googleButtonRef.current) return;
    const googleApi = (window as unknown as {
      google?: {
        accounts?: {
          id?: {
            initialize: (cfg: object) => void;
            renderButton: (el: HTMLElement, cfg: object) => void;
          };
        };
      };
    }).google;
    if (!googleApi?.accounts?.id) return;

    googleApi.accounts.id.initialize({
      client_id: googleClientId,
      callback: handleGoogleCredential,
      ux_mode: 'popup',
    });

    googleButtonRef.current.innerHTML = '';
    googleApi.accounts.id.renderButton(googleButtonRef.current, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: isLogin ? 'continue_with' : 'signup_with',
      shape: 'rectangular',
      width: Math.min(googleButtonRef.current.offsetWidth || 360, 400),
    });
  }, [googleClientId, googleScriptReady, handleGoogleCredential, isLogin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (isLogin && !password) {
      setError('Please enter your password.');
      return;
    }
    if (!isLogin && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const payload = isLogin
        ? { email: trimmedEmail, password }
        : {
            email: trimmedEmail,
            password,
            ...(name.trim() ? { name: name.trim() } : {}),
            ...(companyName.trim() ? { companyName: companyName.trim() } : {}),
          };

      const { data } = await api.post(endpoint, payload);
      if (data.token) {
        localStorage.setItem('token', data.token);
        if (data.user) localStorage.setItem('user', JSON.stringify(data.user));
        setSuccessMessage(
          isLogin ? 'Signed in. Redirecting to workspace...' : 'Workspace created. Starting setup...'
        );
        setTimeout(() => router.push(isLogin ? '/' : '/onboarding'), 250);
      } else {
        setError('Authentication failed. No access token received.');
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || (isLogin ? 'Invalid email or password.' : 'Could not create workspace. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F7F8FA] text-[#0F172A]">
      {googleClientId && (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onReady={() => setGoogleScriptReady(true)}
        />
      )}

      <header className="flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-2.5 text-[#0F172A]">
          <ScopeMark />
          <span className="text-[15px] font-semibold tracking-tight">ScopeSync</span>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-[13px] font-medium text-[#0F172A] hover:bg-[#F7F8FA]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to site
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-7 shadow-[0_6px_24px_rgba(15,23,42,0.05)] sm:p-8">
          <div className="text-center">
            <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A]">
              {isLogin ? 'Sign in to ScopeSync' : 'Create your workspace'}
            </h1>
            <p className="mt-2 text-[14px] text-[#64748B]">
              {isLogin
                ? 'Access your agency projects, scopes, and client approvals.'
                : 'Free during early access. No credit card required.'}
            </p>
          </div>

          {error && (
            <div role="alert" className="mt-5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#DC2626]">
              {error}
            </div>
          )}

          {successMessage && (
            <div role="status" className="mt-5 flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-[13px] text-[#16A34A]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          <div className="mt-6">
            {googleClientId ? (
              <div className="flex flex-col items-center">
                <div ref={googleButtonRef} className="flex min-h-[44px] w-full justify-center" />
                {googleLoading && (
                  <span className="mt-2 text-[12px] text-[#64748B]"><ScopeLoader variant="inline" label="Verifying Google account..." /></span>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setError(
                    'Google Sign-In is not configured on this environment yet. Use email and password, or set NEXT_PUBLIC_GOOGLE_CLIENT_ID and GOOGLE_CLIENT_ID.'
                  )
                }
                className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-[14px] font-medium text-[#0F172A] transition-colors hover:bg-[#F7F8FA]"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                </svg>
                {isLogin ? 'Continue with Google' : 'Sign up with Google'}
              </button>
            )}

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E2E8F0]" />
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">or with email</span>
              <div className="h-px flex-1 bg-[#E2E8F0]" />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {!isLogin && (
              <>
                <div>
                  <label htmlFor="auth-name" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">
                    Full name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" aria-hidden="true" />
                    <input
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white pl-9 pr-3 text-[14px] text-[#0F172A] placeholder-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-company" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">
                    Agency or workspace name
                  </label>
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" aria-hidden="true" />
                    <input
                      id="auth-company"
                      type="text"
                      autoComplete="organization"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Northwind Studio"
                      className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white pl-9 pr-3 text-[14px] text-[#0F172A] placeholder-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">
                Work email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" aria-hidden="true" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@agency.com"
                  className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white pl-9 pr-3 text-[14px] text-[#0F172A] placeholder-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-[13px] font-medium text-[#0F172A]">
                  Password
                </label>
                {isLogin && (
                  <Link href="/forgot-password" className="text-[12px] font-medium text-[#2563EB] hover:underline">
                    Forgot password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" aria-hidden="true" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  required
                  minLength={isLogin ? 1 : 8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isLogin ? 'Enter your password' : 'At least 8 characters'}
                  className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white pl-9 pr-10 text-[14px] text-[#0F172A] placeholder-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-2 rounded p-1 text-[#64748B] hover:text-[#0F172A]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 text-[14px] font-medium text-white shadow-[0_1px_2px_rgba(37,99,235,0.25)] transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <ScopeLoader variant="inline" label="Please wait..." /> : isLogin ? 'Sign in' : 'Get started'}
              {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </form>

          <div className="mt-6 border-t border-[#E2E8F0] pt-5 text-center text-[13px] text-[#64748B]">
            {isLogin ? (
              <>
                New to ScopeSync?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsLogin(false);
                    setError('');
                    setSuccessMessage('');
                  }}
                  className="font-medium text-[#2563EB] hover:underline"
                >
                  Create a free workspace
                </button>
              </>
            ) : (
              <>
                Already have a workspace?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsLogin(true);
                    setError('');
                    setSuccessMessage('');
                  }}
                  className="font-medium text-[#2563EB] hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white py-5 text-center text-[12px] text-[#64748B]">
        A product by{' '}
        <a href="https://buildsteadstudio.com" target="_blank" rel="noopener noreferrer" className="text-[#0F172A] hover:text-[#2563EB] hover:underline">
          Buildstead Studio
        </a>{' '}
        &middot; <Link href="/privacy" className="hover:text-[#0F172A] hover:underline">Privacy</Link>{' '}
        &middot; <Link href="/terms" className="hover:text-[#0F172A] hover:underline">Terms</Link>
      </footer>
    </div>
  );
}

export default function Login() {
  return (
    <Suspense fallback={<ScopeLoader label="Loading sign-in..." />}>
      <AuthFormInner />
    </Suspense>
  );
}
