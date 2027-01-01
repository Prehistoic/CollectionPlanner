import { SIDES, pocketsPerSide, rarityLabel } from './binder';
import type { Card, Collection, Prices } from './types';

const HEADER = [
  'Page',
  'Side',
  'Row',
  'Column',
  'Number',
  'Print id',
  'Name',
  'Set',
  'Rarity',
  'Language',
  'Type',
  'Lowest price TCGplayer (USD)',
];

/** Quotes a field; a text starting with = + - @ is prefixed so a spreadsheet won't run it as a formula. */
export function csvField(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** One line per card in the binder, in binder order, with its position (page, side, row, column). */
export function collectionToCsv(c: Collection, byId: Map<string, Card>, prices: Prices): string {
  const per = pocketsPerSide(c);
  const lines = [HEADER.join(',')];
  c.slots.forEach((slot, index) => {
    if (!slot) return;
    const card = byId.get(slot.cardId);
    const side = Math.floor(index / per);
    const inSide = index % per;
    const price = prices[slot.cardId];
    const fields = [
      String(Math.floor(side / SIDES) + 1),
      side % SIDES === 0 ? 'Front' : 'Back',
      String(Math.floor(inSide / c.cols) + 1),
      String((inSide % c.cols) + 1),
      ...(card
        ? [card.code, card.id, card.name, card.set, rarityLabel(card), card.language, card.type]
        : ['', slot.cardId, '(unknown card)', '', '', '', '']),
    ].map(csvField);
    fields.push(price === undefined ? '' : price.toFixed(2));
    lines.push(fields.join(','));
  });
  return lines.join('\r\n') + '\r\n';
}
