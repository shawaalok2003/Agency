'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowLeftRight, CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react';
import { api } from '@/src/api/client';

function ForgotPasswordInner() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState<'request' | 'reset'>(searchParams.get('email') ? 'reset' : 'request');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim().toLowerCase() });
      setMessage(data.message || 'If an account exists, a reset code has been sent.');
      setStep('reset');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'Could not send reset code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        newPassword,
      });
      setMessage(data.message || 'Password updated. You can sign in now.');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#030712] text-slate-100">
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
          href="/login"
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/[0.05] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to sign in
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111827] p-6 sm:p-8">
          <h1 className="text-2xl font-semibold text-white">
            {step === 'request' ? 'Reset your password' : 'Enter recovery code'}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            {step === 'request'
              ? 'We will send a 6-digit recovery code to your account email.'
              : 'Enter the 6-digit code from your email and choose a new password.'}
          </p>

          {error && (
            <div role="alert" className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-200">
              {error}
            </div>
          )}

          {message && (
            <div role="status" className="mt-5 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
              <span>{message}</span>
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequest} className="mt-6 space-y-4">
              <div>
                <label htmlFor="reset-email" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Account email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" aria-hidden="true" />
                  <input
                    id="reset-email"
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
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#6366F1] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#5558E6] disabled:opacity-60"
              >
                {loading ? 'Sending...' : 'Send recovery code'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="mt-6 space-y-4">
              <div>
                <label htmlFor="reset-email-confirm" className="mb-1.5 block text-xs font-medium text-slate-300">
                  Account email
                </label>
                <input
                  id="reset-email-confirm"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-2.5 text-sm text-white focus:border-[#6366F1] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="reset-otp" className="mb-1.5 block text-xs font-medium text-slate-300">
                  6-digit recovery code
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" aria-hidden="true" />
                  <input
                    id="reset-otp"
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full rounded-lg border border-white/10 bg-[#0B1120] py-2.5 pl-9 pr-3 font-mono text-sm tracking-widest text-white placeholder-slate-500 focus:border-[#6366F1] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="reset-password" className="mb-1.5 block text-xs font-medium text-slate-300">
                  New password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" aria-hidden="true" />
                  <input
                    id="reset-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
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
                className="w-full rounded-lg bg-[#6366F1] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#5558E6] disabled:opacity-60"
              >
                {loading ? 'Updating...' : 'Update password'}
              </button>
              <button
                type="button"
                onClick={() => setStep('request')}
                className="w-full text-xs text-slate-400 hover:text-white"
              >
                Request a new code
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#030712] text-sm text-slate-400">
          Loading...
        </div>
      }
    >
      <ForgotPasswordInner />
    </Suspense>
  );
}
