import type { Card, Prices } from '../core/types';

/** Progress of the card download; `waiting` is the seconds left while the source rate limits us. */
export interface DownloadProgress {
  done: number;
  total: number;
  waiting?: number;
}

export interface GameColor {
  name: string;
  /** Colour of the round filter button. */
  hex: string;
}

/** Everything the app needs to know about a card game. Add a module per game and register it. */
export interface Game {
  id: string;
  name: string;
  /** Picture of the tile on the game selection screen. */
  tile: string;
  /** Card types offered in the filter. */
  types: string[];
  rarities: string[];
  colors: GameColor[];
  fetchCards(onProgress?: (progress: DownloadProgress) => void): Promise<Card[]>;
  fetchPrices(): Promise<Prices>;
}
