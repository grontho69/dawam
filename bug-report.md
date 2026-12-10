# Dawam Website — Bug Report

রিভিউয়ের তারিখ: ২০২৬-১২-০৯

## সারাংশ

কোড রিভিউতে ৫টি ব্যবহারকারী-প্রভাবিত সমস্যা পাওয়া গেছে। এগুলোর মধ্যে অ্যাকাউন্ট বদলালে স্থানীয় তথ্য দেখা যাওয়ার ঝুঁকি এবং দৈনিক ট্র্যাকিং ভুল দেখানোর বিষয়টি সবচেয়ে গুরুত্বপূর্ণ।

## বাগসমূহ

### 1. একই ব্রাউজারে অন্য অ্যাকাউন্টের স্থানীয় তথ্য দেখা যায়

- **অগ্রাধিকার:** উচ্চ (P1)
- **প্রভাব:** একই ডিভাইস/ব্রাউজারে একাধিক ব্যক্তি ব্যবহার করলে আগের অ্যাকাউন্টের কাজ, প্রোফাইল-সম্পর্কিত তথ্য ও ব্যক্তিগত ট্র্যাকিং নতুন অ্যাকাউন্টে থেকে যেতে পারে।
- **পুনরুৎপাদন:** অ্যাকাউন্ট A দিয়ে কিছু task/ইবাদত/নোট যোগ করুন → সাইন আউট করুন → অ্যাকাউন্ট B দিয়ে লগইন করুন।
- **প্রত্যাশিত:** B শুধু B-এর তথ্য দেখবে।
- **বর্তমান আচরণ:** Zustand-এর সব তথ্য একই `localStorage` key-তে রাখা হয়। লগইন শুধু profile identity বদলায়; সাইন আউট শুধু authenticated/role state বদলায়, ব্যক্তিগত store পরিষ্কার বা user অনুযায়ী আলাদা করে না।
- **প্রমাণ:** [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L578), [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L595), [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L972)

### 2. দৈনিক ট্র্যাকার নতুন দিনে রিসেট হয় না

- **অগ্রাধিকার:** উচ্চ (P1)
- **প্রভাব:** আগের দিনের সালাতের অবস্থা, কুরআন পাঠ, আজকার কাউন্ট, ফোকাস সময় ও মুহাসাবার “সেভড” অবস্থা পরের দিনেও “আজকের” হিসাব হিসেবে দেখা যেতে পারে।
- **পুনরুৎপাদন:** কোনো ট্র্যাকার আপডেট করে দিন পার করুন (বা পরের দিন অ্যাপ খুলুন)।
- **প্রত্যাশিত:** নতুন দিনের দৈনিক কাউন্টার/স্ট্যাটাস শূন্য বা নতুন দিনের প্রাথমিক অবস্থায় শুরু হবে; আগের দিনের ফল ইতিহাসে থাকবে।
- **বর্তমান আচরণ:** এসব মান persistent store-এ থাকে, কিন্তু তারিখভিত্তিক key বা দিন বদল শনাক্ত করে reset করার ব্যবস্থা নেই।
- **প্রমাণ:** [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L425), [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L433), [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L441), [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L450), [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L972)

### 3. Task ও সালাত লগ ক্লাউডে সিঙ্ক হয় না

