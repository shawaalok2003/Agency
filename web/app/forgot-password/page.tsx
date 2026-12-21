'use client';

import ScopeLoader from '@/app/components/ScopeLoader';
import ScopeMark from '@/app/components/ScopeMark';
import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react';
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
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] text-[#0F172A]">
      <header className="flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-2.5 text-[#0F172A]">
          <ScopeMark />
          <span className="text-[15px] font-semibold tracking-tight">ScopeSync</span>
        </Link>
        <Link href="/login" className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-[13px] font-medium text-[#0F172A] hover:bg-[#F7F8FA]">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to sign in
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-7 shadow-[0_6px_24px_rgba(15,23,42,0.05)] sm:p-8">
          <h1 className="text-[24px] font-semibold text-[#0F172A]">
            {step === 'request' ? 'Reset your password' : 'Enter recovery code'}
          </h1>
          <p className="mt-2 text-[14px] text-[#64748B]">
            {step === 'request'
              ? 'We will send a 6-digit recovery code to your account email.'
              : 'Enter the 6-digit code from your email and choose a new password.'}
          </p>

          {error && (
            <div role="alert" className="mt-5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#DC2626]">
              {error}
            </div>
          )}

          {message && (
            <div role="status" className="mt-5 flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-[13px] text-[#16A34A]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{message}</span>
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequest} className="mt-6 space-y-4">
              <div>
                <label htmlFor="reset-email" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">
                  Account email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" aria-hidden="true" />
                  <input
                    id="reset-email"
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
              <button type="submit" disabled={loading} className="h-10 w-full rounded-lg bg-[#2563EB] px-4 text-[14px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60">
                {loading ? <ScopeLoader variant="inline" label="Sending..." /> : 'Send recovery code'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="mt-6 space-y-4">
              <div>
                <label htmlFor="reset-email-confirm" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">
                  Account email
                </label>
                <input
                  id="reset-email-confirm"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-[14px] text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>
              <div>
                <label htmlFor="reset-otp" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">
                  6-digit recovery code
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" aria-hidden="true" />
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
                    className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white pl-9 pr-3 font-mono text-[14px] tracking-widest text-[#0F172A] placeholder-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="reset-password" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">
                  New password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" aria-hidden="true" />
                  <input
                    id="reset-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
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
              <button type="submit" disabled={loading} className="h-10 w-full rounded-lg bg-[#2563EB] px-4 text-[14px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60">
                {loading ? <ScopeLoader variant="inline" label="Updating..." /> : 'Update password'}
              </button>
              <button type="button" onClick={() => setStep('request')} className="w-full text-[12px] text-[#64748B] hover:text-[#0F172A]">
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
    <Suspense fallback={<ScopeLoader label="Loading account recovery..." />}>
      <ForgotPasswordInner />
    </Suspense>
  );
}
