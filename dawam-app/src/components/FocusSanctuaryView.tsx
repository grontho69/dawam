import React from 'react';
import { Lock, Pause, Play, RotateCcw, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import { ComputedPrayerSchedule, formatCountdownHMS } from '../services/prayerEngine';
import { checkProFeature, isProPlan } from '../services/entitlements';
import {
  cancelFocusFinishNotification,
  scheduleFocusFinishNotification,
} from '../services/notificationService';
import { useDawamStore } from '../store/useDawamStore';

interface Props {
  schedule: ComputedPrayerSchedule;
  onTriggerBreakDhikr: () => void;
  onRequirePro: (reason: string) => void;
}

function formatMMSS(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const FocusSanctuaryView: React.FC<Props> = ({
  schedule,
  onTriggerBreakDhikr,
  onRequirePro,
}) => {
  const {
    profile,
    tasks,
    focus,
    selectFocusTask,
    setTimerPreset,
    startTimer,
    pauseTimer,
    resetTimer,
    toggleStrictMode,
    wrapUpMinutes,
    notificationsEnabled,
    notifyStudy,
  } = useDawamStore();

  const activeTaskTitle = tasks.find((t) => t.id === focus.selectedTaskId)?.title;

  const handleToggleRun = () => {
    if (focus.isRunning) {
      pauseTimer();
      void cancelFocusFinishNotification();
    } else {
      const rem = focus.remainingSeconds > 0 ? focus.remainingSeconds : focus.presetSeconds;
      startTimer();
      if (notificationsEnabled && notifyStudy) {
        void scheduleFocusFinishNotification(rem, activeTaskTitle);
      }
    }
  };

  const handleReset = () => {
    resetTimer();
    void cancelFocusFinishNotification();
  };

  const handleToggleStrict = () => {
    const gate = checkProFeature(profile.planTier, 'strict_focus_mode');
    if (!gate.allowed) {
      onRequirePro(gate.reasonBn ?? 'Strict Focus Mode requires Dawam Pro.');
      return;
    }
    toggleStrictMode();
  };

  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const elapsedRatio =
    focus.presetSeconds > 0
      ? (focus.presetSeconds - focus.remainingSeconds) / focus.presetSeconds
      : 0;
  const dashOffset = circumference * (1 - elapsedRatio);

  const safeWindowSec = Math.max(0, schedule.secondsUntilNextPrayer - wrapUpMinutes * 60);
  const overlapsPrayer = focus.remainingSeconds > safeWindowSec && safeWindowSec > 0;
  const suggestedSafeMinutes = Math.max(5, Math.floor(safeWindowSec / 60));

  const presets = [
    { label: '২৫ মি.', sec: 25 * 60 },
    { label: '৪৫ মি.', sec: 45 * 60 },
    { label: '৫০ মি.', sec: 50 * 60 },
    { label: '৬০ মি.', sec: 60 * 60 },
  ];

  return (
    <div className="max-w-xl mx-auto space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bn text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            ফোকাস টাইমার (Pomodoro)
          </h1>
          <p className="font-bn text-xs text-[var(--text-muted)]">
            মনোযোগী পড়াশোনা • বিরতিতে বাংলা উচ্চারণসহ জিকির
          </p>
        </div>

        <button
          onClick={handleToggleStrict}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            focus.strictMode
              ? 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] border border-[var(--brand-gold)]/40'
              : 'app-card text-[var(--text-secondary)]'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>{focus.strictMode ? 'Strict On' : 'Strict Mode'}</span>
          {!isProPlan(profile.planTier) && (
            <span className="px-1.5 py-0.5 rounded bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] text-[9px] font-bold">
              PRO
            </span>
          )}
        </button>
      </div>

      {/* Task Selector */}
      <div className="app-card rounded-2xl p-3.5">
        <label className="block font-bn text-xs font-semibold text-[var(--text-muted)] mb-1.5">
          কোন বিষয়টি পড়ছেন?
        </label>
        <select
          value={focus.selectedTaskId ?? ''}
          onChange={(e) => selectFocusTask(e.target.value || null)}
          className="w-full rounded-xl px-3 py-2 text-sm font-semibold app-subtle text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-emerald)]"
        >
          {tasks.map((t) => (
            <option key={t.id} value={t.id} className="bg-[var(--bg-card)] text-[var(--text-primary)]">
              {t.title} ({t.subject})
            </option>
          ))}
          <option value="" className="bg-[var(--bg-card)] text-[var(--text-primary)]">
            সাধারণ পড়াশোনা (General Study)
          </option>
        </select>
      </div>

      {/* Clean Scenic Timer Card */}
      <div className="app-card rounded-3xl overflow-hidden">
        <div className="relative p-6 sm:p-8 flex flex-col items-center">
          {/* Preset Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
            {presets.map((p) => (
              <button
                key={p.label}
                onClick={() => setTimerPreset(p.sec)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bn font-bold transition cursor-pointer ${
                  focus.presetSeconds === p.sec
                    ? 'bg-[var(--brand-emerald)] text-white'
                    : 'app-subtle text-[var(--text-secondary)] hover:border-[var(--brand-emerald)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Crisp SVG Timer Ring */}
          <div className="relative w-60 h-60 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 232 232">
              <circle
                cx="116"
                cy="116"
                r={radius}
                stroke="var(--border-card)"
                strokeWidth="9"
                fill="none"
              />
              <circle
                cx="116"
                cy="116"
                r={radius}
                stroke="var(--brand-emerald)"
                strokeWidth="9"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono-num text-5xl font-bold tracking-tight text-[var(--text-primary)]">
                {formatMMSS(focus.remainingSeconds)}
              </span>
              <span className="font-bn text-xs font-semibold text-[var(--brand-emerald)] mt-1.5">
                {focus.isRunning ? 'মনোযোগ দিয়ে পড়ুন...' : 'শুরু করতে প্রস্তুত'}
              </span>
              <span className="font-mono-num text-[11px] text-[var(--text-muted)] mt-1">
                আজ মোট: {Math.floor(focus.todayFocusSeconds / 60)}m ({focus.sessionsCompletedToday} সেশন)
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3 mt-6">
            <button
              onClick={handleToggleRun}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl text-sm font-bn font-bold bg-[var(--brand-emerald)] text-white shadow-sm hover:opacity-95 active:scale-95 transition cursor-pointer"
            >
              {focus.isRunning ? (
                <>
                  <Pause className="w-4 h-4 fill-current" />
                  <span>বিরতি</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>ফোকাস শুরু করুন</span>
                </>
              )}
            </button>

            <button
              onClick={handleReset}
              title="Reset"
              className="p-3 rounded-2xl app-subtle text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={onTriggerBreakDhikr}
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-bn font-semibold text-[var(--brand-gold)] hover:underline cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>বিরতির র‍্যান্ডম জিকির / দোয়া খুলুন</span>
          </button>
        </div>
      </div>

      {/* Salah Overlap Guard */}
      <div
        className={`rounded-2xl p-4 app-card ${
          overlapsPrayer ? 'border-[var(--brand-gold)] bg-[var(--brand-gold-soft)]' : ''
        }`}
      >
        <div className="flex items-start gap-3">
          {overlapsPrayer ? (
            <ShieldAlert className="w-5 h-5 text-[var(--brand-gold)] shrink-0 mt-0.5" />
          ) : (
            <ShieldCheck className="w-5 h-5 text-[var(--brand-emerald)] shrink-0 mt-0.5" />
          )}
          <div className="flex-1">
            <p className="font-bn text-xs font-bold text-[var(--text-primary)]">
              পরবর্তী ওয়াক্ত: {schedule.nextPrayer.nameBn} — বাকি{' '}
              <span className="font-mono-num text-[var(--brand-emerald)]">
                {formatCountdownHMS(schedule.secondsUntilNextPrayer)}
              </span>
            </p>
            {overlapsPrayer ? (
              <div className="mt-1.5 space-y-2">
                <p className="font-bn text-xs text-[var(--text-secondary)]">
                  এই সেশনটি নামাজের সময়ের সাথে মিলে যাচ্ছে। জামাতের প্রস্তুতির জন্য{' '}
                  <strong>{suggestedSafeMinutes} মিনিটে</strong> সেট করবেন?
                </p>
                <button
                  onClick={() => setTimerPreset(suggestedSafeMinutes * 60)}
                  className="px-3 py-1.5 rounded-xl text-xs font-bn font-bold bg-[var(--brand-gold)] text-white cursor-pointer"
                >
                  {suggestedSafeMinutes} মিনিট সেট করুন
                </button>
              </div>
            ) : (
              <p className="font-bn text-xs text-[var(--text-muted)] mt-0.5">
                নিশ্চিন্তে পড়ুন — {schedule.nextPrayer.nameBn} ওয়াক্তের আগেই এই সেশন শেষ হবে।
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
