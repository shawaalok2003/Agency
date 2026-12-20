'use client';

import React from 'react';
import Link from 'next/link';

export default function PricingPage() {
    return (
        <div className="bg-[#030712] text-slate-300 font-sans min-h-screen relative overflow-x-hidden selection:bg-indigo-500 selection:text-white">
            <style jsx global>{`
                .glass {
                    background: rgba(255, 255, 255, 0.02);
                    backdrop-filter: blur(12px);
                    border: 1px solid rgba(255, 255, 255, 0.08);
                }
                .glass-card {
                    background: rgba(255, 255, 255, 0.03);
                    backdrop-filter: blur(12px);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                }
                .hero-gradient-text {
                    background: linear-gradient(135deg, #fff 0%, #94a3b8 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                }
                .glow-indigo {
                    background: radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, transparent 70%);
                }
                .glow-emerald {
                    background: radial-gradient(circle, rgba(16, 185, 129, 0.1) 0%, transparent 70%);
                }
                .free-glow {
                    box-shadow: 0 0 50px -10px rgba(99, 102, 241, 0.35);
                    border: 1px solid rgba(99, 102, 241, 0.4);
                }
            `}</style>

            {/* Background Glows */}
            <div className="fixed top-0 left-0 w-full h-full pointer-events-none">
                <div className="absolute -top-[10%] -left-[10%] w-[60%] h-[60%] glow-indigo"></div>
                <div className="absolute bottom-0 right-0 w-[50%] h-[50%] glow-emerald"></div>
            </div>

            {/* Navigation */}
            <nav className="fixed top-0 left-0 right-0 z-50 flex justify-center pt-6 px-4">
                <div className="glass max-w-7xl w-full flex items-center justify-between px-6 sm:px-8 py-3.5 rounded-full shadow-2xl">
                    <Link href="/" className="flex items-center gap-2.5 group">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 p-[1px] shadow-lg shadow-indigo-500/25 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                            <div className="w-full h-full bg-[#070b14] rounded-[11px] flex items-center justify-center">
                                <span className="material-symbols-outlined text-indigo-400 text-xl font-bold">sync_alt</span>
                            </div>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-xl font-black tracking-tight text-white flex items-center">
                                Scope<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">Sync</span>
                            </span>
                            <span className="text-[10px] text-gray-400 font-medium -mt-1">Free Agency CRM</span>
                        </div>
                    </Link>

                    <div className="hidden md:flex items-center gap-8">
                        <Link href="/workflow" className="text-slate-400 hover:text-white text-sm font-medium transition-colors">
                            Workflow
                        </Link>
                        <Link href="/features" className="text-slate-400 hover:text-white text-sm font-medium transition-colors">
                            Features
                        </Link>
                        <Link href="/pricing" className="text-indigo-400 hover:text-indigo-300 text-sm font-semibold flex items-center gap-1.5 transition-colors">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                            100% Free Software
                        </Link>
                    </div>

                    <div className="flex items-center gap-3">
                        <Link href="/login">
                            <button className="text-slate-400 hover:text-white text-sm font-medium px-3 py-2 transition-colors">
                                Sign In
                            </button>
                        </Link>
                        <Link href="/login">
                            <button className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold px-5 py-2.5 rounded-full transition-all shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40">
                                Get Started Free
                            </button>
                        </Link>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-6 pt-44 sm:pt-48 pb-28 relative">
                {/* Page Heading */}
                <div className="text-center mb-16">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold uppercase tracking-widest border border-emerald-500/20 mb-6">
                        <span>★</span> Zero Costing • Free To Use For Now
                    </div>
                    <h1 className="hero-gradient-text text-5xl md:text-7xl font-black tracking-tight mb-6">
                        ScopeSync is Free. <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-cyan-400 to-emerald-400">
                            Zero Costing • Free To Use For Now
                        </span>
                    </h1>
                    <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed">
                        We removed subscription tiers and costing barriers. Every agency feature is fully unlocked and free to use for now for your entire team and unlimited clients.
                    </p>
                </div>

                {/* Free Software Feature Spotlight Card */}
                <div className="max-w-4xl mx-auto mb-24">
                    <div className="glass-card free-glow rounded-[2.5rem] p-8 sm:p-14 relative overflow-hidden bg-[#090d1e]/90">
                        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 blur-[100px] rounded-full pointer-events-none"></div>

                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-10 border-b border-white/10">
                            <div>
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-emerald-500/20 text-emerald-400 font-bold text-xs uppercase tracking-wider mb-3">
                                    Full Agency Edition
                                </div>
                                <h3 className="text-3xl sm:text-4xl font-extrabold text-white">ScopeSync Core</h3>
                                <p className="text-slate-400 text-sm mt-1">Complete agency CRM for creative studios & dev shops.</p>
                            </div>
                            <div className="text-left md:text-right">
                                <div className="text-5xl sm:text-6xl font-black text-white flex items-baseline md:justify-end gap-2">
                                    ₹0 <span className="text-lg font-semibold text-emerald-400 tracking-wide uppercase">Free To Use For Now</span>
                                </div>
                                <span className="text-xs text-slate-400">No credit card • Free to use for now • No per-seat fee</span>
                            </div>
                        </div>

                        {/* Feature Checklist */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-8 py-10">
                            {[
                                'Unlimited Projects & Scope Trackers',
                                'Unlimited Client Magic Link Approvals',
                                'Daily Attendance & Check-In System',
                                'Live Daily Task Reports & Workload Feed',
                                'Interactive Kanban Sprint Boards',
                                'Automated Invoicing & GST Math',
                                'Inter-Team Real-time Chat',
                                'GitHub Organization Commit Sync',
                                'Deliverable Audit Trail & History',
                                'White-labeled Client Portals'
                            ].map((feature, i) => (
                                <div key={i} className="flex items-center gap-3 text-sm text-slate-200">
                                    <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                                        <span className="material-symbols-outlined text-sm font-bold">check</span>
                                    </div>
                                    <span>{feature}</span>
                                </div>
                            ))}
                        </div>

                        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6">
                            <div className="text-xs text-slate-400">
                                Ready to deploy? Instant setup takes under 60 seconds.
                            </div>
                            <Link href="/login" className="w-full sm:w-auto">
                                <button className="w-full sm:w-auto px-10 py-4 bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white font-extrabold text-base rounded-2xl shadow-xl shadow-indigo-600/30 transition-all hover:scale-[1.02]">
                                    Launch ScopeSync Free →
                                </button>
                            </Link>
                        </div>
                    </div>
                </div>

                {/* FAQ Section */}
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-3xl font-black text-white text-center mb-12">Frequently Asked Questions</h2>
                    <div className="space-y-4">
                        {[
                            {
                                q: "Why is ScopeSync free to use for now?",
                                a: "We believe agencies and clients do their best work when tools facilitate collaboration rather than gatekeeping it behind paywalls and per-seat taxes. ScopeSync is built to provide an uncompromised project and scope CRM."
                            },
                            {
                                q: "Are there any hidden costs or feature restrictions?",
                                a: "No. You get access to all features: project workspaces, client approvals, team attendance, daily trackers, invoicing, and pipelines without any charges."
                            },
                            {
                                q: "Can I add multiple clients and team members?",
                                a: "Yes. ScopeSync does not restrict how many projects you create, how many team members join, or how many clients access project approval portals."
                            },
                            {
                                q: "How do I start?",
                                a: "Click 'Get Started Free' or 'Sign In', create your workspace account, and invite your team or create your first project immediately."
                            }
                        ].map((faq, i) => (
                            <div key={i} className="glass p-6 sm:p-8 rounded-2xl border border-white/5 bg-[#080d1d]/60">
                                <h3 className="text-lg font-bold text-white mb-2">{faq.q}</h3>
                                <p className="text-sm text-slate-400 leading-relaxed">{faq.a}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Bottom CTA */}
                <div className="text-center mt-24">
                    <Link href="/login">
                        <button className="px-10 py-4 bg-white text-[#030712] font-black text-base rounded-2xl hover:bg-slate-200 transition-all shadow-xl">
                            Start Using ScopeSync Today (Free)
                        </button>
                    </Link>
                </div>
            </main>

            {/* Footer */}
            <footer className="max-w-7xl mx-auto px-6 py-16 border-t border-white/5 relative">
                <div className="flex flex-col md:flex-row justify-between items-center gap-6 text-slate-500 text-sm">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-400 flex items-center justify-center p-[1px]">
                            <div className="w-full h-full bg-[#070b14] rounded-[7px] flex items-center justify-center">
                                <span className="material-symbols-outlined text-indigo-400 text-sm font-bold">sync_alt</span>
                            </div>
                        </div>
                        <span className="text-base font-extrabold tracking-tight text-white">
                            Scope<span className="text-indigo-400">Sync</span>
                        </span>
                    </div>
                    <div className="flex gap-8 text-sm text-slate-400">
                        <Link href="/workflow" className="hover:text-white transition-colors">Workflow</Link>
                        <Link href="/features" className="hover:text-white transition-colors">Features</Link>
                        <Link href="/login" className="hover:text-white transition-colors">Login</Link>
                    </div>
                    <p>
                        © 2026 ScopeSync — A product of{' '}
                        <a
                            href="https://buildsteadstudio.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-400 hover:text-indigo-300 hover:underline"
                        >
                            Buildstead Studio
                        </a>
                        . Free Agency &amp; Scope Management Software.
                    </p>
                </div>
            </footer>
        </div>
    );
}
