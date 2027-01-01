import { pocketsPerPage, priceFor, rarityLabel, slotLang } from './binder';
import type { Card, Collection, Prices } from './types';

const HEADER = [
  'Page',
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

/** One line per card in the binder, in binder order, with its position (page, row, column). */
export function collectionToCsv(c: Collection, byId: Map<string, Card>, prices: Prices): string {
  const per = pocketsPerPage(c);
  const lines = [HEADER.join(',')];
  c.slots.forEach((slot, index) => {
    if (!slot) return;
    const card = byId.get(slot.cardId);
    const inPage = index % per;
    const lang = card ? slotLang(slot, card) : (slot.lang ?? '');
    const price = card ? priceFor(card, lang, prices) : undefined;
    const fields = [
      String(Math.floor(index / per) + 1),
      String(Math.floor(inPage / c.cols) + 1),
      String((inPage % c.cols) + 1),
      ...(card
        ? [card.code, card.id, card.name, card.set, rarityLabel(card), lang, card.type]
        : ['', slot.cardId, '(unknown card)', '', '', '', '']),
    ].map(csvField);
    fields.push(price === undefined ? '' : price.toFixed(2));
    lines.push(fields.join(','));
  });
  return lines.join('\r\n') + '\r\n';
}
