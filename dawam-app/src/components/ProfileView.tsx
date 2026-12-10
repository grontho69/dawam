import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  GraduationCap,
  LogIn,
  LogOut,
  RefreshCw,
  Save,
  Smartphone,
  User,
} from 'lucide-react';
import { ServerUserSession } from '../services/authService';
import { syncProfileToCloud } from '../services/cloudService';
import { isProPlan } from '../services/entitlements';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { PlanTier, useDawamStore } from '../store/useDawamStore';

interface Props {
  onShowToast: (msg: string) => void;
  onOpenPricing: (reason?: string) => void;
  onOpenAuthScreen: () => void;
  onAuthSuccess: (session: ServerUserSession) => Promise<void>;
  onRefreshAccount: () => Promise<void>;
  onLogout: () => Promise<void>;
  onOpenDownloadApk?: () => void;
}

function getPlanBadgeLabel(tier: PlanTier): string {
  if (tier === 'pro_yearly') return 'Dawam Pro (বাৎসরিক)';
  if (tier === 'pro_monthly') return 'Dawam Pro (মাসিক)';
  if (tier === 'waqf_grant') return 'Waqf স্কলার (Pro)';
  return 'Free প্ল্যান';
}

function getPaymentStatusBn(status: 'pending' | 'approved' | 'rejected') {
  if (status === 'approved') {
    return {
      label: 'অনুমোদিত ✓',
      cls: 'bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)]',
    };
  }
  if (status === 'rejected') {
    return { label: 'বাতিল', cls: 'bg-rose-500/15 text-rose-500' };
  }
  return {
    label: 'যাচাই চলছে',
    cls: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]',
  };
}

