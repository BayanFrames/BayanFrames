import { QuranSlide } from '../../types';
import { fromGlobalAyahNumber } from '../data/quranLibrary';

export interface ActiveAudioWindow {
  startSec: number;
  endSec: number;
  durationSec: number;
}

export interface DecodedSlideAudio {
  buf: AudioBuffer;
  /** Offset in seconds of sample 0 relative to the full source recording (0 for whole-file clips, >0 for server-sliced surah windows). */
  bufferOffsetSec: number;
}

type CachedMeasurement = ActiveAudioWindow | 'unavailable';

const measuredWindowCache = new Map<string, CachedMeasurement>();
const decodedBufferCache = new Map<string, AudioBuffer | 'unavailable'>();
const decodeInFlight = new Map<string, Promise<AudioBuffer | null>>();

const decodedSliceCache = new Map<string, DecodedSlideAudio | 'unavailable'>();
const sliceInFlight = new Map<string, Promise<DecodedSlideAudio | null>>();

const decodedMergedCache = new Map<string, DecodedSlideAudio | 'unavailable'>();
const mergedInFlight = new Map<string, Promise<DecodedSlideAudio | null>>();

const decodedFullSurahCache = new Map<string, AudioBuffer | 'unavailable'>();
const fullSurahInFlight = new Map<string, Promise<AudioBuffer | null>>();

const LOW_MEMORY_DEVICE =
  typeof navigator !== 'undefined' &&
  (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') ||
    (typeof (navigator as Navigator & { deviceMemory?: number }).deviceMemory === 'number' &&
      (navigator as Navigator & { deviceMemory?: number }).deviceMemory! <= 4));

const FETCH_TIMEOUT_MS = 25000;
const SLICE_FETCH_TIMEOUT_MS = 120000;
const MAX_BUFFER_CACHE = LOW_MEMORY_DEVICE ? 12 : 24;
const MAX_SLICE_CACHE = LOW_MEMORY_DEVICE ? 12 : 32;
const MAX_MERGED_CACHE = LOW_MEMORY_DEVICE ? 8 : 16;
const MAX_FULL_SURAH_CACHE = 1;
const MAX_MEASURED_WINDOW_CACHE = 200;

const MAX_BUFFER_CACHE_BYTES = (LOW_MEMORY_DEVICE ? 12 : 32) * 1024 * 1024;
const MAX_SLICE_CACHE_BYTES = (LOW_MEMORY_DEVICE ? 16 : 48) * 1024 * 1024;
const MAX_MERGED_CACHE_BYTES = (LOW_MEMORY_DEVICE ? 8 : 24) * 1024 * 1024;
const MAX_FULL_SURAH_CACHE_BYTES = (LOW_MEMORY_DEVICE ? 16 : 96) * 1024 * 1024;

// Hard safety caps BEFORE calling res.arrayBuffer() / ctx.decodeAudioData() so mobile browsers
// never allocate hundreds of megabytes of uncompressed float32 PCM and crash with "Aw, Snap!".
const MAX_FULL_SURAH_DOWNLOAD_BYTES = (LOW_MEMORY_DEVICE ? 4 : 10) * 1024 * 1024;
const MAX_RANGE_SLICE_BYTES = (LOW_MEMORY_DEVICE ? 5 : 10) * 1024 * 1024;

// Verified CORS-enabled EveryAyah mirrors (Access-Control-Allow-Origin: *) for every
// cdn.islamic.network reciter in the library, allowing direct browser playback & export
// even when deployed on static hosts without /api/audio-proxy (e.g. Vercel static builds).
const ISLAMIC_NETWORK_TO_EVERYAYAH: Record<string, string> = {
  'ar.alafasy': 'Alafasy_128kbps',
  'ar.abdulbasitmurattal': 'Abdul_Basit_Murattal_192kbps',
  'ar.abdulsamad': 'AbdulSamad_64kbps_QuranExplorer.Com',
  'ar.husary': 'Husary_128kbps',
  'ar.husarymujawwad': 'Husary_128kbps_Mujawwad',
  'ar.minshawi': 'Minshawy_Murattal_128kbps',
  'ar.minshawimujawwad': 'Minshawy_Mujawwad_192kbps',
  'ar.mahermuaiqly': 'MaherAlMuaiqly128kbps',
  'ar.abdurrahmaansudais': 'Abdurrahmaan_As-Sudais_192kbps',
  'ar.saoodshuraym': 'Saood_ash-Shuraym_128kbps',
  'ar.shaatree': 'Abu_Bakr_Ash-Shaatree_128kbps',
  'ar.ahmedajamy': 'ahmed_ibn_ali_al_ajamy_128kbps',
  'ar.hanirifai': 'Hani_Rifai_192kbps',
  'ar.abdullahbasfar': 'Abdullah_Basfar_192kbps',
  'ar.hudhaify': 'Hudhaify_128kbps',
  'ar.muhammadayyoub': 'Muhammad_Ayyoub_128kbps',
  'ar.muhammadjibreel': 'Muhammad_Jibreel_128kbps',
  'ar.ibrahimakhbar': 'Ibrahim_Akhdar_32kbps',
  'ar.aymanswoaid': 'Ayman_Sowaid_64kbps',
  'ar.parhizgar': 'Parhizgar_48kbps',
};

const CORS_DIRECT_AUDIO_HOSTS = new Set([
  'everyayah.com',
  'www.everyayah.com',
  'cdn.mp3quran.net',
  'verses.quran.com',
  'audio.qurancdn.com',
]);

let audioProxyEndpointMissing = false;
let audioSliceEndpointMissing = false;

let sharedAudioCtx: AudioContext | null = null;

export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

export function toProxiedAudioUrl(url: string): string {
  return url.startsWith('blob:') || url.startsWith('data:') || url.startsWith('/')
    ? url
    : `/api/audio-proxy?url=${encodeURIComponent(url)}`;
}

function isMissingEndpointResponse(res: Response): boolean {
  if (res.status !== 404 && res.status !== 405 && res.status !== 501) return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  return !ct.includes('application/json');
}

function resolveCorsDirectAudioUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (CORS_DIRECT_AUDIO_HOSTS.has(host)) {
      return url;
    }
    if (host === 'cdn.islamic.network') {
      const m = parsed.pathname.match(/^\/quran\/audio\/\d+\/([^/]+)\/(\d+)\.mp3$/);
      if (m) {
        const folder = ISLAMIC_NETWORK_TO_EVERYAYAH[m[1]];
        const globalNum = Number(m[2]);
        const loc = folder && Number.isInteger(globalNum) ? fromGlobalAyahNumber(globalNum) : null;
        if (folder && loc) {
          const sss = String(loc.surahNumber).padStart(3, '0');
          const aaa = String(loc.ayahNumber).padStart(3, '0');
          return `https://everyayah.com/data/${folder}/${sss}${aaa}.mp3`;
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Returns ordered fetch candidates for an audio URL: prefers CORS-enabled direct CDN URLs
 * (so playback & export work on static hosts like Vercel with zero proxy dependency),
 * then falls back to /api/audio-proxy when available.
 */
export function getAudioFetchCandidates(url: string): string[] {
  if (!url) return [];
  if (url.startsWith('blob:') || url.startsWith('data:') || url.startsWith('/')) {
    return [url];
  }
  const candidates: string[] = [];
  const directUrl = resolveCorsDirectAudioUrl(url);
  if (directUrl) {
    candidates.push(directUrl);
  }
  if (!audioProxyEndpointMissing) {
    const proxied = toProxiedAudioUrl(url);
    if (!candidates.includes(proxied)) {
      candidates.push(proxied);
    }
  }
  if (candidates.length === 0) {
    candidates.push(url);
  }
  return candidates;
}

export function resolvePreferredAudioUrl(url: string): string {
  return getAudioFetchCandidates(url)[0] || url;
}

export function isFullSurahMp3QuranUrl(url?: string): boolean {
  return Boolean(url && url.includes('cdn.mp3quran.net'));
}

function hasValidAudioBounds(
  slide: Pick<QuranSlide, 'audioStartSec' | 'audioEndSec'>
): boolean {
  return (
    typeof slide.audioStartSec === 'number' &&
    typeof slide.audioEndSec === 'number' &&
    Number.isFinite(slide.audioStartSec) &&
    Number.isFinite(slide.audioEndSec) &&
    slide.audioEndSec > slide.audioStartSec
  );
}

/**
 * Quantizes slice bounds to integer seconds before hitting /api/audio-slice so sync measurement,
 * live preview playback, and video export share identical cached PCM WAV slices.
 */
function buildSliceRequestKey(url: string, startSec: number, endSec: number): {
  qStart: number;
  qEnd: number;
  sliceUrl: string;
} {
  const qStart = Math.max(0, Math.floor(startSec));
  const qEnd = Math.max(qStart + 1, Math.ceil(endSec));
  const sliceUrl = `/api/audio-slice?url=${encodeURIComponent(url)}&startSec=${qStart}&endSec=${qEnd}`;
  return { qStart, qEnd, sliceUrl };
}

export function toAudioSliceUrl(url: string, startSec: number, endSec: number): string {
  return buildSliceRequestKey(url, startSec, endSec).sliceUrl;
}

function setBoundedCache<T>(map: Map<string, T>, key: string, value: T, maxSize: number) {
  if (map.has(key)) {
    map.delete(key);
  }
  while (map.size >= maxSize) {
    const oldestKey = map.keys().next().value;
    if (!oldestKey) break;
    map.delete(oldestKey);
  }
  map.set(key, value);
}

function estimateAudioBytes(entry: AudioBuffer | DecodedSlideAudio | 'unavailable'): number {
  if (entry === 'unavailable') return 0;
  const buf = 'buf' in entry ? entry.buf : entry;
  return buf.length * buf.numberOfChannels * 4;
}

function setByteBoundedCache<T extends AudioBuffer | DecodedSlideAudio | 'unavailable'>(
  map: Map<string, T>,
  key: string,
  value: T,
  maxEntries: number,
  maxBytes: number
) {
  const incomingBytes = estimateAudioBytes(value);
  if (incomingBytes > maxBytes) {
    // Still drop any existing stale entry, but refuse to pin oversized PCM buffers in RAM
    map.delete(key);
    return;
  }
  if (map.has(key)) {
    map.delete(key);
  }
  let totalBytes = 0;
  for (const existing of map.values()) {
    totalBytes += estimateAudioBytes(existing);
  }
  while (map.size >= maxEntries || totalBytes + incomingBytes > maxBytes) {
    const oldestKey = map.keys().next().value;
    if (!oldestKey) break;
    const oldest = map.get(oldestKey);
    if (oldest) totalBytes -= estimateAudioBytes(oldest);
    map.delete(oldestKey);
  }
  map.set(key, value);
}

/**
 * Releases cached decoded PCM AudioBuffers to prevent browser OOM ("Aw, Snap!") crashes
 * on phones, tablets, and low-memory laptops.
 */
export function releaseAudioMemoryCaches(aggressive = false): void {
  decodedFullSurahCache.clear();
  if (aggressive) {
    decodedBufferCache.clear();
    decodedSliceCache.clear();
    decodedMergedCache.clear();
  }
}

function touchCache<T>(map: Map<string, T>, key: string, value: T) {
  map.delete(key);
  map.set(key, value);
}

async function fetchWithTimeout(
  url: string,
  signal?: AbortSignal,
  timeoutMs = FETCH_TIMEOUT_MS,
  headers?: HeadersInit
): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    return await fetch(url, { signal: controller.signal, ...(headers ? { headers } : {}) });
  } catch (err: any) {
    if (timedOut && !signal?.aborted) {
      throw new Error('Request timed out');
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

function getRetryDelayMs(res: Response | null, attempt: number): number {
  const retryAfter = res?.headers.get('Retry-After');
  if (retryAfter) {
    const parsed = Number(retryAfter);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.min(5000, Math.round(parsed * 1000));
    }
  }
  return attempt === 0 ? 350 : 1000;
}

/**
 * Fetches and decodes an audio URL into an AudioBuffer with in-memory LRU caching
 * so sync measurement, live preview playback, and video export share identical sample data.
 */
export async function getOrDecodeAudioBuffer(
  url: string,
  targetCtx?: AudioContext | null,
  signal?: AbortSignal
): Promise<AudioBuffer | null> {
  if (!url) return null;
  const cacheKey = url;
  const cached = decodedBufferCache.get(cacheKey);
  if (cached === 'unavailable') return null;
  if (cached && (!targetCtx || cached.sampleRate === targetCtx.sampleRate)) {
    touchCache(decodedBufferCache, cacheKey, cached);
    return cached;
  }

  const canShareInFlight = !signal && (!targetCtx || targetCtx === getSharedAudioContext());
  if (canShareInFlight) {
    const inFlight = decodeInFlight.get(cacheKey);
    if (inFlight) return inFlight;
  }

  const ctx = targetCtx || getSharedAudioContext();
  if (!ctx) return null;

  const task = (async (): Promise<AudioBuffer | null> => {
    const candidates = getAudioFetchCandidates(url);
    let confirmedUpstreamMissing = false;
    let triedAnyRealUpstream = false;

    for (const candidateUrl of candidates) {
      if (signal?.aborted) return null;
      const isProxy = candidateUrl.startsWith('/api/audio-proxy');
      if (isProxy && audioProxyEndpointMissing) continue;

      const timeoutMs = isFullSurahMp3QuranUrl(url) ? SLICE_FETCH_TIMEOUT_MS : FETCH_TIMEOUT_MS;
      for (let attempt = 0; attempt < 2; attempt++) {
        if (signal?.aborted) return null;
        try {
          const res = await fetchWithTimeout(candidateUrl, signal, timeoutMs);

          if (isProxy && isMissingEndpointResponse(res)) {
            audioProxyEndpointMissing = true;
            break;
          }

          triedAnyRealUpstream = true;
          if (res.status === 404 || res.status === 410 || res.status === 415) {
            confirmedUpstreamMissing = true;
            break;
          }
          if (!res.ok) {
            if (attempt < 1 && (res.status === 429 || res.status >= 500)) {
              await new Promise((r) => setTimeout(r, getRetryDelayMs(res, attempt)));
              continue;
            }
            break;
          }

          const arr = await res.arrayBuffer();
          if (signal?.aborted) return null;
          const buf = await ctx.decodeAudioData(arr);

          if (canShareInFlight) {
            setByteBoundedCache(
              decodedBufferCache,
              cacheKey,
              buf,
              MAX_BUFFER_CACHE,
              MAX_BUFFER_CACHE_BYTES
            );
          }
          return buf;
        } catch (err: any) {
          if (signal?.aborted) return null;
          if (attempt < 1) {
            await new Promise((r) => setTimeout(r, getRetryDelayMs(null, attempt)));
          }
        }
      }
    }

    if (confirmedUpstreamMissing && triedAnyRealUpstream && canShareInFlight) {
      setBoundedCache(decodedBufferCache, cacheKey, 'unavailable', MAX_BUFFER_CACHE);
    }
    return null;
  })().finally(() => {
    if (canShareInFlight) {
      decodeInFlight.delete(cacheKey);
    }
  });

  if (canShareInFlight) {
    decodeInFlight.set(cacheKey, task);
  }
  return task;
}

function findCoveringSlice(
  url: string,
  startSec: number,
  endSec: number,
  requiredSampleRate?: number
): DecodedSlideAudio | null {
  const encodedPrefix = `/api/audio-slice?url=${encodeURIComponent(url)}&`;
  for (const [key, entry] of decodedSliceCache.entries()) {
    if (entry === 'unavailable' || !key.startsWith(encodedPrefix)) continue;
    if (requiredSampleRate && entry.buf.sampleRate !== requiredSampleRate) continue;
    const covStart = entry.bufferOffsetSec;
    const covEnd = entry.bufferOffsetSec + entry.buf.duration;
    if (covStart <= startSec + 0.01 && covEnd >= endSec - 0.01) {
      touchCache(decodedSliceCache, key, entry);
      return entry;
    }
  }
  return null;
}

const MPEG_V1_L3_KBPS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const MPEG_V2_L3_KBPS = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
const MPEG_V1_SR = [44100, 48000, 32000, 0];
const MPEG_V2_SR = [22050, 24000, 16000, 0];
const MPEG_V25_SR = [11025, 12000, 8000, 0];

interface ParsedMpegFrame {
  offset: number;
  version: number; // 3 = MPEG1, 2 = MPEG2, 0 = MPEG2.5
  bitrateKbps: number;
  sampleRate: number;
  frameLength: number;
}

interface Mp3StreamMeta {
  totalBytes: number;
  audioStartByte: number;
  version: number;
  bitrateKbps: number;
  sampleRate: number;
  bytesPerSec: number;
  isCbr: boolean;
}

const mp3StreamMetaCache = new Map<string, Mp3StreamMeta | 'unsupported' | 'unavailable'>();
const mp3StreamMetaInFlight = new Map<string, Promise<Mp3StreamMeta | 'unsupported' | 'unavailable'>>();

function parseMpegLayer3Header(bytes: Uint8Array, offset: number): ParsedMpegFrame | null {
  if (offset < 0 || offset + 4 > bytes.length) return null;
  if (bytes[offset] !== 0xff || (bytes[offset + 1] & 0xe0) !== 0xe0) return null;

  const b1 = bytes[offset + 1];
  const b2 = bytes[offset + 2];
  const version = (b1 >> 3) & 0x03;
  const layer = (b1 >> 1) & 0x03;
  const bitrateIdx = (b2 >> 4) & 0x0f;
  const srIdx = (b2 >> 2) & 0x03;
  const padding = (b2 >> 1) & 0x01;

  if (version === 1 || layer !== 1 || bitrateIdx === 0 || bitrateIdx === 15 || srIdx === 3) {
    return null;
  }

  const bitrateKbps = version === 3 ? MPEG_V1_L3_KBPS[bitrateIdx] : MPEG_V2_L3_KBPS[bitrateIdx];
  const sampleRate =
    version === 3 ? MPEG_V1_SR[srIdx] : version === 2 ? MPEG_V2_SR[srIdx] : MPEG_V25_SR[srIdx];
  if (!bitrateKbps || !sampleRate) return null;

  const samplesPerFrame = version === 3 ? 1152 : 576;
  const frameLength = Math.floor((samplesPerFrame * (bitrateKbps * 1000)) / 8 / sampleRate) + padding;
  if (frameLength < 24 || frameLength > 4096) return null;

  return { offset, version, bitrateKbps, sampleRate, frameLength };
}

function findValidatedMpegSync(
  bytes: Uint8Array,
  startOffset = 0,
  expected?: { version: number; bitrateKbps: number; sampleRate: number },
  minConsecutiveFrames = 3
): ParsedMpegFrame | null {
  const limit = bytes.length - 4;
  for (let i = Math.max(0, startOffset); i <= limit; i++) {
    if (bytes[i] !== 0xff || (bytes[i + 1] & 0xe0) !== 0xe0) continue;
    const first = parseMpegLayer3Header(bytes, i);
    if (!first) continue;
    if (
      expected &&
      (first.version !== expected.version ||
        first.bitrateKbps !== expected.bitrateKbps ||
        first.sampleRate !== expected.sampleRate)
    ) {
      continue;
    }

    let ok = true;
    let cursor = i + first.frameLength;
    for (let f = 1; f < minConsecutiveFrames; f++) {
      if (cursor + 4 > bytes.length) {
        ok = f >= 2; // allow 2 consecutive frames near end of tiny buffers
        break;
      }
      const next = parseMpegLayer3Header(bytes, cursor);
      if (
        !next ||
        next.version !== first.version ||
        next.sampleRate !== first.sampleRate ||
        (expected && next.bitrateKbps !== expected.bitrateKbps)
      ) {
        ok = false;
        break;
      }
      cursor += next.frameLength;
    }
    if (ok) return first;
  }
  return null;
}

function hasVbrHeaderTag(bytes: Uint8Array, frameOffset: number): boolean {
  const end = Math.min(bytes.length, frameOffset + 256);
  for (let i = frameOffset; i + 4 <= end; i++) {
    const a = bytes[i];
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    const d = bytes[i + 3];
    // "Xing", "VBRI" (note "Info" is CBR LAME tag, safe for CBR)
    if ((a === 0x58 && b === 0x69 && c === 0x6e && d === 0x67) || (a === 0x56 && b === 0x42 && c === 0x52 && d === 0x49)) {
      return true;
    }
  }
  return false;
}

function parseTotalBytesFromContentRange(res: Response): number | null {
  const cr = res.headers.get('Content-Range');
  if (cr) {
    const m = cr.match(/\/(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > 0) return n;
    }
  }
  return null;
}

function parseId3v2Size(bytes: Uint8Array): number {
  if (bytes.length < 10) return 0;
  if (bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) return 0; // "ID3"
  const flags = bytes[5];
  const size =
    ((bytes[6] & 0x7f) << 21) |
    ((bytes[7] & 0x7f) << 14) |
    ((bytes[8] & 0x7f) << 7) |
    (bytes[9] & 0x7f);
  const footer = (flags & 0x10) !== 0 ? 10 : 0;
  return 10 + size + footer;
}

async function probeMp3StreamMeta(
  url: string,
  signal?: AbortSignal
): Promise<Mp3StreamMeta | 'unsupported' | 'unavailable'> {
  const cached = mp3StreamMetaCache.get(url);
  if (cached) return cached;

  const canShare = !signal;
  if (canShare) {
    const existing = mp3StreamMetaInFlight.get(url);
    if (existing) return existing;
  }

  const task = (async (): Promise<Mp3StreamMeta | 'unsupported' | 'unavailable'> => {
    try {
      const hdrRes = await fetchWithTimeout(url, signal, FETCH_TIMEOUT_MS, {
        Range: 'bytes=0-63',
      });
      if (hdrRes.status === 404 || hdrRes.status === 410 || hdrRes.status === 415) {
        mp3StreamMetaCache.set(url, 'unavailable');
        return 'unavailable';
      }
      if (hdrRes.status !== 206) {
        mp3StreamMetaCache.set(url, 'unsupported');
        return 'unsupported';
      }
      const totalBytes = parseTotalBytesFromContentRange(hdrRes);
      if (!totalBytes || totalBytes < 4096) {
        mp3StreamMetaCache.set(url, 'unsupported');
        return 'unsupported';
      }

      const hdrBytes = new Uint8Array(await hdrRes.arrayBuffer());
      if (signal?.aborted) return 'unsupported';
      const id3End = parseId3v2Size(hdrBytes);
      if (id3End >= totalBytes - 1024) {
        mp3StreamMetaCache.set(url, 'unsupported');
        return 'unsupported';
      }

      const probeStartEnd = Math.min(totalBytes - 1, id3End + 4095);
      const midOffset = id3End + Math.floor((totalBytes - id3End) / 2);
      const probeMidEnd = Math.min(totalBytes - 1, midOffset + 4095);

      const [startRes, midRes] = await Promise.all([
        fetchWithTimeout(url, signal, FETCH_TIMEOUT_MS, {
          Range: `bytes=${id3End}-${probeStartEnd}`,
        }),
        fetchWithTimeout(url, signal, FETCH_TIMEOUT_MS, {
          Range: `bytes=${midOffset}-${probeMidEnd}`,
        }),
      ]);
      if (signal?.aborted) return 'unsupported';
      if (startRes.status !== 206 || midRes.status !== 206) {
        mp3StreamMetaCache.set(url, 'unsupported');
        return 'unsupported';
      }

      const startBytes = new Uint8Array(await startRes.arrayBuffer());
      const midBytes = new Uint8Array(await midRes.arrayBuffer());
      const firstFrame = findValidatedMpegSync(startBytes, 0, undefined, 3);
      if (!firstFrame || hasVbrHeaderTag(startBytes, firstFrame.offset)) {
        mp3StreamMetaCache.set(url, 'unsupported');
        return 'unsupported';
      }

      const midFrame = findValidatedMpegSync(
        midBytes,
        0,
        {
          version: firstFrame.version,
          bitrateKbps: firstFrame.bitrateKbps,
          sampleRate: firstFrame.sampleRate,
        },
        2
      );
      if (!midFrame) {
        mp3StreamMetaCache.set(url, 'unsupported');
        return 'unsupported';
      }

      const meta: Mp3StreamMeta = {
        totalBytes,
        audioStartByte: id3End + firstFrame.offset,
        version: firstFrame.version,
        bitrateKbps: firstFrame.bitrateKbps,
        sampleRate: firstFrame.sampleRate,
        bytesPerSec: (firstFrame.bitrateKbps * 1000) / 8,
        isCbr: true,
      };
      mp3StreamMetaCache.set(url, meta);
      return meta;
    } catch {
      return 'unsupported';
    }
  })().finally(() => {
    if (canShare) {
      mp3StreamMetaInFlight.delete(url);
    }
  });

  if (canShare) {
    mp3StreamMetaInFlight.set(url, task);
  }
  return task;
}

/**
 * Slices a CBR MP3Quran recording directly in the browser using HTTP Byte-Range requests,
 * downloading only ~200–500 KB per ayah instead of decoding a 40–120 MB full-surah MP3
 * into 1+ GB of uncompressed PCM RAM (which causes "Aw, Snap!" crashes on mobile Chrome).
 */
async function getRangeSlicedMp3QuranAudio(
  url: string,
  qStart: number,
  qEnd: number,
  ctx: AudioContext,
  signal?: AbortSignal
): Promise<{ status: 'ok'; audio: DecodedSlideAudio } | { status: 'unavailable' } | { status: 'unsupported' }> {
  const meta = await probeMp3StreamMeta(url, signal);
  if (signal?.aborted) return { status: 'unsupported' };
  if (meta === 'unavailable') return { status: 'unavailable' };
  if (meta === 'unsupported' || !meta.isCbr || meta.bytesPerSec <= 0) {
    return { status: 'unsupported' };
  }

  const padSec = 0.75;
  const sliceStartSec = Math.max(0, qStart - padSec);
  const sliceEndSec = qEnd + padSec + 0.35;

  const byteStart = Math.max(
    meta.audioStartByte,
    meta.audioStartByte + Math.floor(sliceStartSec * meta.bytesPerSec)
  );
  const byteEnd = Math.min(
    meta.totalBytes - 1,
    meta.audioStartByte + Math.ceil(sliceEndSec * meta.bytesPerSec)
  );

  if (byteEnd <= byteStart + 64 || byteEnd - byteStart > MAX_RANGE_SLICE_BYTES) {
    return { status: 'unsupported' };
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    if (signal?.aborted) return { status: 'unsupported' };
    try {
      const res = await fetchWithTimeout(url, signal, FETCH_TIMEOUT_MS, {
        Range: `bytes=${byteStart}-${byteEnd}`,
      });
      if (res.status === 404 || res.status === 410 || res.status === 415) {
        return { status: 'unavailable' };
      }
      if (res.status !== 206) {
        if (attempt < 1 && (res.status === 429 || res.status >= 500)) {
          await new Promise((r) => setTimeout(r, getRetryDelayMs(res, attempt)));
          continue;
        }
        return { status: 'unsupported' };
      }

      const chunk = new Uint8Array(await res.arrayBuffer());
      if (signal?.aborted) return { status: 'unsupported' };

      const frame = findValidatedMpegSync(
        chunk,
        0,
        {
          version: meta.version,
          bitrateKbps: meta.bitrateKbps,
          sampleRate: meta.sampleRate,
        },
        3
      );
      if (!frame) return { status: 'unsupported' };

      // Walk frame headers to trim any incomplete trailing partial frame cleanly
      let cleanEnd = frame.offset;
      while (cleanEnd + 4 <= chunk.length) {
        const hdr = parseMpegLayer3Header(chunk, cleanEnd);
        if (!hdr || hdr.version !== meta.version || hdr.sampleRate !== meta.sampleRate) break;
        if (cleanEnd + hdr.frameLength > chunk.length) break;
        cleanEnd += hdr.frameLength;
      }
      if (cleanEnd <= frame.offset + 64) return { status: 'unsupported' };

      const alignedCopy = chunk.slice(frame.offset, cleanEnd).buffer;
      const buf = await ctx.decodeAudioData(alignedCopy);
      const bufferOffsetSec = (byteStart + frame.offset - meta.audioStartByte) / meta.bytesPerSec;
      return {
        status: 'ok',
        audio: { buf, bufferOffsetSec: Math.max(0, bufferOffsetSec) },
      };
    } catch {
      if (signal?.aborted) return { status: 'unsupported' };
      if (attempt < 1) {
        await new Promise((r) => setTimeout(r, getRetryDelayMs(null, attempt)));
      }
    }
  }
  return { status: 'unsupported' };
}

async function getDecodedFullSurahBuffer(
  url: string,
  targetCtx: AudioContext,
  signal?: AbortSignal
): Promise<AudioBuffer | null> {
  const cached = decodedFullSurahCache.get(url);
  if (cached === 'unavailable') return null;
  if (cached && cached.sampleRate === targetCtx.sampleRate) {
    touchCache(decodedFullSurahCache, url, cached);
    return cached;
  }

  const isSharedCtx = targetCtx === getSharedAudioContext();
  const canShareInFlight = !signal && isSharedCtx;
  if (canShareInFlight) {
    const inFlight = fullSurahInFlight.get(url);
    if (inFlight) return inFlight;
  }

  const task = (async (): Promise<AudioBuffer | null> => {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (signal?.aborted) return null;
      try {
        const res = await fetchWithTimeout(url, signal, SLICE_FETCH_TIMEOUT_MS);
        if (res.status === 404 || res.status === 410 || res.status === 415) {
          setBoundedCache(decodedFullSurahCache, url, 'unavailable', MAX_FULL_SURAH_CACHE);
          return null;
        }
        if (!res.ok) {
          if (attempt < 1 && (res.status === 429 || res.status >= 500)) {
            await new Promise((r) => setTimeout(r, getRetryDelayMs(res, attempt)));
            continue;
          }
          return null;
        }
        // Hard OOM guard: never download or decode full-surah MP3s exceeding safe RAM limits
        const contentLen = Number(res.headers.get('Content-Length') || 0);
        if (contentLen > MAX_FULL_SURAH_DOWNLOAD_BYTES) {
          try {
            await res.body?.cancel();
          } catch {
            // ignore cancel error
          }
          return null;
        }
        const arr = await res.arrayBuffer();
        if (arr.byteLength > MAX_FULL_SURAH_DOWNLOAD_BYTES) {
          return null;
        }
        if (signal?.aborted) return null;
        const buf = await targetCtx.decodeAudioData(arr);
        if (canShareInFlight) {
          setByteBoundedCache(
            decodedFullSurahCache,
            url,
            buf,
            MAX_FULL_SURAH_CACHE,
            MAX_FULL_SURAH_CACHE_BYTES
          );
        }
        return buf;
      } catch {
        if (signal?.aborted) return null;
        if (attempt < 1) {
          await new Promise((r) => setTimeout(r, getRetryDelayMs(null, attempt)));
        }
      }
    }
    return null;
  })().finally(() => {
    if (canShareInFlight) {
      fullSurahInFlight.delete(url);
    }
  });

  if (canShareInFlight) {
    fullSurahInFlight.set(url, task);
  }
  return task;
}

async function getClientSideMp3QuranSlice(
  url: string,
  qStart: number,
  qEnd: number,
  ctx: AudioContext,
  signal?: AbortSignal
): Promise<DecodedSlideAudio | null> {
  const fullBuf = await getDecodedFullSurahBuffer(url, ctx, signal);
  if (!fullBuf || signal?.aborted) return null;

  const sampleRate = fullBuf.sampleRate;
  const padSec = 0.75;
  const sliceStart = Math.max(0, qStart - padSec);
  const sliceEnd = Math.min(fullBuf.duration, qEnd + padSec);
  const s0 = Math.max(0, Math.floor(sliceStart * sampleRate));
  const s1 = Math.min(fullBuf.length, Math.ceil(sliceEnd * sampleRate));
  if (s0 >= fullBuf.length || s1 <= s0) return null;

  const lengthSamples = s1 - s0;
  const channels = fullBuf.numberOfChannels;
  const sliceBuf = ctx.createBuffer(channels, lengthSamples, sampleRate);
  for (let ch = 0; ch < channels; ch++) {
    sliceBuf.copyToChannel(fullBuf.getChannelData(ch).subarray(s0, s1), ch);
  }
  return { buf: sliceBuf, bufferOffsetSec: s0 / sampleRate };
}

async function getDecodedMp3QuranSlice(
  url: string,
  startSec: number,
  endSec: number,
  targetCtx?: AudioContext | null,
  signal?: AbortSignal
): Promise<DecodedSlideAudio | null> {
  const ctx = targetCtx || getSharedAudioContext();
  if (!ctx) return null;

  const isSharedCtx = !targetCtx || targetCtx === getSharedAudioContext();
  const { qStart, qEnd, sliceUrl } = buildSliceRequestKey(url, startSec, endSec);

  const cached = decodedSliceCache.get(sliceUrl);
  if (cached === 'unavailable') return null;
  if (cached && cached.buf.sampleRate === ctx.sampleRate) {
    touchCache(decodedSliceCache, sliceUrl, cached);
    return cached;
  }

  const covering = findCoveringSlice(url, startSec, endSec, ctx.sampleRate);
  if (covering) return covering;

  const canShareInFlight = !signal && isSharedCtx;
  if (canShareInFlight) {
    const inFlight = sliceInFlight.get(sliceUrl);
    if (inFlight) return inFlight;
  }

  const task = (async (): Promise<DecodedSlideAudio | null> => {
    // 1. Prefer direct client-side HTTP Byte-Range slicing for CBR MP3Quran files:
    // downloads ~200-500 KB directly from Cloudflare edge & uses ~4 MB PCM instead of 1+ GB.
    if (isFullSurahMp3QuranUrl(url) && !signal?.aborted) {
      const rangeResult = await getRangeSlicedMp3QuranAudio(url, qStart, qEnd, ctx, signal);
      if (rangeResult.status === 'ok') {
        if (canShareInFlight) {
          setByteBoundedCache(
            decodedSliceCache,
            sliceUrl,
            rangeResult.audio,
            MAX_SLICE_CACHE,
            MAX_SLICE_CACHE_BYTES
          );
        }
        return rangeResult.audio;
      }
      if (rangeResult.status === 'unavailable') {
        setBoundedCache(decodedSliceCache, sliceUrl, 'unavailable', MAX_SLICE_CACHE);
        return null;
      }
    }

    // 2. Fallback to server-side ffmpeg slicer (/api/audio-slice) when available (e.g. VBR files)
    let shouldFallbackToClientFullDecode = audioSliceEndpointMissing;

    if (!shouldFallbackToClientFullDecode) {
      for (let attempt = 0; attempt < 2; attempt++) {
        if (signal?.aborted) return null;
        try {
          const res = await fetchWithTimeout(sliceUrl, signal, SLICE_FETCH_TIMEOUT_MS);
          if (isMissingEndpointResponse(res)) {
            audioSliceEndpointMissing = true;
            shouldFallbackToClientFullDecode = true;
            break;
          }
          if (res.status === 404 || res.status === 410 || res.status === 415) {
            setBoundedCache(decodedSliceCache, sliceUrl, 'unavailable', MAX_SLICE_CACHE);
            return null;
          }
          if (!res.ok) {
            if (attempt < 1 && (res.status === 429 || res.status >= 500)) {
              await new Promise((r) => setTimeout(r, getRetryDelayMs(res, attempt)));
              continue;
            }
            shouldFallbackToClientFullDecode = true;
            break;
          }

          const baseHeader = res.headers.get('X-Audio-Slice-Base');
          const parsedBase = baseHeader !== null ? Number(baseHeader) : NaN;
          const bufferOffsetSec =
            Number.isFinite(parsedBase) && parsedBase >= 0 ? parsedBase : Math.max(0, qStart - 0.75);

          const arr = await res.arrayBuffer();
          if (signal?.aborted) return null;
          const buf = await ctx.decodeAudioData(arr);

          const decoded: DecodedSlideAudio = { buf, bufferOffsetSec };
          if (canShareInFlight) {
            setByteBoundedCache(
              decodedSliceCache,
              sliceUrl,
              decoded,
              MAX_SLICE_CACHE,
              MAX_SLICE_CACHE_BYTES
            );
          }
          return decoded;
        } catch {
          if (signal?.aborted) return null;
          if (attempt < 1) {
            await new Promise((r) => setTimeout(r, getRetryDelayMs(null, attempt)));
          } else {
            shouldFallbackToClientFullDecode = true;
          }
        }
      }
    }

    // 3. Final fallback only for small Surahs within MAX_FULL_SURAH_DOWNLOAD_BYTES
    if (shouldFallbackToClientFullDecode && !signal?.aborted) {
      const clientDecoded = await getClientSideMp3QuranSlice(url, qStart, qEnd, ctx, signal);
      if (clientDecoded) {
        if (canShareInFlight) {
          setByteBoundedCache(
            decodedSliceCache,
            sliceUrl,
            clientDecoded,
            MAX_SLICE_CACHE,
            MAX_SLICE_CACHE_BYTES
          );
        }
        return clientDecoded;
      }
      if (decodedFullSurahCache.get(url) === 'unavailable') {
        setBoundedCache(decodedSliceCache, sliceUrl, 'unavailable', MAX_SLICE_CACHE);
      }
    }
    return null;
  })().finally(() => {
    if (canShareInFlight) {
      sliceInFlight.delete(sliceUrl);
    }
  });

  if (canShareInFlight) {
    sliceInFlight.set(sliceUrl, task);
  }
  return task;
}

/**
 * Concatenates multiple sequential verse clips (used for Madani-Last splits on EveryAyah,
 * e.g. Abdul Basit Warsh 1:7 = 001006 + 001007 or 2:255 = 002254 + 002255) into one seamless
 * AudioBuffer, trimming inter-part encoder dead air cleanly so recitation flows naturally.
 */
async function concatenateAudioParts(
  ctx: AudioContext,
  parts: AudioBuffer[]
): Promise<AudioBuffer | null> {
  if (parts.length === 0) return null;
  if (parts.length === 1) return parts[0];

  const sampleRate = parts[0].sampleRate || ctx.sampleRate;
  const maxChannels = parts.reduce((m, b) => Math.max(m, b.numberOfChannels), 1);

  const slices: Array<{ buf: AudioBuffer; startSample: number; lengthSamples: number }> = [];
  let totalSamples = 0;

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const active = measureAudioBufferActiveWindow(
      part,
      i === 0 ? 0.045 : 0.035,
      i === parts.length - 1 ? 0.08 : 0.045
    );
    const s0 = Math.max(0, Math.floor(active.startSec * part.sampleRate));
    const s1 = Math.min(part.length, Math.ceil(active.endSec * part.sampleRate));
    const len = Math.max(1, s1 - s0);
    slices.push({ buf: part, startSample: s0, lengthSamples: len });
    totalSamples += len;
  }

  if (totalSamples <= 0) return null;
  const merged = ctx.createBuffer(maxChannels, totalSamples, sampleRate);

  let writeOffset = 0;
  for (let i = 0; i < slices.length; i++) {
    const { buf, startSample, lengthSamples } = slices[i];
    const fadeLen = Math.min(Math.floor(sampleRate * 0.004), Math.floor(lengthSamples * 0.25));
    for (let ch = 0; ch < maxChannels; ch++) {
      const srcCh = buf.getChannelData(Math.min(ch, buf.numberOfChannels - 1));
      const dstCh = merged.getChannelData(ch);
      for (let s = 0; s < lengthSamples; s++) {
        let sample = srcCh[startSample + s];
        if (i > 0 && s < fadeLen && fadeLen > 0) {
          sample *= s / fadeLen;
        } else if (i < slices.length - 1 && s >= lengthSamples - fadeLen && fadeLen > 0) {
          sample *= (lengthSamples - 1 - s) / fadeLen;
        }
        dstCh[writeOffset + s] = sample;
      }
    }
    writeOffset += lengthSamples;
  }

  return merged;
}

/**
 * Unified sample-accurate slide audio loader shared across sync measurement, CanvasStage live preview,
 * and MediaRecorder video export. Always returns `{ buf, bufferOffsetSec }` so buffer-local sample
 * offsets remain identical everywhere.
 */
export async function getDecodedSlideAudio(
  slide: Pick<QuranSlide, 'audioUrl' | 'extraAudioUrls' | 'audioStartSec' | 'audioEndSec'>,
  targetCtx?: AudioContext | null,
  signal?: AbortSignal
): Promise<DecodedSlideAudio | null> {
  if (!slide.audioUrl) return null;
  const ctx = targetCtx || getSharedAudioContext();
  if (!ctx) return null;

  // 1. MP3Quran full-surah timed ayah slice via server-side ffmpeg PCM WAV slicer
  if (isFullSurahMp3QuranUrl(slide.audioUrl) && hasValidAudioBounds(slide)) {
    return getDecodedMp3QuranSlice(
      slide.audioUrl,
      slide.audioStartSec!,
      slide.audioEndSec!,
      ctx,
      signal
    );
  }

  // 2. Multi-clip split verse (e.g. EveryAyah Warsh Abdul Basit 1:7, 2:255)
  if (slide.extraAudioUrls && slide.extraAudioUrls.length > 0) {
    const urls = [slide.audioUrl, ...slide.extraAudioUrls];
    const cacheKey = urls.join('|');
    const isSharedCtx = !targetCtx || targetCtx === getSharedAudioContext();

    const cached = decodedMergedCache.get(cacheKey);
    if (cached === 'unavailable') return null;
    if (cached && cached.buf.sampleRate === ctx.sampleRate) {
      touchCache(decodedMergedCache, cacheKey, cached);
      return cached;
    }

    const canShareInFlight = !signal && isSharedCtx;
    if (canShareInFlight) {
      const inFlight = mergedInFlight.get(cacheKey);
      if (inFlight) return inFlight;
    }

    const task = (async (): Promise<DecodedSlideAudio | null> => {
      const parts = await Promise.all(
        urls.map((u) => getOrDecodeAudioBuffer(u, ctx, signal))
      );
      if (signal?.aborted) return null;
      if (parts.some((p) => !p)) {
        if (urls.some((u) => isDecodedAudioMarkedUnavailable(u))) {
          setBoundedCache(decodedMergedCache, cacheKey, 'unavailable', MAX_MERGED_CACHE);
        }
        return null;
      }
      const merged = await concatenateAudioParts(ctx, parts as AudioBuffer[]);
      if (!merged) return null;
      const result: DecodedSlideAudio = { buf: merged, bufferOffsetSec: 0 };
      if (canShareInFlight) {
        setByteBoundedCache(
          decodedMergedCache,
          cacheKey,
          result,
          MAX_MERGED_CACHE,
          MAX_MERGED_CACHE_BYTES
        );
      }
      return result;
    })().finally(() => {
      if (canShareInFlight) {
        mergedInFlight.delete(cacheKey);
      }
    });

    if (canShareInFlight) {
      mergedInFlight.set(cacheKey, task);
    }
    return task;
  }

  // 3. Regular single-clip audio (EveryAyah, Islamic Network, custom upload)
  const buf = await getOrDecodeAudioBuffer(slide.audioUrl, ctx, signal);
  return buf ? { buf, bufferOffsetSec: 0 } : null;
}

export function isDecodedAudioMarkedUnavailable(url: string): boolean {
  if (!url) return false;
  return decodedBufferCache.get(url) === 'unavailable';
}

export function isSlideAudioMarkedUnavailable(
  slide: Pick<QuranSlide, 'audioUrl' | 'extraAudioUrls' | 'audioStartSec' | 'audioEndSec'>
): boolean {
  if (!slide.audioUrl) return false;
  if (isFullSurahMp3QuranUrl(slide.audioUrl) && hasValidAudioBounds(slide)) {
    const { sliceUrl } = buildSliceRequestKey(
      slide.audioUrl,
      slide.audioStartSec!,
      slide.audioEndSec!
    );
    return decodedSliceCache.get(sliceUrl) === 'unavailable';
  }
  if (slide.extraAudioUrls && slide.extraAudioUrls.length > 0) {
    const cacheKey = [slide.audioUrl, ...slide.extraAudioUrls].join('|');
    if (decodedMergedCache.get(cacheKey) === 'unavailable') return true;
    return [slide.audioUrl, ...slide.extraAudioUrls].some((u) =>
      isDecodedAudioMarkedUnavailable(u)
    );
  }
  return isDecodedAudioMarkedUnavailable(slide.audioUrl);
}

/**
 * Computes maximum multi-channel RMS and peak amplitude within a sample window [startSample, endSample).
 */
function measureWindowEnergy(
  buf: AudioBuffer,
  startSample: number,
  endSample: number
): { rms: number; peak: number } {
  const safeStart = Math.max(0, startSample);
  const safeEnd = Math.min(buf.length, endSample);
  const count = Math.max(1, safeEnd - safeStart);
  const numChannels = buf.numberOfChannels;

  let maxRms = 0;
  let maxPeak = 0;
  for (let ch = 0; ch < numChannels; ch++) {
    const data = buf.getChannelData(ch);
    let sumSq = 0;
    let peak = 0;
    for (let i = safeStart; i < safeEnd; i++) {
      const v = Math.abs(data[i]);
      sumSq += v * v;
      if (v > peak) peak = v;
    }
    const rms = Math.sqrt(sumSq / count);
    if (rms > maxRms) maxRms = rms;
    if (peak > maxPeak) maxPeak = peak;
  }
  return { rms: maxRms, peak: maxPeak };
}

/**
 * Finds the exact start and end of recitation voice in a decoded AudioBuffer using sliding-window
 * RMS + peak voice activity detection, ignoring single-sample encoder clicks while keeping breath & madd tails.
 */
export function measureAudioBufferActiveWindow(
  buf: AudioBuffer,
  leadPadSec = 0.045,
  trailPadSec = 0.08
): ActiveAudioWindow {
  const sampleRate = buf.sampleRate || 44100;
  const totalSamples = buf.length;
  if (!totalSamples || !Number.isFinite(buf.duration)) {
    return { startSec: 0, endSec: 0.5, durationSec: 0.5 };
  }

  const winSamples = Math.max(64, Math.floor(sampleRate * 0.005)); // 5ms frame
  const totalFrames = Math.max(1, Math.ceil(totalSamples / winSamples));
  const frameRms = new Float32Array(totalFrames);
  const framePeak = new Float32Array(totalFrames);

  for (let f = 0; f < totalFrames; f++) {
    const s0 = f * winSamples;
    const s1 = Math.min(totalSamples, s0 + winSamples);
    const { rms, peak } = measureWindowEnergy(buf, s0, s1);
    frameRms[f] = rms;
    framePeak[f] = peak;
  }

  const isFrameActive = (f: number) => frameRms[f] > 0.0026 || framePeak[f] > 0.0075;

  // Require 2 consecutive active frames (10ms) or strong syllable transient so isolated MP3 encoder pops are ignored
  let firstActiveFrame = 0;
  let foundStart = false;
  for (let f = 0; f < totalFrames; f++) {
    const strongHit = frameRms[f] > 0.012;
    const sustained = isFrameActive(f) && (f + 1 >= totalFrames || isFrameActive(f + 1));
    if (strongHit || sustained) {
      firstActiveFrame = f;
      foundStart = true;
      break;
    }
  }

  // Backward scan with softer decay threshold (-52 dB) so gentle madd & ghunnah tails never clip
  const isTailActive = (f: number) => frameRms[f] > 0.0021 || framePeak[f] > 0.0055;
  let lastActiveFrame = totalFrames - 1;
  let foundEnd = false;
  for (let f = totalFrames - 1; f >= 0; f--) {
    const strongHit = frameRms[f] > 0.01;
    const sustained = isTailActive(f) && (f - 1 < 0 || isTailActive(f - 1));
    if (strongHit || sustained) {
      lastActiveFrame = f;
      foundEnd = true;
      break;
    }
  }

  const rawStartSec = foundStart ? (firstActiveFrame * winSamples) / sampleRate : 0;
  const rawEndSec = foundEnd
    ? Math.min(buf.duration, ((lastActiveFrame + 1) * winSamples) / sampleRate)
    : buf.duration;

  const startSec = Math.max(0, Math.round(Math.max(0, rawStartSec - leadPadSec) * 1000) / 1000);
  const endSec = Math.min(
    buf.duration,
    Math.round(Math.max(startSec + 0.5, rawEndSec + trailPadSec) * 1000) / 1000
  );
  const durationSec = Math.max(0.5, Math.round((endSec - startSec) * 1000) / 1000);

  return { startSec, endSec, durationSec };
}

/**
 * Deterministic lowest-RMS breath-valley finder around `targetLocalSec` inside [boundsStart, boundsEnd].
 * Because the search window is strictly symmetric around `targetLocalSec`, two adjacent merged slides
 * sharing a boundary fraction ALWAYS land on the exact same millisecond (zero gap, zero overlap).
 */
function findBreathValleyLocal(
  buf: AudioBuffer,
  boundsStart: number,
  boundsEnd: number,
  targetLocalSec: number
): number {
  const sampleRate = buf.sampleRate || 44100;
  const span = Math.max(0.5, boundsEnd - boundsStart);
  const searchRadius = Math.min(1.2, span * 0.16);
  const searchMin = Math.max(boundsStart + 0.25, targetLocalSec - searchRadius);
  const searchMax = Math.min(boundsEnd - 0.25, targetLocalSec + searchRadius);
  if (searchMax <= searchMin) {
    return Math.max(boundsStart, Math.min(boundsEnd, targetLocalSec));
  }

  const winSamples = Math.max(128, Math.floor(sampleRate * 0.04)); // 40ms valley smoothing
  const halfWin = Math.floor(winSamples / 2);
  let bestT = Math.max(searchMin, Math.min(searchMax, targetLocalSec));
  let bestScore = Number.POSITIVE_INFINITY;

  for (let t = searchMin; t <= searchMax; t += 0.01) {
    const center = Math.floor(t * sampleRate);
    const { rms } = measureWindowEnergy(buf, center - halfWin, center + halfWin);
    // Tiny proximity tie-breaker prefers the valley closest to target when silence spans >100ms
    const distNorm = Math.abs(t - targetLocalSec) / Math.max(0.1, searchRadius);
    const score = rms + distNorm * 0.0012;
    if (score < bestScore) {
      bestScore = score;
      bestT = t;
    }
  }

  return Math.round(bestT * 1000) / 1000;
}

/**
 * Refines a merged Madani-Last verse subrange (`audioMergeRange: [f0, f1]`) against the actual
 * decoded waveform by snapping internal cut points to the exact lowest-RMS breath pause between
 * the two combined Hafs ayahs, returning global coordinates in seconds.
 */
export function refineMergedSubrangeWindow(
  buf: AudioBuffer,
  baseOffsetSec: number,
  rawStartSec: number,
  rawEndSec: number,
  mergeRange: [number, number]
): ActiveAudioWindow {
  const localStart = Math.max(0, Math.min(buf.duration - 0.5, rawStartSec - baseOffsetSec));
  const localEnd = Math.max(localStart + 0.5, Math.min(buf.duration, rawEndSec - baseOffsetSec));
  const span = localEnd - localStart;

  const f0 = Math.max(0, Math.min(0.95, mergeRange[0]));
  const f1 = Math.max(f0 + 0.05, Math.min(1, mergeRange[1]));

  const targetA = localStart + span * f0;
  const targetB = localStart + span * f1;

  let refinedLocalStart = f0 > 0.02
    ? findBreathValleyLocal(buf, localStart, localEnd, targetA)
    : localStart;
  let refinedLocalEnd = f1 < 0.98
    ? findBreathValleyLocal(buf, localStart, localEnd, targetB)
    : localEnd;

  if (refinedLocalEnd < refinedLocalStart + 0.5) {
    refinedLocalStart = targetA;
    refinedLocalEnd = Math.min(localEnd, Math.max(targetA + 0.5, targetB));
  }

  // Only trim outer dead silence on unmerged outer edges so shared internal valley stays 100% locked
  const outer = refineMp3QuranSliceWindow(
    buf,
    refinedLocalStart,
    refinedLocalEnd,
    f0 > 0.02 ? refinedLocalStart : 0,
    f1 < 0.98 ? refinedLocalEnd : buf.duration,
    f0 <= 0.02,
    f1 >= 0.98
  );

  const startSec = Math.round((baseOffsetSec + outer.startSec) * 1000) / 1000;
  const endSec = Math.round((baseOffsetSec + outer.endSec) * 1000) / 1000;
  const durationSec = Math.max(0.5, Math.round((endSec - startSec) * 1000) / 1000);
  return { startSec, endSec, durationSec };
}

/**
 * Refines an MP3Quran community/API ayah slice [rawStartSec, rawEndSec] (in buffer-local seconds)
 * against the decoded waveform so leading/trailing dead air is trimmed and mid-syllable boundaries
 * expand gently into the nearest silence valley without crossing neighboring ayahs.
 */
export function refineMp3QuranSliceWindow(
  buf: AudioBuffer,
  rawStartSec: number,
  rawEndSec: number,
  prevBoundarySec = 0,
  nextBoundarySec = buf.duration,
  allowStartAdjust = true,
  allowEndAdjust = true
): ActiveAudioWindow {
  const sampleRate = buf.sampleRate || 44100;
  const safeMin = Math.max(0, prevBoundarySec);
  const safeMax = Math.min(buf.duration, Math.max(rawEndSec, nextBoundarySec));

  const clampedStart = Math.max(safeMin, Math.min(buf.duration - 0.5, rawStartSec));
  const clampedEnd = Math.max(clampedStart + 0.5, Math.min(safeMax, rawEndSec));

  const stepSamples = Math.max(64, Math.floor(sampleRate * 0.01)); // 10ms scan resolution
  const activeRms = 0.0045;
  const speechRms = 0.012;

  // 1. Refine slice start
  let refinedStart = clampedStart;
  if (allowStartAdjust) {
    const startBoundaryEnergy = measureWindowEnergy(
      buf,
      Math.floor(clampedStart * sampleRate) - stepSamples,
      Math.floor(clampedStart * sampleRate) + stepSamples
    );

    if (startBoundaryEnergy.rms > speechRms) {
      // Boundary lands mid-syllable — step backward up to 220ms to nearest silence valley
      const searchFrom = Math.max(safeMin, clampedStart - 0.22);
      let minRms = startBoundaryEnergy.rms;
      let bestT = clampedStart;
      for (let t = clampedStart - 0.01; t >= searchFrom; t -= 0.01) {
        const s = Math.floor(t * sampleRate);
        const { rms } = measureWindowEnergy(buf, s, s + stepSamples);
        if (rms < activeRms) {
          bestT = Math.max(safeMin, t - 0.02);
          break;
        }
        if (rms < minRms) {
          minRms = rms;
          bestT = t;
        }
      }
      refinedStart = bestT;
    } else {
      // Trim leading silence up to 0.75s inside the ayah slice (leaving natural 45ms breath lead)
      const searchTo = Math.min(clampedEnd - 0.5, clampedStart + 0.75);
      for (let t = clampedStart; t <= searchTo; t += 0.01) {
        const s = Math.floor(t * sampleRate);
        const { rms, peak } = measureWindowEnergy(buf, s, s + stepSamples);
        if (rms > activeRms || peak > 0.015) {
          refinedStart = Math.max(clampedStart, t - 0.045);
          break;
        }
      }
    }
  }

  // 2. Refine slice end
  let refinedEnd = clampedEnd;
  if (allowEndAdjust) {
    const endBoundaryEnergy = measureWindowEnergy(
      buf,
      Math.floor(clampedEnd * sampleRate) - stepSamples,
      Math.floor(clampedEnd * sampleRate) + stepSamples
    );

    if (endBoundaryEnergy.rms > speechRms) {
      // Still mid-syllable at rawEndSec — step forward up to 280ms until breath valley (respecting nextBoundarySec)
      const searchLimit = Math.min(buf.duration, Math.min(safeMax, clampedEnd + 0.28));
      let minRms = endBoundaryEnergy.rms;
      let bestT = clampedEnd;
      for (let t = clampedEnd + 0.01; t <= searchLimit; t += 0.01) {
        const s = Math.floor(t * sampleRate);
        const { rms } = measureWindowEnergy(buf, s - stepSamples, s);
        if (rms < activeRms) {
          bestT = Math.min(searchLimit, t + 0.065);
          break;
        }
        if (rms < minRms) {
          minRms = rms;
          bestT = t;
        }
      }
      refinedEnd = bestT;
    } else {
      // Trim trailing dead silence up to 0.75s inside slice end (preserving 80ms breath tail)
      const searchFrom = Math.max(refinedStart + 0.5, clampedEnd - 0.75);
      for (let t = clampedEnd; t >= searchFrom; t -= 0.01) {
        const s = Math.floor(t * sampleRate);
        const { rms, peak } = measureWindowEnergy(buf, s - stepSamples, s);
        if (rms > activeRms || peak > 0.012) {
          refinedEnd = Math.min(clampedEnd, Math.max(refinedStart + 0.5, t + 0.08));
          break;
        }
      }
    }
  }

  const startSec = Math.max(0, Math.round(refinedStart * 1000) / 1000);
  const endSec = Math.min(buf.duration, Math.round(Math.max(startSec + 0.5, refinedEnd) * 1000) / 1000);
  const durationSec = Math.max(0.5, Math.round((endSec - startSec) * 1000) / 1000);

  return { startSec, endSec, durationSec };
}

export function measureAudioBufferActiveDuration(
  buf: AudioBuffer,
  paddingSec = 0.08
): number {
  return measureAudioBufferActiveWindow(buf, 0.045, paddingSec).durationSec;
}

function measureMetadataDurationFallback(
  proxied: string
): Promise<{ status: 'ok'; duration: number } | { status: 'error' } | null> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = 'metadata';

    let settled = false;
    const finish = (val: { status: 'ok'; duration: number } | { status: 'error' } | null) => {
      if (settled) return;
      settled = true;
      audio.src = '';
      resolve(val);
    };

    const timer = setTimeout(() => finish(null), 6000);

    audio.onloadedmetadata = () => {
      clearTimeout(timer);
      if (Number.isFinite(audio.duration) && audio.duration > 0.3) {
        finish({ status: 'ok', duration: audio.duration });
      } else {
        finish(null);
      }
    };

    audio.onerror = () => {
      clearTimeout(timer);
      finish({ status: 'error' });
    };

    audio.src = proxied;
  });
}

