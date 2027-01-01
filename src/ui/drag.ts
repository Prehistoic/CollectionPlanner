/*
 * Changing the page while a drag is still ending can remove the dragged element (a card moved to
 * an empty pocket, or dropped on the search panel). The desktop webview (WebKitGTK) then never
 * receives `dragend` and keeps showing the drag cursor. So a drop only records what to do, and it
 * is done once the drag is over (`dragend`), or after a short delay if that event never comes.
 */
const FALLBACK_MS = 400;

let pending: (() => void) | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Runs `action` when the current drag has ended. */
export function afterDrag(action: () => void): void {
  pending = action;
  clearTimeout(timer);
  timer = setTimeout(flushDrag, FALLBACK_MS);
}

export function flushDrag(): void {
  clearTimeout(timer);
  const action = pending;
  pending = null;
  action?.();
}

if (typeof document !== 'undefined') document.addEventListener('dragend', flushDrag);
