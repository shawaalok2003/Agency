'use client';

import React, { useState } from 'react';
import { api } from '@/src/api/client';
import { formatMoney } from '@/src/utils/currency';
import {
  CheckCircle2, Copy, ExternalLink, FilePlus2, Lock, Plus,
  RefreshCw, ShieldAlert, ShieldCheck, Trash2, GitPullRequestDraft
} from 'lucide-react';

interface ScopeItem {
  id: string;
  kind: 'DELIVERABLE' | 'EXCLUSION' | 'ASSUMPTION' | string;
  title: string;
  description?: string | null;
  milestone?: string | null;
  dueDate?: string | null;
  cost: string | number;
}

interface ScopeApproval {
  id: string;
  version: number;
  approverName: string;
  signatureText: string;
  approvedAt: string;
}

interface ScopeRecord {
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
  invoiceId?: string | null;
  createdAt: string;
}

interface Props {
  projectId: string;
  clientAccessParam: string;
  clientTokenExpiresAt?: string | null;
  clientTokenRevokedAt?: string | null;
  clientRequireOtp?: boolean;
  scopes: ScopeRecord[];
  changeRequests: ChangeRequest[];
  currency: string;
  onRefresh: () => Promise<void>;
}

export default function ScopeV2Panel({
  projectId,
  clientAccessParam,
  clientTokenExpiresAt,
  clientTokenRevokedAt,
  clientRequireOtp,
  scopes,
  changeRequests,
  currency,
  onRefresh,
}: Props) {
  const [summary, setSummary] = useState('');
  const [budget, setBudget] = useState('');
  const [creatingScope, setCreatingScope] = useState(false);

  const [itemTitle, setItemTitle] = useState('');
  const [itemKind, setItemKind] = useState<'DELIVERABLE' | 'EXCLUSION' | 'ASSUMPTION'>('DELIVERABLE');
  const [itemMilestone, setItemMilestone] = useState('');
  const [itemCost, setItemCost] = useState('');

  const [crTitle, setCrTitle] = useState('');
  const [crDesc, setCrDesc] = useState('');
  const [crCost, setCrCost] = useState('');
  const [crDays, setCrDays] = useState('3');
  const [creatingCr, setCreatingCr] = useState(false);

  const [expiryDate, setExpiryDate] = useState(clientTokenExpiresAt ? clientTokenExpiresAt.slice(0, 10) : '');
  const [requireOtp, setRequireOtp] = useState(Boolean(clientRequireOtp));
  const [portalSaving, setPortalSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const latestScope = scopes[0];
  const portalUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/client/access/${clientAccessParam}`
    : `/client/access/${clientAccessParam}`;

  const flash = (msg: string) => {
    setError('');
    setNotice(msg);
    setTimeout(() => setNotice(''), 4000);
  };

  const handleCreateScope = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    setCreatingScope(true);
    setError('');
    try {
      await api.post(`/projects/${projectId}/scopes`, {
        content: summary.trim(),
        price: budget ? Number(budget) : 0,
      });
      setSummary('');
      setBudget('');
      await onRefresh();
      flash('New scope version created.');
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not create scope.');
    } finally {
      setCreatingScope(false);
    }
  };

  const handleAddItem = async (scopeId: string) => {
    if (!itemTitle.trim()) return;
    setError('');
    try {
      await api.post(`/projects/${projectId}/scopes/${scopeId}/items`, {
        kind: itemKind,
        title: itemTitle.trim(),
        milestone: itemMilestone.trim() || null,
        cost: itemKind === 'DELIVERABLE' ? Number(itemCost) || 0 : 0,
      });
      setItemTitle('');
      setItemMilestone('');
      setItemCost('');
      await onRefresh();
      flash('Scope line item added.');
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not add item.');
    }
  };

  const handleDeleteItem = async (scopeId: string, itemId: string) => {
    setError('');
    try {
      await api.delete(`/projects/${projectId}/scopes/${scopeId}/items/${itemId}`);
      await onRefresh();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not remove item.');
    }
  };

  const handleLockScope = async (scopeId: string) => {
    if (!confirm('Lock this scope baseline? Locked versions cannot be edited directly.')) return;
    setError('');
    try {
      await api.patch(`/projects/${projectId}/scopes/${scopeId}/lock`, {});
      await onRefresh();
      flash('Scope baseline locked.');
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not lock scope.');
    }
  };

  const handleCreateCr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!crTitle.trim() || !crDesc.trim()) return;
    setCreatingCr(true);
    setError('');
    try {
      await api.post(`/projects/${projectId}/change-requests`, {
        baseScopeId: latestScope?.id || null,
        title: crTitle.trim(),
        description: crDesc.trim(),
        costImpact: Number(crCost) || 0,
        scheduleImpactDays: Number(crDays) || 0,
      });
      setCrTitle('');
      setCrDesc('');
      setCrCost('');
      setCrDays('3');
      await onRefresh();
      flash('Change request sent for client approval.');
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not create change request.');
    } finally {
      setCreatingCr(false);
    }
  };

  const handleUpdatePortalSettings = async (override?: { revoked?: boolean }) => {
    setPortalSaving(true);
    setError('');
    try {
      await api.patch(`/projects/${projectId}/portal-settings`, {
        clientTokenExpiresAt: expiryDate ? new Date(`${expiryDate}T23:59:59Z`).toISOString() : null,
        clientRequireOtp: requireOtp,
        ...(override?.revoked !== undefined ? { revoked: override.revoked } : {}),
      });
      await onRefresh();
      flash(override?.revoked === true ? 'Client portal link revoked.' : override?.revoked === false ? 'Client portal link restored.' : 'Portal security settings saved.');
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not update portal settings.');
    } finally {
      setPortalSaving(false);
    }
  };

  const handleRotateToken = async () => {
    if (!confirm('Generate a new client portal link? The previous link will stop working immediately.')) return;
    setPortalSaving(true);
    try {
      await api.post(`/projects/${projectId}/client-token/rotate`, {});
      await onRefresh();
      flash('Portal link rotated. Previous link is now invalid.');
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not rotate link.');
    } finally {
      setPortalSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#DC2626]">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[13px] text-[#16A34A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* Client Portal Security Controls */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {clientTokenRevokedAt ? (
              <ShieldAlert className="h-4 w-4 text-[#DC2626]" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
            )}
            <h2 className="text-[14px] font-semibold text-[#0F172A]">
              Client Portal Link &amp; Security
            </h2>
            {clientTokenRevokedAt && (
              <span className="rounded-full bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-medium text-[#DC2626]">Revoked</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(portalUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-3 py-1.5 text-[12px] font-medium text-[#0F172A] hover:bg-[#EFF6FF]"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? 'Copied!' : 'Copy link'}
            </button>
            <a
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-[12px] font-medium text-[#2563EB] hover:bg-[#EFF6FF]"
            >
              Open portal <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-[#E2E8F0] pt-4 sm:grid-cols-3 sm:items-end">
          <div>
            <label htmlFor="portal-expiry" className="mb-1 block text-[11px] font-medium text-[#64748B]">
              Link expiry date (optional)
            </label>
            <input
              id="portal-expiry"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#E2E8F0] px-2.5 text-[12px]"
            />
          </div>

          <label className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-3 text-[12px] font-medium text-[#0F172A]">
            <input
              type="checkbox"
              checked={requireOtp}
              onChange={(e) => setRequireOtp(e.target.checked)}
              className="h-4 w-4 rounded border-[#CBD5E1] accent-[#2563EB]"
            />
            Require client email OTP
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={portalSaving}
              onClick={() => handleUpdatePortalSettings()}
              className="h-9 flex-1 rounded-lg bg-[#2563EB] px-3 text-[12px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              Save
            </button>
            <button
              type="button"
              disabled={portalSaving}
              onClick={() => handleUpdatePortalSettings({ revoked: !clientTokenRevokedAt })}
              className="h-9 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[12px] font-medium text-[#DC2626] hover:bg-[#FEF2F2]"
            >
              {clientTokenRevokedAt ? 'Restore' : 'Revoke'}
            </button>
            <button
              type="button"
              disabled={portalSaving}
              onClick={handleRotateToken}
              title="Rotate link token"
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-[#64748B] hover:bg-[#F7F8FA]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Create New Scope Version */}
      <form onSubmit={handleCreateScope} className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
          <FilePlus2 className="h-4 w-4 text-[#2563EB]" />
          Create New Scope Version
        </div>
        <textarea
          rows={3}
          required
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Scope overview and agreed objectives..."
          className="w-full rounded-lg border border-[#E2E8F0] p-3 text-[13px]"
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="number"
            min="0"
            step="0.01"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder={`Total budget (${currency})`}
            className="h-9 w-full rounded-lg border border-[#E2E8F0] px-3 font-mono text-[13px] sm:w-56"
          />
          <button
            type="submit"
            disabled={creatingScope}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {creatingScope ? 'Creating...' : 'Create scope version'}
          </button>
        </div>
      </form>

      {/* Scope Versions List */}
      <div className="space-y-4">
        {scopes.map((scope) => {
          const items = scope.items || [];
          const deliverables = items.filter((i) => i.kind === 'DELIVERABLE');
          const exclusions = items.filter((i) => i.kind === 'EXCLUSION');
          const assumptions = items.filter((i) => i.kind === 'ASSUMPTION');
          const latestSig = scope.approvals?.[0];

          return (
            <section key={scope.id} className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[15px] font-semibold text-[#0F172A]">Scope v{scope.version}</h3>
                  {scope.isLocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-medium text-[#16A34A]">
                      <Lock className="h-3 w-3" /> Locked Baseline
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-medium text-[#2563EB]">
                      Draft
                    </span>
                  )}
                  {latestSig && (
                    <span className="text-[11px] text-[#16A34A]">
                      Signed by <strong>{latestSig.approverName}</strong> ({new Date(latestSig.approvedAt).toLocaleDateString()})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono text-[15px] font-semibold text-[#0F172A]">
                    {formatMoney(scope.price, currency)}
                  </span>
                  {!scope.isLocked && (
                    <button
                      type="button"
                      onClick={() => handleLockScope(scope.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-3 py-1.5 text-[12px] font-medium text-[#0F172A] hover:bg-[#F0FDF4] hover:text-[#16A34A]"
                    >
                      <Lock className="h-3 w-3" /> Lock baseline
                    </button>
                  )}
                </div>
              </div>

              <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[#475569]">{scope.content}</p>

              {/* Itemized Deliverables / Exclusions / Assumptions */}
              {deliverables.length > 0 && (
                <div>
                  <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Deliverables</h4>
                  <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
                    {deliverables.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[13px]">
                        <div>
                          <span className="font-medium text-[#0F172A]">{item.title}</span>
                          {item.milestone && <span className="ml-2 text-[11px] text-[#64748B]">Milestone: {item.milestone}</span>}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[12px] text-[#0F172A]">{formatMoney(item.cost, currency)}</span>
                          {!scope.isLocked && (
                            <button type="button" onClick={() => handleDeleteItem(scope.id, item.id)} className="text-[#94A3B8] hover:text-[#DC2626]" aria-label="Delete item">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(exclusions.length > 0 || assumptions.length > 0) && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {exclusions.length > 0 && (
                    <div className="rounded-lg bg-[#FEF2F2]/60 p-3">
                      <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#DC2626]">Exclusions (Out of Scope)</h4>
                      <ul className="space-y-1 text-[12px] text-[#475569]">
                        {exclusions.map((item) => (
                          <li key={item.id} className="flex items-center justify-between gap-2">
                            <span>&bull; {item.title}</span>
                            {!scope.isLocked && (
                              <button type="button" onClick={() => handleDeleteItem(scope.id, item.id)} className="text-[#94A3B8] hover:text-[#DC2626]">
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {assumptions.length > 0 && (
                    <div className="rounded-lg bg-[#EFF6FF]/60 p-3">
                      <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">Assumptions</h4>
                      <ul className="space-y-1 text-[12px] text-[#475569]">
                        {assumptions.map((item) => (
                          <li key={item.id} className="flex items-center justify-between gap-2">
                            <span>&bull; {item.title}</span>
                            {!scope.isLocked && (
                              <button type="button" onClick={() => handleDeleteItem(scope.id, item.id)} className="text-[#94A3B8] hover:text-[#DC2626]">
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Add Item Row for Unlocked Scopes */}
              {!scope.isLocked && (
                <div className="grid grid-cols-1 gap-2 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F7F8FA] p-3 sm:grid-cols-12">
                  <select
                    value={itemKind}
                    onChange={(e) => setItemKind(e.target.value as 'DELIVERABLE' | 'EXCLUSION' | 'ASSUMPTION')}
                    className="h-9 rounded-md border border-[#E2E8F0] px-2 text-[12px] sm:col-span-2"
                  >
                    <option value="DELIVERABLE">Deliverable</option>
                    <option value="EXCLUSION">Exclusion</option>
                    <option value="ASSUMPTION">Assumption</option>
                  </select>
                  <input
                    value={itemTitle}
                    onChange={(e) => setItemTitle(e.target.value)}
                    placeholder="Line item title"
                    className="h-9 rounded-md border border-[#E2E8F0] px-2.5 text-[12px] sm:col-span-4"
                  />
                  <input
                    value={itemMilestone}
                    onChange={(e) => setItemMilestone(e.target.value)}
                    placeholder="Milestone (optional)"
                    className="h-9 rounded-md border border-[#E2E8F0] px-2.5 text-[12px] sm:col-span-2"
                  />
                  <input
                    type="number"
                    min="0"
                    disabled={itemKind !== 'DELIVERABLE'}
                    value={itemCost}
                    onChange={(e) => setItemCost(e.target.value)}
                    placeholder={`Cost (${currency})`}
                    className="h-9 rounded-md border border-[#E2E8F0] px-2.5 font-mono text-[12px] disabled:opacity-40 sm:col-span-2"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddItem(scope.id)}
                    className="h-9 rounded-md bg-[#2563EB] px-3 text-[12px] font-medium text-white hover:bg-[#1D4ED8] sm:col-span-2"
                  >
                    + Add item
                  </button>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Change Requests */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
          <GitPullRequestDraft className="h-4 w-4 text-[#2563EB]" />
          Change Requests (+Cost / +Schedule → Client Approve → Auto-Invoice)
        </div>

        <form onSubmit={handleCreateCr} className="grid grid-cols-1 gap-3 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-4 sm:grid-cols-12">
          <input
            required
            value={crTitle}
            onChange={(e) => setCrTitle(e.target.value)}
            placeholder="Change request title (e.g., Add multi-language toggle)"
            className="h-9 rounded-md border border-[#E2E8F0] px-3 text-[12px] sm:col-span-6"
          />
          <input
            type="number"
            step="0.01"
            value={crCost}
            onChange={(e) => setCrCost(e.target.value)}
            placeholder={`Cost impact (${currency})`}
            className="h-9 rounded-md border border-[#E2E8F0] px-3 font-mono text-[12px] sm:col-span-3"
          />
          <input
            type="number"
            min="0"
            value={crDays}
            onChange={(e) => setCrDays(e.target.value)}
            placeholder="+Days"
            className="h-9 rounded-md border border-[#E2E8F0] px-3 font-mono text-[12px] sm:col-span-3"
          />
          <textarea
            required
            rows={2}
            value={crDesc}
            onChange={(e) => setCrDesc(e.target.value)}
            placeholder="Describe what is being added and why..."
            className="rounded-md border border-[#E2E8F0] p-2.5 text-[12px] sm:col-span-9"
          />
          <button
            type="submit"
            disabled={creatingCr}
            className="h-full min-h-[42px] rounded-md bg-[#2563EB] px-4 text-[12px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60 sm:col-span-3"
          >
            {creatingCr ? 'Sending...' : 'Request approval'}
          </button>
        </form>

        {changeRequests.length > 0 ? (
          <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
            {changeRequests.map((cr) => (
              <div key={cr.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px]">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[#0F172A]">{cr.title}</p>
                  <p className="text-[12px] text-[#64748B]">{cr.description}</p>
                  {cr.invoiceId && (
                    <span className="mt-1 inline-block rounded bg-[#F0FDF4] px-1.5 py-0.5 text-[10px] font-medium text-[#16A34A]">
                      Added to draft invoice #{cr.invoiceId.slice(0, 8)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[12px] font-medium text-[#0F172A]">
                    +{formatMoney(cr.costImpact, currency)} &middot; +{cr.scheduleImpactDays}d
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    cr.status === 'APPROVED'
                      ? 'bg-[#F0FDF4] text-[#16A34A]'
                      : cr.status === 'REJECTED'
                      ? 'bg-[#FEF2F2] text-[#DC2626]'
                      : 'bg-[#FFFBEB] text-[#D97706]'
                  }`}>
                    {cr.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[12px] text-[#64748B]">No change requests yet.</p>
        )}
      </section>
    </div>
  );
}
