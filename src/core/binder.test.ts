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
  pageLabel,
  resizePages,
  upgradeCollection,
  cardsLostByResize,
  renameCollection,
  swapSlots,
  sideFilled,
  sideLabel,
  spreadOfSide,
  movePage,
  setLabel,
  setSideName,
  sideTitle,
  tooltipLines,
  totalValue,
  validateNewCollection,
} from './binder';
import type { Card, Collection } from './types';

const card = (id: string): Card => ({
  id,
  code: id,
  name: id,
  set: 'OP-01',
  rarity: 'SR',
  special: ['SP'],
  art: 'standard',
  language: 'EN',
  type: 'Character',
  colors: ['Blue'],
  image: '/x',
  sourceImage: null,
});
const make = () =>
  createCollection({ game: 'onepiece', name: ' Mine ', cols: 3, rows: 3, pages: 4 }, 'id-1', 1000);

describe('createCollection', () => {
  it('builds an empty binder with a front and a back of pockets for every page', () => {
    const c = make();
    expect(c.name).toBe('Mine');
    expect(c.pages).toBe(4);
    expect(c.slots).toHaveLength(4 * 2 * 9);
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
  it('opens on the front of the first page alone on the right', () => {
    expect(spreadPages(0, 3)).toEqual([null, 0]);
  });
  it('then shows the back of a page next to the front of the next one', () => {
    expect(spreadPages(1, 3)).toEqual([1, 2]);
    expect(spreadPages(2, 3)).toEqual([3, 4]);
  });
  it('ends with the back of the last page alone on the left, whatever the page count', () => {
    expect(spreadPages(3, 3)).toEqual([5, null]);
    expect(spreadPages(1, 1)).toEqual([1, null]);
    expect(spreadCount(1)).toBe(2);
    expect(spreadCount(20)).toBe(21);
  });
  it('labels the pages showing and the page count', () => {
    expect(pageLabel(0, 20)).toBe('Page 1 / 20');
    expect(pageLabel(1, 20)).toBe('Pages 1–2 / 20');
    expect(pageLabel(10, 20)).toBe('Pages 10–11 / 20');
    expect(pageLabel(20, 20)).toBe('Page 20 / 20');
    expect(pageLabel(1, 1)).toBe('Page 1 / 1');
  });
});

describe('resizePages', () => {
  it('adds empty pages at the end and keeps the cards', () => {
    const c = placeCard(make(), 71, 'A'); // back of the last page
    const bigger = resizePages(c, 6);
    expect(bigger.pages).toBe(6);
    expect(bigger.slots).toHaveLength(6 * 2 * 9);
    expect(bigger.slots[71]).toEqual({ cardId: 'A' });
    expect(cardsLostByResize(c, 6)).toBe(0);
  });
  it('removes the last pages, both sides, and reports the cards lost', () => {
    const c = placeCard(placeCard(placeCard(make(), 0, 'A'), 35, 'B'), 36, 'C');
    // 2 pages keep 36 slots: the card in slot 36 (front of page 3) goes, slot 35 stays
    expect(cardsLostByResize(c, 2)).toBe(1);
    const smaller = resizePages(c, 2);
    expect(smaller.slots).toHaveLength(2 * 2 * 9);
    expect(smaller.slots[35]).toEqual({ cardId: 'B' });
  });
  it('ignores invalid page counts', () => {
    const c = make();
    expect(resizePages(c, 0)).toBe(c);
    expect(resizePages(c, 2.5)).toBe(c);
    expect(resizePages(c, 4)).toBe(c);
  });
});

describe('upgradeCollection', () => {
  const old = { ...make(), pages: 5, slots: new Array(45).fill(null) }; // 5 sides of 9, single-sided format
  it('turns sides counted as pages into double-sided pages, keeping the cards in place', () => {
    const withCard = { ...old, slots: old.slots.map((s, i) => (i === 44 ? { cardId: 'A' } : s)) };
    const up = upgradeCollection(withCard) as Collection;
    expect(up.pages).toBe(3); // 5 sides -> 3 pages
    expect(up.slots).toHaveLength(3 * 2 * 9);
    expect(up.slots[44]).toEqual({ cardId: 'A' });
    expect(isCollection(up)).toBe(true);
  });
  it('leaves a current collection and other values alone', () => {
    const c = make();
    expect(upgradeCollection(c)).toBe(c);
    expect(upgradeCollection(null)).toBeNull();
    expect(upgradeCollection({ cols: 3 })).toEqual({ cols: 3 });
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
  it('shows name, card number/rarity/language, a gap, then the TCGplayer price', () => {
    expect(tooltipLines(perona, 0.39)).toEqual([
      'Perona',
      'OP01-077 · UC · EN',
      '',
      'TCGplayer: $0.39',
    ]);
    expect(tooltipLines(perona, undefined).at(-1)).toBe('TCGplayer: N/A');
  });
  it('shows special rarities', () => {
    expect(tooltipLines({ ...perona, rarity: 'SR', special: ['SP'] }, 1)[1]).toBe(
      'OP01-077 · SR SP · EN',
    );
  });
});

describe('sides of a page', () => {
  it('finds the spread that shows a side', () => {
    // spread 0: front of page 1 alone; spread 1: back of page 1 and front of page 2…
    expect([0, 1, 2, 3, 4].map(spreadOfSide)).toEqual([0, 1, 1, 2, 2]);
    for (let side = 0; side < 8; side++) expect(spreadPages(spreadOfSide(side), 4)).toContain(side);
  });
  it('labels a side and counts its cards', () => {
    expect(sideLabel(0)).toBe('Page 1 · front');
    expect(sideLabel(3)).toBe('Page 2 · back');
    let c = createCollection({ game: 'onepiece', name: 'T', cols: 2, rows: 2, pages: 2 }, 'id', 1);
    c = placeCard(placeCard(c, 4, 'A'), 5, 'B'); // both on side 1 (back of page 1)
    expect([0, 1, 2].map((side) => sideFilled(c, side))).toEqual([0, 2, 0]);
  });
});

describe('setLabel', () => {
  it('drops the dash of a set', () => {
    expect(['OP-01', 'ST-10', 'PRB-02', 'EB-03', 'P'].map(setLabel)).toEqual([
      'OP01',
      'ST10',
      'PRB02',
      'EB03',
      'P',
    ]);
  });
});

describe('renameCollection', () => {
  const c = createCollection(
    { game: 'onepiece', name: 'Old', cols: 3, rows: 3, pages: 1 },
    'id',
    1,
  );
  it('renames with a trimmed name and touches the modification date', () => {
    const renamed = renameCollection(c, '  New name ', 99);
    expect(renamed.name).toBe('New name');
    expect(renamed.updatedAt).toBe(99);
    expect(renamed.slots).toBe(c.slots);
  });
  it('keeps the collection when the name is empty or unchanged', () => {
    expect(renameCollection(c, '   ')).toBe(c);
    expect(renameCollection(c, 'Old')).toBe(c);
  });
});

describe('side names', () => {
  const c = createCollection({ game: 'onepiece', name: 'T', cols: 2, rows: 2, pages: 3 }, 'id', 1);
  it('names a side, and gives back the default label when the name is emptied', () => {
    expect(sideTitle(c, 1)).toBe('Page 1 · back');
    const named = setSideName(c, 1, '  Leaders ');
    expect(sideTitle(named, 1)).toBe('Leaders');
    expect(sideTitle(named, 0)).toBe('Page 1 · front');
    const cleared = setSideName(named, 1, '   ');
    expect(cleared.names).toBeUndefined();
    expect(sideTitle(cleared, 1)).toBe('Page 1 · back');
  });
  it('ignores unknown sides, unchanged names, and limits the length', () => {
    expect(setSideName(c, 6, 'x')).toBe(c);
    expect(setSideName(c, -1, 'x')).toBe(c);
    const named = setSideName(c, 0, 'A');
    expect(setSideName(named, 0, 'A')).toBe(named);
    expect(sideTitle(setSideName(c, 0, 'x'.repeat(100)), 0)).toHaveLength(40);
  });
  it('forgets the names of the pages that are removed', () => {
    const named = setSideName(setSideName(c, 1, 'Keep'), 5, 'Gone'); // back of page 3
    const smaller = resizePages(named, 2);
    expect(smaller.names).toEqual({ 1: 'Keep' });
    expect(resizePages(setSideName(c, 5, 'Gone'), 2).names).toBeUndefined();
    expect(resizePages(named, 4).names).toEqual({ 1: 'Keep', 5: 'Gone' });
  });
});

describe('movePage', () => {
  // 3 pages of 2x2 pockets; one card on each side, in its first pocket: 0f 0b 1f 1b 2f 2b.
  const base = createCollection(
    { game: 'onepiece', name: 'T', cols: 2, rows: 2, pages: 3 },
    'id',
    1,
  );
  let c = base;
  ['0f', '0b', '1f', '1b', '2f', '2b'].forEach((id, side) => (c = placeCard(c, side * 4, id)));
  c = setSideName(setSideName(c, 0, 'first front'), 3, 'second back');
  const order = (x: Collection) => [0, 1, 2, 3, 4, 5].map((side) => x.slots[side * 4]?.cardId);

  it('moves a page with its two sides and shifts the others', () => {
    expect(order(movePage(c, 0, 2))).toEqual(['1f', '1b', '2f', '2b', '0f', '0b']);
    expect(order(movePage(c, 2, 0))).toEqual(['2f', '2b', '0f', '0b', '1f', '1b']);
    expect(order(movePage(c, 0, 1))).toEqual(['1f', '1b', '0f', '0b', '2f', '2b']);
  });
  it('takes the names of the sides along', () => {
    const moved = movePage(c, 0, 2);
    expect(moved.names).toEqual({ 4: 'first front', 1: 'second back' });
    expect(sideTitle(moved, 4)).toBe('first front');
  });
  it('ignores impossible or useless moves', () => {
    expect(movePage(c, 1, 1)).toBe(c);
    expect(movePage(c, -1, 1)).toBe(c);
    expect(movePage(c, 0, 3)).toBe(c);
    expect(movePage(base, 0, 1).names).toBeUndefined();
  });
});

describe('changes that change nothing', () => {
  it('return the very same collection, so there is nothing to save', () => {
    const c = placeCard(make(), 0, 'A');
    expect(placeCard(c, 0, 'A')).toBe(c);
    expect(swapSlots(c, 1, 2)).toBe(c); // two empty pockets
    expect(clearSlot(c, 3)).toBe(c);
    expect(swapSlots(c, 0, 1)).not.toBe(c);
  });
});
