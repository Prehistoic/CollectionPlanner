// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCollection, placeCard } from '../core/binder';
import type { Collection } from '../core/types';
import { PageOverview } from './PageOverview';

afterEach(cleanup);

const c = placeCard(
  createCollection({ game: 'onepiece', name: 'T', cols: 2, rows: 2, pages: 4 }, 'id', 1),
  4,
  'A',
);

const renderWith = (
  collection: Collection,
  props: Partial<Parameters<typeof PageOverview>[0]> = {},
) =>
  render(
    <PageOverview
      collection={collection}
      onGo={() => {}}
      onRename={() => {}}
      onClose={() => {}}
      {...props}
    />,
  );

describe('PageOverview', () => {
  it('lists every page with its fill count and opens the spread of the chosen one', () => {
    const onGo = vi.fn();
    renderWith(c, { onGo });
    expect(screen.getAllByText(/^Page \d$/)).toHaveLength(4);
    expect(screen.getByText('1/4')).toBeTruthy(); // page 2
    fireEvent.click(screen.getByText('Page 4')); // page index 3 → spread 2
    expect(onGo).toHaveBeenCalledWith(2);
  });

  it('shows the names given to pages and renames a page from the pencil', () => {
    const onRename = vi.fn();
    renderWith({ ...c, names: { 0: 'Leaders' } }, { onRename });
    expect(screen.getByText('Leaders')).toBeTruthy();
    expect(screen.queryByText('Page 1')).toBeNull();
    fireEvent.click(screen.getByLabelText('Name Page 2'));
    const input = screen.getByLabelText('Name of Page 2');
    fireEvent.change(input, { target: { value: 'Alt arts' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.blur(input);
    expect(onRename).toHaveBeenCalledWith(1, 'Alt arts');
  });

  describe('moving pages', () => {
    it('moves a page earlier or later with its arrows, not past the ends', () => {
      const onMovePage = vi.fn();
      renderWith(c, { onMovePage });
      expect(screen.getByLabelText('Move page 1 earlier')).toHaveProperty('disabled', true);
      expect(screen.getByLabelText('Move page 4 later')).toHaveProperty('disabled', true);
      fireEvent.click(screen.getByLabelText('Move page 2 later'));
      fireEvent.click(screen.getByLabelText('Move page 2 earlier'));
      expect(onMovePage.mock.calls).toEqual([
        [1, 2],
        [1, 0],
      ]);
    });

    it('moves a page dropped onto another one', () => {
      const onMovePage = vi.fn();
      const { container } = renderWith(c, { onMovePage });
      const dataTransfer = {
        types: ['text/page'],
        getData: (t: string) => (t === 'text/page' ? '0' : ''),
      };
      fireEvent.drop(container.querySelectorAll('.overview-page')[2], { dataTransfer });
      expect(onMovePage).toHaveBeenCalledWith(0, 2);
    });

    it('offers no page controls when pages cannot be moved', () => {
      renderWith(c);
      expect(screen.queryByLabelText('Move page 1 later')).toBeNull();
    });
  });
});
