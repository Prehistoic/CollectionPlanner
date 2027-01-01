export const MIN_ZOOM = 0.4;
export const MAX_ZOOM = 3;

/** New zoom level after a wheel event: scrolling up (negative delta) zooms in. */
export function nextZoom(zoom: number, deltaY: number): number {
  const next = zoom * Math.exp(-deltaY * 0.0015);
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(next * 100) / 100));
}
