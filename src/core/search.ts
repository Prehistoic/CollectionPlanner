import type { ArtKind, Card } from './types';

const VARIANT = /^(.*?)(?:_([a-z])(\d+))?$/i;

/** Base print first, then alternate arts (p1, p2…), then reprints (r1…), then by id. */
export function compareCards(a: Card, b: Card): number {
  return compareKeys(sortKey(a), sortKey(b));
}

interface SortKey {
  card: Card;
  rank: number;
  num: number;
}

function sortKey(card: Card): SortKey {
  const m = VARIANT.exec(card.id);
  return {
    card,
    rank: m?.[2] ? 1 + m[2].toLowerCase().charCodeAt(0) : 0,
    num: Number(m?.[3] ?? 0),
  };
}

function compareKeys(a: SortKey, b: SortKey): number {
  if (a.card.code !== b.card.code) return a.card.code < b.card.code ? -1 : 1;
  return a.rank - b.rank || a.num - b.num || a.card.id.localeCompare(b.card.id);
}

export interface SearchIndex {
  cards: Card[];
  haystacks: string[];
  /** Distinct set codes, in natural order (OP-01 before OP-10). */
  sets: string[];
}

export interface Filters {
  query: string;
  /** Empty string = any set / type / rarity. */
  set: string;
  type: string;
  /** A base rarity (`SR`) or a special one (`SP`). */
  rarity: string;
  /** Empty = any art. */
  art: ArtKind | '';
  /** A card matches when it has at least one of these colours. */
  colors: string[];
}

export const NO_FILTERS: Filters = {
  query: '',
  set: '',
  type: '',
  rarity: '',
  art: '',
  colors: [],
};

/** True when the user has asked for something: a query or at least one filter. */
export const isActive = (f: Filters): boolean =>
  f.query.trim() !== '' ||
  f.set !== '' ||
  f.type !== '' ||
  f.rarity !== '' ||
  f.art !== '' ||
  f.colors.length > 0;

const naturalCompare = new Intl.Collator('en', { numeric: true }).compare;

export function buildIndex(cards: Card[]): SearchIndex {
  // The sort key is computed once per card, not at every comparison.
  const sorted = cards
    .map(sortKey)
    .sort(compareKeys)
    .map((k) => k.card);
  return {
    cards: sorted,
    haystacks: sorted.map((c) =>
      `${c.name} ${c.id} ${c.set} ${c.set.replace('-', '')} ${c.rarity} ${c.type}`.toLowerCase(),
    ),
    sets: [...new Set(sorted.map((c) => c.set).filter(Boolean))].sort(naturalCompare),
  };
}

/** Cards matching the query words and every filter. Nothing is returned until something is asked. */
export function searchCards(index: SearchIndex, filters: Filters): Card[] {
  if (!isActive(filters)) return [];
  const terms = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
  const out: Card[] = [];
  for (let i = 0; i < index.cards.length; i++) {
    const card = index.cards[i];
    if (filters.set && card.set !== filters.set) continue;
    if (filters.type && card.type !== filters.type) continue;
    if (filters.rarity && card.rarity !== filters.rarity && !card.special.includes(filters.rarity))
      continue;
    if (filters.art && card.art !== filters.art) continue;
    if (filters.colors.length && !card.colors.some((c) => filters.colors.includes(c))) continue;
    const hay = index.haystacks[i];
    if (terms.every((t) => hay.includes(t))) out.push(card);
  }
  return out;
}
