import { useState, type CSSProperties } from 'react';
import { GAMES } from '../games/registry';
import type { Game } from '../games/types';
import { isDesktop } from '../storage/files';
import { checkNow } from './updates';

/** First screen: choose the game (same layout as AlmanaTCG's home). */
export function Hub({ onSelect }: { onSelect: (game: Game) => void }) {
  const [status, setStatus] = useState('');
  return (
    <div className="screen">
      <header className="topbar">
        <b>Games</b>
      </header>
      <div className="content-scroll">
        <div className="page">
          <h1 style={{ marginBottom: 6 }}>Collection Planner</h1>
          <p className="muted" style={{ marginBottom: 24 }}>
            Choose a game to plan your binders and see what your collection will look like.
          </p>
          <div className="tiles">
            {GAMES.map((g) => (
              <div
                key={g.id}
                className="game-tile"
                role="button"
                tabIndex={0}
                aria-label={`Open ${g.name}`}
                style={
                  {
                    '--tile-image': `linear-gradient(to top, #000c 0%, #0000 55%), url(${g.tile})`,
                  } as CSSProperties
                }
                onClick={() => onSelect(g)}
                onKeyDown={(e) => e.key === 'Enter' && onSelect(g)}
              >
                <h2>{g.name}</h2>
              </div>
            ))}
          </div>
          <p className="muted hub-version">
            Version {__APP_VERSION__}
            {isDesktop() && (
              <>
                {' · '}
                <button className="link" onClick={async () => setStatus(await checkNow())}>
                  Check for updates
                </button>
                {status && ` ${status}`}
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
