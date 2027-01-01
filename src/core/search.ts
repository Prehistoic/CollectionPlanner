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
}

export function buildIndex(cards: Card[]): SearchIndex {
  const sorted = cards.slice().sort(compareCards);
  return {
    cards: sorted,
    haystacks: sorted.map((c) =>
      `${c.name} ${c.id} ${c.set} ${c.set.replace('-', '')} ${c.rarity} ${c.language} ${c.type}`.toLowerCase(),
    ),
  };
}

/**
 * Cards matching every word of the query. An empty query matches nothing: the list is only
 * shown once the user types something.
 */
export function searchCards(index: SearchIndex, query: string, languages: string[] = []): Card[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const out: Card[] = [];
  for (let i = 0; i < index.cards.length; i++) {
    const card = index.cards[i];
    if (languages.length && !languages.includes(card.language)) continue;
    const hay = index.haystacks[i];
    if (terms.every((t) => hay.includes(t))) out.push(card);
  }
  return out;
}
