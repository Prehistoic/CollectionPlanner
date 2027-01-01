import { useState } from 'react';
import { tooltipLines } from '../core/binder';
import type { Card } from '../core/types';
import { Modal } from './dialog';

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
  return (
    <Modal title={name} onClose={onClose} width="auto" closeButton>
      <div className="card-modal">
        <img
          src={failed && card.sourceImage ? card.sourceImage : card.image}
          alt={card.name}
          onError={() => setFailed(true)}
        />
        <div className="card-info">
          <div className="muted">{meta}</div>
          <div className="tip-price">{priceLine}</div>
        </div>
      </div>
    </Modal>
  );
}
