# Dawam — Product Requirements Document (PRD)

**Version:** 2.0 (SaaS & Cross-Platform Edition)\
**App Name:** Dawam (দাওয়াম)\
**Tagline:** *Consistent in Ibadah, Focused in Study.*\
**Platforms:**
- **Mobile App (Android APK + Play Store / iOS):** Built with React Native + Expo. Direct downloadable `.apk` from the official website + Play Store distribution.
- **Web App (SaaS + PWA):** Responsive desktop & mobile web app (`app.dawam.app`) with full cloud sync so students can study on laptops and phones seamlessly.

---

## 1. Product Overview & Vision

**Dawam** is an offline-first, cross-platform SaaS productivity and spiritual consistency platform built specifically for Muslim students (school, college, polytechnic, university, and self-learners). Instead of organizing the day around arbitrary clock hours, Dawam anchors a student's study schedule around the **5 daily Salah (prayers)** using a **Salah-Centric Time Blocking** system.

### Core Problem

* General productivity apps (Notion, Todoist, Forest) ignore prayer times, causing deep-work sessions to clash with Salah or forcing students to break focus abruptly.
* Islamic apps (Muslim Pro, etc.) track prayers but lack academic task management, Pomodoro focus tools, syllabus tracking, desktop web support, and study analytics.
* Students frequently switch between **Android phones** (hostels, commutes, offline libraries) and **laptops** (coding, PDFs, online classes), but lack a unified Salah-aware workspace.

### Solution

A unified, distraction-free **Mobile (APK) + Web SaaS** platform that divides the day into natural prayer-bounded study blocks (*Fajr–Dhuhr*, *Dhuhr–Asr*, *Asr–Maghrib*, *Maghrib–Isha*, *After Isha*), provides smart **Wrap-up Alerts** before each prayer, and combines a **Barakah Pomodoro** timer with an **Ibadah Tracker**, **Nightly Muhasabah**, and **Academic Planning**.

---

## 2. Target Audience & Market

* **Primary (B2C):** Muslim students aged 15–26 balancing academic coursework, exams, and skill development with daily religious obligations.
  * **Bangladesh & South Asia:** Android-first, price-sensitive, needs Bangla + English UI, offline reliability, and local payment support (bKash/Nagad).
  * **Global Muslim Market (UK, US, Malaysia, Indonesia, MENA):** Cross-device (Web + Mobile), willing to pay for premium focus & AI features via card/app-store billing.
* **Secondary (B2B / Institutional — V2.5):** Islamic universities, madrasas, coaching centers, and student circles purchasing bulk **Campus / Group Licenses**.

---

## 3. SaaS Business Model & Monetization

Dawam operates on a **Freemium SaaS** model where core offline Ibadah and basic study tools remain **free forever** (no ads, no guilt), while power productivity, cloud sync, and AI features power **Dawam Pro**.

| Feature | Free (Forever) | Dawam Pro (SaaS Subscription) |
| :--- | :--- | :--- |
| **Platforms** | Android APK & Web (Local-only) | Android APK + Web (Real-time Cloud Sync) |
| **Salah-Centric Time Blocks & Alerts** | Included | Included + Custom Block Rules |
| **Barakah Pomodoro & Dhikr Breaks** | Included | Included + Strict Focus Mode (App/Site Blocker) |
| **5-Waqt Salah, Quran & Adhkar Tracker** | Included (Last 14 days history) | Unlimited History + Full Export (PDF/CSV) |
| **Excused / Pause Mode (Udhur)** | Included (Streak-safe) | Included |
| **Nightly Muhasabah & Heatmap** | 14-day view | 365-day Dual Heatmap & Deep Analytics |
| **Class Routine, Exam & Syllabus Tracker** | Up to 3 subjects | Unlimited Subjects, Chapters & Exam Countdowns |
| **AI Barakah Coach** | — | Weekly Muhasabah Insights & Auto-Scheduling |
| **Study Circles (Halqah)** | Join 1 circle | Create & host unlimited circles + Live Study Rooms |
| **Ramadan Mode & Khatam Planner** | Basic | Full Ramadan Planner + Custom Goals |

### Pricing & Payment Strategy

* **Bangladesh / Local Tier:** ৳99/month or ৳899/year (via **bKash / Nagad / SSLCommerz** on Web checkout, automatically unlocking Pro on both Web & Android APK).
* **Global Tier:** \$3.99/month or \$29.99/year (via **Google Play Billing / RevenueCat** on mobile and **LemonSqueezy / Stripe** on Web).
* **Student Scholarship (Waqf) Program:** Financially constrained students can apply for a free 6-month Pro grant funded by community/Pro subscribers.
* **Referral Loop:** Invite 3 active friends → unlock **1 month of Dawam Pro free**.

---

## 4. Feature Scope & Prioritization

