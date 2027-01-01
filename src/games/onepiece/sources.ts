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
import type { Card, Prices } from '../../core/types';
import { isDesktop } from '../../storage/files';

export const RECORDS_ORIGIN = 'https://optcgrecords.com';
const API = `${RECORDS_ORIGIN}/api/cards`;
const PAGE_SIZE = 100;
const MAX_PAGES = 200;
const CONCURRENCY = 2;
const PRICE_URLS = ['allSetCards', 'allSTCards', 'allPromoCards'].map(
  (n) => `https://optcgapi.com/api/${n}/`,
);

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined);

/** Keeps the deck-building cards only (no DON!! cards or trophies) and the fields the app needs. */
export function toCard(raw: unknown): Card | undefined {
  if (!isRecord(raw)) return undefined;
  const id = str(raw.id);
  const code = str(raw.code);
  const name = str(raw.name);
  const image = str(raw.image);
  const type = str(raw.type);
  if (!id || !code || !name || !image || !type) return undefined;
  if (type === 'DON' || type === 'Trophy') return undefined;
  return {
    id,
    code,
    name,
    set: str(raw.set) ?? '',
    rarity: str(raw.rarity) ?? '',
    special: Array.isArray(raw.specialRarities)
      ? raw.specialRarities.filter((r): r is string => typeof r === 'string')
      : [],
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
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Seconds to wait before retrying, from a `Retry-After` header (default 20, at most 60). */
export function retryDelay(header: string | null): number {
  const n = Number(header);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 60) : 20;
}

/** GET a JSON document; waits and retries when the server is rate limiting (429) or failing (5xx). */
export async function getJson(
  url: string,
  doFetch: typeof fetch = fetch,
  wait: (ms: number) => Promise<void> = sleep,
): Promise<unknown> {
  for (let attempt = 1; ; attempt++) {
    const res = await doFetch(url, { signal: AbortSignal.timeout(60_000) });
    if (res.ok) return res.json();
    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable || attempt >= MAX_ATTEMPTS) throw new Error(`${url}: HTTP ${res.status}`);
    await wait(retryDelay(res.headers.get('retry-after')) * 1000);
  }
}

/** Downloads the whole catalogue, a page of 100 cards at a time. */
export async function fetchCards(
  onProgress?: (done: number, total: number) => void,
): Promise<Card[]> {
  const first = (await getJson(`${API}?limit=${PAGE_SIZE}&page=1`)) as {
    data?: unknown[];
    meta?: { total?: number };
  };
  const total = first.meta?.total;
  if (!Array.isArray(first.data) || typeof total !== 'number')
    throw new Error('Unexpected card data');
  const pages = Math.min(Math.ceil(total / PAGE_SIZE), MAX_PAGES);
  const results: unknown[][] = [first.data];
  let next = 2;
  onProgress?.(1, pages);
  const worker = async () => {
    while (next <= pages) {
      const page = next++;
      const body = (await getJson(`${API}?limit=${PAGE_SIZE}&page=${page}`)) as {
        data?: unknown[];
      };
      if (!Array.isArray(body.data)) throw new Error(`Unexpected card data on page ${page}`);
      results[page - 1] = body.data;
      onProgress?.(results.filter(Boolean).length, pages);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return results
    .flat()
    .map(toCard)
    .filter((c): c is Card => c !== undefined);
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
      const res = await doFetch(u);
      if (!res.ok) throw new Error(`${u}: HTTP ${res.status}`);
      return res.json() as Promise<unknown>;
    }),
  );
  const lists = settled.flatMap((s) => (s.status === 'fulfilled' ? [s.value] : []));
  if (!lists.length) throw new Error('Could not download prices');
  return toPrices(lists);
}
