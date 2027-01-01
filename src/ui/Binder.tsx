import { useEffect, useRef, useState } from 'react';
import {
  clearSlot,
  placeCard,
  spreadCount,
  spreadPages,
  swapSlots,
  pocketsPerPage,
} from '../core/binder';
import type { Card, Collection } from '../core/types';
import { nextZoom } from '../core/zoom';
import { CardView } from './CardView';

interface Props {
  collection: Collection;
  byId: Map<string, Card>;
  onChange: (c: Collection) => void;
  onHover: (e: React.MouseEvent | null, card: Card) => void;
}

export function Binder({ collection, byId, onChange, onHover }: Props) {
  const [spread, setSpread] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [over, setOver] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const total = spreadCount(collection.pages);
  const per = pocketsPerPage(collection);

  // Wheel zooms the binder. React registers wheel listeners as passive, so attach it by hand.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom((z) => nextZoom(z, e.deltaY));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // Drag the background to pan when zoomed in.
  const pan = useRef<{ x: number; y: number; left: number; top: number } | null>(null);

  const drop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setOver(null);
    const cardId = e.dataTransfer.getData('text/card');
    const from = e.dataTransfer.getData('text/slot');
    if (cardId && byId.has(cardId)) onChange(placeCard(collection, index, cardId));
    else if (from !== '') onChange(swapSlots(collection, Number(from), index));
  };

  const pages = spreadPages(spread, collection.pages);
  const go = (d: number) => setSpread((s) => Math.min(total - 1, Math.max(0, s + d)));

  return (
    <div
      className="binder-box"
      style={{ '--cols': collection.cols, '--zoom': zoom } as React.CSSProperties}
    >
      <button
        className="nav"
        aria-label="Previous pages"
        disabled={spread === 0}
        onClick={() => go(-1)}
      >
        ‹
      </button>
      <div
        className="binder-scroll"
        ref={scroller}
        onPointerDown={(e) => {
          const el = scroller.current;
          if (el && (e.target === el || e.target === el.firstElementChild)) {
            pan.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop };
          }
        }}
        onPointerMove={(e) => {
          const el = scroller.current;
          if (!pan.current || !el) return;
          el.scrollLeft = pan.current.left - (e.clientX - pan.current.x);
          el.scrollTop = pan.current.top - (e.clientY - pan.current.y);
        }}
        onPointerUp={() => (pan.current = null)}
        onPointerLeave={() => (pan.current = null)}
      >
        <div className="spread">
          {pages.map((p) => (
            <div className="page" key={p}>
              <div className="page-grid">
                {Array.from({ length: per }, (_, i) => {
                  const index = p * per + i;
                  const slot = collection.slots[index];
                  const card = slot && byId.get(slot.cardId);
                  return (
                    <div
                      key={index}
                      className={`slot${over === index ? ' over' : ''}`}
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
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/slot', String(index));
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            onChange(clearSlot(collection, index));
                          }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="page-no">{p + 1}</div>
            </div>
          ))}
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
      <div
        className="zoom-badge"
        onDoubleClick={() => setZoom(1)}
        title="Scroll to zoom, double-click to reset"
      >
        {Math.round(zoom * 100)}%
      </div>
    </div>
  );
}
