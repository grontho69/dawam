# Dawam — Technical Requirements Document (TRD)

**Version:** 2.0 (Universal SaaS — Android APK + Web App)\
**Architecture:** Offline-First Universal App (Single Codebase for Android APK & Web PWA) + Supabase SaaS Backend

---

## 1. System Architecture

Students study both **offline on Android phones** (hostels, classrooms, libraries) and **online on laptops/browsers**. To ship both a downloadable **Android APK** and a **Web SaaS App** without maintaining two separate codebases, Dawam uses a **Universal Expo (React Native + Expo Web)** architecture with a **Platform-Adaptive Local Storage Layer** and **Bi-Directional Supabase Sync**.

```text
                ┌──────────────────────────────────────────┐
                │   Shared UI & Business Logic (TypeScript)│
                │   Expo Router + NativeWind v4 + Zustand  │
                │   Offline Prayer Engine (`adhan` JS)     │
                └────────────────────┬─────────────────────┘
                                     │
                 [ Unified Data Repository Interface ]
                        ┌────────────┴────────────┐
                        ▼                         ▼
         [ Android APK / iOS ]             [ Web App / PWA ]
         Expo SQLite + Drizzle ORM         IndexedDB (Dexie.js)
         Expo Notifications / Notifee      Web Notifications + Audio
                        │                         │
                        └────────────┬────────────┘
                                     │ (Bi-directional Delta Sync)
                                     ▼
        ┌──────────────────────────────────────────────────────┐
        │             Supabase SaaS Backend                    │
        │  PostgreSQL + RLS │ Auth │ Edge Functions (Webhooks) │
        └─────────┬──────────────────────────────┬─────────────┘
                  ▼                              ▼
     [ Billing & Entitlements ]         [ Observability & Ops ]
     • BD: bKash / SSLCommerz           • PostHog (Analytics & Flags)
     • Global Web: LemonSqueezy/Stripe  • Sentry (Crash Reporting)
     • Mobile IAP: RevenueCat           • Resend (Emails)
```

---

## 2. Tech Stack (SaaS & Free-Tier Optimized)

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Universal Framework** | React Native + Expo (SDK 52+) + TypeScript | Single codebase builds **Android APK** (via EAS Build), Play Store AAB, and **Web SaaS App** (via Expo Web / Metro). |
| **Routing** | Expo Router v4 | File-based routing supporting native bottom tabs on mobile and responsive sidebar/URLs on web. |
| **Styling** | NativeWind v4 (Tailwind CSS) | Responsive breakpoints (`md:`, `lg:`) for desktop web layout + Dark/Light mode tokens. |
| **State Management** | Zustand | Lightweight, cross-platform state for Pomodoro, active session, and UI preferences. |
| **Local Storage (Mobile)** | Expo SQLite + Drizzle ORM | Zero-latency, type-safe SQLite database for 100% offline Android APK reliability. |
| **Local Storage (Web)** | Dexie.js (IndexedDB) | Mirrors the exact SQLite schema in the browser so the Web App also works offline as a PWA. |
| **Prayer Time Engine** | `adhan` (npm package) | 100% offline astronomical calculation (`Karachi` method, `Hanafi`/`Shafi`, Shuruq, Hijri offset). |
| **Notifications** | Expo Notifications / Notifee (Android) + Web Notifications API (Web) | Reliable Doze-mode Android alarms + browser desktop notifications & gentle chime on Web. |
| **Backend & Auth** | Supabase (PostgreSQL + Auth + Edge Functions) | Google/Email Auth, Row Level Security (RLS), real-time sync, and webhook handlers. |
| **Payments** | SSLCommerz / bKash (BD Web) + LemonSqueezy/Stripe (Global Web) + RevenueCat (Mobile IAP) | Covers students in Bangladesh (no international card needed) and global subscribers seamlessly. |
| **i18n** | `i18next` + `react-i18next` | Supports English, বাংলা (Bangla), and Arabic (RTL) out of the box. |
| **Analytics & Errors** | PostHog + Sentry | Tracks PRD KPIs (Retention, Core Loop, Conversion), Feature Flags, and crash logs. |
| **Web Hosting & APK Distribution** | Vercel / Cloudflare Pages (Web App + Landing Page) + GitHub Releases / Cloudflare R2 (Direct `.apk` hosting) | Fast global CDN for Web SaaS + reliable direct `.apk` download link (`dawam.app/download`). |

