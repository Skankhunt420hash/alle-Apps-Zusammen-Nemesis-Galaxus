// Verbindet Missionsmotor, KI und Speicher. Immer nur eine Mission gleichzeitig, der Autopilot reiht sie auf.
import { useSyncExternalStore } from 'react';
import { claude, direkt, KiFehler, tagesausgabe, type Quelle } from './core/ki';
import { merke } from './core/gehirn';
import { GRATIS } from './core/lizenz';
import { entwickle, fliege, type Umfeld } from './core/mission';
import { probe } from './core/probe';
import { VERBOTEN } from './core/prompts';
import { heute, leereSchritte, neueId, type Firma, type SchrittId } from './core/typen';
import { aendere, aendereFirma, istPro, jetzt, VORSCHAU } from './speicher';

type Lage = { firma: string; schritt: SchrittId | ''; text: string; auto: number; umbau: boolean };
let lage: Lage = { firma: '', schritt: '', text: '', auto: 0, umbau: false }, stop: AbortController | null = null, bild = 0; const h = new Set<() => void>();
const setz = (x: Partial<Lage>, sofort = true) => { lage = { ...lage, ...x }; if (sofort) h.forEach(f => f()); else if (!bild) bild = requestAnimationFrame(() => { bild = 0; h.forEach(f => f()); }); };
export const useLage = () => useSyncExternalStore(f => { h.add(f); return () => { h.delete(f); }; }, () => lage);

const buche = (usd: number) => aendere(d => ({ ...d, ausgabe: { tag: heute(), usd: tagesausgabe(d.ausgabe) + usd, gesamt: d.ausgabe.gesamt + usd } }));
const echte = direkt(() => ({ ki: jetzt().ki, siege: jetzt().siege, heute: tagesausgabe(jetzt().ausgabe) }), buche);
let sample: any = null;
export const kiBereit = () => !!sample || !!(jetzt().ki.openrouter || jetzt().ki.groq || jetzt().ki.gemini);
export const quelle: Quelle = a => sample ? claude(sample)(a) : echte(a);
if (VORSCHAU) (window as any).claude?.use?.('sample').then((s: any) => { sample = s; setz({}); }, () => {});

let wache: any; const wecke = async (an: boolean) => { try { if (an) wache = await (navigator as any).wakeLock?.request('screen'); else { await wache?.release(); wache = null; } } catch { /* nicht überall erlaubt */ } };
const umfeld = (q: Quelle): Umfeld => ({
  daten: jetzt, firma: aendereFirma, quelle: q, live: (_, s, t) => setz({ schritt: t ? s : lage.schritt, text: t.slice(-1400) }, false),
  gelernt: (id, l, skill) => { const f = jetzt().firmen.find(x => x.id === id); if (f?.beispiel) return; aendere(d => ({ ...d, erinnerungen: merke(d.erinnerungen, l.map(t => ({ text: t, art: 'lektion' as const, aus: f?.name ?? '' }))), skills: skill && !d.skills.some(k => k.name === skill.name) ? [...d.skills, skill].slice(-40) : d.skills })); },
  erfahrung: (ids, ep) => aendere(d => ({ ...d, agenten: d.agenten.map(a => ids.includes(a.id) ? { ...a, ep: a.ep + ep, missionen: a.missionen + 1 } : a) })), sieg: m => aendere(d => ({ ...d, siege: { ...d.siege, [m]: Math.min(5, (d.siege[m] ?? 0) + 1) } })),
});
const FARBEN = ['#ff5c38', '#c8ff2e', '#7fd4ff', '#ffb52e', '#ff9ec4', '#9ff0d0', '#f3e9c6', '#b9a5ff'];
export function gruende(auftrag: string, arena = false, beispiel = false): string {
  if (VERBOTEN.test(auftrag)) throw new KiFehler('Das bauen wir nicht: Täuschung und Datenklau sind tabu.');
  if (!beispiel && !istPro() && jetzt().verbraucht >= GRATIS) throw Object.assign(new KiFehler('Deine Gratis-Firmen sind aufgebraucht.'), { pro: true });
  const id = neueId(); const n = jetzt().firmen.length; const f: Firma = { id, name: 'Neue Welt', auftrag: auftrag.trim().slice(0, 1500), arena, am: Date.now(), beispiel, farbe: FARBEN[n % FARBEN.length], schritte: leereSchritte(), versionen: [], aktiv: 0 };
  aendere(d => ({ ...d, firmen: [...d.firmen, f], verbraucht: d.verbraucht + (beispiel ? 0 : 1) })); return id;
}
async function los<T>(id: string, tu: (s: AbortSignal) => Promise<T>, umbau = false): Promise<T> {
  if (lage.firma) throw new KiFehler('Es läuft schon eine Mission.'); stop = new AbortController(); setz({ firma: id, schritt: '', text: '', umbau }); void wecke(true);
  try { return await tu(stop.signal); } finally { stop = null; setz({ firma: '', schritt: '', text: '', umbau: false }); void wecke(false); }
}
export const starte = (id: string) => los(id, s => fliege(umfeld(jetzt().firmen.find(f => f.id === id)?.beispiel ? probe() : quelle), id, s));
export const baueUm = (id: string, wunsch: string) => { if (VERBOTEN.test(wunsch)) return Promise.reject(new KiFehler('Das bauen wir nicht.')); return los(id, s => entwickle(umfeld(quelle), id, wunsch, s), true); };
export const stoppe = () => { setz({ auto: 0 }); stop?.abort(); };
/** CEO-Autopilot: eine Firma nach der anderen. Stoppt bei Fehler, Limit oder Notaus. */
export async function autopilot(feld: string, anzahl: number, arena: boolean, fertig: (id: string) => void) {
  setz({ auto: anzahl }); try { while (lage.auto > 0) { const id = gruende(feld, arena); fertig(id); await starte(id); setz({ auto: Math.max(0, lage.auto - 1) }); } } finally { setz({ auto: 0 }); }
}
export function rede(system: string, verlauf: { role: 'user' | 'assistant'; content: string }[], onText: (t: string) => void, temperatur: number, signal: AbortSignal) { return quelle({ art: 'chat', system, verlauf, onText, temperatur, max: 1200, signal }); }
