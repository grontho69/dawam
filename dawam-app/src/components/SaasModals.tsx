import React, { useState } from 'react';
import { Bell, Check, Crown, Download, Globe, Lock, Smartphone, X } from 'lucide-react';
import {
  cancelAllScheduledReminders,
  requestNotificationPermission,
  scheduleDawamNotifications,
  sendTestNotification,
} from '../services/notificationService';
import {
  CITY_PRESETS,
  SALAH_BLOCKS_META,
  SalahBlockId,
} from '../services/prayerEngine';
import { isProPlan } from '../services/entitlements';
import {
  submitPaymentRequestToCloud,
  syncProfileToCloud,
  syncTaskToCloud,
} from '../services/cloudService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { useDawamStore } from '../store/useDawamStore';

/* ================= ADD TASK MODAL ================= */
export const AddTaskModal: React.FC<{
  defaultBlock: SalahBlockId;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}> = ({ defaultBlock, onClose, onShowToast }) => {
  const { profile, addTask } = useDawamStore();
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('CS');
  const [block, setBlock] = useState<SalahBlockId>(defaultBlock);
  const [duration, setDuration] = useState(45);
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>('medium');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const created = addTask({
      title: title.trim(),
      subject: subject.trim() || 'Study',
      color: priority === 'high' ? '#C48A28' : '#0B6B53',
      block,
      durationMinutes: duration,
      priority,
    });
    if (profile.isAuthenticated) {
      void syncTaskToCloud(profile.id, created);
    }
    onShowToast('টাস্কটি আপনার সালাহ ব্লকে যুক্ত হয়েছে!');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        className="animate-modal-in w-full max-w-md rounded-2xl app-card p-5 sm:p-6 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bn text-lg font-bold text-[var(--text-primary)]">
            নতুন পড়াশোনার টাস্ক
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[var(--text-muted)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>
          <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
            টাস্কের নাম
          </label>
          <input
            autoFocus
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="যেমন: Physics অধ্যায় ৫ অঙ্ক প্র্যাকটিস"
            className="w-full rounded-xl px-3.5 py-2.5 text-sm app-subtle text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-emerald)] font-bn"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
              সাবজেক্ট ট্যাগ
            </label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
              সালাহ ব্লক
            </label>
            <select
              value={block}
              onChange={(e) => setBlock(e.target.value as SalahBlockId)}
              className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)] font-bn"
            >
              {SALAH_BLOCKS_META.map((b) => (
                <option key={b.id} value={b.id} className="bg-[var(--bg-card)] text-[var(--text-primary)]">
                  {b.labelBn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
              সময়কাল
            </label>
            <select
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
            >
              <option value={25} className="bg-[var(--bg-card)]">২৫ মিনিট</option>
              <option value={45} className="bg-[var(--bg-card)]">৪৫ মিনিট</option>
              <option value={50} className="bg-[var(--bg-card)]">৫০ মিনিট</option>
            </select>
          </div>
          <div>
            <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
              অগ্রাধিকার
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'high' | 'medium' | 'low')}
              className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
            >
              <option value="high" className="bg-[var(--bg-card)]">High</option>
              <option value="medium" className="bg-[var(--bg-card)]">Medium</option>
              <option value="low" className="bg-[var(--bg-card)]">Low</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl font-bn text-sm font-bold bg-[var(--brand-emerald)] text-white hover:opacity-95 transition cursor-pointer"
        >
          রুটিনে যুক্ত করুন
        </button>
      </form>
    </div>
  );
};

