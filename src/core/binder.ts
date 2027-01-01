import type { Card, Collection, Prices, Slot } from './types';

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

export const MAX_PAGES = 500;

export const pocketsPerPage = (c: Pick<Collection, 'cols' | 'rows'>): number => c.cols * c.rows;

export interface NewCollectionInput extends PocketLayout {
  game: string;
  name: string;
  pages: number;
}

/** Returns the problem with a new collection's settings, or undefined when they are valid. */
export function validateNewCollection(input: NewCollectionInput): string | undefined {
  if (!input.name.trim()) return 'Give the collection a name.';
  if (!Number.isInteger(input.pages) || input.pages < 1 || input.pages > MAX_PAGES)
    return `The number of pages must be between 1 and ${MAX_PAGES}.`;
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

/** Puts a card in a slot, replacing what was there. */
export function placeCard(c: Collection, index: number, cardId: string, lang?: string): Collection {
  if (!inRange(c, index)) return c;
  const slots = c.slots.slice();
  slots[index] = lang ? { cardId, lang } : { cardId };
  return { ...c, slots };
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
  const slots = c.slots.slice();
  [slots[a], slots[b]] = [slots[b], slots[a]];
  return { ...c, slots };
}

export const filledCount = (c: Collection): number => c.slots.filter(Boolean).length;

/** Language a slot shows: the chosen version, or the print's own language. */
export const slotLang = (slot: Slot, card: Card): string => slot.lang ?? card.language;

/**
 * Lowest TCGplayer price of a card in a language. Prices exist for the English prints only:
 * TCGplayer does not sell the Japanese or Chinese versions.
 */
export function priceFor(card: Card, lang: string, prices: Prices): number | undefined {
  return lang === card.language ? prices[card.id] : undefined;
}

/** Sum of the known lowest prices of the cards in the binder, and how many cards had none. */
export function totalValue(
  c: Collection,
  byId: Map<string, Card>,
  prices: Prices,
): { total: number; unpriced: number } {
  let total = 0;
  let unpriced = 0;
  for (const s of c.slots) {
    if (!s) continue;
    const card = byId.get(s.cardId);
    const p = card && priceFor(card, slotLang(s, card), prices);
    if (p === undefined) unpriced++;
    else total += p;
  }
  return { total, unpriced };
}

/**
 * The two sides of an open binder. The first page sits alone on the right (the left side is the
 * inside of the cover) and, when the page count is even, the last page sits alone on the left.
 * A side with no page is `null`.
 */
export function spreadPages(spread: number, pages: number): [number | null, number | null] {
  const side = (p: number) => (p >= 0 && p < pages ? p : null);
  return [side(spread * 2 - 1), side(spread * 2)];
}

/** Where the open binder is: "Pages 2–3 of 20", "Page 1 of 20". */
export function pageLabel(spread: number, pages: number): string {
  const shown = spreadPages(spread, pages).filter((p): p is number => p !== null);
  const range = shown.length > 1 ? `Pages ${shown[0] + 1}–${shown[1] + 1}` : `Page ${shown[0] + 1}`;
  return `${range} of ${pages}`;
}

export const spreadCount = (pages: number): number => Math.floor(pages / 2) + 1;

/** Number of cards that would be removed by changing the number of pages. */
export function cardsLostByResize(c: Collection, pages: number): number {
  return c.slots.slice(pages * pocketsPerPage(c)).filter(Boolean).length;
}

/** Adds empty pages at the end, or removes pages from the end (and the cards on them). */
export function resizePages(c: Collection, pages: number): Collection {
  if (!Number.isInteger(pages) || pages < 1 || pages > MAX_PAGES || pages === c.pages) return c;
  const length = pages * pocketsPerPage(c);
  const slots = c.slots.slice(0, length);
  while (slots.length < length) slots.push(null);
  return { ...c, pages, slots };
}

/** The first card of the binder, used as the cover of its tile. */
export function coverSlot(c: Collection): Slot | undefined {
  return c.slots.find((s): s is Slot => s !== null);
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
    int(v.pages) &&
    Array.isArray(v.slots) &&
    v.slots.length === (v.cols as number) * (v.rows as number) * (v.pages as number) &&
    v.slots.every(
      (s) =>
        s === null ||
        (typeof s === 'object' &&
          typeof s.cardId === 'string' &&
          (s.lang === undefined || typeof s.lang === 'string')),
    ) &&
    typeof v.createdAt === 'number' &&
    typeof v.updatedAt === 'number'
  );
}

export function money(n: number | undefined): string {
  return n === undefined ? 'N/A' : `$${n.toFixed(2)}`;
}

/** Rarity as shown on the card: `SR`, or `SR SP` for a special print. */
export const rarityLabel = (card: Card): string => [card.rarity, ...card.special].join(' ');

export function tooltipLines(card: Card, lang: string, price: number | undefined): string[] {
  return [
    card.name,
    `${card.set} · ${rarityLabel(card)} · ${lang}`,
    '',
    `TCGplayer: ${money(price)}`,
  ];
}
