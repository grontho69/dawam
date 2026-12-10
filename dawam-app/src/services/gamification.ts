import { PrayerId } from './prayerEngine';
import { PrayerStatus, SyllabusSubject, StudyTask } from '../store/useDawamStore';

export interface ScholarRank {
  level: number;
  titleBn: string;
  titleEn: string;
  minXp: number;
  nextXp: number;
  badgeColor: string;
}

export const SCHOLAR_RANKS: ScholarRank[] = [
  { level: 1, titleBn: 'তালিবুল ইলম', titleEn: 'Seeker', minXp: 0, nextXp: 250, badgeColor: '#0B6B53' },
  { level: 2, titleBn: 'মুতাআল্লিম', titleEn: 'Learner', minXp: 250, nextXp: 650, badgeColor: '#0D8A6B' },
  { level: 3, titleBn: 'মুজতাহিদ', titleEn: 'Dedicated', minXp: 650, nextXp: 1300, badgeColor: '#2563EB' },
  { level: 4, titleBn: 'দাওয়াম পথিক', titleEn: 'Consistent', minXp: 1300, nextXp: 2400, badgeColor: '#7C3AED' },
  { level: 5, titleBn: 'ফজর যোদ্ধা', titleEn: 'Dawn Scholar', minXp: 2400, nextXp: 4000, badgeColor: '#C48A28' },
  { level: 6, titleBn: 'ইহসান সাধক', titleEn: 'Ihsan Achiever', minXp: 4000, nextXp: 6500, badgeColor: '#D97706' },
  { level: 7, titleBn: 'নূরুল ইলম', titleEn: 'Light of Knowledge', minXp: 6500, nextXp: 10000, badgeColor: '#DB2777' },
  { level: 8, titleBn: 'দাওয়াম চ্যাম্পিয়ন', titleEn: 'Dawam Master', minXp: 10000, nextXp: 20000, badgeColor: '#E0A842' },
];

export const XP_REWARDS = {
  taskComplete: 5,
  salahJamaat: 10,
  salahAlone: 6,
  salahQaza: 3,
  focusSession: 12,
  adhkarComplete: 4,
  chapterComplete: 8,
  quranLog: 8,
  muhasabahSave: 10,
} as const;

export const STREAK_FREEZE_COST = 150;
export const MAX_STREAK_FREEZES = 5;
export const WAQF_MILESTONE_XP = 2400;
export const WAQF_MILESTONE_STREAK = 30;

export interface SceneryThemeItem {
  id: 'default' | 'madinah' | 'zayed' | 'aqsa' | 'istanbul' | 'kaaba';
  titleBn: string;
  subtitleBn: string;
  imagePath: string;
  costXp: number;
}

export const SCENERY_CATALOG: SceneryThemeItem[] = [
  {
    id: 'default',
    titleBn: 'এমারেল্ড মসজিদ গোধূলি',
    subtitleBn: 'ডিফল্ট শান্ত দৃশ্যপট',
    imagePath: '/hero-scenery.jpg',
    costXp: 0,
  },
  {
    id: 'madinah',
    titleBn: 'মসজিদে নববী (ফজর)',
    subtitleBn: 'সবুজ গম্বুজ ও ভোরের নূর',
    imagePath: '/scenery-madinah.jpg',
    costXp: 200,
  },
  {
    id: 'zayed',
    titleBn: 'শ্বেত মার্বেল মসজিদ (যোহর)',
    subtitleBn: 'সাদা গম্বুজ ও দুপুরের আলো',
    imagePath: '/scenery-zayed.jpg',
    costXp: 320,
  },
  {
    id: 'aqsa',
    titleBn: 'বায়তুল মুকাদ্দাস (আসর)',
    subtitleBn: 'সোনালী গম্বুজ ও বিকেলের আভা',
    imagePath: '/scenery-aqsa.jpg',
    costXp: 450,
  },
  {
    id: 'istanbul',
    titleBn: 'নীল মসজিদ (মাগরিব)',
    subtitleBn: 'ইস্তাম্বুলের গোধূলি ও অর্ধচন্দ্র',
    imagePath: '/scenery-istanbul.jpg',
    costXp: 620,
  },
  {
    id: 'kaaba',
    titleBn: 'মসজিদুল হারাম (ইশা)',
    subtitleBn: 'মক্কার রাতের আকাশ ও অর্ধচন্দ্র',
    imagePath: '/scenery-kaaba.jpg',
    costXp: 800,
  },
];

export function getSceneryById(id?: string): SceneryThemeItem {
  return SCENERY_CATALOG.find((s) => s.id === id) ?? SCENERY_CATALOG[0];
}

export function getSceneryImagePath(id?: string): string {
  return getSceneryById(id).imagePath;
}

export function getRankForXp(xp: number): {
  rank: ScholarRank;
  progressPct: number;
  xpInLevel: number;
  xpNeededForNext: number;
} {
  let current = SCHOLAR_RANKS[0];
  for (const r of SCHOLAR_RANKS) {
    if (xp >= r.minXp) current = r;
  }
  const span = Math.max(1, current.nextXp - current.minXp);
  const xpInLevel = Math.max(0, xp - current.minXp);
  const progressPct = Math.min(100, Math.round((xpInLevel / span) * 100));
  const xpNeededForNext = Math.max(0, current.nextXp - xp);
  return { rank: current, progressPct, xpInLevel, xpNeededForNext };
}

