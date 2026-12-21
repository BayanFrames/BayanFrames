import {
  DecodedSlideAudio,
  getAudioFetchCandidates,
  getDecodedSlideAudio,
  getOrDecodeAudioBuffer,
  isFullSurahMp3QuranUrl,
  isSlideAudioMarkedUnavailable,
  measureAudioBufferActiveWindow,
  refineMergedSubrangeWindow,
  refineMp3QuranSliceWindow,
  releaseAudioMemoryCaches,
} from './audioTiming';
import { StudioProject, VideoFormatId } from '../../types';
import { resolveDimensions } from '../data/formats';
import {
  analyzeReciterCoverage,
  RecitationCoverageReport,
} from '../data/quranLibrary';
import { getTotalDuration, renderStudioFrame } from './canvasRenderer';
import { sanitizeMediaUrl } from '../utils/safeUrl';
import { fixFragmentedMp4Metadata } from './mp4DurationFixer';
import { tryFastWebCodecsExport } from './fastMp4Exporter';

export type ExportCodecPreference = 'auto' | 'webm' | 'mp4';

export interface ExportJobOptions {
  project: StudioProject;
  formatId: VideoFormatId;
  qualityScale: 1 | 0.67; // 1 = full 1080p+, 0.67 = fast 720p
  codecPreference: ExportCodecPreference;
  bgImage: HTMLImageElement | null;
  bgVideo: HTMLVideoElement | null;
  bgPosterImage?: HTMLImageElement | null;
  watermarkImage?: HTMLImageElement | null;
  onProgress: (pct: number, statusText: string) => void;
  signal?: AbortSignal;
}

export interface ExportResult {
  blob: Blob;
  url: string;
  fileName: string;
  mimeType: string;
  extension: string;
  width: number;
  height: number;
  durationSec: number;
  recitationCoverage?: RecitationCoverageReport;
}

