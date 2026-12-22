'use client';

import { useEffect, useRef, useState } from 'react';
import { FolderPlus, X } from 'lucide-react';
import { api } from '@/src/api/client';

export const projectCommand = /^\s*\/project\b/i;

function readBrief(input: string) {
    const [first = '', ...lines] = input.replace(projectCommand, '').trim().split(/\r?\n/);
    const name = first.replace(/^(?:(?:create (?:a )?)?project(?: name)?\s*[:\-]\s*|#+\s*)/i, '').trim();
    let clientEmail = '';
    const tasks: string[] = [];
    for (const line of lines) {
        const item = line.trim().replace(/^(?:[-*•]|\d+[.)])\s+/, '').replace(/^\[ \]\s+/, '').trim();
        if (!item || /^tasks:$/i.test(item)) continue;
        const client = item.match(/^(?:client(?: email)?|email):\s*(.+@.+)$/i);
        if (client && !clientEmail) clientEmail = client[1].trim();
        else tasks.push(item);
    }
    return { name, clientEmail, tasks };
}

interface Props {
    brief: string;
    onClose: () => void;
    onCreated: (project: { id: string; name: string }, count: number) => void;
}

export default function ChatProjectDialog({ brief, onClose, onCreated }: Props) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [source, setSource] = useState(brief);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const draft = readBrief(source);
    const longTask = draft.tasks.findIndex(title => title.length > 200);
    const invalid = !draft.name ? 'Enter a project name on the first line.'
        : draft.name.length > 160 ? 'Shorten the project name to 160 characters.'
        : draft.clientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.clientEmail) ? 'Check the client email address.'
        : draft.tasks.length > 100 ? 'Create up to 100 tasks at a time.'
        : longTask >= 0 ? 'Shorten task ' + (longTask + 1) + ' to 200 characters.' : '';

    useEffect(() => {
        const node = dialog.current!;
        node.showModal();
        return () => node.close();
    }, []);

    async function create() {
        if (invalid || saving) return;
        setSaving(true);
        setError('');
        try {
            const { data } = await api.post('/projects', draft);
            onCreated(data, draft.tasks.length);
        } catch (err: unknown) {
            const message = (err as { response?: { data?: { error?: string } } }).response?.data?.error;
            setError(message || 'Could not confirm creation. Check Projects before trying again.');
            setSaving(false);
        }
    }

    return (
        <dialog ref={dialog} aria-labelledby="chat-project-title" onCancel={e => { e.preventDefault(); if (!saving) onClose(); }}
            className="fixed inset-0 m-auto w-[min(94vw,760px)] max-h-[90dvh] overflow-y-auto rounded-2xl bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/50">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <h2 id="chat-project-title" className="flex items-center gap-2 text-lg font-semibold">
                    <FolderPlus size={20} className="text-blue-600" /> Create project from chat
                </h2>
                <button type="button" disabled={saving} onClick={onClose} aria-label="Close project preview"><X size={18} /></button>
            </div>
            <div className="grid gap-4 p-5 text-sm md:grid-cols-2">
                <div>
                    <label className="font-semibold" htmlFor="project-brief">Project brief</label>
                    <p className="my-2 text-xs leading-5 text-slate-600">Start with the project name. Add an optional “Client email:” line and one task per line.</p>
                    <textarea id="project-brief" rows={9} autoFocus value={source} disabled={saving}
                        onChange={e => { setSource(e.target.value); setError(''); }}
                        placeholder={'Mango Cafe Website\nClient email: riya@example.com\n- Design the homepage\n- Test mobile layout'}
                        className="w-full resize-y rounded-xl border border-slate-300 p-3 text-sm leading-6 focus:outline-blue-600" />
                </div>
                <div className="min-w-0 rounded-xl bg-slate-50 p-4">
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Workspace preview</div>
                    <h3 className="mt-2 break-words font-semibold">{draft.name || 'Untitled project'}</h3>
                    <p className="mt-1 break-all text-xs text-slate-600">{draft.clientEmail || 'No client assigned'}</p>
                    <p className="mb-2 mt-4 text-xs font-semibold">{draft.tasks.length} {draft.tasks.length === 1 ? 'task' : 'tasks'} · To do</p>
                    <ol className="max-h-48 list-decimal space-y-2 overflow-auto break-words pl-5 text-xs leading-5 text-slate-700">
                        {draft.tasks.map((task, i) => <li key={i} className={task.length > 200 ? 'text-red-700' : ''}>{task}</li>)}
                    </ol>
                </div>
                <p className="text-xs leading-5 text-slate-600 md:col-span-2">The project and tasks will be visible to your workspace, even if this came from a private message. Nothing will be posted to chat or emailed.</p>
                {(error || invalid) && <p role="alert" className="text-sm text-red-700 md:col-span-2">{error || invalid}</p>}
            </div>
            <div className="sticky bottom-0 flex justify-end gap-3 border-t border-slate-200 bg-white p-4 text-sm font-semibold">
                <button type="button" disabled={saving} onClick={onClose} className="px-3">Cancel</button>
                <button type="button" disabled={!!invalid || saving} onClick={create} className="rounded-xl bg-blue-600 px-4 py-2 text-white disabled:opacity-50">
                    {saving ? 'Creating…' : 'Create project'}
                </button>
            </div>
        </dialog>
    );
}
