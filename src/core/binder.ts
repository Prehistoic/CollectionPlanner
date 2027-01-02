import type { Card, Collection, Prices } from './types';

export interface PocketLayout {
  cols: number;
  rows: number;
}

/** Common binder page layouts, keyed by their number of pockets. */
export const POCKET_LAYOUTS: PocketLayout[] = [
  { cols: 2, rows: 2 },
  { cols: 3, rows: 2 },
  { cols: 3, rows: 3 },
  { cols: 4, rows: 3 },
  { cols: 4, rows: 4 },
  { cols: 5, rows: 4 },
];

/** Pages of a binder. They come two by two (an open binder shows two pages), so the count is even. */
export const MAX_PAGES = 1000;

/** Pockets on one page. */
export const pocketsPerPage = (c: Pick<Collection, 'cols' | 'rows'>): number => c.cols * c.rows;

/** Whether a number of pages is possible: even, from 2 to `MAX_PAGES`. */
export const validPageCount = (pages: number): boolean =>
  Number.isInteger(pages) && pages >= 2 && pages <= MAX_PAGES && pages % 2 === 0;

export interface NewCollectionInput extends PocketLayout {
  game: string;
  name: string;
  pages: number;
}

/** Returns the problem with a new collection's settings, or undefined when they are valid. */
export function validateNewCollection(input: NewCollectionInput): string | undefined {
  if (!input.name.trim()) return 'Give the collection a name.';
  if (!validPageCount(input.pages))
    return `The number of pages must be even, between 2 and ${MAX_PAGES}.`;
  if (!POCKET_LAYOUTS.some((l) => l.cols === input.cols && l.rows === input.rows))
    return 'Unknown pockets layout.';
  return undefined;
}

export function createCollection(
  input: NewCollectionInput,
  id: string,
  now = Date.now(),
): Collection {
  const problem = validateNewCollection(input);
  if (problem) throw new Error(problem);
  return {
    id,
    game: input.game,
    name: input.name.trim(),
    cols: input.cols,
    rows: input.rows,
    pages: input.pages,
    slots: new Array<null>(input.cols * input.rows * input.pages).fill(null),
    createdAt: now,
    updatedAt: now,
  };
}

const inRange = (c: Collection, index: number) =>
  Number.isInteger(index) && index >= 0 && index < c.slots.length;

/** Puts a card in a slot, replacing what was there (unchanged if it already holds that card). */
export function placeCard(c: Collection, index: number, cardId: string): Collection {
  if (!inRange(c, index) || c.slots[index]?.cardId === cardId) return c;
  const slots = c.slots.slice();
  slots[index] = { cardId };
  return { ...c, slots };
}

/** The collection with another name (trimmed); unchanged when the name is empty or the same. */
export function renameCollection(c: Collection, name: string, now = Date.now()): Collection {
  const trimmed = name.trim();
  return trimmed && trimmed !== c.name ? { ...c, name: trimmed, updatedAt: now } : c;
}

export function clearSlot(c: Collection, index: number): Collection {
  if (!inRange(c, index) || !c.slots[index]) return c;
  const slots = c.slots.slice();
  slots[index] = null;
  return { ...c, slots };
}

/** Swaps the contents of two slots (moving a card to an empty slot is a swap with null). */
export function swapSlots(c: Collection, a: number, b: number): Collection {
  if (a === b || !inRange(c, a) || !inRange(c, b)) return c;
  if (c.slots[a]?.cardId === c.slots[b]?.cardId) return c; // two empty pockets, or the same card
  const slots = c.slots.slice();
  [slots[a], slots[b]] = [slots[b], slots[a]];
  return { ...c, slots };
}

export const filledCount = (c: Collection): number => c.slots.filter(Boolean).length;

/**
 * Sum of the known lowest prices of the cards in the binder, and how many cards had none.
 * Only English prints are sold on TCGplayer; the Japanese and Chinese ones have no price.
 */
export function totalValue(c: Collection, prices: Prices): { total: number; unpriced: number } {
  let total = 0;
  let unpriced = 0;
  for (const s of c.slots) {
    if (!s) continue;
    const p = prices[s.cardId];
    if (p === undefined) unpriced++;
    else total += p;
  }
  return { total, unpriced };
}

/**
 * The two pages of an open binder, as page indexes (page 1 = 0). The cover opens on page 1 alone on
 * the right; the last spread has the last page alone on the left. A page that does not exist is
 * `null`.
 */
export function spreadPages(spread: number, pages: number): [number | null, number | null] {
  const page = (p: number) => (p >= 0 && p < pages ? p : null);
  return [page(spread * 2 - 1), page(spread * 2)];
}

/** The cover, then two pages at a time, the last page being alone: `pages / 2 + 1`. */
export const spreadCount = (pages: number): number => Math.floor(pages / 2) + 1;

/** The spread that shows a page. */
export const spreadOfPage = (page: number): number => Math.ceil(page / 2);

/** "Page 3" for a page index. */
export const defaultPageName = (page: number): string => `Page ${page + 1}`;

export const MAX_PAGE_NAME = 40;

/** The name given to a page, or "Page 3" when it has none. */
export function pageTitle(c: Collection, page: number): string {
  const name = c.names?.[page];
  return typeof name === 'string' && name ? name : defaultPageName(page);
}