async function measureSingleAudioWindow(
  url: string,
  paddingSec = 0.08
): Promise<CachedMeasurement | null> {
  const cacheKey = `${url}|${paddingSec}`;
  const cached = measuredWindowCache.get(cacheKey);
  if (cached) return cached;

  const preferredUrl = resolvePreferredAudioUrl(url);
  const buf = await getOrDecodeAudioBuffer(url);
  if (buf) {
    const exactWindow = measureAudioBufferActiveWindow(buf, 0.045, paddingSec);
    setBoundedCache(measuredWindowCache, cacheKey, exactWindow, MAX_MEASURED_WINDOW_CACHE);
    return exactWindow;
  }

  if (isDecodedAudioMarkedUnavailable(url)) {
    setBoundedCache(measuredWindowCache, cacheKey, 'unavailable', MAX_MEASURED_WINDOW_CACHE);
    return 'unavailable';
  }

  const meta = await measureMetadataDurationFallback(preferredUrl);
  if (meta?.status === 'ok') {
    const dur = Math.max(0.5, Math.round(meta.duration * 1000) / 1000);
    const win: ActiveAudioWindow = {
      startSec: 0,
      endSec: dur,
      durationSec: dur,
    };
    setBoundedCache(measuredWindowCache, cacheKey, win, MAX_MEASURED_WINDOW_CACHE);
    return win;
  }
  if (meta?.status === 'error') {
    setBoundedCache(measuredWindowCache, cacheKey, 'unavailable', MAX_MEASURED_WINDOW_CACHE);
    return 'unavailable';
  }
  return null;
}

