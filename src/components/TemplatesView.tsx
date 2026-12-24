import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Film, Loader2 } from 'lucide-react';
import {
  INCLUDED_PHOTOS,
  INCLUDED_VIDEOS,
  PROCEDURAL_DESIGNS,
  STUDIO_PRESETS,
} from '../data/backgrounds';
import { VIDEO_FORMATS } from '../data/formats';
import { StudioPreset } from '../../types';
import { AppLanguage, Translations, isRtlLanguage } from '../data/i18n';
import { TiltSurface } from './MotionPrimitives';
import { DesignSwatchPreview, LoadedImage, LoadingMediaOverlay } from './MediaThumbLoader';
import { preloadPosterBatch, warmVideoPosterAndClip } from '../services/mediaPreloader';

interface TemplatesViewProps {
  onApplyPreset: (preset: StudioPreset) => Promise<void> | void;
  language: AppLanguage;
  t: Translations;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({ onApplyPreset, language, t }) => {
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const [hoveredPresetId, setHoveredPresetId] = useState<string | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const DirectionArrow = isRtlLanguage(language) ? ArrowLeft : ArrowRight;

  useEffect(() => {
    preloadPosterBatch(INCLUDED_VIDEOS.map((v) => v.poster), 8);
  }, []);

  const handleUsePreset = async (preset: StudioPreset) => {
    if (applyingId) return;
    setApplyingId(preset.id);
    try {
      await onApplyPreset(preset);
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <main className="flex-1 overflow-y-auto bg-[#F4F5F7] dark:bg-[#0D0F14] p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="border-b border-slate-200 dark:border-white/10 pb-6">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {t.templatesTitle}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400 max-w-2xl">
            {t.templatesDesc}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {STUDIO_PRESETS.map((preset, idx) => {
            const fmt = VIDEO_FORMATS.find((f) => f.id === preset.formatId) || VIDEO_FORMATS[0];
            const isFlagship = idx === 0;
            const photo =
              preset.background.kind === 'photo'
                ? INCLUDED_PHOTOS.find((p) => p.id === preset.background.photoId)
                : null;
            const video =
              preset.background.kind === 'video'
                ? INCLUDED_VIDEOS.find((v) => v.id === preset.background.videoId)
                : null;
            const design =
              preset.background.kind === 'design'
                ? PROCEDURAL_DESIGNS.find((d) => d.id === preset.background.designId)
                : null;
            const firstSlide = preset.slides[0];

            return (
              <TiltSurface
                key={preset.id}
                maxTiltDeg={3.5}
                scaleOnHover={1.012}
                style={{ '--stagger-delay': `${Math.min(idx, 6) * 40}ms` } as React.CSSProperties}
                className={`bayan-stagger-item rounded-xl border bg-white dark:bg-[#14171F] overflow-hidden flex flex-col shadow-sm ${
                  isFlagship
                    ? 'border-[#C9963B]/75 dark:border-[#D4A853]/70 shadow-md'
                    : 'border-slate-200 dark:border-white/10'
                }`}
              >
                {/* Visual Preview Thumbnail */}
                <div
                  onMouseEnter={() => {
                    if (video) {
                      warmVideoPosterAndClip(video.poster, video.src);
                      setHoveredPresetId(preset.id);
                    }
                  }}
                  onMouseLeave={() => {
                    setHoveredPresetId((prev) => (prev === preset.id ? null : prev));
                    setLoadingMap((prev) => (prev[preset.id] ? { ...prev, [preset.id]: false } : prev));
                  }}
                  onFocus={() => {
                    if (video) {
                      warmVideoPosterAndClip(video.poster, video.src);
                      setHoveredPresetId(preset.id);
                    }
                  }}
                  onBlur={() => {
                    setHoveredPresetId((prev) => (prev === preset.id ? null : prev));
                    setLoadingMap((prev) => (prev[preset.id] ? { ...prev, [preset.id]: false } : prev));
                  }}
                  className="relative h-64 w-full overflow-hidden flex items-center justify-center p-5 text-center bg-slate-200 dark:bg-[#161922]"
                  style={design ? { background: design.previewBg } : undefined}
                >
                  {design && (
                    <DesignSwatchPreview
                      designId={design.id}
                      previewBg={design.previewBg}
                      staggerIndex={idx}
                      canvasWidth={320}
                      canvasHeight={240}
                      className="absolute inset-0 w-full h-full"
                    />
                  )}
                  {video && video.poster && (
                    <LoadedImage
                      src={video.poster}
                      alt={preset.name}
                      loading="lazy"
                      spinnerSize="sm"
                      wrapperClassName="absolute inset-0 w-full h-full bg-slate-200 dark:bg-[#161922]"
                      className="w-full h-full object-cover"
                    />
                  )}
                  {video && hoveredPresetId === preset.id && (
                    <video
                      src={video.src}
                      poster={video.poster}
                      autoPlay
                      loop
                      muted
                      playsInline
                      preload="metadata"
                      onLoadStart={() =>
                        setLoadingMap((prev) => (prev[preset.id] ? prev : { ...prev, [preset.id]: true }))
                      }
                      onWaiting={() =>
                        setLoadingMap((prev) => (prev[preset.id] ? prev : { ...prev, [preset.id]: true }))
                      }
                      onLoadedData={() =>
                        setLoadingMap((prev) => (prev[preset.id] ? { ...prev, [preset.id]: false } : prev))
                      }
                      onCanPlay={() =>
                        setLoadingMap((prev) => (prev[preset.id] ? { ...prev, [preset.id]: false } : prev))
                      }
                      onError={() =>
                        setLoadingMap((prev) => (prev[preset.id] ? { ...prev, [preset.id]: false } : prev))
                      }
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}
                  {video && hoveredPresetId === preset.id && loadingMap[preset.id] && (
                    <>
                      <LoadingMediaOverlay
                        visible
                        tone="backdrop"
                        spinnerSize="sm"
                        className="z-[5]"
                      />
                      <div
                        role="status"
                        aria-live="polite"
                        className="absolute top-11 right-3 z-20 inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-black/80 px-2 py-1 text-[10px] font-medium text-white pointer-events-none"
                      >
                        <Loader2 className="w-3 h-3 animate-spin text-[#D4A853]" aria-hidden="true" />
                        <span>{t.loadingVideo}</span>
                      </div>
                    </>
                  )}
                  {photo && (
                    <LoadedImage
                      src={photo.src}
                      alt={photo.name}
                      loading="lazy"
                      spinnerSize="sm"
                      wrapperClassName="absolute inset-0 w-full h-full bg-slate-200 dark:bg-[#161922]"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div
                    className="absolute inset-0 z-[6]"
                    style={{
                      backgroundColor: `rgba(8, 10, 14, ${preset.background.scrimOpacity ?? 0.4})`,
                    }}
                  />

                  {/* Format badge */}
                  <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/72 text-[10px] font-mono-tabular text-white border border-white/15">
                      {video && <Film className="w-3 h-3 text-[#D4A853]" />}
                      <span>{fmt.aspectRatioLabel}</span>
                    </span>
                  </div>

                  <div className="relative z-10 max-w-md space-y-2.5 pt-4">
                    {preset.typography.showBismillah &&
                      firstSlide?.surahNumber !== 9 &&
                      !(firstSlide?.surahNumber === 1 && firstSlide?.ayahNumber === 1) && (
                        <p
                          dir="rtl"
                          className="text-xs opacity-90 leading-[2] py-0.5"
                          style={{
                            color: preset.typography.accentColor || '#D4A853',
                            fontFamily: `"${preset.typography.arabicFont || 'KFGQPC Uthmanic Script HAFS'}", "KFGQPC Uthmanic Script HAFS", serif`,
                          }}
                        >
                          بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                        </p>
                      )}
                    <p
                      dir="rtl"
                      className="text-xl font-normal leading-[2] py-1 line-clamp-3"
                      style={{
                        color: preset.typography.textColor || '#FFFFFF',
                        fontFamily: `"${preset.typography.arabicFont || 'KFGQPC Uthmanic Script HAFS'}", "KFGQPC Uthmanic Script HAFS", serif`,
                      }}
                    >
                      {firstSlide?.arabicText}
                    </p>
                    <p
                      className="text-xs leading-relaxed opacity-90 line-clamp-2"
                      style={{
                        color: preset.typography.textColor || '#FFFFFF',
                        fontFamily: `"${preset.typography.translationFont || 'Plus Jakarta Sans'}", sans-serif`,
                      }}
                    >
                      {firstSlide?.translationText}
                    </p>
                  </div>
                </div>

                {/* Metadata & Action */}
                <div className="p-4 flex items-center justify-between gap-3 border-t border-slate-200 dark:border-white/10 mt-auto">
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                      <span className="truncate">{preset.name}</span>
                      {isFlagship && (
                        <span className="text-[10px] font-semibold text-[#B8862D] dark:text-[#D4A853] shrink-0">
                          · {t.recommendedBadge}
                        </span>
                      )}
                    </h2>
                    <p className="bayan-follow-through mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                      {preset.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(applyingId)}
                    onClick={() => void handleUsePreset(preset)}
                    className="bayan-cta-anticipation group inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <span>{t.useTemplateBtn}</span>
                    {applyingId === preset.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <DirectionArrow className="w-3.5 h-3.5 bayan-cta-arrow" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </TiltSurface>
            );
          })}
        </div>
      </div>
    </main>
  );
};
