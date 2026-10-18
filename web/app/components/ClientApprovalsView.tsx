'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
    CheckCircle2, AlertCircle, Clock, ExternalLink, Copy, Check,
    Search, Filter, Plus, FileText, Globe, Layers, ArrowUpRight,
    RefreshCw, Trash2, ShieldCheck, ChevronRight, MessageSquare,
    AlertTriangle, Sparkles, Folder
} from 'lucide-react';
import { api } from '@/src/api/client';

export interface ApprovalRecord {
    id: string;
    deliverableId: string;
    action: 'APPROVE' | 'REQUEST_CHANGES';
    comments?: string | null;
    performedBy: string;
    ipAddress?: string | null;
    userAgent?: string | null;
    createdAt: string;
}

export interface DeliverableItem {
    id: string;
    projectId: string;
    version: number;
    fileUrl: string;
    notes?: string | null;
    createdAt: string;
    approvals?: ApprovalRecord[];
    project?: {
        id: string;
        name: string;
        clientEmail?: string | null;
        clientAccessParam?: string | null;
        status?: string;
    };
}

interface ClientApprovalsViewProps {
    projects: any[];
    onRefresh: () => Promise<void> | void;
    onOpenProjectModal?: () => void;
}

export default function ClientApprovalsView({
    projects,
    onRefresh,
    onOpenProjectModal,
}: ClientApprovalsViewProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED'>('ALL');
    const [projectFilter, setProjectFilter] = useState<string>('ALL');
    const [copiedTokenId, setCopiedTokenId] = useState<string | null>(null);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [uploadProjectId, setUploadProjectId] = useState('');
    const [uploadFileUrl, setUploadFileUrl] = useState('');
    const [uploadNotes, setUploadNotes] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Flatten deliverables across all projects and attach project details
    const allDeliverables: DeliverableItem[] = useMemo(() => {
        const list: DeliverableItem[] = [];
        projects.forEach(p => {
            if (p.deliverables && Array.isArray(p.deliverables)) {
                p.deliverables.forEach((d: any) => {
                    list.push({
                        ...d,
                        project: {
                            id: p.id,
                            name: p.name,
                            clientEmail: p.clientEmail,
                            clientAccessParam: p.clientAccessParam,
                            status: p.status,
                        }
                    });
                });
            }
        });

        // Sort by deliverable createdAt descending
        return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, [projects]);

    // Compute key metrics
    const metrics = useMemo(() => {
        let total = allDeliverables.length;
        let approved = 0;
        let changesRequested = 0;
        let pending = 0;

        allDeliverables.forEach(d => {
            const approvals = d.approvals || [];
            if (approvals.length === 0) {
                pending++;
            } else {
                // Latest approval decision
                const sortedApprovals = [...approvals].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                const latest = sortedApprovals[0];
                if (latest.action === 'APPROVE') {
                    approved++;
                } else if (latest.action === 'REQUEST_CHANGES') {
                    changesRequested++;
                } else {
                    pending++;
                }
            }
        });

        return { total, approved, changesRequested, pending };
    }, [allDeliverables]);

    // Filter deliverables
    const filteredDeliverables = useMemo(() => {
        return allDeliverables.filter(d => {
            const approvals = d.approvals || [];
            const sortedApprovals = [...approvals].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            const latest = sortedApprovals[0];

            // Status filter
            if (statusFilter === 'APPROVED') {
                if (!latest || latest.action !== 'APPROVE') return false;
            } else if (statusFilter === 'CHANGES_REQUESTED') {
                if (!latest || latest.action !== 'REQUEST_CHANGES') return false;
            } else if (statusFilter === 'PENDING') {
                if (latest && (latest.action === 'APPROVE' || latest.action === 'REQUEST_CHANGES')) return false;
            }

            // Project filter
            if (projectFilter !== 'ALL' && d.projectId !== projectFilter) {
                return false;
            }

            // Search query
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const matchProject = d.project?.name?.toLowerCase().includes(q);
                const matchEmail = d.project?.clientEmail?.toLowerCase().includes(q);
                const matchNotes = d.notes?.toLowerCase().includes(q);
                const matchComments = d.approvals?.some(a => a.comments?.toLowerCase().includes(q));
                const matchVersion = `v${d.version}`.includes(q);
                if (!matchProject && !matchEmail && !matchNotes && !matchComments && !matchVersion) {
                    return false;
                }
            }

            return true;
        });
    }, [allDeliverables, statusFilter, projectFilter, searchQuery]);

    const handleCopyClientPortal = (token?: string | null, id?: string) => {
        if (!token) return;
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const portalUrl = `${origin}/client/access/${token}`;
        navigator.clipboard.writeText(portalUrl);
        setCopiedTokenId(id || token);
        setTimeout(() => setCopiedTokenId(null), 2500);
    };

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await onRefresh();
        } finally {
            setTimeout(() => setIsRefreshing(false), 400);
        }
    };

    const handleUploadSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!uploadProjectId || !uploadFileUrl) return;
        setIsUploading(true);
        try {
            await api.post(`/projects/${uploadProjectId}/deliverables`, {
                fileUrl: uploadFileUrl,
                notes: uploadNotes || undefined,
            });
            setIsUploadModalOpen(false);
            setUploadFileUrl('');
            setUploadNotes('');
            setUploadProjectId('');
            await onRefresh();
        } catch (err: any) {
            alert(err.response?.data?.error || err.message || 'Failed to upload deliverable');
        } finally {
            setIsUploading(false);
        }
    };

    const handleDeleteDeliverable = async (deliverableId: string, version: number) => {
        if (confirm(`Are you sure you want to delete deliverable v${version} and its approval history?`)) {
            try {
                await api.delete(`/deliverables/${deliverableId}`);
                await onRefresh();
            } catch (err: any) {
                alert(err.response?.data?.error || 'Failed to delete deliverable');
            }
        }
    };

    return (
        <div className="space-y-6">
            {/* Action Bar & Quick Overview */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                            <ShieldCheck size={16} />
                        </span>
                        <h2 className="text-xl font-bold text-white tracking-tight">Milestone Audit Log</h2>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Live Portal Sync
                        </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                        Cryptographic audit timestamps, client IP addresses, and revision requests from your client portals.
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        className="px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-gray-300 hover:text-white border border-white/[0.08] text-xs font-medium flex items-center gap-1.5 transition-all disabled:opacity-50"
                        title="Refresh Approvals"
                    >
                        <RefreshCw size={13} className={isRefreshing ? 'animate-spin text-indigo-400' : ''} />
                        Refresh
                    </button>

                    <button
                        onClick={() => {
                            if (projects.length > 0) {
                                setUploadProjectId(projects[0].id);
                            }
                            setIsUploadModalOpen(true);
                        }}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-indigo-600/20 transition-all active:scale-95"
                    >
                        <Plus size={15} /> Upload Deliverable
                    </button>
                </div>
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-[#0a0f1d] border border-white/[0.08] relative overflow-hidden group hover:border-indigo-500/30 transition-all">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-gray-400">Total Deliverables</span>
                        <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                            <Layers size={16} />
                        </div>
                    </div>
                    <div className="text-2xl font-extrabold text-white">{metrics.total}</div>
                    <div className="text-[11px] text-gray-500 mt-1">Across {projects.length} client projects</div>
                </div>

                <div className="p-4 rounded-2xl bg-[#0a0f1d] border border-white/[0.08] relative overflow-hidden group hover:border-emerald-500/30 transition-all">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-gray-400">Approved Sign-Offs</span>
                        <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <CheckCircle2 size={16} />
                        </div>
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-400">{metrics.approved}</div>
                    <div className="text-[11px] text-gray-500 mt-1">Milestones fully signed off</div>
                </div>

                <div className="p-4 rounded-2xl bg-[#0a0f1d] border border-white/[0.08] relative overflow-hidden group hover:border-rose-500/30 transition-all">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-gray-400">Revisions Requested</span>
                        <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
                            <AlertCircle size={16} />
                        </div>
                    </div>
                    <div className="text-2xl font-extrabold text-rose-400">{metrics.changesRequested}</div>
                    <div className="text-[11px] text-gray-500 mt-1">Feedback awaiting new version</div>
                </div>

                <div className="p-4 rounded-2xl bg-[#0a0f1d] border border-white/[0.08] relative overflow-hidden group hover:border-amber-500/30 transition-all">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-gray-400">Awaiting Sign-off</span>
                        <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            <Clock size={16} />
                        </div>
                    </div>
                    <div className="text-2xl font-extrabold text-amber-400">{metrics.pending}</div>
                    <div className="text-[11px] text-gray-500 mt-1">Pending review in client portal</div>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="bg-[#0a0f1d] border border-white/[0.08] rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                {/* Status Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                    <button
                        onClick={() => setStatusFilter('ALL')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                            statusFilter === 'ALL'
                                ? 'bg-indigo-600 text-white shadow-md'
                                : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
                        }`}
                    >
                        All <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">{metrics.total}</span>
                    </button>
                    <button
                        onClick={() => setStatusFilter('PENDING')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                            statusFilter === 'PENDING'
                                ? 'bg-amber-600 text-white shadow-md'
                                : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
                        }`}
                    >
                        <Clock size={12} /> Pending <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">{metrics.pending}</span>
                    </button>
                    <button
                        onClick={() => setStatusFilter('APPROVED')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                            statusFilter === 'APPROVED'
                                ? 'bg-emerald-600 text-white shadow-md'
                                : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
                        }`}
                    >
                        <CheckCircle2 size={12} /> Approved <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">{metrics.approved}</span>
                    </button>
                    <button
                        onClick={() => setStatusFilter('CHANGES_REQUESTED')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                            statusFilter === 'CHANGES_REQUESTED'
                                ? 'bg-rose-600 text-white shadow-md'
                                : 'text-gray-400 hover:text-white hover:bg-white/[0.04]'
                        }`}
                    >
                        <AlertCircle size={12} /> Revisions <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">{metrics.changesRequested}</span>
                    </button>
                </div>

                {/* Search & Project Filter */}
                <div className="flex items-center gap-3 flex-wrap md:flex-nowrap">
                    {/* Project Selector */}
                    <div className="relative min-w-[160px] flex-1 md:flex-initial">
                        <select
                            value={projectFilter}
                            onChange={(e) => setProjectFilter(e.target.value)}
                            className="w-full bg-white/[0.04] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-indigo-500 appearance-none pr-8 cursor-pointer"
                        >
                            <option value="ALL" className="bg-[#0a0f1d] text-white">All Projects ({projects.length})</option>
                            {projects.map(p => (
                                <option key={p.id} value={p.id} className="bg-[#0a0f1d] text-white">
                                    {p.name}
                                </option>
                            ))}
                        </select>
                        <Folder size={12} className="absolute right-3 top-3 text-gray-500 pointer-events-none" />
                    </div>

                    {/* Search Input */}
                    <div className="relative flex-1 md:w-64">
                        <Search size={14} className="absolute left-3.5 top-2.5 text-gray-500" />
                        <input
                            type="text"
                            placeholder="Search deliverables, notes..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-white/[0.04] border border-white/[0.1] rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
                        />
                    </div>
                </div>
            </div>

            {/* Deliverables Audit Feed */}
            {filteredDeliverables.length === 0 ? (
                <div className="p-12 rounded-2xl bg-[#0a0f1d] border border-dashed border-white/[0.1] text-center space-y-4">
                    <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center mx-auto">
                        <Layers size={26} />
                    </div>
                    <div className="max-w-md mx-auto">
                        <h3 className="text-base font-bold text-white mb-1">
                            {allDeliverables.length === 0 ? 'No Deliverables Uploaded Yet' : 'No Matching Deliverables Found'}
                        </h3>
                        <p className="text-xs text-gray-400">
                            {allDeliverables.length === 0
                                ? 'Upload deliverable links (Figma, Google Drive, preview builds) to any project. Share the Client Portal link, and client sign-offs will appear here live with cryptographic timestamps and IP stamps.'
                                : 'Try adjusting your search query or switching the status filter tab above.'}
                        </p>
                    </div>

                    {allDeliverables.length === 0 && (
                        <div className="pt-2 flex justify-center gap-3">
                            {projects.length > 0 ? (
                                <button
                                    onClick={() => {
                                        setUploadProjectId(projects[0].id);
                                        setIsUploadModalOpen(true);
                                    }}
                                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all"
                                >
                                    <Plus size={15} /> Upload First Deliverable
                                </button>
                            ) : onOpenProjectModal ? (
                                <button
                                    onClick={onOpenProjectModal}
                                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all"
                                >
                                    <Plus size={15} /> Create First Project
                                </button>
                            ) : null}
                        </div>
                    )}
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredDeliverables.map(deliverable => {
                        const approvals = deliverable.approvals || [];
                        const sortedApprovals = [...approvals].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                        const latestApproval = sortedApprovals[0];

                        const isApproved = latestApproval?.action === 'APPROVE';
                        const isChangesRequested = latestApproval?.action === 'REQUEST_CHANGES';
                        const isPending = !latestApproval;

                        const portalUrl = deliverable.project?.clientAccessParam
                            ? `${typeof window !== 'undefined' ? window.location.origin : ''}/client/access/${deliverable.project.clientAccessParam}`
                            : null;

                        return (
                            <div
                                key={deliverable.id}
                                className="p-5 md:p-6 rounded-2xl bg-[#0a0f1d] border border-white/[0.08] hover:border-white/[0.15] transition-all shadow-md group relative overflow-hidden"
                            >
                                {/* Top Banner / Status Line */}
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/[0.06]">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-extrabold text-sm shrink-0">
                                            v{deliverable.version}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h3 className="font-bold text-white text-base">
                                                    v{deliverable.version} Deliverable Package
                                                </h3>
                                                <span className="text-[11px] font-semibold text-gray-400">
                                                    for{' '}
                                                    <Link
                                                        href={`/projects/${deliverable.projectId}`}
                                                        className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2"
                                                    >
                                                        {deliverable.project?.name || 'Project'}
                                                    </Link>
                                                </span>
                                            </div>
                                            <div className="text-[11px] text-gray-500 mt-0.5 flex items-center gap-2 flex-wrap">
                                                <span>Uploaded {new Date(deliverable.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                                                {deliverable.project?.clientEmail && (
                                                    <span>• Client: <strong className="text-gray-400">{deliverable.project.clientEmail}</strong></span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Decision Status Badge */}
                                    <div className="flex items-center gap-2 self-start md:self-auto">
                                        {isApproved && (
                                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5 shadow-sm">
                                                <CheckCircle2 size={14} /> SIGNED OFF & APPROVED
                                            </span>
                                        )}
                                        {isChangesRequested && (
                                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 flex items-center gap-1.5 shadow-sm">
                                                <AlertCircle size={14} /> REVISION REQUESTED
                                            </span>
                                        )}
                                        {isPending && (
                                            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1.5 shadow-sm">
                                                <Clock size={14} /> AWAITING CLIENT REVIEW
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Body / Deliverable Assets & Notes */}
                                <div className="py-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="md:col-span-2 space-y-2">
                                        <div className="text-xs text-gray-400">
                                            <span className="text-gray-500 uppercase tracking-wider text-[10px] font-bold block mb-1">Scope & Milestone Notes</span>
                                            <p className="text-gray-200 text-xs bg-white/[0.02] border border-white/[0.04] p-3 rounded-xl leading-relaxed">
                                                {deliverable.notes || 'No description notes provided with this version upload.'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-2 flex flex-col justify-between">
                                        <div>
                                            <span className="text-gray-500 uppercase tracking-wider text-[10px] font-bold block mb-1">Deliverable Asset</span>
                                            <a
                                                href={deliverable.fileUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center justify-between w-full p-2.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 hover:text-indigo-200 text-xs font-semibold transition-all group/btn"
                                            >
                                                <span className="truncate max-w-[190px]">{deliverable.fileUrl}</span>
                                                <ExternalLink size={13} className="shrink-0 ml-1 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
                                            </a>
                                        </div>

                                        {portalUrl && (
                                            <div className="pt-2">
                                                <span className="text-gray-500 uppercase tracking-wider text-[10px] font-bold block mb-1">Client Portal Review Link</span>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopyClientPortal(deliverable.project?.clientAccessParam, deliverable.id)}
                                                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[11px] text-gray-300 font-medium flex items-center justify-center gap-1.5 transition-colors"
                                                    >
                                                        {copiedTokenId === deliverable.id ? (
                                                            <>
                                                                <Check size={12} className="text-emerald-400" />
                                                                <span className="text-emerald-400 font-bold">Copied Portal Link!</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Copy size={12} className="text-gray-400" />
                                                                <span>Copy Portal URL</span>
                                                            </>
                                                        )}
                                                    </button>
                                                    <a
                                                        href={portalUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-gray-400 hover:text-white"
                                                        title="Open Client Portal in New Tab"
                                                    >
                                                        <ExternalLink size={13} />
                                                    </a>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Audit Trail Logs */}
                                {sortedApprovals.length > 0 ? (
                                    <div className="mt-2 pt-3 border-t border-white/[0.06] space-y-2.5">
                                        <div className="text-[10px] uppercase font-bold text-gray-500 tracking-wider flex items-center gap-1.5">
                                            <ShieldCheck size={12} className="text-indigo-400" /> Client Audit Trail History ({sortedApprovals.length})
                                        </div>

                                        <div className="space-y-2">
                                            {sortedApprovals.map((audit) => {
                                                const auditIsApprove = audit.action === 'APPROVE';
                                                return (
                                                    <div
                                                        key={audit.id}
                                                        className={`p-3 rounded-xl border text-xs ${
                                                            auditIsApprove
                                                                ? 'bg-emerald-950/20 border-emerald-500/20'
                                                                : 'bg-rose-950/20 border-rose-500/20'
                                                        }`}
                                                    >
                                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px]">
                                                            <div className="flex items-center gap-2">
                                                                <span className={`font-bold flex items-center gap-1 ${
                                                                    auditIsApprove ? 'text-emerald-400' : 'text-rose-400'
                                                                }`}>
                                                                    {auditIsApprove ? (
                                                                        <>
                                                                            <CheckCircle2 size={12} /> Approved
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <AlertCircle size={12} /> Revision Requested
                                                                        </>
                                                                    )}
                                                                </span>
                                                                <span className="text-gray-500">•</span>
                                                                <span className="text-gray-400 font-medium">By {audit.performedBy}</span>
                                                            </div>

                                                            <div className="flex items-center gap-3 text-gray-500 text-[10px]">
                                                                {audit.ipAddress && (
                                                                    <span className="flex items-center gap-1 font-mono">
                                                                        <Globe size={10} /> IP: {audit.ipAddress}
                                                                    </span>
                                                                )}
                                                                <span>
                                                                    {new Date(audit.createdAt).toLocaleString('en-IN', {
                                                                        dateStyle: 'medium',
                                                                        timeStyle: 'medium'
                                                                    })}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {audit.comments && (
                                                            <div className="mt-2 text-gray-300 text-xs bg-black/30 p-2.5 rounded-lg border border-white/5 flex items-start gap-2">
                                                                <MessageSquare size={13} className="text-gray-400 shrink-0 mt-0.5" />
                                                                <div>
                                                                    <span className="text-[10px] text-gray-500 block font-bold mb-0.5">Client Remarks:</span>
                                                                    <span className="italic">"{audit.comments}"</span>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="mt-2 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-gray-500">
                                        <div className="flex items-center gap-1.5 text-amber-400/80">
                                            <Clock size={13} /> No client sign-off action taken yet. Client will see "Approve" & "Request Changes" buttons in their portal.
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteDeliverable(deliverable.id, deliverable.version)}
                                            className="text-gray-500 hover:text-red-400 p-1 rounded-lg transition-colors"
                                            title="Delete this deliverable"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Modal: Upload New Deliverable */}
            {isUploadModalOpen && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-[#0a0f1d] border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl p-6 animate-in fade-in zoom-in-95">
                        <div className="flex justify-between items-center mb-5 pb-3 border-b border-white/[0.08]">
                            <div>
                                <h3 className="text-base font-bold text-white">Upload Deliverable for Client Approval</h3>
                                <p className="text-xs text-gray-400 mt-0.5">Push milestone package to client portal for official sign-off.</p>
                            </div>
                            <button
                                onClick={() => setIsUploadModalOpen(false)}
                                className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleUploadSubmit} className="space-y-4">
                            <div>
                                <label className="text-xs text-gray-400 block mb-1">Target Project *</label>
                                <select
                                    required
                                    value={uploadProjectId}
                                    onChange={(e) => setUploadProjectId(e.target.value)}
                                    className="w-full bg-white/[0.04] border border-white/[0.1] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                                >
                                    <option value="" disabled className="bg-[#0a0f1d]">Select project...</option>
                                    {projects.map(p => (
                                        <option key={p.id} value={p.id} className="bg-[#0a0f1d]">
                                            {p.name} {p.clientEmail ? `(${p.clientEmail})` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-xs text-gray-400 block mb-1">Deliverable Asset Link (URL) *</label>
                                <input
                                    required
                                    type="url"
                                    placeholder="https://www.figma.com/file/... or Drive/Loom link"
                                    value={uploadFileUrl}
                                    onChange={(e) => setUploadFileUrl(e.target.value)}
                                    className="w-full bg-white/[0.04] border border-white/[0.1] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="text-xs text-gray-400 block mb-1">Milestone Scope / Version Notes</label>
                                <textarea
                                    rows={3}
                                    placeholder="Summarize the features, deliverables, or bug fixes included in this milestone build..."
                                    value={uploadNotes}
                                    onChange={(e) => setUploadNotes(e.target.value)}
                                    className="w-full bg-white/[0.04] border border-white/[0.1] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 resize-none"
                                />
                            </div>

                            <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsUploadModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-400 hover:text-white hover:bg-white/[0.05]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isUploading}
                                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 transition-all disabled:opacity-50 flex items-center gap-2"
                                >
                                    {isUploading ? (
                                        <>
                                            <RefreshCw size={13} className="animate-spin" /> Uploading...
                                        </>
                                    ) : (
                                        <>
                                            <Plus size={14} /> Upload Package
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
