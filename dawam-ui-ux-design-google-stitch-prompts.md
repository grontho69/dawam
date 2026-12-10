# Dawam — UI/UX Design System & Google Stitch Prompts

**Version:** 2.0 (Cross-Platform SaaS — Android APK + Web Dashboard + Landing Page)

এই ফাইলটি বিশেষভাবে **Google Stitch (stitch.withgoogle.com)**-এ সরাসরি কপি-পেস্ট করে **Dawam** মোবাইল অ্যাপ (Android APK) এবং **Web SaaS** ড্যাশবোর্ডের হাই-ফিডেলিটি UI ডিজাইন জেনারেট করার জন্য তৈরি করা হয়েছে।

---

## 1. Global Design System (Paste this context first in Google Stitch)

* **App Name:** Dawam — Muslim Student Study & Ibadah SaaS Companion
* **Platforms:**
  * **Mobile App (Android APK / iOS):** `390x844` viewport
  * **Web SaaS & Landing Page:** `1440x900` desktop viewport
* **Visual Style:** Calm, minimalist, modern Islamic aesthetic. Clean card-based layout, subtle borders, generous whitespace, zero clutter.
* **Color Palette:**
  * **Light Mode:** Background `#F8FAFC`, Surface/Cards `#FFFFFF`, Primary `#0F766E` (Deep Emerald Teal), Accent `#D97706` (Warm Amber Gold), Text Primary `#0F172A`, Text Muted `#64748B`, Border `#E2E8F0`.
  * **Dark Mode (Night Study):** Background `#0B1120`, Surface/Cards `#162032`, Primary `#14B8A6`, Accent `#F59E0B`, Text Primary `#F1F5F9`, Text Muted `#94A3B8`, Border `#24344D`.
* **Typography:** `Plus Jakarta Sans` for UI/English, `Hind Siliguri` for Bangla, tabular numbers for timers/countdowns.
* **Shapes:** Card border-radius `16px`, Buttons `12px`, Pills/Badges `999px`.

---

## 2. Mobile App Screens (390x844 — Android APK / iOS)

### Screen 1: Onboarding Screen (Setup)

> **Prompt for Google Stitch:**\
> Design a clean, calming mobile app onboarding screen for "Dawam", a Muslim student study and prayer planner app. Modern minimalist Islamic aesthetic using Deep Emerald Teal (#0F766E), Warm Amber Gold (#D97706), and soft off-white background (#F8FAFC). At the top, show a step progress indicator (Step 2 of 3) and a compact language pill ("EN | বাংলা"). Main heading: "Set Your Prayer Anchor". Subtitle: "We organize your study blocks around your local 5 daily prayers." Include a clean white card with a location selector ("Dhaka, Bangladesh" with a detect GPS icon), a segmented pill selector for Asr Madhab ("Hanafi" selected in emerald teal, "Shafi"), a Hijri date adjustment stepper ("0 days"), and a Wrap-up Alert selector ("10m", "15m" selected, "20m" before prayer). At the bottom, a full-width primary emerald button "Continue" and a subtle text link "Continue as Guest (Offline)".

---

### Screen 2: Today / Home Screen (Salah-Centric Planner)

> **Prompt for Google Stitch:**\
> Design the Home screen ("Today") of a mobile app called "Dawam", a Salah-centric study planner for Muslim students. Clean, modern minimalist UI with Deep Emerald Teal (#0F766E), Warm Amber (#D97706), and soft off-white background (#F8FAFC).\
> **Top Header:** Greeting "Assalamu Alaikum" on the left, Hijri date "19 Jumada II" and a small cloud-sync checkmark icon on the right. Below it, a subtle status line: "Dhaka • Shuruq 5:22 AM • Next: Asr in 01h 24m".\
> **Horizontal Prayer Strip:** 5 compact pill cards for Fajr (completed with emerald checkmark), Dhuhr (completed with emerald checkmark), Asr (active/upcoming highlighted in warm amber border with time "3:45 PM"), Maghrib ("5:18 PM"), and Isha ("6:42 PM").\
> **Main Content (Salah-Based Time Blocks):** An expanded white card for the current block titled "DHUHR → ASR BLOCK" with a subtle emerald "Current" badge. Inside, 2 clean task rows: 1) Unchecked circle, "DSA: Linked List Revision", small teal tag "CS", "45m", and a small emerald play button "Focus". 2) Checked emerald circle, "Math Assignment Ch-3" (strikethrough), muted tag "Math". Below this card, two collapsed accordion cards: "MAGHRIB → ISHA BLOCK (2 Tasks)" and "AFTER ISHA BLOCK (1 Task)".\
> **Floating Action Button:** Bottom-right circular emerald "+" button.\
> **Bottom Navigation Bar:** 4 clean tabs with minimalist icons: "Today" (active in emerald), "Focus", "Ibadah", "Progress".

