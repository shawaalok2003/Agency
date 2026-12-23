'use client';

import React, { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';

export interface DemoVideo {
  id: string;
  title: string;
  category: 'Overview' | 'Workflow';
  description: string;
}

export const SCOPESYNC_VIDEOS: DemoVideo[] = [
  {
    id: 'uRNjJTYUvyc',
    title: 'ScopeSync Agency',
    category: 'Overview',
    description: 'End-to-end agency dashboard tour: projects, CRM, finance, and operations in one workspace.',
  },
  {
    id: 'k8XX4avYtjo',
    title: 'ScopeSync Client',
    category: 'Overview',
    description: 'See what your clients experience in the branded portal: scopes, deliverables, approvals, and invoices.',
  },
  {
    id: 'q6n2nrgddDA',
    title: 'ScopeSync Sales',
    category: 'Workflow',
    description: 'Capture leads, manage your pipeline stages, track follow-ups, and convert deals cleanly.',
  },
  {
    id: 'ws1CSts3CJc',
    title: 'ScopeSync Proposals',
    category: 'Workflow',
    description: 'Create signable proposals and SOWs that turn directly into projects, locked Scope v1, and deposit invoices.',
  },
  {
    id: 'yIujVnZ1JnE',
    title: 'ScopeSync Scope',
    category: 'Workflow',
    description: 'Lock scope baselines, record exclusions, and handle change requests with transparent approval trails.',
  },
  {
    id: 'wJDEo23Kec8',
    title: 'ScopeSync Tasks',
    category: 'Workflow',
    description: 'Organize project deliverables, subtasks, assignees, Kanban boards, and deadlines.',
  },
  {
    id: 'PDW_9Vc3SgE',
    title: 'ScopeSync Delivery',
    category: 'Workflow',
    description: 'Share deliverables, collect client sign-off or revision feedback, and keep a clear audit log.',
  },
  {
    id: 'bpig5-dDgxI',
    title: 'ScopeSync Team',
    category: 'Workflow',
    description: 'Manage team members, roles, attendance check-ins, daily reports, and workspace workload.',
  },
];

export default function DemoVideos({ compact = false }: { compact?: boolean }) {
  const [filter, setFilter] = useState<'All' | 'Overview' | 'Workflow'>('All');
  const [activeId, setActiveId] = useState<string>(SCOPESYNC_VIDEOS[0].id);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const visible =
    filter === 'All'
      ? SCOPESYNC_VIDEOS
      : SCOPESYNC_VIDEOS.filter((v) => v.category === filter);

  const activeVideo =
    SCOPESYNC_VIDEOS.find((v) => v.id === activeId) || SCOPESYNC_VIDEOS[0];

  const selectVideo = (videoId: string, autoplay = true) => {
    setActiveId(videoId);
    setPlayingId(autoplay ? videoId : null);
  };

  return (
    <div className="space-y-8">
      {/* Featured Player */}
      {!compact && (
        <section className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
          <div className="relative aspect-video w-full bg-[#0F172A]">
            {playingId === activeVideo.id ? (
              <iframe
                key={activeVideo.id}
                src={`https://www.youtube-nocookie.com/embed/${activeVideo.id}?autoplay=1&rel=0`}
                title={activeVideo.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : (
              <button
                type="button"
                onClick={() => setPlayingId(activeVideo.id)}
                className="group relative flex h-full w-full items-center justify-center overflow-hidden"
                aria-label={`Play ${activeVideo.title}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://i.ytimg.com/vi/${activeVideo.id}/maxresdefault.jpg`}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = `https://i.ytimg.com/vi/${activeVideo.id}/hqdefault.jpg`;
                  }}
                  alt={activeVideo.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-slate-950/30 transition-colors group-hover:bg-slate-950/20" />
                <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[#2563EB] text-white shadow-lg transition-transform duration-200 group-hover:scale-110">
                  <Play className="ml-1 h-7 w-7 fill-white" />
                </span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] px-5 py-4 sm:px-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                  {activeVideo.category}
                </span>
                <h2 className="text-[18px] font-semibold text-[#0F172A]">{activeVideo.title}</h2>
              </div>
              <p className="mt-1 text-[14px] text-[#64748B]">{activeVideo.description}</p>
            </div>
            <a
              href={`https://youtu.be/${activeVideo.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 text-[13px] font-medium text-[#0F172A] transition-colors hover:bg-[#EFF6FF] hover:text-[#2563EB]"
            >
              Watch on YouTube <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5" role="tablist" aria-label="Filter demo videos">
          {(['All', 'Overview', 'Workflow'] as const).map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab)}
                className={`rounded-lg border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                  active
                    ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]'
                    : 'border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F7F8FA] hover:text-[#0F172A]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
        <span className="text-[13px] text-[#64748B]">
          {visible.length} {visible.length === 1 ? 'video' : 'videos'}
        </span>
      </div>

      {/* Video Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((video) => {
          const isSelected = !compact && activeId === video.id;
          return (
            <article
              key={video.id}
              className={`group flex flex-col overflow-hidden rounded-xl border bg-white transition-all ${
                isSelected
                  ? 'border-[#2563EB] ring-2 ring-[#2563EB]/15'
                  : 'border-[#E2E8F0] hover:border-[#BFDBFE] hover:shadow-sm'
              }`}
            >
              {compact && playingId === video.id ? (
                <div className="relative aspect-video w-full overflow-hidden bg-[#0F172A]">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
                    title={video.title}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (compact) {
                      setPlayingId(video.id);
                      setActiveId(video.id);
                    } else {
                      selectVideo(video.id, true);
                      window.scrollTo({ top: 140, behavior: 'smooth' });
                    }
                  }}
                  className="relative aspect-video w-full overflow-hidden bg-[#0F172A] text-left"
                  aria-label={`Play ${video.title}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
                    alt={video.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-slate-950/25 transition-colors group-hover:bg-slate-950/15" />
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-[#2563EB] shadow-md transition-transform duration-200 group-hover:scale-110">
                      <Play className="ml-0.5 h-5 w-5 fill-[#2563EB]" />
                    </span>
                  </span>
                </button>
              )}

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#2563EB]">
                    {video.category}
                  </span>
                  <h3 className="mt-1 text-[14px] font-semibold text-[#0F172A]">{video.title}</h3>
                  <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-[#64748B]">
                    {video.description}
                  </p>
                </div>
                <a
                  href={`https://youtu.be/${video.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-[#64748B] hover:text-[#2563EB]"
                >
                  Open on YouTube <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