/** Names a page; an empty name gives it back its default label. */
export function setPageName(c: Collection, page: number, name: string): Collection {
  if (!Number.isInteger(page) || page < 0 || page >= c.pages) return c;
  const trimmed = name.trim().slice(0, MAX_PAGE_NAME);
  if ((c.names?.[page] ?? '') === trimmed) return c;
  const names = { ...c.names };
  if (trimmed) names[page] = trimmed;
  else delete names[page];
  const next: Collection = { ...c, names };
  if (!Object.keys(names).length) delete next.names;
  return next;
}

/** Cards on a page. */
export function pageFilled(c: Collection, page: number): number {
  const per = pocketsPerPage(c);
  let n = 0;
  for (let i = page * per; i < (page + 1) * per; i++) if (c.slots[i]) n++;
  return n;
}

/** The pages showing and the page count: "Pages 2–3 / 20", or "Page 1 / 20" on a cover. */
export function pageLabel(spread: number, pages: number): string {
  const shown = spreadPages(spread, pages).filter((p): p is number => p !== null);
  return `${shown.length > 1 ? `Pages ${shown[0] + 1}–${shown[1] + 1}` : `Page ${shown[0] + 1}`} / ${pages}`;
}

/** Number of cards that would be removed by changing the number of pages. */
export function cardsLostByResize(c: Collection, pages: number): number {
  return c.slots.slice(pages * pocketsPerPage(c)).filter(Boolean).length;
}

/** Adds empty pages at the end, or removes pages from the end (and their cards and names). */
export function resizePages(c: Collection, pages: number): Collection {
  if (!validPageCount(pages) || pages === c.pages) return c;
  const length = pages * pocketsPerPage(c);
  const slots = c.slots.slice(0, length);
  while (slots.length < length) slots.push(null);
  const resized = { ...c, pages, slots };
  // The names of the pages that no longer exist go with them.
  if (c.names) {
    const kept = Object.entries(c.names).filter(([page]) => Number(page) < pages);
    if (kept.length) resized.names = Object.fromEntries(kept);
    else delete resized.names;
  }
  return resized;
}

/**
 * Moves a page (with its cards and its name) to another position; the pages in between shift by
 * one. Pages are counted from 0.
 */
export function movePage(c: Collection, from: number, to: number): Collection {
  const ok = (p: number) => Number.isInteger(p) && p >= 0 && p < c.pages;
  if (!ok(from) || !ok(to) || from === to) return c;
  const per = pocketsPerPage(c);
  const order = Array.from({ length: c.pages }, (_, p) => p);
  order.splice(to, 0, ...order.splice(from, 1)); // order[newPosition] = old page
  const slots = order.flatMap((old) => c.slots.slice(old * per, (old + 1) * per));
  const moved: Collection = { ...c, slots };
  if (c.names) {
    const names: Record<string, string> = {};
    order.forEach((old, position) => {
      const name = c.names?.[old];
      if (name) names[position] = name;
    });
    moved.names = names;
  }
  return moved;
}

/**
 * Where a page ends up when it is dropped in the gap `position` (before page `position`, from 0;
 * `pages` is the gap after the last page): the gap right before or after the page changes nothing.
 */
export const insertionTarget = (from: number, position: number): number =>
  position > from ? position - 1 : position;

/** The first card of the binder, used as the cover of its tile. */
export function coverCardId(c: Collection): string | undefined {
  return c.slots.find((s) => s !== null)?.cardId;
}

/**
 * Until 0.1.2 a page was double-sided: `pages * 2 * cols * rows` slots, side after side. Every
 * side is a page now, so such a collection gets twice as many pages and keeps all its cards in
 * place (and the names of its sides). Anything else is returned unchanged.
 */
export function upgradeCollection(value: unknown): unknown {
  if (typeof value !== 'object' || value === null) return value;
  const v = value as Record<string, unknown>;
  const { cols, rows, pages, slots } = v;
  if (
    !Number.isInteger(cols) ||
    !Number.isInteger(rows) ||
    !Number.isInteger(pages) ||
    !Array.isArray(slots) ||
    slots.length !== 2 * (cols as number) * (rows as number) * (pages as number)
  )
    return value;
  return { ...v, pages: 2 * (pages as number) };
}

export function isCollection(value: unknown): value is Collection {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  const int = (x: unknown) => Number.isInteger(x) && (x as number) > 0;
  return (
    typeof v.id === 'string' &&
    typeof v.game === 'string' &&
    typeof v.name === 'string' &&
    int(v.cols) &&
    int(v.rows) &&
    validPageCount(v.pages as number) &&
    Array.isArray(v.slots) &&
    v.slots.length === (v.cols as number) * (v.rows as number) * (v.pages as number) &&
    v.slots.every((s) => s === null || (typeof s === 'object' && typeof s.cardId === 'string')) &&
    typeof v.createdAt === 'number' &&
    typeof v.updatedAt === 'number'
  );
}

export function money(n: number | undefined): string {
  return n === undefined ? 'N/A' : `$${n.toFixed(2)}`;
}

/** Rarity as shown on the card: `SR`, or `SR SP` for a special print. */
export const rarityLabel = (card: Card): string => [card.rarity, ...card.special].join(' ');

/** A set as shown to the user, without its dash: `OP-01` is `OP01` (as in the card numbers). */
export const setLabel = (set: string): string => set.replace('-', '');

/** Name, card number in its set, rarity and language, a gap, then the price. */
export function tooltipLines(card: Card, price: number | undefined): string[] {
  return [
    card.name,
    `${card.code} · ${rarityLabel(card)} · ${card.language}`,
    '',
    `TCGplayer: ${money(price)}`,
  ];
}
