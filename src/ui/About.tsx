import { useState } from 'react';
import { Modal } from './dialog';
import { openExternal } from './external';
import { checkNow } from './updates';

export const REPO_URL = 'https://github.com/Prehistoic/CollectionPlanner';

/** The "About" button of the top bar and its dialog: version, repository and update check. */
export function About() {
  const [open, setOpen] = useState(false);
  const [updateStatus, setUpdateStatus] = useState('');
  return (
    <>
      <button onClick={() => setOpen(true)}>About</button>
      {open && (
        <Modal title="About CollectionPlanner" onClose={() => setOpen(false)} width={440}>
          <p className="modal-message">
            Plan your trading card collection in binders and see what it will look like.
          </p>
          <div className="about-grid">
            <span className="muted">Version</span>
            <span>{__APP_VERSION__}</span>
            <span className="muted">Repository</span>
            <a
              href={REPO_URL}
              onClick={(e) => {
                e.preventDefault();
                void openExternal(REPO_URL);
              }}
            >
              {REPO_URL.replace('https://', '')}
            </a>
          </div>
          {updateStatus && <p className="hint">{updateStatus}</p>}
          <div className="modal-actions">
            <button onClick={() => void checkNow().then(setUpdateStatus)}>Check for updates</button>
            <div className="grow" />
            <button className="primary" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
