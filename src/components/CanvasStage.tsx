import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Wand2,
  Flag,
  Loader2,
  Mic,
  ChevronDown,
  ZoomIn,
  ZoomOut,
  Maximize2,
  AlertTriangle,
} from 'lucide-react';
import { QuranSlide, StudioProject } from '../../types';
import { resolveDimensions } from '../data/formats';
import {
  analyzeReciterCoverage,
  buildReciterSelectOptions,
} from '../data/quranLibrary';
import {
  getActiveSlideAtTime,
  getTotalDuration,
  renderStudioFrame,
} from '../services/canvasRenderer';
import {
  DecodedSlideAudio,
  getDecodedSlideAudio,
  getOrDecodeAudioBuffer,
  getSharedAudioContext,
  isFullSurahMp3QuranUrl,
  isSlideAudioMarkedUnavailable,
} from '../services/audioTiming';
import { AppLanguage, Translations } from '../data/i18n';
import { ScrollFadeSelect, ScrollFadeSelectOption } from './ScrollFadeSelect';
import { BufferedNumberInput } from './BufferedNumberInput';

interface CanvasStageProps {
  project: StudioProject;
  bgImage: HTMLImageElement | null;
  bgVideo: HTMLVideoElement | null;
  bgPosterImage?: HTMLImageElement | null;
  watermarkImage?: HTMLImageElement | null;
  isBgImageLoading?: boolean;
  isBgVideoLoading?: boolean;
  bgVideoError?: boolean;
  activeSlideIndex: number;
  isSyncingAudio: boolean;
  language: AppLanguage;
  onSelectSlideIndex: (idx: number) => void;
  onAddCustomSlide: () => void;
  onDeleteSlide: (idx: number) => void;
  onUpdateSlideDuration: (idx: number, dur: number) => void;
  onChangeReciter: (reciterId: string) => void;
  onSyncReciterDurations: () => void;
  animationPreviewNonce?: number;
  t: Translations;
}

