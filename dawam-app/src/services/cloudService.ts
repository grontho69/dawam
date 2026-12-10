import { DhikrItem } from '../data/dhikrBank';
import { PrayerId, SalahBlockId } from './prayerEngine';
import { adminSupabase, isSupabaseConfigured, supabase } from './supabaseClient';
import {
  AppAnnouncement,
  DayHistoryRecord,
  getLocalDateString,
  ManagedUserRecord,
  PaymentRequest,
  PlanTier,
  PrayerStatus,
  StudyTask,
  SyllabusSubject,
  UserProfile,
} from '../store/useDawamStore';

/**
 * Real Production Supabase Cloud Service
 * - Student operations use isolated `supabase` client (`dawam-student-auth`)
 * - Admin operations use isolated `adminSupabase` client (`dawam-owner-admin-auth`)
 */

/* ================= PUBLIC / GLOBAL DATA (ANNOUNCEMENTS + CMS DHIKR) ================= */

export async function fetchGlobalConfigFromCloud(): Promise<{
  announcement: AppAnnouncement | null;
  dhikrs: DhikrItem[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { announcement: null, dhikrs: [] };
  }

  try {
    const [annRes, dhikrRes] = await Promise.all([
      supabase
        .from('app_announcements')
        .select('title, message, is_active, apk_version, apk_download_url')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('dhikr_bank')
        .select(
          'id, category, title_en, title_bn, arabic, bangla_pronunciation, bangla_meaning, english_meaning, reference, recommended_count'
        )
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    const announcement: AppAnnouncement | null = annRes.data
      ? {
          title: annRes.data.title,
          message: annRes.data.message,
          active: annRes.data.is_active,
          apkVersion: annRes.data.apk_version || '2.0.0',
          apkDownloadUrl: annRes.data.apk_download_url || '',
        }
      : null;

    const dhikrs: DhikrItem[] = (dhikrRes.data ?? []).map((row) => ({
      id: row.id,
      category: (row.category as DhikrItem['category']) || 'general',
      titleEn: row.title_en,
      titleBn: row.title_bn,
      arabic: row.arabic,
      banglaPronunciation: row.bangla_pronunciation,
      banglaMeaning: row.bangla_meaning,
      englishMeaning: row.english_meaning || row.title_en,
      reference: row.reference || 'Authentic',
      recommendedCount: row.recommended_count || 3,
    }));

    return { announcement, dhikrs };
  } catch {
    return { announcement: null, dhikrs: [] };
  }
}

/* ================= STUDENT CLOUD SYNC (PUSH & PULL) ================= */

export async function syncProfileToCloud(
  profile: UserProfile,
  prefs: {
    city: string;
    lat: number;
    lng: number;
    method: string;
    madhab: string;
    hijriOffset: number;
    wrapUpMinutes: number;
    dailyGoalMinutes: number;
    excusedMode: boolean;
  }
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase || !profile.isAuthenticated || profile.id.startsWith('local-')) {
    return { ok: false };
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: profile.fullName,
      institution: profile.institution,
      department: profile.department,
      semester_or_class: profile.semester,
      city: prefs.city,
      latitude: prefs.lat,
      longitude: prefs.lng,
      calculation_method: prefs.method,
      madhab: prefs.madhab,
      hijri_offset: prefs.hijriOffset,
      wrap_up_minutes: prefs.wrapUpMinutes,
      daily_goal_minutes: prefs.dailyGoalMinutes,
      excused_mode: prefs.excusedMode,
    })
    .eq('id', profile.id);

  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function syncTaskToCloud(userId: string, task: StudyTask): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !userId || userId.startsWith('local-')) return;
  await supabase.from('tasks').upsert(
    {
      id: task.id,
      user_id: userId,
      title: task.title,
      subject: task.subject,
      color: task.color,
      salah_block: task.block,
      duration_minutes: task.durationMinutes,
      priority: task.priority,
      completed: task.completed,
      completed_at: task.completedAt ?? null,
    },
    { onConflict: 'id' }
  );
}

