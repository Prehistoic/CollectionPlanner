import { describe, expect, it } from 'vitest';
import { buildIndex, compareCards, NO_FILTERS, searchCards, type Filters } from './search';
import type { Card } from './types';

const card = (
  id: string,
  name: string,
  o: Partial<Pick<Card, 'language' | 'set' | 'type' | 'colors' | 'rarity' | 'special'>> = {},
): Card => ({
  id,
  code: id.split('_')[0],
  name,
  set: o.set ?? 'OP-01',
  rarity: o.rarity ?? 'UC',
  special: o.special ?? [],
  art: id.includes('_r') ? 'reprint' : id.includes('_p') ? 'alternate' : 'standard',
  language: o.language ?? 'EN',
  type: o.type ?? 'Character',
  colors: o.colors ?? ['Blue'],
  image: `/${id}`,
  sourceImage: null,
});
const cards = [
  card('OP01-077_p1', 'Perona'),
  card('OP01-077', 'Perona'),
  card('OP01-077_r1', 'Perona'),
  card('OP01-077_p10', 'Perona', { language: 'JP' }),
  card('OP01-077_p2', 'Perona'),
  card('OP01-015', 'Tony Tony.Chopper', { colors: ['Red'] }),
  card('OP10-001', 'Some Leader', {
    set: 'OP-10',
    type: 'Leader',
    colors: ['Red', 'Green'],
    rarity: 'SR',
    special: ['SP'],
  }),
];
const index = buildIndex(cards);
const f = (o: Partial<Filters>): Filters => ({ ...NO_FILTERS, ...o });
const ids = (o: Partial<Filters>) => searchCards(index, f(o)).map((c) => c.id);

describe('search', () => {
  it('returns nothing until a query or a filter is given', () => {
    expect(ids({})).toEqual([]);
    expect(ids({ query: '   ' })).toEqual([]);
  });
  it('lists every print ungrouped, base first then alternates in numeric order', () => {
    expect(ids({ query: 'perona' })).toEqual([
      'OP01-077',
      'OP01-077_p1',
      'OP01-077_p2',
      'OP01-077_p10',
      'OP01-077_r1',
    ]);
  });
  it('matches by number, set code without dash, and all words', () => {
    expect(ids({ query: 'op01-015' })).toEqual(['OP01-015']);
    expect(ids({ query: 'op01 chopper' })).toHaveLength(1);
    expect(ids({ query: 'perona chopper' })).toHaveLength(0);
  });
  it('filters by language, set, type and colour, alone or with a query', () => {
    expect(ids({ query: 'perona', rarity: 'UC' })).toHaveLength(5);
    expect(ids({ set: 'OP-10' })).toEqual(['OP10-001']);
    expect(ids({ type: 'Leader' })).toEqual(['OP10-001']);
    expect(ids({ colors: ['Green'] })).toEqual(['OP10-001']);
    expect(ids({ colors: ['Red'] })).toEqual(['OP01-015', 'OP10-001']);
    expect(ids({ colors: ['Red'], type: 'Character' })).toEqual(['OP01-015']);
  });
  it('filters by rarity, including special rarities', () => {
    expect(ids({ rarity: 'SR' })).toEqual(['OP10-001']);
    expect(ids({ rarity: 'SP' })).toEqual(['OP10-001']);
    expect(ids({ rarity: 'UC', set: 'OP-10' })).toEqual([]);
  });
  it('keeps prints of every language, each in its own language', () => {
    expect(ids({ query: 'perona' })).toContain('OP01-077_p10');
  });
  it('filters by art, alone or combined with the rarity (alt arts of a rare)', () => {
    expect(ids({ art: 'standard' })).toEqual(['OP01-015', 'OP01-077', 'OP10-001']);
    expect(ids({ art: 'reprint' })).toEqual(['OP01-077_r1']);
    expect(ids({ art: 'alternate', query: 'perona' })).toEqual([
      'OP01-077_p1',
      'OP01-077_p2',
      'OP01-077_p10',
    ]);
    expect(ids({ art: 'alternate', rarity: 'UC' })).toHaveLength(3);
    expect(ids({ art: 'alternate', rarity: 'SR' })).toEqual([]);
  });
  it('lists the sets in natural order', () => {
    expect(index.sets).toEqual(['OP-01', 'OP-10']);
  });
  it('orders different numbers by code', () => {
    expect(compareCards(cards[5], cards[1])).toBeLessThan(0);
  });
});
