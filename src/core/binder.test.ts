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
  defaultPageName,
  pageFilled,
  spreadOfPage,
  insertionTarget,
  movePage,
  setLabel,
  pageTitle,
  setPageName,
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
  it('builds an empty binder with pockets for every page', () => {
    const c = make();
    expect(c.name).toBe('Mine');
    expect(c.pages).toBe(4);
    expect(c.slots).toHaveLength(4 * 9);
    expect(filledCount(c)).toBe(0);
  });
  it('rejects invalid settings, among them an odd number of pages', () => {
    const base = { game: 'g', name: 'a', cols: 3, rows: 3, pages: 4 };
    expect(validateNewCollection({ ...base, name: '' })).toBeDefined();
    expect(validateNewCollection({ ...base, pages: 0 })).toBeDefined();
    expect(validateNewCollection({ ...base, pages: 1 })).toBeDefined();
    expect(validateNewCollection({ ...base, pages: 3 })).toBeDefined();
    expect(validateNewCollection({ ...base, pages: 1.5 })).toBeDefined();
    expect(validateNewCollection({ ...base, pages: 1002 })).toBeDefined();
    expect(validateNewCollection({ ...base, cols: 7, rows: 7 })).toBeDefined();
    expect(validateNewCollection({ ...base, pages: 2 })).toBeUndefined();
    expect(() => createCollection({ ...base, pages: 3 }, 'x')).toThrow();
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
  it('opens on the first page alone on the right', () => {
    expect(spreadPages(0, 4)).toEqual([null, 0]);
  });
  it('then shows two pages at a time', () => {
    expect(spreadPages(1, 6)).toEqual([1, 2]);
    expect(spreadPages(2, 6)).toEqual([3, 4]);
  });
  it('ends with the last page alone on the left', () => {
    expect(spreadPages(3, 6)).toEqual([5, null]);
    expect(spreadPages(1, 2)).toEqual([1, null]);
    expect(spreadCount(2)).toBe(2);
    expect(spreadCount(20)).toBe(11);
  });
  it('labels the pages showing and the page count', () => {
    expect(pageLabel(0, 20)).toBe('Page 1 / 20');
    expect(pageLabel(1, 20)).toBe('Pages 2–3 / 20');
    expect(pageLabel(5, 20)).toBe('Pages 10–11 / 20');
    expect(pageLabel(10, 20)).toBe('Page 20 / 20');
    expect(pageLabel(1, 2)).toBe('Page 2 / 2');
  });
});

describe('resizePages', () => {
  it('adds empty pages at the end and keeps the cards', () => {
    const c = placeCard(make(), 35, 'A'); // the last pocket
    const bigger = resizePages(c, 6);
    expect(bigger.pages).toBe(6);
    expect(bigger.slots).toHaveLength(6 * 9);
    expect(bigger.slots[35]).toEqual({ cardId: 'A' });
    expect(cardsLostByResize(c, 6)).toBe(0);
  });
  it('removes the last pages and reports the cards lost', () => {
    const c = placeCard(placeCard(placeCard(make(), 0, 'A'), 17, 'B'), 18, 'C');
    // 2 pages keep 18 slots: the card in slot 18 (page 3) goes, slot 17 stays
    expect(cardsLostByResize(c, 2)).toBe(1);
    const smaller = resizePages(c, 2);
    expect(smaller.slots).toHaveLength(2 * 9);
    expect(smaller.slots[17]).toEqual({ cardId: 'B' });
  });
  it('ignores invalid page counts, among them odd ones', () => {
    const c = make();
    expect(resizePages(c, 0)).toBe(c);
    expect(resizePages(c, 3)).toBe(c);
    expect(resizePages(c, 2.5)).toBe(c);
    expect(resizePages(c, 4)).toBe(c);
  });
});

