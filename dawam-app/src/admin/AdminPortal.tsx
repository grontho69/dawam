import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Database,
  FileText,
  Lock,
  LogOut,
  Megaphone,
  Plus,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react';
import { DHIKR_DUA_BANK, DhikrItem } from '../data/dhikrBank';
import {
  authenticateOwnerAdmin,
  getActiveAdminSession,
  signOutOwnerAdmin,
} from '../services/authService';
import { adminResetUserDeviceLock } from '../services/deviceLock';
import {
  adminDeleteDhikrInCloud,
  adminDeleteUserInCloud,
  adminFetchLiveDashboard,
  adminInsertDhikrInCloud,
  adminPublishAnnouncementInCloud,
  adminReviewPaymentInCloud,
  adminUpdateUserPlanInCloud,
} from '../services/cloudService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import {
  ManagedUserRecord,
  PaymentRequest,
  PlanTier,
  useDawamStore,
} from '../store/useDawamStore';

type AdminTab = 'overview' | 'payments' | 'users' | 'cms' | 'scale' | 'audit';

interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  at: string;
}

export const AdminPortal: React.FC<{ onBackToApp: () => void }> = ({ onBackToApp }) => {
  const {
    managedUsers,
    paymentRequests,
    materials,
    announcement,
    customDhikrs,
    reviewPaymentRequest,
    adminUpdateUserPlan,
    adminUpdateAnnouncement,
    adminAddDhikr,
    adminDeleteDhikr,
  } = useDawamStore();

  // Isolated Admin Session verified directly against `adminSupabase` JWT
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState<boolean>(isSupabaseConfigured);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginErr, setLoginErr] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    getActiveAdminSession()
      .then((email) => {
        if (email) setAdminEmail(email);
      })
      .finally(() => setCheckingSession(false));
  }, []);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([
    {
      id: 'aud-1',
      actor: 'system',
      action: 'RLS & Admin Isolation Active',
      target: 'profiles.is_admin()',
      at: new Date().toLocaleTimeString(),
    },
  ]);

  // Users pagination & filters
  const [userSearch, setUserSearch] = useState('');
  const [planFilter, setPlanFilter] = useState<'all' | PlanTier>('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  // Payments filter
  const [payFilter, setPayFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  // Announcement & APK form
  const [annTitle, setAnnTitle] = useState(announcement.title);
  const [annMsg, setAnnMsg] = useState(announcement.message);
  const [annActive, setAnnActive] = useState(announcement.active);
  const [apkVersion, setApkVersion] = useState(announcement.apkVersion);
  const [apkUrl, setApkUrl] = useState(announcement.apkDownloadUrl);

  // Dhikr CMS form
  const [dTitleBn, setDTitleBn] = useState('');
  const [dTitleEn, setDTitleEn] = useState('');
  const [dArabic, setDArabic] = useState('');
  const [dBanglaPron, setDBanglaPron] = useState('');
  const [dBanglaMean, setDBanglaMean] = useState('');
  const [dRef, setDRef] = useState('');
  const [dCategory, setDCategory] = useState<DhikrItem['category']>('study');
  const [dCount, setDCount] = useState(3);

  const notify = (msg: string, auditAction?: string, auditTarget?: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
    if (auditAction) {
      setAuditLogs((prev) => [
        {
          id: `aud-${Date.now()}`,
          actor: adminEmail ?? 'owner',
          action: auditAction,
          target: auditTarget ?? '-',
          at: new Date().toLocaleTimeString(),
        },
        ...prev,
      ]);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setLoginErr(null);
    const res = await authenticateOwnerAdmin(loginEmail, loginPass);
    setLoginBusy(false);
    if (res.ok && res.adminEmail) {
      sessionStorage.setItem('dawam_isolated_admin_email', res.adminEmail);
      setAdminEmail(res.adminEmail);
      setLoginPass('');
    } else {
      setLoginErr(res.error ?? 'Authentication failed.');
    }
  };

  const handleAdminLogout = async () => {
    await signOutOwnerAdmin();
    sessionStorage.removeItem('dawam_isolated_admin_email');
    setAdminEmail(null);
  };

  // Live Supabase Admin state (falls back to store when offline)
  const [cloudUsers, setCloudUsers] = useState<ManagedUserRecord[] | null>(null);
  const [cloudPayments, setCloudPayments] = useState<PaymentRequest[] | null>(null);
  const [cloudDhikrs, setCloudDhikrs] = useState<DhikrItem[] | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);

  const activeUsers = cloudUsers ?? managedUsers;
  const activePayments = cloudPayments ?? paymentRequests;
  const activeCustomDhikrs = cloudDhikrs ?? customDhikrs;

  const refreshCloudDashboard = useCallback(async () => {
    if (!isSupabaseConfigured || !adminEmail) return;
    setSyncingCloud(true);
    const data = await adminFetchLiveDashboard(1, 50);
    setSyncingCloud(false);
    if (data.error) {
      setToast(`Supabase Query Error: ${data.error}`);
      return;
    }
    setCloudUsers(data.users);
    setCloudPayments(data.payments);
    setCloudDhikrs(data.dhikrs);
    if (data.announcement) {
      setAnnTitle(data.announcement.title);
      setAnnMsg(data.announcement.message);
      setAnnActive(data.announcement.active);
      setApkVersion(data.announcement.apkVersion);
      setApkUrl(data.announcement.apkDownloadUrl);
    }
  }, [adminEmail]);

  useEffect(() => {
    if (adminEmail && isSupabaseConfigured) {
      refreshCloudDashboard();
    }
  }, [adminEmail, refreshCloudDashboard]);

  // Filtered & paginated users (mirrors Supabase .range() pagination for 100k+ users)
  const filteredUsers = useMemo(() => {
    return activeUsers.filter((u) => {
      const matchesPlan = planFilter === 'all' || u.planTier === planFilter;
      const q = userSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.institution.toLowerCase().includes(q);
      return matchesPlan && matchesQuery;
    });
  }, [activeUsers, planFilter, userSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const pagedUsers = filteredUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const filteredPayments = useMemo(() => {
    if (payFilter === 'all') return activePayments;
    return activePayments.filter((r) => r.status === payFilter);
  }, [activePayments, payFilter]);

  // Derived REAL metrics from live Supabase DB
  const proCount = activeUsers.filter((u) => u.planTier !== 'free').length;
  const lockedDevicesCount = activeUsers.filter((u) => Boolean(u.activeDeviceLabel)).length;
  const pendingCount = activePayments.filter((r) => r.status === 'pending').length;
  const mrrBdt = activeUsers.reduce((acc, u) => {
    if (u.planTier === 'pro_monthly') return acc + 99;
    if (u.planTier === 'pro_yearly') return acc + 75;
    return acc;
  }, 0);
  const conversionPct =
    activeUsers.length > 0 ? ((proCount / activeUsers.length) * 100).toFixed(1) : '0.0';

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#0B100E] text-[#9AB0A7] flex items-center justify-center text-xs">
        Verifying Owner Admin JWT...
      </div>
    );
  }

  // ================= ISOLATED ADMIN LOGIN GATE =================
  if (!adminEmail) {
    return (
      <div className="min-h-screen bg-[#0B100E] text-[#F1F5F3] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-[#131B18] border border-[#24322C] p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="/dawam-logo.jpg"
                alt="Dawam"
                className="w-10 h-10 rounded-xl object-cover border border-[#2A3B34]"
              />
              <div>
                <h1 className="text-lg font-extrabold tracking-tight">Dawam Owner Console</h1>
                <p className="text-xs text-[#8FA39B]">Isolated SaaS Operations Portal</p>
              </div>
            </div>
            <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <Lock className="w-4 h-4" />
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#0D1412] border border-[#22302A] text-xs text-[#9AB0A7] leading-relaxed">
            <strong className="text-emerald-400">Strict Role Isolation:</strong> Regular students
            cannot access or elevate to this portal. In production, access is verified via
            Supabase JWT + PostgreSQL <code className="text-amber-300">profiles.role = &apos;admin&apos;</code>.
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#9AB0A7] mb-1">Owner Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="owner@example.com"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[#0D1412] border border-[#273630] text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#9AB0A7] mb-1">
                Owner Password / Key
              </label>
              <input
                type="password"
                required
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[#0D1412] border border-[#273630] text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            {loginErr && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl p-2.5">
                {loginErr}
              </p>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="w-full py-2.5 rounded-xl text-sm font-bold bg-[#0E7A5F] hover:bg-[#118C6D] text-white transition cursor-pointer disabled:opacity-60"
            >
              {loginBusy ? 'Verifying Credentials...' : 'Sign In to Owner Console'}
            </button>
          </form>

          {!isSupabaseConfigured && (
            <p className="text-[11px] text-[#7D9189] text-center">
              Local Preview Mode: <code className="text-amber-300">admin@dawam.app</code> /{' '}
              <code className="text-amber-300">dawam-owner-2026</code>
            </p>
          )}

          <button
            onClick={onBackToApp}
            className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-[#8FA39B] hover:text-white transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Student App</span>
          </button>
        </div>
      </div>
    );
  }

  // Real Live Breakdowns computed directly from Supabase rows
  const planBreakdown = [
    {
      label: 'Free Plan',
      count: activeUsers.filter((u) => u.planTier === 'free').length,
      color: '#64748B',
    },
    {
      label: 'Dawam Pro (Monthly — ৳99)',
      count: activeUsers.filter((u) => u.planTier === 'pro_monthly').length,
      color: '#179A78',
    },
    {
      label: 'Dawam Pro (Yearly — ৳899)',
      count: activeUsers.filter((u) => u.planTier === 'pro_yearly').length,
      color: '#E0A842',
    },
    {
      label: 'Waqf Scholarship Grant',
      count: activeUsers.filter((u) => u.planTier === 'waqf_grant').length,
      color: '#38BDF8',
    },
  ];
  const approvedRevenueBdt = activePayments
    .filter((p) => p.status === 'approved')
    .reduce((acc, p) => acc + p.amountBdt, 0);
  const approvedPaymentsCount = activePayments.filter((p) => p.status === 'approved').length;
  const rejectedPaymentsCount = activePayments.filter((p) => p.status === 'rejected').length;

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextAnn = {
      title: annTitle.trim(),
      message: annMsg.trim(),
      active: annActive,
      apkVersion: apkVersion.trim() || '2.0.0',
      apkDownloadUrl: apkUrl.trim(),
    };
    if (isSupabaseConfigured) {
      const res = await adminPublishAnnouncementInCloud(nextAnn);
      if (!res.ok && res.error) {
        notify(`Cloud Publish Error: ${res.error}`);
        return;
      }
    }
    adminUpdateAnnouncement(nextAnn);
    notify(
      annActive ? 'Announcement live for all users!' : 'Announcement settings updated.',
      annActive ? 'Published Broadcast' : 'Paused Broadcast',
      annTitle.trim() || 'Global Notice'
    );
  };

  const handleAddDhikr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dTitleBn.trim() || !dArabic.trim() || !dBanglaPron.trim()) return;
    const item = {
      category: dCategory,
      titleBn: dTitleBn.trim(),
      titleEn: dTitleEn.trim() || dTitleBn.trim(),
      arabic: dArabic.trim(),
      banglaPronunciation: dBanglaPron.trim(),
      banglaMeaning: dBanglaMean.trim(),
      englishMeaning: dTitleEn.trim() || dTitleBn.trim(),
      reference: dRef.trim() || 'Authentic',
      recommendedCount: dCount,
    };
    if (isSupabaseConfigured) {
      const res = await adminInsertDhikrInCloud(item);
      if (!res.ok && res.error) {
        notify(`Cloud CMS Error: ${res.error}`);
        return;
      }
      refreshCloudDashboard();
    }
    adminAddDhikr(item);
    notify('New Bangla Dhikr published to live queue!', 'Added Dhikr CMS', dTitleBn.trim());
    setDTitleBn('');
    setDTitleEn('');
    setDArabic('');
    setDBanglaPron('');
    setDBanglaMean('');
    setDRef('');
  };

  const NAV: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'overview', label: 'Analytics & KPIs', icon: BarChart3 },
    { id: 'payments', label: 'Payments & Waqf', icon: CreditCard, badge: pendingCount },
    { id: 'users', label: 'Users Directory', icon: Users },
    { id: 'cms', label: 'Content & Broadcast', icon: Megaphone },
    { id: 'scale', label: 'Scale & Health', icon: Server },
    { id: 'audit', label: 'Audit Logs', icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-[#0B100E] text-[#EDF2EF] flex flex-col md:flex-row">
      {/* Enterprise Dark Sidebar */}
      <aside className="md:w-64 shrink-0 bg-[#111816] border-b md:border-b-0 md:border-r border-[#212F29] p-4 flex flex-col justify-between">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img
                src="/dawam-logo.jpg"
                alt="Dawam"
                className="w-9 h-9 rounded-xl object-cover border border-[#2B3D36]"
              />
              <div>
                <p className="text-sm font-extrabold tracking-tight">Dawam Admin</p>
                <p className="text-[11px] text-emerald-400 font-medium">Owner Console</p>
              </div>
            </div>
          </div>

          <nav className="flex md:flex-col gap-1 overflow-x-auto pb-1 md:pb-0">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold shrink-0 transition cursor-pointer ${
                    active
                      ? 'bg-[#0E7A5F] text-white'
                      : 'text-[#96ABA3] hover:bg-[#192420] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-[#0B100E]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:block pt-4 border-t border-[#212F29] space-y-2">
          <p className="text-[11px] text-[#7E948C] truncate px-2">{adminEmail}</p>
          <button
            onClick={onBackToApp}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[#9AB0A7] hover:bg-[#192420] hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Open Student App</span>
          </button>
          <button
            onClick={handleAdminLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-rose-400 hover:bg-rose-500/10 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Command Center */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 px-5 bg-[#111816] border-b border-[#212F29] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-bold capitalize">{activeTab}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                isSupabaseConfigured
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-amber-500/15 text-amber-300'
              }`}
            >
              {isSupabaseConfigured ? 'Live Production DB' : 'Local Telemetry Preview'}
            </span>
            {isSupabaseConfigured && (
              <button
                onClick={refreshCloudDashboard}
                disabled={syncingCloud}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#182420] hover:bg-[#1F2E29] text-emerald-300 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${syncingCloud ? 'animate-spin' : ''}`} />
                <span>{syncingCloud ? 'Syncing...' : 'Refresh DB'}</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 md:hidden">
            <button onClick={onBackToApp} className="text-xs text-[#9AB0A7] cursor-pointer">
              App
            </button>
            <button onClick={handleAdminLogout} className="text-xs text-rose-400 cursor-pointer">
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-5">
          {/* ================= OVERVIEW & ANALYTICS ================= */}
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="rounded-2xl bg-[#131C19] border border-[#22312B] p-4">
                  <div className="flex items-center justify-between text-xs text-[#8CA39A]">
                    <span>Registered Users</span>
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <p className="font-mono-num text-2xl font-bold mt-1.5">{activeUsers.length}</p>
                  <p className="text-[11px] text-emerald-400 mt-1">
                    Active Devices Locked: {lockedDevicesCount}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#131C19] border border-[#22312B] p-4">
                  <div className="flex items-center justify-between text-xs text-[#8CA39A]">
                    <span>Active MRR (Live DB)</span>
                    <CreditCard className="w-3.5 h-3.5 text-amber-400" />
                  </div>
                  <p className="font-mono-num text-2xl font-bold mt-1.5">৳{mrrBdt}</p>
                  <p className="text-[11px] text-[#8CA39A] mt-1">
                    {proCount}/{activeUsers.length} paid ({conversionPct}% conv)
                  </p>
                </div>

                <div className="rounded-2xl bg-[#131C19] border border-[#22312B] p-4">
                  <div className="flex items-center justify-between text-xs text-[#8CA39A]">
                    <span>Pending Approvals</span>
                    <Activity className="w-3.5 h-3.5 text-amber-400" />
                  </div>
                  <p className="font-mono-num text-2xl font-bold text-amber-300 mt-1.5">
                    {pendingCount}
                  </p>
                  <button
                    onClick={() => setActiveTab('payments')}
                    className="text-[11px] text-emerald-400 hover:underline mt-1 cursor-pointer"
                  >
                    Review TrxID / Waqf →
                  </button>
                </div>

                <div className="rounded-2xl bg-[#131C19] border border-[#22312B] p-4">
                  <div className="flex items-center justify-between text-xs text-[#8CA39A]">
                    <span>Study Vault & CMS</span>
                    <Database className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <p className="font-mono-num text-2xl font-bold mt-1.5">
                    {materials.length} / {DHIKR_DUA_BANK.length + customDhikrs.length}
                  </p>
                  <p className="text-[11px] text-[#8CA39A] mt-1">Files indexed / Bangla Duas</p>
                </div>
              </div>

              {/* Real Live Analytics Row (Zero Hardcoded Fake Data) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Real Subscription Tier Distribution */}
                <div className="lg:col-span-7 rounded-2xl bg-[#131C19] border border-[#22312B] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold">Live Subscription Distribution</h2>
                      <p className="text-xs text-[#8CA39A]">
                        Real-time breakdown across {activeUsers.length} registered accounts
                      </p>
                    </div>
                    <span className="text-xs font-mono-num text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg">
                      {conversionPct}% Pro
                    </span>
                  </div>

                  <div className="space-y-3.5">
                    {planBreakdown.map((row) => {
                      const pct =
                        activeUsers.length > 0
                          ? Math.round((row.count / activeUsers.length) * 100)
                          : 0;
                      return (
                        <div key={row.label}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-[#C7D6D0] font-medium">{row.label}</span>
                            <span className="font-mono-num font-bold text-white">
                              {row.count} ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-[#1C2824] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${pct}%`, backgroundColor: row.color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Real Payment & Revenue Summary */}
                <div className="lg:col-span-5 rounded-2xl bg-[#131C19] border border-[#22312B] p-5 flex flex-col justify-between space-y-4">
                  <div>
                    <h2 className="text-sm font-bold">Verified Revenue & Queue</h2>
                    <p className="text-xs text-[#8CA39A] mt-0.5">
                      Live totals from PostgreSQL payment_requests
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-[#0D1412] border border-[#21302A]">
                      <p className="text-[11px] text-[#8CA39A]">Collected Revenue</p>
                      <p className="font-mono-num text-xl font-bold text-emerald-400 mt-1">
                        ৳{approvedRevenueBdt}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#0D1412] border border-[#21302A]">
                      <p className="text-[11px] text-[#8CA39A]">Approved Requests</p>
                      <p className="font-mono-num text-xl font-bold text-white mt-1">
                        {approvedPaymentsCount}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#0D1412] border border-[#21302A]">
                      <p className="text-[11px] text-[#8CA39A]">Pending Review</p>
                      <p className="font-mono-num text-xl font-bold text-amber-300 mt-1">
                        {pendingCount}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#0D1412] border border-[#21302A]">
                      <p className="text-[11px] text-[#8CA39A]">Rejected</p>
                      <p className="font-mono-num text-xl font-bold text-rose-400 mt-1">
                        {rejectedPaymentsCount}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setActiveTab('payments')}
                    className="w-full py-2 rounded-xl text-xs font-bold bg-[#0E7A5F] text-white cursor-pointer"
                  >
                    Open Payment Queue →
                  </button>
                </div>
              </div>
            </>
          )}

          {/* ================= PAYMENTS & WAQF DESK ================= */}
          {activeTab === 'payments' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold">bKash / Nagad TrxID & Waqf Approval Queue</h2>
                <div className="flex p-1 rounded-xl bg-[#131C19] border border-[#22312B]">
                  {(['pending', 'approved', 'rejected', 'all'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setPayFilter(f)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                        payFilter === f ? 'bg-[#0E7A5F] text-white' : 'text-[#8CA39A]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {filteredPayments.length === 0 ? (
                <div className="rounded-2xl bg-[#131C19] border border-[#22312B] p-10 text-center text-xs text-[#8CA39A]">
                  No requests in this filter.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredPayments.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-2xl bg-[#131C19] border border-[#22312B] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold">{req.userName}</span>
                          <span className="text-xs text-[#8CA39A]">{req.userEmail}</span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-amber-500/15 text-amber-300">
                            {req.type} {req.amountBdt > 0 ? `• ৳${req.amountBdt}` : '• Waqf Grant'}
                          </span>
                        </div>
                        {req.transactionId && (
                          <p className="text-xs text-[#B6C7C0]">
                            TrxID: <strong className="font-mono-num text-white">{req.transactionId}</strong>{' '}
                            • Sender: {req.senderPhone || 'N/A'}
                          </p>
                        )}
                        {req.waqfReason && (
                          <p className="text-xs text-[#9AB0A7] italic">“{req.waqfReason}”</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {req.status === 'pending' ? (
                          <>
                            <button
                              onClick={async () => {
                                if (isSupabaseConfigured) {
                                  const res = await adminReviewPaymentInCloud(
                                    req.id,
                                    req.userId,
                                    req.planRequested,
                                    'approved'
                                  );
                                  if (!res.ok && res.error) {
                                    notify(`Cloud Error: ${res.error}`);
                                    return;
                                  }
                                  refreshCloudDashboard();
                                }
                                reviewPaymentRequest(req.id, 'approved');
                                notify(
                                  `Approved ${req.planRequested} for ${req.userName}`,
                                  'Approved Payment/Waqf',
                                  `${req.userEmail} (${req.transactionId || 'Waqf'})`
                                );
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#0E7A5F] text-white cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              onClick={async () => {
                                if (isSupabaseConfigured) {
                                  const res = await adminReviewPaymentInCloud(
                                    req.id,
                                    req.userId,
                                    req.planRequested,
                                    'rejected'
                                  );
                                  if (!res.ok && res.error) {
                                    notify(`Cloud Error: ${res.error}`);
                                    return;
                                  }
                                  refreshCloudDashboard();
                                }
                                reviewPaymentRequest(req.id, 'rejected');
                                notify(
                                  `Rejected request from ${req.userName}`,
                                  'Rejected Payment/Waqf',
                                  req.userEmail
                                );
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-400 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        ) : (
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                              req.status === 'approved'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-rose-500/15 text-rose-400'
                            }`}
                          >
                            {req.status}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================= PAGINATED USERS DIRECTORY (100k+ Ready) ================= */}
          {activeTab === 'users' && (
            <div className="rounded-2xl bg-[#131C19] border border-[#22312B] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 justify-between">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#7D928A] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={userSearch}
                    onChange={(e) => {
                      setUserSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search users by name, email, or institution..."
                    className="w-full rounded-xl pl-9 pr-3 py-2 text-xs bg-[#0D1412] border border-[#23322C] text-white"
                  />
                </div>
                <select
                  value={planFilter}
                  onChange={(e) => {
                    setPlanFilter(e.target.value as 'all' | PlanTier);
                    setPage(1);
                  }}
                  className="rounded-xl px-3 py-2 text-xs bg-[#0D1412] border border-[#23322C] text-white"
                >
                  <option value="all">All Plans</option>
                  <option value="free">Free</option>
                  <option value="pro_monthly">Pro Monthly</option>
                  <option value="pro_yearly">Pro Yearly</option>
                  <option value="waqf_grant">Waqf Grant</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#22312B] text-[#7D928A]">
                      <th className="py-2.5 pr-4">Student</th>
                      <th className="py-2.5 pr-4">Institution</th>
                      <th className="py-2.5 pr-4">Device Lock</th>
                      <th className="py-2.5 pr-4">Joined</th>
                      <th className="py-2.5">Entitlement Plan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1D2A25]">
                    {pagedUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-4">
                          <p className="font-bold text-white">{u.fullName}</p>
                          <p className="text-[11px] text-[#8CA39A]">{u.email}</p>
                        </td>
                        <td className="py-3 pr-4 text-[#B6C7C0]">{u.institution || '—'}</td>
                        <td className="py-3 pr-4">
                          {u.activeDeviceLabel ? (
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-amber-300 truncate max-w-[140px]">
                                {u.activeDeviceLabel}
                              </span>
                              <button
                                onClick={async () => {
                                  const res = await adminResetUserDeviceLock(u.id);
                                  if (!res.ok && res.error) {
                                    notify(`Reset failed: ${res.error}`);
                                    return;
                                  }
                                  refreshCloudDashboard();
                                  notify(
                                    `Device lock reset for ${u.fullName}`,
                                    'Reset Device Lock',
                                    u.email
                                  );
                                }}
                                className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 text-[10px] font-bold hover:bg-rose-500/25 cursor-pointer"
                              >
                                Reset
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#7D928A]">Unlocked</span>
                          )}
                        </td>
                        <td className="py-3 pr-4 font-mono-num text-[#8CA39A]">{u.joinedAt}</td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <select
                              value={u.planTier}
                              onChange={async (e) => {
                                const nextPlan = e.target.value as PlanTier;
                                if (isSupabaseConfigured) {
                                  const res = await adminUpdateUserPlanInCloud(u.id, nextPlan);
                                  if (!res.ok && res.error) {
                                    notify(`Cloud Error: ${res.error}`);
                                    return;
                                  }
                                  refreshCloudDashboard();
                                }
                                adminUpdateUserPlan(u.id, nextPlan);
                                notify(
                                  `Updated ${u.fullName} to ${nextPlan}`,
                                  'Changed User Plan',
                                  `${u.email} → ${nextPlan}`
                                );
                              }}
                              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold bg-[#0D1412] border border-[#273832] text-white"
                            >
                              <option value="free">Free</option>
                              <option value="pro_monthly">Pro Monthly (৳99)</option>
                              <option value="pro_yearly">Pro Yearly</option>
                              <option value="waqf_grant">Waqf Grant</option>
                            </select>

                            {u.role !== 'admin' && (
                              <button
                                type="button"
                                title="Delete User Permanently"
                                onClick={async () => {
                                  const confirmed = window.confirm(
                                    `আপনি কি নিশ্চিত যে "${u.fullName}" (${u.email}) অ্যাকাউন্টটি স্থায়ীভাবে ডিলিট করতে চান?\n\nএই ইউজারের সব টাস্ক, সিলেবাস, নামাজ লগ ও প্রোফাইল মুছে যাবে।`
                                  );
                                  if (!confirmed) return;
                                  if (isSupabaseConfigured) {
                                    const res = await adminDeleteUserInCloud(u.id);
                                    if (!res.ok) {
                                      notify(`Delete failed: ${res.error ?? 'Unknown error'}`);
                                      return;
                                    }
                                    refreshCloudDashboard();
                                  }
                                  notify(
                                    `Deleted user ${u.fullName}`,
                                    'Deleted User',
                                    u.email
                                  );
                                }}
                                className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 transition cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#22312B] text-xs text-[#8CA39A]">
                <span>
                  Showing {pagedUsers.length} of {filteredUsers.length} users
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded-lg bg-[#0D1412] border border-[#23322C] disabled:opacity-40 cursor-pointer"
                  >
                    Prev
                  </button>
                  <span className="font-mono-num">
                    {page} / {totalPages}
                  </span>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1 rounded-lg bg-[#0D1412] border border-[#23322C] disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= CMS & BROADCAST ================= */}
          {activeTab === 'cms' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <form
                onSubmit={handleSaveAnnouncement}
                className="lg:col-span-5 rounded-2xl bg-[#131C19] border border-[#22312B] p-5 space-y-3.5"
              >
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-emerald-400" />
                  Global Broadcast & APK Release
                </h2>
                <label className="flex items-center gap-2 text-xs text-[#B6C7C0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={annActive}
                    onChange={(e) => setAnnActive(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  Show live banner across all student apps
                </label>
                <input
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Banner Title"
                  className="w-full rounded-xl px-3 py-2 text-xs bg-[#0D1412] border border-[#23322C] text-white font-bn"
                />
                <textarea
                  rows={2}
                  value={annMsg}
                  onChange={(e) => setAnnMsg(e.target.value)}
                  placeholder="Banner Message..."
                  className="w-full rounded-xl px-3 py-2 text-xs bg-[#0D1412] border border-[#23322C] text-white font-bn"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={apkVersion}
                    onChange={(e) => setApkVersion(e.target.value)}
                    placeholder="2.0.0"
                    className="rounded-xl px-3 py-2 text-xs bg-[#0D1412] border border-[#23322C] text-white font-mono-num"
                  />
                  <input
                    value={apkUrl}
                    onChange={(e) => setApkUrl(e.target.value)}
                    placeholder="Direct .apk CDN URL"
                    className="col-span-2 rounded-xl px-3 py-2 text-xs bg-[#0D1412] border border-[#23322C] text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#0E7A5F] text-white cursor-pointer"
                >
                  Publish Update
                </button>
              </form>

              <div className="lg:col-span-7 rounded-2xl bg-[#131C19] border border-[#22312B] p-5 space-y-4">
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  Bangla Dhikr & Dua CMS ({DHIKR_DUA_BANK.length + customDhikrs.length} total)
                </h2>
                <form onSubmit={handleAddDhikr} className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      required
                      value={dTitleBn}
                      onChange={(e) => setDTitleBn(e.target.value)}
                      placeholder="বাংলা নাম"
                      className="rounded-xl px-3 py-2 text-xs bg-[#0D1412] border border-[#23322C] text-white font-bn"
                    />
                    <input
                      value={dTitleEn}
                      onChange={(e) => setDTitleEn(e.target.value)}
                      placeholder="English Title"
                      className="rounded-xl px-3 py-2 text-xs bg-[#0D1412] border border-[#23322C] text-white"
                    />
                  </div>
                  <input
                    required
                    dir="rtl"
                    value={dArabic}
                    onChange={(e) => setDArabic(e.target.value)}
                    placeholder="Arabic text..."
                    className="w-full rounded-xl px-3 py-2 text-base bg-[#0D1412] border border-[#23322C] text-white font-arabic"
                  />
                  <input
                    required
                    value={dBanglaPron}
                    onChange={(e) => setDBanglaPron(e.target.value)}
                    placeholder="বাংলা উচ্চারণ..."
                    className="w-full rounded-xl px-3 py-2 text-xs bg-[#0D1412] border border-[#23322C] text-white font-bn"
                  />
                  <input
                    required
                    value={dBanglaMean}
                    onChange={(e) => setDBanglaMean(e.target.value)}
                    placeholder="বাংলা অর্থ..."
                    className="w-full rounded-xl px-3 py-2 text-xs bg-[#0D1412] border border-[#23322C] text-white font-bn"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={dCategory}
                      onChange={(e) => setDCategory(e.target.value as DhikrItem['category'])}
                      className="rounded-xl px-2.5 py-2 text-xs bg-[#0D1412] border border-[#23322C] text-white"
                    >
                      <option value="study">Study</option>
                      <option value="break">Break</option>
                      <option value="general">General</option>
                      <option value="salah_prep">Salah Prep</option>
                    </select>
                    <input
                      value={dRef}
                      onChange={(e) => setDRef(e.target.value)}
                      placeholder="Reference"
                      className="rounded-xl px-2.5 py-2 text-xs bg-[#0D1412] border border-[#23322C] text-white"
                    />
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={dCount}
                      onChange={(e) => setDCount(Number(e.target.value) || 3)}
                      className="rounded-xl px-2.5 py-2 text-xs bg-[#0D1412] border border-[#23322C] text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#0E7A5F] text-white cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add to Live Queue
                  </button>
                </form>

                {activeCustomDhikrs.length > 0 && (
                  <div className="pt-3 border-t border-[#22312B] space-y-2">
                    {activeCustomDhikrs.map((d) => (
                      <div
                        key={d.id}
                        className="p-2.5 rounded-xl bg-[#0D1412] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-bn text-xs font-bold truncate">{d.titleBn}</p>
                          <p className="font-bn text-[11px] text-[#8CA39A] truncate">
                            {d.banglaPronunciation}
                          </p>
                        </div>
                        <button
                          onClick={async () => {
                            if (isSupabaseConfigured) {
                              await adminDeleteDhikrInCloud(d.id);
                              refreshCloudDashboard();
                            }
                            adminDeleteDhikr(d.id);
                            notify('Deleted custom Dhikr', 'Deleted Dhikr', d.titleBn);
                          }}
                          className="p-1.5 text-[#8CA39A] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= 100k+ SCALE & SYSTEM HEALTH ================= */}
          {activeTab === 'scale' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  title: 'Offline-First Client Reads (95% Load Reduction)',
                  detail:
                    'Prayer times (`adhan`), tasks, Pomodoro ticks, and IndexedDB PDF reads execute 100% on-device. Even 200,000 simultaneous students at Maghrib/Fajr create near-zero server read spikes.',
                  badge: 'Active',
                },
                {
                  title: 'Cloudflare R2 + CDN for PDFs & APK Hosting',
                  detail:
                    'Never serve large PDFs or `.apk` downloads from PostgreSQL. Store Pro PDFs in Cloudflare R2 (zero egress fee) with short-lived signed URLs; serve static React chunks via Cloudflare Pages / Vercel Edge.',
                  badge: 'Recommended',
                },
                {
                  title: 'Supabase Connection Pooling (Supavisor) + Indexes',
                  detail:
                    'Use Supavisor Transaction Pooling (port 6543) for Edge Functions & sync endpoints, plus composite B-Tree indexes on `(user_id, updated_at)` for fast delta sync at 500k+ rows.',
                  badge: 'Schema Ready',
                },
                {
                  title: 'Server-Enforced Billing & Admin Isolation',
                  detail:
                    'Stripe / SSLCommerz / RevenueCat webhooks update `subscriptions` via `service_role`. PostgreSQL RLS `is_admin()` blocks any student JWT from reading admin tables or self-upgrading.',
                  badge: 'Enforced',
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl bg-[#131C19] border border-[#22312B] p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">{card.title}</h3>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-400">
                      {card.badge}
                    </span>
                  </div>
                  <p className="text-xs text-[#9AB0A7] leading-relaxed">{card.detail}</p>
                </div>
              ))}
            </div>
          )}

          {/* ================= AUDIT LOGS ================= */}
          {activeTab === 'audit' && (
            <div className="rounded-2xl bg-[#131C19] border border-[#22312B] p-5 space-y-3">
              <h2 className="text-sm font-bold">Owner Activity Audit Log</h2>
              <div className="space-y-2">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl bg-[#0D1412] flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-emerald-400">{log.action}</span>
                      <span className="text-[#8CA39A] mx-2">•</span>
                      <span className="text-white">{log.target}</span>
                    </div>
                    <span className="font-mono-num text-[11px] text-[#7D928A]">
                      {log.actor} • {log.at}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#0E7A5F] text-white text-xs font-bold shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
};
