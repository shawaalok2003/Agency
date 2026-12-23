'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/src/api/client';
import { CalendarOff, Check, Shield, Users, X } from 'lucide-react';

interface WorkloadRow {
  id: string;
  name: string;
  email: string;
  department: string;
  role: string;
  onLeave: boolean;
  openTasks: number;
  overdueTasks: number;
  completedTasks: number;
  loggedHours: number;
  utilizationPct: number;
  loadLevel: string;
}

interface LeaveRow {
  id: string;
  userName: string;
  userEmail: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  reviewedBy?: string | null;
}

interface PermissionsMatrix {
  roles: string[];
  matrix: Array<{ module: string; permissions: boolean[] }>;
}

export default function TeamOpsView({ isAdmin = true }: { isAdmin?: boolean }) {
  const [workload, setWorkload] = useState<WorkloadRow[]>([]);
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [perms, setPerms] = useState<PermissionsMatrix | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/team/workload').catch(() => ({ data: [] })),
      api.get('/leave-requests').catch(() => ({ data: [] })),
      api.get('/team/permissions').catch(() => ({ data: null })),
    ]).then(([w, l, p]) => {
      if (!active) return;
      setWorkload(w.data || []);
      setLeaves(l.data || []);
      setPerms(p.data || null);
    });
    return () => {
      active = false;
    };
  }, []);

  const refreshLeaves = async () => {
    const { data } = await api.get('/leave-requests');
    setLeaves(data || []);
  };

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await api.post('/leave-requests', { startDate, endDate, reason: reason.trim() });
      setStartDate('');
      setEndDate('');
      setReason('');
      setNotice('Leave request submitted.');
      await refreshLeaves();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not submit leave request.');
    }
  };

  const handleDecision = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setError('');
    try {
      await api.patch(`/leave-requests/${id}`, { status });
      await refreshLeaves();
      const { data: wl } = await api.get('/team/workload');
      setWorkload(wl || []);
    } catch {
      setError('Could not update leave request.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2E8F0] pb-4">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#0F172A]">Team Workload, Leaves &amp; Permissions</h1>
        <p className="mt-1 text-[13px] text-[#64748B]">
          Balance task load across members, review leave requests, and inspect workspace role permissions.
        </p>
      </div>

      {error && <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#DC2626]">{error}</div>}
      {notice && <div role="status" className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-[13px] text-[#16A34A]">{notice}</div>}

      {/* Workload Table */}
      <section className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] px-5 py-3.5 text-[14px] font-semibold text-[#0F172A]">
          <Users className="h-4 w-4 text-[#2563EB]" /> Team Workload
        </div>
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead className="bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            <tr>
              <th className="px-4 py-2.5">Member</th>
              <th className="px-4 py-2.5">Department</th>
              <th className="px-4 py-2.5">Open / Overdue</th>
              <th className="px-4 py-2.5">Logged Hours</th>
              <th className="px-4 py-2.5">Capacity</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {workload.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-[12px] text-[#64748B]">No team members added yet.</td></tr>
            ) : workload.map((m) => (
              <tr key={m.id} className="hover:bg-[#F7F8FA]">
                <td className="px-4 py-2.5">
                  <div className="font-medium text-[#0F172A]">{m.name}</div>
                  <div className="text-[11px] text-[#64748B]">{m.email}</div>
                </td>
                <td className="px-4 py-2.5 text-[12px] text-[#64748B]">{m.department}</td>
                <td className="px-4 py-2.5 font-mono text-[12px]">
                  {m.openTasks} / <span className={m.overdueTasks > 0 ? 'text-[#DC2626] font-semibold' : ''}>{m.overdueTasks}</span>
                </td>
                <td className="px-4 py-2.5 font-mono text-[12px]">{m.loggedHours}h</td>
                <td className="px-4 py-2.5 w-40">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${m.utilizationPct}%`,
                        backgroundColor: m.loadLevel === 'OVERLOADED' ? '#DC2626' : m.loadLevel === 'BUSY' ? '#D97706' : '#16A34A',
                      }}
                    />
                  </div>
                </td>
                <td className="px-4 py-2.5">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    m.onLeave ? 'bg-[#FFFBEB] text-[#D97706]' : m.loadLevel === 'OVERLOADED' ? 'bg-[#FEF2F2] text-[#DC2626]' : 'bg-[#F0FDF4] text-[#16A34A]'
                  }`}>
                    {m.onLeave ? 'ON LEAVE' : m.loadLevel}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Leave Requests */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
          <CalendarOff className="h-4 w-4 text-[#2563EB]" /> Leave Requests
        </div>
        <form onSubmit={handleSubmitLeave} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <input required type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 rounded-lg border border-[#E2E8F0] px-3 text-[12px] sm:col-span-3" />
          <input required type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 rounded-lg border border-[#E2E8F0] px-3 text-[12px] sm:col-span-3" />
          <input required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for leave" className="h-9 rounded-lg border border-[#E2E8F0] px-3 text-[12px] sm:col-span-4" />
          <button type="submit" className="h-9 rounded-lg bg-[#2563EB] px-3 text-[12px] font-medium text-white hover:bg-[#1D4ED8] sm:col-span-2">Request</button>
        </form>

        {leaves.length > 0 && (
          <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
            {leaves.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[12px]">
                <div>
                  <span className="font-medium text-[#0F172A]">{l.userName}</span>
                  <span className="ml-2 text-[#64748B]">
                    {new Date(l.startDate).toLocaleDateString()} → {new Date(l.endDate).toLocaleDateString()}
                  </span>
                  <div className="text-[11px] text-[#64748B]">{l.reason}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    l.status === 'APPROVED' ? 'bg-[#F0FDF4] text-[#16A34A]' : l.status === 'REJECTED' ? 'bg-[#FEF2F2] text-[#DC2626]' : 'bg-[#FFFBEB] text-[#D97706]'
                  }`}>
                    {l.status}
                  </span>
                  {isAdmin && l.status === 'PENDING' && (
                    <>
                      <button type="button" onClick={() => handleDecision(l.id, 'APPROVED')} className="rounded bg-[#16A34A] p-1 text-white" aria-label="Approve"><Check className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => handleDecision(l.id, 'REJECTED')} className="rounded bg-[#DC2626] p-1 text-white" aria-label="Reject"><X className="h-3.5 w-3.5" /></button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Role Permissions Matrix */}
      {perms && (
        <section className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] px-5 py-3.5 text-[14px] font-semibold text-[#0F172A]">
            <Shield className="h-4 w-4 text-[#2563EB]" /> Role Permissions Matrix
          </div>
          <table className="w-full min-w-[540px] text-left text-[12px]">
            <thead className="bg-[#F7F8FA] text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-4 py-2.5">Module</th>
                {perms.roles.map((r) => <th key={r} className="px-4 py-2.5 text-center">{r}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {perms.matrix.map((row) => (
                <tr key={row.module}>
                  <td className="px-4 py-2.5 font-medium text-[#0F172A]">{row.module}</td>
                  {row.permissions.map((ok, i) => (
                    <td key={i} className="px-4 py-2.5 text-center">
                      {ok ? <span className="font-semibold text-[#16A34A]">✓</span> : <span className="text-[#CBD5E1]">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
