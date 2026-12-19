const ALLOWED_AUDIO_HOSTS = new Set([
  'cdn.islamic.network',
  'verses.quran.com',
  'audio.qurancdn.com',
  'everyayah.com',
  'www.everyayah.com',
  'cdn.mp3quran.net',
]);

const MAX_AUDIO_PROXY_BYTES = 25 * 1024 * 1024;

interface ApiReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
}

interface ApiRes {
  status(code: number): ApiRes;
  setHeader(name: string, value: string): void;
  send(body: unknown): void;
  json(body: unknown): void;
  end(): void;
}

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Range');
    res.status(204).end();
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const rawParam = req.query?.url;
  const rawUrl = typeof rawParam === 'string' ? rawParam.trim() : '';
  if (!rawUrl) {
    res.status(400).json({ error: 'Missing url parameter.' });
    return;
  }

  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    res.status(400).json({ error: 'Invalid audio URL.' });
    return;
  }

  if (target.protocol !== 'https:' || target.username || target.password) {
    res.status(400).json({ error: 'Only clean HTTPS audio URLs are allowed.' });
    return;
  }

  if (!ALLOWED_AUDIO_HOSTS.has(target.hostname.toLowerCase())) {
    res.status(403).json({ error: 'Audio host is not allowed.' });
    return;
  }

  const upstreamHeaders: Record<string, string> = {};
  const rawRange = req.headers?.range;
  if (typeof rawRange === 'string' && /^bytes=\d+-\d*$/.test(rawRange.trim())) {
    upstreamHeaders['Range'] = rawRange.trim();
  }

  try {
    const upstream = await fetch(target.toString(), {
      method: req.method === 'HEAD' ? 'HEAD' : 'GET',
      headers: upstreamHeaders,
      redirect: 'error',
      signal: AbortSignal.timeout(25000),
    });

    if (!upstream.ok && upstream.status !== 206) {
      res.status(upstream.status).json({ error: 'Failed to fetch audio.' });
      return;
    }

    const rawType = (upstream.headers.get('content-type') || 'audio/mpeg')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const isStrictAudio = /^audio\/[a-z0-9.+-]{1,40}$/.test(rawType);
    const isSafeAudio =
      isStrictAudio ||
      rawType === 'application/octet-stream' ||
      rawType === 'binary/octet-stream';
    if (!isSafeAudio) {
      res.status(415).json({ error: 'Unsupported upstream media type.' });
      return;
    }

    const declaredLen = Number(upstream.headers.get('content-length') || '0');
    if (declaredLen > MAX_AUDIO_PROXY_BYTES) {
      res.status(413).json({ error: 'Audio file exceeds size limit.' });
      return;
    }

    res.setHeader('Content-Type', isStrictAudio ? rawType : 'audio/mpeg');
    res.setHeader('Content-Disposition', 'inline; filename="recitation.mp3"');
    res.setHeader('Cache-Control', 'public, s-maxage=86400, max-age=86400');

    const acceptRanges = (upstream.headers.get('accept-ranges') || '').trim().toLowerCase();
    if (acceptRanges === 'bytes' || acceptRanges === 'none') {
      res.setHeader('Accept-Ranges', acceptRanges);
    }
    const contentRange = (upstream.headers.get('content-range') || '').trim();
    if (/^(?:bytes \d+-\d+\/(?:\d+|\*)|bytes \*\/\d+)$/i.test(contentRange)) {
      res.setHeader('Content-Range', contentRange);
    }

    if (req.method === 'HEAD') {
      if (declaredLen > 0) {
        res.setHeader('Content-Length', String(declaredLen));
      }
      res.status(upstream.status).end();
      return;
    }

    const arr = await upstream.arrayBuffer();
    if (arr.byteLength > MAX_AUDIO_PROXY_BYTES) {
      res.status(413).json({ error: 'Audio stream exceeded size limit.' });
      return;
    }
    const buf = Buffer.from(arr);
    res.setHeader('Content-Length', String(buf.byteLength));
    res.status(upstream.status).send(buf);
  } catch {
    res.status(502).json({ error: 'Audio proxy failed.' });
  }
}
