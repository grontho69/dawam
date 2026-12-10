import React from 'react';
import { BellRing, Check, Clock, MapPin, Sunrise, Sunset } from 'lucide-react';
import {
  ComputedPrayerSchedule,
  formatCountdownHMS,
  PrayerId,
} from '../services/prayerEngine';
import { getSceneryImagePath } from '../services/gamification';
import { PrayerStatus } from '../store/useDawamStore';

interface Props {
  schedule: ComputedPrayerSchedule;
  prayerStatuses: Record<PrayerId, PrayerStatus>;
  wrapUpMinutes: number;
  city: string;
  madhab: string;
  sceneryId?: string;
  onSelectPrayer: (prayer: PrayerId) => void;
  onOpenSettings: () => void;
}

export const SalahHeroBanner: React.FC<Props> = ({
  schedule,
  prayerStatuses,
  wrapUpMinutes,
  city,
  madhab,
  sceneryId,
  onSelectPrayer,
  onOpenSettings,
}) => {
  const heroSrc = getSceneryImagePath(sceneryId);
  const ringRadius = 46;
  const circumference = 2 * Math.PI * ringRadius;
  const remainingRatio = Math.max(0, 1 - schedule.blockProgress);
  const dashOffset = circumference * (1 - remainingRatio);
  const isWrapUpNear = schedule.secondsUntilNextPrayer <= wrapUpMinutes * 60;

  return (
    <div className="rounded-3xl overflow-hidden app-card">
      {/* Full-Bleed Studio Islamic Scenery Hero Header (Muslims Day Inspired) */}
      <div className="relative text-white overflow-hidden">
        <img
          key={heroSrc}
          src={heroSrc}
          alt="Islamic Mosque Scenery"
          className="absolute inset-0 w-full h-full object-cover object-bottom transition-opacity duration-500"
        />
        {/* Crisp atmospheric emerald scrim so text is 100% readable */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(125deg, rgba(6, 56, 43, 0.86) 0%, rgba(9, 72, 56, 0.62) 55%, rgba(12, 46, 38, 0.72) 100%)',
          }}
        />

        <div className="relative z-10 p-5 sm:p-6">
          {/* Top Bar: Location & Hijri Date */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <button
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm font-medium transition cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {city} • {madhab}
              </span>
            </button>
            <div className="text-right text-emerald-100/90 font-medium">
              <span>{schedule.hijriDateString}</span>
              <span className="mx-1.5 opacity-50">•</span>
              <span>{schedule.gregorianDateString}</span>
            </div>
          </div>

          {/* Center Row: Current Waqt Info + Live Circular Countdown Ring */}
          <div className="mt-5 flex items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-400/20 text-amber-200 border border-amber-300/30 font-bn">
                চলমান ওয়াক্ত
              </span>
              <div className="flex items-baseline gap-2.5">
                <h1 className="font-bn text-3xl sm:text-4xl font-bold tracking-tight leading-none">
                  {schedule.currentPrayer.nameBn}
                </h1>
                <span className="text-sm sm:text-base font-semibold text-emerald-200">
                  ({schedule.currentPrayer.nameEn})
                </span>
              </div>
              <p className="font-bn text-xs sm:text-sm text-emerald-100/90">
                পরবর্তী ওয়াক্ত:{' '}
                <strong className="text-amber-300">
                  {schedule.nextPrayer.nameBn} ({schedule.nextPrayer.formattedTime})
                </strong>
              </p>

              {isWrapUpNear && (
                <div className="inline-flex items-center gap-1.5 mt-1 px-2.5 py-1 rounded-lg bg-amber-500/25 border border-amber-300/40 text-amber-100 text-[11px] font-bn font-semibold">
                  <BellRing className="w-3.5 h-3.5 text-amber-300" />
                  <span>পড়া গুছিয়ে নিন — {schedule.nextPrayer.nameBn} ওয়াক্ত প্রায় শুরু!</span>
                </div>
              )}
            </div>

            {/* Live Circular Remaining Time Ring */}
            <div className="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 112 112">
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="rgba(0,0,0,0.22)"
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth="6"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  stroke="#F4C466"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                <span className="font-bn text-[10px] text-emerald-100/80">সময় বাকি</span>
                <span className="font-mono-num text-sm sm:text-base font-bold tracking-tight text-white mt-0.5">
                  {formatCountdownHMS(schedule.secondsUntilNextPrayer)}
                </span>
              </div>
            </div>
          </div>

          {/* Sunrise / Ishraq / Sunset Strip inside Hero */}
          <div className="mt-5 pt-3 border-t border-white/15 grid grid-cols-3 gap-2 text-[11px] sm:text-xs">
            <div className="flex items-center gap-1.5 text-emerald-100/90">
              <Sunrise className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="font-bn">সূর্যোদয়:</span>
              <span className="font-mono-num font-semibold text-white">
                {schedule.sunriseFormatted}
              </span>
            </div>
            <div className="flex items-center justify-center gap-1.5 text-emerald-100/90">
              <span className="font-bn">ইশরাক:</span>
              <span className="font-mono-num font-semibold text-white">
                {schedule.ishraqFormatted}
              </span>
            </div>
            <div className="flex items-center justify-end gap-1.5 text-emerald-100/90">
              <Sunset className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="font-bn">সূর্যাস্ত:</span>
              <span className="font-mono-num font-semibold text-white">
                {schedule.sunsetFormatted}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Crisp 5-Waqt Horizontal Prayer Schedule Bar attached cleanly below the hero */}
      <div className="grid grid-cols-5 divide-x divide-[var(--border-card)] bg-[var(--bg-card)]">
        {schedule.prayers.map((p) => {
          const st = prayerStatuses[p.id];
          const isDone = st === 'jamaat' || st === 'alone' || st === 'excused';
          const isQaza = st === 'qaza';
          const isCurrent = schedule.currentPrayer.id === p.id;
          return (
            <button
              key={p.id}
              onClick={() => onSelectPrayer(p.id)}
              className={`py-3 px-1 text-center transition cursor-pointer relative hover:bg-[var(--bg-subtle)] ${
                isCurrent ? 'bg-[var(--brand-emerald-soft)]' : ''
              }`}
            >
              {isCurrent && (
                <span className="absolute top-0 left-2 right-2 h-0.5 rounded-full bg-[var(--brand-emerald)]" />
              )}
              <div className="flex items-center justify-center gap-1">
                <span
                  className={`font-bn text-xs font-bold ${
                    isCurrent ? 'text-[var(--brand-emerald)]' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {p.nameBn}
                </span>
                {isDone && <Check className="w-3 h-3 text-[var(--brand-emerald)] stroke-[3]" />}
                {isQaza && <Clock className="w-3 h-3 text-[var(--brand-gold)]" />}
              </div>
              <p className="font-mono-num text-[10px] sm:text-[11px] text-[var(--text-muted)] mt-0.5">
                {p.formattedTime}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
