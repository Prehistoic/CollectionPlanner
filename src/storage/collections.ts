import { isCollection } from '../core/binder';
import type { Collection } from '../core/types';
import { getStore } from './files';

const DIR = 'collections';
const UUID = /^[0-9a-f-]{36}$/i;
const file = (id: string) => {
  if (!UUID.test(id)) throw new Error(`Invalid collection id: ${id}`);
  return `${DIR}/${id}.json`;
};

export const newId = (): string => crypto.randomUUID();

/** Every readable collection, most recently edited first. Unreadable files are left untouched. */
export async function listCollections(): Promise<Collection[]> {
  const store = await getStore();
  const out: Collection[] = [];
  for (const name of await store.list(DIR)) {
    if (!name.endsWith('.json')) continue;
    try {
      const parsed: unknown = JSON.parse((await store.read(`${DIR}/${name}`)) ?? 'null');
      if (isCollection(parsed)) out.push(parsed);
      else console.warn(`Ignoring ${name}: not a collection`);
    } catch (e) {
      console.warn(`Ignoring ${name}:`, e);
    }
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveCollection(c: Collection): Promise<void> {
  await (await getStore()).write(file(c.id), JSON.stringify(c));
}

export async function deleteCollection(id: string): Promise<void> {
  await (await getStore()).remove(file(id));
}
