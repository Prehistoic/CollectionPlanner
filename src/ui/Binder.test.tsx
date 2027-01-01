// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCollection, placeCard } from '../core/binder';
import type { Card } from '../core/types';
import { Binder } from './Binder';
import { DialogHost } from './dialog';
import { flushDrag } from './drag';

afterEach(cleanup);

const card = (id: string): Card => ({
  id,
  code: id,
  name: `Card ${id}`,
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

const byId = new Map([card('A'), card('B')].map((c) => [c.id, c]));
const empty = createCollection(
  { game: 'onepiece', name: 'T', cols: 3, rows: 3, pages: 2 },
  'id',
  1,
);

function dropFromSearch(slot: number, cardId: string) {
  const slots = document.querySelectorAll('.sheet:not(.dummy) .slot');
  const dataTransfer = { getData: (t: string) => (t === 'text/card' ? cardId : '') };
  fireEvent.drop(slots[slot], { dataTransfer });
  act(() => flushDrag());
}

function setup(collection = empty) {
  const onChange = vi.fn();
  render(
    <>
      <Binder
        collection={collection}
        byId={byId}
        onChange={onChange}
        onHover={() => {}}
        onOpen={() => {}}
      />
      <DialogHost />
    </>,
  );
  return onChange;
}

describe('dropping a card from the search', () => {
  it('fills an empty pocket without asking', () => {
    const onChange = setup();
    dropFromSearch(0, 'A');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Replace card')).toBeNull();
  });

  it('asks before replacing a card, and replaces it only when confirmed', async () => {
    const onChange = setup(placeCard(empty, 0, 'A'));
    dropFromSearch(0, 'B');
    expect(await screen.findByText('Replace card')).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Replace'));
    await vi.waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
  });

  it('keeps the card when the replacement is cancelled', async () => {
    const onChange = setup(placeCard(empty, 0, 'A'));
    dropFromSearch(0, 'B');
    fireEvent.click(await screen.findByText('Cancel'));
    await Promise.resolve();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('does not ask when the same card is dropped on itself', () => {
    setup(placeCard(empty, 0, 'A'));
    dropFromSearch(0, 'A');
    expect(screen.queryByText('Replace card')).toBeNull();
  });
});
