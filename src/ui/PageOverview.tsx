import { useState } from 'react';
import {
  MAX_PAGE_NAME,
  defaultPageName,
  insertionTarget,
  pageFilled,
  pageTitle,
  spreadOfPage,
} from '../core/binder';
import { edgeScroll } from '../core/scroll';
import type { Collection } from '../core/types';
import { Modal } from './dialog';

/**
 * Every page as a small map of its pockets; choosing one opens the binder there. A page can be
 * given a name (the pencil), which then replaces "Page 1". It moves with its arrows, or by
 * dragging its handle between two pages.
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
  /** The page being dragged, and the gap it would be dropped in (before page `gap`, from 0). */
  const [dragging, setDragging] = useState<number | null>(null);
  const [gap, setGap] = useState<number | null>(null);
  const pockets = collection.cols * collection.rows;
  const commit = (page: number, name: string) => {
    onRename(page, name);
    setEditing(null);
  };

  const endDrag = () => {
    setDragging(null);
    setGap(null);
  };
  /** A gap is shown only where dropping would move the page. */
  const showGap = (position: number) =>
    dragging !== null && gap === position && insertionTarget(dragging, position) !== dragging;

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
        className={`overview-page${showGap(page) ? ' gap-before' : ''}${showGap(page + 1) ? ' gap-after' : ''}`}
        onDragOver={(e) => {
          if (!onMovePage || !e.dataTransfer.types.includes('text/page')) return;
          // The left half of a page is the gap before it, the right half the gap after it.
          const box = e.currentTarget.getBoundingClientRect();
          setGap(e.clientX < box.left + box.width / 2 ? page : page + 1);
        }}
      >
        {onMovePage && (
          <div className="overview-page-head">
            <span
              className="overview-handle"
              draggable
              title="Drag between two pages to move this page there"
              onDragStart={(e) => {
                e.dataTransfer.setData('text/page', String(page));
                e.dataTransfer.effectAllowed = 'move';
                setDragging(page);
                const box = e.currentTarget.closest('.overview-page');
                if (box) e.dataTransfer.setDragImage(box, 20, 20);
              }}
              onDragEnd={endDrag}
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
      <div
        className="overview"
        style={{ '--cols': collection.cols } as React.CSSProperties}
        onDragOver={(e) => {
          if (!onMovePage || !e.dataTransfer.types.includes('text/page')) return;
          e.preventDefault(); // allows the drop, also in the space between the pages
          const box = e.currentTarget.getBoundingClientRect();
          e.currentTarget.scrollTop += edgeScroll(e.clientY, box.top, box.bottom);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setGap(null);
        }}
        onDrop={(e) => {
          const from = e.dataTransfer.getData('text/page');
          if (from === '' || !onMovePage || gap === null) return;
          e.preventDefault();
          onMovePage(Number(from), insertionTarget(Number(from), gap));
          endDrag();
        }}
      >
        {Array.from({ length: collection.pages }, (_, page) => tile(page))}
      </div>
    </Modal>
  );
}