function formatClock(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  project,
  bgImage,
  bgVideo,
  bgPosterImage = null,
  watermarkImage = null,
  isBgImageLoading = false,
  isBgVideoLoading = false,
  bgVideoError = false,
  activeSlideIndex,
  isSyncingAudio,
  language,
  onSelectSlideIndex,
  onAddCustomSlide,
  onDeleteSlide,
  onUpdateSlideDuration,
  onChangeReciter,
  onSyncReciterDurations,
  animationPreviewNonce = 0,
  t,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isAudioBuffering, setIsAudioBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const currentTimeRef = useRef(0);
  const lastUiTimeCommitRef = useRef(0);
  const lastUiSlideIdxRef = useRef(-1);
  const renderFrameAtTimeRef = useRef<((timeSec: number, playing: boolean) => void) | null>(null);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [fontsReady, setFontsReady] = useState(0);
  const [stageBounds, setStageBounds] = useState({ width: 640, height: 480 });
  const [zoomScale, setZoomScale] = useState(1);
  const [zoomMenuOpen, setZoomMenuOpen] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const zoomMenuRef = useRef<HTMLDivElement | null>(null);
  const panOriginRef = useRef<{ x: number; y: number; scrollLeft: number; scrollTop: number } | null>(null);

  const reciterOptions = useMemo<ScrollFadeSelectOption[]>(
    () => buildReciterSelectOptions(),
    []
  );

  const recitationCoverage = useMemo(
    () =>
      analyzeReciterCoverage(
        project.slides,
        project.audio.reciterId,
        project.audio.mode
      ),
    [project.slides, project.audio.reciterId, project.audio.mode]
  );

  const missingSlideIdSet = useMemo(
    () => new Set(recitationCoverage.missingSlides.map((m) => m.slideId)),
    [recitationCoverage.missingSlides]
  );

  useEffect(() => {
    if (typeof document === 'undefined' || !document.fonts) return;
    let cancelled = false;
    const arabicFont = project.typography.arabicFont;
    const transFont = project.typography.translationFont;

    Promise.allSettled([
      document.fonts.load(`400 32px "${arabicFont}"`),
      document.fonts.load(`700 32px "${arabicFont}"`),
      document.fonts.load(`400 20px "${transFont}"`),
      document.fonts.load(`600 20px "${transFont}"`),
      document.fonts.load(`500 20px "Plus Jakarta Sans"`),
      document.fonts.load(`600 20px "Plus Jakarta Sans"`),
      document.fonts.load(`600 20px "Noto Naskh Arabic"`),
      document.fonts.load(`700 20px "Noto Naskh Arabic"`),
      document.fonts.ready,
    ]).then(() => {
      if (!cancelled) {
        setFontsReady((n) => n + 1);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [project.typography.arabicFont, project.typography.translationFont]);

  const totalDuration = getTotalDuration(project.slides);
  const { width: targetW, height: targetH, format } = resolveDimensions(
    project.formatId,
    project.customWidth,
    project.customHeight,
    1
  );

  // Compute cumulative start/end timestamps for every slide
  const slideRanges = useMemo(() => {
    let acc = 0;
    return project.slides.map((s) => {
      const dur = Math.max(0.5, s.durationSec || 5);
      const start = acc;
      const end = acc + dur;
      acc = end;
      return { start, end, dur };
    });
  }, [project.slides]);

  const slidesRef = useRef(project.slides);
  slidesRef.current = project.slides;
  const slideRangesRef = useRef(slideRanges);
  slideRangesRef.current = slideRanges;
  const totalDurationRef = useRef(totalDuration);
  totalDurationRef.current = totalDuration;
  const activeSlideIndexRef = useRef(activeSlideIndex);
  activeSlideIndexRef.current = activeSlideIndex;
  const bgKindRef = useRef(project.background.kind);
  bgKindRef.current = project.background.kind;
  const bgVideoRef = useRef(bgVideo);
  bgVideoRef.current = bgVideo;

  // Measure available stage container so canvas scales up cleanly to maximum available size
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateBounds = () => {
      const isDesktop = window.innerWidth >= 1024;
      const rect = el.getBoundingClientRect();
      const padX = isDesktop ? 16 : 10;
      const padY = isDesktop ? 16 : 10;
      const nextW = Math.round(Math.max(260, rect.width - padX));
      const nextH = isDesktop
        ? Math.round(Math.max(260, rect.height - padY))
        : Math.min(540, Math.max(220, Math.round(window.innerHeight * 0.58)));
      setStageBounds((prev) =>
        prev.width === nextW && prev.height === nextH ? prev : { width: nextW, height: nextH }
      );
    };

    updateBounds();
    const observer = new ResizeObserver(updateBounds);
    observer.observe(el);
    window.addEventListener('resize', updateBounds);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateBounds);
    };
  }, []);

  // Compute CSS display dimensions preserving exact video aspect ratio & zoom scale
  const aspect = targetW / targetH;
  let fitW = stageBounds.width;
  let fitH = fitW / aspect;
  if (fitH > stageBounds.height) {
    fitH = stageBounds.height;
    fitW = fitH * aspect;
  }
  const displayW = fitW * zoomScale;
  const displayH = fitH * zoomScale;

  const updateZoom = useCallback((next: number) => {
    const clamped = Math.round(Math.max(0.5, Math.min(3, next)) * 100) / 100;
    setZoomScale(clamped);
  }, []);

  // Close zoom preset popover on outside click or Escape
  useEffect(() => {
    if (!zoomMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (zoomMenuRef.current && !zoomMenuRef.current.contains(e.target as Node)) {
        setZoomMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [zoomMenuOpen]);

  // Ctrl/Cmd + Wheel zoom inside canvas viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.15 : -0.15;
      setZoomScale((prev) => Math.round(Math.max(0.5, Math.min(3, prev + delta)) * 100) / 100);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // Clamp currentTime if slides shorten
  useEffect(() => {
    if (currentTime > totalDuration) {
      currentTimeRef.current = 0;
      setCurrentTime(0);
    }
  }, [totalDuration, currentTime]);

  // Jump time cleanly to exact start of clicked slide in timeline
  const jumpToSlide = (idx: number) => {
    onSelectSlideIndex(idx);
    const range = slideRanges[idx];
    const targetTime = range ? range.start : 0;
    currentTimeRef.current = targetTime;
    setCurrentTime(targetTime);
    if (
      (project.background.kind === 'video' || project.background.kind === 'custom-video') &&
      bgVideo &&
      Number.isFinite(bgVideo.duration) &&
      bgVideo.duration > 0.1
    ) {
      try {
        bgVideo.currentTime = targetTime % bgVideo.duration;
      } catch {
        // ignore seek error
      }
    }
    if (isPlaying) {
      setSeekRevision((r) => r + 1);
    }
  };

  // Tap-to-Sync: mark current playhead time with 10ms precision as end of active slide & start of next
  const activeAtPlayhead = getActiveSlideAtTime(project.slides, currentTime);

  const handleMarkBoundary = useCallback(() => {
    const nowT = currentTimeRef.current;
    const slides = slidesRef.current;
    const ranges = slideRangesRef.current;
    const active = getActiveSlideAtTime(slides, nowT);
    const idx = active.slideIndex;
    if (idx < 0 || idx >= slides.length) return;
    const slideStart = ranges[idx]?.start ?? 0;
    const newDur = Math.max(0.5, Math.round((nowT - slideStart) * 100) / 100);
    onUpdateSlideDuration(idx, newDur);
    if (idx + 1 < slides.length) {
      onSelectSlideIndex(idx + 1);
    }
  }, [onSelectSlideIndex, onUpdateSlideDuration]);

  // Keyboard shortcuts: 'M' marks ayah boundary while playing, Space toggles play/pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('[aria-modal="true"]:not([aria-hidden="true"])')) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const role = target?.getAttribute?.('role');
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (
        e.code === 'Space' &&
        tag !== 'BUTTON' &&
        tag !== 'A' &&
        tag !== 'SUMMARY' &&
        role !== 'button' &&
        role !== 'option' &&
        role !== 'combobox'
      ) {
        e.preventDefault();
        if (!isPlaying && currentTimeRef.current >= totalDuration - 0.05) {
          currentTimeRef.current = 0;
          setCurrentTime(0);
        }
        setIsPlaying((p) => !p);
        return;
      }

      if (e.key.toLowerCase() === 'm' && isPlaying) {
        e.preventDefault();
        handleMarkBoundary();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPlaying, totalDuration, handleMarkBoundary]);

  // Hardware-locked Web Audio scheduler & clock (identical timing model to videoExporter.ts)
  const [seekRevision, setSeekRevision] = useState(0);
  const masterGainRef = useRef<GainNode | null>(null);
  const activeAudioNodesRef = useRef<AudioBufferSourceNode[]>([]);
  const scheduledSlidesRef = useRef<Set<number>>(new Set());
  const scheduleAheadRef = useRef<((fromIdx: number) => void) | null>(null);
  const playbackSessionRef = useRef<{
    id: number;
    anchorAudioTime: number | null;
    anchorProjectTime: number;
  }>({ id: 0, anchorAudioTime: null, anchorProjectTime: 0 });

  const stopScheduledWebAudio = useCallback(() => {
    playbackSessionRef.current.id += 1;
    playbackSessionRef.current.anchorAudioTime = null;
    scheduleAheadRef.current = null;
    scheduledSlidesRef.current.clear();
    for (const src of activeAudioNodesRef.current) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // ignore stopped source
      }
    }
    activeAudioNodesRef.current = [];
  }, []);

  const ensureMasterGain = useCallback((ctx: AudioContext): GainNode => {
    if (!masterGainRef.current || masterGainRef.current.context !== ctx) {
      const gain = ctx.createGain();
      gain.connect(ctx.destination);
      masterGainRef.current = gain;
    }
    const targetGain =
      audioMuted || project.audio.mode === 'none'
        ? 0
        : Math.max(0, Math.min(1, project.audio.volume));
    try {
      masterGainRef.current.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.012);
    } catch {
      masterGainRef.current.gain.value = targetGain;
    }
    return masterGainRef.current;
  }, [audioMuted, project.audio.mode, project.audio.volume]);

  // Smooth real-time volume/mute response without interrupting playback
  useEffect(() => {
    const ctx = getSharedAudioContext();
    if (!ctx || !masterGainRef.current || masterGainRef.current.context !== ctx) return;
    const targetGain =
      audioMuted || project.audio.mode === 'none'
        ? 0
        : Math.max(0, Math.min(1, project.audio.volume));
    try {
      masterGainRef.current.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.012);
    } catch {
      masterGainRef.current.gain.value = targetGain;
    }
  }, [audioMuted, project.audio.mode, project.audio.volume]);

  // Background pre-decode active + upcoming slides so Play & transitions are smooth
  // without downloading/decoding full-surah MP3Quran audio while simply browsing reciters.
  const lookaheadCount = isPlaying ? 3 : 2;
  const lookaheadSignature = useMemo(() => {
    if (project.audio.mode === 'custom') return `custom:${project.audio.customAudioUrl || ''}`;
    if (project.audio.mode !== 'reciter') return 'none';
    const idx = Math.max(0, activeAtPlayhead.slideIndex);
    return project.slides
      .slice(idx, idx + lookaheadCount)
      .map(
        (s) =>
          `${s.audioUrl || ''}|${s.audioStartSec ?? ''}|${s.audioEndSec ?? ''}|${(
            s.extraAudioUrls || []
          ).join(',')}`
      )
      .join(';');
  }, [
    project.audio.mode,
    project.audio.customAudioUrl,
    project.slides,
    activeAtPlayhead.slideIndex,
    lookaheadCount,
  ]);

  useEffect(() => {
    if (project.audio.mode === 'custom' && project.audio.customAudioUrl) {
      if (isPlaying) {
        void getOrDecodeAudioBuffer(project.audio.customAudioUrl);
      }
      return;
    }
    if (project.audio.mode !== 'reciter') return;
    const idx = Math.max(0, activeAtPlayhead.slideIndex);
    const lookaheadSlides = project.slides.slice(idx, idx + lookaheadCount);
    for (const slide of lookaheadSlides) {
      if (!slide.audioUrl || isSlideAudioMarkedUnavailable(slide)) continue;
      // Full-surah MP3Quran clips can trigger large downloads on static hosts; wait until Play
      if (!isPlaying && isFullSurahMp3QuranUrl(slide.audioUrl)) continue;
      void getDecodedSlideAudio(slide);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookaheadSignature, isPlaying, project.audio.mode, project.audio.customAudioUrl]);

  // Stop Web Audio on unmount
  useEffect(() => {
    return () => {
      stopScheduledWebAudio();
    };
  }, [stopScheduledWebAudio]);

  // Sync background video element during playback and keep looping cleanly until finish
  useEffect(() => {
    if (
      (project.background.kind === 'video' || project.background.kind === 'custom-video') &&
      bgVideo
    ) {
      bgVideo.muted = true;
      bgVideo.loop = true;

      const handleVideoEnded = () => {
        if (!isPlaying) return;
        try {
          bgVideo.currentTime = 0;
        } catch {
          // ignore seek error
        }
        bgVideo.play().catch(() => {});
      };

      if (isPlaying) {
        bgVideo.addEventListener('ended', handleVideoEnded);
        bgVideo.play().catch(() => {});
      } else {
        bgVideo.pause();
      }

      return () => {
        bgVideo.removeEventListener('ended', handleVideoEnded);
      };
    }
  }, [isPlaying, project.background.kind, bgVideo]);

  // Unified sample-accurate Web Audio session + RAF visual clock
  const audioScheduleSignature = useMemo(() => {
    if (project.audio.mode === 'custom') {
      return `custom:${project.audio.customAudioUrl || ''}`;
    }
    if (project.audio.mode === 'none') return 'none';
    return project.slides
      .map(
        (s) =>
          `${s.id}|${s.audioUrl || ''}|${(s.extraAudioUrls || []).join(',')}|${
            s.audioMergeRange ? s.audioMergeRange.join('-') : ''
          }|${s.audioStartSec ?? ''}|${s.audioEndSec ?? ''}|${s.durationSec}`
      )
      .join(';');
  }, [project.audio.mode, project.audio.customAudioUrl, project.slides]);

  useEffect(() => {
    if (!isPlaying) {
      stopScheduledWebAudio();
      setIsAudioBuffering(false);
      return;
    }

    let cancelled = false;
    let rafId = 0;
    const sessionId = playbackSessionRef.current.id + 1;
    playbackSessionRef.current.id = sessionId;
    playbackSessionRef.current.anchorAudioTime = null;
    const startProjectTime = Math.max(
      0,
      Math.min(totalDurationRef.current, currentTimeRef.current)
    );
    playbackSessionRef.current.anchorProjectTime = startProjectTime;

    const audioCtx = getSharedAudioContext();

    const startVisualLoop = (
      mode: 'webaudio' | 'perf',
      ctxForClock: AudioContext | null,
      anchorAudioTime: number,
      anchorProjectTime: number
    ) => {
      const startPerf = performance.now();
      lastUiTimeCommitRef.current = startPerf;
      lastUiSlideIdxRef.current = getActiveSlideAtTime(slidesRef.current, anchorProjectTime).slideIndex;
      const tick = (now: number) => {
        if (cancelled || playbackSessionRef.current.id !== sessionId) return;

        const currentBgKind = bgKindRef.current;
        const currentBgVideo = bgVideoRef.current;
        if (
          (currentBgKind === 'video' || currentBgKind === 'custom-video') &&
          currentBgVideo &&
          (currentBgVideo.ended || (currentBgVideo.paused && currentBgVideo.readyState >= 2))
        ) {
          currentBgVideo.loop = true;
          if (currentBgVideo.ended) {
            try {
              currentBgVideo.currentTime = 0;
            } catch {
              // ignore seek error
            }
          }
          currentBgVideo.play().catch(() => {});
        }

        const next =
          mode === 'webaudio' && ctxForClock && ctxForClock.state === 'running'
            ? anchorProjectTime + Math.max(0, ctxForClock.currentTime - anchorAudioTime)
            : anchorProjectTime + Math.max(0, (now - startPerf) / 1000);

        if (next >= totalDurationRef.current) {
          stopScheduledWebAudio();
          currentTimeRef.current = 0;
          setCurrentTime(0);
          renderFrameAtTimeRef.current?.(0, false);
          setIsPlaying(false);
          return;
        }

        currentTimeRef.current = next;
        renderFrameAtTimeRef.current?.(next, true);

        const activeSlideIdx = getActiveSlideAtTime(slidesRef.current, next).slideIndex;
        if (
          activeSlideIdx !== lastUiSlideIdxRef.current ||
          now - lastUiTimeCommitRef.current >= 85
        ) {
          lastUiSlideIdxRef.current = activeSlideIdx;
          lastUiTimeCommitRef.current = now;
          setCurrentTime(next);
        }

        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    const bootPlayback = async () => {
      if (project.audio.mode === 'none' || !audioCtx) {
        startVisualLoop('perf', null, 0, startProjectTime);
        return;
      }

      if (audioCtx.state === 'suspended') {
        await audioCtx.resume().catch(() => {});
      }
      if (cancelled || playbackSessionRef.current.id !== sessionId) return;

      const masterGain = ensureMasterGain(audioCtx);

      if (project.audio.mode === 'custom' && project.audio.customAudioUrl) {
        setIsAudioBuffering(true);
        const buf = await getOrDecodeAudioBuffer(project.audio.customAudioUrl, audioCtx);
        setIsAudioBuffering(false);
        if (cancelled || playbackSessionRef.current.id !== sessionId) return;

        const baseAudioTime = audioCtx.currentTime + 0.02;
        playbackSessionRef.current.anchorAudioTime = baseAudioTime;
        playbackSessionRef.current.anchorProjectTime = startProjectTime;

        if (buf && buf.duration > 0) {
          const src = audioCtx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          const gainNode = audioCtx.createGain();
          src.connect(gainNode);
          gainNode.connect(masterGain);

          // Let loop run continuously; stopScheduledWebAudio() halts it cleanly when tick() crosses totalDurationRef.current
          // so tapping 'M' to adjust slide boundaries during playback causes zero audio stutter or restart.
          const startOffset = startProjectTime % buf.duration;
          gainNode.gain.setValueAtTime(0.0001, baseAudioTime);
          gainNode.gain.linearRampToValueAtTime(1, baseAudioTime + 0.008);
          src.start(baseAudioTime, startOffset);
          activeAudioNodesRef.current.push(src);
        }

        startVisualLoop('webaudio', audioCtx, baseAudioTime, startProjectTime);
        return;
      }

      // Reciter mode: decode starting slide before anchoring clock so frame 0 and audio sample 0 lock together
      const currentSlides = slidesRef.current;
      const startActive = getActiveSlideAtTime(currentSlides, startProjectTime);
      const startSlide = startActive.slide;
      if (startSlide?.audioUrl && !isSlideAudioMarkedUnavailable(startSlide)) {
        setIsAudioBuffering(true);
        await getDecodedSlideAudio(startSlide, audioCtx);
        setIsAudioBuffering(false);
        if (cancelled || playbackSessionRef.current.id !== sessionId) return;
      }

      const baseAudioTime = audioCtx.currentTime + 0.02;
      playbackSessionRef.current.anchorAudioTime = baseAudioTime;
      playbackSessionRef.current.anchorProjectTime = startProjectTime;

      const scheduleSlideBuffer = (idx: number, decoded: DecodedSlideAudio) => {
        if (cancelled || playbackSessionRef.current.id !== sessionId) return;
        const slide = slidesRef.current[idx];
        const range = slideRangesRef.current[idx];
        if (!slide || !range || range.end <= startProjectTime) return;

        const { buf, bufferOffsetSec } = decoded;
        const nowProjectTime =
          startProjectTime + Math.max(0, audioCtx.currentTime - baseAudioTime);
        const effectiveProjectStart = Math.max(range.start, nowProjectTime);
        if (effectiveProjectStart >= range.end - 0.015) return;

        const offsetIntoSlide = effectiveProjectStart - range.start;
        const hasSlice =
          typeof slide.audioStartSec === 'number' &&
          typeof slide.audioEndSec === 'number' &&
          slide.audioEndSec > slide.audioStartSec;

        let localSliceStart = hasSlice
          ? Math.max(0, slide.audioStartSec! - bufferOffsetSec)
          : 0;
        let localSliceEnd = hasSlice
          ? Math.min(buf.duration, slide.audioEndSec! - bufferOffsetSec)
          : buf.duration;

        if (slide.audioMergeRange) {
          const span = Math.max(0.1, localSliceEnd - localSliceStart);
          const nextStart = localSliceStart + span * slide.audioMergeRange[0];
          const nextEnd = localSliceStart + span * slide.audioMergeRange[1];
          localSliceStart = nextStart;
          localSliceEnd = Math.max(nextStart + 0.1, nextEnd);
        }

        const audioOffset = localSliceStart + offsetIntoSlide;
        const remainingSlideDur = range.end - effectiveProjectStart;
        const remainingAudioAvail = Math.max(0, Math.min(buf.duration, localSliceEnd) - audioOffset);
        const playDur = Math.min(remainingSlideDur, remainingAudioAvail);

        if (playDur <= 0.015 || audioOffset >= buf.duration) return;

        const when = Math.max(
          audioCtx.currentTime + 0.004,
          baseAudioTime + (effectiveProjectStart - startProjectTime)
        );
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const gainNode = audioCtx.createGain();
        src.connect(gainNode);
        gainNode.connect(masterGain);

        const fadeIn = Math.min(0.005, playDur * 0.15);
        const fadeOut = Math.min(0.006, playDur * 0.2);
        gainNode.gain.setValueAtTime(0.0001, when);
        gainNode.gain.linearRampToValueAtTime(1, when + fadeIn);
        if (playDur > fadeIn + fadeOut) {
          gainNode.gain.setValueAtTime(1, when + playDur - fadeOut);
          gainNode.gain.linearRampToValueAtTime(0.0001, when + playDur);
        }

        src.onended = () => {
          src.disconnect();
          gainNode.disconnect();
          const list = activeAudioNodesRef.current;
          const pos = list.indexOf(src);
          if (pos !== -1) list.splice(pos, 1);
        };
        src.start(when, audioOffset, playDur);
        activeAudioNodesRef.current.push(src);
      };

      // Rolling lookahead scheduler: keep only upcoming ~35s (or next 3 slides) decoded & pinned
      // so playing a long Surah like Al-Baqarah uses ~5–10 MB RAM instead of 1+ GB.
      const scheduledSet = new Set<number>();
      scheduledSlidesRef.current = scheduledSet;
      let schedulingInFlight = false;
      let requestedFromIdx = Math.max(0, startActive.slideIndex);

      const pumpScheduleWindow = async (fromIdx: number) => {
        if (cancelled || playbackSessionRef.current.id !== sessionId) return;
        requestedFromIdx = Math.max(requestedFromIdx, fromIdx);
        if (schedulingInFlight) return;
        schedulingInFlight = true;
        try {
          let cursor = Math.max(0, startActive.slideIndex);
          while (!cancelled && playbackSessionRef.current.id === sessionId) {
            const targetStart = Math.max(cursor, requestedFromIdx);
            const slidesSnapshot = slidesRef.current;
            const rangesSnapshot = slideRangesRef.current;
            const nowProjectTime =
              startProjectTime + Math.max(0, audioCtx.currentTime - baseAudioTime);
            const horizonTime = nowProjectTime + 35;

            let scheduledAny = false;
            for (let i = targetStart; i < slidesSnapshot.length; i++) {
              if (cancelled || playbackSessionRef.current.id !== sessionId) break;
              const range = rangesSnapshot[i];
              if (!range) break;
              if (i > targetStart + 2 && range.start > horizonTime) break;
              if (scheduledSet.has(i) || range.end <= nowProjectTime + 0.01) continue;
              scheduledSet.add(i);
              scheduledAny = true;
              const slide = slidesSnapshot[i];
              if (!slide.audioUrl || isSlideAudioMarkedUnavailable(slide)) continue;
              const decoded = await getDecodedSlideAudio(slide, audioCtx);
              if (cancelled || playbackSessionRef.current.id !== sessionId) break;
              if (decoded) {
                scheduleSlideBuffer(i, decoded);
              }
            }
            if (!scheduledAny) break;
            cursor = targetStart;
            if (requestedFromIdx <= targetStart) break;
          }
        } finally {
          schedulingInFlight = false;
        }
      };

      scheduleAheadRef.current = (fromIdx: number) => {
        void pumpScheduleWindow(fromIdx);
      };

      // Start sample-locked RAF clock immediately while scheduling the near-term playback window
      startVisualLoop('webaudio', audioCtx, baseAudioTime, startProjectTime);
      void pumpScheduleWindow(Math.max(0, startActive.slideIndex));
    };

    void bootPlayback();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      stopScheduledWebAudio();
      setIsAudioBuffering(false);
    };
  }, [
    isPlaying,
    seekRevision,
    audioScheduleSignature,
    project.audio.mode,
    project.audio.customAudioUrl,
    ensureMasterGain,
    stopScheduledWebAudio,
  ]);

  // Keep the rolling playback audio window topped up smoothly as the playhead advances
  useEffect(() => {
    if (isPlaying && scheduleAheadRef.current) {
      scheduleAheadRef.current(Math.max(0, activeAtPlayhead.slideIndex));
    }
  }, [isPlaying, activeAtPlayhead.slideIndex]);

  const drawFrameAtTime = useCallback(
    (timeSec: number, playing: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const previewScale = Math.min(
        1,
        (1280 * Math.max(1, zoomScale)) / Math.max(targetW, targetH)
      );
      const renderW = Math.round((targetW * previewScale) / 2) * 2;
      const renderH = Math.round((targetH * previewScale) / 2) * 2;

      if (canvas.width !== renderW || canvas.height !== renderH) {
        canvas.width = renderW;
        canvas.height = renderH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // When paused right at a slide boundary (slideElapsed === 0), preview at steady-state text opacity
      let previewTimeSec = timeSec;
      if (!playing) {
        const atBoundary = getActiveSlideAtTime(project.slides, timeSec);
        if (atBoundary.slide && atBoundary.slideElapsed < 0.01) {
          previewTimeSec =
            timeSec + Math.min(0.65, atBoundary.slideDuration * 0.35);
        }
      }

      renderStudioFrame({
        ctx,
        width: renderW,
        height: renderH,
        project,
        timeSec: previewTimeSec,
        totalDurationSec: totalDuration,
        bgImage,
        bgVideo,
        bgPosterImage,
        watermarkImage,
        showSafeZone,
        safeZoneType: format.safeZone,
      });
    },
    [
      project,
      totalDuration,
      bgImage,
      bgVideo,
      bgPosterImage,
      watermarkImage,
      showSafeZone,
      format.safeZone,
      targetW,
      targetH,
      zoomScale,
    ]
  );

  renderFrameAtTimeRef.current = drawFrameAtTime;

  // Render Canvas Preview whenever visual settings change or when scrubbing/paused
  useEffect(() => {
    drawFrameAtTime(currentTimeRef.current, isPlaying);
  }, [drawFrameAtTime, isPlaying, fontsReady]);

  // Redraw immediately when user seeks/clamps while paused (playback redraws directly in rAF)
  useEffect(() => {
    if (!isPlaying) {
      drawFrameAtTime(currentTimeRef.current, false);
    }
  }, [currentTime, isPlaying, drawFrameAtTime]);

  // One-shot live entrance preview on the main canvas when user picks or replays a text animation
  useEffect(() => {
    if (!animationPreviewNonce || isPlaying) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      drawFrameAtTime(currentTimeRef.current, false);
      return;
    }

    const idx = Math.max(0, Math.min(slideRangesRef.current.length - 1, activeSlideIndexRef.current));
    const range = slideRangesRef.current[idx];
    const slideStart = range?.start ?? 0;
    const slideDur = range?.dur ?? 4;
    const previewDur = Math.min(1.05, Math.max(0.65, slideDur * 0.55));
    const startMs = performance.now();
    let rafId = 0;
    let cancelled = false;

    const tick = (nowMs: number) => {
      if (cancelled) return;
      const elapsedSec = (nowMs - startMs) / 1000;
      if (elapsedSec >= previewDur) {
        renderFrameAtTimeRef.current?.(currentTimeRef.current, false);
        return;
      }
      renderFrameAtTimeRef.current?.(slideStart + elapsedSec, true);
      rafId = requestAnimationFrame(tick);
    };

    renderFrameAtTimeRef.current?.(slideStart, true);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [animationPreviewNonce, isPlaying, drawFrameAtTime]);

  return (
    <section className="w-full lg:flex-1 flex flex-col min-w-0 lg:min-h-0 bg-[#F4F5F7] dark:bg-[#0D0F14]">

      {/* Top Spec Readout & Quick Reciter Strip */}
      <div className="min-h-10 shrink-0 px-4 py-1.5 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D0F14] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-zinc-400">
        <div className="flex items-center gap-2.5 min-w-0 truncate">
          <span className="font-medium text-slate-900 dark:text-zinc-200 truncate">
            {format.name}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular text-slate-800 dark:text-zinc-300" dir="ltr">
            {targetW} × {targetH}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular" dir="ltr">
            {format.aspectRatioLabel}
          </span>
          <span aria-hidden="true" className="hidden xl:inline">
            ·
          </span>
          <span className="hidden xl:inline truncate">{format.platforms}</span>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <ScrollFadeSelect
            value={project.audio.reciterId}
            options={reciterOptions}
            onChange={onChangeReciter}
            ariaLabel={t.chooseReciter}
            prefixIcon={
              <Mic
                className="w-3.5 h-3.5 text-[#8C6114] dark:text-[#D4A853] shrink-0"
                aria-hidden="true"
              />
            }
            prefixLabel={t.chooseReciter}
            searchable
            searchPlaceholder={t.chooseReciter}
            variant="compact"
            align="end"
          />

          {recitationCoverage.isReciterMode && recitationCoverage.missingSlides.length > 0 && (
            <span
              title={`${recitationCoverage.reciterName} hasn't recorded ${recitationCoverage.missingSlides.length} slide(s) here (${recitationCoverage.missingSlides.map((m) => m.referenceLabel).slice(0, 5).join(', ')}${recitationCoverage.missingSlides.length > 5 ? '...' : ''})`}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-amber-500/40 bg-amber-500/10 text-[11px] font-medium text-amber-800 dark:text-amber-200 whitespace-nowrap"
            >
              <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>Not recorded: {recitationCoverage.missingSlides.length}</span>
            </span>
          )}

          {/* Stage Result Zoom Controls */}
          <div
            ref={zoomMenuRef}
            dir="ltr"
            className="relative inline-flex items-center rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#161922] p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => updateZoom(zoomScale - 0.25)}
              disabled={zoomScale <= 0.5}
              aria-label={t.zoomOut}
              className="bayan-squash-press w-7 h-7 rounded-md flex items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-[#1E2330] hover:text-slate-900 dark:hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
            >
              <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setZoomMenuOpen((o) => !o)}
              aria-haspopup="listbox"
              aria-expanded={zoomMenuOpen}
              aria-label={t.zoomReset}
              className={`px-2 h-7 rounded-md text-xs font-medium min-w-[54px] inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] ${
                Math.abs(zoomScale - 1) > 0.01
                  ? 'text-[#8C6114] dark:text-[#D4A853] bg-[#C9963B]/10 dark:bg-[#D4A853]/12'
                  : 'text-slate-700 dark:text-zinc-200 hover:bg-white dark:hover:bg-[#1E2330]'
              }`}
            >
              <span className={Math.abs(zoomScale - 1) < 0.01 ? '' : 'font-mono-tabular'}>
                {Math.abs(zoomScale - 1) < 0.01 ? t.zoomFit : `${Math.round(zoomScale * 100)}%`}
              </span>
              <ChevronDown className="w-3 h-3 opacity-70" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => updateZoom(zoomScale + 0.25)}
              disabled={zoomScale >= 3}
              aria-label={t.zoomIn}
              className="bayan-squash-press w-7 h-7 rounded-md flex items-center justify-center text-slate-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-[#1E2330] hover:text-slate-900 dark:hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
            >
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {Math.abs(zoomScale - 1) > 0.01 && (
              <button
                type="button"
                onClick={() => updateZoom(1)}
                aria-label={t.zoomReset}
                title={t.zoomFit}
                className="bayan-squash-press w-7 h-7 rounded-md flex items-center justify-center text-[#8C6114] dark:text-[#D4A853] hover:bg-[#C9963B]/15 dark:hover:bg-[#D4A853]/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}

            {zoomMenuOpen && (
              <div
                role="listbox"
                aria-label={t.zoomReset}
                className="bayan-dropdown-down absolute right-0 top-full mt-1.5 z-40 w-36 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#14171F] p-1 shadow-xl"
              >
                {[0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3].map((preset) => {
                  const selected = Math.abs(zoomScale - preset) < 0.01;
                  return (
                    <button
                      key={preset}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        updateZoom(preset);
                        setZoomMenuOpen(false);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center justify-between transition-colors ${
                        selected
                          ? 'bg-[#C9963B]/15 text-[#8C6114] dark:text-[#D4A853] font-semibold'
                          : 'text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/5'
                      }`}
                    >
                      {preset === 1 ? (
                        <span>
                          {t.zoomFit}{' '}
                          <span className="font-mono-tabular opacity-80">(100%)</span>
                        </span>
                      ) : (
                        <span className="font-mono-tabular">{Math.round(preset * 100)}%</span>
                      )}
                      {selected && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#C9963B] dark:bg-[#D4A853]" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowSafeZone((v) => !v)}
            className={`bayan-squash-press inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] ${
              showSafeZone
                ? 'bg-[#C9963B]/15 text-[#8C6114] dark:text-[#D4A853]'
                : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            {showSafeZone ? (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{t.safeZone}</span>
          </button>
        </div>
      </div>

      {/* Centered Aspect-Ratio Canvas Stage (Scrollable & Pannable when zoomed) */}
      <div
        ref={containerRef}
        onPointerDown={(e) => {
          if (zoomScale <= 1 || e.button !== 0 || !containerRef.current) return;
          setIsPanning(true);
          panOriginRef.current = {
            x: e.clientX,
            y: e.clientY,
            scrollLeft: containerRef.current.scrollLeft,
            scrollTop: containerRef.current.scrollTop,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!isPanning || !panOriginRef.current || !containerRef.current) return;
          const dx = e.clientX - panOriginRef.current.x;
          const dy = e.clientY - panOriginRef.current.y;
          containerRef.current.scrollLeft = panOriginRef.current.scrollLeft - dx;
          containerRef.current.scrollTop = panOriginRef.current.scrollTop - dy;
        }}
        onPointerUp={(e) => {
          if (!isPanning) return;
          setIsPanning(false);
          panOriginRef.current = null;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onPointerCancel={() => {
          setIsPanning(false);
          panOriginRef.current = null;
        }}
        className={`w-full lg:flex-1 lg:min-h-0 bg-slate-200/75 dark:bg-[#0A0C10] overflow-auto ${
          zoomScale > 1 ? (isPanning ? 'cursor-grabbing select-none' : 'cursor-grab') : ''
        }`}
      >
        <div className="min-w-full min-h-full flex items-center justify-center px-1.5 py-2 lg:p-2">
          <div
            style={{ width: `${Math.round(displayW)}px`, height: `${Math.round(displayH)}px` }}
            aria-busy={isBgVideoLoading || isBgImageLoading}
            className={`relative shadow-2xl ring-1 ring-black/15 dark:ring-white/15 bg-black overflow-hidden shrink-0 ${
              isPanning ? '' : 'transition-[width,height] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]'
            }`}
          >
            <canvas ref={canvasRef} className="w-full h-full block" />
            {(((project.background.kind === 'video' || project.background.kind === 'custom-video') &&
              (isBgVideoLoading || bgVideoError)) ||
              ((project.background.kind === 'photo' ||
                project.background.kind === 'custom-image') &&
                isBgImageLoading)) && (
              <div
                role="status"
                aria-live="polite"
                className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden bg-black/40"
              >
                {!bgVideoError && (
                  <span className="bayan-shimmer-sweep absolute inset-0 bg-gradient-to-r from-transparent via-[#D4A853]/20 to-transparent" />
                )}
                <div
                  className={`relative z-10 inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#0D0F14]/92 text-xs font-medium text-white shadow-xl ${
                    project.background.kind === 'video' || project.background.kind === 'custom-video'
                      ? 'px-4 py-2.5'
                      : 'p-3 rounded-full'
                  }`}
                >
                  {!bgVideoError && (
                    <Loader2
                      className="w-4 h-4 animate-spin text-[#D4A853] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  {(project.background.kind === 'video' ||
                    project.background.kind === 'custom-video') && (
                    <span>{bgVideoError ? t.videoLoadError : t.loadingVideo}</span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Transport & Playback Controls */}
      <div className="shrink-0 border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#12151C] px-3 sm:px-5 py-3 flex flex-col gap-3">
        <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            onClick={() => {
              if (!isPlaying && currentTime >= totalDuration - 0.05) {
                currentTimeRef.current = 0;
                setCurrentTime(0);
              }
              setIsPlaying((p) => !p);
            }}
            aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
            className="bayan-cta-anticipation w-10 h-10 rounded-lg bg-[#C9963B] dark:bg-[#D4A853] text-white dark:text-[#0D0F14] hover:bg-[#B5832E] dark:hover:bg-[#E0B96B] flex items-center justify-center shrink-0"
          >
            {isAudioBuffering ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              stopScheduledWebAudio();
              currentTimeRef.current = 0;
              setCurrentTime(0);
              onSelectSlideIndex(0);
              if (bgVideo) {
                try {
                  bgVideo.currentTime = 0;
                } catch {
                  // ignore seek error
                }
              }
            }}
            aria-label="Restart timeline"
            className="bayan-squash-press w-10 h-10 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>

          <div
            dir="ltr"
            className="font-mono-tabular text-[11px] sm:text-xs text-slate-700 dark:text-zinc-300 shrink-0 whitespace-nowrap px-1"
          >
            {formatClock(currentTime)} / {formatClock(totalDuration)}
          </div>

          <input
            type="range"
            min={0}
            max={totalDuration}
            step={0.05}
            value={currentTime}
            aria-label="Timeline playhead"
            onChange={(e) => {
              const targetT = parseFloat(e.target.value);
              setIsPlaying(false);
              stopScheduledWebAudio();
              currentTimeRef.current = targetT;
              setCurrentTime(targetT);
              if (
                (project.background.kind === 'video' || project.background.kind === 'custom-video') &&
                bgVideo &&
                Number.isFinite(bgVideo.duration) &&
                bgVideo.duration > 0.1
              ) {
                try {
                  bgVideo.currentTime = targetT % bgVideo.duration;
                } catch {
                  // ignore seek error
                }
              }
            }}
            className="flex-1 min-w-[72px] h-1.5 bg-slate-300 dark:bg-zinc-700 rounded-lg cursor-pointer"
          />

          {(isPlaying || project.audio.mode === 'custom') && (
            <button
              type="button"
              onClick={handleMarkBoundary}
              disabled={!isPlaying}
              className="bayan-cta-anticipation h-10 px-3 rounded-lg border border-[#B8862D]/50 dark:border-[#D4A853]/50 bg-[#C9963B]/10 text-[#B8862D] dark:text-[#D4A853] hover:bg-[#C9963B]/20 disabled:opacity-40 text-xs font-medium inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {activeAtPlayhead.slideIndex < project.slides.length - 1
                  ? t.markNextAyah
                  : t.setAyahEnd}
              </span>
            </button>
          )}

          {project.audio.mode === 'reciter' && (
            <button
              type="button"
              onClick={onSyncReciterDurations}
              disabled={isSyncingAudio}
              className="bayan-squash-press h-10 px-3 rounded-lg border border-slate-200 dark:border-white/15 text-slate-700 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] hover:text-[#B8862D] dark:hover:text-[#D4A853] disabled:opacity-50 text-xs font-medium inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
            >
              {isSyncingAudio ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isSyncingAudio ? t.syncing : t.syncToQari}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setAudioMuted((m) => !m)}
            aria-label={audioMuted ? 'Unmute preview audio' : 'Mute preview audio'}
            className="bayan-squash-press w-10 h-10 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
          >
            {audioMuted || project.audio.mode === 'none' ? (
              <VolumeX className="w-4 h-4 text-slate-500 dark:text-zinc-400" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#8C6114] dark:text-[#D4A853]" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Verse / Slide Timeline Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {project.slides.map((slide: QuranSlide, idx: number) => {
            const isSelected = idx === activeSlideIndex;
            const isPlayheadHere = idx === activeAtPlayhead.slideIndex;
            const range = slideRanges[idx];
            return (
              <div
                key={slide.id}
                className={`group flex items-center gap-2 px-3 py-2 rounded-lg border text-start shrink-0 transition-colors duration-150 ${
                  isSelected
                    ? 'bg-[#C9963B]/10 dark:bg-[#1B202C] border-[#B8862D] dark:border-[#D4A853] text-slate-900 dark:text-white'
                    : isPlayheadHere
                    ? 'bg-slate-100 dark:bg-[#171B24] border-slate-300 dark:border-white/25 text-slate-800 dark:text-zinc-200'
                    : 'bg-slate-50 dark:bg-[#151821] border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-white/20'
                }`}
              >
                <button
                  type="button"
                  onClick={() => jumpToSlide(idx)}
                  className="bayan-squash-press flex flex-col text-start min-w-[126px] max-w-[185px]"
                >
                  <span className="text-xs font-medium truncate flex items-center gap-1.5">
                    <span className="truncate">
                      {slide.referenceLabel || `Slide ${idx + 1}`}
                    </span>
                    {missingSlideIdSet.has(slide.id) && (
                      <span
                        title={
                          slide.audioUnavailableReason === 'surah-not-recorded'
                            ? 'Surah not recorded by this reciter'
                            : 'Verse not recorded / unavailable for this reciter'
                        }
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-[9px] font-semibold text-amber-700 dark:text-amber-300 shrink-0"
                      >
                        <VolumeX className="w-2.5 h-2.5" aria-hidden="true" />
                        <span>Not recorded</span>
                      </span>
                    )}
                  </span>
                  <span
                    dir="ltr"
                    className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono-tabular"
                  >
                    {formatClock(range?.start ?? 0)}–{formatClock(range?.end ?? 0)}
                  </span>
                </button>

                <div className="flex items-center gap-1" dir="ltr">
                  <BufferedNumberInput
                    min={0.5}
                    max={120}
                    step={0.1}
                    decimals={1}
                    value={slide.durationSec}
                    ariaLabel={`Duration in seconds for slide ${idx + 1}`}
                    onCommit={(nextDur) => onUpdateSlideDuration(idx, nextDur)}
                    className="w-14 bg-white dark:bg-[#0D0F14] border border-slate-200 dark:border-white/10 rounded px-1.5 py-0.5 text-[11px] font-mono-tabular text-slate-900 dark:text-zinc-200 text-center"
                  />
                  <span className="text-[10px] text-slate-500 dark:text-zinc-500 font-mono-tabular">
                    s
                  </span>
                  {project.slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteSlide(idx)}
                      aria-label={`Delete slide ${idx + 1}`}
                      className="p-1 text-slate-500 dark:text-zinc-400 hover:text-red-500 dark:hover:text-red-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B] rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={onAddCustomSlide}
            className="h-[52px] px-3 rounded-lg border border-dashed border-slate-300 dark:border-white/15 hover:border-[#8C6114] dark:hover:border-[#D4A853]/70 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:text-[#8C6114] dark:hover:text-[#D4A853] inline-flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9963B]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.addSlide}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