export function pickSupportedMimeType(pref: ExportCodecPreference): {
  mimeType: string;
  ext: string;
  supported: boolean;
} {
  const candidates =
    pref === 'mp4'
      ? [
          { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
          { mimeType: 'video/mp4', ext: 'mp4' },
          { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
          { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
          { mimeType: 'video/webm', ext: 'webm' },
        ]
      : pref === 'webm'
      ? [
          { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
          { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
          { mimeType: 'video/webm', ext: 'webm' },
        ]
      : [
          { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
          { mimeType: 'video/mp4', ext: 'mp4' },
          { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
          { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
          { mimeType: 'video/webm', ext: 'webm' },
        ];

  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mimeType)) {
      return { ...c, supported: true };
    }
  }
  return { mimeType: 'video/webm', ext: 'webm', supported: false };
}

const IS_LOW_MEMORY_DEVICE =
  typeof navigator !== 'undefined' &&
  (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') ||
    (typeof (navigator as Navigator & { deviceMemory?: number }).deviceMemory === 'number' &&
      (navigator as Navigator & { deviceMemory?: number }).deviceMemory! <= 4));

const MAX_CUSTOM_AUDIO_BYTES = (IS_LOW_MEMORY_DEVICE ? 18 : 45) * 1024 * 1024;

async function decodeAudioBuffer(
  ctx: AudioContext,
  url: string,
  signal?: AbortSignal
): Promise<AudioBuffer | null> {
  const sharedBuf = await getOrDecodeAudioBuffer(url, ctx, signal);
  if (sharedBuf && sharedBuf.sampleRate === ctx.sampleRate) {
    return sharedBuf;
  }

  const candidates = getAudioFetchCandidates(url);
  for (const fetchUrl of candidates) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (signal?.aborted) return null;
      try {
        const res = await fetch(fetchUrl, { signal });
        if (!res.ok) {
          if (res.status === 404 || res.status === 405 || res.status === 410 || res.status === 415) {
            break;
          }
          continue;
        }
        const contentLen = Number(res.headers.get('Content-Length') || 0);
        if (contentLen > MAX_CUSTOM_AUDIO_BYTES) {
          try {
            await res.body?.cancel();
          } catch {
            // ignore cancel error
          }
          throw new Error('Custom audio file is too large for browser memory. Please use a shorter or compressed MP3.');
        }
        const arr = await res.arrayBuffer();
        if (arr.byteLength > MAX_CUSTOM_AUDIO_BYTES) {
          throw new Error('Custom audio file is too large for browser memory. Please use a shorter or compressed MP3.');
        }
        return await ctx.decodeAudioData(arr);
      } catch (err: any) {
        if (err?.name === 'AbortError' || signal?.aborted) return null;
        if (typeof err?.message === 'string' && err.message.includes('too large')) {
          throw err;
        }
      }
    }
  }
  return null;
}

export async function exportProjectVideo(opts: ExportJobOptions): Promise<ExportResult> {
  const {
    project,
    formatId,
    qualityScale,
    codecPreference,
    bgImage,
    bgVideo,
    bgPosterImage = null,
    watermarkImage,
    onProgress,
    signal,
  } = opts;

  const isVideoBg = project.background.kind === 'video' || project.background.kind === 'custom-video';
  const canTryWebCodecs =
    codecPreference !== 'webm' &&
    !isVideoBg &&
    typeof VideoEncoder === 'function' &&
    typeof VideoFrame === 'function';

  if (typeof MediaRecorder === 'undefined' && !canTryWebCodecs) {
    throw new Error('Your browser does not support video export.');
  }

  const { width, height, format } = resolveDimensions(
    formatId,
    project.customWidth,
    project.customHeight,
    qualityScale
  );

  // Ensure document fonts & custom watermark logo are ready before rendering frames
  onProgress(2, 'Loading typography & assets...');
  if (document.fonts) {
    await Promise.allSettled([
      document.fonts.load(`400 32px "${project.typography.arabicFont}"`),
      document.fonts.load(`700 32px "${project.typography.arabicFont}"`),
      document.fonts.load(`400 20px "${project.typography.translationFont}"`),
      document.fonts.load(`600 20px "${project.typography.translationFont}"`),
      document.fonts.load(`500 20px "Plus Jakarta Sans"`),
      document.fonts.load(`600 20px "Plus Jakarta Sans"`),
      document.fonts.load(`600 20px "Noto Naskh Arabic"`),
      document.fonts.load(`700 20px "Noto Naskh Arabic"`),
      document.fonts.ready,
    ]);
  }

  let resolvedWatermarkImage: HTMLImageElement | null =
    watermarkImage && watermarkImage.naturalWidth > 0 ? watermarkImage : null;
  if (!resolvedWatermarkImage && project.ornaments.watermarkLogoUrl) {
    const safeLogoSrc = sanitizeMediaUrl(project.ornaments.watermarkLogoUrl, {
      allowBlob: true,
      allowRelative: true,
      allowSafeDataImage: true,
      maxDataUrlLength: 400_000,
    });
    if (safeLogoSrc) {
      resolvedWatermarkImage = await new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        if (!safeLogoSrc.startsWith('blob:') && !safeLogoSrc.startsWith('data:')) {
          img.crossOrigin = 'anonymous';
        }
        img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
        img.onerror = () => resolve(null);
        img.src = safeLogoSrc;
      });
    }
  }

  // Shed cached preview audio PCM memory before spinning up encoder + canvas on mobile
  if (IS_LOW_MEMORY_DEVICE) {
    releaseAudioMemoryCaches(true);
  }

  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    offscreen.width = 0;
    offscreen.height = 0;
    throw new Error('Could not initialize 2D rendering canvas. Please reload the page and try again.');
  }

  const workingProject: StudioProject = {
    ...project,
    slides: project.slides.map((s) => ({ ...s })),
  };

  const hasRecitationAudio = project.audio.mode !== 'none';
  const isReciterMode = project.audio.mode === 'reciter';

  // Use rolling low-memory audio scheduling on mobile or longer projects so we never hold
  // dozens/hundreds of uncompressed float32 PCM AudioBuffers in RAM during video encoding.
  const useRollingReciterAudio = isReciterMode && (IS_LOW_MEMORY_DEVICE || workingProject.slides.length > 10);

  let audioCtx: AudioContext | null = null;
  let customAudioBuffer: AudioBuffer | null = null;
  let preloadedSlideAudios: (DecodedSlideAudio | null)[] | null = null;

  if (hasRecitationAudio) {
    onProgress(6, 'Preparing audio track...');
    audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume().catch(() => {});
    }

    if (project.audio.mode === 'custom' && project.audio.customAudioUrl) {
      const buf = await decodeAudioBuffer(audioCtx, project.audio.customAudioUrl, signal);
      if (signal?.aborted) {
        offscreen.width = 0;
        offscreen.height = 0;
        audioCtx.close().catch(() => {});
        throw new Error('Export cancelled.');
      }
      customAudioBuffer = buf;
    } else if (isReciterMode && !useRollingReciterAudio) {
      const slideAudios: (DecodedSlideAudio | null)[] = [];
      preloadedSlideAudios = slideAudios;

      for (let i = 0; i < workingProject.slides.length; i++) {
        if (signal?.aborted) {
          offscreen.width = 0;
          offscreen.height = 0;
          audioCtx.close().catch(() => {});
          throw new Error('Export cancelled.');
        }
        const slide = workingProject.slides[i];
        onProgress(
          6 + Math.round((i / Math.max(1, workingProject.slides.length)) * 10),
          `Fetching recitation (${i + 1}/${workingProject.slides.length})...`
        );

        let decoded: DecodedSlideAudio | null = null;
        if (slide.audioUrl) {
          decoded = await getDecodedSlideAudio(slide, audioCtx, signal);
          if (!decoded && !signal?.aborted && !isSlideAudioMarkedUnavailable(slide)) {
            await new Promise((r) => setTimeout(r, 600));
            decoded = await getDecodedSlideAudio(slide, audioCtx, signal);
          }
          if (signal?.aborted) {
            offscreen.width = 0;
            offscreen.height = 0;
            audioCtx.close().catch(() => {});
            throw new Error('Export cancelled.');
          }

          if (!decoded) {
            const permanentlyMissing = isSlideAudioMarkedUnavailable(slide);
            delete workingProject.slides[i].audioUrl;
            delete workingProject.slides[i].extraAudioUrls;
            delete workingProject.slides[i].audioMergeRange;
            delete workingProject.slides[i].audioStartSec;
            delete workingProject.slides[i].audioEndSec;
            if (!workingProject.slides[i].audioUnavailableReason) {
              workingProject.slides[i].audioUnavailableReason = permanentlyMissing
                ? 'verse-not-recorded'
                : 'audio-unavailable';
            }
          }
        }
        slideAudios.push(decoded);

        if (decoded && project.audio.autoFitDuration) {
          const { buf, bufferOffsetSec } = decoded;
          const isMp3Q = isFullSurahMp3QuranUrl(slide.audioUrl);
          const hasTimedSlice =
            typeof slide.audioStartSec === 'number' &&
            typeof slide.audioEndSec === 'number' &&
            slide.audioEndSec > slide.audioStartSec;

          if (isMp3Q && hasTimedSlice) {
            if (slide.audioMergeRange) {
              const refinedMerged = refineMergedSubrangeWindow(
                buf,
                bufferOffsetSec,
                slide.audioStartSec!,
                slide.audioEndSec!,
                slide.audioMergeRange
              );
              workingProject.slides[i].audioStartSec = refinedMerged.startSec;
              workingProject.slides[i].audioEndSec = refinedMerged.endSec;
              workingProject.slides[i].durationSec = refinedMerged.durationSec;
              delete workingProject.slides[i].audioMergeRange;
            } else {
              const prevSlide = workingProject.slides[i - 1];
              const nextSlide = workingProject.slides[i + 1];
              const prevEndGlobal =
                prevSlide?.audioUrl === slide.audioUrl &&
                typeof prevSlide.audioEndSec === 'number' &&
                prevSlide.audioEndSec <= slide.audioStartSec! + 0.35
                  ? prevSlide.audioEndSec
                  : bufferOffsetSec;
              const nextStartGlobal =
                nextSlide?.audioUrl === slide.audioUrl &&
                typeof nextSlide.audioStartSec === 'number' &&
                nextSlide.audioStartSec >= slide.audioEndSec! - 0.35
                  ? nextSlide.audioStartSec
                  : bufferOffsetSec + buf.duration;
              const refined = refineMp3QuranSliceWindow(
                buf,
                slide.audioStartSec! - bufferOffsetSec,
                slide.audioEndSec! - bufferOffsetSec,
                prevEndGlobal - bufferOffsetSec,
                nextStartGlobal - bufferOffsetSec
              );
              workingProject.slides[i].audioStartSec =
                Math.round((bufferOffsetSec + refined.startSec) * 1000) / 1000;
              workingProject.slides[i].audioEndSec =
                Math.round((bufferOffsetSec + refined.endSec) * 1000) / 1000;
              workingProject.slides[i].durationSec = refined.durationSec;
            }
          } else if (slide.audioMergeRange) {
            const refinedMerged = refineMergedSubrangeWindow(
              buf,
              0,
              0,
              buf.duration,
              slide.audioMergeRange
            );
            workingProject.slides[i].audioStartSec = refinedMerged.startSec;
            workingProject.slides[i].audioEndSec = refinedMerged.endSec;
            workingProject.slides[i].durationSec = refinedMerged.durationSec;
            delete workingProject.slides[i].audioMergeRange;
          } else {
            const win = measureAudioBufferActiveWindow(buf, 0.045, 0.08);
            workingProject.slides[i].audioStartSec = win.startSec;
            workingProject.slides[i].audioEndSec = win.endSec;
            workingProject.slides[i].durationSec = win.durationSec;
          }
        }
      }
    } else if (useRollingReciterAudio && project.audio.autoFitDuration) {
      // Rolling low-memory prep pass: only measure unmeasured single-clip durations one-by-one
      // and drop each decoded AudioBuffer immediately so RAM stays flat even on huge Surahs.
      for (let i = 0; i < workingProject.slides.length; i++) {
        if (signal?.aborted) {
          offscreen.width = 0;
          offscreen.height = 0;
          audioCtx.close().catch(() => {});
          throw new Error('Export cancelled.');
        }
        const slide = workingProject.slides[i];
        const hasValidBounds =
          typeof slide.audioStartSec === 'number' &&
          typeof slide.audioEndSec === 'number' &&
          slide.audioEndSec > slide.audioStartSec;
        if (!slide.audioUrl || (isFullSurahMp3QuranUrl(slide.audioUrl) && hasValidBounds) || hasValidBounds) {
          continue;
        }
        onProgress(
          6 + Math.round((i / Math.max(1, workingProject.slides.length)) * 8),
          `Syncing recitation (${i + 1}/${workingProject.slides.length})...`
        );
        const decoded = await getDecodedSlideAudio(slide, audioCtx, signal);
        if (signal?.aborted) {
          offscreen.width = 0;
          offscreen.height = 0;
          audioCtx.close().catch(() => {});
          throw new Error('Export cancelled.');
        }
        if (decoded) {
          if (slide.audioMergeRange) {
            const refinedMerged = refineMergedSubrangeWindow(
              decoded.buf,
              0,
              0,
              decoded.buf.duration,
              slide.audioMergeRange
            );
            workingProject.slides[i].audioStartSec = refinedMerged.startSec;
            workingProject.slides[i].audioEndSec = refinedMerged.endSec;
            workingProject.slides[i].durationSec = refinedMerged.durationSec;
            delete workingProject.slides[i].audioMergeRange;
          } else {
            const win = measureAudioBufferActiveWindow(decoded.buf, 0.045, 0.08);
            workingProject.slides[i].audioStartSec = win.startSec;
            workingProject.slides[i].audioEndSec = win.endSec;
            workingProject.slides[i].durationSec = win.durationSec;
          }
        }
      }
      if (IS_LOW_MEMORY_DEVICE) {
        releaseAudioMemoryCaches(true);
      }
    }
  }

  // Precompute cumulative slide start times for rolling audio scheduling
  const slideStartTimes: number[] = [];
  let runningAcc = 0;
  for (const s of workingProject.slides) {
    slideStartTimes.push(runningAcc);
    runningAcc += Math.max(0.5, s.durationSec || 5);
  }
  const totalDurationSec = getTotalDuration(workingProject.slides);

  // Pre-warm only the first 2 slides in rolling mode so recording starts instantaneously without audio gap
  const prewarmedSlices = new Map<number, DecodedSlideAudio>();
  if (useRollingReciterAudio && audioCtx) {
    for (let i = 0; i < Math.min(2, workingProject.slides.length); i++) {
      const slide = workingProject.slides[i];
      if (!slide.audioUrl || isSlideAudioMarkedUnavailable(slide)) continue;
      onProgress(14, `Buffering opening audio (${i + 1}/${Math.min(2, workingProject.slides.length)})...`);
      const decoded = await getDecodedSlideAudio(slide, audioCtx, signal);
      if (signal?.aborted) {
        prewarmedSlices.clear();
        offscreen.width = 0;
        offscreen.height = 0;
        audioCtx.close().catch(() => {});
        throw new Error('Export cancelled.');
      }
      if (decoded) {
        prewarmedSlices.set(i, decoded);
      }
    }
  }

  const fps = 30;
  const frameIntervalMs = 1000 / fps;
  const isHighRes = width * height >= 1920 * 1080;
  const bitrate = IS_LOW_MEMORY_DEVICE
    ? isHighRes
      ? 3_500_000
      : 2_200_000
    : isHighRes
    ? 5_000_000
    : 3_200_000;

  // Fast path: hardware-accelerated WebCodecs H.264/AAC MP4 (3x–10x faster than real-time)
  // for non-video backgrounds. Falls back seamlessly to MediaRecorder on unsupported browsers.
  if (canTryWebCodecs && width % 2 === 0 && height % 2 === 0) {
    try {
      const fastResult = await tryFastWebCodecsExport({
        project: workingProject,
        offscreen,
        ctx,
        width,
        height,
        fps,
        bitrate,
        totalDurationSec,
        slideStartTimes,
        formatName: format.name,
        aspectRatioLabel: format.aspectRatioLabel,
        isLowMemoryDevice: IS_LOW_MEMORY_DEVICE,
        bgImage,
        bgPosterImage,
        watermarkImage: resolvedWatermarkImage,
        audioCtx,
        preloadedSlideAudios,
        prewarmedSlices: useRollingReciterAudio ? prewarmedSlices : null,
        customAudioBuffer,
        onProgress,
        signal,
      });
      if (fastResult) {
        if (preloadedSlideAudios) preloadedSlideAudios.length = 0;
        prewarmedSlices.clear();
        customAudioBuffer = null;
        offscreen.width = 0;
        offscreen.height = 0;
        if (audioCtx && audioCtx.state !== 'closed') {
          audioCtx.close().catch(() => {});
        }
        return fastResult;
      }
    } catch (err) {
      if (signal?.aborted || (err instanceof Error && err.message === 'Export cancelled.')) {
        if (preloadedSlideAudios) preloadedSlideAudios.length = 0;
        prewarmedSlices.clear();
        customAudioBuffer = null;
        offscreen.width = 0;
        offscreen.height = 0;
        if (audioCtx && audioCtx.state !== 'closed') {
          audioCtx.close().catch(() => {});
        }
        throw new Error('Export cancelled.');
      }
      // Transparently fall back to MediaRecorder below
    }
  }

  if (typeof MediaRecorder === 'undefined') {
    if (preloadedSlideAudios) preloadedSlideAudios.length = 0;
    prewarmedSlices.clear();
    customAudioBuffer = null;
    offscreen.width = 0;
    offscreen.height = 0;
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
    }
    throw new Error('Your browser does not support MediaRecorder or WebCodecs MP4 export.');
  }

  // Fallback path: MediaRecorder real-time capture (with fragmented MP4 metadata fixer)
  let audioDest: MediaStreamAudioDestinationNode | null = null;
  let masterGain: GainNode | null = null;
  let keepaliveOsc: OscillatorNode | null = null;
  let silentKeepaliveGain: GainNode | null = null;
  const activeNodes: { src: AudioBufferSourceNode; gainNode: GainNode }[] = [];
  const eagerScheduledSources: {
    src: AudioBufferSourceNode;
    gainNode?: GainNode;
    delay: number;
    offsetSec?: number;
    durationSec?: number;
    isCustomLoop?: boolean;
  }[] = [];

  if (hasRecitationAudio && audioCtx) {
    audioDest = audioCtx.createMediaStreamDestination();

    // Continuous 0-gain keepalive signal keeps Opus/AAC MediaRecorder timestamps strictly sample-locked across silent gaps
    try {
      keepaliveOsc = audioCtx.createOscillator();
      silentKeepaliveGain = audioCtx.createGain();
      silentKeepaliveGain.gain.value = 0;
      keepaliveOsc.connect(silentKeepaliveGain);
      silentKeepaliveGain.connect(audioDest);
      keepaliveOsc.start();
    } catch {
      keepaliveOsc = null;
      silentKeepaliveGain = null;
    }

    masterGain = audioCtx.createGain();
    masterGain.gain.value = Math.max(0, Math.min(1, project.audio.volume));
    masterGain.connect(audioDest);

    if (project.audio.mode === 'custom' && customAudioBuffer) {
      const src = audioCtx.createBufferSource();
      src.buffer = customAudioBuffer;
      src.loop = true;
      const gainNode = audioCtx.createGain();
      src.connect(gainNode);
      gainNode.connect(masterGain);
      eagerScheduledSources.push({ src, gainNode, delay: 0, isCustomLoop: true });
      customAudioBuffer = null;
    } else if (isReciterMode && !useRollingReciterAudio && preloadedSlideAudios) {
      let offsetAcc = 0;
      for (let i = 0; i < workingProject.slides.length; i++) {
        const slide = workingProject.slides[i];
        const decoded = preloadedSlideAudios[i];
        const slideDur = Math.max(0.5, slide.durationSec);
        if (decoded) {
          const { buf, bufferOffsetSec } = decoded;
          const src = audioCtx.createBufferSource();
          src.buffer = buf;
          const gainNode = audioCtx.createGain();
          src.connect(gainNode);
          gainNode.connect(masterGain);

          const hasSlice =
            typeof slide.audioStartSec === 'number' &&
            typeof slide.audioEndSec === 'number' &&
            slide.audioEndSec > slide.audioStartSec;
          let localOffset = hasSlice ? Math.max(0, slide.audioStartSec! - bufferOffsetSec) : 0;
          let localEnd = hasSlice
            ? Math.min(buf.duration, slide.audioEndSec! - bufferOffsetSec)
            : buf.duration;

          if (slide.audioMergeRange) {
            const span = Math.max(0.1, localEnd - localOffset);
            const nextStart = localOffset + span * slide.audioMergeRange[0];
            const nextEnd = localOffset + span * slide.audioMergeRange[1];
            localOffset = nextStart;
            localEnd = Math.max(nextStart + 0.1, nextEnd);
          }

          const availableSpan = Math.max(0, Math.min(buf.duration, localEnd) - localOffset);
          const playDuration = Math.min(availableSpan, slideDur);

          if (playDuration > 0.015 && localOffset < buf.duration) {
            eagerScheduledSources.push({
              src,
              gainNode,
              delay: offsetAcc,
              offsetSec: localOffset,
              durationSec: playDuration,
            });
          } else {
            src.disconnect();
            gainNode.disconnect();
          }
        }
        offsetAcc += slideDur;
      }
      preloadedSlideAudios.length = 0;
    }
  }

  // Prefer captureStream(0) (manual frame push only) so 120Hz mobile displays never flood
  // MediaRecorder's encoder queue with duplicate frames and trigger an OOM "Aw, Snap!" crash.
  let videoStream = offscreen.captureStream(0);
  let videoTrack = videoStream.getVideoTracks()[0] as
    | (MediaStreamTrack & { requestFrame?: () => void })
    | undefined;
  if (typeof videoTrack?.requestFrame !== 'function') {
    for (const t of videoStream.getTracks()) t.stop();
    videoStream = offscreen.captureStream(fps);
    videoTrack = videoStream.getVideoTracks()[0] as
      | (MediaStreamTrack & { requestFrame?: () => void })
      | undefined;
  }

  const combinedStream = new MediaStream();
  for (const track of videoStream.getVideoTracks()) {
    combinedStream.addTrack(track);
  }
  if (audioDest) {
    for (const track of audioDest.stream.getAudioTracks()) {
      combinedStream.addTrack(track);
    }
  }

  const { mimeType: pickedMimeType, ext: pickedExt, supported: isMimeSupported } =
    pickSupportedMimeType(codecPreference);

  const chunks: BlobPart[] = [];
  const recorderOptions: MediaRecorderOptions = { videoBitsPerSecond: bitrate };
  if (isMimeSupported) {
    recorderOptions.mimeType = pickedMimeType;
  }
  const recorder = new MediaRecorder(combinedStream, recorderOptions);
  const resolvedMimeType = recorder.mimeType || pickedMimeType;
  const resolvedExt = resolvedMimeType.toLowerCase().includes('mp4') ? 'mp4' : pickedExt;

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  // Wait for background video to finish buffering & reset to start if present
  if (isVideoBg && bgVideo) {
    if (bgVideo.readyState < 2) {
      onProgress(15, 'Loading background video...');
      await new Promise<void>((resolve) => {
        if (signal?.aborted) {
          resolve();
          return;
        }
        const done = () => {
          window.clearTimeout(timer);
          bgVideo.removeEventListener('canplay', done);
          bgVideo.removeEventListener('error', done);
          signal?.removeEventListener('abort', done);
          resolve();
        };
        const timer = window.setTimeout(done, 12000);
        bgVideo.addEventListener('canplay', done, { once: true });
        bgVideo.addEventListener('error', done, { once: true });
        signal?.addEventListener('abort', done, { once: true });
      });
    }
    if (signal?.aborted) {
      for (const t of videoStream.getTracks()) t.stop();
      prewarmedSlices.clear();
      offscreen.width = 0;
      offscreen.height = 0;
      audioCtx?.close().catch(() => {});
      throw new Error('Export cancelled.');
    }
    try {
      bgVideo.loop = true;
      bgVideo.muted = true;
      bgVideo.currentTime = 0;
      await bgVideo.play();
    } catch {
      // Ignore autoplay errors if muted
    }
  }

  return await new Promise<ExportResult>((resolve, reject) => {
    let rafId = 0;
    let stopTimer = 0;
    let finished = false;
    let lastFrameAt = -Infinity;
    const rollingScheduledSet = new Set<number>();
    let rollingPumpInFlight = false;

    const handleExportVideoEnded = () => {
      if (finished || !bgVideo) return;
      bgVideo.loop = true;
      try {
        bgVideo.currentTime = 0;
      } catch {
        // ignore seek error
      }
      bgVideo.play().catch(() => {});
    };

    if (isVideoBg && bgVideo) {
      bgVideo.addEventListener('ended', handleExportVideoEnded);
    }

    const onAbortSignal = () => {
      if (!finished) {
        finished = true;
        try {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        } catch {
          // ignore
        }
        cleanup();
        reject(new Error('Export cancelled.'));
      }
    };

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (stopTimer) window.clearTimeout(stopTimer);
      if (signal) {
        signal.removeEventListener('abort', onAbortSignal);
      }
      for (const item of eagerScheduledSources) {
        try {
          item.src.onended = null;
          item.src.stop();
          item.src.disconnect();
          item.gainNode?.disconnect();
        } catch {
          // ignore
        }
      }
      eagerScheduledSources.length = 0;
      for (const item of activeNodes) {
        try {
          item.src.onended = null;
          item.src.stop();
          item.src.disconnect();
          item.gainNode.disconnect();
        } catch {
          // ignore
        }
      }
      activeNodes.length = 0;
      prewarmedSlices.clear();
      if (keepaliveOsc) {
        try {
          keepaliveOsc.stop();
          keepaliveOsc.disconnect();
        } catch {
          // ignore
        }
      }
      if (silentKeepaliveGain) {
        try {
          silentKeepaliveGain.disconnect();
        } catch {
          // ignore
        }
      }
      if (masterGain) {
        try {
          masterGain.disconnect();
        } catch {
          // ignore
        }
      }
      for (const t of videoStream.getTracks()) {
        try {
          t.stop();
        } catch {
          // ignore
        }
      }
      if (audioDest) {
        for (const t of audioDest.stream.getTracks()) {
          try {
            t.stop();
          } catch {
            // ignore
          }
        }
      }
      if (audioCtx && audioCtx.state !== 'closed') {
        audioCtx.close().catch(() => {});
      }
      if (isVideoBg && bgVideo) {
        bgVideo.removeEventListener('ended', handleExportVideoEnded);
        bgVideo.pause();
      }
      // Explicitly release GPU/CPU backing store for the offscreen export canvas
      offscreen.width = 0;
      offscreen.height = 0;
      if (IS_LOW_MEMORY_DEVICE) {
        releaseAudioMemoryCaches(true);
      }
    };

    if (signal) {
      signal.addEventListener('abort', onAbortSignal, { once: true });
    }

    recorder.onerror = () => {
      if (!finished) {
        finished = true;
        chunks.length = 0;
        cleanup();
        reject(new Error('Video encoder encountered an error during recording. Try Fast (720p) or WebM VP9.'));
      }
    };

    recorder.onstop = () => {
      if (finished) return;
      finished = true;
      const rawBlob = new Blob(chunks, { type: resolvedMimeType });
      chunks.length = 0;
      cleanup();
      if (rawBlob.size === 0) {
        reject(new Error('Video encoder produced an empty file. Please try WebM VP9 or Fast (720p).'));
        return;
      }
      void (async () => {
        if (resolvedExt === 'mp4') {
          onProgress(99, 'Finalizing MP4 duration index...');
        }
        const blob =
          resolvedExt === 'mp4'
            ? await fixFragmentedMp4Metadata(rawBlob, totalDurationSec)
            : rawBlob;
        const url = URL.createObjectURL(blob);
        const safeTitle = (project.title || 'quran-video')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        const fileName = `${safeTitle || 'quran-video'}-${format.aspectRatioLabel.replace(':', 'x')}-${width}x${height}.${resolvedExt}`;
        onProgress(100, 'Render complete.');
        const recitationCoverage = analyzeReciterCoverage(
          workingProject.slides,
          workingProject.audio.reciterId,
          workingProject.audio.mode
        );
        resolve({
          blob,
          url,
          fileName,
          mimeType: resolvedMimeType,
          extension: resolvedExt,
          width,
          height,
          durationSec: totalDurationSec,
          recitationCoverage,
        });
      })();
    };

    const scheduleSingleExportNode = (
      baseAudioTime: number,
      slideIdx: number,
      decoded: DecodedSlideAudio
    ) => {
      if (!audioCtx || !masterGain || finished) return;
      const slide = workingProject.slides[slideIdx];
      const slideStart = slideStartTimes[slideIdx] ?? 0;
      const slideDur = Math.max(0.5, slide.durationSec || 5);
      const { buf, bufferOffsetSec } = decoded;

      const hasSlice =
        typeof slide.audioStartSec === 'number' &&
        typeof slide.audioEndSec === 'number' &&
        slide.audioEndSec > slide.audioStartSec;
      let localOffset = hasSlice ? Math.max(0, slide.audioStartSec! - bufferOffsetSec) : 0;
      let localEnd = hasSlice
        ? Math.min(buf.duration, slide.audioEndSec! - bufferOffsetSec)
        : buf.duration;

      if (slide.audioMergeRange) {
        const span = Math.max(0.1, localEnd - localOffset);
        const nextStart = localOffset + span * slide.audioMergeRange[0];
        const nextEnd = localOffset + span * slide.audioMergeRange[1];
        localOffset = nextStart;
        localEnd = Math.max(nextStart + 0.1, nextEnd);
      }

      const availableSpan = Math.max(0, Math.min(buf.duration, localEnd) - localOffset);
      const playDuration = Math.min(availableSpan, slideDur);
      if (playDuration <= 0.015 || localOffset >= buf.duration) return;

      const startAt = baseAudioTime + slideStart;
      const nowAudio = audioCtx.currentTime;
      const lateBy = Math.max(0, nowAudio - startAt);
      if (lateBy >= playDuration - 0.02) return;

      const effectiveStart = Math.max(startAt, nowAudio + 0.004);
      const effectiveOffset = localOffset + lateBy;
      const effectiveDur = playDuration - lateBy;

      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const gainNode = audioCtx.createGain();
      src.connect(gainNode);
      gainNode.connect(masterGain);

      const fadeIn = Math.min(0.005, effectiveDur * 0.15);
      const fadeOut = Math.min(0.006, effectiveDur * 0.2);
      gainNode.gain.setValueAtTime(0.0001, effectiveStart);
      gainNode.gain.linearRampToValueAtTime(1, effectiveStart + fadeIn);
      if (effectiveDur > fadeIn + fadeOut) {
        gainNode.gain.setValueAtTime(1, effectiveStart + effectiveDur - fadeOut);
        gainNode.gain.linearRampToValueAtTime(0.0001, effectiveStart + effectiveDur);
      }

      const entry = { src, gainNode };
      src.onended = () => {
        src.disconnect();
        gainNode.disconnect();
        const pos = activeNodes.indexOf(entry);
        if (pos !== -1) activeNodes.splice(pos, 1);
      };
      activeNodes.push(entry);
      src.start(effectiveStart, effectiveOffset, effectiveDur);
    };

    const pumpRollingExportAudio = (baseAudioTime: number, elapsedSec: number) => {
      if (!useRollingReciterAudio || !audioCtx || rollingPumpInFlight || finished) return;
      rollingPumpInFlight = true;
      const horizonSec = elapsedSec + 25;
      void (async () => {
        try {
          for (let i = 0; i < workingProject.slides.length; i++) {
            if (finished || signal?.aborted) break;
            if (rollingScheduledSet.has(i)) continue;
            const slideStart = slideStartTimes[i] ?? 0;
            if (slideStart > horizonSec && rollingScheduledSet.size >= 2) break;
            const slide = workingProject.slides[i];
            const slideDur = Math.max(0.5, slide.durationSec || 5);
            if (slideStart + slideDur <= elapsedSec + 0.02) {
              rollingScheduledSet.add(i);
              continue;
            }
            rollingScheduledSet.add(i);
            if (!slide.audioUrl || isSlideAudioMarkedUnavailable(slide)) continue;

            const pre = prewarmedSlices.get(i);
            prewarmedSlices.delete(i);
            const decoded = pre ?? (await getDecodedSlideAudio(slide, audioCtx, signal));
            if (finished || signal?.aborted) break;
            if (decoded) {
              scheduleSingleExportNode(baseAudioTime, i, decoded);
            } else {
              const permanentlyMissing = isSlideAudioMarkedUnavailable(slide);
              delete workingProject.slides[i].audioUrl;
              delete workingProject.slides[i].extraAudioUrls;
              delete workingProject.slides[i].audioMergeRange;
              delete workingProject.slides[i].audioStartSec;
              delete workingProject.slides[i].audioEndSec;
              if (!workingProject.slides[i].audioUnavailableReason) {
                workingProject.slides[i].audioUnavailableReason = permanentlyMissing
                  ? 'verse-not-recorded'
                  : 'audio-unavailable';
              }
            }
          }
        } finally {
          rollingPumpInFlight = false;
        }
      })();
    };

    // Draw initial frame before starting recorder
    renderStudioFrame({
      ctx,
      width,
      height,
      project: workingProject,
      timeSec: 0,
      totalDurationSec,
      bgImage,
      bgVideo,
      bgPosterImage,
      watermarkImage: resolvedWatermarkImage,
      showSafeZone: false,
    });
    videoTrack?.requestFrame?.();

    // Flush 1 chunk/sec instead of 4/sec to minimize Blob/IPC overhead on mobile browsers
    recorder.start(1000);
    const startPerf = performance.now();
    lastFrameAt = startPerf;
    let baseAudioTime: number | null = null;

    if (audioCtx) {
      baseAudioTime = audioCtx.currentTime + 0.08;
      if (useRollingReciterAudio) {
        // Schedule prewarmed opening slides immediately, then top up the rolling 25s window during export
        for (const [idx, decoded] of Array.from(prewarmedSlices.entries())) {
          rollingScheduledSet.add(idx);
          prewarmedSlices.delete(idx);
          scheduleSingleExportNode(baseAudioTime, idx, decoded);
        }
        pumpRollingExportAudio(baseAudioTime, 0);
      } else {
        for (const item of eagerScheduledSources) {
          const startAt = baseAudioTime + item.delay;
          if (item.isCustomLoop) {
            if (item.gainNode) {
              const fadeOutStart = Math.max(startAt, baseAudioTime + totalDurationSec - 0.04);
              item.gainNode.gain.setValueAtTime(1, startAt);
              item.gainNode.gain.setValueAtTime(1, fadeOutStart);
              item.gainNode.gain.linearRampToValueAtTime(0.0001, baseAudioTime + totalDurationSec);
            }
            item.src.onended = () => {
              item.src.disconnect();
              item.gainNode?.disconnect();
            };
            item.src.start(startAt);
            item.src.stop(baseAudioTime + totalDurationSec + 0.02);
            continue;
          }
          if (item.gainNode) {
            const playDur = item.durationSec ?? item.src.buffer?.duration ?? 1;
            const fadeIn = Math.min(0.005, playDur * 0.15);
            const fadeOut = Math.min(0.006, playDur * 0.2);
            item.gainNode.gain.setValueAtTime(0.0001, startAt);
            item.gainNode.gain.linearRampToValueAtTime(1, startAt + fadeIn);
            if (playDur > fadeIn + fadeOut) {
              item.gainNode.gain.setValueAtTime(1, startAt + playDur - fadeOut);
              item.gainNode.gain.linearRampToValueAtTime(0.0001, startAt + playDur);
            }
          }
          item.src.onended = () => {
            item.src.disconnect();
            item.gainNode?.disconnect();
          };
          if (typeof item.offsetSec === 'number' && typeof item.durationSec === 'number') {
            item.src.start(startAt, item.offsetSec, item.durationSec);
          } else {
            item.src.start(startAt);
          }
        }
      }
    }

    const step = (now: number) => {
      if (finished) return;
      const elapsedSec =
        audioCtx && baseAudioTime !== null
          ? Math.max(0, audioCtx.currentTime - baseAudioTime)
          : Math.max(0, (now - startPerf) / 1000);

      if (elapsedSec >= totalDurationSec) {
        renderStudioFrame({
          ctx,
          width,
          height,
          project: workingProject,
          timeSec: totalDurationSec,
          totalDurationSec,
          bgImage,
          bgVideo,
          bgPosterImage,
          watermarkImage: resolvedWatermarkImage,
          showSafeZone: false,
        });
        videoTrack?.requestFrame?.();
        onProgress(98, 'Finalizing video file...');
        stopTimer = window.setTimeout(() => {
          if (recorder.state === 'recording') {
            recorder.stop();
          }
        }, 120);
        return;
      }

      if (useRollingReciterAudio && baseAudioTime !== null) {
        pumpRollingExportAudio(baseAudioTime, elapsedSec);
      }

      // Strictly cap rendering + encoder frame pushes to 30fps even on 120Hz phones
      if (now - lastFrameAt >= frameIntervalMs - 2) {
        lastFrameAt = now;
        if (
          isVideoBg &&
          bgVideo &&
          (bgVideo.ended || (bgVideo.paused && bgVideo.readyState >= 2))
        ) {
          bgVideo.loop = true;
          if (bgVideo.ended) {
            try {
              bgVideo.currentTime = 0;
            } catch {
              // ignore seek error
            }
          }
          bgVideo.play().catch(() => {});
        }

        renderStudioFrame({
          ctx,
          width,
          height,
          project: workingProject,
          timeSec: elapsedSec,
          totalDurationSec,
          bgImage,
          bgVideo,
          bgPosterImage,
          watermarkImage: resolvedWatermarkImage,
          showSafeZone: false,
        });
        videoTrack?.requestFrame?.();

        const pct = Math.min(97, Math.round(16 + (elapsedSec / totalDurationSec) * 81));
        onProgress(pct, `Rendering ${format.name} (${elapsedSec.toFixed(1)}s / ${totalDurationSec.toFixed(1)}s)...`);
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
  });
}
