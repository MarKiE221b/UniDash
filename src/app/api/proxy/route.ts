import { NextRequest, NextResponse, after } from 'next/server';

/*
 * Some upstream dashboards are slow (TAS ~7s per call, BPMS ~30s on a cold call), so GET
 * responses are cached in memory with stale-while-revalidate:
 *  - younger than FRESH_MS  -> served from cache
 *  - younger than STALE_MS  -> served from cache instantly, refreshed in the background
 *  - older / missing / force -> fetched from upstream (concurrent callers share one request)
 */
const FRESH_MS = 60_000;
const STALE_MS = 15 * 60_000;
const UPSTREAM_TIMEOUT_MS = 60_000;

type ProxyResult = {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  data: unknown;
};
type CacheEntry = { result: ProxyResult; fetchedAt: number };

const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<ProxyResult>>();

async function fetchUpstream(url: string, options: RequestInit): Promise<ProxyResult> {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });

  const contentType = response.headers.get('content-type');
  let data: unknown;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  } else {
    const text = await response.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = { text };
    }
  }

  return {
    status: response.status,
    statusText: response.statusText,
    headers: Object.fromEntries(response.headers.entries()),
    data,
  };
}

/** Fetch once per key at a time; cache only successful responses. */
function fetchShared(key: string, url: string, options: RequestInit): Promise<ProxyResult> {
  const pending = inflight.get(key);
  if (pending) return pending;

  const p = fetchUpstream(url, options)
    .then(result => {
      if (result.status >= 200 && result.status < 300) {
        cache.set(key, { result, fetchedAt: Date.now() });
      }
      return result;
    })
    .finally(() => inflight.delete(key));

  inflight.set(key, p);
  return p;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { url, method = 'GET', headers = {}, data, force = false } = body;

    if (!url) {
      return NextResponse.json({ error: 'URL parameter is required' }, { status: 400 });
    }

    const options: RequestInit = {
      method,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    if (method !== 'GET' && method !== 'HEAD' && data) {
      options.body = typeof data === 'string' ? data : JSON.stringify(data);
    }

    // Only idempotent reads are cached.
    if (method !== 'GET') {
      return NextResponse.json(await fetchUpstream(url, options));
    }

    const key = `${method} ${url} ${JSON.stringify(headers)}`;
    const entry = cache.get(key);
    const age = entry ? Date.now() - entry.fetchedAt : Infinity;

    if (entry && !force && age < STALE_MS) {
      if (age >= FRESH_MS) {
        // Serve stale now, refresh after the response is sent.
        after(() => fetchShared(key, url, options).catch(() => {}));
      }
      return NextResponse.json({ ...entry.result, cachedAt: entry.fetchedAt });
    }

    const result = await fetchShared(key, url, options);
    return NextResponse.json({ ...result, cachedAt: Date.now() });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Error forwarding request through proxy';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const preferredRegion = 'auto';