export async function deleteTaskFromCloud(userId: string, taskId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !userId || userId.startsWith('local-')) return;
  await supabase.from('tasks').delete().eq('id', taskId).eq('user_id', userId);
}

export async function syncSubjectWithChaptersToCloud(
  userId: string,
  subject: SyllabusSubject
): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !userId || userId.startsWith('local-')) return;
  const { error } = await supabase.from('subjects').upsert(
    {
      id: subject.id,
      user_id: userId,
      name: subject.name,
      color_hex: subject.color,
      exam_title: subject.examTitle,
      exam_date: subject.examDate,
    },
    { onConflict: 'id' }
  );
  if (error) return;

  if (subject.chapters.length > 0) {
    await supabase.from('syllabus_chapters').upsert(
      subject.chapters.map((ch, idx) => ({
        id: ch.id,
        user_id: userId,
        subject_id: subject.id,
        title: ch.title,
        is_completed: ch.completed,
        sort_order: idx,
      })),
      { onConflict: 'id' }
    );
  }
}

export async function syncChapterToCloud(
  userId: string,
  subjectId: string,
  chapter: { id: string; title: string; completed: boolean },
  sortOrder = 0
): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !userId || userId.startsWith('local-')) return;
  await supabase.from('syllabus_chapters').upsert(
    {
      id: chapter.id,
      user_id: userId,
      subject_id: subjectId,
      title: chapter.title,
      is_completed: chapter.completed,
      sort_order: sortOrder,
    },
    { onConflict: 'id' }
  );
}

export async function syncSalahLogToCloud(
  userId: string,
  prayer: PrayerId,
  status: PrayerStatus
): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !userId || userId.startsWith('local-')) return;
  const today = getLocalDateString();
  await supabase.from('salah_logs').upsert(
    {
      user_id: userId,
      log_date: today,
      prayer_name: prayer,
      status,
    },
    { onConflict: 'user_id,log_date,prayer_name' }
  );
}

export async function syncFocusMinutesToCloud(
  userId: string,
  focusMinutes: number,
  sessionsCount: number
): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !userId || userId.startsWith('local-')) return;
  const today = getLocalDateString();
  await supabase.from('focus_sessions').upsert(
    {
      user_id: userId,
      log_date: today,
      focus_minutes: focusMinutes,
      sessions_count: sessionsCount,
    },
    { onConflict: 'user_id,log_date' }
  );
}

/**
 * Pulls all user-owned tasks, subjects/chapters, today's salah & focus logs,
 * 30-day history, and payment requests from Supabase on login & window focus.
 */