export interface MeasureSlidesOptions {
  /** Return true to stop remaining batches immediately when the user switches Surah or reciter. */
  shouldCancel?: () => boolean;
  /**
   * When true, fetches & decodes MP3Quran slices to refine waveform boundaries.
   * Defaults to false so Surah loads and MP3Quran reciter switches apply authoritative
   * `ayat_timing` bounds instantaneously with zero decoding lag.
   */
  refineMp3QuranWaveforms?: boolean;
  /**
   * Maximum number of uncached single/multi-clip slides to decode automatically in the background.
   * Explicit manual "Sync to Qari" passes Infinity.
   */
  maxAutoMeasureCount?: number;
  /** Optional progressive update callback called with newly updated slides after each batch. */
  onBatchProgress?: (updatedSlides: QuranSlide[]) => void;
}

export interface VerifyAvailabilityOptions {
  shouldCancel?: () => boolean;
  maxChecks?: number;
}

function isSlideCachedForSync(
  slide: Pick<QuranSlide, 'audioUrl' | 'extraAudioUrls' | 'audioStartSec' | 'audioEndSec'>,
  paddingSec: number
): boolean {
  if (!slide.audioUrl) return false;
  if (slide.extraAudioUrls && slide.extraAudioUrls.length > 0) {
    const key = [slide.audioUrl, ...slide.extraAudioUrls].join('|');
    return decodedMergedCache.has(key);
  }
  const cacheKey = `${slide.audioUrl}|${paddingSec}`;
  return measuredWindowCache.has(cacheKey) || decodedBufferCache.has(slide.audioUrl);
}

