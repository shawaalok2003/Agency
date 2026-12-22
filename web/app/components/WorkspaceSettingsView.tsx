'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/src/api/client';
import { SUPPORTED_CURRENCIES, currencyLabel, formatMoney } from '@/src/utils/currency';
import { Building2, CheckCircle2, Cloud, Hash, Palette, Percent, Save } from 'lucide-react';

interface WorkspaceSettings {
  displayName: string;
  logoUrl: string;
  brandColor: string;
  currency: string;
  taxLabel: string;
  taxRate: number;
  invoicePrefix: string;
  nextInvoicePreview?: string;
  uploadsConfigured?: boolean;
}

const COLOR_SWATCHES = ['#2563EB', '#0F172A', '#16A34A', '#7C3AED', '#DC2626', '#D97706'];

export default function WorkspaceSettingsView({
  onSaved,
}: {
  onSaved?: (settings: WorkspaceSettings) => void;
}) {
  const [form, setForm] = useState<WorkspaceSettings>({
    displayName: '',
    logoUrl: '',
    brandColor: '#2563EB',
    currency: 'USD',
    taxLabel: 'Tax',
    taxRate: 0,
    invoicePrefix: 'INV',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/workspace/settings')
      .then(({ data }) => {
        setForm({
          displayName: data.displayName || '',
          logoUrl: data.logoUrl || '',
          brandColor: data.brandColor || '#2563EB',
          currency: data.currency || 'USD',
          taxLabel: data.taxLabel || 'Tax',
          taxRate: Number(data.taxRate || 0),
          invoicePrefix: data.invoicePrefix || 'INV',
          nextInvoicePreview: data.nextInvoicePreview,
          uploadsConfigured: Boolean(data.uploadsConfigured),
        });
      })
      .catch(() => setError('Could not load workspace settings.'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');
    try {
      const { data } = await api.patch('/workspace/settings', {
        displayName: form.displayName.trim() || undefined,
        logoUrl: form.logoUrl.trim() || null,
        brandColor: form.brandColor,
        currency: form.currency,
        taxLabel: form.taxLabel.trim() || 'Tax',
        taxRate: Number(form.taxRate) || 0,
        invoicePrefix: form.invoicePrefix.trim().toUpperCase() || 'INV',
      });
      setForm((prev) => ({
        ...prev,
        ...data,
        logoUrl: data.logoUrl || '',
        taxRate: Number(data.taxRate || 0),
      }));
      setNotice('Workspace settings saved. Your Client Portal and new invoices will use these defaults.');
      onSaved?.(data);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'Failed to save workspace settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-sm text-[#64748B]">
        Loading workspace settings...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-[#E2E8F0] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A]">Workspace Settings</h1>
          <p className="mt-1 text-[14px] text-[#64748B]">
            Configure agency branding for your Client Portal, default currency, tax label, and invoice numbering.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-[13px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#DC2626]">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[13px] text-[#16A34A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Agency Branding */}
      <section className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
          <Building2 className="h-4 w-4 text-[#2563EB]" />
          Agency Branding (Shown in Client Portal)
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ws-display-name" className="mb-1.5 block text-[12px] font-medium text-[#0F172A]">
              Agency display name
            </label>
            <input
              id="ws-display-name"
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              placeholder="Buildstead Studio"
              className="h-10 w-full rounded-lg border border-[#E2E8F0] px-3 text-[13px] text-[#0F172A]"
            />
          </div>
          <div>
            <label htmlFor="ws-logo-url" className="mb-1.5 block text-[12px] font-medium text-[#0F172A]">
              Logo URL (https://...)
            </label>
            <input
              id="ws-logo-url"
              type="url"
              value={form.logoUrl}
              onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
              placeholder="https://example.com/logo.png"
              className="h-10 w-full rounded-lg border border-[#E2E8F0] px-3 text-[13px] text-[#0F172A]"
            />
          </div>
        </div>

        <div>
          <label className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-[#0F172A]">
            <Palette className="h-3.5 w-3.5 text-[#64748B]" />
            Portal accent color
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            {COLOR_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setForm({ ...form, brandColor: hex })}
                aria-label={`Select color ${hex}`}
                className={`h-7 w-7 rounded-full border-2 transition-transform ${
                  form.brandColor.toLowerCase() === hex.toLowerCase() ? 'scale-110 border-[#0F172A]' : 'border-white shadow'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <input
              type="text"
              value={form.brandColor}
              onChange={(e) => setForm({ ...form, brandColor: e.target.value })}
              maxLength={7}
              className="h-8 w-24 rounded-md border border-[#E2E8F0] px-2 font-mono text-[12px] text-[#0F172A]"
            />
          </div>
        </div>

        {/* Live Brand Preview */}
        <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] p-4">
          <div className="flex items-center gap-3">
            {form.logoUrl ? (
              <img src={form.logoUrl} alt="Agency logo preview" className="h-8 w-8 rounded-md border border-[#E2E8F0] bg-white object-contain" />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-md text-xs font-semibold text-white" style={{ backgroundColor: form.brandColor }}>
                {(form.displayName || 'A').charAt(0).toUpperCase()}
              </span>
            )}
            <div>
              <p className="text-[13px] font-semibold text-[#0F172A]">{form.displayName || 'Your Agency'}</p>
              <p className="text-[11px] text-[#64748B]">Client Portal header preview</p>
            </div>
          </div>
          <span className="rounded-md px-3 py-1 text-[11px] font-medium text-white" style={{ backgroundColor: form.brandColor }}>
            Approve Deliverable
          </span>
        </div>
      </section>

      {/* Currency, Tax & Invoice Numbering */}
      <section className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
          <Hash className="h-4 w-4 text-[#2563EB]" />
          Currency, Tax &amp; Invoice Numbering
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ws-currency" className="mb-1.5 block text-[12px] font-medium text-[#0F172A]">
              Workspace currency
            </label>
            <select
              id="ws-currency"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-[13px] text-[#0F172A]"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {currencyLabel(c)} &mdash; {formatMoney(14500, c)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ws-prefix" className="mb-1.5 block text-[12px] font-medium text-[#0F172A]">
              Invoice prefix
            </label>
            <input
              id="ws-prefix"
              value={form.invoicePrefix}
              onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value.toUpperCase() })}
              maxLength={10}
              placeholder="INV"
              className="h-10 w-full rounded-lg border border-[#E2E8F0] px-3 font-mono text-[13px] text-[#0F172A]"
            />
            <p className="mt-1 text-[11px] text-[#64748B]">
              Next invoice preview: <strong className="font-mono text-[#0F172A]">{form.nextInvoicePreview || `${form.invoicePrefix}-${new Date().getFullYear()}-001`}</strong>
            </p>
          </div>

          <div>
            <label htmlFor="ws-tax-label" className="mb-1.5 block text-[12px] font-medium text-[#0F172A]">
              Tax label (e.g., Tax, VAT, GST)
            </label>
            <input
              id="ws-tax-label"
              value={form.taxLabel}
              onChange={(e) => setForm({ ...form, taxLabel: e.target.value })}
              placeholder="Tax"
              className="h-10 w-full rounded-lg border border-[#E2E8F0] px-3 text-[13px] text-[#0F172A]"
            />
          </div>

          <div>
            <label htmlFor="ws-tax-rate" className="mb-1.5 flex items-center gap-1 text-[12px] font-medium text-[#0F172A]">
              <Percent className="h-3.5 w-3.5 text-[#64748B]" /> Default tax rate (%)
            </label>
            <input
              id="ws-tax-rate"
              type="number"
              min="0"
              max="50"
              step="0.01"
              value={form.taxRate}
              onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })}
              className="h-10 w-full rounded-lg border border-[#E2E8F0] px-3 font-mono text-[13px] text-[#0F172A]"
            />
          </div>
        </div>
      </section>

      {/* File Storage Status */}
      <section className="rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-5">
        <div className="flex items-start gap-3">
          <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
          <div>
            <h2 className="text-[14px] font-semibold text-[#0F172A]">
              Direct File Uploads (AWS S3 / Cloudflare R2):{' '}
              <span className={form.uploadsConfigured ? 'text-[#16A34A]' : 'text-[#D97706]'}>
                {form.uploadsConfigured ? 'Connected' : 'Not configured yet'}
              </span>
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-[#64748B]">
              {form.uploadsConfigured
                ? 'Presigned direct uploads are enabled for images, PDFs, MP4 videos, and ZIP files up to 50 MB.'
                : 'Set S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY (and optional S3_ENDPOINT / S3_PUBLIC_URL for Cloudflare R2) on the backend to enable drag-and-drop file uploads. External URLs work anytime.'}
            </p>
          </div>
        </div>
      </section>
    </form>
  );
}
