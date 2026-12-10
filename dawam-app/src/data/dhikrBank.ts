export interface DhikrItem {
  id: string;
  category: 'study' | 'break' | 'morning' | 'evening' | 'general' | 'salah_prep';
  titleEn: string;
  titleBn: string;
  arabic: string;
  banglaPronunciation: string; // বাংলা উচ্চারণ
  banglaMeaning: string;       // বাংলা অর্থ
  englishMeaning: string;
  reference: string;
  recommendedCount: number;
}

/**
 * Curated authentic Dhikr & Duas with Arabic, বাংলা উচ্চারণ, বাংলা অর্থ, and English meaning.
 * Used by the non-repeating shuffled queue so users never see the same Dhikr twice in a row.
 */
export const DHIKR_DUA_BANK: DhikrItem[] = [
  {
    id: 'rabbi-zidni-ilma',
    category: 'study',
    titleEn: 'Dua for Increasing Knowledge',
    titleBn: 'জ্ঞান বৃদ্ধির দোয়া',
    arabic: 'رَبِّ زِدْنِي عِلْمًا',
    banglaPronunciation: 'রাব্বি যিদনী ইলমা',
    banglaMeaning: 'হে আমার রব! আমার জ্ঞান বৃদ্ধি করে দিন।',
    englishMeaning: 'My Lord, increase me in knowledge.',
    reference: 'Surah Ta-Ha 20:114',
    recommendedCount: 3,
  },
  {
    id: 'ilm-nafi',
    category: 'study',
    titleEn: 'Dua for Beneficial Knowledge',
    titleBn: 'উপকারী জ্ঞানের দোয়া',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    banglaPronunciation: 'আল্লাহুম্মা ইন্নী আস-আলুকা ইলমান নাফি‘আ, ওয়া রিযক্বান ত্বায়্যিবা, ওয়া ‘আমালান মুতাক্বাব্বালা',
    banglaMeaning: 'হে আল্লাহ! আমি আপনার কাছে উপকারী জ্ঞান, পবিত্র রিজিক এবং কবুল হওয়া আমল প্রার্থনা করছি।',
    englishMeaning: 'O Allah, I ask You for beneficial knowledge, pure provision, and accepted deeds.',
    reference: 'Ibn Majah 925',
    recommendedCount: 1,
  },
  {
    id: 'rabbi-ishrah',
    category: 'study',
    titleEn: 'Dua for Ease & Focus in Study',
    titleBn: 'মনোযোগ ও কাজ সহজ হওয়ার দোয়া',
    arabic: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي',
    banglaPronunciation: 'রাব্বিশ রাহলী সাদরী ওয়া ইয়াসসিরলী আমরী',
    banglaMeaning: 'হে আমার রব! আমার বক্ষ প্রশস্ত করে দিন এবং আমার কাজ সহজ করে দিন।',
    englishMeaning: 'My Lord, expand for me my chest and ease for me my task.',
    reference: 'Surah Ta-Ha 20:25-26',
    recommendedCount: 3,
  },
  {
    id: 'subhanallahi-wa-bihamdihi',
    category: 'break',
    titleEn: 'SubhanAllahi wa Bihamdihi',
    titleBn: 'সুবহানাল্লাহি ওয়া বিহামদিহি',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    banglaPronunciation: 'সুবহানাল্লাহি ওয়া বিহামদিহি, সুবহানাল্লাহিল ‘আযীম',
    banglaMeaning: 'আমি আল্লাহর পবিত্রতা ও প্রশংসা বর্ণনা করছি, মহান আল্লাহর পবিত্রতা ঘোষণা করছি।',
    englishMeaning: 'Glory be to Allah and praise Him; Glory be to Allah the Supreme.',
    reference: 'Sahih al-Bukhari 6406',
    recommendedCount: 10,
  },
  {
    id: 'astaghfirullah-azim',
    category: 'break',
    titleEn: 'Istighfar for Peace of Heart',
    titleBn: 'মনের প্রশান্তির ইস্তিগফার',
    arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ',
    banglaPronunciation: 'আস্তাগফিরুল্লাহাল ‘আযীম ওয়া আতূবু ইলাইহ',
    banglaMeaning: 'আমি মহান আল্লাহর কাছে ক্ষমা প্রার্থনা করছি এবং তাঁর দিকেই ফিরে আসছি।',
    englishMeaning: 'I seek the forgiveness of Allah the Almighty and turn to Him in repentance.',
    reference: 'Sahih Muslim 2702',
    recommendedCount: 10,
  },
  {
    id: 'la-hawla',
    category: 'break',
    titleEn: 'Treasure of Jannah (Strength)',
    titleBn: 'জান্নাতের ভান্ডার (শক্তি ও ধৈর্য)',
    arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    banglaPronunciation: 'লা হাওলা ওয়া লা ক্বুওয়াতা ইল্লা বিল্লাহ',
    banglaMeaning: 'আল্লাহর সাহায্য ছাড়া কোনো উপায় ও শক্তি নেই।',
    englishMeaning: 'There is no power nor strength except through Allah.',
    reference: 'Sahih al-Bukhari 4205',
    recommendedCount: 10,
  },
  {
    id: 'allahumma-la-sahla',
    category: 'study',
    titleEn: 'Dua When a Topic Feels Difficult',
    titleBn: 'কঠিন পড়া সহজ হওয়ার দোয়া',
    arabic: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا',
    banglaPronunciation: 'আল্লাহুম্মা লা সাহলা ইল্লা মা জা‘আলতাহু সাহলা, ওয়া আনতা তাজ‘আলুল হাযনা ইযা শি’তা সাহলা',
    banglaMeaning: 'হে আল্লাহ! আপনি যা সহজ করেন তা ছাড়া কোনো কিছুই সহজ নয়; আর আপনি চাইলে কঠিন কাজকেও সহজ করে দেন।',
    englishMeaning: 'O Allah, nothing is easy except what You make easy, and You make the difficult easy if You will.',
    reference: 'Sahih Ibn Hibban 974',
    recommendedCount: 3,
  },
  {
    id: 'hasbunallah',
    category: 'general',
    titleEn: 'Tawakkul (Reliance on Allah)',
    titleBn: 'আল্লাহর ওপর ভরসার জিকির',
    arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    banglaPronunciation: 'হাসবুনাল্লাহু ওয়া নি‘মাল ওয়াকীল',
    banglaMeaning: 'আল্লাহই আমাদের জন্য যথেষ্ট এবং তিনি কতই না উত্তম কর্মবিধায়ক।',
    englishMeaning: 'Sufficient for us is Allah, and He is the best Disposer of affairs.',
    reference: 'Surah Ali-Imran 3:173',
    recommendedCount: 7,
  },
  {
    id: 'durood-short',
    category: 'break',
    titleEn: 'Salawat upon the Prophet ﷺ',
    titleBn: 'সংক্ষিপ্ত দরূদ শরীফ',
    arabic: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    banglaPronunciation: 'আল্লাহুম্মা সাল্লি ওয়া সাল্লিম ‘আলা নাবিয়্যিনা মুহাম্মাদ',
    banglaMeaning: 'হে আল্লাহ! আমাদের নবী মুহাম্মাদ (সা.)-এর ওপর রহমত ও শান্তি বর্ষণ করুন।',
    englishMeaning: 'O Allah, send peace and blessings upon our Prophet Muhammad.',
    reference: 'At-Tabarani',
    recommendedCount: 10,
  },
  {
    id: 'ya-hayyu-ya-qayyum',
    category: 'general',
    titleEn: 'Seeking Mercy & Setting Affairs Right',
    titleBn: 'সব কাজ ঠিক হয়ে যাওয়ার দোয়া',
    arabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ أَصْلِحْ لِي شَأْنِي كُلَّهُ',
    banglaPronunciation: 'ইয়া হাইয়্যু ইয়া ক্বাইয়্যুমু বিরাহমাতিকা আস্তাগীছ, আসলিহলী শা’নী কুল্লাহ',
    banglaMeaning: 'হে চিরঞ্জীব, হে সর্বধারক! আপনার রহমতের উসিলায় সাহায্য চাই, আমার সকল অবস্থা সংশোধন করে দিন।',
    englishMeaning: 'O Ever-Living, O Sustainer, in Your mercy I seek relief; set right all my affairs.',
    reference: 'Sunan an-Nasa’i',
    recommendedCount: 3,
  },
  {
    id: 'kalima-tawhid',
    category: 'break',
    titleEn: 'Best Dhikr (La ilaha illallah)',
    titleBn: 'সর্বোত্তম জিকির',
    arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    banglaPronunciation: 'লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহু, লাহুল মুলকু ওয়া লাহুল হামদু ওয়া হুয়া ‘আলা কুল্লি শাইয়িন ক্বাদীর',
    banglaMeaning: 'আল্লাহ ছাড়া কোনো সত্য উপাস্য নেই, তিনি এক, তাঁর কোনো শরীক নেই। রাজত্ব ও প্রশংসা তাঁরই, তিনি সর্ববিষয়ে ক্ষমতাবান।',
    englishMeaning: 'None has the right to be worshipped but Allah alone, with no partner; to Him belongs all sovereignty and praise.',
    reference: 'Sahih al-Bukhari 3293',
    recommendedCount: 10,
  },
  {
    id: 'allahumma-ainni',
    category: 'salah_prep',
    titleEn: 'Dua for Consistency in Ibadah',
    titleBn: 'ইবাদতে অবিচল থাকার দোয়া',
    arabic: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
    banglaPronunciation: 'আল্লাহুম্মা আ‘ইন্নী ‘আলা যিকরিকা ওয়া শুকরিকা ওয়া হুসনি ‘ইবাদাতিক',
    banglaMeaning: 'হে আল্লাহ! আপনার জিকির, শুকরিয়া আদায় এবং উত্তমরূপে ইবাদত করতে আমাকে সাহায্য করুন।',
    englishMeaning: 'O Allah, help me to remember You, thank You, and worship You in the best manner.',
    reference: 'Sunan Abi Dawud 1522',
    recommendedCount: 3,
  },
  {
    id: 'rabbana-atina',
    category: 'general',
    titleEn: 'Comprehensive Dua (Dunya & Akhirah)',
    titleBn: 'দুনিয়া ও আখিরাতের কল্যাণের দোয়া',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    banglaPronunciation: 'রাব্বানা আতিনা ফিদ-দুনিয়া হাসানাতাও ওয়া ফিল আখিরাতি হাসানাতাও ওয়া ক্বিনা ‘আযাবান্নার',
    banglaMeaning: 'হে আমাদের রব! আমাদের দুনিয়াতে কল্যাণ দিন এবং আখিরাতেও কল্যাণ দিন, আর জাহান্নামের আজাব থেকে রক্ষা করুন।',
    englishMeaning: 'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the Fire.',
    reference: 'Surah Al-Baqarah 2:201',
    recommendedCount: 3,
  },
  {
    id: 'subhanallah-alhamdulillah',
    category: 'break',
    titleEn: 'Four Beloved Words to Allah',
    titleBn: 'আল্লাহর নিকট সবচেয়ে প্রিয় ৪টি বাক্য',
    arabic: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَٰهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ',
    banglaPronunciation: 'সুবহানাল্লাহি, ওয়াল হামদুলিল্লাহি, ওয়া লা ইলাহা ইল্লাল্লাহু, ওয়াল্লাহু আকবার',
    banglaMeaning: 'আল্লাহ পবিত্র, সকল প্রশংসা আল্লাহর, আল্লাহ ছাড়া কোনো ইলাহ নেই, এবং আল্লাহ সর্বশ্রেষ্ঠ।',
    englishMeaning: 'Glory be to Allah, praise be to Allah, none is worthy of worship but Allah, and Allah is the Greatest.',
    reference: 'Sahih Muslim 2137',
    recommendedCount: 10,
  },
  {
    id: 'bismillah-protection',
    category: 'morning',
    titleEn: 'Shield of Protection',
    titleBn: 'সকল অনিষ্ট থেকে সুরক্ষার দোয়া',
    arabic: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    banglaPronunciation: 'বিসমিল্লাহিল্লাযী লা ইয়াদুররু মা‘আসমিহী শাইউন ফিল আরদি ওয়া লা ফিস সামা-ই ওয়া হুয়াস সামী‘উল ‘আলীম',
    banglaMeaning: 'আল্লাহর নামে—যাঁর নামের সাথে আসমান ও জমিনের কোনো কিছুই ক্ষতি করতে পারে না; তিনি সর্বশ্রোতা, সর্বজ্ঞ।',
    englishMeaning: 'In the name of Allah, with whose name nothing on earth or in heaven can cause harm.',
    reference: 'Sunan Abi Dawud 5088',
    recommendedCount: 3,
  },
  {
    id: 'muqallibal-qulub',
    category: 'salah_prep',
    titleEn: 'Dua for Steadfast Heart',
    titleBn: 'দ্বীনের ওপর অবিচল থাকার দোয়া',
    arabic: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
    banglaPronunciation: 'ইয়া মুক্বাল্লিবাল ক্বুলূবি ছাব্বিত ক্বালবী ‘আলা দীনিক',
    banglaMeaning: 'হে অন্তরসমূহের পরিবর্তনকারী! আমার অন্তরকে আপনার দ্বীনের ওপর দৃঢ় রাখুন।',
    englishMeaning: 'O Turner of hearts, keep my heart firm upon Your religion.',
    reference: 'Jami at-Tirmidhi 2140',
    recommendedCount: 3,
  },
];

