import React, { useState } from 'react';
import { Lock, LogIn, ShieldCheck, Smartphone, UserPlus } from 'lucide-react';
import {
  ServerUserSession,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../services/authService';
import { getDeviceLabel } from '../services/deviceLock';

interface Props {
  onAuthSuccess: (session: ServerUserSession) => Promise<void>;
  onContinueGuest?: () => void;
  onShowToast: (msg: string) => void;
}

function localizeAuthError(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'ইমেইল বা পাসওয়ার্ড ভুল হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
  }
  if (lower.includes('email not confirmed')) {
    return 'আপনার ইমেইল এখনো কনফার্ম করা হয়নি। ইনবক্স চেক করে ভেরিফাই করুন।';
  }
  if (lower.includes('user already registered')) {
    return 'এই ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট খোলা আছে। লগইন ট্যাবে গিয়ে লগইন করুন।';
  }
  if (lower.includes('rate limit')) {
    return 'অতিরিক্ত চেষ্টার কারণে সাময়িকভাবে ব্লক করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।';
  }
  return raw;
}

export const AuthScreen: React.FC<Props> = ({
  onAuthSuccess,
  onContinueGuest,
  onShowToast,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const deviceLabel = getDeviceLabel();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);

    if (mode === 'signup') {
      const res = await signUpWithEmail(email.trim(), password, fullName.trim() || 'Student');
      setLoading(false);
      if (res.error) {
        setErrorMsg(localizeAuthError(res.error));
        return;
      }
      if (res.needsEmailConfirm) {
        setInfoMsg(
          'আপনার ইমেইলে ভেরিফিকেশন লিংক পাঠানো হয়েছে। ইনবক্স থেকে কনফার্ম করে লগইন করুন।'
        );
        return;
      }
      if (res.user) {
        await onAuthSuccess(res.user);
        onShowToast('মাশাআল্লাহ! অ্যাকাউন্ট তৈরি ও লগইন সম্পন্ন হয়েছে।');
      }
    } else {
      const res = await signInWithEmail(email.trim(), password);
      setLoading(false);
      if (res.error) {
        setErrorMsg(localizeAuthError(res.error));
        return;
      }
      if (res.user) {
        await onAuthSuccess(res.user);
        onShowToast('আসসালামু আলাইকুম! সফলভাবে লগইন হয়েছে।');
      }
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    const res = await signInWithGoogle();
    if (res.error) setErrorMsg(res.error);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 rounded-3xl overflow-hidden app-card shadow-xl">
        {/* Left Scenic Brand Panel */}
        <div className="md:col-span-5 relative text-white bg-[#0B6B53] p-6 sm:p-8 flex flex-col justify-between overflow-hidden min-h-[220px]">
          <img
            src="/hero-scenery.jpg"
            alt="Dawam Scenery"
            className="absolute inset-0 w-full h-full object-cover object-bottom"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(150deg, rgba(6, 56, 43, 0.90) 0%, rgba(11, 107, 83, 0.72) 60%, rgba(9, 44, 35, 0.88) 100%)',
            }}
          />

          <div className="relative z-10 flex items-center gap-3">
            <img
              src="/dawam-logo.jpg"
              alt="Dawam"
              className="w-12 h-12 rounded-2xl object-cover border border-white/25 shadow-md"
            />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight leading-none">Dawam</h1>
              <p className="font-bn text-xs text-emerald-100 mt-0.5">দাওয়াম • স্টাডি ও ইবাদত</p>
            </div>
          </div>

          <div className="relative z-10 my-6 space-y-2">
            <h2 className="font-bn text-xl sm:text-2xl font-bold leading-snug">
              পড়াশোনা ও ৫ ওয়াক্ত নামাজের সেরা সমন্বয়
            </h2>
            <p className="font-bn text-xs text-emerald-100/90 leading-relaxed">
              সিলেবাসের ছবি, PDF লেকচার শিট, ফোকাস পমোডোরো ও দৈনিক ইবাদত ট্র্যাকার—সব এক জায়গায়।
            </p>
          </div>

          <div className="relative z-10 p-3 rounded-2xl bg-black/25 border border-white/15 space-y-1">
            <div className="flex items-center gap-1.5 text-amber-300 text-xs font-bn font-bold">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>সিঙ্গেল-ডিভাইস অ্যাকাউন্ট সুরক্ষা</span>
            </div>
            <p className="font-bn text-[11px] text-emerald-100/85 leading-relaxed">
              একই সময়ে শুধু ১টি ডিভাইসে লগইন করা যাবে। অন্য ডিভাইস থেকে কেউ আপনার অ্যাকাউন্ট ব্যবহার করতে পারবে না।
            </p>
          </div>
        </div>

        {/* Right Dedicated Login / SignUp Form */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-5 bg-[var(--bg-card)]">
          {/* Mode Switcher */}
          <div className="flex p-1 rounded-2xl app-subtle">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`flex-1 py-2.5 rounded-xl font-bn text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-[var(--brand-emerald)] text-white shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>লগইন (Login)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`flex-1 py-2.5 rounded-xl font-bn text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[var(--brand-emerald)] text-white shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>নতুন অ্যাকাউন্ট</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  আপনার পূর্ণ নাম
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="যেমন: তারিকুল ইসলাম"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm app-subtle text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-emerald)] font-bn"
                />
              </div>
            )}

            <div>
              <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
                ইমেইল অ্যাড্রেস
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm app-subtle text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-emerald)]"
              />
            </div>

            <div>
              <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
                পাসওয়ার্ড
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm app-subtle text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-emerald)]"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 font-bn leading-relaxed flex items-start gap-2">
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div className="p-3 rounded-xl bg-[var(--brand-emerald-soft)] text-xs text-[var(--brand-emerald)] font-bn font-semibold leading-relaxed">
                {infoMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl font-bn text-sm font-bold bg-[var(--brand-emerald)] text-white hover:opacity-95 transition cursor-pointer disabled:opacity-60"
            >
              {loading
                ? 'যাচাই করা হচ্ছে...'
                : mode === 'login'
                ? 'এই ডিভাইসে লগইন করুন'
                : 'অ্যাকাউন্ট তৈরি করুন'}
            </button>
          </form>

          <div className="relative flex items-center justify-center">
            <div className="w-full border-t border-[var(--border-card)]" />
            <span className="px-3 bg-[var(--bg-card)] text-[11px] text-[var(--text-muted)] font-bn shrink-0">
              অথবা
            </span>
            <div className="w-full border-t border-[var(--border-card)]" />
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            className="w-full py-2.5 rounded-xl text-xs font-bold app-subtle text-[var(--text-primary)] hover:border-[var(--brand-emerald)] transition cursor-pointer"
          >
            Continue with Google
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <Smartphone className="w-3.5 h-3.5 text-[var(--brand-emerald)]" />
              <span>ডিভাইস: {deviceLabel}</span>
            </span>

            {onContinueGuest && (
              <button
                type="button"
                onClick={onContinueGuest}
                className="font-bn font-semibold text-[var(--brand-emerald)] hover:underline cursor-pointer"
              >
                অফলাইন গেস্ট হিসেবে ব্যবহার করুন →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
