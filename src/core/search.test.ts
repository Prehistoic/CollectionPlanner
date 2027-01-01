import { describe, expect, it } from 'vitest';
import { buildIndex, compareCards, searchCards } from './search';
import type { Card } from './types';

const card = (id: string, name: string, language = 'EN', set = 'OP-01'): Card => ({
  id,
  code: id.split('_')[0],
  name,
  set,
  rarity: 'UC',
  language,
  type: 'Character',
  image: `/${id}`,
  sourceImage: null,
});
const cards = [
  card('OP01-077_p1', 'Perona'),
  card('OP01-077', 'Perona'),
  card('OP01-077_r1', 'Perona'),
  card('OP01-077_p10', 'Perona', 'JP'),
  card('OP01-077_p2', 'Perona'),
  card('OP01-015', 'Tony Tony.Chopper'),
];
const index = buildIndex(cards);

describe('search', () => {
  it('returns nothing for an empty query', () => {
    expect(searchCards(index, '')).toEqual([]);
    expect(searchCards(index, '   ')).toEqual([]);
  });
  it('lists every print ungrouped, base first then alternates in numeric order', () => {
    expect(searchCards(index, 'perona').map((c) => c.id)).toEqual([
      'OP01-077',
      'OP01-077_p1',
      'OP01-077_p2',
      'OP01-077_p10',
      'OP01-077_r1',
    ]);
  });
  it('matches by number, set code without dash, and all words', () => {
    expect(searchCards(index, 'op01-015').map((c) => c.id)).toEqual(['OP01-015']);
    expect(searchCards(index, 'op01 chopper')).toHaveLength(1);
    expect(searchCards(index, 'perona chopper')).toHaveLength(0);
  });
  it('filters by language', () => {
    expect(searchCards(index, 'perona', ['JP']).map((c) => c.id)).toEqual(['OP01-077_p10']);
  });
  it('orders different numbers by code', () => {
    expect(compareCards(cards[5], cards[1])).toBeLessThan(0);
  });
});
