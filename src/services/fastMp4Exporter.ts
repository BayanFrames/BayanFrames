import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import { StudioProject } from '../../types';
import { analyzeReciterCoverage, RecitationCoverageReport } from '../data/quranLibrary';
import {
  DecodedSlideAudio,
  getDecodedSlideAudio,
  isSlideAudioMarkedUnavailable,
  releaseAudioMemoryCaches,
} from './audioTiming';
import { renderStudioFrame } from './canvasRenderer';

export interface FastMp4ExportOptions {
  project: StudioProject; // workingProject with auto-fitted slide durations
  offscreen: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  fps: number;
  bitrate: number;
  totalDurationSec: number;
  slideStartTimes: number[];
  formatName: string;
  aspectRatioLabel: string;
  isLowMemoryDevice: boolean;
  bgImage: HTMLImageElement | null;
  bgPosterImage: HTMLImageElement | null;
  watermarkImage: HTMLImageElement | null;
  audioCtx: AudioContext | null;
  preloadedSlideAudios: (DecodedSlideAudio | null)[] | null;
  prewarmedSlices: Map<number, DecodedSlideAudio> | null;
  customAudioBuffer: AudioBuffer | null;
  onProgress: (pct: number, statusText: string) => void;
  signal?: AbortSignal;
}

export interface FastMp4ExportResult {
  blob: Blob;
  url: string;
  fileName: string;
  mimeType: string;
  extension: string;
  width: number;
  height: number;
  durationSec: number;
  recitationCoverage: RecitationCoverageReport;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new Error('Export cancelled.');
  }
}

async function pickSupportedVideoConfig(
  width: number,
  height: number,
  fps: number,
  bitrate: number
): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder !== 'function' || typeof VideoFrame !== 'function') {
    return null;
  }
  const isHighRes = width * height > 1280 * 720;
  const codecs = isHighRes
    ? ['avc1.4d002a', 'avc1.64002a', 'avc1.4d0028', 'avc1.640028', 'avc1.420028']
    : ['avc1.42001f', 'avc1.4d0020', 'avc1.640020', 'avc1.420028', 'avc1.4d002a'];

  const hwModes: HardwareAcceleration[] = ['prefer-hardware', 'no-preference'];

  for (const hardwareAcceleration of hwModes) {
    for (const codec of codecs) {
      const cfg: VideoEncoderConfig = {
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
        hardwareAcceleration,
        avc: { format: 'avc' },
      };
      try {
        const res = await VideoEncoder.isConfigSupported(cfg);
        if (res.supported && res.config) {
          return res.config;
        }
      } catch {
        // try next codec candidate
      }
    }
  }
  return null;
}

async function pickSupportedAudioConfig(): Promise<AudioEncoderConfig | null> {
  if (typeof AudioEncoder !== 'function' || typeof AudioData !== 'function') {
    return null;
  }
  const sampleRates = [48000, 44100];
  for (const sampleRate of sampleRates) {
    const cfg: AudioEncoderConfig = {
      codec: 'mp4a.40.2',
      sampleRate,
      numberOfChannels: 2,
      bitrate: 128_000,
    };
    try {
      const res = await AudioEncoder.isConfigSupported(cfg);
      if (res.supported && res.config) {
        return res.config;
      }
    } catch {
      // try next sample rate
    }
  }
  return null;
}

function waitForQueueRoom(
  encoder: VideoEncoder | AudioEncoder,
  maxQueue: number,
  signal?: AbortSignal
): Promise<void> {
  if (encoder.encodeQueueSize <= maxQueue || encoder.state !== 'configured') {
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      encoder.removeEventListener('dequeue', onDequeue);
      signal?.removeEventListener('abort', finish);
      resolve();
    };
    const onDequeue = () => {
      if (encoder.encodeQueueSize <= Math.max(2, Math.floor(maxQueue / 2))) {
        finish();
      }
    };
    const timer = window.setTimeout(finish, 40);
    encoder.addEventListener('dequeue', onDequeue);
    signal?.addEventListener('abort', finish, { once: true });
  });
}

function yieldToUi(): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, 0));
}

