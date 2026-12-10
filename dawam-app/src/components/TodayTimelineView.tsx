import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Gift,
  GraduationCap,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Timer,
  Trash2,
} from 'lucide-react';
import { DhikrItem } from '../data/dhikrBank';
import {
  computeDailyQuests,
  getRankForXp,
  XP_REWARDS,
} from '../services/gamification';
import {
  ComputedPrayerSchedule,
  SALAH_BLOCKS_META,
  SalahBlockId,
} from '../services/prayerEngine';
import { StudyTask, useDawamStore } from '../store/useDawamStore';
import { deleteTaskFromCloud, syncTaskToCloud } from '../services/cloudService';
import { SalahHeroBanner } from './SalahHeroBanner';

interface Props {
  schedule: ComputedPrayerSchedule;
  featuredDua: DhikrItem;
  onShuffleFeaturedDua: () => void;
  onOpenAddTask: (defaultBlock?: SalahBlockId) => void;
  onStartFocusTask: (taskId: string) => void;
  onTriggerRandomDua: () => void;
  onOpenSettings: () => void;
  onEarnXp: (amount: number, labelBn: string) => void;
  onClaimQuest: (questId: string, rewardXp: number, titleBn: string) => void;
}

export const TodayTimelineView: React.FC<Props> = ({
  schedule,
  featuredDua,
  onShuffleFeaturedDua,
  onOpenAddTask,
  onStartFocusTask,
  onTriggerRandomDua,
  onOpenSettings,
  onEarnXp,
  onClaimQuest,
}) => {
  const {
    profile,
    tasks,
    prayerStatuses,
    wrapUpMinutes,
    city,
    madhab,
    dailyGoalMinutes,
    focus,
    quran,
    subjects,
    materials,
    barakahXp,
    activeScenery,
    streakFreezes,
    totalDhikrCountToday,
    claimedQuestIdsToday,
    toggleTask,
    deleteTask,
    setActiveTab,
  } = useDawamStore();

  const handleToggleTask = (task: StudyTask) => {
    const becomingComplete = !task.completed;
    toggleTask(task.id);
    if (becomingComplete) {
      onEarnXp(XP_REWARDS.taskComplete, 'টাস্ক সম্পন্ন!');
    }
    if (profile.isAuthenticated) {
      const updated = {
        ...task,
        completed: becomingComplete,
        completedAt: becomingComplete ? new Date().toISOString() : undefined,
      };
      void syncTaskToCloud(profile.id, updated);
    }
  };

  const handleDeleteTask = (taskId: string) => {
    deleteTask(taskId);
    if (profile.isAuthenticated) {
      void deleteTaskFromCloud(profile.id, taskId);
    }
  };

  // Nearest Exam Countdown & Last Studied Material (Daily Retention Hook)
  const nearestExam = [...subjects].sort((a, b) => a.examDate.localeCompare(b.examDate))[0];
  const nearestExamDays = nearestExam
    ? Math.max(
        0,
        Math.ceil(
          (new Date(nearestExam.examDate + 'T00:00:00').getTime() - new Date().setHours(0, 0, 0, 0)) /
            86400000
        )
      )
    : null;
  const lastMaterial = materials[0] ?? null;

  const [selectedBlockFilter, setSelectedBlockFilter] = useState<'all' | SalahBlockId>('all');

  // 100% Live Dynamic Progress Calculations
  const completedTasks = tasks.filter((t) => t.completed).length;
  const taskPct = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const loggedPrayers = Object.values(prayerStatuses).filter(
    (s) => s === 'jamaat' || s === 'alone' || s === 'excused'
  ).length;
  const salahPct = Math.round((loggedPrayers / 5) * 100);

  const todayFocusMins = Math.floor(focus.todayFocusSeconds / 60);
  const studyGoalPct = Math.min(
    100,
    Math.round((todayFocusMins / Math.max(1, dailyGoalMinutes)) * 100)
  );

  const rankInfo = getRankForXp(barakahXp);
  const dailyQuests = computeDailyQuests({
    todayFocusMinutes: todayFocusMins,
    loggedPrayersCount: loggedPrayers,
    completedTasksCount: completedTasks,
    totalDhikrCountToday,
  });

  const visibleBlocks =
    selectedBlockFilter === 'all'
      ? SALAH_BLOCKS_META
      : SALAH_BLOCKS_META.filter((b) => b.id === selectedBlockFilter);

  return (
    <div className="space-y-5 pb-24">
      {/* 1. Muslims Day–Inspired Scenic Hero Banner + 5-Waqt Schedule Bar */}
      <SalahHeroBanner
        schedule={schedule}
        prayerStatuses={prayerStatuses}
        wrapUpMinutes={wrapUpMinutes}
        city={city}
        madhab={madhab}
        sceneryId={activeScenery}
        onSelectPrayer={() => setActiveTab('ibadah')}
        onOpenSettings={onOpenSettings}
      />

      {/* 2. Iconic 4-Tile Native Quick Action Grid */}
      <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
        <button
          onClick={() => setActiveTab('focus')}
          className="app-card app-card-lift active:scale-[0.97] rounded-2xl p-3 flex flex-col items-center text-center cursor-pointer"
        >
          <div className="w-10 h-10 rounded-2xl bg-[#E8F4F0] dark:bg-emerald-950/60 text-[var(--brand-emerald)] flex items-center justify-center mb-2">
            <Timer className="w-5 h-5" />
          </div>
          <span className="font-bn text-xs font-bold text-[var(--text-primary)] leading-tight">
            ফোকাস
          </span>
          <span className="font-mono-num text-[10px] text-[var(--text-muted)] mt-0.5">
            {todayFocusMins}m আজ
          </span>
        </button>

        <button
          onClick={onTriggerRandomDua}
          className="app-card app-card-lift active:scale-[0.97] rounded-2xl p-3 flex flex-col items-center text-center cursor-pointer"
        >
          <div className="w-10 h-10 rounded-2xl bg-[#FDF5E6] dark:bg-amber-950/50 text-[var(--brand-gold)] flex items-center justify-center mb-2">
            <Sparkles className="w-5 h-5" />
          </div>
          <span className="font-bn text-xs font-bold text-[var(--text-primary)] leading-tight">
            দোয়া ও জিকির
          </span>
          <span className="font-bn text-[10px] text-[var(--text-muted)] mt-0.5">তাসবিহ পপআপ</span>
        </button>

        <button
          onClick={() => setActiveTab('ibadah')}
          className="app-card app-card-lift active:scale-[0.97] rounded-2xl p-3 flex flex-col items-center text-center cursor-pointer"
        >
          <div className="w-10 h-10 rounded-2xl bg-[#EEF2FF] dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-2">
            <BookOpen className="w-5 h-5" />
          </div>
          <span className="font-bn text-xs font-bold text-[var(--text-primary)] leading-tight">
            কুরআন
          </span>
          <span className="font-mono-num text-[10px] text-[var(--text-muted)] mt-0.5">
            {quran.pagesRead}/{quran.goalPages} পৃষ্ঠা
          </span>
        </button>

        <button
          onClick={() => setActiveTab('planner')}
          className="app-card app-card-lift active:scale-[0.97] rounded-2xl p-3 flex flex-col items-center text-center cursor-pointer"
        >
          <div className="w-10 h-10 rounded-2xl bg-[#FDF2F8] dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-2">
            <GraduationCap className="w-5 h-5" />
          </div>
          <span className="font-bn text-xs font-bold text-[var(--text-primary)] leading-tight">
            সিলেবাস
          </span>
          <span className="font-mono-num text-[10px] text-[var(--text-muted)] mt-0.5">
            {subjects.length} বিষয়
          </span>
        </button>
      </div>

      {/* 2.2 Gamified Barakah Level & Daily Missions (Quests) */}
      <div className="app-card rounded-2xl p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-xl text-white flex items-center justify-center font-mono-num text-sm font-extrabold shadow-sm shrink-0"
              style={{ backgroundColor: rankInfo.rank.badgeColor }}
            >
              L{rankInfo.rank.level}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bn text-sm font-bold text-[var(--text-primary)]">
                  {rankInfo.rank.titleBn}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  ({rankInfo.rank.titleEn})
                </span>
              </div>
              <p className="font-bn text-[11px] text-[var(--text-muted)]">
                পরবর্তী লেভেলের জন্য আর <strong className="font-mono-num text-[var(--brand-emerald)]">{rankInfo.xpNeededForNext} XP</strong> বাকি
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveTab('progress')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] font-mono-num text-xs font-bold cursor-pointer hover:opacity-90 transition"
          >
            <Award className="w-3.5 h-3.5" />
            <span>{barakahXp} XP{streakFreezes > 0 ? ` • 🛡️${streakFreezes}` : ''}</span>
          </button>
        </div>

        {/* Animated Shimmering XP Bar */}
        <div className="w-full h-2.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full animate-shimmer transition-all duration-700 ease-out"
            style={{
              width: `${Math.max(4, rankInfo.progressPct)}%`,
              background: 'linear-gradient(90deg, var(--brand-emerald), var(--brand-gold))',
            }}
          />
        </div>

        {/* 3 Daily Quests with Claim Reward Button */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          {dailyQuests.map((q) => {
            const claimed = claimedQuestIdsToday.includes(q.id);
            const pct = Math.min(100, Math.round((q.current / q.target) * 100));
            return (
              <div
                key={q.id}
                className={`p-3 rounded-xl border transition ${
                  claimed
                    ? 'bg-[var(--brand-emerald-soft)] border-[var(--brand-emerald)]/30'
                    : q.completed
                    ? 'bg-[var(--brand-gold-soft)] border-[var(--brand-gold)]/45'
                    : 'app-subtle'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-bn text-xs font-bold text-[var(--text-primary)] truncate">
                    {q.titleBn}
                  </span>
                  <span className="font-mono-num text-[10px] font-bold text-[var(--brand-gold)] shrink-0">
                    +{q.rewardXp} XP
                  </span>
                </div>
                <p className="font-bn text-[10px] text-[var(--text-muted)] mt-0.5 leading-snug">
                  {q.subtitleBn}
                </p>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--brand-emerald)] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {claimed ? (
                    <span className="font-bn text-[10px] font-bold text-[var(--brand-emerald)] shrink-0">
                      সংগৃহীত ✓
                    </span>
                  ) : q.completed ? (
                    <button
                      onClick={() => onClaimQuest(q.id, q.rewardXp, q.titleBn)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--brand-gold)] text-white font-bn text-[10px] font-bold animate-claim-glow active:scale-95 transition cursor-pointer shrink-0"
                    >
                      <Gift className="w-3 h-3" />
                      <span>রিওয়ার্ড নিন</span>
                    </button>
                  ) : (
                    <span className="font-mono-num text-[10px] text-[var(--text-muted)] shrink-0">
                      {q.current}/{q.target}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2.5 Study-First Daily Retention Bar: Nearest Exam + Resume Last Material */}
      {(nearestExam || lastMaterial) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {nearestExam && (
            <button
              onClick={() => setActiveTab('planner')}
              className="app-card rounded-2xl p-3.5 flex items-center justify-between gap-3 text-left hover:border-[var(--brand-emerald)] transition cursor-pointer"
            >
              <div className="min-w-0">
                <p className="font-bn text-[11px] font-bold text-[var(--brand-gold)]">
                  পরবর্তী পরীক্ষা
                </p>
                <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate mt-0.5">
                  {nearestExam.examTitle}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] truncate">{nearestExam.name}</p>
              </div>
              <span className="px-3 py-1.5 rounded-xl font-mono-num text-xs font-bold bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] shrink-0">
                {nearestExamDays} দিন বাকি
              </span>
            </button>
          )}

          {lastMaterial && (
            <button
              onClick={() => setActiveTab('planner')}
              className="app-card rounded-2xl p-3.5 flex items-center justify-between gap-3 text-left hover:border-[var(--brand-emerald)] transition cursor-pointer"
            >
              <div className="min-w-0">
                <p className="font-bn text-[11px] font-bold text-[var(--brand-emerald)]">
                  পড়া চালিয়ে যান
                </p>
                <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate mt-0.5">
                  {lastMaterial.title}
                </p>
                <p className="font-bn text-[11px] text-[var(--text-muted)]">
                  স্টাডি হাবে ওপেন করে ফোকাস শুরু করুন
                </p>
              </div>
              <span className="px-3 py-1.5 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] shrink-0">
                পড়ুন →
              </span>
            </button>
          )}
        </div>
      )}

      {/* 3. Live Dynamic Progress Card (Today's Salah + Study + Tasks) */}
      <div className="app-card rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bn text-sm font-bold text-[var(--text-primary)]">
            আজকের লাইভ প্রগ্রেস
          </h2>
          <button
            onClick={() => setActiveTab('progress')}
            className="font-bn text-xs font-semibold text-[var(--brand-emerald)] hover:underline cursor-pointer"
          >
            বিস্তারিত দেখুন →
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="app-subtle rounded-xl p-2.5">
            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] font-bn">
              <span>নামাজ</span>
              <span className="font-mono-num font-bold text-[var(--brand-emerald)]">
                {salahPct}%
              </span>
            </div>
            <p className="font-mono-num text-base font-bold text-[var(--text-primary)] mt-0.5">
              {loggedPrayers}/5 ওয়াক্ত
            </p>
            <div className="w-full h-1.5 rounded-full bg-black/10 dark:bg-white/10 mt-2 overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--brand-emerald)] transition-all duration-500"
                style={{ width: `${salahPct}%` }}
              />
            </div>
          </div>

          <div className="app-subtle rounded-xl p-2.5">
            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] font-bn">
              <span>পড়াশোনা</span>
              <span className="font-mono-num font-bold text-[var(--brand-gold)]">
                {studyGoalPct}%
              </span>
            </div>
            <p className="font-mono-num text-base font-bold text-[var(--text-primary)] mt-0.5">
              {todayFocusMins}m
            </p>
            <div className="w-full h-1.5 rounded-full bg-black/10 dark:bg-white/10 mt-2 overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--brand-gold)] transition-all duration-500"
                style={{ width: `${studyGoalPct}%` }}
              />
            </div>
          </div>

          <div className="app-subtle rounded-xl p-2.5">
            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] font-bn">
              <span>টাস্ক</span>
              <span className="font-mono-num font-bold text-[var(--brand-emerald)]">
                {taskPct}%
              </span>
            </div>
            <p className="font-mono-num text-base font-bold text-[var(--text-primary)] mt-0.5">
              {completedTasks}/{tasks.length}
            </p>
            <div className="w-full h-1.5 rounded-full bg-black/10 dark:bg-white/10 mt-2 overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--brand-emerald)] transition-all duration-500"
                style={{ width: `${taskPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 4. Muslims Day–Style Daily Random Dua Card (Arabic + বাংলা উচ্চারণ + অর্থ) */}
      <div className="app-card rounded-2xl overflow-hidden">
        <div className="px-4 py-2.5 bg-[var(--brand-emerald-soft)] border-b border-[var(--border-card)] flex items-center justify-between">
          <span className="font-bn text-xs font-bold text-[var(--brand-emerald)] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{featuredDua.titleBn}</span>
          </span>
          <button
            onClick={onShuffleFeaturedDua}
            className="inline-flex items-center gap-1 text-[11px] font-bn font-semibold text-[var(--brand-emerald)] hover:opacity-80 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>অন্য দোয়া</span>
          </button>
        </div>

        <div className="p-4 space-y-2.5">
          <p
            dir="rtl"
            className="font-arabic text-2xl leading-[1.9] text-right text-[var(--text-primary)]"
          >
            {featuredDua.arabic}
          </p>
          <p className="font-bn text-xs sm:text-sm font-semibold text-[var(--brand-emerald)]">
            উচ্চারণ: {featuredDua.banglaPronunciation}
          </p>
          <p className="font-bn text-xs text-[var(--text-secondary)] leading-relaxed">
            অর্থ: {featuredDua.banglaMeaning}{' '}
            <span className="text-[var(--text-muted)]">({featuredDua.reference})</span>
          </p>
        </div>
      </div>

      {/* 5. Salah-Based Study Routine (Clean Native Tabs + Task List) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-bn text-base sm:text-lg font-bold text-[var(--text-primary)]">
              আজকের পড়াশোনার রুটিন
            </h2>
            <p className="font-bn text-xs text-[var(--text-muted)]">
              নামাজের ওয়াক্ত অনুযায়ী সাজানো স্টাডি ব্লক
            </p>
          </div>
          <button
            onClick={() => onOpenAddTask(schedule.currentBlock)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--brand-emerald)] text-white hover:opacity-95 transition cursor-pointer font-bn"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন টাস্ক</span>
          </button>
        </div>

        {/* Clean Horizontal Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedBlockFilter('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-bn font-semibold shrink-0 transition cursor-pointer ${
              selectedBlockFilter === 'all'
                ? 'bg-[var(--brand-emerald)] text-white'
                : 'app-card text-[var(--text-secondary)]'
            }`}
          >
            সব ব্লক ({tasks.length})
          </button>
          {SALAH_BLOCKS_META.map((b) => {
            const count = tasks.filter((t) => t.block === b.id).length;
            const active = selectedBlockFilter === b.id;
            return (
              <button
                key={b.id}
                onClick={() => setSelectedBlockFilter(b.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bn font-semibold shrink-0 transition cursor-pointer ${
                  active
                    ? 'bg-[var(--brand-emerald)] text-white'
                    : 'app-card text-[var(--text-secondary)]'
                }`}
              >
                {b.labelBn} ({count})
              </button>
            );
          })}
        </div>

        {/* Task Cards Grouped Cleanly */}
        <div className="space-y-3">
          {visibleBlocks.map((block) => {
            const isCurrent = schedule.currentBlock === block.id;
            const blockTasks = tasks.filter((t) => t.block === block.id);
            const doneCount = blockTasks.filter((t) => t.completed).length;

            return (
              <div
                key={block.id}
                className={`app-card rounded-2xl overflow-hidden ${
                  isCurrent ? 'ring-1 ring-[var(--brand-emerald)]/40' : ''
                }`}
              >
                <div className="px-4 py-3 bg-[var(--bg-subtle)] border-b border-[var(--border-card)] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isCurrent ? 'bg-[var(--brand-emerald)]' : 'bg-[var(--text-muted)]/40'
                      }`}
                    />
                    <span className="font-bn text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                      {block.labelBn}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">({block.labelEn})</span>
                    {isCurrent && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bn font-bold bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)]">
                        চলমান
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                      {doneCount}/{blockTasks.length}
                    </span>
                    <button
                      onClick={() => onOpenAddTask(block.id)}
                      className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-[var(--brand-emerald)] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-3 space-y-2">
                  {blockTasks.length === 0 ? (
                    <p className="font-bn text-xs text-[var(--text-muted)] text-center py-2">
                      এই ওয়াক্তে এখনো কোনো পড়াশোনার টাস্ক নেই।
                    </p>
                  ) : (
                    blockTasks.map((task: StudyTask) => (
                      <div
                        key={task.id}
                        className="group flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[var(--bg-subtle)] border border-transparent hover:border-[var(--border-card)] transition"
                      >
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <button
                            onClick={() => handleToggleTask(task)}
                            className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition cursor-pointer ${
                              task.completed
                                ? 'bg-[var(--brand-emerald)] border-[var(--brand-emerald)] text-white'
                                : 'border-[var(--text-muted)] hover:border-[var(--brand-emerald)]'
                            }`}
                          >
                            {task.completed && <Check className="w-3 h-3 stroke-[3]" />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs sm:text-sm font-semibold leading-snug ${
                                task.completed
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <span
                                className="px-2 py-0.5 rounded-md text-[10px] font-bold"
                                style={{ backgroundColor: `${task.color}1E`, color: task.color }}
                              >
                                {task.subject}
                              </span>
                              <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                                {task.durationMinutes} মিনিট
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {!task.completed && (
                            <button
                              onClick={() => onStartFocusTask(task.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] hover:bg-[var(--brand-emerald)] hover:text-white transition cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>Focus</span>
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteTask(task.id)}
                            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 opacity-70 group-hover:opacity-100 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
