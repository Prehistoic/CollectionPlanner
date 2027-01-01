import { isDesktop } from '../storage/files';

export interface AvailableUpdate {
  version: string;
  notes?: string;
  /** Downloads and installs the update (verified against the public key), then restarts. */
  install(): Promise<void>;
}

/** Asks the update server (the signed manifest of the latest release) for a newer version. */
export async function checkForUpdate(): Promise<AvailableUpdate | undefined> {
  if (!isDesktop()) return undefined;
  const { check } = await import('@tauri-apps/plugin-updater');
  const update = await check();
  if (!update) return undefined;
  return {
    version: update.version,
    notes: update.body,
    install: async () => {
      await update.downloadAndInstall();
      await (await import('@tauri-apps/plugin-process')).relaunch();
    },
  };
}
