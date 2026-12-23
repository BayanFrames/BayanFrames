import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Heart, MessageCircle, Share2 } from 'lucide-react';
import { AppLanguage, isRtlLanguage } from '../data/i18n';

interface SupportShareCopy {
  title: string;
  body: string;
  shareBtn: string;
  whatsappBtn: string;
  copyBtn: string;
  copiedBtn: string;
  shareMessage: string;
}

const PUBLIC_STUDIO_URL = 'https://bayanframes.vercel.app/';

const SUPPORT_SHARE_COPY: Record<string, SupportShareCopy> = {
  ar: {
    title: 'لدعمنا، شارك بيان فريمز',
    body: 'هذا الاستوديو مجاني بالكامل وبدون علامة مائية أو إعلانات. أفضل دعم تقدمه لنا هو مشاركته مع أصدقائك أو في مجموعاتك ليعمّ نفعه، ولا تنسنا من صالح دعائك.',
    shareBtn: 'مشاركة الاستوديو',
    whatsappBtn: 'واتساب',
    copyBtn: 'نسخ الرابط',
    copiedBtn: 'تم النسخ',
    shareMessage:
      'استوديو بيان فريمز — أنشئ فيديوهات تلاوات قرآنية مجانية وبدون علامة مائية بالرسم العثماني و167 قارئاً متزامناً:',
  },
  en: {
    title: 'To Support Us, Share BayanFrames',
    body: 'This studio is 100% free with zero watermarks or ads. The best way to support us is sharing it with friends, teachers, and creators—and keeping us in your prayers.',
    shareBtn: 'Share Studio',
    whatsappBtn: 'WhatsApp',
    copyBtn: 'Copy Link',
    copiedBtn: 'Copied',
    shareMessage:
      'BayanFrames — Free Quran video & recitation studio with zero watermarks, Uthmani script, and 167 synced reciters:',
  },
  fr: {
    title: 'Pour nous soutenir, partagez BayanFrames',
    body: 'Ce studio est 100 % gratuit, sans filigrane ni publicité. La meilleure façon de nous soutenir est de le partager autour de vous et de penser à nous dans vos invocations.',
    shareBtn: 'Partager le studio',
    whatsappBtn: 'WhatsApp',
    copyBtn: 'Copier le lien',
    copiedBtn: 'Copié',
    shareMessage:
      'BayanFrames — Studio vidéo Coran gratuit sans filigrane, calligraphie Uthmani et 167 récitateurs synchronisés :',
  },
  es: {
    title: 'Para apoyarnos, comparte BayanFrames',
    body: 'Este estudio es 100 % gratuito, sin marcas de agua ni anuncios. La mejor forma de apoyarnos es compartirlo con amigos, profesores y creadores.',
    shareBtn: 'Compartir estudio',
    whatsappBtn: 'WhatsApp',
    copyBtn: 'Copiar enlace',
    copiedBtn: 'Copiado',
    shareMessage:
      'BayanFrames — Estudio gratuito de videos del Corán sin marcas de agua y con 167 recitadores sincronizados:',
  },
  de: {
    title: 'Unterstütze uns durch Teilen',
    body: 'Dieses Studio ist 100 % kostenlos, ohne Wasserzeichen oder Werbung. Teile BayanFrames mit Freunden, Lehrern und Erstellern, damit noch mehr Menschen profitieren.',
    shareBtn: 'Studio teilen',
    whatsappBtn: 'WhatsApp',
    copyBtn: 'Link kopieren',
    copiedBtn: 'Kopiert',
    shareMessage:
      'BayanFrames — Kostenloses Koran-Video-Studio ohne Wasserzeichen mit 167 synchronisierten Rezitatoren:',
  },
  tr: {
    title: 'Bize Destek Olmak İçin Paylaşın',
    body: 'Bu stüdyo filigransız ve reklamsız olarak tamamen ücretsizdir. Bize en güzel destek, BayanFrames’i dostlarınız ve içerik üreticileriyle paylaşmak ve dualarınızda yer vermektir.',
    shareBtn: 'Stüdyoyu Paylaş',
    whatsappBtn: 'WhatsApp',
    copyBtn: 'Bağlantıyı Kopyala',
    copiedBtn: 'Kopyalandı',
    shareMessage:
      'BayanFrames — Filigransız ve ücretsiz Kur’an video ve tilavet stüdyosu, 167 senkronize kari:',
  },
  id: {
    title: 'Dukung Kami dengan Membagikan',
    body: 'Studio ini 100% gratis tanpa watermark dan tanpa iklan. Cara terbaik mendukung kami adalah membagikannya kepada teman, guru, dan kreator lain serta mendoakan kami.',
    shareBtn: 'Bagikan Studio',
    whatsappBtn: 'WhatsApp',
    copyBtn: 'Salin Tautan',
    copiedBtn: 'Tersalin',
    shareMessage:
      'BayanFrames — Studio video Al-Qur’an gratis tanpa watermark dengan khat Utsmani dan 167 qari tersinkron:',
  },
  ms: {
    title: 'Sokong Kami dengan Berkongsi',
    body: 'Studio ini 100% percuma tanpa tera air dan tanpa iklan. Cara terbaik menyokong kami adalah dengan berkongsinya bersama rakan, guru, dan pencipta kandungan.',
    shareBtn: 'Kongsi Studio',
    whatsappBtn: 'WhatsApp',
    copyBtn: 'Salin Pautan',
    copiedBtn: 'Disalin',
    shareMessage:
      'BayanFrames — Studio video Al-Quran percuma tanpa tera air dengan khat Uthmani dan 167 qari:',
  },
  ur: {
    title: 'ہماری مدد کے لیے بیان فریمز شیئر کریں',
    body: 'یہ اسٹوڈیو بغیر واٹر مارک اور اشتہارات کے مکمل مفت ہے۔ ہمیں سپورٹ کرنے کا بہترین طریقہ یہ ہے کہ اسے اپنے دوستوں اور اساتذہ کے ساتھ شیئر کریں اور دعاؤں میں یاد رکھیں۔',
    shareBtn: 'اسٹوڈیو شیئر کریں',
    whatsappBtn: 'واٹس ایپ',
    copyBtn: 'لنک کاپی کریں',
    copiedBtn: 'کاپی ہو گیا',
    shareMessage:
      'بیان فریمز — بغیر واٹر مارک مفت قرآن ویڈیو اسٹوڈیو اور 167 ہم آہنگ قراء:',
  },
  ru: {
    title: 'Поддержите нас — поделитесь BayanFrames',
    body: 'Студия полностью бесплатна, без водяных знаков и рекламы. Лучшая поддержка — поделиться ею с друзьями, преподавателями и авторами контента.',
    shareBtn: 'Поделиться',
    whatsappBtn: 'WhatsApp',
    copyBtn: 'Копировать ссылку',
    copiedBtn: 'Скопировано',
    shareMessage:
      'BayanFrames — бесплатная студия видео Корана без водяных знаков и 167 синхронизированных чтецов:',
  },
};

