import { expect, it } from 'vitest';
import { MAX_ZOOM, MIN_ZOOM, nextZoom } from './zoom';

it('zooms in on scroll up and out on scroll down, within bounds', () => {
  expect(nextZoom(1, -100)).toBeGreaterThan(1);
  expect(nextZoom(1, 100)).toBeLessThan(1);
  expect(nextZoom(MAX_ZOOM, -1000)).toBe(MAX_ZOOM);
  expect(nextZoom(MIN_ZOOM, 1000)).toBe(MIN_ZOOM);
});
