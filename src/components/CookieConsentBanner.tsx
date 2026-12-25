import React from 'react';
import { Cookie, ShieldCheck } from 'lucide-react';
import { AppLanguage, isRtlLanguage } from '../data/i18n';

export type CookieConsentChoice = 'essential' | 'all';

interface CookieConsentBannerProps {
  visible: boolean;
  language: AppLanguage;
  onChoose: (choice: CookieConsentChoice) => void;
  onOpenCookiePolicy: () => void;
  onOpenPrivacyPolicy: () => void;
}

interface BannerCopy {
  regionLabel: string;
  title: string;
  body: string;
  essentialOnly: string;
  acceptPrefs: string;
  cookieLink: string;
  privacyLink: string;
}

const BANNER_COPY: Record<AppLanguage, BannerCopy> = {
  en: {
    regionLabel: 'Cookie and local storage preferences',
    title: 'Essential Cookies & Optional Analytics · Zero Ads',
    body: 'BayanFrames uses strictly necessary cookies for login security (bayan_session, bayan_csrf) and local storage for your theme and language. With your permission, we also use privacy-respecting Google Analytics (zero ads) to understand site usage.',
    essentialOnly: 'Essential Only',
    acceptPrefs: 'Accept All',
    cookieLink: 'Cookie Policy',
    privacyLink: 'Privacy Policy',
  },
  ar: {
    regionLabel: 'تفضيلات ملفات الارتباط والتخزين المحلي',
    title: 'ملفات ارتباط أساسية وتحليلات اختيارية · بدون إعلانات',
    body: 'يستخدم فريمز بيان ملفات ارتباط ضرورية لأمان الدخول مع حفظ اللغة والمظهر محلياً. بموافقتك فقط، نستخدم Google Analytics (بدون أي إعلانات أو بيع للبيانات) لفهم استخدام الموقع وتحسينه.',
    essentialOnly: 'الأساسية فقط',
    acceptPrefs: 'قبول الكل',
    cookieLink: 'سياسة ملفات الارتباط',
    privacyLink: 'سياسة الخصوصية',
  },
  fr: {
    regionLabel: 'Préférences des cookies et du stockage local',
    title: 'Cookies essentiels & statistiques optionnelles · Zéro pub',
    body: 'BayanFrames utilise des cookies essentiels de sécurité (session, CSRF) et le stockage local pour votre langue et thème. Avec votre accord, nous utilisons Google Analytics (sans publicité) pour améliorer le site.',
    essentialOnly: 'Essentiels uniquement',
    acceptPrefs: 'Tout accepter',
    cookieLink: 'Politique cookies',
    privacyLink: 'Confidentialité',
  },
  es: {
    regionLabel: 'Preferencias de cookies y almacenamiento local',
    title: 'Cookies esenciales y analítica opcional · Cero anuncios',
    body: 'BayanFrames usa cookies necesarias para seguridad de sesión y almacenamiento local para tu idioma y tema. Con tu permiso, usamos Google Analytics (sin anuncios) para mejorar el sitio.',
    essentialOnly: 'Solo esenciales',
    acceptPrefs: 'Aceptar todo',
    cookieLink: 'Cookies',
    privacyLink: 'Privacidad',
  },
  de: {
    regionLabel: 'Cookie- und Speicher-Einstellungen',
    title: 'Notwendige Cookies & optionale Analyse · Keine Werbung',
    body: 'BayanFrames nutzt Sicherheits-Cookies und lokalen Browserspeicher für Sprache und Design. Mit Ihrer Zustimmung verwenden wir Google Analytics (ohne Werbung) zur Verbesserung der Seite.',
    essentialOnly: 'Nur notwendige',
    acceptPrefs: 'Alle akzeptieren',
    cookieLink: 'Cookie-Richtlinie',
    privacyLink: 'Datenschutz',
  },
  tr: {
    regionLabel: 'Çerez ve yerel depolama tercihleri',
    title: 'Zorunlu Çerezler ve İsteğe Bağlı Analitik · Sıfır Reklam',
    body: 'BayanFrames giriş güvenliği çerezleri ve dil/tema için yerel depolama kullanır. İzninizle, siteyi geliştirmek için reklamsız Google Analytics kullanırız.',
    essentialOnly: 'Yalnızca Zorunlu',
    acceptPrefs: 'Tümünü Kabul Et',
    cookieLink: 'Çerez Politikası',
    privacyLink: 'Gizlilik Politikası',
  },
  id: {
    regionLabel: 'Preferensi cookie dan penyimpanan lokal',
    title: 'Cookie Esensial & Analitik Opsional · Tanpa Iklan',
    body: 'BayanFrames memakai cookie keamanan login dan penyimpanan lokal untuk tema dan bahasa. Dengan izin Anda, kami memakai Google Analytics tanpa iklan untuk meningkatkan layanan.',
    essentialOnly: 'Esensial Saja',
    acceptPrefs: 'Terima Semua',
    cookieLink: 'Kebijakan Cookie',
    privacyLink: 'Privasi',
  },
  ms: {
    regionLabel: 'Keutamaan kuki dan storan setempat',
    title: 'Kuki Penting Sahaja · Tiada Penjejakan Iklan',
    body: 'BayanFrames hanya menggunakan kuki keselamatan log masuk dan storan setempat untuk bahasa serta tema anda.',
    essentialOnly: 'Penting Sahaja',
    acceptPrefs: 'Terima Keutamaan',
    cookieLink: 'Dasar Kuki',
    privacyLink: 'Privasi',
  },
  ur: {
    regionLabel: 'کوکیز اور مقامی ذخیرے کی ترجیحات',
    title: 'صرف ضروری کوکیز · اشتہاری ٹریکنگ سے پاک',
    body: 'بیان فریمز صرف لاگ ان سیکیورٹی کوکیز اور زبان و تھیم کی مقامی محفوظ کاری استعمال کرتا ہے۔ کوئی اشتہاری ٹریکر نہیں ہے۔',
    essentialOnly: 'صرف ضروری',
    acceptPrefs: 'ترجیحات محفوظ کریں',
    cookieLink: 'کوکی پالیسی',
    privacyLink: 'رازداری',
  },
  fa: {
    regionLabel: 'تنظیمات کوکی و حافظه محلی',
    title: 'فقط کوکی‌های ضروری · بدون ردیابی تبلیغاتی',
    body: 'بیان‌فریمز فقط از کوکی‌های امنیتی ورود و حافظه محلی برای زبان و پوسته استفاده می‌کند. هیچ ردیاب تبلیغاتی وجود ندارد.',
    essentialOnly: 'فقط ضروری',
    acceptPrefs: 'ذخیره تنظیمات',
    cookieLink: 'سیاست کوکی‌ها',
    privacyLink: 'حریم خصوصی',
  },
  bn: {
    regionLabel: 'কুকি এবং স্থানীয় স্টোরেজ পছন্দসমূহ',
    title: 'শুধুমাত্র প্রয়োজনীয় কুকি · কোনো বিজ্ঞাপন ট্র্যাকিং নেই',
    body: 'বায়ানফ্রেমস শুধু লগইন নিরাপত্তা কুকি ও ভাষা/থিম সংরক্ষণের জন্য স্থানীয় স্টোরেজ ব্যবহার করে। কোনো বিজ্ঞাপন ট্র্যাকার নেই।',
    essentialOnly: 'শুধু প্রয়োজনীয়',
    acceptPrefs: 'পছন্দ সংরক্ষণ করুন',
    cookieLink: 'কুকি নীতি',
    privacyLink: 'গোপনীয়তা',
  },
  hi: {
    regionLabel: 'कुकी और स्थानीय स्टोरेज प्राथमिकताएँ',
    title: 'केवल आवश्यक कुकीज़ · कोई विज्ञापन ट्रैकिंग नहीं',
    body: 'बयानफ्रेम्स केवल लॉगिन सुरक्षा कुकीज़ और भाषा व थीम के लिए स्थानीय स्टोरेज उपयोग करता है। कोई विज्ञापन ट्रैकर नहीं है।',
    essentialOnly: 'केवल आवश्यक',
    acceptPrefs: 'प्राथमिकताएँ सहेजें',
    cookieLink: 'कुकी नीति',
    privacyLink: 'गोपनीयता',
  },
  ru: {
    regionLabel: 'Настройки cookie и локального хранилища',
    title: 'Только необходимые cookie · Без рекламы и слежки',
    body: 'BayanFrames использует только cookie безопасности входа и локальное хранение языка и темы. Без рекламных трекеров.',
    essentialOnly: 'Только необходимые',
    acceptPrefs: 'Принять настройки',
    cookieLink: 'Политика cookie',
    privacyLink: 'Конфиденциальность',
  },
  bs: {
    regionLabel: 'Postavke kolačića i lokalne pohrane',
    title: 'Samo neophodni kolačići · Bez reklamnog praćenja',
    body: 'BayanFrames koristi samo sigurnosne kolačiće za prijavu i lokalnu pohranu jezika i teme.',
    essentialOnly: 'Samo neophodni',
    acceptPrefs: 'Sačuvaj postavke',
    cookieLink: 'Kolačići',
    privacyLink: 'Privatnost',
  },
  sq: {
    regionLabel: 'Preferencat e cookies dhe ruajtjes lokale',
    title: 'Vetëm cookies të domosdoshme · Zero gjurmim',
    body: 'BayanFrames përdor vetëm cookies sigurie dhe ruajtje lokale për gjuhën dhe temën tuaj.',
    essentialOnly: 'Vetëm baziket',
    acceptPrefs: 'Ruaj preferencat',
    cookieLink: 'Cookies',
    privacyLink: 'Privatësia',
  },
  az: {
    regionLabel: 'Kuki və yerli yaddaş seçimləri',
    title: 'Yalnız zəruri kukilər · Reklam izləməsi yoxdur',
    body: 'BayanFrames yalnız giriş təhlükəsizliyi kukilərindən və dil/mövzu üçün yerli yaddaşdan istifadə edir.',
    essentialOnly: 'Yalnız zəruri',
    acceptPrefs: 'Seçimləri saxla',
    cookieLink: 'Kuki siyasəti',
    privacyLink: 'Məxfilik',
  },
  uz: {
    regionLabel: 'Kuki va mahalliy xotira sozlamalari',
    title: 'Faqat zarur kukilar · Reklama kuzatuvisiz',
    body: 'BayanFrames faqat xavfsiz kirish kukilari hamda til va mavzu uchun mahalliy xotiradan foydalanadi.',
    essentialOnly: 'Faqat zarur',
    acceptPrefs: 'Saqlash',
    cookieLink: 'Kuki siyasati',
    privacyLink: 'Maxfiylik',
  },
  kk: {
    regionLabel: 'Cookie және жергілікті жад баптаулары',
    title: 'Тек қажетті cookie · Жарнамалық бақылаусыз',
    body: 'BayanFrames тек кіру қауіпсіздігі cookie файлдарын және тіл мен тақырыпты сақтауды қолданады.',
    essentialOnly: 'Тек қажетті',
    acceptPrefs: 'Баптауды сақтау',
    cookieLink: 'Cookie саясаты',
    privacyLink: 'Құпиялылық',
  },
  tg: {
    regionLabel: 'Танзимоти куки ва захираи маҳаллӣ',
    title: 'Танҳо кукиҳои зарурӣ · Бе пайгирии таблиғотӣ',
    body: 'BayanFrames танҳо кукиҳои амниятӣ ва захираи маҳаллиро барои забону намо истифода мебарад.',
    essentialOnly: 'Танҳо зарурӣ',
    acceptPrefs: 'Захираи танзимот',
    cookieLink: 'Сиёсати куки',
    privacyLink: 'Махфият',
  },
  ps: {
    regionLabel: 'د کوکیز او محلي زیرمې غوره توبونه',
    title: 'یوازې اړین کوکیز · بې اعلانونو تعقیبه',
    body: 'بیان فریمز یوازې د امنیت کوکیز او د ژبې او رنګ لپاره محلي زیرمه کاروي.',
    essentialOnly: 'یوازې اړین',
    acceptPrefs: 'غوره توبونه ساتل',
    cookieLink: 'د کوکیز تګلاره',
    privacyLink: 'محرمیت',
  },
  ku: {
    regionLabel: 'هەڵبژاردەکانی کووکیز و هەڵگرتنی ناوخۆیی',
    title: 'تەنها کووکیزی پێویست · بێ شوێنکەوتنی ڕیکلام',
    body: 'بەیان فرەیمز تەنها کووکیزی ئاسایش و هەڵگرتنی ناوخۆیی بۆ زمان و ڕووکار بەکاردەهێنێت.',
    essentialOnly: 'تەنها پێویست',
    acceptPrefs: 'پاشەکەوتکردن',
    cookieLink: 'سیاسەتی کووکیز',
    privacyLink: 'تایبەتمەندی',
  },
  sw: {
    regionLabel: 'Mapendeleo ya vidakuzi na hifadhi ya ndani',
    title: 'Vidakuzi Muhimu Pekee · Hakuna Ufuatiliaji',
    body: 'BayanFrames hutumia vidakuzi vya usalama pekee na hifadhi ya ndani kwa lugha na mandhari yako.',
    essentialOnly: 'Muhimu Pekee',
    acceptPrefs: 'Kubali Mapendeleo',
    cookieLink: 'Sera ya Vidakuzi',
    privacyLink: 'Faragha',
  },
  so: {
    regionLabel: 'Dookhyada cookies-ka iyo kaydinta maxalliga ah',
    title: 'Cookies Lagama Maarmaan ah oo Keliya · Raad-raac La’aan',
    body: 'BayanFrames waxay adeegsataa oo keliya cookies amniga ah iyo kaydinta maxalliga ah ee luqadda iyo muuqaalka.',
    essentialOnly: 'Aasaaska Keliya',
    acceptPrefs: 'Kaydi Dookhyada',
    cookieLink: 'Siyaasadda Cookie',
    privacyLink: 'Asturnaanta',
  },
  ha: {
    regionLabel: 'Zaɓuɓɓukan kukis da ajiyar burauza',
    title: 'Kukis masu Muhimmanci Kawai · Babu Bibiyar Talla',
    body: 'BayanFrames na amfani da kukis na tsaro ne kawai da ajiyar burauza don harshe da launi.',
    essentialOnly: 'Masu Muhimmanci Kawai',
    acceptPrefs: 'Ajiye Zaɓuɓɓuka',
    cookieLink: 'Manufar Kukis',
    privacyLink: 'Sirri',
  },
  it: {
    regionLabel: 'Preferenze cookie e archiviazione locale',
    title: 'Solo cookie essenziali · Zero tracciamento',
    body: 'BayanFrames utilizza solo cookie tecnici di sicurezza e archiviazione locale per lingua e tema. Nessun tracker pubblicitario.',
    essentialOnly: 'Solo essenziali',
    acceptPrefs: 'Salva preferenze',
    cookieLink: 'Cookie Policy',
    privacyLink: 'Privacy',
  },
  pt: {
    regionLabel: 'Preferências de cookies e armazenamento local',
    title: 'Apenas cookies essenciais · Zero rastreamento',
    body: 'O BayanFrames usa apenas cookies essenciais de segurança e armazenamento local para idioma e tema. Sem rastreadores.',
    essentialOnly: 'Apenas essenciais',
    acceptPrefs: 'Salvar preferências',
    cookieLink: 'Cookies',
    privacyLink: 'Privacidade',
  },
  nl: {
    regionLabel: 'Cookie- en lokale opslagvoorkeuren',
    title: 'Alleen strikt noodzakelijke cookies · Geen tracking',
    body: 'BayanFrames gebruikt alleen noodzakelijke beveiligingscookies en lokale opslag voor taal en thema.',
    essentialOnly: 'Alleen noodzakelijk',
    acceptPrefs: 'Voorkeuren opslaan',
    cookieLink: 'Cookiebeleid',
    privacyLink: 'Privacy',
  },
  pl: {
    regionLabel: 'Preferencje plików cookie i pamięci lokalnej',
    title: 'Tylko niezbędne pliki cookie · Zero śledzenia',
    body: 'BayanFrames używa wyłącznie niezbędnych plików cookie bezpieczeństwa oraz lokalnego zapisu języka i motywu.',
    essentialOnly: 'Tylko niezbędne',
    acceptPrefs: 'Zapisz preferencje',
    cookieLink: 'Polityka cookies',
    privacyLink: 'Prywatność',
  },
  sv: {
    regionLabel: 'Inställningar för cookies och lokal lagring',
    title: 'Endast nödvändiga cookies · Ingen spårning',
    body: 'BayanFrames använder endast nödvändiga säkerhetscookies och lokal lagring för språk och tema.',
    essentialOnly: 'Endast nödvändiga',
    acceptPrefs: 'Spara val',
    cookieLink: 'Cookiepolicy',
    privacyLink: 'Integritet',
  },
  ro: {
    regionLabel: 'Preferințe cookie și stocare locală',
    title: 'Doar cookie-uri esențiale · Fără urmărire',
    body: 'BayanFrames folosește exclusiv cookie-uri de securitate și stocare locală pentru limbă și temă.',
    essentialOnly: 'Doar esențiale',
    acceptPrefs: 'Salvează preferințele',
    cookieLink: 'Cookie-uri',
    privacyLink: 'Confidențialitate',
  },
  zh: {
    regionLabel: 'Cookie 与本地存储偏好',
    title: '仅必要 Cookie · 零广告追踪',
    body: 'BayanFrames 仅使用登录安全所必需的 Cookie，以及本地存储来保存您的语言与主题偏好，绝无任何广告追踪器。',
    essentialOnly: '仅必要项',
    acceptPrefs: '保存偏好',
    cookieLink: 'Cookie 政策',
    privacyLink: '隐私政策',
  },
  ja: {
    regionLabel: 'Cookie とローカル保存の設定',
    title: '必須 Cookie のみ · 広告トラッキングゼロ',
    body: 'BayanFrames はログイン保護用の必須 Cookie と、言語・テーマ保存用のローカルストレージのみを使用します。',
    essentialOnly: '必須のみ',
    acceptPrefs: '設定を保存',
    cookieLink: 'Cookie ポリシー',
    privacyLink: 'プライバシー',
  },
  ko: {
    regionLabel: '쿠키 및 로컬 저장소 설정',
    title: '필수 쿠키만 사용 · 광고 추적 없음',
    body: 'BayanFrames는 로그인 보안용 필수 쿠키와 언어·테마 저장용 로컬 저장소만 사용합니다.',
    essentialOnly: '필수 항목만',
    acceptPrefs: '설정 저장',
    cookieLink: '쿠키 정책',
    privacyLink: '개인정보',
  },
  th: {
    regionLabel: 'การตั้งค่าคุกกี้และการจัดเก็บในเครื่อง',
    title: 'คุกกี้ที่จำเป็นเท่านั้น · ไม่มีการติดตามโฆษณา',
    body: 'BayanFrames ใช้เฉพาะคุกกี้ความปลอดภัยในการเข้าสู่ระบบและการจัดเก็บภาษาและธีมในเครื่องเท่านั้น',
    essentialOnly: 'เฉพาะที่จำเป็น',
    acceptPrefs: 'บันทึกการตั้งค่า',
    cookieLink: 'นโยบายคุกกี้',
    privacyLink: 'ความเป็นส่วนตัว',
  },
  ta: {
    regionLabel: 'குக்கீ மற்றும் உள்ளூர் சேமிப்பு விருப்பங்கள்',
    title: 'அவசியமான குக்கீகள் மட்டும் · விளம்பர கண்காணிப்பு இல்லை',
    body: 'BayanFrames உள்நுழைவு பாதுகாப்பு குக்கீகள் மற்றும் மொழி/தோற்ற சேமிப்பை மட்டுமே பயன்படுத்துகிறது.',
    essentialOnly: 'அவசியம் மட்டும்',
    acceptPrefs: 'விருப்பங்களைச் சேமி',
    cookieLink: 'குக்கீ கொள்கை',
    privacyLink: 'தனியுரிமை',
  },
  ml: {
    regionLabel: 'കുക്കി & ലോക്കൽ സ്റ്റോറേജ് മുൻഗണനകൾ',
    title: 'അത്യാവശ്യ കുക്കികൾ മാത്രം · പരസ്യ ട്രാക്കിംഗ് ഇല്ല',
    body: 'ലോഗിൻ സുരക്ഷാ കുക്കികളും ഭാഷ/തീം സംരക്ഷണത്തിനുള്ള ലോക്കൽ സ്റ്റോറേജും മാത്രമാണ് BayanFrames ഉപയോഗിക്കുന്നത്.',
    essentialOnly: 'അത്യാവശ്യം മാത്രം',
    acceptPrefs: 'മുൻഗണനകൾ സംരക്ഷിക്കുക',
    cookieLink: 'കുക്കി നയം',
    privacyLink: 'സ്വകാര്യത',
  },
  no: {
    regionLabel: 'Innstillinger for informasjonskapsler og lokal lagring',
    title: 'Kun nødvendige kapsler · Null reklamesporing',
    body: 'BayanFrames bruker bare sikkerhetskapsler for innlogging (bayan_session, bayan_csrf) og lokal lagring for tema og språk.',
    essentialOnly: 'Kun nødvendige',
    acceptPrefs: 'Lagre valg',
    cookieLink: 'Kapselregler',
    privacyLink: 'Personvern',
  },
  da: {
    regionLabel: 'Præferencer for cookies og lokal lagring',
    title: 'Kun nødvendige cookies · Ingen reklamesporing',
    body: 'BayanFrames bruger kun sikkerhedscookies til login (bayan_session, bayan_csrf) og lokal lagring til tema og sprog.',
    essentialOnly: 'Kun nødvendige',
    acceptPrefs: 'Gem valg',
    cookieLink: 'Cookiepolitik',
    privacyLink: 'Privatliv',
  },
  fi: {
    regionLabel: 'Eväste- ja paikallisen tallennuksen asetukset',
    title: 'Vain välttämättömät evästeet · Ei mainosseurantaa',
    body: 'BayanFrames käyttää vain kirjautumisen tietoturvaevästeitä sekä paikallista tallennusta teemalle ja kielelle.',
    essentialOnly: 'Vain välttämättömät',
    acceptPrefs: 'Tallenna valinnat',
    cookieLink: 'Evästekäytäntö',
    privacyLink: 'Tietosuoja',
  },
  cs: {
    regionLabel: 'Předvolby cookies a místního úložiště',
    title: 'Pouze nezbytné cookies · Žádné reklamní sledování',
    body: 'BayanFrames používá pouze bezpečnostní cookies pro přihlášení a místní úložiště pro váš motiv a jazyk.',
    essentialOnly: 'Pouze nezbytné',
    acceptPrefs: 'Uložit volby',
    cookieLink: 'Zásady cookies',
    privacyLink: 'Soukromí',
  },
  uk: {
    regionLabel: 'Налаштування cookie та локального сховища',
    title: 'Лише необхідні cookie · Без рекламного стеження',
    body: 'BayanFrames використовує лише захисні cookie для входу та локальне сховище для теми й мови.',
    essentialOnly: 'Лише необхідні',
    acceptPrefs: 'Зберегти вибір',
    cookieLink: 'Політика cookie',
    privacyLink: 'Конфіденційність',
  },
  bg: {
    regionLabel: 'Предпочитания за бисквитки и локално съхранение',
    title: 'Само необходими бисквитки · Без рекламно проследяване',
    body: 'BayanFrames използва единствено бисквитки за сигурност при вход и локално съхранение за тема и език.',
    essentialOnly: 'Само необходими',
    acceptPrefs: 'Запази избора',
    cookieLink: 'Политика за бисквитки',
    privacyLink: 'Поверителност',
  },
  hr: {
    regionLabel: 'Postavke kolačića i lokalne pohrane',
    title: 'Samo nužni kolačići · Bez reklamnog praćenja',
    body: 'BayanFrames koristi isključivo sigurnosne kolačiće za prijavu te lokalnu pohranu za temu i jezik.',
    essentialOnly: 'Samo nužni',
    acceptPrefs: 'Spremi odabir',
    cookieLink: 'Politika kolačića',
    privacyLink: 'Privatnost',
  },
  sr: {
    regionLabel: 'Подешавања колачића и локалног складишта',
    title: 'Само неопходни колачићи · Без рекламног праћења',
    body: 'BayanFrames користи искључиво безбедносне колачиће за пријаву и локално складиште за тему и језик.',
    essentialOnly: 'Само неопходни',
    acceptPrefs: 'Сачувај избор',
    cookieLink: 'Политика колачића',
    privacyLink: 'Приватност',
  },
  el: {
    regionLabel: 'Προτιμήσεις cookies & τοπικής αποθήκευσης',
    title: 'Μόνο απαραίτητα cookies · Μηδενική διαφημιστική παρακολούθηση',
    body: 'Το BayanFrames χρησιμοποιεί μόνο cookies ασφαλείας σύνδεσης και τοπική αποθήκευση για το θέμα και τη γλώσσα.',
    essentialOnly: 'Μόνο απαραίτητα',
    acceptPrefs: 'Αποθήκευση επιλογών',
    cookieLink: 'Πολιτική Cookies',
    privacyLink: 'Απόρρητο',
  },
  hu: {
    regionLabel: 'Süti és helyi tárhely beállítások',
    title: 'Csak szükséges sütik · Reklámkövetés nélkül',
    body: 'A BayanFrames kizárólag biztonsági munkamenet-sütiket és a témához/nyelvhez tartozó helyi tárhelyet használ.',
    essentialOnly: 'Csak szükségesek',
    acceptPrefs: 'Beállítások mentése',
    cookieLink: 'Süti-tájékoztató',
    privacyLink: 'Adatvédelem',
  },
  sd: {
    regionLabel: 'ڪوڪيز ۽ مقامي اسٽوريج جون ترجيحات',
    title: 'رڳو ضروري ڪوڪيز · اشتهاري ٽريڪنگ کان پاڪ',
    body: 'BayanFrames صرف لاگ ان سيڪيورٽي ڪوڪيز ۽ ٻولي/موضوع لاءِ مقامي برائوزر اسٽوريج استعمال ڪري ٿو.',
    essentialOnly: 'رڳو ضروري',
    acceptPrefs: 'ترجيحات محفوظ ڪريو',
    cookieLink: 'ڪوڪيز پاليسي',
    privacyLink: 'رازداري',
  },
  dv: {
    regionLabel: 'ކުކީޒް އަދި ލޯކަލް ސްޓޯރޭޖް އިޚްތިޔާރުތައް',
    title: 'ކޮންމެހެން ބޭނުންވާ ކުކީޒް އެކަނި · އިޝްތިހާރު ޓްރެކިންގ ނެތް',
    body: 'BayanFrames ބޭނުންކުރަނީ ލޮގިން ރައްކާތެރިކަމުގެ ކުކީޒް އަދި ބަހާއި ތީމް ރައްކާކުރާ ލޯކަލް ސްޓޯރޭޖެވެ.',
    essentialOnly: 'ކޮންމެހެން ބޭނުންވާ',
    acceptPrefs: 'އިޚްތިޔާރު ރައްކާކުރޭ',
    cookieLink: 'ކުކީޒް ސިޔާސަތު',
    privacyLink: 'ޕްރައިވެސީ',
  },
  am: {
    regionLabel: 'የኩኪ እና የአካባቢ ማከማቻ ምርጫዎች',
    title: 'አስፈላጊ ኩኪዎች ብቻ · የማስታወቂያ ክትትል የለም',
    body: 'BayanFrames ለመግቢያ ደህንነት ኩኪዎችን እና ለገጽታና ቋንቋ የአካባቢ ማከማቻን ብቻ ይጠቀማል።',
    essentialOnly: 'አስፈላጊ ብቻ',
    acceptPrefs: 'ምርጫዎችን አስቀምጥ',
    cookieLink: 'የኩኪ ፖሊሲ',
    privacyLink: 'ግላዊነት',
  },
  om: {
    regionLabel: 'Filannoo kuukiisii fi kuusaa naannoo',
    title: 'Kuukiisii barbaachisaa qofa · Hordoffiin beeksisaa hin jiru',
    body: 'BayanFrames kuukiisii nageenyaa seensaa fi kuusaa naannoo bifaafi afaan qofaaf fayyadama.',
    essentialOnly: 'Barbaachisaa Qofa',
    acceptPrefs: 'Filannoo Olkaa’i',
    cookieLink: 'Imaammata Kuukiisii',
    privacyLink: 'Iccitii',
  },
  yo: {
    regionLabel: 'Àwọn àṣàyàn kúkìsì àti ibi ìpamọ́',
    title: 'Kúkìsì Pàtàkì Nìkan · Kò Sí Títọpa Ìpolówó',
    body: 'BayanFrames nlo kúkìsì ààbò ìwọlé àti ibi ìpamọ́ fún àwọ̀ àti èdè rẹ nìkan.',
    essentialOnly: 'Pàtàkì Nìkan',
    acceptPrefs: 'Fipamọ́ Àṣàyàn',
    cookieLink: 'Ìlànà Kúkìsì',
    privacyLink: 'Àṣírí',
  },
  ig: {
    regionLabel: 'Nhọrọ kuki na nchekwa mpaghara',
    title: 'Naanị Kuki Dị Mkpa · Enweghị Nsochi Mgbasa Ozi',
    body: 'BayanFrames na-eji naanị kuki nchekwa nbanye na nchekwa mpaghara maka isiokwu na asụsụ gị.',
    essentialOnly: 'Naanị Dị Mkpa',
    acceptPrefs: 'Chekwaa Nhọrọ',
    cookieLink: 'Iwu Kuki',
    privacyLink: 'Nzuzo',
  },
  ff: {
    regionLabel: 'Cuɓe kuukiiji e resndo nokku',
    title: 'Kuukiiji Hitaandeeru Tan · Alaa Rewto Yeeyirde',
    body: 'BayanFrames huutortoo tan ko kuukiiji kisal naatgol e resndo nokku ngam noone e ɗemngal.',
    essentialOnly: 'Hitaandeeru Tan',
    acceptPrefs: 'Danndu Cuɓe',
    cookieLink: 'Politik Kuukiiji',
    privacyLink: 'Suturo',
  },
  wo: {
    regionLabel: 'Tànneefu kukiis ak dencu barab',
    title: 'Kukiis yu Am Solo Rekk · Amul Topp-yeey',
    body: 'BayanFrames kukiisi kaaraange dugg ak dencu barab ngir melo ak làkk rekk lay jëfandikoo.',
    essentialOnly: 'Yu Am Solo Rekk',
    acceptPrefs: 'Denc Tànneef yi',
    cookieLink: 'Sàrtu Kukiis',
    privacyLink: 'Sutura',
  },
  ug: {
    regionLabel: 'Cookie ۋە يەرلىك ساقلاش تاللاشلىرى',
    title: 'پەقەت زۆرۈر cookie لار · ئېلان ئىز قوغلاش يوق',
    body: 'BayanFrames پەقەت كىرىش بىخەتەرلىك cookie لىرى ۋە تېما/تىل ئۈچۈن يەرلىك ساقلاشنى ئىشلىتىدۇ.',
    essentialOnly: 'پەقەت زۆرۈر',
    acceptPrefs: 'تاللاشنى ساقلاش',
    cookieLink: 'Cookie سىياسىتى',
    privacyLink: 'مەخپىيەتلىك',
  },
  pa: {
    regionLabel: 'ਕੁਕੀ ਅਤੇ ਲੋਕਲ ਸਟੋਰੇਜ ਪਸੰਦਾਂ',
    title: 'ਸਿਰਫ਼ ਜ਼ਰੂਰੀ ਕੁਕੀਜ਼ · ਕੋਈ ਵਿਗਿਆਪਨ ਟਰੈਕਿੰਗ ਨਹੀਂ',
    body: 'BayanFrames ਸਿਰਫ਼ ਲਾਗ-ਇਨ ਸੁਰੱਖਿਆ ਕੁਕੀਜ਼ ਅਤੇ ਥੀਮ ਤੇ ਭਾਸ਼ਾ ਲਈ ਲੋਕਲ ਸਟੋਰੇਜ ਵਰਤਦਾ ਹੈ।',
    essentialOnly: 'ਸਿਰਫ਼ ਜ਼ਰੂਰੀ',
    acceptPrefs: 'ਪਸੰਦਾਂ ਸੰਭਾਲੋ',
    cookieLink: 'ਕੁਕੀ ਨੀਤੀ',
    privacyLink: 'ਪਰਦੇਦਾਰੀ',
  },
  si: {
    regionLabel: 'කුකී සහ ප්‍රාදේශීය ගබඩා මනාප',
    title: 'අත්‍යවශ්‍ය කුකීස් පමණි · දැන්වීම් ලුහුබැඳීමක් නැත',
    body: 'BayanFrames භාවිතා කරන්නේ පිවිසුම් ආරක්ෂක කුකීස් සහ තේමාව/භාෂාව සඳහා ප්‍රාදේශීය ගබඩාව පමණි.',
    essentialOnly: 'අත්‍යවශ්‍ය පමණි',
    acceptPrefs: 'මනාප සුරකින්න',
    cookieLink: 'කුකී ප්‍රතිපත්තිය',
    privacyLink: 'පෞද්ගලිකත්වය',
  },
  my: {
    regionLabel: 'ကွတ်ကီးနှင့် စက်တွင်းသိမ်းဆည်းမှု ရွေးချယ်ချက်များ',
    title: 'မရှိမဖြစ် ကွတ်ကီးများသာ · ကြော်ငြာခြေရာခံမှု မရှိပါ',
    body: 'BayanFrames သည် ဝင်ရောက်မှုလုံခြုံရေး ကွတ်ကီးများနှင့် ဘာသာစကား/အပြင်အဆင်အတွက် စက်တွင်းသိမ်းဆည်းမှုကိုသာ အသုံးပြုပါသည်။',
    essentialOnly: 'မရှိမဖြစ်သာ',
    acceptPrefs: 'ရွေးချယ်မှု သိမ်းရန်',
    cookieLink: 'ကွတ်ကီး မူဝါဒ',
    privacyLink: 'ကိုယ်ရေးလုံခြုံမှု',
  },
  vi: {
    regionLabel: 'Tùy chọn Cookie & bộ nhớ cục bộ',
    title: 'Chỉ Cookie thiết yếu · Không theo dõi quảng cáo',
    body: 'BayanFrames chỉ dùng cookie bảo mật đăng nhập và bộ nhớ trình duyệt cho giao diện cùng ngôn ngữ của bạn.',
    essentialOnly: 'Chỉ thiết yếu',
    acceptPrefs: 'Lưu tùy chọn',
    cookieLink: 'Chính sách Cookie',
    privacyLink: 'Quyền riêng tư',
  },
  tl: {
    regionLabel: 'Mga kagustuhan sa cookie at local storage',
    title: 'Mahahalagang Cookie Lamang · Walang Ad Tracking',
    body: 'Gumagamit lamang ang BayanFrames ng security cookies para sa pag-sign in at local storage para sa iyong tema at wika.',
    essentialOnly: 'Mahahalaga Lamang',
    acceptPrefs: 'I-save ang Kagustuhan',
    cookieLink: 'Patakaran sa Cookie',
    privacyLink: 'Privacy',
  },
};

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  visible,
  language,
  onChoose,
  onOpenCookiePolicy,
  onOpenPrivacyPolicy,
}) => {
  if (!visible) return null;

  const c = BANNER_COPY[language] || BANNER_COPY.en;
  const isRtl = isRtlLanguage(language);

  return (
    <aside
      dir={isRtl ? 'rtl' : 'ltr'}
      role="region"
      aria-label={c.regionLabel}
      className="fixed bottom-4 inset-x-4 sm:inset-x-6 z-40 max-w-4xl mx-auto rounded-2xl border border-slate-200 dark:border-white/15 bg-white/95 dark:bg-[#14171F]/95 backdrop-blur-md shadow-2xl p-4 sm:p-5"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#C9963B]/15 text-[#8C6114] dark:text-[#D4A853] flex items-center justify-center shrink-0 mt-0.5">
            <Cookie className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{c.title}</span>
            </p>
            <p className="text-slate-600 dark:text-zinc-300 leading-relaxed">
              {c.body}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-0.5">
              <button
                type="button"
                onClick={onOpenCookiePolicy}
                className="font-semibold text-[#8C6114] dark:text-[#D4A853] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] rounded"
              >
                {c.cookieLink}
              </button>
              <button
                type="button"
                onClick={onOpenPrivacyPolicy}
                className="font-semibold text-[#8C6114] dark:text-[#D4A853] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] rounded"
              >
                {c.privacyLink}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onChoose('essential')}
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-white/20 text-xs font-semibold text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] whitespace-nowrap"
          >
            {c.essentialOnly}
          </button>
          <button
            type="button"
            onClick={() => onChoose('all')}
            className="px-4 py-2 rounded-lg bg-[#C9963B] dark:bg-[#D4A853] text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] whitespace-nowrap"
          >
            {c.acceptPrefs}
          </button>
        </div>
      </div>
    </aside>
  );
};
