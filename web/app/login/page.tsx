'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Script from 'next/script';
import { api } from '@/src/api/client';
import {
    ArrowRight, Lock, Mail, CheckCircle2,
    ArrowLeft, Globe, ArrowUpRight,
    Sparkles, Layers, BarChart3, Zap
} from 'lucide-react';

export default function Login() {
    const router = useRouter();
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [googleScriptReady, setGoogleScriptReady] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const googleButtonRef = useRef<HTMLDivElement>(null);

    const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || '';

    const handleGoogleCredential = useCallback(async (response: { credential?: string }) => {
        if (!response?.credential) {
            setError('Google Sign-In did not return a valid credential.');
            return;
        }
        setError('');
        setSuccessMessage('');
        setGoogleLoading(true);
        try {
            const { data } = await api.post('/auth/google', { credential: response.credential });
            if (data.token) {
                localStorage.setItem('token', data.token);
                if (data.user) {
                    localStorage.setItem('user', JSON.stringify(data.user));
                }
                setSuccessMessage('Google Sign-In successful! Redirecting to workspace...');
                setTimeout(() => {
                    router.push('/');
                }, 300);
            } else {
                setError('Google authentication failed. No access token received.');
            }
        } catch (err: any) {
            setError(err.response?.data?.error || 'Google Sign-In failed. Please try again.');
        } finally {
            setGoogleLoading(false);
        }
    }, [router]);

    useEffect(() => {
        if (!googleClientId || !googleScriptReady || !googleButtonRef.current) return;
        const googleApi = (window as any).google;
        if (!googleApi?.accounts?.id) return;

        googleApi.accounts.id.initialize({
            client_id: googleClientId,
            callback: handleGoogleCredential,
            ux_mode: 'popup',
        });

        googleButtonRef.current.innerHTML = '';
        googleApi.accounts.id.renderButton(googleButtonRef.current, {
            type: 'standard',
            theme: 'filled_black',
            size: 'large',
            text: isLogin ? 'continue_with' : 'signup_with',
            shape: 'rectangular',
            width: Math.min(googleButtonRef.current.offsetWidth || 384, 400),
        });
    }, [googleClientId, googleScriptReady, handleGoogleCredential, isLogin]);

    const handleUnconfiguredGoogleClick = () => {
        setError('Google Sign-In is not configured yet. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID and GOOGLE_CLIENT_ID to enable it.');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccessMessage('');

        if (!email || !email.includes('@')) {
            setError('Please enter a valid email address.');
            return;
        }

        if (!isLogin && password.length < 8) {
            setError('Password must be at least 8 characters.');
            return;
        }

        setLoading(true);
        try {
            const endpoint = isLogin ? '/auth/login' : '/auth/register';
            const payload = isLogin 
                ? { email: email.trim().toLowerCase(), password } 
                : { email: email.trim().toLowerCase(), password, role: 'OWNER' };
            
            const { data } = await api.post(endpoint, payload);

            if (data.token) {
                localStorage.setItem('token', data.token);
                if (data.user) {
                    localStorage.setItem('user', JSON.stringify(data.user));
                }
                setSuccessMessage(isLogin ? 'Login successful! Redirecting to dashboard...' : 'Account created! Redirecting to workspace...');
                setTimeout(() => {
                    router.push('/');
                }, 300);
            } else {
                setError('Authentication failed. No access token received.');
            }
        } catch (err: any) {
            setError(err.response?.data?.error || (isLogin ? 'Invalid email or password' : 'Registration failed. Please try again.'));
        } finally {
            setLoading(false);
        }
    };

    const toggleMode = () => {
        setIsLogin(!isLogin);
        setError('');
        setSuccessMessage('');
    };

    return (
        <div className="min-h-screen w-full bg-[#030712] text-white flex flex-col lg:flex-row relative overflow-hidden font-sans">
            {googleClientId && (
                <Script
                    src="https://accounts.google.com/gsi/client"
                    strategy="afterInteractive"
                    onLoad={() => setGoogleScriptReady(true)}
                />
            )}
            {/* Ambient Background Glows */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none -z-10">
                <div className="absolute top-[-15%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-500/10 blur-[140px]" />
                <div className="absolute bottom-[-15%] right-[-10%] w-[50%] h-[50%] rounded-full bg-purple-500/10 blur-[140px]" />
            </div>

            {/* ============================================================ */}
            {/* LEFT SIDE: Image Showcase & Go To Website Option (Desktop) */}
            {/* ============================================================ */}
            <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-10 xl:p-14 relative bg-[#070b19]/90 border-r border-white/[0.08] overflow-hidden">
                {/* Subtle Grid Backdrop */}
                <div className="absolute inset-0 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:24px_24px] opacity-10 pointer-events-none" />

                {/* Left Top Bar: Brand Logo & Go to Website Button */}
                <div className="flex items-center justify-between relative z-10">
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

                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-gray-200 hover:text-white transition-all shadow-sm group"
                    >
                        <Globe size={14} className="text-indigo-400 group-hover:rotate-12 transition-transform" />
                        <span>Go to Website</span>
                        <ArrowUpRight size={14} className="text-gray-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </Link>
                </div>

                {/* Left Middle: Hero Illustration & Features */}
                <div className="space-y-6 my-auto py-8 relative z-10">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-300">
                        <Sparkles size={13} className="text-emerald-400" />
                        <span>100% Free Agency CRM</span>
                    </div>

                    <h2 className="text-3xl xl:text-4xl font-extrabold tracking-tight text-white leading-tight">
                        Powering modern agencies from <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">kickoff to sign-off.</span>
                    </h2>

                    <p className="text-sm text-gray-400 leading-relaxed max-w-lg">
                        ScopeSync unifies scope control, client approvals, team attendance, deliverables, and agency pipelines — completely free to use.
                    </p>

                    {/* Showcase Image Frame */}
                    <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl shadow-indigo-950/80 group mt-4 bg-[#0a0f24]">
                        <img
                            src="/auth-hero.jpg"
                            alt="ScopeSync workspace preview"
                            className="w-full h-auto max-h-[380px] object-cover object-top transform group-hover:scale-[1.02] transition-transform duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#070b19] via-transparent to-transparent opacity-80" />
                        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-gray-300 bg-black/60 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/10">
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                <span className="font-semibold text-white">Live Client Portal & Workflow Engine</span>
                            </div>
                            <span className="text-[11px] text-emerald-300 font-mono font-bold">Free Edition</span>
                        </div>
                    </div>

                    {/* Value Proposition Pills */}
                    <div className="grid grid-cols-3 gap-3 pt-2">
                        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] backdrop-blur-sm">
                            <div className="flex items-center gap-1.5 text-indigo-400 font-bold text-xs mb-1">
                                <Layers size={13} /> Approvals
                            </div>
                            <div className="text-[11px] text-gray-400">One-click client signs</div>
                        </div>
                        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] backdrop-blur-sm">
                            <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs mb-1">
                                <Zap size={13} /> GST Billing
                            </div>
                            <div className="text-[11px] text-gray-400">Invoices & payments</div>
                        </div>
                        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] backdrop-blur-sm">
                            <div className="flex items-center gap-1.5 text-purple-400 font-bold text-xs mb-1">
                                <BarChart3 size={13} /> Margins
                            </div>
                            <div className="text-[11px] text-gray-400">Real-time ledger & ROI</div>
                        </div>
                    </div>
                </div>

                {/* Left Bottom Footer */}
                <div className="flex items-center justify-between text-xs text-gray-500 pt-6 border-t border-white/[0.06] relative z-10">
                    <span>
                        © 2026 ScopeSync — A product of{' '}
                        <a
                            href="https://buildsteadstudio.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-400 hover:text-indigo-300 hover:underline"
                        >
                            Buildstead Studio
                        </a>
                        .
                    </span>
                    <span className="flex items-center gap-1.5 text-emerald-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> 100% Free Agency Software
                    </span>
                </div>
            </div>

            {/* ============================================================ */}
            {/* RIGHT SIDE: Authentication Form (Direct Sign In & Sign Up) */}
            {/* ============================================================ */}
            <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 sm:p-12 lg:p-14 relative bg-[#030712] overflow-y-auto">
                {/* Right Top Bar: Mobile Logo & "Go to Website" link */}
                <div className="flex items-center justify-between w-full mb-6">
                    <div className="lg:hidden">
                        <Link href="/" className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-400 flex items-center justify-center p-[1px]">
                                <div className="w-full h-full bg-[#070b14] rounded-[7px] flex items-center justify-center">
                                    <span className="material-symbols-outlined text-indigo-400 text-sm font-bold">sync_alt</span>
                                </div>
                            </div>
                            <span className="text-base font-extrabold text-white">ScopeSync</span>
                        </Link>
                    </div>

                    <div className="hidden lg:block">
                        <span className="text-xs text-gray-400 font-medium tracking-wide flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> ScopeSync Secure Access
                        </span>
                    </div>

                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-gray-300 hover:text-white transition-all shadow-sm group"
                    >
                        <ArrowLeft size={13} className="group-hover:-translate-x-0.5 transition-transform" />
                        <span>Go to Website</span>
                    </Link>
                </div>

                {/* Form Card Container */}
                <div className="w-full max-w-md mx-auto my-auto py-4">
                    {/* Header Branding */}
                    <div className="text-center mb-7">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 p-[1.5px] shadow-xl shadow-indigo-500/20 mx-auto mb-4 flex items-center justify-center">
                            <div className="w-full h-full bg-[#070b14] rounded-[14px] flex items-center justify-center">
                                <span className="material-symbols-outlined text-indigo-400 text-2xl font-bold">sync_alt</span>
                            </div>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-2">
                            {isLogin ? 'Welcome back' : 'Create your free account'}
                        </h1>
                        <p className="text-gray-400 text-sm">
                            {isLogin
                                ? 'Enter your credentials to access your ScopeSync workspace'
                                : 'Free to use for now • No credit card required • Zero costing'}
                        </p>
                    </div>

                    {/* Alerts & Notifications */}
                    {error && (
                        <div className="bg-red-500/10 text-red-200 p-3.5 rounded-xl mb-5 text-sm flex items-center gap-2 border border-red-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {successMessage && (
                        <div className="bg-emerald-500/10 text-emerald-200 p-3.5 rounded-xl mb-5 text-sm flex items-center gap-2 border border-emerald-500/20">
                            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                            <span>{successMessage}</span>
                        </div>
                    )}

                    {/* Google Sign-In Section */}
                    <div className="mb-5">
                        {googleClientId ? (
                            <div className="w-full flex flex-col items-center">
                                <div ref={googleButtonRef} className="w-full flex justify-center min-h-[44px]" />
                                {googleLoading && (
                                    <span className="text-xs text-indigo-300 mt-2">Verifying Google account...</span>
                                )}
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={handleUnconfiguredGoogleClick}
                                className="w-full flex items-center justify-center gap-3 bg-white/[0.06] hover:bg-white/[0.1] border border-white/15 text-white p-3 rounded-xl font-medium text-sm transition-all cursor-pointer"
                            >
                                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                                </svg>
                                <span>{isLogin ? 'Continue with Google' : 'Sign up with Google'}</span>
                            </button>
                        )}

                        <div className="relative flex items-center gap-3 my-5">
                            <div className="flex-1 h-px bg-white/10" />
                            <span className="text-[11px] uppercase tracking-wider text-gray-500 font-medium">or continue with email</span>
                            <div className="flex-1 h-px bg-white/10" />
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5 ml-1">
                                Work Email
                            </label>
                            <div className="relative">
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl p-3.5 pl-10 text-white placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-sm"
                                    placeholder="you@agency.com"
                                    required
                                />
                                <Mail size={18} className="absolute left-3.5 top-3.5 text-gray-400" />
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5 ml-1">
                                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400">
                                    Password
                                </label>
                            </div>
                            <div className="relative">
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl p-3.5 pl-10 text-white placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-sm"
                                    placeholder="••••••••"
                                    required
                                    minLength={isLogin ? 1 : 8}
                                />
                                <Lock size={18} className="absolute left-3.5 top-3.5 text-gray-400" />
                            </div>
                            {!isLogin && (
                                <span className="text-[11px] text-gray-500 ml-1 mt-1 block">
                                    Password must be at least 8 characters
                                </span>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white p-3.5 rounded-xl font-semibold transition-all shadow-lg shadow-indigo-600/30 active:scale-[0.98] flex items-center justify-center gap-2 group cursor-pointer mt-2"
                        >
                            {loading ? (
                                'Processing...'
                            ) : (
                                isLogin ? 'Sign In' : 'Create Free Account'
                            )}
                            {!loading && <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />}
                        </button>
                    </form>

                    {/* Mode Toggle */}
                    <div className="mt-8 text-center border-t border-white/[0.08] pt-6">
                        <button
                            onClick={toggleMode}
                            className="text-gray-400 hover:text-white transition-colors text-sm font-medium"
                        >
                            {isLogin ? (
                                <>Don't have an account? <span className="text-indigo-400 font-semibold hover:underline">Sign up free</span></>
                            ) : (
                                <>Already have an account? <span className="text-indigo-400 font-semibold hover:underline">Sign in</span></>
                            )}
                        </button>
                    </div>
                </div>

                {/* Right Bottom Footer Note */}
                <div className="text-center text-[11px] text-gray-500 pt-6">
                    By signing in, you agree to{' '}
                    <a
                        href="https://buildsteadstudio.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-gray-400 hover:text-indigo-300 underline"
                    >
                        Buildstead Studio
                    </a>{' '}
                    Terms of Service &amp; Privacy Policy.
                </div>
            </div>
        </div>
    );
}
