import { GAMES } from '../games/registry';
import type { Game } from '../games/types';

/** First screen: choose the game. */
export function Hub({ onSelect }: { onSelect: (game: Game) => void }) {
  return (
    <div className="screen">
      <header className="topbar">
        <h1>Choose a game</h1>
      </header>
      <main className="tile-grid">
        {GAMES.map((g) => (
          <div
            key={g.id}
            className="tile"
            tabIndex={0}
            role="button"
            aria-label={`Open ${g.name}`}
            onClick={() => onSelect(g)}
            onKeyDown={(e) => e.key === 'Enter' && onSelect(g)}
          >
            <div className="cover game" style={{ backgroundImage: `url(${g.tile})` }} />
          </div>
        ))}
      </main>
    </div>
  );
}
