// Alles liegt auf dem Gerät (IndexedDB). Kein Konto, kein Server.
// Drei Sicherungen gegen Datenverlust: Unlesbares wird nie überschrieben, Beschädigtes wird geflickt
// (das Original bleibt liegen), und drei Schattenkopien laufen im Hintergrund mit.
import { createStore, del, get, keys, set } from 'idb-keyval';
import { useSyncExternalStore } from 'react';
import { STAMM } from './core/dna';
import { notiere, repariere } from './core/doctor';
import { pruefe, type Lizenz } from './core/lizenz';
import { heute, type Daten, type Eintrag, type Firma } from './core/typen';

export const VORSCHAU = import.meta.env.MODE === 'vorschau';
export const LEER = (): Daten => ({ v: 1, start: false, agenten: STAMM(), firmen: [], erinnerungen: [], skills: [], ki: { openrouter: '', groq: '', gemini: '', limit: 1, nurGratis: false }, ausgabe: { tag: '', usd: 0, gesamt: 0 }, siege: {}, verbraucht: 0, lizenz: '', chats: {}, akte: [], doctor: { auto: true } });
const db = (() => { try { return createStore('nemesis-empire', 'daten'); } catch { return null; } })();
let daten = LEER(), lizenz: Lizenz | null = null, dauerhaft = true, uhr = 0;
/** Lesen fehlgeschlagen: ab dann wird nichts mehr geschrieben, damit die echten Daten nicht überschrieben werden. */
let gesperrt = false, schonen = false;
const hoerer = new Set<() => void>();
const melde = () => hoerer.forEach(f => f());
const abo = (f: () => void) => { hoerer.add(f); return () => { hoerer.delete(f); }; };
const warte = (ms: number) => new Promise(r => setTimeout(r, ms));
const hoechstens = <T>(p: Promise<T>, ms: number) => Promise.race([p, warte(ms).then(() => { throw new Error('Speicher antwortet nicht'); })]) as Promise<T>;

// ---------- Schreiben ----------
export const schreibe = async () => {
  clearTimeout(uhr); uhr = 0; if (gesperrt || !meins) return;
  try { if (!db) throw 0; await set('daten', daten, db); if (!dauerhaft) { dauerhaft = true; melde(); } void schatten(); }
  catch { if (dauerhaft) { dauerhaft = false; melde(); } }
};
addEventListener('pagehide', () => { if (uhr) void schreibe(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && uhr) void schreibe(); });

// ---------- Schattenkopien ----------
const FAECHER = { stunde: 36e5, tag: 72e6, woche: 5184e5 } as const; type Fach = keyof typeof FAECHER;
export type Schatten = { fach: Fach; am: number; firmen: number; agenten: number };
const alter: Partial<Record<Fach, number>> = {};
const lohnt = (d: Daten) => d.firmen.length > 0 || d.agenten.length > 8 || d.erinnerungen.length > 0;
export async function schatten(sofort = false): Promise<boolean> {
  if (!db || gesperrt || schonen && !sofort || !lohnt(daten)) return false; let neu = false;
  for (const f of Object.keys(FAECHER) as Fach[]) if (sofort && f === 'stunde' || Date.now() - (alter[f] ?? 0) > FAECHER[f]) { alter[f] = Date.now(); try { await set('schatten-' + f, { am: Date.now(), daten }, db); neu = true; } catch { alter[f] = 0; } }
  return neu;
}
const liesSchatten = async (f: Fach): Promise<{ am: number; daten: any } | null> => { try { const r = db && await hoechstens(get('schatten-' + f, db), 6000); return r?.daten ? r : null; } catch { return null; } };
export async function schattenListe(): Promise<Schatten[]> { const l: Schatten[] = []; for (const f of Object.keys(FAECHER) as Fach[]) { const r = await liesSchatten(f); if (r) l.push({ fach: f, am: Number(r.am) || 0, firmen: r.daten.firmen?.length ?? 0, agenten: r.daten.agenten?.length ?? 0 }); } return l.sort((a, b) => b.am - a.am); }
/** Holt eine Schattenkopie zurück. Schlüssel, Freischaltung und Ausgaben von heute bleiben, wie sie sind. */
export async function holeSchatten(f: Fach) {
  const r = await liesSchatten(f); if (!r) throw new Error('Diese Kopie ist nicht lesbar.'); const x = repariere(r.daten, LEER).daten;
  // Der jetzige Stand wandert dafür in die Stundenkopie, damit auch dieser Schritt umkehrbar ist.
  if (f !== 'stunde') await schatten(true); aendere(a => ({ ...x, ki: a.ki, lizenz: a.lizenz, ausgabe: a.ausgabe, verbraucht: Math.max(a.verbraucht, x.verbraucht), akte: notiere(a.akte, 'geheilt', 'Schattenkopie zurückgeholt', `Stand vom ${new Date(r.am).toLocaleString('de-CH')}`) }));
}

