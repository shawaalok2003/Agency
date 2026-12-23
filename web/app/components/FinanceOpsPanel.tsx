'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/src/api/client';
import { formatMoney } from '@/src/utils/currency';
import { Calendar, CheckCircle2, MessageCircle, Play, Repeat, Trash2 } from 'lucide-react';

interface RecurringRow {
  id: string;
  projectId: string;
  amount: number;
  currency: string;
  interval: string;
  nextRunAt: string;
  lastRunAt?: string | null;
}

interface ProjectOpt {
  id: string;
  name: string;
}

interface IntegrationStatus {
  gstConfigured?: boolean;
  upiConfigured?: boolean;
  githubTokenConfigured?: boolean;
  whatsappCloudConfigured?: boolean;
  googleCalendarTwoWayConfigured?: boolean;
}

export default function FinanceOpsPanel({ projects = [] }: { projects?: ProjectOpt[] }) {
  const [rows, setRows] = useState<RecurringRow[]>([]);
  const [status, setStatus] = useState<IntegrationStatus | null>(null);
  const [projectId, setProjectId] = useState(projects[0]?.id || '');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [interval, setInterval] = useState<'WEEKLY' | 'MONTHLY' | 'QUARTERLY'>('MONTHLY');
  const [nextRunAt, setNextRunAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [waPhone, setWaPhone] = useState('');
  const [waMessage, setWaMessage] = useState('Hi! Your latest project update and invoice are ready in ScopeSync.');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/finance/recurring').catch(() => ({ data: [] })),
      api.get('/finance/integrations-status').catch(() => ({ data: null })),
      api.get('/workspace/settings').catch(() => ({ data: null })),
    ]).then(([r, s, ws]) => {
      if (!active) return;
      setRows(r.data || []);
      setStatus(s.data || null);
      if (ws?.data?.currency) setCurrency(ws.data.currency);
    });
    return () => {
      active = false;
    };
  }, []);

  const refresh = async () => {
    const { data } = await api.get('/finance/recurring');
    setRows(data || []);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await api.post('/finance/recurring', {
        projectId,
        amount: Number(amount),
        interval,
        nextRunAt: new Date(nextRunAt).toISOString(),
        currency,
      });
      setAmount('');
      setNotice('Recurring invoice schedule saved.');
      await refresh();
    } catch {
      setError('Could not create recurring invoice schedule.');
    }
  };

  const handleRunDue = async () => {
    setError('');
    try {
      const { data } = await api.post('/finance/recurring/run-due', {});
      setNotice(`Generated ${data.generatedCount} due draft invoice(s).`);
      await refresh();
    } catch {
      setError('Could not run due recurring invoices.');
    }
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/finance/recurring/${id}`);
    await refresh();
  };

  const downloadWorkspaceCalendar = async () => {
    const res = await api.get('/integrations/calendar/workspace.ics', { responseType: 'blob' });
    const href = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = href;
    a.download = 'scopesync-workspace-calendar.ics';
    a.click();
    URL.revokeObjectURL(href);
  };

  const handleWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/integrations/whatsapp/draft', { phone: waPhone, message: waMessage });
      window.open(data.waLink, '_blank', 'noopener,noreferrer');
    } catch {
      setError('Enter a valid phone number with country code.');
    }
  };

  const badges = [
    { label: 'GSTIN Configured', ok: status?.gstConfigured },
    { label: 'UPI Link Ready', ok: status?.upiConfigured },
    { label: 'GitHub Token', ok: status?.githubTokenConfigured },
    { label: 'WhatsApp Cloud API', ok: status?.whatsappCloudConfigured },
    { label: 'Google Calendar 2-Way', ok: status?.googleCalendarTwoWayConfigured },
  ];

  return (
    <div className="max-w-3xl space-y-6 pt-4">
      {error && <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#DC2626]">{error}</div>}
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-[13px] text-[#16A34A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </div>
      )}

      {/* Integration Readiness Status */}
      {status && (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
          <h3 className="text-[14px] font-semibold text-[#0F172A]">Connected Capabilities Status</h3>
          <div className="flex flex-wrap gap-2">
            {badges.map((b) => (
              <span
                key={b.label}
                className={`rounded-full border px-3 py-1 text-[11px] font-medium ${
                  b.ok
                    ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]'
                    : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#64748B]'
                }`}
              >
                {b.ok ? '● ' : '○ '}
                {b.label}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-[#64748B]">
            Items marked ○ work in zero-cost mode (`.ics` export, `wa.me` click-to-chat, public GitHub repos, built-in Smart AI) until optional API credentials are added to `server/.env`.
          </p>
        </section>
      )}

      {/* Recurring Invoices */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
            <Repeat className="h-4 w-4 text-[#2563EB]" /> Recurring Invoices
          </div>
          <button
            type="button"
            onClick={handleRunDue}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-3 text-[11px] font-medium text-[#0F172A] hover:bg-[#EFF6FF]"
          >
            <Play className="h-3 w-3 text-[#2563EB]" /> Run Due Now
          </button>
        </div>

        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-2 sm:grid-cols-12 text-[12px]">
          <select required value={projectId} onChange={(e) => setProjectId(e.target.value)} className="h-9 rounded-lg border border-[#E2E8F0] px-2 sm:col-span-4">
            <option value="">Select project...</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input required type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" className="h-9 rounded-lg border border-[#E2E8F0] px-2 font-mono sm:col-span-2" />
          <select value={interval} onChange={(e) => setInterval(e.target.value as typeof interval)} className="h-9 rounded-lg border border-[#E2E8F0] px-2 sm:col-span-2">
            <option value="WEEKLY">Weekly</option>
            <option value="MONTHLY">Monthly</option>
            <option value="QUARTERLY">Quarterly</option>
          </select>
          <input required type="date" value={nextRunAt} onChange={(e) => setNextRunAt(e.target.value)} className="h-9 rounded-lg border border-[#E2E8F0] px-2 sm:col-span-2" />
          <button type="submit" className="h-9 rounded-lg bg-[#2563EB] px-3 font-medium text-white hover:bg-[#1D4ED8] sm:col-span-2">Add</button>
        </form>

        {rows.length > 0 && (
          <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
            {rows.map((r) => (
              <div key={r.id} className="flex items-center justify-between px-3.5 py-2.5 text-[12px]">
                <div>
                  <span className="font-mono font-semibold text-[#0F172A]">{formatMoney(r.amount, r.currency)}</span>
                  <span className="ml-2 text-[#64748B]">{r.interval} · Next: {new Date(r.nextRunAt).toLocaleDateString()}</span>
                </div>
                <button type="button" onClick={() => handleDelete(r.id)} className="text-[#94A3B8] hover:text-[#DC2626]" aria-label="Delete schedule">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Workspace Calendar .ics + WhatsApp Quick Notify */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
            <Calendar className="h-4 w-4 text-[#2563EB]" /> Workspace Calendar Export
          </div>
          <p className="text-[12px] text-[#64748B]">Export all project task deadlines as a single `.ics` file for Google Calendar, Apple Calendar, or Outlook.</p>
          <button
            type="button"
            onClick={downloadWorkspaceCalendar}
            className="h-9 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-4 text-[12px] font-medium text-[#0F172A] hover:bg-[#EFF6FF]"
          >
            Download Workspace .ics
          </button>
        </section>

        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
            <MessageCircle className="h-4 w-4 text-[#16A34A]" /> WhatsApp Quick Notify
          </div>
          <form onSubmit={handleWhatsApp} className="space-y-2 text-[12px]">
            <input required value={waPhone} onChange={(e) => setWaPhone(e.target.value)} placeholder="+91 9876543210" className="h-8 w-full rounded-lg border border-[#E2E8F0] px-2.5" />
            <input required value={waMessage} onChange={(e) => setWaMessage(e.target.value)} className="h-8 w-full rounded-lg border border-[#E2E8F0] px-2.5" />
            <button type="submit" className="h-8 rounded-lg bg-[#16A34A] px-3 text-[12px] font-medium text-white">Open WhatsApp</button>
          </form>
        </section>
      </div>
    </div>
  );
}
