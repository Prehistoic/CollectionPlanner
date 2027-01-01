import { useState } from 'react';
import { useCatalog } from './data/catalog';
import type { Game } from './games/types';
import { isDesktop } from './storage/files';
import { Collections } from './ui/Collections';
import { DialogHost } from './ui/dialog';
import { Hub } from './ui/Hub';
import { Planner } from './ui/Planner';
import { TitleBar } from './ui/TitleBar';
import { useStartupUpdate } from './ui/updates';

function GameScreen({ game, onExit }: { game: Game; onExit: () => void }) {
  const catalog = useCatalog(game);
  const [openId, setOpenId] = useState<string | null>(null);

  if (catalog.status === 'loading')
    return (
      <div className="splash">
        <img src="/logo.svg" alt="" width={72} height={72} />
        <p>{catalog.progress}</p>
      </div>
    );
  if (catalog.status === 'error')
    return (
      <div className="splash">
        <p className="bad">Could not load the card data.</p>
        <p className="muted">{catalog.message}</p>
        <div className="row">
          <button onClick={onExit}>Back</button>
          <button className="primary" onClick={catalog.retry}>
            Retry
          </button>
        </div>
      </div>
    );

  return openId ? (
    <Planner game={game} collectionId={openId} catalog={catalog} onBack={() => setOpenId(null)} />
  ) : (
    <Collections game={game} catalog={catalog} onOpen={setOpenId} onBack={onExit} />
  );
}

export function App() {
  const [game, setGame] = useState<Game | null>(null);
  useStartupUpdate();
  return (
    <div className="app">
      {isDesktop() && <TitleBar />}
      <div className="content">
        {game ? (
          <GameScreen key={game.id} game={game} onExit={() => setGame(null)} />
        ) : (
          <Hub onSelect={setGame} />
        )}
      </div>
      <DialogHost />
    </div>
  );
}
