import { memo, useState, type DragEvent, type MouseEvent, type MouseEventHandler } from 'react';
import type { Card } from '../core/types';

interface Props {
  card: Card;
  draggable?: boolean;
  onDragStart?: (e: DragEvent, card: Card) => void;
  onClick?: (e: MouseEvent, card: Card) => void;
  onContextMenu?: MouseEventHandler;
  onHover?: (e: React.MouseEvent | null, card: Card) => void;
}

/** A whole card picture; falls back to the official site's picture when the database's fails. */
export const CardView = memo(function CardView({
  card,
  draggable,
  onDragStart,
  onClick,
  onContextMenu,
  onHover,
}: Props) {
  const [failed, setFailed] = useState(false);
  const src = failed && card.sourceImage ? card.sourceImage : card.image;
  return (
    <div
      className="card"
      draggable={draggable}
      onDragStart={(e) => {
        onHover?.(null, card);
        onDragStart?.(e, card);
      }}
      onClick={(e) => onClick?.(e, card)}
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
});
