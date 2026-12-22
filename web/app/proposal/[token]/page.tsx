'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/src/api/client';
import { formatMoney } from '@/src/utils/currency';
import { AlertCircle, CheckCircle2, ExternalLink, FileSignature, Lock } from 'lucide-react';

interface PublicProposal {
  id: string;
  title: string;
  clientName: string;
  summary: string;
  deliverables: Array<{ title: string; cost: number }>;
  exclusions: string[];
  totalAmount: number;
  depositPercent: number;
  currency: string;
  status: string;
  approverName?: string | null;
  signatureText?: string | null;
  signedAt?: string | null;
  branding: { displayName: string; logoUrl: string | null; brandColor: string };
}

export default function PublicProposalPage() {
  const params = useParams();
  const token = String(params.token || '');
  const [proposal, setProposal] = useState<PublicProposal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [sig, setSig] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [portalUrl, setPortalUrl] = useState('');

  useEffect(() => {
    api
      .get(`/public/proposals/${token}`)
      .then(({ data }) => {
        setProposal(data);
        setName(data.clientName || '');
      })
      .catch(() => setError('This proposal link is invalid or has been removed.'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post(`/public/proposals/${token}/accept`, {
        approverName: name.trim(),
        approverEmail: email.trim() || undefined,
        signatureText: sig.trim(),
      });
      setPortalUrl(data.clientPortalUrl || '');
      setProposal((p) => (p ? { ...p, status: 'ACCEPTED', approverName: name.trim(), signatureText: sig.trim(), signedAt: new Date().toISOString() } : p));
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not accept proposal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecline = async () => {
    if (!confirm('Decline this proposal?')) return;
    setSubmitting(true);
    try {
      await api.post(`/public/proposals/${token}/decline`, {});
      setProposal((p) => (p ? { ...p, status: 'DECLINED' } : p));
    } catch {
      setError('Could not decline proposal.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] text-sm text-[#64748B]">Loading proposal...</div>;
  if (error && !proposal) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] px-4 text-center">
        <div className="max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8">
          <AlertCircle className="mx-auto h-8 w-8 text-[#DC2626]" />
          <h1 className="mt-3 text-[18px] font-semibold text-[#0F172A]">Proposal unavailable</h1>
          <p className="mt-1 text-[14px] text-[#64748B]">{error}</p>
        </div>
      </div>
    );
  }
  if (!proposal) return null;

  const brandColor = proposal.branding.brandColor || '#2563EB';
  const depositAmount = (proposal.totalAmount * proposal.depositPercent) / 100;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {proposal.branding.logoUrl ? (
              <img src={proposal.branding.logoUrl} alt={proposal.branding.displayName} className="h-8 w-8 rounded-lg border border-[#E2E8F0] object-contain" />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold text-white" style={{ backgroundColor: brandColor }}>
                {proposal.branding.displayName.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="text-[14px] font-semibold text-[#0F172A]">{proposal.branding.displayName}</span>
          </div>
          <span className="rounded-full border border-[#E2E8F0] bg-[#F7F8FA] px-3 py-1 text-[11px] font-medium">
            {proposal.status}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
        <article className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8 space-y-6">
          <div className="border-b border-[#E2E8F0] pb-5">
            <p className="text-[12px] font-medium uppercase tracking-wider text-[#64748B]">Proposal &amp; Statement of Work</p>
            <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-[#0F172A]">{proposal.title}</h1>
            <p className="mt-1 text-[14px] text-[#64748B]">Prepared for <strong className="text-[#0F172A]">{proposal.clientName}</strong></p>
          </div>

          <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-[#334155]">{proposal.summary}</p>

          {proposal.deliverables.length > 0 && (
            <div>
              <h2 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-[#64748B]">Included Deliverables</h2>
              <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
                {proposal.deliverables.map((d, i) => (
                  <div key={`${d.title}-${i}`} className="flex items-center justify-between px-4 py-2.5 text-[13px]">
                    <span className="font-medium text-[#0F172A]">{d.title}</span>
                    {d.cost > 0 && <span className="font-mono text-[#475569]">{formatMoney(d.cost, proposal.currency)}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {proposal.exclusions.length > 0 && (
            <div className="rounded-lg bg-[#FEF2F2]/60 p-4 text-[13px]">
              <h2 className="mb-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#DC2626]">Exclusions (Out of Scope)</h2>
              <ul className="space-y-1 text-[#475569]">
                {proposal.exclusions.map((ex, i) => <li key={i}>&bull; {ex}</li>)}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-4">
            <div>
              <p className="text-[11px] font-medium uppercase text-[#64748B]">Total Project Fee</p>
              <p className="mt-1 font-mono text-[22px] font-semibold text-[#0F172A]">{formatMoney(proposal.totalAmount, proposal.currency)}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase text-[#64748B]">Deposit ({proposal.depositPercent}%)</p>
              <p className="mt-1 font-mono text-[22px] font-semibold" style={{ color: brandColor }}>{formatMoney(depositAmount, proposal.currency)}</p>
            </div>
          </div>

          {error && <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#DC2626]">{error}</div>}

          {proposal.status === 'ACCEPTED' ? (
            <div className="space-y-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 text-[13px] text-[#16A34A]">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-5 w-5" /> Proposal accepted &amp; signed
              </div>
              <p className="text-[#166534]">
                Signed by <strong>{proposal.approverName}</strong> (<em>{proposal.signatureText}</em>)
                {proposal.signedAt ? ` on ${new Date(proposal.signedAt).toLocaleString()}` : ''}.
                <span className="ml-1 inline-flex items-center gap-1"><Lock className="h-3 w-3" /> Scope v1 is locked.</span>
              </p>
              {portalUrl && (
                <a href={portalUrl} className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#15803D]">
                  Open your client portal <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          ) : proposal.status === 'DECLINED' ? (
            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-[13px] text-[#DC2626]">
              This proposal was declined. Contact {proposal.branding.displayName} for revisions.
            </div>
          ) : (
            <form onSubmit={handleAccept} className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-5">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
                <FileSignature className="h-4 w-4" style={{ color: brandColor }} />
                Accept &amp; Electronically Sign
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[13px]" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email (optional)" className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[13px]" />
              </div>
              <input required value={sig} onChange={(e) => setSig(e.target.value)} placeholder="Type your full name as your legal e-signature" className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 font-serif italic text-[14px]" />
              <div className="flex flex-wrap gap-3">
                <button type="submit" disabled={submitting} className="h-10 rounded-lg px-5 text-[13px] font-medium text-white disabled:opacity-60" style={{ backgroundColor: brandColor }}>
                  {submitting ? 'Signing...' : 'Accept & sign proposal'}
                </button>
                <button type="button" disabled={submitting} onClick={handleDecline} className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-4 text-[13px] font-medium text-[#DC2626] hover:bg-[#FEF2F2]">
                  Decline
                </button>
              </div>
            </form>
          )}
        </article>
      </main>
    </div>
  );
}
