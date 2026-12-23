'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/src/api/client';
import { formatMoney } from '@/src/utils/currency';
import { BarChart3, Download, TrendingUp } from 'lucide-react';

interface ReportsData {
  summary: {
    activeProjects: number;
    totalRevenueCollected: number;
    totalLaborCost: number;
    leadConversionPct: number;
    taskCompletionPct: number;
  };
  monthly: Array<{ month: string; invoiced: number; collected: number; laborCost: number; profit: number }>;
  projectProfitability: Array<{ id: string; name: string; status: string; budget: number; collected: number; laborCost: number; margin: number; marginPct: number }>;
  productivity: Array<{ name: string; hoursLogged: number; tasksCompleted: number }>;
}

export default function ReportsView({ currency = 'INR' }: { currency?: string }) {
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/reports/overview')
      .then((res) => {
        if (active) setData(res.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const exportCsv = async (path: string, filename: string) => {
    try {
      const res = await api.get(path, { responseType: 'blob' });
      const href = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = href;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(href);
    } catch {
      alert(`Could not export ${filename}. Admin access is required for financial exports.`);
    }
  };

  if (loading) {
    return <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-[13px] text-[#64748B]">Loading reports...</div>;
  }
  if (!data) {
    return <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-[13px] text-[#64748B]">Unable to load report data.</div>;
  }

  const maxMonthly = Math.max(1, ...data.monthly.map((m) => Math.max(m.collected, m.laborCost)));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#0F172A]">Reports &amp; Profitability</h1>
          <p className="mt-1 text-[13px] text-[#64748B]">
            Live 6-month performance, project margin breakdown, and team productivity calculated from workspace records.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => exportCsv('/integrations/export/invoices.csv', 'scopesync-invoices.csv')}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[12px] font-medium text-[#0F172A] hover:bg-[#F7F8FA]"
          >
            <Download className="h-3.5 w-3.5 text-[#2563EB]" /> Invoices CSV
          </button>
          <button
            type="button"
            onClick={() => exportCsv('/integrations/export/time.csv', 'scopesync-time.csv')}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-[12px] font-medium text-[#0F172A] hover:bg-[#F7F8FA]"
          >
            <Download className="h-3.5 w-3.5 text-[#2563EB]" /> Time CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-[11px] text-[#64748B]">Active projects</p>
          <p className="mt-1 font-mono text-[20px] font-semibold text-[#0F172A]">{data.summary.activeProjects}</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-[11px] text-[#64748B]">Revenue collected</p>
          <p className="mt-1 font-mono text-[18px] font-semibold text-[#16A34A]">{formatMoney(data.summary.totalRevenueCollected, currency)}</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-[11px] text-[#64748B]">Labor cost logged</p>
          <p className="mt-1 font-mono text-[18px] font-semibold text-[#0F172A]">{formatMoney(data.summary.totalLaborCost, currency)}</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-[11px] text-[#64748B]">Lead win rate</p>
          <p className="mt-1 font-mono text-[20px] font-semibold text-[#2563EB]">{data.summary.leadConversionPct}%</p>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
          <p className="text-[11px] text-[#64748B]">Task completion</p>
          <p className="mt-1 font-mono text-[20px] font-semibold text-[#0F172A]">{data.summary.taskCompletionPct}%</p>
        </div>
      </div>

      {/* 6-Month Chart */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
            <BarChart3 className="h-4 w-4 text-[#2563EB]" /> Monthly Performance (Last 6 Months)
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[#64748B]">
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#2563EB]" /> Collected</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-[#CBD5E1]" /> Labor Cost</span>
          </div>
        </div>
        <div className="grid grid-cols-6 items-end gap-3 h-44 pt-4">
          {data.monthly.map((m) => (
            <div key={m.month} className="flex h-full flex-col items-center justify-end gap-1.5">
              <div className="flex w-full flex-1 items-end justify-center gap-1">
                <div
                  className="w-4 rounded-t bg-[#2563EB] transition-all"
                  style={{ height: `${Math.max(4, Math.round((m.collected / maxMonthly) * 100))}%` }}
                  title={`Collected: ${formatMoney(m.collected, currency)}`}
                />
                <div
                  className="w-4 rounded-t bg-[#CBD5E1] transition-all"
                  style={{ height: `${Math.max(4, Math.round((m.laborCost / maxMonthly) * 100))}%` }}
                  title={`Labor cost: ${formatMoney(m.laborCost, currency)}`}
                />
              </div>
              <span className="font-mono text-[10px] text-[#64748B]">{m.month.slice(2)}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Project Profitability */}
      <section className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] px-5 py-3.5 text-[14px] font-semibold text-[#0F172A]">
          <TrendingUp className="h-4 w-4 text-[#16A34A]" /> Project Profitability
        </div>
        <table className="w-full min-w-[600px] text-left text-[13px]">
          <thead className="bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            <tr>
              <th className="px-4 py-2.5">Project</th>
              <th className="px-4 py-2.5">Scope Budget</th>
              <th className="px-4 py-2.5">Collected</th>
              <th className="px-4 py-2.5">Labor Cost</th>
              <th className="px-4 py-2.5 text-right">Margin</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {data.projectProfitability.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-[12px] text-[#64748B]">No projects yet.</td></tr>
            ) : data.projectProfitability.map((p) => (
              <tr key={p.id} className="hover:bg-[#F7F8FA]">
                <td className="px-4 py-2.5 font-medium text-[#0F172A]">{p.name}</td>
                <td className="px-4 py-2.5 font-mono text-[12px]">{formatMoney(p.budget, currency)}</td>
                <td className="px-4 py-2.5 font-mono text-[12px] text-[#16A34A]">{formatMoney(p.collected, currency)}</td>
                <td className="px-4 py-2.5 font-mono text-[12px]">{formatMoney(p.laborCost, currency)}</td>
                <td className="px-4 py-2.5 text-right font-mono text-[12px]">
                  <span className={p.margin < 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'}>
                    {formatMoney(p.margin, currency)} ({p.marginPct}%)
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Productivity */}
      <section className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
        <div className="border-b border-[#E2E8F0] px-5 py-3.5 text-[14px] font-semibold text-[#0F172A]">Team Productivity</div>
        <table className="w-full min-w-[400px] text-left text-[13px]">
          <thead className="bg-[#F7F8FA] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            <tr>
              <th className="px-4 py-2.5">Member</th>
              <th className="px-4 py-2.5">Hours Logged</th>
              <th className="px-4 py-2.5 text-right">Tasks Completed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {data.productivity.length === 0 ? (
              <tr><td colSpan={3} className="px-4 py-6 text-center text-[12px] text-[#64748B]">Log time or assign tasks to track productivity.</td></tr>
            ) : data.productivity.map((r) => (
              <tr key={r.name}>
                <td className="px-4 py-2.5 font-medium text-[#0F172A]">{r.name}</td>
                <td className="px-4 py-2.5 font-mono text-[12px]">{r.hoursLogged}h</td>
                <td className="px-4 py-2.5 text-right font-mono text-[12px]">{r.tasksCompleted}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
