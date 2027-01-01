import type { Card, Prices } from '../core/types';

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
  languages: string[];
  /** Card types offered in the filter. */
  types: string[];
  colors: GameColor[];
  fetchCards(onProgress?: (done: number, total: number) => void): Promise<Card[]>;
  fetchPrices(): Promise<Prices>;
}
