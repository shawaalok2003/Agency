'use client';

import React, { useState } from 'react';
import { api } from '@/src/api/client';
import { UploadCloud, Link as LinkIcon, Loader2, CheckCircle2 } from 'lucide-react';

interface DeliverableUploadFormProps {
  projectId: string;
  onUploaded: () => Promise<void>;
}

export default function DeliverableUploadForm({ projectId, onUploaded }: DeliverableUploadFormProps) {
  const [notes, setNotes] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setError('');
    setNotice('');
    setUploading(true);
    setProgress(0);

    try {
      const { data: presign } = await api.post('/uploads/presign', {
        projectId,
        filename: file.name,
        contentType: file.type || 'application/octet-stream',
        fileSize: file.size,
      });

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', presign.uploadUrl);
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100));
        };
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`)));
        xhr.onerror = () => reject(new Error('Network error uploading file'));
        xhr.send(file);
      });

      await api.post(`/projects/${projectId}/deliverables`, {
        fileUrl: presign.publicUrl,
        mimeType: file.type || null,
        fileSize: file.size,
        storageKey: presign.storageKey,
        notes: notes.trim() || file.name,
      });

      setNotes('');
      setNotice(`Uploaded "${file.name}" and published to Client Portal.`);
      await onUploaded();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } }; message?: string })?.response?.data?.error
        || (err as { message?: string })?.message
        || 'Upload failed.';
      setError(msg);
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualUrl.trim()) return;
    setError('');
    setNotice('');
    setUploading(true);
    try {
      await api.post(`/projects/${projectId}/deliverables`, {
        fileUrl: manualUrl.trim(),
        notes: notes.trim() || null,
      });
      setManualUrl('');
      setNotes('');
      setNotice('Deliverable link published to Client Portal.');
      await onUploaded();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'Could not add deliverable link.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-[14px] font-semibold text-[#0F172A]">Share Deliverable (Upload or URL)</h3>
        <span className="text-[11px] text-[#64748B]">PNG, JPG, WebP, PDF, MP4, ZIP (max 50 MB)</span>
      </div>

      {error && <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#DC2626]">{error}</div>}
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-[12px] text-[#16A34A]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> {notice}
        </div>
      )}

      <input
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Release notes (e.g., Homepage desktop + mobile final comps)"
        className="h-9 w-full rounded-lg border border-[#E2E8F0] px-3 text-[13px]"
      />

      {/* S3 / Cloudflare R2 Direct Presigned Drop Zone */}
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] bg-[#F7F8FA] px-4 py-6 text-center transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF]/40">
        <input
          type="file"
          className="sr-only"
          accept="image/*,application/pdf,video/mp4,application/zip"
          disabled={uploading}
          onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
        />
        {uploading && progress > 0 ? (
          <div className="flex w-full max-w-xs flex-col items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-[#2563EB]" />
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div className="h-full rounded-full bg-[#2563EB] transition-all" style={{ width: `${progress}%` }} />
            </div>
            <span className="text-[12px] text-[#64748B]">Uploading... {progress}%</span>
          </div>
        ) : (
          <>
            <UploadCloud className="h-6 w-6 text-[#2563EB]" />
            <span className="mt-2 text-[13px] font-medium text-[#0F172A]">Click to upload a file directly</span>
            <span className="text-[11px] text-[#64748B]">Uses AWS S3 / Cloudflare R2 presigned URLs when configured</span>
          </>
        )}
      </label>

      <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-[#94A3B8]">
        <div className="h-px flex-1 bg-[#E2E8F0]" /> or paste URL <div className="h-px flex-1 bg-[#E2E8F0]" />
      </div>

      <form onSubmit={handleManualSubmit} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <LinkIcon className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
          <input
            type="url"
            required
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="https://figma.com/... or Google Drive / S3 link"
            className="h-9 w-full rounded-lg border border-[#E2E8F0] pl-9 pr-3 text-[13px]"
          />
        </div>
        <button
          type="submit"
          disabled={uploading}
          className="h-9 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60"
        >
          Publish link
        </button>
      </form>
    </div>
  );
}
