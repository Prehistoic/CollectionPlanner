/**
 * How far to scroll a container, in pixels (negative = up), while something is dragged over it:
 * nothing in the middle, faster the closer the pointer is to the top or bottom edge. Browsers do
 * not scroll a container by themselves during a drag in every webview.
 */
export function edgeScroll(pointerY: number, top: number, bottom: number, zone = 48, max = 22) {
  if (bottom - top < zone * 2) return 0; // too small to tell the edges apart
  const speed = (depth: number) => Math.ceil(max * Math.min(1, Math.max(0, depth) / zone));
  if (pointerY < top + zone) return -speed(top + zone - pointerY);
  if (pointerY > bottom - zone) return speed(pointerY - (bottom - zone));
  return 0;
}
