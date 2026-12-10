import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
} from 'adhan';

export type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type SalahBlockId =
  | 'fajr_dhuhr'
  | 'dhuhr_asr'
  | 'asr_maghrib'
  | 'maghrib_isha'
  | 'after_isha';
export type SkyPhase = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface CityPreset {
  name: string;
  country: string;
  lat: number;
  lng: number;
}

export const CITY_PRESETS: CityPreset[] = [
  { name: 'Dhaka', country: 'BD', lat: 23.8103, lng: 90.4125 },
  { name: 'Kushtia', country: 'BD', lat: 23.9013, lng: 89.1205 },
  { name: 'Chattogram', country: 'BD', lat: 22.3569, lng: 91.7832 },
  { name: 'Sylhet', country: 'BD', lat: 24.8949, lng: 91.8687 },
  { name: 'Rajshahi', country: 'BD', lat: 24.3745, lng: 88.6042 },
  { name: 'Khulna', country: 'BD', lat: 22.8456, lng: 89.5403 },
  { name: 'Kuala Lumpur', country: 'MY', lat: 3.139, lng: 101.6869 },
  { name: 'London', country: 'UK', lat: 51.5072, lng: -0.1276 },
  { name: 'New York', country: 'US', lat: 40.7128, lng: -74.006 },
  { name: 'Makkah', country: 'SA', lat: 21.4225, lng: 39.8262 },
];

export interface PrayerMeta {
  id: PrayerId;
  nameEn: string;
  nameBn: string;
  time: Date;
  formattedTime: string;
}

export interface ComputedPrayerSchedule {
  prayers: PrayerMeta[];
  sunrise: Date;
  sunriseFormatted: string;
  sunsetFormatted: string;
  ishraqFormatted: string;
  currentPrayer: PrayerMeta;
  currentPhase: SkyPhase;
  currentBlock: SalahBlockId;
  nextPrayer: PrayerMeta;
  secondsUntilNextPrayer: number;
  blockProgress: number; // 0 to 1 within current block
  dayArcProgress: number; // 0 to 1 across Fajr -> Isha arc
  hijriDateString: string;
  gregorianDateString: string;
}

export interface SalahBlockMeta {
  id: SalahBlockId;
  labelEn: string;
  labelBn: string;
  startPrayer: PrayerId;
  endPrayer?: PrayerId;
}

export const SALAH_BLOCKS_META: SalahBlockMeta[] = [
  { id: 'fajr_dhuhr', labelEn: 'Fajr → Dhuhr', labelBn: 'ফজর থেকে যোহর', startPrayer: 'fajr', endPrayer: 'dhuhr' },
  { id: 'dhuhr_asr', labelEn: 'Dhuhr → Asr', labelBn: 'যোহর থেকে আসর', startPrayer: 'dhuhr', endPrayer: 'asr' },
  { id: 'asr_maghrib', labelEn: 'Asr → Maghrib', labelBn: 'আসর থেকে মাগরিব', startPrayer: 'asr', endPrayer: 'maghrib' },
  { id: 'maghrib_isha', labelEn: 'Maghrib → Isha', labelBn: 'মাগরিব থেকে এশা', startPrayer: 'maghrib', endPrayer: 'isha' },
  { id: 'after_isha', labelEn: 'After Isha', labelBn: 'এশার পর', startPrayer: 'isha' },
];

function getCalculationParams(method: string, madhab: string) {
  let params = CalculationMethod.Karachi();
  if (method === 'MWL') params = CalculationMethod.MuslimWorldLeague();
  else if (method === 'ISNA') params = CalculationMethod.NorthAmerica();
  else if (method === 'UmmAlQura') params = CalculationMethod.UmmAlQura();
  else if (method === 'Egyptian') params = CalculationMethod.Egyptian();

  params.madhab = madhab === 'Shafi' ? Madhab.Shafi : Madhab.Hanafi;
  return params;
}

