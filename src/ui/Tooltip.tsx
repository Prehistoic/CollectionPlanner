import { useCallback, useState } from 'react';
import type { MouseEvent } from 'react';
import { priceFor, tooltipLines } from '../core/binder';
import type { Card, Prices } from '../core/types';

/** Hover tooltip for cards: name, set / rarity / language, then the TCGplayer lowest price. */
export function useCardTooltip(prices: Prices) {
  const [tip, setTip] = useState<{ lines: string[]; x: number; y: number } | null>(null);
  const onHover = useCallback(
    (e: MouseEvent | null, card: Card, lang: string) => {
      if (!e) return setTip(null);
      setTip({
        lines: tooltipLines(card, lang, priceFor(card, lang, prices)),
        x: e.clientX,
        y: e.clientY,
      });
    },
    [prices],
  );
  const element = tip && (
    <div
      className="tooltip"
      style={{
        left: Math.min(tip.x + 16, window.innerWidth - 230),
        top: Math.min(tip.y + 16, window.innerHeight - 110),
      }}
    >
      {tip.lines.map((l, i) =>
        l ? (
          <div
            key={i}
            className={i === 0 ? 'tip-name' : i === tip.lines.length - 1 ? 'tip-price' : ''}
          >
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
