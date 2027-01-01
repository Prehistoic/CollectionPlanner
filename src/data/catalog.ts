import { useEffect, useState } from 'react';
import { buildIndex, type SearchIndex } from '../core/search';
import type { Card, Prices } from '../core/types';
import { getStore } from '../storage/files';
import { fetchCards, fetchPrices } from './sources';

const CARDS_FILE = 'cache/cards.json';
const PRICES_FILE = 'cache/prices.json';
const CARDS_TTL = 7 * 24 * 3600 * 1000;
const PRICES_TTL = 24 * 3600 * 1000;

interface Cached<T> {
  fetchedAt: number;
  data: T;
}

async function readCache<T>(path: string): Promise<Cached<T> | undefined> {
  try {
    const text = await (await getStore()).read(path);
    if (!text) return undefined;
    const v = JSON.parse(text) as Cached<T>;
    return typeof v.fetchedAt === 'number' && v.data ? v : undefined;
  } catch (e) {
    console.warn(`Unreadable cache ${path}`, e);
    return undefined;
  }
}

async function writeCache<T>(path: string, data: T): Promise<void> {
  try {
    await (await getStore()).write(path, JSON.stringify({ fetchedAt: Date.now(), data }));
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

/** Loads the cards and prices (from the local cache when fresh enough) once at startup. */
export function useCatalog(): Catalog {
  const [state, setState] = useState<Catalog>({ status: 'loading', progress: 'Starting…' });

  useEffect(() => {
    let alive = true;
    const set = (s: Catalog) => alive && setState(s);
    void (async () => {
      try {
        let cards = await readCache<Card[]>(CARDS_FILE);
        if (!cards || Date.now() - cards.fetchedAt > CARDS_TTL) {
          try {
            const data = await fetchCards((done, total) =>
              set({ status: 'loading', progress: `Downloading cards… ${done}/${total}` }),
            );
            cards = { fetchedAt: Date.now(), data };
            await writeCache(CARDS_FILE, data);
          } catch (e) {
            if (!cards) throw e; // an old cache is better than nothing
            console.warn('Card refresh failed, using the cache', e);
          }
        }
        set({ status: 'loading', progress: 'Loading prices…' });
        let prices = await readCache<Prices>(PRICES_FILE);
        let pricesError: string | undefined;
        if (!prices || Date.now() - prices.fetchedAt > PRICES_TTL) {
          try {
            const data = await fetchPrices();
            prices = { fetchedAt: Date.now(), data };
            await writeCache(PRICES_FILE, data);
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
  }, []);

  return state;
}
