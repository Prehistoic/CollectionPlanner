import { describe, expect, it } from 'vitest';
import {
  clearSlot,
  coverCardId,
  createCollection,
  filledCount,
  isCollection,
  placeCard,
  spreadCount,
  spreadPages,
  swapSlots,
  tooltipLines,
  totalValue,
  validateNewCollection,
} from './binder';
import type { Card } from './types';

const make = () => createCollection({ name: ' Mine ', cols: 3, rows: 3, pages: 4 }, 'id-1', 1000);

describe('createCollection', () => {
  it('builds an empty binder with pages * pockets slots', () => {
    const c = make();
    expect(c.name).toBe('Mine');
    expect(c.slots).toHaveLength(36);
    expect(filledCount(c)).toBe(0);
  });
  it('rejects invalid settings', () => {
    expect(validateNewCollection({ name: '', cols: 3, rows: 3, pages: 4 })).toBeDefined();
    expect(validateNewCollection({ name: 'a', cols: 3, rows: 3, pages: 0 })).toBeDefined();
    expect(validateNewCollection({ name: 'a', cols: 3, rows: 3, pages: 1.5 })).toBeDefined();
    expect(validateNewCollection({ name: 'a', cols: 7, rows: 7, pages: 2 })).toBeDefined();
    expect(() => createCollection({ name: '', cols: 3, rows: 3, pages: 1 }, 'x')).toThrow();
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
    expect(coverCardId(placeCard(make(), 7, 'Z'))).toBe('Z');
  });
});

describe('value', () => {
  it('sums known prices and counts the unpriced cards', () => {
    let c = make();
    c = placeCard(placeCard(placeCard(c, 0, 'A'), 1, 'B'), 2, 'C');
    expect(totalValue(c, { A: 1.5, B: 2 })).toEqual({ total: 3.5, unpriced: 1 });
  });
});

describe('spreads', () => {
  it('shows pages two by two', () => {
    expect(spreadCount(5)).toBe(3);
    expect(spreadPages(0, 5)).toEqual([0, 1]);
    expect(spreadPages(2, 5)).toEqual([4]);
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
  const card: Card = {
    id: 'OP01-077',
    code: 'OP01-077',
    name: 'Perona',
    set: 'OP-01',
    rarity: 'UC',
    language: 'EN',
    type: 'Character',
    image: '/x',
    sourceImage: null,
  };
  it('shows name, set/rarity/language, a gap, then the TCGplayer price', () => {
    expect(tooltipLines(card, 0.39)).toEqual(['Perona', 'OP-01 · UC · EN', '', 'TCGplayer: $0.39']);
    expect(tooltipLines(card, undefined).at(-1)).toBe('TCGplayer: N/A');
  });
});
