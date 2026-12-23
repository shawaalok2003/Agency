'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { api } from '@/src/api/client';
import { formatMoney, formatFileSize } from '@/src/utils/currency';
import { safeHref } from '@/src/utils/safeUrl';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  GitPullRequestDraft,
  KeyRound,
  Lock,
  MessageSquare,
  PenLine,
  Receipt,
  Send,
  ShieldCheck,
} from 'lucide-react';

interface Branding {
  displayName: string;
  logoUrl: string | null;
  brandColor: string;
  currency: string;
  taxLabel: string;
  taxRate: number;
}

interface Approval {
  id: string;
  action: string;
  comments?: string | null;
  performedBy: string;
  createdAt: string;
}

interface Deliverable {
  id: string;
  version: number;
  fileUrl: string;
  mimeType?: string | null;
  fileSize?: number | null;
  notes?: string | null;
  createdAt: string;
  approvals: Approval[];
}

interface ScopeItem {
  id: string;
  kind: string;
  title: string;
  description?: string | null;
  milestone?: string | null;
  cost: string | number;
}

interface ScopeApproval {
  id: string;
  version: number;
  approverName: string;
  signatureText: string;
  approvedAt: string;
}

interface Scope {
  id: string;
  version: number;
  content: string;
  price: string | number;
  isLocked: boolean;
  createdAt: string;
  items?: ScopeItem[];
  approvals?: ScopeApproval[];
}

interface ChangeRequest {
  id: string;
  title: string;
  description: string;
  costImpact: string | number;
  scheduleImpactDays: number;
  status: string;
  requestedBy: string;
  approverName?: string | null;
  decidedAt?: string | null;
  createdAt: string;
}

interface Invoice {
  id: string;
  invoiceNumber?: string | null;
  currency?: string | null;
  amount: string | number;
  status: string;
  dueDate?: string | null;
  stripePaymentLink?: string | null;
  payments?: Array<{ amount: string | number; createdAt: string }>;
}

interface PortalPayload {
  requiresOtp?: boolean;
  projectName?: string;
  maskedEmail?: string | null;
  branding?: Branding;
  id?: string;
  name?: string;
  status?: string;
  scopes?: Scope[];
  changeRequests?: ChangeRequest[];
  deliverables?: Deliverable[];
  invoices?: Invoice[];
}

const isImageUrl = (url: string, mime?: string | null) =>
  Boolean(mime?.startsWith('image/')) || /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(url);

const isPdfUrl = (url: string, mime?: string | null) =>
  mime === 'application/pdf' || /\.pdf(\?.*)?$/i.test(url);

