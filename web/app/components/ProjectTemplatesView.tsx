'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/src/api/client';
import { formatMoney } from '@/src/utils/currency';
import { FolderPlus, LayoutTemplate, Plus, Trash2 } from 'lucide-react';

interface TemplateRow {
  id: string;
  name: string;
  description?: string | null;
  defaultPrice: number;
  tasks: string[];
  scopeItems: Array<{ title: string; cost: number; kind: string }>;
}

export default function ProjectTemplatesView({
  currency = 'INR',
  onCreated,
}: {
  currency?: string;
  onCreated?: () => void;
}) {
  const router = useRouter();
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('50000');
  const [tasksText, setTasksText] = useState('Kickoff & Discovery\nWireframes & Design\nBuild & QA\nProduction Launch');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/project-templates')
      .then(({ data }) => {
        if (active) setTemplates(data || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const refresh = async () => {
    const { data } = await api.get('/project-templates');
    setTemplates(data || []);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const tasks = tasksText.split('\n').map((l) => l.trim()).filter(Boolean);
      const scopeItems = tasks.map((t) => ({
        title: t,
        cost: tasks.length ? Math.round((Number(price) || 0) / tasks.length) : 0,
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
      setNotice('Project template saved.');
      await refresh();
    } catch {
      setError('Could not save project template.');
    }
  };

  const handleUseTemplate = async (tpl: TemplateRow) => {
    const projectName = prompt(`New project name from "${tpl.name}":`, `${tpl.name} — Client`);
    if (!projectName?.trim()) return;
    const clientEmail = prompt('Client email (optional):', '') || '';
    try {
      const { data } = await api.post(`/project-templates/${tpl.id}/instantiate`, {
        projectName: projectName.trim(),
        clientEmail: clientEmail.trim(),
      });
      onCreated?.();
      router.push(`/projects/${data.id}`);
    } catch {
      setError('Could not create project from template.');
    }
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/project-templates/${id}`);
    await refresh();
  };

  return (
    <div className="space-y-5 rounded-xl border border-[#E2E8F0] bg-white p-5">
      <div className="flex items-center gap-2">
        <LayoutTemplate className="h-4 w-4 text-[#2563EB]" />
        <h2 className="text-[15px] font-semibold text-[#0F172A]">Project Templates</h2>
      </div>

      {error && <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#DC2626]">{error}</div>}
      {notice && <div role="status" className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-[12px] text-[#16A34A]">{notice}</div>}

      <form onSubmit={handleSave} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 text-[12px]">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Template name (e.g., SaaS MVP Build)" className="h-9 rounded-lg border border-[#E2E8F0] px-3 sm:col-span-5" />
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short scope summary" className="h-9 rounded-lg border border-[#E2E8F0] px-3 sm:col-span-4" />
        <input type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Default fee" className="h-9 rounded-lg border border-[#E2E8F0] px-3 font-mono sm:col-span-3" />
        <textarea rows={2} value={tasksText} onChange={(e) => setTasksText(e.target.value)} placeholder="Default tasks (one per line)" className="rounded-lg border border-[#E2E8F0] p-2 sm:col-span-10" />
        <button type="submit" className="inline-flex h-full min-h-[38px] items-center justify-center gap-1 rounded-lg bg-[#2563EB] px-3 font-medium text-white hover:bg-[#1D4ED8] sm:col-span-2">
          <Plus className="h-3.5 w-3.5" /> Save
        </button>
      </form>

      {templates.length > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {templates.map((t) => (
            <div key={t.id} className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[13px] font-semibold text-[#0F172A]">{t.name}</div>
                  <button type="button" onClick={() => handleDelete(t.id)} className="text-[#94A3B8] hover:text-[#DC2626]" aria-label="Delete template">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-[#64748B]">{t.description || `${t.tasks.length} starter tasks`}</p>
                <div className="mt-2 font-mono text-[12px] font-semibold text-[#0F172A]">
                  {formatMoney(t.defaultPrice, currency)} · {t.tasks.length} tasks
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleUseTemplate(t)}
                className="mt-3 inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-white border border-[#E2E8F0] text-[12px] font-medium text-[#2563EB] hover:bg-[#EFF6FF]"
              >
                <FolderPlus className="h-3.5 w-3.5" /> Create project from template
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
