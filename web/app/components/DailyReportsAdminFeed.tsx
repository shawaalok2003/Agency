'use client';

import ScopeLoader from '@/app/components/ScopeLoader';
import React, { useState, useEffect } from 'react';
import {
    ClipboardList, Users, Phone, Calendar, Target, DollarSign,
    CheckCircle, MessageSquare, AlertCircle, ExternalLink,
    Filter, RefreshCw, Send, ShieldCheck
} from 'lucide-react';
import { api } from '@/src/api/client';
import { formatINR } from '@/src/utils/currency';

interface DailyReportsAdminFeedProps {
    user: any;
    onViewChange?: (view: string) => void;
}

export default function DailyReportsAdminFeed({ user, onViewChange }: DailyReportsAdminFeedProps) {
    const [reports, setReports] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [departmentFilter, setDepartmentFilter] = useState('ALL');
    const [feedbackInputs, setFeedbackInputs] = useState<Record<string, string>>({});
    const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

    useEffect(() => {
        fetchReports();
    }, []);

    const fetchReports = async () => {
        setLoading(true);
        try {
            const { data } = await api.get('/daily-reports');
            setReports(data || []);
        } catch (err) {
            console.error('Failed to fetch daily reports for admin:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleAdminFeedback = async (reportId: string, status: string) => {
        setActionLoadingId(reportId);
        try {
            const feedback = feedbackInputs[reportId] || undefined;
            await api.patch(`/daily-reports/${reportId}`, {
                status,
                adminFeedback: feedback
            });
            await fetchReports();
            setFeedbackInputs(prev => ({ ...prev, [reportId]: '' }));
        } catch (err: any) {
            alert(err.response?.data?.error || 'Failed to update report status');
        } finally {
            setActionLoadingId(null);
        }
    };

    const filteredReports = departmentFilter === 'ALL'
        ? reports
        : reports.filter(r => (r.department || 'SALES').toUpperCase() === departmentFilter);

    // Compute live company-wide totals
    const totalCalls = reports.reduce((acc, r) => acc + (r.callsMade || 0), 0);
    const totalMeetings = reports.reduce((acc, r) => acc + (r.meetingsBooked || 0), 0);
    const totalLeads = reports.reduce((acc, r) => acc + (r.leadsContacted || 0), 0);
    const totalRevenue = reports.reduce((acc, r) => acc + (parseFloat(r.dealsClosedValue) || 0), 0);

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-700 text-[11px] font-bold border border-cyan-500/20 uppercase tracking-wide flex items-center gap-1">
                            <ShieldCheck size={13} /> COMPANY ADMIN OVERSIGHT • {user?.companyName || user?.email?.split('@')[0]?.toUpperCase()}
                        </span>
                        <span className="text-slate-600 text-xs">•</span>
                        <span className="text-xs text-slate-600 font-mono">{user?.email}</span>
                    </div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                        <ClipboardList className="text-indigo-700" /> Team Daily Task Trackers &amp; Work Updates
                    </h1>
                    <p className="text-xs md:text-sm text-slate-600 mt-0.5">
                        Live stream of sales outreach, operations milestones, closed deals, and blockers across all departments.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={fetchReports}
                        className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 transition-colors"
                        title="Refresh Stream"
                    >
                        <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                    </button>
                    {onViewChange && (
                        <button
                            onClick={() => onViewChange('team')}
                            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md transition-all"
                        >
                            Manage Team Members
                        </button>
                    )}
                </div>
            </div>

            {/* Aggregated Company Metrics Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
                <div className="bg-white border border-slate-200 p-5 rounded-2xl">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">Total Submissions</div>
                    <div className="text-3xl font-extrabold text-slate-900 font-mono">{reports.length}</div>
                    <div className="text-xs text-slate-600 mt-1">Daily tracker reports received</div>
                </div>

                <div className="bg-white border border-slate-200 p-5 rounded-2xl">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">Outreach Calls Made</div>
                    <div className="text-3xl font-extrabold text-emerald-700 font-mono">{totalCalls}</div>
                    <div className="text-xs text-slate-600 mt-1">Logged by sales representatives</div>
                </div>

                <div className="bg-white border border-slate-200 p-5 rounded-2xl">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">Meetings &amp; Demos</div>
                    <div className="text-3xl font-extrabold text-purple-700 font-mono">{totalMeetings}</div>
                    <div className="text-xs text-slate-600 mt-1">Client pitches conducted</div>
                </div>

                <div className="bg-white border border-slate-200 p-5 rounded-2xl">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">Closed Deals Value</div>
                    <div className="text-3xl font-extrabold text-amber-700 font-mono">{formatINR(totalRevenue)}</div>
                    <div className="text-xs text-slate-600 mt-1">Reported revenue contributions</div>
                </div>
            </div>

            {/* Department Filter Tabs */}
            <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-200">
                    {['ALL', 'SALES', 'OPERATIONS', 'DEVELOPMENT', 'DESIGN', 'MANAGEMENT'].map(dept => (
                        <button
                            key={dept}
                            onClick={() => setDepartmentFilter(dept)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                departmentFilter === dept
                                    ? 'bg-blue-600 text-white shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                            }`}
                        >
                            {dept}
                        </button>
                    ))}
                </div>

                <span className="text-xs text-slate-600">
                    Showing <strong>{filteredReports.length}</strong> updates
                </span>
            </div>

            {/* Reports List */}
            {loading && !reports.length ? <ScopeLoader variant="panel" label="Loading reports..." /> : filteredReports.length === 0 ? (
                <div className="p-16 rounded-2xl bg-white border border-dashed border-slate-200 text-center">
                    <ClipboardList size={40} className="text-gray-600 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-slate-900 mb-1">No Daily Reports Submitted Yet</h3>
                    <p className="text-xs text-slate-600 max-w-sm mx-auto mb-4">
                        When your team members (e.g. Sales reps or Operations) submit their daily tasks and lead updates, they will appear here in real-time.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredReports.map((report) => {
                        const dept = (report.department || 'SALES').toUpperCase();
                        const deptBadgeStyles: Record<string, string> = {
                            SALES: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30',
                            OPERATIONS: 'bg-amber-500/10 text-amber-700 border-amber-500/30',
                            DEVELOPMENT: 'bg-indigo-500/10 text-indigo-700 border-indigo-500/30',
                            DESIGN: 'bg-purple-500/10 text-purple-700 border-purple-500/30',
                            MANAGEMENT: 'bg-cyan-500/10 text-cyan-700 border-cyan-500/30'
                        };

                        return (
                            <div
                                key={report.id}
                                className="p-6 rounded-2xl bg-white border border-slate-200 hover:border-slate-200 transition-all space-y-4"
                            >
                                {/* Top Header */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-bold flex items-center justify-center text-sm shadow">
                                            {(report.userName || report.userEmail || 'U').charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-slate-900 text-sm">{report.userName}</span>
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${deptBadgeStyles[dept] || 'bg-gray-500/10 text-slate-600 border-gray-500/20'}`}>
                                                    {dept}
                                                </span>
                                                <span className="text-[10px] text-slate-600 uppercase font-mono">
                                                    ({report.userRole})
                                                </span>
                                            </div>
                                            <div className="text-xs text-slate-600 font-mono">
                                                {report.userEmail}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <span className="text-xs font-mono text-slate-600">
                                            {new Date(report.date || report.createdAt).toLocaleDateString('en-IN', {
                                                weekday: 'short',
                                                month: 'short',
                                                day: 'numeric'
                                            })} • {new Date(report.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border uppercase tracking-wider ${
                                            report.status === 'REVIEWED'
                                                ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30'
                                                : report.status === 'ACKNOWLEDGED'
                                                    ? 'bg-blue-500/10 text-blue-700 border-blue-500/30'
                                                    : 'bg-amber-500/10 text-amber-700 border-amber-500/30'
                                        }`}>
                                            {report.status}
                                        </span>
                                    </div>
                                </div>

                                {/* Quantitative Stats */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                                        <div className="text-[10px] text-slate-600 uppercase font-semibold">Calls Made</div>
                                        <div className="text-base font-extrabold text-emerald-700 font-mono">{report.callsMade || 0}</div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                                        <div className="text-[10px] text-slate-600 uppercase font-semibold">Meetings Booked</div>
                                        <div className="text-base font-extrabold text-purple-700 font-mono">{report.meetingsBooked || 0}</div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                                        <div className="text-[10px] text-slate-600 uppercase font-semibold">Leads Contacted</div>
                                        <div className="text-base font-extrabold text-indigo-700 font-mono">{report.leadsContacted || 0}</div>
                                    </div>
                                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                                        <div className="text-[10px] text-slate-600 uppercase font-semibold">Deals Closed</div>
                                        <div className="text-base font-extrabold text-amber-700 font-mono">{formatINR(report.dealsClosedValue || 0)}</div>
                                    </div>
                                </div>

                                {/* Tasks Text */}
                                <div>
                                    <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                                        Tasks &amp; Milestones Logged:
                                    </div>
                                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                                        {report.tasksCompleted}
                                    </div>
                                </div>

                                {/* Blockers Alert */}
                                {report.blockers && (
                                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-500/20 flex items-start gap-2 text-xs text-amber-700">
                                        <AlertCircle size={15} className="text-amber-700 shrink-0 mt-0.5" />
                                        <div>
                                            <strong className="text-amber-700">Blocker / Assistance Required:</strong> {report.blockers}
                                        </div>
                                    </div>
                                )}

                                {/* Proof URL */}
                                {report.proofUrl && (
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-slate-600">Work Evidence Proof:</span>
                                        <a
                                            href={report.proofUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="px-3 py-1 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 font-semibold text-xs border border-indigo-500/20 inline-flex items-center gap-1.5 transition-colors"
                                        >
                                            <ExternalLink size={12} /> View Submission Proof
                                        </a>
                                    </div>
                                )}

                                {/* Admin Feedback & Quick Action Box */}
                                <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                                    <input
                                        type="text"
                                        placeholder={report.adminFeedback ? `Current Feedback: "${report.adminFeedback}"` : 'Write feedback or instructions for this member...'}
                                        value={feedbackInputs[report.id] || ''}
                                        onChange={(e) => setFeedbackInputs({ ...feedbackInputs, [report.id]: e.target.value })}
                                        className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-gray-500 focus:outline-none focus:border-indigo-500"
                                    />

                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            disabled={actionLoadingId === report.id}
                                            onClick={() => handleAdminFeedback(report.id, 'ACKNOWLEDGED')}
                                            className="px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
                                        >
                                            Acknowledge
                                        </button>
                                        <button
                                            disabled={actionLoadingId === report.id}
                                            onClick={() => handleAdminFeedback(report.id, 'REVIEWED')}
                                            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-md flex items-center gap-1.5"
                                        >
                                            <CheckCircle size={13} />
                                            <span>Mark Reviewed &amp; Save Feedback</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