// ---------- Laden ----------
/** Missionen, die beim letzten Mal mitten im Flug beendet wurden. */
export let unterbrochen: string[] = [];
export async function lade() {
  let roh: any, kaputt = !db;
  for (let i = 0; db && i < 2; i++) try { roh = await hoechstens(get('daten', db), 6000); kaputt = false; break; } catch { kaputt = true; await warte(250); }
  if (kaputt) { gesperrt = true; dauerhaft = false; }
  else {
    for (const s of await schattenListe()) alter[s.fach] = s.am;
    const heil = (x: any) => !!x && typeof x === 'object' && Array.isArray(x.firmen) && Array.isArray(x.agenten);
    if (!heil(roh) && (roh !== undefined || Object.keys(alter).length)) {
      const s = (await schattenListe())[0]; if (roh !== undefined) await set('kaputt', { am: Date.now(), daten: roh }, db!).catch(() => {});
      if (s) { roh = (await liesSchatten(s.fach))!.daten; roh.akte = notiere(Array.isArray(roh.akte) ? roh.akte : [], 'geheilt', 'Der Hauptspeicher war beschädigt', `Aus der Schattenkopie vom ${new Date(s.am).toLocaleString('de-CH')} zurückgeholt`); }
    }
    if (roh !== undefined) {
      unterbrochen = Array.isArray(roh?.firmen) ? roh.firmen.filter((f: any) => Object.values(f?.schritte ?? {}).some((s: any) => s?.stand === 'laeuft')).map((f: any) => f.id) : [];
      const r = repariere(roh, LEER); daten = r.daten;
      if (r.befunde.length) { schonen = r.verlust; if (r.verlust) await set('kaputt', { am: Date.now(), daten: roh }, db!).catch(() => {}); akte('geheilt', r.befunde.length === 1 ? 'Ein beschädigter Eintrag' : `${r.befunde.length} beschädigte Einträge`, r.befunde.join(' ')); }
    }
    navigator.storage?.persist?.().catch(() => {});
  }
  lizenz = daten.lizenz ? await pruefe(daten.lizenz) : null; melde();
}

// ---------- Nur ein Fenster schreibt ----------
let meins = true, gibFrei: (() => void) | null = null; const abgaben = new Set<() => void>();
export const beiAbgabe = (f: () => void) => { abgaben.add(f); };
export const useMeins = () => useSyncExternalStore(abo, () => meins);
const funk = 'BroadcastChannel' in globalThis && !VORSCHAU ? (() => { try { return new BroadcastChannel('nemesis-empire'); } catch { return null; } })() : null;
const raus = () => { if (!meins) return; abgaben.forEach(f => f()); void schreibe().finally(() => { meins = false; gibFrei?.(); gibFrei = null; melde(); }); };
if (funk) funk.onmessage = e => { if (e.data === 'gib-ab' && gibFrei) raus(); };
const belege = (steal = false) => new Promise<boolean>(ok => {
  if (VORSCHAU || !navigator.locks) return ok(true); const c = new AbortController(), t = setTimeout(() => c.abort(), 1500); let hatte = false;
  navigator.locks.request('nemesis-empire', steal ? { steal } : { signal: c.signal }, () => { clearTimeout(t); hatte = true; ok(true); return new Promise<void>(r => { gibFrei = r; }); })
    .catch((e: any) => { if (hatte) { gibFrei = null; meins = false; abgaben.forEach(f => f()); melde(); } else ok(e?.name !== 'AbortError'); });
});
export async function starteSpeicher() { meins = await belege(); await lade(); }
export async function uebernimm() { funk?.postMessage('gib-ab'); if (!await belege()) await belege(true); meins = true; await lade(); }

