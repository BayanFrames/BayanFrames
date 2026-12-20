import { CitationFormat, QuranSlide, ReciterOption, TranslationEdition } from '../../types';
import {
  estimateArabicSpokenWeight,
  isMadaniNumberedReciter,
  mapHafsAyahToMadani,
} from './riwayahAyahMap';

export interface SurahSummary {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

export const RECITERS: ReciterOption[] = [
  // Verified Hafs 'an Asim Reciters (Islamic Network CDN)
  { id: 'ar.alafasy', name: 'Mishary Rashid Alafasy', arabicName: 'مشاري راشد العفاسي', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.alafasy', bitrate: 128 },
  { id: 'ar.abdulbasitmurattal', name: 'Abdul Basit Abdus Samad', arabicName: 'عبدالباسط عبدالصمد', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.abdulbasitmurattal', bitrate: 192 },
  { id: 'ar.abdulsamad', name: 'Abdul Basit Abdus Samad', arabicName: 'عبدالباسط عبدالصمد (مجود)', style: 'Mujawwad', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.abdulsamad', bitrate: 64 },
  { id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary', arabicName: 'محمود خليل الحصري', style: 'Classic Murattal', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.husary', bitrate: 128 },
  { id: 'ar.husarymujawwad', name: 'Mahmoud Khalil Al-Husary', arabicName: 'الحصري (مجود)', style: 'Mujawwad', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.husarymujawwad', bitrate: 128 },
  { id: 'ar.minshawi', name: 'Muhammad Siddiq Al-Minshawi', arabicName: 'محمد صديق المنشاوي', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.minshawi', bitrate: 128 },
  { id: 'ar.minshawimujawwad', name: 'Muhammad Siddiq Al-Minshawi', arabicName: 'المنشاوي (مجود)', style: 'Mujawwad', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.minshawimujawwad', bitrate: 64 },
  { id: 'ar.mahermuaiqly', name: 'Maher Al-Muaiqly', arabicName: 'ماهر المعيقلي', style: 'Haramain', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.mahermuaiqly', bitrate: 128 },
  { id: 'ar.abdurrahmaansudais', name: 'Abdur-Rahman As-Sudais', arabicName: 'عبدالرحمن السديس', style: 'Haramain', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.abdurrahmaansudais', bitrate: 192 },
  { id: 'ar.saoodshuraym', name: 'Saood Ash-Shuraim', arabicName: 'سعود الشريم', style: 'Haramain', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.saoodshuraym', bitrate: 64 },

  // Verified Warsh 'an Nafi' Reciters (EveryAyah CDN)
  { id: 'ea_warsh_dosary', name: 'Ibrahim Al-Dosary', arabicName: 'إبراهيم الدوسري (ورش)', style: 'Murattal', riwayah: "Warsh 'an Nafi'", source: 'everyayah', edition: 'warsh/warsh_ibrahim_aldosary_128kbps', bitrate: 128 },
  { id: 'ea_warsh_jazaery', name: 'Yassin Al-Jazaery', arabicName: 'ياسين الجزائري (ورش)', style: 'Murattal', riwayah: "Warsh 'an Nafi'", source: 'everyayah', edition: 'warsh/warsh_yassin_al_jazaery_64kbps', bitrate: 64 },
  { id: 'ea_warsh_abdulbasit', name: 'Abdul Basit Abdus Samad (Warsh)', arabicName: 'عبدالباسط (رواية ورش)', style: 'Classic Murattal', riwayah: "Warsh 'an Nafi'", source: 'everyayah', edition: 'warsh/warsh_Abdul_Basit_128kbps', bitrate: 128 },

  // Additional Verified Hafs 'an Asim Reciters (EveryAyah & Islamic Network)
  { id: 'ea_yasser_dosari', name: 'Yasser Al-Dosari', arabicName: 'ياسر الدوسري', style: 'Haramain', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Yasser_Ad-Dussary_128kbps', bitrate: 128 },
  { id: 'ea_nasser_qatami', name: 'Nasser Al-Qatami', arabicName: 'ناصر القطامي', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Nasser_Alqatami_128kbps', bitrate: 128 },
  { id: 'ea_juhany', name: 'Abdullah Awwad Al-Juhany', arabicName: 'عبدالله عواد الجهني', style: 'Haramain', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Abdullaah_3awwaad_Al-Juhaynee_128kbps', bitrate: 128 },
  { id: 'ea_salah_budair', name: 'Salah Al-Budair', arabicName: 'صلاح البدير', style: 'Madinah', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Salah_Al_Budair_128kbps', bitrate: 128 },
  { id: 'ea_muhsin_qasim', name: 'Abdul Muhsin Al-Qasim', arabicName: 'عبد المحسن القاسم', style: 'Madinah', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Muhsin_Al_Qasim_192kbps', bitrate: 192 },
  { id: 'ea_ghamdi', name: 'Saad Al-Ghamdi', arabicName: 'سعد الغامدي', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Ghamadi_40kbps', bitrate: 40 },
  { id: 'ea_fares_abbad', name: 'Fares Abbad', arabicName: 'فارس عباد', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Fares_Abbad_64kbps', bitrate: 64 },
  { id: 'ar.shaatree', name: 'Abu Bakr Ash-Shatri', arabicName: 'أبو بكر الشاطري', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.shaatree', bitrate: 128 },
  { id: 'ar.ahmedajamy', name: 'Ahmed ibn Ali al-Ajamy', arabicName: 'أحمد بن علي العجمي', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.ahmedajamy', bitrate: 128 },
  { id: 'ar.hanirifai', name: 'Hani Ar-Rifai', arabicName: 'هاني الرفاعي', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.hanirifai', bitrate: 192 },
  { id: 'ar.abdullahbasfar', name: 'Abdullah Basfar', arabicName: 'عبد الله بصفر', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.abdullahbasfar', bitrate: 192 },
  { id: 'ar.hudhaify', name: 'Ali Al-Hudhaify', arabicName: 'علي الحذيفي', style: 'Madinah', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.hudhaify', bitrate: 128 },
  { id: 'ar.muhammadayyoub', name: 'Muhammad Ayyub', arabicName: 'محمد أيوب', style: 'Madinah', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.muhammadayyoub', bitrate: 128 },
  { id: 'ar.muhammadjibreel', name: 'Muhammad Jibreel', arabicName: 'محمد جبريل', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.muhammadjibreel', bitrate: 128 },
  { id: 'ar.ibrahimakhbar', name: 'Ibrahim Al-Akhdar', arabicName: 'إبراهيم الأخضر', style: 'Madinah', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.ibrahimakhbar', bitrate: 32 },
  { id: 'ar.aymanswoaid', name: 'Ayman Sowaid', arabicName: 'أيمن سويد', style: 'Tajweed', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.aymanswoaid', bitrate: 64 },
  { id: 'ar.parhizgar', name: 'Shahriar Parhizgar', arabicName: 'شهريار پرهيزگار', style: 'Mujawwad', riwayah: "Hafs 'an Asim", source: 'islamic-network', edition: 'ar.parhizgar', bitrate: 48 },
  { id: 'ea_ali_jaber', name: 'Ali Jaber', arabicName: 'علي جابر', style: 'Classic Haramain', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Ali_Jaber_64kbps', bitrate: 64 },
  { id: 'ea_tablawi', name: 'Mohamed At-Tablawi', arabicName: 'محمد الطبلاوي', style: 'Mujawwad', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Mohammad_al_Tablaway_128kbps', bitrate: 128 },
  { id: 'ea_mustafa_ismail', name: 'Mustafa Ismail', arabicName: 'مصطفى إسماعيل', style: 'Classic Egyptian', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Mustafa_Ismail_48kbps', bitrate: 48, availableSurahs: [1,2,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  { id: 'ea_al_banna', name: 'Mahmoud Ali Al-Banna', arabicName: 'محمود علي البنا', style: 'Classic Murattal', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'mahmoud_ali_al_banna_32kbps', bitrate: 32 },
  { id: 'ea_salah_bukhatir', name: 'Salah Bukhatir', arabicName: 'صلاح بوخاطر', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Salaah_AbdulRahman_Bukhatir_128kbps', bitrate: 128 },
  { id: 'ea_khalifa_tunaiji', name: 'Khalifa Al-Tunaiji', arabicName: 'خليفة الطنيجي', style: 'Tajweed', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'khalefa_al_tunaiji_64kbps', bitrate: 64 },
  { id: 'ea_abdullah_matroud', name: 'Abdullah Al-Matroud', arabicName: 'عبد الله المطرود', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Abdullah_Matroud_128kbps', bitrate: 128 },
  { id: 'ea_ahmed_naina', name: 'Ahmed Naina', arabicName: 'أحمد نعينع', style: 'Classic Murattal', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Ahmed_Neana_128kbps', bitrate: 128 },
  { id: 'ea_sahl_yassin', name: 'Sahl Yasin', arabicName: 'سهل ياسين', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Sahl_Yassin_128kbps', bitrate: 128 },
  { id: 'ea_nabil_rifai', name: 'Nabil Ar-Rifai', arabicName: 'نبيل الرفاعي', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Nabil_Rifa3i_48kbps', bitrate: 48 },
  { id: 'ea_husary_muallim', name: 'Mahmoud Khalil Al-Husary (Muallim)', arabicName: 'الحصري (المعلم)', style: 'Muallim', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Husary_Muallim_128kbps', bitrate: 128 },
  { id: 'ea_minshawi_muallim', name: 'Muhammad Siddiq Al-Minshawi (Muallim)', arabicName: 'المنشاوي (المعلم)', style: 'Muallim', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Minshawy_Teacher_128kbps', bitrate: 128 },

  // Newly Verified EveryAyah Reciters (Hafs 'an Asim)
  { id: 'ea_khalid_qahtani', name: 'Khalid Abdullah Al-Qahtani', arabicName: 'خالد القحطاني', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps', bitrate: 192 },
  { id: 'ea_yaser_salamah', name: 'Yasser Salamah', arabicName: 'ياسر سلامة', style: 'Hadr / Murattal', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Yaser_Salamah_128kbps', bitrate: 128 },
  { id: 'ea_muhammad_abdulkareem', name: 'Muhammad Abdul-Kareem', arabicName: 'محمد عبدالكريم', style: 'Sudanese Murattal', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Muhammad_AbdulKareem_128kbps', bitrate: 128 },
  { id: 'ea_karim_mansoori', name: 'Karim Mansoori', arabicName: 'كريم منصوري', style: 'Mujawwad', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Karim_Mansoori_40kbps', bitrate: 40 },
  { id: 'ea_ali_suesy', name: 'Ali Hajjaj Al-Suesy', arabicName: 'علي حجاج السويسي', style: 'Classic Egyptian', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Ali_Hajjaj_AlSuesy_128kbps', bitrate: 128 },
  { id: 'ea_aziz_alili', name: 'Aziz Alili', arabicName: 'عزيز عليلي', style: 'Melodic Murattal', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'aziz_alili_128kbps', bitrate: 128 },
  { id: 'ea_akram_alaqimy', name: 'Akram Al-Alaqimy', arabicName: 'أكرم العلاقمي', style: 'Murattal', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Akram_AlAlaqimy_128kbps', bitrate: 128 },
  { id: 'ea_minshawi_128', name: 'Muhammad Siddiq Al-Minshawi (128k)', arabicName: 'المنشاوي (جودة عالية)', style: 'Murattal HD', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Minshawy_Murattal_128kbps', bitrate: 128 },
  { id: 'ea_husary_mujawwad_128', name: 'Al-Husary Mujawwad (EveryAyah)', arabicName: 'الحصري (مجود إيفري آية)', style: 'Mujawwad', riwayah: "Hafs 'an Asim", source: 'everyayah', edition: 'Husary_128kbps_Mujawwad', bitrate: 128 },

  // Verified MP3Quran Timed Reciters (Per-Ayah Timestamps across 6 Riwayat)
  { id: 'mq_khalid_jalil', name: 'Khalid Al-Jalil', arabicName: 'خالد الجليل', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'khalid-jalil', mp3quranReadId: 20, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/khalid-jalil/r1/', bitrate: 128 },
  { id: 'mq_bandar_baleela', name: 'Bandar Baleela', arabicName: 'بندر بليلة', style: 'Haramain Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'bandar-baleela', mp3quranReadId: 217, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/bandar-baleela/r1/', bitrate: 128 },
  { id: 'mq_raad_kurdi', name: 'Raad Al Kurdi', arabicName: 'رعد محمد الكردي', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'raad-kurdi', mp3quranReadId: 221, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/raad-kurdi/r1/', bitrate: 128 },
  { id: 'mq_wadee_yamani', name: 'Wadeea Al-Yamani', arabicName: 'وديع اليمني', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'wadee-yamani', mp3quranReadId: 219, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/wadee-yamani/r1/', bitrate: 128 },
  { id: 'mq_mansour_salimi', name: 'Mansour Al-Salemi', arabicName: 'منصور السالمي', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'mansour-salimi', mp3quranReadId: 245, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/mansour-salimi/r1/', bitrate: 128 },
  { id: 'mq_idrees_abkar', name: 'Idrees Abkr', arabicName: 'إدريس أبكر', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'idrees-abkar', mp3quranReadId: 12, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/idrees-abkar/r1/', bitrate: 128 },
  { id: 'mq_ahmad_nufais', name: 'Ahmad Al-Nufais', arabicName: 'أحمد النفيس', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'ahmad-nufais', mp3quranReadId: 259, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/ahmad-nufais/r1/', bitrate: 128 },
  { id: 'mq_abdulrahman_oosi', name: 'Abdulrahman Al-Oosi', arabicName: 'عبدالرحمن العوسي', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdulrahman-oosi', mp3quranReadId: 225, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdulrahman-oosi/r1/', bitrate: 128 },
  { id: 'mq_haitham_dukhain', name: 'Haitham Al-Dukhain', arabicName: 'هيثم الدخين', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'haitham-dukhain', mp3quranReadId: 273, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/haitham-dukhain/r1/', bitrate: 128 },
  { id: 'mq_hassan_saleh', name: 'Hassan Saleh', arabicName: 'حسن صالح', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'hassan-saleh', mp3quranReadId: 299, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/hassan-saleh/r1/', bitrate: 128 },
  { id: 'mq_tawfeeq_sayegh', name: 'Tawfeeq As-Sayegh', arabicName: 'توفيق الصايغ', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'tawfeeq-sayegh', mp3quranReadId: 17, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/tawfeeq-sayegh/r1/', bitrate: 128 },
  { id: 'mq_abdulrasheed_sufi', name: 'Abdulrasheed Sufi', arabicName: 'عبدالرشيد صوفي', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdulrasheed-sufi', mp3quranReadId: 258, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r3/', bitrate: 128 },
  { id: 'mq_warsh_kouchi', name: 'Laayoun Al-Kouchi (Warsh)', arabicName: 'العيون الكوشي (ورش)', style: 'Moroccan Warsh', riwayah: "Warsh 'an Nafi'", source: 'mp3quran-timed', edition: 'laayoun-kouchi-warsh', mp3quranReadId: 16, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/laayoun-kouchi/r1/', bitrate: 128 },
  { id: 'mq_qaloon_dokali', name: 'Ad-Dukali Al-Alim (Qaloon)', arabicName: 'الدوكالي محمد العالم (قالون)', style: 'Libyan Qaloon', riwayah: "Qaloon 'an Nafi'", source: 'mp3quran-timed', edition: 'dokali-qaloon', mp3quranReadId: 208, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/dokali-alim/r1/', bitrate: 128 },
  { id: 'mq_qaloon_husary', name: 'Al-Husary (Qaloon)', arabicName: 'الحصري (رواية قالون)', style: 'Timed Qaloon', riwayah: "Qaloon 'an Nafi'", source: 'mp3quran-timed', edition: 'husary-qaloon', mp3quranReadId: 270, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r5/', bitrate: 128 },
  { id: 'mq_douri_husary', name: 'Al-Husary (Al-Douri)', arabicName: 'الحصري (الدوري عن أبي عمرو)', style: 'Timed Al-Douri', riwayah: "Al-Douri 'an Abi Amr", source: 'mp3quran-timed', edition: 'husary-douri', mp3quranReadId: 269, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r4/', bitrate: 128 },
  { id: 'mq_shubah_hudhaify', name: 'Ali Al-Hudhaify (Shubah)', arabicName: 'الحذيفي (شعبة عن عاصم)', style: 'Timed Shubah', riwayah: "Shu'bah 'an Asim", source: 'mp3quran-timed', edition: 'hudhaify-shubah', mp3quranReadId: 305, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r3/', bitrate: 128 },
  // Newly Verified MP3Quran Timed Reciters (Warsh, Qaloon, Al-Soosi & Hafs)
  { id: 'mq_warsh_qazabri', name: 'Omar Al-Qazabri (Warsh)', arabicName: 'عمر القزابري (ورش)', style: 'Moroccan Warsh', riwayah: "Warsh 'an Nafi'", source: 'mp3quran-timed', edition: 'omar-kazabri-warsh', mp3quranReadId: 80, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/omar-kazabri/r1/', bitrate: 128 },
  { id: 'mq_warsh_husary', name: 'Al-Husary (Warsh)', arabicName: 'الحصري (رواية ورش)', style: 'Timed Warsh', riwayah: "Warsh 'an Nafi'", source: 'mp3quran-timed', edition: 'husary-warsh', mp3quranReadId: 120, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r3/', bitrate: 128 },
  { id: 'mq_warsh_saayed', name: 'Mohammad Saayed (Warsh)', arabicName: 'محمد سايد (ورش)', style: 'Timed Warsh', riwayah: "Warsh 'an Nafi'", source: 'mp3quran-timed', edition: 'muhammad-saayed-warsh', mp3quranReadId: 134, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/muhammad-saayed/r1/', bitrate: 128 },
  { id: 'mq_warsh_yassen', name: 'Al-Qaria Yassen (Warsh)', arabicName: 'القارئ ياسين (ورش)', style: 'Timed Warsh', riwayah: "Warsh 'an Nafi'", source: 'mp3quran-timed', edition: 'yassen-jazairi-warsh', mp3quranReadId: 14, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/yassen-jazairi/r1/', bitrate: 128 },
  { id: 'mq_qaloon_hudhaify', name: 'Ali Al-Hudhaify (Qaloon)', arabicName: 'علي الحذيفي (قالون)', style: 'Madinah Qaloon', riwayah: "Qaloon 'an Nafi'", source: 'mp3quran-timed', edition: 'hudhaify-qaloon', mp3quranReadId: 75, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r2/', bitrate: 128 },
  { id: 'mq_soosi_soufi', name: 'Abdulrasheed Soufi (Al-Soosi)', arabicName: 'عبدالرشيد صوفي (السوسي)', style: 'Timed Al-Soosi', riwayah: "Al-Soosi 'an Abi Amr", source: 'mp3quran-timed', edition: 'abdulrasheed-soosi', mp3quranReadId: 65, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r2/', bitrate: 128 },
  { id: 'mq_zain_ahmad', name: 'Al-Zain Mohammad Ahmad', arabicName: 'الزين محمد أحمد', style: 'Sudanese Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'zain-ahmad', mp3quranReadId: 13, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/zain-ahmad/r1/', bitrate: 128 },
  { id: 'mq_buaijan', name: 'Abdullah Al-Buaijan', arabicName: 'عبدالله البعيجان', style: 'Madinah Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdullah-buaijan', mp3quranReadId: 58, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdullah-buaijan/r1/', bitrate: 128 },
  { id: 'mq_talib_humaid', name: 'Ahmad Talib bin Humaid', arabicName: 'أحمد طالب بن حميد', style: 'Madinah Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'ahmad-humaid', mp3quranReadId: 137, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/ahmad-humaid/r1/', bitrate: 128 },
  { id: 'mq_mohammad_khalil', name: 'Mohammad Khalil Al-Qari', arabicName: 'محمد خليل القارئ', style: 'Madinah Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'muhammad-khalil', mp3quranReadId: 229, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/muhammad-khalil/r1/', bitrate: 128 },
  { id: 'mq_abdulaziz_turki', name: 'Abdulaziz Al-Turki', arabicName: 'عبدالعزيز التركي', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdulaziz-turki', mp3quranReadId: 282, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdulaziz-turki/r1/', bitrate: 128 },
  { id: 'mq_masarawi', name: 'Ahmad Issa Al Maasaraawi', arabicName: 'أحمد عيسى المعصراوي', style: 'Azhar Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'ahmad-masarawi', mp3quranReadId: 289, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/ahmad-masarawi/r1/', bitrate: 128 },
  { id: 'mq_adel_rayyan', name: 'Adel Rayyan', arabicName: 'عادل ريان', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'adel-rayyan', mp3quranReadId: 48, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/adel-rayyan/r1/', bitrate: 128 },
  { id: 'mq_thubaiti', name: 'Abdelbari Al-Thubaiti', arabicName: 'عبدالبارئ الثبيتي', style: 'Madinah Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdulbari-thubaiti', mp3quranReadId: 49, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdulbari-thubaiti/r1/', bitrate: 128 },
  { id: 'mq_abdulaziz_ahmad', name: 'Abdulaziz Al-Ahmad', arabicName: 'عبدالعزيز الأحمد', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdulaziz-ahmad', mp3quranReadId: 55, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdulaziz-ahmad/r1/', bitrate: 128 },
  { id: 'mq_abdulaziz_zahrani', name: 'Abdulaziz Az-Zahrani', arabicName: 'عبدالعزيز الزهراني', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdulaziz-zahrani', mp3quranReadId: 56, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdulaziz-zahrani/r1/', bitrate: 128 },
  { id: 'mq_kanakeri', name: 'Abdulhadi Kanakeri', arabicName: 'عبدالهادي كناكري', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdulhadi-kanakeri', mp3quranReadId: 70, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdulhadi-kanakeri/r1/', bitrate: 128 },
  { id: 'mq_wadood_haneef', name: 'Abdulwadood Haneef', arabicName: 'عبدالودود حنيف', style: 'Madinah Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdulwadood-haneef', mp3quranReadId: 71, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdulwadood-haneef/r1/', bitrate: 128 },
  { id: 'mq_wali_arkani', name: 'Abdulwali Al-Arkani', arabicName: 'عبدالولي الأركاني', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdulwali-arkani', mp3quranReadId: 72, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdulwali-arkani/r1/', bitrate: 128 },
  { id: 'mq_hawashi', name: 'Ahmad Al-Hawashi', arabicName: 'أحمد الحواشي', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'ahmad-hawashi', mp3quranReadId: 6, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/ahmad-hawashi/r1/', bitrate: 128 },
  { id: 'mq_abdulkafi', name: 'Khalid Abdulkafi', arabicName: 'خالد عبدالكافي', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'khalid-abdulkafi', mp3quranReadId: 22, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/khalid-abdulkafi/r1/', bitrate: 128 },
  { id: 'mq_daghistani', name: 'Zaki Daghistani', arabicName: 'زكي داغستاني', style: 'Hijazi Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'zaki-daghistani', mp3quranReadId: 33, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/zaki-daghistani/r1/', bitrate: 128 },
  { id: 'mq_shirzad', name: 'Shirazad Taher', arabicName: 'شيرزاد طاهر', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'shirzad-taher', mp3quranReadId: 38, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/shirzad-taher/r1/', bitrate: 128 },
  { id: 'mq_saleh_sahood', name: 'Saleh Alsahood', arabicName: 'صالح الصاهود', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'saleh-sahood', mp3quranReadId: 40, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/saleh-sahood/r1/', bitrate: 128 },
  { id: 'mq_salah_hashim', name: 'Salah Alhashim', arabicName: 'صلاح الهاشم', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'salah-hashim', mp3quranReadId: 44, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/salah-hashim/r1/', bitrate: 128 },
  { id: 'mq_abdullah_khayyat', name: 'Abdullah Khayyat', arabicName: 'عبدالله خياط', style: 'Haramain Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdullah-khayyat', mp3quranReadId: 61, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdullah-khayyat/r1/', bitrate: 128 },
  { id: 'mq_emad_hafez', name: 'Emad Zuhair Hafez', arabicName: 'عماد زهير حافظ', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'imad-hafez', mp3quranReadId: 78, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/imad-hafez/r1/', bitrate: 128 },
  { id: 'mq_neamah_hassan', name: 'Neamah Al-Hassan', arabicName: 'نعمة الحسان', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'neama-hassan', mp3quranReadId: 88, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/neama-hassan/r1/', bitrate: 128 },
  { id: 'mq_majed_zamil', name: 'Majed Al-Zamil', arabicName: 'ماجد الزامل', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'majed-zamil', mp3quranReadId: 139, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/majed-zamil/r1/', bitrate: 128 },
  { id: 'mq_khalid_mohanna', name: 'Khalid Al-Mohana', arabicName: 'خالد المهنا', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'khalid-mohanna', mp3quranReadId: 159, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/khalid-mohanna/r1/', bitrate: 128 },
  { id: 'mq_abdulrahman_majed', name: 'Abdulrahman Al-Majed', arabicName: 'عبدالرحمن الماجد', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdulrahman-majed', mp3quranReadId: 236, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdulrahman-majed/r1/', bitrate: 128 },
  { id: 'mq_abdullah_mousa', name: 'Abdullah Al-Mousa', arabicName: 'عبدالله الموسى', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdullah-mousa', mp3quranReadId: 243, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdullah-mousa/r1/', bitrate: 128 },
  { id: 'mq_abdullah_khalaf', name: 'Abdullah Al-Khalaf', arabicName: 'عبدالله الخلف', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdullah-khalaf', mp3quranReadId: 244, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdullah-khalaf/r1/', bitrate: 128 },
  { id: 'mq_ahmad_deban', name: 'Ahmad Deban', arabicName: 'أحمد ديبان', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'ahmad-deeban', mp3quranReadId: 265, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/ahmad-deeban/r1/', bitrate: 128 },
  { id: 'mq_peshawa_kurdi', name: 'Peshawa Qadr Al-Kurdi', arabicName: 'بيشه وا قادر الكردي', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'peshawa-kurdi', mp3quranReadId: 268, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/peshawa-kurdi/r1/', bitrate: 128 },
  { id: 'mq_saleh_shamrani', name: 'Saleh Al-Shamrani', arabicName: 'صالح الشمراني', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'saleh-shamrani', mp3quranReadId: 300, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/saleh-shamrani/r1/', bitrate: 128, availableSurahs: [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  { id: 'mq_anas_emadi', name: 'Anas Al-Emadi', arabicName: 'أنس العمادي', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'anas-emadi', mp3quranReadId: 314, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/anas-emadi/r1/', bitrate: 128 },
  { id: 'mq_muhammad_burhaji', name: 'Muhammad Burhaji', arabicName: 'محمد برهجي', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'muhammad-burhaji', mp3quranReadId: 340, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/muhammad-burhaji/r1/', bitrate: 128 },

  // Verified Partial-Quran Timed Reciters (Selected Surahs / Juz Collections)
  { id: 'mq_fahad_kandari', name: 'Fahad Al-Kandari', arabicName: 'فهد الكندري', style: 'Partial Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'fahad-kandari', mp3quranReadId: 83, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/fahad-kandari/r1/', bitrate: 128, availableSurahs: [1,2,6,14,17,18,19,22,23,30,31,36,42,51,52,53,54,55,56,57,58,59,60,61,62,63,64,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  { id: 'mq_mohammad_barrak', name: 'Mohammed Al-Barrak', arabicName: 'محمد البراك', style: 'Partial Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'muhammad-barrak', mp3quranReadId: 105, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/muhammad-barrak/r1/', bitrate: 128, availableSurahs: [1,12,14,36,37,44,45,50,51,52,53,54,55,56,57,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  { id: 'mq_shaban_sayiaad', name: 'Shaban Al-Sayiaad', arabicName: 'شعبان الصياد', style: 'Partial Egyptian', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'shaban-sayyad', mp3quranReadId: 37, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/shaban-sayyad/r1/', bitrate: 128, availableSurahs: [2,4,5,6,7,9,10,11,12,13,16,17,19,20,21,22,24,26,27,28,29,32,33,38,40,41,42,43,45,46,47,52,53,54,59,60,67,68,69,77,78,79,80,81,82,87,88,89,90,91,92,94,95,96,97,98,99,100,101,102,103,104,105] },
  { id: 'mq_husayni_azazi', name: 'Al-Husayni Al-Azazi', arabicName: 'الحسيني العزازي', style: 'Partial Muallim', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'husayni-azazi', mp3quranReadId: 11, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/husayni-azazi/r1/', bitrate: 128, availableSurahs: [58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  { id: 'mq_sami_dosari', name: 'Sami Al-Dosari', arabicName: 'سامي الدوسري', style: 'Partial Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'sami-dosari', mp3quranReadId: 35, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/sami-dosari/r1/', bitrate: 128, availableSurahs: [2,8,9,12,13,14,29,30,31,32,33,34,35,39,40,41,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  { id: 'mq_saleh_talib', name: 'Saleh Al-Talib', arabicName: 'صالح آل طالب', style: 'Haramain Partial', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'saleh-talib', mp3quranReadId: 41, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/saleh-talib/r1/', bitrate: 128, availableSurahs: [1,25,34,38,39,44,45,46,47,55,56,57,58,59,60,61,70,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86] },
  { id: 'mq_ahmad_saud', name: 'Ahmad Saud', arabicName: 'أحمد سعود', style: 'Juz Amma Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'ahmad-saud', mp3quranReadId: 7, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/ahmad-saud/r1/', bitrate: 128, availableSurahs: [85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  { id: 'mq_sami_hasn', name: 'Sami Al-Hasn', arabicName: 'سامي الحسن', style: 'Partial Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'sami-hassan', mp3quranReadId: 34, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/sami-hassan/r1/', bitrate: 128, availableSurahs: [1,19,20,24,26,27,32,34,50,55,81,82,86,87,88,91,92,93,94,95,97,102,104,105,109,110,111,112] },
  { id: 'mq_abdullah_mishal', name: 'Abdullah Al-Mishal', arabicName: 'عبدالله المشعل', style: 'Partial Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdullah-mishal', mp3quranReadId: 318, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdullah-mishal/r1/', bitrate: 128, availableSurahs: [8,14,41,49,50,51,52,53,54,55,56] },
  { id: 'mq_abdulmohsin_askar', name: 'Abdulmohsin Al-Askar', arabicName: 'عبدالمحسن العسكر', style: 'Partial Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdulmohsen-askar', mp3quranReadId: 68, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdulmohsen-askar/r1/', bitrate: 128, availableSurahs: [2,7,55] },
  { id: 'mq_ibrahim_jibreen', name: 'Ibrahim Al-Jebreen', arabicName: 'إبراهيم الجبرين', style: 'Partial Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'ibrahim-jibreen', mp3quranReadId: 2, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/ibrahim-jibreen/r1/', bitrate: 128, availableSurahs: [1,2,3,4,6,7,8,10,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,30,31,32,33,34,35,36,37,38,39,40,41,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  { id: 'mq_abdullah_bukhari', name: 'Abdullah Bukhari', arabicName: 'عبدالله بخاري', style: 'Partial Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdullah-bukhari', mp3quranReadId: 281, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdullah-bukhari/r1/', bitrate: 128, availableSurahs: [1,2,36,37,38,39,40,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  { id: 'mq_lafi_oni', name: 'Lafi Al-Oni', arabicName: 'لافي العوني', style: 'Partial Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'lafi-oni', mp3quranReadId: 85, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/lafi-oni/r1/', bitrate: 128, availableSurahs: [3,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,27,28,29,30,31,32,33,35,36,37,38,39,40,41,42,43,44,45,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  { id: 'mq_warsh_hicham_lharraz', name: 'Hicham Lharraz (Warsh)', arabicName: 'هشام الهراز (ورش)', style: 'Moroccan Warsh', riwayah: "Warsh 'an Nafi'", source: 'mp3quran-timed', edition: 'hicham-lharraz-warsh', mp3quranReadId: 317, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/hicham-lharraz/r1/', bitrate: 128 },

  // Additional Verified MP3Quran Timed Reciters (Hafs, Al-Douri & Qaloon)
  { id: 'mq_muhammad_luhaidan', name: 'Muhammad Al-Luhaidan', arabicName: 'محمد اللحيدان', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'muhammad-luhaidan', mp3quranReadId: 107, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/', bitrate: 128 },
  { id: 'mq_badr_turki', name: 'Badr bin Muhammad Al-Turki', arabicName: 'بدر بن محمد التركي', style: 'Haramain Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'badr-turki', mp3quranReadId: 254, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/badr-turki/r1/', bitrate: 128 },
  { id: 'mq_noreen_siddiq', name: 'Noreen Mohammad Siddiq (Al-Douri)', arabicName: 'نورين محمد صديق (الدوري)', style: 'Sudanese Al-Douri', riwayah: "Al-Douri 'an Abi Amr", source: 'mp3quran-timed', edition: 'noreen-siddiq', mp3quranReadId: 138, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/noreen-siddiq/r1/', bitrate: 128 },
  { id: 'mq_waleed_naehi', name: 'Waleed Al-Naehi (Qaloon)', arabicName: 'وليد النائحي (قالون)', style: 'Timed Qaloon', riwayah: "Qaloon 'an Nafi'", source: 'mp3quran-timed', edition: 'waleed-naehi', mp3quranReadId: 91, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/waleed-naehi/r1/', bitrate: 128 },
  { id: 'mq_muhammad_faqih', name: 'Muhammad Al-Faqih', arabicName: 'محمد الفقيه', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'muhammad-faqih', mp3quranReadId: 10906, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/muhammad-faqih/r1/', bitrate: 128 },
  { id: 'mq_abdulrahman_badr', name: 'Abdulrahman bin Abdulrazzaq Al-Badr', arabicName: 'عبدالرحمن بن عبدالرزاق البدر', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'abdulrahman-badr', mp3quranReadId: 10913, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/abdulrahman-badr/r1/', bitrate: 128 },
  { id: 'mq_mustafa_azzawi', name: 'Mustafa Raad Al-Azzawi', arabicName: 'مصطفى رعد العزاوي', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'mustafa-azzawi', mp3quranReadId: 127, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/mustafa-azzawi/r1/', bitrate: 128 },
  { id: 'mq_moeedh_harthi', name: 'Moeedh Al-Harthi', arabicName: 'معيض الحارثي', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'moeedh-harthi', mp3quranReadId: 197, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/moeedh-harthi/r1/', bitrate: 128 },
  { id: 'mq_mahmood_rifai', name: 'Mahmood Al-Rifai', arabicName: 'محمود الرفاعي', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'mahmoud-rifai', mp3quranReadId: 165, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/mahmoud-rifai/r1/', bitrate: 128 },
  { id: 'mq_mohammed_osman_khan', name: 'Mohammed Osman Khan', arabicName: 'محمد عثمان خان', style: 'Timed Murattal', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'muhammad-khan', mp3quranReadId: 206, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/muhammad-khan/r1/', bitrate: 128 },
  { id: 'mq_islam_sobhi', name: 'Islam Sobhi', arabicName: 'إسلام صبحي', style: 'Partial Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'islam-sobhi', mp3quranReadId: 253, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/islam-sobhi/r1/', bitrate: 128, availableSurahs: [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,38,41,42,43,44,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  { id: 'mq_majed_enezi', name: 'Majed Al-Enezi', arabicName: 'ماجد العنزي', style: 'Partial Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'majed-anazi', mp3quranReadId: 100, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/majed-anazi/r1/', bitrate: 128, availableSurahs: [1,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  { id: 'mq_hazza_balushi', name: 'Hazza Al-Balushi', arabicName: 'هزاع البلوشي', style: 'Partial Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'hazza-balushi', mp3quranReadId: 231, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/hazza-balushi/r1/', bitrate: 128, availableSurahs: [1,6,8,12,13,14,15,17,18,19,20,21,22,25,29,30,31,32,34,35,36,37,38,39,40,41,42,43,44,45,46,47,49,50,51,52,53,54,55,56,57,61,63,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
  { id: 'mq_salman_otaibi', name: 'Salman Al-Otaibi', arabicName: 'سلمان العتيبي', style: 'Partial Timed', riwayah: "Hafs 'an Asim", source: 'mp3quran-timed', edition: 'salman-otaibi', mp3quranReadId: 240, mp3quranFolderUrl: 'https://cdn.mp3quran.net/audio/salman-otaibi/r1/', bitrate: 128, availableSurahs: [1,2,3,10,11,14,19,23,25,32,36,38,39,40,46,48,50,52,55,56,58,59,61,62,63,64,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114] },
];

export function isSurahAvailableForReciter(
  reciter: ReciterOption | undefined,
  surahNumber?: number
): boolean {
  if (!reciter?.availableSurahs || typeof surahNumber !== 'number') return true;
  return reciter.availableSurahs.includes(surahNumber);
}

export function buildReciterSelectOptions() {
  return RECITERS.map((r) => {
    const partialBadge = r.availableSurahs
      ? `Partial (${r.availableSurahs.length}/114)`
      : null;
    return {
      value: r.id,
      label: r.name,
      arabicLabel: r.arabicName,
      badge: partialBadge
        ? `${formatRiwayahShort(r.riwayah)} · ${partialBadge}`
        : `${formatRiwayahShort(r.riwayah)} · ${r.style}`,
      description: partialBadge
        ? `${r.riwayah} · ${r.availableSurahs!.length}/114 Surahs recorded`
        : `${r.riwayah} · ${r.bitrate || 128} kbps`,
      searchText: `${r.name} ${r.arabicName || ''} ${r.riwayah} ${r.style} ${
        partialBadge ? 'partial incomplete surahs' : 'complete'
      } ${
        r.riwayah.includes('Warsh')
          ? 'ورش warsh'
          : r.riwayah.includes('Qaloon')
          ? 'قالون qaloon'
          : r.riwayah.includes('Douri')
          ? 'الدوري douri'
          : r.riwayah.includes('Soosi')
          ? 'السوسي soosi susi'
          : r.riwayah.includes('Shu')
          ? 'شعبة shubah'
          : r.riwayah.includes('Bazzi')
          ? 'البزي bazzi'
          : 'حفص hafs'
      }`,
    };
  });
}

export function formatRiwayahShort(riwayah: ReciterOption['riwayah']): string {
  switch (riwayah) {
    case "Warsh 'an Nafi'":
      return 'Warsh';
    case "Qaloon 'an Nafi'":
      return 'Qaloon';
    case "Al-Douri 'an Abi Amr":
      return 'Al-Douri';
    case "Al-Soosi 'an Abi Amr":
      return 'Al-Soosi';
    case "Shu'bah 'an Asim":
      return "Shu'bah";
    case "Al-Bazzi 'an Ibn Kathir":
      return 'Al-Bazzi';
    default:
      return 'Hafs';
  }
}

export const TRANSLATION_EDITIONS: TranslationEdition[] = [
  // Core English, Arabic Tafsir, French & Transliteration
  { id: 'en.sahih', name: 'Sahih International', language: 'English' },
  { id: 'en.itani', name: 'Clear Qur’an (Talal Itani)', language: 'English' },
  { id: 'en.yusufali', name: 'Abdullah Yusuf Ali', language: 'English' },
  { id: 'en.hilali', name: 'Al-Hilali & Muhsin Khan', language: 'English' },
  { id: 'en.pickthall', name: 'Marmaduke Pickthall', language: 'English' },
  { id: 'en.wahiduddin', name: 'Wahiduddin Khan', language: 'English' },
  { id: 'en.asad', name: 'Muhammad Asad', language: 'English' },
  { id: 'en.maududi', name: 'Abul A’la Maududi', language: 'English' },
  { id: 'en.arberry', name: 'A. J. Arberry', language: 'English' },
  { id: 'en.qaribullah', name: 'Qaribullah & Darwish', language: 'English' },
  { id: 'en.ahmedali', name: 'Ahmed Ali', language: 'English' },
  { id: 'en.shakir', name: 'Mohammad Habib Shakir', language: 'English' },
  { id: 'en.sarwar', name: 'Muhammad Sarwar', language: 'English' },
  { id: 'en.daryabadi', name: 'Abdul Majid Daryabadi', language: 'English' },
  { id: 'en.qarai', name: 'Ali Quli Qarai', language: 'English' },
  { id: 'en.mubarakpuri', name: 'Safi-ur-Rahman al-Mubarakpuri', language: 'English' },
  { id: 'en.transliteration', name: 'Roman Transliteration', language: 'Latin Script' },
  { id: 'ar.muyassar', name: 'التفسير الميسر — King Fahad Complex', language: 'Arabic (Tafsir)' },
  { id: 'ar.jalalayn', name: 'تفسير الجلالين — Al-Jalalayn', language: 'Arabic (Tafsir)' },
  { id: 'ar.qurtubi', name: 'تفسير القرطبي — Al-Qurtubi', language: 'Arabic (Tafsir)' },
  { id: 'ar.waseet', name: 'التفسير الوسيط — Al-Waseet', language: 'Arabic (Tafsir)' },
  { id: 'ar.baghawi', name: 'تفسير البغوي — Al-Baghawi', language: 'Arabic (Tafsir)' },
  { id: 'ar.miqbas', name: 'تنوير المقباس — Ibn Abbas', language: 'Arabic (Tafsir)' },
  { id: 'fr.hamidullah', name: 'Muhammad Hamidullah', language: 'French (Français)' },

  // Spanish, German, Italian, Portuguese, Dutch, Polish, Czech, Swedish, Norwegian, Romanian, Bulgarian
  { id: 'es.cortes', name: 'Julio Cortés', language: 'Spanish (Español)' },
  { id: 'es.garcia', name: 'Isa García', language: 'Spanish (Español)' },
  { id: 'es.asad', name: 'Muhammad Asad (Español)', language: 'Spanish (Español)' },
  { id: 'es.bornez', name: 'Raúl González Bórnez', language: 'Spanish (Español)' },
  { id: 'de.bubenheim', name: 'Bubenheim & Elyas', language: 'German (Deutsch)' },
  { id: 'de.aburida', name: 'Abu Rida Muhammad Rassoul', language: 'German (Deutsch)' },
  { id: 'de.khoury', name: 'Adel Theodor Khoury', language: 'German (Deutsch)' },
  { id: 'de.zaidan', name: 'Amir Zaidan', language: 'German (Deutsch)' },
  { id: 'it.piccardo', name: 'Hamza Roberto Piccardo', language: 'Italian (Italiano)' },
  { id: 'pt.elhayek', name: 'Samir El-Hayek', language: 'Portuguese (Português)' },
  { id: 'nl.siregar', name: 'Sofian S. Siregar', language: 'Dutch (Nederlands)' },
  { id: 'nl.keyzer', name: 'Salomo Keyzer', language: 'Dutch (Nederlands)' },
  { id: 'nl.leemhuis', name: 'Fred Leemhuis', language: 'Dutch (Nederlands)' },
  { id: 'pl.bielawskiego', name: 'Józef Bielawski', language: 'Polish (Polski)' },
  { id: 'cs.hrbek', name: 'Ivan Hrbek', language: 'Czech (Čeština)' },
  { id: 'cs.nykl', name: 'A. R. Nykl', language: 'Czech (Čeština)' },
  { id: 'sv.bernstrom', name: 'Knut Bernström', language: 'Swedish (Svenska)' },
  { id: 'no.berg', name: 'Einar Berg', language: 'Norwegian (Norsk)' },
  { id: 'ro.grigore', name: 'George Grigore', language: 'Romanian (Română)' },
  { id: 'bg.theophanov', name: 'Tzvetan Theophanov', language: 'Bulgarian (Български)' },

  // Turkish, Bosnian, Albanian, Azerbaijani, Uzbek, Tajik, Tatar, Chechen, Uyghur
  { id: 'tr.diyanet', name: 'Diyanet İşleri Başkanlığı', language: 'Turkish (Türkçe)' },
  { id: 'tr.yazir', name: 'Elmalılı Hamdi Yazır', language: 'Turkish (Türkçe)' },
  { id: 'tr.vakfi', name: 'Diyanet Vakfı', language: 'Turkish (Türkçe)' },
  { id: 'tr.ates', name: 'Süleyman Ateş', language: 'Turkish (Türkçe)' },
  { id: 'tr.bulac', name: 'Ali Bulaç', language: 'Turkish (Türkçe)' },
  { id: 'tr.yildirim', name: 'Suat Yıldırım', language: 'Turkish (Türkçe)' },
  { id: 'tr.golpinarli', name: 'Abdulbakî Gölpınarlı', language: 'Turkish (Türkçe)' },
  { id: 'tr.ozturk', name: 'Yaşar Nuri Öztürk', language: 'Turkish (Türkçe)' },
  { id: 'tr.yuksel', name: 'Edip Yüksel', language: 'Turkish (Türkçe)' },
  { id: 'bs.korkut', name: 'Besim Korkut', language: 'Bosnian (Bosanski)' },
  { id: 'bs.mlivo', name: 'Mustafa Mlivo', language: 'Bosnian (Bosanski)' },
  { id: 'ba.mehanovic', name: 'Muhamed Mehanović', language: 'Bosnian (Bosanski)' },
  { id: 'sq.ahmeti', name: 'Sherif Ahmeti', language: 'Albanian (Shqip)' },
  { id: 'sq.nahi', name: 'Hasan Efendi Nahi', language: 'Albanian (Shqip)' },
  { id: 'sq.mehdiu', name: 'Feti Mehdiu', language: 'Albanian (Shqip)' },
  { id: 'az.musayev', name: 'Alikhan Musayev', language: 'Azerbaijani (Azərbaycanca)' },
  { id: 'az.mammadaliyev', name: 'Mammadaliyev & Bunyadov', language: 'Azerbaijani (Azərbaycanca)' },
  { id: 'uz.sodik', name: 'Muhammad Sodik Muhammad Yusuf', language: 'Uzbek (Oʻzbekcha)' },
  { id: 'tg.ayati', name: 'AbdolMohammad Ayati', language: 'Tajik (Тоҷикӣ)' },
  { id: 'tt.nugman', name: 'Yakub Ibn Nugman', language: 'Tatar (Татарча)' },
  { id: 'ce.magomedov', name: 'Magomedov', language: 'Chechen (Нохчийн)' },
  { id: 'ug.saleh', name: 'Muhammad Saleh (محمد صالح)', language: 'Uyghur (ئۇيغۇرچە)' },

  // Indonesian & Malay
  { id: 'id.indonesian', name: 'Kementerian Agama RI', language: 'Indonesian (Bahasa Indonesia)' },
  { id: 'id.muntakhab', name: 'M. Quraish Shihab (Al-Muntakhab)', language: 'Indonesian (Bahasa Indonesia)' },
  { id: 'id.jalalayn', name: 'Tafsir Jalalayn (Indonesia)', language: 'Indonesian (Bahasa Indonesia)' },
  { id: 'ms.basmeih', name: 'Abdullah Muhammad Basmeih', language: 'Malay (Bahasa Melayu)' },

  // Urdu, Persian, Pashto, Kurdish, Sindhi, Divehi
  { id: 'ur.jalandhry', name: 'Fateh Muhammad Jalandhry (جالندہری)', language: 'Urdu (اردو)' },
  { id: 'ur.kanzuliman', name: 'Ahmed Raza Khan (کنز الایمان)', language: 'Urdu (اردو)' },
  { id: 'ur.maududi', name: 'Abul A’la Maududi (تفہیم القرآن)', language: 'Urdu (اردو)' },
  { id: 'ur.junagarhi', name: 'Muhammad Junagarhi (محمد جوناگڑھی)', language: 'Urdu (اردو)' },
  { id: 'ur.ahmedali', name: 'Ahmed Ali (احمد علی)', language: 'Urdu (اردو)' },
  { id: 'ur.qadri', name: 'Tahir ul Qadri (طاہر القادری)', language: 'Urdu (اردو)' },
  { id: 'ur.jawadi', name: 'Allama Zeeshan Haider Jawadi (جوادی)', language: 'Urdu (اردو)' },
  { id: 'ur.najafi', name: 'Muhammad Hussain Najafi (نجفی)', language: 'Urdu (اردو)' },
  { id: 'fa.makarem', name: 'Naser Makarem Shirazi (مکارم شیرازی)', language: 'Persian (فارسی)' },
  { id: 'fa.fooladvand', name: 'Mohammad Mahdi Fooladvand (فولادوند)', language: 'Persian (فارسی)' },
  { id: 'fa.ansarian', name: 'Hussain Ansarian (انصاریان)', language: 'Persian (فارسی)' },
  { id: 'fa.ayati', name: 'AbdolMohammad Ayati (آیتی)', language: 'Persian (فارسی)' },
  { id: 'fa.ghomshei', name: 'Mahdi Elahi Ghomshei (الهی قمشه‌ای)', language: 'Persian (فارسی)' },
  { id: 'fa.khorramshahi', name: 'Baha’oddin Khorramshahi (خرمشاهی)', language: 'Persian (فارسی)' },
  { id: 'fa.khorramdel', name: 'Mostafa Khorramdel (خرمدل)', language: 'Persian (فارسی)' },
  { id: 'fa.mojtabavi', name: 'Jalaloddin Mojtabavi (مجتبوی)', language: 'Persian (فارسی)' },
  { id: 'fa.gharaati', name: 'Mohsen Gharaati (قرائتی)', language: 'Persian (فارسی)' },
  { id: 'ps.abdulwali', name: 'Abdul Wali (عبدالولي)', language: 'Pashto (پښتو)' },
  { id: 'ku.asan', name: 'Burhan Muhammad-Amin', language: 'Kurdish (کوردی)' },
  { id: 'sd.amroti', name: 'Taj Mehmood Amroti', language: 'Sindhi (سنڌي)' },
  { id: 'dv.divehi', name: 'Office of the President of Maldives', language: 'Divehi (ދިވެހި)' },

  // Russian, Bengali, Hindi, Tamil, Malayalam, Sinhala
  { id: 'ru.kuliev', name: 'Elmir Kuliev (Эльмир Кулиев)', language: 'Russian (Русский)' },
  { id: 'ru.kuliev-alsaadi', name: 'Kuliev & as-Saadi', language: 'Russian (Русский)' },
  { id: 'ru.porokhova', name: 'Valeria Porokhova (Порохова)', language: 'Russian (Русский)' },
  { id: 'ru.osmanov', name: 'Magomed-Nuri Osmanov (Османов)', language: 'Russian (Русский)' },
  { id: 'ru.krachkovsky', name: 'Ignaty Krachkovsky (Крачковский)', language: 'Russian (Русский)' },
  { id: 'ru.abuadel', name: 'Abu Adel (Абу Адель)', language: 'Russian (Русский)' },
  { id: 'ru.muntahab', name: 'Ministry of Awqaf Egypt (Аль-Мунтахаб)', language: 'Russian (Русский)' },
  { id: 'bn.bengali', name: 'Muhiuddin Khan (মুহিউদ্দীন খান)', language: 'Bengali (বাংলা)' },
  { id: 'bn.hoque', name: 'Zohurul Hoque (জহুরুল হক)', language: 'Bengali (বাংলা)' },
  { id: 'hi.hindi', name: 'Suhel Farooq Khan & Nadwi', language: 'Hindi (हिन्दी)' },
  { id: 'hi.farooq', name: 'Farooq Khan & Ahmed', language: 'Hindi (हिन्दी)' },
  { id: 'ta.tamil', name: 'Jan Trust Foundation (தமிழ்)', language: 'Tamil (தமிழ்)' },
  { id: 'ml.abdulhameed', name: 'Abdul Hameed & Parappoor', language: 'Malayalam (മലയാളം)' },
  { id: 'ml.karakunnu', name: 'Karakunnu & Elayavoor', language: 'Malayalam (മലയാളം)' },
  { id: 'si.naseemismail', name: 'Naseem Ismail & Masoor', language: 'Sinhala (සිංහල)' },

  // African Languages (Swahili, Somali, Hausa, Amharic, Amazigh)
  { id: 'sw.barwani', name: 'Ali Muhsin Al-Barwani', language: 'Swahili (Kiswahili)' },
  { id: 'so.abduh', name: 'Mahmud Muhammad Abduh', language: 'Somali (Soomaali)' },
  { id: 'ha.gumi', name: 'Abubakar Mahmoud Gumi', language: 'Hausa (Hausa)' },
  { id: 'am.sadiq', name: 'Sadiq & Sani Habib', language: 'Amharic (አማርኛ)' },
  { id: 'ber.mensur', name: 'Ramdane At Mansour', language: 'Amazigh (Tamazight)' },

  // East & Southeast Asian Languages (Chinese, Japanese, Korean, Thai, Burmese)
  { id: 'zh.jian', name: 'Ma Jian — Simplified (马坚 简体)', language: 'Chinese (中文)' },
  { id: 'zh.majian', name: 'Ma Jian — Traditional (繁體)', language: 'Chinese (中文)' },
  { id: 'zh.mazhonggang', name: 'Ma Zhonggang (马仲刚)', language: 'Chinese (中文)' },
  { id: 'ja.japanese', name: 'Japanese Quran Translation (日本語)', language: 'Japanese (日本語)' },
  { id: 'ko.korean', name: 'Korean Quran Translation (한국어)', language: 'Korean (한국어)' },
  { id: 'th.thai', name: 'King Fahad Quran Complex (ภาษาไทย)', language: 'Thai (ไทย)' },
  { id: 'my.ghazi', name: 'Ghazi Muhammed Hashim', language: 'Burmese (မြန်မာ)' },
];

// Complete 114 Surah directory so Surah selection is instantaneous even offline
export const SURAH_INDEX: SurahSummary[] = [
  { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Fatiha', englishNameTranslation: 'The Opening', numberOfAyahs: 7, revelationType: 'Meccan' },
  { number: 2, name: 'سُورَةُ البَقَرَةِ', englishName: 'Al-Baqarah', englishNameTranslation: 'The Cow', numberOfAyahs: 286, revelationType: 'Medinan' },
  { number: 3, name: 'سُورَةُ آلِ عِمۡرَانَ', englishName: 'Aal-i-Imraan', englishNameTranslation: 'The Family of Imraan', numberOfAyahs: 200, revelationType: 'Medinan' },
  { number: 4, name: 'سُورَةُ النِّسَاءِ', englishName: 'An-Nisaa', englishNameTranslation: 'The Women', numberOfAyahs: 176, revelationType: 'Medinan' },
  { number: 5, name: 'سُورَةُ المَائـِدَةِ', englishName: 'Al-Maaida', englishNameTranslation: 'The Table', numberOfAyahs: 120, revelationType: 'Medinan' },
  { number: 6, name: 'سُورَةُ الأَنۡعَامِ', englishName: 'Al-An\'aam', englishNameTranslation: 'The Cattle', numberOfAyahs: 165, revelationType: 'Meccan' },
  { number: 7, name: 'سُورَةُ الأَعۡرَافِ', englishName: 'Al-A\'raaf', englishNameTranslation: 'The Heights', numberOfAyahs: 206, revelationType: 'Meccan' },
  { number: 8, name: 'سُورَةُ الأَنفَالِ', englishName: 'Al-Anfaal', englishNameTranslation: 'The Spoils of War', numberOfAyahs: 75, revelationType: 'Medinan' },
  { number: 9, name: 'سُورَةُ التَّوۡبَةِ', englishName: 'At-Tawba', englishNameTranslation: 'The Repentance', numberOfAyahs: 129, revelationType: 'Medinan' },
  { number: 10, name: 'سُورَةُ يُونُسَ', englishName: 'Yunus', englishNameTranslation: 'Jonas', numberOfAyahs: 109, revelationType: 'Meccan' },
  { number: 11, name: 'سُورَةُ هُودٍ', englishName: 'Hud', englishNameTranslation: 'Hud', numberOfAyahs: 123, revelationType: 'Meccan' },
  { number: 12, name: 'سُورَةُ يُوسُفَ', englishName: 'Yusuf', englishNameTranslation: 'Joseph', numberOfAyahs: 111, revelationType: 'Meccan' },
  { number: 13, name: 'سُورَةُ الرَّعۡدِ', englishName: 'Ar-Ra\'d', englishNameTranslation: 'The Thunder', numberOfAyahs: 43, revelationType: 'Medinan' },
  { number: 14, name: 'سُورَةُ إِبۡرَاهِيمَ', englishName: 'Ibrahim', englishNameTranslation: 'Abraham', numberOfAyahs: 52, revelationType: 'Meccan' },
  { number: 15, name: 'سُورَةُ الحِجۡرِ', englishName: 'Al-Hijr', englishNameTranslation: 'The Rock', numberOfAyahs: 99, revelationType: 'Meccan' },
  { number: 16, name: 'سُورَةُ النَّحۡلِ', englishName: 'An-Nahl', englishNameTranslation: 'The Bee', numberOfAyahs: 128, revelationType: 'Meccan' },
  { number: 17, name: 'سُورَةُ الإِسۡرَاءِ', englishName: 'Al-Israa', englishNameTranslation: 'The Night Journey', numberOfAyahs: 111, revelationType: 'Meccan' },
  { number: 18, name: 'سُورَةُ الكَهۡفِ', englishName: 'Al-Kahf', englishNameTranslation: 'The Cave', numberOfAyahs: 110, revelationType: 'Meccan' },
  { number: 19, name: 'سُورَةُ مَرۡيَمَ', englishName: 'Maryam', englishNameTranslation: 'Mary', numberOfAyahs: 98, revelationType: 'Meccan' },
  { number: 20, name: 'سُورَةُ طه', englishName: 'Taa-Haa', englishNameTranslation: 'Taa-Haa', numberOfAyahs: 135, revelationType: 'Meccan' },
  { number: 21, name: 'سُورَةُ الأَنبِيَاءِ', englishName: 'Al-Anbiyaa', englishNameTranslation: 'The Prophets', numberOfAyahs: 112, revelationType: 'Meccan' },
  { number: 22, name: 'سُورَةُ الحَجِّ', englishName: 'Al-Hajj', englishNameTranslation: 'The Pilgrimage', numberOfAyahs: 78, revelationType: 'Medinan' },
  { number: 23, name: 'سُورَةُ المُؤۡمِنُونَ', englishName: 'Al-Muminoon', englishNameTranslation: 'The Believers', numberOfAyahs: 118, revelationType: 'Meccan' },
  { number: 24, name: 'سُورَةُ النُّورِ', englishName: 'An-Noor', englishNameTranslation: 'The Light', numberOfAyahs: 64, revelationType: 'Medinan' },
  { number: 25, name: 'سُورَةُ الفُرۡقَانِ', englishName: 'Al-Furqaan', englishNameTranslation: 'The Criterion', numberOfAyahs: 77, revelationType: 'Meccan' },
  { number: 26, name: 'سُورَةُ الشُّعَرَاءِ', englishName: 'Ash-Shu\'araa', englishNameTranslation: 'The Poets', numberOfAyahs: 227, revelationType: 'Meccan' },
  { number: 27, name: 'سُورَةُ النَّمۡلِ', englishName: 'An-Naml', englishNameTranslation: 'The Ant', numberOfAyahs: 93, revelationType: 'Meccan' },
  { number: 28, name: 'سُورَةُ القَصَصِ', englishName: 'Al-Qasas', englishNameTranslation: 'The Stories', numberOfAyahs: 88, revelationType: 'Meccan' },
  { number: 29, name: 'سُورَةُ العَنكَبُوتِ', englishName: 'Al-Ankaboot', englishNameTranslation: 'The Spider', numberOfAyahs: 69, revelationType: 'Meccan' },
  { number: 30, name: 'سُورَةُ الرُّومِ', englishName: 'Ar-Room', englishNameTranslation: 'The Romans', numberOfAyahs: 60, revelationType: 'Meccan' },
  { number: 31, name: 'سُورَةُ لُقۡمَانَ', englishName: 'Luqman', englishNameTranslation: 'Luqman', numberOfAyahs: 34, revelationType: 'Meccan' },
  { number: 32, name: 'سُورَةُ السَّجۡدَةِ', englishName: 'As-Sajda', englishNameTranslation: 'The Prostration', numberOfAyahs: 30, revelationType: 'Meccan' },
  { number: 33, name: 'سُورَةُ الأَحۡزَابِ', englishName: 'Al-Ahzaab', englishNameTranslation: 'The Combined Forces', numberOfAyahs: 73, revelationType: 'Medinan' },
  { number: 34, name: 'سُورَةُ سَبَإٍ', englishName: 'Saba', englishNameTranslation: 'Sheba', numberOfAyahs: 54, revelationType: 'Meccan' },
  { number: 35, name: 'سُورَةُ فَاطِرٍ', englishName: 'Faatir', englishNameTranslation: 'The Originator', numberOfAyahs: 45, revelationType: 'Meccan' },
  { number: 36, name: 'سُورَةُ يسٓ', englishName: 'Yaseen', englishNameTranslation: 'Yaseen', numberOfAyahs: 83, revelationType: 'Meccan' },
  { number: 37, name: 'سُورَةُ الصَّافَّاتِ', englishName: 'As-Saaffaat', englishNameTranslation: 'Those drawn up in Ranks', numberOfAyahs: 182, revelationType: 'Meccan' },
  { number: 38, name: 'سُورَةُ صٓ', englishName: 'Saad', englishNameTranslation: 'The letter Saad', numberOfAyahs: 88, revelationType: 'Meccan' },
  { number: 39, name: 'سُورَةُ الزُّمَرِ', englishName: 'Az-Zumar', englishNameTranslation: 'The Groups', numberOfAyahs: 75, revelationType: 'Meccan' },
  { number: 40, name: 'سُورَةُ غَافِرٍ', englishName: 'Ghafir', englishNameTranslation: 'The Forgiver', numberOfAyahs: 85, revelationType: 'Meccan' },
  { number: 41, name: 'سُورَةُ فُصِّلَتۡ', englishName: 'Fussilat', englishNameTranslation: 'Explained in detail', numberOfAyahs: 54, revelationType: 'Meccan' },
  { number: 42, name: 'سُورَةُ الشُّورَىٰ', englishName: 'Ash-Shura', englishNameTranslation: 'Consultation', numberOfAyahs: 53, revelationType: 'Meccan' },
  { number: 43, name: 'سُورَةُ الزُّخۡرُفِ', englishName: 'Az-Zukhruf', englishNameTranslation: 'Ornaments of gold', numberOfAyahs: 89, revelationType: 'Meccan' },
  { number: 44, name: 'سُورَةُ الدُّخَانِ', englishName: 'Ad-Dukhaan', englishNameTranslation: 'The Smoke', numberOfAyahs: 59, revelationType: 'Meccan' },
  { number: 45, name: 'سُورَةُ الجَاثِيَةِ', englishName: 'Al-Jaathiya', englishNameTranslation: 'Crouching', numberOfAyahs: 37, revelationType: 'Meccan' },
  { number: 46, name: 'سُورَةُ الأَحۡقَافِ', englishName: 'Al-Ahqaf', englishNameTranslation: 'The Dunes', numberOfAyahs: 35, revelationType: 'Meccan' },
  { number: 47, name: 'سُورَةُ مُحَمَّدٍ', englishName: 'Muhammad', englishNameTranslation: 'Muhammad', numberOfAyahs: 38, revelationType: 'Medinan' },
  { number: 48, name: 'سُورَةُ الفَتۡحِ', englishName: 'Al-Fath', englishNameTranslation: 'The Victory', numberOfAyahs: 29, revelationType: 'Medinan' },
  { number: 49, name: 'سُورَةُ الحُجُرَاتِ', englishName: 'Al-Hujuraat', englishNameTranslation: 'The Inner Apartments', numberOfAyahs: 18, revelationType: 'Medinan' },
  { number: 50, name: 'سُورَةُ قٓ', englishName: 'Qaaf', englishNameTranslation: 'The letter Qaaf', numberOfAyahs: 45, revelationType: 'Meccan' },
  { number: 51, name: 'سُورَةُ الذَّارِيَاتِ', englishName: 'Adh-Dhaariyat', englishNameTranslation: 'The Winnowing Winds', numberOfAyahs: 60, revelationType: 'Meccan' },
  { number: 52, name: 'سُورَةُ الطُّورِ', englishName: 'At-Tur', englishNameTranslation: 'The Mount', numberOfAyahs: 49, revelationType: 'Meccan' },
  { number: 53, name: 'سُورَةُ النَّجۡمِ', englishName: 'An-Najm', englishNameTranslation: 'The Star', numberOfAyahs: 62, revelationType: 'Meccan' },
  { number: 54, name: 'سُورَةُ القَمَرِ', englishName: 'Al-Qamar', englishNameTranslation: 'The Moon', numberOfAyahs: 55, revelationType: 'Meccan' },
  { number: 55, name: 'سُورَةُ الرَّحۡمَٰن', englishName: 'Ar-Rahmaan', englishNameTranslation: 'The Beneficent', numberOfAyahs: 78, revelationType: 'Medinan' },
  { number: 56, name: 'سُورَةُ الوَاقِعَةِ', englishName: 'Al-Waaqia', englishNameTranslation: 'The Inevitable', numberOfAyahs: 96, revelationType: 'Meccan' },
  { number: 57, name: 'سُورَةُ الحَدِيدِ', englishName: 'Al-Hadid', englishNameTranslation: 'The Iron', numberOfAyahs: 29, revelationType: 'Medinan' },
  { number: 58, name: 'سُورَةُ المُجَادَلَةِ', englishName: 'Al-Mujaadila', englishNameTranslation: 'The Pleading Woman', numberOfAyahs: 22, revelationType: 'Medinan' },
  { number: 59, name: 'سُورَةُ الحَشۡرِ', englishName: 'Al-Hashr', englishNameTranslation: 'The Exile', numberOfAyahs: 24, revelationType: 'Medinan' },
  { number: 60, name: 'سُورَةُ المُمۡتَحَنَةِ', englishName: 'Al-Mumtahana', englishNameTranslation: 'She that is to be examined', numberOfAyahs: 13, revelationType: 'Medinan' },
  { number: 61, name: 'سُورَةُ الصَّفِّ', englishName: 'As-Saff', englishNameTranslation: 'The Ranks', numberOfAyahs: 14, revelationType: 'Medinan' },
  { number: 62, name: 'سُورَةُ الجُمُعَةِ', englishName: 'Al-Jumu\'a', englishNameTranslation: 'Friday', numberOfAyahs: 11, revelationType: 'Medinan' },
  { number: 63, name: 'سُورَةُ المُنَافِقُونَ', englishName: 'Al-Munaafiqoon', englishNameTranslation: 'The Hypocrites', numberOfAyahs: 11, revelationType: 'Medinan' },
  { number: 64, name: 'سُورَةُ التَّغَابُنِ', englishName: 'At-Taghaabun', englishNameTranslation: 'Mutual Disillusion', numberOfAyahs: 18, revelationType: 'Medinan' },
  { number: 65, name: 'سُورَةُ الطَّلَاقِ', englishName: 'At-Talaaq', englishNameTranslation: 'Divorce', numberOfAyahs: 12, revelationType: 'Medinan' },
  { number: 66, name: 'سُورَةُ التَّحۡرِيمِ', englishName: 'At-Tahrim', englishNameTranslation: 'The Prohibition', numberOfAyahs: 12, revelationType: 'Medinan' },
  { number: 67, name: 'سُورَةُ المُلۡكِ', englishName: 'Al-Mulk', englishNameTranslation: 'The Sovereignty', numberOfAyahs: 30, revelationType: 'Meccan' },
  { number: 68, name: 'سُورَةُ القَلَمِ', englishName: 'Al-Qalam', englishNameTranslation: 'The Pen', numberOfAyahs: 52, revelationType: 'Meccan' },
  { number: 69, name: 'سُورَةُ الحَاقَّةِ', englishName: 'Al-Haaqqa', englishNameTranslation: 'The Reality', numberOfAyahs: 52, revelationType: 'Meccan' },
  { number: 70, name: 'سُورَةُ المَعَارِجِ', englishName: 'Al-Ma\'aarij', englishNameTranslation: 'The Ascending Stairways', numberOfAyahs: 44, revelationType: 'Meccan' },
  { number: 71, name: 'سُورَةُ نُوحٍ', englishName: 'Nooh', englishNameTranslation: 'Noah', numberOfAyahs: 28, revelationType: 'Meccan' },
  { number: 72, name: 'سُورَةُ الجِنِّ', englishName: 'Al-Jinn', englishNameTranslation: 'The Jinn', numberOfAyahs: 28, revelationType: 'Meccan' },
  { number: 73, name: 'سُورَةُ المُزَّمِّلِ', englishName: 'Al-Muzzammil', englishNameTranslation: 'The Enshrouded One', numberOfAyahs: 20, revelationType: 'Meccan' },
  { number: 74, name: 'سُورَةُ المُدَّثِّرِ', englishName: 'Al-Muddaththir', englishNameTranslation: 'The Cloaked One', numberOfAyahs: 56, revelationType: 'Meccan' },
  { number: 75, name: 'سُورَةُ القِيَامَةِ', englishName: 'Al-Qiyaama', englishNameTranslation: 'The Resurrection', numberOfAyahs: 40, revelationType: 'Meccan' },
  { number: 76, name: 'سُورَةُ الإِنسَانِ', englishName: 'Al-Insaan', englishNameTranslation: 'Man', numberOfAyahs: 31, revelationType: 'Medinan' },
  { number: 77, name: 'سُورَةُ المُرۡسَلَاتِ', englishName: 'Al-Mursalaat', englishNameTranslation: 'The Emissaries', numberOfAyahs: 50, revelationType: 'Meccan' },
  { number: 78, name: 'سُورَةُ النَّبَإِ', englishName: 'An-Naba', englishNameTranslation: 'The Announcement', numberOfAyahs: 40, revelationType: 'Meccan' },
  { number: 79, name: 'سُورَةُ النَّازِعَاتِ', englishName: 'An-Naazi\'aat', englishNameTranslation: 'Those who drag forth', numberOfAyahs: 46, revelationType: 'Meccan' },
  { number: 80, name: 'سُورَةُ عَبَسَ', englishName: 'Abasa', englishNameTranslation: 'He frowned', numberOfAyahs: 42, revelationType: 'Meccan' },
  { number: 81, name: 'سُورَةُ التَّكۡوِيرِ', englishName: 'At-Takwir', englishNameTranslation: 'The Overthrowing', numberOfAyahs: 29, revelationType: 'Meccan' },
  { number: 82, name: 'سُورَةُ الانفِطَارِ', englishName: 'Al-Infitaar', englishNameTranslation: 'The Cleaving', numberOfAyahs: 19, revelationType: 'Meccan' },
  { number: 83, name: 'سُورَةُ المُطَفِّفِينَ', englishName: 'Al-Mutaffifin', englishNameTranslation: 'Defrauding', numberOfAyahs: 36, revelationType: 'Meccan' },
  { number: 84, name: 'سُورَةُ الانشِقَاقِ', englishName: 'Al-Inshiqaaq', englishNameTranslation: 'The Splitting Open', numberOfAyahs: 25, revelationType: 'Meccan' },
  { number: 85, name: 'سُورَةُ البُرُوجِ', englishName: 'Al-Burooj', englishNameTranslation: 'The Constellations', numberOfAyahs: 22, revelationType: 'Meccan' },
  { number: 86, name: 'سُورَةُ الطَّارِقِ', englishName: 'At-Taariq', englishNameTranslation: 'The Morning Star', numberOfAyahs: 17, revelationType: 'Meccan' },
  { number: 87, name: 'سُورَةُ الأَعۡلَىٰ', englishName: 'Al-A\'laa', englishNameTranslation: 'The Most High', numberOfAyahs: 19, revelationType: 'Meccan' },
  { number: 88, name: 'سُورَةُ الغَاشِيَةِ', englishName: 'Al-Ghaashiya', englishNameTranslation: 'The Overwhelming', numberOfAyahs: 26, revelationType: 'Meccan' },
  { number: 89, name: 'سُورَةُ الفَجۡرِ', englishName: 'Al-Fajr', englishNameTranslation: 'The Dawn', numberOfAyahs: 30, revelationType: 'Meccan' },
  { number: 90, name: 'سُورَةُ البَلَدِ', englishName: 'Al-Balad', englishNameTranslation: 'The City', numberOfAyahs: 20, revelationType: 'Meccan' },
  { number: 91, name: 'سُورَةُ الشَّمۡسِ', englishName: 'Ash-Shams', englishNameTranslation: 'The Sun', numberOfAyahs: 15, revelationType: 'Meccan' },
  { number: 92, name: 'سُورَةُ اللَّيۡلِ', englishName: 'Al-Lail', englishNameTranslation: 'The Night', numberOfAyahs: 21, revelationType: 'Meccan' },
  { number: 93, name: 'سُورَةُ الضُّحَىٰ', englishName: 'Ad-Dhuhaa', englishNameTranslation: 'The Morning Hours', numberOfAyahs: 11, revelationType: 'Meccan' },
  { number: 94, name: 'سُورَةُ الشَّرۡحِ', englishName: 'Ash-Sharh', englishNameTranslation: 'The Consolation', numberOfAyahs: 8, revelationType: 'Meccan' },
  { number: 95, name: 'سُورَةُ التِّينِ', englishName: 'At-Tin', englishNameTranslation: 'The Fig', numberOfAyahs: 8, revelationType: 'Meccan' },
  { number: 96, name: 'سُورَةُ العَلَقِ', englishName: 'Al-Alaq', englishNameTranslation: 'The Clot', numberOfAyahs: 19, revelationType: 'Meccan' },
  { number: 97, name: 'سُورَةُ القَدۡرِ', englishName: 'Al-Qadr', englishNameTranslation: 'The Power, Fate', numberOfAyahs: 5, revelationType: 'Meccan' },
  { number: 98, name: 'سُورَةُ البَيِّنَةِ', englishName: 'Al-Bayyina', englishNameTranslation: 'The Evidence', numberOfAyahs: 8, revelationType: 'Medinan' },
  { number: 99, name: 'سُورَةُ الزَّلۡزَلَةِ', englishName: 'Az-Zalzala', englishNameTranslation: 'The Earthquake', numberOfAyahs: 8, revelationType: 'Medinan' },
  { number: 100, name: 'سُورَةُ العَادِيَاتِ', englishName: 'Al-Aadiyaat', englishNameTranslation: 'The Chargers', numberOfAyahs: 11, revelationType: 'Meccan' },
  { number: 101, name: 'سُورَةُ القَارِعَةِ', englishName: 'Al-Qaari\'a', englishNameTranslation: 'The Calamity', numberOfAyahs: 11, revelationType: 'Meccan' },
  { number: 102, name: 'سُورَةُ التَّكَاثُرِ', englishName: 'At-Takaathur', englishNameTranslation: 'Competition', numberOfAyahs: 8, revelationType: 'Meccan' },
  { number: 103, name: 'سُورَةُ العَصۡرِ', englishName: 'Al-Asr', englishNameTranslation: 'The Declining Day', numberOfAyahs: 3, revelationType: 'Meccan' },
  { number: 104, name: 'سُورَةُ الهُمَزَةِ', englishName: 'Al-Humaza', englishNameTranslation: 'The Traducer', numberOfAyahs: 9, revelationType: 'Meccan' },
  { number: 105, name: 'سُورَةُ الفِيلِ', englishName: 'Al-Fil', englishNameTranslation: 'The Elephant', numberOfAyahs: 5, revelationType: 'Meccan' },
  { number: 106, name: 'سُورَةُ قُرَيۡشٍ', englishName: 'Quraish', englishNameTranslation: 'Quraish', numberOfAyahs: 4, revelationType: 'Meccan' },
  { number: 107, name: 'سُورَةُ المَاعُونِ', englishName: 'Al-Maa\'un', englishNameTranslation: 'Almsgiving', numberOfAyahs: 7, revelationType: 'Meccan' },
  { number: 108, name: 'سُورَةُ الكَوۡثَرِ', englishName: 'Al-Kawthar', englishNameTranslation: 'Abundance', numberOfAyahs: 3, revelationType: 'Meccan' },
  { number: 109, name: 'سُورَةُ الكَافِرُونَ', englishName: 'Al-Kaafiroon', englishNameTranslation: 'The Disbelievers', numberOfAyahs: 6, revelationType: 'Meccan' },
  { number: 110, name: 'سُورَةُ النَّصۡرِ', englishName: 'An-Nasr', englishNameTranslation: 'Divine Support', numberOfAyahs: 3, revelationType: 'Medinan' },
  { number: 111, name: 'سُورَةُ المَسَدِ', englishName: 'Al-Masad', englishNameTranslation: 'The Palm Fibre', numberOfAyahs: 5, revelationType: 'Meccan' },
  { number: 112, name: 'سُورَةُ الإِخۡلَاصِ', englishName: 'Al-Ikhlaas', englishNameTranslation: 'Sincerity', numberOfAyahs: 4, revelationType: 'Meccan' },
  { number: 113, name: 'سُورَةُ الفَلَقِ', englishName: 'Al-Falaq', englishNameTranslation: 'The Dawn', numberOfAyahs: 5, revelationType: 'Meccan' },
  { number: 114, name: 'سُورَةُ النَّاسِ', englishName: 'An-Naas', englishNameTranslation: 'Mankind', numberOfAyahs: 6, revelationType: 'Meccan' },
];

export interface OfflineAyahEntry {
  surahNumber: number;
  ayahNumber: number;
  globalAyahNumber: number;
  arabicText: string;
  translationText: string;
}

export const BUILTIN_COLLECTION: {
  id: string;
  title: string;
  surahLabel: string;
  verses: OfflineAyahEntry[];
}[] = [
  {
    id: 'fatiha',
    title: 'Surah Al-Fatiha (The Opening)',
    surahLabel: 'Al-Fatiha · 1:1–7',
    verses: [
      { surahNumber: 1, ayahNumber: 1, globalAyahNumber: 1, arabicText: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', translationText: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.' },
      { surahNumber: 1, ayahNumber: 2, globalAyahNumber: 2, arabicText: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ', translationText: '[All] praise is [due] to Allah, Lord of the worlds -' },
      { surahNumber: 1, ayahNumber: 3, globalAyahNumber: 3, arabicText: 'ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', translationText: 'The Entirely Merciful, the Especially Merciful,' },
      { surahNumber: 1, ayahNumber: 4, globalAyahNumber: 4, arabicText: 'مَٰلِكِ يَوْمِ ٱلدِّينِ', translationText: 'Sovereign of the Day of Recompense.' },
      { surahNumber: 1, ayahNumber: 5, globalAyahNumber: 5, arabicText: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ', translationText: 'It is You we worship and You we ask for help.' },
      { surahNumber: 1, ayahNumber: 6, globalAyahNumber: 6, arabicText: 'ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ', translationText: 'Guide us to the straight path -' },
      { surahNumber: 1, ayahNumber: 7, globalAyahNumber: 7, arabicText: 'صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ', translationText: 'The path of those upon whom You have bestowed favor, not of those who have evoked [Your] anger or of those who are astray.' },
    ],
  },
  {
    id: 'kursi',
    title: 'Ayat al-Kursi (Verse of the Throne)',
    surahLabel: 'Al-Baqarah · 2:255',
    verses: [
      {
        surahNumber: 2,
        ayahNumber: 255,
        globalAyahNumber: 262,
        arabicText: 'ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ ۚ لَا تَأْخُذُهُۥ سِنَةٌۭ وَلَا نَوْمٌۭ ۚ لَّهُۥ مَا فِى ٱلسَّمَٰوَٰتِ وَمَا فِى ٱلْأَرْضِ ۗ مَن ذَا ٱلَّذِى يَشْفَعُ عِندَهُۥٓ إِلَّا بِإِذْنِهِۦ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَىْءٍۢ مِّنْ عِلْمِهِۦٓ إِلَّا بِمَا شَآءَ ۚ وَسِعَ كُرْسِيُّهُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضَ ۖ وَلَا يَـُٔودُهُۥ حِفْظُهُمَا ۚ وَهُوَ ٱلْعَلِىُّ ٱلْعَظِيمُ',
        translationText: 'Allah - there is no deity except Him, the Ever-Living, the Sustainer of [all] existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. Who is it that can intercede with Him except by His permission? He knows what is [presently] before them and what will be after them, and they encompass not a thing of His knowledge except for what He wills. His Kursi extends over the heavens and the earth, and their preservation tires Him not. And He is the Most High, the Most Great.',
      },
    ],
  },
  {
    id: 'baqarah-end',
    title: 'Closing of Al-Baqarah (2:286)',
    surahLabel: 'Al-Baqarah · 2:286',
    verses: [
      {
        surahNumber: 2,
        ayahNumber: 286,
        globalAyahNumber: 293,
        arabicText: 'لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا ٱكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَآ إِن نَّسِينَآ أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَآ إِصْرًۭا كَمَا حَمَلْتَهُۥ عَلَى ٱلَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِۦ ۖ وَٱعْفُ عَنَّا وَٱغْفِرْ لَنَا وَٱرْحَمْنَآ ۚ أَنتَ مَوْلَىٰنَا فَٱنصُرْنَا عَلَى ٱلْقَوْمِ ٱلْكَٰفِرِينَ',
        translationText: 'Allah does not charge a soul except [with that within] its capacity. It will have [the consequence of] what [good] it has gained, and it will bear [the consequence of] what [evil] it has earned. "Our Lord, do not impose blame upon us if we have forgotten or erred. Our Lord, and lay not upon us a burden like that which You laid upon those before us. Our Lord, and burden us not with that which we have no ability to bear. And pardon us; and forgive us; and have mercy upon us. You are our protector, so give us victory over the disbelieving people."',
      },
    ],
  },
  {
    id: 'duha',
    title: 'Surah Ad-Duha (The Morning Hours)',
    surahLabel: 'Ad-Duha · 93:1–5',
    verses: [
      { surahNumber: 93, ayahNumber: 1, globalAyahNumber: 6080, arabicText: 'وَٱلضُّحَىٰ', translationText: 'By the morning brightness' },
      { surahNumber: 93, ayahNumber: 2, globalAyahNumber: 6081, arabicText: 'وَٱلَّيْلِ إِذَا سَجَىٰ', translationText: 'And [by] the night when it covers with darkness,' },
      { surahNumber: 93, ayahNumber: 3, globalAyahNumber: 6082, arabicText: 'مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ', translationText: 'Your Lord has not taken leave of you, [O Muhammad], nor has He detested [you].' },
      { surahNumber: 93, ayahNumber: 4, globalAyahNumber: 6083, arabicText: 'وَلَلْءَاخِرَةُ خَيْرٌۭ لَّكَ مِنَ ٱلْأُولَىٰ', translationText: 'And the Hereafter is better for you than the first [life].' },
      { surahNumber: 93, ayahNumber: 5, globalAyahNumber: 6084, arabicText: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰٓ', translationText: 'And your Lord is going to give you, and you will be satisfied.' },
    ],
  },
  {
    id: 'sharh',
    title: 'Surah Ash-Sharh (The Relief)',
    surahLabel: 'Ash-Sharh · 94:1–8',
    verses: [
      { surahNumber: 94, ayahNumber: 1, globalAyahNumber: 6091, arabicText: 'أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ', translationText: 'Did We not expand for you, [O Muhammad], your breast?' },
      { surahNumber: 94, ayahNumber: 2, globalAyahNumber: 6092, arabicText: 'وَوَضَعْنَا عَنكَ وِزْرَكَ', translationText: 'And We removed from you your burden' },
      { surahNumber: 94, ayahNumber: 3, globalAyahNumber: 6093, arabicText: 'ٱلَّذِىٓ أَنقَضَ ظَهْرَكَ', translationText: 'Which had weighed upon your back' },
      { surahNumber: 94, ayahNumber: 4, globalAyahNumber: 6094, arabicText: 'وَرَفَعْنَا لَكَ ذِكْرَكَ', translationText: 'And raised high for you your repute.' },
      { surahNumber: 94, ayahNumber: 5, globalAyahNumber: 6095, arabicText: 'فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا', translationText: 'For indeed, with hardship [will be] ease.' },
      { surahNumber: 94, ayahNumber: 6, globalAyahNumber: 6096, arabicText: 'إِنَّ مَعَ ٱلْعُسْرِ يُسْرًۭا', translationText: 'Indeed, with hardship [will be] ease.' },
      { surahNumber: 94, ayahNumber: 7, globalAyahNumber: 6097, arabicText: 'فَإِذَا فَرَغْتَ فَٱنصَبْ', translationText: 'So when you have finished [your duties], then stand up [for worship].' },
      { surahNumber: 94, ayahNumber: 8, globalAyahNumber: 6098, arabicText: 'وَإِلَىٰ رَبِّكَ فَٱرْغَب', translationText: 'And to your Lord direct [your] longing.' },
    ],
  },
  {
    id: 'ikhlas',
    title: 'Surah Al-Ikhlas (Sincerity)',
    surahLabel: 'Al-Ikhlas · 112:1–4',
    verses: [
      { surahNumber: 112, ayahNumber: 1, globalAyahNumber: 6222, arabicText: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ', translationText: 'Say, "He is Allah, [who is] One,' },
      { surahNumber: 112, ayahNumber: 2, globalAyahNumber: 6223, arabicText: 'ٱللَّهُ ٱلصَّمَدُ', translationText: 'Allah, the Eternal Refuge.' },
      { surahNumber: 112, ayahNumber: 3, globalAyahNumber: 6224, arabicText: 'لَمْ يَلِدْ وَلَمْ يُولَدْ', translationText: 'He neither begets nor is born,' },
      { surahNumber: 112, ayahNumber: 4, globalAyahNumber: 6225, arabicText: 'وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ', translationText: 'Nor is there to Him any equivalent."' },
    ],
  },
  {
    id: 'asr',
    title: 'Surah Al-Asr (Time)',
    surahLabel: 'Al-Asr · 103:1–3',
    verses: [
      { surahNumber: 103, ayahNumber: 1, globalAyahNumber: 6177, arabicText: 'وَٱلْعَصْرِ', translationText: 'By time,' },
      { surahNumber: 103, ayahNumber: 2, globalAyahNumber: 6178, arabicText: 'إِنَّ ٱلْإِنسَٰنَ لَفِى خُسْرٍ', translationText: 'Indeed, mankind is in loss,' },
      { surahNumber: 103, ayahNumber: 3, globalAyahNumber: 6179, arabicText: 'إِلَّا ٱلَّذِينَ ءَامَنُوا۟ وَعَمِلُوا۟ ٱلصَّٰلِحَٰتِ وَتَوَاصَوْا۟ بِٱلْحَقِّ وَتَوَاصَوْا۟ بِٱلصَّبْرِ', translationText: 'Except for those who have believed and done righteous deeds and advised each other to truth and advised each other to patience.' },
    ],
  },
];

// Matches Mushaf Uthmani Bismillah header prepended by Al-Quran Cloud on Ayah 1 of Surahs 2–114 (except 9)
const BISMILLAH_PREFIX_RE =
  /^\uFEFF?\s*ب[\u0650\u0651]+س[\u0652\u06E1]+مِ\s+ٱلل[\u064E\u064F\u0650\u0651\u0670]+هِ\s+ٱلر[\u064E\u0651]+ح[\u0652\u06E1]+م[\u064E\u0670\u06E1\u0652]+نِ\s+ٱلر[\u064E\u0651]+حِيمِ\s+/;

export function isBismillahOnlyText(rawText: string): boolean {
  const skeleton = String(rawText || '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uFEFF﴿﴾\u06DD\s]/g, '')
    .replace(/[\u0671\u0622\u0623\u0625]/g, 'ا');
  return skeleton === 'بسماللهالرحمنالرحيم' || skeleton === 'بسماللهالرحمانالرحيم';
}

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicIndicDigits(num: number): string {
  return String(Math.max(0, Math.floor(num)))
    .split('')
    .map((ch) => ARABIC_INDIC_DIGITS[Number(ch)] ?? ch)
    .join('');
}

export function formatSlideReferenceLabel(
  surahEnglishName: string,
  surahNumber: number,
  ayahNumber: number,
  arabicText?: string
): string {
  if (arabicText && isBismillahOnlyText(arabicText)) {
    return `Surah ${surahEnglishName}`;
  }
  return `Surah ${surahEnglishName} · ${surahNumber}:${ayahNumber}`;
}

export function formatCitationLabel(
  slide: Pick<
    QuranSlide,
    'surahNumber' | 'surahNameArabic' | 'surahNameEnglish' | 'ayahNumber' | 'arabicText' | 'referenceLabel'
  >,
  format: CitationFormat = 'english'
): string {
  const isBismillahSlide = isBismillahOnlyText(slide.arabicText || '');
  const rawLabel = (slide.referenceLabel || '').trim();
  const baseEnglishFallback = isBismillahSlide
    ? rawLabel.replace(/\s*·\s*1:1\s*$/, '').trim()
    : rawLabel;

  // Derive surahNumber/ayahNumber from metadata or fallback pattern "2:255"
  let surahNum = typeof slide.surahNumber === 'number' ? slide.surahNumber : undefined;
  let ayahNum = typeof slide.ayahNumber === 'number' ? slide.ayahNumber : undefined;
  if ((!surahNum || !ayahNum) && rawLabel) {
    const numMatch = rawLabel.match(/(\d+)\s*:\s*(\d+)/);
    if (numMatch) {
      const parsedS = Number(numMatch[1]);
      const parsedA = Number(numMatch[2]);
      if (parsedS >= 1 && parsedS <= 114) {
        surahNum = surahNum ?? parsedS;
        ayahNum = ayahNum ?? parsedA;
      }
    }
  }

  const surahMeta =
    typeof surahNum === 'number'
      ? SURAH_INDEX.find((s) => s.number === surahNum)
      : undefined;

  const enName =
    (slide.surahNameEnglish || surahMeta?.englishName || '').trim() ||
    baseEnglishFallback
      .replace(/^Surah\s+/i, '')
      .replace(/\s*·\s*\d+\s*:\s*\d+\s*$/, '')
      .trim();

  const arName = (slide.surahNameArabic || surahMeta?.name || '').trim();
  const hasVerseCoords =
    !isBismillahSlide && typeof surahNum === 'number' && typeof ayahNum === 'number' && ayahNum > 0;

  if (!enName && !arName) {
    return baseEnglishFallback;
  }

  switch (format) {
    case 'arabic': {
      if (!arName) return baseEnglishFallback;
      if (hasVerseCoords) {
        return `${arName} · ${toArabicIndicDigits(surahNum!)}:${toArabicIndicDigits(ayahNum!)}`;
      }
      return arName;
    }
    case 'bilingual': {
      const enPart = enName ? `Surah ${enName}` : '';
      const nameParts = [enPart, arName].filter(Boolean).join(' · ');
      if (hasVerseCoords) {
        return `${nameParts} · ${surahNum}:${ayahNum}`;
      }
      return nameParts || baseEnglishFallback;
    }
    case 'short': {
      const shortName = enName || baseEnglishFallback;
      if (hasVerseCoords) {
        return `${shortName} · ${surahNum}:${ayahNum}`;
      }
      return shortName;
    }
    case 'surah-only': {
      return enName ? `Surah ${enName}` : baseEnglishFallback.replace(/\s*·\s*\d+\s*:\s*\d+\s*$/, '').trim();
    }
    case 'english':
    default: {
      if (baseEnglishFallback) return baseEnglishFallback;
      if (enName && hasVerseCoords) return `Surah ${enName} · ${surahNum}:${ayahNum}`;
      return enName ? `Surah ${enName}` : '';
    }
  }
}

export function cleanUthmaniAyahText(
  rawText: string,
  surahNumber: number,
  ayahNumber: number
): string {
  const withoutBom = String(rawText || '').replace(/^\uFEFF/, '').trim();
  if (surahNumber !== 1 && surahNumber !== 9 && ayahNumber === 1) {
    return withoutBom.replace(BISMILLAH_PREFIX_RE, '').trim();
  }
  return withoutBom;
}

export function toGlobalAyahNumber(surahNumber: number, ayahNumber: number): number | null {
  if (surahNumber < 1 || surahNumber > 114 || ayahNumber < 1) return null;
  let sum = 0;
  for (const s of SURAH_INDEX) {
    if (s.number === surahNumber) {
      return ayahNumber <= s.numberOfAyahs ? sum + ayahNumber : null;
    }
    sum += s.numberOfAyahs;
  }
  return null;
}

export function fromGlobalAyahNumber(
  globalAyahNumber: number
): { surahNumber: number; ayahNumber: number } | null {
  if (!Number.isFinite(globalAyahNumber) || globalAyahNumber < 1) return null;
  let remaining = Math.floor(globalAyahNumber);
  for (const s of SURAH_INDEX) {
    if (remaining <= s.numberOfAyahs) {
      return { surahNumber: s.number, ayahNumber: remaining };
    }
    remaining -= s.numberOfAyahs;
  }
  return null;
}

export function buildAudioUrl(
  globalAyahNumber: number,
  reciterIdOrEdition: string,
  surahNumber?: number,
  ayahNumber?: number
): string {
  const reciter = RECITERS.find(
    (r) => r.id === reciterIdOrEdition || r.edition === reciterIdOrEdition
  );
  const resolved =
    surahNumber && ayahNumber
      ? { surahNumber, ayahNumber }
      : fromGlobalAyahNumber(globalAyahNumber);

  if (!isSurahAvailableForReciter(reciter, resolved?.surahNumber ?? surahNumber)) {
    return '';
  }

  if (reciter?.source === 'mp3quran-timed' && reciter.mp3quranFolderUrl) {
    if (resolved) {
      const sss = String(resolved.surahNumber).padStart(3, '0');
      return `${reciter.mp3quranFolderUrl}${sss}.mp3`;
    }
  }
  if (reciter?.source === 'everyayah') {
    if (resolved) {
      const sss = String(resolved.surahNumber).padStart(3, '0');
      const aaa = String(resolved.ayahNumber).padStart(3, '0');
      return `https://everyayah.com/data/${reciter.edition}/${sss}${aaa}.mp3`;
    }
  }
  const edition = reciter?.edition || reciterIdOrEdition;
  const bitrate = reciter?.bitrate ?? 128;
  return `https://cdn.islamic.network/quran/audio/${bitrate}/${edition}/${globalAyahNumber}.mp3`;
}

export function buildSlideAudioUrl(
  slide: Pick<QuranSlide, 'surahNumber' | 'ayahNumber' | 'audioUrl'>,
  reciterId: string
): string | undefined {
  let surahNum = slide.surahNumber;
  let ayahNum = slide.ayahNumber;
  let globalNum: number | null = null;

  if (surahNum && ayahNum) {
    globalNum = toGlobalAyahNumber(surahNum, ayahNum);
  } else if (slide.audioUrl) {
    const eaMatch = slide.audioUrl.match(/\/(\d{3})(\d{3})\.mp3$/);
    if (eaMatch) {
      surahNum = Number(eaMatch[1]);
      ayahNum = Number(eaMatch[2]);
      globalNum = toGlobalAyahNumber(surahNum, ayahNum);
    } else {
      const cdnMatch = slide.audioUrl.match(/\/(\d+)\.mp3$/);
      if (cdnMatch) {
        globalNum = Number(cdnMatch[1]);
        const loc = fromGlobalAyahNumber(globalNum);
        if (loc) {
          surahNum = loc.surahNumber;
          ayahNum = loc.ayahNumber;
        }
      }
    }
  }

  if (!globalNum && !(surahNum && ayahNum)) return slide.audioUrl;
  const url = buildAudioUrl(globalNum || 1, reciterId, surahNum, ayahNum);
  return url || undefined;
}

interface Mp3QuranTimingEntry {
  ayah: number;
  start_time: number;
  end_time: number;
}

const mp3QuranTimingCache = new Map<string, Promise<Mp3QuranTimingEntry[]>>();
let ayatTimingEndpointMissing = false;

async function fetchMp3QuranSurahTiming(
  surahNumber: number,
  readId: number
): Promise<Mp3QuranTimingEntry[]> {
  const key = `${surahNumber}:${readId}`;
  const existing = mp3QuranTimingCache.get(key);
  if (existing) return existing;

  const task = (async () => {
    const urls = ayatTimingEndpointMissing
      ? [`https://www.mp3quran.net/api/v3/ayat_timing?surah=${surahNumber}&read=${readId}`]
      : [
          `/api/ayat-timing?surah=${surahNumber}&read=${readId}`,
          `https://www.mp3quran.net/api/v3/ayat_timing?surah=${surahNumber}&read=${readId}`,
        ];
    for (const url of urls) {
      const isProxy = url.startsWith('/api/ayat-timing');
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const res = await fetch(url, {
            signal: AbortSignal.timeout(15000),
          });
          if (isProxy && (res.status === 404 || res.status === 405 || res.status === 501)) {
            const ct = (res.headers.get('content-type') || '').toLowerCase();
            if (!ct.includes('application/json')) {
              ayatTimingEndpointMissing = true;
              break;
            }
          }
          if (!res.ok) {
            if (res.status >= 500 || res.status === 429) {
              await new Promise((r) => setTimeout(r, 350));
              continue;
            }
            break;
          }
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            return data as Mp3QuranTimingEntry[];
          }
          break;
        } catch {
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 350));
          }
        }
      }
    }
    return [];
  })();

  mp3QuranTimingCache.set(key, task);
  const result = await task;
  // Never cache empty/transient failures forever so the next switch or sync recovers cleanly
  if (result.length === 0) {
    mp3QuranTimingCache.delete(key);
  }
  return result;
}

function buildEveryAyahPartUrl(reciter: ReciterOption, surahNumber: number, ayahNumber: number): string {
  const sss = String(surahNumber).padStart(3, '0');
  const aaa = String(ayahNumber).padStart(3, '0');
  return `https://everyayah.com/data/${reciter.edition}/${sss}${aaa}.mp3`;
}

function resolveMergeRangeForSlide(
  surahNumber: number,
  group: number[],
  indexInGroup: number,
  defaultRange: [number, number],
  slideTextByKey: Map<string, string>
): [number, number] {
  // Prefer canonical Muqatta'at weights on opening verses (e.g. الم, حم, طسم)
  // because madd lazim stretches a 2-3 letter opening far longer than plain character length suggests.
  const firstText = slideTextByKey.get(`${surahNumber}:${group[0]}`) ?? '';
  if (group[0] === 1 && firstText && estimateArabicSpokenWeight(firstText) <= 6) {
    return defaultRange;
  }

  const weights: number[] = [];
  for (const hAyah of group) {
    const txt = slideTextByKey.get(`${surahNumber}:${hAyah}`);
    if (!txt) {
      return defaultRange;
    }
    weights.push(estimateArabicSpokenWeight(txt));
  }
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  if (totalWeight <= 0) return defaultRange;

  let prefix = 0;
  for (let i = 0; i < indexInGroup; i++) {
    prefix += weights[i];
  }
  const startFrac = Math.round((prefix / totalWeight) * 10000) / 10000;
  const endFrac = Math.round(((prefix + weights[indexInGroup]) / totalWeight) * 10000) / 10000;
  return [startFrac, endFrac];
}

export async function resolveSlidesAudioForReciter(
  slides: QuranSlide[],
  reciterId: string
): Promise<QuranSlide[]> {
  const reciter = RECITERS.find(
    (r) => r.id === reciterId || r.edition === reciterId
  );

  // Build quick lookup of Arabic verse texts for proportional split weights on merged Madani ayahs
  const slideTextByKey = new Map<string, string>();
  for (const s of slides) {
    if (typeof s.surahNumber === 'number' && typeof s.ayahNumber === 'number' && s.arabicText) {
      slideTextByKey.set(`${s.surahNumber}:${s.ayahNumber}`, s.arabicText);
    }
  }

  // Non-MP3Quran reciters (EveryAyah & Islamic Network)
  if (!reciter || reciter.source !== 'mp3quran-timed' || !reciter.mp3quranReadId) {
    const useMadaniEveryAyah = isMadaniNumberedReciter(reciter);

    return slides.map((s) => {
      const {
        audioStartSec: _a,
        audioEndSec: _b,
        audioUnavailableReason: _r,
        extraAudioUrls: _ex,
        audioMergeRange: _mr,
        ...rest
      } = s;

      if (typeof s.surahNumber === 'number' && !isSurahAvailableForReciter(reciter, s.surahNumber)) {
        const { audioUrl: _u, ...clean } = rest;
        return { ...clean, audioUnavailableReason: 'surah-not-recorded' as const };
      }

      if (
        useMadaniEveryAyah &&
        reciter?.source === 'everyayah' &&
        typeof s.surahNumber === 'number' &&
        typeof s.ayahNumber === 'number'
      ) {
        const surahMeta = SURAH_INDEX.find((meta) => meta.number === s.surahNumber);
        const hafsTotal = surahMeta?.numberOfAyahs ?? 0;
        const mapping = hafsTotal > 0 ? mapHafsAyahToMadani(s.surahNumber, s.ayahNumber, hafsTotal) : null;

        if (mapping) {
          if (mapping.isFatihahBismillahPreroll) {
            const { audioUrl: _u, ...clean } = rest;
            return { ...clean, audioUnavailableReason: 'verse-not-recorded' as const };
          }

          const primaryUrl = buildEveryAyahPartUrl(reciter, s.surahNumber, mapping.madaniStart);
          const extraUrls: string[] = [];
          for (let m = mapping.madaniStart + 1; m <= mapping.madaniEnd; m++) {
            extraUrls.push(buildEveryAyahPartUrl(reciter, s.surahNumber, m));
          }

          const nextSlide: QuranSlide = { ...rest, audioUrl: primaryUrl };
          if (extraUrls.length > 0) {
            nextSlide.extraAudioUrls = extraUrls;
          }
          if (mapping.mergeGroup && mapping.madaniStart === mapping.madaniEnd) {
            nextSlide.audioMergeRange = resolveMergeRangeForSlide(
              s.surahNumber,
              mapping.mergeGroup.hafsAyahs,
              mapping.mergeGroup.indexInGroup,
              mapping.mergeGroup.defaultRange,
              slideTextByKey
            );
          }
          return nextSlide;
        }
      }

      const nextUrl = buildSlideAudioUrl(s, reciterId);
      return nextUrl ? { ...rest, audioUrl: nextUrl } : rest;
    });
  }

  const surahNumbers = Array.from(
    new Set(
      slides
        .map((s) => s.surahNumber)
        .filter(
          (n): n is number =>
            typeof n === 'number' &&
            n >= 1 &&
            n <= 114 &&
            isSurahAvailableForReciter(reciter, n)
        )
    )
  );

  const timingsMap = new Map<number, Mp3QuranTimingEntry[]>();
  await Promise.all(
    surahNumbers.map(async (sNum) => {
      const entries = await fetchMp3QuranSurahTiming(sNum, reciter.mp3quranReadId!);
      timingsMap.set(sNum, entries);
    })
  );

  return slides.map((s) => {
    const {
      audioStartSec: _a,
      audioEndSec: _b,
      audioUnavailableReason: _r,
      extraAudioUrls: _ex,
      audioMergeRange: _mr,
      ...rest
    } = s;

    if (typeof s.surahNumber === 'number' && !isSurahAvailableForReciter(reciter, s.surahNumber)) {
      const { audioUrl: _u, ...clean } = rest;
      return { ...clean, audioUnavailableReason: 'surah-not-recorded' as const };
    }

    const nextUrl = buildSlideAudioUrl(s, reciterId);
    if (!s.surahNumber || !s.ayahNumber) return rest;

    const entries = timingsMap.get(s.surahNumber) || [];
    if (entries.length === 0) {
      const { audioUrl: _u, ...clean } = rest;
      return { ...clean, audioUnavailableReason: 'surah-not-recorded' as const };
    }

    if (!nextUrl) {
      const { audioUrl: _u, ...clean } = rest;
      return { ...clean, audioUnavailableReason: 'surah-not-recorded' as const };
    }

    const surahMeta = SURAH_INDEX.find((meta) => meta.number === s.surahNumber);
    const hafsTotal = surahMeta?.numberOfAyahs ?? 0;
    const maxAyah = entries.reduce((max, e) => (e.ayah > max ? e.ayah : max), 0);
    const useMadani = isMadaniNumberedReciter(reciter, s.surahNumber, hafsTotal, maxAyah);

    const resolveEntryEndMs = (entry: Mp3QuranTimingEntry): number => {
      if (entry.end_time > entry.start_time) return entry.end_time;
      const nextEntry = entries.find((e) => e.ayah === entry.ayah + 1 && e.start_time > entry.start_time);
      return nextEntry ? nextEntry.start_time : entry.end_time;
    };

    if (useMadani && hafsTotal > 0) {
      const mapping = mapHafsAyahToMadani(s.surahNumber, s.ayahNumber, hafsTotal);
      if (mapping) {
        if (mapping.isFatihahBismillahPreroll) {
          const entry1 = entries.find((e) => e.ayah === 1);
          if (entry1 && entry1.start_time >= 2500) {
            return {
              ...rest,
              audioUrl: nextUrl,
              audioStartSec: 0,
              audioEndSec: Math.round(entry1.start_time) / 1000,
            };
          }
          const { audioUrl: _u, ...clean } = rest;
          return { ...clean, audioUnavailableReason: 'verse-not-recorded' as const };
        }

        const startEntry = entries.find((e) => e.ayah === mapping.madaniStart);
        const endEntry = entries.find((e) => e.ayah === mapping.madaniEnd);
        if (!startEntry || !endEntry) {
          const { audioUrl: _u, ...clean } = rest;
          return { ...clean, audioUnavailableReason: 'verse-not-recorded' as const };
        }

        const startMs = Math.max(0, startEntry.start_time);
        const endMs = resolveEntryEndMs(endEntry);
        if (!(endMs > startMs)) {
          const { audioUrl: _u, ...clean } = rest;
          return { ...clean, audioUnavailableReason: 'verse-not-recorded' as const };
        }

        const startSec = startMs / 1000;
        const endSec = Math.max(startSec + 0.5, endMs / 1000);
        const resolvedSlide: QuranSlide = {
          ...rest,
          audioUrl: nextUrl,
          audioStartSec: startSec,
          audioEndSec: endSec,
        };

        if (mapping.mergeGroup) {
          const groupRange = resolveMergeRangeForSlide(
            s.surahNumber,
            mapping.mergeGroup.hafsAyahs,
            mapping.mergeGroup.indexInGroup,
            mapping.mergeGroup.defaultRange,
            slideTextByKey
          );
          if (mapping.madaniStart < mapping.madaniEnd) {
            // Split+merge combo (e.g. Surah Hud 11:82 spans all of Madani 81 + first part of Madani 82)
            const splitMs = Math.max(startMs, endEntry.start_time);
            const splitEndSec = (splitMs + (endMs - splitMs) * groupRange[1]) / 1000;
            const totalSpanSec = Math.max(0.5, endSec - startSec);
            resolvedSlide.audioMergeRange = [
              0,
              Math.max(0.05, Math.min(1, (splitEndSec - startSec) / totalSpanSec)),
            ];
          } else {
            resolvedSlide.audioMergeRange = groupRange;
          }
        }

        return resolvedSlide;
      }
    }

    // Al-Douri & Al-Soosi Surah Hud (11) combine Hafs 11:122 + 11:123 into entry 122 (~22.3% / 77.7%)
    const isAbuAmrHud122 =
      !useMadani &&
      s.surahNumber === 11 &&
      maxAyah === 122 &&
      (reciter.riwayah === "Al-Douri 'an Abi Amr" || reciter.riwayah === "Al-Soosi 'an Abi Amr") &&
      (s.ayahNumber === 122 || s.ayahNumber === 123);

    if (isAbuAmrHud122) {
      const mergedEntry = entries.find((e) => e.ayah === 122);
      if (mergedEntry) {
        const startMs = Math.max(0, mergedEntry.start_time);
        const endMs = resolveEntryEndMs(mergedEntry);
        if (endMs > startMs) {
          const startSec = startMs / 1000;
          const endSec = Math.max(startSec + 0.5, endMs / 1000);
          return {
            ...rest,
            audioUrl: nextUrl,
            audioStartSec: startSec,
            audioEndSec: endSec,
            audioMergeRange: resolveMergeRangeForSlide(
              11,
              [122, 123],
              s.ayahNumber === 122 ? 0 : 1,
              s.ayahNumber === 122 ? [0, 0.223] : [0.223, 1],
              slideTextByKey
            ),
          };
        }
      }
    }

    const entry = entries.find((e) => e.ayah === s.ayahNumber);
    if (!entry) {
      const { audioUrl: _u, ...clean } = rest;
      return { ...clean, audioUnavailableReason: 'verse-not-recorded' as const };
    }

    const startMs = Math.max(0, entry.start_time);
    const endMs = resolveEntryEndMs(entry);
    if (!(endMs > startMs)) {
      const { audioUrl: _u, ...clean } = rest;
      return { ...clean, audioUnavailableReason: 'verse-not-recorded' as const };
    }

    const startSec = startMs / 1000;
    const endSec = Math.max(startSec + 0.5, endMs / 1000);
    return {
      ...rest,
      audioUrl: nextUrl,
      audioStartSec: startSec,
      audioEndSec: endSec,
    };
  });
}

export interface MissingRecitationItem {
  slideId: string;
  slideIndex: number;
  surahNumber?: number;
  ayahNumber?: number;
  referenceLabel: string;
  reason: NonNullable<QuranSlide['audioUnavailableReason']>;
}

export interface MissingSurahSummary {
  surahNumber: number;
  nameEnglish: string;
  nameArabic: string;
  verseCount: number;
}

export interface RecitationCoverageReport {
  isReciterMode: boolean;
  reciterId: string;
  reciterName: string;
  reciterArabicName?: string;
  isPartialReciter: boolean;
  recordedSurahCount: number;
  totalQuranSlides: number;
  recordedSlidesCount: number;
  missingSlides: MissingRecitationItem[];
  missingSurahs: MissingSurahSummary[];
  missingVerses: MissingRecitationItem[];
}

export function analyzeReciterCoverage(
  slides: QuranSlide[],
  reciterId: string,
  audioMode: 'none' | 'reciter' | 'custom'
): RecitationCoverageReport {
  const reciter = RECITERS.find((r) => r.id === reciterId || r.edition === reciterId);
  const recordedSurahCount = reciter?.availableSurahs ? reciter.availableSurahs.length : 114;
  const isPartialReciter = Boolean(reciter?.availableSurahs && reciter.availableSurahs.length < 114);

  if (audioMode !== 'reciter') {
    return {
      isReciterMode: false,
      reciterId,
      reciterName: reciter?.name || reciterId,
      reciterArabicName: reciter?.arabicName,
      isPartialReciter,
      recordedSurahCount,
      totalQuranSlides: 0,
      recordedSlidesCount: 0,
      missingSlides: [],
      missingSurahs: [],
      missingVerses: [],
    };
  }

  const missingSlides: MissingRecitationItem[] = [];
  const missingSurahMap = new Map<number, MissingSurahSummary>();
  const missingVerses: MissingRecitationItem[] = [];
  let totalQuranSlides = 0;
  let recordedSlidesCount = 0;

  slides.forEach((slide, idx) => {
    const isQuranVerse = typeof slide.surahNumber === 'number' && typeof slide.ayahNumber === 'number';
    if (!isQuranVerse && !slide.audioUrl && !slide.audioUnavailableReason) {
      return;
    }
    totalQuranSlides += 1;

    let reason = slide.audioUnavailableReason;
    if (!reason && typeof slide.surahNumber === 'number' && !isSurahAvailableForReciter(reciter, slide.surahNumber)) {
      reason = 'surah-not-recorded';
    } else if (!reason && isQuranVerse && !slide.audioUrl) {
      reason = 'verse-not-recorded';
    }

    if (!reason) {
      recordedSlidesCount += 1;
      return;
    }

    const item: MissingRecitationItem = {
      slideId: slide.id,
      slideIndex: idx,
      surahNumber: slide.surahNumber,
      ayahNumber: slide.ayahNumber,
      referenceLabel:
        slide.referenceLabel ||
        (slide.surahNumber && slide.ayahNumber
          ? `Surah ${slide.surahNumber}:${slide.ayahNumber}`
          : `Slide ${idx + 1}`),
      reason,
    };
    missingSlides.push(item);

    if (reason === 'surah-not-recorded' && typeof slide.surahNumber === 'number') {
      const existing = missingSurahMap.get(slide.surahNumber);
      if (existing) {
        existing.verseCount += 1;
      } else {
        const meta = SURAH_INDEX.find((s) => s.number === slide.surahNumber);
        missingSurahMap.set(slide.surahNumber, {
          surahNumber: slide.surahNumber,
          nameEnglish: slide.surahNameEnglish || meta?.englishName || `Surah ${slide.surahNumber}`,
          nameArabic: slide.surahNameArabic || meta?.name || '',
          verseCount: 1,
        });
      }
    } else {
      missingVerses.push(item);
    }
  });

  return {
    isReciterMode: true,
    reciterId,
    reciterName: reciter?.name || reciterId,
    reciterArabicName: reciter?.arabicName,
    isPartialReciter,
    recordedSurahCount,
    totalQuranSlides,
    recordedSlidesCount,
    missingSlides,
    missingSurahs: Array.from(missingSurahMap.values()),
    missingVerses,
  };
}

export async function fetchSurahVerses(
  surahNumber: number,
  fromAyah: number,
  toAyah: number,
  translationEdition: string,
  reciterEdition: string
): Promise<{ slides: QuranSlide[]; source: 'live' | 'offline' }> {
  const surahMeta = SURAH_INDEX.find((s) => s.number === surahNumber) || SURAH_INDEX[0];
  const clampedFrom = Math.max(1, Math.min(fromAyah, surahMeta.numberOfAyahs));
  const clampedTo = Math.max(clampedFrom, Math.min(toAyah, surahMeta.numberOfAyahs));

  let rateLimited = false;

  // Primary: Quran.com v4 official Madinah Mushaf Uthmani text + Al-Quran Cloud translation
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const [qComRes, transRes] = await Promise.all([
      fetch(`https://api.quran.com/api/v4/quran/verses/uthmani?chapter_number=${surahNumber}`, {
        signal: controller.signal,
      }),
      fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/${translationEdition}`, {
        signal: controller.signal,
      }),
    ]);
    clearTimeout(timer);

    if (qComRes.status === 429 || transRes.status === 429) {
      rateLimited = true;
    }

    if (qComRes.ok) {
      const qJson = await qComRes.json();
      const tJson = transRes.ok ? await transRes.json() : null;
      const verses = Array.isArray(qJson?.verses) ? qJson.verses : [];
      const transAyahs = Array.isArray(tJson?.data?.ayahs) ? tJson.data.ayahs : [];

      if (verses.length > 0) {
        const transByAyahNum = new Map<number, string>();
        for (const tItem of transAyahs) {
          if (typeof tItem?.numberInSurah === 'number') {
            transByAyahNum.set(tItem.numberInSurah, tItem.text || '');
          }
        }
        const slides: QuranSlide[] = [];
        for (let i = clampedFrom - 1; i <= clampedTo - 1; i++) {
          const ar = verses[i];
          const tr = transAyahs[i];
          if (!ar) continue;

          const ayahNum = Number(String(ar.verse_key || '').split(':')[1]) || i + 1;
          const globalNum = toGlobalAyahNumber(surahNumber, ayahNum) || i + 1;
          const cleanArabic = cleanUthmaniAyahText(ar.text_uthmani, surahNumber, ayahNum);
          const wordCount = cleanArabic.split(/\s+/).length;
          const suggestedDur = Math.max(4, Math.min(28, Math.round(wordCount * 0.65 + 2.5)));

          slides.push({
            id: `surah-${surahNumber}-ayah-${ayahNum}-${Date.now()}-${i}`,
            surahNumber,
            surahNameArabic: surahMeta.name,
            surahNameEnglish: surahMeta.englishName,
            ayahNumber: ayahNum,
            arabicText: cleanArabic,
            translationText: transByAyahNum.get(ayahNum) ?? tr?.text ?? '',
            referenceLabel: formatSlideReferenceLabel(
              surahMeta.englishName,
              surahNumber,
              ayahNum,
              cleanArabic
            ),
            durationSec: suggestedDur,
            audioUrl: buildAudioUrl(globalNum, reciterEdition, surahNumber, ayahNum) || undefined,
          });
        }

        if (slides.length > 0) {
          const resolved = await resolveSlidesAudioForReciter(slides, reciterEdition);
          return { slides: resolved, source: 'live' };
        }
      }
    }
  } catch {
    // Fall back to Al-Quran Cloud combined endpoint
  }

  try {
    const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,${translationEdition}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (res.status === 429) {
      rateLimited = true;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (json.code !== 200 || !Array.isArray(json.data) || json.data.length < 2) {
      throw new Error('Unexpected Quran API response');
    }

    const arabicEdition = json.data[0];
    const transEdition = json.data[1];
    const fallbackTransByAyahNum = new Map<number, string>();
    for (const tItem of Array.isArray(transEdition?.ayahs) ? transEdition.ayahs : []) {
      if (typeof tItem?.numberInSurah === 'number') {
        fallbackTransByAyahNum.set(tItem.numberInSurah, tItem.text || '');
      }
    }

    const slides: QuranSlide[] = [];
    for (let i = clampedFrom - 1; i <= clampedTo - 1; i++) {
      const ar = arabicEdition.ayahs[i];
      const tr = transEdition.ayahs[i];
      if (!ar) continue;

      const ayahNum = ar.numberInSurah;
      const globalNum = ar.number;
      const cleanArabic = cleanUthmaniAyahText(ar.text, surahNumber, ayahNum);
      const wordCount = cleanArabic.split(/\s+/).length;
      const suggestedDur = Math.max(4, Math.min(28, Math.round(wordCount * 0.65 + 2.5)));

      slides.push({
        id: `surah-${surahNumber}-ayah-${ayahNum}-${Date.now()}-${i}`,
        surahNumber,
        surahNameArabic: surahMeta.name,
        surahNameEnglish: surahMeta.englishName,
        ayahNumber: ayahNum,
        arabicText: cleanArabic,
        translationText: fallbackTransByAyahNum.get(ayahNum) ?? tr?.text ?? '',
        referenceLabel: formatSlideReferenceLabel(
          surahMeta.englishName,
          surahNumber,
          ayahNum,
          cleanArabic
        ),
        durationSec: suggestedDur,
        audioUrl: buildAudioUrl(globalNum, reciterEdition, surahNumber, ayahNum) || undefined,
      });
    }

    if (slides.length > 0) {
      const resolved = await resolveSlidesAudioForReciter(slides, reciterEdition);
      return { slides: resolved, source: 'live' };
    }
  } catch {
    // Fallback to built-in offline collection if matching verses exist
  }

  // Offline fallback search
  const offlineMatches: OfflineAyahEntry[] = [];
  for (const col of BUILTIN_COLLECTION) {
    for (const v of col.verses) {
      if (v.surahNumber === surahNumber && v.ayahNumber >= clampedFrom && v.ayahNumber <= clampedTo) {
        offlineMatches.push(v);
      }
    }
  }

  if (offlineMatches.length > 0) {
    const rawSlides: QuranSlide[] = offlineMatches.map((v, idx) => ({
      id: `offline-${v.surahNumber}-${v.ayahNumber}-${Date.now()}-${idx}`,
      surahNumber: v.surahNumber,
      surahNameArabic: surahMeta.name,
      surahNameEnglish: surahMeta.englishName,
      ayahNumber: v.ayahNumber,
      arabicText: v.arabicText,
      translationText: v.translationText,
      referenceLabel: formatSlideReferenceLabel(
        surahMeta.englishName,
        v.surahNumber,
        v.ayahNumber,
        v.arabicText
      ),
      durationSec: Math.max(4, Math.min(28, Math.round(v.arabicText.split(/\s+/).length * 0.65 + 2.5))),
      audioUrl: buildAudioUrl(v.globalAyahNumber, reciterEdition, v.surahNumber, v.ayahNumber) || undefined,
    }));
    const resolved = await resolveSlidesAudioForReciter(rawSlides, reciterEdition);
    return {
      source: 'offline',
      slides: resolved,
    };
  }

  if (rateLimited) {
    throw new Error(
      'Quran API rate limit reached. Please wait a few seconds before loading this Surah range.'
    );
  }
  throw new Error('Could not reach Quran server and this Surah range is not cached offline.');
}
