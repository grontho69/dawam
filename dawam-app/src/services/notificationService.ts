import { Capacitor } from '@capacitor/core';
import { LocalNotifications, ScheduleOptions } from '@capacitor/local-notifications';
import { DHIKR_DUA_BANK } from '../data/dhikrBank';
import { computeLivePrayerSchedule } from './prayerEngine';

const CHANNEL_ID = 'dawam-reminders';
const FOCUS_NOTIF_ID = 99001;
const TEST_NOTIF_ID = 99002;

export interface NotificationPrefs {
  enabled: boolean;
  notifySalah: boolean;
  notifyDhikr: boolean;
  notifyStudy: boolean;
  lat: number;
  lng: number;
  method: string;
  madhab: 'Hanafi' | 'Shafi';
  hijriOffset: number;
  wrapUpMinutes: number;
}

export function isNativeAndroidOrIos(): boolean {
  return Capacitor.isNativePlatform();
}

async function ensureAndroidChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Dawam নামাজ, পড়া ও জিকির রিমাইন্ডার',
      description: '৫ ওয়াক্ত নামাজ, সকাল-সন্ধ্যার জিকির এবং ফোকাস টাইমারের নোটিফিকেশন',
      importance: 4,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#0B6B53',
    });
  } catch {
    // ignore on platforms without channels
  }
}

export async function requestNotificationPermission(): Promise<{
  granted: boolean;
  messageBn: string;
}> {
  if (Capacitor.isNativePlatform()) {
    try {
      await ensureAndroidChannel();
      const status = await LocalNotifications.requestPermissions();
      if (status.display === 'granted') {
        return {
          granted: true,
          messageBn: 'ফোন নোটিফিকেশন চালু হয়েছে! অ্যাপ বন্ধ থাকলেও সময়মতো রিমাইন্ডার পাবেন।',
        };
      }
      return {
        granted: false,
        messageBn: 'ফোনের Settings → Apps → Dawam থেকে নোটিফিকেশন পারমিশন অন করে দিন।',
      };
    } catch {
      return {
        granted: false,
        messageBn: 'নোটিফিকেশন পারমিশন নেওয়া যায়নি।',
      };
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      granted: false,
      messageBn: 'এই ব্রাউজারে সিস্টেম নোটিফিকেশন সাপোর্ট করে না। Android APK ব্যবহার করুন।',
    };
  }

  if (Notification.permission === 'granted') {
    return {
      granted: true,
      messageBn: 'ব্রাউজার নোটিফিকেশন চালু হয়েছে!',
    };
  }

  try {
    const res = await Notification.requestPermission();
    if (res === 'granted') {
      return { granted: true, messageBn: 'ব্রাউজার নোটিফিকেশন চালু হয়েছে!' };
    }
    return {
      granted: false,
      messageBn: 'নোটিফিকেশন ব্লক করা আছে। ব্রাউজার সেটিংস থেকে Allow করে দিন।',
    };
  } catch {
    return { granted: false, messageBn: 'নোটিফিকেশন পারমিশন নেওয়া যায়নি।' };
  }
}

export async function cancelAllScheduledReminders(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n) => ({ id: n.id })),
      });
    }
  } catch {
    // ignore
  }
}

/**
 * Schedules the next 3 days of 100% offline OS notifications on Android/iOS:
 * - 5-Waqt Salah Wrap-Up + Waqt Start alerts
 * - Morning & Evening Bangla Adhkar reminders
 * - Daily Evening Study / Muhasabah reminder
 */
