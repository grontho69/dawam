import React from 'react';
import { Award, Sparkles, Trophy, X } from 'lucide-react';
import { ScholarRank } from '../services/gamification';

export interface XpBurstEvent {
  id: number;
  amount: number;
  labelBn: string;
}

const PARTICLES = [
  { tx: '-64px', ty: '-52px', color: '#E0A842', size: 7 },
  { tx: '64px', ty: '-48px', color: '#179A78', size: 7 },
  { tx: '-82px', ty: '-12px', color: '#F59E0B', size: 6 },
  { tx: '84px', ty: '-10px', color: '#10B981', size: 6 },
  { tx: '-42px', ty: '-76px', color: '#34D399', size: 5 },
  { tx: '44px', ty: '-74px', color: '#FBBF24', size: 5 },
  { tx: '-54px', ty: '24px', color: '#0B6B53', size: 6 },
  { tx: '58px', ty: '26px', color: '#C48A28', size: 6 },
  { tx: '0px', ty: '-86px', color: '#FDE68A', size: 7 },
  { tx: '-22px', ty: '-62px', color: '#6EE7B7', size: 5 },
  { tx: '24px', ty: '-64px', color: '#FCD34D', size: 5 },
];

/**
 * Lightweight 60-FPS Floating `+XP` & Sparkle Particle Burst Overlay
 */
export const XpRewardBurst: React.FC<{ burst: XpBurstEvent | null }> = ({ burst }) => {
  if (!burst) return null;

  return (
    <div
      key={burst.id}
      className="fixed top-20 left-1/2 z-[60] pointer-events-none select-none"
    >
      <div className="relative flex items-center justify-center">
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className="absolute rounded-full animate-particle"
            style={
              {
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                '--tx': p.tx,
                '--ty': p.ty,
              } as React.CSSProperties
            }
          />
        ))}

        <div className="animate-xp-float inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[#0B6B53] to-[#C48A28] text-white shadow-2xl border border-white/25 whitespace-nowrap">
          <Sparkles className="w-4 h-4 text-amber-200 shrink-0" />
          <span className="font-mono-num text-sm font-extrabold">+{burst.amount} XP</span>
          <span className="font-bn text-xs font-semibold opacity-95">• {burst.labelBn}</span>
        </div>
      </div>
    </div>
  );
};

/**
 * Celebration Modal when a student reaches a new Scholar Rank (Level Up!)
 */
export const LevelUpModal: React.FC<{
  rank: ScholarRank;
  totalXp: number;
  onClose: () => void;
}> = ({ rank, totalXp, onClose }) => {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="animate-modal-in w-full max-w-sm rounded-3xl app-card overflow-hidden shadow-2xl text-center">
        <div className="relative px-6 py-7 bg-gradient-to-br from-[#0B6B53] via-[#0E7D61] to-[#B57D24] text-white overflow-hidden">
          <img
            src="/hero-scenery.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-25"
          />
          <button
            onClick={onClose}
            className="absolute top-3 right-3 p-1.5 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer z-10"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative z-10 flex flex-col items-center">
            <div className="w-20 h-20 rounded-3xl bg-white/15 border border-amber-200/40 flex items-center justify-center shadow-lg animate-badge-spring mb-3">
              <Trophy className="w-10 h-10 text-amber-300" />
            </div>
            <span className="px-3 py-0.5 rounded-full text-[11px] font-bold bg-amber-300 text-[#0B100E] uppercase tracking-wider">
              Level {rank.level} Unlocked!
            </span>
            <h2 className="font-bn text-2xl font-bold mt-2">{rank.titleBn}</h2>
            <p className="text-xs text-emerald-100 mt-0.5">{rank.titleEn}</p>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <p className="font-bn text-sm text-[var(--text-secondary)] leading-relaxed">
            মাশাআল্লাহ! আপনার ধারাবাহিক পড়াশোনা ও ইবাদতের মাধ্যমে আপনি নতুন স্তরে উন্নীত হয়েছেন।
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] font-mono-num text-sm font-bold">
            <Award className="w-4 h-4" />
            <span>মোট বারাকাহ পয়েন্ট: {totalXp} XP</span>
          </div>
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl font-bn text-sm font-bold bg-[var(--brand-emerald)] text-white hover:opacity-95 active:scale-[0.98] transition cursor-pointer"
          >
            আলহামদুলিল্লাহ! চালিয়ে যান
          </button>
        </div>
      </div>
    </div>
  );
};
