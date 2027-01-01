import { isDesktop } from '../storage/files';

/** Asks where to save a text file and writes it. Returns false when the user cancels. */
export async function saveTextFile(defaultName: string, text: string): Promise<boolean> {
  if (isDesktop()) {
    const { save } = await import('@tauri-apps/plugin-dialog');
    const path = await save({
      defaultPath: defaultName,
      filters: [{ name: 'CSV', extensions: ['csv'] }],
    });
    if (!path) return false;
    const { writeTextFile } = await import('@tauri-apps/plugin-fs');
    await writeTextFile(path, text);
    return true;
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = defaultName;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

/** A file name safe on every system. */
export const safeFileName = (name: string): string =>
  name.replace(/[^\p{L}\p{N}._ -]+/gu, '_').trim() || 'collection';
