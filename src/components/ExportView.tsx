import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Check, X, Film, PlayCircle, Trash2, Loader2, Share2, Copy, RotateCcw, ZoomIn, ZoomOut, Maximize2, AlertTriangle, VolumeX } from 'lucide-react';
import { QuranSlide, StudioProject, VideoFormatId } from '../../types';
import { VIDEO_FORMATS, resolveDimensions } from '../data/formats';
import {
  RECITERS,
  RecitationCoverageReport,
  analyzeReciterCoverage,
} from '../data/quranLibrary';
import { verifySlidesAudioAvailability } from '../services/audioTiming';
import {
  ExportCodecPreference,
  ExportResult,
  exportProjectVideo,
} from '../services/videoExporter';
import { getTotalDuration } from '../services/canvasRenderer';
import { AppLanguage, Translations } from '../data/i18n';
import { PeakEndWinBadge, SlidingSegmentedControl } from './MotionPrimitives';
import { SupportShareCard } from './SupportShareCard';

function formatFriendlyExportError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const lower = raw.toLowerCase();
  if (lower.includes('mediarecorder')) {
    return 'Your browser does not support video encoding for this format. Try WebM VP9 or update your browser.';
  }
  if (lower.includes('quota') || lower.includes('429') || lower.includes('rate')) {
    return 'Audio or font CDN rate limit reached. Please wait a moment and click Retry.';
  }
  if (lower.includes('audio') || lower.includes('network') || lower.includes('fetch')) {
    return 'Could not load recitation audio due to a network issue. Check your connection or try another reciter.';
  }
  if (lower.includes('canvas') || lower.includes('context')) {
    return 'Graphics memory limit reached. Try switching Quality to Fast (720p) and retrying.';
  }
  return raw || 'Video rendering encountered an unexpected issue. Please try again.';
}

interface RenderedVideoPlayerProps {
  src: string;
  loadingLabel: string;
  zoomScale?: number;
}

const RenderedVideoPlayer: React.FC<RenderedVideoPlayerProps> = ({
  src,
  loadingLabel,
  zoomScale = 1,
}) => {
  const [isBuffering, setIsBuffering] = useState(true);
  const pct = Math.round(zoomScale * 100);

  return (
    <div className="relative w-full h-full overflow-auto bg-black">
      <div
        style={{ width: `${pct}%`, height: `${pct}%` }}
        className="min-w-full min-h-full flex items-center justify-center transition-[width,height] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]"
      >
        <video
          key={src}
          src={src}
          preload="metadata"
          controls
          onLoadStart={() => setIsBuffering(true)}
          onWaiting={() => setIsBuffering(true)}
          onSeeking={() => setIsBuffering(true)}
          onSeeked={() => setIsBuffering(false)}
          onLoadedData={() => setIsBuffering(false)}
          onCanPlay={() => setIsBuffering(false)}
          onPlaying={() => setIsBuffering(false)}
          onError={() => setIsBuffering(false)}
          className="max-h-full max-w-full"
        />
      </div>
      {isBuffering && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35"
        >
          <div className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0D0F14]/90 px-3.5 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-md">
            <Loader2 className="w-4 h-4 animate-spin text-[#D4A853]" aria-hidden="true" />
            <span>{loadingLabel}</span>
          </div>
        </div>
      )}
    </div>
  );
};

interface RecitationCoverageBannerProps {
  coverage: RecitationCoverageReport;
  compact?: boolean;
}

