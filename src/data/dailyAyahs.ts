import {
  ArabicFontId,
  LayoutTemplateId,
  ProceduralDesignId,
  StudioPreset,
  TextAnimationId,
} from '../../types';
import { buildAudioUrl } from './quranLibrary';

export interface DailyAyahEntry {
  ref: string;
  surah: number;
  ayah: number;
  surahAr: string;
  surahEn: string;
  ar: string;
  en: string;
  global: number;
  reciterId: string;
  kind: 'video' | 'photo' | 'design';
  videoId?: string;
  photoId?: string;
  designId?: ProceduralDesignId;
  layout: LayoutTemplateId;
  anim: TextAnimationId;
  font: ArabicFontId;
  accent: string;
  dur: number;
  light?: boolean;
}

export interface DailyAyahDesignChoice {
  id: string;
  labelEn: string;
  labelAr: string;
  kind: 'video' | 'photo' | 'design';
  videoId?: string;
  photoId?: string;
  designId?: ProceduralDesignId;
  accent: string;
  textColor?: string;
  light?: boolean;
}

export interface DailyAyahStyleChoice {
  id: LayoutTemplateId;
  labelEn: string;
  labelAr: string;
}

export interface ResolvedDailyAyah {
  entry: DailyAyahEntry;
  reciterId: string;
  design: DailyAyahDesignChoice;
  style: DailyAyahStyleChoice;
  font: ArabicFontId;
  anim: TextAnimationId;
  accent: string;
  textColor: string;
  isLight: boolean;
}

export const DAILY_AYAH_RECITER_IDS: ReadonlyArray<string> = [
  "ea_yasser_dosari",
  "ar.husary",
  "ea_nasser_qatami",
  "ar.minshawi",
  "ar.abdulbasitmurattal",
  "ar.mahermuaiqly",
  "ar.alafasy",
  "ea_juhany",
  "ea_ghamdi",
  "ar.abdurrahmaansudais",
  "ea_salah_budair",
  "ea_fares_abbad",
  "ar.shaatree",
  "ar.muhammadayyoub",
  "ar.saoodshuraym",
  "ar.hudhaify"
];

// 29 curated backdrops (prime count, coprime with 31 ayahs and 16 reciters)
// mixing real camera-shot loop videos, real natural photos, dark moving designs, and light parchment themes.
export const DAILY_AYAH_DESIGNS: ReadonlyArray<DailyAyahDesignChoice> = [
  { id: 'desert-stars', labelEn: 'Starry Desert', labelAr: 'سماء الصحراء', kind: 'video', videoId: 'desert_night_sky', accent: '#E4B76B' },
  { id: 'alabaster', labelEn: 'Dawn Alabaster', labelAr: 'رخام الفجر', kind: 'design', designId: 'dawn-alabaster', accent: '#8C6826', textColor: '#1E1D1A', light: true },
  { id: 'river', labelEn: 'Forest River', labelAr: 'نهر الغابة', kind: 'video', videoId: 'river_stream', accent: '#A7F3D0' },
  { id: 'emerald-astro', labelEn: 'Emerald Astrolabe', labelAr: 'إسطرلاب زمردي', kind: 'design', designId: 'emerald-astrolabe', accent: '#D4A853' },
  { id: 'snow-sunrise', labelEn: 'Snow Sunrise', labelAr: 'شروق الثلج', kind: 'photo', photoId: 'real-kuznetsk-snow', accent: '#E4B76B' },
  { id: 'aurora', labelEn: 'Northern Lights', labelAr: 'الشفق القطبي', kind: 'video', videoId: 'aurora_lights', accent: '#A7F3D0' },
  { id: 'minaret-light', labelEn: 'Ivory Parchment', labelAr: 'رقّ عاجي', kind: 'design', designId: 'dawn-minaret-rays', accent: '#8C6826', textColor: '#1E1D1A', light: true },
  { id: 'dunes', labelEn: 'Sahara Dunes', labelAr: 'كثبان الصحراء', kind: 'video', videoId: 'desert_dunes', accent: '#E4B76B' },
  { id: 'mashrabiya', labelEn: 'Golden Lattice', labelAr: 'مشربية ذهبية', kind: 'design', designId: 'golden-mashrabiya', accent: '#E2B45A' },
  { id: 'desert-milky', labelEn: 'Desert Milky Way', labelAr: 'درب التبانة', kind: 'photo', photoId: 'real-desert-stars', accent: '#E4B76B' },
  { id: 'sunrise-sea', labelEn: 'Sunrise Over Sea', labelAr: 'شروق البحر', kind: 'video', videoId: 'sunrise_sea', accent: '#E4B76B' },
  { id: 'parchment', labelEn: 'Archival Parchment', labelAr: 'مخطوطة أرشيفية', kind: 'design', designId: 'archival-parchment', accent: '#8C6826', textColor: '#1E1D1A', light: true },
  { id: 'moss-falls', labelEn: 'Moss Waterfall', labelAr: 'شلال الغابة', kind: 'video', videoId: 'moss_waterfall', accent: '#A7F3D0' },
  { id: 'arches', labelEn: 'Amber Arches', labelAr: 'أقواس العنبر', kind: 'design', designId: 'amber-mosque-arches', accent: '#E2B45A' },
  { id: 'segl-lake', labelEn: 'Alpine Mirror Lake', labelAr: 'بحيرة الألب', kind: 'photo', photoId: 'real-segl-lake', accent: '#93C5FD' },
  { id: 'snowfall', labelEn: 'Snowfall Woods', labelAr: 'ثلوج الغابة', kind: 'video', videoId: 'snowfall_forest', accent: '#BAE6FD' },
  { id: 'ivory-silk', labelEn: 'Ivory Silk', labelAr: 'حرير عاجي', kind: 'design', designId: 'silk-calligraphy-ivory', accent: '#8C6826', textColor: '#1F1B16', light: true },
  { id: 'moon-clouds', labelEn: 'Full Moon Clouds', labelAr: 'سحب القمر', kind: 'video', videoId: 'moon_clouds', accent: '#E4B76B' },
  { id: 'obsidian', labelEn: 'Obsidian Flare', labelAr: 'أفق داكن', kind: 'design', designId: 'obsidian-horizon-pulse', accent: '#E4B76B' },
  { id: 'tendon-falls', labelEn: 'Cascade Falls', labelAr: 'شلال الوادي', kind: 'photo', photoId: 'real-tendon-falls', accent: '#A7F3D0' },
  { id: 'rain-drops', labelEn: 'Rain Ripples', labelAr: 'مطر على الماء', kind: 'video', videoId: 'rain_drops', accent: '#93C5FD' },
  { id: 'parchment-emerald', labelEn: 'Emerald Parchment', labelAr: 'رقّ زمردي', kind: 'design', designId: 'parchment-emerald', accent: '#1E5E47', textColor: '#12261E', light: true },
  { id: 'misty-peaks', labelEn: 'Misty Peaks', labelAr: 'قمم الضباب', kind: 'video', videoId: 'misty_peaks', accent: '#E4B76B' },
  { id: 'gold-mist', labelEn: 'Calligraphic Gold', labelAr: 'حرير ذهبي', kind: 'design', designId: 'calligraphic-gold-mist', accent: '#D4A853' },
  { id: 'fjord', labelEn: 'Autumn Fjord', labelAr: 'مضيق الخريف', kind: 'photo', photoId: 'real-raftsundet-peaks', accent: '#E4B76B' },
  { id: 'bamboo', labelEn: 'Bamboo Breeze', labelAr: 'نسيم الخيزران', kind: 'video', videoId: 'bamboo_breeze', accent: '#A7F3D0' },
  { id: 'pearl-marble', labelEn: 'Pearl Marble', labelAr: 'رخام اللؤلؤ', kind: 'design', designId: 'pearl-marble-veins', accent: '#8C6826', textColor: '#1C1B19', light: true },
  { id: 'sapphire-aurora', labelEn: 'Sapphire Aurora', labelAr: 'شفق الياقوت', kind: 'design', designId: 'sapphire-aurora', accent: '#A7F3D0' },
  { id: 'sahara-real', labelEn: 'Golden Dunes', labelAr: 'كثبان ذهبية', kind: 'photo', photoId: 'real-sahara-dunes', accent: '#E4B76B' },
];

