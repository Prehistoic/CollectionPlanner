import { isDesktop } from '../storage/files';

/** Opens a URL in the system browser (desktop shell) or a new tab (plain browser). */
export async function openExternal(url: string): Promise<void> {
  if (isDesktop()) {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    await openUrl(url);
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
