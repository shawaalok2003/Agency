'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/src/api/client';
import { formatMoney } from '@/src/utils/currency';
import { AlertTriangle, CheckCircle2, Copy, FileText, Mail, Sparkles, UserCheck } from 'lucide-react';

interface ProjectOpt {
  id: string;
  name: string;
  clientEmail?: string;
}

interface AiDelayRow {
  projectId: string;
  projectName: string;
  level: string;
  riskScore: number;
  completionPct: number;
  budgetBurnPct: number;
  overdueTasks: number;
  blockedTasks: number;
  factors: string[];
}

interface AiDeliverable {
  title: string;
  cost: number;
}

interface AiScopeItem {
  kind: string;
  title: string;
  milestone?: string;
  cost: number;
}

interface AiAssigneeSuggestion {
  id: string;
  name: string;
  department: string;
  score: number;
  reasons: string[];
}

interface AiResult {
  title?: string;
  mode?: string;
  summary?: string;
  depositPercent?: number;
  deliverables?: AiDeliverable[];
  exclusions?: string[];
  items?: AiScopeItem[];
  decisions?: string[];
  actionItems?: string[];
  detectedCategory?: string;
  suggestions?: AiAssigneeSuggestion[];
  subject?: string;
  body?: string;
}

export default function AiCopilotView({
  projects = [],
  currency = 'INR',
}: {
  projects?: ProjectOpt[];
  currency?: string;
}) {
  const [providerLabel, setProviderLabel] = useState('Built-in Smart Engine');
  const [activeTool, setActiveTool] = useState<'proposal' | 'scope' | 'meeting' | 'assignee' | 'delay' | 'update'>('proposal');

  // Tool states
  const [brief, setBrief] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [budget, setBudget] = useState('50000');
  const [notes, setNotes] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id || '');

  const [result, setResult] = useState<AiResult | null>(null);
  const [delays, setDelays] = useState<AiDelayRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/ai/status').then(({ data }) => {
      if (active && data?.label) setProviderLabel(data.label);
    }).catch(() => {});
    api.get('/ai/delay-risk').then(({ data }) => {
      if (active) setDelays(data?.predictions || []);
    }).catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const runTool = async (fn: () => Promise<AiResult>) => {
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const data = await fn();
      setResult(data);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not generate output.');
    } finally {
      setLoading(false);
    }
  };

  const activeProjectId = selectedProjectId && projects.some((p) => p.id === selectedProjectId)
    ? selectedProjectId
    : projects[0]?.id || '';

  const saveProposalDraft = async () => {
    if (!result || !result.title) return;
    if (!clientEmail.trim() || !clientEmail.includes('@')) {
      setError('Enter a valid client email before saving the proposal draft.');
      return;
    }
    const delivSum = (result.deliverables || []).reduce((s, d) => s + (Number(d.cost) || 0), 0);
    const totalAmount = Number(budget) > 0 ? Number(budget) : delivSum;
    try {
      await api.post('/proposals', {
        title: result.title,
        clientName: clientName.trim() || 'Client',
        clientEmail: clientEmail.trim(),
        summary: result.summary || '',
        deliverables: result.deliverables || [],
        exclusions: result.exclusions || [],
        totalAmount,
        depositPercent: result.depositPercent || 50,
      });
      setNotice('Saved as draft proposal in CRM → Proposals.');
    } catch {
      setError('Could not save proposal draft.');
    }
  };

  const copyText = (txt: string) => {
    navigator.clipboard.writeText(txt);
    setNotice('Copied to clipboard.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#2563EB]" />
            <h1 className="text-[22px] font-semibold tracking-tight text-[#0F172A]">AI Copilot Studio</h1>
          </div>
          <p className="mt-1 text-[13px] text-[#64748B]">
            Engine: <span className="font-medium text-[#0F172A]">{providerLabel}</span>
          </p>
        </div>
      </div>

      {/* Tool Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'proposal', label: 'Proposal Generator', icon: FileText },
          { id: 'scope', label: 'Scope Generator', icon: Sparkles },
          { id: 'meeting', label: 'Meeting Summary', icon: FileText },
          { id: 'assignee', label: 'Assignee Suggestions', icon: UserCheck },
          { id: 'delay', label: 'Delay Predictions', icon: AlertTriangle },
          { id: 'update', label: 'Client Update Draft', icon: Mail },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTool(t.id as typeof activeTool);
                setResult(null);
                setError('');
                setNotice('');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                active
                  ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]'
                  : 'border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F7F8FA]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {error && <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#DC2626]">{error}</div>}
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-[13px] text-[#16A34A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </div>
      )}

      {/* Proposal & Scope */}
      {(activeTool === 'proposal' || activeTool === 'scope') && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3 text-[13px]">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {activeTool === 'proposal' && (
              <>
                <input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Client name" className="h-9 rounded-lg border border-[#E2E8F0] px-3" />
                <input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} placeholder="Client email (for saving draft)" className="h-9 rounded-lg border border-[#E2E8F0] px-3" />
              </>
            )}
            <input type="number" min="0" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder={`Target budget (${currency})`} className="h-9 rounded-lg border border-[#E2E8F0] px-3 font-mono" />
          </div>
          <textarea rows={3} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Describe the project goals, timeline, and deliverables..." className="w-full rounded-lg border border-[#E2E8F0] p-3" />
          <button
            type="button"
            disabled={loading}
            onClick={() =>
              runTool(() =>
                api
                  .post(activeTool === 'proposal' ? '/ai/proposal' : '/ai/scope', {
                    brief,
                    clientName,
                    budget: Number(budget) || 0,
                    totalBudget: Number(budget) || 0,
                  })
                  .then((r) => r.data)
              )
            }
            className="h-9 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {loading ? 'Generating...' : `Generate ${activeTool === 'proposal' ? 'Proposal' : 'Scope'}`}
          </button>

          {result && activeTool === 'proposal' && (
            <div className="mt-4 space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-[#0F172A]">{result.title}</h3>
                <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-[#2563EB]">{result.mode}</span>
              </div>
              <p className="text-[12px] text-[#475569]">{result.summary}</p>
              <ul className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-white text-[12px]">
                {(result.deliverables || []).map((d, i) => (
                  <li key={i} className="flex justify-between px-3 py-2">
                    <span>{d.title}</span>
                    <span className="font-mono font-medium">{formatMoney(Number(d.cost) || 0, currency)}</span>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={saveProposalDraft} className="rounded-lg bg-[#16A34A] px-3.5 py-1.5 text-[12px] font-medium text-white">
                Save as Draft Proposal
              </button>
            </div>
          )}

          {result && activeTool === 'scope' && (
            <div className="mt-4 space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-4">
              <p className="text-[12px] text-[#475569]">{result.summary}</p>
              <ul className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-white text-[12px]">
                {(result.items || []).map((it, i) => (
                  <li key={i} className="flex items-center justify-between gap-2 px-3 py-2">
                    <div>
                      <span className="mr-2 rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#2563EB]">{it.kind}</span>
                      <span>{it.title}</span>
                      {it.milestone && <span className="ml-2 text-[11px] text-[#64748B]">({it.milestone})</span>}
                    </div>
                    {Number(it.cost) > 0 && <span className="font-mono">{formatMoney(Number(it.cost), currency)}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Meeting Summary */}
      {activeTool === 'meeting' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3 text-[13px]">
          <textarea rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Paste raw meeting notes or transcript here..." className="w-full rounded-lg border border-[#E2E8F0] p-3" />
          <button
            type="button"
            disabled={loading}
            onClick={() => runTool(() => api.post('/ai/meeting-summary', { notes }).then((r) => r.data))}
            className="h-9 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
          >
            {loading ? 'Summarizing...' : 'Summarize Notes'}
          </button>
          {result && (
            <div className="mt-3 space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-4 text-[12px]">
              <div><strong className="text-[#0F172A]">Summary:</strong> {result.summary}</div>
              <div>
                <strong>Key Decisions:</strong>
                <ul className="mt-1 list-disc pl-5">{(result.decisions || []).map((d: string, i: number) => <li key={i}>{d}</li>)}</ul>
              </div>
              <div>
                <strong>Action Items:</strong>
                <ul className="mt-1 list-disc pl-5">{(result.actionItems || []).map((a: string, i: number) => <li key={i}>{a}</li>)}</ul>
              </div>
              <button type="button" onClick={() => copyText((result.actionItems || []).join('\n'))} className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px]">
                <Copy className="h-3 w-3" /> Copy action items
              </button>
            </div>
          )}
        </div>
      )}

      {/* Assignee Suggestions */}
      {activeTool === 'assignee' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3 text-[13px]">
          <div className="flex gap-2">
            <input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="e.g., Fix payment API webhook bug" className="h-9 flex-1 rounded-lg border border-[#E2E8F0] px-3" />
            <button
              type="button"
              disabled={loading}
              onClick={() => runTool(() => api.post('/ai/suggest-assignee', { taskTitle }).then((r) => r.data))}
              className="h-9 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
            >
              Suggest
            </button>
          </div>
          {result && (
            <div className="space-y-2 pt-2">
              <div className="text-[11px] text-[#64748B]">Detected category: <strong>{result.detectedCategory}</strong></div>
              {(result.suggestions || []).map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-3 text-[12px]">
                  <div>
                    <div className="font-semibold text-[#0F172A]">{s.name} <span className="font-normal text-[#64748B]">({s.department})</span></div>
                    <div className="text-[11px] text-[#64748B]">{(s.reasons || []).join(' · ')}</div>
                  </div>
                  <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#2563EB]">
                    Score {s.score}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Project Delay Predictions */}
      {activeTool === 'delay' && (
        <div className="space-y-3">
          {delays.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center text-[13px] text-[#64748B]">No active projects to score.</div>
          ) : delays.map((d) => (
            <div key={d.projectId} className="rounded-xl border border-[#E2E8F0] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[14px] font-semibold text-[#0F172A]">{d.projectName}</div>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  d.level === 'HIGH' ? 'bg-[#FEF2F2] text-[#DC2626]' : d.level === 'MEDIUM' ? 'bg-[#FFFBEB] text-[#D97706]' : 'bg-[#F0FDF4] text-[#16A34A]'
                }`}>
                  {d.level} RISK ({d.riskScore}/100)
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-4 text-[12px] text-[#64748B]">
                <span>Completion: <strong className="text-[#0F172A]">{d.completionPct}%</strong></span>
                <span>Budget burn: <strong className="text-[#0F172A]">{d.budgetBurnPct}%</strong></span>
                <span>Overdue tasks: <strong className="text-[#0F172A]">{d.overdueTasks}</strong></span>
                <span>Blocked tasks: <strong className="text-[#0F172A]">{d.blockedTasks}</strong></span>
              </div>
              <ul className="mt-2 list-disc pl-5 text-[12px] text-[#475569]">
                {(d.factors || []).map((f: string, i: number) => <li key={i}>{f}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Client Progress Update Draft */}
      {activeTool === 'update' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3 text-[13px]">
          <div className="flex gap-2">
            <select value={activeProjectId} onChange={(e) => setSelectedProjectId(e.target.value)} className="h-9 flex-1 rounded-lg border border-[#E2E8F0] px-3">
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button
              type="button"
              disabled={!activeProjectId || loading}
              onClick={() => runTool(() => api.post('/ai/client-update', { projectId: activeProjectId }).then((r) => r.data))}
              className="h-9 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8]"
            >
              Draft Update
            </button>
          </div>
          {result && (
            <div className="mt-3 space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-4 text-[12px]">
              <div className="font-semibold text-[#0F172A]">Subject: {result.subject}</div>
              <pre className="whitespace-pre-wrap rounded-lg border border-[#E2E8F0] bg-white p-3 font-sans text-[12px] text-[#0F172A]">{result.body}</pre>
              <button type="button" onClick={() => copyText(`Subject: ${result.subject}\n\n${result.body}`)} className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px]">
                <Copy className="h-3 w-3" /> Copy email draft
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
