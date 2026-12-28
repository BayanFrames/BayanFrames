import React, { useCallback, useEffect, useRef } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Mail,
  Moon,
  Share2,
  Sun,
} from 'lucide-react';
import { AppSection } from '../../types';
import { AppLanguage, AppTheme, Translations, isRtlLanguage } from '../data/i18n';
import { HomeCopy } from '../data/homeI18n';
import { SUGGESTIONS_EMAIL } from '../services/authClient';
import { BrandLogo, renderGoldBayanWordmark } from './BrandLogo';
import { LanguagePicker } from './LanguagePicker';

interface FooterMicroCopy {
  navHeading: string;
  contactHeading: string;
  connectHeading: string;
  backToTop: string;
  allRights: string;
  openStudio: string;
}

const FOOTER_MICRO_EN: FooterMicroCopy = {
  navHeading: 'Explore',
  contactHeading: 'Contact',
  connectHeading: 'Connect',
  backToTop: 'Back to top',
  allRights: 'All rights reserved.',
  openStudio: 'Open Studio',
};

const FOOTER_MICRO_MAP: Partial<Record<AppLanguage, Partial<FooterMicroCopy>>> = {
  en: FOOTER_MICRO_EN,
  ar: {
    navHeading: 'تصفّح',
    contactHeading: 'تواصل معنا',
    connectHeading: 'شارك وابدأ',
    backToTop: 'العودة للأعلى',
    allRights: 'جميع الحقوق محفوظة.',
    openStudio: 'فتح الاستوديو',
  },
  fr: {
    navHeading: 'Explorer',
    contactHeading: 'Contact',
    connectHeading: 'Partager',
    backToTop: 'Haut de page',
    allRights: 'Tous droits réservés.',
    openStudio: 'Ouvrir le studio',
  },
  es: {
    navHeading: 'Explorar',
    contactHeading: 'Contacto',
    connectHeading: 'Conectar',
    backToTop: 'Volver arriba',
    allRights: 'Todos los derechos reservados.',
    openStudio: 'Abrir estudio',
  },
  de: {
    navHeading: 'Entdecken',
    contactHeading: 'Kontakt',
    connectHeading: 'Verbinden',
    backToTop: 'Nach oben',
    allRights: 'Alle Rechte vorbehalten.',
    openStudio: 'Studio öffnen',
  },
  tr: {
    navHeading: 'Keşfet',
    contactHeading: 'İletişim',
    connectHeading: 'Bağlan',
    backToTop: 'Yukarı çık',
    allRights: 'Tüm hakları saklıdır.',
    openStudio: 'Stüdyoyu Aç',
  },
  id: {
    navHeading: 'Jelajahi',
    contactHeading: 'Kontak',
    connectHeading: 'Hubungkan',
    backToTop: 'Kembali ke atas',
    allRights: 'Hak cipta dilindungi.',
    openStudio: 'Buka Studio',
  },
  ms: {
    navHeading: 'Terokai',
    contactHeading: 'Hubungi',
    connectHeading: 'Sambung',
    backToTop: 'Kembali ke atas',
    allRights: 'Hak cipta terpelihara.',
    openStudio: 'Buka Studio',
  },
  ur: {
    navHeading: 'تلاش کریں',
    contactHeading: 'رابطہ',
    connectHeading: 'شیئر کریں',
    backToTop: 'اوپر جائیں',
    allRights: 'جملہ حقوق محفوظ ہیں۔',
    openStudio: 'اسٹوڈیو کھولیں',
  },
  fa: {
    navHeading: 'کاوش',
    contactHeading: 'تماس',
    connectHeading: 'اشتراک',
    backToTop: 'بازگشت به بالا',
    allRights: 'تمامی حقوق محفوظ است.',
    openStudio: 'باز کردن استودیو',
  },
  ru: {
    navHeading: 'Навигация',
    contactHeading: 'Контакты',
    connectHeading: 'Связь',
    backToTop: 'Наверх',
    allRights: 'Все права защищены.',
    openStudio: 'Открыть студию',
  },
  uk: {
    navHeading: 'Навігація',
    contactHeading: 'Контакти',
    connectHeading: 'Зв’язок',
    backToTop: 'Догори',
    allRights: 'Усі права захищено.',
    openStudio: 'Відкрити студію',
  },
  bn: {
    navHeading: 'অন্বেষণ',
    contactHeading: 'যোগাযোগ',
    connectHeading: 'শেয়ার',
    backToTop: 'উপরে যান',
    allRights: 'সর্বস্বত্ব সংরক্ষিত।',
    openStudio: 'স্টুডিও খুলুন',
  },
  hi: {
    navHeading: 'एक्सप्लोर',
    contactHeading: 'संपर्क',
    connectHeading: 'जुड़ें',
    backToTop: 'ऊपर जाएँ',
    allRights: 'सर्वाधिकार सुरक्षित।',
    openStudio: 'स्टूडियो खोलें',
  },
  it: {
    navHeading: 'Esplora',
    contactHeading: 'Contatti',
    connectHeading: 'Condividi',
    backToTop: 'Torna su',
    allRights: 'Tutti i diritti riservati.',
    openStudio: 'Apri studio',
  },
  pt: {
    navHeading: 'Explorar',
    contactHeading: 'Contato',
    connectHeading: 'Conectar',
    backToTop: 'Voltar ao topo',
    allRights: 'Todos os direitos reservados.',
    openStudio: 'Abrir estúdio',
  },
  nl: {
    navHeading: 'Ontdekken',
    contactHeading: 'Contact',
    connectHeading: 'Delen',
    backToTop: 'Naar boven',
    allRights: 'Alle rechten voorbehouden.',
    openStudio: 'Open studio',
  },
  zh: {
    navHeading: '探索',
    contactHeading: '联系',
    connectHeading: '分享',
    backToTop: '返回顶部',
    allRights: '版权所有。',
    openStudio: '打开工作室',
  },
  ja: {
    navHeading: 'ナビ',
    contactHeading: '連絡先',
    connectHeading: 'シェア',
    backToTop: 'トップへ',
    allRights: 'All rights reserved.',
    openStudio: 'スタジオを開く',
  },
  ko: {
    navHeading: '둘러보기',
    contactHeading: '연락처',
    connectHeading: '공유',
    backToTop: '맨 위로',
    allRights: '모든 권리 보유.',
    openStudio: '스튜디오 열기',
  },
};

