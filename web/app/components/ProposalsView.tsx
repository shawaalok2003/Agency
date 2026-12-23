'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/src/api/client';
import { formatMoney } from '@/src/utils/currency';
import {
  CheckCircle2, Copy, ExternalLink, FileSignature, Plus, Send, Trash2, X
} from 'lucide-react';

interface Proposal {
  id: string;
  leadId?: string | null;
  title: string;
  clientName: string;
  clientEmail: string;
  summary: string;
  deliverables: Array<{ title: string; cost: number }>;
  exclusions: string[];
  totalAmount: number;
  depositPercent: number;
  currency: string;
  status: string;
  accessToken: string;
  approverName?: string | null;
  signedAt?: string | null;
  projectId?: string | null;
  createdAt: string;
}

interface Lead {
  id: string;
  name: string;
  company?: string | null;
  email?: string | null;
  value?: number | string;
}

export default function ProposalsView({ leads = [] }: { leads?: Lead[] }) {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Form state
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [summary, setSummary] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [depositPercent, setDepositPercent] = useState('50');
  const [delivLines, setDelivLines] = useState('');
  const [exclLines, setExclLines] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get('/proposals');
      setProposals(data || []);
    } catch {
      setError('Could not load proposals.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .get('/proposals')
      .then(({ data }) => {
        if (active) setProposals(data || []);
      })
      .catch(() => {
        if (active) setError('Could not load proposals.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectLead = (leadId: string) => {
    setSelectedLeadId(leadId);
    const lead = leads.find((l) => l.id === leadId);
    if (lead) {
      setTitle(`${lead.company || lead.name} — Project Proposal`);
      setClientName(lead.name);
      setClientEmail(lead.email || '');
      setTotalAmount(lead.value != null && Number(lead.value) > 0 ? String(lead.value) : '');
    } else {
      setTitle('');
      setClientName('');
      setClientEmail('');
      setTotalAmount('');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const deliverables = delivLines
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const idx = line.lastIndexOf(':');
          if (idx > 0) {
            const parsedCost = Number(line.slice(idx + 1).trim());
            if (!Number.isNaN(parsedCost)) {
              return { title: line.slice(0, idx).trim(), cost: parsedCost };
            }
          }
          return { title: line.trim(), cost: 0 };
        });
      const exclusions = exclLines.split('\n').map((l) => l.trim()).filter(Boolean);

      await api.post('/proposals', {
        leadId: selectedLeadId || null,
        title: title.trim(),
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        summary: summary.trim(),
        deliverables,
        exclusions,
        ...(totalAmount.trim() !== '' ? { totalAmount: Number(totalAmount) } : {}),
        depositPercent: Math.round(Number(depositPercent) || 0),
      });

      setShowModal(false);
      setSelectedLeadId('');
      setTitle('');
      setClientName('');
      setClientEmail('');
      setSummary('');
      setTotalAmount('');
      setDelivLines('');
      setExclLines('');
      setNotice('Proposal draft created.');
      await load();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not create proposal.');
    } finally {
      setSaving(false);
    }
  };

  const handleSend = async (id: string) => {
    setError('');
    try {
      await api.patch(`/proposals/${id}`, { status: 'SENT' });
      setNotice('Proposal marked as sent and emailed to the client.');
      await load();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not send proposal.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this proposal?')) return;
    try {
      await api.delete(`/proposals/${id}`);
      await load();
    } catch {
      setError('Could not delete proposal.');
    }
  };

  const copyLink = (p: Proposal) => {
    const url = `${window.location.origin}/proposal/${p.accessToken}`;
    navigator.clipboard.writeText(url);
    setCopiedId(p.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] pb-5">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A]">Proposals &amp; SOW E-Sign</h1>
          <p className="mt-1 text-[14px] text-[#64748B]">
            Turn any CRM lead into a signable proposal. Client acceptance auto-creates the project, locked Scope v1, and deposit invoice.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4" /> New proposal
        </button>
      </div>

      {error && <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#DC2626]">{error}</div>}
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[13px] text-[#16A34A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-sm text-[#64748B]">Loading proposals...</div>
      ) : proposals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center">
          <FileSignature className="mx-auto h-8 w-8 text-[#2563EB]" />
          <h2 className="mt-3 text-[16px] font-semibold text-[#0F172A]">No proposals yet</h2>
          <p className="mt-1 text-[13px] text-[#64748B]">Create your first proposal or convert a CRM lead to close deals faster.</p>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" /> Create proposal
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <table className="w-full min-w-[680px] text-left text-[13px]">
            <thead className="border-b border-[#E2E8F0] bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Proposal</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Total / Deposit</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {proposals.map((p) => (
                <tr key={p.id} className="hover:bg-[#F7F8FA]">
                  <td className="px-4 py-3 font-medium text-[#0F172A]">{p.title}</td>
                  <td className="px-4 py-3 text-[#64748B]">
                    <div>{p.clientName}</div>
                    <div className="text-[11px]">{p.clientEmail}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-[#0F172A]">
                    <div>{formatMoney(p.totalAmount, p.currency)}</div>
                    <div className="text-[11px] text-[#64748B]">{p.depositPercent}% deposit</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      p.status === 'ACCEPTED'
                        ? 'bg-[#F0FDF4] text-[#16A34A]'
                        : p.status === 'SENT'
                        ? 'bg-[#EFF6FF] text-[#2563EB]'
                        : p.status === 'DECLINED'
                        ? 'bg-[#FEF2F2] text-[#DC2626]'
                        : 'bg-[#F1F5F9] text-[#475569]'
                    }`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {p.projectId && (
                        <Link href={`/projects/${p.projectId}`} className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] px-2.5 py-1 text-[11px] font-medium text-[#2563EB] hover:bg-[#EFF6FF]">
                          Project <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                      {p.status === 'DRAFT' && (
                        <button type="button" onClick={() => handleSend(p.id)} className="inline-flex items-center gap-1 rounded-md bg-[#2563EB] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#1D4ED8]">
                          <Send className="h-3 w-3" /> Send
                        </button>
                      )}
                      <button type="button" onClick={() => copyLink(p)} className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] px-2.5 py-1 text-[11px] font-medium text-[#0F172A] hover:bg-[#F7F8FA]">
                        <Copy className="h-3 w-3" /> {copiedId === p.id ? 'Copied' : 'Link'}
                      </button>
                      <a href={`/proposal/${p.accessToken}`} target="_blank" rel="noopener noreferrer" className="rounded-md border border-[#E2E8F0] p-1 text-[#64748B] hover:text-[#0F172A]" title="Preview proposal">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      {p.status !== 'ACCEPTED' && (
                        <button type="button" onClick={() => handleDelete(p.id)} className="rounded-md p-1 text-[#94A3B8] hover:text-[#DC2626]" title="Delete">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Proposal Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
              <h2 className="text-[16px] font-semibold text-[#0F172A]">Create Proposal &amp; SOW</h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-[#64748B] hover:text-[#0F172A]"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="custom-scrollbar space-y-3.5 overflow-y-auto p-5 text-[13px]">
              {leads.length > 0 && (
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#0F172A]">Import from CRM Lead (optional)</label>
                  <select value={selectedLeadId} onChange={(e) => handleSelectLead(e.target.value)} className="h-9 w-full rounded-lg border border-[#E2E8F0] px-3">
                    <option value="">— Start from scratch —</option>
                    {leads.map((l) => <option key={l.id} value={l.id}>{l.name} {l.company ? `(${l.company})` : ''}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#0F172A]">Proposal title *</label>
                <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Website Redesign & Launch" className="h-9 w-full rounded-lg border border-[#E2E8F0] px-3" />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#0F172A]">Client name *</label>
                  <input required value={clientName} onChange={(e) => setClientName(e.target.value)} className="h-9 w-full rounded-lg border border-[#E2E8F0] px-3" />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#0F172A]">Client email *</label>
                  <input required type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} className="h-9 w-full rounded-lg border border-[#E2E8F0] px-3" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#0F172A]">Executive summary &amp; SOW terms *</label>
                <textarea required rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Goals, timeline, revision policy..." className="w-full rounded-lg border border-[#E2E8F0] p-2.5" />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#0F172A]">Deliverables (one per line, optional `:cost`)</label>
                <textarea rows={3} value={delivLines} onChange={(e) => setDelivLines(e.target.value)} placeholder={'Discovery & Wireframes: 2000\nUI Design & Dev: 6000'} className="w-full rounded-lg border border-[#E2E8F0] p-2.5 font-mono text-[12px]" />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#0F172A]">Exclusions (one per line, optional)</label>
                <textarea rows={2} value={exclLines} onChange={(e) => setExclLines(e.target.value)} placeholder={'Paid stock photography\nOngoing SEO copywriting'} className="w-full rounded-lg border border-[#E2E8F0] p-2.5 text-[12px]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#0F172A]">Total fee</label>
                  <input type="number" min="0" step="0.01" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} placeholder="Auto-sum deliverables" className="h-9 w-full rounded-lg border border-[#E2E8F0] px-3 font-mono" />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[#0F172A]">Deposit %</label>
                  <input type="number" min="0" max="100" value={depositPercent} onChange={(e) => setDepositPercent(e.target.value)} className="h-9 w-full rounded-lg border border-[#E2E8F0] px-3 font-mono" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="h-9 rounded-lg border border-[#E2E8F0] px-4 text-[13px] font-medium text-[#0F172A]">Cancel</button>
                <button type="submit" disabled={saving} className="h-9 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60">
                  {saving ? 'Creating...' : 'Save proposal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
