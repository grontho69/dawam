import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Camera,
  Check,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  PenLine,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteFileBlob,
  formatFileSize,
  saveFileBlob,
} from '../services/materialVault';
import {
  syncChapterToCloud,
  syncSubjectWithChaptersToCloud,
} from '../services/cloudService';
import {
  checkMaterialUploadLimit,
  checkSubjectLimit,
  FREE_LIMITS,
  isProPlan,
} from '../services/entitlements';
import { XP_REWARDS } from '../services/gamification';
import { MaterialType, StudyMaterialItem, useDawamStore } from '../store/useDawamStore';
import { MaterialReaderModal } from './MaterialReaderModal';

interface Props {
  onShowToast: (msg: string) => void;
  onRequirePro: (reason: string) => void;
  onEarnXp: (amount: number, labelBn: string) => void;
}

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil((target.getTime() - today.getTime()) / 86400000));
}

export const PlannerView: React.FC<Props> = ({ onShowToast, onRequirePro, onEarnXp }) => {
  const {
    profile,
    subjects,
    materials,
    toggleChapter,
    addChapterToSubject,
    addSubject,
    addMaterial,
    deleteMaterial,
    touchMaterialOpened,
  } = useDawamStore();

  const proActive = isProPlan(profile.planTier);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    subjects[0]?.id ?? 'all'
  );
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [name, setName] = useState('');
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [chaptersText, setChaptersText] = useState('');

  // Inline new chapter input per subject
  const [newTopicText, setNewTopicText] = useState('');

  // Create Note modal inline
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');

  // Active material in Reader Modal
  const [readingMaterial, setReadingMaterial] = useState<StudyMaterialItem | null>(null);

  const pdfInputRef = useRef<HTMLInputElement>(null);
  const syllabusPhotoInputRef = useRef<HTMLInputElement>(null);
  const lectureImageInputRef = useRef<HTMLInputElement>(null);

  const activeSubject =
    subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0] ?? null;

  const totalChapters = subjects.reduce((acc, s) => acc + s.chapters.length, 0);
  const doneChapters = subjects.reduce(
    (acc, s) => acc + s.chapters.filter((c) => c.completed).length,
    0
  );
  const overallPct = totalChapters > 0 ? Math.round((doneChapters / totalChapters) * 100) : 0;

  const subjectMaterials = activeSubject
    ? materials.filter((m) => m.subjectId === activeSubject.id)
    : materials;

  const handleOpenAddSubject = () => {
    const gate = checkSubjectLimit(profile.planTier, subjects.length);
    if (!gate.allowed) {
      onRequirePro(gate.reasonBn ?? 'Upgrade to Pro for unlimited subjects.');
      return;
    }
    setShowAddSubject((v) => !v);
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const gate = checkSubjectLimit(profile.planTier, subjects.length);
    if (!gate.allowed) {
      onRequirePro(gate.reasonBn ?? 'Upgrade to Pro for unlimited subjects.');
      return;
    }
    const chs = chaptersText
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
    const created = addSubject(
      name.trim(),
      examTitle.trim() || `${name.trim()} Exam`,
      examDate,
      chs.length > 0 ? chs : ['Chapter 1', 'Chapter 2', 'Chapter 3']
    );
    setSelectedSubjectId(created.id);
    if (profile.isAuthenticated) {
      void syncSubjectWithChaptersToCloud(profile.id, created);
    }
    setName('');
    setExamTitle('');
    setChaptersText('');
    setShowAddSubject(false);
    onShowToast('নতুন সাবজেক্ট যুক্ত ও সিঙ্ক হয়েছে!');
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: MaterialType
  ) => {
    const file = e.target.files?.[0];
    if (!file || !activeSubject) return;

    const gate = checkMaterialUploadLimit(profile.planTier, materials.length, file.size);
    if (!gate.allowed) {
      e.target.value = '';
      onRequirePro(gate.reasonBn ?? 'Upgrade to Pro for unlimited PDF & study uploads.');
      return;
    }

    const id = `mat-${Date.now()}`;
    try {
      await saveFileBlob(id, file);
      const item: StudyMaterialItem = {
        id,
        subjectId: activeSubject.id,
        title: file.name,
        type,
        mimeType: file.type || (type === 'pdf' ? 'application/pdf' : 'image/jpeg'),
        fileSize: file.size,
        createdAt: new Date().toISOString(),
      };
      addMaterial(item);
      onShowToast(
        type === 'pdf'
          ? 'PDF লেকচার শিট সেভ হয়েছে — এখনই পড়তে পারবেন!'
          : 'সিলেবাস / নোটের ছবি সেভ হয়েছে!'
      );
      setReadingMaterial(item);
    } catch {
      onShowToast('ফাইল সেভ করতে সমস্যা হয়েছে।');
    } finally {
      e.target.value = '';
    }
  };

  const handleCreateNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !activeSubject) return;
    const noteSize = new Blob([noteBody]).size;
    const gate = checkMaterialUploadLimit(profile.planTier, materials.length, noteSize);
    if (!gate.allowed) {
      onRequirePro(gate.reasonBn ?? 'Upgrade to Pro for unlimited notes.');
      return;
    }
    const item: StudyMaterialItem = {
      id: `note-${Date.now()}`,
      subjectId: activeSubject.id,
      title: noteTitle.trim(),
      type: 'note',
      mimeType: 'text/plain',
      fileSize: noteSize,
      noteContent: noteBody,
      createdAt: new Date().toISOString(),
    };
    addMaterial(item);
    setNoteTitle('');
    setNoteBody('');
    setShowNoteForm(false);
    onShowToast('নোট যুক্ত হয়েছে!');
  };

  const handleDeleteMaterial = async (item: StudyMaterialItem) => {
    if (item.type !== 'note') {
      await deleteFileBlob(item.id).catch(() => {});
    }
    deleteMaterial(item.id);
    onShowToast('ফাইলটি মুছে ফেলা হয়েছে।');
  };

  const handleAddTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject || !newTopicText.trim()) return;
    const ch = addChapterToSubject(activeSubject.id, newTopicText);
    if (profile.isAuthenticated) {
      void syncChapterToCloud(profile.id, activeSubject.id, ch, activeSubject.chapters.length);
    }
    setNewTopicText('');
    onShowToast('নতুন টপিক সিলেবাসে যুক্ত হয়েছে!');
  };

  const handleToggleChapter = (
    subjectId: string,
    ch: { id: string; title: string; completed: boolean },
    idx: number
  ) => {
    const becomingComplete = !ch.completed;
    toggleChapter(subjectId, ch.id);
    if (becomingComplete) {
      onEarnXp(XP_REWARDS.chapterComplete, 'অধ্যায় সম্পন্ন!');
    }
    if (profile.isAuthenticated) {
      void syncChapterToCloud(profile.id, subjectId, { ...ch, completed: becomingComplete }, idx);
    }
  };

  const openMaterial = (item: StudyMaterialItem) => {
    touchMaterialOpened(item.id);
    setReadingMaterial(item);
  };

  return (
    <div className="space-y-5 pb-24">
      {/* Hidden native file/camera inputs */}
      <input
        ref={syllabusPhotoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFileUpload(e, 'syllabus_photo')}
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => handleFileUpload(e, 'pdf')}
      />
      <input
        ref={lectureImageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFileUpload(e, 'image')}
      />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-bn text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            স্টাডি হাব — সিলেবাস, PDF ও লেকচার শিট
          </h1>
          <p className="font-bn text-xs text-[var(--text-muted)]">
            সিলেবাসের ছবি তুলুন, PDF বা লেকচার শিট আপলোড করে অ্যাপের ভেতরেই পড়ুন
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!proActive && (
            <span className="px-2.5 py-1.5 rounded-xl app-subtle font-mono-num text-[11px] font-semibold text-[var(--text-muted)]">
              Free: {subjects.length}/{FREE_LIMITS.maxSubjects} subj • {materials.length}/
              {FREE_LIMITS.maxMaterials} files
            </span>
          )}
          <button
            onClick={handleOpenAddSubject}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন সাবজেক্ট</span>
          </button>
        </div>
      </div>

      {/* Overall Syllabus Progress Bar */}
      <div className="app-card rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bn text-sm font-bold text-[var(--text-primary)]">
                মোট সিলেবাস প্রস্তুতি
              </p>
              <p className="font-bn text-xs text-[var(--text-muted)]">
                {doneChapters}/{totalChapters} টপিক সম্পন্ন • {materials.length}টি স্টাডি ফাইল সেভ করা
              </p>
            </div>
          </div>
          <span className="font-mono-num text-xl font-bold text-[var(--brand-emerald)]">
            {overallPct}%
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--brand-emerald)] transition-all duration-500"
            style={{ width: `${overallPct}%` }}
          />
        </div>
      </div>

      {/* Add Subject Form */}
      {showAddSubject && (
        <form onSubmit={handleAddSubject} className="app-card rounded-2xl p-4 space-y-3">
          <h3 className="font-bn text-sm font-bold text-[var(--text-primary)]">
            নতুন সাবজেক্ট ও পরীক্ষার তথ্য
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="সাবজেক্টের নাম (e.g., Operating Systems)"
              required
              className="rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
            />
            <input
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              placeholder="পরীক্ষার নাম (e.g., Midterm)"
              className="rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
            />
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
            />
          </div>
          <input
            value={chaptersText}
            onChange={(e) => setChaptersText(e.target.value)}
            placeholder="সিলেবাসের টপিকগুলো কমা দিয়ে লিখুন (e.g., Processes, Threads, Deadlocks)"
            className="w-full rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddSubject(false)}
              className="px-3 py-1.5 rounded-xl font-bn text-xs font-semibold app-subtle text-[var(--text-muted)] cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white cursor-pointer"
            >
              সেভ করুন
            </button>
          </div>
        </form>
      )}

      {/* Subject Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {subjects.map((sub) => {
          const active = activeSubject?.id === sub.id;
          return (
            <button
              key={sub.id}
              onClick={() => setSelectedSubjectId(sub.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer flex items-center gap-2 ${
                active
                  ? 'bg-[var(--brand-emerald)] text-white'
                  : 'app-card text-[var(--text-secondary)]'
              }`}
            >
              <span>{sub.name}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md font-mono-num text-[10px] ${
                  active ? 'bg-white/20 text-white' : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                }`}
              >
                {daysUntil(sub.examDate)}d
              </span>
            </button>
          );
        })}
      </div>

      {/* Empty State for Brand-New Student (Zero Fake Demo Data) */}
      {subjects.length === 0 && !showAddSubject && (
        <div className="app-card rounded-2xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] flex items-center justify-center mx-auto">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bn text-base font-bold text-[var(--text-primary)]">
              এখনো কোনো সাবজেক্ট যুক্ত করা হয়নি
            </h3>
            <p className="font-bn text-xs text-[var(--text-muted)] mt-1 max-w-md mx-auto">
              আপনার প্রথম সাবজেক্ট যোগ করে সিলেবাসের ছবি তুলুন, PDF লেকচার শিট রাখুন এবং অ্যাপের ভেতরেই ফোকাস টাইমারসহ পড়া শুরু করুন।
            </p>
          </div>
          <button
            onClick={handleOpenAddSubject}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>প্রথম সাবজেক্ট যোগ করুন</span>
          </button>
        </div>
      )}

      {/* Active Subject Workspace: 2 Columns (Left: Syllabus Topics | Right: PDF/Photos/Notes Vault) */}
      {activeSubject && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Syllabus Topics Checklist */}
          <div className="lg:col-span-5 app-card rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  {activeSubject.name}
                </h2>
                <p className="text-xs text-[var(--text-muted)] flex items-center gap-1 mt-0.5">
                  <Calendar className="w-3.5 h-3.5 text-[var(--brand-gold)]" />
                  <span>
                    {activeSubject.examTitle} • {daysUntil(activeSubject.examDate)} দিন বাকি
                  </span>
                </p>
              </div>
              <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)]">
                {activeSubject.chapters.filter((c) => c.completed).length}/
                {activeSubject.chapters.length}
              </span>
            </div>

            {/* Chapters list */}
            <div className="space-y-1.5">
              {activeSubject.chapters.map((ch, chIdx) => (
                <button
                  key={ch.id}
                  onClick={() => handleToggleChapter(activeSubject.id, ch, chIdx)}
                  className="w-full flex items-center gap-2.5 p-2.5 rounded-xl app-subtle hover:border-[var(--brand-emerald)] text-left transition cursor-pointer"
                >
                  <span
                    className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border transition ${
                      ch.completed
                        ? 'bg-[var(--brand-emerald)] border-[var(--brand-emerald)] text-white'
                        : 'border-[var(--text-muted)]'
                    }`}
                  >
                    {ch.completed && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      ch.completed
                        ? 'line-through text-[var(--text-muted)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {ch.title}
                  </span>
                </button>
              ))}
            </div>

            {/* Inline Add Topic */}
            <form onSubmit={handleAddTopic} className="flex items-center gap-2 pt-1">
              <input
                value={newTopicText}
                onChange={(e) => setNewTopicText(e.target.value)}
                placeholder="নতুন টপিক / অধ্যায় লিখুন..."
                className="flex-1 rounded-xl px-3 py-2 text-xs app-subtle text-[var(--text-primary)] font-bn"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-xl font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white cursor-pointer"
              >
                + যোগ
              </button>
            </form>
          </div>

          {/* Right: Study Materials Library (PDFs, Syllabus Photos, Lecture Sheets, Notes) */}
          <div className="lg:col-span-7 app-card rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bn text-base font-bold text-[var(--text-primary)]">
                  স্টাডি ম্যাটেরিয়াল ও ইন-অ্যাপ রিডার
                </h2>
                <p className="font-bn text-xs text-[var(--text-muted)]">
                  ফাইলগুলো অফলাইনে সেভ থাকে — ক্লিক করেই ফোকাস টাইমারসহ পড়ুন
                </p>
              </div>
            </div>

            {/* 4 Real Upload / Create Action Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                onClick={() => syllabusPhotoInputRef.current?.click()}
                className="p-3 rounded-xl app-subtle hover:border-[var(--brand-emerald)] flex flex-col items-center gap-1.5 text-center transition cursor-pointer"
              >
                <Camera className="w-5 h-5 text-[var(--brand-emerald)]" />
                <span className="font-bn text-[11px] font-bold text-[var(--text-primary)]">
                  সিলেবাস ছবি
                </span>
              </button>

              <button
                onClick={() => pdfInputRef.current?.click()}
                className="p-3 rounded-xl app-subtle hover:border-[var(--brand-emerald)] flex flex-col items-center gap-1.5 text-center transition cursor-pointer"
              >
                <Upload className="w-5 h-5 text-rose-500" />
                <span className="font-bn text-[11px] font-bold text-[var(--text-primary)]">
                  PDF / শিট
                </span>
              </button>

              <button
                onClick={() => lectureImageInputRef.current?.click()}
                className="p-3 rounded-xl app-subtle hover:border-[var(--brand-emerald)] flex flex-col items-center gap-1.5 text-center transition cursor-pointer"
              >
                <ImageIcon className="w-5 h-5 text-[var(--brand-gold)]" />
                <span className="font-bn text-[11px] font-bold text-[var(--text-primary)]">
                  হ্যান্ডনোট ছবি
                </span>
              </button>

              <button
                onClick={() => setShowNoteForm((v) => !v)}
                className="p-3 rounded-xl app-subtle hover:border-[var(--brand-emerald)] flex flex-col items-center gap-1.5 text-center transition cursor-pointer"
              >
                <PenLine className="w-5 h-5 text-indigo-500" />
                <span className="font-bn text-[11px] font-bold text-[var(--text-primary)]">
                  নোট লিখুন
                </span>
              </button>
            </div>

            {/* Inline Create Text Note Form */}
            {showNoteForm && (
              <form onSubmit={handleCreateNote} className="p-3.5 rounded-xl app-subtle space-y-2.5">
                <input
                  required
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="নোটের শিরোনাম (e.g., Chapter 3 Important Formulas)"
                  className="w-full rounded-xl px-3 py-2 text-xs bg-[var(--bg-card)] border border-[var(--border-card)] text-[var(--text-primary)] font-bn"
                />
                <textarea
                  rows={4}
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="এখানে আপনার নোট লিখুন..."
                  className="w-full rounded-xl px-3 py-2 text-xs bg-[var(--bg-card)] border border-[var(--border-card)] text-[var(--text-primary)] font-bn"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNoteForm(false)}
                    className="px-3 py-1.5 rounded-lg font-bn text-xs text-[var(--text-muted)] cursor-pointer"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white cursor-pointer"
                  >
                    নোট সেভ করুন
                  </button>
                </div>
              </form>
            )}

            {/* Uploaded Files & Notes List */}
            {subjectMaterials.length === 0 ? (
              <div className="py-8 text-center app-subtle rounded-xl space-y-1">
                <BookOpen className="w-7 h-7 text-[var(--text-muted)] mx-auto opacity-50" />
                <p className="font-bn text-xs font-semibold text-[var(--text-secondary)]">
                  এই সাবজেক্টে এখনো কোনো PDF, সিলেবাস ছবি বা নোট নেই।
                </p>
                <p className="font-bn text-[11px] text-[var(--text-muted)]">
                  উপরের বাটন থেকে আপলোড করে সরাসরি এখানেই পড়ুন।
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {subjectMaterials.map((item) => {
                  const badgeMap: Record<MaterialType, { label: string; cls: string }> = {
                    pdf: { label: 'PDF', cls: 'bg-rose-500/15 text-rose-600 dark:text-rose-400' },
                    syllabus_photo: {
                      label: 'সিলেবাস ছবি',
                      cls: 'bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)]',
                    },
                    image: {
                      label: 'নোট ছবি',
                      cls: 'bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]',
                    },
                    note: {
                      label: 'টেক্সট নোট',
                      cls: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
                    },
                  };
                  const badge = badgeMap[item.type];

                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2.5 p-3 rounded-xl app-subtle hover:border-[var(--brand-emerald)] transition"
                    >
                      <button
                        onClick={() => openMaterial(item)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-xl bg-[var(--bg-card)] border border-[var(--border-card)] flex items-center justify-center shrink-0">
                          {item.type === 'pdf' || item.type === 'note' ? (
                            <FileText className="w-4 h-4 text-[var(--brand-emerald)]" />
                          ) : (
                            <ImageIcon className="w-4 h-4 text-[var(--brand-gold)]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                            {item.title}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className={`px-2 py-0.5 rounded-md font-bn text-[10px] font-bold ${badge.cls}`}>
                              {badge.label}
                            </span>
                            <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                              {formatFileSize(item.fileSize)}
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => openMaterial(item)}
                          className="px-3 py-1.5 rounded-lg font-bn text-xs font-bold bg-[var(--brand-emerald)] text-white cursor-pointer"
                        >
                          পড়ুন
                        </button>
                        <button
                          onClick={() => handleDeleteMaterial(item)}
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full-Screen In-App PDF / Image / Note Reader Modal with Live Pomodoro */}
      {readingMaterial && (
        <MaterialReaderModal
          material={readingMaterial}
          subjectName={activeSubject?.name ?? 'Study Material'}
          onClose={() => setReadingMaterial(null)}
          onShowToast={onShowToast}
        />
      )}
    </div>
  );
};
