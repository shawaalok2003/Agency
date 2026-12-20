'use client';

import React, { Suspense, useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { api } from '@/src/api/client';
import {
  ArrowLeft,
  ArrowLeftRight,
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
          setTimeout(() => router.push(isLogin ? '/' : '/onboarding'), 250);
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
      theme: 'filled_black',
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
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid work email address.');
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
    <div className="flex min-h-screen w-full flex-col bg-[#030712] text-slate-100">
      {googleClientId && (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onLoad={() => setGoogleScriptReady(true)}
        />
      )}

      <header className="flex h-16 items-center justify-between border-b border-white/[0.08] px-4 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-2.5 text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6366F1] text-white">
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight">
            Scope<span className="text-[#818CF8]">Sync</span>
          </span>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/[0.05] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to site
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111827] p-6 sm:p-8">
          <div className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {isLogin ? 'Sign in to ScopeSync' : 'Create your free workspace'}
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              {isLogin
                ? 'Access your agency projects, scopes, and client approvals.'
                : 'Free during early access. No credit card required.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-200"
            >
              {error}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mt-5 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>{successMessage}</span>
            </div>
          )}

          <div className="mt-6">
            {googleClientId ? (
              <div className="flex flex-col items-center">
                <div ref={googleButtonRef} className="flex min-h-[44px] w-full justify-center" />
                {googleLoading && (
                  <span className="mt-2 text-xs text-slate-400">Verifying Google account...</span>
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
                className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-white/15 bg-[#0B1120] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/[0.06]"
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
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                or with email
              </span>
              <div className="h-px flex-1 bg-white/10" />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {!isLogin && (
              <>
                <div>
                  <label htmlFor="auth-name" className="mb-1.5 block text-xs font-medium text-slate-300">
                    Full name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" aria-hidden="true" />
                    <input
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full rounded-lg border border-white/10 bg-[#0B1120] py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-[#6366F1] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-company" className="mb-1.5 block text-xs font-medium text-slate-300">
                    Agency or workspace name
                  </label>
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" aria-hidden="true" />
                    <input
                      id="auth-company"
                      type="text"
                      autoComplete="organization"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Northwind Studio"
                      className="w-full rounded-lg border border-white/10 bg-[#0B1120] py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-[#6366F1] focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-slate-300">
                Work email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" aria-hidden="true" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@agency.com"
                  className="w-full rounded-lg border border-white/10 bg-[#0B1120] py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-[#6366F1] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300">
                  Password
                </label>
                {isLogin && (
                  <Link href="/forgot-password" className="text-xs font-medium text-[#818CF8] hover:underline">
                    Forgot password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" aria-hidden="true" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  required
                  minLength={isLogin ? 1 : 8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isLogin ? 'Enter your password' : 'At least 8 characters'}
                  className="w-full rounded-lg border border-white/10 bg-[#0B1120] py-2.5 pl-9 pr-10 text-sm text-white placeholder-slate-500 focus:border-[#6366F1] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-2 rounded p-1 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#5558E6] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Please wait...' : isLogin ? 'Sign in' : 'Create Free Workspace'}
              {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </form>

          <div className="mt-6 border-t border-white/[0.08] pt-5 text-center text-sm text-slate-400">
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
                  className="font-medium text-[#818CF8] hover:underline"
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
                  className="font-medium text-[#818CF8] hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-white/[0.06] py-5 text-center text-xs text-slate-500">
        ScopeSync &mdash; A product of{' '}
        <a
          href="https://buildsteadstudio.com"
          target="_blank"
          rel="noopener noreferrer"
          className="text-slate-400 hover:text-white hover:underline"
        >
          Buildstead Studio
        </a>{' '}
        &middot;{' '}
        <Link href="/privacy" className="hover:text-white hover:underline">
          Privacy
        </Link>{' '}
        &middot;{' '}
        <Link href="/terms" className="hover:text-white hover:underline">
          Terms
        </Link>
      </footer>
    </div>
  );
}

export default function Login() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#030712] text-sm text-slate-400">
          Loading sign-in...
        </div>
      }
    >
      <AuthFormInner />
    </Suspense>
  );
}
