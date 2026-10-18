'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function PortfolioShowcasePage() {
    const router = useRouter();

    useEffect(() => {
        // Automatic redirect to main ScopeSync software page
        const timer = setTimeout(() => {
            router.replace('/');
        }, 1200);
        return () => clearTimeout(timer);
    }, [router]);

    return (
        <div className="bg-[#030712] text-slate-300 font-sans min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
            <div className="glass max-w-lg w-full p-8 sm:p-12 rounded-3xl border border-white/10 text-center relative z-10 bg-[#090d1e]/90 shadow-2xl">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-400 p-[1px] mx-auto mb-6 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                    <div className="w-full h-full bg-[#070b14] rounded-[15px] flex items-center justify-center">
                        <span className="material-symbols-outlined text-indigo-400 text-3xl font-bold">sync_alt</span>
                    </div>
                </div>

                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold uppercase tracking-widest border border-emerald-500/20 mb-4">
                    100% Free Agency Software
                </div>

                <h1 className="text-2xl sm:text-3xl font-black text-white mb-3 tracking-tight">
                    Welcome to ScopeSync
                </h1>

                <p className="text-slate-400 text-sm leading-relaxed mb-8">
                    The project showcase has been retired. ScopeSync is now an open, 100% free agency operating system for client scopes, deliverables, and team attendance.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Link href="/" className="w-full sm:w-auto">
                        <button className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm px-6 py-3 rounded-xl transition-all shadow-lg shadow-indigo-500/25">
                            Go to ScopeSync Home
                        </button>
                    </Link>
                    <Link href="/login" className="w-full sm:w-auto">
                        <button className="w-full glass text-white font-bold text-sm px-6 py-3 rounded-xl hover:bg-white/10 transition-all border border-white/10">
                            Launch Free App
                        </button>
                    </Link>
                </div>
            </div>
        </div>
    );
}
