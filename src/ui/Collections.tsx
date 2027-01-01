import { useCallback, useEffect, useState } from 'react';
import {
  POCKET_LAYOUTS,
  MAX_PAGES,
  coverSlot,
  slotLang,
  createCollection,
  filledCount,
  money,
  totalValue,
  validateNewCollection,
} from '../core/binder';
import type { Collection } from '../core/types';
import type { ReadyCatalog } from '../data/catalog';
import type { Game } from '../games/types';
import { deleteCollection, listCollections, newId, saveCollection } from '../storage/collections';
import { confirmAction } from './dialog';

function NewCollectionDialog({
  game,
  onCreate,
  onCancel,
}: {
  game: string;
  onCreate: (c: Collection) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [layout, setLayout] = useState('3x3');
  const [pages, setPages] = useState(20);
  const [cols, rows] = layout.split('x').map(Number);
  const problem = validateNewCollection({ game, name, cols, rows, pages });

  return (
    <div className="overlay" onMouseDown={onCancel}>
      <form
        className="dialog"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!problem) onCreate(createCollection({ game, name, cols, rows, pages }, newId()));
        }}
      >
        <h2>New collection</h2>
        <label>
          Name
          <input autoFocus value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Pockets per page
          <select value={layout} onChange={(e) => setLayout(e.target.value)}>
            {POCKET_LAYOUTS.map((l) => (
              <option key={`${l.cols}x${l.rows}`} value={`${l.cols}x${l.rows}`}>
                {l.cols * l.rows} ({l.cols}×{l.rows})
              </option>
            ))}
          </select>
        </label>
        <label>
          Number of pages
          <input
            type="number"
            min={1}
            max={MAX_PAGES}
            value={Number.isNaN(pages) ? '' : pages}
            onChange={(e) => setPages(e.target.valueAsNumber)}
          />
        </label>
        <p className="muted">
          {Number.isInteger(pages) && pages > 0 ? `${cols * rows * pages} pockets in total. ` : ''}
          The number of pockets per page cannot be changed afterwards; the number of pages can.
        </p>
        <div className="row">
          <div className="grow" />
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
          <button className="primary" type="submit" disabled={!!problem} title={problem}>
            Create
          </button>
        </div>
      </form>
    </div>
  );
}

function Tile({
  c,
  game,
  catalog,
  onOpen,
  onChanged,
}: {
  c: Collection;
  game: Game;
  catalog: ReadyCatalog;
  onOpen: () => void;
  onChanged: () => void;
}) {
  const slot = coverSlot(c);
  const cover = slot && catalog.byId.get(slot.cardId);
  const { total } = totalValue(c, catalog.byId, catalog.prices);
  return (
    <div
      className="tile"
      tabIndex={0}
      role="button"
      aria-label={`Open ${c.name}`}
      onClick={onOpen}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
    >
      <div
        className="cover"
        style={
          cover
            ? {
                backgroundImage: `url(${game.imageFor(cover, slot ? slotLang(slot, cover) : cover.language)}), url(${cover.image})`,
              }
            : undefined
        }
      />
      <div className="body">
        <b>{c.name}</b>
        <div className="muted">
          {filledCount(c)}/{c.slots.length} cards · {c.pages} pages · {c.cols * c.rows} pockets
        </div>
        <div className="row">
          <span className="muted">≈ {money(total)}</span>
          <div className="grow" />
          <button
            className="danger"
            onClick={async (e) => {
              e.stopPropagation();
              if (
                await confirmAction(
                  'Delete collection',
                  `Delete "${c.name}"? This cannot be undone.`,
                )
              ) {
                await deleteCollection(c.id);
                onChanged();
              }
            }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export function Collections({
  game,
  catalog,
  onOpen,
  onBack,
}: {
  game: Game;
  catalog: ReadyCatalog;
  onOpen: (id: string) => void;
  onBack: () => void;
}) {
  const [list, setList] = useState<Collection[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string>();
  const reload = useCallback(() => {
    listCollections(game.id).then(setList, (e) => setError(String(e)));
  }, [game.id]);
  useEffect(reload, [reload]);

  return (
    <div className="screen">
      <header className="topbar">
        <button onClick={onBack}>← Games</button>
        <h1>{game.name} · Collections</h1>
        <div className="grow" />
        {catalog.pricesError && <span className="muted">{catalog.pricesError}</span>}
        <button className="primary" onClick={() => setCreating(true)}>
          + New collection
        </button>
      </header>
      <main className="tile-grid">
        {error && <p className="bad">{error}</p>}
        {list?.map((c) => (
          <Tile
            key={c.id}
            c={c}
            game={game}
            catalog={catalog}
            onOpen={() => onOpen(c.id)}
            onChanged={reload}
          />
        ))}
        {list?.length === 0 && <p className="muted">No collection yet. Create your first one.</p>}
      </main>
      {creating && (
        <NewCollectionDialog
          game={game.id}
          onCancel={() => setCreating(false)}
          onCreate={async (c) => {
            try {
              await saveCollection(c);
              onOpen(c.id);
            } catch (e) {
              setError(
                `Could not save the collection: ${e instanceof Error ? e.message : String(e)}`,
              );
              setCreating(false);
            }
          }}
        />
      )}
    </div>
  );
}
