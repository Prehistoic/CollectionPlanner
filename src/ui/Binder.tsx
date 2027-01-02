import { useState } from 'react';
import {
  clearSlot,
  pageLabel,
  placeCard,
  pocketsPerSide,
  spreadCount,
  spreadPages,
  swapSlots,
} from '../core/binder';
import type { Card, Collection } from '../core/types';
import { CardView } from './CardView';
import { confirmDanger } from './dialog';
import { afterDrag } from './drag';

interface Props {
  collection: Collection;
  byId: Map<string, Card>;
  /** Changes are functions of the latest collection, so quick successive drops all apply. */
  onChange: (update: (c: Collection) => Collection) => void;
  onHover: (e: React.MouseEvent | null, card: Card) => void;
  /** A card was clicked: show its details. */
  onOpen: (card: Card, index: number) => void;
  /** The spread being shown (0 = the cover opening on the first page). */
  spread: number;
  onSpread: (spread: number) => void;
  /** The page badge was clicked: choose a page. */
  onChoosePage?: () => void;
  /** A card is being moved: clicking a pocket picks its destination. */
  moving?: boolean;
  onPick?: (index: number) => void;
}

export function Binder({
  collection,
  byId,
  onChange,
  onHover,
  onOpen,
  spread: requested,
  onSpread: setSpread,
  onChoosePage,
  moving,
  onPick,
}: Props) {
  const [over, setOver] = useState<number | null>(null);
  const total = spreadCount(collection.pages);
  const spread = Math.min(requested, total - 1); // the page count can shrink under us
  const per = pocketsPerSide(collection);

  const drop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setOver(null);
    const cardId = e.dataTransfer.getData('text/card');
    const from = e.dataTransfer.getData('text/slot');
    // Applied once the drag has ended (see drag.ts).
    const incoming = byId.get(cardId);
    if (incoming) afterDrag(() => void place(index, incoming));
    else if (from !== '') afterDrag(() => onChange((c) => swapSlots(c, Number(from), index)));
  };

  /** Puts a card from the search in a pocket; replacing another card has to be confirmed. */
  const place = async (index: number, incoming: Card) => {
    const existing = byId.get(collection.slots[index]?.cardId ?? '');
    if (existing && existing.id !== incoming.id) {
      const ok = await confirmDanger(
        'Replace card',
        `This pocket already holds "${existing.name}" (${existing.id}). Replace it with "${incoming.name}" (${incoming.id})?`,
        'Replace',
      );
      if (!ok) return;
    }
    onChange((c) => placeCard(c, index, incoming.id));
  };

  const go = (d: number) => setSpread(Math.min(total - 1, Math.max(0, spread + d)));

  const renderPage = (p: number | null, side: 'left' | 'right') => {
    const cells = Array.from({ length: per }, (_, i) => i);
    if (p === null)
      // Not a real page: the inside of the cover, or nothing after the last page.
      return (
        <div className="sheet dummy" key={side}>
          <div className="sheet-grid" aria-hidden>
            {cells.map((i) => (
              <div key={i} className="slot" />
            ))}
          </div>
        </div>
      );
    return (
      <div className="sheet" key={side}>
        <div className="sheet-grid">
          {cells.map((i) => {
            const index = p * per + i;
            const slot = collection.slots[index];
            const card = slot ? byId.get(slot.cardId) : undefined;
            return (
              <div
                key={index}
                className={`slot${over === index ? ' over' : ''}${moving ? ' pick' : ''}`}
                onClick={moving ? () => onPick?.(index) : undefined}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(index);
                }}
                onDragLeave={() => setOver((o) => (o === index ? null : o))}
                onDrop={(e) => drop(e, index)}
              >
                {card && (
                  <CardView
                    card={card}
                    draggable
                    onHover={onHover}
                    onClick={
                      moving
                        ? undefined // the click reaches the pocket, which picks the destination
                        : () => {
                            onHover(null, card);
                            onOpen(card, index);
                          }
                    }
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/slot', String(index));
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      // The card is about to disappear under the pointer: no mouseleave will come.
                      onHover(null, card);
                      onChange((c) => clearSlot(c, index));
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const [left, right] = spreadPages(spread, collection.pages);
  return (
    <div
      className="binder-box"
      style={
        {
          '--cols': collection.cols,
          '--rows': collection.rows,
        } as React.CSSProperties
      }
    >
      <button
        className="nav"
        aria-label="Previous pages"
        disabled={spread === 0}
        onClick={() => go(-1)}
      >
        ‹
      </button>
      <div className="binder-scroll">
        <div className="spread">
          {renderPage(left, 'left')}
          {renderPage(right, 'right')}
        </div>
      </div>
      <button
        className="nav"
        aria-label="Next pages"
        disabled={spread >= total - 1}
        onClick={() => go(1)}
      >
        ›
      </button>
      <button
        className="page-badge"
        title="Choose a page"
        aria-live="polite"
        onClick={onChoosePage}
      >
        {pageLabel(spread, collection.pages)}
      </button>
    </div>
  );
}
