import { useState, type DragEvent } from 'react';
import {
  MAX_PAGE_NAME,
  defaultPageName,
  pageFilled,
  pageTitle,
  spreadOfPage,
} from '../core/binder';
import type { Collection } from '../core/types';
import { Modal } from './dialog';

/**
 * Every page as a small map of its pockets; choosing one opens the binder there. A page can be
 * given a name (the pencil), which then replaces "Page 1". It moves with its arrows, or by
 * dragging its handle onto another page.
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
  /** The page holding the card being moved. */
  highlight?: number;
  onGo: (spread: number) => void;
  onRename: (page: number, name: string) => void;
  /** Moves page `from` to position `to` (from 0). Not given while a card is being moved. */
  onMovePage?: (from: number, to: number) => void;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const pockets = collection.cols * collection.rows;
  const commit = (page: number, name: string) => {
    onRename(page, name);
    setEditing(null);
  };

  const dropOn = (e: DragEvent, page: number) => {
    const from = e.dataTransfer.getData('text/page');
    setOver(null);
    if (from === '' || !onMovePage) return;
    e.preventDefault();
    onMovePage(Number(from), page);
  };

  const tile = (page: number) => {
    const filled = pageFilled(collection, page);
    const title = pageTitle(collection, page);
    const mini = (
      <span className="mini">
        {Array.from({ length: pockets }, (_, i) => (
          <i key={i} className={collection.slots[page * pockets + i] ? 'full' : undefined} />
        ))}
      </span>
    );
    return (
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
        {onMovePage && (
          <div className="overview-page-head">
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
            <span className="grow" />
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
          </div>
        )}
        {editing === page ? (
          <div className="overview-side editing">
            {mini}
            <input
              autoFocus
              aria-label={`Name of ${defaultPageName(page)}`}
              placeholder={defaultPageName(page)}
              maxLength={MAX_PAGE_NAME}
              defaultValue={collection.names?.[page] ?? ''}
              onFocus={(e) => e.target.select()}
              onBlur={(e) => commit(page, e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            />
          </div>
        ) : (
          <div className="overview-item">
            <button
              className={`overview-side${page === highlight ? ' current' : ''}`}
              title={`${title}: ${filled}/${pockets} cards`}
              onClick={() => onGo(spreadOfPage(page))}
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
              aria-label={`Name ${defaultPageName(page)}`}
              onClick={() => setEditing(page)}
            >
              ✎
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <Modal title="Choose a page" onClose={onClose} width={640} closeButton>
      <div className="overview" style={{ '--cols': collection.cols } as React.CSSProperties}>
        {Array.from({ length: collection.pages }, (_, page) => tile(page))}
      </div>
    </Modal>
  );
}
