/** True where the native menu is useful: text fields (copy, paste, spell check). */
const isTextField = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && target.closest('input, textarea, [contenteditable]') !== null;

/**
 * Hides the browser's own right-click menu (Reload, Back, Inspect…) in the desktop app, where it
 * makes no sense and Reload would throw away unsaved changes. Text fields keep theirs, and the
 * binder still handles the right-click itself (it removes a card).
 */
export function disableNativeContextMenu(): void {
  document.addEventListener('contextmenu', (e) => {
    if (!isTextField(e.target)) e.preventDefault();
  });
}
