import { useDeferredValue, useMemo, useState } from 'react';
import { clearSlot } from '../core/binder';
import { isActive, NO_FILTERS, searchCards, type Filters, type SearchIndex } from '../core/search';
import type { Card, Collection } from '../core/types';
import type { Game } from '../games/types';
import { CardView } from './CardView';

const CHUNK = 90;

interface Props {
  game: Game;
  index: SearchIndex;
  collection: Collection;
  onChange: (c: Collection) => void;
  onHover: (e: React.MouseEvent | null, card: Card, lang: string) => void;
}

const toggle = (list: string[], v: string) =>
  list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

export function Search({ game, index, collection, onChange, onHover }: Props) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [shown, setShown] = useState(CHUNK);
  const [over, setOver] = useState(false);
  const deferred = useDeferredValue(filters);
  const results = useMemo(
    () => searchCards(index, deferred, game.versions),
    [index, deferred, game],
  );
  const update = (patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setShown(CHUNK);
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
          onChange(clearSlot(collection, Number(from)));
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
              {t}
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
          {game.languages.map((l) => (
            <button
              key={l}
              className={filters.language === l ? 'chip on' : 'chip'}
              aria-pressed={filters.language === l}
              title={`Show the ${l} versions`}
              onClick={() => update({ language: filters.language === l ? '' : l })}
            >
              {l}
            </button>
          ))}
        </div>
      </div>
      <div className="row">
        <span className="muted">{isActive(filters) ? `${results.length} cards` : ''}</span>
        {filters.language && filters.language !== 'EN' && (
          <span className="muted" title="TCGplayer only sells the English cards">
            · no price in {filters.language}
          </span>
        )}
        <div className="grow" />
        {isActive(filters) && (
          <button
            className="link"
            onClick={() => {
              setFilters(NO_FILTERS);
              setShown(CHUNK);
            }}
          >
            Clear
          </button>
        )}
      </div>
      <div
        className="results"
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.scrollTop + el.clientHeight > el.scrollHeight - 400) setShown((n) => n + CHUNK);
        }}
      >
        {results.slice(0, shown).map(({ card, lang }) => (
          <CardView
            key={`${card.id}:${lang}`}
            card={card}
            lang={lang}
            src={game.imageFor(card, lang)}
            draggable
            onHover={onHover}
            onDragStart={(e) => {
              e.dataTransfer.setData('text/card', card.id);
              e.dataTransfer.setData('text/lang', lang);
              e.dataTransfer.effectAllowed = 'copy';
            }}
          />
        ))}
      </div>
    </aside>
  );
}
