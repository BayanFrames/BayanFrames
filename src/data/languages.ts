export type AppLanguage =
  | 'en'
  | 'ar'
  | 'fr'
  | 'es'
  | 'de'
  | 'tr'
  | 'id'
  | 'ms'
  | 'ur'
  | 'fa'
  | 'bn'
  | 'hi'
  | 'ru'
  | 'bs'
  | 'sq'
  | 'az'
  | 'uz'
  | 'kk'
  | 'tg'
  | 'sw'
  | 'so'
  | 'ha'
  | 'ps'
  | 'ku'
  | 'it'
  | 'pt'
  | 'nl'
  | 'pl'
  | 'sv'
  | 'ro'
  | 'zh'
  | 'ja'
  | 'ko'
  | 'th'
  | 'ta'
  | 'ml'
  | 'no'
  | 'cs'
  | 'bg'
  | 'uk'
  | 'da'
  | 'fi'
  | 'el'
  | 'hu'
  | 'hr'
  | 'sr'
  | 'am'
  | 'om'
  | 'yo'
  | 'ig'
  | 'ff'
  | 'wo'
  | 'pa'
  | 'si'
  | 'my'
  | 'vi'
  | 'tl'
  | 'sd'
  | 'dv'
  | 'ug';

export type AppTheme = 'dark' | 'light';