---

## 3. Core Technical Implementations

### A. Android APK + Web Deployment Pipeline

1. **Android Direct APK Build (`eas.json`):**
   * Configure an `apk` build profile in `eas.json` with `"android": { "buildType": "apk" }` so `eas build -p android --profile apk` outputs a signed, installable `.apk`.
   * Host the latest signed `.apk` on Cloudflare R2 / GitHub Releases with a version manifest (`latest.json`) so the app can show an optional in-app **"New Update Available"** banner for sideloaded APK users.
   * For Google Play Store, use `"production": { "buildType": "app-bundle" }` (`.aab`).
2. **Web SaaS + PWA Build:**
   * Build static/SSR web output via `npx expo export --platform web` and deploy to Vercel / Cloudflare Pages (`app.dawam.app`).
   * Add a Web App Manifest (`manifest.json`) and Service Worker so laptop/iOS/Android browser users can click **"Install Dawam"** as a PWA.
   * Responsive layout: Bottom Tab Bar on `< 768px` viewports; collapsible Left Sidebar + 2-column dashboard on `>= 768px` (desktop/laptop).

### B. Unified Local Storage Abstraction (SQLite + IndexedDB)

* All UI components talk to `src/db/repositories/` (e.g., `taskRepository.ts`, `salahRepository.ts`) rather than calling SQLite or Dexie directly.
* Platform-specific drivers (`driver.native.ts` using Expo SQLite + Drizzle, `driver.web.ts` using Dexie IndexedDB) are auto-resolved by Metro bundler via `.native.ts` / `.web.ts` extensions.

### C. Bi-Directional Offline-to-Cloud Sync (Push + Pull)

* Every syncable table uses client-generated `UUIDv4` primary keys, `sync_status ('pending' | 'synced')`, `updated_at` (ISO-8601 UTC), and `deleted_at` (soft delete).
* **Guest-to-Auth Migration:** In Guest Mode, `user_id = 'local_guest'`. Upon signing in, update all `'local_guest'` rows to `auth.uid()` and mark them `'pending'`.
* **Push Phase:** Batch `upsert` all local rows where `sync_status = 'pending'` to Supabase (Last-Write-Wins based on `updated_at`).
* **Pull Phase (Delta Sync):** Query Supabase for rows where `updated_at > local_last_synced_at` (including soft-deleted rows where `deleted_at IS NOT NULL`) and merge into local storage, then update `local_last_synced_at`.
* **Triggering Sync:** Runs on app foreground/focus, network reconnect (`NetInfo`), after Pro sign-in, and debounced (5s) after local writes for authenticated Pro users.

### D. Offline Prayer Engine (`adhan`) & Edge Cases

* **Default Config (Bangladesh/South Asia):** `CalculationMethod.Karachi()` + `Madhab.Hanafi` + `hijri_offset` (`-1`, `0`, `+1`).
* **Shuruq (Sunrise) Awareness:** Compute `prayerTimes.sunrise` alongside the 5 prayers so Fajr's valid window is accurately shown as `Fajr → Shuruq`, while study blocks remain `Fajr → Dhuhr`.
* **Notification Scheduling:**
  * *Android:* Schedule 7 days ahead on app launch and midnight refresh using exact alarms (for Doze mode reliability).
  * *Web:* Schedule in-tab timers + Web Notification API when the browser tab is open, plus optional Web Push via Service Worker.

### E. Drift-Free Pomodoro Timer (Cross-Platform)

* Store `targetEndTime = Date.now() + durationMs` in persisted Zustand state.
* Compute remaining time as `Math.max(0, targetEndTime - Date.now())` on tick, `AppState` resume (Android), and `document.visibilitychange` (Web).
* Schedule a local notification at `targetEndTime` (Android) or play a gentle Web Audio chime + browser notification (Web).

