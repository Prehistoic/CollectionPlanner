import {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react';
import { clearSlot } from '../core/binder';
import { gridGeometry, visibleRows } from '../core/virtual';
import { isActive, NO_FILTERS, searchCards, type Filters, type SearchIndex } from '../core/search';
import type { ArtKind, Card, Collection } from '../core/types';
import type { Game } from '../games/types';
import { CardView } from './CardView';
import { afterDrag } from './drag';

const ART_FILTERS: { value: ArtKind; label: string; title: string }[] = [
  { value: 'standard', label: 'Standard', title: 'The base art of each card' },
  { value: 'alternate', label: 'Alt art', title: 'Alternate arts (parallels)' },
  { value: 'reprint', label: 'Reprint', title: 'Reprints in another product' },
];

interface Props {
  game: Game;
  index: SearchIndex;
  collection: Collection;
  onChange: (c: Collection) => void;
  onHover: (e: React.MouseEvent | null, card: Card) => void;
  /** A card was clicked: show its details. */
  onOpen: (card: Card) => void;
}

const toggle = (list: string[], v: string) =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

export const Search = memo(function Search({
  game,
  index,
  collection,
  onChange,
  onHover,
  onOpen,
}: Props) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [view, setView] = useState({ scrollTop: 0, width: 0, height: 0 });
  const grid = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);
  const deferred = useDeferredValue(filters);
  const results = useMemo(() => searchCards(index, deferred), [index, deferred]);
  // Only the rows near the view are rendered (see core/virtual.ts).
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const measure = () =>
      setView({
        scrollTop: el.scrollTop,
        width: el.clientWidth,
        height: el.clientHeight,
      });
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(el);
    return () => {
      el.removeEventListener('scroll', measure);
      observer?.disconnect();
    };
  }, []);
  // A new search starts at the top.
  useEffect(() => {
    if (grid.current) grid.current.scrollTop = 0;
  }, [results]);
  const { cols, rowHeight } = gridGeometry(view.width);
  const rows = Math.ceil(results.length / cols);
  const [first, end] = visibleRows(view.scrollTop, view.height, rowHeight, rows);

  const startDrag = useCallback((e: DragEvent, card: Card) => {
    e.dataTransfer.setData('text/card', card.id);
    e.dataTransfer.effectAllowed = 'copy';
  }, []);
  const open = useCallback(
    (_: unknown, card: Card) => {
      onHover(null, card);
      onOpen(card);
    },
    [onHover, onOpen],
  );
  const update = (patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
  };

  return (
    <aside
      className={`search${over ? ' over' : ''}`}
      // Dropping a card taken from the binder onto the search panel removes it.
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('text/slot')) {
          e.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        setOver(false);
        const from = e.dataTransfer.getData('text/slot');
        if (from !== '') {
          e.preventDefault();
          afterDrag(() => onChange(clearSlot(collection, Number(from))));
        }
      }}
    >
      <input
        type="search"
        placeholder="Search a card (name or number, e.g. Perona, OP01-077)"
        value={filters.query}
        onChange={(e) => update({ query: e.target.value })}
      />
      <div className="filters">
        <select
          value={filters.set}
          onChange={(e) => update({ set: e.target.value })}
          aria-label="Set"
        >
          <option value="">All sets</option>
          {index.sets.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={filters.type}
          onChange={(e) => update({ type: e.target.value })}
          aria-label="Type"
        >
          <option value="">All types</option>
          {game.types.map((t) => (
            <option key={t} value={t}>
              {t === 'DON' ? 'DON!!' : t}
            </option>
          ))}
        </select>
        <select
          value={filters.rarity}
          onChange={(e) => update({ rarity: e.target.value })}
          aria-label="Rarity"
        >
          <option value="">All rarities</option>
          {game.rarities.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>
      <div className="filters">
        <div className="colors">
          {game.colors.map((c) => (
            <button
              key={c.name}
              className={filters.colors.includes(c.name) ? 'color on' : 'color'}
              style={{ background: c.hex }}
              title={c.name}
              aria-label={c.name}
              aria-pressed={filters.colors.includes(c.name)}
              onClick={() => update({ colors: toggle(filters.colors, c.name) })}
            />
          ))}
        </div>
        <div className="chips">
          {ART_FILTERS.map((a) => (
            <button
              key={a.value}
              className={filters.art === a.value ? 'chip on' : 'chip'}
              aria-pressed={filters.art === a.value}
              title={a.title}
              onClick={() => update({ art: filters.art === a.value ? '' : a.value })}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>
      <div className="row">
        <span className="muted">{isActive(filters) ? `${results.length} cards` : ''}</span>
        <div className="grow" />
        {isActive(filters) && (
          <button
            className="link"
            onClick={() => {
              setFilters(NO_FILTERS);
            }}
          >
            Clear
          </button>
        )}
      </div>
      <div className="results" ref={grid}>
        {/* The rows above and below the rendered ones are replaced by padding. */}
        <div
          className="results-grid"
          style={{ paddingTop: first * rowHeight, paddingBottom: (rows - end) * rowHeight }}
        >
          {results.slice(first * cols, end * cols).map((card) => (
            <CardView
              key={card.id}
              card={card}
              draggable
              onHover={onHover}
              onDragStart={startDrag}
              onClick={open}
            />
          ))}
        </div>
      </div>
    </aside>
  );
});
