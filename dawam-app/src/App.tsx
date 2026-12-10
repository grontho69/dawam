import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Crown,
  GraduationCap,
  Home,
  LogIn,
  LogOut,
  Megaphone,
  Moon,
  MoonStar,
  Settings,
  Smartphone,
  Sparkles,
  Sun,
  Timer,
  Trophy,
  User,
} from 'lucide-react';
import { DHIKR_DUA_BANK, DhikrItem } from './data/dhikrBank';
import {
  fetchServerProfile,
  ServerUserSession,
  signOutAuth,
} from './services/authService';
import {
  fetchGlobalConfigFromCloud,
  pullUserCloudData,
  syncFocusMinutesToCloud,
  syncRewardsToCloud,
} from './services/cloudService';
import {
  claimSingleDeviceLock,
  verifyCurrentDeviceLock,
} from './services/deviceLock';
import { isProPlan } from './services/entitlements';
import {
  getRankForXp,
  ScholarRank,
  XP_REWARDS,
} from './services/gamification';
import {
  fireWebNotificationIfAllowed,
  isNativeAndroidOrIos,
  scheduleDawamNotifications,
} from './services/notificationService';
import { computeLivePrayerSchedule, SalahBlockId } from './services/prayerEngine';
import { isSupabaseConfigured, supabase } from './services/supabaseClient';
import { NavTab, useDawamStore } from './store/useDawamStore';
import { AuthScreen } from './components/AuthScreen';
import { TodayTimelineView } from './components/TodayTimelineView';
import { RandomDhikrModal } from './components/RandomDhikrModal';
import {
  LevelUpModal,
  XpBurstEvent,
  XpRewardBurst,
} from './components/RewardCelebration';
import {
  AddTaskModal,
  DownloadApkModal,
  PricingModal,
  SettingsModal,
} from './components/SaasModals';

// Code-split secondary views & isolated Owner Admin Portal
const AdminPortal = lazy(() =>
  import('./admin/AdminPortal').then((m) => ({ default: m.AdminPortal }))
);
const LandingPage = lazy(() =>
  import('./components/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const PlannerView = lazy(() =>
  import('./components/PlannerView').then((m) => ({ default: m.PlannerView }))
);
const FocusSanctuaryView = lazy(() =>
  import('./components/FocusSanctuaryView').then((m) => ({ default: m.FocusSanctuaryView }))
);
const IbadahView = lazy(() =>
  import('./components/IbadahView').then((m) => ({ default: m.IbadahView }))
);
const ProgressMuhasabahView = lazy(() =>
  import('./components/ProgressMuhasabahView').then((m) => ({ default: m.ProgressMuhasabahView }))
);
const LeaderboardView = lazy(() =>
  import('./components/LeaderboardView').then((m) => ({ default: m.LeaderboardView }))
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }))
);

const STUDENT_NAV_ITEMS: {
  id: NavTab;
  label: string;
  labelBn: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'today', label: 'Home', labelBn: 'হোম', icon: Home },
  { id: 'planner', label: 'Study Hub', labelBn: 'স্টাডি হাব', icon: GraduationCap },
  { id: 'focus', label: 'Focus', labelBn: 'ফোকাস', icon: Timer },
  { id: 'ibadah', label: 'Ibadah', labelBn: 'ইবাদত', icon: MoonStar },
  { id: 'leaderboard', label: 'Leaderboard', labelBn: 'লিডারবোর্ড', icon: Trophy },
  { id: 'progress', label: 'Progress', labelBn: 'প্রগ্রেস ও শপ', icon: BarChart3 },
  { id: 'profile', label: 'Profile', labelBn: 'প্রোফাইল', icon: User },
];

const ViewLoader = () => (
  <div className="py-16 flex items-center justify-center text-xs font-bn text-[var(--text-muted)]">
    লোড হচ্ছে...
  </div>
);

