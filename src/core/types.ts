export type Language = 'EN' | 'JP' | 'CN' | 'FR';

/** One print of a card: a card number, an artwork and a language. */
export interface Card {
  /** Unique id of the print, e.g. `OP01-077_p1`. */
  id: string;
  /** Card number, e.g. `OP01-077`. */
  code: string;
  name: string;
  /** Set code, e.g. `OP-01`. */
  set: string;
  rarity: string;
  /** Special rarities of the print, e.g. `['SP']` or `['MANGA']`. */
  special: string[];
  /** Language printed on this print (the others are versions of the same artwork). */
  language: string;
  type: string;
  /** Card colours, e.g. `['Red', 'Green']`. */
  colors: string[];
  /** Address of the picture. */
  image: string;
  /** Picture on the official site, used when `image` cannot be loaded. */
  sourceImage: string | null;
}

/** Lowest TCGplayer listing in USD, by print id. */
export type Prices = Record<string, number>;

export interface Slot {
  cardId: string;
  /** Language version of the card; the print's own language when absent. */
  lang?: string;
}

export interface Collection {
  id: string;
  /** Id of the game the collection belongs to. */
  game: string;
  name: string;
  cols: number;
  rows: number;
  pages: number;
  /** Flat list of `pages * cols * rows` slots, page after page, row after row. */
  slots: (Slot | null)[];
  createdAt: number;
  updatedAt: number;
}
