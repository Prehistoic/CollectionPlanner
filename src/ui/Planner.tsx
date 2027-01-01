import { useEffect, useRef, useState } from 'react';
import { filledCount, money, totalValue } from '../core/binder';
import type { Collection } from '../core/types';
import type { Catalog } from '../data/catalog';
import { listCollections, saveCollection } from '../storage/collections';
import { Binder } from './Binder';
import { Search } from './Search';
import { useCardTooltip } from './Tooltip';

type Ready = Extract<Catalog, { status: 'ready' }>;

export function Planner({
  collectionId,
  catalog,
  onBack,
}: {
  collectionId: string;
  catalog: Ready;
  onBack: () => void;
}) {
  const [collection, setCollection] = useState<Collection | null>(null);
  const [status, setStatus] = useState('');
  const queue = useRef<Promise<void>>(Promise.resolve());
  const { onHover, element } = useCardTooltip(catalog.prices);

  useEffect(() => {
    let alive = true;
    listCollections().then(
      (all) => {
        const found = all.find((c) => c.id === collectionId);
        if (!alive) return;
        if (found) setCollection(found);
        else setStatus('Collection not found.');
      },
      (e) => alive && setStatus(String(e)),
    );
    return () => {
      alive = false;
    };
  }, [collectionId]);

  // Every change is saved right away, one write after the other.
  const change = (next: Collection) => {
    const saved = { ...next, updatedAt: Date.now() };
    setCollection(saved);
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

  const { total, unpriced } = totalValue(collection, catalog.prices);
  return (
    <div className="screen">
      <header className="topbar">
        <button onClick={onBack}>← Collections</button>
        <h1>{collection.name}</h1>
        <span className="muted">{status}</span>
        <div className="grow" />
        <span title={unpriced ? `${unpriced} card(s) without a known price` : undefined}>
          {filledCount(collection)}/{collection.slots.length} cards · ≈ {money(total)}
          {unpriced ? '*' : ''}
        </span>
      </header>
      <div className="planner">
        <Binder collection={collection} byId={catalog.byId} onChange={change} onHover={onHover} />
        <Search index={catalog.index} collection={collection} onChange={change} onHover={onHover} />
      </div>
      {element}
    </div>
  );
}