export const DAILY_AYAH_STYLES: ReadonlyArray<DailyAyahStyleChoice> = [
  { id: 'mihrab-arch', labelEn: 'Mihrab Arch', labelAr: 'قوس المحراب' },
  { id: 'editorial', labelEn: 'Editorial', labelAr: 'تحريري' },
  { id: 'glass-card', labelEn: 'Glass Frame', labelAr: 'إطار زجاجي' },
  { id: 'split-band', labelEn: 'Cinema Band', labelAr: 'شريط سينمائي' },
  { id: 'side-quote', labelEn: 'Side Quote', labelAr: 'اقتباس جانبي' },
  { id: 'poster', labelEn: 'Classic Poster', labelAr: 'ملصق كلاسيكي' },
  { id: 'top-focus', labelEn: 'Top Focus', labelAr: 'تركيز علوي' },
  { id: 'lower-third', labelEn: 'Lower Third', labelAr: 'ثلث سفلي' },
];

const DAILY_AYAH_FONTS: ReadonlyArray<ArabicFontId> = [
  'KFGQPC Uthmanic Script HAFS',
  'Amiri Quran',
  'Amiri',
  'Scheherazade New',
  'Noto Naskh Arabic',
  'Kufam',
  'El Messiri',
];

const DAILY_AYAH_ANIMS: ReadonlyArray<TextAnimationId> = [
  'type-glow',
  'curtain-up',
  'fade-float',
  'slide-up',
  'slide-down',
  'scale-bloom',
  'crossfade',
];