export async function scheduleDawamNotifications(prefs: NotificationPrefs): Promise<number> {
  if (!Capacitor.isNativePlatform()) return 0;

  try {
    await cancelAllScheduledReminders();
    if (!prefs.enabled) return 0;

    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return 0;

    await ensureAndroidChannel();

    const now = Date.now();
    const notifications: ScheduleOptions['notifications'] = [];
    let nextId = 1000;

    // Schedule next 3 days cleanly (max ~40 local notifications — well within Android OS limits)
    for (let dayOffset = 0; dayOffset < 3; dayOffset++) {
      const targetDay = new Date(now + dayOffset * 86400000);
      // Anchor at midday for that date so Adhan computes that calendar day's 5 prayers
      const midday = new Date(
        targetDay.getFullYear(),
        targetDay.getMonth(),
        targetDay.getDate(),
        12,
        0,
        0
      );
      const sched = computeLivePrayerSchedule(
        prefs.lat,
        prefs.lng,
        prefs.method,
        prefs.madhab,
        prefs.hijriOffset,
        midday
      );

      // 1. 5-Waqt Salah Notifications (Wrap-up + Exact Waqt Start)
      if (prefs.notifySalah) {
        for (const p of sched.prayers) {
          const waqtMs = p.time.getTime();
          const wrapMs = waqtMs - prefs.wrapUpMinutes * 60 * 1000;

          if (wrapMs > now + 15000) {
            notifications.push({
              id: nextId++,
              channelId: CHANNEL_ID,
              title: `পড়া গুছিয়ে নিন • ${p.nameBn} প্রায় শুরু`,
              body: `${prefs.wrapUpMinutes} মিনিট পর ${p.nameBn} (${p.formattedTime}) ওয়াক্ত শুরু হবে। অজু ও নামাজের প্রস্তুতি নিন।`,
              schedule: { at: new Date(wrapMs), allowWhileIdle: true },
            });
          }

          if (waqtMs > now + 15000) {
            notifications.push({
              id: nextId++,
              channelId: CHANNEL_ID,
              title: `🕌 ${p.nameBn} ওয়াক্ত শুরু হয়েছে`,
              body: `এখন ${p.nameBn} (${p.formattedTime})। নামাজ আদায় করে Dawam-এ লগ করুন এবং বারাকাহ XP অর্জন করুন!`,
              schedule: { at: new Date(waqtMs), allowWhileIdle: true },
            });
          }
        }
      }

      // 2. Morning & Evening Dhikr Reminders (25m after Fajr & 25m after Asr)
      if (prefs.notifyDhikr) {
        const fajr = sched.prayers.find((p) => p.id === 'fajr');
        const asr = sched.prayers.find((p) => p.id === 'asr');
        const dhikrMorning = DHIKR_DUA_BANK[dayOffset % DHIKR_DUA_BANK.length];
        const dhikrEvening = DHIKR_DUA_BANK[(dayOffset + 3) % DHIKR_DUA_BANK.length];

        if (fajr) {
          const morningMs = fajr.time.getTime() + 25 * 60 * 1000;
          if (morningMs > now + 15000) {
            notifications.push({
              id: nextId++,
              channelId: CHANNEL_ID,
              title: '🌅 সকালের জিকির ও বারাকাহ স্টাডি',
              body: `${dhikrMorning.banglaPronunciation} — ফজরের পরের সময়টা পড়াশোনার সবচেয়ে বরকতময়!`,
              schedule: { at: new Date(morningMs), allowWhileIdle: true },
            });
          }
        }

        if (asr) {
          const eveningMs = asr.time.getTime() + 25 * 60 * 1000;
          if (eveningMs > now + 15000) {
            notifications.push({
              id: nextId++,
              channelId: CHANNEL_ID,
              title: '📿 সন্ধ্যার আজকার রিমাইন্ডার',
              body: `${dhikrEvening.banglaPronunciation} — ২ মিনিট সময় নিয়ে সন্ধ্যার জিকির পড়ে নিন।`,
              schedule: { at: new Date(eveningMs), allowWhileIdle: true },
            });
          }
        }
      }

      // 3. Daily Evening Study & Nightly Muhasabah Reminder (9:30 PM)
      if (prefs.notifyStudy) {
        const studyNudge = new Date(
          targetDay.getFullYear(),
          targetDay.getMonth(),
          targetDay.getDate(),
          21,
          30,
          0
        ).getTime();

        if (studyNudge > now + 15000) {
          notifications.push({
            id: nextId++,
            channelId: CHANNEL_ID,
            title: '🌙 রাতের পড়া ও মুহাসাবা রিমাইন্ডার',
            body: 'আজকের ৫ ওয়াক্ত নামাজ ও পড়ার লক্ষ্য পূরণ হয়েছে কি? ২ মিনিটে মুহাসাবা সেভ করে স্ট্রিক রক্ষা করুন!',
            schedule: { at: new Date(studyNudge), allowWhileIdle: true },
          });
        }
      }
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
    return notifications.length;
  } catch {
    return 0;
  }
}

/**
 * Schedules a native OS notification when a Pomodoro Focus session finishes,
 * so even if the student locks their phone or minimizes Dawam, it alerts them!
 */
export async function scheduleFocusFinishNotification(
  secondsFromNow: number,
  taskTitle?: string
): Promise<void> {
  if (secondsFromNow <= 5) return;
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') return;
      await ensureAndroidChannel();
      await LocalNotifications.cancel({ notifications: [{ id: FOCUS_NOTIF_ID }] }).catch(() => {});
      await LocalNotifications.schedule({
        notifications: [
          {
            id: FOCUS_NOTIF_ID,
            channelId: CHANNEL_ID,
            title: '⏱ ফোকাস সেশন সম্পন্ন হয়েছে! (+12 XP)',
            body: taskTitle
              ? `"${taskTitle}" সেশন শেষ! এখন ৫ মিনিট জিকির বিরতি নিন।`
              : 'মাশাআল্লাহ! আপনার ফোকাস সেশন শেষ হয়েছে। ৫ মিনিট জিকির বিরতি নিন।',
            schedule: { at: new Date(Date.now() + secondsFromNow * 1000), allowWhileIdle: true },
          },
        ],
      });
    } catch {
      // ignore
    }
  }
}

