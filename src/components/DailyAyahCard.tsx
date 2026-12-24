import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { StudioPreset } from '../../types';
import { AppLanguage, isRtlLanguage } from '../data/i18n';
import { getDailyAyahCopy } from '../data/dailyAyahI18n';
import {
  buildDailyAyahPreset,
  getDailyAyahAudioUrl,
  getDailyAyahSelection,
} from '../data/dailyAyahs';
import { INCLUDED_PHOTOS, INCLUDED_VIDEOS, PROCEDURAL_DESIGNS } from '../data/backgrounds';
import { RECITERS } from '../data/quranLibrary';
import { DesignSwatchPreview, LoadedImage } from './MediaThumbLoader';

interface DailyAyahCardProps {
  language: AppLanguage;
  onLoadIntoStudio: (preset: StudioPreset) => void;
}

export const DailyAyahCard: React.FC<DailyAyahCardProps> = ({ language, onLoadIntoStudio }) => {
  const isRtl = isRtlLanguage(language);
  const copy = getDailyAyahCopy(language);
  const DirectionArrow = isRtl ? ArrowLeft : ArrowRight;
  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  const [dayOffset, setDayOffset] = useState(0);
  const [comboSalt, setComboSalt] = useState(0);
  const [copied, setCopied] = useState(false);
  const [audioState, setAudioState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const selection = useMemo(
    () => getDailyAyahSelection(dayOffset, comboSalt),
    [dayOffset, comboSalt]
  );
  const { entry, reciterId, design, style, font, accent, textColor, isLight } = selection;

  const selectedReciter = useMemo(
    () => RECITERS.find((r) => r.id === reciterId) || null,
    [reciterId]
  );

  const formattedDate = useMemo(() => {
    try {
      const target = new Date();
      target.setDate(target.getDate() + dayOffset);
      return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : language, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }).format(target);
    } catch {
      return '';
    }
  }, [dayOffset, language]);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setAudioState('idle');
  };

  useEffect(() => {
    stopAudio();
  }, [entry.ref, reciterId]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handleSelectDay = (nextOffset: number) => {
    setDayOffset(nextOffset);
    setComboSalt(0);
  };

  const handleShuffle = () => {
    setComboSalt((prev) => prev + 1 + Math.floor(Math.random() * 19));
  };

  const handleToggleAudio = () => {
    const url = getDailyAyahAudioUrl(entry, reciterId);
    if (!url) return;
    if (audioState === 'playing' || audioState === 'loading') {
      stopAudio();
      return;
    }
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = 'none';
      audioRef.current.addEventListener('playing', () => setAudioState('playing'));
      audioRef.current.addEventListener('ended', () => setAudioState('idle'));
      audioRef.current.addEventListener('error', () => setAudioState('idle'));
    }
    if (audioRef.current.src !== url) {
      audioRef.current.src = url;
    }
    setAudioState('loading');
    audioRef.current.play().catch(() => setAudioState('idle'));
  };

  const handleCopy = async () => {
    const text =
      language === 'ar'
        ? `${entry.ar}\n— ${entry.surahAr} (${entry.ayah})`
        : `${entry.ar}\n\n"${entry.en}"\n— Surah ${entry.surahEn} (${entry.ref})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const backdropPhoto =
    design.kind === 'photo' && design.photoId
      ? INCLUDED_PHOTOS.find((p) => p.id === design.photoId)
      : null;
  const backdropVideo =
    design.kind === 'video' && design.videoId
      ? INCLUDED_VIDEOS.find((v) => v.id === design.videoId)
      : null;
  const backdropDesign =
    design.kind === 'design' && design.designId
      ? PROCEDURAL_DESIGNS.find((d) => d.id === design.designId)
      : null;

  const referenceDisplay =
    language === 'ar'
      ? `${entry.surahAr} · ${copy.ayahLabel} ${entry.ayah}`
      : `Surah ${entry.surahEn} · ${entry.ref}`;

  const reciterDisplayName =
    language === 'ar'
      ? selectedReciter?.arabicName || selectedReciter?.name || ''
      : selectedReciter?.name || '';

  const textScaleClass =
    entry.ar.length > 260
      ? 'text-[clamp(1.05rem,2.1vw,1.5rem)] leading-[1.95]'
      : entry.ar.length > 140
      ? 'text-[clamp(1.2rem,2.5vw,1.85rem)] leading-[2.05]'
      : 'text-[clamp(1.35rem,3vw,2.25rem)] leading-[2.15]';

  const layoutId = style.id;
  const contentWrapperClass =
    layoutId === 'glass-card'
      ? isLight
        ? 'max-w-3xl mx-auto rounded-2xl border border-[#8C6826]/25 bg-white/70 px-6 py-8 sm:px-10 sm:py-10 shadow-sm'
        : 'max-w-3xl mx-auto rounded-2xl border border-white/20 bg-black/48 px-6 py-8 sm:px-10 sm:py-10 shadow-md'
      : layoutId === 'split-band'
      ? isLight
        ? 'w-full border-y border-[#8C6826]/30 bg-white/72 px-6 py-8 sm:px-12 sm:py-10'
        : 'w-full border-y border-[#D4A853]/35 bg-black/58 px-6 py-8 sm:px-12 sm:py-10'
      : layoutId === 'side-quote'
      ? 'max-w-3xl mx-auto px-5 sm:px-8 border-e-[3px] text-end'
      : 'max-w-3xl mx-auto px-4 sm:px-8';

  const isSideQuote = layoutId === 'side-quote';
  const isSplitBand = layoutId === 'split-band';
  const isMihrab = layoutId === 'mihrab-arch';
  const isPoster = layoutId === 'poster';
  const isTopFocus = layoutId === 'top-focus';
  const isLowerThird = layoutId === 'lower-third';

  const lightRefColor = design.designId === 'parchment-emerald' ? '#1E5E47' : '#7A591E';

  return (
    <section
      id="daily-ayah"
      className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-14 sm:pb-16 lg:pb-20"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B8862D] dark:text-[#D4A853]">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{copy.sectionLabel}</span>
            </p>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {copy.sectionTitle}
              </h2>
              {formattedDate && comboSalt === 0 && (
                <span className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400">
                  {formattedDate}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleShuffle}
              className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14171F] text-xs font-medium text-slate-700 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#B8862D] dark:text-[#D4A853]" aria-hidden="true" />
              <span>{copy.shuffle}</span>
            </button>
            {(dayOffset !== 0 || comboSalt !== 0) && (
              <button
                type="button"
                onClick={() => handleSelectDay(0)}
                className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14171F] text-xs font-medium text-slate-600 dark:text-zinc-300 hover:border-[#B8862D] dark:hover:border-[#D4A853] transition-colors"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>{copy.todayBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSelectDay(dayOffset - 1)}
              aria-label={copy.prevDay}
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14171F] text-slate-700 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] flex items-center justify-center transition-colors"
            >
              <PrevIcon className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleSelectDay(dayOffset + 1)}
              aria-label={copy.nextDay}
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14171F] text-slate-700 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] flex items-center justify-center transition-colors"
            >
              <NextIcon className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <article
          className={`relative rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-sm ${
            isLight ? 'bg-[#FAF7F0]' : 'bg-[#0D0F14]'
          }`}
        >
          {backdropPhoto && (
            <LoadedImage
              src={backdropPhoto.src}
              alt={backdropPhoto.name}
              loading="lazy"
              spinnerSize="sm"
              wrapperClassName="absolute inset-0 w-full h-full bg-[#0D0F14]"
              className="w-full h-full object-cover"
            />
          )}
          {backdropVideo && backdropVideo.poster && (
            <LoadedImage
              src={backdropVideo.poster}
              alt={backdropVideo.name}
              loading="lazy"
              spinnerSize="sm"
              wrapperClassName="absolute inset-0 w-full h-full bg-[#0D0F14]"
              className="w-full h-full object-cover"
            />
          )}
          {backdropDesign && (
            <div className="absolute inset-0 w-full h-full pointer-events-none">
              <DesignSwatchPreview
                designId={backdropDesign.id}
                previewBg={backdropDesign.previewBg}
                canvasWidth={720}
                canvasHeight={420}
                className="w-full h-full"
              />
            </div>
          )}

          {/* Readability scrim */}
          <div
            aria-hidden="true"
            className={`absolute inset-0 ${
              isLight
                ? design.designId === 'parchment-emerald'
                  ? 'bg-gradient-to-b from-[#F4F5EE]/72 via-[#E9EDE3]/60 to-[#DCE2D4]/76'
                  : 'bg-gradient-to-b from-[#FAF7F0]/72 via-[#F3E9D6]/62 to-[#E8DAC0]/78'
                : 'bg-gradient-to-b from-black/62 via-black/52 to-black/78'
            }`}
          />

          {/* Decorative Frame (Mihrab Arch vs Poster Corners) */}
          {isMihrab ? (
            <div
              aria-hidden="true"
              className="absolute inset-4 sm:inset-6 pointer-events-none rounded-t-[999px] rounded-b-xl border"
              style={{ borderColor: `${accent}66` }}
            />
          ) : (
            <div aria-hidden="true" className="absolute inset-4 sm:inset-6 pointer-events-none">
              <span
                className="absolute top-0 left-0 w-4 h-4 border-t border-l"
                style={{ borderColor: `${accent}99` }}
              />
              <span
                className="absolute top-0 right-0 w-4 h-4 border-t border-r"
                style={{ borderColor: `${accent}99` }}
              />
              <span
                className="absolute bottom-0 left-0 w-4 h-4 border-b border-l"
                style={{ borderColor: `${accent}99` }}
              />
              <span
                className="absolute bottom-0 right-0 w-4 h-4 border-b border-r"
                style={{ borderColor: `${accent}99` }}
              />
            </div>
          )}

          <div
            className={`relative z-10 flex flex-col gap-6 ${
              isTopFocus
                ? 'pt-9 pb-16 sm:pt-11 sm:pb-20'
                : isLowerThird
                ? 'pt-16 pb-9 sm:pt-20 sm:pb-11'
                : 'py-10 sm:py-14'
            } ${isSplitBand ? 'px-0' : 'px-4 sm:px-10'}`}
          >
            <div
              className={contentWrapperClass}
              style={isSideQuote ? { borderColor: accent } : undefined}
            >
              <div
                className={`flex flex-col gap-5 ${
                  isSideQuote ? 'items-end text-end' : 'items-center text-center'
                }`}
              >
                {isPoster && (
                  <div aria-hidden="true" className="flex items-center gap-2 opacity-80">
                    <span className="h-px w-10" style={{ backgroundColor: accent }} />
                    <span
                      className="w-1.5 h-1.5 rotate-45"
                      style={{ backgroundColor: accent }}
                    />
                    <span className="h-px w-10" style={{ backgroundColor: accent }} />
                  </div>
                )}

                <p
                  className="text-xs font-medium tracking-wide"
                  style={{ color: isLight ? lightRefColor : accent }}
                >
                  {referenceDisplay}
                  {reciterDisplayName && (
                    <>
                      <span className="mx-2 opacity-60">·</span>
                      <span className="opacity-90">{reciterDisplayName}</span>
                    </>
                  )}
                </p>

                <p
                  dir="rtl"
                  style={{
                    fontFamily: `"${font}", "KFGQPC Uthmanic Script HAFS", "Amiri Quran", serif`,
                    color: textColor,
                  }}
                  className={`${textScaleClass} font-normal`}
                >
                  {entry.ar}
                </p>

                {language !== 'ar' && (
                  <p
                    className={`max-w-2xl text-sm sm:text-base leading-relaxed ${
                      isLight ? 'text-[#3A352C]' : 'text-zinc-200/95'
                    }`}
                  >
                    {entry.en}
                  </p>
                )}

                {isPoster && (
                  <div aria-hidden="true" className="flex items-center gap-2 opacity-70">
                    <span className="h-px w-14" style={{ backgroundColor: accent }} />
                    <span className="h-px w-14" style={{ backgroundColor: accent }} />
                  </div>
                )}
              </div>
            </div>

            <div className="pt-1 px-4 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  stopAudio();
                  onLoadIntoStudio(buildDailyAyahPreset(selection));
                }}
                className="bayan-cta-anticipation inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
              >
                <span>{copy.loadInStudio}</span>
                <DirectionArrow className="w-4 h-4 bayan-cta-arrow" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleToggleAudio}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap ${
                  isLight
                    ? 'border-[#8C6826]/35 bg-white/80 text-[#1E1D1A] hover:bg-white'
                    : 'border-white/20 bg-black/50 text-white hover:bg-black/70'
                }`}
              >
                {audioState === 'loading' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : audioState === 'playing' ? (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{audioState === 'playing' ? copy.pause : copy.listen}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopy()}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap ${
                  isLight
                    ? 'border-[#8C6826]/35 bg-white/80 text-[#1E1D1A] hover:bg-white'
                    : 'border-white/20 bg-black/50 text-white hover:bg-black/70'
                }`}
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copied ? copy.copied : copy.copy}</span>
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
};