function getFooterMicroCopy(lang: AppLanguage): FooterMicroCopy {
  return { ...FOOTER_MICRO_EN, ...(FOOTER_MICRO_MAP[lang] || {}) };
}

interface BayanFooterProps {
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  copiedShareLink: boolean;
  onShareWorldwide: () => void;
  onEnterStudio: (section?: AppSection) => void;
  onOpenLegal?: (tab: 'privacy' | 'terms' | 'cookies' | 'refund') => void;
  onOpenCookiePrefs?: () => void;
  t: Translations;
  c: HomeCopy;
}

export const BayanFooter: React.FC<BayanFooterProps> = ({
  language,
  onChangeLanguage,
  theme,
  onChangeTheme,
  copiedShareLink,
  onShareWorldwide,
  onEnterStudio,
  onOpenLegal,
  onOpenCookiePrefs,
  t,
  c,
}) => {
  const footerRef = useRef<HTMLElement | null>(null);
  const wordmarkWrapRef = useRef<HTMLDivElement | null>(null);
  const wordmarkTextRef = useRef<HTMLSpanElement | null>(null);
  const targetPosRef = useRef({ x: 52, y: 86 });
  const currentPosRef = useRef({ x: 52, y: 86 });
  const rafRef = useRef<number | null>(null);
  const isPointerActiveRef = useRef(false);

  const isRtl = isRtlLanguage(language);
  const micro = getFooterMicroCopy(language);
  const currentYear = new Date().getFullYear();

  const applyGradientVars = useCallback((x: number, y: number) => {
    const el = footerRef.current;
    if (!el) return;
    el.style.setProperty('--fx', `${x.toFixed(2)}%`);
    el.style.setProperty('--fy', `${y.toFixed(2)}%`);
    el.style.setProperty('--fx2', `${(100 - x * 0.65).toFixed(2)}%`);
    el.style.setProperty('--fy2', `${Math.min(98, Math.max(58, y + 6)).toFixed(2)}%`);
  }, []);

  const ensureAnimationLoop = useCallback(() => {
    if (rafRef.current !== null) return;
    const step = () => {
      const target = targetPosRef.current;
      const cur = currentPosRef.current;
      const dx = target.x - cur.x;
      const dy = target.y - cur.y;

      // Smooth damped interpolation so the gold spotlight glides organically with the cursor
      cur.x += dx * 0.085;
      cur.y += dy * 0.085;
      applyGradientVars(cur.x, cur.y);

      if (Math.abs(dx) > 0.08 || Math.abs(dy) > 0.08 || isPointerActiveRef.current) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };
    rafRef.current = window.requestAnimationFrame(step);
  }, [applyGradientVars]);

  useEffect(() => {
    applyGradientVars(52, 86);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [applyGradientVars]);

  useEffect(() => {
    const wrap = wordmarkWrapRef.current;
    const textEl = wordmarkTextRef.current;
    if (!wrap || !textEl) return;

    const fitWordmark = () => {
      const style = window.getComputedStyle(wrap);
      const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const available = wrap.clientWidth - padX;
      if (available <= 0) return;

      const probeSize = 100;
      textEl.style.fontSize = `${probeSize}px`;
      const measuredWidth = textEl.getBoundingClientRect().width;
      if (measuredWidth <= 0) return;

      const targetWidth = available * 0.985;
      const idealSize = (probeSize * targetWidth) / measuredWidth;
      const clampedSize = Math.max(28, Math.min(280, idealSize));
      textEl.style.fontSize = `${clampedSize.toFixed(1)}px`;
    };

    fitWordmark();
    const ro = new ResizeObserver(fitWordmark);
    ro.observe(wrap);
    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) fitWordmark();
      });
    }
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [t.brandName, language]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = footerRef.current;
    if (!el || e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(12, ((e.clientY - rect.top) / rect.height) * 100));
    isPointerActiveRef.current = true;
    targetPosRef.current = { x, y };
    ensureAnimationLoop();
  };

  const handlePointerLeave = () => {
    isPointerActiveRef.current = false;
    targetPosRef.current = { x: 52, y: 86 };
    ensureAnimationLoop();
  };

  const scrollToTop = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navLinks = [
    { href: '#capabilities', label: c.navCapabilities },
    { href: '#templates', label: c.navTemplates },
    { href: '#library', label: c.navLibrary },
    { href: '#security', label: c.navSecurity },
  ];

  // Proper vertical room so descenders ("y", "g", Arabic tails) never clip in any language
  const isArabicWordmark = /[\u0600-\u06FF]/.test(t.brandName);
  const wordmarkStyleClass = isArabicWordmark
    ? 'leading-[1.28] font-extrabold'
    : 'leading-[1.12] tracking-[-0.04em] font-black';

  return (
    <footer
      ref={footerRef}
      dir={isRtl ? 'rtl' : 'ltr'}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        {
          '--fx': '52%',
          '--fy': '86%',
          '--fx2': '66%',
          '--fy2': '92%',
        } as React.CSSProperties
      }
      className="relative w-full overflow-x-clip overflow-y-hidden border-t border-slate-200 dark:border-[#4F72A8]/20 bg-[#F4F5F7] dark:bg-[#101829] text-slate-900 dark:text-zinc-100"
    >
      {/* Layer 1 (Light): Seamless light slate-to-champagne-gold horizon with a subtle cool blue mid-tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 dark:hidden"
        style={{
          background:
            'linear-gradient(to top, rgba(198, 146, 48, 0.72) 0%, rgba(226, 184, 98, 0.48) 20%, rgba(212, 224, 242, 0.46) 48%, rgba(235, 240, 248, 0.9) 76%, #F4F5F7 100%)',
        }}
      />
      {/* Layer 1 (Dark): Sleek dark midnight blue-to-gold ambient base wash rising softly from the bottom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden dark:block"
        style={{
          background:
            'linear-gradient(to top, rgba(168, 118, 28, 0.84) 0%, rgba(196, 146, 54, 0.48) 18%, rgba(20, 34, 62, 0.68) 44%, rgba(16, 24, 41, 0.95) 72%, #0D1321 100%)',
        }}
      />

      {/* Layer 2 (Light): Soft breathing ambient champagne glow (idle / mobile fallback) */}
      <div
        aria-hidden="true"
        className="bayan-footer-ambient pointer-events-none absolute inset-x-[-10%] bottom-[-18%] h-[68%] dark:hidden"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 88%, rgba(214, 162, 62, 0.52) 0%, rgba(235, 198, 118, 0.28) 44%, transparent 74%)',
        }}
      />
      {/* Layer 2 (Dark): Soft breathing ambient gold glow over dark midnight blue */}
      <div
        aria-hidden="true"
        className="bayan-footer-ambient pointer-events-none absolute inset-x-[-10%] bottom-[-18%] h-[68%] hidden dark:block"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 88%, rgba(235, 196, 108, 0.5) 0%, rgba(184, 130, 34, 0.23) 44%, transparent 74%)',
        }}
      />

      {/* Layer 3 (Light): Cursor-tracking radiant champagne & warm gold spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300 dark:hidden"
        style={{
          background: [
            'radial-gradient(circle 42vw at var(--fx) var(--fy), rgba(255, 239, 190, 0.82) 0%, rgba(216, 168, 72, 0.44) 30%, rgba(194, 142, 46, 0.14) 56%, transparent 76%)',
            'radial-gradient(circle 34vw at var(--fx2) var(--fy2), rgba(212, 162, 68, 0.36) 0%, rgba(186, 134, 38, 0.12) 48%, transparent 72%)',
          ].join(', '),
        }}
      />
      {/* Layer 3 (Dark): Cursor-tracking radiant gold & champagne spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300 hidden dark:block"
        style={{
          background: [
            'radial-gradient(circle 42vw at var(--fx) var(--fy), rgba(248, 224, 152, 0.54) 0%, rgba(212, 162, 68, 0.3) 30%, rgba(26, 46, 82, 0.18) 56%, transparent 76%)',
            'radial-gradient(circle 34vw at var(--fx2) var(--fy2), rgba(196, 138, 36, 0.38) 0%, rgba(18, 32, 58, 0.2) 48%, transparent 72%)',
          ].join(', '),
        }}
      />

      {/* Layer 4 (Light): Subtle top veil ensuring razor-sharp WCAG contrast on upper 3 columns */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[56%] dark:hidden"
        style={{
          background:
            'linear-gradient(to bottom, #F4F5F7 0%, rgba(235, 240, 248, 0.88) 46%, transparent 100%)',
        }}
      />
      {/* Layer 4 (Dark): Sleek midnight blue top veil ensuring razor-sharp WCAG contrast on upper 3 columns */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[56%] hidden dark:block"
        style={{
          background:
            'linear-gradient(to bottom, #0D1321 0%, rgba(16, 24, 41, 0.92) 46%, transparent 100%)',
        }}
      />

      {/* Main Content */}
      <div className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-8 pt-14 sm:pt-16 pb-6 sm:pb-8">
        {/* Top 3-Column Editorial Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 lg:gap-12 pb-12">
          {/* Column 1: Navigation */}
          <div className="space-y-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              {micro.navHeading}
            </h3>
            <ul className="space-y-2.5 text-sm font-medium text-slate-700 dark:text-zinc-200">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="inline-flex items-center gap-1.5 hover:text-[#8C6114] dark:hover:text-[#F0CF7E] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8862D] dark:focus-visible:ring-[#E5C170] rounded"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => onEnterStudio('studio')}
                  className="inline-flex items-center gap-1.5 text-[#9A6B16] hover:text-[#7A530E] dark:text-[#E5C170] dark:hover:text-[#F5DC9B] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8862D] dark:focus-visible:ring-[#E5C170] rounded"
                >
                  <span>{micro.openStudio}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </li>
            </ul>
          </div>

          {/* Column 2: Brand & Contact */}
          <div className="space-y-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              {micro.contactHeading}
            </h3>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2.5">
                <BrandLogo variant="auto" className="w-6 h-6" alt={t.brandName} />
                <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                  {renderGoldBayanWordmark(t.brandName)}
                </span>
              </div>
              <a
                href={`mailto:${SUGGESTIONS_EMAIL}`}
                className="block text-sm font-medium text-slate-700 hover:text-[#8C6114] dark:text-zinc-200 dark:hover:text-[#F0CF7E] transition-colors break-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8862D] dark:focus-visible:ring-[#E5C170] rounded"
              >
                {SUGGESTIONS_EMAIL}
              </a>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-zinc-400 max-w-xs">
                {c.footerNote}
              </p>
            </div>
          </div>

          {/* Column 3: Connect Icon Squares + Language & Theme Controls */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              {micro.connectHeading}
            </h3>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onShareWorldwide}
                aria-label={copiedShareLink ? c.shareLinkCopied : c.shareLinkBtn}
                title={copiedShareLink ? c.shareLinkCopied : c.shareLinkBtn}
                className="bayan-squash-press w-10 h-10 rounded-lg border border-slate-900/15 bg-white/75 hover:border-[#B8862D]/60 hover:bg-[#C9963B]/15 text-slate-800 hover:text-[#8C6114] dark:border-white/15 dark:bg-white/[0.04] dark:hover:border-[#E5C170]/70 dark:hover:bg-[#D4A853]/15 dark:text-zinc-100 dark:hover:text-[#F5DC9B] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8862D] dark:focus-visible:ring-[#E5C170]"
              >
                {copiedShareLink ? (
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <a
                href={`mailto:${SUGGESTIONS_EMAIL}`}
                aria-label={SUGGESTIONS_EMAIL}
                title={SUGGESTIONS_EMAIL}
                className="bayan-squash-press w-10 h-10 rounded-lg border border-slate-900/15 bg-white/75 hover:border-[#B8862D]/60 hover:bg-[#C9963B]/15 text-slate-800 hover:text-[#8C6114] dark:border-white/15 dark:bg-white/[0.04] dark:hover:border-[#E5C170]/70 dark:hover:bg-[#D4A853]/15 dark:text-zinc-100 dark:hover:text-[#F5DC9B] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8862D] dark:focus-visible:ring-[#E5C170]"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => onChangeTheme(theme === 'dark' ? 'light' : 'dark')}
                aria-label={theme === 'dark' ? c.themeToggleLight : c.themeToggleDark}
                title={theme === 'dark' ? c.themeToggleLight : c.themeToggleDark}
                className="bayan-squash-press w-10 h-10 rounded-lg border border-slate-900/15 bg-white/75 hover:border-[#B8862D]/60 hover:bg-[#C9963B]/15 text-slate-800 hover:text-[#8C6114] dark:border-white/15 dark:bg-white/[0.04] dark:hover:border-[#E5C170]/70 dark:hover:bg-[#D4A853]/15 dark:text-zinc-100 dark:hover:text-[#F5DC9B] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8862D] dark:focus-visible:ring-[#E5C170]"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onEnterStudio('studio')}
                aria-label={micro.openStudio}
                title={micro.openStudio}
                className="bayan-squash-press w-10 h-10 rounded-lg border border-[#B8862D]/45 bg-[#C9963B]/15 hover:bg-[#C9963B]/25 text-[#8C6114] dark:border-[#E5C170]/45 dark:bg-[#D4A853]/15 dark:hover:bg-[#D4A853]/30 dark:text-[#F5DC9B] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8862D] dark:focus-visible:ring-[#E5C170]"
              >
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="pt-1">
              <LanguagePicker
                value={language}
                onChange={onChangeLanguage}
                ariaLabel={t.languageLabel}
                variant="compact"
                align="end"
              />
            </div>
          </div>
        </div>

        {/* Legal & Credits Row Directly Underneath */}
        <div className="pt-5 border-t border-slate-900/15 dark:border-white/15 flex flex-col md:flex-row md:items-center justify-between gap-4 text-[11px] text-slate-700 dark:text-zinc-300/90">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="font-medium text-slate-900 dark:text-zinc-200">
                © {currentYear} {t.brandName}. {micro.allRights}
              </span>
              {onOpenLegal && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('privacy')}
                    className="hover:text-[#8C6114] dark:hover:text-[#F5DC9B] hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8862D] dark:focus-visible:ring-[#E5C170] rounded"
                  >
                    {t.legalPrivacy}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('terms')}
                    className="hover:text-[#8C6114] dark:hover:text-[#F5DC9B] hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8862D] dark:focus-visible:ring-[#E5C170] rounded"
                  >
                    {t.legalTerms}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('cookies')}
                    className="hover:text-[#8C6114] dark:hover:text-[#F5DC9B] hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8862D] dark:focus-visible:ring-[#E5C170] rounded"
                  >
                    {t.legalCookies}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('refund')}
                    className="hover:text-[#8C6114] dark:hover:text-[#F5DC9B] hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8862D] dark:focus-visible:ring-[#E5C170] rounded"
                  >
                    {t.legalRefund}
                  </button>
                </>
              )}
              {onOpenCookiePrefs && (
                <button
                  type="button"
                  onClick={onOpenCookiePrefs}
                  className="hover:text-[#8C6114] dark:hover:text-[#F5DC9B] hover:underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8862D] dark:focus-visible:ring-[#E5C170] rounded"
                >
                  {t.cookiePrefsBtn}
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-slate-600 dark:text-zinc-300/75">
              <span>{t.creditsQuranSource}</span>
              <span aria-hidden="true">·</span>
              <span>{t.creditsAudioSource}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="bayan-squash-press self-start md:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-900/15 bg-white/70 hover:bg-white/95 hover:border-[#B8862D]/60 text-[11px] font-medium text-[#13213B] dark:border-[#4F72A8]/25 dark:bg-[#101829]/65 dark:hover:bg-[#16223A]/80 dark:hover:border-[#F5DC9B]/60 dark:text-white whitespace-nowrap shrink-0 backdrop-blur-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8862D] dark:focus-visible:ring-[#E5C170]"
          >
            <span>{micro.backToTop}</span>
            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Massive Edge-to-Edge Wordmark Sitting Over the Animated Gold Horizon */}
      <div
        ref={wordmarkWrapRef}
        aria-hidden="true"
        className="relative z-10 w-full px-3 sm:px-6 pt-3 sm:pt-5 pb-5 sm:pb-8 flex items-center justify-center select-none pointer-events-none"
      >
        <span
          ref={wordmarkTextRef}
          style={{ fontSize: 'clamp(2.5rem, 13vw, 12rem)' }}
          className={`bayan-footer-wordmark inline-block whitespace-nowrap text-[#13213B] dark:text-white ${wordmarkStyleClass}`}
        >
          {t.brandName}
        </span>
      </div>
    </footer>
  );
};
