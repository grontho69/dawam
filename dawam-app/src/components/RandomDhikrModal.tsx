import React, { useState } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import { DhikrItem } from '../data/dhikrBank';

interface Props {
  dhikr: DhikrItem;
  contextBadge: string;
  onNextRandom: () => void;
  onTapCount: () => void;
  onClose: () => void;
}

export const RandomDhikrModal: React.FC<Props> = ({
  dhikr,
  contextBadge,
  onNextRandom,
  onTapCount,
  onClose,
}) => {
  const [count, setCount] = useState(0);
  const done = count >= dhikr.recommendedCount;
  const pct = Math.min(100, Math.round((count / dhikr.recommendedCount) * 100));

  const handleTap = () => {
    if (count < dhikr.recommendedCount) {
      setCount((c) => c + 1);
      onTapCount();
    }
  };

  const handleShuffleNext = () => {
    setCount(0);
    onNextRandom();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in w-full max-w-md rounded-3xl app-card overflow-hidden shadow-2xl">
        {/* Crisp Scenic Header Strip */}
        <div className="relative px-5 py-4 text-white bg-[#0B6B53] overflow-hidden">
          <img
            src="/hero-scenery.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bn font-semibold text-amber-200">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{contextBadge}</span>
            </span>
            <button
              onClick={onClose}
              className="p-1 rounded-full bg-white/15 hover:bg-white/25 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <h3 className="relative z-10 font-bn text-lg font-bold mt-1">{dhikr.titleBn}</h3>
          <p className="relative z-10 text-[11px] text-emerald-100/85">{dhikr.reference}</p>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Arabic */}
          <div className="p-4 rounded-2xl app-subtle text-center">
            <p
              dir="rtl"
              className="font-arabic text-2xl sm:text-3xl leading-[2] text-[var(--text-primary)]"
            >
              {dhikr.arabic}
            </p>
          </div>

          {/* বাংলা উচ্চারণ */}
          <div className="rounded-2xl p-3.5 bg-[var(--brand-emerald-soft)]">
            <p className="font-bn text-[11px] font-bold text-[var(--brand-emerald)] mb-0.5">
              বাংলা উচ্চারণ
            </p>
            <p className="font-bn text-sm font-semibold text-[var(--text-primary)] leading-relaxed">
              {dhikr.banglaPronunciation}
            </p>
          </div>

          {/* বাংলা অর্থ */}
          <p className="font-bn text-xs sm:text-sm text-[var(--text-secondary)] text-center leading-relaxed">
            অর্থ: {dhikr.banglaMeaning}
          </p>

          {/* Tactile Tasbih Counter */}
          <div className="flex flex-col items-center gap-3 pt-1">
            <button
              onClick={handleTap}
              className={`relative w-24 h-24 rounded-full flex flex-col items-center justify-center transition active:scale-95 cursor-pointer border-2 ${
                done
                  ? 'border-[var(--brand-emerald)] bg-[var(--brand-emerald)] text-white'
                  : 'border-[var(--border-card)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--brand-emerald)]'
              }`}
            >
              <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.12"
                  strokeWidth="4.5"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke={done ? '#FFFFFF' : 'var(--brand-emerald)'}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={283}
                  strokeDashoffset={283 * (1 - pct / 100)}
                  className="transition-all duration-300"
                />
              </svg>
              <span className="font-mono-num text-lg font-bold">
                {done ? '✓' : `${count}/${dhikr.recommendedCount}`}
              </span>
              <span className="font-bn text-[10px] font-semibold opacity-85">
                {done ? 'মাশাআল্লাহ!' : 'ট্যাপ করুন'}
              </span>
            </button>

            <div className="w-full flex items-center gap-2 pt-1">
              <button
                onClick={handleShuffleNext}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bn font-bold app-subtle text-[var(--text-primary)] hover:border-[var(--brand-emerald)] transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[var(--brand-emerald)]" />
                <span>আরেকটি দোয়া / জিকির</span>
              </button>
              <button
                onClick={onClose}
                className="py-2.5 px-5 rounded-xl text-xs font-bn font-bold bg-[var(--brand-emerald)] text-white hover:opacity-95 transition cursor-pointer"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
