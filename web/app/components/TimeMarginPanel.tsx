'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { api } from '@/src/api/client';
import { formatMoney } from '@/src/utils/currency';
import { Clock, Play, Plus, Square, Trash2 } from 'lucide-react';

interface TimeEntry {
  id: string;
  userName: string;
  description?: string | null;
  startedAt: string;
  endedAt?: string | null;
  durationSeconds: number;
  hourlyRate: number;
  billable: boolean;
  cost: number;
}

interface Summary {
  totalHours: number;
  billableHours: number;
  totalLaborCost: number;
  scopeBudget: number;
  budgetRemaining: number;
  budgetUsedPct: number;
  marginStatus: 'HEALTHY' | 'AT_RISK' | 'OVER_BUDGET' | 'NO_BUDGET';
}

const fmtDuration = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export default function TimeMarginPanel({ projectId, currency }: { projectId: string; currency: string }) {
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [activeTimer, setActiveTimer] = useState<TimeEntry | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [tickSec, setTickSec] = useState(0);
  const [description, setDescription] = useState('');
  const [hourlyRate, setHourlyRate] = useState('75');
  const [manualHours, setManualHours] = useState('1');
  const [manualMinutes, setManualMinutes] = useState('0');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/projects/${projectId}/time`);
      setEntries(data.entries || []);
      setActiveTimer(data.activeTimer || null);
      setSummary(data.summary || null);
      if (data.activeTimer) {
        setTickSec(Math.max(0, Math.floor((Date.now() - new Date(data.activeTimer.startedAt).getTime()) / 1000)));
      }
    } catch {
      setError('Could not load time tracking data.');
    }
  }, [projectId]);

  useEffect(() => {
    let active = true;
    api
      .get(`/projects/${projectId}/time`)
      .then(({ data }) => {
        if (!active) return;
        setEntries(data.entries || []);
        setActiveTimer(data.activeTimer || null);
        setSummary(data.summary || null);
        if (data.activeTimer) {
          setTickSec(Math.max(0, Math.floor((Date.now() - new Date(data.activeTimer.startedAt).getTime()) / 1000)));
        }
      })
      .catch(() => {
        if (active) setError('Could not load time tracking data.');
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  useEffect(() => {
    if (!activeTimer) return;
    const t = setInterval(() => {
      setTickSec(Math.max(0, Math.floor((Date.now() - new Date(activeTimer.startedAt).getTime()) / 1000)));
    }, 1000);
    return () => clearInterval(t);
  }, [activeTimer]);

  const handleStart = async () => {
    setError('');
    try {
      await api.post(`/projects/${projectId}/time/start`, {
        description: description.trim() || 'Project work',
        hourlyRate: Number(hourlyRate) || 0,
        billable: true,
      });
      setDescription('');
      await load();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not start timer.');
    }
  };

  const handleStop = async () => {
    if (!activeTimer) return;
    setError('');
    try {
      await api.post(`/projects/${projectId}/time/${activeTimer.id}/stop`, {});
      await load();
    } catch {
      setError('Could not stop timer.');
    }
  };

  const handleManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post(`/projects/${projectId}/time`, {
        description: description.trim() || 'Logged work',
        hours: Number(manualHours) || 0,
        minutes: Number(manualMinutes) || 0,
        hourlyRate: Number(hourlyRate) || 0,
        billable: true,
      });
      setDescription('');
      await load();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not log time.');
    }
  };

  const handleDelete = async (entryId: string) => {
    setError('');
    try {
      await api.delete(`/projects/${projectId}/time/${entryId}`);
      await load();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not delete time entry.');
    }
  };

  const barColor =
    summary?.marginStatus === 'OVER_BUDGET'
      ? '#DC2626'
      : summary?.marginStatus === 'AT_RISK'
      ? '#D97706'
      : summary?.marginStatus === 'NO_BUDGET'
      ? '#64748B'
      : '#16A34A';

  return (
    <div className="space-y-6">
      {error && <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#DC2626]">{error}</div>}

      {/* Live Budget Used vs Remaining */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Budget Used vs. Remaining</h2>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            summary?.marginStatus === 'OVER_BUDGET'
              ? 'bg-[#FEF2F2] text-[#DC2626]'
              : summary?.marginStatus === 'AT_RISK'
              ? 'bg-[#FFFBEB] text-[#D97706]'
              : summary?.marginStatus === 'NO_BUDGET'
              ? 'bg-[#F1F5F9] text-[#475569]'
              : 'bg-[#F0FDF4] text-[#16A34A]'
          }`}>
            {summary?.marginStatus?.replace('_', ' ') || 'HEALTHY'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-[#F7F8FA] p-3">
            <p className="text-[11px] text-[#64748B]">Scope budget</p>
            <p className="mt-1 font-mono text-[16px] font-semibold text-[#0F172A]">{formatMoney(summary?.scopeBudget || 0, currency)}</p>
          </div>
          <div className="rounded-lg bg-[#F7F8FA] p-3">
            <p className="text-[11px] text-[#64748B]">Labor cost logged</p>
            <p className="mt-1 font-mono text-[16px] font-semibold text-[#0F172A]">{formatMoney(summary?.totalLaborCost || 0, currency)}</p>
          </div>
          <div className="rounded-lg bg-[#F7F8FA] p-3">
            <p className="text-[11px] text-[#64748B]">Remaining</p>
            <p className="mt-1 font-mono text-[16px] font-semibold" style={{ color: barColor }}>{formatMoney(summary?.budgetRemaining || 0, currency)}</p>
          </div>
          <div className="rounded-lg bg-[#F7F8FA] p-3">
            <p className="text-[11px] text-[#64748B]">Billable hours</p>
            <p className="mt-1 font-mono text-[16px] font-semibold text-[#0F172A]">{summary?.billableHours || 0}h</p>
          </div>
        </div>

        <div>
          <div className="mb-1 flex justify-between text-[11px] text-[#64748B]">
            <span>Budget burn</span>
            <span className="font-mono">{summary?.budgetUsedPct || 0}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
            <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, summary?.budgetUsedPct || 0)}%`, backgroundColor: barColor }} />
          </div>
        </div>
      </section>

      {/* Live Timer + Manual Entry */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
            <Clock className="h-4 w-4 text-[#2563EB]" /> Track Time
          </div>
          {activeTimer && (
            <div className="flex items-center gap-3 rounded-lg bg-[#EFF6FF] px-3 py-1.5 text-[13px] font-mono font-semibold text-[#2563EB]">
              <span>{fmtDuration(tickSec)}</span>
              <button type="button" onClick={handleStop} className="inline-flex items-center gap-1 rounded bg-[#DC2626] px-2.5 py-1 text-[11px] font-sans font-medium text-white hover:bg-red-700">
                <Square className="h-3 w-3" /> Stop
              </button>
            </div>
          )}
        </div>

        <form onSubmit={handleManual} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What are you working on?" className="h-9 rounded-lg border border-[#E2E8F0] px-3 text-[13px] sm:col-span-5" />
          <input type="number" min="0" value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} placeholder={`Rate (${currency}/h)`} className="h-9 rounded-lg border border-[#E2E8F0] px-3 font-mono text-[12px] sm:col-span-2" />
          <input type="number" min="0" value={manualHours} onChange={(e) => setManualHours(e.target.value)} placeholder="Hrs" className="h-9 rounded-lg border border-[#E2E8F0] px-2 font-mono text-[12px] sm:col-span-1" />
          <input type="number" min="0" max="59" value={manualMinutes} onChange={(e) => setManualMinutes(e.target.value)} placeholder="Min" className="h-9 rounded-lg border border-[#E2E8F0] px-2 font-mono text-[12px] sm:col-span-1" />
          <div className="flex gap-2 sm:col-span-3">
            {!activeTimer && (
              <button type="button" onClick={handleStart} className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-[#16A34A] px-3 text-[12px] font-medium text-white hover:bg-[#15803D]">
                <Play className="h-3 w-3" /> Start
              </button>
            )}
            <button type="submit" className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-[#2563EB] px-3 text-[12px] font-medium text-white hover:bg-[#1D4ED8]">
              <Plus className="h-3 w-3" /> Log
            </button>
          </div>
        </form>
      </section>

      {/* Time Entries Table */}
      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
        <table className="w-full min-w-[540px] text-left text-[13px]">
          <thead className="border-b border-[#E2E8F0] bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            <tr>
              <th className="px-4 py-2.5">Description</th>
              <th className="px-4 py-2.5">Member</th>
              <th className="px-4 py-2.5">Duration</th>
              <th className="px-4 py-2.5 text-right">Cost</th>
              <th className="px-4 py-2.5 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {entries.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-[12px] text-[#64748B]">No time logged yet.</td></tr>
            ) : entries.map((e) => (
              <tr key={e.id} className="hover:bg-[#F7F8FA]">
                <td className="px-4 py-2.5 font-medium text-[#0F172A]">{e.description || 'Work session'}</td>
                <td className="px-4 py-2.5 text-[#64748B]">{e.userName}</td>
                <td className="px-4 py-2.5 font-mono text-[12px]">{!e.endedAt ? 'Running...' : fmtDuration(e.durationSeconds)}</td>
                <td className="px-4 py-2.5 text-right font-mono text-[12px]">{formatMoney(e.cost, currency)}</td>
                <td className="px-4 py-2.5 text-right">
                  <button type="button" onClick={() => handleDelete(e.id)} className="text-[#94A3B8] hover:text-[#DC2626]" aria-label="Delete entry">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
