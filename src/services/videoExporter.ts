import {
  DecodedSlideAudio,
  getAudioFetchCandidates,
  getDecodedSlideAudio,
  getOrDecodeAudioBuffer,
  isSlideAudioMarkedUnavailable,
  measureAudioBufferActiveWindow,
  refineMergedSubrangeWindow,
  refineMp3QuranSliceWindow,
} from './audioTiming';
import { StudioProject, VideoFormatId } from '../../types';
import { resolveDimensions } from '../data/formats';
import {
  analyzeReciterCoverage,
  RecitationCoverageReport,
} from '../data/quranLibrary';
import { getTotalDuration, renderStudioFrame } from './canvasRenderer';
import { sanitizeMediaUrl } from '../utils/safeUrl';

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
        const arr = await res.arrayBuffer();
        return await ctx.decodeAudioData(arr);
      } catch (err: any) {
        if (err?.name === 'AbortError' || signal?.aborted) return null;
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

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Your browser does not support MediaRecorder video export.');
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

  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d');
  if (!ctx) throw new Error('Could not initialize 2D rendering canvas. Please reload the page and try again.');

  const workingProject: StudioProject = {
    ...project,
    slides: project.slides.map((s) => ({ ...s })),
  };

  const hasRecitationAudio = project.audio.mode !== 'none';

  let audioCtx: AudioContext | null = null;
  let audioDest: MediaStreamAudioDestinationNode | null = null;
  let keepaliveOsc: OscillatorNode | null = null;
  const scheduledSources: {
    src: AudioBufferSourceNode;
    gainNode?: GainNode;
    delay: number;
    offsetSec?: number;
    durationSec?: number;
    isCustomLoop?: boolean;
  }[] = [];

  if (hasRecitationAudio) {
    onProgress(6, 'Preparing audio track...');
    audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume().catch(() => {});
    }
    audioDest = audioCtx.createMediaStreamDestination();

    // Continuous 0-gain keepalive signal keeps Opus/AAC MediaRecorder timestamps strictly sample-locked across silent gaps
    try {
      keepaliveOsc = audioCtx.createOscillator();
      const silentGain = audioCtx.createGain();
      silentGain.gain.value = 0;
      keepaliveOsc.connect(silentGain);
      silentGain.connect(audioDest);
      keepaliveOsc.start();
    } catch {
      keepaliveOsc = null;
    }

    const masterGain = audioCtx.createGain();
    masterGain.gain.value = Math.max(0, Math.min(1, project.audio.volume));
    masterGain.connect(audioDest);

    if (project.audio.mode === 'custom' && project.audio.customAudioUrl) {
      const buf = await decodeAudioBuffer(audioCtx, project.audio.customAudioUrl, signal);
      if (signal?.aborted) throw new Error('Export cancelled.');
      if (buf) {
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const gainNode = audioCtx.createGain();
        src.connect(gainNode);
        gainNode.connect(masterGain);
        scheduledSources.push({ src, gainNode, delay: 0, isCustomLoop: true });
      }
    } else if (project.audio.mode === 'reciter') {
      const slideAudios: (DecodedSlideAudio | null)[] = [];

      for (let i = 0; i < workingProject.slides.length; i++) {
        if (signal?.aborted) throw new Error('Export cancelled.');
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
          if (signal?.aborted) throw new Error('Export cancelled.');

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
          const isFullSurahMp3Quran = Boolean(slide.audioUrl?.includes('cdn.mp3quran.net'));
          const hasTimedSlice =
            typeof slide.audioStartSec === 'number' &&
            typeof slide.audioEndSec === 'number' &&
            slide.audioEndSec > slide.audioStartSec;

          if (isFullSurahMp3Quran && hasTimedSlice) {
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

      let offsetAcc = 0;
      for (let i = 0; i < workingProject.slides.length; i++) {
        const slide = workingProject.slides[i];
        const decoded = slideAudios[i];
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
            scheduledSources.push({
              src,
              gainNode,
              delay: offsetAcc,
              offsetSec: localOffset,
              durationSec: playDuration,
            });
          }
        }
        offsetAcc += slideDur;
      }
    }
  }

  const totalDurationSec = getTotalDuration(workingProject.slides);
  const fps = 30;
  const videoStream = offscreen.captureStream(fps);
  const videoTrack = videoStream.getVideoTracks()[0] as
    | (MediaStreamTrack & { requestFrame?: () => void })
    | undefined;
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
  const bitrate = width * height >= 1920 * 1080 ? 8_000_000 : 5_000_000;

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
  const isVideoBg = project.background.kind === 'video' || project.background.kind === 'custom-video';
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
          recorder.stop();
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
      for (const item of scheduledSources) {
        try {
          item.src.stop();
        } catch {
          // ignore
        }
      }
      if (keepaliveOsc) {
        try {
          keepaliveOsc.stop();
        } catch {
          // ignore
        }
      }
      if (audioCtx && audioCtx.state !== 'closed') {
        audioCtx.close().catch(() => {});
      }
      if (isVideoBg && bgVideo) {
        bgVideo.removeEventListener('ended', handleExportVideoEnded);
        bgVideo.pause();
      }
    };

    if (signal) {
      signal.addEventListener('abort', onAbortSignal, { once: true });
    }

    recorder.onerror = () => {
      if (!finished) {
        finished = true;
        cleanup();
        reject(new Error('Video encoder encountered an error during recording.'));
      }
    };

    recorder.onstop = () => {
      if (finished) return;
      finished = true;
      cleanup();
      const blob = new Blob(chunks, { type: resolvedMimeType });
      if (blob.size === 0) {
        reject(new Error('Video encoder produced an empty file. Please try WebM VP9 or Fast (720p).'));
        return;
      }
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

    recorder.start(250);
    const startPerf = performance.now();
    let baseAudioTime: number | null = null;

    if (audioCtx) {
      baseAudioTime = audioCtx.currentTime + 0.08;
      for (const item of scheduledSources) {
        const startAt = baseAudioTime + item.delay;
        if (item.isCustomLoop) {
          if (item.gainNode) {
            const fadeOutStart = Math.max(startAt, baseAudioTime + totalDurationSec - 0.04);
            item.gainNode.gain.setValueAtTime(1, startAt);
            item.gainNode.gain.setValueAtTime(1, fadeOutStart);
            item.gainNode.gain.linearRampToValueAtTime(0.0001, baseAudioTime + totalDurationSec);
          }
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
        if (typeof item.offsetSec === 'number' && typeof item.durationSec === 'number') {
          item.src.start(startAt, item.offsetSec, item.durationSec);
        } else {
          item.src.start(startAt);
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
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
  });
}