const RecitationCoverageBanner: React.FC<RecitationCoverageBannerProps> = ({
  coverage,
  compact = false,
}) => {
  if (!coverage.isReciterMode || coverage.missingSlides.length === 0) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-xl border border-amber-500/45 bg-amber-50/90 dark:bg-amber-950/25 text-amber-950 dark:text-amber-100 ${
        compact ? 'p-3 space-y-2' : 'p-4 space-y-3'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="text-xs sm:text-sm font-semibold text-amber-950 dark:text-amber-100">
              {coverage.reciterName}
              {coverage.reciterArabicName ? ` (${coverage.reciterArabicName})` : ''} —{' '}
              {coverage.missingSurahs.length > 0
                ? `${coverage.missingSurahs.length} Surah${coverage.missingSurahs.length === 1 ? '' : 's'} not recorded`
                : `${coverage.missingSlides.length} verse${coverage.missingSlides.length === 1 ? '' : 's'} not recorded`}
            </div>
            <p className="text-[11px] text-amber-800/90 dark:text-amber-200/85 leading-relaxed">
              {coverage.isPartialReciter
                ? `Partial archive (${coverage.recordedSurahCount}/114 Surahs recorded). `
                : ''}
              {coverage.recordedSlidesCount}/{coverage.totalQuranSlides} verse slides have recorded audio; unrecorded slides appear clearly with silent audio.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-amber-500/40 bg-amber-500/15 text-[11px] font-semibold text-amber-800 dark:text-amber-200 whitespace-nowrap shrink-0">
          <VolumeX className="w-3 h-3" aria-hidden="true" />
          <span>Not Recorded ({coverage.missingSlides.length})</span>
        </span>
      </div>

      {!compact && (
        <div className="space-y-2 pt-1 border-t border-amber-500/20">
          {coverage.missingSurahs.length > 0 && (
            <div className="space-y-1">
              <div className="text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                Surahs not recorded by this reciter:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {coverage.missingSurahs.map((s) => (
                  <span
                    key={s.surahNumber}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/80 dark:bg-black/30 border border-amber-500/35 text-[11px] font-medium text-amber-950 dark:text-amber-100"
                  >
                    <span>
                      Surah {s.nameEnglish} ({s.surahNumber})
                    </span>
                    {s.nameArabic && (
                      <span dir="rtl" className="font-arabic-uthmanic text-xs opacity-85">
                        {s.nameArabic}
                      </span>
                    )}
                    <span className="text-[10px] opacity-75">
                      · {s.verseCount} {s.verseCount === 1 ? 'verse' : 'verses'} (Not recorded)
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {coverage.missingVerses.length > 0 && (
            <div className="space-y-1">
              <div className="text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                Verses not available / not recorded:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {coverage.missingVerses.slice(0, 14).map((item) => (
                  <span
                    key={item.slideId}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/80 dark:bg-black/30 border border-amber-500/35 text-[11px] font-medium text-amber-900 dark:text-amber-100"
                  >
                    <span>{item.referenceLabel}</span>
                    <span className="text-[10px] opacity-70">· Not recorded</span>
                  </span>
                ))}
                {coverage.missingVerses.length > 14 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-500/15 text-[11px] font-medium text-amber-900 dark:text-amber-100">
                    +{coverage.missingVerses.length - 14} more
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface ExportViewProps {
  project: StudioProject;
  bgImage: HTMLImageElement | null;
  bgVideo: HTMLVideoElement | null;
  bgPosterImage?: HTMLImageElement | null;
  watermarkImage?: HTMLImageElement | null;
  isExporting: boolean;
  onExportStateChange: (running: boolean) => void;
  selectedFormats: VideoFormatId[];
  onChangeSelectedFormats: (formats: VideoFormatId[]) => void;
  qualityScale: 1 | 0.67;
  onChangeQualityScale: (scale: 1 | 0.67) => void;
  codecPref: ExportCodecPreference;
  onChangeCodecPref: (codec: ExportCodecPreference) => void;
  results: ExportResult[];
  onAddResult: (result: ExportResult) => void;
  onRemoveResult: (index: number) => void;
  language?: AppLanguage;
  t: Translations;
}

export const ExportView: React.FC<ExportViewProps> = ({
  project,
  bgImage,
  bgVideo,
  bgPosterImage = null,
  watermarkImage = null,
  isExporting,
  onExportStateChange,
  selectedFormats,
  onChangeSelectedFormats,
  qualityScale,
  onChangeQualityScale,
  codecPref,
  onChangeCodecPref,
  results,
  onAddResult,
  onRemoveResult,
  language = 'ar',
  t,
}) => {
  const [progressPct, setProgressPct] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [captionCopied, setCaptionCopied] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [resultZoom, setResultZoom] = useState(1);

  const abortRef = useRef<AbortController | null>(null);
  const resultsSectionRef = useRef<HTMLDivElement | null>(null);
  const captionTimerRef = useRef<number | null>(null);
  const shareTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (captionTimerRef.current !== null) {
        window.clearTimeout(captionTimerRef.current);
      }
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  const reciterMeta = useMemo(
    () => RECITERS.find((r) => r.id === project.audio.reciterId),
    [project.audio.reciterId]
  );

  const [verifiedSlides, setVerifiedSlides] = useState<QuranSlide[]>(project.slides);

  useEffect(() => {
    setVerifiedSlides(project.slides);
    if (project.audio.mode !== 'reciter') return;
    let cancelled = false;
    verifySlidesAudioAvailability(project.slides, {
      shouldCancel: () => cancelled,
      maxChecks: 24,
    })
      .then((checked) => {
        if (!cancelled) {
          setVerifiedSlides(checked);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [project.slides, project.audio.reciterId, project.audio.mode]);

  const currentCoverage = useMemo(
    () =>
      analyzeReciterCoverage(
        verifiedSlides,
        project.audio.reciterId,
        project.audio.mode
      ),
    [verifiedSlides, project.audio.reciterId, project.audio.mode]
  );

  const creditsCaptionText = useMemo(() => {
    const refs = Array.from(
      new Set(project.slides.map((s) => s.referenceLabel?.trim()).filter(Boolean))
    );
    const versesLine = refs.length > 0 ? refs.join(' · ') : project.title;
    const reciterLine =
      project.audio.mode === 'reciter' && reciterMeta
        ? `${reciterMeta.name} (${reciterMeta.arabicName}) — ${reciterMeta.riwayah}`
        : project.audio.mode === 'custom'
        ? project.audio.customAudioName || 'Custom Recitation Track'
        : 'Visual Presentation (Silent)';

    return [
      versesLine,
      `Reciter: ${reciterLine}`,
      project.typography.showTranslation
        ? 'Quran Text & Translation: Quran.com API v4 (KFGQPC Uthmani) & AlQuran Cloud'
        : 'Quran Text: Quran.com API v4 (KFGQPC Uthmani)',
      'Recitation Audio: Islamic Network · EveryAyah · MP3Quran.net',
      'Created with BayanFrames',
    ].join('\n');
  }, [project, reciterMeta]);

  const showShareToast = (msg: string) => {
    if (shareTimerRef.current !== null) {
      window.clearTimeout(shareTimerRef.current);
    }
    setShareFeedback(msg);
    shareTimerRef.current = window.setTimeout(() => {
      setShareFeedback(null);
      shareTimerRef.current = null;
    }, 2200);
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(creditsCaptionText);
      if (captionTimerRef.current !== null) {
        window.clearTimeout(captionTimerRef.current);
      }
      setCaptionCopied(true);
      captionTimerRef.current = window.setTimeout(() => {
        setCaptionCopied(false);
        captionTimerRef.current = null;
      }, 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleShareResult = async (res: ExportResult) => {
    try {
      const file = new File([res.blob], res.fileName, {
        type: res.blob.type || res.mimeType || 'video/webm',
      });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function'
      ) {
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: project.title,
            text: creditsCaptionText,
            files: [file],
          });
          return;
        }
        await navigator.share({
          title: project.title,
          text: creditsCaptionText,
        });
        showShareToast(t.captionCopiedMsg);
        return;
      }
      await navigator.clipboard.writeText(creditsCaptionText);
      showShareToast(t.captionCopiedMsg);
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        try {
          await navigator.clipboard.writeText(creditsCaptionText);
          showShareToast(t.captionCopiedMsg);
        } catch {
          // ignore
        }
      }
    }
  };

  const toggleFormat = (id: VideoFormatId) => {
    const next = selectedFormats.includes(id)
      ? selectedFormats.length > 1
        ? selectedFormats.filter((item) => item !== id)
        : selectedFormats
      : [...selectedFormats, id];
    onChangeSelectedFormats(next);
  };

  const handleSelectCommonSocialPack = () => {
    onChangeSelectedFormats([
      'reels-tiktok-shorts',
      'ig-portrait',
      'square-social',
      'youtube-landscape',
    ]);
  };

  const handleStartBatchExport = async () => {
    if (isExporting || isCancelling || selectedFormats.length === 0) return;
    setErrorMessage(null);
    setIsCancelling(false);
    setProgressPct(0);
    setStatusMessage('');
    onExportStateChange(true);
    const controller = new AbortController();
    abortRef.current = controller;

    const totalJobs = selectedFormats.length;
    try {
      for (let i = 0; i < totalJobs; i++) {
        if (controller.signal.aborted) break;
        const fmtId = selectedFormats[i];
        const res = await exportProjectVideo({
          project,
          formatId: fmtId,
          qualityScale,
          codecPreference: codecPref,
          bgImage,
          bgVideo,
          bgPosterImage,
          watermarkImage,
          signal: controller.signal,
          onProgress: (pct, msg) => {
            const overall = Math.round(((i + pct / 100) / totalJobs) * 100);
            setProgressPct(overall);
            setStatusMessage(
              totalJobs > 1 ? `[${i + 1}/${totalJobs}] ${msg}` : msg
            );
          },
        });
        onAddResult(res);
        resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        if (i + 1 < totalJobs && !controller.signal.aborted) {
          await new Promise((r) => window.setTimeout(r, 150));
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg !== 'Export cancelled.') {
        setErrorMessage(formatFriendlyExportError(err));
      }
    } finally {
      setIsCancelling(false);
      onExportStateChange(false);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    setIsCancelling(true);
    setStatusMessage(t.cancelRender);
    abortRef.current?.abort();
  };

  const totalSec = getTotalDuration(project.slides);
  const latestResult = results[0] || null;
  const previousResults = results.slice(1);

  return (
    <main className="flex-1 overflow-y-auto bg-[#F4F5F7] dark:bg-[#0D0F14] p-4 sm:p-6 md:p-8">
      <div className="max-w-[1440px] mx-auto space-y-6">
        <div className="border-b border-slate-200 dark:border-white/10 pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {t.exportTitle}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400">
              {t.exportDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSelectCommonSocialPack}
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#14171F] text-xs font-medium text-slate-800 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
          >
            {t.selectCoreSizes}
          </button>
        </div>

        {/* Two-Column Prominent Split: Left = Compact Controls, Right = Large Unmissable Results Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Sizes & Render Settings */}
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14171F] p-5 space-y-4 shadow-sm">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t.targetSizes} ({selectedFormats.length} {t.selectedWord})
                  </h2>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-zinc-400">
                  {t.selectedFormatExportNote}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                {[...VIDEO_FORMATS]
                  .sort((a, b) =>
                    a.id === project.formatId ? -1 : b.id === project.formatId ? 1 : 0
                  )
                  .map((fmt) => {
                  const checked = selectedFormats.includes(fmt.id);
                  const isProjectFormat = fmt.id === project.formatId;
                  const isFlagship = fmt.id === 'reels-tiktok-shorts';
                  const { width, height } = resolveDimensions(
                    fmt.id,
                    project.customWidth,
                    project.customHeight,
                    qualityScale
                  );
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => toggleFormat(fmt.id)}
                      className={`bayan-squash-press p-3 rounded-lg border text-start flex items-center justify-between gap-3 ${
                        checked
                          ? 'bg-[#C9963B]/10 dark:bg-[#1B202C] border-[#B8862D] dark:border-[#D4A853] text-slate-900 dark:text-white shadow-sm'
                          : isProjectFormat || isFlagship
                          ? 'bg-slate-50 dark:bg-[#0D0F14] border-[#C9963B]/40 dark:border-[#D4A853]/35 text-slate-800 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853]'
                          : 'bg-slate-50 dark:bg-[#0D0F14] border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-white/25'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate flex items-center gap-1.5">
                          <span className="truncate">{fmt.name}</span>
                          {isProjectFormat ? (
                            <span className="text-[10px] font-semibold text-[#B8862D] dark:text-[#D4A853] shrink-0">
                              · {t.selectedInStudioBadge}
                            </span>
                          ) : isFlagship ? (
                            <span className="text-[10px] font-medium text-[#B8862D] dark:text-[#D4A853] shrink-0">
                              · {t.recommendedBadge}
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 truncate">
                          {fmt.platforms}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-[11px] font-mono-tabular text-slate-600 dark:text-zinc-300">
                          {width}×{height}
                        </span>
                        <span
                          className={`relative w-5 h-5 rounded flex items-center justify-center border transition-colors duration-150 ${
                            checked
                              ? 'bg-[#C9963B] dark:bg-[#D4A853] border-[#C9963B] dark:border-[#D4A853] text-white dark:text-[#0D0F14]'
                              : 'border-slate-300 dark:border-white/20 bg-white dark:bg-[#0D0F14]'
                          }`}
                        >
                          {checked && (
                            <>
                              <span
                                aria-hidden="true"
                                className="bayan-burst-ring pointer-events-none absolute inset-0 rounded border border-[#D4A853]"
                              />
                              <Check className="bayan-pop-check w-3.5 h-3.5 stroke-[3]" />
                            </>
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14171F] p-5 space-y-4 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-white/10 pb-3">
                {t.renderSettings}
              </h2>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <span className="text-xs text-slate-600 dark:text-zinc-400">
                    {t.resolutionQuality}
                  </span>
                  <SlidingSegmentedControl
                    value={qualityScale === 1 ? 'full' : 'fast'}
                    onChange={(val) => onChangeQualityScale(val === 'full' ? 1 : 0.67)}
                    ariaLabel={t.resolutionQuality}
                    className="grid p-1 rounded-lg bg-slate-100 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/10"
                    buttonClassName="py-2 px-3 text-xs font-medium rounded-md"
                    indicatorClassName="bg-white dark:bg-[#1B202C] shadow-sm rounded-md"
                    options={[
                      { id: 'full', label: t.fullHd },
                      { id: 'fast', label: t.fastHd },
                    ]}
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs text-slate-600 dark:text-zinc-400">
                    {t.containerFormat}
                  </span>
                  <SlidingSegmentedControl
                    value={codecPref}
                    onChange={onChangeCodecPref}
                    ariaLabel={t.containerFormat}
                    className="grid p-1 rounded-lg bg-slate-100 dark:bg-[#0D0F14] border border-slate-200 dark:border-white/10"
                    buttonClassName="py-2 px-2 text-xs font-medium rounded-md"
                    indicatorClassName="bg-white dark:bg-[#1B202C] shadow-sm rounded-md"
                    options={[
                      { id: 'auto', label: 'Best Auto' },
                      { id: 'webm', label: 'WebM VP9' },
                      { id: 'mp4', label: 'MP4' },
                    ]}
                  />
                </div>

                <div className="pt-2 text-xs text-slate-600 dark:text-zinc-400 space-y-1 font-mono-tabular">
                  <div className="flex justify-between">
                    <span>{t.slidesCount}</span>
                    <span className="text-slate-900 dark:text-zinc-200">
                      {project.slides.length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t.estDuration}</span>
                    <span className="text-slate-900 dark:text-zinc-200">
                      {totalSec.toFixed(1)}s
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t.audioModeLabel}</span>
                    <span className="text-slate-900 dark:text-zinc-200 capitalize">
                      {project.audio.mode}
                    </span>
                  </div>
                  {currentCoverage.isReciterMode && currentCoverage.totalQuranSlides > 0 && (
                    <div className="flex justify-between gap-2">
                      <span>Recitation</span>
                      <span
                        className={
                          currentCoverage.missingSlides.length > 0
                            ? 'text-amber-600 dark:text-amber-400 font-semibold'
                            : 'text-emerald-600 dark:text-emerald-400 font-medium'
                        }
                      >
                        {currentCoverage.missingSlides.length > 0
                          ? `${currentCoverage.recordedSlidesCount}/${currentCoverage.totalQuranSlides} recorded (${currentCoverage.missingSlides.length} unavailable)`
                          : currentCoverage.isPartialReciter
                          ? `${currentCoverage.recordedSurahCount}/114 Surahs · Ready`
                          : 'Complete'}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="p-3 rounded-lg border border-red-500/40 bg-red-500/10 text-xs text-red-700 dark:text-red-200 space-y-2"
                >
                  <p>{errorMessage}</p>
                  <button
                    type="button"
                    onClick={handleStartBatchExport}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-red-500/40 bg-white/80 dark:bg-black/30 text-[11px] font-semibold hover:bg-white dark:hover:bg-black/50 transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>{t.retryRenderBtn}</span>
                  </button>
                </div>
              )}

              {isExporting ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-800 dark:text-zinc-200 truncate">
                      {statusMessage}
                    </span>
                    <span className="font-mono-tabular text-[#B8862D] dark:text-[#D4A853] shrink-0">
                      {progressPct}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-[#0D0F14] overflow-hidden">
                    <div
                      className="h-full bg-[#C9963B] dark:bg-[#D4A853] transition-all duration-150"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={isCancelling}
                    className="w-full py-2.5 px-4 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-medium text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/5 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{t.cancelRender}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleStartBatchExport}
                  className="bayan-cta-anticipation w-full py-3 px-4 rounded-lg bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {t.generateVideoBtn} ({selectedFormats.length})
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Large, Spottable Rendered Results Showcase */}
          <div
            ref={resultsSectionRef}
            className="lg:col-span-8 rounded-2xl border-2 border-[#C9963B]/75 dark:border-[#D4A853]/75 bg-white dark:bg-[#14171F] p-5 md:p-7 space-y-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#C9963B]/15 dark:bg-[#D4A853]/15 text-[#B8862D] dark:text-[#D4A853] flex items-center justify-center">
                  <PlayCircle className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    {t.renderedResultsTitle} ({results.length})
                  </h2>
                </div>
              </div>
              {latestResult && (
                <span className="px-3 py-1 rounded-md bg-[#C9963B]/15 text-xs font-bold text-[#B8862D] dark:text-[#D4A853]">
                  {t.latestOutput}
                </span>
              )}
            </div>

            {(!latestResult ||
              (currentCoverage.missingSlides.length > 0 &&
                (latestResult.recitationCoverage?.reciterId !== currentCoverage.reciterId ||
                  latestResult.recitationCoverage?.missingSlides.length !==
                    currentCoverage.missingSlides.length))) && (
              <RecitationCoverageBanner coverage={currentCoverage} />
            )}

            {!latestResult ? (
              <div className="min-h-[460px] rounded-xl border-2 border-dashed border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F14] p-8 flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-[#C9963B]/15 text-[#B8862D] dark:text-[#D4A853] flex items-center justify-center">
                  <Film className="w-8 h-8" />
                </div>
                <div className="max-w-md space-y-2">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {t.readyToRenderTitle}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
                    {t.readyToRenderDesc}
                  </p>
                </div>
                {!isExporting && (
                  <button
                    type="button"
                    onClick={handleStartBatchExport}
                    className="bayan-cta-anticipation mt-2 px-6 py-3 rounded-lg bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] text-sm font-semibold inline-flex items-center gap-2 shadow-sm"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {t.generateVideoBtn} ({selectedFormats.length})
                    </span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {!isExporting && (
                  <PeakEndWinBadge
                    key={latestResult.url}
                    title={t.exportWinTitle}
                    description={t.exportWinDesc}
                  />
                )}
                {/* Featured Extra-Large Result Video Player */}
                <div className="rounded-xl border border-slate-200 dark:border-white/15 bg-slate-950 overflow-hidden shadow-lg">
                  <div className="px-3.5 py-2 bg-slate-50 dark:bg-[#181C26] border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono-tabular text-slate-600 dark:text-zinc-400 truncate">
                      {latestResult.width}×{latestResult.height}
                    </span>
                    <div
                      dir="ltr"
                      className="inline-flex items-center rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0D0F14] p-0.5 shrink-0"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setResultZoom((z) => Math.max(0.75, Math.round((z - 0.25) * 100) / 100))
                        }
                        disabled={resultZoom <= 0.75}
                        aria-label={t.zoomOut}
                        className="bayan-squash-press w-7 h-7 rounded-md flex items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#1E2330] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                      >
                        <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span
                        className={`px-2 text-xs font-medium min-w-[48px] text-center ${
                          Math.abs(resultZoom - 1) > 0.01
                            ? 'font-mono-tabular text-[#8C6114] dark:text-[#D4A853]'
                            : 'text-slate-700 dark:text-zinc-200'
                        }`}
                      >
                        {Math.abs(resultZoom - 1) < 0.01
                          ? t.zoomFit
                          : `${Math.round(resultZoom * 100)}%`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setResultZoom((z) => Math.min(2.5, Math.round((z + 0.25) * 100) / 100))
                        }
                        disabled={resultZoom >= 2.5}
                        aria-label={t.zoomIn}
                        className="bayan-squash-press w-7 h-7 rounded-md flex items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-[#1E2330] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                      >
                        <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      {Math.abs(resultZoom - 1) > 0.01 && (
                        <button
                          type="button"
                          onClick={() => setResultZoom(1)}
                          aria-label={t.zoomReset}
                          className="bayan-squash-press w-7 h-7 rounded-md flex items-center justify-center text-[#8C6114] dark:text-[#D4A853] hover:bg-[#C9963B]/15 dark:hover:bg-[#D4A853]/15 transition-colors"
                        >
                          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="w-full h-[440px] sm:h-[520px] xl:h-[600px] bg-black">
                    <RenderedVideoPlayer
                      src={latestResult.url}
                      loadingLabel={t.loadingVideo}
                      zoomScale={resultZoom}
                    />
                  </div>
                  {latestResult.recitationCoverage &&
                    latestResult.recitationCoverage.missingSlides.length > 0 && (
                      <div className="p-3.5 bg-white dark:bg-[#181C26] border-t border-slate-200 dark:border-white/10">
                        <RecitationCoverageBanner coverage={latestResult.recitationCoverage} />
                      </div>
                    )}
                  <div className="p-4 sm:p-5 bg-white dark:bg-[#181C26] border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-base font-semibold text-slate-900 dark:text-white truncate">
                        {latestResult.fileName}
                      </div>
                      <div className="text-xs font-mono-tabular text-slate-600 dark:text-zinc-300 mt-1">
                        {latestResult.width}×{latestResult.height} ·{' '}
                        {latestResult.durationSec.toFixed(1)}s ·{' '}
                        {(latestResult.blob.size / (1024 * 1024)).toFixed(2)} MB
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={latestResult.url}
                        download={latestResult.fileName}
                        className="bayan-cta-anticipation flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] text-sm font-semibold shadow-sm whitespace-nowrap"
                      >
                        <Download className="w-4 h-4" />
                        <span>{t.downloadVideo}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleShareResult(latestResult)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-lg border border-slate-300 dark:border-white/15 text-slate-800 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] text-sm font-medium transition-colors whitespace-nowrap"
                      >
                        <Share2 className="w-4 h-4" aria-hidden="true" />
                        <span>{shareFeedback || t.shareVideoBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveResult(0)}
                        aria-label={`Remove ${latestResult.fileName}`}
                        className="p-3 rounded-lg border border-slate-200 dark:border-white/15 text-slate-500 dark:text-zinc-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Attribution & Ready-to-Paste Video Caption Credits */}
                <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0D0F14] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                      {t.creditsCaptionTitle}
                    </h3>
                    <button
                      type="button"
                      onClick={handleCopyCaption}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#14171F] text-xs font-medium text-slate-800 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] transition-colors whitespace-nowrap"
                    >
                      {captionCopied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{captionCopied ? t.captionCopiedMsg : t.copyCaptionBtn}</span>
                    </button>
                  </div>
                  <pre className="text-[11px] leading-relaxed text-slate-600 dark:text-zinc-300 whitespace-pre-wrap font-sans select-all bg-white dark:bg-[#14171F] rounded-lg border border-slate-200 dark:border-white/10 p-3">
                    {creditsCaptionText}
                  </pre>
                </div>

                {/* Gentle Share-to-Support Prompt (Zero Ads, Zero Paywalls) */}
                <SupportShareCard language={language} />

                {/* Additional Rendered Videos */}
                {previousResults.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    {previousResults.map((res, idx) => (
                      <div
                        key={`${res.url}-${idx}`}
                        className="rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#0D0F14] overflow-hidden flex flex-col shadow-sm"
                      >
                        <div className="bg-black h-64 flex items-center justify-center overflow-hidden">
                          <RenderedVideoPlayer src={res.url} loadingLabel={t.loadingVideo} />
                        </div>
                        <div className="p-3.5 space-y-2.5 border-t border-slate-200 dark:border-white/10">
                          {res.recitationCoverage && res.recitationCoverage.missingSlides.length > 0 && (
                            <RecitationCoverageBanner coverage={res.recitationCoverage} compact />
                          )}
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                {res.fileName}
                              </div>
                              <div className="text-[11px] font-mono-tabular text-slate-600 dark:text-zinc-400 mt-0.5">
                                {res.width}×{res.height} ·{' '}
                                {(res.blob.size / (1024 * 1024)).toFixed(2)} MB
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <a
                                href={res.url}
                                download={res.fileName}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] text-xs font-semibold transition-colors whitespace-nowrap"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>{t.downloadVideo}</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => handleShareResult(res)}
                                aria-label={t.shareVideoBtn}
                                className="p-2 rounded-lg border border-slate-200 dark:border-white/15 text-slate-600 dark:text-zinc-300 hover:border-[#B8862D] dark:hover:border-[#D4A853] transition-colors"
                              >
                                <Share2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemoveResult(idx + 1)}
                                aria-label={`Remove ${res.fileName}`}
                                className="p-2 rounded-lg border border-slate-200 dark:border-white/15 text-slate-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};