export interface LanguageMeta {
  code: AppLanguage;
  nativeName: string;
  englishName: string;
  badge: string;
  dir: 'ltr' | 'rtl';
  defaultQuranEditionId: string;
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', badge: 'EN', dir: 'ltr', defaultQuranEditionId: 'en.sahih' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', badge: 'AR', dir: 'rtl', defaultQuranEditionId: 'ar.muyassar' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', badge: 'FR', dir: 'ltr', defaultQuranEditionId: 'fr.hamidullah' },
  { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', badge: 'TR', dir: 'ltr', defaultQuranEditionId: 'tr.diyanet' },
  { code: 'id', nativeName: 'Bahasa Indonesia', englishName: 'Indonesian', badge: 'ID', dir: 'ltr', defaultQuranEditionId: 'id.indonesian' },
  { code: 'ms', nativeName: 'Bahasa Melayu', englishName: 'Malay', badge: 'MS', dir: 'ltr', defaultQuranEditionId: 'ms.basmeih' },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', badge: 'UR', dir: 'rtl', defaultQuranEditionId: 'ur.jalandhry' },
  { code: 'fa', nativeName: 'فارسی', englishName: 'Persian', badge: 'FA', dir: 'rtl', defaultQuranEditionId: 'fa.makarem' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', badge: 'ES', dir: 'ltr', defaultQuranEditionId: 'es.cortes' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', badge: 'DE', dir: 'ltr', defaultQuranEditionId: 'de.bubenheim' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali', badge: 'BN', dir: 'ltr', defaultQuranEditionId: 'bn.bengali' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', badge: 'HI', dir: 'ltr', defaultQuranEditionId: 'hi.hindi' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian', badge: 'RU', dir: 'ltr', defaultQuranEditionId: 'ru.kuliev' },
  { code: 'uk', nativeName: 'Українська', englishName: 'Ukrainian', badge: 'UK', dir: 'ltr', defaultQuranEditionId: 'ru.kuliev' },
  { code: 'bs', nativeName: 'Bosanski', englishName: 'Bosnian', badge: 'BS', dir: 'ltr', defaultQuranEditionId: 'bs.korkut' },
  { code: 'hr', nativeName: 'Hrvatski', englishName: 'Croatian', badge: 'HR', dir: 'ltr', defaultQuranEditionId: 'bs.korkut' },
  { code: 'sr', nativeName: 'Српски', englishName: 'Serbian', badge: 'SR', dir: 'ltr', defaultQuranEditionId: 'bs.korkut' },
  { code: 'sq', nativeName: 'Shqip', englishName: 'Albanian', badge: 'SQ', dir: 'ltr', defaultQuranEditionId: 'sq.ahmeti' },
  { code: 'az', nativeName: 'Azərbaycanca', englishName: 'Azerbaijani', badge: 'AZ', dir: 'ltr', defaultQuranEditionId: 'az.musayev' },
  { code: 'uz', nativeName: 'Oʻzbekcha', englishName: 'Uzbek', badge: 'UZ', dir: 'ltr', defaultQuranEditionId: 'uz.sodik' },
  { code: 'kk', nativeName: 'Қазақша', englishName: 'Kazakh', badge: 'KK', dir: 'ltr', defaultQuranEditionId: 'ru.kuliev' },
  { code: 'tg', nativeName: 'Тоҷикӣ', englishName: 'Tajik', badge: 'TG', dir: 'ltr', defaultQuranEditionId: 'tg.ayati' },
  { code: 'ug', nativeName: 'ئۇيغۇرچە', englishName: 'Uyghur', badge: 'UG', dir: 'rtl', defaultQuranEditionId: 'ug.saleh' },
  { code: 'ps', nativeName: 'پښتو', englishName: 'Pashto', badge: 'PS', dir: 'rtl', defaultQuranEditionId: 'ps.abdulwali' },
  { code: 'ku', nativeName: 'کوردی', englishName: 'Kurdish', badge: 'KU', dir: 'rtl', defaultQuranEditionId: 'ku.asan' },
  { code: 'sd', nativeName: 'سنڌي', englishName: 'Sindhi', badge: 'SD', dir: 'rtl', defaultQuranEditionId: 'sd.amroti' },
  { code: 'dv', nativeName: 'ދިވެހި', englishName: 'Divehi', badge: 'DV', dir: 'rtl', defaultQuranEditionId: 'dv.divehi' },
  { code: 'pa', nativeName: 'ਪੰਜਾਬੀ', englishName: 'Punjabi', badge: 'PA', dir: 'ltr', defaultQuranEditionId: 'ur.jalandhry' },
  { code: 'sw', nativeName: 'Kiswahili', englishName: 'Swahili', badge: 'SW', dir: 'ltr', defaultQuranEditionId: 'sw.barwani' },
  { code: 'so', nativeName: 'Soomaali', englishName: 'Somali', badge: 'SO', dir: 'ltr', defaultQuranEditionId: 'so.abduh' },
  { code: 'ha', nativeName: 'Hausa', englishName: 'Hausa', badge: 'HA', dir: 'ltr', defaultQuranEditionId: 'ha.gumi' },
  { code: 'am', nativeName: 'አማርኛ', englishName: 'Amharic', badge: 'AM', dir: 'ltr', defaultQuranEditionId: 'am.sadiq' },
  { code: 'om', nativeName: 'Afaan Oromoo', englishName: 'Oromo', badge: 'OM', dir: 'ltr', defaultQuranEditionId: 'am.sadiq' },
  { code: 'yo', nativeName: 'Yorùbá', englishName: 'Yoruba', badge: 'YO', dir: 'ltr', defaultQuranEditionId: 'en.sahih' },
  { code: 'ig', nativeName: 'Igbo', englishName: 'Igbo', badge: 'IG', dir: 'ltr', defaultQuranEditionId: 'en.sahih' },
  { code: 'ff', nativeName: 'Fulfulde', englishName: 'Fula', badge: 'FF', dir: 'ltr', defaultQuranEditionId: 'fr.hamidullah' },
  { code: 'wo', nativeName: 'Wolof', englishName: 'Wolof', badge: 'WO', dir: 'ltr', defaultQuranEditionId: 'fr.hamidullah' },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian', badge: 'IT', dir: 'ltr', defaultQuranEditionId: 'it.piccardo' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese', badge: 'PT', dir: 'ltr', defaultQuranEditionId: 'pt.elhayek' },
  { code: 'nl', nativeName: 'Nederlands', englishName: 'Dutch', badge: 'NL', dir: 'ltr', defaultQuranEditionId: 'nl.siregar' },
  { code: 'pl', nativeName: 'Polski', englishName: 'Polish', badge: 'PL', dir: 'ltr', defaultQuranEditionId: 'pl.bielawskiego' },
  { code: 'sv', nativeName: 'Svenska', englishName: 'Swedish', badge: 'SV', dir: 'ltr', defaultQuranEditionId: 'sv.bernstrom' },
  { code: 'no', nativeName: 'Norsk', englishName: 'Norwegian', badge: 'NO', dir: 'ltr', defaultQuranEditionId: 'no.berg' },
  { code: 'da', nativeName: 'Dansk', englishName: 'Danish', badge: 'DA', dir: 'ltr', defaultQuranEditionId: 'en.sahih' },
  { code: 'fi', nativeName: 'Suomi', englishName: 'Finnish', badge: 'FI', dir: 'ltr', defaultQuranEditionId: 'en.sahih' },
  { code: 'cs', nativeName: 'Čeština', englishName: 'Czech', badge: 'CS', dir: 'ltr', defaultQuranEditionId: 'cs.hrbek' },
  { code: 'ro', nativeName: 'Română', englishName: 'Romanian', badge: 'RO', dir: 'ltr', defaultQuranEditionId: 'ro.grigore' },
  { code: 'bg', nativeName: 'Български', englishName: 'Bulgarian', badge: 'BG', dir: 'ltr', defaultQuranEditionId: 'bg.theophanov' },
  { code: 'el', nativeName: 'Ελληνικά', englishName: 'Greek', badge: 'EL', dir: 'ltr', defaultQuranEditionId: 'en.sahih' },
  { code: 'hu', nativeName: 'Magyar', englishName: 'Hungarian', badge: 'HU', dir: 'ltr', defaultQuranEditionId: 'en.sahih' },
  { code: 'zh', nativeName: '中文', englishName: 'Chinese', badge: 'ZH', dir: 'ltr', defaultQuranEditionId: 'zh.jian' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', badge: 'JA', dir: 'ltr', defaultQuranEditionId: 'ja.japanese' },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean', badge: 'KO', dir: 'ltr', defaultQuranEditionId: 'ko.korean' },
  { code: 'th', nativeName: 'ไทย', englishName: 'Thai', badge: 'TH', dir: 'ltr', defaultQuranEditionId: 'th.thai' },
  { code: 'vi', nativeName: 'Tiếng Việt', englishName: 'Vietnamese', badge: 'VI', dir: 'ltr', defaultQuranEditionId: 'en.sahih' },
  { code: 'tl', nativeName: 'Tagalog', englishName: 'Filipino', badge: 'TL', dir: 'ltr', defaultQuranEditionId: 'en.sahih' },
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', badge: 'TA', dir: 'ltr', defaultQuranEditionId: 'ta.tamil' },
  { code: 'ml', nativeName: 'മലയാളം', englishName: 'Malayalam', badge: 'ML', dir: 'ltr', defaultQuranEditionId: 'ml.abdulhameed' },
  { code: 'si', nativeName: 'සිංහල', englishName: 'Sinhala', badge: 'SI', dir: 'ltr', defaultQuranEditionId: 'si.naseemismail' },
  { code: 'my', nativeName: 'မြန်မာ', englishName: 'Burmese', badge: 'MY', dir: 'ltr', defaultQuranEditionId: 'my.ghazi' },
];

const LANGUAGE_MAP: Record<AppLanguage, LanguageMeta> = SUPPORTED_LANGUAGES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<AppLanguage, LanguageMeta>
);

export const RTL_LANGUAGES: ReadonlySet<AppLanguage> = new Set(
  SUPPORTED_LANGUAGES.filter((l) => l.dir === 'rtl').map((l) => l.code)
);

export function isValidAppLanguage(val: unknown): val is AppLanguage {
  return typeof val === 'string' && Object.prototype.hasOwnProperty.call(LANGUAGE_MAP, val);
}

export function isRtlLanguage(lang: AppLanguage): boolean {
  return RTL_LANGUAGES.has(lang);
}

export function getLanguageMeta(lang: AppLanguage): LanguageMeta {
  return LANGUAGE_MAP[lang] || LANGUAGE_MAP.en;
}