### F. SaaS Billing & Server-Side Entitlements

* **Never trust client-only Pro flags.**
* Payment flows:
  * **BD Web Checkout (SSLCommerz / bKash):** User initiates checkout → Supabase Edge Function creates payment session → IPN/Webhook verifies signature & updates `subscriptions` table (`status = 'active'`, `current_period_end`).
  * **Global Web (LemonSqueezy / Stripe) & Mobile (RevenueCat):** Webhook hits Supabase Edge Function → updates `subscriptions` table.
* Client fetches entitlement status on login/launch and caches a signed/timestamped grace window locally so Pro features keep working offline for up to 7 days without internet.

---

## 4. Universal Project Folder Structure

```text
dawam/
├── apps/
│   ├── app/                          # Universal Expo App (Android APK + Web PWA)
│   │   ├── app/                      # Expo Router screens
│   │   │   ├── (tabs)/
│   │   │   │   ├── _layout.tsx       # Responsive: Bottom Tabs (mobile) / Sidebar (web)
│   │   │   │   ├── index.tsx         # Today (Salah-Blocked Planner)
│   │   │   │   ├── focus.tsx         # Barakah Pomodoro
│   │   │   │   ├── ibadah.tsx        # Salah, Quran, Adhkar & Udhur Mode
│   │   │   │   ├── planner.tsx       # Routine, Syllabus & Exam Tracker
│   │   │   │   └── progress.tsx      # Streaks, Heatmap & Muhasabah
│   │   │   ├── onboarding.tsx        # 3-step setup
│   │   │   ├── pricing.tsx           # Dawam Pro Paywall (BD & Global)
│   │   │   ├── settings.tsx          # Preferences, Language, Sync & APK Update
│   │   │   └── _layout.tsx           # Root Layout (Theme, i18n, DB, Auth, PostHog)
│   │   ├── src/
│   │   │   ├── components/           # Shared responsive UI components
│   │   │   ├── db/
│   │   │   │   ├── schema.ts         # Drizzle SQLite schema
│   │   │   │   ├── driver.native.ts  # Expo SQLite + Drizzle
│   │   │   │   ├── driver.web.ts     # Dexie.js IndexedDB
│   │   │   │   └── repositories/     # Unified CRUD interface
│   │   │   ├── services/
│   │   │   │   ├── prayerEngine.ts   # adhan wrapper (Shuruq, Hijri offset, blocks)
│   │   │   │   ├── notifications.native.ts
│   │   │   │   ├── notifications.web.ts
│   │   │   │   ├── syncEngine.ts     # Push + Pull delta sync
│   │   │   │   └── billing.ts        # Entitlements & checkout launcher
│   │   │   ├── store/                # Zustand stores (timer, settings, auth, pro)
│   │   │   ├── i18n/                 # en.json, bn.json, ar.json
│   │   │   └── constants/            # adhkar.ts, theme.ts
│   │   ├── eas.json                  # APK preview & Play Store production profiles
│   │   └── drizzle.config.ts
│   └── web-landing/                  # Optional lightweight marketing & APK download site
├── supabase/
│   ├── migrations/                   # Versioned PostgreSQL DDL & RLS
│   └── functions/
│       ├── webhook-sslcommerz/       # BD payment verification
│       ├── webhook-lemonsqueezy/     # Global web payment verification
│       ├── webhook-revenuecat/       # Mobile IAP verification
│       └── ai-barakah-coach/         # Pro AI weekly insights endpoint
└── package.json                      # Workspace root
```

---

## 5. Non-Functional Requirements

* **Performance:** Android cold start < 1.8s; Web Lighthouse Performance & PWA score >= 90; 60 FPS animations.
* **Offline Resilience:** 100% of core features work without internet on both Android APK and Web PWA.
* **Battery Efficiency:** Zero continuous background GPS tracking; location fetched once during onboarding or manual refresh.
* **Security & Privacy:** Guest Mode keeps 100% of data on-device. Cloud Sync enforces strict Supabase RLS; `subscriptions` table is **read-only** for clients and mutable only via verified Edge Functions.