async function encodePlanarChunk(
  audioEncoder: AudioEncoder,
  planar: Float32Array,
  frames: number,
  sampleRate: number,
  startSample: number,
  maxQueue: number,
  signal?: AbortSignal
): Promise<void> {
  throwIfAborted(signal);
  await waitForQueueRoom(audioEncoder, maxQueue, signal);
  throwIfAborted(signal);

  const audioData = new AudioData({
    format: 'f32-planar',
    sampleRate,
    numberOfFrames: frames,
    numberOfChannels: 2,
    timestamp: Math.round((startSample / sampleRate) * 1_000_000),
    data: planar as BufferSource,
  });
  try {
    audioEncoder.encode(audioData);
  } finally {
    audioData.close();
  }
}

async function encodeSlideAudioSegment(params: {
  audioEncoder: AudioEncoder;
  decoded: DecodedSlideAudio | null;
  localOffsetSec: number;
  playDurationSec: number;
  slotStartSample: number;
  slotEndSample: number;
  targetSampleRate: number;
  volume: number;
  maxQueue: number;
  signal?: AbortSignal;
}): Promise<void> {
  const {
    audioEncoder,
    decoded,
    localOffsetSec,
    playDurationSec,
    slotStartSample,
    slotEndSample,
    targetSampleRate,
    volume,
    maxQueue,
    signal,
  } = params;

  const totalSamples = slotEndSample - slotStartSample;
  if (totalSamples <= 0) return;

  const CHUNK = 4096;
  const activeSamples =
    decoded && playDurationSec > 0.015
      ? Math.min(totalSamples, Math.round(playDurationSec * targetSampleRate))
      : 0;

  const fadeInSamples = Math.min(Math.round(0.005 * targetSampleRate), Math.floor(activeSamples * 0.15));
  const fadeOutSamples = Math.min(Math.round(0.006 * targetSampleRate), Math.floor(activeSamples * 0.2));

  const buf = decoded?.buf ?? null;
  const srcRate = buf?.sampleRate ?? targetSampleRate;
  const srcLen = buf?.length ?? 0;
  const srcCh0 = buf ? buf.getChannelData(0) : null;
  const srcCh1 = buf ? (buf.numberOfChannels > 1 ? buf.getChannelData(1) : srcCh0) : null;
  const ratio = srcRate / targetSampleRate;
  const offsetSrcSamples = localOffsetSec * srcRate;

  let written = 0;
  while (written < totalSamples) {
    const frames = Math.min(CHUNK, totalSamples - written);
    const planar = new Float32Array(frames * 2);

    if (srcCh0 && srcCh1 && written < activeSamples) {
      const copyCount = Math.min(frames, activeSamples - written);
      if (ratio === 1) {
        const baseIdx = Math.round(offsetSrcSamples) + written;
        for (let i = 0; i < copyCount; i++) {
          const sIdx = baseIdx + i;
          if (sIdx < 0 || sIdx >= srcLen) continue;
          const pos = written + i;
          let gain = volume;
          if (fadeInSamples > 0 && pos < fadeInSamples) {
            gain *= pos / fadeInSamples;
          } else if (fadeOutSamples > 0 && pos >= activeSamples - fadeOutSamples) {
            gain *= Math.max(0, (activeSamples - 1 - pos) / fadeOutSamples);
          }
          planar[i] = srcCh0[sIdx] * gain;
          planar[frames + i] = srcCh1[sIdx] * gain;
        }
      } else {
        for (let i = 0; i < copyCount; i++) {
          const pos = written + i;
          const exactSrc = offsetSrcSamples + pos * ratio;
          const i0 = Math.floor(exactSrc);
          if (i0 < 0 || i0 >= srcLen) continue;
          const i1 = i0 + 1 < srcLen ? i0 + 1 : i0;
          const frac = exactSrc - i0;
          let gain = volume;
          if (fadeInSamples > 0 && pos < fadeInSamples) {
            gain *= pos / fadeInSamples;
          } else if (fadeOutSamples > 0 && pos >= activeSamples - fadeOutSamples) {
            gain *= Math.max(0, (activeSamples - 1 - pos) / fadeOutSamples);
          }
          planar[i] = (srcCh0[i0] + (srcCh0[i1] - srcCh0[i0]) * frac) * gain;
          planar[frames + i] = (srcCh1[i0] + (srcCh1[i1] - srcCh1[i0]) * frac) * gain;
        }
      }
    }

    await encodePlanarChunk(
      audioEncoder,
      planar,
      frames,
      targetSampleRate,
      slotStartSample + written,
      maxQueue,
      signal
    );
    written += frames;
  }
}

