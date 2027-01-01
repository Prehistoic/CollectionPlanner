import type { Card } from './types';

const VARIANT = /^(.*?)(?:_([a-z])(\d+))?$/i;

/** Base print first, then alternate arts (p1, p2…), then reprints (r1…), then by id. */
export function compareCards(a: Card, b: Card): number {
  if (a.code !== b.code) return a.code < b.code ? -1 : 1;
  const va = VARIANT.exec(a.id);
  const vb = VARIANT.exec(b.id);
  const rank = (m: RegExpExecArray | null) => (m?.[2] ? 1 + m[2].toLowerCase().charCodeAt(0) : 0);
  const num = (m: RegExpExecArray | null) => Number(m?.[3] ?? 0);
  return rank(va) - rank(vb) || num(va) - num(vb) || a.id.localeCompare(b.id);
}

export interface SearchIndex {
  cards: Card[];
  haystacks: string[];
  /** Distinct set codes, in natural order (OP-01 before OP-10). */
  sets: string[];
}

export interface Filters {
  query: string;
  /** Language version to show; empty = every print in its own language. */
  language: string;
  /** Empty string = any set / type / rarity. */
  set: string;
  type: string;
  /** A base rarity (`SR`) or a special one (`SP`). */
  rarity: string;
  /** A card matches when it has at least one of these colours. */
  colors: string[];
}

export const NO_FILTERS: Filters = {
  query: '',
  language: '',
  set: '',
  type: '',
  rarity: '',
  colors: [],
};

/** A print shown in a language (its own, or another version of the same artwork). */
export interface Hit {
  card: Card;
  lang: string;
}

/** True when the user has asked for something: a query or at least one filter. */
export const isActive = (f: Filters): boolean =>
  f.query.trim() !== '' ||
  f.language !== '' ||
  f.set !== '' ||
  f.type !== '' ||
  f.rarity !== '' ||
  f.colors.length > 0;

const naturalCompare = new Intl.Collator('en', { numeric: true }).compare;

export function buildIndex(cards: Card[]): SearchIndex {
  const sorted = cards.slice().sort(compareCards);
  return {
    cards: sorted,
    haystacks: sorted.map((c) =>
      `${c.name} ${c.id} ${c.set} ${c.set.replace('-', '')} ${c.rarity} ${c.type}`.toLowerCase(),
    ),
    sets: [...new Set(sorted.map((c) => c.set).filter(Boolean))].sort(naturalCompare),
  };
}

/** Cards matching the query words and every filter. Nothing is returned until something is asked. */
export function searchCards(
  index: SearchIndex,
  filters: Filters,
  versions: (card: Card) => string[],
): Hit[] {
  if (!isActive(filters)) return [];
  const terms = filters.query.toLowerCase().split(/\s+/).filter(Boolean);
  const out: Hit[] = [];
  for (let i = 0; i < index.cards.length; i++) {
    const card = index.cards[i];
    if (filters.language && !versions(card).includes(filters.language)) continue;
    if (filters.set && card.set !== filters.set) continue;
    if (filters.type && card.type !== filters.type) continue;
    if (filters.rarity && card.rarity !== filters.rarity && !card.special.includes(filters.rarity))
      continue;
    if (filters.colors.length && !card.colors.some((c) => filters.colors.includes(c))) continue;
    const hay = index.haystacks[i];
    if (terms.every((t) => hay.includes(t)))
      out.push({ card, lang: filters.language || card.language });
  }
  return out;
}
