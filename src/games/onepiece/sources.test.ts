import { describe, expect, it } from 'vitest';
import { getJson, retryDelay, toCard, toPrices } from './sources';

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
  it('drops DON!!, trophies and malformed records', () => {
    expect(toCard({ ...raw, type: 'DON' })).toBeUndefined();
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
    const json = await getJson('u', doFetch, async (ms) => void waits.push(ms));
    expect(json).toEqual({ ok: 1 });
    expect(waits).toEqual([7000]);
  });
  it('does not retry a client error and gives up after too many attempts', async () => {
    let calls = 0;
    const notFound = (async () => (calls++, reply(404))) as unknown as typeof fetch;
    await expect(getJson('u', notFound, async () => {})).rejects.toThrow('HTTP 404');
    expect(calls).toBe(1);
    calls = 0;
    const limited = (async () => (calls++, reply(429))) as unknown as typeof fetch;
    await expect(getJson('u', limited, async () => {})).rejects.toThrow('HTTP 429');
    expect(calls).toBe(8);
  });
  it('bounds the delay', () => {
    expect(retryDelay(null)).toBe(20);
    expect(retryDelay('500')).toBe(60);
    expect(retryDelay('3')).toBe(3);
  });
});
