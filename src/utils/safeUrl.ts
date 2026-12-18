const SAFE_DATA_IMAGE_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export interface SafeUrlOptions {
  allowBlob?: boolean;
  allowRelative?: boolean;
  allowSafeDataImage?: boolean;
  maxDataUrlLength?: number;
}

/**
 * Validates user-facing or persisted media/avatar URLs so unsafe schemes such as
 * `javascript:`, `vbscript:`, `data:text/html`, `data:image/svg+xml`, or
 * protocol-relative `//host` URLs are rejected cleanly.
 */
export function sanitizeMediaUrl(
  rawUrl: string | null | undefined,
  options: SafeUrlOptions = {}
): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!trimmed) return null;

  const {
    allowBlob = true,
    allowRelative = true,
    allowSafeDataImage = false,
    maxDataUrlLength = 2048,
  } = options;

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('data:')) {
    if (!allowSafeDataImage || trimmed.length > maxDataUrlLength) return null;
    return SAFE_DATA_IMAGE_RE.test(trimmed) ? trimmed : null;
  }

  if (trimmed.length > 2048) return null;

  // Allow single-slash relative application paths (never protocol-relative //host)
  if (trimmed.startsWith('/')) {
    if (!allowRelative || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
      return null;
    }
    return trimmed;
  }

  if (lower.startsWith('blob:')) {
    if (!allowBlob) return null;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'blob:' ? trimmed : null;
    } catch {
      return null;
    }
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) return null;
    if (parsed.protocol === 'https:') return parsed.toString();
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