export function formatTime12h(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatCountdownHMS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

const HIJRI_MONTHS_EN = [
  'Muharram',
  'Safar',
  'Rabi al-Awwal',
  'Rabi al-Thani',
  'Jumada al-Ula',
  'Jumada al-Akhirah',
  'Rajab',
  'Shaban',
  'Ramadan',
  'Shawwal',
  'Dhu al-Qidah',
  'Dhu al-Hijjah',
];

/**
 * Pure mathematical Gregorian -> Hijri (Kuwaiti algorithm).
 * Avoids Android WebView ICU quirks where Intl Islamic calendars print "July ... BC".
 */
export function getHijriDateString(now: Date, offsetDays = 0): string {
  const adjusted = new Date(now.getTime() + offsetDays * 86400000);
  const day = adjusted.getDate();
  const month = adjusted.getMonth() + 1;
  const year = adjusted.getFullYear();

  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  const jd =
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;

  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;

  const hMonth = Math.floor((24 * l) / 709);
  const hDay = l - Math.floor((709 * hMonth) / 24);
  const hYear = 30 * n + j - 30;
  const monthName = HIJRI_MONTHS_EN[Math.max(0, Math.min(11, hMonth - 1))] ?? 'Rajab';

  return `${hDay} ${monthName} ${hYear} AH`;
}

export function computeLivePrayerSchedule(
  lat: number,
  lng: number,
  method: string,
  madhab: string,
  hijriOffset: number,
  now: Date = new Date()
): ComputedPrayerSchedule {
  const coords = new Coordinates(lat, lng);
  const params = getCalculationParams(method, madhab);
  const pt = new PrayerTimes(coords, now, params);

  const tomorrow = new Date(now.getTime() + 86400000);
  const ptTomorrow = new PrayerTimes(coords, tomorrow, params);

  const prayers: PrayerMeta[] = [
    { id: 'fajr', nameEn: 'Fajr', nameBn: 'ফজর', time: pt.fajr, formattedTime: formatTime12h(pt.fajr) },
    { id: 'dhuhr', nameEn: 'Dhuhr', nameBn: 'যোহর', time: pt.dhuhr, formattedTime: formatTime12h(pt.dhuhr) },
    { id: 'asr', nameEn: 'Asr', nameBn: 'আসর', time: pt.asr, formattedTime: formatTime12h(pt.asr) },
    { id: 'maghrib', nameEn: 'Maghrib', nameBn: 'মাগরিব', time: pt.maghrib, formattedTime: formatTime12h(pt.maghrib) },
    { id: 'isha', nameEn: 'Isha', nameBn: 'এশা', time: pt.isha, formattedTime: formatTime12h(pt.isha) },
  ];

  const nowMs = now.getTime();
  const fajrMs = pt.fajr.getTime();
  const dhuhrMs = pt.dhuhr.getTime();
  const asrMs = pt.asr.getTime();
  const maghribMs = pt.maghrib.getTime();
  const ishaMs = pt.isha.getTime();
  const nextFajrMs = ptTomorrow.fajr.getTime();

  let currentPrayer: PrayerMeta = prayers[4];
  let currentPhase: SkyPhase = 'isha';
  let currentBlock: SalahBlockId = 'after_isha';
  let nextPrayer: PrayerMeta = {
    id: 'fajr',
    nameEn: 'Fajr',
    nameBn: 'ফজর',
    time: ptTomorrow.fajr,
    formattedTime: formatTime12h(ptTomorrow.fajr),
  };
  let blockStartMs = ishaMs;
  let blockEndMs = nextFajrMs;

  if (nowMs < fajrMs) {
    currentPrayer = prayers[4];
    currentPhase = 'isha';
    currentBlock = 'after_isha';
    nextPrayer = prayers[0];
    blockStartMs = fajrMs - 6 * 3600000;
    blockEndMs = fajrMs;
  } else if (nowMs < dhuhrMs) {
    currentPrayer = prayers[0];
    currentPhase = 'fajr';
    currentBlock = 'fajr_dhuhr';
    nextPrayer = prayers[1];
    blockStartMs = fajrMs;
    blockEndMs = dhuhrMs;
  } else if (nowMs < asrMs) {
    currentPrayer = prayers[1];
    currentPhase = 'dhuhr';
    currentBlock = 'dhuhr_asr';
    nextPrayer = prayers[2];
    blockStartMs = dhuhrMs;
    blockEndMs = asrMs;
  } else if (nowMs < maghribMs) {
    currentPrayer = prayers[2];
    currentPhase = 'asr';
    currentBlock = 'asr_maghrib';
    nextPrayer = prayers[3];
    blockStartMs = asrMs;
    blockEndMs = maghribMs;
  } else if (nowMs < ishaMs) {
    currentPrayer = prayers[3];
    currentPhase = 'maghrib';
    currentBlock = 'maghrib_isha';
    nextPrayer = prayers[4];
    blockStartMs = maghribMs;
    blockEndMs = ishaMs;
  } else {
    currentPrayer = prayers[4];
    currentPhase = 'isha';
    currentBlock = 'after_isha';
    nextPrayer = {
      id: 'fajr',
      nameEn: 'Fajr',
      nameBn: 'ফজর',
      time: ptTomorrow.fajr,
      formattedTime: formatTime12h(ptTomorrow.fajr),
    };
    blockStartMs = ishaMs;
    blockEndMs = nextFajrMs;
  }

  const secondsUntilNextPrayer = Math.max(0, Math.floor((nextPrayer.time.getTime() - nowMs) / 1000));
  const blockProgress = Math.min(1, Math.max(0, (nowMs - blockStartMs) / Math.max(1, blockEndMs - blockStartMs)));

  // Day arc runs from Fajr (0) to Isha (1)
  let dayArcProgress = 0.08;
  if (nowMs <= fajrMs) dayArcProgress = 0.04;
  else if (nowMs >= ishaMs) dayArcProgress = 0.96;
  else dayArcProgress = Math.min(0.96, Math.max(0.04, (nowMs - fajrMs) / Math.max(1, ishaMs - fajrMs)));

  const gregorianDateString = now.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const ishraqDate = new Date(pt.sunrise.getTime() + 15 * 60000);

  return {
    prayers,
    sunrise: pt.sunrise,
    sunriseFormatted: formatTime12h(pt.sunrise),
    sunsetFormatted: formatTime12h(pt.maghrib),
    ishraqFormatted: formatTime12h(ishraqDate),
    currentPrayer,
    currentPhase,
    currentBlock,
    nextPrayer,
    secondsUntilNextPrayer,
    blockProgress,
    dayArcProgress,
    hijriDateString: getHijriDateString(now, hijriOffset),
    gregorianDateString,
  };
}
