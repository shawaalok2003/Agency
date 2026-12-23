'use client';

import React, { useState } from 'react';
import ScopeMark from './ScopeMark';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutGrid, Briefcase, CheckSquare, Calendar, Target,
  Users, PanelsTopLeft, Receipt, CreditCard,
  TrendingUp, UserCheck, Clock, Settings,
  MessageSquare, ClipboardList, Menu, X, LogOut,
  BookOpen, Sparkles, PanelLeftClose, PanelLeftOpen, FileSignature, BarChart3, LayoutTemplate, Kanban, PlayCircle
} from 'lucide-react';

interface SidebarProps {
  user?: {
    name?: string;
    email?: string;
    role?: string;
    department?: string;
    companyName?: string;
  } | null;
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

interface NavItemDef {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badge?: number;
  tag?: string;
}

export default function Sidebar({
  user,
  onSignOut,
  currentView = 'dashboard',
  onViewChange,
  currentProjectName,
  counts = {},
}: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const userRole = (user?.role || 'TEAM_MEMBER').toUpperCase();
  const userDept = (
    user?.department ||
    (userRole === 'SALES' ? 'SALES' : userRole === 'DEVELOPER' ? 'DEVELOPMENT' : 'MANAGEMENT')
  ).toUpperCase();
  const isCompanyAdmin = Boolean(user && (userRole === 'ADMIN' || userRole === 'OWNER'));
  const isTech = !isCompanyAdmin && (userDept === 'DEVELOPMENT' || userDept === 'TECH_DEV' || userDept === 'TECH' || userRole === 'DEVELOPER');
  const isLeadership = !isCompanyAdmin && (userDept === 'MANAGEMENT' || userDept === 'LEADERSHIP');
  const isCreativeOrOps = !isCompanyAdmin && (userDept === 'DESIGN' || userDept === 'CREATIVE' || userDept === 'OPERATIONS' || userRole === 'DESIGNER' || userRole === 'OPERATIONS');

  let navSections: Array<{ title: string; items: NavItemDef[] }> = [];

  if (isCompanyAdmin) {
    navSections = [
      {
        title: 'Overview',
        items: [
          { id: 'dashboard', label: 'Overview', icon: LayoutGrid },
          { id: 'projects', label: 'Projects', icon: Briefcase, badge: counts.projects },
          { id: 'templates', label: 'Templates', icon: LayoutTemplate },
          { id: 'tasks', label: 'Tasks', icon: CheckSquare, badge: counts.tasks },
          { id: 'calendar', label: 'Calendar', icon: Calendar },
          { id: 'ai_studio', label: 'AI Studio', icon: Sparkles, tag: 'New' },
        ],
      },
      {
        title: 'CRM & Clients',
        items: [
          { id: 'sales_dashboard', label: 'Sales overview', icon: TrendingUp },
          { id: 'leads', label: 'Pipeline', icon: Target, badge: counts.leads },
          { id: 'crm_board', label: 'Deal Board', icon: Kanban },
          { id: 'proposals', label: 'Proposals', icon: FileSignature },
          { id: 'contacts', label: 'Clients', icon: Users },
          { id: 'approvals', label: 'Approvals', icon: Clock, badge: counts.approvals },
          { id: 'portal_preview', label: 'Client portal', icon: PanelsTopLeft, tag: 'Live' },
        ],
      },
      {
        title: 'Finance',
        items: [
          { id: 'finance', label: 'Invoices', icon: Receipt, badge: counts.invoices },
          { id: 'payments', label: 'Payments', icon: CreditCard },
          { id: 'reports', label: 'Reports', icon: BarChart3 },
        ],
      },
      {
        title: 'Team',
        items: [
          { id: 'team', label: 'Members', icon: UserCheck, badge: counts.team },
          { id: 'team_ops', label: 'Workload & Leave', icon: Users },
          { id: 'attendance', label: 'Attendance', icon: Clock },
          { id: 'daily_reports_feed', label: 'Daily reports', icon: ClipboardList },
          { id: 'team_chat', label: 'Team chat', icon: MessageSquare },
        ],
      },
      {
        title: 'System',
        items: [
          { id: 'settings', label: 'Settings', icon: Settings },
          { id: 'onboarding', label: 'Setup guide', icon: Sparkles },
          { id: 'guide', label: 'Feature guide', icon: BookOpen },
          { id: 'demos', label: 'Video guides', icon: PlayCircle },
          { id: 'docs', label: 'Docs', icon: BookOpen },
        ],
      },
    ];
  } else if (isTech) {
    navSections = [
      {
        title: 'Engineering',
        items: [
          { id: 'tech_dashboard', label: 'Overview', icon: LayoutGrid },
          { id: 'projects', label: 'Projects', icon: Briefcase, badge: counts.projects },
          { id: 'tasks', label: 'Tasks', icon: CheckSquare, badge: counts.tasks },
          { id: 'calendar', label: 'Deadlines', icon: Calendar },
          { id: 'daily_tracker', label: 'Daily report', icon: ClipboardList },
        ],
      },
      {
        title: 'Collaboration',
        items: [{ id: 'team_chat', label: 'Team chat', icon: MessageSquare }],
      },
    ];
  } else if (isLeadership) {
    navSections = [
      {
        title: 'Operations',
        items: [
          { id: 'leadership_dashboard', label: 'Overview', icon: LayoutGrid },
          { id: 'projects', label: 'Projects', icon: Briefcase, badge: counts.projects },
          { id: 'templates', label: 'Templates', icon: LayoutTemplate },
          { id: 'tasks', label: 'Tasks', icon: CheckSquare, badge: counts.tasks },
          { id: 'calendar', label: 'Calendar', icon: Calendar },
          { id: 'ai_studio', label: 'AI Studio', icon: Sparkles, tag: 'New' },
        ],
      },
      {
        title: 'CRM & Clients',
        items: [
          { id: 'leads', label: 'Pipeline', icon: Target, badge: counts.leads },
          { id: 'crm_board', label: 'Deal Board', icon: Kanban },
          { id: 'proposals', label: 'Proposals', icon: FileSignature },
          { id: 'contacts', label: 'Clients', icon: Users },
          { id: 'approvals', label: 'Approvals', icon: Clock, badge: counts.approvals },
        ],
      },
      {
        title: 'Collaboration',
        items: [
          { id: 'daily_tracker', label: 'Daily report', icon: ClipboardList },
          { id: 'team_chat', label: 'Team chat', icon: MessageSquare },
        ],
      },
    ];
  } else if (isCreativeOrOps) {
    navSections = [
      {
        title: 'Operations',
        items: [
          { id: 'dashboard', label: 'Overview', icon: LayoutGrid },
          { id: 'projects', label: 'Projects', icon: Briefcase, badge: counts.projects },
          { id: 'tasks', label: 'Tasks', icon: CheckSquare, badge: counts.tasks },
          { id: 'calendar', label: 'Deadlines', icon: Calendar },
          { id: 'daily_tracker', label: 'Daily report', icon: ClipboardList },
        ],
      },
      {
        title: 'Collaboration',
        items: [{ id: 'team_chat', label: 'Team chat', icon: MessageSquare }],
      },
    ];
  } else {
    navSections = [
      {
        title: 'Sales',
        items: [
          { id: 'sales_dashboard', label: 'Sales overview', icon: TrendingUp },
          { id: 'leads', label: 'Pipeline', icon: Target, badge: counts.leads },
          { id: 'daily_tracker', label: 'Daily report', icon: ClipboardList },
        ],
      },
      {
        title: 'Collaboration',
        items: [{ id: 'team_chat', label: 'Team chat', icon: MessageSquare }],
      },
    ];
  }

  const handleSelectView = (id: string) => {
    setIsOpen(false);
    if (id === 'onboarding') {
      router.push('/onboarding');
      return;
    }
    if (id === 'docs') {
      router.push('/docs');
      return;
    }
    if (id === 'demos') {
      router.push('/demos');
      return;
    }
    if (id === 'guide') {
      router.push('/guide');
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

  return (
    <>
      {/* Mobile Menu Trigger */}
      <div className="fixed left-3 top-3 z-50 md:hidden">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] shadow-sm"
          aria-label="Open navigation menu"
          aria-expanded={isOpen}
          aria-controls="workspace-sidebar"
        >
          <Menu size={18} />
        </button>
      </div>

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[1px] md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Collapsible Attio-Style Light Sidebar */}
      <aside
        id="workspace-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[#E2E8F0] bg-white transition-all duration-200 ease-out md:sticky md:top-0 md:h-screen md:shrink-0 md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'w-[68px]' : 'w-60'}`}
      >
        {/* Header / Brand / Collapse */}
        <div className={`flex h-14 items-center border-b border-[#E2E8F0] px-3 ${collapsed ? 'justify-center' : 'justify-between'}`}>
          <Link href="/?view=dashboard" className="flex items-center gap-2 text-[#0F172A] min-w-0">
            <span className="shrink-0"><ScopeMark /></span>
            {!collapsed && (
              <div className="min-w-0">
                <span className="block truncate text-[14px] font-semibold tracking-tight leading-tight">
                  ScopeSync
                </span>
                <span className="block truncate text-[11px] text-[#64748B] leading-tight">
                  {user?.companyName || 'Workspace'}
                </span>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden h-7 w-7 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F7F8FA] hover:text-[#0F172A] md:inline-flex"
          >
            {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          </button>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F7F8FA] md:hidden"
          >
            <X size={16} />
          </button>
        </div>

        {/* Project Context Pill */}
        {currentProjectName && !collapsed && (
          <div className="mx-3 mt-3 flex items-center justify-between rounded-lg border border-[#DBEAFE] bg-[#EFF6FF] px-2.5 py-2">
            <div className="min-w-0 pr-2">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#2563EB]">
                Project
              </span>
              <div className="truncate text-[12px] font-medium text-[#0F172A]">
                {currentProjectName}
              </div>
            </div>
            <Link
              href="/?view=projects"
              className="shrink-0 rounded border border-[#DBEAFE] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#2563EB] hover:bg-[#F7F8FA]"
            >
              All
            </Link>
          </div>
        )}

        {/* Navigation Sections */}
        <nav className="custom-scrollbar flex-1 space-y-4 overflow-y-auto px-2.5 py-3" aria-label="Workspace navigation">
          {navSections.map((section) => (
            <div key={section.title} className="space-y-0.5">
              {!collapsed && (
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  {section.title}
                </div>
              )}
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === '/'
                    ? currentView === item.id || (item.id === 'dashboard' && !currentView)
                    : pathname.startsWith('/projects') && item.id === 'projects';

                return (
                  <button
                    key={item.id}
                    type="button"
                    title={collapsed ? item.label : undefined}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleSelectView(item.id)}
                    className={`flex w-full items-center rounded-md text-[13px] font-medium transition-colors duration-150 ${
                      collapsed ? 'justify-center px-2 py-2' : 'justify-between px-2.5 py-1.5'
                    } ${
                      isActive
                        ? 'bg-[#EFF6FF] text-[#2563EB]'
                        : 'text-[#475569] hover:bg-[#F7F8FA] hover:text-[#0F172A]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        size={16}
                        className={`shrink-0 ${isActive ? 'text-[#2563EB]' : 'text-[#64748B]'}`}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </span>

                    {!collapsed && (
                      <span className="flex shrink-0 items-center gap-1.5">
                        {item.tag && (
                          <span className="rounded bg-[#F0FDF4] px-1.5 py-0.5 text-[10px] font-medium text-[#16A34A]">
                            {item.tag}
                          </span>
                        )}
                        {item.badge !== undefined && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                              isActive
                                ? 'bg-[#DBEAFE] text-[#2563EB]'
                                : 'bg-[#F1F5F9] text-[#64748B]'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User Footer */}
        {user && (
          <div className="border-t border-[#E2E8F0] p-2.5">
            <div className={`flex items-center rounded-lg bg-[#F7F8FA] p-2 ${collapsed ? 'justify-center' : 'gap-2.5'}`}>
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-[11px] font-semibold text-white">
                {(user.name || user.email || 'U').charAt(0).toUpperCase()}
              </div>
              {!collapsed && (
                <>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12px] font-medium text-[#0F172A]">
                      {user.name || (user.email || 'user').split('@')[0]}
                    </div>
                    <div className="truncate text-[11px] text-[#64748B]">{user.role}</div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSignOut?.();
                    }}
                    title="Sign out"
                    aria-label="Sign out"
                    className="rounded p-1 text-[#64748B] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                  >
                    <LogOut size={14} />
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