export interface DailyQuest {
  id: 'quest_focus' | 'quest_salah' | 'quest_task_dhikr';
  titleBn: string;
  subtitleBn: string;
  rewardXp: number;
  current: number;
  target: number;
  completed: boolean;
}

export function computeDailyQuests(input: {
  todayFocusMinutes: number;
  loggedPrayersCount: number;
  completedTasksCount: number;
  totalDhikrCountToday: number;
}): DailyQuest[] {
  const focusCur = Math.min(25, input.todayFocusMinutes);
  const salahCur = Math.min(3, input.loggedPrayersCount);
  const taskOrDhikrDone =
    input.completedTasksCount >= 1 || input.totalDhikrCountToday >= 10;

  return [
    {
      id: 'quest_focus',
      titleBn: 'মনোযোগ মিশন',
      subtitleBn: 'আজ কমপক্ষে ২৫ মিনিট ফোকাস স্টাডি করুন',
      rewardXp: 10,
      current: focusCur,
      target: 25,
      completed: focusCur >= 25,
    },
    {
      id: 'quest_salah',
      titleBn: 'সালাত মিশন',
      subtitleBn: 'আজ কমপক্ষে ৩ ওয়াক্ত নামাজ লগ করুন',
      rewardXp: 12,
      current: salahCur,
      target: 3,
      completed: salahCur >= 3,
    },
    {
      id: 'quest_task_dhikr',
      titleBn: 'বারাকাহ মিশন',
      subtitleBn: '১টি টাস্ক সম্পন্ন করুন অথবা ১০ বার জিকির করুন',
      rewardXp: 8,
      current: taskOrDhikrDone ? 1 : 0,
      target: 1,
      completed: taskOrDhikrDone,
    },
  ];
}

export interface AchievementBadge {
  id: string;
  titleBn: string;
  descBn: string;
  emoji: string;
  unlocked: boolean;
}

export function computeAchievementBadges(input: {
  tasks: StudyTask[];
  subjects: SyllabusSubject[];
  prayerStatuses: Record<PrayerId, PrayerStatus>;
  sessionsCompletedToday: number;
  totalDhikrCountToday: number;
  quranPagesRead: number;
  muhasabahSavedToday: boolean;
  liveStreak: number;
  totalXp: number;
}): AchievementBadge[] {
  const doneTasks = input.tasks.filter((t) => t.completed).length;
  const doneChapters = input.subjects.reduce(
    (acc, s) => acc + s.chapters.filter((c) => c.completed).length,
    0
  );

  return [
    {
      id: 'badge_first_task',
      titleBn: 'প্রথম পদক্ষেপ',
      descBn: '১টি স্টাডি টাস্ক সম্পন্ন করেছেন',
      emoji: '🎯',
      unlocked: doneTasks >= 1 || input.totalXp >= 25,
    },
    {
      id: 'badge_fajr_jamaat',
      titleBn: 'ফজর চ্যাম্পিয়ন',
      descBn: 'ফজর নামাজ জামাতে আদায় করেছেন',
      emoji: '🌅',
      unlocked: input.prayerStatuses.fajr === 'jamaat',
    },
    {
      id: 'badge_deep_focus',
      titleBn: 'গভীর মনোযোগ',
      descBn: '১টি পূর্ণ পমোডোরো সেশন শেষ করেছেন',
      emoji: '⏱️',
      unlocked: input.sessionsCompletedToday >= 1,
    },
    {
      id: 'badge_dhikr_heart',
      titleBn: 'জিকিরকারী',
      descBn: 'আজ ২০+ বার জিকির পাঠ করেছেন',
      emoji: '📿',
      unlocked: input.totalDhikrCountToday >= 20,
    },
    {
      id: 'badge_quran_friend',
      titleBn: 'কুরআনের সাথী',
      descBn: 'আজ কুরআন তিলাওয়াত লগ করেছেন',
      emoji: '📖',
      unlocked: input.quranPagesRead > 0,
    },
    {
      id: 'badge_muhasabah',
      titleBn: 'রাতের মুহাসাবা',
      descBn: 'দিনের আত্মসমালোচনা সেভ করেছেন',
      emoji: '🌙',
      unlocked: input.muhasabahSavedToday,
    },
    {
      id: 'badge_syllabus',
      titleBn: 'সিলেবাস যোদ্ধা',
      descBn: '৩টি বা বেশি অধ্যায় সম্পন্ন করেছেন',
      emoji: '🎓',
      unlocked: doneChapters >= 3,
    },
    {
      id: 'badge_streak_7',
      titleBn: '৭ দিনের দাওয়াম',
      descBn: 'টানা ৭ দিন ধারাবাহিকতা বজায় রেখেছেন',
      emoji: '🔥',
      unlocked: input.liveStreak >= 7,
    },
  ];
}
