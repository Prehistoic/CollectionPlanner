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

function setup(
  collection = empty,
  extra: {
    moving?: boolean;
    onPick?: (i: number) => void;
    onHover?: (e: unknown, card: Card) => void;
  } = {},
) {
  const onChange = vi.fn();
  render(
    <>
      <Binder
        collection={collection}
        byId={byId}
        onChange={onChange}
        onHover={() => {}}
        onOpen={() => {}}
        spread={0}
        onSpread={() => {}}
        {...extra}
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

describe('moving a card', () => {
  it('picks the clicked pocket instead of opening the card', () => {
    const onPick = vi.fn();
    const onChange = setup(placeCard(empty, 0, 'A'), { moving: true, onPick });
    const slots = document.querySelectorAll('.sheet:not(.dummy) .slot');
    fireEvent.click(slots[0].querySelector('.card')!); // a card: the click reaches its pocket
    fireEvent.click(slots[3]);
    expect(onPick.mock.calls).toEqual([[0], [3]]);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('quick successive drops', () => {
  it('all apply, because each change works on the latest collection', () => {
    const onChange = setup();
    dropFromSearch(0, 'A');
    dropFromSearch(1, 'B'); // dropped before the binder rendered the first card
    const applied = onChange.mock.calls.reduce(
      (c, [update]) => (update as (c: typeof empty) => typeof empty)(c),
      empty,
    );
    expect(applied.slots.slice(0, 2).map((s) => s?.cardId)).toEqual(['A', 'B']);
  });
});

describe('removing a card with a right-click', () => {
  it('hides its tooltip, since the card disappears and no mouseleave follows', () => {
    const onHover = vi.fn();
    const onChange = setup(placeCard(empty, 0, 'A'), { onHover });
    const slot = document.querySelector('.sheet:not(.dummy) .slot')!;
    fireEvent.contextMenu(slot.querySelector('.card')!);
    expect(onHover).toHaveBeenCalledWith(null, expect.objectContaining({ id: 'A' }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
