import React, { useState } from 'react';
import {
  Award,
  Check,
  Flame,
  HeartHandshake,
  Image as ImageIcon,
  Lock,
  Moon,
  Share2,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import {
  submitPaymentRequestToCloud,
  syncRewardsToCloud,
  WAQF_GIFT_PREFIX,
} from '../services/cloudService';
import { checkProFeature, isProPlan } from '../services/entitlements';
import {
  computeAchievementBadges,
  getRankForXp,
  MAX_STREAK_FREEZES,
  SCENERY_CATALOG,
  STREAK_FREEZE_COST,
  WAQF_MILESTONE_STREAK,
  WAQF_MILESTONE_XP,
  XP_REWARDS,
} from '../services/gamification';
import { getLocalDateString, useDawamStore } from '../store/useDawamStore';
import { MilestoneCertificateModal } from './MilestoneCertificateModal';

interface Props {
  onShowToast: (msg: string) => void;
  onRequirePro: (reason: string) => void;
  onEarnXp: (amount: number, labelBn: string) => void;
  onRequireLogin: () => void;
}

export const ProgressMuhasabahView: React.FC<Props> = ({
  onShowToast,
  onRequirePro,
  onEarnXp,
  onRequireLogin,
}) => {
  const {
    profile,
    tasks,
    subjects,
    prayerStatuses,
    quran,
    focus,
    muhasabah,
    saveMuhasabah,
    pastDaysHistory,
    baseStreakDays,
    totalDhikrCountToday,
    dailyGoalMinutes,
    barakahXp,
    streakFreezes,
    unlockedSceneries,
    activeScenery,
    waqfMilestoneClaimed,
    lastStreakProtectedDate,
    buyStreakFreeze,
    unlockScenery,
    setActiveScenery,
    markWaqfMilestoneClaimed,
  } = useDawamStore();

  const proActive = isProPlan(profile.planTier);

  const [subTab, setSubTab] = useState<'progress' | 'rewards'>('progress');
  const [showCertificate, setShowCertificate] = useState(false);
  const [waqfNomineeNote, setWaqfNomineeNote] = useState('');
  const [waqfSubmitting, setWaqfSubmitting] = useState(false);

  const [studyRating, setStudyRating] = useState(muhasabah.studyRating);
  const [ibadahRating, setIbadahRating] = useState(muhasabah.ibadahRating);
  const [note, setNote] = useState(muhasabah.reflectionNote);
  const [tomorrowPriority, setTomorrowPriority] = useState(muhasabah.tomorrowPriority);
  const [addToFajr, setAddToFajr] = useState(true);
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(29);

  const todayPrayers = Object.values(prayerStatuses).filter(
    (s) => s === 'jamaat' || s === 'alone' || s === 'excused'
  ).length;
  const todayFocusMins = Math.floor(focus.todayFocusSeconds / 60);
  const todayTasksDone = tasks.filter((t) => t.completed).length;

  const todayDateStr = getLocalDateString();
  const todayRecord = {
    date: todayDateStr,
    prayersLogged: todayPrayers,
    focusMinutes: todayFocusMins,
    tasksCompleted: todayTasksDone,
    isToday: true,
  };

  // Build real 30-day calendar grid (zero fake demo values: empty days = 0)
  const historyByDate = new Map(pastDaysHistory.map((d) => [d.date, d]));
  const full30Days = Array.from({ length: 30 }, (_, idx) => {
    const daysAgo = 29 - idx;
    if (daysAgo === 0) return todayRecord;
    const dStr = getLocalDateString(new Date(Date.now() - daysAgo * 86400000));
    const found = historyByDate.get(dStr);
    return {
      date: dStr,
      prayersLogged: found?.prayersLogged ?? 0,
      focusMinutes: found?.focusMinutes ?? 0,
      tasksCompleted: found?.tasksCompleted ?? 0,
      isToday: false,
    };
  });

  const last6FocusMins = full30Days
    .slice(23, 29)
    .reduce((acc, d) => acc + d.focusMinutes, 0);
  const weeklyFocusHours = ((last6FocusMins + todayFocusMins) / 60).toFixed(1);

  const salahScore = (todayPrayers / 5) * 50;
  const studyScore = Math.min(1, todayFocusMins / Math.max(1, dailyGoalMinutes)) * 35;
  const taskScore = tasks.length > 0 ? (todayTasksDone / tasks.length) * 15 : 0;
  const todayBalancePct = Math.round(salahScore + studyScore + taskScore);
  const liveStreak = todayPrayers >= 1 || todayFocusMins >= 10 ? baseStreakDays + 1 : baseStreakDays;

  const inspectedDay = full30Days[selectedDayIdx] ?? todayRecord;

  const getIntensityClass = (prayers: number, mins: number) => {
    const score = (prayers / 5) * 0.6 + Math.min(1, mins / 150) * 0.4;
    if (score >= 0.82) return 'bg-[#0B6B53] dark:bg-[#179A78]';
    if (score >= 0.6) return 'bg-[#0B6B53]/70 dark:bg-[#179A78]/70';
    if (score >= 0.35) return 'bg-[#0B6B53]/40 dark:bg-[#179A78]/40';
    if (score > 0.1) return 'bg-[#C48A28]/45';
    return 'bg-black/10 dark:bg-white/10';
  };

  const rankInfo = getRankForXp(barakahXp);
  const badges = computeAchievementBadges({
    tasks,
    subjects,
    prayerStatuses,
    sessionsCompletedToday: focus.sessionsCompletedToday,
    totalDhikrCountToday,
    quranPagesRead: quran.pagesRead,
    muhasabahSavedToday: muhasabah.savedToday,
    liveStreak,
    totalXp: barakahXp,
  });
  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;

  const handleSave = () => {
    const firstTimeToday = !muhasabah.savedToday;
    saveMuhasabah(studyRating, ibadahRating, note, tomorrowPriority, addToFajr);
    if (firstTimeToday) {
      onEarnXp(XP_REWARDS.muhasabahSave, 'রাতের মুহাসাবা!');
    }
    onShowToast('মুহাসাবা সেভ হয়েছে! আল্লাহ আপনার আগামীকালে বারাকাহ দিন।');
  };

  const handleShareCard = () => {
    setShowCertificate(true);
  };

  const pushRewardsCloud = () => {
    const st = useDawamStore.getState();
    if (!st.profile.isAuthenticated) return;
    void syncRewardsToCloud(st.profile.id, {
      barakahXp: st.barakahXp,
      streakFreezes: st.streakFreezes,
      unlockedSceneries: st.unlockedSceneries,
      activeScenery: st.activeScenery,
      leaderboardVisible: st.leaderboardVisible,
    });
  };

  const handleBuyFreeze = () => {
    const res = buyStreakFreeze(STREAK_FREEZE_COST, MAX_STREAK_FREEZES);
    if (!res.ok) {
      onShowToast(res.error ?? 'স্ট্রিক শিল্ড কেনা যায়নি।');
      return;
    }
    pushRewardsCloud();
    onShowToast('স্ট্রিক ফ্রিজ শিল্ড যুক্ত হয়েছে! ১ দিন মিস হলে স্ট্রিক সুরক্ষিত থাকবে।');
  };

  const handleSceneryAction = (sceneryId: string, costXp: number, titleBn: string) => {
    if (unlockedSceneries.includes(sceneryId)) {
      setActiveScenery(sceneryId);
      pushRewardsCloud();
      onShowToast(`হোম ব্যানারে "${titleBn}" চালু হয়েছে!`);
      return;
    }
    const res = unlockScenery(sceneryId, costXp);
    if (!res.ok) {
      onShowToast(res.error ?? 'পর্যাপ্ত XP নেই।');
      return;
    }
    pushRewardsCloud();
    onShowToast(`মাশাআল্লাহ! "${titleBn}" আনলক ও চালু হয়েছে!`);
  };

  const waqfUnlocked = barakahXp >= WAQF_MILESTONE_XP || liveStreak >= WAQF_MILESTONE_STREAK;
  const waqfXpPct = Math.min(100, Math.round((barakahXp / WAQF_MILESTONE_XP) * 100));
  const waqfStreakPct = Math.min(100, Math.round((liveStreak / WAQF_MILESTONE_STREAK) * 100));

  const handleSubmitWaqfGift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waqfUnlocked || waqfMilestoneClaimed) return;
    if (!profile.isAuthenticated) {
      onShowToast('ওয়াকফ গিফট পাঠাতে আগে লগইন করুন।');
      onRequireLogin();
      return;
    }
    setWaqfSubmitting(true);
    const reasonText = `${WAQF_GIFT_PREFIX} Lv.${rankInfo.rank.level} (${barakahXp} XP, ${liveStreak}d Streak) — ${
      waqfNomineeNote.trim() || 'অসচ্ছল যেকোনো শিক্ষার্থীকে ফ্রি Pro স্কলারশিপ উপহার দিন'
    }`;
    const res = await submitPaymentRequestToCloud(profile.id, {
      type: 'waqf',
      planRequested: 'waqf_grant',
      amountBdt: 0,
      waqfReason: reasonText,
    });
    setWaqfSubmitting(false);
    if (!res.ok) {
      onShowToast(res.error ?? 'আবেদন পাঠানো যায়নি।');
      return;
    }
    markWaqfMilestoneClaimed();
    setWaqfNomineeNote('');
    onShowToast('মাশাআল্লাহ! আপনার ওয়াকফ সাদাকাহ উপহার অ্যাডমিনের কাছে পৌঁছে গেছে।');
  };

  return (
    <div className="space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-bn text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            প্রগ্রেস, রিওয়ার্ড শপ ও মুহাসাবা
          </h1>
          <p className="font-bn text-xs text-[var(--text-muted)]">
            আপনার প্রতিটি আমল, ব্যাজ ও বারাকাহ রিওয়ার্ডের লাইভ হিসাব
          </p>
        </div>

        <button
          onClick={handleShareCard}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white hover:opacity-95 transition cursor-pointer shadow-sm"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>সার্টিফিকেট কার্ড (PNG)</span>
        </button>
      </div>

      {/* Sub-Tabs: Progress & Badges | Rewards Shop & Waqf */}
      <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl app-subtle">
        <button
          onClick={() => setSubTab('progress')}
          className={`py-2.5 px-3 rounded-xl font-bn text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            subTab === 'progress'
              ? 'bg-[var(--bg-card)] text-[var(--brand-emerald)] shadow-sm'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>প্রগ্রেস ও ব্যাজ</span>
        </button>
        <button
          onClick={() => setSubTab('rewards')}
          className={`py-2.5 px-3 rounded-xl font-bn text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            subTab === 'rewards'
              ? 'bg-[var(--bg-card)] text-[var(--brand-gold)] shadow-sm'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>রিওয়ার্ড শপ ও ওয়াকফ</span>
        </button>
      </div>

      {subTab === 'rewards' ? (
        <div className="space-y-5 animate-view-enter">
          {/* XP Balance & Streak Freeze Shield */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="app-card rounded-2xl p-5 flex items-center justify-between gap-4">
              <div>
                <p className="font-bn text-xs font-semibold text-[var(--text-muted)]">
                  আপনার বারাকাহ ব্যালেন্স
                </p>
                <p className="font-mono-num text-3xl font-extrabold text-[var(--brand-gold)] mt-1">
                  {barakahXp} XP
                </p>
                <p className="font-bn text-[11px] text-[var(--text-muted)] mt-1">
                  র‍্যাংক: Lv.{rankInfo.rank.level} {rankInfo.rank.titleBn} • স্ট্রিক: {liveStreak} দিন
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" />
              </div>
            </div>

            <div className="app-card rounded-2xl p-5 space-y-3 border-l-4 border-l-[#2563EB]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bn text-sm font-bold text-[var(--text-primary)]">
                      স্ট্রিক ফ্রিজ শিল্ড ({streakFreezes}/{MAX_STREAK_FREEZES})
                    </h2>
                    <p className="font-bn text-[11px] text-[var(--text-muted)] mt-0.5">
                      কোনো দিন অসুস্থতা বা ব্যস্ততায় অ্যাপ মিস হলে আপনার দাওয়াম স্ট্রিক অটোমেটিক রক্ষা করবে।
                    </p>
                  </div>
                </div>
              </div>

              {lastStreakProtectedDate && (
                <p className="font-bn text-[11px] text-blue-600 dark:text-blue-400 font-semibold">
                  ✓ সর্বশেষ {lastStreakProtectedDate} তারিখে আপনার স্ট্রিক সুরক্ষিত হয়েছিল।
                </p>
              )}

              <button
                onClick={handleBuyFreeze}
                disabled={barakahXp < STREAK_FREEZE_COST || streakFreezes >= MAX_STREAK_FREEZES}
                className="w-full py-2.5 rounded-xl font-bn text-xs font-bold bg-[#2563EB] text-white disabled:opacity-45 hover:opacity-95 transition cursor-pointer"
              >
                {streakFreezes >= MAX_STREAK_FREEZES
                  ? 'সর্বোচ্চ শিল্ড সংরক্ষিত আছে'
                  : `${STREAK_FREEZE_COST} XP দিয়ে ১টি শিল্ড নিন`}
              </button>
            </div>
          </div>

          {/* Unlockable Islamic Scenery Shop (Default + 5 Artworks) */}
          <div className="app-card rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[var(--brand-emerald)]" />
                <div>
                  <h2 className="font-bn text-sm font-bold text-[var(--text-primary)]">
                    ইসলামিক সিনারি শপ ({unlockedSceneries.length}/{SCENERY_CATALOG.length})
                  </h2>
                  <p className="font-bn text-[11px] text-[var(--text-muted)]">
                    XP দিয়ে আনলক করে হোম পেজের নামাজের ব্যানার আপনার পছন্দের মসজিদের দৃশ্যে সাজান
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {SCENERY_CATALOG.map((item) => {
                const isUnlocked = unlockedSceneries.includes(item.id);
                const isActive = activeScenery === item.id;
                const canAfford = barakahXp >= item.costXp;
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl overflow-hidden border transition ${
                      isActive
                        ? 'border-[var(--brand-emerald)] ring-2 ring-[var(--brand-emerald)]/30'
                        : 'border-[var(--border-card)]'
                    } bg-[var(--bg-subtle)]`}
                  >
                    <div className="relative h-28 w-full overflow-hidden">
                      <img
                        src={item.imagePath}
                        alt={item.titleBn}
                        className={`w-full h-full object-cover object-bottom transition ${
                          isUnlocked ? '' : 'brightness-75'
                        }`}
                      />
                      <span
                        className={`absolute top-2 right-2 px-2 py-0.5 rounded-full font-mono-num text-[10px] font-bold ${
                          isActive
                            ? 'bg-[var(--brand-emerald)] text-white'
                            : isUnlocked
                            ? 'bg-black/60 text-white'
                            : 'bg-[var(--brand-gold)] text-white'
                        }`}
                      >
                        {isActive ? 'চালু আছে ✓' : isUnlocked ? 'আনলকড' : `${item.costXp} XP`}
                      </span>
                    </div>

                    <div className="p-3 space-y-2">
                      <div>
                        <p className="font-bn text-xs font-bold text-[var(--text-primary)]">
                          {item.titleBn}
                        </p>
                        <p className="font-bn text-[10px] text-[var(--text-muted)]">
                          {item.subtitleBn}
                        </p>
                      </div>

                      <button
                        onClick={() => handleSceneryAction(item.id, item.costXp, item.titleBn)}
                        disabled={isActive || (!isUnlocked && !canAfford)}
                        className={`w-full py-2 rounded-xl font-bn text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                          isActive
                            ? 'bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] cursor-default'
                            : isUnlocked
                            ? 'bg-[var(--brand-emerald)] text-white hover:opacity-95'
                            : canAfford
                            ? 'bg-[var(--brand-gold)] text-white hover:opacity-95'
                            : 'bg-black/10 dark:bg-white/10 text-[var(--text-muted)] opacity-60 cursor-not-allowed'
                        }`}
                      >
                        {isActive ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> ব্যবহৃত হচ্ছে
                          </>
                        ) : isUnlocked ? (
                          'ব্যানারে সেট করুন'
                        ) : (
                          `${item.costXp} XP দিয়ে আনলক`
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Waqf Sadaqah Milestone */}
          <div className="app-card rounded-2xl p-5 space-y-4 border-t-4 border-t-[var(--brand-gold)]">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] flex items-center justify-center shrink-0">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h2 className="font-bn text-base font-bold text-[var(--text-primary)]">
                  ওয়াকফ সাদাকাহ মাইলস্টোন (সদকায়ে জারিয়া)
                </h2>
                <p className="font-bn text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                  <strong>{WAQF_MILESTONE_XP} XP (Lv.5)</strong> অথবা টানা{' '}
                  <strong>{WAQF_MILESTONE_STREAK} দিনের স্ট্রিক</strong> অর্জন করলে Dawam-এর পক্ষ থেকে আপনার নামে একজন অসচ্ছল শিক্ষার্থীকে ১ মাসের ফ্রি <strong>Dawam Pro</strong> উপহার দেওয়া হবে!
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl app-subtle space-y-1.5">
                <div className="flex justify-between text-[11px] font-bn">
                  <span className="text-[var(--text-secondary)]">XP লক্ষ্য</span>
                  <span className="font-mono-num font-bold text-[var(--brand-emerald)]">
                    {barakahXp}/{WAQF_MILESTONE_XP} XP ({waqfXpPct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--brand-emerald)] transition-all duration-500"
                    style={{ width: `${waqfXpPct}%` }}
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl app-subtle space-y-1.5">
                <div className="flex justify-between text-[11px] font-bn">
                  <span className="text-[var(--text-secondary)]">স্ট্রিক লক্ষ্য</span>
                  <span className="font-mono-num font-bold text-[var(--brand-gold)]">
                    {liveStreak}/{WAQF_MILESTONE_STREAK} দিন ({waqfStreakPct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--brand-gold)] transition-all duration-500"
                    style={{ width: `${waqfStreakPct}%` }}
                  />
                </div>
              </div>
            </div>

            {waqfMilestoneClaimed ? (
              <div className="p-3.5 rounded-xl bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] font-bn text-xs font-bold">
                ✓ জাযাকাল্লাহু খাইরান! আপনার ওয়াকফ উপহারটি সফলভাবে জমা হয়েছে।
              </div>
            ) : waqfUnlocked ? (
              <form onSubmit={handleSubmitWaqfGift} className="space-y-2.5">
                <input
                  type="text"
                  value={waqfNomineeNote}
                  onChange={(e) => setWaqfNomineeNote(e.target.value)}
                  placeholder="কোনো নির্দিষ্ট শিক্ষার্থীর ইমেইল বা দোয়ার বার্তা লিখুন (ঐচ্ছিক)"
                  className="w-full rounded-xl px-3.5 py-2.5 text-xs sm:text-sm app-subtle text-[var(--text-primary)] font-bn"
                />
                <button
                  type="submit"
                  disabled={waqfSubmitting}
                  className="w-full py-2.5 rounded-xl font-bn text-xs sm:text-sm font-bold bg-[var(--brand-emerald)] text-white disabled:opacity-50 cursor-pointer"
                >
                  {waqfSubmitting ? 'পাঠানো হচ্ছে...' : 'ফ্রি ওয়াকফ Pro উপহার পাঠান'}
                </button>
              </form>
            ) : (
              <p className="font-bn text-[11px] text-[var(--text-muted)]">
                নিয়মিত ৫ ওয়াক্ত নামাজ ও ফোকাস স্টাডি চালিয়ে যান — মাইলস্টোন পূর্ণ হলেই উপহার পাঠানোর বাটন চালু হবে।
              </p>
            )}
          </div>
        </div>
      ) : (
        <>

      {/* Live KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="app-card app-card-lift rounded-2xl p-4">
          <p className="font-bn text-xs font-semibold text-[var(--text-muted)]">দাওয়াম স্ট্রিক</p>
          <p className="font-mono-num text-2xl font-bold text-[var(--brand-gold)] mt-1 flex items-center gap-1.5">
            {liveStreak}d <Flame className="w-5 h-5" />
          </p>
          <p className="font-bn text-[11px] text-[var(--text-muted)] mt-0.5">টানা ধারাবাহিকতা</p>
        </div>

        <div className="app-card app-card-lift rounded-2xl p-4">
          <p className="font-bn text-xs font-semibold text-[var(--text-muted)]">বারাকাহ র‍্যাংক</p>
          <p className="font-bn text-lg font-bold text-[var(--brand-emerald)] mt-1 flex items-center gap-1.5 truncate">
            <Award className="w-4 h-4 shrink-0" />
            <span>Lv.{rankInfo.rank.level} {rankInfo.rank.titleBn}</span>
          </p>
          <p className="font-mono-num text-[11px] text-[var(--brand-gold)] font-bold mt-0.5">
            {barakahXp} XP
          </p>
        </div>

        <div className="app-card app-card-lift rounded-2xl p-4">
          <p className="font-bn text-xs font-semibold text-[var(--text-muted)]">সাপ্তাহিক ফোকাস</p>
          <p className="font-mono-num text-2xl font-bold text-[var(--text-primary)] mt-1">
            {weeklyFocusHours}h
          </p>
          <p className="font-bn text-[11px] text-[var(--text-muted)] mt-0.5">
            আজ +{todayFocusMins} মি. • ব্যালেন্স {todayBalancePct}%
          </p>
        </div>

        <div className="app-card app-card-lift rounded-2xl p-4">
          <p className="font-bn text-xs font-semibold text-[var(--text-muted)]">আজকের জিকির</p>
          <p className="font-mono-num text-2xl font-bold text-[var(--brand-gold)] mt-1 flex items-center gap-1.5">
            {totalDhikrCountToday} <Sparkles className="w-4 h-4" />
          </p>
          <p className="font-bn text-[11px] text-[var(--text-muted)] mt-0.5">লাইভ তাসবিহ</p>
        </div>
      </div>

      {/* Achievements & Scholar Badges Showcase */}
      <div className="app-card rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[var(--brand-gold)]" />
            <div>
              <h2 className="font-bn text-sm font-bold text-[var(--text-primary)]">
                অর্জন ও স্কলার ব্যাজ ({unlockedBadgesCount}/{badges.length})
              </h2>
              <p className="font-bn text-[11px] text-[var(--text-muted)]">
                আপনার নিয়মিত পড়াশোনা ও ইবাদতের মাধ্যমে ব্যাজগুলো আনলক হবে
              </p>
            </div>
          </div>
          <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]">
            {Math.round((unlockedBadgesCount / badges.length) * 100)}%
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {badges.map((b) => (
            <div
              key={b.id}
              className={`p-3 rounded-xl border text-center transition ${
                b.unlocked
                  ? 'bg-[var(--brand-emerald-soft)] border-[var(--brand-emerald)]/40 animate-badge-spring'
                  : 'app-subtle opacity-60'
              }`}
            >
              <div className={`text-2xl mb-1 ${b.unlocked ? '' : 'grayscale opacity-70'}`}>
                {b.emoji}
              </div>
              <p className="font-bn text-xs font-bold text-[var(--text-primary)]">{b.titleBn}</p>
              <p className="font-bn text-[10px] text-[var(--text-muted)] mt-0.5 leading-snug">
                {b.descBn}
              </p>
              <span
                className={`inline-block mt-1.5 px-2 py-0.5 rounded-full font-bn text-[9px] font-bold ${
                  b.unlocked
                    ? 'bg-[var(--brand-emerald)] text-white'
                    : 'bg-black/10 dark:bg-white/10 text-[var(--text-muted)]'
                }`}
              >
                {b.unlocked ? 'আনলকড ✓' : 'লকড'}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* 30-Day Heatmap */}
        <div className="lg:col-span-6 app-card rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bn text-sm font-bold text-[var(--text-primary)]">
                ৩০ দিনের ব্যালেন্স হিটম্যাপ
              </h2>
              <p className="font-bn text-[11px] text-[var(--text-muted)]">
                যেকোনো দিনে ট্যাপ করে বিস্তারিত দেখুন (শেষ ঘরটি আজকের লাইভ)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-10 gap-1.5">
            {full30Days.map((day, idx) => {
              const lockedOnFree = !proActive && idx < 23; // Free shows last 7 days live
              return (
                <button
                  key={day.date}
                  onClick={() => {
                    if (lockedOnFree) {
                      const gate = checkProFeature(profile.planTier, 'full_30_day_heatmap');
                      onRequirePro(gate.reasonBn ?? 'Full 30-day history requires Dawam Pro.');
                      return;
                    }
                    setSelectedDayIdx(idx);
                  }}
                  className={`aspect-square rounded-lg transition cursor-pointer flex items-center justify-center ${
                    lockedOnFree
                      ? 'bg-black/5 dark:bg-white/5 opacity-45'
                      : getIntensityClass(day.prayersLogged, day.focusMinutes)
                  } ${
                    selectedDayIdx === idx
                      ? 'ring-2 ring-[var(--brand-gold)] scale-105'
                      : 'hover:opacity-85'
                  }`}
                  title={
                    lockedOnFree
                      ? 'Dawam Pro — Unlock full 30/365-day analytics'
                      : `${day.date}: ${day.prayersLogged}/5 Salah • ${day.focusMinutes}m Study`
                  }
                >
                  {lockedOnFree && <Lock className="w-2.5 h-2.5 text-[var(--text-muted)]" />}
                </button>
              );
            })}
          </div>

          <div className="p-3 rounded-xl app-subtle flex items-center justify-between text-xs">
            <span className="font-bn font-bold text-[var(--text-primary)]">
              {inspectedDay.isToday ? 'আজ (লাইভ)' : inspectedDay.date}
            </span>
            <span className="font-mono-num text-[var(--text-secondary)]">
              {inspectedDay.prayersLogged}/5 সালাত • {inspectedDay.focusMinutes}m পড়া •{' '}
              {inspectedDay.tasksCompleted} টাস্ক
            </span>
          </div>
        </div>

        {/* Nightly Muhasabah */}
        <div className="lg:col-span-6 app-card rounded-2xl p-4 sm:p-5 space-y-4 border-t-4 border-t-[var(--brand-emerald)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bn text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Moon className="w-4 h-4 text-[var(--brand-gold)]" /> রাতের মুহাসাবা (২ মিনিট)
              </h2>
              <p className="font-bn text-[11px] text-[var(--text-muted)]">
                ঘুমানোর আগে দিনের হিসাব ও আগামীকালের নিয়ত
              </p>
            </div>
            {muhasabah.savedToday && (
              <span className="px-2.5 py-0.5 rounded-full font-bn text-[10px] font-bold bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)]">
                সেভড ✓
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl app-subtle">
              <p className="font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
                আজকের পড়াশোনা
              </p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setStudyRating(n)}
                    className="p-0.5 cursor-pointer hover:scale-110 transition"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        n <= studyRating
                          ? 'text-[var(--brand-gold)] fill-[var(--brand-gold)]'
                          : 'text-[var(--text-muted)] opacity-35'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl app-subtle">
              <p className="font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
                আজকের ইবাদত
              </p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setIbadahRating(n)}
                    className="p-0.5 cursor-pointer hover:scale-110 transition"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        n <= ibadahRating
                          ? 'text-[var(--brand-emerald)] fill-[var(--brand-emerald)]'
                          : 'text-[var(--text-muted)] opacity-35'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
              আজ কোন কাজটি সবচেয়ে ভালো হয়েছে?
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="সংক্ষেপে লিখুন..."
              className="w-full rounded-xl px-3 py-2 text-xs sm:text-sm app-subtle text-[var(--text-primary)] font-bn"
            />
          </div>

          <div>
            <label className="block font-bn text-xs font-semibold text-[var(--text-secondary)] mb-1">
              আগামীকালের #১ পড়াশোনার লক্ষ্য
            </label>
            <input
              type="text"
              value={tomorrowPriority}
              onChange={(e) => setTomorrowPriority(e.target.value)}
              placeholder="যেমন: ফজরের পর অধ্যায় ৪ রিভিশন"
              className="w-full rounded-xl px-3 py-2 text-xs sm:text-sm app-subtle text-[var(--text-primary)] font-bn"
            />
          </div>

          <label className="flex items-center gap-2 font-bn text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={addToFajr}
              onChange={(e) => setAddToFajr(e.target.checked)}
              className="accent-[var(--brand-emerald)]"
            />
            <span>ফজর → যোহর ব্লকে অটোমেটিক যুক্ত করুন</span>
          </label>

          <button
            onClick={handleSave}
            className="w-full py-2.5 rounded-xl font-bn text-sm font-bold bg-[var(--brand-emerald)] text-white cursor-pointer"
          >
            মুহাসাবা সেভ করুন
          </button>
        </div>
      </div>
        </>
      )}

      {showCertificate && (
        <MilestoneCertificateModal
          fullName={profile.fullName}
          sceneryId={activeScenery}
          xp={barakahXp}
          streak={liveStreak}
          prayersToday={todayPrayers}
          studyMinutesToday={todayFocusMins}
          weeklyHours={weeklyFocusHours}
          onClose={() => setShowCertificate(false)}
          onShowToast={onShowToast}
        />
      )}
    </div>
  );
};
