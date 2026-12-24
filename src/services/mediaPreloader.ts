/**
 * Lightweight, bandwidth-aware media preloader to eliminate video/photo buffering lag.
 * - Preloads small poster JPGs in idle batches.
 * - Warms up the browser HTTP cache with the first chunk of a hovered/selected MP4 (max 1 concurrent)
 *   so instant playback starts smoothly with zero stutter.
 * - Pre-decodes images so canvas switching never drops a frame.
 * - Respects Data Saver (`saveData`) and avoids flooding low-bandwidth connections.
 */

const warmedUrls = new Set<string>();
const preloadedImages = new Set<string>();
const videoQueue: string[] = [];
let activeVideoWarmups = 0;
const MAX_CONCURRENT_VIDEO_WARMUPS = 1;

function canPreloadHeavyMedia(): boolean {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData) return false;
  if (conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') return false;
  return true;
}

export function preloadImageAsset(url: string | undefined | null): void {
  if (!url || typeof Image === 'undefined' || preloadedImages.has(url)) return;
  preloadedImages.add(url);
  const img = new Image();
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  img.src = url;
  if (typeof img.decode === 'function') {
    img.decode().catch(() => {
      // Ignore decode failures for offscreen cache warm-ups.
    });
  }
}

export function preloadPosterBatch(urls: Array<string | undefined | null>, maxBatch = 10): void {
  if (typeof window === 'undefined' || !canPreloadHeavyMedia()) return;
  const pending = urls.filter((u): u is string => Boolean(u) && !preloadedImages.has(u as string));
  if (pending.length === 0) return;

  const schedule = (fn: () => void) => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof win.requestIdleCallback === 'function') {
      win.requestIdleCallback(fn, { timeout: 1200 });
    } else {
      window.setTimeout(fn, 180);
    }
  };

  let offset = 0;
  const pump = () => {
    const slice = pending.slice(offset, offset + maxBatch);
    slice.forEach((u) => preloadImageAsset(u));
    offset += maxBatch;
    if (offset < pending.length) {
      schedule(pump);
    }
  };
  schedule(pump);
}

function pumpVideoQueue(): void {
  if (activeVideoWarmups >= MAX_CONCURRENT_VIDEO_WARMUPS || videoQueue.length === 0) return;
  if (!canPreloadHeavyMedia()) {
    videoQueue.length = 0;
    return;
  }

  const nextUrl = videoQueue.shift();
  if (!nextUrl || warmedUrls.has(nextUrl)) {
    pumpVideoQueue();
    return;
  }

  warmedUrls.add(nextUrl);
  activeVideoWarmups += 1;

  // Warm the initial 512KB (moov atom + opening GOP keyframes) into the HTTP cache
  // so <video> playback begins instantly with minimal bandwidth cost.
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = window.setTimeout(() => controller?.abort(), 6000);

  fetch(nextUrl, {
    headers: { Range: 'bytes=0-524287' },
    credentials: 'same-origin',
    signal: controller?.signal,
  })
    .then((res) => {
      if (res.body) {
        return res.arrayBuffer();
      }
      return undefined;
    })
    .catch(() => {
      // Allow retry later on transient failures.
      warmedUrls.delete(nextUrl);
    })
    .finally(() => {
      window.clearTimeout(timer);
      activeVideoWarmups = Math.max(0, activeVideoWarmups - 1);
      pumpVideoQueue();
    });
}

export function warmVideoAsset(url: string | undefined | null, priority = false): void {
  if (!url || typeof window === 'undefined' || !canPreloadHeavyMedia()) return;
  if (warmedUrls.has(url)) return;
  const existingIdx = videoQueue.indexOf(url);
  if (existingIdx !== -1) {
    if (priority && existingIdx > 0) {
      videoQueue.splice(existingIdx, 1);
      videoQueue.unshift(url);
    }
    return;
  }
  if (priority) {
    videoQueue.unshift(url);
  } else {
    videoQueue.push(url);
  }
  pumpVideoQueue();
}

export function warmVideoPosterAndClip(poster?: string | null, videoSrc?: string | null): void {
  preloadImageAsset(poster);
  warmVideoAsset(videoSrc, true);
}