export const DAILY_AYAHS: DailyAyahEntry[] = [
  {
    "ref": "2:255",
    "surah": 2,
    "ayah": 255,
    "surahAr": "سُورَةُ البَقَرَةِ",
    "surahEn": "Al-Baqara",
    "ar": "ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ ۚ لَا تَأْخُذُهُۥ سِنَةٌۭ وَلَا نَوْمٌۭ ۚ لَّهُۥ مَا فِى ٱلسَّمَٰوَٰتِ وَمَا فِى ٱلْأَرْضِ ۗ مَن ذَا ٱلَّذِى يَشْفَعُ عِندَهُۥٓ إِلَّا بِإِذْنِهِۦ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَىْءٍۢ مِّنْ عِلْمِهِۦٓ إِلَّا بِمَا شَآءَ ۚ وَسِعَ كُرْسِيُّهُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضَ ۖ وَلَا يَـُٔودُهُۥ حِفْظُهُمَا ۚ وَهُوَ ٱلْعَلِىُّ ٱلْعَظِيمُ",
    "en": "Allah - there is no deity except Him, the Ever-Living, the Sustainer of [all] existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. Who is it that can intercede with Him except by His permission? He knows what is [presently] before them and what will be after them, and they encompass not a thing of His knowledge except for what He wills. His Kursi extends over the heavens and the earth, and their preservation tires Him not. And He is the Most High, the Most Great.",
    "global": 262,
    "kind": "video",
    "videoId": "desert_night_sky",
    "layout": "mihrab-arch",
    "anim": "type-glow",
    "font": "KFGQPC Uthmanic Script HAFS",
    "accent": "#E4B76B",
    "dur": 38,
    "reciterId": "ea_yasser_dosari"
  },
  {
    "ref": "13:28",
    "surah": 13,
    "ayah": 28,
    "surahAr": "سُورَةُ الرَّعۡدِ",
    "surahEn": "Ar-Ra'd",
    "ar": "ٱلَّذِينَ ءَامَنُوا۟ وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ ٱللَّهِ ۗ أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ",
    "en": "Those who have believed and whose hearts are assured by the remembrance of Allah. Unquestionably, by the remembrance of Allah hearts are assured.",
    "global": 1735,
    "kind": "video",
    "videoId": "river_stream",
    "layout": "editorial",
    "anim": "curtain-up",
    "font": "Amiri Quran",
    "accent": "#A7F3D0",
    "dur": 11,
    "reciterId": "ar.husary"
  },
  {
    "ref": "94:5",
    "surah": 94,
    "ayah": 5,
    "surahAr": "سُورَةُ الشَّرۡحِ",
    "surahEn": "Ash-Sharh",
    "ar": "فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا",
    "en": "For indeed, with hardship [will be] ease.",
    "global": 6095,
    "kind": "video",
    "videoId": "sunrise_sea",
    "layout": "top-focus",
    "anim": "scale-bloom",
    "font": "Kufam",
    "accent": "#E4B76B",
    "dur": 5,
    "reciterId": "ea_nasser_qatami"
  },
  {
    "ref": "39:53",
    "surah": 39,
    "ayah": 53,
    "surahAr": "سُورَةُ الزُّمَرِ",
    "surahEn": "Az-Zumar",
    "ar": "۞ قُلْ يَٰعِبَادِىَ ٱلَّذِينَ أَسْرَفُوا۟ عَلَىٰٓ أَنفُسِهِمْ لَا تَقْنَطُوا۟ مِن رَّحْمَةِ ٱللَّهِ ۚ إِنَّ ٱللَّهَ يَغْفِرُ ٱلذُّنُوبَ جَمِيعًا ۚ إِنَّهُۥ هُوَ ٱلْغَفُورُ ٱلرَّحِيمُ",
    "en": "Say, \"O My servants who have transgressed against themselves [by sinning], do not despair of the mercy of Allah. Indeed, Allah forgives all sins. Indeed, it is He who is the Forgiving, the Merciful.\"",
    "global": 4111,
    "kind": "video",
    "videoId": "aurora_lights",
    "layout": "split-band",
    "anim": "fade-float",
    "font": "Scheherazade New",
    "accent": "#A7F3D0",
    "dur": 16,
    "reciterId": "ar.minshawi"
  },
  {
    "ref": "65:3",
    "surah": 65,
    "ayah": 3,
    "surahAr": "سُورَةُ الطَّلَاقِ",
    "surahEn": "At-Talaaq",
    "ar": "وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ ۚ وَمَن يَتَوَكَّلْ عَلَى ٱللَّهِ فَهُوَ حَسْبُهُۥٓ ۚ إِنَّ ٱللَّهَ بَٰلِغُ أَمْرِهِۦ ۚ قَدْ جَعَلَ ٱللَّهُ لِكُلِّ شَىْءٍۢ قَدْرًۭا",
    "en": "And will provide for him from where he does not expect. And whoever relies upon Allah - then He is sufficient for him. Indeed, Allah will accomplish His purpose. Allah has already set for everything a [decreed] extent.",
    "global": 5220,
    "kind": "video",
    "videoId": "desert_dunes",
    "layout": "side-quote",
    "anim": "slide-down",
    "font": "KFGQPC Uthmanic Script HAFS",
    "accent": "#E4B76B",
    "dur": 14,
    "reciterId": "ar.abdulbasitmurattal"
  },
  {
    "ref": "2:286",
    "surah": 2,
    "ayah": 286,
    "surahAr": "سُورَةُ البَقَرَةِ",
    "surahEn": "Al-Baqara",
    "ar": "لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا ٱكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَآ إِن نَّسِينَآ أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَآ إِصْرًۭا كَمَا حَمَلْتَهُۥ عَلَى ٱلَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِۦ ۖ وَٱعْفُ عَنَّا وَٱغْفِرْ لَنَا وَٱرْحَمْنَآ ۚ أَنتَ مَوْلَىٰنَا فَٱنصُرْنَا عَلَى ٱلْقَوْمِ ٱلْكَٰفِرِينَ",
    "en": "Allah does not charge a soul except [with that within] its capacity. It will have [the consequence of] what [good] it has gained, and it will bear [the consequence of] what [evil] it has earned. \"Our Lord, do not impose blame upon us if we have forgotten or erred. Our Lord, and lay not upon us a burden like that which You laid upon those before us. Our Lord, and burden us not with that which we have no ability to bear. And pardon us; and forgive us; and have mercy upon us. You are our protector, so give us victory over the disbelieving people.\"",
    "global": 293,
    "kind": "photo",
    "photoId": "brass-lanterns",
    "layout": "poster",
    "anim": "fade-float",
    "font": "Amiri Quran",
    "accent": "#E4B76B",
    "dur": 34,
    "reciterId": "ar.mahermuaiqly"
  },
  {
    "ref": "3:190",
    "surah": 3,
    "ayah": 190,
    "surahAr": "سُورَةُ آلِ عِمۡرَانَ",
    "surahEn": "Aal-i-Imraan",
    "ar": "إِنَّ فِى خَلْقِ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضِ وَٱخْتِلَٰفِ ٱلَّيْلِ وَٱلنَّهَارِ لَءَايَٰتٍۢ لِّأُو۟لِى ٱلْأَلْبَٰبِ",
    "en": "Indeed, in the creation of the heavens and the earth and the alternation of the night and the day are signs for those of understanding.",
    "global": 483,
    "kind": "photo",
    "photoId": "real-gorges-tarn",
    "layout": "editorial",
    "anim": "crossfade",
    "font": "Kufam",
    "accent": "#A7F3D0",
    "dur": 11,
    "reciterId": "ar.alafasy"
  },
  {
    "ref": "55:13",
    "surah": 55,
    "ayah": 13,
    "surahAr": "سُورَةُ الرَّحۡمَٰن",
    "surahEn": "Ar-Rahmaan",
    "ar": "فَبِأَىِّ ءَالَآءِ رَبِّكُمَا تُكَذِّبَانِ",
    "en": "So which of the favors of your Lord would you deny?",
    "global": 4914,
    "kind": "design",
    "designId": "emerald-astrolabe",
    "layout": "poster",
    "anim": "scale-bloom",
    "font": "Amiri",
    "accent": "#D4A853",
    "dur": 5,
    "reciterId": "ea_juhany"
  },
  {
    "ref": "93:5",
    "surah": 93,
    "ayah": 5,
    "surahAr": "سُورَةُ الضُّحَىٰ",
    "surahEn": "Ad-Dhuhaa",
    "ar": "وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰٓ",
    "en": "And your Lord is going to give you, and you will be satisfied.",
    "global": 6084,
    "kind": "video",
    "videoId": "palm_breeze",
    "layout": "glass-card",
    "anim": "fade-float",
    "font": "KFGQPC Uthmanic Script HAFS",
    "accent": "#E4B76B",
    "dur": 6,
    "reciterId": "ea_ghamdi"
  },
  {
    "ref": "14:7",
    "surah": 14,
    "ayah": 7,
    "surahAr": "سُورَةُ إِبۡرَاهِيمَ",
    "surahEn": "Ibrahim",
    "ar": "وَإِذْ تَأَذَّنَ رَبُّكُمْ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ ۖ وَلَئِن كَفَرْتُمْ إِنَّ عَذَابِى لَشَدِيدٌۭ",
    "en": "And [remember] when your Lord proclaimed, 'If you are grateful, I will surely increase you [in favor]; but if you deny, indeed, My punishment is severe.' \"",
    "global": 1757,
    "kind": "video",
    "videoId": "golden_wheat",
    "layout": "split-band",
    "anim": "slide-up",
    "font": "Amiri Quran",
    "accent": "#E4B76B",
    "dur": 9,
    "reciterId": "ar.abdurrahmaansudais"
  },
  {
    "ref": "24:35",
    "surah": 24,
    "ayah": 35,
    "surahAr": "سُورَةُ النُّورِ",
    "surahEn": "An-Noor",
    "ar": "۞ ٱللَّهُ نُورُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضِ ۚ مَثَلُ نُورِهِۦ كَمِشْكَوٰةٍۢ فِيهَا مِصْبَاحٌ ۖ ٱلْمِصْبَاحُ فِى زُجَاجَةٍ ۖ ٱلزُّجَاجَةُ كَأَنَّهَا كَوْكَبٌۭ دُرِّىٌّۭ يُوقَدُ مِن شَجَرَةٍۢ مُّبَٰرَكَةٍۢ زَيْتُونَةٍۢ لَّا شَرْقِيَّةٍۢ وَلَا غَرْبِيَّةٍۢ يَكَادُ زَيْتُهَا يُضِىٓءُ وَلَوْ لَمْ تَمْسَسْهُ نَارٌۭ ۚ نُّورٌ عَلَىٰ نُورٍۢ ۗ يَهْدِى ٱللَّهُ لِنُورِهِۦ مَن يَشَآءُ ۚ وَيَضْرِبُ ٱللَّهُ ٱلْأَمْثَٰلَ لِلنَّاسِ ۗ وَٱللَّهُ بِكُلِّ شَىْءٍ عَلِيمٌۭ",
    "en": "Allah is the Light of the heavens and the earth. The example of His light is like a niche within which is a lamp, the lamp is within glass, the glass as if it were a pearly [white] star lit from [the oil of] a blessed olive tree, neither of the east nor of the west, whose oil would almost glow even if untouched by fire. Light upon light. Allah guides to His light whom He wills. And Allah presents examples for the people, and Allah is Knowing of all things.",
    "global": 2826,
    "kind": "photo",
    "photoId": "islamic-arch",
    "layout": "mihrab-arch",
    "anim": "type-glow",
    "font": "Amiri Quran",
    "accent": "#E4B76B",
    "dur": 42,
    "reciterId": "ea_salah_budair"
  },
  {
    "ref": "18:10",
    "surah": 18,
    "ayah": 10,
    "surahAr": "سُورَةُ الكَهۡفِ",
    "surahEn": "Al-Kahf",
    "ar": "إِذْ أَوَى ٱلْفِتْيَةُ إِلَى ٱلْكَهْفِ فَقَالُوا۟ رَبَّنَآ ءَاتِنَا مِن لَّدُنكَ رَحْمَةًۭ وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًۭا",
    "en": "[Mention] when the youths retreated to the cave and said, \"Our Lord, grant us from Yourself mercy and prepare for us from our affair right guidance.\"",
    "global": 2150,
    "kind": "video",
    "videoId": "moss_waterfall",
    "layout": "glass-card",
    "anim": "curtain-up",
    "font": "KFGQPC Uthmanic Script HAFS",
    "accent": "#A7F3D0",
    "dur": 11,
    "reciterId": "ea_fares_abbad"
  },
  {
    "ref": "29:69",
    "surah": 29,
    "ayah": 69,
    "surahAr": "سُورَةُ العَنكَبُوتِ",
    "surahEn": "Al-Ankaboot",
    "ar": "وَٱلَّذِينَ جَٰهَدُوا۟ فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا ۚ وَإِنَّ ٱللَّهَ لَمَعَ ٱلْمُحْسِنِينَ",
    "en": "And those who strive for Us - We will surely guide them to Our ways. And indeed, Allah is with the doers of good.",
    "global": 3409,
    "kind": "video",
    "videoId": "misty_peaks",
    "layout": "editorial",
    "anim": "fade-float",
    "font": "Scheherazade New",
    "accent": "#E4B76B",
    "dur": 10,
    "reciterId": "ar.shaatree"
  },
  {
    "ref": "16:97",
    "surah": 16,
    "ayah": 97,
    "surahAr": "سُورَةُ النَّحۡلِ",
    "surahEn": "An-Nahl",
    "ar": "مَنْ عَمِلَ صَٰلِحًۭا مِّن ذَكَرٍ أَوْ أُنثَىٰ وَهُوَ مُؤْمِنٌۭ فَلَنُحْيِيَنَّهُۥ حَيَوٰةًۭ طَيِّبَةًۭ ۖ وَلَنَجْزِيَنَّهُمْ أَجْرَهُم بِأَحْسَنِ مَا كَانُوا۟ يَعْمَلُونَ",
    "en": "Whoever does righteousness, whether male or female, while he is a believer - We will surely cause him to live a good life, and We will surely give them their reward [in the Hereafter] according to the best of what they used to do.",
    "global": 1998,
    "kind": "video",
    "videoId": "autumn_sunlight",
    "layout": "lower-third",
    "anim": "slide-up",
    "font": "KFGQPC Uthmanic Script HAFS",
    "accent": "#E4B76B",
    "dur": 14,
    "reciterId": "ar.muhammadayyoub"
  },
  {
    "ref": "11:88",
    "surah": 11,
    "ayah": 88,
    "surahAr": "سُورَةُ هُودٍ",
    "surahEn": "Hud",
    "ar": "قَالَ يَٰقَوْمِ أَرَءَيْتُمْ إِن كُنتُ عَلَىٰ بَيِّنَةٍۢ مِّن رَّبِّى وَرَزَقَنِى مِنْهُ رِزْقًا حَسَنًۭا ۚ وَمَآ أُرِيدُ أَنْ أُخَالِفَكُمْ إِلَىٰ مَآ أَنْهَىٰكُمْ عَنْهُ ۚ إِنْ أُرِيدُ إِلَّا ٱلْإِصْلَٰحَ مَا ٱسْتَطَعْتُ ۚ وَمَا تَوْفِيقِىٓ إِلَّا بِٱللَّهِ ۚ عَلَيْهِ تَوَكَّلْتُ وَإِلَيْهِ أُنِيبُ",
    "en": "He said, \"O my people, have you considered: if I am upon clear evidence from my Lord and He has provided me with a good provision from Him...? And I do not intend to differ from you in that which I have forbidden you; I only intend reform as much as I am able. And my success is not but through Allah. Upon him I have relied, and to Him I return.",
    "global": 1561,
    "kind": "design",
    "designId": "golden-mashrabiya",
    "layout": "mihrab-arch",
    "anim": "curtain-up",
    "font": "Amiri",
    "accent": "#E2B45A",
    "dur": 18,
    "reciterId": "ar.saoodshuraym"
  },
  {
    "ref": "20:25",
    "surah": 20,
    "ayah": 25,
    "surahAr": "سُورَةُ طه",
    "surahEn": "Taa-Haa",
    "ar": "قَالَ رَبِّ ٱشْرَحْ لِى صَدْرِى",
    "en": "[Moses] said, \"My Lord, expand for me my breast [with assurance]",
    "global": 2373,
    "kind": "photo",
    "photoId": "real-kuznetsk-snow",
    "layout": "editorial",
    "anim": "scale-bloom",
    "font": "Kufam",
    "accent": "#E4B76B",
    "dur": 5,
    "reciterId": "ar.hudhaify"
  },
  {
    "ref": "40:60",
    "surah": 40,
    "ayah": 60,
    "surahAr": "سُورَةُ غَافِرٍ",
    "surahEn": "Ghafir",
    "ar": "وَقَالَ رَبُّكُمُ ٱدْعُونِىٓ أَسْتَجِبْ لَكُمْ ۚ إِنَّ ٱلَّذِينَ يَسْتَكْبِرُونَ عَنْ عِبَادَتِى سَيَدْخُلُونَ جَهَنَّمَ دَاخِرِينَ",
    "en": "And your Lord says, \"Call upon Me; I will respond to you.\" Indeed, those who disdain My worship will enter Hell [rendered] contemptible.",
    "global": 4193,
    "kind": "video",
    "videoId": "moon_clouds",
    "layout": "side-quote",
    "anim": "type-glow",
    "font": "Amiri Quran",
    "accent": "#E4B76B",
    "dur": 10,
    "reciterId": "ea_yasser_dosari"
  },
  {
    "ref": "2:152",
    "surah": 2,
    "ayah": 152,
    "surahAr": "سُورَةُ البَقَرَةِ",
    "surahEn": "Al-Baqara",
    "ar": "فَٱذْكُرُونِىٓ أَذْكُرْكُمْ وَٱشْكُرُوا۟ لِى وَلَا تَكْفُرُونِ",
    "en": "So remember Me; I will remember you. And be grateful to Me and do not deny Me.",
    "global": 159,
    "kind": "video",
    "videoId": "rain_window",
    "layout": "lower-third",
    "anim": "crossfade",
    "font": "KFGQPC Uthmanic Script HAFS",
    "accent": "#93C5FD",
    "dur": 6,
    "reciterId": "ar.husary"
  },
  {
    "ref": "3:139",
    "surah": 3,
    "ayah": 139,
    "surahAr": "سُورَةُ آلِ عِمۡرَانَ",
    "surahEn": "Aal-i-Imraan",
    "ar": "وَلَا تَهِنُوا۟ وَلَا تَحْزَنُوا۟ وَأَنتُمُ ٱلْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ",
    "en": "So do not weaken and do not grieve, and you will be superior if you are [true] believers.",
    "global": 432,
    "kind": "photo",
    "photoId": "real-segl-lake",
    "layout": "top-focus",
    "anim": "slide-down",
    "font": "Kufam",
    "accent": "#E4B76B",
    "dur": 10,
    "reciterId": "ea_nasser_qatami"
  },
  {
    "ref": "9:51",
    "surah": 9,
    "ayah": 51,
    "surahAr": "سُورَةُ التَّوۡبَةِ",
    "surahEn": "At-Tawba",
    "ar": "قُل لَّن يُصِيبَنَآ إِلَّا مَا كَتَبَ ٱللَّهُ لَنَا هُوَ مَوْلَىٰنَا ۚ وَعَلَى ٱللَّهِ فَلْيَتَوَكَّلِ ٱلْمُؤْمِنُونَ",
    "en": "Say, \"Never will we be struck except by what Allah has decreed for us; He is our protector.\" And upon Allah let the believers rely.",
    "global": 1286,
    "kind": "design",
    "designId": "amber-mosque-arches",
    "layout": "poster",
    "anim": "fade-float",
    "font": "Amiri",
    "accent": "#E2B45A",
    "dur": 11,
    "reciterId": "ar.minshawi"
  },
  {
    "ref": "10:57",
    "surah": 10,
    "ayah": 57,
    "surahAr": "سُورَةُ يُونُسَ",
    "surahEn": "Yunus",
    "ar": "يَٰٓأَيُّهَا ٱلنَّاسُ قَدْ جَآءَتْكُم مَّوْعِظَةٌۭ مِّن رَّبِّكُمْ وَشِفَآءٌۭ لِّمَا فِى ٱلصُّدُورِ وَهُدًۭى وَرَحْمَةٌۭ لِّلْمُؤْمِنِينَ",
    "en": "O mankind, there has to come to you instruction from your Lord and healing for what is in the breasts and guidance and mercy for the believers.",
    "global": 1421,
    "kind": "video",
    "videoId": "foggy_autumn",
    "layout": "editorial",
    "anim": "curtain-up",
    "font": "Scheherazade New",
    "accent": "#E4B76B",
    "dur": 14,
    "reciterId": "ar.abdulbasitmurattal"
  },
  {
    "ref": "17:82",
    "surah": 17,
    "ayah": 82,
    "surahAr": "سُورَةُ الإِسۡرَاءِ",
    "surahEn": "Al-Israa",
    "ar": "وَنُنَزِّلُ مِنَ ٱلْقُرْءَانِ مَا هُوَ شِفَآءٌۭ وَرَحْمَةٌۭ لِّلْمُؤْمِنِينَ ۙ وَلَا يَزِيدُ ٱلظَّٰلِمِينَ إِلَّا خَسَارًۭا",
    "en": "And We send down of the Qur'an that which is healing and mercy for the believers, but it does not increase the wrongdoers except in loss.",
    "global": 2111,
    "kind": "photo",
    "photoId": "real-tendon-falls",
    "layout": "glass-card",
    "anim": "fade-float",
    "font": "KFGQPC Uthmanic Script HAFS",
    "accent": "#A7F3D0",
    "dur": 12,
    "reciterId": "ar.mahermuaiqly"
  },
  {
    "ref": "21:87",
    "surah": 21,
    "ayah": 87,
    "surahAr": "سُورَةُ الأَنبِيَاءِ",
    "surahEn": "Al-Anbiyaa",
    "ar": "وَذَا ٱلنُّونِ إِذ ذَّهَبَ مُغَٰضِبًۭا فَظَنَّ أَن لَّن نَّقْدِرَ عَلَيْهِ فَنَادَىٰ فِى ٱلظُّلُمَٰتِ أَن لَّآ إِلَٰهَ إِلَّآ أَنتَ سُبْحَٰنَكَ إِنِّى كُنتُ مِنَ ٱلظَّٰلِمِينَ",
    "en": "And [mention] the man of the fish, when he went off in anger and thought that We would not decree [anything] upon him. And he called out within the darknesses, \"There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.\"",
    "global": 2570,
    "kind": "video",
    "videoId": "aurora_golden",
    "layout": "mihrab-arch",
    "anim": "type-glow",
    "font": "Amiri Quran",
    "accent": "#E4B76B",
    "dur": 14,
    "reciterId": "ar.alafasy"
  },
  {
    "ref": "25:74",
    "surah": 25,
    "ayah": 74,
    "surahAr": "سُورَةُ الفُرۡقَانِ",
    "surahEn": "Al-Furqaan",
    "ar": "وَٱلَّذِينَ يَقُولُونَ رَبَّنَا هَبْ لَنَا مِنْ أَزْوَٰجِنَا وَذُرِّيَّٰتِنَا قُرَّةَ أَعْيُنٍۢ وَٱجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا",
    "en": "And those who say, \"Our Lord, grant us from among our wives and offspring comfort to our eyes and make us an example for the righteous.\"",
    "global": 2929,
    "kind": "video",
    "videoId": "waterfall_canyon",
    "layout": "editorial",
    "anim": "fade-float",
    "font": "KFGQPC Uthmanic Script HAFS",
    "accent": "#A7F3D0",
    "dur": 12,
    "reciterId": "ea_juhany"
  },
  {
    "ref": "33:56",
    "surah": 33,
    "ayah": 56,
    "surahAr": "سُورَةُ الأَحۡزَابِ",
    "surahEn": "Al-Ahzaab",
    "ar": "إِنَّ ٱللَّهَ وَمَلَٰٓئِكَتَهُۥ يُصَلُّونَ عَلَى ٱلنَّبِىِّ ۚ يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ صَلُّوا۟ عَلَيْهِ وَسَلِّمُوا۟ تَسْلِيمًا",
    "en": "Indeed, Allah confers blessing upon the Prophet, and His angels [ask Him to do so]. O you who have believed, ask [Allah to confer] blessing upon him and ask [Allah to grant him] peace.",
    "global": 3589,
    "kind": "design",
    "designId": "calligraphic-gold-mist",
    "layout": "poster",
    "anim": "scale-bloom",
    "font": "Amiri",
    "accent": "#D4A853",
    "dur": 12,
    "reciterId": "ea_ghamdi"
  },
  {
    "ref": "42:28",
    "surah": 42,
    "ayah": 28,
    "surahAr": "سُورَةُ الشُّورَىٰ",
    "surahEn": "Ash-Shura",
    "ar": "وَهُوَ ٱلَّذِى يُنَزِّلُ ٱلْغَيْثَ مِنۢ بَعْدِ مَا قَنَطُوا۟ وَيَنشُرُ رَحْمَتَهُۥ ۚ وَهُوَ ٱلْوَلِىُّ ٱلْحَمِيدُ",
    "en": "And it is He who sends down the rain after they had despaired and spreads His mercy. And He is the Protector, the Praiseworthy.",
    "global": 4300,
    "kind": "video",
    "videoId": "bamboo_breeze",
    "layout": "side-quote",
    "anim": "slide-up",
    "font": "Kufam",
    "accent": "#A7F3D0",
    "dur": 11,
    "reciterId": "ar.abdurrahmaansudais"
  },
  {
    "ref": "48:4",
    "surah": 48,
    "ayah": 4,
    "surahAr": "سُورَةُ الفَتۡحِ",
    "surahEn": "Al-Fath",
    "ar": "هُوَ ٱلَّذِىٓ أَنزَلَ ٱلسَّكِينَةَ فِى قُلُوبِ ٱلْمُؤْمِنِينَ لِيَزْدَادُوٓا۟ إِيمَٰنًۭا مَّعَ إِيمَٰنِهِمْ ۗ وَلِلَّهِ جُنُودُ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضِ ۚ وَكَانَ ٱللَّهُ عَلِيمًا حَكِيمًۭا",
    "en": "It is He who sent down tranquillity into the hearts of the believers that they would increase in faith along with their [present] faith. And to Allah belong the soldiers of the heavens and the earth, and ever is Allah Knowing and Wise.",
    "global": 4587,
    "kind": "video",
    "videoId": "rain_drops",
    "layout": "glass-card",
    "anim": "crossfade",
    "font": "KFGQPC Uthmanic Script HAFS",
    "accent": "#93C5FD",
    "dur": 16,
    "reciterId": "ea_salah_budair"
  },
  {
    "ref": "57:4",
    "surah": 57,
    "ayah": 4,
    "surahAr": "سُورَةُ الحَدِيدِ",
    "surahEn": "Al-Hadid",
    "ar": "هُوَ ٱلَّذِى خَلَقَ ٱلسَّمَٰوَٰتِ وَٱلْأَرْضَ فِى سِتَّةِ أَيَّامٍۢ ثُمَّ ٱسْتَوَىٰ عَلَى ٱلْعَرْشِ ۚ يَعْلَمُ مَا يَلِجُ فِى ٱلْأَرْضِ وَمَا يَخْرُجُ مِنْهَا وَمَا يَنزِلُ مِنَ ٱلسَّمَآءِ وَمَا يَعْرُجُ فِيهَا ۖ وَهُوَ مَعَكُمْ أَيْنَ مَا كُنتُمْ ۚ وَٱللَّهُ بِمَا تَعْمَلُونَ بَصِيرٌۭ",
    "en": "It is He who created the heavens and earth in six days and then established Himself above the Throne. He knows what penetrates into the earth and what emerges from it and what descends from the heaven and what ascends therein; and He is with you wherever you are. And Allah, of what you do, is Seeing.",
    "global": 5079,
    "kind": "design",
    "designId": "obsidian-horizon-pulse",
    "layout": "side-quote",
    "anim": "type-glow",
    "font": "Kufam",
    "accent": "#E4B76B",
    "dur": 18,
    "reciterId": "ea_fares_abbad"
  },
  {
    "ref": "59:22",
    "surah": 59,
    "ayah": 22,
    "surahAr": "سُورَةُ الحَشۡرِ",
    "surahEn": "Al-Hashr",
    "ar": "هُوَ ٱللَّهُ ٱلَّذِى لَآ إِلَٰهَ إِلَّا هُوَ ۖ عَٰلِمُ ٱلْغَيْبِ وَٱلشَّهَٰدَةِ ۖ هُوَ ٱلرَّحْمَٰنُ ٱلرَّحِيمُ",
    "en": "He is Allah, other than whom there is no deity, Knower of the unseen and the witnessed. He is the Entirely Merciful, the Especially Merciful.",
    "global": 5148,
    "kind": "design",
    "designId": "dawn-alabaster",
    "layout": "glass-card",
    "anim": "crossfade",
    "font": "KFGQPC Uthmanic Script HAFS",
    "accent": "#8C6826",
    "dur": 13,
    "light": true,
    "reciterId": "ar.shaatree"
  },
  {
    "ref": "67:2",
    "surah": 67,
    "ayah": 2,
    "surahAr": "سُورَةُ المُلۡكِ",
    "surahEn": "Al-Mulk",
    "ar": "ٱلَّذِى خَلَقَ ٱلْمَوْتَ وَٱلْحَيَوٰةَ لِيَبْلُوَكُمْ أَيُّكُمْ أَحْسَنُ عَمَلًۭا ۚ وَهُوَ ٱلْعَزِيزُ ٱلْغَفُورُ",
    "en": "[He] who created death and life to test you [as to] which of you is best in deed - and He is the Exalted in Might, the Forgiving -",
    "global": 5243,
    "kind": "video",
    "videoId": "snowfall_forest",
    "layout": "split-band",
    "anim": "slide-down",
    "font": "Scheherazade New",
    "accent": "#BAE6FD",
    "dur": 11,
    "reciterId": "ar.muhammadayyoub"
  },
  {
    "ref": "99:7",
    "surah": 99,
    "ayah": 7,
    "surahAr": "سُورَةُ الزَّلۡزَلَةِ",
    "surahEn": "Az-Zalzala",
    "ar": "فَمَن يَعْمَلْ مِثْقَالَ ذَرَّةٍ خَيْرًۭا يَرَهُۥ",
    "en": "So whoever does an atom's weight of good will see it,",
    "global": 6145,
    "kind": "photo",
    "photoId": "real-desert-stars",
    "layout": "editorial",
    "anim": "scale-bloom",
    "font": "Amiri Quran",
    "accent": "#E4B76B",
    "dur": 6,
    "reciterId": "ar.saoodshuraym"
  }
];

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export function getCalendarEpochDay(date: Date = new Date()): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