export async function cancelFocusFinishNotification(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: FOCUS_NOTIF_ID }] });
  } catch {
    // ignore
  }
}

export function fireWebNotificationIfAllowed(title: string, body: string): void {
  if (Capacitor.isNativePlatform()) return;
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
        icon: '/dawam-logo.jpg',
      });
    } catch {
      // ignore
    }
  }
}

export async function sendTestNotification(): Promise<{ ok: boolean; messageBn: string }> {
  const perm = await requestNotificationPermission();
  if (!perm.granted) {
    return { ok: false, messageBn: perm.messageBn };
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await ensureAndroidChannel();
      await LocalNotifications.schedule({
        notifications: [
          {
            id: TEST_NOTIF_ID,
            channelId: CHANNEL_ID,
            title: '🕌 Dawam নোটিফিকেশন চালু আছে!',
            body: 'মাশাআল্লাহ! অ্যাপ বন্ধ থাকলেও ঠিক সময়ে নামাজ, পড়া ও জিকিরের রিমাইন্ডার পাবেন।',
            schedule: { at: new Date(Date.now() + 2500), allowWhileIdle: true },
          },
        ],
      });
      return {
        ok: true,
        messageBn: '৩ সেকেন্ডের মধ্যে আপনার ফোনের নোটিফিকেশন বারে টেস্ট নোটিফিকেশন আসবে!',
      };
    } catch {
      return { ok: false, messageBn: 'টেস্ট নোটিফিকেশন পাঠানো যায়নি।' };
    }
  }

  fireWebNotificationIfAllowed(
    '🕌 Dawam নোটিফিকেশন চালু আছে!',
    'মাশাআল্লাহ! ব্রাউজার খোলা থাকলে সময়মতো নামাজ ও ফোকাস রিমাইন্ডার পাবেন।'
  );
  return { ok: true, messageBn: 'টেস্ট নোটিফিকেশন পাঠানো হয়েছে!' };
}
