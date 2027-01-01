import { describe, expect, it } from 'vitest';
import { artKind, fetchCards, getJson, retryDelay, toCard, toPrices } from './sources';

const raw = {
  id: 'OP01-077_p9',
  code: 'OP01-077',
  name: 'Perona',
  type: 'Character',
  set: 'OP-01',
  rarity: 'UC',
  language: 'CN',
  colors: ['Red', 'Green'],
  image: '/images/cards/cn/OP01-077_p9.webp',
  sourceImageUrl: 'https://x/y.png',
};

describe('toCard', () => {
  it('keeps the needed fields', () => {
    const c = toCard(raw);
    expect(c).toMatchObject({
      id: 'OP01-077_p9',
      language: 'CN',
      colors: ['Red', 'Green'],
      sourceImage: 'https://x/y.png',
    });
    expect(c!.image).toBe('https://optcgrecords.com/images/cards/cn/OP01-077_p9.webp');
  });
  it('keeps DON!! cards and drops trophies and malformed records', () => {
    expect(toCard({ ...raw, type: 'DON' })?.type).toBe('DON');
    expect(toCard({ ...raw, type: 'Trophy' })).toBeUndefined();
    expect(toCard({ ...raw, id: undefined })).toBeUndefined();
    expect(toCard(null)).toBeUndefined();
  });
});

describe('toPrices', () => {
  it('maps print ids to the lowest listing and skips missing prices', () => {
    const prices = toPrices([
      [
        { card_image_id: 'A', inventory_price: 0.39 },
        { card_image_id: 'B', inventory_price: null },
      ],
      'oops',
      [{ card_image_id: 'C', inventory_price: 2 }],
    ]);
    expect(prices).toEqual({ A: 0.39, C: 2 });
  });
});

describe('getJson', () => {
  const reply = (status: number, body: unknown = {}, retryAfter?: string) =>
    new Response(JSON.stringify(body), {
      status,
      headers: retryAfter ? { 'retry-after': retryAfter } : {},
    });

  it('waits for Retry-After and retries after a 429', async () => {
    const responses = [reply(429, {}, '7'), reply(200, { ok: 1 })];
    const waits: number[] = [];
    const doFetch = (async () => responses.shift()!) as unknown as typeof fetch;
    const json = await getJson('u', { doFetch, wait: async (ms) => void waits.push(ms) });
    expect(json).toEqual({ ok: 1 });
    expect(waits).toEqual([7000]);
  });
  it('does not retry a client error and gives up after too many attempts', async () => {
    let calls = 0;
    const notFound = (async () => (calls++, reply(404))) as unknown as typeof fetch;
    await expect(getJson('u', { doFetch: notFound, wait: async () => {} })).rejects.toThrow(
      'HTTP 404',
    );
    expect(calls).toBe(1);
    calls = 0;
    const limited = (async () => (calls++, reply(429))) as unknown as typeof fetch;
    await expect(getJson('u', { doFetch: limited, wait: async () => {} })).rejects.toThrow(
      'HTTP 429',
    );
    expect(calls).toBe(8);
  });
  it('retries a network error and gives up after too many attempts', async () => {
    let calls = 0;
    const flaky = (async () => {
      if (calls++ === 0) throw new TypeError('network');
      return reply(200, { ok: 1 });
    }) as unknown as typeof fetch;
    expect(await getJson('u', { doFetch: flaky, wait: async () => {} })).toEqual({ ok: 1 });
    calls = 0;
    const down = (async () => (calls++, Promise.reject(new TypeError('network')))) as typeof fetch;
    await expect(getJson('u', { doFetch: down, wait: async () => {} })).rejects.toThrow('network');
    expect(calls).toBe(8);
  });
  it('bounds the delay', () => {
    expect(retryDelay(null)).toBe(20);
    expect(retryDelay('500')).toBe(60);
    expect(retryDelay('3')).toBe(3);
  });
});

describe('getJson waiting', () => {
  it('reports the wait so the screen does not look frozen', async () => {
    const responses = [new Response('{}', { status: 429 }), new Response('{"a":1}')];
    const doFetch = (async () => responses.shift()!) as unknown as typeof fetch;
    const seen: number[] = [];
    await getJson('u', { doFetch, wait: async () => {}, onWait: (s) => seen.push(s) });
    expect(seen).toEqual([20, 0]);
  });
});

describe('fetchCards', () => {
  const card = (id: string) => ({ id, code: id, name: id, type: 'Character', image: `/i/${id}` });
  const page = (n: number) => ({
    data: [card(`P${n}-1`)],
    meta: { total: 250 },
  });

  it('resumes after a failure without downloading the finished pages again', async () => {
    const asked: number[] = [];
    let failPage3 = true;
    const doFetch = (async (url: string) => {
      const n = Number(new URL(url).searchParams.get('page'));
      asked.push(n);
      if (n === 3 && failPage3) return new Response('{}', { status: 404 });
      return new Response(JSON.stringify(page(n)));
    }) as unknown as typeof fetch;

    await expect(fetchCards(undefined, { doFetch, wait: async () => {} })).rejects.toThrow('404');
    failPage3 = false;
    asked.length = 0;
    const cards = await fetchCards(undefined, { doFetch, wait: async () => {} });
    expect(asked).toEqual([1, 3]); // page 1 again for the total, then only the missing page
    expect(cards.map((c) => c.id)).toEqual(['P1-1', 'P2-1', 'P3-1']);
  });

  it('reports the seconds left while rate limited', async () => {
    const responses = [new Response('{}', { status: 429 })];
    const doFetch = (async (url: string) =>
      responses.shift() ??
      new Response(
        JSON.stringify(page(Number(new URL(url).searchParams.get('page')))),
      )) as unknown as typeof fetch;
    const seen: (number | undefined)[] = [];
    await fetchCards((p) => seen.push(p.waiting), { doFetch, wait: async () => {} });
    expect(seen).toContain(20);
  });
});

describe('artKind', () => {
  it('tells standard, alternate and reprint arts apart', () => {
    expect(artKind(null)).toBe('standard');
    expect(artKind(undefined)).toBe('standard');
    expect(artKind('p1')).toBe('alternate');
    expect(artKind('p12-JP')).toBe('alternate');
    expect(artKind('r3')).toBe('reprint');
  });
  it('is kept on the card', () => {
    expect(toCard({ ...raw, artVariant: 'p2' })?.art).toBe('alternate');
    expect(toCard(raw)?.art).toBe('standard');
  });
});