export function getDayOfYearIndex(date: Date = new Date()): number {
  return mod(getCalendarEpochDay(date), DAILY_AYAHS.length);
}

/**
 * Automatically selects a unique, balanced daily combination of:
 * - Ayah (31 curated verses)
 * - Reciter (16 live-verified reciters)
 * - Design / Backdrop (29 real videos, real photos, moving dark designs & light parchment themes)
 * - Layout style (8 studio compositions)
 * - Arabic font (7 Quranic & editorial fonts)
 * - Text animation (7 motion styles)
 * Using coprime modular strides and multi-axis offsets so every single day looks and sounds fresh.
 */
export function getDailyAyahSelection(
  dayOffset = 0,
  comboSalt = 0,
  date: Date = new Date()
): ResolvedDailyAyah {
  const seed = getCalendarEpochDay(date) + dayOffset;
  const entry = DAILY_AYAHS[mod(seed + comboSalt * 13, DAILY_AYAHS.length)];
  const reciterId =
    DAILY_AYAH_RECITER_IDS[
      mod(
        seed * 5 + Math.floor(seed / DAILY_AYAH_RECITER_IDS.length) * 3 + comboSalt * 5 + 3,
        DAILY_AYAH_RECITER_IDS.length
      )
    ];
  const design =
    DAILY_AYAH_DESIGNS[
      mod(
        seed * 11 + Math.floor(seed / DAILY_AYAH_DESIGNS.length) * 7 + comboSalt * 13 + 4,
        DAILY_AYAH_DESIGNS.length
      )
    ];
  const style =
    DAILY_AYAH_STYLES[
      mod(
        seed * 3 + Math.floor(seed / DAILY_AYAH_STYLES.length) * 5 + comboSalt * 3 + 1,
        DAILY_AYAH_STYLES.length
      )
    ];
  const font =
    DAILY_AYAH_FONTS[
      mod(
        seed * 2 + Math.floor(seed / DAILY_AYAH_FONTS.length) * 3 + comboSalt * 4 + 2,
        DAILY_AYAH_FONTS.length
      )
    ];
  const anim =
    DAILY_AYAH_ANIMS[
      mod(
        seed * 3 + Math.floor(seed / DAILY_AYAH_ANIMS.length) * 2 + comboSalt * 5 + 1,
        DAILY_AYAH_ANIMS.length
      )
    ];
  const isLight = Boolean(design.light);

  return {
    entry,
    reciterId,
    design,
    style,
    font,
    anim,
    accent: design.accent,
    textColor: design.textColor || (isLight ? '#1E1D1A' : '#FAF7F0'),
    isLight,
  };
}

