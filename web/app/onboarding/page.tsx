'use client';

import ScopeLoader from '@/app/components/ScopeLoader';
import ScopeMark from '@/app/components/ScopeMark';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, ExternalLink } from 'lucide-react';
import { api } from '@/src/api/client';

const STEPS = [
  'Workspace',
  'Agency details',
  'First client',
  'First project',
  'Deliverables',
  'Invite team',
  'Portal preview',
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [user, setUser] = useState<{ name?: string; email?: string; companyName?: string; phone?: string } | null>(null);

  const [agencyName, setAgencyName] = useState('');
  const [phone, setPhone] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [projectName, setProjectName] = useState('');
  const [createdProjectId, setCreatedProjectId] = useState('');
  const [createdClientToken, setCreatedClientToken] = useState('');
  const [scopeContent, setScopeContent] = useState('');
  const [scopePrice, setScopePrice] = useState('5000');
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberPassword, setMemberPassword] = useState('');

  useEffect(() => {
    api
      .get('/auth/me')
      .then(({ data }) => {
        setUser(data);
        setAgencyName(data.name || '');
        setPhone(data.phone || '');
      })
      .catch(() => router.replace('/login'))
      .finally(() => setLoading(false));
  }, [router]);

  const handleNext = async () => {
    setError('');
    setSaving(true);
    try {
      if (step === 1 && (agencyName.trim() || phone.trim())) {
        await api.patch('/auth/me', {
          name: agencyName.trim() || undefined,
          phone: phone.trim() || null,
        });
      } else if (step === 2 && clientName.trim() && clientEmail.trim()) {
        await api.post('/contacts', {
          name: clientName.trim(),
          email: clientEmail.trim(),
          type: 'CLIENT',
        });
      } else if (step === 3 && projectName.trim()) {
        const { data } = await api.post('/projects', {
          name: projectName.trim(),
          clientEmail: clientEmail.trim() || undefined,
        });
        setCreatedProjectId(data.id);
        setCreatedClientToken(data.clientAccessParam || '');
      } else if (step === 4 && createdProjectId && scopeContent.trim()) {
        await api.post(`/projects/${createdProjectId}/scopes`, {
          content: scopeContent.trim(),
          price: Number(scopePrice) || 0,
        });
      } else if (step === 5 && memberName.trim() && memberEmail.trim() && memberPassword.length >= 8) {
        await api.post('/auth/create-team-user', {
          name: memberName.trim(),
          email: memberEmail.trim(),
          password: memberPassword,
          role: 'SALES',
          department: 'SALES',
        });
      }
      setStep((s) => Math.min(STEPS.length - 1, s + 1));
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'Could not save this step. You can fix the input or skip for now.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <ScopeLoader label="Loading workspace setup..." />;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A]">
      <header className="flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-2.5 text-[#0F172A]">
          <ScopeMark />
          <span className="text-[15px] font-semibold tracking-tight">ScopeSync</span>
        </Link>
        <Link href="/" className="text-[13px] font-medium text-[#64748B] hover:text-[#0F172A]">
          Skip setup to dashboard
        </Link>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-12">
        <ol className="mb-8 flex flex-wrap gap-2" aria-label="Onboarding steps">
          {STEPS.map((label, idx) => {
            const done = idx < step;
            const current = idx === step;
            return (
              <li
                key={label}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium ${
                  current
                    ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]'
                    : done
                    ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#16A34A]'
                    : 'border-[#E2E8F0] bg-white text-[#64748B]'
                }`}
              >
                {done ? <Check className="h-3 w-3" aria-hidden="true" /> : <span>{idx + 1}.</span>}
                <span>{label}</span>
              </li>
            );
          })}
        </ol>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-7 shadow-[0_6px_24px_rgba(15,23,42,0.05)] sm:p-8">
          {error && (
            <div role="alert" className="mb-5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[13px] text-[#DC2626]">
              {error}
            </div>
          )}

          {step === 0 && (
            <div className="space-y-3">
              <h1 className="text-[24px] font-semibold text-[#0F172A]">Your workspace is ready</h1>
              <p className="text-[14px] text-[#64748B]">
                Signed in as <strong className="text-[#0F172A]">{user?.email}</strong> in workspace{' '}
                <code className="rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[12px] text-[#2563EB]">{user?.companyName}</code>.
              </p>
              <p className="text-[14px] text-[#64748B]">
                Walk through these optional steps to configure your agency, first client, project scope, and client portal.
              </p>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h1 className="text-[20px] font-semibold text-[#0F172A]">Configure agency contact details</h1>
              <div>
                <label htmlFor="ob-name" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Owner / Contact name</label>
                <input id="ob-name" value={agencyName} onChange={(e) => setAgencyName(e.target.value)} className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-[14px] text-[#0F172A]" />
              </div>
              <div>
                <label htmlFor="ob-phone" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Phone (optional)</label>
                <input id="ob-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555 0100" className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-[14px] text-[#0F172A]" />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h1 className="text-[20px] font-semibold text-[#0F172A]">Add your first client</h1>
              <div>
                <label htmlFor="ob-client-name" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Client name</label>
                <input id="ob-client-name" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Northwind Retail" className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-[14px] text-[#0F172A]" />
              </div>
              <div>
                <label htmlFor="ob-client-email" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Client email</label>
                <input id="ob-client-email" type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} placeholder="client@northwind.example" className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-[14px] text-[#0F172A]" />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h1 className="text-[20px] font-semibold text-[#0F172A]">Create your first project</h1>
              <div>
                <label htmlFor="ob-proj" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Project name</label>
                <input id="ob-proj" value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="Website Redesign" className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-[14px] text-[#0F172A]" />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h1 className="text-[20px] font-semibold text-[#0F172A]">Define initial scope &amp; deliverables</h1>
              {!createdProjectId && <p className="text-[12px] text-[#D97706]">Create a project in the previous step first, or skip this step.</p>}
              <div>
                <label htmlFor="ob-scope" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Scope summary &amp; deliverables</label>
                <textarea id="ob-scope" rows={4} value={scopeContent} onChange={(e) => setScopeContent(e.target.value)} placeholder="Homepage, features page, responsive mobile layouts, 2 revision rounds..." className="w-full rounded-lg border border-[#E2E8F0] bg-white p-3 text-[14px] text-[#0F172A]" />
              </div>
              <div>
                <label htmlFor="ob-price" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Agreed budget</label>
                <input id="ob-price" type="number" min="0" value={scopePrice} onChange={(e) => setScopePrice(e.target.value)} className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-[14px] text-[#0F172A]" />
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <h1 className="text-[20px] font-semibold text-[#0F172A]">Invite a team member (optional)</h1>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="ob-tm-name" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Name</label>
                  <input id="ob-tm-name" value={memberName} onChange={(e) => setMemberName(e.target.value)} placeholder="Jordan Lee" className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-[14px] text-[#0F172A]" />
                </div>
                <div>
                  <label htmlFor="ob-tm-email" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Email</label>
                  <input id="ob-tm-email" type="email" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} placeholder="jordan@agency.com" className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-[14px] text-[#0F172A]" />
                </div>
              </div>
              <div>
                <label htmlFor="ob-tm-pw" className="mb-1.5 block text-[13px] font-medium text-[#0F172A]">Temporary password (min 8 chars)</label>
                <input id="ob-tm-pw" type="password" value={memberPassword} onChange={(e) => setMemberPassword(e.target.value)} placeholder="Share securely with your teammate" className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-[14px] text-[#0F172A]" />
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <h1 className="text-[24px] font-semibold text-[#0F172A]">You are all set</h1>
              <p className="text-[14px] text-[#64748B]">
                Open your dashboard to manage projects, track tasks, or share your client portal link.
              </p>
              {createdClientToken && (
                <Link
                  href={`/client/access/${createdClientToken}`}
                  target="_blank"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] px-4 py-2.5 text-[13px] font-medium text-[#2563EB] hover:bg-[#EFF6FF]"
                >
                  Open client portal preview
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-[#E2E8F0] pt-5">
            {step > 0 ? (
              <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-[13px] font-medium text-[#0F172A] hover:bg-[#F7F8FA]">
                Back
              </button>
            ) : <span />}

            <div className="flex items-center gap-3">
              {step < STEPS.length - 1 && (
                <button type="button" onClick={() => { setError(''); setStep((s) => Math.min(STEPS.length - 1, s + 1)); }} className="text-[13px] font-medium text-[#64748B] hover:text-[#0F172A]">
                  Skip
                </button>
              )}
              {step < STEPS.length - 1 ? (
                <button type="button" disabled={saving} onClick={handleNext} className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60">
                  {saving ? <ScopeLoader variant="inline" label="Saving..." /> : 'Save & continue'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button type="button" onClick={() => router.push('/')} className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#15803D]">
                  Go to dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