export const ProfileView: React.FC<Props> = ({
  onShowToast,
  onOpenPricing,
  onOpenAuthScreen,
  onRefreshAccount,
  onLogout,
  onOpenDownloadApk,
}) => {
  const {
    profile,
    updateProfile,
    paymentRequests,
    announcement,
    materials,
    tasks,
    focus,
  } = useDawamStore();

  const proActive = isProPlan(profile.planTier);
  const [refreshing, setRefreshing] = useState(false);

  const [fullName, setFullName] = useState(profile.fullName);
  const [institution, setInstitution] = useState(profile.institution);
  const [department, setDepartment] = useState(profile.department);
  const [semester, setSemester] = useState(profile.semester);

  // Keep form inputs synced whenever server profile hydrates
  useEffect(() => {
    setFullName(profile.fullName);
    setInstitution(profile.institution);
    setDepartment(profile.department);
    setSemester(profile.semester);
  }, [profile.fullName, profile.institution, profile.department, profile.semester]);

  // Auto-refresh live plan & payment status whenever Profile opens!
  useEffect(() => {
    if (profile.isAuthenticated && isSupabaseConfigured) {
      void onRefreshAccount();
    }
  }, [profile.isAuthenticated, onRefreshAccount]);

  const myRequests = paymentRequests.filter((r) => r.userId === profile.id);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = {
      fullName: fullName.trim() || profile.fullName,
      institution: institution.trim(),
      department: department.trim(),
      semester: semester.trim(),
    };
    updateProfile(updated);
    const storeState = useDawamStore.getState();
    if (storeState.profile.isAuthenticated && isSupabaseConfigured) {
      const res = await syncProfileToCloud(
        { ...storeState.profile, ...updated },
        {
          city: storeState.city,
          lat: storeState.lat,
          lng: storeState.lng,
          method: storeState.method,
          madhab: storeState.madhab,
          hijriOffset: storeState.hijriOffset,
          wrapUpMinutes: storeState.wrapUpMinutes,
          dailyGoalMinutes: storeState.dailyGoalMinutes,
          excusedMode: storeState.excusedMode,
        }
      );
      if (!res.ok && res.error) {
        onShowToast('প্রোফাইল সেভ হয়েছে (অফলাইন)');
        return;
      }
    }
    onShowToast('প্রোফাইল তথ্য সেভ হয়েছে!');
  };

  const copyReferral = async () => {
    try {
      await navigator.clipboard.writeText(profile.referralCode);
      onShowToast(`রেফারেল কোড (${profile.referralCode}) কপি হয়েছে!`);
    } catch {
      onShowToast(profile.referralCode);
    }
  };

  const initials = (profile.fullName || 'S')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="space-y-5 pb-24">
      {/* Top Student Profile Card */}
      <div className="app-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[var(--brand-emerald)] text-white flex items-center justify-center text-xl font-extrabold shrink-0">
            {initials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                {profile.fullName}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full font-bn text-[11px] font-bold ${
                  proActive
                    ? 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]'
                    : 'app-subtle text-[var(--text-secondary)]'
                }`}
              >
                {getPlanBadgeLabel(profile.planTier)}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5 mt-1">
              <GraduationCap className="w-3.5 h-3.5 text-[var(--brand-emerald)]" />
              <span>
                {profile.institution || 'শিক্ষাপ্রতিষ্ঠান যুক্ত করুন'}
                {profile.department ? ` • ${profile.department}` : ''}
              </span>
            </p>
            <p className="font-bn text-[11px] text-[var(--text-muted)] mt-0.5">
              {materials.length}টি ফাইল • {tasks.filter((t) => t.completed).length} টাস্ক সম্পন্ন •{' '}
              {Math.floor(focus.todayFocusSeconds / 60)} মি. ফোকাস আজ
            </p>
          </div>
        </div>

        <button
          onClick={copyReferral}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono-num font-bold app-subtle text-[var(--brand-emerald)] cursor-pointer self-start sm:self-auto"
        >
          <Copy className="w-3.5 h-3.5" />
          <span>{profile.referralCode}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Edit Student Details */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-6 app-card rounded-2xl p-5 space-y-3.5"
        >
          <h2 className="font-bn text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
            <User className="w-4 h-4 text-[var(--brand-emerald)]" />
            <span>ব্যক্তিগত ও শিক্ষাপ্রতিষ্ঠানের তথ্য</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bn text-xs font-semibold text-[var(--text-muted)] mb-1">
                পূর্ণ নাম
              </label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block font-bn text-xs font-semibold text-[var(--text-muted)] mb-1">
                শিক্ষাপ্রতিষ্ঠান
              </label>
              <input
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="স্কুল / কলেজ / বিশ্ববিদ্যালয়"
                className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)] font-bn"
              />
            </div>
            <div>
              <label className="block font-bn text-xs font-semibold text-[var(--text-muted)] mb-1">
                বিভাগ / সাবজেক্ট
              </label>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="যেমন: বিজ্ঞান / CSE"
                className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)] font-bn"
              />
            </div>
            <div>
              <label className="block font-bn text-xs font-semibold text-[var(--text-muted)] mb-1">
                শ্রেণি / সেমিস্টার
              </label>
              <input
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                placeholder="যেমন: HSC / ৩য় সেমিস্টার"
                className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)] font-bn"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>তথ্য সেভ করুন</span>
          </button>
        </form>

        {/* Right: Account Session & Subscription Status */}
        <div className="lg:col-span-6 space-y-5">
          {/* Account & Device Security Card */}
          <div className="app-card rounded-2xl p-5 space-y-3.5">
            <h2 className="font-bn text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <LogIn className="w-4 h-4 text-[var(--brand-emerald)]" />
              <span>অ্যাকাউন্ট</span>
            </h2>

            {profile.isAuthenticated ? (
              <div className="p-3.5 rounded-xl app-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[var(--brand-emerald)]" />
                    <span>{profile.email}</span>
                  </p>
                </div>
                <button
                  onClick={onLogout}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl font-bn text-xs font-bold text-rose-500 bg-rose-500/10 hover:bg-rose-500/15 cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>লগআউট</span>
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-xl app-subtle space-y-3">
                <p className="font-bn text-xs text-[var(--text-secondary)] leading-relaxed">
                  আপনার পড়াশোনা, নামাজের হিসাব ও সিলেবাস নিরাপদে সংরক্ষণ করতে অ্যাকাউন্টে লগইন করুন।
                </p>
                <button
                  onClick={onOpenAuthScreen}
                  className="w-full py-2.5 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white cursor-pointer"
                >
                  লগইন / নতুন অ্যাকাউন্ট খুলুন
                </button>
              </div>
            )}
          </div>

          {/* Subscription & Payment History Card */}
          <div className="app-card rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bn text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Crown className="w-4 h-4 text-[var(--brand-gold)]" />
                <span>সাবস্ক্রিপশন ও পেমেন্ট</span>
              </h2>
              <div className="flex items-center gap-1.5">
                {profile.isAuthenticated && (
                  <button
                    onClick={async () => {
                      setRefreshing(true);
                      await onRefreshAccount();
                      setRefreshing(false);
                      onShowToast('প্ল্যান ও পেমেন্ট স্ট্যাটাস আপডেট হয়েছে!');
                    }}
                    disabled={refreshing}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-bn text-[11px] font-semibold app-subtle text-[var(--brand-emerald)] cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
                    <span>রিফ্রেশ</span>
                  </button>
                )}
                {!proActive && (
                  <button
                    onClick={() => onOpenPricing()}
                    className="px-3 py-1.5 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white cursor-pointer"
                  >
                    Pro নিন
                  </button>
                )}
              </div>
            </div>

            <div className="p-3 rounded-xl app-subtle flex items-center justify-between">
              <span className="font-bn text-xs text-[var(--text-muted)]">বর্তমান প্ল্যান</span>
              <span className="font-bn text-xs font-bold text-[var(--brand-emerald)]">
                {getPlanBadgeLabel(profile.planTier)}
              </span>
            </div>

            {myRequests.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="font-bn text-[11px] font-semibold text-[var(--text-muted)]">
                  পেমেন্ট ইতিহাস:
                </p>
                {myRequests.slice(0, 4).map((r) => {
                  const st = getPaymentStatusBn(r.status);
                  const planName =
                    r.planRequested === 'pro_yearly'
                      ? 'বাৎসরিক'
                      : r.planRequested === 'pro_monthly'
                      ? 'মাসিক'
                      : 'Waqf';
                  return (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-xl app-subtle"
                    >
                      <div className="min-w-0">
                        <span className="font-bn font-bold text-[var(--text-primary)]">
                          {r.type.toUpperCase()} • {planName}
                          {r.amountBdt > 0 ? ` (৳${r.amountBdt})` : ''}
                        </span>
                        {r.transactionId && (
                          <p className="font-mono-num text-[10px] text-[var(--text-muted)]">
                            TrxID: {r.transactionId}
                          </p>
                        )}
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-bn text-[10px] font-bold shrink-0 ${st.cls}`}
                      >
                        {st.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {onOpenDownloadApk && (
            <div className="app-card rounded-2xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-bn text-xs font-bold text-[var(--text-primary)]">
                    Dawam Android অ্যাপ (v{announcement.apkVersion})
                  </p>
                  <p className="font-bn text-[10px] text-[var(--text-muted)]">
                    অফলাইন নামাজ, নোটিফিকেশন ও PDF রিডার
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenDownloadApk}
                className="px-3.5 py-2 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white shrink-0 cursor-pointer hover:opacity-95 transition"
              >
                APK ডাউনলোড
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