export function getDailyAyahAudioUrl(entry: DailyAyahEntry, reciterId?: string): string {
  const targetReciter = reciterId || entry.reciterId;
  return buildAudioUrl(entry.global, targetReciter, entry.surah, entry.ayah);
}

export function buildDailyAyahPreset(selection: ResolvedDailyAyah): StudioPreset {
  const { entry, reciterId, design, style, font, anim, accent, textColor, isLight } = selection;

  return {
    id: `daily-ayah-${entry.surah}-${entry.ayah}`,
    name: `${entry.surahEn} · ${entry.ref}`,
    summary: `Daily Ayah · Surah ${entry.surahEn} ${entry.ref}`,
    formatId: 'reels-tiktok-shorts',
    background: {
      kind: design.kind,
      ...(design.videoId ? { videoId: design.videoId } : {}),
      ...(design.photoId ? { photoId: design.photoId } : {}),
      ...(design.designId ? { designId: design.designId } : {}),
      scrimOpacity: isLight ? 0 : design.kind === 'design' ? 0.14 : 0.44,
      blurPx: 0,
      vignette: isLight ? 0.15 : 0.5,
      motion: 'static',
    },
    typography: {
      arabicFont: font,
      translationFont: isLight ? 'EB Garamond' : 'Plus Jakarta Sans',
      textColor,
      accentColor: accent,
      showBismillah: false,
      showReference: true,
      showTranslation: true,
    },
    ornaments: {
      layout: style.id,
      animation: anim,
      showFrame: true,
      showProgressBar: true,
    },
    audio: {
      reciterId,
      ambientSound: 'none',
      ambientVolume: 0,
    },
    slides: [
      {
        id: `daily-${entry.surah}-${entry.ayah}`,
        surahNumber: entry.surah,
        surahNameArabic: entry.surahAr,
        surahNameEnglish: entry.surahEn,
        ayahNumber: entry.ayah,
        arabicText: entry.ar,
        translationText: entry.en,
        referenceLabel: `Surah ${entry.surahEn} · ${entry.ref}`,
        durationSec: entry.dur,
        audioUrl: getDailyAyahAudioUrl(entry, reciterId),
      },
    ],
  };
}
