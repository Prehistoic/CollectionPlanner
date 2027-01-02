import { describe, expect, it } from 'vitest';
import { createCollection, placeCard } from './binder';
import { collectionToCsv, csvField } from './csv';
import type { Card } from './types';

const card = (id: string, name: string): Card => ({
  id,
  code: id.split('_')[0],
  name,
  set: 'OP-01',
  rarity: 'SR',
  special: [],
  art: 'standard',
  language: 'EN',
  type: 'Character',
  colors: ['Red'],
  image: '/x',
  sourceImage: null,
});

describe('csvField', () => {
  it('quotes commas, quotes and line breaks', () => {
    expect(csvField('a,b')).toBe('"a,b"');
    expect(csvField('say "hi"')).toBe('"say ""hi"""');
    expect(csvField('plain')).toBe('plain');
  });
  it('neutralises spreadsheet formulas', () => {
    expect(csvField('=1+1')).toBe("'=1+1");
    expect(csvField('@SUM(A1)')).toBe("'@SUM(A1)");
  });
});

describe('collectionToCsv', () => {
  it('lists the filled slots with their page, row and column', () => {
    let c = createCollection({ game: 'g', name: 'n', cols: 3, rows: 3, pages: 2 }, 'id');
    c = placeCard(placeCard(c, 0, 'OP01-001'), 13, 'OP01-002_p1');
    const byId = new Map([
      ['OP01-001', card('OP01-001', 'Zoro, Pirate')],
      ['OP01-002_p1', card('OP01-002_p1', 'Nami')],
    ]);
    const lines = collectionToCsv(c, byId, { 'OP01-001': 1.5 }).trim().split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe('1,1,1,OP01-001,OP01-001,"Zoro, Pirate",OP-01,SR,EN,Character,1.50');
    // slot 13 is the 5th pocket of page 2: row 2, column 2
    expect(lines[2]).toBe('2,2,2,OP01-002,OP01-002_p1,Nami,OP-01,SR,EN,Character,');
  });
});
