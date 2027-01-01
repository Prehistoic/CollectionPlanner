/*
 * Card data: OPTCG Records (https://optcgrecords.com, MIT licence), an unofficial fan database with
 * every print (alternate arts, reprints) in English, Japanese, Chinese and French. Read-only, open
 * CORS, 120 requests per minute per IP. Pictures come from Bandai's official card list.
 *
 * Prices: optcgapi.com publishes TCGplayer prices per print (`inventory_price` is the lowest
 * listing, `market_price` the market price). It sends no CORS headers, so it is fetched through the
 * Tauri HTTP plugin (allowed for that host only in the capabilities file).
 *
 * One Piece Card Game is a trademark of Bandai; this app is unofficial.
 */
import type { ArtKind, Card, Prices } from '../../core/types';
import type { DownloadProgress } from '../types';
import { isDesktop } from '../../storage/files';

const RECORDS_ORIGIN = 'https://optcgrecords.com';
const API = `${RECORDS_ORIGIN}/api/cards`;
const PAGE_SIZE = 100;
const MAX_DOWNLOAD_PAGES = 200;
const CONCURRENCY = 2;
const PRICE_URLS = ['allSetCards', 'allSTCards', 'allPromoCards'].map(
  (n) => `https://optcgapi.com/api/${n}/`,
);

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined);

/** `artVariant` is null for the base print, `p1`, `p2`… for alternate arts and `r1`… for reprints. */
export function artKind(variant: unknown): ArtKind {
  if (typeof variant !== 'string' || !variant) return 'standard';
  return variant.startsWith('r') ? 'reprint' : 'alternate';
}

/** Keeps the cards (DON!! cards included, trophies not) and the fields the app needs. */
export function toCard(raw: unknown): Card | undefined {
  if (!isRecord(raw)) return undefined;
  const id = str(raw.id);
  const code = str(raw.code);
  const name = str(raw.name);
  const image = str(raw.image);
  const type = str(raw.type);
  if (!id || !code || !name || !image || !type) return undefined;
  if (type === 'Trophy') return undefined;
  return {
    id,
    code,
    name,
    set: str(raw.set) ?? '',
    rarity: str(raw.rarity) ?? '',
    special: Array.isArray(raw.specialRarities)
      ? raw.specialRarities.filter((r): r is string => typeof r === 'string')
      : [],
    art: artKind(raw.artVariant),
    language: str(raw.language) ?? 'EN',
    type,
    colors: Array.isArray(raw.colors)
      ? raw.colors.filter((c): c is string => typeof c === 'string')
      : [],
    image: image.startsWith('/') ? `${RECORDS_ORIGIN}${image}` : image,
    sourceImage: str(raw.sourceImageUrl) ?? null,
  };
}

const MAX_ATTEMPTS = 8;
const NETWORK_RETRY_SECONDS = 5;
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Seconds to wait before retrying, from a `Retry-After` header (default 20, at most 60). */
export function retryDelay(header: string | null): number {
  const n = Number(header);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 60) : 20;
}

interface Deps {
  doFetch?: typeof fetch;
  wait?: (ms: number) => Promise<void>;
  /** Called with the seconds about to be waited, then with 0 when the wait is over. */
  onWait?: (seconds: number) => void;
}

/** GET a JSON document; waits and retries on a network error, rate limiting (429) or a 5xx. */
export async function getJson(url: string, deps: Deps = {}): Promise<unknown> {
  const { doFetch = fetch, wait = sleep, onWait } = deps;
  for (let attempt = 1; ; attempt++) {
    let res: Response;
    try {
      res = await doFetch(url, { signal: AbortSignal.timeout(60_000) });
    } catch (e) {
      // A network error or a timeout: worth a few more tries before giving up.
      if (attempt >= MAX_ATTEMPTS) throw e;
      onWait?.(NETWORK_RETRY_SECONDS);
      await wait(NETWORK_RETRY_SECONDS * 1000);
      onWait?.(0);
      continue;
    }
    if (res.ok) return res.json();
    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable || attempt >= MAX_ATTEMPTS) throw new Error(`${url}: HTTP ${res.status}`);
    // The browser hides Retry-After from cross-origin scripts, so this is usually the default.
    const seconds = retryDelay(res.headers.get('retry-after'));
    onWait?.(seconds);
    await wait(seconds * 1000);
    onWait?.(0);
  }
}

/** Pages already downloaded, kept so that a retry after a failure resumes instead of starting over. */
const downloaded = new Map<number, unknown[]>();

/** Downloads the whole catalogue, a page of 100 cards at a time. */
export async function fetchCards(
  onProgress?: (progress: DownloadProgress) => void,
  deps: Deps = {},
): Promise<Card[]> {
  let total = 1;
  let waiting = 0;
  const report = () =>
    onProgress?.({ done: downloaded.size, total, ...(waiting ? { waiting } : {}) });
  const get = (page: number) =>
    getJson(`${API}?limit=${PAGE_SIZE}&page=${page}`, {
      ...deps,
      onWait: (s) => {
        waiting = s;
        report();
        deps.onWait?.(s);
      },
    }) as Promise<{ data?: unknown[]; meta?: { total?: number } }>;

  const first = await get(1);
  if (!Array.isArray(first.data) || typeof first.meta?.total !== 'number')
    throw new Error('Unexpected card data');
  const pages = Math.min(Math.ceil(first.meta.total / PAGE_SIZE), MAX_DOWNLOAD_PAGES);
  total = pages;
  downloaded.set(1, first.data);
  report();

  const todo = Array.from({ length: pages }, (_, i) => i + 1).filter((p) => !downloaded.has(p));
  // When one worker fails the others stop, so a retry does not overlap with leftover requests.
  let failed = false;
  const worker = async () => {
    try {
      for (let page = todo.shift(); page !== undefined && !failed; page = todo.shift()) {
        const body = await get(page);
        if (!Array.isArray(body.data)) throw new Error(`Unexpected card data on page ${page}`);
        downloaded.set(page, body.data);
        report();
      }
    } catch (e) {
      failed = true;
      throw e;
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const cards = Array.from({ length: pages }, (_, i) => downloaded.get(i + 1) ?? [])
    .flat()
    .map(toCard)
    .filter((c): c is Card => c !== undefined);
  downloaded.clear();
  return cards;
}

/** Lowest TCGplayer listing per print id from one optcgapi list. */
export function toPrices(lists: unknown[]): Prices {
  const prices: Prices = {};
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!isRecord(item)) continue;
      const id = str(item.card_image_id);
      const price = item.inventory_price;
      if (id && typeof price === 'number' && Number.isFinite(price) && price >= 0)
        prices[id] = price;
    }
  }
  return prices;
}

export async function fetchPrices(): Promise<Prices> {
  const doFetch = isDesktop() ? (await import('@tauri-apps/plugin-http')).fetch : fetch;
  const settled = await Promise.allSettled(
    PRICE_URLS.map(async (u) => {
      const res = await doFetch(u, { signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`${u}: HTTP ${res.status}`);
      return res.json() as Promise<unknown>;
    }),
  );
  const lists = settled.flatMap((s) => (s.status === 'fulfilled' ? [s.value] : []));
  if (!lists.length) throw new Error('Could not download prices');
  return toPrices(lists);
}
