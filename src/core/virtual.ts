/*
 * The search results are a grid of thousands of cards. Only the rows in (or near) view are put
 * in the page, so a long session does not pile up thousands of images and event handlers.
 * These numbers must match the `.results` and `.card` rules of index.css.
 */
export const CARD_MIN_WIDTH = 140;
export const GRID_GAP = 10;
/** A card is 139.68% as tall as it is wide. */
export const CARD_ASPECT = 1.3968;

/** Columns and row height (card plus gap) of the grid for a given inner width. */
export function gridGeometry(width: number): { cols: number; rowHeight: number } {
  const cols = Math.max(1, Math.floor((width + GRID_GAP) / (CARD_MIN_WIDTH + GRID_GAP)));
  const cardWidth = Math.max(0, (width - GRID_GAP * (cols - 1)) / cols);
  return { cols, rowHeight: cardWidth * CARD_ASPECT + GRID_GAP };
}

/** The rows to render, `[first, end)`, with a few more on each side to scroll smoothly. */
export function visibleRows(
  scrollTop: number,
  viewport: number,
  rowHeight: number,
  totalRows: number,
  overscan = 3,
): [number, number] {
  if (rowHeight <= 0) return [0, Math.min(totalRows, overscan * 2)];
  const first = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const end = Math.min(totalRows, Math.ceil((scrollTop + viewport) / rowHeight) + overscan);
  return [first, Math.max(first, end)];
}
