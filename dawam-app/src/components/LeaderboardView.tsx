import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, Eye, EyeOff, RefreshCw, Trophy } from 'lucide-react';
import {
  DailyLeaderboardEntry,
  fetchDailyLeaderboard,
  syncRewardsToCloud,
} from '../services/cloudService';
import { getRankForXp } from '../services/gamification';
import { getLocalDateString, useDawamStore } from '../store/useDawamStore';

interface Props {
  onShowToast: (msg: string) => void;
  onRequireLogin?: () => void;
}

function formatStudy(mins: number): string {
  if (mins <= 0) return '০ মি.';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const bn = (n: number) => n.toString().replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
  if (h === 0) return `${bn(m)} মি.`;
  return m === 0 ? `${bn(h)} ঘণ্টা` : `${bn(h)} ঘ. ${bn(m)} মি.`;
}

export const LeaderboardView: React.FC<Props> = ({ onShowToast }) => {
  const {
    profile,
    prayerStatuses,
    focus,
    barakahXp,
    leaderboardVisible,
    toggleLeaderboardVisibility,
  } = useDawamStore();

  const [entries, setEntries] = useState<DailyLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [needsMigration, setNeedsMigration] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const myPrayers = Object.values(prayerStatuses).filter(
    (s) => s === 'jamaat' || s === 'alone' || s === 'excused'
  ).length;
  const myMinutes = Math.floor(focus.todayFocusSeconds / 60);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetchDailyLeaderboard(getLocalDateString());
    setEntries(res.entries);
    setNeedsMigration(Boolean(res.needsMigration));
    setLoadError(res.error ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 45000);
    return () => clearInterval(t);
  }, [load]);

  // Always show the current user's own LIVE numbers (never stale from server)
  const rows = useMemo(() => {
    const merged = entries.map((e) =>
      e.userId === profile.id
        ? { ...e, prayersToday: myPrayers, focusMinutesToday: myMinutes, barakahXp }
        : e
    );
    const hasMe = merged.some((e) => e.userId === profile.id);
    if (!hasMe && profile.isAuthenticated && leaderboardVisible) {
      merged.push({
        userId: profile.id,
        displayName: profile.fullName,
        institution: profile.institution,
        prayersToday: myPrayers,
        focusMinutesToday: myMinutes,
        barakahXp,
      });
    }
    return merged.sort(
      (a, b) =>
        b.prayersToday - a.prayersToday ||
        b.focusMinutesToday - a.focusMinutesToday ||
        b.barakahXp - a.barakahXp
    );
  }, [entries, profile, myPrayers, myMinutes, barakahXp, leaderboardVisible]);

  const handleToggle = async () => {
    const next = toggleLeaderboardVisibility();
    if (!profile.isAuthenticated) {
      onShowToast(
        next
          ? 'প্রাইভেসি অন হয়েছে (ক্লাউডে সেভ করতে লগইন করুন)।'
          : 'প্রাইভেসি অফ হয়েছে (ক্লাউডে সেভ করতে লগইন করুন)।'
      );
      return;
    }
    const st = useDawamStore.getState();
    await syncRewardsToCloud(profile.id, {
      barakahXp: st.barakahXp,
      streakFreezes: st.streakFreezes,
      unlockedSceneries: st.unlockedSceneries,
      activeScenery: st.activeScenery,
      leaderboardVisible: next,
    });
    onShowToast(next ? 'এখন লিডারবোর্ডে আপনার নাম দেখা যাবে।' : 'আপনি লিডারবোর্ড থেকে লুকিয়েছেন।');
    void load();
  };

  const podium = rows.slice(0, 3);
  const medal = ['#C48A28', '#8A94A0', '#B4703B'];

  return (
    <div className="space-y-5 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-bn text-xl sm:text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[var(--brand-gold)]" /> আজকের লিডারবোর্ড
          </h1>
          <p className="font-bn text-xs text-[var(--text-muted)]">
            কত ওয়াক্ত নামাজ ও কত ঘণ্টা পড়াশোনা — আজকের হিসাব
          </p>
        </div>
        <button
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bn text-xs font-bold app-card text-[var(--brand-emerald)] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          রিফ্রেশ
        </button>
      </div>

      <p className="font-bn text-[11px] text-[var(--text-muted)] app-subtle rounded-xl px-3 py-2">
        “তোমরা কল্যাণকর কাজে প্রতিযোগিতা করো।” — সূরা আল-বাকারা ২:১৪৮
      </p>

      {/* Privacy */}
      <div className="app-card rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bn text-sm font-bold text-[var(--text-primary)]">
            লিডারবোর্ডে আমার নাম দেখান
          </p>
          <p className="font-bn text-[11px] text-[var(--text-muted)]">
            শুধু নাম, নামাজ ও পড়ার সময় দেখা যায়। ইমেইল বা ব্যক্তিগত তথ্য কখনো নয়।
          </p>
        </div>
        <button
          onClick={() => void handleToggle()}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-bn text-xs font-bold cursor-pointer ${
            leaderboardVisible
              ? 'bg-[var(--brand-emerald)] text-white'
              : 'app-subtle text-[var(--text-secondary)]'
          }`}
        >
          {leaderboardVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          {leaderboardVisible ? 'দেখানো হচ্ছে' : 'লুকানো আছে'}
        </button>
      </div>

      {needsMigration && (
        <div className="app-card rounded-2xl p-4 font-bn text-xs text-[var(--text-secondary)]">
          লিডারবোর্ড শীঘ্রই চালু হচ্ছে। ততক্ষণ আপনার নিজের আজকের হিসাব নিচে দেখুন।
        </div>
      )}
      {loadError && (
        <div className="app-card rounded-2xl p-4 font-bn text-xs text-rose-500">
          লিডারবোর্ড লোড করা যায়নি। ইন্টারনেট চেক করে রিফ্রেশ করুন।
        </div>
      )}

      {/* Podium */}
      {podium.length > 0 && (
        <div className="grid grid-cols-3 gap-2.5">
          {podium.map((p, i) => (
            <div
              key={p.userId}
              className={`app-card rounded-2xl p-3 text-center ${
                p.userId === profile.id ? 'ring-2 ring-[var(--brand-emerald)]' : ''
              }`}
            >
              <div
                className="mx-auto w-9 h-9 rounded-full flex items-center justify-center text-white font-mono-num text-sm font-extrabold"
                style={{ backgroundColor: medal[i] }}
              >
                {i + 1}
              </div>
              <p className="font-bn text-xs font-bold text-[var(--text-primary)] mt-2 truncate">
                {p.displayName}
              </p>
              <p className="font-mono-num text-sm font-bold text-[var(--brand-emerald)] mt-1">
                {p.prayersToday}/5
              </p>
              <p className="font-bn text-[10px] text-[var(--text-muted)]">{formatStudy(p.focusMinutesToday)}</p>
            </div>
          ))}
        </div>
      )}

      {/* Full list */}
      <div className="app-card rounded-2xl divide-y divide-[var(--border-card)] overflow-hidden">
        {rows.length === 0 && !loading && (
          <p className="p-5 font-bn text-xs text-center text-[var(--text-muted)]">
            আজ এখনো কেউ লিডারবোর্ডে নেই। প্রথম হয়ে যান!
          </p>
        )}
        {rows.map((r, idx) => {
          const mine = r.userId === profile.id;
          const rank = getRankForXp(r.barakahXp).rank;
          return (
            <div
              key={r.userId}
              className={`flex items-center gap-3 px-4 py-3 ${
                mine ? 'bg-[var(--brand-emerald-soft)]' : ''
              }`}
            >
              <span className="w-6 font-mono-num text-sm font-bold text-[var(--text-muted)]">{idx + 1}</span>
              <div className="flex-1 min-w-0">
                <p className="font-bn text-sm font-bold text-[var(--text-primary)] truncate">
                  {r.displayName}
                  {mine && <span className="ml-1.5 text-[10px] text-[var(--brand-emerald)]">(আপনি)</span>}
                </p>
                <p className="font-bn text-[10px] text-[var(--text-muted)] truncate">
                  {rank.titleBn}
                  {r.institution ? ` • ${r.institution}` : ''}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono-num text-sm font-bold text-[var(--brand-emerald)]">
                  🕌 {r.prayersToday}/5
                </p>
                <p className="font-bn text-[10px] text-[var(--text-muted)] flex items-center justify-end gap-1">
                  <Clock className="w-3 h-3" /> {formatStudy(r.focusMinutesToday)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
