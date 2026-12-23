export interface RouteSeoMeta {
  canonicalPath: string;
  title: string;
  description: string;
  ogType: 'website';
  robots: string;
}

export const SEO_SITE_NAME = 'BayanFrames';

export const SEO_RTL_LANG_CODES = new Set(['ar', 'ur', 'fa', 'ps', 'ku', 'sd', 'dv', 'ug']);

export const SEO_INDEXABLE_ROUTES = [
  '/',
  '/studio',
  '/privacy',
  '/terms',
  '/cookies',
  '/refund',
] as const;

type RouteKey = 'home' | 'studio' | 'login' | 'signup' | 'privacy' | 'terms' | 'cookies' | 'refund';

const EN_ROUTE_META: Record<RouteKey, RouteSeoMeta> = {
  home: {
    canonicalPath: '/',
    title: 'BayanFrames — Free Quran Video & Recitation Studio',
    description:
      'Create free Quran recitation videos in 9:16 Reels, 1:1, and 16:9 YouTube formats with Uthmani calligraphy, 105 editions, and 167 synced reciters.',
    ogType: 'website',
    robots: 'index, follow',
  },
  studio: {
    canonicalPath: '/studio',
    title: 'Quran Video Studio & Verse Editor | BayanFrames',
    description:
      'Design Quran videos with 114 surahs, 16+ Arabic fonts, calm nature backgrounds, ambient audio, and instant watermark-free multi-format export.',
    ogType: 'website',
    robots: 'index, follow',
  },
  login: {
    canonicalPath: '/login',
    title: 'Sign In to Your Workspace | BayanFrames',
    description:
      'Sign in or continue as a guest on BayanFrames to save Quran video drafts, sync studio presets across devices, and manage account security.',
    ogType: 'website',
    robots: 'noindex, follow',
  },
  signup: {
    canonicalPath: '/signup',
    title: 'Create Free Workspace Account | BayanFrames',
    description:
      'Create a free BayanFrames account to save Quran recitation video drafts, sync studio settings, and protect your account with two-factor security.',
    ogType: 'website',
    robots: 'noindex, follow',
  },
  privacy: {
    canonicalPath: '/privacy',
    title: 'Privacy Policy & Data Transparency | BayanFrames',
    description:
      'Learn how BayanFrames protects your privacy with zero ad tracking, optional consent-based Google Analytics, verified Quran sources, and local browser exports.',
    ogType: 'website',
    robots: 'index, follow',
  },
  terms: {
    canonicalPath: '/terms',
    title: 'Terms of Use & Quran Guidelines | BayanFrames',
    description:
      'Review BayanFrames terms of use for respectful Quran video creation, ownership of exported videos, free educational access, and source attribution.',
    ogType: 'website',
    robots: 'index, follow',
  },
  cookies: {
    canonicalPath: '/cookies',
    title: 'Cookie Policy & Essential Storage | BayanFrames',
    description:
      'See how BayanFrames uses essential security cookies, local storage for preferences, and optional consent-based Google Analytics with zero ad tracking.',
    ogType: 'website',
    robots: 'index, follow',
  },
  refund: {
    canonicalPath: '/refund',
    title: '100% Free Access & Sadaqah Policy | BayanFrames',
    description:
      'BayanFrames is 100% free with zero subscriptions, paywalls, or watermarks—built as an ongoing educational resource for Muslims worldwide.',
    ogType: 'website',
    robots: 'index, follow',
  },
};

const LOCALIZED_HOME_STUDIO_OVERRIDES: Partial<
  Record<
    string,
    {
      home?: { title: string; description: string };
      studio?: { title: string; description: string };
    }
  >
