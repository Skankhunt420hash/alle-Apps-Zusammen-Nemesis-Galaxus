// Alles liegt auf dem Gerät (IndexedDB). Kein Konto, kein Server.
import { createStore, get, set } from 'idb-keyval';
import { useSyncExternalStore } from 'react';
import { STAMM } from './core/dna';
import { pruefe, type Lizenz } from './core/lizenz';
import { heute, leereSchritte, type Daten, type Firma } from './core/typen';

export const VORSCHAU = import.meta.env.MODE === 'vorschau';
export const LEER = (): Daten => ({ v: 1, start: false, agenten: STAMM(), firmen: [], erinnerungen: [], skills: [], ki: { openrouter: '', groq: '', gemini: '', limit: 1, nurGratis: false }, ausgabe: { tag: '', usd: 0, gesamt: 0 }, siege: {}, verbraucht: 0, lizenz: '', chats: {} });
const db = (() => { try { return createStore('nemesis-empire', 'daten'); } catch { return null; } })();
let daten = LEER(), lizenz: Lizenz | null = null, dauerhaft = true, uhr = 0;
const hoerer = new Set<() => void>(); const melde = () => hoerer.forEach(f => f()); const abo = (f: () => void) => { hoerer.add(f); return () => { hoerer.delete(f); }; };
const schreibe = async () => { clearTimeout(uhr); uhr = 0; try { if (!db) throw 0; await set('daten', daten, db); if (!dauerhaft) { dauerhaft = true; melde(); } } catch { if (dauerhaft) { dauerhaft = false; melde(); } } };
addEventListener('pagehide', () => { if (uhr) void schreibe(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && uhr) void schreibe(); });

/** Läuft beim Start noch etwas laut Speicher, wurde die App mitten in der Mission beendet. */
const wach = (f: Firma): Firma => ({ ...f, schritte: Object.fromEntries(Object.entries({ ...leereSchritte(), ...f.schritte }).map(([k, s]) => [k, s.stand === 'laeuft' ? { ...s, stand: 'wartet' } : s])) as Firma['schritte'] });
const ergaenze = (r: any): Daten => { const l = LEER(); return { ...l, ...r, ki: { ...l.ki, ...r?.ki }, ausgabe: { ...l.ausgabe, ...r?.ausgabe }, agenten: r?.agenten?.length ? r.agenten : l.agenten, firmen: (r?.firmen ?? []).map(wach) }; };
export async function lade() { try { const r = db && await get('daten', db); if (r) daten = ergaenze(r); navigator.storage?.persist?.().catch(() => {}); } catch { dauerhaft = false; } lizenz = daten.lizenz ? await pruefe(daten.lizenz) : null; melde(); }
export function aendere(f: (d: Daten) => Daten) { daten = f(daten); melde(); if (!uhr) uhr = window.setTimeout(schreibe, 250); }
export const aendereFirma = (id: string, f: (x: Firma) => Firma) => aendere(d => ({ ...d, firmen: d.firmen.map(x => x.id === id ? f(x) : x) }));
export const jetzt = () => daten;
export const useDaten = () => useSyncExternalStore(abo, () => daten);
export const useLizenz = () => useSyncExternalStore(abo, () => lizenz);
export const useDauerhaft = () => useSyncExternalStore(abo, () => dauerhaft);
export const istPro = () => VORSCHAU || !!lizenz && lizenz.b >= heute();
export async function setzeLizenz(code: string) { const l = await pruefe(code); if (!l) return null; lizenz = l; aendere(d => ({ ...d, lizenz: code.replace(/\s/g, ''), ki: l.k ? { ...d.ki, openrouter: l.k } : d.ki })); return l; }
/** Schlüssel und Lizenz bleiben draussen, weil Sicherungen oft per Mail verschickt werden. */
export const sicherung = () => JSON.stringify({ app: 'nemesis-empire', daten: { ...daten, ki: { ...daten.ki, openrouter: '', groq: '', gemini: '' }, lizenz: '' } });
export function wiederherstellen(t: string) { let r: any; try { r = JSON.parse(t); } catch { /* unten */ } const d = r?.daten; if (r?.app !== 'nemesis-empire' || !Array.isArray(d?.firmen) || !Array.isArray(d?.agenten)) throw new Error('Das ist keine Sicherung von NEMESIS EMPIRE.'); aendere(a => ({ ...ergaenze(d), ki: a.ki, lizenz: a.lizenz, ausgabe: a.ausgabe, verbraucht: Math.max(a.verbraucht, Number(d.verbraucht) || 0), start: true })); }
export function allesLoeschen() { aendere(d => ({ ...LEER(), lizenz: d.lizenz, ki: d.ki, ausgabe: d.ausgabe, verbraucht: d.verbraucht, start: true })); }
