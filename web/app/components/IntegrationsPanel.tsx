'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/src/api/client';
import { Download, Webhook, Send, Trash2, CheckCircle2 } from 'lucide-react';

interface WebhookRow {
  id: string;
  label: string;
  url: string;
  events: string;
  lastStatus?: number | null;
  lastTriggeredAt?: string | null;
}

export default function IntegrationsPanel() {
  const [webhooks, setWebhooks] = useState<WebhookRow[]>([]);
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [newSecret, setNewSecret] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const { data } = await api.get('/integrations/webhooks');
      setWebhooks(data || []);
    } catch {
      // Non-admins won't see webhooks
    }
  };

  useEffect(() => {
    let active = true;
    api
      .get('/integrations/webhooks')
      .then(({ data }) => {
        if (active) setWebhooks(data || []);
      })
      .catch(() => {
        // Non-admins won't see webhooks
      });
    return () => {
      active = false;
    };
  }, []);

  const downloadCsv = async (path: string, filename: string) => {
    setError('');
    try {
      const res = await api.get(path, { responseType: 'blob' });
      const href = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = href;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(href);
    } catch {
      setError(`Could not export ${filename}.`);
    }
  };

  const handleAddWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNewSecret('');
    try {
      const { data } = await api.post('/integrations/webhooks', {
        label: label.trim(),
        url: url.trim(),
        events: 'ALL',
      });
      setNewSecret(data.secret || '');
      setLabel('');
      setUrl('');
      setNotice('Webhook added. Copy the signing secret now (shown once).');
      await load();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not add webhook.');
    }
  };

  const handleTest = async (id: string) => {
    setError('');
    try {
      const { data } = await api.post(`/integrations/webhooks/${id}/test`, {});
      setNotice(`Test event sent (HTTP ${data.lastStatus || 'network error'}).`);
      await load();
    } catch {
      setError('Could not send test webhook.');
    }
  };

  const handleDelete = async (id: string) => {
    await api.delete(`/integrations/webhooks/${id}`);
    await load();
  };

  return (
    <div className="max-w-3xl space-y-6 pt-4">
      <div className="border-t border-[#E2E8F0] pt-6">
        <h2 className="text-[18px] font-semibold text-[#0F172A]">Integrations &amp; Exports</h2>
        <p className="mt-1 text-[13px] text-[#64748B]">
          Export accounting CSVs, connect Slack or outbound HMAC-signed webhooks, and export project calendars to Google Calendar (`.ics`).
        </p>
      </div>

      {error && <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#DC2626]">{error}</div>}
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-[13px] text-[#16A34A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </div>
      )}
      {newSecret && (
        <div className="rounded-lg border border-[#DBEAFE] bg-[#EFF6FF] p-3 text-[12px]">
          <strong className="text-[#0F172A]">Signing secret (copy now):</strong>{' '}
          <code className="break-all font-mono text-[#2563EB]">{newSecret}</code>
        </div>
      )}

      {/* CSV Accounting Exports */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
        <h3 className="text-[14px] font-semibold text-[#0F172A]">CSV / Accounting Exports</h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => downloadCsv('/integrations/export/invoices.csv', 'scopesync-invoices.csv')} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 py-2 text-[12px] font-medium text-[#0F172A] hover:bg-[#EFF6FF]">
            <Download className="h-3.5 w-3.5 text-[#2563EB]" /> Invoices CSV
          </button>
          <button type="button" onClick={() => downloadCsv('/integrations/export/projects.csv', 'scopesync-projects.csv')} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 py-2 text-[12px] font-medium text-[#0F172A] hover:bg-[#EFF6FF]">
            <Download className="h-3.5 w-3.5 text-[#2563EB]" /> Projects CSV
          </button>
          <button type="button" onClick={() => downloadCsv('/integrations/export/time.csv', 'scopesync-time-logs.csv')} className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 py-2 text-[12px] font-medium text-[#0F172A] hover:bg-[#EFF6FF]">
            <Download className="h-3.5 w-3.5 text-[#2563EB]" /> Time Logs CSV
          </button>
        </div>
      </section>

      {/* Outbound Webhooks / Slack Incoming Webhook */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
          <Webhook className="h-4 w-4 text-[#2563EB]" />
          Outbound Webhooks &amp; Slack Notifications
        </div>
        <p className="text-[12px] text-[#64748B]">
          Paste a Slack Incoming Webhook URL (<code className="text-[11px]">https://hooks.slack.com/...</code>) or any HTTPS endpoint (Zapier, Make, n8n, custom backend). Requests are signed with <code className="text-[11px]">X-ScopeSync-Signature</code>.
        </p>
        <form onSubmit={handleAddWebhook} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
          <input required value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label (e.g., Slack #deals)" className="h-9 rounded-lg border border-[#E2E8F0] px-3 text-[12px] sm:col-span-4" />
          <input required type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://hooks.slack.com/services/..." className="h-9 rounded-lg border border-[#E2E8F0] px-3 text-[12px] sm:col-span-6" />
          <button type="submit" className="h-9 rounded-lg bg-[#2563EB] px-3 text-[12px] font-medium text-white hover:bg-[#1D4ED8] sm:col-span-2">Add</button>
        </form>

        {webhooks.length > 0 && (
          <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
            {webhooks.map((ep) => (
              <div key={ep.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-[12px]">
                <div className="min-w-0">
                  <p className="font-medium text-[#0F172A]">{ep.label}</p>
                  <p className="truncate text-[11px] text-[#64748B]">{ep.url}</p>
                </div>
                <div className="flex items-center gap-2">
                  {ep.lastStatus !== null && ep.lastStatus !== undefined && (
                    <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px]">HTTP {ep.lastStatus}</span>
                  )}
                  <button type="button" onClick={() => handleTest(ep.id)} className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] px-2 py-1 text-[11px] hover:bg-[#F7F8FA]">
                    <Send className="h-3 w-3" /> Test
                  </button>
                  <button type="button" onClick={() => handleDelete(ep.id)} className="text-[#94A3B8] hover:text-[#DC2626]" aria-label="Delete webhook">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
