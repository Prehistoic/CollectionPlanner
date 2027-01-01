import { onepiece } from './onepiece';
import type { Game } from './types';

export const GAMES: Game[] = [onepiece];

export const getGame = (id: string): Game | undefined => GAMES.find((g) => g.id === id);