export const MORNING_ADHKAR_LIST: DhikrItem[] = [
  {
    id: 'm-ayatul-kursi',
    category: 'morning',
    titleEn: 'Ayat al-Kursi',
    titleBn: 'আয়াতুল কুরসি',
    arabic: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ',
    banglaPronunciation: 'আল্লাহু লা ইলাহা ইল্লা হুয়াল হাইয়্যুল ক্বাইয়্যুম, লা তা’খুযুহু সিনাতুও ওয়া লা নাউম...',
    banglaMeaning: 'আল্লাহ—তিনি ব্যতীত কোনো সত্য উপাস্য নেই। তিনি চিরঞ্জীব, সবকিছুর ধারক। তন্দ্রা ও নিদ্রা তাঁকে স্পর্শ করে না।',
    englishMeaning: 'Allah — there is no deity except Him, the Ever-Living, the Sustainer of all existence.',
    reference: 'Surah Al-Baqarah 2:255',
    recommendedCount: 1,
  },
  {
    id: 'm-subhanallah',
    category: 'morning',
    titleEn: 'SubhanAllahi wa Bihamdihi',
    titleBn: 'সুবহানাল্লাহি ওয়া বিহামদিহি',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    banglaPronunciation: 'সুবহানাল্লাহি ওয়া বিহামদিহি',
    banglaMeaning: 'আমি আল্লাহর পবিত্রতা ও প্রশংসা বর্ণনা করছি।',
    englishMeaning: 'Glory be to Allah and praise Him.',
    reference: 'Sahih Muslim 2692',
    recommendedCount: 10,
  },
  {
    id: 'm-sayyidul-istighfar',
    category: 'morning',
    titleEn: 'Sayyidul Istighfar',
    titleBn: 'সাইয়্যিদুল ইস্তিগফার',
    arabic: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ',
    banglaPronunciation: 'আল্লাহুম্মা আনতা রাব্বী লা ইলাহা ইল্লা আনতা খালাক্বতানী ওয়া আনা ‘আবদুকা...',
    banglaMeaning: 'হে আল্লাহ! আপনি আমার রব, আপনি ছাড়া কোনো সত্য উপাস্য নেই। আপনি আমাকে সৃষ্টি করেছেন এবং আমি আপনার বান্দা।',
    englishMeaning: 'O Allah, You are my Lord, none has the right to be worshipped except You.',
    reference: 'Sahih al-Bukhari 6306',
    recommendedCount: 1,
  },
  {
    id: 'm-three-quls',
    category: 'morning',
    titleEn: 'Surah Ikhlas, Falaq & Nas',
    titleBn: 'সূরা ইখলাস, ফালাক ও নাস',
    arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ • قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ • قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
    banglaPronunciation: 'ক্বুল হুয়াল্লাহু আহাদ • ক্বুল আ‘উযু বিরাব্বিল ফালাক্ব • ক্বুল আ‘উযু বিরাব্বিন্নাস',
    banglaMeaning: 'সকাল-সন্ধ্যায় ৩ বার পাঠ করলে সকল অনিষ্ট থেকে সুরক্ষার জন্য যথেষ্ট হয়।',
    englishMeaning: 'Recite three times morning and evening for complete protection.',
    reference: 'Sunan Abi Dawud 5082',
    recommendedCount: 3,
  },
];

