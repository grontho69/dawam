import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  buildNonRepeatingQueue,
  DHIKR_DUA_BANK,
  DhikrItem,
  EVENING_ADHKAR_LIST,
  MORNING_ADHKAR_LIST,
} from '../data/dhikrBank';
import { clearAllVaultBlobs } from '../services/materialVault';
import { PrayerId, SalahBlockId, SkyPhase } from '../services/prayerEngine';

export type PrayerStatus = 'pending' | 'jamaat' | 'alone' | 'qaza' | 'missed' | 'excused';
export type NavTab =
  | 'today'
  | 'focus'
  | 'ibadah'
  | 'planner'
  | 'progress'
  | 'leaderboard'
  | 'profile'
  | 'admin';
export type UserRole = 'student' | 'admin';
export type PlanTier = 'free' | 'pro_monthly' | 'pro_yearly' | 'waqf_grant';
export type MaterialType = 'pdf' | 'image' | 'syllabus_photo' | 'note';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  institution: string;
  department: string;
  semester: string;
  role: UserRole;
  planTier: PlanTier;
  isAuthenticated: boolean;
  referralCode: string;
  joinedAt: string;
  activeDeviceLabel?: string;
}

export interface StudyMaterialItem {
  id: string;
  subjectId: string;
  title: string;
  type: MaterialType;
  mimeType: string;
  fileSize: number;
  noteContent?: string;
  createdAt: string;
  lastOpenedAt?: string;
}

export interface PaymentRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  type: 'bkash' | 'nagad' | 'waqf';
  planRequested: PlanTier;
  amountBdt: number;
  senderPhone?: string;
  transactionId?: string;
  waqfReason?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface ManagedUserRecord {
  id: string;
  fullName: string;
  email: string;
  institution: string;
  planTier: PlanTier;
  role: UserRole;
  joinedAt: string;
  focusMinutesWeek: number;
  activeDeviceLabel?: string | null;
}

export interface AppAnnouncement {
  title: string;
  message: string;
  active: boolean;
  apkVersion: string;
  apkDownloadUrl: string;
}

export interface StudyTask {
  id: string;
  title: string;
  subject: string;
  color: string;
  block: SalahBlockId;
  durationMinutes: number;
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  completedAt?: string;
}

export interface SyllabusSubject {
  id: string;
  name: string;
  color: string;
  examTitle: string;
  examDate: string; // YYYY-MM-DD
  chapters: { id: string; title: string; completed: boolean }[];
}

export interface DayHistoryRecord {
  date: string; // YYYY-MM-DD
  prayersLogged: number;
  focusMinutes: number;
  tasksCompleted: number;
}

export function getLocalDateString(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createZeroAdhkarCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  [...MORNING_ADHKAR_LIST, ...EVENING_ADHKAR_LIST].forEach((a) => {
    counts[a.id] = 0;
  });
  return counts;
}

function createFreshPrayerStatuses(excusedMode = false): Record<PrayerId, PrayerStatus> {
  const st: PrayerStatus = excusedMode ? 'excused' : 'pending';
  return {
    fajr: st,
    dhuhr: st,
    asr: st,
    maghrib: st,
    isha: st,
  };
}

function createFreshUserScopedState(today: string) {
  return {
    activeDate: today,
    tasks: [] as StudyTask[],
    subjects: [] as SyllabusSubject[],
    materials: [] as StudyMaterialItem[],
    prayerStatuses: createFreshPrayerStatuses(false),
    quran: {
      surah: 'Surah Al-Fatiha (1)',
      ayahFrom: 1,
      ayahTo: 7,
      pagesRead: 0,
      goalPages: 4,
    },
    adhkarCounts: createZeroAdhkarCounts(),
    focus: {
      selectedTaskId: null as string | null,
      presetSeconds: 25 * 60,
      remainingSeconds: 25 * 60,
      targetEndTime: null as number | null,
      isRunning: false,
      strictMode: false,
      todayFocusSeconds: 0,
      sessionsCompletedToday: 0,
    },
    muhasabah: {
      studyRating: 3,
      ibadahRating: 3,
      reflectionNote: '',
      tomorrowPriority: '',
      savedToday: false,
    },
    totalDhikrCountToday: 0,
    pastDaysHistory: [] as DayHistoryRecord[],
    baseStreakDays: 0,
    paymentRequests: [] as PaymentRequest[],
    excusedMode: false,
    barakahXp: 0,
    claimedQuestIdsToday: [] as string[],
    streakFreezes: 0,
    unlockedSceneries: ['default'] as string[],
    activeScenery: 'default',
    leaderboardVisible: true,
    waqfMilestoneClaimed: false,
    lastStreakProtectedDate: null as string | null,
  };
}