async function encodeCustomLoopedAudioRange(params: {
  audioEncoder: AudioEncoder;
  buf: AudioBuffer | null;
  rangeStartSample: number;
  rangeEndSample: number;
  totalSamples: number;
  targetSampleRate: number;
  volume: number;
  maxQueue: number;
  signal?: AbortSignal;
}): Promise<void> {
  const {
    audioEncoder,
    buf,
    rangeStartSample,
    rangeEndSample,
    totalSamples,
    targetSampleRate,
    volume,
    maxQueue,
    signal,
  } = params;

  if (rangeEndSample <= rangeStartSample) return;

  const CHUNK = 4096;
  const fadeOutSamples = Math.round(0.04 * targetSampleRate);
  const srcRate = buf?.sampleRate ?? targetSampleRate;
  const srcLen = buf?.length ?? 0;
  const srcCh0 = buf && srcLen > 0 ? buf.getChannelData(0) : null;
  const srcCh1 = buf && srcLen > 0 ? (buf.numberOfChannels > 1 ? buf.getChannelData(1) : srcCh0) : null;
  const ratio = srcRate / targetSampleRate;

  let cur = rangeStartSample;
  while (cur < rangeEndSample) {
    const frames = Math.min(CHUNK, rangeEndSample - cur);
    const planar = new Float32Array(frames * 2);

    if (srcCh0 && srcCh1 && srcLen > 0) {
      for (let i = 0; i < frames; i++) {
        const globalPos = cur + i;
        let gain = volume;
        if (fadeOutSamples > 0 && globalPos >= totalSamples - fadeOutSamples) {
          gain *= Math.max(0, (totalSamples - 1 - globalPos) / fadeOutSamples);
        }
        const srcPos = (globalPos * ratio) % srcLen;
        const i0 = Math.floor(srcPos);
        const i1 = (i0 + 1) % srcLen;
        const frac = srcPos - i0;
        planar[i] = (srcCh0[i0] + (srcCh0[i1] - srcCh0[i0]) * frac) * gain;
        planar[frames + i] = (srcCh1[i0] + (srcCh1[i1] - srcCh1[i0]) * frac) * gain;
      }
    }

    await encodePlanarChunk(audioEncoder, planar, frames, targetSampleRate, cur, maxQueue, signal);
    cur += frames;
  }
}

