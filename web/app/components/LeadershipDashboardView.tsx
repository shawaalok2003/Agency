'use client';

import React from 'react';
import Link from 'next/link';
import {
    Briefcase, Target, Users, Clock, CheckCircle2, ChevronRight,
    ArrowUpRight, ShieldCheck, MessageSquare, ClipboardList, Activity,
    Calendar, AlertCircle
} from 'lucide-react';
import CheckInWidget from './CheckInWidget';
import { formatINR } from '@/src/utils/currency';

interface LeadershipDashboardViewProps {
    user: any;
    projects: any[];
    leads: any[];
    tasks: any[];
    team: any[];
    onViewChange: (view: string) => void;
}

export default function LeadershipDashboardView({
    user,
    projects,
    leads,
    tasks,
    team,
    onViewChange
}: LeadershipDashboardViewProps) {
    const totalProjects = projects.length;
    const activeProjects = projects.filter(p => p.status === 'ACTIVE');
    const totalLeads = leads.length;
    const pipelineValue = leads.reduce((sum, l) => sum + (parseFloat(l.value) || 0), 0);
    const wonLeads = leads.filter(l => l.status === 'WON');
    const completedTasks = tasks.filter(t => t.status === 'DONE' || t.status === 'COMPLETED').length;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-700 border border-indigo-500/20">
                            <ShieldCheck size={18} />
                        </span>
                        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                            Executive Operations Dashboard
                        </h1>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                        Operations leadership for <span className="text-indigo-700 font-semibold">{user?.companyName || user?.email?.split('@')[0]?.toUpperCase()}</span> • Cross-department oversight
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => onViewChange('team_chat')}
                        className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-sm"
                    >
                        <MessageSquare size={14} />
                        <span>Inter-Team Chat</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => onViewChange('daily_tracker')}
                        className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 transition-colors"
                    >
                        <ClipboardList size={14} className="text-indigo-700" />
                        <span>My Daily Tracker</span>
                    </button>
                </div>
            </div>

            {/* Check-In Status */}
            <CheckInWidget user={user} />

            {/* Executive Operations KPIs (NO Financial Invoices - Private to Company Admin) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
                        <span>Active Projects</span>
                        <Briefcase size={16} className="text-indigo-700" />
                    </div>
                    <div className="text-2xl font-bold text-slate-900 mt-2 font-mono">
                        {activeProjects.length} / {totalProjects}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1">Delivery operations</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
                        <span>Shared Pipeline</span>
                        <Target size={16} className="text-amber-700" />
                    </div>
                    <div className="text-2xl font-bold text-amber-700 mt-2 font-mono">
                        {formatINR(pipelineValue)}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1">{totalLeads} active leads</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
                        <span>Deals Won</span>
                        <CheckCircle2 size={16} className="text-emerald-700" />
                    </div>
                    <div className="text-2xl font-bold text-emerald-700 mt-2 font-mono">
                        {wonLeads.length}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1">Conversions closed</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
                        <span>Operational Tasks</span>
                        <Activity size={16} className="text-purple-700" />
                    </div>
                    <div className="text-2xl font-bold text-purple-700 mt-2 font-mono">
                        {completedTasks} / {tasks.length}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1">Execution progress</div>
                </div>
            </div>

            {/* Two Column Layout: Projects & Leads Pipeline */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Active Projects */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 flex items-center gap-2">
                            <Briefcase size={15} className="text-indigo-700" />
                            Client Projects Overview
                        </h2>
                        <button
                            type="button"
                            onClick={() => onViewChange('projects')}
                            className="text-xs text-indigo-700 hover:text-indigo-700 font-semibold flex items-center gap-1"
                        >
                            <span>Manage All</span>
                            <ChevronRight size={13} />
                        </button>
                    </div>

                    <div className="space-y-2.5">
                        {projects.slice(0, 5).map((project) => (
                            <Link
                                key={project.id}
                                href={`/projects/${project.id}`}
                                className="block p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors group"
                            >
                                <div className="flex items-center justify-between">
                                    <div className="font-bold text-xs text-slate-900 group-hover:text-indigo-700 transition-colors truncate">
                                        {project.name}
                                    </div>
                                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 border border-indigo-500/20">
                                        {project.status || 'ACTIVE'}
                                    </span>
                                </div>
                                <div className="text-[11px] text-slate-600 mt-1 flex items-center justify-between">
                                    <span>Client: {project.clientEmail || 'Internal'}</span>
                                    <span>{project._count?.tasks ?? project.tasks?.length ?? 0} Tasks</span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Shared Organization Leads Pipeline */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 flex items-center gap-2">
                            <Target size={15} className="text-amber-700" />
                            Shared Organization Leads
                        </h2>
                        <button
                            type="button"
                            onClick={() => onViewChange('leads')}
                            className="text-xs text-amber-700 hover:text-amber-700 font-semibold flex items-center gap-1"
                        >
                            <span>Open Pipeline</span>
                            <ChevronRight size={13} />
                        </button>
                    </div>

                    <div className="space-y-2.5">
                        {leads.slice(0, 5).map((lead) => (
                            <div
                                key={lead.id}
                                className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                            >
                                <div>
                                    <div className="font-bold text-xs text-slate-900 truncate">
                                        {lead.name} {lead.company ? `(${lead.company})` : ''}
                                    </div>
                                    <div className="text-[11px] text-slate-600 mt-0.5">
                                        Assigned to: <span className="text-indigo-700">{lead.assignedToName || 'Sales Pool'}</span>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-xs font-bold text-emerald-700 font-mono">
                                        {formatINR(lead.value)}
                                    </div>
                                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-50 text-slate-600">
                                        {lead.status}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
