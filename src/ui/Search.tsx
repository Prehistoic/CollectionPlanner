import { useDeferredValue, useMemo, useState } from 'react';
import { clearSlot } from '../core/binder';
import { searchCards, type SearchIndex } from '../core/search';
import type { Card, Collection } from '../core/types';
import { CardView } from './CardView';

const LANGS = ['EN', 'JP', 'CN', 'FR'];
const CHUNK = 120;

interface Props {
  index: SearchIndex;
  collection: Collection;
  onChange: (c: Collection) => void;
  onHover: (e: React.MouseEvent | null, card: Card) => void;
}

export function Search({ index, collection, onChange, onHover }: Props) {
  const [query, setQuery] = useState('');
  const [langs, setLangs] = useState<string[]>([]);
  const [shown, setShown] = useState(CHUNK);
  const [over, setOver] = useState(false);
  const deferred = useDeferredValue(query);
  const results = useMemo(() => searchCards(index, deferred, langs), [index, deferred, langs]);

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
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setShown(CHUNK);
        }}
      />
      <div className="chips">
        {LANGS.map((l) => (
          <button
            key={l}
            className={langs.includes(l) ? 'chip on' : 'chip'}
            onClick={() => {
              setLangs((cur) => (cur.includes(l) ? cur.filter((x) => x !== l) : [...cur, l]));
              setShown(CHUNK);
            }}
          >
            {l}
          </button>
        ))}
        {results.length > 0 && <span className="muted grow right">{results.length} cards</span>}
      </div>
      <div
        className="results"
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.scrollTop + el.clientHeight > el.scrollHeight - 400) setShown((n) => n + CHUNK);
        }}
      >
        {results.slice(0, shown).map((card) => (
          <CardView
            key={card.id}
            card={card}
            draggable
            onHover={onHover}
            onDragStart={(e) => {
              e.dataTransfer.setData('text/card', card.id);
              e.dataTransfer.effectAllowed = 'copy';
            }}
          />
        ))}
      </div>
    </aside>
  );
}