describe('upgradeCollection', () => {
  // Until 0.1.2 a page had a front and a back: 3 pages of 2 × 9 pockets.
  const old = { ...make(), pages: 3, slots: new Array(3 * 2 * 9).fill(null) };
  it('doubles the pages of a double-sided collection, keeping the cards and names in place', () => {
    const slots = old.slots.map((s, i) => (i === 40 ? { cardId: 'A' } : s));
    const up = upgradeCollection({ ...old, slots, names: { 1: 'Back of page 1' } }) as Collection;
    expect(up.pages).toBe(6);
    expect(up.slots).toHaveLength(6 * 9);
    expect(up.slots[40]).toEqual({ cardId: 'A' });
    expect(up.names).toEqual({ 1: 'Back of page 1' });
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
  it('accepts a valid collection and rejects a mismatched slot count or an odd page count', () => {
    const c = make();
    expect(isCollection(c)).toBe(true);
    expect(isCollection({ ...c, slots: c.slots.slice(1) })).toBe(false);
    expect(isCollection({ ...c, pages: 3, slots: c.slots.slice(0, 27) })).toBe(false);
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

describe('pages', () => {
  it('finds the spread that shows a page', () => {
    // spread 0: page 1 alone; spread 1: pages 2 and 3…
    expect([0, 1, 2, 3, 4].map(spreadOfPage)).toEqual([0, 1, 1, 2, 2]);
    for (let page = 0; page < 8; page++) expect(spreadPages(spreadOfPage(page), 8)).toContain(page);
  });
  it('labels a page and counts its cards', () => {
    expect(defaultPageName(0)).toBe('Page 1');
    let c = createCollection({ game: 'onepiece', name: 'T', cols: 2, rows: 2, pages: 4 }, 'id', 1);
    c = placeCard(placeCard(c, 4, 'A'), 5, 'B'); // both on page 2
    expect([0, 1, 2].map((page) => pageFilled(c, page))).toEqual([0, 2, 0]);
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
    { game: 'onepiece', name: 'Old', cols: 3, rows: 3, pages: 2 },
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

describe('page names', () => {
  const c = createCollection({ game: 'onepiece', name: 'T', cols: 2, rows: 2, pages: 4 }, 'id', 1);
  it('names a page, and gives back the default label when the name is emptied', () => {
    expect(pageTitle(c, 1)).toBe('Page 2');
    const named = setPageName(c, 1, '  Leaders ');
    expect(pageTitle(named, 1)).toBe('Leaders');
    expect(pageTitle(named, 0)).toBe('Page 1');
    const cleared = setPageName(named, 1, '   ');
    expect(cleared.names).toBeUndefined();
    expect(pageTitle(cleared, 1)).toBe('Page 2');
  });
  it('ignores unknown pages, unchanged names, and limits the length', () => {
    expect(setPageName(c, 4, 'x')).toBe(c);
    expect(setPageName(c, -1, 'x')).toBe(c);
    const named = setPageName(c, 0, 'A');
    expect(setPageName(named, 0, 'A')).toBe(named);
    expect(pageTitle(setPageName(c, 0, 'x'.repeat(100)), 0)).toHaveLength(40);
  });
  it('forgets the names of the pages that are removed', () => {
    const named = setPageName(setPageName(c, 1, 'Keep'), 3, 'Gone');
    expect(resizePages(named, 2).names).toEqual({ 1: 'Keep' });
    expect(resizePages(setPageName(c, 3, 'Gone'), 2).names).toBeUndefined();
    expect(resizePages(named, 6).names).toEqual({ 1: 'Keep', 3: 'Gone' });
  });
});

describe('movePage', () => {
  // 4 pages of 2x2 pockets, one card on each, in its first pocket: p0 p1 p2 p3.
  const base = createCollection(
    { game: 'onepiece', name: 'T', cols: 2, rows: 2, pages: 4 },
    'id',
    1,
  );
  let c = base;
  ['p0', 'p1', 'p2', 'p3'].forEach((id, page) => (c = placeCard(c, page * 4, id)));
  c = setPageName(setPageName(c, 0, 'first'), 2, 'third');
  const order = (x: Collection) => [0, 1, 2, 3].map((page) => x.slots[page * 4]?.cardId);

  it('moves a page with its cards and shifts the others', () => {
    expect(order(movePage(c, 0, 3))).toEqual(['p1', 'p2', 'p3', 'p0']);
    expect(order(movePage(c, 3, 0))).toEqual(['p3', 'p0', 'p1', 'p2']);
    expect(order(movePage(c, 0, 1))).toEqual(['p1', 'p0', 'p2', 'p3']);
  });
  it('takes the name of the page along', () => {
    const moved = movePage(c, 0, 3);
    expect(moved.names).toEqual({ 3: 'first', 1: 'third' });
    expect(pageTitle(moved, 3)).toBe('first');
  });
  it('ignores impossible or useless moves', () => {
    expect(movePage(c, 1, 1)).toBe(c);
    expect(movePage(c, -1, 1)).toBe(c);
    expect(movePage(c, 0, 4)).toBe(c);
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

describe('insertionTarget', () => {
  it('turns the gap a page is dropped in into its new position', () => {
    // pages 0 1 2 3; the gaps are 0 (before page 0) … 4 (after page 3)
    expect([0, 1, 2, 3, 4].map((gap) => insertionTarget(1, gap))).toEqual([0, 1, 1, 2, 3]);
    expect(insertionTarget(0, 4)).toBe(3);
    expect(insertionTarget(3, 0)).toBe(0);
  });
  it('places the page where the gap is, once it has been moved', () => {
    let c = createCollection({ game: 'onepiece', name: 'T', cols: 2, rows: 2, pages: 4 }, 'id', 1);
    ['p0', 'p1', 'p2', 'p3'].forEach((id, page) => (c = placeCard(c, page * 4, id)));
    const moved = movePage(c, 0, insertionTarget(0, 3)); // between p2 and p3
    expect([0, 1, 2, 3].map((page) => moved.slots[page * 4]?.cardId)).toEqual([
      'p1',
      'p2',
      'p0',
      'p3',
    ]);
  });
});
