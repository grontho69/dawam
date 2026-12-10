import { PlanTier } from '../store/useDawamStore';

/**
 * Production Entitlement & Feature Gating Rules
 * Server-verified `planTier` (from Supabase `subscriptions` / `profiles` table)
 * controls access. In production, RLS & Edge Functions also enforce these exact limits
 * server-side so client-side DevTools tampering cannot bypass Pro features.
 */

export const FREE_LIMITS = {
  maxSubjects: 2,
  maxMaterials: 3,
  maxFileSizeBytes: 5 * 1024 * 1024, // 5 MB per file on Free
  maxHistoryDays: 7,
} as const;

export const PRO_LIMITS = {
  maxSubjects: 50,
  maxMaterials: 500,
  maxFileSizeBytes: 50 * 1024 * 1024, // 50 MB per PDF on Pro
  maxHistoryDays: 365,
} as const;

export type ProFeatureKey =
  | 'unlimited_subjects'
  | 'unlimited_materials'
  | 'large_pdf_upload'
  | 'strict_focus_mode'
  | 'cloud_sync'
  | 'full_30_day_heatmap'
  | 'export_progress';

export interface EntitlementCheck {
  allowed: boolean;
  reasonBn?: string;
  limitLabel?: string;
}

export function isProPlan(planTier: PlanTier): boolean {
  return planTier === 'pro_monthly' || planTier === 'pro_yearly' || planTier === 'waqf_grant';
}

export function checkSubjectLimit(planTier: PlanTier, currentCount: number): EntitlementCheck {
  if (isProPlan(planTier)) return { allowed: true };
  if (currentCount >= FREE_LIMITS.maxSubjects) {
    return {
      allowed: false,
      reasonBn: `ফ্রি প্ল্যানে সর্বোচ্চ ${FREE_LIMITS.maxSubjects}টি সাবজেক্ট যুক্ত করা যায়। আনলিমিটেড সাবজেক্ট ও সিলেবাসের জন্য Dawam Pro প্রয়োজন।`,
      limitLabel: `${currentCount}/${FREE_LIMITS.maxSubjects} Subjects (Free)`,
    };
  }
  return { allowed: true };
}

export function checkMaterialUploadLimit(
  planTier: PlanTier,
  currentMaterialCount: number,
  fileSizeBytes: number
): EntitlementCheck {
  const pro = isProPlan(planTier);
  const maxFiles = pro ? PRO_LIMITS.maxMaterials : FREE_LIMITS.maxMaterials;
  const maxBytes = pro ? PRO_LIMITS.maxFileSizeBytes : FREE_LIMITS.maxFileSizeBytes;

  if (currentMaterialCount >= maxFiles) {
    return {
      allowed: false,
      reasonBn: `ফ্রি প্ল্যানে সর্বোচ্চ ${FREE_LIMITS.maxMaterials}টি PDF / ছবি / নোট রাখা যায়। আনলিমিটেড স্টাডি লাইব্রেরির জন্য Dawam Pro নিন।`,
      limitLabel: `${currentMaterialCount}/${maxFiles} Files`,
    };
  }

  if (fileSizeBytes > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return {
      allowed: false,
      reasonBn: `ফ্রি প্ল্যানে সর্বোচ্চ ${maxMb}MB সাইজের ফাইল আপলোড করা যায়। বড় PDF লেকচার শিটের (৫০MB পর্যন্ত) জন্য Dawam Pro প্রয়োজন।`,
    };
  }

  return { allowed: true };
}

export function checkProFeature(planTier: PlanTier, feature: ProFeatureKey): EntitlementCheck {
  if (isProPlan(planTier)) return { allowed: true };

  const messages: Record<ProFeatureKey, string> = {
    unlimited_subjects: 'আনলিমিটেড সাবজেক্ট ও সিলেবাস ট্র্যাকিং Dawam Pro ফিচার।',
    unlimited_materials: 'আনলিমিটেড PDF ও লেকচার শিট ভল্ট Dawam Pro ফিচার।',
    large_pdf_upload: '৫MB-এর বড় PDF ফাইল আপলোড Dawam Pro ফিচার।',
    strict_focus_mode: 'Strict Focus Mode (ডিস্ট্র্যাকশন লক) শুধুমাত্র Dawam Pro ইউজারদের জন্য।',
    cloud_sync: 'Android APK ↔ Web রিয়েল-টাইম ক্লাউড সিঙ্ক Dawam Pro ফিচার।',
    full_30_day_heatmap: 'সম্পূর্ণ ৩০/৩৬৫ দিনের হিটম্যাপ ও ডিপ অ্যানালিটিক্স Dawam Pro ফিচার।',
    export_progress: 'বিস্তারিত প্রগ্রেস রিপোর্ট এক্সপোর্ট Dawam Pro ফিচার।',
  };

  return {
    allowed: false,
    reasonBn: messages[feature],
  };
}
