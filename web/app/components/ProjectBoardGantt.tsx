'use client';

import React, { useState } from 'react';
import { api } from '@/src/api/client';
import { GitBranch, Kanban, MessageSquare, Repeat, GanttChart } from 'lucide-react';

interface TaskRow {
  id: string;
  title: string;
  status: string;
  assignee?: string | null;
  dueDate?: string | null;
  startDate?: string | null;
  priority?: string;
  dependsOnTaskId?: string | null;
  recurrence?: string;
}

interface TaskCommentRow {
  id: string;
  authorName: string;
  content: string;
}

interface GitHubCommitRow {
  sha: string;
  message: string;
  author: string;
  url: string;
}

interface GitHubPullRow {
  number: number;
  title: string;
  author: string;
  url: string;
}

export default function ProjectBoardGantt({
  projectId,
  initialGithubRepo,
  tasks = [],
  onRefresh,
}: {
  projectId: string;
  initialGithubRepo?: string | null;
  tasks: TaskRow[];
  onRefresh: () => void;
}) {
  const [mode, setMode] = useState<'kanban' | 'gantt' | 'github'>('kanban');
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [commentTaskId, setCommentTaskId] = useState<string | null>(null);
  const [comments, setComments] = useState<TaskCommentRow[]>([]);
  const [commentText, setCommentText] = useState('');

  // GitHub
  const [repo, setRepo] = useState(initialGithubRepo || '');
  const [ghData, setGhData] = useState<{ commits: GitHubCommitRow[]; pulls: GitHubPullRow[]; repo: string | null } | null>(null);
  const [ghError, setGhError] = useState('');

  const moveTask = async (taskId: string, status: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (target && target.status === status) return;
    if (status === 'DONE') {
      await api.post(`/tasks/${taskId}/complete-recur`, {});
    } else {
      await api.patch(`/tasks/${taskId}`, { status });
    }
    onRefresh();
  };

  const setRecurrence = async (taskId: string, recurrence: string) => {
    await api.patch(`/tasks/${taskId}/meta`, { recurrence });
    onRefresh();
  };

  const openComments = async (taskId: string) => {
    setCommentTaskId(taskId);
    const { data } = await api.get(`/tasks/${taskId}/comments`);
    setComments(data || []);
  };

  const postComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentTaskId || !commentText.trim()) return;
    const { data } = await api.post(`/tasks/${commentTaskId}/comments`, { content: commentText.trim() });
    setComments((c) => [...c, data]);
    setCommentText('');
  };

  const saveAndLoadRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    setGhError('');
    try {
      const cleaned = repo.trim();
      if (cleaned !== (initialGithubRepo || '').trim()) {
        await api.patch(`/projects/${projectId}/github`, { githubRepo: cleaned || null });
      }
      const { data } = await api.get(`/projects/${projectId}/github/activity`);
      setGhData(data);
    } catch (err: unknown) {
      setGhError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not load GitHub repo activity.');
    }
  };

  // Gantt range calculation (includes task startDate or default 3-day span)
  const datedTasks = tasks.filter((t) => t.dueDate);
  const startTimes = datedTasks.map((t) =>
    t.startDate ? new Date(t.startDate).getTime() : new Date(t.dueDate!).getTime() - 3 * 86400000
  );
  const endTimes = datedTasks.map((t) => new Date(t.dueDate!).getTime());
  const minT = startTimes.length ? Math.min(...startTimes) - 86400000 : 0;
  const maxT = endTimes.length ? Math.max(...endTimes) + 86400000 : 14 * 86400000;
  const span = Math.max(86400000, maxT - minT);

  const cols = [
    { id: 'TODO', label: 'To Do' },
    { id: 'IN_PROGRESS', label: 'In Progress' },
    { id: 'REVIEW', label: 'In Review' },
    { id: 'DONE', label: 'Done' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setMode('kanban')} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium ${mode === 'kanban' ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]' : 'border-[#E2E8F0] bg-white text-[#475569]'}`}>
          <Kanban className="h-3.5 w-3.5" /> Kanban Board
        </button>
        <button type="button" onClick={() => setMode('gantt')} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium ${mode === 'gantt' ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]' : 'border-[#E2E8F0] bg-white text-[#475569]'}`}>
          <GanttChart className="h-3.5 w-3.5" /> Gantt Timeline
        </button>
        <button type="button" onClick={() => setMode('github')} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium ${mode === 'github' ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]' : 'border-[#E2E8F0] bg-white text-[#475569]'}`}>
          <GitBranch className="h-3.5 w-3.5" /> GitHub Activity
        </button>
      </div>

      {mode === 'kanban' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {cols.map((col) => (
            <div
              key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragTaskId) {
                  moveTask(dragTaskId, col.id);
                  setDragTaskId(null);
                }
              }}
              className="min-h-[240px] rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-3 space-y-2"
            >
              <div className="flex items-center justify-between text-[12px] font-semibold text-[#0F172A]">
                <span>{col.label}</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] text-[#64748B]">
                  {tasks.filter((t) => t.status === col.id).length}
                </span>
              </div>
              {tasks.filter((t) => t.status === col.id).map((t) => (
                <div
                  key={t.id}
                  draggable
                  onDragStart={() => setDragTaskId(t.id)}
                  className="cursor-grab rounded-lg border border-[#E2E8F0] bg-white p-3 text-[12px] space-y-2"
                >
                  <div className="font-medium text-[#0F172A]">{t.title}</div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                    <span>{t.assignee || 'Unassigned'}</span>
                    {t.dueDate && <span>Due {new Date(t.dueDate).toLocaleDateString()}</span>}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#F1F5F9]">
                    <div className="flex items-center gap-1">
                      <select
                        aria-label={`Change status for ${t.title}`}
                        value={t.status}
                        onChange={(e) => moveTask(t.id, e.target.value)}
                        className="rounded border border-[#E2E8F0] bg-white px-1 py-0.5 text-[10px]"
                      >
                        {cols.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                      </select>
                      <Repeat className="h-3 w-3 text-[#64748B]" />
                      <select
                        aria-label={`Recurrence for ${t.title}`}
                        value={t.recurrence || 'NONE'}
                        onChange={(e) => setRecurrence(t.id, e.target.value)}
                        className="rounded border border-[#E2E8F0] bg-white px-1 py-0.5 text-[10px]"
                      >
                        <option value="NONE">One-off</option>
                        <option value="DAILY">Daily</option>
                        <option value="WEEKLY">Weekly</option>
                        <option value="MONTHLY">Monthly</option>
                      </select>
                    </div>
                    <button type="button" onClick={() => openComments(t.id)} className="inline-flex items-center gap-1 text-[11px] text-[#2563EB]">
                      <MessageSquare className="h-3 w-3" /> Comments
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {mode === 'gantt' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
          {datedTasks.length === 0 ? (
            <p className="text-[12px] text-[#64748B]">Add due dates to tasks to visualize them on the Gantt timeline.</p>
          ) : datedTasks.map((t) => {
            const end = new Date(t.dueDate!).getTime();
            const start = t.startDate ? new Date(t.startDate).getTime() : end - 3 * 86400000;
            const leftPct = Math.max(0, Math.min(92, ((start - minT) / span) * 100));
            const widthPct = Math.max(6, Math.min(100 - leftPct, ((end - start) / span) * 100));
            return (
              <div key={t.id} className="grid grid-cols-12 items-center gap-2 text-[12px]">
                <div className="col-span-4 truncate font-medium text-[#0F172A]">{t.title}</div>
                <div className="col-span-8 relative h-6 rounded bg-[#F7F8FA]">
                  <div
                    className={`absolute top-1 h-4 rounded ${t.status === 'DONE' ? 'bg-[#16A34A]' : t.status === 'IN_PROGRESS' ? 'bg-[#2563EB]' : 'bg-[#64748B]'}`}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    title={`${t.title} — due ${new Date(t.dueDate!).toLocaleDateString()}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {mode === 'github' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
          <form onSubmit={saveAndLoadRepo} className="flex flex-wrap gap-2">
            <input value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="owner/repo (e.g., vercel/next.js)" className="h-9 flex-1 rounded-lg border border-[#E2E8F0] px-3 text-[12px]" />
            <button type="submit" className="h-9 rounded-lg bg-[#2563EB] px-4 text-[12px] font-medium text-white hover:bg-[#1D4ED8]">Link &amp; Sync</button>
          </form>
          {ghError && <p className="text-[12px] text-[#DC2626]">{ghError}</p>}
          {ghData && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-[12px]">
              <div>
                <h4 className="mb-2 font-semibold text-[#0F172A]">Recent Commits</h4>
                <div className="space-y-1.5">
                  {ghData.commits.map((c) => (
                    <a key={c.sha} href={c.url} target="_blank" rel="noopener noreferrer" className="block rounded-lg border border-[#E2E8F0] p-2 hover:bg-[#F7F8FA]">
                      <div className="font-medium text-[#0F172A] truncate">{c.message}</div>
                      <div className="text-[10px] text-[#64748B] font-mono">{c.sha} · {c.author}</div>
                    </a>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="mb-2 font-semibold text-[#0F172A]">Open Pull Requests</h4>
                <div className="space-y-1.5">
                  {ghData.pulls.length === 0 ? <p className="text-[#64748B]">No open PRs.</p> : ghData.pulls.map((pr) => (
                    <a key={pr.number} href={pr.url} target="_blank" rel="noopener noreferrer" className="block rounded-lg border border-[#E2E8F0] p-2 hover:bg-[#F7F8FA]">
                      <div className="font-medium text-[#0F172A]">#{pr.number} {pr.title}</div>
                      <div className="text-[10px] text-[#64748B]">{pr.author}</div>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Task Comments Inline Modal */}
      {commentTaskId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-[#0F172A]">Task Comments</h3>
              <button type="button" onClick={() => setCommentTaskId(null)} className="text-[12px] text-[#64748B]">Close</button>
            </div>
            <div className="max-h-60 space-y-2 overflow-y-auto">
              {comments.length === 0 ? <p className="text-[12px] text-[#64748B]">No comments yet.</p> : comments.map((c) => (
                <div key={c.id} className="rounded-lg bg-[#F7F8FA] p-2.5 text-[12px]">
                  <div className="font-medium text-[#0F172A]">{c.authorName}</div>
                  <div className="text-[#475569]">{c.content}</div>
                </div>
              ))}
            </div>
            <form onSubmit={postComment} className="flex gap-2">
              <input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Write a comment..." className="h-9 flex-1 rounded-lg border border-[#E2E8F0] px-3 text-[12px]" />
              <button type="submit" className="h-9 rounded-lg bg-[#2563EB] px-3 text-[12px] font-medium text-white">Post</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
