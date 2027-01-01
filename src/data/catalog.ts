import { useEffect, useState } from 'react';
import { buildIndex, type SearchIndex } from '../core/search';
import type { Card, Prices } from '../core/types';
import type { Game } from '../games/types';
import { getStore } from '../storage/files';

const CARDS_TTL = 7 * 24 * 3600 * 1000;
const PRICES_TTL = 24 * 3600 * 1000;
/** Bump when the shape of the cached cards changes: older caches are then downloaded again. */
export const CACHE_VERSION = 3;

interface Cached<T> {
  version: number;
  fetchedAt: number;
  data: T;
}

/** Reads a cache file; a cache written by an older version of the app is ignored (and refetched). */
export function parseCache<T>(text: string | null): Cached<T> | undefined {
  if (!text) return undefined;
  const v = JSON.parse(text) as Cached<T>;
  return v.version === CACHE_VERSION && typeof v.fetchedAt === 'number' && v.data ? v : undefined;
}

async function readCache<T>(path: string): Promise<Cached<T> | undefined> {
  try {
    return parseCache<T>(await (await getStore()).read(path));
  } catch (e) {
    console.warn(`Unreadable cache ${path}`, e);
    return undefined;
  }
}

async function writeCache<T>(path: string, data: T): Promise<void> {
  try {
    const cached: Cached<T> = { version: CACHE_VERSION, fetchedAt: Date.now(), data };
    await (await getStore()).write(path, JSON.stringify(cached));
  } catch (e) {
    console.warn(`Could not write cache ${path}`, e);
  }
}

export type Catalog =
  | { status: 'loading'; progress: string }
  | { status: 'error'; message: string }
  | {
      status: 'ready';
      index: SearchIndex;
      byId: Map<string, Card>;
      prices: Prices;
      pricesError?: string;
    };

export type ReadyCatalog = Extract<Catalog, { status: 'ready' }>;

/** Loads the cards and prices of a game (from the local cache when fresh enough). */
export function useCatalog(game: Game): Catalog {
  const [state, setState] = useState<Catalog>({ status: 'loading', progress: 'Starting…' });

  useEffect(() => {
    let alive = true;
    const set = (s: Catalog) => alive && setState(s);
    const cardsFile = `cache/${game.id}-cards.json`;
    const pricesFile = `cache/${game.id}-prices.json`;
    void (async () => {
      try {
        let cards = await readCache<Card[]>(cardsFile);
        if (!cards || Date.now() - cards.fetchedAt > CARDS_TTL) {
          try {
            const data = await game.fetchCards((done, total) =>
              set({ status: 'loading', progress: `Downloading cards… ${done}/${total}` }),
            );
            cards = { version: CACHE_VERSION, fetchedAt: Date.now(), data };
            await writeCache(cardsFile, data);
          } catch (e) {
            if (!cards) throw e; // an old cache is better than nothing
            console.warn('Card refresh failed, using the cache', e);
          }
        }
        set({ status: 'loading', progress: 'Loading prices…' });
        let prices = await readCache<Prices>(pricesFile);
        let pricesError: string | undefined;
        if (!prices || Date.now() - prices.fetchedAt > PRICES_TTL) {
          try {
            const data = await game.fetchPrices();
            prices = { version: CACHE_VERSION, fetchedAt: Date.now(), data };
            await writeCache(pricesFile, data);
          } catch (e) {
            console.warn('Price refresh failed', e);
            pricesError = prices ? 'Prices may be out of date.' : 'Prices are unavailable.';
          }
        }
        const list = cards.data;
        set({
          status: 'ready',
          index: buildIndex(list),
          byId: new Map(list.map((c) => [c.id, c])),
          prices: prices?.data ?? {},
          pricesError,
        });
      } catch (e) {
        set({ status: 'error', message: e instanceof Error ? e.message : String(e) });
      }
    })();
    return () => {
      alive = false;
    };
  }, [game]);

  return state;
}
