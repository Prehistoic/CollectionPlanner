import { useState } from 'react';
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
 * Every side of every page as a small map of its pockets; choosing one opens the binder there.
 * A side can be given a name (the pencil), which then replaces "Page 1 · front".
 */
export function PageOverview({
  collection,
  highlight,
  onGo,
  onRename,
  onClose,
}: {
  collection: Collection;
  /** The side holding the card being moved. */
  highlight?: number;
  onGo: (spread: number) => void;
  onRename: (side: number, name: string) => void;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState<number | null>(null);
  const sides = collection.pages * SIDES;
  const pockets = collection.cols * collection.rows;
  const commit = (side: number, name: string) => {
    onRename(side, name);
    setEditing(null);
  };
  return (
    <Modal title="Choose a page" onClose={onClose} width={640} closeButton>
      <div className="overview" style={{ '--cols': collection.cols } as React.CSSProperties}>
        {Array.from({ length: sides }, (_, side) => {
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
        })}
      </div>
    </Modal>
  );
}
