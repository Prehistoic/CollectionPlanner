import { describe, expect, it } from 'vitest';
import { imageUrl, toCard, toPrices } from './sources';

const raw = {
  id: 'OP01-077_p9',
  code: 'OP01-077',
  name: 'Perona',
  type: 'Character',
  set: 'OP-01',
  rarity: 'UC',
  language: 'CN',
  image: '/images/cards/cn/OP01-077_p9.webp',
  sourceImageUrl: 'https://x/y.png',
};

describe('toCard', () => {
  it('keeps the needed fields', () => {
    const c = toCard(raw);
    expect(c).toMatchObject({ id: 'OP01-077_p9', language: 'CN', sourceImage: 'https://x/y.png' });
    expect(imageUrl(c!)).toBe('https://optcgrecords.com/images/cards/cn/OP01-077_p9.webp');
  });
  it('drops DON!!, trophies and malformed records', () => {
    expect(toCard({ ...raw, type: 'DON' })).toBeUndefined();
    expect(toCard({ ...raw, type: 'Trophy' })).toBeUndefined();
    expect(toCard({ ...raw, id: undefined })).toBeUndefined();
    expect(toCard(null)).toBeUndefined();
  });
});

describe('toPrices', () => {
  it('maps print ids to the lowest listing and skips missing prices', () => {
    const prices = toPrices([
      [
        { card_image_id: 'A', inventory_price: 0.39 },
        { card_image_id: 'B', inventory_price: null },
      ],
      'oops',
      [{ card_image_id: 'C', inventory_price: 2 }],
    ]);
    expect(prices).toEqual({ A: 0.39, C: 2 });
  });
});
