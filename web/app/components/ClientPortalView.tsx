'use client';

import { useState } from 'react';
import ClientPortal from './ClientPortal';
import { ArrowLeft, ArrowRight, Copy, FolderPlus, Mail, Search, X } from 'lucide-react';

interface PortalSummary {
  id: string;
  name: string;
  clientEmail?: string | null;
  status?: string;
  clientAccessParam?: string;
}

const avatarColors = [
  'bg-blue-100 text-blue-800',
  'bg-violet-100 text-violet-800',
  'bg-teal-100 text-teal-800',
  'bg-amber-100 text-amber-900',
];

export default function ClientPortalView({ projects, onProjects }: {
  projects: PortalSummary[];
  onProjects: () => void;
}) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(() => typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('project'));
  const [copyStatus, setCopyStatus] = useState('');
  const selected = projects.find(p => p.id === selectedId);

  if (selected?.clientAccessParam) {
    const token = selected.clientAccessParam;
    const copyLink = async () => {
      try {
        await navigator.clipboard.writeText(window.location.origin + '/client/access/' + encodeURIComponent(token));
        setCopyStatus('Link copied');
      } catch {
        setCopyStatus('Could not copy link');
      }
    };
    return (
      <div className="mx-auto max-w-6xl pt-12 md:pt-0" data-embedded="true">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => { setSelectedId(null); setCopyStatus(''); }}
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:underline">
            <ArrowLeft size={16} /> All client portals
          </button>
          <button type="button" onClick={copyLink} className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            <Copy size={15} /> <span aria-live="polite">{copyStatus || 'Copy client link'}</span>
          </button>
        </div>
        <ClientPortal key={token} token={token} embedded />
      </div>
    );
  }

  const term = query.trim().toLowerCase();
  const matches = projects.filter(({ name, clientEmail }) =>
    name.toLowerCase().includes(term) || clientEmail?.toLowerCase().includes(term)
  );

  return (
    <div className="mx-auto max-w-6xl pt-12 text-slate-900 md:pt-0">
      <h1 className="text-3xl font-semibold tracking-tight">Client portal</h1>
      <p className="mt-2 text-sm text-slate-600">Select a project to see the client view and copy its private link.</p>
      {!projects.length ? (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center">
          <FolderPlus className="mx-auto mb-3 size-8 text-blue-600" />
          <h2 className="text-lg font-semibold">No projects yet</h2>
          <button type="button" onClick={onProjects} className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">Go to projects</button>
        </section>
        ) : (
          <section aria-labelledby="projects-title" className="mt-8">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 id="projects-title" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
                Projects
                <span aria-live="polite" className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700">
                  {matches.length}
                </span>
              </h2>
              <div className="relative sm:w-80">
                <Search size={16} className="absolute top-3 left-3 text-slate-500" />
                <input value={query} onChange={event => setQuery(event.target.value)}
                  aria-label="Search by project or client email" placeholder="Search by project or client email"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-9 text-sm placeholder:text-slate-500 focus:border-blue-500" />
                {query && (
                  <button type="button" aria-label="Clear search" onClick={() => setQuery('')}
                    className="absolute top-0 right-0 grid size-10 place-items-center text-slate-600 hover:text-blue-700">
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>
            {!matches.length && (
              <p role="status" className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                No matching projects. Try another project name or email address.
              </p>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              {matches.map(project => {
                const status = (project.status || 'ACTIVE').replaceAll('_', ' ').toLowerCase();
                const color = avatarColors[project.name.charCodeAt(0) % avatarColors.length] || avatarColors[0];
                return (
                  <article key={project.id} className="group flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-blue-200 hover:shadow-sm">
                    <div className="flex flex-1 items-start gap-3 p-5">
                      <span aria-hidden="true" className={color + ' grid size-11 shrink-0 place-items-center rounded-xl text-lg font-semibold'}>
                        {project.name.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-lg font-semibold tracking-tight [overflow-wrap:anywhere]">{project.name}</h3>
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600 [overflow-wrap:anywhere]">
                          <Mail size={14} className="shrink-0" /> {project.clientEmail || 'No client email assigned'}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-2">
                      <span className={'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium capitalize ' +
                        (status === 'active' ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700')}>
                        <span className="size-1.5 rounded-full bg-current" /> {status}
                      </span>
                      {project.clientAccessParam ? (
                        <button type="button" onClick={() => setSelectedId(project.id)} aria-label={`Open client portal for ${project.name}`}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-semibold text-blue-700 hover:underline">
                          Open portal <ArrowRight size={17} />
                        </button>
                      ) : (
                        <span className="py-3 text-sm text-slate-600">Portal unavailable</span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
    </div>
  );
}
