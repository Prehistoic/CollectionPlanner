/**
 * The window starts hidden (and maximized, see tauri.conf.json) so that the user never sees an
 * empty white window that then grows: it is shown once the first frame of the app is painted.
 */
export async function showWindow(): Promise<void> {
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    await getCurrentWindow().show();
  } catch (e) {
    console.warn('Could not show the window', e);
  }
}
