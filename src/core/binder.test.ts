import { describe, expect, it } from 'vitest';
import {
  clearSlot,
  coverSlot,
  priceFor,
  slotLang,
  createCollection,
  filledCount,
  isCollection,
  placeCard,
  spreadCount,
  spreadPages,
  pageLabel,
  resizePages,
  cardsLostByResize,
  swapSlots,
  tooltipLines,
  totalValue,
  validateNewCollection,
} from './binder';
import type { Card } from './types';

const card = (id: string): Card => ({
  id,
  code: id,
  name: id,
  set: 'OP-01',
  rarity: 'SR',
  special: ['SP'],
  language: 'EN',
  type: 'Character',
  colors: ['Blue'],
  image: '/x',
  sourceImage: null,
});
const make = () =>
  createCollection({ game: 'onepiece', name: ' Mine ', cols: 3, rows: 3, pages: 4 }, 'id-1', 1000);

describe('createCollection', () => {
  it('builds an empty binder with pages * pockets slots', () => {
    const c = make();
    expect(c.name).toBe('Mine');
    expect(c.slots).toHaveLength(36);
    expect(filledCount(c)).toBe(0);
  });
  it('rejects invalid settings', () => {
    expect(
      validateNewCollection({ game: 'g', name: '', cols: 3, rows: 3, pages: 4 }),
    ).toBeDefined();
    expect(
      validateNewCollection({ game: 'g', name: 'a', cols: 3, rows: 3, pages: 0 }),
    ).toBeDefined();
    expect(
      validateNewCollection({ game: 'g', name: 'a', cols: 3, rows: 3, pages: 1.5 }),
    ).toBeDefined();
    expect(
      validateNewCollection({ game: 'g', name: 'a', cols: 7, rows: 7, pages: 2 }),
    ).toBeDefined();
    expect(() =>
      createCollection({ game: 'g', name: '', cols: 3, rows: 3, pages: 1 }, 'x'),
    ).toThrow();
  });
});

describe('slot operations', () => {
  it('places, swaps and clears without mutating', () => {
    const c = make();
    const a = placeCard(c, 0, 'A');
    expect(c.slots[0]).toBeNull();
    const b = swapSlots(a, 0, 5);
    expect(b.slots[0]).toBeNull();
    expect(b.slots[5]).toEqual({ cardId: 'A' });
    expect(clearSlot(b, 5).slots[5]).toBeNull();
  });
  it('ignores out-of-range indexes', () => {
    const c = make();
    expect(placeCard(c, 99, 'A')).toBe(c);
    expect(swapSlots(c, 0, 99)).toBe(c);
    expect(clearSlot(c, -1)).toBe(c);
  });
  it('finds the cover', () => {
    expect(coverSlot(placeCard(make(), 7, 'Z', 'JP'))).toEqual({ cardId: 'Z', lang: 'JP' });
  });
});

describe('value', () => {
  const byId = new Map([
    ['A', { ...card('A'), language: 'EN' }],
    ['B', { ...card('B'), language: 'EN' }],
    ['C', { ...card('C'), language: 'EN' }],
  ]);
  it('sums known prices and counts the unpriced cards', () => {
    let c = make();
    c = placeCard(placeCard(placeCard(c, 0, 'A'), 1, 'B'), 2, 'C');
    expect(totalValue(c, byId, { A: 1.5, B: 2 })).toEqual({ total: 3.5, unpriced: 1 });
  });
  it('has no price for the Japanese or Chinese version of a card', () => {
    const a = byId.get('A')!;
    expect(priceFor(a, 'EN', { A: 1.5 })).toBe(1.5);
    expect(priceFor(a, 'JP', { A: 1.5 })).toBeUndefined();
    const c = placeCard(placeCard(make(), 0, 'A', 'EN'), 1, 'A', 'JP');
    expect(totalValue(c, byId, { A: 1.5 })).toEqual({ total: 1.5, unpriced: 1 });
    expect(slotLang({ cardId: 'A' }, a)).toBe('EN');
    expect(slotLang({ cardId: 'A', lang: 'CN' }, a)).toBe('CN');
  });
});

describe('spreads', () => {
  it('shows the first page alone on the right, then two pages side by side', () => {
    expect(spreadCount(5)).toBe(3);
    expect(spreadPages(0, 5)).toEqual([null, 0]);
    expect(spreadPages(1, 5)).toEqual([1, 2]);
    expect(spreadPages(2, 5)).toEqual([3, 4]);
  });
  it('labels the open pages and the page count', () => {
    expect(pageLabel(0, 20)).toBe('Page 1 of 20');
    expect(pageLabel(1, 20)).toBe('Pages 2–3 of 20');
    expect(pageLabel(10, 20)).toBe('Page 20 of 20');
    expect(pageLabel(2, 5)).toBe('Pages 4–5 of 5');
  });
  it('shows the last page alone on the left when the page count is even', () => {
    expect(spreadCount(4)).toBe(3);
    expect(spreadPages(2, 4)).toEqual([3, null]);
    expect(spreadPages(0, 1)).toEqual([null, 0]);
  });
});

describe('resizePages', () => {
  it('adds empty pages at the end and keeps the cards', () => {
    const c = placeCard(make(), 35, 'A');
    const bigger = resizePages(c, 6);
    expect(bigger.slots).toHaveLength(54);
    expect(bigger.slots[35]).toEqual({ cardId: 'A' });
    expect(cardsLostByResize(c, 6)).toBe(0);
  });
  it('removes the last pages and reports the cards lost', () => {
    const c = placeCard(placeCard(make(), 0, 'A'), 35, 'B');
    expect(cardsLostByResize(c, 3)).toBe(1);
    const smaller = resizePages(c, 3);
    expect(smaller.slots).toHaveLength(27);
    expect(smaller.slots[0]).toEqual({ cardId: 'A' });
  });
  it('ignores invalid page counts', () => {
    const c = make();
    expect(resizePages(c, 0)).toBe(c);
    expect(resizePages(c, 2.5)).toBe(c);
    expect(resizePages(c, 4)).toBe(c);
  });
});

describe('isCollection', () => {
  it('accepts a valid collection and rejects a mismatched slot count', () => {
    const c = make();
    expect(isCollection(c)).toBe(true);
    expect(isCollection({ ...c, slots: c.slots.slice(1) })).toBe(false);
    expect(isCollection(null)).toBe(false);
  });
});

describe('tooltipLines', () => {
  const perona: Card = { ...card('OP01-077'), name: 'Perona', rarity: 'UC', special: [] };
  it('shows name, set/rarity/language, a gap, then the TCGplayer price', () => {
    expect(tooltipLines(perona, 'EN', 0.39)).toEqual([
      'Perona',
      'OP-01 · UC · EN',
      '',
      'TCGplayer: $0.39',
    ]);
    expect(tooltipLines(perona, 'JP', undefined).at(-1)).toBe('TCGplayer: N/A');
  });
  it('shows special rarities', () => {
    expect(tooltipLines({ ...perona, rarity: 'SR', special: ['SP'] }, 'EN', 1)[1]).toBe(
      'OP-01 · SR SP · EN',
    );
  });
});
