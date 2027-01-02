import { describe, expect, it } from 'vitest';
import { CARD_ASPECT, gridGeometry, visibleRows } from './virtual';

describe('gridGeometry', () => {
  it('fits as many 140px columns as possible, at least one', () => {
    expect(gridGeometry(0).cols).toBe(1);
    expect(gridGeometry(139).cols).toBe(1);
    expect(gridGeometry(290).cols).toBe(2); // 2 × 140 + 10
    expect(gridGeometry(1000).cols).toBe(6);
  });
  it('sizes the rows from the stretched card width', () => {
    const { cols, rowHeight } = gridGeometry(290);
    expect(cols).toBe(2);
    expect(rowHeight).toBeCloseTo(140 * CARD_ASPECT + 10);
  });
});

describe('visibleRows', () => {
  it('shows the rows in view plus an overscan, within the list', () => {
    expect(visibleRows(0, 500, 100, 1000)).toEqual([0, 8]);
    expect(visibleRows(5000, 500, 100, 1000)).toEqual([47, 58]);
    expect(visibleRows(99000, 500, 100, 1000)).toEqual([987, 998]);
  });
  it('handles an empty list and an unmeasured grid', () => {
    expect(visibleRows(0, 500, 100, 0)).toEqual([0, 0]);
    expect(visibleRows(0, 0, 0, 1000)).toEqual([0, 6]);
  });
});
