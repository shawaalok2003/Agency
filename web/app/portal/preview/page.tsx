'use client';

import ScopeLoader from '@/app/components/ScopeLoader';
import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import ScopeMark from '@/app/components/ScopeMark';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/src/api/client';
import { ArrowLeft, ArrowUpRight, FolderPlus, Mail, Search, X } from 'lucide-react';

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

export default function ClientPortalPreviewRouter() {
  const router = useRouter();
  const [projects, setProjects] = useState<PortalSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api
      .get('/projects')
      .then((res) => {
        const projs: PortalSummary[] = res.data || [];
        if (projs.length === 1 && projs[0].clientAccessParam) {
          router.replace(`/client/access/${projs[0].clientAccessParam}`);
          return;
        }
        setProjects(projs);
        setLoading(false);
      })
      .catch(() => {
        setFailed(true);
        setLoading(false);
      });
  }, [router]);

  const term = query.trim().toLowerCase();
  const matches = projects.filter(({ name, clientEmail }) =>
    name.toLowerCase().includes(term) || clientEmail?.toLowerCase().includes(term)
  );

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight sm:text-lg">
            <ScopeMark /> ScopeSync
          </Link>
          <Link href="/?view=dashboard" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            <ArrowLeft size={16} />
            <span><span className="hidden sm:inline">Back to </span>Workspace</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
        <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-linear-to-r from-blue-50 to-[#d3eaff]">
          <div className="px-5 pt-5 sm:py-9 sm:pl-8 sm:pr-[42%]">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Client portals</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              Open a project to see what your client sees.
            </p>
          </div>
          <Image src="/overview-flight.svg" alt="" width={480} height={120}
            className="pointer-events-none ml-auto w-4/5 sm:absolute sm:bottom-0 sm:right-0 sm:w-[44%]" />
        </div>

        {loading ? (
          <ScopeLoader variant="panel" label="Loading portals..." />
        ) : failed || !projects.length ? (
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center">
            <FolderPlus className="mx-auto mb-3 size-8 text-blue-600" />
            <h2 className="text-lg font-semibold">{failed ? 'Could not load projects' : 'No projects yet'}</h2>
            {failed ? (
              <button type="button" className="mt-3 font-medium text-blue-700 hover:underline" onClick={() => window.location.reload()}>
                Try again
              </button>
            ) : (
              <Link href="/?view=projects" className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
                Go to projects
              </Link>
            )}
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
                        <Link href={`/client/access/${project.clientAccessParam}`} aria-label={`Open client portal for ${project.name}`}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-semibold text-blue-700 hover:underline">
                          Open portal <ArrowUpRight size={17} />
                        </Link>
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
      </main>
    </div>
  );
}
