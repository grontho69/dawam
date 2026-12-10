import React, { useState } from 'react';
import { BookOpen, Check, HeartHandshake, Sparkles } from 'lucide-react';
import { EVENING_ADHKAR_LIST, MORNING_ADHKAR_LIST } from '../data/dhikrBank';
import { syncSalahLogToCloud } from '../services/cloudService';
import { XP_REWARDS } from '../services/gamification';
import { ComputedPrayerSchedule, PrayerId } from '../services/prayerEngine';
import { PrayerStatus, useDawamStore } from '../store/useDawamStore';

interface Props {
  schedule: ComputedPrayerSchedule;
  onTriggerRandomDua: () => void;
  onEarnXp: (amount: number, labelBn: string) => void;
}

export const IbadahView: React.FC<Props> = ({ schedule, onTriggerRandomDua, onEarnXp }) => {
  const {
    profile,
    prayerStatuses,
    setPrayerStatus,
    excusedMode,
    toggleExcusedMode,
    quran,
    updateQuran,
    adhkarCounts,
    incrementAdhkar,
  } = useDawamStore();

  const handleSetPrayerStatus = (prayerId: PrayerId, status: PrayerStatus) => {
    const prev = prayerStatuses[prayerId];
    setPrayerStatus(prayerId, status);
    if (prev === 'pending') {
      if (status === 'jamaat') onEarnXp(XP_REWARDS.salahJamaat, 'জামাতে সালাত!');
      else if (status === 'alone') onEarnXp(XP_REWARDS.salahAlone, 'সালাত আদায়!');
      else if (status === 'qaza') onEarnXp(XP_REWARDS.salahQaza, 'কাজা আদায়!');
    }
    if (profile.isAuthenticated) {
      void syncSalahLogToCloud(profile.id, prayerId, status);
    }
  };

  const [adhkarTab, setAdhkarTab] = useState<'morning' | 'evening'>('morning');
  const [editingQuran, setEditingQuran] = useState(false);
  const [surahInput, setSurahInput] = useState(quran.surah);
  const [ayahFromInput, setAyahFromInput] = useState(String(quran.ayahFrom));
  const [ayahToInput, setAyahToInput] = useState(String(quran.ayahTo));
  const [pagesInput, setPagesInput] = useState(String(quran.pagesRead));

  const loggedCount = Object.values(prayerStatuses).filter(
    (s) => s === 'jamaat' || s === 'alone' || s === 'excused'
  ).length;
  const jamaatCount = Object.values(prayerStatuses).filter((s) => s === 'jamaat').length;
  const quranPct = Math.min(100, Math.round((quran.pagesRead / Math.max(1, quran.goalPages)) * 100));

  const activeAdhkar = adhkarTab === 'morning' ? MORNING_ADHKAR_LIST : EVENING_ADHKAR_LIST;
  const adhkarDoneCount = activeAdhkar.filter(
    (a) => (adhkarCounts[a.id] ?? 0) >= a.recommendedCount
  ).length;

  const statusButtons: { id: PrayerStatus; label: string; activeClass: string }[] = [
    { id: 'jamaat', label: 'জামাত', activeClass: 'bg-[var(--brand-emerald)] text-white' },
    { id: 'alone', label: 'একাকী', activeClass: 'bg-teal-600 text-white' },
    { id: 'qaza', label: 'কাজা', activeClass: 'bg-[var(--brand-gold)] text-white' },
    { id: 'pending', label: 'বাকি', activeClass: 'bg-black/15 dark:bg-white/15 text-[var(--text-primary)]' },
  ];

  const handleSaveQuran = () => {
    const prevPages = quran.pagesRead;
    const nextPages = Number(pagesInput) || 0;
    updateQuran(
      surahInput.trim() || quran.surah,
      Number(ayahFromInput) || 1,
      Number(ayahToInput) || 10,
      nextPages
    );
    if (nextPages > prevPages) {
      onEarnXp(XP_REWARDS.quranLog, 'কুরআন তিলাওয়াত!');
    }
    setEditingQuran(false);
  };

  return (
    <div className="space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-bn text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            দৈনিক ইবাদত ট্র্যাকার
          </h1>
          <p className="font-bn text-xs text-[var(--text-muted)]">
            ৫ ওয়াক্ত সালাত, কুরআন তিলাওয়াত ও বাংলা উচ্চারণসহ সকাল-সন্ধ্যার আজকার
          </p>
        </div>

        <button
          onClick={toggleExcusedMode}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bn font-semibold transition cursor-pointer ${
            excusedMode
              ? 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] border border-[var(--brand-gold)]/40'
              : 'app-card text-[var(--text-secondary)]'
          }`}
        >
          <HeartHandshake className="w-3.5 h-3.5" />
          <span>{excusedMode ? 'ওজর মোড চালু (স্ট্রিক সুরক্ষিত)' : 'ওজর / বিরতি মোড'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: 5-Waqt Salah + Quran */}
        <div className="lg:col-span-6 space-y-5">
          <div className="app-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3.5">
              <div>
                <h2 className="font-bn text-sm font-bold text-[var(--text-primary)]">
                  আজকের ৫ ওয়াক্ত নামাজ
                </h2>
                <p className="font-bn text-xs text-[var(--text-muted)]">
                  আদায়: {loggedCount}/৫ ওয়াক্ত • জামাতে: {jamaatCount} ওয়াক্ত
                </p>
              </div>
              <span className="font-mono-num text-sm font-bold px-3 py-1 rounded-full bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)]">
                {Math.round((loggedCount / 5) * 100)}%
              </span>
            </div>

            <div className="space-y-2">
              {schedule.prayers.map((p) => {
                const current = prayerStatuses[p.id];
                return (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl app-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-center justify-between sm:justify-start gap-2">
                      <span className="font-bn text-sm font-bold text-[var(--text-primary)]">
                        {p.nameBn}{' '}
                        <span className="text-xs font-normal text-[var(--text-muted)]">
                          ({p.nameEn})
                        </span>
                      </span>
                      <span className="font-mono-num text-xs text-[var(--text-muted)]">
                        {p.formattedTime}
                      </span>
                    </div>

                    {current === 'excused' ? (
                      <span className="px-3 py-1 rounded-full font-bn text-[11px] font-semibold bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] self-start sm:self-auto">
                        ওজর • স্ট্রিক সুরক্ষিত
                      </span>
                    ) : (
                      <div className="flex items-center gap-1">
                        {statusButtons.map((btn) => (
                          <button
                            key={btn.id}
                            onClick={() => handleSetPrayerStatus(p.id, btn.id)}
                            className={`flex-1 sm:flex-none px-2.5 py-1 rounded-lg font-bn text-[11px] font-semibold transition cursor-pointer ${
                              current === btn.id
                                ? btn.activeClass
                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] bg-black/5 dark:bg-white/5'
                            }`}
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quran Card */}
          <div className="app-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bn text-sm font-bold text-[var(--text-primary)]">
                    কুরআন তিলাওয়াত
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {quran.surah} • আয়াত {quran.ayahFrom}–{quran.ayahTo}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingQuran((v) => !v)}
                className="px-3 py-1.5 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] cursor-pointer"
              >
                {editingQuran ? 'বাতিল' : '+ আপডেট'}
              </button>
            </div>

            <div className="mt-4">
              <div className="flex justify-between font-bn text-xs text-[var(--text-muted)] mb-1.5">
                <span>
                  আজ পড়েছেন:{' '}
                  <strong className="text-[var(--text-primary)]">{quran.pagesRead}</strong> /{' '}
                  {quran.goalPages} পৃষ্ঠা
                </span>
                <span className="font-mono-num font-bold text-[var(--brand-emerald)]">
                  {quranPct}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--brand-emerald)] transition-all duration-500"
                  style={{ width: `${quranPct}%` }}
                />
              </div>
            </div>

            {editingQuran && (
              <div className="mt-4 pt-4 border-t border-[var(--border-card)] space-y-2.5">
                <input
                  value={surahInput}
                  onChange={(e) => setSurahInput(e.target.value)}
                  placeholder="সূরার নাম"
                  className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    value={ayahFromInput}
                    onChange={(e) => setAyahFromInput(e.target.value)}
                    placeholder="আয়াত থেকে"
                    className="rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
                  />
                  <input
                    type="number"
                    value={ayahToInput}
                    onChange={(e) => setAyahToInput(e.target.value)}
                    placeholder="আয়াত পর্যন্ত"
                    className="rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
                  />
                  <input
                    type="number"
                    step="0.5"
                    value={pagesInput}
                    onChange={(e) => setPagesInput(e.target.value)}
                    placeholder="পৃষ্ঠা"
                    className="rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
                  />
                </div>
                <button
                  onClick={handleSaveQuran}
                  className="w-full py-2 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white cursor-pointer"
                >
                  তিলাওয়াত সেভ করুন
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Morning & Evening Adhkar */}
        <div className="lg:col-span-6 app-card rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-bn text-sm font-bold text-[var(--text-primary)]">
                সকাল-সন্ধ্যার আজকার ({adhkarDoneCount}/{activeAdhkar.length})
              </h2>
              <p className="font-bn text-[11px] text-[var(--text-muted)]">
                আরবি, বাংলা উচ্চারণ ও অর্থসহ
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex p-1 rounded-xl app-subtle">
                <button
                  onClick={() => setAdhkarTab('morning')}
                  className={`px-3 py-1 rounded-lg text-xs font-bn font-bold transition cursor-pointer ${
                    adhkarTab === 'morning'
                      ? 'bg-[var(--brand-emerald)] text-white'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  সকাল
                </button>
                <button
                  onClick={() => setAdhkarTab('evening')}
                  className={`px-3 py-1 rounded-lg text-xs font-bn font-bold transition cursor-pointer ${
                    adhkarTab === 'evening'
                      ? 'bg-[var(--brand-gold)] text-white'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  সন্ধ্যা
                </button>
              </div>
              <button
                onClick={onTriggerRandomDua}
                title="র‍্যান্ডম দোয়া পপআপ"
                className="p-2 rounded-xl bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {activeAdhkar.map((item) => {
              const cur = adhkarCounts[item.id] ?? 0;
              const done = cur >= item.recommendedCount;
              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl border transition ${
                    done
                      ? 'border-[var(--brand-emerald)]/35 bg-[var(--brand-emerald-soft)]'
                      : 'border-[var(--border-card)] bg-[var(--bg-subtle)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bn text-xs font-bold text-[var(--text-primary)]">
                      {item.titleBn}
                    </span>
                    <button
                      onClick={() => {
                        const wasDone = cur >= item.recommendedCount;
                        incrementAdhkar(item.id, item.recommendedCount);
                        if (!wasDone && cur + 1 >= item.recommendedCount) {
                          onEarnXp(XP_REWARDS.adhkarComplete, 'আজকার সম্পন্ন!');
                        }
                      }}
                      className={`px-3 py-1 rounded-full font-mono-num text-xs font-bold transition active:scale-95 cursor-pointer flex items-center gap-1 ${
                        done
                          ? 'bg-[var(--brand-emerald)] text-white'
                          : 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]'
                      }`}
                    >
                      {done ? (
                        <>
                          <Check className="w-3 h-3" /> সম্পন্ন
                        </>
                      ) : (
                        `${cur}/${item.recommendedCount} • ট্যাপ`
                      )}
                    </button>
                  </div>

                  <p
                    dir="rtl"
                    className="font-arabic text-xl leading-[2] text-[var(--text-primary)] text-right mt-2"
                  >
                    {item.arabic}
                  </p>
                  <p className="font-bn text-xs font-semibold text-[var(--brand-emerald)] mt-1.5">
                    উচ্চারণ: {item.banglaPronunciation}
                  </p>
                  <p className="font-bn text-[11px] text-[var(--text-muted)] mt-1 leading-relaxed">
                    অর্থ: {item.banglaMeaning}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
