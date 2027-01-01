import { useEffect, useState } from 'react';
import { tooltipLines } from '../core/binder';
import type { Card } from '../core/types';

/** Details of a card: a large picture and the information shown when hovering it. */
export function CardDialog({
  card,
  price,
  onClose,
}: {
  card: Card;
  price: number | undefined;
  onClose: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const [name, meta, , priceLine] = tooltipLines(card, price);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog card-dialog" role="dialog" aria-modal="true" aria-label={name}>
        <button className="dialog-close" aria-label="Close" autoFocus onClick={onClose}>
          ×
        </button>
        <img
          src={failed && card.sourceImage ? card.sourceImage : card.image}
          alt={card.name}
          onError={() => setFailed(true)}
        />
        <div className="card-info">
          <h2>{name}</h2>
          <div className="muted">{meta}</div>
          <div className="tip-price">{priceLine}</div>
        </div>
      </div>
    </div>
  );
}