export async function pullUserCloudData(userId: string): Promise<{
  tasks: StudyTask[];
  subjects: SyllabusSubject[];
  todayPrayers: Partial<Record<PrayerId, PrayerStatus>>;
  todayFocusMinutes: number;
  todaySessionsCount: number;
  history: DayHistoryRecord[];
  paymentRequests: PaymentRequest[];
}> {
  if (!isSupabaseConfigured || !supabase || !userId || userId.startsWith('local-')) {
    return {
      tasks: [],
      subjects: [],
      todayPrayers: {},
      todayFocusMinutes: 0,
      todaySessionsCount: 0,
      history: [],
      paymentRequests: [],
    };
  }

  const today = getLocalDateString();
  const thirtyDaysAgo = getLocalDateString(new Date(Date.now() - 30 * 86400000));

  const [tasksRes, subjectsRes, chaptersRes, salahRes, focusRes, payRes] = await Promise.all([
    supabase
      .from('tasks')
      .select('id, title, subject, color, salah_block, duration_minutes, priority, completed, completed_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(200),
    supabase
      .from('subjects')
      .select('id, name, color_hex, exam_title, exam_date')
      .eq('user_id', userId)
      .is('deleted_at', null)
      .order('created_at', { ascending: true }),
    supabase
      .from('syllabus_chapters')
      .select('id, subject_id, title, is_completed, sort_order')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true }),
    supabase
      .from('salah_logs')
      .select('log_date, prayer_name, status')
      .eq('user_id', userId)
      .gte('log_date', thirtyDaysAgo),
    supabase
      .from('focus_sessions')
      .select('log_date, focus_minutes, sessions_count')
      .eq('user_id', userId)
      .gte('log_date', thirtyDaysAgo),
    supabase
      .from('payment_requests')
      .select('id, user_id, request_type, plan_requested, amount_bdt, sender_phone, transaction_id, waqf_reason, status, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  const tasks: StudyTask[] = (tasksRes.data ?? []).map((t) => ({
    id: t.id,
    title: t.title,
    subject: t.subject || 'General',
    color: t.color || '#0B6B53',
    block: (t.salah_block as SalahBlockId) || 'dhuhr_asr',
    durationMinutes: t.duration_minutes || 30,
    priority: (t.priority as StudyTask['priority']) || 'medium',
    completed: Boolean(t.completed),
    completedAt: t.completed_at ?? undefined,
  }));

  const chaptersBySubject = new Map<string, { id: string; title: string; completed: boolean }[]>();
  for (const ch of chaptersRes.data ?? []) {
    const arr = chaptersBySubject.get(ch.subject_id) ?? [];
    arr.push({ id: ch.id, title: ch.title, completed: Boolean(ch.is_completed) });
    chaptersBySubject.set(ch.subject_id, arr);
  }

  const subjects: SyllabusSubject[] = (subjectsRes.data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    color: s.color_hex || '#0B6B53',
    examTitle: s.exam_title || `${s.name} Exam`,
    examDate: s.exam_date || getLocalDateString(new Date(Date.now() + 14 * 86400000)),
    chapters: chaptersBySubject.get(s.id) ?? [],
  }));

  const todayPrayers: Partial<Record<PrayerId, PrayerStatus>> = {};
  const historyMap = new Map<string, DayHistoryRecord>();

  for (const row of salahRes.data ?? []) {
    const d = row.log_date as string;
    const st = row.status as PrayerStatus;
    if (d === today) {
      todayPrayers[row.prayer_name as PrayerId] = st;
    } else if (st === 'jamaat' || st === 'alone' || st === 'excused') {
      const existing = historyMap.get(d) ?? {
        date: d,
        prayersLogged: 0,
        focusMinutes: 0,
        tasksCompleted: 0,
      };
      existing.prayersLogged = Math.min(5, existing.prayersLogged + 1);
      historyMap.set(d, existing);
    }
  }

  let todayFocusMinutes = 0;
  let todaySessionsCount = 0;
  for (const row of focusRes.data ?? []) {
    const d = row.log_date as string;
    if (d === today) {
      todayFocusMinutes = Number(row.focus_minutes || 0);
      todaySessionsCount = Number(row.sessions_count || 0);
    } else {
      const existing = historyMap.get(d) ?? {
        date: d,
        prayersLogged: 0,
        focusMinutes: 0,
        tasksCompleted: 0,
      };
      existing.focusMinutes = Number(row.focus_minutes || 0);
      historyMap.set(d, existing);
    }
  }

  const history = Array.from(historyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  const paymentRequests: PaymentRequest[] = (payRes.data ?? []).map((r) => ({
    id: r.id,
    userId: r.user_id,
    userName: '',
    userEmail: '',
    type: r.request_type as PaymentRequest['type'],
    planRequested: r.plan_requested as PlanTier,
    amountBdt: Number(r.amount_bdt || 0),
    senderPhone: r.sender_phone ?? undefined,
    transactionId: r.transaction_id ?? undefined,
    waqfReason: r.waqf_reason ?? undefined,
    status: r.status as PaymentRequest['status'],
    createdAt: r.created_at,
  }));

  return {
    tasks,
    subjects,
    todayPrayers,
    todayFocusMinutes,
    todaySessionsCount,
    history,
    paymentRequests,
  };
}

