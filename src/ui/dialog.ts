import { isDesktop } from '../storage/files';

/** Asks for confirmation with the native dialog on the desktop. */
export async function confirmAction(
  title: string,
  message: string,
  okLabel = 'Delete',
): Promise<boolean> {
  if (isDesktop()) {
    const { ask } = await import('@tauri-apps/plugin-dialog');
    return ask(message, { title, kind: 'warning', okLabel, cancelLabel: 'Cancel' });
  }
  return window.confirm(message);
}
