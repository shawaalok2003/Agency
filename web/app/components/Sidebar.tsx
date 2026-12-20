'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
    LayoutGrid, Briefcase, CheckSquare, Calendar, Target,
    Users, ExternalLink, Receipt, CreditCard,
    TrendingUp, UserCheck, Clock, Settings,
    MessageSquare, ClipboardList, Menu, X, LogOut,
    ArrowLeftRight, BookOpen, Sparkles
} from 'lucide-react';

interface SidebarProps {
    user?: any;
    onSignOut?: () => void;
    currentView?: string;
    onViewChange?: (view: string) => void;
    currentProjectName?: string;
    counts?: {
        projects?: number;
        leads?: number;
        tasks?: number;
        invoices?: number;
        approvals?: number;
        team?: number;
    };
}

export default function Sidebar({
    user,
    onSignOut,
    currentView = 'dashboard',
    onViewChange,
    currentProjectName,
    counts = {}
}: SidebarProps) {
    const [isOpen, setIsOpen] = useState(false);
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        setIsOpen(false);
    }, [pathname, currentView]);

    const userRole = (user?.role || 'TEAM_MEMBER').toUpperCase();
    const userDept = (user?.department || (userRole === 'SALES' ? 'SALES' : (userRole === 'DEVELOPER' ? 'DEVELOPMENT' : 'MANAGEMENT'))).toUpperCase();
    const isCompanyAdmin = Boolean(user && (userRole === 'ADMIN' || userRole === 'OWNER'));
    const isTech = !isCompanyAdmin && (userDept === 'DEVELOPMENT' || userDept === 'TECH_DEV' || userDept === 'TECH' || userRole === 'DEVELOPER');
    const isLeadership = !isCompanyAdmin && (userDept === 'MANAGEMENT' || userDept === 'LEADERSHIP');
    const isCreativeOrOps = !isCompanyAdmin && (userDept === 'DESIGN' || userDept === 'CREATIVE' || userDept === 'OPERATIONS' || userRole === 'DESIGNER' || userRole === 'OPERATIONS');

    let navSections: Array<{ title: string; items: any[] }> = [];

    if (isCompanyAdmin) {
        navSections = [
            {
                title: 'OVERVIEW',
                items: [
                    { id: 'dashboard', label: 'Overview', icon: LayoutGrid },
                    { id: 'projects', label: 'Projects', icon: Briefcase, badge: counts.projects },
                    { id: 'tasks', label: 'Tasks', icon: CheckSquare, badge: counts.tasks },
                    { id: 'calendar', label: 'Calendar', icon: Calendar },
                ]
            },
            {
                title: 'CRM & CLIENTS',
                items: [
                    { id: 'sales_dashboard', label: 'Sales Overview', icon: TrendingUp },
                    { id: 'leads', label: 'Leads Pipeline', icon: Target, badge: counts.leads },
                    { id: 'contacts', label: 'Clients', icon: Users },
                    { id: 'approvals', label: 'Approvals', icon: Clock, badge: counts.approvals },
                    { id: 'portal_preview', label: 'Client Portal', icon: ExternalLink, tag: 'Live' },
                ]
            },
            {
                title: 'FINANCE',
                items: [
                    { id: 'finance', label: 'Invoices', icon: Receipt, badge: counts.invoices },
                    { id: 'payments', label: 'Payments', icon: CreditCard },
                ]
            },
            {
                title: 'TEAM & REPORTS',
                items: [
                    { id: 'team', label: 'Team', icon: UserCheck, badge: counts.team },
                    { id: 'attendance', label: 'Attendance', icon: Clock },
                    { id: 'daily_reports_feed', label: 'Reports', icon: ClipboardList },
                    { id: 'team_chat', label: 'Team Chat', icon: MessageSquare },
                ]
            },
            {
                title: 'SETTINGS',
                items: [
                    { id: 'settings', label: 'Settings', icon: Settings },
                    { id: 'onboarding', label: 'Setup Guide', icon: Sparkles },
                    { id: 'docs', label: 'Documentation', icon: BookOpen },
                ]
            }
        ];
    } else if (isTech) {
        navSections = [
            {
                title: 'ENGINEERING',
                items: [
                    { id: 'tech_dashboard', label: 'Tech Overview', icon: LayoutGrid },
                    { id: 'projects', label: 'Projects', icon: Briefcase, badge: counts.projects },
                    { id: 'tasks', label: 'Tasks', icon: CheckSquare, badge: counts.tasks },
                    { id: 'calendar', label: 'Deadlines', icon: Calendar },
                    { id: 'daily_tracker', label: 'Daily Report', icon: ClipboardList },
                ]
            },
            {
                title: 'COLLABORATION',
                items: [
                    { id: 'team_chat', label: 'Team Chat', icon: MessageSquare },
                ]
            }
        ];
    } else if (isLeadership) {
        navSections = [
            {
                title: 'OPERATIONS',
                items: [
                    { id: 'leadership_dashboard', label: 'Operations', icon: LayoutGrid },
                    { id: 'projects', label: 'Projects', icon: Briefcase, badge: counts.projects },
                    { id: 'tasks', label: 'Tasks', icon: CheckSquare, badge: counts.tasks },
                    { id: 'calendar', label: 'Calendar', icon: Calendar },
                ]
            },
            {
                title: 'CRM & CLIENTS',
                items: [
                    { id: 'leads', label: 'Leads Pipeline', icon: Target, badge: counts.leads },
                    { id: 'contacts', label: 'Clients', icon: Users },
                    { id: 'approvals', label: 'Approvals', icon: Clock, badge: counts.approvals },
                ]
            },
            {
                title: 'COLLABORATION',
                items: [
                    { id: 'daily_tracker', label: 'Daily Report', icon: ClipboardList },
                    { id: 'team_chat', label: 'Team Chat', icon: MessageSquare },
                ]
            }
        ];
    } else if (isCreativeOrOps) {
        navSections = [
            {
                title: 'OPERATIONS',
                items: [
                    { id: 'dashboard', label: 'Overview', icon: LayoutGrid },
                    { id: 'projects', label: 'Projects', icon: Briefcase, badge: counts.projects },
                    { id: 'tasks', label: 'Tasks', icon: CheckSquare, badge: counts.tasks },
                    { id: 'calendar', label: 'Deadlines', icon: Calendar },
                    { id: 'daily_tracker', label: 'Daily Report', icon: ClipboardList },
                ]
            },
            {
                title: 'COLLABORATION',
                items: [
                    { id: 'team_chat', label: 'Team Chat', icon: MessageSquare },
                ]
            }
        ];
    } else {
        navSections = [
            {
                title: 'SALES',
                items: [
                    { id: 'sales_dashboard', label: 'Sales Overview', icon: TrendingUp },
                    { id: 'leads', label: 'Leads Pipeline', icon: Target, badge: counts.leads },
                    { id: 'daily_tracker', label: 'Daily Report', icon: ClipboardList },
                ]
            },
            {
                title: 'COLLABORATION',
                items: [
                    { id: 'team_chat', label: 'Team Chat', icon: MessageSquare },
                ]
            }
        ];
    }

    const handleSelectView = (id: string) => {
        if (id === 'portal_preview') {
            router.push('/portal/preview');
            return;
        }
        if (id === 'onboarding') {
            router.push('/onboarding');
            return;
        }
        if (id === 'docs') {
            router.push('/docs');
            return;
        }
        if (pathname !== '/') {
            router.push(`/?view=${id}`);
            return;
        }
        if (onViewChange) {
            onViewChange(id);
        } else {
            router.push(`/?view=${id}`);
        }
    };

    const NavItem = ({ id, icon: Icon, label, badge, tag }: any) => {
        const isActive = pathname === '/'
            ? currentView === id || (id === 'dashboard' && !currentView)
            : pathname.startsWith('/projects') && id === 'projects';

        return (
            <button
                type="button"
                onClick={() => handleSelectView(id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg font-medium text-sm transition-colors mb-0.5 text-left ${
                    isActive
                        ? 'bg-[#6366F1]/15 text-white border border-[#6366F1]/30'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                }`}
            >
                <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                        size={16}
                        className={`shrink-0 ${isActive ? 'text-[#818CF8]' : 'text-slate-500'}`}
                        aria-hidden="true"
                    />
                    <span className="truncate">{label}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    {tag && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            {tag}
                        </span>
                    )}
                    {badge !== undefined && badge !== null && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white/[0.06] text-slate-300">
                            {badge}
                        </span>
                    )}
                </div>
            </button>
        );
    };

    return (
        <>
            <div className="md:hidden fixed top-3 left-3 z-50">
                <button
                    type="button"
                    onClick={() => setIsOpen(true)}
                    className="p-2 bg-[#111827] border border-white/10 rounded-lg text-white"
                    aria-label="Open menu"
                >
                    <Menu size={20} />
                </button>
            </div>

            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/70 z-40 md:hidden backdrop-blur-sm"
                    onClick={() => setIsOpen(false)}
                />
            )}

            <aside
                className={`
                fixed md:static inset-y-0 left-0 z-50
                w-64 bg-[#0B1120] border-r border-white/[0.08] p-3.5 flex flex-col
                transform transition-transform duration-200 ease-in-out
                ${isOpen ? 'translate-x-0' : '-translate-x-full'}
                md:translate-x-0
            `}
            >
                <div className="px-1.5 pt-1 pb-3.5 flex items-center justify-between border-b border-white/[0.08] mb-3">
                    <Link href="/?view=dashboard" className="flex items-center gap-2 text-white">
                        <span className="w-8 h-8 rounded-lg bg-[#6366F1] flex items-center justify-center shrink-0">
                            <ArrowLeftRight className="w-4 h-4 text-white" aria-hidden="true" />
                        </span>
                        <div className="flex flex-col">
                            <span className="text-sm font-semibold tracking-tight">
                                Scope<span className="text-[#818CF8]">Sync</span>
                            </span>
                            <span className="text-[10px] text-slate-400">by Buildstead Studio</span>
                        </div>
                    </Link>
                    <button
                        type="button"
                        onClick={() => setIsOpen(false)}
                        className="md:hidden text-slate-400 hover:text-white p-1"
                        aria-label="Close menu"
                    >
                        <X size={18} />
                    </button>
                </div>

                {currentProjectName && (
                    <div className="px-3 py-2 mb-3 rounded-lg bg-[#6366F1]/10 border border-[#6366F1]/25 flex items-center justify-between">
                        <div className="min-w-0 pr-2">
                            <span className="text-[10px] font-medium uppercase tracking-wider text-[#818CF8] block">
                                Project
                            </span>
                            <div className="text-xs font-semibold text-white truncate">{currentProjectName}</div>
                        </div>
                        <Link
                            href="/?view=projects"
                            className="text-[10px] text-slate-300 hover:text-white px-2 py-1 rounded bg-white/[0.06] shrink-0"
                        >
                            All
                        </Link>
                    </div>
                )}

                <nav className="flex-1 overflow-y-auto space-y-4 pr-1 custom-scrollbar" aria-label="Workspace navigation">
                    {navSections.map((section) => (
                        <div key={section.title} className="space-y-0.5">
                            <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                {section.title}
                            </div>
                            {section.items.map((item) => (
                                <NavItem key={item.id} {...item} />
                            ))}
                        </div>
                    ))}
                </nav>

                {user && (
                    <div className="mt-auto pt-3 border-t border-white/[0.08]">
                        <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                            <div className="w-8 h-8 rounded-lg bg-[#6366F1]/25 text-[#A5B4FC] flex items-center justify-center text-xs font-semibold shrink-0">
                                {(user.name || user.email || 'U').charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="text-xs font-medium text-white truncate">
                                    {user.name || (user.email || 'user').split('@')[0]}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">
                                    {user.role} &middot; {user.companyName || 'Workspace'}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onSignOut?.();
                                }}
                                title="Sign out"
                                aria-label="Sign out"
                                className="text-slate-400 hover:text-red-400 p-1.5 rounded hover:bg-red-500/10 transition-colors"
                            >
                                <LogOut size={15} />
                            </button>
                        </div>
                    </div>
                )}
            </aside>
        </>
    );
}
