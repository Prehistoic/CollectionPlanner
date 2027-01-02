// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCollection, placeCard } from '../core/binder';
import { PageOverview } from './PageOverview';

afterEach(cleanup);

describe('PageOverview', () => {
  const c = placeCard(
    createCollection({ game: 'onepiece', name: 'T', cols: 2, rows: 2, pages: 3 }, 'id', 1),
    4,
    'A',
  );

  it('lists every side with its fill count and opens the spread of the chosen one', () => {
    const onGo = vi.fn();
    render(<PageOverview collection={c} onGo={onGo} onRename={() => {}} onClose={() => {}} />);
    expect(screen.getAllByText(/^Page \d · (front|back)$/)).toHaveLength(6);
    expect(screen.getByText('1/4')).toBeTruthy(); // the back of page 1
    fireEvent.click(screen.getByText('Page 2 · back')); // side 3 → spread 2
    expect(onGo).toHaveBeenCalledWith(2);
  });

  it('shows the names given to sides and renames a side from the pencil', () => {
    const onRename = vi.fn();
    const named = { ...c, names: { 0: 'Leaders' } };
    render(
      <PageOverview collection={named} onGo={() => {}} onRename={onRename} onClose={() => {}} />,
    );
    expect(screen.getByText('Leaders')).toBeTruthy();
    expect(screen.queryByText('Page 1 · front')).toBeNull();
    fireEvent.click(screen.getByLabelText('Name Page 1 · back'));
    const input = screen.getByLabelText('Name of Page 1 · back');
    fireEvent.change(input, { target: { value: 'Alt arts' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.blur(input);
    expect(onRename).toHaveBeenCalledWith(1, 'Alt arts');
  });

  describe('moving whole pages', () => {
    const renderWith = (onMovePage?: (from: number, to: number) => void) =>
      render(
        <PageOverview
          collection={c}
          onGo={() => {}}
          onRename={() => {}}
          onMovePage={onMovePage}
          onClose={() => {}}
        />,
      );

    it('moves a page earlier or later with its arrows, not past the ends', () => {
      const onMovePage = vi.fn();
      renderWith(onMovePage);
      expect(screen.getByLabelText('Move page 1 earlier')).toHaveProperty('disabled', true);
      expect(screen.getByLabelText('Move page 3 later')).toHaveProperty('disabled', true);
      fireEvent.click(screen.getByLabelText('Move page 2 later'));
      fireEvent.click(screen.getByLabelText('Move page 2 earlier'));
      expect(onMovePage.mock.calls).toEqual([
        [1, 2],
        [1, 0],
      ]);
    });

    it('moves a page dropped onto another one', () => {
      const onMovePage = vi.fn();
      const { container } = renderWith(onMovePage);
      const pages = container.querySelectorAll('.overview-page');
      const dataTransfer = {
        types: ['text/page'],
        getData: (t: string) => (t === 'text/page' ? '0' : ''),
      };
      fireEvent.drop(pages[2], { dataTransfer });
      expect(onMovePage).toHaveBeenCalledWith(0, 2);
    });

    it('offers no page controls when pages cannot be moved', () => {
      renderWith(undefined);
      expect(screen.queryByLabelText('Move page 1 later')).toBeNull();
    });
  });
});