// ---------- Zugriff ----------
export function aendere(f: (d: Daten) => Daten) { daten = f(daten); melde(); if (!uhr) uhr = window.setTimeout(schreibe, 250); }
export const aendereFirma = (id: string, f: (x: Firma) => Firma) => aendere(d => ({ ...d, firmen: d.firmen.map(x => x.id === id ? f(x) : x) }));
export const akte = (art: Eintrag['art'], was: string, tat: string) => aendere(d => ({ ...d, akte: notiere(d.akte, art, was, tat) }));
/** Flickt, was gerade im Speicher ist. Gibt die Befunde zurück. */
export function flicke() { const r = repariere(daten, LEER); if (r.befunde.length) { const laeuft = new Map(daten.firmen.map(f => [f?.id, f?.schritte])); aendere(() => ({ ...r.daten, firmen: r.daten.firmen.map(f => { const s = laeuft.get(f.id); return s ? { ...f, schritte: Object.fromEntries(Object.entries(f.schritte).map(([k, x]) => [k, (s as any)[k]?.stand === 'laeuft' ? (s as any)[k] : x])) as Firma['schritte'] } : f; }) })); } return r.befunde; }
export const jetzt = () => daten;
export const useDaten = () => useSyncExternalStore(abo, () => daten);
export const useLizenz = () => useSyncExternalStore(abo, () => lizenz);
export const useDauerhaft = () => useSyncExternalStore(abo, () => dauerhaft);
export const istPro = () => VORSCHAU || !!lizenz && lizenz.b >= heute();
export async function setzeLizenz(code: string) {
  const l = await pruefe(code); if (!l) return null; const alt = lizenz?.k; lizenz = l;
  // Ein selbst eingetragener Schlüssel bleibt. Nur ein leerer oder früher mitgelieferter wird ersetzt.
  aendere(d => ({ ...d, lizenz: code.replace(/\s/g, ''), ki: l.k && (!d.ki.openrouter || d.ki.openrouter === alt) ? { ...d.ki, openrouter: l.k } : d.ki })); return l;
}
/** Schreibt, liest zurück, räumt auf. Der einzige ehrliche Beweis, dass Speichern geht. */
export async function schreibprobe() { if (!db || gesperrt) return false; try { const x = String(Date.now()); await hoechstens(set('probe', x, db), 4000); const ok = await hoechstens(get('probe', db), 4000) === x; await del('probe', db); return ok; } catch { return false; } }

// ---------- Spielstände der gebauten Apps ----------
const staende = new Map<string, Record<string, string>>(), offen = new Map<string, number>();
export async function spielstand(id: string): Promise<Record<string, string>> { if (!staende.has(id)) { let r: any; try { r = db && await hoechstens(get('spiel-' + id, db), 4000); } catch { /* dann eben leer */ } if (!staende.has(id)) staende.set(id, r && typeof r === 'object' ? r : {}); } return staende.get(id)!; }
export function merkeSpielstand(id: string, d: Record<string, string>) { staende.set(id, d); clearTimeout(offen.get(id)); offen.set(id, window.setTimeout(() => { if (db && !gesperrt && meins) void set('spiel-' + id, d, db).catch(() => {}); }, 300)); }
export function vergissSpielstand(id: string) { clearTimeout(offen.get(id)); staende.delete(id); if (db) void del('spiel-' + id, db).catch(() => {}); }

// ---------- Sicherung ----------
/** Schlüssel und Lizenz bleiben draussen, weil Sicherungen oft per Mail verschickt werden. */
export const sicherung = () => JSON.stringify({ app: 'nemesis-empire', daten: { ...daten, ki: { ...daten.ki, openrouter: '', groq: '', gemini: '' }, lizenz: '' } });
export async function wiederherstellen(t: string) {
  let r: any; try { r = JSON.parse(t); } catch { /* unten */ } const d = r?.daten;
  if (r?.app !== 'nemesis-empire' || !Array.isArray(d?.firmen) || !Array.isArray(d?.agenten)) throw new Error('Das ist keine Sicherung von NEMESIS EMPIRE.');
  await schatten(true); const x = repariere(d, LEER);
  aendere(a => ({ ...x.daten, ki: a.ki, lizenz: a.lizenz, ausgabe: a.ausgabe, verbraucht: Math.max(a.verbraucht, x.daten.verbraucht), start: true, akte: x.befunde.length ? notiere(x.daten.akte, 'geheilt', 'Sicherung war beschädigt', x.befunde.join(' ')) : x.daten.akte }));
}
export async function allesLoeschen() {
  aendere(d => ({ ...LEER(), lizenz: d.lizenz, ki: d.ki, ausgabe: d.ausgabe, verbraucht: d.verbraucht, start: true })); staende.clear(); for (const k of Object.keys(alter)) delete alter[k as Fach];
  if (db) for (const k of await keys(db)) if (k !== 'daten') await del(k, db);
}
