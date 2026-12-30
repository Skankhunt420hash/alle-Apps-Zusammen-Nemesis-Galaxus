import '@fontsource-variable/archivo/index.css';
import '@fontsource-variable/unbounded/index.css';
import './stil.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { nativ } from './plattform';
import { lade, VORSCHAU } from './speicher';
void lade().then(() => createRoot(document.getElementById('root')!).render(<App />));
if (!VORSCHAU && !nativ && import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(async r => r.active?.postMessage(await (await fetch('./dateien.json')).json())).catch(() => {});