interface SupportShareCardProps {
  language?: AppLanguage;
}

export const SupportShareCard: React.FC<SupportShareCardProps> = ({
  language = 'ar',
}) => {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const copy = SUPPORT_SHARE_COPY[language] || SUPPORT_SHARE_COPY.en;
  const isRtl = isRtlLanguage(language);

  const shareUrl =
    typeof window !== 'undefined' &&
    window.location.hostname.includes('bayanframes.vercel.app')
      ? `${window.location.origin}/`
      : PUBLIC_STUDIO_URL;

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `${copy.shareMessage}\n${shareUrl}`
  )}`;

  const markCopied = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setCopied(true);
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 2200);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      markCopied();
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleNativeShare = async () => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: 'BayanFrames',
          text: copy.shareMessage,
          url: shareUrl,
        });
        return;
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
    }
    await handleCopyLink();
  };

  return (
    <section
      dir={isRtl ? 'rtl' : 'ltr'}
      aria-label={copy.title}
      className="rounded-xl border border-[#C9963B]/35 dark:border-[#D4A853]/30 bg-[#C9963B]/[0.06] dark:bg-[#D4A853]/[0.06] p-4 sm:p-5 flex flex-col gap-4"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#C9963B]/15 dark:bg-[#D4A853]/15 text-[#B8862D] dark:text-[#D4A853] flex items-center justify-center shrink-0 mt-0.5">
          <Heart className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="space-y-1 min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {copy.title}
          </h3>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-zinc-300">
            {copy.body}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleNativeShare}
          className="bayan-squash-press inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
        >
          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{copy.shareBtn}</span>
        </button>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="bayan-squash-press inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#14171F] text-slate-800 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
        >
          <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>{copy.whatsappBtn}</span>
        </a>

        <button
          type="button"
          onClick={handleCopyLink}
          className="bayan-squash-press inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#14171F] text-slate-800 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          ) : (
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{copied ? copy.copiedBtn : copy.copyBtn}</span>
        </button>
      </div>
    </section>
  );
};
