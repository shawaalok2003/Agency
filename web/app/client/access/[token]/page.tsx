'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/src/api/client';
import {
  AlertCircle,
  ArrowLeftRight,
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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#030712] text-sm text-slate-400">
        Loading client portal...
      </div>
    );
  }

  if (error && !project) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#030712] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-white/10 bg-[#111827] p-8">
          <AlertCircle className="mx-auto h-8 w-8 text-red-400" aria-hidden="true" />
          <h1 className="mt-4 text-lg font-semibold text-white">Portal link unavailable</h1>
          <p className="mt-2 text-sm text-slate-400">{error}</p>
        </div>
      </div>
    );
  }

  if (!project) return null;

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B1120]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6366F1] text-white">
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">{project.name}</div>
              <div className="text-[11px] text-slate-400">Client Portal &middot; {project.status}</div>
            </div>
          </div>
          <span className="rounded-full border border-[#6366F1]/30 bg-[#6366F1]/10 px-3 py-1 text-xs font-medium text-[#A5B4FC]">
            Shared View
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {notice && (
          <div role="status" className="mb-6 flex items-center gap-2 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-3 text-sm text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Left: Deliverables & Scope */}
          <div className="space-y-8 lg:col-span-2">
            <section>
              <h1 className="text-2xl font-semibold text-white">Deliverables for review</h1>
              <p className="mt-1 text-sm text-slate-400">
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
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : latestApproval?.action === 'REQUEST_CHANGES'
                      ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                      : 'border-sky-500/30 bg-sky-500/10 text-sky-300';

                    return (
                      <article key={del.id} className="rounded-xl border border-white/[0.08] bg-[#111827] p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h2 className="text-base font-semibold text-white">Version {del.version}</h2>
                            <p className="mt-1 text-xs text-slate-400">
                              Shared {new Date(del.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusClass}`}>
                            {statusLabel}
                          </span>
                        </div>

                        {del.notes && (
                          <p className="mt-3 text-sm leading-relaxed text-slate-300">{del.notes}</p>
                        )}

                        <div className="mt-4">
                          <a
                            href={del.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0B1120] px-3.5 py-2 text-xs font-medium text-white hover:border-white/25"
                          >
                            <Download className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                            Open deliverable
                          </a>
                        </div>

                        {del.approvals.length > 0 && (
                          <div className="mt-4 border-t border-white/[0.06] pt-3 space-y-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Approval history
                            </p>
                            {del.approvals.map((log) => (
                              <div key={log.id} className="rounded-lg bg-[#0B1120] px-3 py-2 text-xs text-slate-300">
                                <span className="font-medium text-white">{log.action}</span>{' '}
                                &middot; {log.performedBy} &middot;{' '}
                                <span className="text-slate-500">{new Date(log.createdAt).toLocaleString()}</span>
                                {log.comments && <p className="mt-1 text-slate-400">{log.comments}</p>}
                              </div>
                            ))}
                          </div>
                        )}
                      </article>
                    );
                  })
                ) : (
                  <div className="rounded-xl border border-dashed border-white/15 bg-[#111827] p-8 text-center text-sm text-slate-400">
                    No deliverables have been shared yet.
                  </div>
                )}
              </div>
            </section>

            {/* Scopes */}
            <section>
              <h2 className="text-lg font-semibold text-white">Agreed scope versions</h2>
              <div className="mt-4 space-y-3">
                {project.scopes.length > 0 ? (
                  project.scopes.map((scope) => (
                    <div key={scope.id} className="rounded-xl border border-white/[0.08] bg-[#111827] p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-semibold text-white">
                          <FileText className="h-4 w-4 text-[#818CF8]" aria-hidden="true" />
                          Scope v{scope.version}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-slate-300">{formatMoney(scope.price)}</span>
                          {scope.isLocked && (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                              <Lock className="h-3 w-3" aria-hidden="true" /> Locked baseline
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-400">{scope.content}</p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-white/15 bg-[#111827] p-6 text-center text-sm text-slate-400">
                    No scope versions published yet.
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Right: Actions & Sent Invoices */}
          <aside className="space-y-6">
            {latestDeliverable && (
              <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-5 space-y-4">
                <h2 className="text-base font-semibold text-white">
                  Respond to v{latestDeliverable.version}
                </h2>
                <div>
                  <label htmlFor="approver-name" className="mb-1 block text-xs font-medium text-slate-300">
                    Your name (for the approval record)
                  </label>
                  <input
                    id="approver-name"
                    value={approverName}
                    onChange={(e) => setApproverName(e.target.value)}
                    placeholder="e.g. Jordan Rivera"
                    className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-[#6366F1] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="portal-feedback" className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                    <MessageSquare className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
                    Feedback or revision notes
                  </label>
                  <textarea
                    id="portal-feedback"
                    rows={4}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Add comments or requested changes..."
                    className="w-full rounded-lg border border-white/10 bg-[#0B1120] p-3 text-sm text-white placeholder-slate-500 focus:border-[#6366F1] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleAction(latestDeliverable.id, 'APPROVE', feedback)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#10B981] px-4 py-2.5 text-sm font-medium text-[#030712] hover:bg-emerald-400 disabled:opacity-60"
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
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm font-medium text-amber-200 hover:bg-amber-500/20 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Request Revisions
                </button>
              </div>
            )}

            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Receipt className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
                Invoices
              </div>
              <div className="mt-4 space-y-3">
                {project.invoices.length > 0 ? (
                  project.invoices.map((inv) => {
                    const total = Number(inv.amount || 0);
                    const paid = (inv.payments || []).reduce((s, p) => s + Number(p.amount || 0), 0);
                    const remaining = Math.max(0, total - paid);
                    return (
                      <div key={inv.id} className="rounded-lg border border-white/[0.06] bg-[#0B1120] p-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-slate-300">#{inv.id.slice(0, 8)}</span>
                          <span className="font-medium text-white">{inv.status}</span>
                        </div>
                        <div className="mt-2 flex items-center justify-between text-slate-400">
                          <span>Total: {formatMoney(total)}</span>
                          <span>Balance: {formatMoney(remaining)}</span>
                        </div>
                        {inv.status !== 'PAID' && inv.stripePaymentLink && (
                          <a
                            href={inv.stripePaymentLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2.5 inline-flex items-center gap-1.5 text-[#38BDF8] hover:underline"
                          >
                            Open payment link
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-slate-500">No invoices have been sent yet.</p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <footer className="mt-10 border-t border-white/[0.06] py-6 text-center text-xs text-slate-500">
        Powered by ScopeSync &mdash; A product of{' '}
        <a
          href="https://buildsteadstudio.com"
          target="_blank"
          rel="noopener noreferrer"
          className="text-slate-400 hover:text-white hover:underline"
        >
          Buildstead Studio
        </a>
      </footer>
    </div>
  );
}
