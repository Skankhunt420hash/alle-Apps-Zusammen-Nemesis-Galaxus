// Alles liegt auf dem Gerät (IndexedDB). Kein Konto, kein Server.
import { createStore, get, set, del, entries, clear } from 'idb-keyval';
import { useSyncExternalStore } from 'react';
import { LEER, neueId, type Daten } from './core/typen';
import { pruefe, type Lizenz } from './core/lizenz';

const db = createStore('nemesis-meister', 'daten');
const fotoDb = createStore('nemesis-meister-fotos', 'fotos');
let daten: Daten = LEER, lizenz: Lizenz | null = null, dauerhaft = true;
const fotoRam = new Map<string, string>();
const hoerer = new Set<() => void>();
const melde = () => hoerer.forEach(f => f());
const abo = (f: () => void) => { hoerer.add(f); return () => hoerer.delete(f); };

const ergaenze = (r: any): Daten => ({ ...LEER, ...r, betrieb: { ...LEER.betrieb, ...r?.betrieb }, ki: { ...LEER.ki, ...r?.ki } });
let kette = Promise.resolve();
const schreibe = () => { const d = daten; kette = kette.then(() => set('daten', d, db)).then(() => { dauerhaft = true; }, () => { if (dauerhaft) { dauerhaft = false; melde(); } }); return kette; };

export async function lade() {
  try { const r = await get('daten', db); if (r) daten = ergaenze(r); navigator.storage?.persist?.().catch(() => {}); } catch { dauerhaft = false; }
  lizenz = daten.lizenz ? await pruefe(daten.lizenz) : null; melde();
}
export function aendere(f: (d: Daten) => Daten) { daten = f(daten); melde(); void schreibe(); }
export const jetzt = () => daten;
export const useDaten = () => useSyncExternalStore(abo, () => daten);
export const useLizenz = () => useSyncExternalStore(abo, () => lizenz);
export const useDauerhaft = () => useSyncExternalStore(abo, () => dauerhaft);
export async function setzeLizenz(code: string): Promise<Lizenz | null> {
  const l = await pruefe(code); if (!l) return null; lizenz = l;
  aendere(d => ({ ...d, lizenz: code.replace(/\s/g, ''), ki: l.k ? { ...d.ki, an: true, schluessel: l.k } : d.ki })); return l;
}

export async function fotoSpeichern(url: string) { const id = neueId(); fotoRam.set(id, url); try { await set(id, url, fotoDb); } catch { dauerhaft = false; melde(); } return id; }
export async function foto(id: string) { const r = fotoRam.get(id) ?? await get<string>(id, fotoDb).catch(() => undefined); if (r) fotoRam.set(id, r); return r; }
export async function fotoWeg(id: string) { fotoRam.delete(id); await del(id, fotoDb).catch(() => {}); }

export async function sicherung(): Promise<Blob> {
  const fotos = Object.fromEntries(await entries(fotoDb).catch(() => [...fotoRam]));
  // Der KI-Schlüssel bleibt draussen, weil Sicherungen oft per Mail verschickt werden.
  return new Blob([JSON.stringify({ app: 'nemesis-meister', daten: { ...daten, ki: { ...daten.ki, schluessel: '' }, lizenz: '' }, fotos })], { type: 'application/json' });
}
export async function wiederherstellen(text: string) {
  const r = JSON.parse(text);
  const d = r?.daten;
  if (r?.app !== 'nemesis-meister' || !d || ![d.kunden, d.offerten, d.rechnungen, d.leistungen].every(Array.isArray)) throw new Error('Das ist keine Sicherung von Nemesis Meister.');
  for (const [k, v] of Object.entries(r.fotos ?? {})) if (typeof v === 'string' && v.startsWith('data:image/')) { fotoRam.set(k, v); await set(k, v, fotoDb).catch(() => {}); }
  // Gratis-Zähler, Lizenz und Schlüssel dieses Geräts bleiben bestehen.
  aendere(alt => ({ ...ergaenze(d), lizenz: alt.lizenz, ki: alt.ki, verbraucht: Math.max(alt.verbraucht, Number(d.verbraucht) || 0) }));
}
export async function allesLoeschen(behalteLizenz = true) {
  await clear(fotoDb).catch(() => {}); fotoRam.clear();
  aendere(d => ({ ...LEER, lizenz: behalteLizenz ? d.lizenz : '', verbraucht: d.demo ? 0 : d.verbraucht, ki: d.ki }));
}
/** Verkleinert Kamerafotos auf max. 1280 px, damit Speicher und KI-Kosten klein bleiben. */
export async function verkleinern(datei: Blob, max = 1280, art = 'image/jpeg'): Promise<string> {
  const u = URL.createObjectURL(datei);
  try {
    const i = new Image(); i.src = u; await i.decode();
    const f = Math.min(1, max / Math.max(i.width, i.height)); const c = document.createElement('canvas');
    c.width = Math.round(i.width * f); c.height = Math.round(i.height * f); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height);
    return c.toDataURL(art, 0.82);
  } catch { throw new Error('Dieses Bild kann nicht gelesen werden. Bitte JPG oder PNG nehmen.'); } finally { URL.revokeObjectURL(u); }
}