export async function submitPaymentRequestToCloud(
  userId: string,
  payload: {
    type: 'bkash' | 'nagad' | 'waqf';
    planRequested: PlanTier;
    amountBdt: number;
    senderPhone?: string;
    transactionId?: string;
    waqfReason?: string;
  }
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase || !userId || userId.startsWith('local-')) {
    return {
      ok: false,
      error: 'পেমেন্ট বা Waqf আবেদন জমা দিতে আগে লগইন করুন।',
    };
  }

  const { error } = await supabase.from('payment_requests').insert({
    user_id: userId,
    request_type: payload.type,
    plan_requested: payload.planRequested,
    amount_bdt: payload.amountBdt,
    sender_phone: payload.senderPhone || null,
    transaction_id: payload.transactionId || null,
    waqf_reason: payload.waqfReason || null,
    status: 'pending',
  });

  return error ? { ok: false, error: error.message } : { ok: true };
}

/* ================= REWARDS & LIVE DAILY LEADERBOARD (MIGRATION 004) ================= */

export const WAQF_GIFT_PREFIX = '[WAQF_GIFT]';

export interface DailyLeaderboardEntry {
  userId: string;
  displayName: string;
  institution: string;
  prayersToday: number;
  focusMinutesToday: number;
  barakahXp: number;
}

export async function syncRewardsToCloud(
  userId: string,
  payload: {
    barakahXp: number;
    streakFreezes: number;
    unlockedSceneries: string[];
    activeScenery: string;
    leaderboardVisible: boolean;
  }
): Promise<{ ok: boolean }> {
  if (!isSupabaseConfigured || !supabase || !userId || userId.startsWith('local-')) {
    return { ok: false };
  }
  try {
    const { error } = await supabase
      .from('profiles')
      .update({
        barakah_xp: payload.barakahXp,
        streak_freezes: payload.streakFreezes,
        unlocked_sceneries: payload.unlockedSceneries,
        active_scenery: payload.activeScenery,
        leaderboard_visible: payload.leaderboardVisible,
      })
      .eq('id', userId);
    return { ok: !error };
  } catch {
    return { ok: false };
  }
}

export async function fetchDailyLeaderboard(
  dateStr: string = getLocalDateString()
): Promise<{
  entries: DailyLeaderboardEntry[];
  needsMigration?: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { entries: [] };
  }
  try {
    const { data, error } = await supabase.rpc('get_daily_leaderboard', {
      p_date: dateStr,
    });
    if (error) {
      const msg = error.message || '';
      const missingRpc =
        msg.includes('get_daily_leaderboard') ||
        msg.includes('does not exist') ||
        msg.includes('Could not find the function');
      return {
        entries: [],
        needsMigration: missingRpc,
        error: missingRpc ? undefined : msg,
      };
    }
    const entries: DailyLeaderboardEntry[] = (Array.isArray(data) ? data : []).map((row) => ({
      userId: String(row.user_id),
      displayName: String(row.display_name || 'Dawam Student'),
      institution: String(row.institution || ''),
      prayersToday: Number(row.prayers_today || 0),
      focusMinutesToday: Number(row.focus_minutes_today || 0),
      barakahXp: Number(row.barakah_xp || 0),
    }));
    return { entries };
  } catch {
    return { entries: [] };
  }
}

/* ================= OWNER ADMIN LIVE DB OPERATIONS (USES ISOLATED `adminSupabase`) ================= */