| Priority | Module | Description |
| :--- | :--- | :--- |
| **P0 (MVP)** | **Salah-Centric Time Blocks** | Auto-calculated 5 daily prayer times + **Shuruq (Sunrise)** awareness & **Hijri date offset** (-1/0/+1 day); tasks organized into prayer-bounded blocks. |
| **P0 (MVP)** | **Wrap-up & Prayer Alerts** | Customizable pre-prayer notifications (10/15/20 mins prior) on Android (local alarm) & Web (browser notification + audio chime). |
| **P0 (MVP)** | **Barakah Pomodoro** | 25/45/50-minute drift-free timer with subject tagging, Smart Salah Guard, and Dhikr prompts during breaks. |
| **P0 (MVP)** | **Daily Ibadah Tracker + Udhur Mode** | 5-Waqt Salah (*Jamaat, Alone, Qaza, Missed, Excused*), Quran bookmark (Surah & Ayah), Adhkar counter, and **Excused/Pause Mode** so female students' streaks remain intact. |
| **P0 (MVP)** | **Nightly Muhasabah & Dual Heatmap** | 2-minute nightly reflection + 30-day (Pro: 365-day) Study & Ibadah consistency heatmap. |
| **P0 (MVP)** | **Universal Distribution (APK + Web)** | Direct `.apk` download page + installable Web App (PWA) with Guest Mode (offline) & optional Cloud Sign-in. |
| **P1 (SaaS Launch)** | **Cloud Sync & Subscriptions** | Bi-directional offline-to-cloud sync (Android ↔ Web), Dawam Pro paywall, bKash/SSLCommerz + RevenueCat/LemonSqueezy billing. |
| **P1 (SaaS Launch)** | **Class Routine, Syllabus & Exams** | Weekly class timetable (clashes prevented with Salah), subject chapter progress bars, and exam countdowns. |
| **P1 (SaaS Launch)** | **Multi-language (i18n)** | Full UI support for **English**, **বাংলা (Bangla)**, and **Arabic** (RTL-ready). |
| **P1 (SaaS Launch)** | **Shareable Progress Cards** | One-tap clean visual cards ("My 30-Day Dawam Balance") for WhatsApp Status / Instagram Stories. |
| **P2 (Growth)** | **Ramadan Mode** | Seasonal mode switching blocks to *Suhoor/Tahajjud*, *Pre-Iftar*, *Taraweeh* + Quran Khatam tracker. |
| **P2 (Growth)** | **AI Barakah Coach (Pro)** | Weekly AI reflection insights & automatic task placement into high-focus prayer blocks. |
| **P2 (Growth)** | **Strict Focus Mode & Widgets** | Android distraction blocker during Pomodoro + Home Screen countdown widgets. |
| **P2 (Growth)** | **Study Circles (Halqah) & B2B Campus** | Live "Study With Me" Pomodoro rooms, Fajr accountability nudges, and Institutional Admin Dashboard. |

---

## 5. User Stories & Acceptance Criteria

1. **Zero-Friction Start (Guest Mode on APK & Web)**
   * *Story:* As a student, I want to download the APK or open the website and start immediately without creating an account.
   * *Criteria:* After a 3-step onboarding (Location, Madhab, Alert preference), all free MVP features work 100% offline in Guest Mode.
2. **Seamless Cross-Device Sync (Phone APK ↔ Laptop Web)**
   * *Story:* As a Pro student, I want to start a Pomodoro on my laptop browser and see my updated focus time and tasks on my Android phone.
   * *Criteria:* Signing into Supabase migrates local guest data seamlessly and performs bi-directional delta sync within 3 seconds of reconnecting.
3. **Zero-Guilt & Inclusive Ibadah Tracking**
   * *Story:* As a student, I want to track my prayers honestly without harsh guilt, and female students need streak protection during excused days.
   * *Criteria:* Missed/Qaza prayers use soft amber tones with encouraging copy; toggling `Excused Mode` marks Salah as `excused` and preserves the Dawam Streak.
4. **Transparent Local & Global Pro Upgrade**
   * *Story:* As a Bangladeshi student without an international card, I want to subscribe to Dawam Pro via bKash/Nagad.
   * *Criteria:* Clicking "Upgrade to Pro" opens web checkout (bKash/SSLCommerz for BD users, Stripe/RevenueCat for global); webhook immediately unlocks Pro across both Web and APK.

---

## 6. SaaS Success Metrics (KPIs)

* **Activation:** > 60% of new installs/web visits complete onboarding and create at least 1 Salah-blocked task on Day 1.
* **Day-7 Retention:** > 35% of active users returning on Day 7.
* **Daily Core Loop:** % of DAU logging >= 3 prayers AND completing >= 1 Pomodoro session per day.
* **Muhasabah Habit:** Users completing Nightly Muhasabah >= 4 nights/week.
* **SaaS Revenue Metrics:**
  * Free-to-Pro Conversion Rate: Target 4%–7% within 30 days.
  * Monthly Churn Rate: < 6% on monthly plans; > 40% of Pro users on Annual plans.
  * Viral Coefficient: >= 15% of signups via Referral Links or Shareable Progress Cards.
