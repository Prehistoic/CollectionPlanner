import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { tooltipLines } from '../core/binder';
import type { Card, Prices } from '../core/types';

/**
 * Hover tooltip for cards: name, set / rarity / language, then the TCGplayer lowest price.
 * The position is written straight to the element, so moving the mouse over a card does not
 * re-render anything: only entering another card does.
 */
export function useCardTooltip(prices: Prices) {
  const [card, setCard] = useState<Card | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: 0, y: 0 });

  const place = useCallback(() => {
    const el = box.current;
    if (!el) return;
    el.style.left = `${Math.min(pos.current.x + 16, window.innerWidth - 230)}px`;
    el.style.top = `${Math.min(pos.current.y + 16, window.innerHeight - 110)}px`;
  }, []);

  const onHover = useCallback(
    (e: MouseEvent | null, next: Card) => {
      if (!e) return setCard(null);
      pos.current = { x: e.clientX, y: e.clientY };
      setCard(next); // the same card: React skips the render
      place();
    },
    [place],
  );
  useLayoutEffect(place, [card, place]);

  const lines = useMemo(() => card && tooltipLines(card, prices[card.id]), [card, prices]);
  const element = lines && (
    <div className="tooltip" ref={box}>
      {lines.map((l, i) =>
        l ? (
          <div key={i} className={i === 0 ? 'tip-name' : i === lines.length - 1 ? 'tip-price' : ''}>
            {l}
          </div>
        ) : (
          <div key={i} className="tip-gap" />
        ),
      )}
    </div>
  );
  return { onHover, element };
}