> = {
  ar: {
    home: {
      title: 'بيان فريمز — استوديو فيديوهات القرآن وتلاواته مجاناً',
      description:
        'أنشئ فيديوهات تلاوات قرآنية مجانية بمقاسات ريلز ويوتيوب 9:16 و1:1 و16:9 بالرسم العثماني و105 ترجمات و167 قارئاً متزامناً بدون علامة مائية.',
    },
    studio: {
      title: 'استوديو تصميم الآيات وفيديوهات القرآن | بيان فريمز',
      description:
        'صمّم فيديوهات القرآن الكريم لجميع الـ 114 سورة بأكثر من 16 خطاً عربياً وخلفيات طبيعية هادئة وتصدير فوري مجاني دون علامة مائية.',
    },
  },
  fr: {
    home: {
      title: 'BayanFrames — Studio Vidéo Coran & Récitations Gratuit',
      description:
        'Créez gratuitement des vidéos de récitation du Coran en 9:16, 1:1 et 16:9 avec calligraphie uthmanique, 105 éditions et récitateurs synchronisés.',
    },
    studio: {
      title: 'Studio Vidéo Coranique & Éditeur | BayanFrames',
      description:
        'Concevez des vidéos du Coran avec 114 sourates, 16+ polices arabes, fonds naturels apaisants et export multi-format sans filigrane.',
    },
  },
  es: {
    home: {
      title: 'BayanFrames — Estudio Gratis de Video y Recitación del Corán',
      description:
        'Crea videos gratuitos del Corán en formatos 9:16, 1:1 y 16:9 con caligrafía utmaní, 105 ediciones y recitadores sincronizados sin marca de agua.',
    },
    studio: {
      title: 'Estudio de Video Coránico y Editor | BayanFrames',
      description:
        'Diseña videos del Corán con las 114 suras, más de 16 fuentes árabes, paisajes naturales y exportación rápida sin marca de agua.',
    },
  },
  id: {
    home: {
      title: 'BayanFrames — Studio Video & Tilawah Al-Qur’an Gratis',
      description:
        'Buat video tilawah Al-Qur’an gratis format 9:16 Reels, 1:1, dan 16:9 YouTube dengan khat Utsmani, 105 terjemahan, dan qari tersinkron.',
    },
    studio: {
      title: 'Studio Video Al-Qur’an & Editor Ayat | BayanFrames',
      description:
        'Rancang video Al-Qur’an dengan 114 surah, 16+ font Arab, latar alam tenang, suara alam, dan ekspor langsung tanpa watermark.',
    },
  },
  tr: {
    home: {
      title: 'BayanFrames — Ücretsiz Kur’an Video ve Tilavet Stüdyosu',
      description:
        'Osmanlı hattı, 105 meal ve senkronize karilerle 9:16 Reels, 1:1 ve 16:9 YouTube formatlarında ücretsiz ve filigransız Kur’an videoları oluşturun.',
    },
    studio: {
      title: 'Kur’an Video Stüdyosu ve Ayet Editörü | BayanFrames',
      description:
        '114 sure, 16+ Arapça hat yazı tipi, huzurlu doğa sahneleri ve anında filigransız çoklu format dışa aktarım ile Kur’an videoları hazırlayın.',
    },
  },
  ur: {
    home: {
      title: 'بیان فریمز — مفت قرآن ویڈیو اور تلاوت اسٹوڈیو',
      description:
        'رسم عثمانی، 105 تراجم و تفاسیر اور ہم آہنگ قراء کے ساتھ 9:16، 1:1 اور 16:9 فارمیٹس میں بغیر واٹر مارک کے مفت قرآنی ویڈیوز بنائیں۔',
    },
    studio: {
      title: 'قرآن ویڈیو اسٹوڈیو اور آیت ایڈیٹر | بیان فریمز',
      description:
        '114 سورتوں، 16 سے زائد عربی خطوط، پرسکون قدرتی مناظر اور فوری مفت ایکسپورٹ کے ساتھ قرآنی ویڈیوز ڈیزائن کریں۔',
    },
  },
};

export function normalizePathname(pathname: string): string {
  const clean = (pathname || '/').split('?')[0].split('#')[0] || '/';
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.slice(0, -1);
  }
  return clean;
}

export function resolveRouteKey(pathname: string): RouteKey {
  const norm = normalizePathname(pathname).toLowerCase();
  if (norm === '/studio') return 'studio';
  if (norm === '/login') return 'login';
  if (norm === '/signup') return 'signup';
  if (norm === '/privacy') return 'privacy';
  if (norm === '/terms') return 'terms';
  if (norm === '/cookies') return 'cookies';
  if (norm === '/refund') return 'refund';
  return 'home';
}

export function getRouteSeoMeta(pathname: string, lang?: string): RouteSeoMeta {
  const key = resolveRouteKey(pathname);
  const base = EN_ROUTE_META[key];
  const langCode = (lang || 'ar').trim().toLowerCase();
  const override = LOCALIZED_HOME_STUDIO_OVERRIDES[langCode];
  if (key === 'home' && override?.home) {
    return { ...base, ...override.home };
  }
  if (key === 'studio' && override?.studio) {
    return { ...base, ...override.studio };
  }
  return base;
}

export function getHtmlDirForLang(lang?: string): 'rtl' | 'ltr' {
  const clean = (lang || 'ar').trim().toLowerCase();
  return SEO_RTL_LANG_CODES.has(clean) ? 'rtl' : 'ltr';
}
