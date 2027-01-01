import { describe, expect, it } from 'vitest';
import { assertSafePath, browserStore } from './files';

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
  };
}

describe('assertSafePath', () => {
  it('accepts plain relative json paths only', () => {
    expect(() => assertSafePath('collections/a-b_1.json')).not.toThrow();
    for (const bad of ['../x.json', '/etc/passwd.json', 'a/../b.json', 'a.txt', 'a\\b.json'])
      expect(() => assertSafePath(bad)).toThrow();
  });
});

describe('browserStore', () => {
  it('reads, writes, lists and removes', async () => {
    const s = browserStore(memoryStorage());
    expect(await s.read('collections/a.json')).toBeNull();
    await s.write('collections/a.json', '1');
    await s.write('cache/b.json', '2');
    expect(await s.list('collections')).toEqual(['a.json']);
    await s.remove('collections/a.json');
    expect(await s.list('collections')).toEqual([]);
  });
});
