import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './ui/styles/index.css';
import { applyAppearance } from './ui/appearance';
import { getDB } from './data/db';
import { DEFAULT_SETTINGS, getSettings } from './data/settingsRepo';
import { setupUpdates } from './platform/updates';

setupUpdates();

const render = () =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );

// El color y el modo elegidos se aplican antes de dibujar, para que la app no cambie de golpe al abrirse.
getSettings(getDB())
  .catch(() => DEFAULT_SETTINGS)
  .then(applyAppearance)
  .finally(render);
