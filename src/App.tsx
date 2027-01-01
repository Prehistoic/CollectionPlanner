import { useState } from 'react';
import { useCatalog } from './data/catalog';
import { Collections } from './ui/Collections';
import { Planner } from './ui/Planner';

export function App() {
  const catalog = useCatalog();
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
        <button className="primary" onClick={() => location.reload()}>
          Retry
        </button>
      </div>
    );

  return openId ? (
    <Planner collectionId={openId} catalog={catalog} onBack={() => setOpenId(null)} />
  ) : (
    <Collections catalog={catalog} onOpen={setOpenId} />
  );
}