- **অগ্রাধিকার:** উচ্চ (P1)
- **প্রভাব:** task বা সালাতের অবস্থা বদলালে পরিবর্তনটি এই ডিভাইসের লোকাল স্টোরে থাকে; অন্য ডিভাইসে লগইন করলে আপডেট অনুপস্থিত থাকতে পারে। ডিভাইসের লোকাল ডেটা হারালেও পরিবর্তন ফেরত পাওয়ার নিশ্চয়তা নেই।
- **পুনরুৎপাদন:** লগইন অবস্থায় task সম্পন্ন করুন বা সালাতের অবস্থা বদলান → অন্য ডিভাইস/ব্রাউজারে একই অ্যাকাউন্ট খুলুন।
- **প্রত্যাশিত:** পরিবর্তন ক্লাউডে লেখা ও লগইনের সময় পুনরায় লোড হবে।
- **বর্তমান আচরণ:** ক্লাউডে লেখার `syncTasksToCloud` ও `syncSalahLogToCloud` ফাংশন আছে, কিন্তু `src`-এ এগুলো শুধু সংজ্ঞায়িত—কোনো UI/store action থেকে কল হয় না। ক্লাউড থেকে task/salah history hydrate করার কলও পাওয়া যায়নি।
- **প্রমাণ:** [cloudService.ts](dawam-app/src/services/cloudService.ts#L119), [cloudService.ts](dawam-app/src/services/cloudService.ts#L140), [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L632), [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L727)

### 4. সার্ভারে সংরক্ষিত প্রার্থনা-সেটিংস লগইনের পর ফেরত আসে না

- **অগ্রাধিকার:** মাঝারি (P2)
- **প্রভাব:** অন্য ব্রাউজার/ডিভাইসে লগইন করলে শহর, latitude/longitude, হিসাব পদ্ধতি, মাযহাব, হিজরি offset ও অন্যান্য সংরক্ষিত পছন্দ স্থানীয়/default মানেই থাকতে পারে।
- **পুনরুৎপাদন:** এক ডিভাইসে সেটিংস বদলান ও সেভ করুন → অন্য ডিভাইসে একই অ্যাকাউন্টে লগইন করুন।
- **প্রত্যাশিত:** প্রোফাইলের সার্ভার-সংরক্ষিত সেটিংস নতুন ডিভাইসে লোড হবে।
- **বর্তমান আচরণ:** `syncProfileToCloud` এসব পছন্দ লেখে, কিন্তু `fetchServerProfile`-এর query-তে সেগুলো নেই; অ্যাপের auth hydration-ও কেবল কিছু profile field ও plan tier আপডেট করে।
- **প্রমাণ:** [cloudService.ts](dawam-app/src/services/cloudService.ts#L104), [authService.ts](dawam-app/src/services/authService.ts#L115), [App.tsx](dawam-app/src/App.tsx#L114)

### 5. নতুন/লোকাল ইনস্টলে ডেমো তথ্য বাস্তব ব্যবহারকারীর হিসাব হিসেবে দেখায়

- **অগ্রাধিকার:** মাঝারি (P2)
- **প্রভাব:** অ্যাপের প্রথম ব্যবহারে কৃত্রিম ২৯ দিনের ইতিহাস, আগে থেকে লগ করা সালাত/আজকার/ফোকাস সময়, নমুনা task ও payment request দেখা যেতে পারে। ফলে প্রগ্রেস ও অ্যাডমিন তালিকা বাস্তব তথ্য নয়।
- **পুনরুৎপাদন:** পরিষ্কার ব্রাউজার storage-এ, বিশেষ করে Supabase কনফিগার না করে অ্যাপ খুলুন।
- **প্রত্যাশিত:** নতুন ব্যবহারকারীর ট্র্যাকার ও ইতিহাস খালি/শূন্য থাকবে; ডেমো কনটেন্ট থাকলে স্পষ্টভাবে demo হিসেবে চিহ্নিত হবে।
- **বর্তমান আচরণ:** store initialization-এ নির্দিষ্ট নমুনা history, আগে থেকে পূরণ করা দৈনিক কাউন্টার এবং payment request রাখা আছে।
- **প্রমাণ:** [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L264), [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L425), [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L450), [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L465), [useDawamStore.ts](dawam-app/src/store/useDawamStore.ts#L475)

## যাচাই

- `npm --prefix dawam-app run build` — সফল।
- এটি কোড-ভিত্তিক রিভিউ; লাইভ Supabase প্রজেক্ট বা একাধিক বাস্তব ডিভাইসে runtime পরীক্ষা করা হয়নি।
