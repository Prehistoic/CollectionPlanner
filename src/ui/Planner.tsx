import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MAX_PAGES,
  pocketsPerPage,
  cardsLostByResize,
  filledCount,
  money,
  resizePages,
  movePage,
  pageTitle,
  setPageName,
  validPageCount,
  swapSlots,
  totalValue,
} from '../core/binder';
import { collectionToCsv } from '../core/csv';
import type { Card, Collection } from '../core/types';
import type { ReadyCatalog } from '../data/catalog';
import type { Game } from '../games/types';
import { listCollections, saveCollection } from '../storage/collections';
import { Binder } from './Binder';
import { CardDialog } from './CardDialog';
import { PageOverview } from './PageOverview';
import { confirmDanger } from './dialog';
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
  // The latest collection, also between two renders: changes apply to it, not to a stale copy.
  const latest = useRef<Collection | null>(null);
  const put = useCallback((c: Collection) => {
    latest.current = c;
    setCollection(c);
  }, []);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<{ card: Card; index?: number } | null>(null);
  const [spread, setSpread] = useState(0);
  /** The card being moved, and the pocket it comes from. */
  const [moving, setMoving] = useState<{
    card: Card;
    from: number;
    /** A page was chosen: the binder shows it and the destination pocket is awaited. */
    chosen: boolean;
  } | null>(null);
  const [overview, setOverview] = useState(false);
  const { onHover, element } = useCardTooltip(catalog.prices);

  useEffect(() => {
    let alive = true;
    listCollections(game.id).then(
      (all) => {
        if (!alive) return;
        const found = all.find((c) => c.id === collectionId);
        if (found) put(found);
        else setError('Collection not found.');
      },
      (e) => alive && setError(String(e)),
    );
    return () => {
      alive = false;
    };
  }, [collectionId, game.id, put]);

  const openFromSearch = useCallback((card: Card) => setDetail({ card }), []);
  const change = useCallback(
    (update: (c: Collection) => Collection) => {
      const current = latest.current;
      if (!current) return;
      const next = update(current);
      if (next === current) return; // nothing changed: nothing to save
      put(next);
      setDirty(true);
      setError('');
    },
    [put],
  );

  const save = useCallback(async () => {
    const saved = latest.current;
    if (!saved || !dirty) return;
    const toSave = { ...saved, updatedAt: Date.now() };
    try {
      await saveCollection(toSave);
      // Edited while saving: keep those edits, which are still unsaved.
      if (latest.current === saved) {
        put(toSave);
        setDirty(false);
      }
      setError('');
    } catch (e) {
      setError(`Save failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }, [dirty, put]);

  // Escape gives up moving a card.
  useEffect(() => {
    if (!moving) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMoving(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moving]);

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
    if (
      dirty &&
      !(await confirmDanger(
        'Unsaved changes',
        `"${collection?.name ?? 'This collection'}" has changes that were not saved. Leave without saving?`,
        'Discard changes',
      ))
    )
      return;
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
    if (!validPageCount(pages)) return;
    const lost = cardsLostByResize(collection, pages);
    if (
      lost > 0 &&
      !(await confirmDanger(
        'Remove pages',
        `Going down to ${pages} pages removes ${lost} card${lost > 1 ? 's' : ''} from the binder. Continue?`,
        'Remove',
      ))
    )
      return;
    change((c) => resizePages(c, pages));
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
            aria-label="Remove two pages"
            title="Remove two pages (a leaf)"
            disabled={collection.pages <= 2}
            onClick={() => void setPages(collection.pages - 2)}
          >
            −
          </button>
          <b className="count">{collection.pages}</b>
          <button
            aria-label="Add two pages"
            title="Add two pages (a leaf)"
            disabled={collection.pages >= MAX_PAGES}
            onClick={() => void setPages(collection.pages + 2)}
          >
            +
          </button>
          <span className="muted">· {collection.cols * collection.rows} pockets per page</span>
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
      {moving && (
        <div className="move-bar">
          <span>
            Moving <b>{moving.card.name}</b> from{' '}
            {pageTitle(collection, Math.floor(moving.from / pocketsPerPage(collection)))}: click a
            pocket to put it there.
          </span>
          <button onClick={() => setOverview(true)}>Choose a page…</button>
          <button onClick={() => setMoving(null)}>Cancel</button>
        </div>
      )}
      {overview && (
        <PageOverview
          collection={collection}
          highlight={moving ? Math.floor(moving.from / pocketsPerPage(collection)) : undefined}
          onRename={(page, name) => change((c) => setPageName(c, page, name))}
          // Moving pages would invalidate the pocket a card is being moved from.
          onMovePage={moving ? undefined : (from, to) => change((c) => movePage(c, from, to))}
          onGo={(s) => {
            setSpread(s);
            setOverview(false);
            setMoving((m) => m && { ...m, chosen: true });
          }}
          onClose={() => {
            setOverview(false);
            // Closing the page chooser without choosing gives up the move.
            setMoving((m) => (m?.chosen ? m : null));
          }}
        />
      )}
      <div className="planner">
        <Binder
          collection={collection}
          byId={catalog.byId}
          onChange={change}
          onHover={onHover}
          onOpen={(card, index) => setDetail({ card, index })}
          spread={spread}
          onSpread={setSpread}
          onChoosePage={() => setOverview(true)}
          moving={!!moving}
          onPick={(to) => {
            if (!moving) return;
            // Swapping with a card keeps both; with an empty pocket it is a move.
            if (to !== moving.from) change((c) => swapSlots(c, moving.from, to));
            setMoving(null);
          }}
        />
        <Search
          game={game}
          index={catalog.index}
          onChange={change}
          onHover={onHover}
          onOpen={openFromSearch}
        />
      </div>
      {element}
      {detail && (
        <CardDialog
          card={detail.card}
          price={catalog.prices[detail.card.id]}
          onMove={
            detail.index === undefined
              ? undefined // a card of the search is not in the binder yet
              : () => {
                  setMoving({ card: detail.card, from: detail.index!, chosen: false });
                  setDetail(null);
                  setOverview(true);
                }
          }
          onClose={() => setDetail(null)}
        />
      )}
    </div>
  );
}
