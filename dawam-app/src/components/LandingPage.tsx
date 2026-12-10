import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  Crown,
  Download,
  FileText,
  Flame,
  GraduationCap,
  HeartHandshake,
  LogIn,
  Moon,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Timer,
  Trophy,
} from 'lucide-react';
import { SCENERY_CATALOG } from '../services/gamification';
import { useDawamStore } from '../store/useDawamStore';

interface Props {
  isLoggedIn?: boolean;
  onOpenAuth: () => void;
  onContinueGuest: () => void;
  onOpenDownloadModal: () => void;
}

export const LandingPage: React.FC<Props> = ({
  isLoggedIn = false,
  onOpenAuth,
  onContinueGuest,
  onOpenDownloadModal,
}) => {
  const { announcement, theme, toggleTheme } = useDawamStore();
  const [selectedSceneryIdx, setSelectedSceneryIdx] = useState(1); // Masjid an-Nabawi highlight
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('yearly');

  const hasApkUrl = Boolean(announcement.apkDownloadUrl?.trim());
  const activeScenery = SCENERY_CATALOG[selectedSceneryIdx] ?? SCENERY_CATALOG[0];

  const handleApkClick = () => {
    if (hasApkUrl) {
      window.open(announcement.apkDownloadUrl, '_blank', 'noopener,noreferrer');
    } else {
      onOpenDownloadModal();
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* ================= STICKY CLEAN NAVBAR ================= */}
      <header className="sticky top-0 z-30 bg-[var(--bg-card)]/95 backdrop-blur-md border-b border-[var(--border-card)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/dawam-logo.jpg"
              alt="Dawam Logo"
              className="w-9 h-9 rounded-xl object-cover border border-[var(--border-card)]"
            />
            <div>
              <span className="font-extrabold text-lg tracking-tight text-[var(--text-primary)]">
                Dawam
              </span>
              <span className="font-bn text-xs text-[var(--brand-emerald)] font-bold ml-1.5">
                দাওয়াম
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 font-bn text-xs font-semibold text-[var(--text-secondary)]">
            <a href="#features" className="hover:text-[var(--brand-emerald)] transition">
              ফিচারসমূহ
            </a>
            <a href="#sceneries" className="hover:text-[var(--brand-emerald)] transition">
              ইসলামিক সিনারি
            </a>
            <a href="#apk-guide" className="hover:text-[var(--brand-emerald)] transition">
              APK ইনস্টল গাইড
            </a>
            <a href="#pricing" className="hover:text-[var(--brand-emerald)] transition">
              প্রাইসিং ও ওয়াকফ
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              title="থিম পরিবর্তন"
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {!isLoggedIn && (
              <button
                onClick={onOpenAuth}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bn text-xs font-bold app-subtle text-[var(--text-primary)] hover:border-[var(--brand-emerald)] transition cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-[var(--brand-emerald)]" />
                <span>লগইন</span>
              </button>
            )}

            <button
              onClick={onContinueGuest}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white hover:opacity-95 transition cursor-pointer shadow-sm"
            >
              <span>{isLoggedIn ? 'ড্যাশবোর্ডে ফিরুন' : 'ওয়েব অ্যাপ খুলুন'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* ================= HERO SECTION ================= */}
      <section className="relative overflow-hidden border-b border-[var(--border-card)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Copy & CTAs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] font-bn text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>মুসলিম শিক্ষার্থীদের জন্য #১ স্টাডি ও ইবাদত কম্প্যানিয়ন</span>
            </div>

            <h1 className="font-bn text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--text-primary)] leading-[1.2]">
              পড়াশোনার গভীর মনোযোগ এবং{' '}
              <span className="text-[var(--brand-emerald)]">৫ ওয়াক্ত নামাজের</span>{' '}
              নিখুঁত সমন্বয়
            </h1>

            <p className="font-bn text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl">
              সিলেবাসের ছবি ও PDF লেকচার শিট পড়ুন অ্যাপের ভেতরেই, ৫ ওয়াক্ত নামাজের সময় ঘিরে সাজান আপনার পমোডোরো রুটিন, আর অ্যাপ বন্ধ থাকলেও পান অফলাইন নামাজ ও জিকিরের রিমাইন্ডার।
            </p>

            {/* Primary CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <button
                onClick={handleApkClick}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl font-bn text-sm font-bold bg-[var(--brand-emerald)] text-white hover:opacity-95 transition shadow-md cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Android APK ডাউনলোড (v{announcement.apkVersion} • ফ্রি)</span>
              </button>

              <button
                onClick={onOpenAuth}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl font-bn text-sm font-bold app-card text-[var(--text-primary)] hover:border-[var(--brand-emerald)] transition cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-[var(--brand-emerald)]" />
                <span>ওয়েব অ্যাপে লগইন / সাইনআপ</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bn text-[var(--text-muted)]">
              <button
                onClick={onContinueGuest}
                className="text-[var(--brand-emerald)] font-bold hover:underline cursor-pointer"
              >
                অ্যাকাউন্ট ছাড়াই ওয়েব অ্যাপ ঘুরে দেখুন →
              </button>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--brand-emerald)]" />
                মাত্র 7.6 MB • ১০০% অফলাইন নামাজ ইঞ্জিন
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--brand-emerald)]" />
                কোনো বিজ্ঞাপন নেই
              </span>
            </div>
          </div>

          {/* Right: Crisp Phone UI Preview Showcase */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-[340px] rounded-[2.2rem] p-3 bg-[#101C18] shadow-2xl border-4 border-[#1F352E]">
              <div className="rounded-[1.7rem] overflow-hidden bg-[var(--bg-canvas)] border border-white/10 space-y-3 p-3">
                {/* Mini Top Bar */}
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-1.5">
                    <img
                      src="/dawam-logo.jpg"
                      alt="Dawam"
                      className="w-6 h-6 rounded-lg object-cover"
                    />
                    <span className="text-xs font-extrabold text-[var(--text-primary)]">
                      Dawam
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] font-mono-num text-[10px] font-bold">
                    Lv.4 • 1,450 XP
                  </span>
                </div>

                {/* Mini Hero Scenery Card */}
                <div className="relative rounded-2xl overflow-hidden text-white p-3.5">
                  <img
                    src="/hero-scenery.jpg"
                    alt="Dawam Prayer Banner"
                    className="absolute inset-0 w-full h-full object-cover object-bottom"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(125deg, rgba(6,56,43,0.88) 0%, rgba(9,72,56,0.65) 100%)',
                    }}
                  />
                  <div className="relative z-10 flex items-center justify-between">
                    <div>
                      <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 font-bn text-[9px] font-bold">
                        চলমান ওয়াক্ত
                      </span>
                      <p className="font-bn text-xl font-bold mt-1">ফজর (Fajr)</p>
                      <p className="font-bn text-[10px] text-emerald-100/90">
                        পরবর্তী: যোহর (11:55 AM)
                      </p>
                    </div>
                    <div className="w-14 h-14 rounded-full border-[3px] border-amber-300 bg-black/25 flex flex-col items-center justify-center">
                      <span className="font-bn text-[8px] text-emerald-100">বাকি</span>
                      <span className="font-mono-num text-[11px] font-bold">04:12</span>
                    </div>
                  </div>
                </div>

                {/* Mini 4-Tile Quick Actions */}
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  {[
                    { icon: Timer, label: 'ফোকাস', bg: 'bg-[#E8F4F0] text-[#0B6B53]' },
                    { icon: Sparkles, label: 'জিকির', bg: 'bg-[#FDF5E6] text-[#C48A28]' },
                    { icon: BookOpen, label: 'কুরআন', bg: 'bg-[#EEF2FF] text-indigo-600' },
                    { icon: GraduationCap, label: 'সিলেবাস', bg: 'bg-[#FDF2F8] text-rose-600' },
                  ].map((tile) => {
                    const Icon = tile.icon;
                    return (
                      <div key={tile.label} className="app-card rounded-xl p-2 flex flex-col items-center">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${tile.bg}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span className="font-bn text-[9px] font-bold mt-1 text-[var(--text-primary)]">
                          {tile.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Mini Live Progress + Notification Preview */}
                <div className="app-card rounded-xl p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-bn">
                    <span className="font-bold text-[var(--text-primary)]">আজকের অগ্রগতি</span>
                    <span className="font-mono-num font-bold text-[var(--brand-emerald)]">
                      🕌 5/5 • ⏱ 3h 20m
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: '84%',
                        background: 'linear-gradient(90deg, var(--brand-emerald), var(--brand-gold))',
                      }}
                    />
                  </div>
                </div>

                {/* Mini OS Notification Toast Preview */}
                <div className="rounded-xl p-2.5 bg-[var(--brand-emerald)] text-white flex items-center gap-2">
                  <Bell className="w-4 h-4 text-amber-300 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-bn text-[10px] font-bold truncate">
                      পড়া গুছিয়ে নিন • আসরের ওয়াক্ত ১৫ মি. পর
                    </p>
                    <p className="font-bn text-[9px] text-emerald-100/90 truncate">
                      অফলাইন ফোন নোটিফিকেশন চালু আছে ✓
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= VISUAL FEATURE SHOWCASE (WITH REAL VISUALS) ================= */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] font-bn text-xs font-bold">
            কেন শিক্ষার্থীরা Dawam পছন্দ করে?
          </span>
          <h2 className="font-bn text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
            পড়াশোনা ও ইবাদতের সবকিছু এক অ্যাপেই
          </h2>
          <p className="font-bn text-xs sm:text-sm text-[var(--text-muted)]">
            অন্য কোনো সাধারণ টু-ডু অ্যাপ নয়—Dawam তৈরি হয়েছে বাংলাদেশের মুসলিম শিক্ষার্থীদের দৈনন্দিন রুটিন মাথায় রেখে।
          </p>
        </div>

        {/* 3 Rich Visual Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1: Salah & Offline Notifications */}
          <div className="app-card rounded-3xl overflow-hidden flex flex-col">
            <div className="relative h-44 overflow-hidden">
              <img
                src="/scenery-madinah.jpg"
                alt="৫ ওয়াক্ত নামাজ ও অফলাইন রিমাইন্ডার"
                className="w-full h-full object-cover object-bottom"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm font-bn text-[11px] font-bold">
                  <Bell className="w-3.5 h-3.5 text-amber-300" /> অফলাইন ফোন অ্যালার্ট
                </span>
                <span className="font-mono-num text-[11px] font-bold text-amber-200">
                  5/5 ওয়াক্ত
                </span>
              </div>
            </div>
            <div className="p-5 space-y-2 flex-1">
              <h3 className="font-bn text-base font-bold text-[var(--text-primary)]">
                ৫ ওয়াক্ত নামাজ ও অফলাইন নোটিফিকেশন
              </h3>
              <p className="font-bn text-xs text-[var(--text-muted)] leading-relaxed">
                অ্যাপ বন্ধ থাকলেও নামাজের ১৫ মিনিট আগে <strong>“পড়া গুছিয়ে নিন”</strong> অ্যালার্ট, ওয়াক্ত শুরুতে নোটিফিকেশন এবং সকাল-সন্ধ্যার বাংলা উচ্চারণসহ জিকির রিমাইন্ডার।
              </p>
            </div>
          </div>

          {/* Card 2: Study Hub + PDF Reader */}
          <div className="app-card rounded-3xl overflow-hidden flex flex-col">
            <div className="relative h-44 overflow-hidden">
              <img
                src="/scenery-zayed.jpg"
                alt="স্টাডি হাব ও PDF রিডার"
                className="w-full h-full object-cover object-bottom"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm font-bn text-[11px] font-bold">
                  <FileText className="w-3.5 h-3.5 text-amber-300" /> PDF ও সিলেবাস রিডার
                </span>
                <span className="font-mono-num text-[11px] font-bold text-emerald-200">
                  মিনি পমোডোরো
                </span>
              </div>
            </div>
            <div className="p-5 space-y-2 flex-1">
              <h3 className="font-bn text-base font-bold text-[var(--text-primary)]">
                স্টাডি হাব, সিলেবাস ও ইন-অ্যাপ PDF রিডার
              </h3>
              <p className="font-bn text-xs text-[var(--text-muted)] leading-relaxed">
                সাবজেক্ট, পরীক্ষার কাউন্টডাউন, সিলেবাসের ছবি ও লেকচার PDF আপলোড করে সরাসরি অ্যাপের ভেতরেই পড়ুন—সাথে থাকবে লাইভ মিনি পমোডোরো টাইমার।
              </p>
            </div>
          </div>

          {/* Card 3: Gamified Rewards & Daily Leaderboard */}
          <div className="app-card rounded-3xl overflow-hidden flex flex-col">
            <div className="relative h-44 overflow-hidden">
              <img
                src="/scenery-kaaba.jpg"
                alt="লিডারবোর্ড ও বারাকাহ রিওয়ার্ড"
                className="w-full h-full object-cover object-bottom"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm font-bn text-[11px] font-bold">
                  <Trophy className="w-3.5 h-3.5 text-amber-300" /> লাইভ দৈনিক লিডারবোর্ড
                </span>
                <span className="font-mono-num text-[11px] font-bold text-amber-200">
                  PNG সার্টিফিকেট
                </span>
              </div>
            </div>
            <div className="p-5 space-y-2 flex-1">
              <h3 className="font-bn text-base font-bold text-[var(--text-primary)]">
                বারাকাহ XP, স্ট্রিক ফ্রিজ ও লাইভ লিডারবোর্ড
              </h3>
              <p className="font-bn text-xs text-[var(--text-muted)] leading-relaxed">
                প্রতিটি নামাজ ও পড়ার জন্য বারাকাহ XP, ডেইলি কোয়েস্ট, স্ট্রিক ফ্রিজ শিল্ড, দৈনিক লিডারবোর্ড এবং ১ ক্লিকে শেয়ারযোগ্য <strong>PNG মাইলস্টোন সার্টিফিকেট</strong>।
              </p>
            </div>
          </div>
        </div>

        {/* 6 Compact Feature Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              icon: Timer,
              title: 'সালাত-গার্ড পমোডোরো',
              desc: 'পড়ার সেশন নামাজের সময়ের সাথে মিলে গেলে অটোমেটিক নিরাপদ সময় সাজেস্ট করে।',
            },
            {
              icon: Sparkles,
              title: 'বাংলা উচ্চারণসহ র‍্যান্ডম দোয়া',
              desc: 'পড়ার বিরতিতে প্রতিবার নতুন জিকির ও দোয়া—একই দোয়া বারবার আসে না।',
            },
            {
              icon: Shield,
              title: 'স্ট্রিক ফ্রিজ শিল্ড',
              desc: 'অসুস্থতা বা ব্যস্ততায় ১ দিন মিস হলে অর্জিত XP দিয়ে কেনা শিল্ড স্ট্রিক রক্ষা করে।',
            },
            {
              icon: Award,
              title: '৮টি স্কলার র‍্যাংক ও ব্যাজ',
              desc: 'তালিবুল ইলম থেকে দাওয়াম চ্যাম্পিয়ন—নিয়মিত আমলে র‍্যাংক আপগ্রেড হয়।',
            },
            {
              icon: Flame,
              title: 'রাতের ২ মিনিট মুহাসাবা',
              desc: 'ঘুমানোর আগে দিনের হিসাব ও আগামীকালের #১ লক্ষ্য ফজর ব্লকে অটো যুক্ত হয়।',
            },
            {
              icon: HeartHandshake,
              title: 'ওয়াকফ সাদাকাহ মাইলস্টোন',
              desc: 'Lv.5 বা ৩০ দিন স্ট্রিক পূরণ করলে আপনার নামে অসচ্ছল শিক্ষার্থী ফ্রি Pro পাবে।',
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="app-card rounded-2xl p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bn text-sm font-bold text-[var(--text-primary)]">{f.title}</h4>
                  <p className="font-bn text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================= INTERACTIVE 6 ISLAMIC SCENERIES GALLERY ================= */}
      <section id="sceneries" className="border-y border-[var(--border-card)] bg-[var(--bg-card)]/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="font-bn text-xs font-bold text-[var(--brand-gold)]">
                রিওয়ার্ড শপ প্রিভিউ
              </span>
              <h2 className="font-bn text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] mt-1">
                ৬টি প্রিমিয়াম ইসলামিক সিনারি (XP দিয়ে আনলক করুন)
              </h2>
            </div>
            <p className="font-bn text-xs text-[var(--text-muted)]">
              যেকোনো সিনারিতে ক্লিক করে প্রিভিউ দেখুন
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-7 relative rounded-3xl overflow-hidden shadow-xl border border-[var(--border-card)] h-64 sm:h-80">
              <img
                key={activeScenery.imagePath}
                src={activeScenery.imagePath}
                alt={activeScenery.titleBn}
                className="w-full h-full object-cover object-bottom transition-all duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15" />
              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400/25 border border-amber-300/40 font-mono-num text-[11px] font-bold text-amber-200">
                    {activeScenery.costXp === 0 ? 'ডিফল্ট (ফ্রি)' : `${activeScenery.costXp} XP`}
                  </span>
                  <h3 className="font-bn text-xl font-bold mt-1.5">{activeScenery.titleBn}</h3>
                  <p className="font-bn text-xs text-emerald-100/90">{activeScenery.subtitleBn}</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
              {SCENERY_CATALOG.map((item, idx) => {
                const selected = idx === selectedSceneryIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedSceneryIdx(idx)}
                    className={`rounded-2xl overflow-hidden border text-left transition cursor-pointer ${
                      selected
                        ? 'border-[var(--brand-emerald)] ring-2 ring-[var(--brand-emerald)]/30'
                        : 'border-[var(--border-card)] hover:border-[var(--brand-emerald)]/50'
                    } bg-[var(--bg-card)]`}
                  >
                    <img
                      src={item.imagePath}
                      alt={item.titleBn}
                      className="w-full h-16 object-cover object-bottom"
                    />
                    <div className="p-2">
                      <p className="font-bn text-[11px] font-bold text-[var(--text-primary)] truncate">
                        {item.titleBn}
                      </p>
                      <p className="font-mono-num text-[10px] text-[var(--brand-gold)] font-bold">
                        {item.costXp === 0 ? 'ফ্রি' : `${item.costXp} XP`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ================= ANDROID APK INSTALLATION & PLAY PROTECT GUIDE ================= */}
      <section id="apk-guide" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] font-bn text-xs font-bold">
            <Smartphone className="w-3.5 h-3.5" />
            Android APK ইনস্টলেশন গাইড
          </span>
          <h2 className="font-bn text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
            কীভাবে আপনার ফোনে Dawam APK ইনস্টল করবেন?
          </h2>
          <p className="font-bn text-xs sm:text-sm text-[var(--text-muted)]">
            অ্যাপটি সরাসরি আমাদের অফিশিয়াল সাইট থেকে দেওয়া হচ্ছে বলে প্রথমবার ইনস্টলে Android কিছু নিরাপত্তার ধাপ দেখাতে পারে—নিচের ৪টি সহজ ধাপ অনুসরণ করুন:
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              step: '১',
              title: 'APK ফাইল ডাউনলোড করুন',
              desc: 'ওপরের বা নিচের “Android APK ডাউনলোড” বাটনে ট্যাপ করুন। মাত্র 7.6 MB ফাইল কয়েক সেকেন্ডেই নেমে যাবে।',
            },
            {
              step: '২',
              title: 'Install Unknown Apps অন করুন',
              desc: 'ফাইলটি ট্যাপ করলে “Install unknown apps” পারমিশন চাইলে Settings → “Allow from this source” অন করে দিন।',
            },
            {
              step: '৩',
              title: 'Play Protect সতর্কতা এলে',
              desc: 'Play Store-এর বাইরের অ্যাপ হওয়ায় “Play Protect” পপআপ এলে চিন্তার কিছু নেই—নিচের “More details” → “Install anyway” চাপুন।',
            },
            {
              step: '৪',
              title: 'নোটিফিকেশন চালু করুন',
              desc: 'অ্যাপ খুলে ⚙️ সেটিংস → “ফোন নোটিফিকেশন চালু করুন” অন করে Allow দিলেই ৫ ওয়াক্ত নামাজের অ্যালার্ট শুরু!',
            },
          ].map((item) => (
            <div key={item.step} className="app-card rounded-2xl p-5 space-y-2.5">
              <div className="w-9 h-9 rounded-xl bg-[var(--brand-emerald)] text-white font-bn text-sm font-extrabold flex items-center justify-center">
                {item.step}
              </div>
              <h3 className="font-bn text-sm font-bold text-[var(--text-primary)]">{item.title}</h3>
              <p className="font-bn text-xs text-[var(--text-muted)] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Security Assurance Banner + Direct Download */}
        <div className="app-card rounded-3xl p-5 sm:p-6 border-l-4 border-l-[var(--brand-emerald)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bn text-sm sm:text-base font-bold text-[var(--text-primary)]">
                ১০০% নিরাপদ ও বিজ্ঞাপনমুক্ত অফিশিয়াল APK
              </h3>
              <p className="font-bn text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                Dawam কোনো অপ্রয়োজনীয় ফোনের পারমিশন (Contacts, SMS বা Call) চায় না। আপনার সব ডেটা এনক্রিপ্টেড এবং শুধুই আপনার নিয়ন্ত্রণে থাকে।
              </p>
            </div>
          </div>
          <button
            onClick={handleApkClick}
            className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bn text-xs sm:text-sm font-bold bg-[var(--brand-emerald)] text-white hover:opacity-95 transition shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>এখনই APK ডাউনলোড করুন</span>
          </button>
        </div>
      </section>

      {/* ================= PRICING & WAQF SECTION ================= */}
      <section id="pricing" className="border-t border-[var(--border-card)] bg-[var(--bg-card)]/60">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-16 space-y-8">
          <div className="text-center space-y-3">
            <h2 className="font-bn text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
              সহজ ও শিক্ষার্থীবান্ধব প্রাইসিং
            </h2>
            <p className="font-bn text-xs sm:text-sm text-[var(--text-muted)]">
              শুরু করুন একদম ফ্রিতে—আর অসচ্ছল শিক্ষার্থীদের জন্য রয়েছে ফ্রি <strong>Waqf স্কলারশিপ</strong>।
            </p>

            <div className="inline-flex p-1 rounded-xl app-subtle">
              <button
                type="button"
                onClick={() => setBilling('monthly')}
                className={`px-4 py-1.5 rounded-lg font-bn text-xs font-bold transition cursor-pointer ${
                  billing === 'monthly'
                    ? 'bg-[var(--brand-emerald)] text-white'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                মাসিক (৳৯৯)
              </button>
              <button
                type="button"
                onClick={() => setBilling('yearly')}
                className={`px-4 py-1.5 rounded-lg font-bn text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  billing === 'yearly'
                    ? 'bg-[var(--brand-emerald)] text-white'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <span>বাৎসরিক (৳৮৯৯)</span>
                <span className="px-1.5 py-0.5 rounded bg-amber-400/25 text-amber-200 text-[10px]">
                  ২৪% সাশ্রয়
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Free Tier */}
            <div className="app-card rounded-3xl p-6 space-y-5 flex flex-col justify-between">
              <div className="space-y-3">
                <p className="font-bn text-sm font-bold text-[var(--text-muted)]">Free প্ল্যান</p>
                <p className="font-mono-num text-4xl font-extrabold text-[var(--text-primary)]">
                  ৳০ <span className="font-bn text-xs font-normal text-[var(--text-muted)]">/ আজীবন ফ্রি</span>
                </p>
                <ul className="space-y-2 text-xs font-bn text-[var(--text-secondary)] pt-2">
                  {[
                    '৫ ওয়াক্ত অফলাইন নামাজ ও ফোন নোটিফিকেশন',
                    'পমোডোরো ফোকাস ও বাংলা র‍্যান্ডম জিকির',
                    'দৈনিক লিডারবোর্ড, XP ও ৬টি ইসলামিক সিনারি',
                    'সর্বোচ্চ ২টি সাবজেক্ট ও ৩টি PDF/ছবি (৫MB)',
                    '৭ দিনের লাইভ প্রগ্রেস হিটম্যাপ',
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[var(--brand-emerald)] shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={onOpenAuth}
                className="w-full py-3 rounded-xl font-bn text-sm font-bold app-subtle text-[var(--text-primary)] hover:border-[var(--brand-emerald)] transition cursor-pointer"
              >
                ফ্রিতে শুরু করুন
              </button>
            </div>

            {/* Pro Tier */}
            <div className="app-card rounded-3xl p-6 space-y-5 flex flex-col justify-between border-2 border-[var(--brand-emerald)] relative">
              <span className="absolute -top-3 right-5 px-3 py-0.5 rounded-full bg-[var(--brand-gold)] text-white font-bn text-[11px] font-bold">
                সবচেয়ে জনপ্রিয়
              </span>
              <div className="space-y-3">
                <p className="font-bn text-sm font-bold text-[var(--brand-emerald)] flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-[var(--brand-gold)]" /> Dawam Pro
                </p>
                <p className="font-mono-num text-4xl font-extrabold text-[var(--text-primary)]">
                  {billing === 'yearly' ? '৳৮৯৯' : '৳৯৯'}{' '}
                  <span className="font-bn text-xs font-normal text-[var(--text-muted)]">
                    / {billing === 'yearly' ? 'বছর (মাত্র ৳৭৫/মাস)' : 'মাস'}
                  </span>
                </p>
                <ul className="space-y-2 text-xs font-bn text-[var(--text-secondary)] pt-2">
                  {[
                    'আনলিমিটেড সাবজেক্ট, সিলেবাস ও PDF/লেকচার শিট',
                    'ফাইল প্রতি সর্বোচ্চ ২৫MB পর্যন্ত আপলোড সুবিধা',
                    'Strict Focus Mode (পড়ার সময় পূর্ণ মনোযোগ)',
                    'সম্পূর্ণ ৩০/৩৬৫ দিনের প্রগ্রেস ও মুহাসাবা অ্যানালিটিক্স',
                    'bKash / Nagad-এ সহজ পেমেন্ট • অসচ্ছলদের জন্য ফ্রি Waqf',
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[var(--brand-emerald)] shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={onOpenAuth}
                className="w-full py-3 rounded-xl font-bn text-sm font-bold bg-[var(--brand-emerald)] text-white hover:opacity-95 transition cursor-pointer"
              >
                Dawam Pro-তে আপগ্রেড করুন
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================= CLEAN FOOTER ================= */}
      <footer className="border-t border-[var(--border-card)] bg-[var(--bg-card)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/dawam-logo.jpg"
              alt="Dawam"
              className="w-8 h-8 rounded-xl object-cover border border-[var(--border-card)]"
            />
            <div>
              <p className="text-sm font-extrabold text-[var(--text-primary)]">
                Dawam <span className="font-bn text-xs text-[var(--brand-emerald)]">দাওয়াম</span>
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Consistent in Ibadah • Focused in Study
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-bn">
            <button
              onClick={handleApkClick}
              className="text-[var(--brand-emerald)] font-bold hover:underline cursor-pointer"
            >
              Android APK ডাউনলোড
            </button>
            <span className="opacity-30">•</span>
            <button
              onClick={onOpenAuth}
              className="text-[var(--text-secondary)] hover:text-[var(--brand-emerald)] cursor-pointer"
            >
              লগইন / সাইনআপ
            </button>
            <span className="opacity-30">•</span>
            <button
              onClick={onContinueGuest}
              className="text-[var(--text-secondary)] hover:text-[var(--brand-emerald)] cursor-pointer"
            >
              ওয়েব অ্যাপ
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
