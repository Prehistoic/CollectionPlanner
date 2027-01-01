import { useEffect, useRef, useState } from 'react';
import {
  MAX_PAGES,
  cardsLostByResize,
  filledCount,
  money,
  resizePages,
  totalValue,
} from '../core/binder';
import { collectionToCsv } from '../core/csv';
import type { Collection } from '../core/types';
import type { ReadyCatalog } from '../data/catalog';
import type { Game } from '../games/types';
import { listCollections, saveCollection } from '../storage/collections';
import { Binder } from './Binder';
import { confirmAction } from './dialog';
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
  const [status, setStatus] = useState('');
  const [pagesInput, setPagesInput] = useState('');
  const queue = useRef<Promise<void>>(Promise.resolve());
  const { onHover, element } = useCardTooltip(catalog.prices);

  useEffect(() => {
    let alive = true;
    listCollections(game.id).then(
      (all) => {
        const found = all.find((c) => c.id === collectionId);
        if (!alive) return;
        if (found) {
          setCollection(found);
          setPagesInput(String(found.pages));
        } else setStatus('Collection not found.');
      },
      (e) => alive && setStatus(String(e)),
    );
    return () => {
      alive = false;
    };
  }, [collectionId, game.id]);

  // Every change is saved right away, one write after the other.
  const change = (next: Collection) => {
    const saved = { ...next, updatedAt: Date.now() };
    setCollection(saved);
    setPagesInput(String(saved.pages));
    setStatus('Saving…');
    queue.current = queue.current
      .then(() => saveCollection(saved))
      .then(
        () => setStatus('Saved'),
        (e) => setStatus(`Save failed: ${e instanceof Error ? e.message : String(e)}`),
      );
  };

  if (!collection)
    return (
      <div className="splash">
        <p className="muted">{status || 'Loading…'}</p>
        <button onClick={onBack}>Back</button>
      </div>
    );

  const setPages = async (pages: number) => {
    if (!Number.isInteger(pages) || pages < 1 || pages > MAX_PAGES || pages === collection.pages) {
      setPagesInput(String(collection.pages));
      return;
    }
    const lost = cardsLostByResize(collection, pages);
    if (
      lost > 0 &&
      !(await confirmAction(
        'Remove pages',
        `Going down to ${pages} pages removes ${lost} card${lost > 1 ? 's' : ''} from the binder. Continue?`,
        'Remove',
      ))
    ) {
      setPagesInput(String(collection.pages));
      return;
    }
    change(resizePages(collection, pages));
  };

  const exportCsv = async () => {
    try {
      const csv = collectionToCsv(collection, catalog.byId, catalog.prices);
      setStatus(
        (await saveTextFile(`${safeFileName(collection.name)}.csv`, csv)) ? 'Exported' : '',
      );
    } catch (e) {
      setStatus(`Export failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const { total, unpriced } = totalValue(collection, catalog.prices);
  return (
    <div className="screen">
      <header className="topbar">
        <button onClick={onBack}>← Collections</button>
        <h1>{collection.name}</h1>
        <span className="muted">{status}</span>
        <div className="grow" />
        <label className="pages">
          Pages
          <button aria-label="Remove a page" onClick={() => void setPages(collection.pages - 1)}>
            −
          </button>
          <input
            type="number"
            min={1}
            max={MAX_PAGES}
            value={pagesInput}
            onChange={(e) => setPagesInput(e.target.value)}
            onBlur={() => void setPages(Number(pagesInput))}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
          <button aria-label="Add a page" onClick={() => void setPages(collection.pages + 1)}>
            +
          </button>
        </label>
        <span className="muted">{collection.cols * collection.rows} pockets per page</span>
        <button onClick={() => void exportCsv()}>Export CSV</button>
        <span title={unpriced ? `${unpriced} card(s) without a known price` : undefined}>
          {filledCount(collection)}/{collection.slots.length} cards · ≈ {money(total)}
          {unpriced ? '*' : ''}
        </span>
      </header>
      <div className="planner">
        <Binder collection={collection} byId={catalog.byId} onChange={change} onHover={onHover} />
        <Search
          game={game}
          index={catalog.index}
          collection={collection}
          onChange={change}
          onHover={onHover}
        />
      </div>
      {element}
    </div>
  );
}