export default function App() {
  // Strict Route Isolation: `/admin` mounts ONLY the standalone Owner Admin Portal.
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    window.location.pathname.startsWith('/admin')
  );

  useEffect(() => {
    const onPop = () => setIsAdminRoute(window.location.pathname.startsWith('/admin'));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  if (isAdminRoute) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#0B100E] text-white flex items-center justify-center text-xs">
            Loading Owner Console...
          </div>
        }
      >
        <AdminPortal
          onBackToApp={() => {
            window.history.pushState({}, '', '/');
            setIsAdminRoute(false);
          }}
        />
      </Suspense>
    );
  }

  return <StudentApp />;
}

function StudentApp() {
  const {
    activeTab,
    setActiveTab,
    theme,
    toggleTheme,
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
    profile,
    announcement,
    focus,
    barakahXp,
    tickTimer,
    ensureCurrentDay,
    selectFocusTask,
    popNextDhikr,
    recordDhikrTap,
    awardXp,
    claimDailyQuest,
    hydrateRewardsFromServer,
    signInLocalOrSupabase,
    signOutUser,
    updateProfile,
    updateSettings,
    hydrateGlobalCloud,
    hydrateUserCloudData,
  } = useDawamStore();

  const proActive = isProPlan(profile.planTier);
  const rankInfo = getRankForXp(barakahXp);
  const safeTab: NavTab = activeTab === 'admin' ? 'today' : activeTab;

  const [xpBurst, setXpBurst] = useState<XpBurstEvent | null>(null);
  const [levelUpRank, setLevelUpRank] = useState<ScholarRank | null>(null);

  const syncRewardsSnapshot = useCallback(() => {
    const st = useDawamStore.getState();
    if (!st.profile.isAuthenticated) return;
    void syncRewardsToCloud(st.profile.id, {
      barakahXp: st.barakahXp,
      streakFreezes: st.streakFreezes,
      unlockedSceneries: st.unlockedSceneries,
      activeScenery: st.activeScenery,
      leaderboardVisible: st.leaderboardVisible,
    });
  }, []);

  const triggerReward = useCallback(
    (amount: number, labelBn: string) => {
      const { prevXp, nextXp } = awardXp(amount);
      const prevRank = getRankForXp(prevXp).rank;
      const nextRank = getRankForXp(nextXp).rank;
      setXpBurst({ id: Date.now() + Math.random(), amount, labelBn });
      if (nextRank.level > prevRank.level) {
        setLevelUpRank(nextRank);
      }
      syncRewardsSnapshot();
    },
    [awardXp, syncRewardsSnapshot]
  );

  const handleClaimQuest = useCallback(
    (questId: string, rewardXp: number, titleBn: string) => {
      const prevXp = useDawamStore.getState().barakahXp;
      const claimed = claimDailyQuest(questId, rewardXp);
      if (!claimed) return;
      const nextXp = useDawamStore.getState().barakahXp;
      setXpBurst({ id: Date.now() + Math.random(), amount: rewardXp, labelBn: `${titleBn} সম্পন্ন!` });
      const prevRank = getRankForXp(prevXp).rank;
      const nextRank = getRankForXp(nextXp).rank;
      if (nextRank.level > prevRank.level) {
        setLevelUpRank(nextRank);
      }
      syncRewardsSnapshot();
    },
    [claimDailyQuest, syncRewardsSnapshot]
  );

  useEffect(() => {
    if (!xpBurst) return;
    const t = setTimeout(() => setXpBurst(null), 2200);
    return () => clearTimeout(t);
  }, [xpBurst]);

  // Dedicated Login / SignUp Section Gate + Auth Initialization Loader (prevents login flash on refresh!)
  const [authChecking, setAuthChecking] = useState<boolean>(isSupabaseConfigured);
  const [guestBypass, setGuestBypass] = useState<boolean>(
    () => sessionStorage.getItem('dawam_guest_mode_active') === '1'
  );
  const [showAuthScreen, setShowAuthScreen] = useState<boolean>(
    () => window.location.pathname.startsWith('/login') || window.location.pathname.startsWith('/signup')
  );
  const [showLandingOverride, setShowLandingOverride] = useState<boolean>(
    () => window.location.pathname.startsWith('/about') || window.location.pathname.startsWith('/home')
  );

  const [now, setNow] = useState<Date>(() => new Date());
  const [featuredDua, setFeaturedDua] = useState<DhikrItem>(() => DHIKR_DUA_BANK[0]);

  const [activeDhikrModal, setActiveDhikrModal] = useState<{
    item: DhikrItem;
    badge: string;
  } | null>(null);
  const [addTaskBlock, setAddTaskBlock] = useState<SalahBlockId | null>(null);
  const [pricingState, setPricingState] = useState<{ open: boolean; reason?: string }>({
    open: false,
  });
  const [showDownloadApk, setShowDownloadApk] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => setToastMsg(msg), []);
  const openPricing = (reason?: string) => setPricingState({ open: true, reason });

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3500);
    return () => clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  // Bug #2 Fix: Check date roll-over on mount
  useEffect(() => {
    ensureCurrentDay();
  }, [ensureCurrentDay]);

  useEffect(() => {
    setFeaturedDua(popNextDhikr('study'));
  }, [popNextDhikr]);

  // Apply authenticated ServerUserSession + pull cloud tasks/salah/history (Bugs #1, #3, #4)
  const applyAuthenticatedSession = useCallback(
    async (serverProf: ServerUserSession) => {
      // Bug #1 Fix: signInLocalOrSupabase automatically wipes previous account's data if UID changed
      signInLocalOrSupabase(serverProf.email, serverProf.fullName, 'student', serverProf.id);

      updateProfile({
        institution: serverProf.institution,
        department: serverProf.department,
        semester: serverProf.semester,
        planTier: serverProf.planTier,
        activeDeviceLabel: serverProf.activeDeviceLabel,
      });

      // Bug #4 Fix: Restore ALL saved prayer & goal preferences from server
      updateSettings({
        city: serverProf.city,
        lat: serverProf.lat,
        lng: serverProf.lng,
        method: serverProf.method,
        madhab: serverProf.madhab,
        hijriOffset: serverProf.hijriOffset,
        wrapUpMinutes: serverProf.wrapUpMinutes,
        dailyGoalMinutes: serverProf.dailyGoalMinutes,
        excusedMode: serverProf.excusedMode,
      });

      // Hydrate Migration 004 rewards & leaderboard visibility from server
      hydrateRewardsFromServer({
        barakahXp: serverProf.barakahXp,
        streakFreezes: serverProf.streakFreezes,
        unlockedSceneries: serverProf.unlockedSceneries,
        activeScenery: serverProf.activeScenery,
        leaderboardVisible: serverProf.leaderboardVisible,
      });

      // Bug #3 Fix: Pull tasks, today's salah & focus, 30-day history & payment requests from Supabase
      const cloudData = await pullUserCloudData(serverProf.id);
      hydrateUserCloudData(cloudData);

      setShowAuthScreen(false);
      if (window.location.pathname !== '/') {
        window.history.replaceState({}, '', '/');
      }
    },
    [signInLocalOrSupabase, updateProfile, updateSettings, hydrateRewardsFromServer, hydrateUserCloudData]
  );

  // Full Logout handler: releases single-device lock, clears personal store & opens Login screen
  const handleLogout = useCallback(async () => {
    await signOutAuth();
    signOutUser();
    sessionStorage.removeItem('dawam_guest_mode_active');
    setGuestBypass(false);
    setShowAuthScreen(true);
    showToast('সফলভাবে লগআউট হয়েছে।');
  }, [signOutUser, showToast]);

  // Refresh server profile & entitlements on window focus + while any payment is pending!
  const refreshLiveStudentSession = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data } = await supabase.auth.getSession();
    const u = data.session?.user;
    if (!u) {
      // Fix zombie local session: if Supabase has no active session, clear stale local auth state!
      if (useDawamStore.getState().profile.isAuthenticated) {
        signOutUser();
        setShowAuthScreen(true);
      }
      return;
    }
    const valid = await verifyCurrentDeviceLock();
    if (!valid) {
      await supabase.auth.signOut();
      signOutUser();
      setShowAuthScreen(true);
      showToast('আপনার ডিভাইস সেশন রিসেট করা হয়েছে। পুনরায় লগইন করুন।');
      return;
    }
    const serverProf = await fetchServerProfile(
      u.id,
      u.email ?? '',
      (u.user_metadata?.full_name as string) || 'Student'
    );
    await applyAuthenticatedSession(serverProf);
  }, [applyAuthenticatedSession, signOutUser, showToast]);

  useEffect(() => {
    const onFocus = () => {
      if (useDawamStore.getState().profile.isAuthenticated) {
        void refreshLiveStudentSession();
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && useDawamStore.getState().profile.isAuthenticated) {
        void refreshLiveStudentSession();
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refreshLiveStudentSession]);

  // Auto-poll every 12s while user has a pending payment/Waqf request so Admin Approval reflects LIVE!
  const hasPendingPayment = useDawamStore((s) =>
    s.paymentRequests.some((r) => r.status === 'pending')
  );
  useEffect(() => {
    if (!profile.isAuthenticated || !hasPendingPayment || !isSupabaseConfigured) return;
    const poll = setInterval(() => {
      void refreshLiveStudentSession();
    }, 12000);
    return () => clearInterval(poll);
  }, [profile.isAuthenticated, hasPendingPayment, refreshLiveStudentSession]);

  // Hydrate Global Announcements + Admin CMS Dhikrs & Live Supabase Auth Session + Single-Device Verification
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    fetchGlobalConfigFromCloud().then(({ announcement: ann, dhikrs }) => {
      hydrateGlobalCloud(ann, dhikrs);
    });

    const handleSupabaseSessionUser = async (
      userId: string,
      email: string,
      fallbackName: string,
      isOAuthReturn: boolean
    ) => {
      if (isOAuthReturn) {
        const claim = await claimSingleDeviceLock();
        if (!claim.allowed) {
          await supabase!.auth.signOut({ scope: 'local' }).catch(() => {});
          signOutUser();
          setShowAuthScreen(true);
          showToast(claim.error ?? 'এই অ্যাকাউন্ট অন্য নেটওয়ার্কে লগইন করা আছে।');
          return;
        }
      } else {
        const valid = await verifyCurrentDeviceLock();
        if (!valid) {
          await supabase!.auth.signOut({ scope: 'local' }).catch(() => {});
          signOutUser();
          setShowAuthScreen(true);
          showToast('আপনার ডিভাইস সেশন রিসেট করা হয়েছে। পুনরায় লগইন করুন।');
          return;
        }
      }

      const serverProf = await fetchServerProfile(userId, email, fallbackName);
      await applyAuthenticatedSession(serverProf);
    };

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        const u = data.session?.user;
        if (u) {
          await handleSupabaseSessionUser(
            u.id,
            u.email ?? '',
            (u.user_metadata?.full_name as string) || 'Student',
            false
          );
        } else if (useDawamStore.getState().profile.isAuthenticated) {
          // Clear stale local auth if Supabase session is gone
          signOutUser();
        }
      })
      .finally(() => {
        setAuthChecking(false);
      });

    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      const u = session?.user;
      if (u && event === 'SIGNED_IN') {
        void handleSupabaseSessionUser(
          u.id,
          u.email ?? '',
          (u.user_metadata?.full_name as string) || 'Student',
          true
        );
      } else if (event === 'SIGNED_OUT') {
        setAuthChecking(false);
      }
    });

    return () => {
      authSub.subscription.unsubscribe();
    };
  }, [hydrateGlobalCloud, applyAuthenticatedSession, signOutUser, showToast]);

  // Auto-sync native Android/iOS Local Notifications whenever prayer or notification prefs change
  useEffect(() => {
    void scheduleDawamNotifications({
      enabled: notificationsEnabled,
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
  }, [
    notificationsEnabled,
    notifySalah,
    notifyDhikr,
    notifyStudy,
    lat,
    lng,
    method,
    madhab,
    hijriOffset,
    wrapUpMinutes,
  ]);

  // Live 1-second tick for real-time prayer countdown + Pomodoro + midnight auto-reset (Bug #2)
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
      ensureCurrentDay();
      const completed = tickTimer();
      if (completed) {
        const st = useDawamStore.getState();
        if (st.profile.isAuthenticated) {
          void syncFocusMinutesToCloud(
            st.profile.id,
            Math.floor(st.focus.todayFocusSeconds / 60),
            st.focus.sessionsCompletedToday
          );
        }
        const nextDhikr = popNextDhikr('break');
        triggerReward(XP_REWARDS.focusSession, 'ফোকাস সেশন সম্পন্ন!');
        if (st.notificationsEnabled && st.notifyStudy) {
          fireWebNotificationIfAllowed(
            '⏱ ফোকাস সেশন সম্পন্ন! (+12 XP)',
            'মাশাআল্লাহ! ৫ মিনিট জিকির বিরতি নিন।'
          );
        }
        setActiveDhikrModal({
          item: nextDhikr,
          badge: 'ফোকাস সম্পন্ন • ৫ মিনিট জিকির বিরতি',
        });
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [tickTimer, popNextDhikr, ensureCurrentDay, triggerReward]);

  const schedule = useMemo(
    () => computeLivePrayerSchedule(lat, lng, method, madhab, hijriOffset, now),
    [lat, lng, method, madhab, hijriOffset, now]
  );

  // Show smooth loader while checking active Supabase session on page refresh (never flashes Login!)
  if (authChecking && !guestBypass) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col items-center justify-center gap-3 p-4">
        <img
          src="/dawam-logo.jpg"
          alt="Dawam"
          className="w-14 h-14 rounded-2xl object-cover border border-[var(--border-card)] shadow-sm"
        />
        <p className="font-bn text-sm font-semibold text-[var(--text-muted)]">
          Dawam লোড হচ্ছে...
        </p>
      </div>
    );
  }

  // On Web (not inside native Android APK), show the professional Landing Page first
  // for new unauthenticated visitors — with 1-click Web App, Login & APK Download!
  const shouldShowLanding =
    showLandingOverride ||
    (!isNativeAndroidOrIos() &&
      !profile.isAuthenticated &&
      !guestBypass &&
      !showAuthScreen);

  if (shouldShowLanding) {
    return (
      <>
        <Suspense fallback={<ViewLoader />}>
          <LandingPage
            isLoggedIn={profile.isAuthenticated}
            onOpenAuth={() => {
              setShowLandingOverride(false);
              setShowAuthScreen(true);
            }}
            onContinueGuest={() => {
              setShowLandingOverride(false);
              if (window.location.pathname !== '/') {
                window.history.replaceState({}, '', '/');
              }
              if (!profile.isAuthenticated) {
                sessionStorage.setItem('dawam_guest_mode_active', '1');
                setGuestBypass(true);
              }
              setShowAuthScreen(false);
            }}
            onOpenDownloadModal={() => setShowDownloadApk(true)}
          />
        </Suspense>
        {showDownloadApk && <DownloadApkModal onClose={() => setShowDownloadApk(false)} />}
        {toastMsg && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[var(--brand-emerald)] text-white font-bn text-xs sm:text-sm font-semibold shadow-xl">
            {toastMsg}
          </div>
        )}
      </>
    );
  }

  // Show Dedicated Login / SignUp Screen when requested or inside Native APK when not logged in
  const shouldShowAuthGate = showAuthScreen || (!profile.isAuthenticated && !guestBypass);

  if (shouldShowAuthGate) {
    return (
      <>
        <AuthScreen
          onAuthSuccess={applyAuthenticatedSession}
          onContinueGuest={() => {
            sessionStorage.setItem('dawam_guest_mode_active', '1');
            setGuestBypass(true);
            setShowAuthScreen(false);
          }}
          onOpenDownloadApk={!isNativeAndroidOrIos() ? () => setShowDownloadApk(true) : undefined}
          onShowToast={showToast}
        />
        {showDownloadApk && <DownloadApkModal onClose={() => setShowDownloadApk(false)} />}
        {toastMsg && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[var(--brand-emerald)] text-white font-bn text-xs sm:text-sm font-semibold shadow-xl">
            {toastMsg}
          </div>
        )}
      </>
    );
  }

  const openRandomDua = (
    preferredCategory?: DhikrItem['category'],
    badge = 'র‍্যান্ডম জিকির ও দোয়া'
  ) => {
    const item = popNextDhikr(preferredCategory);
    setActiveDhikrModal({ item, badge });
  };

  const handleStartFocusTask = (taskId: string) => {
    selectFocusTask(taskId);
    setActiveTab('focus');
    showToast('টাস্কটি ফোকাস টাইমারে যুক্ত হয়েছে!');
  };

  const mobileNavItems = [
    STUDENT_NAV_ITEMS[0], // Home
    STUDENT_NAV_ITEMS[1], // Study Hub
    STUDENT_NAV_ITEMS[2], // Focus
    STUDENT_NAV_ITEMS[3], // Ibadah
    STUDENT_NAV_ITEMS[6], // Profile
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* ================= DESKTOP CLEAN SIDEBAR (STUDENT ONLY) ================= */}
      <aside className="hidden md:flex md:flex-col md:w-64 shrink-0 sticky top-0 h-screen bg-[var(--bg-card)] border-r border-[var(--border-card)] p-4 justify-between">
        <div className="space-y-5">
          <button
            type="button"
            onClick={() => setShowLandingOverride(true)}
            title="Dawam ল্যান্ডিং পেজ দেখুন"
            className="flex items-center gap-3 px-1 text-left hover:opacity-90 transition cursor-pointer"
          >
            <img
              src="/dawam-logo.jpg"
              alt="Dawam Logo"
              className="w-11 h-11 rounded-2xl object-cover border border-[var(--border-card)]"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  Dawam
                </span>
                {proActive && (
                  <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]">
                    PRO
                  </span>
                )}
              </div>
              <p className="font-bn text-xs text-[var(--text-muted)]">দাওয়াম • স্টাডি ও ইবাদত</p>
            </div>
          </button>

          <nav className="space-y-1">
            {STUDENT_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = safeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-bn text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[var(--brand-emerald)] text-white'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{item.labelBn}</span>
                  </span>
                  {item.id === 'focus' && focus.isRunning && (
                    <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-[var(--border-card)]">
          <button
            onClick={() => openRandomDua(undefined, 'র‍্যান্ডম জিকির ও দোয়া')}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-bn text-xs font-bold bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] hover:opacity-90 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>নতুন দোয়া / জিকির</span>
          </button>

          <button
            onClick={() => openPricing()}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold app-subtle text-[var(--text-primary)] hover:border-[var(--brand-emerald)] transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Crown className="w-3.5 h-3.5 text-[var(--brand-gold)]" />
              <span>{proActive ? 'Dawam Pro Active' : 'Upgrade to Pro'}</span>
            </span>
            {!proActive && (
              <span className="text-[11px] font-bold text-[var(--brand-emerald)]">৳৯৯</span>
            )}
          </button>

          <button
            onClick={() => setShowDownloadApk(true)}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5 text-[var(--brand-emerald)]" />
            <span>Android APK (v{announcement.apkVersion})</span>
          </button>

          {/* Prominent Login / Logout Action in Sidebar */}
          {profile.isAuthenticated ? (
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl font-bn text-xs font-bold text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>লগআউট করুন</span>
            </button>
          ) : (
            <button
              onClick={() => setShowAuthScreen(true)}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white transition cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>লগইন / সাইনআপ</span>
            </button>
          )}
        </div>
      </aside>

      {/* ================= MAIN CONTENT AREA ================= */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-[var(--bg-card)]/95 backdrop-blur-sm border-b border-[var(--border-card)] px-4 sm:px-6 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowLandingOverride(true)}
            title="Dawam ল্যান্ডিং পেজ দেখুন"
            className="flex items-center gap-2.5 md:hidden text-left cursor-pointer"
          >
            <img
              src="/dawam-logo.jpg"
              alt="Dawam Logo"
              className="w-8 h-8 rounded-xl object-cover border border-[var(--border-card)]"
            />
            <div>
              <span className="font-extrabold text-base tracking-tight text-[var(--text-primary)]">
                Dawam
              </span>
              <span className="font-bn text-[11px] text-[var(--brand-emerald)] font-semibold ml-1.5">
                দাওয়াম
              </span>
            </div>
          </button>

          <div className="hidden md:flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span className="font-bn font-bold text-[var(--brand-emerald)]">
              আসসালামু আলাইকুম, {profile.fullName.split(' ')[0]}
            </span>
            <span className="opacity-35">•</span>
            <span>{schedule.hijriDateString}</span>
            <span className="opacity-35">•</span>
            <button
              onClick={() => setActiveTab('progress')}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] font-mono-num text-[11px] font-bold cursor-pointer hover:opacity-90 transition"
            >
              <Award className="w-3 h-3" />
              <span>Lv.{rankInfo.rank.level} • {barakahXp} XP</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {profile.isAuthenticated ? (
              <button
                onClick={handleLogout}
                title="লগআউট"
                className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-bn text-[11px] font-bold text-rose-500 bg-rose-500/10 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>লগআউট</span>
              </button>
            ) : (
              <button
                onClick={() => setShowAuthScreen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-bn text-[11px] font-bold bg-[var(--brand-emerald)] text-white cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>লগইন</span>
              </button>
            )}

            {!isNativeAndroidOrIos() && (
              <button
                onClick={() => setShowDownloadApk(true)}
                title="Android APK ডাউনলোড"
                className="md:hidden p-2 rounded-xl text-[var(--brand-emerald)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setActiveTab('leaderboard')}
              title="দৈনিক লিডারবোর্ড"
              className="md:hidden p-2 rounded-xl text-[var(--brand-gold)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
            </button>
            <button
              onClick={() => setActiveTab('progress')}
              title="প্রগ্রেস ও রিওয়ার্ড শপ"
              className="md:hidden p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <BarChart3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => openRandomDua(undefined, 'র‍্যান্ডম জিকির ও দোয়া')}
              title="র‍্যান্ডম দোয়া / জিকির"
              className="p-2 rounded-xl text-[var(--brand-gold)] hover:bg-[var(--bg-subtle)] transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
            </button>
            <button
              onClick={toggleTheme}
              title="থিম পরিবর্তন"
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setShowSettings(true)}
              title="সেটিংস"
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {announcement.active && (
          <div className="bg-[var(--brand-emerald)] text-white px-4 py-2 text-xs flex items-center justify-center gap-2 font-bn">
            <Megaphone className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>
              <strong>{announcement.title}:</strong> {announcement.message}
            </span>
          </div>
        )}

        <main className="flex-1 px-4 sm:px-6 pt-4">
          <div key={safeTab} className="max-w-5xl mx-auto animate-view-enter">
            {safeTab === 'today' && (
              <TodayTimelineView
                schedule={schedule}
                featuredDua={featuredDua}
                onShuffleFeaturedDua={() => setFeaturedDua(popNextDhikr())}
                onOpenAddTask={(block) => setAddTaskBlock(block ?? schedule.currentBlock)}
                onStartFocusTask={handleStartFocusTask}
                onTriggerRandomDua={() => openRandomDua(undefined, 'র‍্যান্ডম জিকির ও দোয়া')}
                onOpenSettings={() => setShowSettings(true)}
                onEarnXp={triggerReward}
                onClaimQuest={handleClaimQuest}
              />
            )}

            <Suspense fallback={<ViewLoader />}>
              {safeTab === 'planner' && (
                <PlannerView
                  onShowToast={showToast}
                  onRequirePro={(reason) => openPricing(reason)}
                  onEarnXp={triggerReward}
                />
              )}

              {safeTab === 'focus' && (
                <FocusSanctuaryView
                  schedule={schedule}
                  onTriggerBreakDhikr={() =>
                    openRandomDua('break', 'বিরতির জিকির • বাংলা উচ্চারণসহ')
                  }
                  onRequirePro={(reason) => openPricing(reason)}
                />
              )}

              {safeTab === 'ibadah' && (
                <IbadahView
                  schedule={schedule}
                  onTriggerRandomDua={() => openRandomDua('salah_prep', 'ইবাদতের দোয়া ও জিকির')}
                  onEarnXp={triggerReward}
                />
              )}

              {safeTab === 'leaderboard' && (
                <LeaderboardView
                  onShowToast={showToast}
                  onRequireLogin={() => setShowAuthScreen(true)}
                />
              )}

              {safeTab === 'progress' && (
                <ProgressMuhasabahView
                  onShowToast={showToast}
                  onRequirePro={(reason) => openPricing(reason)}
                  onEarnXp={triggerReward}
                  onRequireLogin={() => setShowAuthScreen(true)}
                />
              )}

              {safeTab === 'profile' && (
                <ProfileView
                  onShowToast={showToast}
                  onOpenPricing={(reason) => openPricing(reason)}
                  onOpenAuthScreen={() => setShowAuthScreen(true)}
                  onAuthSuccess={applyAuthenticatedSession}
                  onRefreshAccount={refreshLiveStudentSession}
                  onLogout={handleLogout}
                  onOpenDownloadApk={!isNativeAndroidOrIos() ? () => setShowDownloadApk(true) : undefined}
                />
              )}
            </Suspense>
          </div>
        </main>
      </div>

      {/* ================= MOBILE NATIVE BOTTOM NAVIGATION ================= */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--bg-card)] border-t border-[var(--border-card)] px-2 py-1.5">
        <div className="flex items-center justify-around">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const active = safeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl transition cursor-pointer ${
                  active ? 'text-[var(--brand-emerald)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : ''}`} />
                <span className="font-bn text-[10px] font-bold">{item.labelBn}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ================= MODALS ================= */}
      {activeDhikrModal && (
        <RandomDhikrModal
          dhikr={activeDhikrModal.item}
          contextBadge={activeDhikrModal.badge}
          onNextRandom={() => {
            const next = popNextDhikr();
            setActiveDhikrModal({
              item: next,
              badge: activeDhikrModal.badge,
            });
          }}
          onTapCount={recordDhikrTap}
          onClose={() => setActiveDhikrModal(null)}
        />
      )}

      {addTaskBlock && (
        <AddTaskModal
          defaultBlock={addTaskBlock}
          onClose={() => setAddTaskBlock(null)}
          onShowToast={showToast}
        />
      )}

      {pricingState.open && (
        <PricingModal
          lockedReason={pricingState.reason}
          onClose={() => setPricingState({ open: false })}
          onShowToast={showToast}
          onPaymentSubmitted={refreshLiveStudentSession}
          onRequireLogin={() => {
            setPricingState({ open: false });
            setShowAuthScreen(true);
          }}
        />
      )}

      {showDownloadApk && <DownloadApkModal onClose={() => setShowDownloadApk(false)} />}

      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          onShowToast={showToast}
        />
      )}

      {/* Gamified Floating +XP Particle Burst & Level-Up Celebration */}
      <XpRewardBurst burst={xpBurst} />

      {levelUpRank && (
        <LevelUpModal
          rank={levelUpRank}
          totalXp={barakahXp}
          onClose={() => setLevelUpRank(null)}
        />
      )}

      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[var(--brand-emerald)] text-white font-bn text-xs sm:text-sm font-semibold shadow-xl animate-modal-in">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