---

### Screen 3: Focus Screen (Barakah Pomodoro Timer)

> **Prompt for Google Stitch:**\
> Design a distraction-free Focus Timer screen ("Barakah Focus") for the mobile app "Dawam" in Dark Mode (#0B1120 background, #162032 cards, #14B8A6 bright teal primary, #F59E0B warm amber accent).\
> **Top Bar:** Centered title "Barakah Focus" with a subtle "Strict Mode" lock toggle on the right, and a sleek pill dropdown selector below showing the active task: "DSA: Linked List Revision ▾".\
> **Centerpiece:** A large, minimalist circular progress ring glowing softly in emerald teal (#14B8A6). Inside the ring, crisp tabular numbers showing "42:18" and a subtle label "Deep Focus • 45m Session".\
> **Smart Salah Guard Banner:** Below the timer ring, a subtle dark card pill showing "Next Salah: Asr in 1h 20m • Safe ✓" with a tiny crescent icon.\
> **Controls:** Two clean buttons below—a prominent emerald pill button "Pause" with pause icon, and a secondary circular outline button for "Reset".\
> **Bottom Navigation Bar:** 4 dark-mode tabs ("Today", "Focus" active in teal, "Ibadah", "Progress").

---

### Screen 4: Focus Break Modal (Dhikr Break)

> **Prompt for Google Stitch:**\
> Design a peaceful mobile modal overlay for a 5-minute Pomodoro break in the "Dawam" app (Light Mode #F8FAFC with emerald #0F766E and warm gold #D97706 accents).\
> **Top:** Soft gold badge "Focus Complete! Take a 5:00 Break".\
> **Center Card:** A clean white card with a subtle Islamic geometric corner accent. Inside, show a short Arabic Dhikr "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ" in elegant Arabic typography, English transliteration "SubhanAllahi wa bihamdihi", and translation "Glory be to Allah and praise Him".\
> **Interactive Counter:** A large, tactile circular tap button showing "3 / 10" with an emerald progress ring so the user can tap to count Dhikr during their study break.\
> **Bottom:** A subtle button "Skip Break & Start Next Session".

---

### Screen 5: Ibadah Tracker Screen

> **Prompt for Google Stitch:**\
> Design the "Ibadah" tracker screen for the "Dawam" Muslim student mobile app. Clean minimalist Light Mode (#F8FAFC background, #FFFFFF cards, #0F766E emerald primary, #D97706 warm amber).\
> **Header:** Title "Daily Ibadah" on the left and a subtle soft-pill toggle "Excused Mode" on the right (for streak-safe pause).\
> **Section 1 (5 Daily Prayers):** A white card titled "Today's Salah". 5 clean rows for Fajr, Dhuhr, Asr, Maghrib, Isha. Each row has the prayer name, time, and a tappable status pill on the right: Fajr shows "Jamaat" (solid emerald pill), Dhuhr shows "Alone" (soft teal pill), Asr shows "Pending" (light gray outline pill), Maghrib shows "Pending", Isha shows "Pending".\
> **Section 2 (Quran Tilawat):** A sleek white card titled "Quran Reading" with an open book icon. Shows "Last read: Surah Al-Mulk, Ayah 15" and a soft emerald button "+ Log Today's Reading".\
> **Section 3 (Daily Adhkar):** Two side-by-side compact cards—"Morning Adhkar (5/5 ✓)" in soft emerald tint and "Evening Adhkar (0/5)" in crisp white with a warm amber sunset icon.\
> **Bottom Navigation Bar:** 4 tabs ("Today", "Focus", "Ibadah" active, "Progress").

---

### Screen 6: Progress & Nightly Muhasabah Screen

> **Prompt for Google Stitch:**\
> Design the "Progress & Muhasabah" screen for the "Dawam" mobile app. Clean minimalist UI (#F8FAFC background, #FFFFFF cards, #0F766E emerald teal, #D97706 warm amber).\
> **Top Stats Row:** Two compact KPI cards side-by-side: "12 Days" with a gold flame icon ("Dawam Streak") and "18.5 hrs" with a clock icon ("Weekly Focus").\
> **Consistency Heatmap Card:** A white card titled "30-Day Balance (Study + Ibadah)" with a small "Share Card" icon button in the top-right, displaying a GitHub-style minimalist grid of rounded squares in varying shades of emerald green.\
> **Nightly Muhasabah Card:** A highlighted card with a warm amber top border titled "Nightly Muhasabah (2 min)" with a crescent moon icon. Inside: two clean 1-to-5 star/dot rating rows for "Today's Study Focus" and "Today's Ibadah", a single-line text input "What went well today?", another input "Tomorrow's #1 Study Priority", and an emerald button "Save Reflection".\
> **Bottom Navigation Bar:** 4 tabs ("Today", "Focus", "Ibadah", "Progress" active).

---

## 3. Web SaaS & Monetization Screens (1440x900 Desktop)

### Screen 7: Web SaaS Dashboard (Desktop Study Workspace)

> **Prompt for Google Stitch:**\
> Design a calm, modern desktop Web SaaS dashboard (1440x900) for "Dawam", a Salah-centric study and Ibadah companion for Muslim students. Light Mode (#F8FAFC background, #FFFFFF cards, #0F766E Deep Emerald Teal, #D97706 Warm Amber, crisp subtle #E2E8F0 borders).\
> **Left Sidebar (240px):** Dawam crescent-book logo at top, navigation links ("Today", "Barakah Focus", "Ibadah Tracker", "Syllabus & Exams", "Progress & Muhasabah"), a compact emerald card at bottom showing "Dawam Pro • Cloud Synced ✓", and a subtle link "Download Android APK".\
> **Top Bar:** Greeting "Assalamu Alaikum, Tariq" + Hijri date "19 Jumada II • Dhaka", and a horizontal 5-prayer status strip showing Fajr ✓, Dhuhr ✓, Asr (active amber highlight "in 1h 24m"), Maghrib, Isha.\
> **Main 2-Column Workspace:**\
> - **Left Column (65%):** Expanded "DHUHR → ASR BLOCK" card with task checklist ("DSA: Linked List Revision", "OS Lab Report", each with subject tags, Pomodoro count, and quick Focus play button) + collapsed upcoming blocks ("MAGHRIB → ISHA", "AFTER ISHA").\
> - **Right Column (35%):** Two stacked cards: 1) Live compact **Barakah Pomodoro** widget showing "42:18" circular ring and Pause/Reset controls; 2) **Upcoming Exams** card showing "DSA Midterm — 6 Days Left" with a 65% syllabus progress bar.

---

### Screen 8: Dawam Pro Pricing / Paywall Screen (Mobile & Web)

> **Prompt for Google Stitch:**\
> Design a clean, trustworthy SaaS pricing and upgrade screen for "Dawam Pro" (Light Mode #F8FAFC, #0F766E emerald primary, #D97706 warm amber accent). Heading: "Elevate Your Study & Ibadah Consistency". Subtitle: "Core offline features stay free forever. Upgrade to unlock Cloud Sync, Web Dashboard, AI Coach & Deep Analytics."\
> **Billing Toggle:** Centered segmented toggle for "Monthly" vs "Yearly (Save 25%)" and a region switcher pill ("Bangladesh (BDT ৳)" selected | "Global (USD \$)").\
> **Two Pricing Cards side-by-side:**\
> 1) **Free (Forever)** — ৳0 / month: Offline Android APK & Web, Salah Time Blocks, Barakah Pomodoro, 14-day history.\
> 2) **Dawam Pro (Highlighted with emerald border & warm amber 'Most Popular' badge)** — ৳99 / month: Real-time Android + Web Cloud Sync, Unlimited History & Analytics, Exam & Syllabus Tracker, AI Barakah Coach, Study Circles, Strict Focus Mode. Primary emerald CTA button: "Upgrade with bKash / Nagad".\
> **Footer Note:** A calm, respectful banner at the bottom: "Can't afford Pro as a student? Apply for a free Dawam Waqf Scholarship →".

---

### Screen 9: Public Marketing Landing Page & APK Download (Web 1440x900)

> **Prompt for Google Stitch:**\
> Design a modern, minimalist SaaS landing page (1440x900) for "Dawam — Consistent in Ibadah, Focused in Study" using Deep Emerald Teal (#0F766E), Warm Amber Gold (#D97706), and crisp off-white (#F8FAFC).\
> **Top Navbar:** Dawam logo on the left, links ("Features", "Pricing", "Download APK") in the center, and two buttons on the right: "Sign In" and emerald button "Open Web App".\
> **Hero Section:** Centered clean headline: "Organize Your Study Around the 5 Daily Prayers." Subheadline: "The offline-first productivity & Ibadah SaaS built for Muslim students. Use seamlessly on your Android phone and laptop browser." Two prominent CTA buttons side-by-side: primary emerald button "Download Android APK (v2.0)" with Android icon, and secondary crisp outline button "Launch Web App →". Below the CTAs, a subtle trust line: "100% Ad-Free • Works Offline • Free Forever Plan".\
> **Hero Visual:** A clean mockup composition showing the Dawam Desktop Web Dashboard on a sleek laptop next to an Android phone displaying the Today Salah-Blocked Planner screen.