export const EVENING_ADHKAR_LIST: DhikrItem[] = [
  {
    id: 'e-amsayna',
    category: 'evening',
    titleEn: 'Evening Gratitude',
    titleBn: 'সন্ধ্যার শুকরিয়া',
    arabic: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ',
    banglaPronunciation: 'আমসাইনা ওয়া আমসাল মুলকু লিল্লাহ, ওয়াল হামদুলিল্লাহ',
    banglaMeaning: 'আমরা এবং সমগ্র রাজত্ব আল্লাহর জন্য সন্ধ্যায় উপনীত হয়েছি, আর সকল প্রশংসা আল্লাহর।',
    englishMeaning: 'We have reached the evening and unto Allah belongs all sovereignty.',
    reference: 'Sahih Muslim 2723',
    recommendedCount: 1,
  },
  {
    id: 'e-bismillah',
    category: 'evening',
    titleEn: 'Shield of Protection',
    titleBn: 'সুরক্ষার দোয়া',
    arabic: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ',
    banglaPronunciation: 'বিসমিল্লাহিল্লাযী লা ইয়াদুররু মা‘আসমিহী শাইউন ফিল আরদি ওয়া লা ফিস সামা-ই',
    banglaMeaning: 'আল্লাহর নামে—যাঁর নামের সাথে আসমান ও জমিনের কোনো কিছুই ক্ষতি করতে পারে না।',
    englishMeaning: 'In the name of Allah, with whose name nothing can cause harm.',
    reference: 'Sunan Abi Dawud 5088',
    recommendedCount: 3,
  },
  {
    id: 'e-istighfar',
    category: 'evening',
    titleEn: 'Evening Istighfar',
    titleBn: 'সন্ধ্যার ইস্তিগফার',
    arabic: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
    banglaPronunciation: 'আস্তাগফিরুল্লাহা ওয়া আতূবু ইলাইহ',
    banglaMeaning: 'আমি আল্লাহর কাছে ক্ষমা প্রার্থনা করছি এবং তাঁর দিকেই ফিরে আসছি।',
    englishMeaning: 'I seek Allah’s forgiveness and turn to Him in repentance.',
    reference: 'Sahih al-Bukhari 6307',
    recommendedCount: 10,
  },
];

/**
 * Fisher-Yates shuffle that ensures the first item of a new cycle
 * is NEVER identical to `lastShownId`.
 */
export function buildNonRepeatingQueue(ids: string[], lastShownId?: string): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (lastShownId && arr.length > 1 && arr[0] === lastShownId) {
    const swapIdx = Math.floor(Math.random() * (arr.length - 1)) + 1;
    [arr[0], arr[swapIdx]] = [arr[swapIdx], arr[0]];
  }
  return arr;
}
