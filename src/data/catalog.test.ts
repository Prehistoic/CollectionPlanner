import { describe, expect, it } from 'vitest';
import { CACHE_VERSION, parseCache } from './catalog';

describe('parseCache', () => {
  it('reads a cache written by this version', () => {
    const text = JSON.stringify({ version: CACHE_VERSION, fetchedAt: 1, data: [1] });
    expect(parseCache(text)?.data).toEqual([1]);
  });
  it('ignores a cache from an older version, whose cards lack newer fields', () => {
    // A version 2 card list had no `special`, and filtering by rarity crashed on it.
    const old = JSON.stringify({ version: CACHE_VERSION - 1, fetchedAt: 1, data: [{ id: 'A' }] });
    expect(parseCache(old)).toBeUndefined();
    expect(parseCache(JSON.stringify({ fetchedAt: 1, data: [] }))).toBeUndefined();
    expect(parseCache(null)).toBeUndefined();
  });
});
