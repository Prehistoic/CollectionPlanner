import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  POCKET_LAYOUTS,
  MAX_PAGES,
  coverCardId,
  createCollection,
  filledCount,
  money,
  renameCollection,
  totalValue,
  validateNewCollection,
  validPageCount,
} from '../core/binder';
import type { Collection } from '../core/types';
import type { ReadyCatalog } from '../data/catalog';
import type { Game } from '../games/types';
import { deleteCollection, listCollections, newId, saveCollection } from '../storage/collections';
import { confirmDanger, dialogs, Modal } from './dialog';

function RenameDialog({
  current,
  onRename,
  onCancel,
}: {
  current: string;
  onRename: (name: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(current);
  const valid = name.trim() !== '';
  return (
    <Modal title="Rename collection" onClose={onCancel}>
      <form
        className="modal-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onRename(name);
        }}
      >
        <label className="field">
          <span>Name</span>
          <input
            autoFocus
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
            onFocus={(e) => e.target.select()}
          />
        </label>
        <div className="modal-actions">
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
          <button className="primary" type="submit" disabled={!valid}>
            Rename
          </button>
        </div>
      </form>
    </Modal>
  );
}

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
    <Modal title="New collection" onClose={onCancel}>
      <form
        className="modal-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!problem) onCreate(createCollection({ game, name, cols, rows, pages }, newId()));
        }}
      >
        <label className="field">
          <span>Name</span>
          <input autoFocus value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span>Pockets per page</span>
          <select value={layout} onChange={(e) => setLayout(e.target.value)}>
            {POCKET_LAYOUTS.map((l) => (
              <option key={`${l.cols}x${l.rows}`} value={`${l.cols}x${l.rows}`}>
                {l.cols * l.rows} ({l.cols}×{l.rows})
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Number of pages</span>
          <input
            type="number"
            min={2}
            max={MAX_PAGES}
            step={2}
            value={Number.isNaN(pages) ? '' : pages}
            onChange={(e) => setPages(e.target.valueAsNumber)}
          />
        </label>
        <p className="modal-message">
          {validPageCount(pages) ? `${cols * rows * pages} pockets in total. ` : ''}
          The pockets per page cannot be changed afterwards; the number of pages can (two at a time,
          as in a binder).
        </p>
        <div className="modal-actions">
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
          <button className="primary" type="submit" disabled={!!problem} title={problem}>
            Create
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Tile({
  c,
  catalog,
  onOpen,
  onChanged,
}: {
  c: Collection;
  catalog: ReadyCatalog;
  onOpen: () => void;
  onChanged: () => void;
}) {
  const coverId = coverCardId(c);
  const cover = coverId ? catalog.byId.get(coverId) : undefined;
  const { total, unpriced } = totalValue(c, catalog.prices);
  const [renaming, setRenaming] = useState(false);
  const shade = 'linear-gradient(to top, #000e 0%, #0008 40%, #0000 70%)';
  return (
    <div
      className="game-tile collection-tile"
      role="button"
      tabIndex={0}
      aria-label={`Open ${c.name}`}
      style={
        {
          '--tile-image': cover
            ? `${shade}, url(${cover.image})`
            : `${shade}, linear-gradient(#262c3a, #12151b)`,
        } as CSSProperties
      }
      onClick={onOpen}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
    >
      <div className="tile-actions">
        <button
          aria-label={`Rename ${c.name}`}
          onClick={(e) => {
            e.stopPropagation();
            setRenaming(true);
          }}
        >
          Rename
        </button>
        <button
          className="danger"
          aria-label={`Delete ${c.name}`}
          onClick={async (e) => {
            e.stopPropagation();
            if (
              await confirmDanger(
                'Delete collection',
                `Delete "${c.name}"? This cannot be undone.`,
                'Delete',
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
      <h2>{c.name}</h2>
      <div className="tile-stats">
        <span>
          <b>{filledCount(c)}</b>/{c.slots.length} cards
        </span>
        <span>
          <b>{c.pages}</b> pages
        </span>
        <span>
          <b>{c.cols * c.rows}</b> pockets
        </span>
      </div>
      <div
        className="tile-price"
        title={unpriced ? `${unpriced} card(s) without a known price` : undefined}
      >
        ≈ {money(total)}
        {unpriced ? '*' : ''}
      </div>
      {renaming &&
        // Rendered in the body: the tile is transformed, which would confine the overlay to it.
        // React events still bubble to the tile, so its clicks must not open the collection.
        createPortal(
          <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            <RenameDialog
              current={c.name}
              onCancel={() => setRenaming(false)}
              onRename={async (name) => {
                setRenaming(false);
                try {
                  await saveCollection(renameCollection(c, name));
                  onChanged();
                } catch (e) {
                  await dialogs.alert({
                    title: 'Could not rename',
                    message: e instanceof Error ? e.message : String(e),
                  });
                }
              }}
            />
          </div>,
          document.body,
        )}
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
        <b>{game.name}</b>
        <div className="grow" />
        {catalog.pricesError && <span className="muted">{catalog.pricesError}</span>}
      </header>
      <div className="content-scroll">
        <div className="page">
          <h1 style={{ marginBottom: 6 }}>Collections</h1>
          <p className="muted" style={{ marginBottom: 24 }}>
            Open a binder to keep planning it, or start a new one.
          </p>
          {error && <p className="bad">{error}</p>}
          <div className="tiles">
            <div
              className="game-tile new-tile"
              role="button"
              tabIndex={0}
              onClick={() => setCreating(true)}
              onKeyDown={(e) => e.key === 'Enter' && setCreating(true)}
            >
              <span className="plus">+</span>
              <h2>New collection</h2>
            </div>
            {list?.map((c) => (
              <Tile
                key={c.id}
                c={c}
                catalog={catalog}
                onOpen={() => onOpen(c.id)}
                onChanged={reload}
              />
            ))}
          </div>
        </div>
      </div>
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
