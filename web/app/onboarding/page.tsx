'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeftRight, ArrowRight, Check, ExternalLink } from 'lucide-react';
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
      .catch(() => {
        router.replace('/login');
      })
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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#030712] text-sm text-slate-400">
        Loading workspace setup...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100">
      <header className="flex h-16 items-center justify-between border-b border-white/[0.08] px-4 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-2.5 text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6366F1] text-white">
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight">
            Scope<span className="text-[#818CF8]">Sync</span>
          </span>
        </Link>
        <Link href="/" className="text-xs font-medium text-slate-400 hover:text-white">
          Skip setup to dashboard
        </Link>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-12">
        {/* Progress bar */}
        <ol className="mb-8 flex flex-wrap gap-2" aria-label="Onboarding steps">
          {STEPS.map((label, idx) => {
            const done = idx < step;
            const current = idx === step;
            return (
              <li
                key={label}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                  current
                    ? 'border-[#6366F1] bg-[#6366F1]/15 text-white'
                    : done
                    ? 'border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981]'
                    : 'border-white/10 bg-[#111827] text-slate-500'
                }`}
              >
                {done ? <Check className="h-3 w-3" aria-hidden="true" /> : <span>{idx + 1}.</span>}
                <span>{label}</span>
              </li>
            );
          })}
        </ol>

        <div className="rounded-2xl border border-white/10 bg-[#111827] p-6 sm:p-8">
          {error && (
            <div role="alert" className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-200">
              {error}
            </div>
          )}

          {step === 0 && (
            <div className="space-y-3">
              <h1 className="text-2xl font-semibold text-white">Your workspace is ready</h1>
              <p className="text-sm text-slate-400">
                Signed in as <strong className="text-white">{user?.email}</strong> in isolated workspace{' '}
                <code className="rounded bg-[#0B1120] px-1.5 py-0.5 text-xs text-[#38BDF8]">{user?.companyName}</code>.
              </p>
              <p className="text-sm text-slate-400">
                Walk through these optional steps to configure your agency, first client, project scope, and client portal.
              </p>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h1 className="text-xl font-semibold text-white">Configure agency contact details</h1>
              <div>
                <label htmlFor="ob-name" className="mb-1.5 block text-xs font-medium text-slate-300">Owner / Contact name</label>
                <input id="ob-name" value={agencyName} onChange={(e) => setAgencyName(e.target.value)} className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-2.5 text-sm text-white" />
              </div>
              <div>
                <label htmlFor="ob-phone" className="mb-1.5 block text-xs font-medium text-slate-300">Phone (optional)</label>
                <input id="ob-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555 0100" className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-2.5 text-sm text-white" />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h1 className="text-xl font-semibold text-white">Add your first client</h1>
              <div>
                <label htmlFor="ob-client-name" className="mb-1.5 block text-xs font-medium text-slate-300">Client name</label>
                <input id="ob-client-name" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Northwind Retail" className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-2.5 text-sm text-white" />
              </div>
              <div>
                <label htmlFor="ob-client-email" className="mb-1.5 block text-xs font-medium text-slate-300">Client email</label>
                <input id="ob-client-email" type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} placeholder="client@northwind.example" className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-2.5 text-sm text-white" />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h1 className="text-xl font-semibold text-white">Create your first project</h1>
              <div>
                <label htmlFor="ob-proj" className="mb-1.5 block text-xs font-medium text-slate-300">Project name</label>
                <input id="ob-proj" value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="Website Redesign" className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-2.5 text-sm text-white" />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h1 className="text-xl font-semibold text-white">Define initial scope &amp; deliverables</h1>
              {!createdProjectId && (
                <p className="text-xs text-amber-300">Create a project in the previous step first, or skip this step.</p>
              )}
              <div>
                <label htmlFor="ob-scope" className="mb-1.5 block text-xs font-medium text-slate-300">Scope summary &amp; deliverables</label>
                <textarea id="ob-scope" rows={4} value={scopeContent} onChange={(e) => setScopeContent(e.target.value)} placeholder="Homepage, features page, responsive mobile layouts, 2 revision rounds..." className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-2.5 text-sm text-white" />
              </div>
              <div>
                <label htmlFor="ob-price" className="mb-1.5 block text-xs font-medium text-slate-300">Agreed budget</label>
                <input id="ob-price" type="number" min="0" value={scopePrice} onChange={(e) => setScopePrice(e.target.value)} className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-2.5 text-sm text-white" />
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <h1 className="text-xl font-semibold text-white">Invite a team member (optional)</h1>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="ob-tm-name" className="mb-1.5 block text-xs font-medium text-slate-300">Name</label>
                  <input id="ob-tm-name" value={memberName} onChange={(e) => setMemberName(e.target.value)} placeholder="Jordan Lee" className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-2.5 text-sm text-white" />
                </div>
                <div>
                  <label htmlFor="ob-tm-email" className="mb-1.5 block text-xs font-medium text-slate-300">Email</label>
                  <input id="ob-tm-email" type="email" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} placeholder="jordan@agency.com" className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-2.5 text-sm text-white" />
                </div>
              </div>
              <div>
                <label htmlFor="ob-tm-pw" className="mb-1.5 block text-xs font-medium text-slate-300">Temporary password (min 8 chars)</label>
                <input id="ob-tm-pw" type="password" value={memberPassword} onChange={(e) => setMemberPassword(e.target.value)} placeholder="Share securely with your teammate" className="w-full rounded-lg border border-white/10 bg-[#0B1120] px-3 py-2.5 text-sm text-white" />
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <h1 className="text-2xl font-semibold text-white">You are all set</h1>
              <p className="text-sm text-slate-400">
                Open your dashboard to manage projects, track tasks, or share your client portal link.
              </p>
              {createdClientToken && (
                <Link
                  href={`/client/access/${createdClientToken}`}
                  target="_blank"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0B1120] px-4 py-2.5 text-sm font-medium text-[#38BDF8] hover:border-white/25"
                >
                  Open client portal preview
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-5">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-white/[0.05]"
              >
                Back
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-3">
              {step < STEPS.length - 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setStep((s) => Math.min(STEPS.length - 1, s + 1));
                  }}
                  className="text-sm font-medium text-slate-400 hover:text-white"
                >
                  Skip
                </button>
              )}
              {step < STEPS.length - 1 ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-5 py-2 text-sm font-medium text-white hover:bg-[#5558E6] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save & continue'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => router.push('/')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#10B981] px-5 py-2 text-sm font-medium text-[#030712] hover:bg-emerald-400"
                >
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
