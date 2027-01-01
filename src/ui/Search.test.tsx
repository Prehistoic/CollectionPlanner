// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCollection } from '../core/binder';
import { buildIndex } from '../core/search';
import type { Card } from '../core/types';
import { onepiece } from '../games/onepiece';
import { Search } from './Search';

afterEach(cleanup);

const card = (id: string, name: string): Card => ({
  id,
  code: id,
  name,
  set: 'OP-01',
  rarity: 'C',
  special: [],
  art: 'standard',
  language: 'EN',
  type: 'Character',
  colors: [],
  image: `/${id}.png`,
  sourceImage: null,
});

describe('Search', () => {
  it('opens the details of a clicked card and hides the tooltip', () => {
    const onOpen = vi.fn();
    const onHover = vi.fn();
    const collection = createCollection(
      { game: 'onepiece', name: 'T', cols: 3, rows: 3, pages: 1 },
      'id',
      1,
    );
    render(
      <Search
        game={onepiece}
        index={buildIndex([card('OP01-001', 'Zoro'), card('OP01-002', 'Nami')])}
        collection={collection}
        onChange={() => {}}
        onHover={onHover}
        onOpen={onOpen}
      />,
    );
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'nami' } });
    fireEvent.click(screen.getByAltText('Nami'));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'OP01-002' }));
    expect(onHover).toHaveBeenCalledWith(null, expect.anything());
  });
});
