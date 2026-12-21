'use client';

import ScopeLoader from '@/app/components/ScopeLoader';
import ScopeMark from '@/app/components/ScopeMark';
import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/src/api/client';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Lock,
  MessageSquare,
  Receipt,
  Send,
} from 'lucide-react';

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
  notes?: string | null;
  createdAt: string;
  approvals: Approval[];
}

interface Scope {
  id: string;
  version: number;
  content: string;
  price: string | number;
  isLocked: boolean;
  createdAt: string;
}

interface Invoice {
  id: string;
  amount: string | number;
  status: string;
  dueDate?: string | null;
  paidAt?: string | null;
  stripePaymentLink?: string | null;
  payments?: Array<{ amount: string | number; createdAt: string }>;
}

interface PortalProject {
  id: string;
  name: string;
  status: string;
  scopes: Scope[];
  deliverables: Deliverable[];
  invoices: Invoice[];
}

const formatMoney = (value: string | number) =>
  Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function ClientPortal() {
  const params = useParams();
  const token = String(params.token || '');
  const [project, setProject] = useState<PortalProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [approverName, setApproverName] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchProjectData = useCallback(async () => {
    try {
      const { data } = await api.get(`/client/access/${token}`);
      setProject(data);
      setError('');
    } catch {
      setError('This client portal link is invalid or has been revoked.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchProjectData();
  }, [fetchProjectData]);

  const handleAction = async (
    deliverableId: string,
    action: 'APPROVE' | 'REQUEST_CHANGES',
    comments = ''
  ) => {
    setSubmitting(true);
    setNotice('');
    try {
      await api.post(
        `/client/deliverables/${deliverableId}/approve`,
        {
          action,
          comments: comments.trim() || undefined,
          approverName: approverName.trim() || undefined,
        },
        { headers: { 'x-client-token': token } }
      );
      setFeedback('');
      setNotice(
        action === 'APPROVE'
          ? 'Approval recorded with timestamp.'
          : 'Revision feedback submitted to the agency team.'
      );
      await fetchProjectData();
    } catch {
      setError('Unable to submit your decision. Please refresh and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const latestDeliverable = project?.deliverables?.[0] || null;

  if (loading) return <ScopeLoader label="Loading client portal..." />;

  if (error && !project) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
          <AlertCircle className="mx-auto h-8 w-8 text-[#DC2626]" aria-hidden="true" />
          <h1 className="mt-4 text-[18px] font-semibold text-[#0F172A]">Portal link unavailable</h1>
          <p className="mt-2 text-[14px] text-[#64748B]">{error}</p>
        </div>
      </div>
    );
  }

  if (!project) return null;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A]">
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <ScopeMark />
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold text-[#0F172A]">{project.name}</div>
              <div className="text-[11px] text-[#64748B]">Client Portal &middot; {project.status}</div>
            </div>
          </div>
          <span className="rounded-full border border-[#DBEAFE] bg-[#EFF6FF] px-3 py-1 text-[11px] font-medium text-[#2563EB]">
            Shared View
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {notice && (
          <div role="status" className="mb-6 flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[13px] text-[#16A34A]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" className="mb-6 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#DC2626]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            <section>
              <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A]">Deliverables for review</h1>
              <p className="mt-1 text-[14px] text-[#64748B]">
                Open shared files, inspect version history, and record your approval or requested changes.
              </p>

              <div className="mt-5 space-y-4">
                {project.deliverables.length > 0 ? (
                  project.deliverables.map((del) => {
                    const latestApproval = del.approvals?.[0];
                    const statusLabel = latestApproval?.action === 'APPROVE'
                      ? 'Approved'
                      : latestApproval?.action === 'REQUEST_CHANGES'
                      ? 'Changes Requested'
                      : 'Pending Review';
                    const statusClass = latestApproval?.action === 'APPROVE'
                      ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]'
                      : latestApproval?.action === 'REQUEST_CHANGES'
                      ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#D97706]'
                      : 'border-[#DBEAFE] bg-[#EFF6FF] text-[#2563EB]';

                    return (
                      <article key={del.id} className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h2 className="text-[16px] font-semibold text-[#0F172A]">Version {del.version}</h2>
                            <p className="mt-1 text-[12px] text-[#64748B]">
                              Shared {new Date(del.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusClass}`}>
                            {statusLabel}
                          </span>
                        </div>

                        {del.notes && <p className="mt-3 text-[14px] leading-relaxed text-[#334155]">{del.notes}</p>}

                        <div className="mt-4">
                          <a
                            href={del.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 py-2 text-[12px] font-medium text-[#0F172A] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                          >
                            <Download className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                            Open deliverable
                          </a>
                        </div>

                        {del.approvals.length > 0 && (
                          <div className="mt-4 space-y-2 border-t border-[#E2E8F0] pt-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Approval history</p>
                            {del.approvals.map((log) => (
                              <div key={log.id} className="rounded-lg bg-[#F7F8FA] px-3 py-2 text-[12px] text-[#334155]">
                                <span className="font-semibold text-[#0F172A]">{log.action}</span> &middot; {log.performedBy} &middot;{' '}
                                <span className="text-[#64748B]">{new Date(log.createdAt).toLocaleString()}</span>
                                {log.comments && <p className="mt-1 text-[#475569]">{log.comments}</p>}
                              </div>
                            ))}
                          </div>
                        )}
                      </article>
                    );
                  })
                ) : (
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center text-[14px] text-[#64748B]">
                    No deliverables have been shared yet.
                  </div>
                )}
              </div>
            </section>

            <section>
              <h2 className="text-[18px] font-semibold text-[#0F172A]">Agreed scope versions</h2>
              <div className="mt-4 space-y-3">
                {project.scopes.length > 0 ? (
                  project.scopes.map((scope) => (
                    <div key={scope.id} className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
                          <FileText className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                          Scope v{scope.version}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[13px] font-medium text-[#0F172A]">{formatMoney(scope.price)}</span>
                          {scope.isLocked && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDF4] px-2 py-0.5 text-[11px] font-medium text-[#16A34A]">
                              <Lock className="h-3 w-3" aria-hidden="true" /> Locked baseline
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-[14px] leading-relaxed text-[#475569]">{scope.content}</p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-6 text-center text-[14px] text-[#64748B]">
                    No scope versions published yet.
                  </div>
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-6">
            {latestDeliverable && (
              <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <h2 className="text-[16px] font-semibold text-[#0F172A]">Respond to v{latestDeliverable.version}</h2>
                <div>
                  <label htmlFor="approver-name" className="mb-1 block text-[12px] font-medium text-[#0F172A]">
                    Your name (for approval log)
                  </label>
                  <input
                    id="approver-name"
                    value={approverName}
                    onChange={(e) => setApproverName(e.target.value)}
                    placeholder="e.g. Jordan Rivera"
                    className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-[13px] text-[#0F172A] placeholder-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="portal-feedback" className="mb-1 flex items-center gap-1.5 text-[12px] font-medium text-[#0F172A]">
                    <MessageSquare className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                    Feedback or revision notes
                  </label>
                  <textarea
                    id="portal-feedback"
                    rows={4}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Add comments or requested changes..."
                    className="w-full rounded-lg border border-[#E2E8F0] bg-white p-3 text-[13px] text-[#0F172A] placeholder-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleAction(latestDeliverable.id, 'APPROVE', feedback)}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-4 text-[13px] font-medium text-white hover:bg-[#15803D] disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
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
                    handleAction(latestDeliverable.id, 'REQUEST_CHANGES', feedback);
                  }}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 text-[13px] font-medium text-[#0F172A] hover:bg-[#FFFBEB] hover:text-[#D97706] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Request Revisions
                </button>
              </div>
            )}

            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
                <Receipt className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                Invoices
              </div>
              <div className="mt-4 space-y-3">
                {project.invoices.length > 0 ? (
                  project.invoices.map((inv) => {
                    const total = Number(inv.amount || 0);
                    const paid = (inv.payments || []).reduce((s, p) => s + Number(p.amount || 0), 0);
                    const remaining = Math.max(0, total - paid);
                    return (
                      <div key={inv.id} className="rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-3 text-[12px]">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[#0F172A]">#{inv.id.slice(0, 8)}</span>
                          <span className="font-medium text-[#0F172A]">{inv.status}</span>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[#64748B]">
                          <span>Total: {formatMoney(total)}</span>
                          <span>Balance: {formatMoney(remaining)}</span>
                        </div>
                        {inv.status !== 'PAID' && inv.stripePaymentLink && (
                          <a
                            href={inv.stripePaymentLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2.5 inline-flex items-center gap-1.5 font-medium text-[#2563EB] hover:underline"
                          >
                            Open payment link
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="text-[12px] text-[#64748B]">No invoices have been sent yet.</p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <footer className="mt-10 border-t border-[#E2E8F0] bg-white py-6 text-center text-[12px] text-[#64748B]">
        Powered by ScopeSync &mdash; A product by{' '}
        <a href="https://buildsteadstudio.com" target="_blank" rel="noopener noreferrer" className="text-[#0F172A] hover:text-[#2563EB] hover:underline">
          Buildstead Studio
        </a>
      </footer>
    </div>
  );
}
