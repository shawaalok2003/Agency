'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/src/api/client';
import { formatMoney } from '@/src/utils/currency';
import { Bell, CalendarClock, Clock, MessageSquarePlus, X } from 'lucide-react';

interface Lead {
  id: string;
  name: string;
  company?: string | null;
  email?: string | null;
  phone?: string | null;
  value?: number | string;
  status: string;
  priority?: string | null;
  followUpAt?: string | null;
  assignedToName?: string | null;
}

interface Activity {
  id: string;
  type: string;
  message: string;
  actorName: string;
  createdAt: string;
}

const STAGES: Array<{ id: string; label: string; color: string }> = [
  { id: 'NEW', label: 'New', color: 'border-t-slate-400' },
  { id: 'DISCUSSION', label: 'Discussion', color: 'border-t-sky-500' },
  { id: 'PROPOSAL', label: 'Proposal', color: 'border-t-blue-600' },
  { id: 'WON', label: 'Won', color: 'border-t-emerald-500' },
  { id: 'LOST', label: 'Lost', color: 'border-t-rose-500' },
];

export default function CrmPipelineView({
  leads: initialLeads = [],
  currency = 'INR',
  onRefresh,
}: {
  leads?: Lead[];
  currency?: string;
  onRefresh?: () => void;
}) {
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const leads = initialLeads.map((l) => (overrides[l.id] ? { ...l, status: overrides[l.id] } : l));
  const [followups, setFollowups] = useState<Array<Lead & { overdue: boolean }>>([]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [noteText, setNoteText] = useState('');
  const [noteType, setNoteType] = useState<'NOTE' | 'CALL' | 'EMAIL' | 'FOLLOWUP'>('NOTE');
  const [followUpDate, setFollowUpDate] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/crm/followups')
      .then(({ data }) => {
        if (active) setFollowups(data || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialLeads]);

  const reloadFollowups = async () => {
    try {
      const { data } = await api.get('/crm/followups');
      setFollowups(data || []);
    } catch {}
  };

  const openLeadHistory = async (lead: Lead) => {
    setSelectedLead(lead);
    setActivities([]);
    setNoteText('');
    setError('');
    setFollowUpDate(lead.followUpAt ? new Date(lead.followUpAt).toISOString().slice(0, 10) : '');
    try {
      const { data } = await api.get(`/leads/${lead.id}/activities`);
      setActivities(data || []);
    } catch {
      setActivities([]);
      setError('Could not load lead history.');
    }
  };

  const moveLeadToStage = async (leadId: string, nextStage: string) => {
    const current = leads.find((l) => l.id === leadId);
    if (current && (current.status || 'NEW').toUpperCase() === nextStage) return;
    setError('');
    setOverrides((curr) => ({ ...curr, [leadId]: nextStage }));
    try {
      await api.patch(`/leads/${leadId}/status`, { status: nextStage });
      if (selectedLead?.id === leadId) {
        setSelectedLead((prev) => (prev ? { ...prev, status: nextStage } : prev));
      }
      await onRefresh?.();
      await reloadFollowups();
    } catch {
      setError('Could not update lead stage.');
    } finally {
      setOverrides((curr) => {
        const copy = { ...curr };
        delete copy[leadId];
        return copy;
      });
    }
  };

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !noteText.trim()) return;
    setError('');
    try {
      const { data } = await api.post(`/leads/${selectedLead.id}/activities`, {
        type: noteType,
        message: noteText.trim(),
        followUpAt: followUpDate ? new Date(followUpDate).toISOString() : null,
      });
      setActivities((curr) => [data, ...curr]);
      setNoteText('');
      await reloadFollowups();
      onRefresh?.();
    } catch {
      setError('Could not save activity note.');
    }
  };

  return (
    <div className="space-y-5">
      {error && (
        <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#DC2626]">
          {error}
        </div>
      )}

      {/* Follow-up Reminders Strip */}
      {followups.length > 0 && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <div className="mb-2.5 flex items-center gap-2 text-[12px] font-semibold text-[#0F172A]">
            <Bell className="h-3.5 w-3.5 text-[#D97706]" />
            Scheduled Follow-ups ({followups.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {followups.slice(0, 6).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => openLeadHistory(f)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[12px] transition-colors ${
                  f.overdue
                    ? 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]'
                    : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#0F172A] hover:bg-[#EFF6FF]'
                }`}
              >
                <CalendarClock className="h-3.5 w-3.5" />
                <span className="font-medium">{f.name}</span>
                <span className="text-[11px] opacity-80">
                  {f.followUpAt ? new Date(f.followUpAt).toLocaleDateString() : ''}
                  {f.overdue ? ' (Overdue)' : ''}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Drag-and-Drop Kanban Columns */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {STAGES.map((stage) => {
          const items = leads.filter((l) => (l.status || 'NEW').toUpperCase() === stage.id);
          const stageSum = items.reduce((s, l) => s + (Number(l.value) || 0), 0);
          return (
            <div
              key={stage.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragId) {
                  moveLeadToStage(dragId, stage.id);
                  setDragId(null);
                }
              }}
              className={`flex min-h-[280px] flex-col rounded-xl border border-[#E2E8F0] border-t-2 bg-[#F7F8FA] p-2.5 ${stage.color}`}
            >
              <div className="mb-2.5 flex items-center justify-between px-1">
                <div>
                  <span className="text-[12px] font-semibold text-[#0F172A]">{stage.label}</span>
                  <span className="ml-1.5 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                    {items.length}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-[#64748B]">
                  {formatMoney(stageSum, currency)}
                </span>
              </div>

              <div className="flex-1 space-y-2">
                {items.map((lead) => (
                  <div
                    key={lead.id}
                    draggable
                    onDragStart={() => setDragId(lead.id)}
                    onClick={() => openLeadHistory(lead)}
                    className="cursor-grab rounded-lg border border-[#E2E8F0] bg-white p-3 transition-shadow hover:shadow-sm active:cursor-grabbing"
                  >
                    <div className="text-[13px] font-medium text-[#0F172A]">{lead.name}</div>
                    {lead.company && <div className="text-[11px] text-[#64748B]">{lead.company}</div>}
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="font-mono font-semibold text-[#0F172A]">
                        {formatMoney(Number(lead.value) || 0, currency)}
                      </span>
                      {lead.priority && (
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          lead.priority === 'HIGH'
                            ? 'bg-[#FEF2F2] text-[#DC2626]'
                            : lead.priority === 'LOW'
                            ? 'bg-[#F1F5F9] text-[#64748B]'
                            : 'bg-[#EFF6FF] text-[#2563EB]'
                        }`}>
                          {lead.priority}
                        </span>
                      )}
                    </div>
                    {lead.followUpAt && (
                      <div className="mt-1.5 flex items-center gap-1 text-[10px] text-[#64748B]">
                        <Clock className="h-3 w-3" /> Follow-up: {new Date(lead.followUpAt).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                ))}
                {items.length === 0 && (
                  <div className="rounded-lg border border-dashed border-[#CBD5E1] py-6 text-center text-[11px] text-[#94A3B8]">
                    Drop lead here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Lead History Drawer Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-md flex-col border-l border-[#E2E8F0] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
              <div>
                <h3 className="text-[15px] font-semibold text-[#0F172A]">{selectedLead.name}</h3>
                <p className="text-[12px] text-[#64748B]">
                  {selectedLead.company || 'Direct lead'}
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <label htmlFor="lead-stage-select" className="text-[11px] font-medium text-[#64748B]">Stage:</label>
                  <select
                    id="lead-stage-select"
                    value={(selectedLead.status || 'NEW').toUpperCase()}
                    onChange={(e) => moveLeadToStage(selectedLead.id, e.target.value)}
                    className="h-7 rounded-md border border-[#E2E8F0] bg-white px-2 text-[11px] font-medium text-[#0F172A]"
                  >
                    {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="rounded-md p-1 text-[#64748B] hover:bg-[#F7F8FA] hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddActivity} className="space-y-2.5 border-b border-[#E2E8F0] p-4 text-[12px]">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={noteType}
                  onChange={(e) => setNoteType(e.target.value as typeof noteType)}
                  className="h-8 rounded-lg border border-[#E2E8F0] px-2"
                >
                  <option value="NOTE">Note</option>
                  <option value="CALL">Call</option>
                  <option value="EMAIL">Email</option>
                  <option value="FOLLOWUP">Follow-up</option>
                </select>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="h-8 rounded-lg border border-[#E2E8F0] px-2"
                  title="Next follow-up reminder date"
                />
              </div>
              <textarea
                rows={2}
                required
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Log call outcome, objection, or next step..."
                className="w-full rounded-lg border border-[#E2E8F0] p-2"
              />
              <button
                type="submit"
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] text-[12px] font-medium text-white hover:bg-[#1D4ED8]"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" /> Save to history
              </button>
            </form>

            <div className="custom-scrollbar flex-1 space-y-2.5 overflow-y-auto p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                Activity Timeline
              </div>
              {activities.length === 0 ? (
                <p className="text-[12px] text-[#64748B]">No history recorded yet for this lead.</p>
              ) : (
                activities.map((a) => (
                  <div key={a.id} className="rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-3 text-[12px]">
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#2563EB]">
                        {a.type}
                      </span>
                      <span className="text-[10px] text-[#64748B]">
                        {new Date(a.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[#0F172A]">{a.message}</p>
                    <p className="mt-1 text-[10px] text-[#64748B]">by {a.actorName}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
