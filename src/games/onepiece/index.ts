import type { Game } from '../types';
import { fetchCards, fetchPrices } from './sources';

export const onepiece: Game = {
  id: 'onepiece',
  name: 'One Piece Card Game',
  tile: '/games/onepiece.svg',
  languages: ['EN', 'JP', 'CN', 'FR'],
  types: ['Leader', 'Character', 'Event', 'Stage'],
  rarities: ['L', 'C', 'UC', 'R', 'SR', 'SEC', 'P', 'SP', 'MANGA', 'TR'],
  colors: [
    { name: 'Red', hex: '#e5484d' },
    { name: 'Green', hex: '#30a46c' },
    { name: 'Blue', hex: '#3e8ef7' },
    { name: 'Purple', hex: '#9b59d0' },
    { name: 'Black', hex: '#2b2b33' },
    { name: 'Yellow', hex: '#f5c451' },
  ],
  versions: (card) => (card.language === 'EN' ? ['EN', 'JP', 'CN'] : [card.language]),
  imageFor: (card, lang) =>
    lang === card.language
      ? card.image
      : card.image.replace(
          `/images/cards/${card.language.toLowerCase()}/`,
          `/images/cards/${lang.toLowerCase()}/`,
        ),
  fetchCards,
  fetchPrices,
};
