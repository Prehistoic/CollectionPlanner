import { useState, type DragEvent } from 'react';
import {
  MAX_SIDE_NAME,
  sideFilled,
  sideLabel,
  sideTitle,
  spreadOfSide,
  SIDES,
} from '../core/binder';
import type { Collection } from '../core/types';
import { Modal } from './dialog';

/**
 * Every page as its two sides, each a small map of its pockets; choosing a side opens the binder
 * there. A side can be given a name (the pencil), which then replaces "Page 1 · front". A whole
 * page moves with its arrows or by dragging its handle onto another page.
 */
export function PageOverview({
  collection,
  highlight,
  onGo,
  onRename,
  onMovePage,
  onClose,
}: {
  collection: Collection;
  /** The side holding the card being moved. */
  highlight?: number;
  onGo: (spread: number) => void;
  onRename: (side: number, name: string) => void;
  /** Moves page `from` to position `to` (from 0). Not given while a card is being moved. */
  onMovePage?: (from: number, to: number) => void;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const pockets = collection.cols * collection.rows;
  const commit = (side: number, name: string) => {
    onRename(side, name);
    setEditing(null);
  };

  const sideTile = (side: number) => {
    const filled = sideFilled(collection, side);
    const title = sideTitle(collection, side);
    const mini = (
      <span className="mini">
        {Array.from({ length: pockets }, (_, i) => (
          <i key={i} className={collection.slots[side * pockets + i] ? 'full' : undefined} />
        ))}
      </span>
    );
    if (editing === side)
      return (
        <div key={side} className="overview-side editing">
          {mini}
          <input
            autoFocus
            aria-label={`Name of ${sideLabel(side)}`}
            placeholder={sideLabel(side)}
            maxLength={MAX_SIDE_NAME}
            defaultValue={collection.names?.[side] ?? ''}
            onFocus={(e) => e.target.select()}
            onBlur={(e) => commit(side, e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
        </div>
      );
    return (
      <div key={side} className="overview-item">
        <button
          className={`overview-side${side === highlight ? ' current' : ''}`}
          title={`${title}: ${filled}/${pockets} cards`}
          onClick={() => onGo(spreadOfSide(side))}
        >
          {mini}
          <span className="overview-label">{title}</span>
          <span className="muted">
            {filled}/{pockets}
          </span>
        </button>
        <button
          className="overview-edit"
          title="Name this page"
          aria-label={`Name ${sideLabel(side)}`}
          onClick={() => setEditing(side)}
        >
          ✎
        </button>
      </div>
    );
  };

  const dropOn = (e: DragEvent, page: number) => {
    const from = e.dataTransfer.getData('text/page');
    setOver(null);
    if (from === '' || !onMovePage) return;
    e.preventDefault();
    onMovePage(Number(from), page);
  };

  return (
    <Modal title="Choose a page" onClose={onClose} width={640} closeButton>
      <div className="overview" style={{ '--cols': collection.cols } as React.CSSProperties}>
        {Array.from({ length: collection.pages }, (_, page) => (
          <div
            key={page}
            className={`overview-page${over === page ? ' over' : ''}`}
            onDragOver={(e) => {
              if (onMovePage && e.dataTransfer.types.includes('text/page')) {
                e.preventDefault();
                setOver(page);
              }
            }}
            onDragLeave={() => setOver((o) => (o === page ? null : o))}
            onDrop={(e) => dropOn(e, page)}
          >
            <div className="overview-page-head">
              {onMovePage && (
                <span
                  className="overview-handle"
                  draggable
                  title="Drag onto another page to move this page there"
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/page', String(page));
                    e.dataTransfer.effectAllowed = 'move';
                    const box = e.currentTarget.closest('.overview-page');
                    if (box) e.dataTransfer.setDragImage(box, 20, 20);
                  }}
                  onDragEnd={() => setOver(null)}
                >
                  ⠿
                </span>
              )}
              <b>Page {page + 1}</b>
              <span className="grow" />
              {onMovePage && (
                <>
                  <button
                    className="overview-arrow"
                    title="Move this page earlier"
                    aria-label={`Move page ${page + 1} earlier`}
                    disabled={page === 0}
                    onClick={() => onMovePage(page, page - 1)}
                  >
                    ◀
                  </button>
                  <button
                    className="overview-arrow"
                    title="Move this page later"
                    aria-label={`Move page ${page + 1} later`}
                    disabled={page === collection.pages - 1}
                    onClick={() => onMovePage(page, page + 1)}
                  >
                    ▶
                  </button>
                </>
              )}
            </div>
            <div className="overview-sides">
              {sideTile(page * SIDES)}
              {sideTile(page * SIDES + 1)}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
