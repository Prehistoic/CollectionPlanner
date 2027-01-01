import { useCallback, useEffect, useState } from 'react';
import {
  MAX_PAGES,
  cardsLostByResize,
  filledCount,
  money,
  resizePages,
  totalValue,
} from '../core/binder';
import { collectionToCsv } from '../core/csv';
import type { Card, Collection } from '../core/types';
import type { ReadyCatalog } from '../data/catalog';
import type { Game } from '../games/types';
import { listCollections, saveCollection } from '../storage/collections';
import { Binder } from './Binder';
import { CardDialog } from './CardDialog';
import { confirmDanger, dialogs } from './dialog';
import { safeFileName, saveTextFile } from './exportFile';
import { Search } from './Search';
import { useCardTooltip } from './Tooltip';

export function Planner({
  game,
  collectionId,
  catalog,
  onBack,
}: {
  game: Game;
  collectionId: string;
  catalog: ReadyCatalog;
  onBack: () => void;
}) {
  const [collection, setCollection] = useState<Collection | null>(null);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<Card | null>(null);
  const { onHover, element } = useCardTooltip(catalog.prices);

  useEffect(() => {
    let alive = true;
    listCollections(game.id).then(
      (all) => {
        if (!alive) return;
        const found = all.find((c) => c.id === collectionId);
        if (found) setCollection(found);
        else setError('Collection not found.');
      },
      (e) => alive && setError(String(e)),
    );
    return () => {
      alive = false;
    };
  }, [collectionId, game.id]);

  const change = useCallback((next: Collection) => {
    setCollection(next);
    setDirty(true);
    setError('');
  }, []);

  const save = useCallback(async (): Promise<boolean> => {
    if (!collection || !dirty) return true;
    const toSave = { ...collection, updatedAt: Date.now() };
    try {
      await saveCollection(toSave);
      setCollection(toSave);
      setDirty(false);
      setError('');
      return true;
    } catch (e) {
      setError(`Save failed: ${e instanceof Error ? e.message : String(e)}`);
      return false;
    }
  }, [collection, dirty]);

  // Ctrl+S saves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  const back = async () => {
    if (dirty) {
      const choice = await dialogs.choose({
        title: 'Unsaved changes',
        message: `"${collection?.name ?? 'This collection'}" has changes that are not saved.`,
        choices: [
          { label: 'Cancel', value: 'cancel' },
          { label: "Don't save", value: 'discard', variant: 'danger' },
          { label: 'Save', value: 'save', variant: 'primary' },
        ],
      });
      if (choice === null || choice === 'cancel') return;
      if (choice === 'save' && !(await save())) return; // the error is shown in the top bar
    }
    onBack();
  };

  if (!collection)
    return (
      <div className="splash">
        <p className={error ? 'bad' : 'muted'}>{error || 'Loading…'}</p>
        <button onClick={onBack}>Back</button>
      </div>
    );

  const setPages = async (pages: number) => {
    if (pages < 1 || pages > MAX_PAGES) return;
    const lost = cardsLostByResize(collection, pages);
    if (
      lost > 0 &&
      !(await confirmDanger(
        'Remove a page',
        `Going down to ${pages} pages removes ${lost} card${lost > 1 ? 's' : ''} from the binder. Continue?`,
        'Remove',
      ))
    )
      return;
    change(resizePages(collection, pages));
  };

  const exportCsv = async () => {
    try {
      const csv = collectionToCsv(collection, catalog.byId, catalog.prices);
      await saveTextFile(`${safeFileName(collection.name)}.csv`, csv);
    } catch (e) {
      setError(`Export failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const { total, unpriced } = totalValue(collection, catalog.prices);
  return (
    <div className="screen">
      <header className="topbar">
        <button onClick={() => void back()}>← Collections</button>
        <h1 title={collection.name}>{collection.name}</h1>
        {error && <span className="bad">{error}</span>}
        <div className="grow" />
        <div className="group" aria-label="Binder size">
          <span className="muted">Pages</span>
          <button
            aria-label="Remove a page"
            disabled={collection.pages <= 1}
            onClick={() => void setPages(collection.pages - 1)}
          >
            −
          </button>
          <b className="count">{collection.pages}</b>
          <button
            aria-label="Add a page"
            disabled={collection.pages >= MAX_PAGES}
            onClick={() => void setPages(collection.pages + 1)}
          >
            +
          </button>
          <span className="muted">· {collection.cols * collection.rows} pockets per side</span>
        </div>
        <div
          className="group"
          title={unpriced ? `${unpriced} card(s) without a known price` : undefined}
        >
          <span>
            {filledCount(collection)}/{collection.slots.length} cards
          </span>
          <span className="muted">
            ≈ {money(total)}
            {unpriced ? '*' : ''}
          </span>
        </div>
        <div className="group">
          <button onClick={() => void exportCsv()}>Export CSV</button>
          <button className={dirty ? 'primary' : ''} disabled={!dirty} onClick={() => void save()}>
            Save
          </button>
        </div>
      </header>
      <div className="planner">
        <Binder
          collection={collection}
          byId={catalog.byId}
          onChange={change}
          onHover={onHover}
          onOpen={setDetail}
        />
        <Search
          game={game}
          index={catalog.index}
          collection={collection}
          onChange={change}
          onHover={onHover}
        />
      </div>
      {element}
      {detail && (
        <CardDialog
          card={detail}
          price={catalog.prices[detail.id]}
          onClose={() => setDetail(null)}
        />
      )}
    </div>
  );
}
