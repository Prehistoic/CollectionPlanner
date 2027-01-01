/** Minimal text-file storage: the app data folder on the desktop, localStorage in a browser. */
export interface FileStore {
  read(path: string): Promise<string | null>;
  write(path: string, text: string): Promise<void>;
  remove(path: string): Promise<void>;
  /** File names (not paths) directly inside `dir`. */
  list(dir: string): Promise<string[]>;
}

export const isDesktop = (): boolean =>
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/** Only plain relative paths such as `collections/<id>.json` are accepted. */
export function assertSafePath(path: string): void {
  if (!/^[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+)*\.json$/.test(path))
    throw new Error(`Unsafe path: ${path}`);
}

export function browserStore(storage: Storage = localStorage): FileStore {
  const key = (p: string) => `cp:${p}`;
  return {
    read: async (p) => (assertSafePath(p), storage.getItem(key(p))),
    write: async (p, text) => (assertSafePath(p), storage.setItem(key(p), text)),
    remove: async (p) => (assertSafePath(p), storage.removeItem(key(p))),
    list: async (dir) => {
      const prefix = key(`${dir}/`);
      const names: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (k?.startsWith(prefix)) names.push(k.slice(prefix.length));
      }
      return names;
    },
  };
}

export async function desktopStore(): Promise<FileStore> {
  const fs = await import('@tauri-apps/plugin-fs');
  const base = { baseDir: fs.BaseDirectory.AppData };
  const ensureDir = async (dir: string) => {
    if (!(await fs.exists(dir, base))) await fs.mkdir(dir, { ...base, recursive: true });
  };
  const dirOf = (p: string) => p.split('/').slice(0, -1).join('/');
  return {
    read: async (p) => {
      assertSafePath(p);
      return (await fs.exists(p, base)) ? fs.readTextFile(p, base) : null;
    },
    write: async (p, text) => {
      assertSafePath(p);
      const dir = dirOf(p);
      if (dir) await ensureDir(dir);
      // Write to a temporary file first so a crash never leaves a half-written collection.
      const tmp = `${p}.tmp`;
      await fs.writeTextFile(tmp, text, base);
      await fs.rename(tmp, p, { oldPathBaseDir: base.baseDir, newPathBaseDir: base.baseDir });
    },
    remove: async (p) => {
      assertSafePath(p);
      if (await fs.exists(p, base)) await fs.remove(p, base);
    },
    list: async (dir) => {
      if (!(await fs.exists(dir, base))) return [];
      return (await fs.readDir(dir, base)).filter((e) => e.isFile).map((e) => e.name);
    },
  };
}

let store: Promise<FileStore> | undefined;
export function getStore(): Promise<FileStore> {
  store ??= isDesktop() ? desktopStore() : Promise.resolve(browserStore());
  return store;
}
