import { useState, type DragEventHandler, type MouseEventHandler } from 'react';
import { imageUrl } from '../data/sources';
import type { Card } from '../core/types';

interface Props {
  card: Card;
  className?: string;
  draggable?: boolean;
  onDragStart?: DragEventHandler;
  onContextMenu?: MouseEventHandler;
  onHover?: (e: React.MouseEvent | null, card: Card) => void;
}

/** A card picture; falls back to the official site's picture when the database's fails. */
export function CardView({
  card,
  className = '',
  draggable,
  onDragStart,
  onContextMenu,
  onHover,
}: Props) {
  const [failed, setFailed] = useState(false);
  const src = failed && card.sourceImage ? card.sourceImage : imageUrl(card);
  return (
    <div
      className={`card ${className}`}
      draggable={draggable}
      onDragStart={(e) => {
        onHover?.(null, card);
        onDragStart?.(e);
      }}
      onContextMenu={onContextMenu}
      onMouseEnter={(e) => onHover?.(e, card)}
      onMouseMove={(e) => onHover?.(e, card)}
      onMouseLeave={() => onHover?.(null, card)}
    >
      <img
        src={src}
        alt={card.name}
        loading="lazy"
        draggable={false}
        onError={() => setFailed(true)}
      />
      {card.language !== 'EN' && <span className="lang">{card.language}</span>}
    </div>
  );
}
