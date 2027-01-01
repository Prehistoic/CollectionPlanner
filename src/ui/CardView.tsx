import { useState, type DragEventHandler, type MouseEventHandler } from 'react';
import type { Card } from '../core/types';

interface Props {
  card: Card;
  /** Language version shown. */
  lang: string;
  /** Picture of that version; may not exist, then the print's own picture is shown. */
  src: string;
  draggable?: boolean;
  onDragStart?: DragEventHandler;
  onContextMenu?: MouseEventHandler;
  onHover?: (e: React.MouseEvent | null, card: Card, lang: string) => void;
}

/** A whole card picture. A version without a scan shows the print's own picture, marked as such. */
export function CardView({
  card,
  lang,
  src,
  draggable,
  onDragStart,
  onContextMenu,
  onHover,
}: Props) {
  // 0: the version's picture, 1: the print's own picture, 2: the official site's picture
  const [stage, setStage] = useState(0);
  const shown = stage === 0 ? src : stage === 1 ? card.image : (card.sourceImage ?? card.image);
  const approximate = lang !== card.language && stage > 0;
  return (
    <div
      className={approximate ? 'card approx' : 'card'}
      draggable={draggable}
      onDragStart={(e) => {
        onHover?.(null, card, lang);
        onDragStart?.(e);
      }}
      onContextMenu={onContextMenu}
      onMouseEnter={(e) => onHover?.(e, card, lang)}
      onMouseMove={(e) => onHover?.(e, card, lang)}
      onMouseLeave={() => onHover?.(null, card, lang)}
    >
      <img
        src={shown}
        alt={card.name}
        loading="lazy"
        draggable={false}
        onError={() => setStage((s) => Math.min(s + 1, 2))}
      />
      {lang !== 'EN' && (
        <span
          className="lang"
          title={approximate ? `No ${lang} scan: showing the ${card.language} picture` : undefined}
        >
          {approximate ? `${lang} · ${card.language} art` : lang}
        </span>
      )}
    </div>
  );
}
