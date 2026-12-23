'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/src/api/client';
import { formatMoney } from '@/src/utils/currency';
import {
  CheckCircle2,
  FolderPlus,
  LayoutTemplate,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

interface TemplateRow {
  id: string;
  name: string;
  description?: string | null;
  defaultPrice: number;
  tasks: string[];
  scopeItems: Array<{ title: string; cost: number; kind: string }>;
}

const STARTER_BLUEPRINTS = [
  {
    name: 'Website Redesign',
    description: 'Discovery, responsive UI design, frontend build, QA, and launch.',
    price: '75000',
    tasks: [
      'Discovery & Sitemap',
      'Wireframes & UI Design',
      'Frontend Build & CMS Setup',
      'QA, SEO & Performance Check',
      'Production Launch & Handover',
    ],
  },
  {
    name: 'SaaS MVP Build',
    description: 'Product architecture, auth, core workflows, testing, and deployment.',
    price: '150000',
    tasks: [
      'Requirements & Database Schema',
      'UI Design System & Prototype',
      'Auth & Core API Development',
      'Dashboard & Client Portal UI',
      'Testing, Security Review & Launch',
    ],
  },
  {
    name: 'Monthly Growth Retainer',
    description: 'Recurring SEO, content updates, analytics reporting, and optimizations.',
    price: '35000',
    tasks: [
      'Monthly Strategy & Keyword Review',
      'Landing Page & Content Updates',
      'Conversion Tracking Audit',
      'Monthly Performance Report',
    ],
  },
];

export default function ProjectTemplatesView({
  currency = 'INR',
  onCreated,
}: {
  currency?: string;
  onCreated?: () => void;
}) {
  const router = useRouter();
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('50000');
  const [tasksText, setTasksText] = useState(
    'Kickoff & Discovery\nWireframes & Design\nBuild & QA\nProduction Launch'
  );

  // Clean modal state for instantiating a template (no browser prompt())
  const [activeTemplate, setActiveTemplate] = useState<TemplateRow | null>(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [creating, setCreating] = useState(false);

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/project-templates')
      .then(({ data }) => {
        if (active) setTemplates(data || []);
      })
      .catch(() => {
        if (active) setError('Could not load saved templates.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refresh = async () => {
    const { data } = await api.get('/project-templates');
    setTemplates(data || []);
  };

  const applyBlueprint = (bp: (typeof STARTER_BLUEPRINTS)[number]) => {
    setName(bp.name);
    setDescription(bp.description);
    setPrice(bp.price);
    setTasksText(bp.tasks.join('\n'));
    setError('');
    setNotice(`Loaded "${bp.name}" blueprint — review and save to reuse it anytime.`);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);
    try {
      const tasks = tasksText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (tasks.length === 0) {
        setError('Add at least one starter task.');
        setSaving(false);
        return;
      }
      const perTaskCost = tasks.length ? Math.round((Number(price) || 0) / tasks.length) : 0;
      const scopeItems = tasks.map((t) => ({
        title: t,
        cost: perTaskCost,
        kind: 'DELIVERABLE',
      }));
      await api.post('/project-templates', {
        name: name.trim(),
        description: description.trim(),
        defaultPrice: Number(price) || 0,
        tasks,
        scopeItems,
      });
      setName('');
      setDescription('');
      setNotice('Template saved. Click "Create project" on any card to spin it up.');
      await refresh();
    } catch {
      setError('Could not save project template.');
    } finally {
      setSaving(false);
    }
  };

  const openCreateModal = (tpl: TemplateRow) => {
    setActiveTemplate(tpl);
    setNewProjectName(`${tpl.name} — Client`);
    setNewClientEmail('');
    setError('');
  };

  const handleInstantiate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTemplate || !newProjectName.trim()) return;
    setCreating(true);
    setError('');
    try {
      const { data } = await api.post(`/project-templates/${activeTemplate.id}/instantiate`, {
        projectName: newProjectName.trim(),
        clientEmail: newClientEmail.trim() || undefined,
      });
      setActiveTemplate(null);
      onCreated?.();
      router.push(`/projects/${data.id}`);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not create project from template.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    try {
      await api.delete(`/project-templates/${id}`);
      await refresh();
      setNotice('Template deleted.');
    } catch {
      setError('Only workspace admins can delete templates.');
    }
  };

  const parsedTaskCount = tasksText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean).length;

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#DC2626]"
        >
          {error}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[13px] text-[#16A34A]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Create Template Form Card */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] pb-4 mb-5">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A]">Create a reusable blueprint</h2>
            <p className="mt-0.5 text-[12px] text-[#64748B]">
              Define default deliverables and starter tasks once, then launch new client projects in seconds.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B] mr-1">
              <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" /> Quick fill:
            </span>
            {STARTER_BLUEPRINTS.map((bp) => (
              <button
                key={bp.name}
                type="button"
                onClick={() => applyBlueprint(bp)}
                className="rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-2.5 py-1 text-[11px] font-medium text-[#0F172A] transition-colors hover:border-[#BFDBFE] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
              >
                {bp.name}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-5">
              <label htmlFor="tpl-name" className="mb-1.5 block text-[12px] font-medium text-[#0F172A]">
                Template name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="tpl-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., SaaS MVP Build"
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>

            <div className="md:col-span-4">
              <label htmlFor="tpl-desc" className="mb-1.5 block text-[12px] font-medium text-[#0F172A]">
                Short scope summary
              </label>
              <input
                id="tpl-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What's included in Scope v1"
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="tpl-price" className="mb-1.5 block text-[12px] font-medium text-[#0F172A]">
                Default fee ({currency})
              </label>
              <input
                id="tpl-price"
                type="number"
                min="0"
                step="any"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="50000"
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 font-mono text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="tpl-tasks" className="text-[12px] font-medium text-[#0F172A]">
                Starter tasks &amp; Scope v1 deliverables <span className="text-[#64748B] font-normal">(one per line)</span>
              </label>
              <span className="text-[11px] font-medium text-[#64748B]">
                {parsedTaskCount} {parsedTaskCount === 1 ? 'task' : 'tasks'}
              </span>
            </div>
            <textarea
              id="tpl-tasks"
              rows={5}
              value={tasksText}
              onChange={(e) => setTasksText(e.target.value)}
              placeholder={'Kickoff & Discovery\nWireframes & Design\nBuild & QA\nProduction Launch'}
              className="w-full resize-y rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[12px] text-[#64748B]">
              Default fee is split evenly across Scope v1 deliverables and can be edited later.
            </p>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-5 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save template'}
            </button>
          </div>
        </form>
      </section>

      {/* Saved Templates Library */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-[#0F172A]">
            Saved library <span className="ml-1 text-[#64748B] font-normal">({templates.length})</span>
          </h2>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-[13px] text-[#64748B]">
            Loading templates...
          </div>
        ) : templates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
              <LayoutTemplate className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-[15px] font-semibold text-[#0F172A]">No templates saved yet</h3>
            <p className="mx-auto mt-1 max-w-md text-[13px] text-[#64748B]">
              Save your first blueprint above — or click a quick-fill option like{' '}
              <strong className="text-[#0F172A]">Website Redesign</strong> or{' '}
              <strong className="text-[#0F172A]">SaaS MVP Build</strong> — to reuse tasks and Scope v1 across clients.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {templates.map((t) => (
              <article
                key={t.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-all hover:border-[#BFDBFE] hover:shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[15px] font-semibold text-[#0F172A]">{t.name}</h3>
                    <button
                      type="button"
                      onClick={() => handleDelete(t.id)}
                      className="rounded-md p-1 text-[#94A3B8] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                      aria-label={`Delete ${t.name}`}
                      title="Delete template"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-[#64748B]">
                    {t.description || `Pre-configured with ${t.tasks.length} starter tasks.`}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="rounded-md bg-[#F7F8FA] px-2 py-0.5 font-mono font-semibold text-[#0F172A] border border-[#E2E8F0]">
                      {formatMoney(t.defaultPrice, currency)}
                    </span>
                    <span className="rounded-md bg-[#EFF6FF] px-2 py-0.5 font-medium text-[#2563EB]">
                      {t.tasks.length} {t.tasks.length === 1 ? 'task' : 'tasks'}
                    </span>
                  </div>

                  {t.tasks.length > 0 && (
                    <ul className="mt-3 space-y-1 border-t border-[#F1F5F9] pt-3 text-[12px] text-[#475569]">
                      {t.tasks.slice(0, 3).map((task, idx) => (
                        <li key={idx} className="truncate">
                          • {task}
                        </li>
                      ))}
                      {t.tasks.length > 3 && (
                        <li className="text-[11px] text-[#94A3B8]">
                          + {t.tasks.length - 3} more tasks
                        </li>
                      )}
                    </ul>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => openCreateModal(t)}
                  className="mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] text-[12px] font-semibold text-[#2563EB] transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF]"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  Create project
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Instantiate Template Modal */}
      {activeTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h3 className="text-[15px] font-semibold text-[#0F172A]">Launch from template</h3>
                <p className="text-[12px] text-[#64748B]">{activeTemplate.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTemplate(null)}
                className="rounded-md p-1 text-[#64748B] hover:bg-[#F7F8FA] hover:text-[#0F172A]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleInstantiate} className="mt-4 space-y-4">
              {error && (
                <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#DC2626]">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="inst-proj" className="mb-1.5 block text-[12px] font-medium text-[#0F172A]">
                  Project name <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="inst-proj"
                  required
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-[13px] text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>
              <div>
                <label htmlFor="inst-email" className="mb-1.5 block text-[12px] font-medium text-[#0F172A]">
                  Client email <span className="font-normal text-[#64748B]">(optional)</span>
                </label>
                <input
                  id="inst-email"
                  type="email"
                  value={newClientEmail}
                  onChange={(e) => setNewClientEmail(e.target.value)}
                  placeholder="client@company.com"
                  className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-[13px] text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTemplate(null)}
                  className="h-9 rounded-xl border border-[#E2E8F0] px-4 text-[13px] font-medium text-[#0F172A] hover:bg-[#F7F8FA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="h-9 rounded-xl bg-[#2563EB] px-4 text-[13px] font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  {creating ? 'Creating...' : 'Create project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