export async function adminFetchLiveDashboard(page = 1, pageSize = 50): Promise<{
  users: ManagedUserRecord[];
  totalUsers: number;
  payments: PaymentRequest[];
  dhikrs: DhikrItem[];
  announcement: AppAnnouncement | null;
  error?: string;
}> {
  if (!isSupabaseConfigured || !adminSupabase) {
    return { users: [], totalUsers: 0, payments: [], dhikrs: [], announcement: null };
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const [usersRes, payRes, dhikrRes, annRes] = await Promise.all([
    adminSupabase
      .from('profiles')
      .select('id, full_name, email, institution, plan_tier, role, created_at, active_device_label', {
        count: 'exact',
      })
      .order('created_at', { ascending: false })
      .range(from, to),
    adminSupabase
      .from('payment_requests')
      .select(
        'id, user_id, request_type, plan_requested, amount_bdt, sender_phone, transaction_id, waqf_reason, status, created_at, profiles!payment_requests_user_id_fkey(full_name, email)'
      )
      .order('created_at', { ascending: false })
      .limit(100),
    adminSupabase
      .from('dhikr_bank')
      .select(
        'id, category, title_en, title_bn, arabic, bangla_pronunciation, bangla_meaning, english_meaning, reference, recommended_count'
      )
      .order('created_at', { ascending: false })
      .limit(100),
    adminSupabase
      .from('app_announcements')
      .select('title, message, is_active, apk_version, apk_download_url')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (usersRes.error) {
    return {
      users: [],
      totalUsers: 0,
      payments: [],
      dhikrs: [],
      announcement: null,
      error: usersRes.error.message,
    };
  }

  const users: ManagedUserRecord[] = (usersRes.data ?? []).map((u) => ({
    id: u.id,
    fullName: u.full_name || 'Student',
    email: u.email || '',
    institution: u.institution || '',
    planTier: (u.plan_tier as PlanTier) || 'free',
    role: u.role === 'admin' ? 'admin' : 'student',
    joinedAt: (u.created_at || '').slice(0, 10),
    focusMinutesWeek: 0,
    activeDeviceLabel: u.active_device_label ?? null,
  }));

  const payments: PaymentRequest[] = (payRes.data ?? []).map((r) => {
    const prof = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
    return {
      id: r.id,
      userId: r.user_id,
      userName: prof?.full_name || 'Student',
      userEmail: prof?.email || '',
      type: r.request_type as PaymentRequest['type'],
      planRequested: r.plan_requested as PlanTier,
      amountBdt: Number(r.amount_bdt || 0),
      senderPhone: r.sender_phone ?? undefined,
      transactionId: r.transaction_id ?? undefined,
      waqfReason: r.waqf_reason ?? undefined,
      status: r.status as PaymentRequest['status'],
      createdAt: r.created_at,
    };
  });

  const dhikrs: DhikrItem[] = (dhikrRes.data ?? []).map((row) => ({
    id: row.id,
    category: (row.category as DhikrItem['category']) || 'general',
    titleEn: row.title_en,
    titleBn: row.title_bn,
    arabic: row.arabic,
    banglaPronunciation: row.bangla_pronunciation,
    banglaMeaning: row.bangla_meaning,
    englishMeaning: row.english_meaning || row.title_en,
    reference: row.reference || 'Authentic',
    recommendedCount: row.recommended_count || 3,
  }));

  const announcement: AppAnnouncement | null = annRes.data
    ? {
        title: annRes.data.title,
        message: annRes.data.message,
        active: annRes.data.is_active,
        apkVersion: annRes.data.apk_version || '2.0.0',
        apkDownloadUrl: annRes.data.apk_download_url || '',
      }
    : null;

  return {
    users,
    totalUsers: usersRes.count ?? users.length,
    payments,
    dhikrs,
    announcement,
  };
}

export async function adminReviewPaymentInCloud(
  reqId: string,
  userId: string,
  planRequested: PlanTier,
  decision: 'approved' | 'rejected'
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !adminSupabase) {
    return { ok: false, error: 'Admin Supabase client not configured.' };
  }

  const { data: sessionData } = await adminSupabase.auth.getSession();
  const adminUid = sessionData.session?.user?.id;
  if (!adminUid) {
    return { ok: false, error: 'Admin সেশন এক্সপায়ার্ড! পুনরায় Admin লগইন করুন।' };
  }

  // Strictly check `.select('id')` so silent 0-row RLS rejections are caught immediately!
  const { data: updatedReq, error: reqErr } = await adminSupabase
    .from('payment_requests')
    .update({
      status: decision,
      reviewed_by: adminUid,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', reqId)
    .select('id, waqf_reason');

  if (reqErr) return { ok: false, error: reqErr.message };
  if (!updatedReq || updatedReq.length === 0) {
    return {
      ok: false,
      error: 'পেমেন্ট আপডেট হয়নি (RLS permission denied)। Admin হিসেবে পুনরায় লগইন করুন।',
    };
  }

  // Waqf GIFT pledges (donor gifting a scholarship) must NEVER change the donor's own plan
  const isGiftPledge = String(updatedReq[0]?.waqf_reason ?? '').startsWith(WAQF_GIFT_PREFIX);

  if (decision === 'approved' && !isGiftPledge) {
    const { data: updatedProf, error: profErr } = await adminSupabase
      .from('profiles')
      .update({ plan_tier: planRequested })
      .eq('id', userId)
      .select('id');

    if (profErr) return { ok: false, error: profErr.message };
    if (!updatedProf || updatedProf.length === 0) {
      return {
        ok: false,
        error: 'ইউজারের প্ল্যান আপডেট হয়নি (RLS blocked)।',
      };
    }
  }

  return { ok: true };
}

export async function adminUpdateUserPlanInCloud(
  userId: string,
  planTier: PlanTier
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !adminSupabase) return { ok: false };
  const { data, error } = await adminSupabase
    .from('profiles')
    .update({ plan_tier: planTier })
    .eq('id', userId)
    .select('id');
  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: 'প্ল্যান আপডেট হয়নি — Admin সেশন চেক করুন।' };
  }
  return { ok: true };
}

export async function adminPublishAnnouncementInCloud(
  ann: AppAnnouncement
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !adminSupabase) return { ok: false };
  const { data: sessionData } = await adminSupabase.auth.getSession();
  const { error } = await adminSupabase.from('app_announcements').insert({
    title: ann.title,
    message: ann.message,
    is_active: ann.active,
    apk_version: ann.apkVersion,
    apk_download_url: ann.apkDownloadUrl,
    created_by: sessionData.session?.user?.id ?? null,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function adminInsertDhikrInCloud(
  item: Omit<DhikrItem, 'id'>
): Promise<{ ok: boolean; id?: string; error?: string }> {
  if (!isSupabaseConfigured || !adminSupabase) return { ok: false };
  const { data, error } = await adminSupabase
    .from('dhikr_bank')
    .insert({
      category: item.category,
      title_en: item.titleEn,
      title_bn: item.titleBn,
      arabic: item.arabic,
      bangla_pronunciation: item.banglaPronunciation,
      bangla_meaning: item.banglaMeaning,
      english_meaning: item.englishMeaning,
      reference: item.reference,
      recommended_count: item.recommendedCount,
      is_active: true,
    })
    .select('id')
    .single();
  return error ? { ok: false, error: error.message } : { ok: true, id: data?.id };
}

export async function adminDeleteDhikrInCloud(id: string): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !adminSupabase) return { ok: false };
  const { error } = await adminSupabase.from('dhikr_bank').delete().eq('id', id);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function adminDeleteUserInCloud(
  targetUserId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !adminSupabase) {
    return { ok: false, error: 'Admin Supabase client not configured.' };
  }
  const { error } = await adminSupabase.rpc('admin_delete_user', {
    p_target_user_id: targetUserId,
  });
  if (error) {
    if (error.message.includes('admin_delete_user')) {
      return {
        ok: false,
        error: 'Supabase SQL Editor-এ 006_admin_delete_user.sql রান করে নিন।',
      };
    }
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
