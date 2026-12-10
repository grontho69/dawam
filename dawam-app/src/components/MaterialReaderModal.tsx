import React, { useEffect, useState } from 'react';
import {
  Download,
  FileText,
  Image as ImageIcon,
  Pause,
  Play,
  Save,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getFileBlob } from '../services/materialVault';
import { StudyMaterialItem, useDawamStore } from '../store/useDawamStore';

interface Props {
  material: StudyMaterialItem;
  subjectName: string;
  onClose: () => void;
  onShowToast: (msg: string) => void;
}

function formatMMSS(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MaterialReaderModal: React.FC<Props> = ({
  material,
  subjectName,
  onClose,
  onShowToast,
}) => {
  const { focus, startTimer, pauseTimer, updateNoteMaterial } = useDawamStore();
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(material.type !== 'note');
  const [zoom, setZoom] = useState(1);

  const [noteTitle, setNoteTitle] = useState(material.title);
  const [noteBody, setNoteBody] = useState(material.noteContent ?? '');

  useEffect(() => {
    if (material.type === 'note') return;
    let revokedUrl: string | null = null;
    setLoading(true);
    getFileBlob(material.id)
      .then((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          revokedUrl = url;
          setBlobUrl(url);
        }
      })
      .finally(() => setLoading(false));

    return () => {
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [material.id, material.type]);

  const handleSaveNote = () => {
    updateNoteMaterial(material.id, noteTitle.trim() || material.title, noteBody);
    onShowToast('নোট সেভ হয়েছে!');
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-canvas)]">
      {/* Top Reader Toolbar with Built-In Live Focus Timer */}
      <header className="h-14 px-3 sm:px-5 bg-[var(--bg-card)] border-b border-[var(--border-card)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] flex items-center justify-center shrink-0">
            {material.type === 'pdf' || material.type === 'note' ? (
              <FileText className="w-4 h-4" />
            ) : (
              <ImageIcon className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
              {material.title}
            </h3>
            <p className="text-[10px] text-[var(--text-muted)] truncate">{subjectName}</p>
          </div>
        </div>

        {/* Live Mini Focus Timer Dock inside the Reader */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)]">
            <span className="font-mono-num text-xs font-bold">
              {formatMMSS(focus.remainingSeconds)}
            </span>
            <button
              onClick={focus.isRunning ? pauseTimer : startTimer}
              title={focus.isRunning ? 'Pause Focus' : 'Start Focus while reading'}
              className="p-1 rounded-lg bg-[var(--brand-emerald)] text-white cursor-pointer"
            >
              {focus.isRunning ? (
                <Pause className="w-3 h-3 fill-current" />
              ) : (
                <Play className="w-3 h-3 fill-current" />
              )}
            </button>
          </div>

          {(material.type === 'image' || material.type === 'syllabus_photo') && (
            <div className="hidden sm:flex items-center gap-1">
              <button
                onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                className="p-1.5 rounded-lg app-subtle text-[var(--text-secondary)] cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="font-mono-num text-[11px] text-[var(--text-muted)] w-10 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}
                className="p-1.5 rounded-lg app-subtle text-[var(--text-secondary)] cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          )}

          {blobUrl && (
            <a
              href={blobUrl}
              download={material.title}
              className="p-2 rounded-lg app-subtle text-[var(--text-secondary)] hover:text-[var(--brand-emerald)]"
              title="Download File"
            >
              <Download className="w-4 h-4" />
            </a>
          )}

          <button
            onClick={onClose}
            className="p-2 rounded-lg app-subtle text-[var(--text-secondary)] hover:text-rose-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Reader Viewport */}
      <div className="flex-1 overflow-auto p-3 sm:p-5 flex justify-center">
        {material.type === 'note' ? (
          <div className="w-full max-w-3xl app-card rounded-2xl p-4 sm:p-6 flex flex-col gap-3 h-full">
            <div className="flex items-center justify-between gap-2">
              <input
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                className="flex-1 text-base sm:text-lg font-bold bg-transparent text-[var(--text-primary)] focus:outline-none border-b border-transparent focus:border-[var(--brand-emerald)] pb-1"
              />
              <button
                onClick={handleSaveNote}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>সেভ করুন</span>
              </button>
            </div>
            <textarea
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="আপনার লেকচার নোট, সূত্র বা পরীক্ষার পয়েন্ট এখানে লিখুন..."
              className="flex-1 w-full resize-none rounded-xl p-4 app-subtle text-sm leading-relaxed text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-emerald)] font-bn"
            />
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center text-sm font-bn text-[var(--text-muted)]">
            ফাইল লোড হচ্ছে...
          </div>
        ) : !blobUrl ? (
          <div className="flex flex-col items-center justify-center text-center gap-2 text-sm font-bn text-[var(--text-muted)]">
            <p>ফাইলটি এই ডিভাইসের অফলাইন ভল্টে পাওয়া যায়নি।</p>
            <p className="text-xs">নতুন করে আপলোড করে পড়ুন।</p>
          </div>
        ) : material.type === 'pdf' ? (
          <div className="w-full max-w-5xl h-full app-card rounded-2xl overflow-hidden flex flex-col">
            <iframe
              src={blobUrl}
              title={material.title}
              className="w-full flex-1 border-0 bg-white"
            />
          </div>
        ) : (
          <div className="w-full flex items-start justify-center overflow-auto">
            <img
              src={blobUrl}
              alt={material.title}
              style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
              className="max-w-full rounded-2xl shadow-lg transition-transform duration-200"
            />
          </div>
        )}
      </div>
    </div>
  );
};
