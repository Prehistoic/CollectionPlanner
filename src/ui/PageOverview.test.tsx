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
    render(<PageOverview collection={c} onGo={onGo} onClose={() => {}} />);
    expect(screen.getAllByText(/^Page \d · (front|back)$/)).toHaveLength(6);
    expect(screen.getByText('1/4')).toBeTruthy(); // the back of page 1
    fireEvent.click(screen.getByText('Page 2 · back')); // side 3 → spread 2
    expect(onGo).toHaveBeenCalledWith(2);
  });
});
