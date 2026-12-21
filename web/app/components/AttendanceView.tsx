'use client';

import ScopeLoader from '@/app/components/ScopeLoader';
import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle2, AlertCircle, RefreshCw, Users, Search } from 'lucide-react';
import { api } from '@/src/api/client';

export default function AttendanceView() {
    const [data, setData] = useState<any>({
        totalMembers: 0,
        onDutyCount: 0,
        records: [],
        roster: []
    });
    const [initialLoad, setInitialLoad] = useState(true);
    const [loading, setLoading] = useState<boolean>(true);
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');

    const fetchAttendance = async () => {
        setLoading(true);
        try {
            const res = await api.get('/checkin/company-today');
            setData(res.data);
        } catch (e) {
            console.error('Failed to load company attendance:', e);
        } finally {
            setInitialLoad(false);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAttendance();
        const interval = setInterval(fetchAttendance, 15000); // Polling every 15s for live status
        return () => clearInterval(interval);
    }, []);

    if (initialLoad) return <ScopeLoader variant="panel" label="Loading attendance..." />;

    const roster = data.roster || [];

    const filteredRoster = roster.filter((member: any) => {
        const matchesDept = departmentFilter === 'ALL' || (member.department || '').toUpperCase() === departmentFilter;
        const matchesSearch = !searchQuery.trim() ||
            member.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            member.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            member.role?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesDept && matchesSearch;
    });

    const getDepartmentBadge = (dept: string) => {
        const d = (dept || 'SALES').toUpperCase();
        if (d.includes('SALES')) return 'bg-amber-500/10 text-amber-700 border-amber-500/30';
        if (d.includes('DEV') || d.includes('TECH')) return 'bg-cyan-500/10 text-cyan-700 border-cyan-500/30';
        if (d.includes('OPS') || d.includes('OPERAT')) return 'bg-purple-500/10 text-purple-700 border-purple-500/30';
        if (d.includes('DESIGN') || d.includes('CREATIVE')) return 'bg-pink-500/10 text-pink-700 border-pink-500/30';
        return 'bg-indigo-500/10 text-indigo-700 border-indigo-500/30';
    };

    const calculateShiftDuration = (inTime: string, outTime?: string | null) => {
        if (!inTime) return '-';
        const start = new Date(inTime).getTime();
        const end = outTime ? new Date(outTime).getTime() : Date.now();
        const diff = Math.max(0, end - start);
        const hrs = Math.floor(diff / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        return `${hrs}h ${mins}m`;
    };

    return (
        <div className="@container space-y-6">
            {/* Attendance KPI Cards */}
            <div className="grid grid-cols-1 @xs:grid-cols-2 @3xl:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
                        <span>Total Team</span>
                        <Users size={16} className="text-indigo-700" />
                    </div>
                    <div className="text-2xl font-semibold text-slate-900 mt-2 tabular-nums">
                        {data.totalMembers || 0}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1">Registered members</div>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-500/30 shadow-sm">
                    <div className="flex items-center justify-between text-emerald-700 text-xs font-semibold">
                        <span className="flex items-center gap-1.5">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            Currently On Duty
                        </span>
                        <Clock size={16} className="text-emerald-700" />
                    </div>
                    <div className="text-2xl font-semibold text-emerald-700 mt-2 tabular-nums">
                        {data.onDutyCount || 0}
                    </div>
                    <div className="text-[11px] text-emerald-700 mt-1">Active right now</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
                        <span>Completed shifts</span>
                        <CheckCircle2 size={16} className="text-blue-700" />
                    </div>
                    <div className="text-2xl font-semibold text-blue-700 mt-2 tabular-nums">
                        {roster.filter((m: any) => m.status === 'CHECKED_OUT').length}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1">Checked out today</div>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between text-slate-600 text-xs font-semibold">
                        <span>Not Checked In</span>
                        <AlertCircle size={16} className="text-amber-700" />
                    </div>
                    <div className="text-2xl font-semibold text-amber-700 mt-2 tabular-nums">
                        {roster.filter((m: any) => m.status === 'NOT_CHECKED_IN').length}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-1">Pending attendance</div>
                </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
                    {[
                        { id: 'ALL', label: 'All Departments' },
                        { id: 'SALES', label: 'Sales' },
                        { id: 'DEVELOPMENT', label: 'Tech / Dev' },
                        { id: 'OPERATIONS', label: 'Operations' },
                        { id: 'MANAGEMENT', label: 'Leadership' },
                    ].map(dept => (
                        <button
                            type="button"
                            key={dept.id}
                            aria-pressed={departmentFilter === dept.id}
                            onClick={() => setDepartmentFilter(dept.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                                departmentFilter === dept.id
                                    ? 'bg-blue-600 text-white shadow-md'
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                            }`}
                        >
                            {dept.label}
                        </button>
                    ))}
                </div>

                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                    <div className="relative min-w-0 flex-1 sm:flex-none sm:w-56">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
                        <input
                            type="text"
                            aria-label="Search team members"
                            placeholder="Search team members"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-3 py-1.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 placeholder-gray-500 focus:outline-none focus:border-indigo-500"
                        />
                    </div>
                    <button type="button" onClick={fetchAttendance} disabled={loading}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
                        <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                        Refresh
                    </button>
                </div>
            </div>

            {/* Attendance Roster Table */}
            <div className="attendance-roster rounded-2xl bg-white border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                                <th className="py-3 px-4">Staff Member</th>
                                <th className="py-3 px-4">Department</th>
                                <th className="py-3 px-4">Duty Status</th>
                                <th className="py-3 px-4">Check-In Time</th>
                                <th className="py-3 px-4">Check-Out Time</th>
                                <th className="py-3 px-4 text-right">Today&apos;s Duration</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-xs">
                            {filteredRoster.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-8 text-center text-slate-600">
                                        No team members found for this filter.
                                    </td>
                                </tr>
                            ) : (
                                filteredRoster.map((m: any) => {
                                    const isOnline = m.status === 'ONLINE';
                                    const isCheckedOut = m.status === 'CHECKED_OUT';

                                    return (
                                        <tr key={m.memberId || m.email} className="hover:bg-slate-100 transition-colors">
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 shrink-0 rounded-lg bg-blue-700 flex items-center justify-center font-bold text-white text-xs border border-slate-200">
                                                        {(m.name || 'M').charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                                            {m.name}
                                                            {isOnline && (
                                                                <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400"></span>
                                                            )}
                                                        </div>
                                                        <div className="break-all text-xs text-slate-600">
                                                            {m.email}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            <td data-label="Department" className="py-3.5 px-4">
                                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getDepartmentBadge(m.department)}`}>
                                                    {m.department || 'SALES'}
                                                </span>
                                            </td>

                                            <td data-label="Duty status" className="py-3.5 px-4">
                                                {isOnline ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-700 border border-emerald-500/30">
                                                        <span className="relative flex h-1.5 w-1.5">
                                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                                                        </span>
                                                        ON DUTY
                                                    </span>
                                                ) : isCheckedOut ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-500/15 text-blue-700 border border-blue-500/30">
                                                        <CheckCircle2 size={11} />
                                                        COMPLETED
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-50 text-slate-600 border border-slate-200">
                                                        OFFLINE
                                                    </span>
                                                )}
                                            </td>

                                            <td data-label="Check-in" className="py-3.5 px-4 font-mono text-slate-600">
                                                {m.checkInAt
                                                    ? new Date(m.checkInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                                    : <span className="text-gray-600">-</span>
                                                }
                                            </td>

                                            <td data-label="Check-out" className="py-3.5 px-4 font-mono text-slate-600">
                                                {m.checkOutAt
                                                    ? new Date(m.checkOutAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                                    : <span className="text-gray-600">-</span>
                                                }
                                            </td>

                                            <td data-label="Duration" className="py-3.5 px-4 text-right font-mono font-bold text-indigo-700">
                                                {calculateShiftDuration(m.checkInAt, m.checkOutAt)}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