/* ================= CRYSTAL-CLEAR MONTHLY / YEARLY DAWAM PRO PAYWALL ================= */
export const PricingModal: React.FC<{
  lockedReason?: string | null;
  onClose: () => void;
  onShowToast: (msg: string) => void;
  onPaymentSubmitted?: () => Promise<void>;
  onRequireLogin?: () => void;
}> = ({ lockedReason, onClose, onShowToast, onPaymentSubmitted, onRequireLogin }) => {
  const { profile, submitPaymentRequest } = useDawamStore();
  const proActive = isProPlan(profile.planTier);

  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [region, setRegion] = useState<'bd' | 'global'>('bd');
  const [checkoutStep, setCheckoutStep] = useState<'plans' | 'bkash' | 'waqf'>('plans');
  const [payMethod, setPayMethod] = useState<'bkash' | 'nagad'>('bkash');
  const [senderPhone, setSenderPhone] = useState('');
  const [trxId, setTrxId] = useState('');
  const [waqfReason, setWaqfReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const bkashNumber = '01748913487';
  const nagadNumber = '01301563161';
  const activePaymentNumber = payMethod === 'bkash' ? bkashNumber : nagadNumber;
  const activeMethodLabel = payMethod === 'bkash' ? 'bKash' : 'Nagad';

  const isYearly = billingCycle === 'yearly';
  const amountBdt = isYearly ? 899 : 99;
  const activePlanLabel =
    profile.planTier === 'pro_yearly'
      ? 'Dawam Pro (বাৎসরিক)'
      : profile.planTier === 'pro_monthly'
      ? 'Dawam Pro (মাসিক)'
      : profile.planTier === 'waqf_grant'
      ? 'Waqf স্কলার (Pro)'
      : 'Free';

  const startCheckout = (step: 'bkash' | 'waqf') => {
    if (!profile.isAuthenticated) {
      onShowToast('প্ল্যান আপগ্রেড করতে আগে আপনার অ্যাকাউন্টে লগইন করুন।');
      if (onRequireLogin) onRequireLogin();
      return;
    }
    setCheckoutStep(step);
  };

  const handleSubmitTrx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderPhone.trim() || !trxId.trim()) return;
    setSubmitting(true);
    const payload = {
      type: payMethod,
      planRequested: (isYearly ? 'pro_yearly' : 'pro_monthly') as 'pro_yearly' | 'pro_monthly',
      amountBdt,
      senderPhone: senderPhone.trim(),
      transactionId: trxId.trim().toUpperCase(),
    };

    if (isSupabaseConfigured) {
      const res = await submitPaymentRequestToCloud(profile.id, payload);
      setSubmitting(false);
      if (!res.ok) {
        onShowToast(res.error ?? 'আগে লগইন করুন।');
        return;
      }
      if (onPaymentSubmitted) await onPaymentSubmitted();
    } else {
      submitPaymentRequest(payload);
      setSubmitting(false);
    }

    onShowToast('আপনার পেমেন্ট তথ্য জমা হয়েছে! ভেরিফিকেশনের পরই Dawam Pro চালু হয়ে যাবে।');
    onClose();
  };

  const handleSubmitWaqf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waqfReason.trim()) return;
    setSubmitting(true);
    const payload = {
      type: 'waqf' as const,
      planRequested: 'waqf_grant' as const,
      amountBdt: 0,
      waqfReason: waqfReason.trim(),
    };

    if (isSupabaseConfigured) {
      const res = await submitPaymentRequestToCloud(profile.id, payload);
      setSubmitting(false);
      if (!res.ok) {
        onShowToast(res.error ?? 'আগে লগইন করুন।');
        return;
      }
      if (onPaymentSubmitted) await onPaymentSubmitted();
    } else {
      submitPaymentRequest(payload);
      setSubmitting(false);
    }

    onShowToast('Waqf স্কলারশিপ আবেদন জমা হয়েছে! রিভিউ শেষে চালু হয়ে যাবে।');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px] overflow-y-auto"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="animate-modal-in w-full max-w-2xl rounded-3xl app-card p-5 sm:p-6 space-y-5 shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]">
              <Crown className="w-3.5 h-3.5" /> Dawam Pro
            </span>
            <h2 className="font-bn text-xl sm:text-2xl font-bold text-[var(--text-primary)] mt-1">
              আপনার পছন্দের সাবস্ক্রিপশন প্ল্যান বেছে নিন
            </h2>
          </div>
          <button onClick={onClose} className="p-1 text-[var(--text-muted)] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {lockedReason && (
          <div className="p-3.5 rounded-2xl bg-[var(--brand-gold-soft)] border border-[var(--brand-gold)]/35 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[var(--brand-gold)] shrink-0 mt-0.5" />
            <p className="font-bn text-xs font-semibold text-[var(--text-primary)]">{lockedReason}</p>
          </div>
        )}

        {checkoutStep === 'plans' && (
          <>
            {/* Clear Monthly vs Yearly Billing Switcher */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl app-subtle">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`py-2.5 px-3 rounded-xl font-bn text-xs sm:text-sm font-bold transition cursor-pointer ${
                    !isYearly
                      ? 'bg-[var(--brand-emerald)] text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  মাসিক (Monthly) — {region === 'bd' ? '৳৯৯/মাস' : '$3.99/mo'}
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`py-2.5 px-3 rounded-xl font-bn text-xs sm:text-sm font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    isYearly
                      ? 'bg-[var(--brand-emerald)] text-white shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>বাৎসরিক (Yearly)</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                      isYearly
                        ? 'bg-amber-300 text-[#0B100E]'
                        : 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]'
                    }`}
                  >
                    ২৫% ছাড়
                  </span>
                </button>
              </div>

              <div className="flex items-center justify-end gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setRegion('bd')}
                  className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                    region === 'bd'
                      ? 'bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  বাংলাদেশ (BDT ৳)
                </button>
                <button
                  type="button"
                  onClick={() => setRegion('global')}
                  className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                    region === 'global'
                      ? 'bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  Global (USD $)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Free Plan */}
              <div className="app-subtle rounded-2xl p-4 space-y-3">
                <div>
                  <p className="font-bn text-sm font-bold text-[var(--text-primary)]">Free প্ল্যান</p>
                  <p className="font-mono-num text-2xl font-bold text-[var(--text-primary)] mt-1">
                    {region === 'bd' ? '৳০' : '$0'}
                    <span className="font-bn text-xs font-normal text-[var(--text-muted)]">
                      {' '}
                      / আজীবন ফ্রি
                    </span>
                  </p>
                </div>
                <ul className="space-y-1.5 font-bn text-xs text-[var(--text-secondary)]">
                  {[
                    'সর্বোচ্চ ২টি সাবজেক্ট ও ৩টি PDF/নোট (৫MB)',
                    '৫ ওয়াক্ত নামাজ, রুটিন ও বাংলা দোয়া',
                    'ফোকাস পমোডোরো ও ৭ দিনের প্রগ্রেস',
                    'অফলাইন Android APK ও Web',
                  ].map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-[var(--brand-emerald)] shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Dawam Pro Plan */}
              <div className="rounded-2xl p-4 border-2 border-[var(--brand-emerald)] bg-[var(--brand-emerald-soft)] space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bn text-sm font-bold text-[var(--brand-emerald)]">
                      Dawam Pro — {isYearly ? 'বাৎসরিক' : 'মাসিক'}
                    </p>
                    {isYearly && (
                      <span className="px-2 py-0.5 rounded-full font-bn text-[10px] font-bold bg-[var(--brand-gold)] text-white">
                        সাশ্রয় ৳২৮৯
                      </span>
                    )}
                  </div>
                  <p className="font-mono-num text-2xl font-bold text-[var(--text-primary)] mt-1">
                    {region === 'bd'
                      ? isYearly
                        ? '৳৮৯৯'
                        : '৳৯৯'
                      : isYearly
                      ? '$29.99'
                      : '$3.99'}
                    <span className="font-bn text-xs font-normal text-[var(--text-muted)]">
                      {' '}
                      / {isYearly ? 'বছর (মাসে ৳৭৫)' : 'মাস'}
                    </span>
                  </p>
                </div>
                <ul className="space-y-1.5 font-bn text-xs text-[var(--text-primary)]">
                  {[
                    'আনলিমিটেড সাবজেক্ট ও ৫০MB পর্যন্ত PDF ভল্ট',
                    'সব ডিভাইসে রিয়েল-টাইম ক্লাউড সিঙ্ক',
                    'Strict Focus Mode ও ৩৬৫ দিনের হিটম্যাপ',
                    'প্রগ্রেস রিপোর্ট এক্সপোর্ট ও অগ্রাধিকার সাপোর্ট',
                  ].map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-[var(--brand-emerald)] shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                {proActive ? (
                  <div className="w-full py-2.5 rounded-xl font-bn text-xs font-bold text-center bg-[var(--brand-emerald)] text-white">
                    ✓ সক্রিয় আছে: {activePlanLabel}
                  </div>
                ) : (
                  <button
                    onClick={() => startCheckout('bkash')}
                    className="w-full py-2.5 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white hover:opacity-95 transition cursor-pointer"
                  >
                    {isYearly
                      ? `বাৎসরিক প্ল্যান নিন — ৳৮৯৯`
                      : `মাসিক প্ল্যান নিন — ৳৯৯`}
                  </button>
                )}
              </div>
            </div>

            {!proActive && (
              <p className="text-center font-bn text-xs text-[var(--text-muted)]">
                আর্থিকভাবে অসচ্ছল শিক্ষার্থী হলে{' '}
                <button
                  onClick={() => startCheckout('waqf')}
                  className="text-[var(--brand-emerald)] font-bold hover:underline cursor-pointer"
                >
                  ফ্রি Waqf স্কলারশিপের জন্য আবেদন করুন →
                </button>
              </p>
            )}
          </>
        )}

        {checkoutStep === 'bkash' && (
          <form onSubmit={handleSubmitTrx} className="space-y-3.5">
            <div className="p-4 rounded-2xl app-subtle space-y-2">
              <p className="font-bn text-xs font-bold text-[var(--brand-emerald)]">
                নির্বাচিত প্ল্যান: Dawam Pro ({isYearly ? 'বাৎসরিক — ১২ মাস' : 'মাসিক — ১ মাস'}) • প্রদেয়: ৳{amountBdt}
              </p>
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-card)]">
                <div>
                  <p className="font-bn text-[11px] text-[var(--text-muted)]">
                    {activeMethodLabel} Personal (Send Money)
                  </p>
                  <p className="font-mono-num text-base font-extrabold text-[var(--text-primary)] tracking-wide">
                    {activePaymentNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(activePaymentNumber).catch(() => {});
                    onShowToast(`${activeMethodLabel} নম্বর (${activePaymentNumber}) কপি হয়েছে!`);
                  }}
                  className="px-3 py-1.5 rounded-lg font-bn text-xs font-bold bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] hover:opacity-90 cursor-pointer shrink-0"
                >
                  কপি করুন
                </button>
              </div>
              <p className="font-bn text-[11px] text-[var(--text-muted)]">
                উপরের <strong>{activeMethodLabel} Personal</strong> নম্বরে ৳{amountBdt} Send Money করার পর নিচে আপনার নম্বর ও Transaction ID (TrxID) সাবমিট করুন।
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl app-subtle">
              {(['bkash', 'nagad'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPayMethod(m)}
                  className={`py-1.5 rounded-lg text-xs font-bold uppercase cursor-pointer ${
                    payMethod === m ? 'bg-[var(--brand-emerald)] text-white' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                required
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                placeholder="যে নম্বর থেকে পাঠিয়েছেন (017...)"
                className="rounded-xl px-3 py-2.5 text-xs app-subtle text-[var(--text-primary)]"
              />
              <input
                required
                value={trxId}
                onChange={(e) => setTrxId(e.target.value)}
                placeholder="Transaction ID (TrxID)"
                className="rounded-xl px-3 py-2.5 text-xs app-subtle text-[var(--text-primary)] font-mono-num uppercase"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCheckoutStep('plans')}
                className="px-4 py-2.5 rounded-xl font-bn text-xs font-semibold app-subtle text-[var(--text-secondary)] cursor-pointer"
              >
                পিছনে যান
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'জমা হচ্ছে...' : 'পেমেন্ট কনফার্ম করুন'}
              </button>
            </div>
          </form>
        )}

        {checkoutStep === 'waqf' && (
          <form onSubmit={handleSubmitWaqf} className="space-y-3.5">
            <p className="font-bn text-xs text-[var(--text-secondary)]">
              শিক্ষার্থীদের জন্য Dawam Waqf ফান্ড থেকে ৬ মাসের ফ্রি Pro সাবস্ক্রিপশন দেওয়া হয়।
            </p>
            <textarea
              required
              rows={3}
              value={waqfReason}
              onChange={(e) => setWaqfReason(e.target.value)}
              placeholder="আপনার শিক্ষাপ্রতিষ্ঠান ও আবেদনের কারণ সংক্ষেপে লিখুন..."
              className="w-full rounded-xl px-3 py-2.5 text-xs app-subtle text-[var(--text-primary)] font-bn"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCheckoutStep('plans')}
                className="px-4 py-2.5 rounded-xl font-bn text-xs font-semibold app-subtle text-[var(--text-secondary)] cursor-pointer"
              >
                পিছনে যান
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'জমা হচ্ছে...' : 'আবেদন জমা দিন'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

/* ================= CLEAN USER-FACING ANDROID APK & WEB APP MODAL ================= */
export const DownloadApkModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { announcement } = useDawamStore();
  const hasDownloadLink = Boolean(announcement.apkDownloadUrl?.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="animate-modal-in w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl app-card p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/dawam-logo.jpg"
              alt="Dawam Logo"
              className="w-10 h-10 rounded-xl object-cover border border-[var(--border-card)]"
            />
            <div>
              <h3 className="font-bn text-lg font-bold text-[var(--text-primary)] leading-tight">
                Dawam মোবাইল অ্যাপ
              </h3>
              <p className="font-bn text-xs text-[var(--text-muted)]">
                সংস্করণ v{announcement.apkVersion} • Android ও Web
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-[var(--text-muted)] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="p-4 rounded-xl app-subtle space-y-2.5">
            <div className="flex items-center gap-2 font-bn text-sm font-bold text-[var(--text-primary)]">
              <Smartphone className="w-4 h-4 text-[var(--brand-emerald)]" />
              <span>Android APK ডাউনলোড</span>
            </div>
            <p className="font-bn text-xs text-[var(--text-muted)] leading-relaxed">
              অফলাইন নামাজের সময়, ফোকাস টাইমার এবং PDF রিডারের জন্য আপনার Android ফোনে সরাসরি ইনস্টল করুন।
            </p>
            {hasDownloadLink ? (
              <a
                href={announcement.apkDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white inline-flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Android APK ডাউনলোড করুন (v{announcement.apkVersion})</span>
              </a>
            ) : (
              <p className="font-bn text-xs font-semibold text-[var(--brand-gold)]">
                সরাসরি APK ডাউনলোড লিংক শীঘ্রই যুক্ত হচ্ছে। ততক্ষণ নিচের নিয়মে Web App ইনস্টল করে ব্যবহার করুন।
              </p>
            )}
          </div>

          <div className="p-4 rounded-xl app-subtle space-y-1.5">
            <div className="flex items-center gap-2 font-bn text-sm font-bold text-[var(--text-primary)]">
              <Globe className="w-4 h-4 text-[var(--brand-gold)]" />
              <span>১ ক্লিকে মোবাইল অ্যাপ হিসেবে ইনস্টল (PWA)</span>
            </div>
            <p className="font-bn text-xs text-[var(--text-muted)] leading-relaxed">
              Chrome বা Safari ব্রাউজারের মেনু থেকে <strong>“Add to Home Screen / Install App”</strong> চাপলেই অ্যাপের মতো হোম স্ক্রিনে চলে আসবে।
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl font-bn text-xs font-bold app-subtle text-[var(--text-primary)] cursor-pointer"
        >
          বন্ধ করুন
        </button>
      </div>
    </div>
  );
};

/* ================= SETTINGS MODAL ================= */
export const SettingsModal: React.FC<{
  onClose: () => void;
  onShowToast: (msg: string) => void;
}> = ({ onClose, onShowToast }) => {
  const {
    city,
    lat,
    lng,
    method,
    madhab,
    hijriOffset,
    wrapUpMinutes,
    notificationsEnabled,
    notifySalah,
    notifyDhikr,
    notifyStudy,
    updateSettings,
  } = useDawamStore();

  const handleToggleMasterNotif = async () => {
    if (!notificationsEnabled) {
      const perm = await requestNotificationPermission();
      if (!perm.granted) {
        onShowToast(perm.messageBn);
        return;
      }
      updateSettings({ notificationsEnabled: true });
      await scheduleDawamNotifications({
        enabled: true,
        notifySalah,
        notifyDhikr,
        notifyStudy,
        lat,
        lng,
        method,
        madhab,
        hijriOffset,
        wrapUpMinutes,
      });
      onShowToast(perm.messageBn);
    } else {
      updateSettings({ notificationsEnabled: false });
      await cancelAllScheduledReminders();
      onShowToast('ফোন নোটিফিকেশন বন্ধ করা হয়েছে।');
    }
  };

  const handleCityChange = (cityName: string) => {
    const preset = CITY_PRESETS.find((c) => c.name === cityName);
    if (preset) {
      updateSettings({ city: preset.name, lat: preset.lat, lng: preset.lng });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="animate-modal-in w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl app-card p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="font-bn text-lg font-bold text-[var(--text-primary)]">
            নামাজের সময় ও অ্যাপ সেটিংস
          </h3>
          <button onClick={onClose} className="p-1 text-[var(--text-muted)] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
              জেলা / শহর
            </label>
            <select
              value={city}
              onChange={(e) => handleCityChange(e.target.value)}
              className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
            >
              {CITY_PRESETS.map((c) => (
                <option key={c.name} value={c.name} className="bg-[var(--bg-card)]">
                  {c.name}, {c.country}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
                ক্যালকুলেশন মেথড
              </label>
              <select
                value={method}
                onChange={(e) => updateSettings({ method: e.target.value })}
                className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
              >
                <option value="Karachi" className="bg-[var(--bg-card)]">Karachi (BD)</option>
                <option value="MWL" className="bg-[var(--bg-card)]">MWL</option>
                <option value="ISNA" className="bg-[var(--bg-card)]">ISNA</option>
                <option value="UmmAlQura" className="bg-[var(--bg-card)]">Umm al-Qura</option>
              </select>
            </div>
            <div>
              <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
                আসর মাযহাব
              </label>
              <select
                value={madhab}
                onChange={(e) => updateSettings({ madhab: e.target.value as 'Hanafi' | 'Shafi' })}
                className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
              >
                <option value="Hanafi" className="bg-[var(--bg-card)]">Hanafi</option>
                <option value="Shafi" className="bg-[var(--bg-card)]">Shafi</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
                র‍্যাপ-আপ অ্যালার্ট
              </label>
              <select
                value={wrapUpMinutes}
                onChange={(e) => updateSettings({ wrapUpMinutes: Number(e.target.value) })}
                className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
              >
                <option value={10} className="bg-[var(--bg-card)]">১০ মিনিট আগে</option>
                <option value={15} className="bg-[var(--bg-card)]">১৫ মিনিট আগে</option>
                <option value={20} className="bg-[var(--bg-card)]">২০ মিনিট আগে</option>
              </select>
            </div>
            <div>
              <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
                হিজরি তারিখ সমন্বয়
              </label>
              <select
                value={hijriOffset}
                onChange={(e) => updateSettings({ hijriOffset: Number(e.target.value) })}
                className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
              >
                <option value={-1} className="bg-[var(--bg-card)]">-১ দিন</option>
                <option value={0} className="bg-[var(--bg-card)]">০ (স্বাভাবিক)</option>
                <option value={1} className="bg-[var(--bg-card)]">+১ দিন</option>
              </select>
            </div>
          </div>
          {/* Real Phone & Browser Notification Settings */}
          <div className="p-3.5 rounded-xl app-subtle space-y-3 border border-[var(--border-card)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[var(--brand-emerald)] shrink-0" />
                <div>
                  <p className="font-bn text-xs font-bold text-[var(--text-primary)]">
                    ফোন নোটিফিকেশন (অ্যাপের বাইরেও)
                  </p>
                  <p className="font-bn text-[10px] text-[var(--text-muted)]">
                    অ্যাপ বন্ধ থাকলেও নামাজ, পড়া ও জিকিরের অ্যালার্ট পাবেন
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleToggleMasterNotif()}
                className={`px-3 py-1.5 rounded-lg font-bn text-[11px] font-bold transition cursor-pointer shrink-0 ${
                  notificationsEnabled
                    ? 'bg-[var(--brand-emerald)] text-white'
                    : 'bg-black/10 dark:bg-white/10 text-[var(--text-secondary)]'
                }`}
              >
                {notificationsEnabled ? 'চালু ✓' : 'চালু করুন'}
              </button>
            </div>

            {notificationsEnabled && (
              <div className="space-y-2 pt-2 border-t border-[var(--border-card)]">
                <label className="flex items-center justify-between text-xs font-bn text-[var(--text-secondary)] cursor-pointer">
                  <span>🕌 ৫ ওয়াক্ত নামাজ ও র‍্যাপ-আপ অ্যালার্ট</span>
                  <input
                    type="checkbox"
                    checked={notifySalah}
                    onChange={(e) => updateSettings({ notifySalah: e.target.checked })}
                    className="accent-[var(--brand-emerald)]"
                  />
                </label>
                <label className="flex items-center justify-between text-xs font-bn text-[var(--text-secondary)] cursor-pointer">
                  <span>📿 সকাল ও সন্ধ্যার জিকির রিমাইন্ডার</span>
                  <input
                    type="checkbox"
                    checked={notifyDhikr}
                    onChange={(e) => updateSettings({ notifyDhikr: e.target.checked })}
                    className="accent-[var(--brand-emerald)]"
                  />
                </label>
                <label className="flex items-center justify-between text-xs font-bn text-[var(--text-secondary)] cursor-pointer">
                  <span>⏱ ফোকাস সেশন ও রাতের মুহাসাবা অ্যালার্ট</span>
                  <input
                    type="checkbox"
                    checked={notifyStudy}
                    onChange={(e) => updateSettings({ notifyStudy: e.target.checked })}
                    className="accent-[var(--brand-emerald)]"
                  />
                </label>

                <button
                  type="button"
                  onClick={async () => {
                    const res = await sendTestNotification();
                    onShowToast(res.messageBn);
                  }}
                  className="w-full py-1.5 rounded-lg font-bn text-[11px] font-bold bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] hover:opacity-90 transition cursor-pointer"
                >
                  টেস্ট নোটিফিকেশন পাঠিয়ে চেক করুন
                </button>
              </div>
            )}
          </div>
        </div>

        <button
          onClick={async () => {
            const st = useDawamStore.getState();
            if (st.profile.isAuthenticated && isSupabaseConfigured) {
              await syncProfileToCloud(st.profile, {
                city: st.city,
                lat: st.lat,
                lng: st.lng,
                method: st.method,
                madhab: st.madhab,
                hijriOffset: st.hijriOffset,
                wrapUpMinutes: st.wrapUpMinutes,
                dailyGoalMinutes: st.dailyGoalMinutes,
                excusedMode: st.excusedMode,
              });
            }
            onShowToast('সেটিংস সেভ হয়েছে!');
            onClose();
          }}
          className="w-full py-2.5 rounded-xl font-bn text-sm font-bold bg-[var(--brand-emerald)] text-white cursor-pointer"
        >
          সেভ করুন
        </button>
      </div>
    </div>
  );
};
