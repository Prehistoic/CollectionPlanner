import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';
import { isDesktop } from './storage/files';
import { disableNativeContextMenu } from './ui/contextMenu';
import { showWindow } from './ui/showWindow';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (isDesktop()) {
  disableNativeContextMenu();
  void showWindow();
}
