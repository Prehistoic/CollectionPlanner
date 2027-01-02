import { describe, expect, it } from 'vitest';
import { edgeScroll } from './scroll';

describe('edgeScroll', () => {
  // a list from y = 100 to y = 500, with 48px edges
  it('does not scroll in the middle', () => {
    expect(edgeScroll(300, 100, 500)).toBe(0);
    expect(edgeScroll(148, 100, 500)).toBe(0);
  });
  it('scrolls up near the top and down near the bottom, faster at the edge', () => {
    expect(edgeScroll(130, 100, 500)).toBeLessThan(0);
    expect(edgeScroll(470, 100, 500)).toBeGreaterThan(0);
    expect(Math.abs(edgeScroll(100, 100, 500))).toBeGreaterThan(
      Math.abs(edgeScroll(140, 100, 500)),
    );
    expect(edgeScroll(100, 100, 500)).toBe(-22);
    expect(edgeScroll(500, 100, 500)).toBe(22);
  });
  it('keeps scrolling when the pointer is past the edge, at the top speed', () => {
    expect(edgeScroll(20, 100, 500)).toBe(-22);
    expect(edgeScroll(900, 100, 500)).toBe(22);
  });
  it('does not scroll a container too small to have edges', () => {
    expect(edgeScroll(110, 100, 150)).toBe(0);
  });
});
