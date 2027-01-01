import { isCollection, upgradeCollection } from '../core/binder';
import type { Collection } from '../core/types';
import { getStore } from './files';

const DIR = 'collections';
const UUID = /^[0-9a-f-]{36}$/i;
const file = (id: string) => {
  if (!UUID.test(id)) throw new Error(`Invalid collection id: ${id}`);
  return `${DIR}/${id}.json`;
};

export const newId = (): string => crypto.randomUUID();

/** Every readable collection of a game, most recently edited first. Unreadable files are left untouched. */
export async function listCollections(game: string): Promise<Collection[]> {
  const store = await getStore();
  const names = (await store.list(DIR)).filter((name) => name.endsWith('.json'));
  const read = async (name: string): Promise<Collection | undefined> => {
    try {
      const parsed: unknown = JSON.parse((await store.read(`${DIR}/${name}`)) ?? 'null');
      // Collections saved before several games existed have no `game`: they are One Piece ones.
      const withGame =
        typeof parsed === 'object' && parsed !== null && !('game' in parsed)
          ? { ...parsed, game: 'onepiece' }
          : parsed;
      const upgraded = upgradeCollection(withGame);
      if (isCollection(upgraded)) return upgraded.game === game ? upgraded : undefined;
      console.warn(`Ignoring ${name}: not a collection`);
    } catch (e) {
      console.warn(`Ignoring ${name}:`, e);
    }
    return undefined;
  };
  const out = (await Promise.all(names.map(read))).filter((c): c is Collection => !!c);
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveCollection(c: Collection): Promise<void> {
  await (await getStore()).write(file(c.id), JSON.stringify(c));
}

export async function deleteCollection(id: string): Promise<void> {
  await (await getStore()).remove(file(id));
}
