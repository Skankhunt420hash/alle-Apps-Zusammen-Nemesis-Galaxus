import '@fontsource-variable/archivo/wdth.css';
import './stil.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { aendere, jetzt, lade } from './speicher';
import { demo } from './core/demo';
import { nativ } from './plattform';

export const VORSCHAU = import.meta.env.MODE === 'vorschau';
lade().then(() => {
  if (VORSCHAU && !jetzt().eingerichtet) aendere(demo);
  createRoot(document.getElementById('root')!).render(<App />);
});
if (!VORSCHAU && !nativ && import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(async r => r.active?.postMessage(await (await fetch('./dateien.json')).json())).catch(() => {});