function applySlideOutcome(
  slide: QuranSlide,
  res:
    | { kind: 'ok'; dur: number; startSec: number; endSec: number; clearMergeRange?: boolean }
    | { kind: 'unavailable' }
    | null
): QuranSlide {
  if (!res) return slide;
  if (res.kind === 'unavailable') {
    const {
      audioStartSec: _a,
      audioEndSec: _b,
      audioUrl: _u,
      extraAudioUrls: _ex,
      audioMergeRange: _mr,
      ...rest
    } = slide;
    return {
      ...rest,
      audioUnavailableReason: 'verse-not-recorded',
    };
  }
  const { audioUnavailableReason: _r, ...rest } = slide;
  if (res.clearMergeRange) {
    delete rest.audioMergeRange;
  }
  return {
    ...rest,
    audioStartSec: res.startSec,
    audioEndSec: res.endSec,
    durationSec: res.dur,
  };
}

export async function measureSlidesRecitationDurations(
  slides: QuranSlide[],
  paddingSec = 0.08,
  options?: MeasureSlidesOptions
): Promise<QuranSlide[]> {
  type SlideOutcome =
    | { kind: 'ok'; dur: number; startSec: number; endSec: number; clearMergeRange?: boolean }
    | { kind: 'unavailable' }
    | null;

  const shouldCancel = options?.shouldCancel;
  const refineMp3Quran = Boolean(options?.refineMp3QuranWaveforms);
  const maxAutoMeasure = options?.maxAutoMeasureCount ?? Number.POSITIVE_INFINITY;
  const onBatchProgress = options?.onBatchProgress;

  const results: SlideOutcome[] = new Array(slides.length).fill(null);

  // Fast path: populate MP3Quran slides directly from authoritative ayat_timing bounds
  // without downloading or decoding full-surah audio unless explicit refinement was requested.
  const indicesToMeasure: number[] = [];
  const instantUpdated: QuranSlide[] = [];

  for (let idx = 0; idx < slides.length; idx++) {
    const slide = slides[idx];
    if (!slide.audioUrl) continue;

    if (isFullSurahMp3QuranUrl(slide.audioUrl) && hasValidAudioBounds(slide)) {
      if (!refineMp3Quran) {
        if (isSlideAudioMarkedUnavailable(slide)) {
          results[idx] = { kind: 'unavailable' };
        } else {
          const spanStart = slide.audioStartSec!;
          const spanEnd = slide.audioEndSec!;
          const rawSpan = Math.max(0.5, spanEnd - spanStart);
          const effectiveDur = slide.audioMergeRange
            ? Math.max(
                0.5,
                Math.round(rawSpan * Math.max(0.05, slide.audioMergeRange[1] - slide.audioMergeRange[0]) * 1000) /
                  1000
              )
            : Math.max(0.5, Math.round(rawSpan * 1000) / 1000);
          results[idx] = {
            kind: 'ok',
            startSec: Math.round(spanStart * 1000) / 1000,
            endSec: Math.round(Math.max(spanStart + 0.5, spanEnd) * 1000) / 1000,
            dur: effectiveDur,
            clearMergeRange: false,
          };
        }
        instantUpdated.push(applySlideOutcome(slide, results[idx]));
        continue;
      }
    }

    indicesToMeasure.push(idx);
  }

  if (instantUpdated.length > 0 && onBatchProgress && !shouldCancel?.()) {
    onBatchProgress(instantUpdated);
  }

  const hasMp3QuranToRefine =
    refineMp3Quran && indicesToMeasure.some((idx) => isFullSurahMp3QuranUrl(slides[idx].audioUrl));
  const CONCURRENCY = hasMp3QuranToRefine ? 2 : 3;
  let uncachedDispatched = 0;

  // Keep cached slides always eligible while capping uncached background downloads on long Surahs.
  const scheduledIndices: number[] = [];
  for (const idx of indicesToMeasure) {
    const slide = slides[idx];
    const isCached = isSlideCachedForSync(slide, paddingSec);
    if (isCached || uncachedDispatched < maxAutoMeasure) {
      scheduledIndices.push(idx);
      if (!isCached) uncachedDispatched++;
    }
  }

  for (let start = 0; start < scheduledIndices.length; start += CONCURRENCY) {
    if (shouldCancel?.()) {
      break;
    }
    const batchIndices = scheduledIndices.slice(start, start + CONCURRENCY);
    const batchResults = await Promise.all(
      batchIndices.map(async (idx): Promise<SlideOutcome> => {
        const slide = slides[idx];
        if (!slide.audioUrl || shouldCancel?.()) return null;

        // 1. MP3Quran full-surah slices via server-side PCM WAV slicer + waveform refinement
        if (isFullSurahMp3QuranUrl(slide.audioUrl) && hasValidAudioBounds(slide)) {
          const decoded = await getDecodedSlideAudio(slide);
          if (shouldCancel?.()) return null;
          if (decoded) {
            const { buf, bufferOffsetSec } = decoded;
            const prevSlide = slides[idx - 1];
            const nextSlide = slides[idx + 1];

            if (slide.audioMergeRange) {
              const refinedMerged = refineMergedSubrangeWindow(
                buf,
                bufferOffsetSec,
                slide.audioStartSec!,
                slide.audioEndSec!,
                slide.audioMergeRange
              );
              return {
                kind: 'ok',
                startSec: refinedMerged.startSec,
                endSec: refinedMerged.endSec,
                dur: refinedMerged.durationSec,
                clearMergeRange: true,
              };
            }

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

            const refinedLocal = refineMp3QuranSliceWindow(
              buf,
              slide.audioStartSec! - bufferOffsetSec,
              slide.audioEndSec! - bufferOffsetSec,
              prevEndGlobal - bufferOffsetSec,
              nextStartGlobal - bufferOffsetSec
            );
            return {
              kind: 'ok',
              startSec: Math.round((bufferOffsetSec + refinedLocal.startSec) * 1000) / 1000,
              endSec: Math.round((bufferOffsetSec + refinedLocal.endSec) * 1000) / 1000,
              dur: refinedLocal.durationSec,
            };
          }

          if (isSlideAudioMarkedUnavailable(slide)) {
            return { kind: 'unavailable' };
          }

          const fallbackStart = slide.audioMergeRange
            ? slide.audioStartSec! +
              (slide.audioEndSec! - slide.audioStartSec!) * slide.audioMergeRange[0]
            : slide.audioStartSec!;
          const fallbackEnd = slide.audioMergeRange
            ? slide.audioStartSec! +
              (slide.audioEndSec! - slide.audioStartSec!) * slide.audioMergeRange[1]
            : slide.audioEndSec!;
          return {
            kind: 'ok',
            startSec: Math.round(fallbackStart * 1000) / 1000,
            endSec: Math.round(Math.max(fallbackStart + 0.5, fallbackEnd) * 1000) / 1000,
            dur: Math.max(0.5, Math.round((fallbackEnd - fallbackStart) * 1000) / 1000),
            clearMergeRange: Boolean(slide.audioMergeRange),
          };
        }

        // 2. Multi-clip split verse OR merged single-clip EveryAyah verse (e.g. Warsh Abdul Basit)
        if (
          (slide.extraAudioUrls && slide.extraAudioUrls.length > 0) ||
          slide.audioMergeRange
        ) {
          const decoded = await getDecodedSlideAudio(slide);
          if (shouldCancel?.()) return null;
          if (decoded) {
            if (slide.audioMergeRange) {
              const refinedMerged = refineMergedSubrangeWindow(
                decoded.buf,
                0,
                0,
                decoded.buf.duration,
                slide.audioMergeRange
              );
              return {
                kind: 'ok',
                startSec: refinedMerged.startSec,
                endSec: refinedMerged.endSec,
                dur: refinedMerged.durationSec,
                clearMergeRange: true,
              };
            }
            const active = measureAudioBufferActiveWindow(decoded.buf, 0.045, paddingSec);
            return {
              kind: 'ok',
              startSec: active.startSec,
              endSec: active.endSec,
              dur: active.durationSec,
            };
          }
          if (isSlideAudioMarkedUnavailable(slide)) {
            return { kind: 'unavailable' };
          }
          return null;
        }

        // 3. Regular single-clip audio (EveryAyah / Islamic Network)
        const measured = await measureSingleAudioWindow(slide.audioUrl, paddingSec);
        if (shouldCancel?.()) return null;
        if (measured === 'unavailable') {
          return { kind: 'unavailable' };
        }
        if (!measured) return null;
        return {
          kind: 'ok',
          startSec: measured.startSec,
          endSec: measured.endSec,
          dur: measured.durationSec,
        };
      })
    );

    if (shouldCancel?.()) {
      break;
    }

    const batchUpdated: QuranSlide[] = [];
    batchResults.forEach((res, offset) => {
      const idx = batchIndices[offset];
      results[idx] = res;
      if (res) {
        batchUpdated.push(applySlideOutcome(slides[idx], res));
      }
    });

    if (batchUpdated.length > 0 && onBatchProgress) {
      onBatchProgress(batchUpdated);
    }

    // Yield briefly between batches so scrolling, clicks, and canvas preview stay responsive.
    if (start + CONCURRENCY < scheduledIndices.length) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  return slides.map((slide, idx) => applySlideOutcome(slide, results[idx]));
}

/**
 * Lightweight check on whether slide audio URLs resolve cleanly, flagging 404/missing
 * ayahs as unrecorded without altering custom durations.
 */
export async function verifySlidesAudioAvailability(
  slides: QuranSlide[],
  options?: VerifyAvailabilityOptions
): Promise<QuranSlide[]> {
  const shouldCancel = options?.shouldCancel;
  const maxChecks = options?.maxChecks ?? Number.POSITIVE_INFINITY;
  const checkedUrls = new Map<string, boolean>();
  const urlSet = new Set<string>();
  for (const s of slides) {
    // Full-surah MP3Quran URLs are verified via timing API & server slicer; skip raw range probes
    if (s.audioUrl && !isFullSurahMp3QuranUrl(s.audioUrl)) {
      urlSet.add(s.audioUrl);
    }
    if (s.extraAudioUrls) {
      for (const extra of s.extraAudioUrls) {
        if (extra && !isFullSurahMp3QuranUrl(extra)) {
          urlSet.add(extra);
        }
      }
    }
    if (urlSet.size >= maxChecks) break;
  }
  const uniqueUrls = Array.from(urlSet).slice(0, maxChecks);

  const CONCURRENCY = 6;
  for (let i = 0; i < uniqueUrls.length; i += CONCURRENCY) {
    if (shouldCancel?.()) return slides;
    const batch = uniqueUrls.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async (url) => {
        if (shouldCancel?.()) return;
        if (isDecodedAudioMarkedUnavailable(url)) {
          checkedUrls.set(url, false);
          return;
        }
        const cachedWindow =
          measuredWindowCache.get(`${url}|0.08`) ?? measuredWindowCache.get(`${url}|0.12`);
        if (cachedWindow === 'unavailable') {
          checkedUrls.set(url, false);
          return;
        }
        if (cachedWindow) {
          checkedUrls.set(url, true);
          return;
        }
        const candidates = getAudioFetchCandidates(url);
        let sawRealUpstream = false;
        let allHardMissing = true;
        for (const candidateUrl of candidates) {
          if (shouldCancel?.()) return;
          const isProxy = candidateUrl.startsWith('/api/audio-proxy');
          if (isProxy && audioProxyEndpointMissing) continue;
          try {
            const res = await fetch(candidateUrl, {
              headers: { Range: 'bytes=0-1023' },
              signal: AbortSignal.timeout(7000),
            });
            if (isProxy && isMissingEndpointResponse(res)) {
              audioProxyEndpointMissing = true;
              continue;
            }
            sawRealUpstream = true;
            // Only hard 404/410/415 from an actual audio CDN marks a verse genuinely unrecorded
            if (res.status !== 404 && res.status !== 410 && res.status !== 415) {
              allHardMissing = false;
              break;
            }
          } catch {
            allHardMissing = false;
            break;
          }
        }
        checkedUrls.set(url, !(sawRealUpstream && allHardMissing));
      })
    );
  }

  if (shouldCancel?.()) return slides;

  return slides.map((s) => {
    if (!s.audioUrl || isFullSurahMp3QuranUrl(s.audioUrl)) return s;
    const allUrls = [s.audioUrl, ...(s.extraAudioUrls ?? [])];
    const anyMissing = allUrls.some((u) => checkedUrls.get(u) === false);
    if (anyMissing) {
      const {
        audioStartSec: _a,
        audioEndSec: _b,
        audioUrl: _u,
        extraAudioUrls: _ex,
        audioMergeRange: _mr,
        ...rest
      } = s;
      return {
        ...rest,
        audioUnavailableReason: 'verse-not-recorded',
      };
    }
    return s;
  });
}
