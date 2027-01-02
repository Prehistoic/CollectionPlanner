/** `standard`: the base art; `alternate`: an alternate art (parallel); `reprint`: a reprint in another product. */
export type ArtKind = 'standard' | 'alternate' | 'reprint';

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
  art: ArtKind;
  /** Language printed on the card (`EN`, `JP`, `CN`, `FR`). */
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
}

export interface Collection {
  id: string;
  /** Id of the game the collection belongs to. */
  game: string;
  name: string;
  cols: number;
  rows: number;
  /** Number of pages, each with `cols * rows` pockets. Even: the binder shows two pages at a time. */
  pages: number;
  /**
   * `pages * cols * rows` slots, page after page, each page row after row.
   */
  slots: (Slot | null)[];
  /** Names given to pages, by page index (page 1 = 0). */
  names?: Record<string, string>;
  createdAt: number;
  updatedAt: number;
}
