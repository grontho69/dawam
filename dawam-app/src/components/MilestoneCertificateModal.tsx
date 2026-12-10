import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, X } from 'lucide-react';
import { getRankForXp, getSceneryImagePath } from '../services/gamification';

interface Props {
  fullName: string;
  sceneryId: string;
  xp: number;
  streak: number;
  prayersToday: number;
  studyMinutesToday: number;
  weeklyHours: string;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

const W = 1080;
const H = 1350;

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export const MilestoneCertificateModal: React.FC<Props> = ({
  fullName,
  sceneryId,
  xp,
  streak,
  prayersToday,
  studyMinutesToday,
  weeklyHours,
  onClose,
  onShowToast,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const [bg, logo] = await Promise.all([
        loadImg(getSceneryImagePath(sceneryId)),
        loadImg('/dawam-logo.jpg'),
      ]);
      if (cancelled) return;

      // Background
      ctx.fillStyle = '#0B3D31';
      ctx.fillRect(0, 0, W, H);
      if (bg) {
        const scale = H / bg.height;
        const dw = bg.width * scale;
        ctx.drawImage(bg, W - dw * 0.62, 0, dw, H);
      }
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, 'rgba(6,56,43,0.55)');
      grad.addColorStop(0.45, 'rgba(6,56,43,0.88)');
      grad.addColorStop(1, 'rgba(6,40,32,0.97)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Gold frame
      ctx.strokeStyle = '#E0A842';
      ctx.lineWidth = 4;
      ctx.strokeRect(40, 40, W - 80, H - 80);

      // Logo
      if (logo) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(W / 2 - 70, 90, 140, 140, 28);
        ctx.clip();
        ctx.drawImage(logo, W / 2 - 70, 90, 140, 140);
        ctx.restore();
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#F4C466';
      ctx.font = '700 40px "Noto Sans Bengali", "Hind Siliguri", sans-serif';
      ctx.fillText('দাওয়াম • ধারাবাহিকতার সনদ', W / 2, 290);

      ctx.fillStyle = '#ffffff';
      ctx.font = '500 30px "Noto Sans Bengali", sans-serif';
      ctx.fillText('এই সনদ প্রদান করা হলো', W / 2, 370);

      ctx.font = '800 76px "Noto Sans Bengali", "Inter", sans-serif';
      ctx.fillStyle = '#F4C466';
      let name = fullName || 'Dawam Student';
      while (ctx.measureText(name).width > W - 160 && name.length > 4) name = name.slice(0, -1);
      ctx.fillText(name, W / 2, 470);

      const rank = getRankForXp(xp).rank;
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 38px "Noto Sans Bengali", sans-serif';
      ctx.fillText(`স্কলার র‍্যাংক: Lv.${rank.level} ${rank.titleBn}`, W / 2, 545);

      // Stats grid
      const stats: [string, string][] = [
        ['🔥 দাওয়াম স্ট্রিক', `${streak} দিন`],
        ['🕌 আজকের নামাজ', `${prayersToday}/5`],
        ['⏱ আজকের পড়া', `${Math.floor(studyMinutesToday / 60)}ঘ ${studyMinutesToday % 60}মি`],
        ['📚 সাপ্তাহিক ফোকাস', `${weeklyHours} ঘণ্টা`],
      ];
      stats.forEach(([label, val], i) => {
        const x = 110 + (i % 2) * 450;
        const y = 640 + Math.floor(i / 2) * 220;
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        ctx.beginPath();
        ctx.roundRect(x, y, 410, 180, 28);
        ctx.fill();
        ctx.strokeStyle = 'rgba(244,196,102,0.45)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#CFE9E0';
        ctx.font = '500 28px "Noto Sans Bengali", sans-serif';
        ctx.fillText(label, x + 205, y + 62);
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 54px "Noto Sans Bengali", "Inter", sans-serif';
        ctx.fillText(val, x + 205, y + 130);
      });

      ctx.fillStyle = '#F4C466';
      ctx.font = '800 60px "Inter", sans-serif';
      ctx.fillText(`${xp} XP`, W / 2, 1140);
      ctx.fillStyle = '#CFE9E0';
      ctx.font = '500 26px "Noto Sans Bengali", sans-serif';
      ctx.fillText('বারাকাহ পয়েন্ট', W / 2, 1182);

      ctx.fillStyle = '#ffffff';
      ctx.font = '500 24px "Inter", sans-serif';
      ctx.fillText(new Date().toLocaleDateString('en-GB'), W / 2, 1250);
      ctx.fillStyle = '#E0A842';
      ctx.font = '600 22px "Inter", sans-serif';
      ctx.fillText('Consistent in Ibadah • Focused in Study', W / 2, 1290);

      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [fullName, sceneryId, xp, streak, prayersToday, studyMinutesToday, weeklyHours]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) {
        onShowToast('ছবি তৈরি করা যায়নি, আবার চেষ্টা করুন।');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dawam-certificate-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      onShowToast('সার্টিফিকেট ডাউনলোড হয়েছে! শেয়ার করুন ইনশাআল্লাহ।');
    }, 'image/png');
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-3"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="app-card rounded-3xl w-full max-w-md max-h-[92vh] overflow-y-auto p-4 space-y-3 shadow-2xl animate-modal-in">
        <div className="flex items-center justify-between">
          <h2 className="font-bn text-base font-bold text-[var(--text-primary)]">মাইলস্টোন সার্টিফিকেট</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="max-h-[64vh] w-auto max-w-full mx-auto rounded-2xl border border-[var(--border-card)]"
          style={{ aspectRatio: `${W} / ${H}` }}
        />
        <button
          onClick={handleDownload}
          disabled={!ready}
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl font-bn text-sm font-bold bg-[var(--brand-emerald)] text-white disabled:opacity-50 cursor-pointer"
        >
          <Download className="w-4 h-4" /> PNG ডাউনলোড করুন
        </button>
      </div>
    </div>,
    document.body
  );
};
