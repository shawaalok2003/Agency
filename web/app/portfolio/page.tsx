'use client';

import ScopeLoader from '@/app/components/ScopeLoader';
import ScopeMark from '@/app/components/ScopeMark';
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
        <div className="bg-slate-50 text-slate-600 font-sans min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
            <div className="glass max-w-lg w-full p-8 sm:p-12 rounded-3xl border border-slate-200 text-center relative z-10 bg-white shadow-2xl">
                <div className="mb-6 flex justify-center"><ScopeMark /></div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 text-xs font-bold uppercase tracking-widest border border-emerald-500/20 mb-4">
                    100% Free Agency Software
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3 tracking-tight">
                    Welcome to ScopeSync
                </h1>

                <p className="text-slate-600 text-sm leading-relaxed mb-8">
                    The project showcase has been retired. ScopeSync is now an open, 100% free agency CRM for client scopes, deliverables, and team attendance.
                </p>

                <div className="mb-5 text-sm text-blue-700"><ScopeLoader variant="inline" label="Opening the homepage..." /></div>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Link href="/" className="w-full sm:w-auto">
                        <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-6 py-3 rounded-xl transition-all shadow-sm shadow-indigo-500/25">
                            Go to ScopeSync Home
                        </button>
                    </Link>
                    <Link href="/login" className="w-full sm:w-auto">
                        <button className="w-full glass text-slate-900 font-bold text-sm px-6 py-3 rounded-xl hover:bg-slate-100 transition-all border border-slate-200">
                            Launch Free App
                        </button>
                    </Link>
                </div>
            </div>
        </div>
    );
}
