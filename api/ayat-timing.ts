interface ApiReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface ApiRes {
  status(code: number): ApiRes;
  setHeader(name: string, value: string): void;
  json(body: unknown): void;
}

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const surah = Number(req.query?.surah);
  const read = Number(req.query?.read);
  if (
    !Number.isInteger(surah) ||
    surah < 1 ||
    surah > 114 ||
    !Number.isInteger(read) ||
    read < 1 ||
    read > 9999
  ) {
    res.status(400).json({ error: 'Invalid surah or read parameter.' });
    return;
  }

  try {
    const upstreamUrl = `https://www.mp3quran.net/api/v3/ayat_timing?surah=${surah}&read=${read}`;
    const upstream = await fetch(upstreamUrl, {
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
    });
    if (!upstream.ok) {
      res.status(502).json({ error: 'Timing metadata unavailable.' });
      return;
    }
    const data = await upstream.json();
    const entries = Array.isArray(data) ? data : [];
    res.setHeader(
      'Cache-Control',
      entries.length > 0 ? 'public, s-maxage=86400, max-age=86400' : 'no-store'
    );
    res.status(200).json(entries);
  } catch {
    res.status(502).json({ error: 'Timing metadata unavailable.' });
  }
}