export async function tryFastWebCodecsExport(
  opts: FastMp4ExportOptions
): Promise<FastMp4ExportResult | null> {
  const {
    project,
    offscreen,
    ctx,
    width,
    height,
    fps,
    bitrate,
    totalDurationSec,
    slideStartTimes,
    formatName,
    aspectRatioLabel,
    isLowMemoryDevice,
    bgImage,
    bgPosterImage,
    watermarkImage,
    audioCtx,
    preloadedSlideAudios,
    prewarmedSlices,
    customAudioBuffer,
    onProgress,
    signal,
  } = opts;

  // H.264 yuv420p requires even dimensions
  const encWidth = width - (width % 2);
  const encHeight = height - (height % 2);
  if (encWidth < 16 || encHeight < 16) return null;

  const hasAudioMode = project.audio.mode !== 'none';
  const isReciterMode = project.audio.mode === 'reciter';
  const isCustomMode = project.audio.mode === 'custom';

  const videoConfig = await pickSupportedVideoConfig(encWidth, encHeight, fps, bitrate);
  if (!videoConfig) return null;

  const audioConfig = hasAudioMode ? await pickSupportedAudioConfig() : null;
  if (hasAudioMode && !audioConfig) return null;

  throwIfAborted(signal);

  const totalFrames = Math.max(1, Math.ceil(totalDurationSec * fps));
  const frameDurationUs = Math.round(1_000_000 / fps);
  const keyFrameInterval = fps * 2;
  const maxVideoQueue = isLowMemoryDevice ? 4 : 8;
  const maxAudioQueue = isLowMemoryDevice ? 10 : 18;
  const sampleRate = audioConfig?.sampleRate ?? 48000;
  const totalAudioSamples = Math.max(1, Math.round(totalDurationSec * sampleRate));
  const volume = Math.max(0, Math.min(1, project.audio.volume));

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width: encWidth,
      height: encHeight,
      frameRate: fps,
    },
    audio: audioConfig
      ? {
          codec: 'aac',
          numberOfChannels: 2,
          sampleRate,
        }
      : undefined,
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });

  let encoderError: Error | null = null;
  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => {
      try {
        muxer.addVideoChunk(chunk, meta);
      } catch (err) {
        if (!encoderError) {
          encoderError = err instanceof Error ? err : new Error(String(err));
        }
      }
    },
    error: (err) => {
      if (!encoderError) {
        encoderError = err instanceof Error ? err : new Error(String(err));
      }
    },
  });

  let audioEncoder: AudioEncoder | null = null;
  if (audioConfig) {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => {
        try {
          muxer.addAudioChunk(chunk, meta);
        } catch (err) {
          if (!encoderError) {
            encoderError = err instanceof Error ? err : new Error(String(err));
          }
        }
      },
      error: (err) => {
        if (!encoderError) {
          encoderError = err instanceof Error ? err : new Error(String(err));
        }
      },
    });
  }

  try {
    videoEncoder.configure(videoConfig);
    if (audioEncoder && audioConfig) {
      audioEncoder.configure(audioConfig);
    }

    // Encode each slide's audio lazily as the video timeline reaches that slide so peak RAM stays flat
    let nextSlideAudioIdx = 0;
    let encodedAudioSampleCursor = 0;
    const renderStartPerf = performance.now();

    const encodeSlideAudioIfNeeded = async (targetTimeSec: number) => {
      if (!audioEncoder) return;
      if (isCustomMode) {
        const targetSample = Math.min(totalAudioSamples, Math.round(targetTimeSec * sampleRate));
        if (targetSample > encodedAudioSampleCursor) {
          await encodeCustomLoopedAudioRange({
            audioEncoder,
            buf: customAudioBuffer,
            rangeStartSample: encodedAudioSampleCursor,
            rangeEndSample: targetSample,
            totalSamples: totalAudioSamples,
            targetSampleRate: sampleRate,
            volume,
            maxQueue: maxAudioQueue,
            signal,
          });
          encodedAudioSampleCursor = targetSample;
        }
        return;
      }

      if (!isReciterMode) return;

      while (nextSlideAudioIdx < project.slides.length) {
        const slideStartSec = slideStartTimes[nextSlideAudioIdx] ?? 0;
        if (slideStartSec > targetTimeSec + 0.001 && nextSlideAudioIdx > 0) break;

        const slide = project.slides[nextSlideAudioIdx];
        const slideDur = Math.max(0.5, slide.durationSec || 5);
        const isLastSlide = nextSlideAudioIdx === project.slides.length - 1;
        const slotEndSec = isLastSlide
          ? totalDurationSec
          : Math.min(totalDurationSec, slideStartTimes[nextSlideAudioIdx + 1] ?? slideStartSec + slideDur);
        const slotEndSample = isLastSlide
          ? totalAudioSamples
          : Math.min(totalAudioSamples, Math.round(slotEndSec * sampleRate));

        let decoded: DecodedSlideAudio | null = null;
        if (preloadedSlideAudios) {
          decoded = preloadedSlideAudios[nextSlideAudioIdx] ?? null;
        } else if (prewarmedSlices?.has(nextSlideAudioIdx)) {
          decoded = prewarmedSlices.get(nextSlideAudioIdx) ?? null;
          prewarmedSlices.delete(nextSlideAudioIdx);
        } else if (slide.audioUrl && !isSlideAudioMarkedUnavailable(slide) && audioCtx) {
          decoded = await getDecodedSlideAudio(slide, audioCtx, signal);
          throwIfAborted(signal);
          if (!decoded) {
            const permanentlyMissing = isSlideAudioMarkedUnavailable(slide);
            delete slide.audioUrl;
            delete slide.extraAudioUrls;
            delete slide.audioMergeRange;
            delete slide.audioStartSec;
            delete slide.audioEndSec;
            if (!slide.audioUnavailableReason) {
              slide.audioUnavailableReason = permanentlyMissing
                ? 'verse-not-recorded'
                : 'audio-unavailable';
            }
          }
        }

        let localOffset = 0;
        let playDuration = 0;
        if (decoded) {
          const { buf, bufferOffsetSec } = decoded;
          const hasSlice =
            typeof slide.audioStartSec === 'number' &&
            typeof slide.audioEndSec === 'number' &&
            slide.audioEndSec > slide.audioStartSec;
          localOffset = hasSlice ? Math.max(0, slide.audioStartSec! - bufferOffsetSec) : 0;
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
          playDuration = Math.min(availableSpan, slideDur);
        }

        await encodeSlideAudioSegment({
          audioEncoder,
          decoded,
          localOffsetSec: localOffset,
          playDurationSec: playDuration,
          slotStartSample: encodedAudioSampleCursor,
          slotEndSample,
          targetSampleRate: sampleRate,
          volume,
          maxQueue: maxAudioQueue,
          signal,
        });
        encodedAudioSampleCursor = slotEndSample;
        nextSlideAudioIdx++;
        if (encoderError) throw encoderError;
      }
    };

    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      throwIfAborted(signal);
      if (encoderError) throw encoderError;

      const timeSec = Math.min(totalDurationSec, frameIdx / fps);

      // Keep audio track encoded ahead of / alongside video frame timeline
      await encodeSlideAudioIfNeeded(timeSec);
      if (encoderError) throw encoderError;

      renderStudioFrame({
        ctx,
        width: encWidth,
        height: encHeight,
        project,
        timeSec,
        totalDurationSec,
        bgImage,
        bgVideo: null,
        bgPosterImage,
        watermarkImage,
        showSafeZone: false,
      });

      const frame = new VideoFrame(offscreen, {
        timestamp: Math.round((frameIdx * 1_000_000) / fps),
        duration: frameDurationUs,
      });
      try {
        videoEncoder.encode(frame, { keyFrame: frameIdx % keyFrameInterval === 0 });
      } finally {
        frame.close();
      }

      if (videoEncoder.encodeQueueSize > maxVideoQueue) {
        await waitForQueueRoom(videoEncoder, maxVideoQueue, signal);
      }

      if (frameIdx % 4 === 0 || frameIdx === totalFrames - 1) {
        const pct = Math.min(96, Math.round(16 + ((frameIdx + 1) / totalFrames) * 80));
        const wallElapsedSec = (performance.now() - renderStartPerf) / 1000;
        const speedMult = wallElapsedSec > 0.25 ? Math.max(0.1, timeSec / wallElapsedSec) : 0;
        const speedLabel = speedMult >= 1.1 ? ` • ${speedMult.toFixed(1)}× speed` : '';
        onProgress(
          pct,
          `Fast rendering ${formatName} (${timeSec.toFixed(1)}s / ${totalDurationSec.toFixed(1)}s${speedLabel})...`
        );
        await yieldToUi();
      }
    }

    // Flush any remaining trailing audio samples up to totalAudioSamples
    if (audioEncoder && encodedAudioSampleCursor < totalAudioSamples) {
      if (isCustomMode) {
        await encodeCustomLoopedAudioRange({
          audioEncoder,
          buf: customAudioBuffer,
          rangeStartSample: encodedAudioSampleCursor,
          rangeEndSample: totalAudioSamples,
          totalSamples: totalAudioSamples,
          targetSampleRate: sampleRate,
          volume,
          maxQueue: maxAudioQueue,
          signal,
        });
      } else {
        await encodeSlideAudioSegment({
          audioEncoder,
          decoded: null,
          localOffsetSec: 0,
          playDurationSec: 0,
          slotStartSample: encodedAudioSampleCursor,
          slotEndSample: totalAudioSamples,
          targetSampleRate: sampleRate,
          volume,
          maxQueue: maxAudioQueue,
          signal,
        });
      }
      encodedAudioSampleCursor = totalAudioSamples;
    }

    throwIfAborted(signal);
    onProgress(97, 'Finalizing MP4 video...');
    await videoEncoder.flush();
    if (audioEncoder) {
      await audioEncoder.flush();
    }
    if (encoderError) throw encoderError;

    muxer.finalize();
    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    if (blob.size === 0) {
      throw new Error('Fast MP4 encoder produced an empty file.');
    }

    const url = URL.createObjectURL(blob);
    const safeTitle = (project.title || 'quran-video')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const fileName = `${safeTitle || 'quran-video'}-${aspectRatioLabel.replace(':', 'x')}-${encWidth}x${encHeight}.mp4`;

    onProgress(100, 'Render complete.');
    const recitationCoverage = analyzeReciterCoverage(
      project.slides,
      project.audio.reciterId,
      project.audio.mode
    );

    return {
      blob,
      url,
      fileName,
      mimeType: 'video/mp4',
      extension: 'mp4',
      width: encWidth,
      height: encHeight,
      durationSec: totalDurationSec,
      recitationCoverage,
    };
  } finally {
    try {
      if (videoEncoder.state !== 'closed') videoEncoder.close();
    } catch {
      // ignore
    }
    if (audioEncoder) {
      try {
        if (audioEncoder.state !== 'closed') audioEncoder.close();
      } catch {
        // ignore
      }
    }
    if (isLowMemoryDevice) {
      releaseAudioMemoryCaches(true);
    }
  }
}
