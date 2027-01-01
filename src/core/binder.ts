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

export const MAX_PAGES = 500;

export const pocketsPerPage = (c: Pick<Collection, 'cols' | 'rows'>): number => c.cols * c.rows;

export interface NewCollectionInput extends PocketLayout {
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
export function placeCard(c: Collection, index: number, cardId: string): Collection {
  if (!inRange(c, index)) return c;
  const slots = c.slots.slice();
  slots[index] = { cardId };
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

/** Sum of the known lowest prices of the cards in the binder, and how many cards had none. */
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

/** The pages shown together: pages are displayed two by two, like an open binder. */
export function spreadPages(spread: number, pages: number): number[] {
  return [spread * 2, spread * 2 + 1].filter((p) => p < pages);
}

export const spreadCount = (pages: number): number => Math.ceil(pages / 2);

/** The first card of the binder, used as the cover of its tile. */
export function coverCardId(c: Collection): string | undefined {
  return c.slots.find(Boolean)?.cardId;
}

export function isCollection(value: unknown): value is Collection {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  const int = (x: unknown) => Number.isInteger(x) && (x as number) > 0;
  return (
    typeof v.id === 'string' &&
    typeof v.name === 'string' &&
    int(v.cols) &&
    int(v.rows) &&
    int(v.pages) &&
    Array.isArray(v.slots) &&
    v.slots.length === (v.cols as number) * (v.rows as number) * (v.pages as number) &&
    v.slots.every(
      (s) => s === null || (typeof s === 'object' && typeof (s as Slot).cardId === 'string'),
    ) &&
    typeof v.createdAt === 'number' &&
    typeof v.updatedAt === 'number'
  );
}

type Slot = { cardId: string };

export function money(n: number | undefined): string {
  return n === undefined ? 'N/A' : `$${n.toFixed(2)}`;
}

export function tooltipLines(card: Card, price: number | undefined): string[] {
  return [
    card.name,
    `${card.set} · ${card.rarity} · ${card.language}`,
    '',
    `TCGplayer: ${money(price)}`,
  ];
}
