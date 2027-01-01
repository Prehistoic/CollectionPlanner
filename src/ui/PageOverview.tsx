import { sideFilled, sideLabel, spreadOfSide, SIDES } from '../core/binder';
import type { Collection } from '../core/types';
import { Modal } from './dialog';

/** Every side of every page as a small map of its pockets; choosing one opens the binder there. */
export function PageOverview({
  collection,
  highlight,
  onGo,
  onClose,
}: {
  collection: Collection;
  /** The side holding the card being moved. */
  highlight?: number;
  onGo: (spread: number) => void;
  onClose: () => void;
}) {
  const sides = collection.pages * SIDES;
  const pockets = collection.cols * collection.rows;
  return (
    <Modal title="Choose a page" onClose={onClose} width={640} closeButton>
      <div className="overview" style={{ '--cols': collection.cols } as React.CSSProperties}>
        {Array.from({ length: sides }, (_, side) => {
          const filled = sideFilled(collection, side);
          return (
            <button
              key={side}
              className={`overview-side${side === highlight ? ' current' : ''}`}
              title={`${sideLabel(side)}: ${filled}/${pockets} cards`}
              onClick={() => onGo(spreadOfSide(side))}
            >
              <span className="mini">
                {Array.from({ length: pockets }, (_, i) => (
                  <i
                    key={i}
                    className={collection.slots[side * pockets + i] ? 'full' : undefined}
                  />
                ))}
              </span>
              <span className="overview-label">{sideLabel(side)}</span>
              <span className="muted">
                {filled}/{pockets}
              </span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