export default function ClientPortal({ token, embedded = false }: { token: string; embedded?: boolean }) {
  const Content = embedded ? 'section' : 'main';
  const [data, setData] = useState<PortalPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // OTP Gate State
  const [otpToken, setOtpToken] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpMaskedEmail, setOtpMaskedEmail] = useState<string | null>(null);

  // Deliverable Approval State
  const [feedback, setFeedback] = useState('');
  const [approverName, setApproverName] = useState('');

  // Scope E-Sign State
  const [signEmail, setSignEmail] = useState('');
  const [signText, setSignText] = useState('');

  const fetchProjectData = useCallback(async (overrideOtpToken?: string) => {
    try {
      const savedOtp = overrideOtpToken ?? (typeof window !== 'undefined' ? sessionStorage.getItem(`portal_otp_${token}`) || '' : '');
      const res = await api.get(`/client/access/${token}`, {
        headers: savedOtp ? { 'x-client-otp-token': savedOtp } : undefined,
      });
      setData(res.data);
      if (res.data?.requiresOtp) {
        if (typeof window !== 'undefined') sessionStorage.removeItem(`portal_otp_${token}`);
        setOtpToken('');
        setOtpSent(false);
        setOtpCode('');
        setNotice('');
      } else if (savedOtp) {
        setOtpToken(savedOtp);
      }
      setError('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'This client portal link is invalid, expired, or has been revoked.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (data?.invoices && window.location.hash.startsWith('#invoice-')) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: 'center' });
    }
  }, [data]);

  useEffect(() => {
    fetchProjectData();
  }, [fetchProjectData]);

  const branding: Branding = data?.branding || {
    displayName: 'ScopeSync',
    logoUrl: null,
    brandColor: '#2563EB',
    currency: 'USD',
    taxLabel: 'Tax',
    taxRate: 0,
  };
  const brandColor = branding.brandColor || '#2563EB';
  const currency = branding.currency || 'USD';

  const handleRequestOtp = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post(`/client/access/${token}/request-otp`, {});
      setOtpSent(true);
      setOtpMaskedEmail(res.data.maskedEmail || null);
      setNotice('A 6-digit verification code has been emailed to you.');
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not send OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post(`/client/access/${token}/verify-otp`, { otp: otpCode.trim() });
      const sess = res.data.otpSessionToken;
      sessionStorage.setItem(`portal_otp_${token}`, sess);
      setOtpToken(sess);
      setNotice('');
      await fetchProjectData(sess);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Invalid code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeliverableAction = async (deliverableId: string, action: 'APPROVE' | 'REQUEST_CHANGES', comments = '') => {
    setSubmitting(true);
    setNotice('');
    setError('');
    try {
      await api.post(
        `/client/deliverables/${deliverableId}/approve`,
        {
          action,
          comments: comments.trim() || undefined,
          approverName: approverName.trim() || undefined,
        },
        { headers: { 'x-client-token': token, ...(otpToken ? { 'x-client-otp-token': otpToken } : {}) } }
      );
      setFeedback('');
      setNotice(action === 'APPROVE' ? 'Deliverable approval recorded.' : 'Revision feedback submitted.');
      await fetchProjectData(otpToken);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Action failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignScope = async (scopeId: string) => {
    if (!approverName.trim() || !signText.trim()) {
      setError('Enter your name and type your full name as your e-signature.');
      return;
    }
    setSubmitting(true);
    setNotice('');
    setError('');
    try {
      await api.post(
        `/client/scopes/${scopeId}/sign`,
        {
          approverName: approverName.trim(),
          approverEmail: signEmail.trim() || undefined,
          signatureText: signText.trim(),
        },
        { headers: { 'x-client-token': token, ...(otpToken ? { 'x-client-otp-token': otpToken } : {}) } }
      );
      setSignText('');
      setNotice('Scope electronically signed and locked as the project baseline.');
      await fetchProjectData(otpToken);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not sign scope.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCrDecision = async (crId: string, decision: 'APPROVE' | 'REJECT') => {
    const reviewer = approverName.trim() || 'Client';
    setSubmitting(true);
    setNotice('');
    setError('');
    try {
      await api.post(
        `/client/change-requests/${crId}/decide`,
        { decision, approverName: reviewer, signatureText: signText.trim() || reviewer },
        { headers: { 'x-client-token': token, ...(otpToken ? { 'x-client-otp-token': otpToken } : {}) } }
      );
      setNotice(
        decision === 'APPROVE'
          ? 'Change request approved. Any additional cost has been logged for billing.'
          : 'Change request declined.'
      );
      await fetchProjectData(otpToken);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not submit decision.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen in-data-[embedded=true]:min-h-64 items-center justify-center bg-[#F7F8FA] text-sm text-[#64748B]">
        Loading client portal...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-screen in-data-[embedded=true]:min-h-64 items-center justify-center bg-[#F7F8FA] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
          <AlertCircle className="mx-auto h-8 w-8 text-[#DC2626]" />
          <h1 className="mt-4 text-[18px] font-semibold text-[#0F172A]">Portal unavailable</h1>
          <p className="mt-2 text-[14px] text-[#64748B]">{error}</p>
        </div>
      </div>
    );
  }

  // Email OTP Gate Screen
  if (data?.requiresOtp) {
    return (
      <div className="flex min-h-screen in-data-[embedded=true]:min-h-64 flex-col items-center justify-center bg-[#F7F8FA] px-4">
        <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-7 shadow-sm">
          <div className="flex items-center gap-3">
            {branding.logoUrl ? (
              <img src={branding.logoUrl} alt={branding.displayName} className="h-9 w-9 rounded-lg border border-[#E2E8F0] object-contain" />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: brandColor }}>
                {branding.displayName.charAt(0).toUpperCase()}
              </span>
            )}
            <div>
              <p className="text-[14px] font-semibold text-[#0F172A]">{branding.displayName}</p>
              <p className="text-[12px] text-[#64748B]">{data.projectName}</p>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 text-[15px] font-semibold text-[#0F172A]">
            <ShieldCheck className="h-4 w-4" style={{ color: brandColor }} />
            Verify your identity to continue
          </div>
          <p className="mt-1.5 text-[13px] text-[#64748B]">
            This project portal is protected with email OTP verification
            {data.maskedEmail || otpMaskedEmail ? ` (${otpMaskedEmail || data.maskedEmail})` : ''}.
          </p>

          {error && <div role="alert" className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#DC2626]">{error}</div>}
          {notice && <div role="status" className="mt-4 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-[12px] text-[#16A34A]">{notice}</div>}

          {!otpSent ? (
            <button
              type="button"
              disabled={submitting}
              onClick={handleRequestOtp}
              className="mt-5 h-10 w-full rounded-lg text-[13px] font-medium text-white disabled:opacity-60"
              style={{ backgroundColor: brandColor }}
            >
              {submitting ? 'Sending code...' : 'Send 6-digit verification code'}
            </button>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-5 space-y-3">
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
                <input
                  required
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="h-10 w-full rounded-lg border border-[#E2E8F0] pl-9 pr-3 font-mono text-[14px] tracking-widest"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="h-10 w-full rounded-lg text-[13px] font-medium text-white disabled:opacity-60"
                style={{ backgroundColor: brandColor }}
              >
                {submitting ? 'Verifying...' : 'Unlock client portal'}
              </button>
              <button type="button" onClick={handleRequestOtp} className="w-full text-[12px] text-[#64748B] hover:text-[#0F172A]">
                Resend code
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const latestDeliverable = data?.deliverables?.[0] || null;
  const scopes = data?.scopes || [];
  const changeRequests = data?.changeRequests || [];
  const invoices = data?.invoices || [];
  const deliverables = data?.deliverables || [];

  return (
    <div className="min-h-screen in-data-[embedded=true]:min-h-64 bg-[#F7F8FA] text-[#0F172A]">
      {/* Branded Header */}
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {safeHref(branding.logoUrl) ? (
              <img src={safeHref(branding.logoUrl)} alt={branding.displayName} className="h-8 w-8 shrink-0 rounded-lg border border-[#E2E8F0] bg-white object-contain" />
            ) : (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold text-white" style={{ backgroundColor: brandColor }}>
                {branding.displayName.charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold text-[#0F172A]">{data?.name}</div>
              <div className="truncate text-[11px] text-[#64748B]">{branding.displayName} &middot; Client Portal</div>
            </div>
          </div>
          <span className="rounded-full border border-[#E2E8F0] bg-[#F7F8FA] px-3 py-1 text-[11px] font-medium text-[#0F172A]">
            {data?.status || 'ACTIVE'}
          </span>
        </div>
      </header>

      <Content className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {notice && (
          <div role="status" className="mb-6 flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[13px] text-[#16A34A]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" className="mb-6 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#DC2626]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Main Column */}
          <div className="space-y-8 lg:col-span-2">
            {/* Deliverables with Inline Image/PDF Previews */}
            <section>
              <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A]">Deliverables</h1>
              <p className="mt-1 text-[14px] text-[#64748B]">Preview shared assets, inspect versions, and record your approval.</p>

              <div className="mt-5 space-y-4">
                {deliverables.length > 0 ? deliverables.map((del) => {
                  const latestApp = del.approvals?.[0];
                  const showImg = isImageUrl(del.fileUrl, del.mimeType);
                  const showPdf = isPdfUrl(del.fileUrl, del.mimeType);
                  const badge = latestApp?.action === 'APPROVE'
                    ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]'
                    : latestApp?.action === 'REQUEST_CHANGES'
                    ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#D97706]'
                    : 'border-[#DBEAFE] bg-[#EFF6FF] text-[#2563EB]';

                  return (
                    <article key={del.id} className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                      {showImg && safeHref(del.fileUrl) && (
                        <div className="border-b border-[#E2E8F0] bg-[#F7F8FA] p-2">
                          <img src={safeHref(del.fileUrl)} alt={`Deliverable v${del.version}`} referrerPolicy="no-referrer" className="mx-auto max-h-80 rounded-lg object-contain" />
                        </div>
                      )}
                      {showPdf && safeHref(del.fileUrl) && (
                        <div className="border-b border-[#E2E8F0] bg-[#F7F8FA]">
                          <iframe src={safeHref(del.fileUrl)} title={`Deliverable v${del.version} PDF`} sandbox="" referrerPolicy="no-referrer" className="h-80 w-full" />
                        </div>
                      )}

                      <div className="p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h2 className="text-[16px] font-semibold text-[#0F172A]">
                              Version {del.version}
                              {del.fileSize ? <span className="ml-2 text-[12px] font-normal text-[#64748B]">{formatFileSize(del.fileSize)}</span> : null}
                            </h2>
                            <p className="text-[12px] text-[#64748B]">Shared {new Date(del.createdAt).toLocaleDateString()}</p>
                          </div>
                          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge}`}>
                            {latestApp?.action === 'APPROVE' ? 'Approved' : latestApp?.action === 'REQUEST_CHANGES' ? 'Changes Requested' : 'Pending Review'}
                          </span>
                        </div>
                        {del.notes && <p className="mt-3 text-[14px] text-[#334155]">{del.notes}</p>}
                        <a
                          href={safeHref(del.fileUrl) || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 py-2 text-[12px] font-medium text-[#0F172A] hover:bg-[#EFF6FF]"
                        >
                          <Download className="h-3.5 w-3.5" style={{ color: brandColor }} />
                          Open / Download
                        </a>

                        {del.approvals.length > 0 && (
                          <div className="mt-4 space-y-1.5 border-t border-[#E2E8F0] pt-3">
                            {del.approvals.map((log) => (
                              <div key={log.id} className="rounded-lg bg-[#F7F8FA] px-3 py-2 text-[12px] text-[#334155]">
                                <strong className="text-[#0F172A]">{log.action}</strong> &middot; {log.performedBy} &middot; {new Date(log.createdAt).toLocaleString()}
                                {log.comments && <p className="mt-0.5 text-[#475569]">{log.comments}</p>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                }) : (
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center text-[14px] text-[#64748B]">
                    No deliverables have been shared yet.
                  </div>
                )}
              </div>
            </section>

            {/* Change Requests */}
            {changeRequests.length > 0 && (
              <section>
                <h2 className="flex items-center gap-2 text-[18px] font-semibold text-[#0F172A]">
                  <GitPullRequestDraft className="h-4 w-4" style={{ color: brandColor }} />
                  Change Requests
                </h2>
                <div className="mt-4 space-y-3">
                  {changeRequests.map((cr) => (
                    <div key={cr.id} className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-[15px] font-semibold text-[#0F172A]">{cr.title}</h3>
                          <p className="mt-1 text-[13px] text-[#475569]">{cr.description}</p>
                        </div>
                        <span className="font-mono text-[13px] font-semibold text-[#0F172A]">
                          +{formatMoney(cr.costImpact, currency)} &middot; +{cr.scheduleImpactDays}d
                        </span>
                      </div>

                      {cr.status === 'PENDING' ? (
                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleCrDecision(cr.id, 'APPROVE')}
                            className="rounded-lg bg-[#16A34A] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#15803D]"
                          >
                            Approve (+{formatMoney(cr.costImpact, currency)})
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleCrDecision(cr.id, 'REJECT')}
                            className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-[12px] font-medium text-[#DC2626] hover:bg-[#FEF2F2]"
                          >
                            Decline
                          </button>
                        </div>
                      ) : (
                        <p className="mt-3 text-[12px] font-medium text-[#64748B]">
                          Status: <strong className={cr.status === 'APPROVED' ? 'text-[#16A34A]' : 'text-[#DC2626]'}>{cr.status}</strong>
                          {cr.approverName ? ` by ${cr.approverName}` : ''}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Structured Scope v2 + Client E-Sign */}
            <section>
              <h2 className="text-[18px] font-semibold text-[#0F172A]">Project Scope &amp; Sign-Off</h2>
              <div className="mt-4 space-y-4">
                {scopes.length > 0 ? scopes.map((scope) => {
                  const items = scope.items || [];
                  const delivItems = items.filter((i) => i.kind === 'DELIVERABLE');
                  const exclItems = items.filter((i) => i.kind === 'EXCLUSION');
                  const assumpItems = items.filter((i) => i.kind === 'ASSUMPTION');
                  const latestSig = scope.approvals?.[0];

                  return (
                    <div key={scope.id} className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[15px] font-semibold text-[#0F172A]">
                          <FileText className="h-4 w-4" style={{ color: brandColor }} />
                          Scope v{scope.version}
                          {scope.isLocked && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDF4] px-2 py-0.5 text-[11px] font-medium text-[#16A34A]">
                              <Lock className="h-3 w-3" /> Locked
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[15px] font-semibold text-[#0F172A]">
                          {formatMoney(scope.price, currency)}
                        </span>
                      </div>

                      <p className="whitespace-pre-wrap text-[14px] text-[#475569]">{scope.content}</p>

                      {delivItems.length > 0 && (
                        <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
                          {delivItems.map((it) => (
                            <div key={it.id} className="flex items-center justify-between px-3.5 py-2 text-[13px]">
                              <span>{it.title}{it.milestone ? ` (${it.milestone})` : ''}</span>
                              <span className="font-mono text-[12px]">{formatMoney(it.cost, currency)}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {(exclItems.length > 0 || assumpItems.length > 0) && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-[12px]">
                          {exclItems.length > 0 && (
                            <div className="rounded-lg bg-[#FEF2F2]/60 p-3">
                              <strong className="text-[#DC2626]">Exclusions</strong>
                              <ul className="mt-1 space-y-1 text-[#475569]">{exclItems.map((it) => <li key={it.id}>&bull; {it.title}</li>)}</ul>
                            </div>
                          )}
                          {assumpItems.length > 0 && (
                            <div className="rounded-lg bg-[#EFF6FF]/60 p-3">
                              <strong style={{ color: brandColor }}>Assumptions</strong>
                              <ul className="mt-1 space-y-1 text-[#475569]">{assumpItems.map((it) => <li key={it.id}>&bull; {it.title}</li>)}</ul>
                            </div>
                          )}
                        </div>
                      )}

                      {latestSig ? (
                        <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-[12px] text-[#16A34A]">
                          Electronically signed by <strong>{latestSig.approverName}</strong> (<em>{latestSig.signatureText}</em>) on {new Date(latestSig.approvedAt).toLocaleString()}
                        </div>
                      ) : (
                        <div className="rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-4 space-y-3">
                          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#0F172A]">
                            <PenLine className="h-3.5 w-3.5" style={{ color: brandColor }} />
                            E-Sign &amp; Approve Scope Baseline
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <input
                              value={approverName}
                              onChange={(e) => setApproverName(e.target.value)}
                              placeholder="Your full name"
                              className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[12px]"
                            />
                            <input
                              type="email"
                              value={signEmail}
                              onChange={(e) => setSignEmail(e.target.value)}
                              placeholder="Your email (optional)"
                              className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[12px]"
                            />
                          </div>
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                              value={signText}
                              onChange={(e) => setSignText(e.target.value)}
                              placeholder="Type your full name as signature"
                              className="h-9 flex-1 rounded-lg border border-[#E2E8F0] bg-white px-3 font-serif italic text-[13px]"
                            />
                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => handleSignScope(scope.id)}
                              className="h-9 rounded-lg px-4 text-[12px] font-medium text-white disabled:opacity-60"
                              style={{ backgroundColor: brandColor }}
                            >
                              Sign &amp; lock scope
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }) : (
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-6 text-center text-[14px] text-[#64748B]">
                    No scope versions published yet.
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Right Sidebar: Deliverable Review & Invoices */}
          <aside className="space-y-6">
            {latestDeliverable && (
              <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
                <h2 className="text-[16px] font-semibold text-[#0F172A]">Respond to v{latestDeliverable.version}</h2>
                <input
                  value={approverName}
                  onChange={(e) => setApproverName(e.target.value)}
                  placeholder="Your name (for approval log)"
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] px-3 text-[13px]"
                />
                <div>
                  <label htmlFor="portal-feedback" className="mb-1 flex items-center gap-1.5 text-[12px] font-medium text-[#0F172A]">
                    <MessageSquare className="h-3.5 w-3.5" style={{ color: brandColor }} />
                    Feedback or revision notes
                  </label>
                  <textarea
                    id="portal-feedback"
                    rows={4}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Add comments or requested changes..."
                    className="w-full rounded-lg border border-[#E2E8F0] p-3 text-[13px]"
                  />
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDeliverableAction(latestDeliverable.id, 'APPROVE', feedback)}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-4 text-[13px] font-medium text-white hover:bg-[#15803D] disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Approve Version {latestDeliverable.version}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    if (!feedback.trim()) {
                      setError('Please describe the changes you need in the feedback field first.');
                      return;
                    }
                    handleDeliverableAction(latestDeliverable.id, 'REQUEST_CHANGES', feedback);
                  }}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 text-[13px] font-medium text-[#0F172A] hover:bg-[#FFFBEB] hover:text-[#D97706] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  Request Revisions
                </button>
              </div>
            )}

            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
                <Receipt className="h-4 w-4 text-[#16A34A]" />
                Invoices
              </div>
              <div className="mt-4 space-y-3">
                {invoices.length > 0 ? invoices.map((inv) => {
                  const invCur = inv.currency || currency;
                  const total = Number(inv.amount || 0);
                  const paid = (inv.payments || []).reduce((s, p) => s + Number(p.amount || 0), 0);
                  const remaining = Math.max(0, total - paid);
                  return (
                    <div key={inv.id} id={'invoice-' + inv.id} className="target:ring-2 target:ring-blue-500 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-3 text-[12px]">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-medium text-[#0F172A]">{inv.invoiceNumber || `#${inv.id.slice(0, 8)}`}</span>
                        <span className="font-semibold text-[#0F172A]">{inv.status}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[#64748B]">
                        <span>Total: {formatMoney(total, invCur)}</span>
                        <span>Balance: {formatMoney(remaining, invCur)}</span>
                      </div>
                      <p className="mt-2 text-[#475569]">Due: {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }) : 'Upon receipt'}</p>
                      {inv.status !== 'PAID' && safeHref(inv.stripePaymentLink) && (
                        <a
                          href={safeHref(inv.stripePaymentLink)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2.5 inline-flex items-center gap-1.5 font-medium hover:underline"
                          style={{ color: brandColor }}
                        >
                          Open payment link <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  );
                }) : (
                  <p className="text-[12px] text-[#64748B]">No invoices have been sent yet.</p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </Content>

      <footer className="mt-10 border-t border-[#E2E8F0] bg-white py-6 text-center text-[12px] text-[#64748B]">
        Powered by ScopeSync &mdash; A product by{' '}
        <a href="https://buildsteadstudio.com" target="_blank" rel="noopener noreferrer" className="text-[#0F172A] hover:underline">
          Buildstead Studio
        </a>
      </footer>
    </div>
  );
}
