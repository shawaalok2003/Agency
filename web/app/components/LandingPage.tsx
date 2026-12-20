'use client';

import React from 'react';
import Link from 'next/link';

export default function LandingPage() {
    return (
        <div className="bg-[#030712] text-slate-300 font-sans min-h-screen relative overflow-x-hidden selection:bg-indigo-500 selection:text-white">
            <style jsx global>{`
                .glass {
                    background: rgba(255, 255, 255, 0.02);
                    backdrop-filter: blur(12px);
                    border: 1px solid rgba(255, 255, 255, 0.08);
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
                .tilted-dashboard {
                    transform: perspective(1000px) rotateX(10deg) rotateY(-10deg) rotateZ(2deg);
                    box-shadow: -20px 20px 50px rgba(0, 0, 0, 0.5);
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
                        <a href="#free-software" className="text-indigo-400 hover:text-indigo-300 text-sm font-semibold flex items-center gap-1.5 transition-colors">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                            100% Free Software
                        </a>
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

            <main className="relative pt-44 sm:pt-48 pb-28 px-4">
                <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
                    <div className="space-y-8 text-center lg:text-left">
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass text-emerald-400 text-xs font-bold uppercase tracking-widest border border-emerald-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                            A Product of Buildstead Studio • Free To Use
                        </div>

                        <h1 className="text-5xl md:text-7xl font-black leading-[1.08] tracking-tight text-white">
                            <span className="hero-gradient-text">The Scope & Project CRM</span> <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-indigo-300 to-cyan-400">
                                for Modern Agencies
                            </span>
                        </h1>

                        <p className="text-slate-400 text-lg md:text-xl max-w-xl mx-auto lg:mx-0 leading-relaxed">
                            Sync scope, client approvals, milestone deliverables, and team attendance in one unified command center. Free to use for now — zero costing, no subscriptions, no credit card required.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                            <Link href="/login">
                                <button className="px-8 py-4 bg-gradient-to-r from-indigo-600 to-indigo-500 text-white font-bold rounded-2xl shadow-2xl shadow-indigo-600/30 hover:scale-[1.02] transition-all w-full sm:w-auto">
                                    Launch Free Software
                                </button>
                            </Link>
                            <Link href="/workflow">
                                <button className="px-8 py-4 glass text-white font-bold rounded-2xl hover:bg-white/5 transition-all flex items-center justify-center gap-2 w-full sm:w-auto border border-white/10 hover:border-white/20">
                                    <span>Explore Workflow</span>
                                    <span className="text-xs text-indigo-400 font-mono">→</span>
                                </button>
                            </Link>
                        </div>

                        <div className="pt-2 flex items-center justify-center lg:justify-start gap-6 text-xs text-slate-400">
                            <span className="flex items-center gap-1.5">
                                <span className="text-emerald-400 font-bold">✓</span> No Costing / Zero Fees
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="text-emerald-400 font-bold">✓</span> Unlimited Projects
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="text-emerald-400 font-bold">✓</span> Client Portals Included
                            </span>
                        </div>
                    </div>

                    <div className="relative group mt-12 lg:mt-0">
                        <div className="absolute -inset-4 bg-indigo-500/10 blur-3xl rounded-full"></div>
                        <div className="tilted-dashboard glass p-2 rounded-[2rem] overflow-hidden border border-white/10">
                            <div className="w-full aspect-[4/3] bg-slate-900 rounded-[1.5rem] bg-cover bg-center overflow-hidden relative">
                                <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center">
                                    <img src="/agnecyos-hero.jpg" alt="ScopeSync Dashboard Preview" className="w-full h-full object-cover" />
                                </div>
                            </div>
                        </div>
                        <div className="absolute -bottom-8 -left-8 glass p-6 rounded-2xl hidden md:block border border-white/10 shadow-xl">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-500">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                                        <path fillRule="evenodd" d="M15.22 6.268a.75.75 0 01.968-.432l5.942 2.28a.75.75 0 01.431.97l-2.28 5.941a.75.75 0 11-1.4-.537l1.63-4.251-1.086.483a6 6 0 00-2.738 7.056L19.5 20.25l-.75.75-2.55-2.763a6 6 0 00-7.056-2.738l-.75 3.518a.75.75 0 11-1.47-.297l.75-3.518a7.5 7.5 0 013.417-8.82l.607-2.853z" clipRule="evenodd" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="text-white font-bold">+124% Team Efficiency</div>
                                    <div className="text-emerald-400 text-xs uppercase font-bold tracking-wider">ScopeSync Free Edition</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* Workflow Stages */}
            <section className="py-24 px-4 relative">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16">
                        <div className="inline-block py-1 px-3 rounded-full bg-indigo-500/10 text-indigo-400 text-xs font-bold uppercase tracking-wider mb-4 border border-indigo-500/20">
                            Modular Capabilities
                        </div>
                        <h2 className="text-white text-4xl md:text-5xl font-black tracking-tight mb-4">Engineered for Creative Delivery</h2>
                        <p className="text-slate-400 max-w-2xl mx-auto text-lg">Four stages of mastery to take your client projects from kickoff to completion without scope creep.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[
                            { title: 'Scope & Pipeline', icon: '⊞', desc: 'Define line-item deliverables, lock scope baselines, and visualize pipeline stages from lead to signed contract.', step: '01' },
                            { title: 'Tasks & Sprints', icon: '⚡', desc: 'Break down deliverables into sprint tasks. Connect GitHub to track commits and deployment pull requests.', step: '02' },
                            { title: 'Client Approvals', icon: '✍️', desc: 'Generate secure magic links for clients to review deliverables, leave feedback, and sign off in real time.', step: '03' },
                            { title: 'Attendance & Reports', icon: '⏱️', desc: 'Daily check-ins, automated task tracker feeds, and team workload analytics without third-party tools.', step: '04' },
                        ].map((item, i) => (
                            <div key={i} className="glass p-8 rounded-[2rem] relative group hover:border-indigo-500/50 transition-all border border-white/5 bg-[#0a0d16]">
                                <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 mb-8 font-bold text-2xl border border-indigo-500/20">
                                    {item.icon}
                                </div>
                                <h3 className="text-white text-xl font-bold mb-3">{item.title}</h3>
                                <p className="text-slate-400 text-sm leading-relaxed">{item.desc}</p>
                                <div className="absolute top-8 right-8 text-white/5 text-6xl font-black">{item.step}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Dedicated Free Software Promotion Section */}
            <section id="free-software" className="py-24 px-4 bg-gradient-to-b from-transparent via-[#070b1a] to-transparent relative">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16">
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold uppercase tracking-widest border border-emerald-500/20 mb-4">
                            <span>★</span> Free To Use For Now
                        </div>
                        <h2 className="text-white text-4xl md:text-5xl font-black tracking-tight mb-4">
                            ScopeSync Software. <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-indigo-400 to-cyan-400">Zero Costing • Free To Use For Now</span>
                        </h2>
                        <p className="text-slate-400 max-w-2xl mx-auto text-lg">
                            We eliminated subscription tiers and paywalls. ScopeSync gives your agency enterprise-grade operational power free to use for now.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
                        <div className="glass p-8 rounded-3xl border border-white/10 bg-[#090d1e]/80 flex flex-col justify-between">
                            <div>
                                <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center font-bold text-2xl mb-6 border border-indigo-500/30">
                                    ∞
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-3">Unlimited Projects</h3>
                                <p className="text-slate-400 text-sm leading-relaxed">
                                    Manage 5, 50, or 500 active projects simultaneously. No artificial project caps, no archived limits, and no upsell prompts.
                                </p>
                            </div>
                            <div className="mt-8 pt-4 border-t border-white/10 flex items-center gap-2 text-xs text-emerald-400 font-bold uppercase tracking-wider">
                                <span>✓</span> Fully Unlocked
                            </div>
                        </div>

                        <div className="glass p-8 rounded-3xl border border-emerald-500/30 bg-[#091424]/90 flex flex-col justify-between shadow-xl shadow-emerald-950/20">
                            <div>
                                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center font-bold text-2xl mb-6 border border-emerald-500/30">
                                    🌐
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-3">Client Portals & Approvals</h3>
                                <p className="text-slate-400 text-sm leading-relaxed">
                                    Share real-time deliverable preview portals with clients. Obtain digital sign-offs and feedback without charging per client seat.
                                </p>
                            </div>
                            <div className="mt-8 pt-4 border-t border-white/10 flex items-center gap-2 text-xs text-emerald-400 font-bold uppercase tracking-wider">
                                <span>✓</span> Unlimited Client Seats
                            </div>
                        </div>

                        <div className="glass p-8 rounded-3xl border border-white/10 bg-[#090d1e]/80 flex flex-col justify-between">
                            <div>
                                <div className="w-12 h-12 rounded-2xl bg-purple-500/15 text-purple-400 flex items-center justify-center font-bold text-2xl mb-6 border border-purple-500/30">
                                    👥
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-3">Team & Attendance Suite</h3>
                                <p className="text-slate-400 text-sm leading-relaxed">
                                    Live check-ins, end-of-day task tracker feeds, departmental workload visibility, and inter-team chat included out of the box.
                                </p>
                            </div>
                            <div className="mt-8 pt-4 border-t border-white/10 flex items-center gap-2 text-xs text-emerald-400 font-bold uppercase tracking-wider">
                                <span>✓</span> Complete Toolset
                            </div>
                        </div>
                    </div>

                    {/* Comparison Pill Banner */}
                    <div className="glass rounded-3xl p-8 md:p-10 border border-white/10 bg-[#0a0f24] max-w-4xl mx-auto">
                        <div className="grid md:grid-cols-2 gap-8 items-center">
                            <div className="space-y-4">
                                <span className="text-xs font-bold uppercase tracking-widest text-rose-400">Traditional Agency Software</span>
                                <div className="text-2xl font-black text-slate-300 line-through opacity-70">$49 - $299 / month</div>
                                <p className="text-slate-400 text-sm">
                                    Per-seat penalties, limits on client accounts, locked invoicing features, and unexpected annual price increases.
                                </p>
                            </div>
                            <div className="space-y-4 md:border-l md:border-white/10 md:pl-8">
                                <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">ScopeSync Software</span>
                                <div className="text-3xl font-black text-white flex items-baseline gap-2">
                                    $0 <span className="text-sm font-semibold text-emerald-400 uppercase tracking-widest">Free To Use For Now</span>
                                </div>
                                <p className="text-slate-300 text-sm">
                                    Everything included: unlimited projects, client portals, daily attendance, kanban pipelines, and scope approvals.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Bottom CTA */}
            <section className="max-w-7xl mx-auto px-6 py-28 text-center relative overflow-hidden">
                <div className="absolute inset-0 glow-indigo opacity-30"></div>
                <div className="glass p-12 md:p-20 rounded-[3.5rem] relative overflow-hidden border border-white/10">
                    <div className="relative z-10 space-y-8">
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 text-indigo-400 text-xs font-bold uppercase tracking-widest border border-indigo-500/20">
                            Ready to Transform Your Agency?
                        </div>
                        <h2 className="text-white text-4xl md:text-6xl font-black tracking-tight leading-tight">
                            Start using ScopeSync today.<br />Free to use for now. No credit card required.
                        </h2>
                        <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto">
                            Experience modern agency operations without software costing. Empower your team and delight clients with transparent deliverables.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-5 justify-center items-center pt-2">
                            <Link href="/login">
                                <button className="w-full sm:w-auto px-10 py-4 bg-white text-[#030712] font-black text-lg rounded-2xl hover:bg-slate-200 transition-all shadow-xl">
                                    Launch ScopeSync Free
                                </button>
                            </Link>
                            <Link href="/features">
                                <button className="w-full sm:w-auto px-10 py-4 glass text-white font-bold text-lg rounded-2xl hover:bg-white/10 transition-all border border-white/10">
                                    Browse All Features
                                </button>
                            </Link>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-6 pt-4 text-xs text-slate-400">
                            <span className="flex items-center gap-1.5">
                                <span className="text-emerald-400 text-base">✓</span> Instant Workspace Setup
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="text-emerald-400 text-base">✓</span> Full Feature Access
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="text-emerald-400 text-base">✓</span> Zero Recurring Costing
                            </span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="max-w-7xl mx-auto px-6 py-16 border-t border-white/5 relative">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
                    <div className="col-span-1 md:col-span-2 space-y-4">
                        <Link href="/" className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 p-[1px] shadow-lg shadow-indigo-500/25 flex items-center justify-center shrink-0">
                                <div className="w-full h-full bg-[#070b14] rounded-[11px] flex items-center justify-center">
                                    <span className="material-symbols-outlined text-indigo-400 text-lg font-bold">sync_alt</span>
                                </div>
                            </div>
                            <span className="text-xl font-black tracking-tight text-white">
                                Scope<span className="text-indigo-400">Sync</span>
                            </span>
                        </Link>
                        <p className="text-slate-500 max-w-sm text-sm">
                            The modern free agency CRM to manage client deliverables, approvals, attendance, and project scopes without software fees.
                        </p>
                    </div>
                    <div>
                        <h4 className="text-white font-bold text-sm mb-4">Platform</h4>
                        <ul className="space-y-2 text-sm text-slate-400">
                            <li><Link href="/workflow" className="hover:text-white transition-colors">Workflow</Link></li>
                            <li><Link href="/features" className="hover:text-white transition-colors">Features</Link></li>
                            <li><a href="#free-software" className="hover:text-white transition-colors">Free Software</a></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-white font-bold text-sm mb-4">Access</h4>
                        <ul className="space-y-2 text-sm text-slate-400">
                            <li><Link href="/login" className="hover:text-white transition-colors">Sign In</Link></li>
                            <li><Link href="/login" className="hover:text-white transition-colors">Get Started Free</Link></li>
                        </ul>
                    </div>
                </div>
                <div className="flex flex-col md:flex-row justify-between items-center gap-6 pt-8 border-t border-white/5 text-slate-500 text-sm">
                    <p>
                        © 2026 ScopeSync — A product of{' '}
                        <a
                            href="https://buildsteadstudio.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-400 hover:text-indigo-300 hover:underline font-medium"
                        >
                            Buildstead Studio
                        </a>
                        . Free Agency &amp; Scope Management Software.
                    </p>
                    <p className="text-xs text-slate-600">Built for speed, clarity, and trust.</p>
                </div>
            </footer>
        </div>
    );
}
