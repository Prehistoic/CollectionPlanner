import { useEffect } from 'react';
import { isDesktop } from '../storage/files';
import { checkForUpdate, type AvailableUpdate } from '../update/updater';
import { dialogs } from './dialog';

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Asks whether to install an update; a failure is shown and leaves the collections untouched. */
export async function offerUpdate(update: AvailableUpdate): Promise<void> {
  const ok = await dialogs.confirm({
    title: 'Update available',
    message: `CollectionPlanner ${update.version} is available. Your collections are kept and the app restarts afterwards.${update.notes ? `\n\n${update.notes}` : ''}`,
    confirmLabel: 'Install and restart',
  });
  if (!ok) return;
  try {
    await update.install();
  } catch (e) {
    await dialogs.alert({
      title: 'Update failed',
      message: `${errorText(e)}\n\nYour collections were not changed. You can try again later.`,
    });
  }
}

/** Manual check: returns a short status line, and offers the update if any. */
export async function checkNow(): Promise<string> {
  if (!isDesktop()) return 'Updates are only available in the desktop app.';
  try {
    const update = await checkForUpdate();
    if (!update) return 'You are up to date.';
    void offerUpdate(update);
    return `Version ${update.version} is available.`;
  } catch (e) {
    return `Could not check for updates: ${errorText(e)}`;
  }
}

/** Checks once at startup. Being offline is not worth interrupting for: it is only logged. */
export function useStartupUpdate(): void {
  useEffect(() => {
    if (!isDesktop()) return;
    void checkForUpdate()
      .then((update) => update && offerUpdate(update))
      .catch((e) => console.warn('Update check failed', e));
  }, []);
}