function createGuestProfile(): UserProfile {
  return {
    id: 'local-guest',
    fullName: 'Guest Student',
    email: '',
    institution: '',
    department: '',
    semester: '',
    role: 'student',
    planTier: 'free',
    isAuthenticated: false,
    referralCode: `DAWAM-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    joinedAt: getLocalDateString(),
  };
}

function computeConsecutiveStreak(history: DayHistoryRecord[]): number {
  if (history.length === 0) return 0;
  const sorted = [...history].sort((a, b) => b.date.localeCompare(a.date));
  let streak = 0;
  for (const day of sorted) {
    if (day.prayersLogged >= 1 || day.focusMinutes >= 10) streak += 1;
    else break;
  }
  return streak;
}

export interface DawamState {
  // Navigation & Theme
  activeTab: NavTab;
  theme: 'dark' | 'light';
  skyOverride: 'auto' | SkyPhase;
  hasCompletedOnboarding: boolean;

  // User Isolation & Daily Tracking Date
  ownerUserId: string | null;
  activeDate: string;

  // Authenticated / Student Profile
  profile: UserProfile;

  // Prayer & App Preferences
  userName: string;
  city: string;
  lat: number;
  lng: number;
  method: string;
  madhab: 'Hanafi' | 'Shafi';
  hijriOffset: number;
  wrapUpMinutes: number;
  dailyGoalMinutes: number;
  excusedMode: boolean;
  ramadanMode: boolean;
  notificationsEnabled: boolean;
  notifySalah: boolean;
  notifyDhikr: boolean;
  notifyStudy: boolean;
  isPro: boolean;

  // Tasks, Academic Planner & Study Materials
  tasks: StudyTask[];
  subjects: SyllabusSubject[];
  materials: StudyMaterialItem[];

  // Daily Ibadah
  prayerStatuses: Record<PrayerId, PrayerStatus>;
  quran: {
    surah: string;
    ayahFrom: number;
    ayahTo: number;
    pagesRead: number;
    goalPages: number;
  };
  adhkarCounts: Record<string, number>;

  // Live Barakah Pomodoro
  focus: {
    selectedTaskId: string | null;
    presetSeconds: number;
    remainingSeconds: number;
    targetEndTime: number | null;
    isRunning: boolean;
    strictMode: boolean;
    todayFocusSeconds: number;
    sessionsCompletedToday: number;
  };

  // Nightly Muhasabah
  muhasabah: {
    studyRating: number;
    ibadahRating: number;
    reflectionNote: string;
    tomorrowPriority: string;
    savedToday: boolean;
  };

  // Non-repeating Random Dhikr/Dua Queue + Admin CMS Custom Dhikrs
  customDhikrs: DhikrItem[];
  dhikrQueue: string[];
  lastShownDhikrId: string | null;
  totalDhikrCountToday: number;

  // SaaS Admin & Maintenance State
  announcement: AppAnnouncement;
  paymentRequests: PaymentRequest[];
  managedUsers: ManagedUserRecord[];

  // Historical records (REAL only — zero fake demo history!)
  pastDaysHistory: DayHistoryRecord[];
  baseStreakDays: number;

  // Gamification & Barakah Reward System
  barakahXp: number;
  claimedQuestIdsToday: string[];
  streakFreezes: number;
  unlockedSceneries: string[];
  activeScenery: string;
  leaderboardVisible: boolean;
  waqfMilestoneClaimed: boolean;
  lastStreakProtectedDate: string | null;

  // Actions
  setActiveTab: (tab: NavTab) => void;
  toggleTheme: () => void;
  setSkyOverride: (mode: 'auto' | SkyPhase) => void;
  completeOnboarding: () => void;
  ensureCurrentDay: () => void;

  updateSettings: (
    partial: Partial<
      Pick<
        DawamState,
        | 'userName'
        | 'city'
        | 'lat'
        | 'lng'
        | 'method'
        | 'madhab'
        | 'hijriOffset'
        | 'wrapUpMinutes'
        | 'dailyGoalMinutes'
        | 'ramadanMode'
        | 'excusedMode'
        | 'notificationsEnabled'
        | 'notifySalah'
        | 'notifyDhikr'
        | 'notifyStudy'
      >
    >
  ) => void;
  updateProfile: (partial: Partial<UserProfile>) => void;
  signInLocalOrSupabase: (email: string, fullName: string, role?: UserRole, id?: string) => void;
  signOutUser: () => void;
  toggleExcusedMode: () => void;

  // Task actions
  addTask: (task: Omit<StudyTask, 'id' | 'completed'>) => StudyTask;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;

  // Syllabus & Study Material actions
  toggleChapter: (subjectId: string, chapterId: string) => void;
  addChapterToSubject: (subjectId: string, title: string) => { id: string; title: string; completed: boolean };
  addSubject: (name: string, examTitle: string, examDate: string, chapters: string[]) => SyllabusSubject;
  addMaterial: (material: StudyMaterialItem) => void;
  updateNoteMaterial: (id: string, title: string, noteContent: string) => void;
  deleteMaterial: (id: string) => void;
  touchMaterialOpened: (id: string) => void;

  // Ibadah actions
  setPrayerStatus: (prayer: PrayerId, status: PrayerStatus) => void;
  updateQuran: (surah: string, ayahFrom: number, ayahTo: number, pagesRead: number) => void;
  incrementAdhkar: (id: string, maxTarget: number) => void;

  // Focus actions
  selectFocusTask: (taskId: string | null) => void;
  setTimerPreset: (seconds: number) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  tickTimer: () => boolean;
  toggleStrictMode: () => void;

  // Muhasabah
  saveMuhasabah: (
    studyRating: number,
    ibadahRating: number,
    reflectionNote: string,
    tomorrowPriority: string,
    addToFajr: boolean
  ) => void;

  // Non-repeating random Dhikr/Dua popper
  popNextDhikr: (preferredCategory?: DhikrItem['category']) => DhikrItem;
  recordDhikrTap: () => void;

  // Gamification & Rewards Shop actions
  awardXp: (amount: number) => { prevXp: number; nextXp: number };
  claimDailyQuest: (questId: string, rewardXp: number) => boolean;
  buyStreakFreeze: (cost: number, maxCount: number) => { ok: boolean; error?: string };
  unlockScenery: (sceneryId: string, cost: number) => { ok: boolean; error?: string };
  setActiveScenery: (sceneryId: string) => void;
  toggleLeaderboardVisibility: () => boolean;
  markWaqfMilestoneClaimed: () => void;
  hydrateRewardsFromServer: (rewards: {
    barakahXp?: number;
    streakFreezes?: number;
    unlockedSceneries?: string[];
    activeScenery?: string;
    leaderboardVisible?: boolean;
  }) => void;

  // Payment / Waqf & Admin Actions
  submitPaymentRequest: (
    req: Omit<PaymentRequest, 'id' | 'userId' | 'userName' | 'userEmail' | 'status' | 'createdAt'>
  ) => void;
  reviewPaymentRequest: (reqId: string, decision: 'approved' | 'rejected') => void;
  adminUpdateUserPlan: (userId: string, planTier: PlanTier) => void;
  adminUpdateAnnouncement: (announcement: AppAnnouncement) => void;
  adminAddDhikr: (item: Omit<DhikrItem, 'id'>) => void;
  adminDeleteDhikr: (id: string) => void;

  // Cloud Hydration
  hydrateGlobalCloud: (announcement: AppAnnouncement | null, dhikrs: DhikrItem[]) => void;
  setPaymentRequestsFromCloud: (requests: PaymentRequest[]) => void;
  hydrateUserCloudData: (payload: {
    tasks?: StudyTask[];
    todayPrayers?: Partial<Record<PrayerId, PrayerStatus>>;
    todayFocusMinutes?: number;
    todaySessionsCount?: number;
    history?: DayHistoryRecord[];
    subjects?: SyllabusSubject[];
    paymentRequests?: PaymentRequest[];
  }) => void;
}

const initialToday = getLocalDateString();

export const useDawamStore = create<DawamState>()(
  persist(
    (set, get) => ({
      activeTab: 'today',
      theme: 'light',
      skyOverride: 'auto',
      hasCompletedOnboarding: false,

      ownerUserId: null,
      profile: createGuestProfile(),

      userName: 'Guest Student',
      city: 'Dhaka',
      lat: 23.8103,
      lng: 90.4125,
      method: 'Karachi',
      madhab: 'Hanafi',
      hijriOffset: 0,
      wrapUpMinutes: 15,
      dailyGoalMinutes: 180,
      ramadanMode: false,
      notificationsEnabled: false,
      notifySalah: true,
      notifyDhikr: true,
      notifyStudy: true,
      isPro: false,

      ...createFreshUserScopedState(initialToday),

      customDhikrs: [],
      dhikrQueue: buildNonRepeatingQueue(DHIKR_DUA_BANK.map((d) => d.id)),
      lastShownDhikrId: null,

      announcement: {
        title: 'Dawam v2.0',
        message: 'সিলেবাসের ছবি, PDF ও লেকচার শিট আপলোড করে অ্যাপের ভেতরেই পড়ুন।',
        active: false,
        apkVersion: '2.0.0',
        apkDownloadUrl: '',
      },

      managedUsers: [],

      setActiveTab: (activeTab) => set({ activeTab }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setSkyOverride: (skyOverride) => set({ skyOverride }),
      completeOnboarding: () => set({ hasCompletedOnboarding: true }),

      // Bug #2 Fix: Automatically archive yesterday & reset daily counters when the calendar day changes
      ensureCurrentDay: () => {
        const s = get();
        const today = getLocalDateString();
        if (s.activeDate === today) return;

        const prevPrayers = Object.values(s.prayerStatuses).filter(
          (st) => st === 'jamaat' || st === 'alone' || st === 'excused'
        ).length;
        const prevFocusMins = Math.floor(s.focus.todayFocusSeconds / 60);
        const prevTasksDone = s.tasks.filter((t) => t.completed).length;

        let nextHistory = [...s.pastDaysHistory];
        let nextFreezes = s.streakFreezes;
        let nextProtectedDate = s.lastStreakProtectedDate;

        const hadActivityYesterday = prevPrayers >= 1 || prevFocusMins >= 10;

        if (s.activeDate && (prevPrayers > 0 || prevFocusMins > 0 || prevTasksDone > 0)) {
          const withoutDup = nextHistory.filter((d) => d.date !== s.activeDate);
          nextHistory = [
            ...withoutDup,
            {
              date: s.activeDate,
              prayersLogged: prevPrayers,
              focusMinutes: prevFocusMins,
              tasksCompleted: prevTasksDone,
            },
          ]
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(-365);
        } else if (
          s.activeDate &&
          !hadActivityYesterday &&
          s.baseStreakDays > 0 &&
          s.streakFreezes > 0
        ) {
          // Auto-apply Streak Freeze Shield to protect the user's Dawam Streak!
          nextFreezes = Math.max(0, s.streakFreezes - 1);
          nextProtectedDate = s.activeDate;
          const withoutDup = nextHistory.filter((d) => d.date !== s.activeDate);
          nextHistory = [
            ...withoutDup,
            {
              date: s.activeDate,
              prayersLogged: 1,
              focusMinutes: 0,
              tasksCompleted: 0,
            },
          ]
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(-365);
        }

        set({
          activeDate: today,
          pastDaysHistory: nextHistory,
          baseStreakDays: computeConsecutiveStreak(nextHistory),
          streakFreezes: nextFreezes,
          lastStreakProtectedDate: nextProtectedDate,
          prayerStatuses: createFreshPrayerStatuses(s.excusedMode),
          adhkarCounts: createZeroAdhkarCounts(),
          quran: {
            ...s.quran,
            pagesRead: 0,
          },
          focus: {
            ...s.focus,
            isRunning: false,
            targetEndTime: null,
            remainingSeconds: s.focus.presetSeconds,
            todayFocusSeconds: 0,
            sessionsCompletedToday: 0,
          },
          totalDhikrCountToday: 0,
          claimedQuestIdsToday: [],
          muhasabah: {
            ...s.muhasabah,
            reflectionNote: '',
            tomorrowPriority: '',
            savedToday: false,
          },
        });
      },

      updateSettings: (partial) => set((s) => ({ ...s, ...partial })),

      updateProfile: (partial) =>
        set((s) => {
          const nextProfile = { ...s.profile, ...partial };
          return {
            profile: nextProfile,
            userName: nextProfile.fullName,
            isPro: nextProfile.planTier !== 'free',
          };
        }),

      // Bug #1 Fix: Strictly wipe previous user's local data whenever a different user signs in
      signInLocalOrSupabase: (email, fullName, role = 'student', id) => {
        const s = get();
        const uid = id ?? `user-${email}`;
        const switchingAccount = s.ownerUserId !== null && s.ownerUserId !== uid;

        if (switchingAccount) {
          void clearAllVaultBlobs();
        }

        const resetFields = switchingAccount ? createFreshUserScopedState(getLocalDateString()) : {};

        set({
          ...resetFields,
          ownerUserId: uid,
          profile: {
            ...(switchingAccount ? createGuestProfile() : s.profile),
            id: uid,
            email,
            fullName: fullName || (switchingAccount ? 'Student' : s.profile.fullName),
            role,
            isAuthenticated: true,
          },
          userName: fullName || (switchingAccount ? 'Student' : s.profile.fullName),
        });
      },

      // Bug #1 Fix: Wipe ALL personal user-scoped data + IndexedDB vault on Sign Out!
      signOutUser: () => {
        void clearAllVaultBlobs();
        const today = getLocalDateString();
        set({
          activeTab: 'today',
          ownerUserId: null,
          profile: createGuestProfile(),
          userName: 'Guest Student',
          isPro: false,
          city: 'Dhaka',
          lat: 23.8103,
          lng: 90.4125,
          method: 'Karachi',
          madhab: 'Hanafi',
          hijriOffset: 0,
          wrapUpMinutes: 15,
          dailyGoalMinutes: 180,
          ...createFreshUserScopedState(today),
        });
      },

      toggleExcusedMode: () =>
        set((s) => {
          const nextExcused = !s.excusedMode;
          const updatedPrayers = { ...s.prayerStatuses };
          if (nextExcused) {
            (Object.keys(updatedPrayers) as PrayerId[]).forEach((p) => {
              if (updatedPrayers[p] === 'pending') updatedPrayers[p] = 'excused';
            });
          } else {
            (Object.keys(updatedPrayers) as PrayerId[]).forEach((p) => {
              if (updatedPrayers[p] === 'excused') updatedPrayers[p] = 'pending';
            });
          }
          return { excusedMode: nextExcused, prayerStatuses: updatedPrayers };
        }),

      addTask: (task) => {
        const created: StudyTask = {
          ...task,
          id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          completed: false,
        };
        set((s) => ({ tasks: [created, ...s.tasks] }));
        return created;
      },

      toggleTask: (id) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  completed: !t.completed,
                  completedAt: !t.completed ? new Date().toISOString() : undefined,
                }
              : t
          ),
        })),

      deleteTask: (id) =>
        set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

      toggleChapter: (subjectId, chapterId) =>
        set((s) => ({
          subjects: s.subjects.map((sub) =>
            sub.id !== subjectId
              ? sub
              : {
                  ...sub,
                  chapters: sub.chapters.map((ch) =>
                    ch.id === chapterId ? { ...ch, completed: !ch.completed } : ch
                  ),
                }
          ),
        })),

      addChapterToSubject: (subjectId, title) => {
        const newCh = {
          id:
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
              ? crypto.randomUUID()
              : `ch-${Date.now()}`,
          title: title.trim(),
          completed: false,
        };
        set((s) => ({
          subjects: s.subjects.map((sub) =>
            sub.id !== subjectId
              ? sub
              : {
                  ...sub,
                  chapters: [...sub.chapters, newCh],
                }
          ),
        }));
        return newCh;
      },

      addSubject: (name, examTitle, examDate, chapters) => {
        const genUuid = () =>
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const created: SyllabusSubject = {
          id: genUuid(),
          name,
          color: '#0B6B53',
          examTitle,
          examDate,
          chapters: chapters.map((title) => ({
            id: genUuid(),
            title,
            completed: false,
          })),
        };
        set((s) => ({
          subjects: [...s.subjects, created],
        }));
        return created;
      },

      addMaterial: (material) =>
        set((s) => ({ materials: [material, ...s.materials] })),

      updateNoteMaterial: (id, title, noteContent) =>
        set((s) => ({
          materials: s.materials.map((m) =>
            m.id === id
              ? { ...m, title, noteContent, fileSize: new Blob([noteContent]).size }
              : m
          ),
        })),

      deleteMaterial: (id) =>
        set((s) => ({ materials: s.materials.filter((m) => m.id !== id) })),

      touchMaterialOpened: (id) =>
        set((s) => ({
          materials: s.materials.map((m) =>
            m.id === id ? { ...m, lastOpenedAt: new Date().toISOString() } : m
          ),
        })),

      setPrayerStatus: (prayer, status) =>
        set((s) => ({
          prayerStatuses: { ...s.prayerStatuses, [prayer]: status },
        })),

      updateQuran: (surah, ayahFrom, ayahTo, pagesRead) =>
        set((s) => ({
          quran: { ...s.quran, surah, ayahFrom, ayahTo, pagesRead },
        })),

      incrementAdhkar: (id, maxTarget) =>
        set((s) => {
          const cur = s.adhkarCounts[id] ?? 0;
          if (cur >= maxTarget) return s;
          return {
            adhkarCounts: { ...s.adhkarCounts, [id]: cur + 1 },
            totalDhikrCountToday: s.totalDhikrCountToday + 1,
          };
        }),

      selectFocusTask: (selectedTaskId) =>
        set((s) => ({ focus: { ...s.focus, selectedTaskId } })),

      setTimerPreset: (seconds) =>
        set((s) => ({
          focus: {
            ...s.focus,
            presetSeconds: seconds,
            remainingSeconds: seconds,
            targetEndTime: null,
            isRunning: false,
          },
        })),

      startTimer: () =>
        set((s) => {
          const rem =
            s.focus.remainingSeconds > 0 ? s.focus.remainingSeconds : s.focus.presetSeconds;
          return {
            focus: {
              ...s.focus,
              remainingSeconds: rem,
              targetEndTime: Date.now() + rem * 1000,
              isRunning: true,
            },
          };
        }),

      pauseTimer: () =>
        set((s) => ({
          focus: { ...s.focus, targetEndTime: null, isRunning: false },
        })),

      resetTimer: () =>
        set((s) => ({
          focus: {
            ...s.focus,
            remainingSeconds: s.focus.presetSeconds,
            targetEndTime: null,
            isRunning: false,
          },
        })),

      tickTimer: () => {
        const s = get();
        if (!s.focus.isRunning || !s.focus.targetEndTime) return false;
        const nextRem = Math.max(0, Math.ceil((s.focus.targetEndTime - Date.now()) / 1000));
        const deltaStudied = Math.max(0, s.focus.remainingSeconds - nextRem);

        if (nextRem <= 0) {
          set({
            focus: {
              ...s.focus,
              remainingSeconds: 0,
              targetEndTime: null,
              isRunning: false,
              todayFocusSeconds: s.focus.todayFocusSeconds + deltaStudied,
              sessionsCompletedToday: s.focus.sessionsCompletedToday + 1,
            },
          });
          return true;
        }

        if (deltaStudied > 0) {
          set({
            focus: {
              ...s.focus,
              remainingSeconds: nextRem,
              todayFocusSeconds: s.focus.todayFocusSeconds + deltaStudied,
            },
          });
        }
        return false;
      },

      toggleStrictMode: () =>
        set((s) => ({ focus: { ...s.focus, strictMode: !s.focus.strictMode } })),

      saveMuhasabah: (studyRating, ibadahRating, reflectionNote, tomorrowPriority, addToFajr) =>
        set((s) => {
          let nextTasks = s.tasks;
          if (addToFajr && tomorrowPriority.trim()) {
            const exists = s.tasks.some((t) => t.title === tomorrowPriority.trim());
            if (!exists) {
              nextTasks = [
                {
                  id: `t-${Date.now()}`,
                  title: tomorrowPriority.trim(),
                  subject: 'Priority',
                  color: '#C48A28',
                  block: 'fajr_dhuhr',
                  durationMinutes: 45,
                  priority: 'high',
                  completed: false,
                },
                ...s.tasks,
              ];
            }
          }
          return {
            tasks: nextTasks,
            muhasabah: {
              studyRating,
              ibadahRating,
              reflectionNote,
              tomorrowPriority,
              savedToday: true,
            },
          };
        }),

      popNextDhikr: (preferredCategory) => {
        const s = get();
        const combinedBank = [...s.customDhikrs, ...DHIKR_DUA_BANK];
        let queue = s.dhikrQueue.filter((id) => combinedBank.some((d) => d.id === id));
        if (queue.length === 0) {
          queue = buildNonRepeatingQueue(
            combinedBank.map((d) => d.id),
            s.lastShownDhikrId ?? undefined
          );
        }

        let pickIdx = 0;
        if (preferredCategory) {
          const matchIdx = queue.findIndex((id) => {
            const found = combinedBank.find((item) => item.id === id);
            return found?.category === preferredCategory && id !== s.lastShownDhikrId;
          });
          if (matchIdx !== -1) pickIdx = matchIdx;
        }

        if (queue[pickIdx] === s.lastShownDhikrId && queue.length > 1) {
          pickIdx = (pickIdx + 1) % queue.length;
        }

        const chosenId = queue.splice(pickIdx, 1)[0];
        const chosen = combinedBank.find((d) => d.id === chosenId) ?? combinedBank[0];

        set({
          dhikrQueue: queue,
          lastShownDhikrId: chosen.id,
        });

        return chosen;
      },

      recordDhikrTap: () =>
        set((s) => ({
          totalDhikrCountToday: s.totalDhikrCountToday + 1,
        })),

      awardXp: (amount) => {
        const prevXp = get().barakahXp;
        const nextXp = Math.max(0, prevXp + amount);
        set({ barakahXp: nextXp });
        return { prevXp, nextXp };
      },

      claimDailyQuest: (questId, rewardXp) => {
        const s = get();
        if (s.claimedQuestIdsToday.includes(questId)) return false;
        set({
          claimedQuestIdsToday: [...s.claimedQuestIdsToday, questId],
          barakahXp: s.barakahXp + rewardXp,
        });
        return true;
      },

      buyStreakFreeze: (cost, maxCount) => {
        const s = get();
        if (s.streakFreezes >= maxCount) {
          return { ok: false, error: `একসাথে সর্বোচ্চ ${maxCount}টি স্ট্রিক শিল্ড রাখা যায়।` };
        }
        if (s.barakahXp < cost) {
          return { ok: false, error: `কমপক্ষে ${cost} XP প্রয়োজন (আপনার আছে ${s.barakahXp} XP)।` };
        }
        set({
          barakahXp: s.barakahXp - cost,
          streakFreezes: s.streakFreezes + 1,
        });
        return { ok: true };
      },

      unlockScenery: (sceneryId, cost) => {
        const s = get();
        if (s.unlockedSceneries.includes(sceneryId)) {
          set({ activeScenery: sceneryId });
          return { ok: true };
        }
        if (s.barakahXp < cost) {
          return { ok: false, error: `এই দৃশ্যপট আনলক করতে ${cost} XP প্রয়োজন।` };
        }
        set({
          barakahXp: s.barakahXp - cost,
          unlockedSceneries: [...s.unlockedSceneries, sceneryId],
          activeScenery: sceneryId,
        });
        return { ok: true };
      },

      setActiveScenery: (sceneryId) =>
        set((s) => {
          if (!s.unlockedSceneries.includes(sceneryId)) return s;
          return { activeScenery: sceneryId };
        }),

      toggleLeaderboardVisibility: () => {
        const next = !get().leaderboardVisible;
        set({ leaderboardVisible: next });
        return next;
      },

      markWaqfMilestoneClaimed: () => set({ waqfMilestoneClaimed: true }),

      hydrateRewardsFromServer: (rewards) =>
        set((s) => {
          const mergedSceneries = Array.from(
            new Set(['default', ...s.unlockedSceneries, ...(rewards.unlockedSceneries ?? [])])
          );
          const candidateActive = rewards.activeScenery ?? s.activeScenery;
          return {
            barakahXp:
              rewards.barakahXp !== undefined
                ? Math.max(s.barakahXp, rewards.barakahXp)
                : s.barakahXp,
            streakFreezes:
              rewards.streakFreezes !== undefined ? rewards.streakFreezes : s.streakFreezes,
            unlockedSceneries: mergedSceneries,
            activeScenery: mergedSceneries.includes(candidateActive)
              ? candidateActive
              : s.activeScenery,
            leaderboardVisible:
              rewards.leaderboardVisible !== undefined
                ? rewards.leaderboardVisible
                : s.leaderboardVisible,
          };
        }),

      submitPaymentRequest: (req) =>
        set((s) => ({
          paymentRequests: [
            {
              ...req,
              id: `pay-${Date.now()}`,
              userId: s.profile.id,
              userName: s.profile.fullName,
              userEmail: s.profile.email,
              status: 'pending',
              createdAt: new Date().toISOString(),
            },
            ...s.paymentRequests,
          ],
        })),

      reviewPaymentRequest: (reqId, decision) =>
        set((s) => {
          const target = s.paymentRequests.find((r) => r.id === reqId);
          const nextRequests = s.paymentRequests.map((r) =>
            r.id === reqId ? { ...r, status: decision } : r
          );
          if (!target || decision !== 'approved' || target.waqfReason?.startsWith('[WAQF_GIFT]')) {
            return { paymentRequests: nextRequests };
          }
          const nextUsers = s.managedUsers.map((u) =>
            u.id === target.userId ? { ...u, planTier: target.planRequested } : u
          );
          const isCurrentUser = target.userId === s.profile.id;
          return {
            paymentRequests: nextRequests,
            managedUsers: nextUsers,
            isPro: isCurrentUser ? true : s.isPro,
            profile: isCurrentUser
              ? { ...s.profile, planTier: target.planRequested }
              : s.profile,
          };
        }),

      adminUpdateUserPlan: (userId, planTier) =>
        set((s) => ({
          managedUsers: s.managedUsers.map((u) =>
            u.id === userId ? { ...u, planTier } : u
          ),
          isPro: userId === s.profile.id ? planTier !== 'free' : s.isPro,
          profile: userId === s.profile.id ? { ...s.profile, planTier } : s.profile,
        })),

      adminUpdateAnnouncement: (announcement) => set({ announcement }),

      adminAddDhikr: (item) =>
        set((s) => {
          const newItem: DhikrItem = { ...item, id: `custom-dhikr-${Date.now()}` };
          return {
            customDhikrs: [newItem, ...s.customDhikrs],
            dhikrQueue: [newItem.id, ...s.dhikrQueue],
          };
        }),

      adminDeleteDhikr: (id) =>
        set((s) => ({
          customDhikrs: s.customDhikrs.filter((d) => d.id !== id),
          dhikrQueue: s.dhikrQueue.filter((qId) => qId !== id),
        })),

      hydrateGlobalCloud: (announcement, dhikrs) =>
        set((s) => ({
          announcement: announcement ?? s.announcement,
          customDhikrs: dhikrs.length > 0 ? dhikrs : s.customDhikrs,
        })),

      setPaymentRequestsFromCloud: (requests) => set({ paymentRequests: requests }),

      hydrateUserCloudData: (payload) =>
        set((s) => {
          const nextPrayers = payload.todayPrayers
            ? { ...createFreshPrayerStatuses(s.excusedMode), ...payload.todayPrayers }
            : s.prayerStatuses;
          const nextHistory = payload.history ?? s.pastDaysHistory;
          return {
            tasks: payload.tasks ?? s.tasks,
            subjects: payload.subjects ?? s.subjects,
            prayerStatuses: nextPrayers,
            pastDaysHistory: nextHistory,
            baseStreakDays: computeConsecutiveStreak(nextHistory),
            paymentRequests: payload.paymentRequests ?? s.paymentRequests,
            focus: {
              ...s.focus,
              todayFocusSeconds:
                payload.todayFocusMinutes !== undefined
                  ? Math.max(s.focus.todayFocusSeconds, payload.todayFocusMinutes * 60)
                  : s.focus.todayFocusSeconds,
              sessionsCompletedToday:
                payload.todaySessionsCount !== undefined
                  ? Math.max(s.focus.sessionsCompletedToday, payload.todaySessionsCount)
                  : s.focus.sessionsCompletedToday,
            },
          };
        }),
    }),
    {
      name: 'dawam-saas-prod-v4',
      partialize: (state) => ({
        ...state,
        focus: {
          ...state.focus,
          isRunning: false,
          targetEndTime: null,
        },
      }),
    }
  )
);
