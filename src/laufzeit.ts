// Verbindet Missionsmotor, KI und Speicher. Immer nur eine Mission gleichzeitig, der Autopilot reiht sie auf.
import { useSyncExternalStore } from 'react';
import { claude, direkt, KiFehler, tagesausgabe, type Quelle } from './core/ki';
import { merke } from './core/gehirn';
import { GRATIS } from './core/lizenz';
import { entwickle, fliege, nachtschicht, operiere, type Runde, type Stelle, type Umfeld } from './core/mission';
import { probe } from './core/probe';
import { VERBOTEN } from './core/prompts';
import { heute, leereSchritte, neueId, type Firma, type SchrittId } from './core/typen';
import { aendere, aendereFirma, akte, beiAbgabe, istPro, jetzt, VORSCHAU } from './speicher';

export type Art = 'mission' | 'umbau' | 'doctor' | 'nacht';
type Lage = { firma: string; schritt: SchrittId | ''; text: string; auto: number; art: Art; warten: string; zeilen: number; nacht: Runde[] };
let lage: Lage = { firma: '', schritt: '', text: '', auto: 0, art: 'mission', warten: '', zeilen: 0, nacht: [] }, stop: AbortController | null = null, bild = 0; const h = new Set<() => void>();
const setz = (x: Partial<Lage>, sofort = true) => { lage = { ...lage, ...x }; if (sofort) h.forEach(f => f()); else if (!bild) bild = requestAnimationFrame(() => { bild = 0; h.forEach(f => f()); }); };
export const useLage = () => useSyncExternalStore(f => { h.add(f); return () => { h.delete(f); }; }, () => lage);
export const arbeitetAn = (id: string) => lage.firma === id;

const buche = (usd: number) => aendere(d => ({ ...d, ausgabe: { tag: heute(), usd: tagesausgabe(d.ausgabe) + usd, gesamt: d.ausgabe.gesamt + usd } }));
export const echte = direkt(() => ({ ki: jetzt().ki, siege: jetzt().siege, heute: tagesausgabe(jetzt().ausgabe) }), buche);
let sample: any = null;
export const vorschauKi = () => !!sample;
export const kiBereit = () => !!sample || !!(jetzt().ki.openrouter || jetzt().ki.groq || jetzt().ki.gemini);
export const quelle: Quelle = a => sample ? claude(sample)(a) : echte(a);
if (VORSCHAU) (window as any).claude?.use?.('sample').then((s: any) => { sample = s; setz({}); }, () => {});

let wache: any;
const wecke = async (an: boolean) => { try { if (an) wache = await (navigator as any).wakeLock?.request('screen'); else { const w = wache; wache = null; await w?.release(); } } catch { /* nicht überall erlaubt */ } };
// Das System nimmt die Wache weg, sobald man die App verlässt. Beim Zurückkommen muss sie neu her.
document.addEventListener('visibilitychange', () => { if (!document.hidden && lage.firma) void wecke(true); });

const umfeld = (q: Quelle): Umfeld => ({
  daten: jetzt, firma: aendereFirma, quelle: q, live: (_, s, t) => setz({ schritt: t ? s : lage.schritt, text: t.slice(-1400), ...(s === 'bau' ? { zeilen: t ? t.split('\n').length : 0 } : {}) }, false),
  gelernt: (id, l, skill) => { const f = jetzt().firmen.find(x => x.id === id); if (f?.beispiel) return; aendere(d => ({ ...d, erinnerungen: merke(d.erinnerungen, l.map(t => ({ text: t, art: 'lektion' as const, aus: f?.name ?? '' }))), skills: skill && !d.skills.some(k => k.name === skill.name) ? [...d.skills, skill].slice(-40) : d.skills })); },
  erfahrung: (ids, ep) => aendere(d => ({ ...d, agenten: d.agenten.map(a => ids.includes(a.id) ? { ...a, ep: a.ep + ep, missionen: a.missionen + 1 } : a) })), sieg: m => aendere(d => ({ ...d, siege: { ...d.siege, [m]: Math.min(5, (d.siege[m] ?? 0) + 1) } })),
});
const FARBEN = ['#ff5c38', '#c8ff2e', '#7fd4ff', '#ffb52e', '#ff9ec4', '#9ff0d0', '#f3e9c6', '#b9a5ff'];
const frei = () => { if (lage.firma) throw new KiFehler('Es läuft schon eine Mission.', true); };
export function gruende(auftrag: string, x: { arena?: boolean; beispiel?: boolean; eltern?: string[] } = {}): string {
  frei(); if (VERBOTEN.test(auftrag)) throw new KiFehler('Das bauen wir nicht: Täuschung und Datenklau sind tabu.');
  if (!x.beispiel && !istPro() && jetzt().verbraucht >= GRATIS) throw Object.assign(new KiFehler('Deine Gratis-Firmen sind aufgebraucht.'), { pro: true });
  const id = neueId(); const n = jetzt().firmen.length; const f: Firma = { id, name: 'Neue Welt', auftrag: auftrag.trim().slice(0, 1500), arena: !!x.arena, am: Date.now(), beispiel: x.beispiel, farbe: FARBEN[n % FARBEN.length], schritte: leereSchritte(), versionen: [], aktiv: 0, ...(x.eltern ? { eltern: x.eltern } : {}) };
  aendere(d => ({ ...d, firmen: [...d.firmen, f], verbraucht: d.verbraucht + (x.beispiel ? 0 : 1) })); return id;
}
/** Eine Firma, aus der nie eine App wurde, zählt nicht gegen die Gratis-Firmen. */
export const loesche = (id: string) => aendere(d => { const f = d.firmen.find(x => x.id === id); return { ...d, firmen: d.firmen.filter(x => x.id !== id), verbraucht: Math.max(0, d.verbraucht - (f && !f.beispiel && !f.versionen.length ? 1 : 0)) }; });

async function los<T>(id: string, art: Art, tu: (s: AbortSignal) => Promise<T>): Promise<T> {
  frei(); stop = new AbortController(); setz({ firma: id, schritt: '', text: '', art, warten: '', zeilen: 0, nacht: [] }); void wecke(true);
  try { return await tu(stop.signal); } finally { stop = null; setz({ firma: '', schritt: '', text: '', art: 'mission', warten: '' }); void wecke(false); }
}
const pause = (ms: number, s: AbortSignal, frueher?: string) => new Promise<void>((ok, nein) => {
  const ende = (f: () => void) => { clearTimeout(t); s.removeEventListener('abort', ab); if (frueher) removeEventListener(frueher, da); f(); };
  const ab = () => ende(() => nein(new KiFehler('Gestoppt.', true))), da = () => ende(ok), t = setTimeout(da, ms); s.addEventListener('abort', ab); if (frueher) addEventListener(frueher, da);
});
const WARTEN = [8000, 45000, 120000];
/** Selbstheilung im Flug: Bei Netzloch, Tempolimit oder unbrauchbarer Antwort geht es nach einer Pause genau am offenen Schritt weiter. */
async function zaeh<T>(name: () => string, s: AbortSignal, tu: () => Promise<T>): Promise<T> {
  for (let i = 0; ; i++) try { const r = await tu(); if (i) akte('geheilt', `Mission ${name()} hatte Störungen`, `Nach ${i} ${i === 1 ? 'Pause' : 'Pausen'} von selbst zu Ende gebracht.`); return r; }
  catch (e: any) {
    if (s.aborted || e?.ende || i >= WARTEN.length) { if (!s.aborted) akte('befund', `Mission ${name()} blieb stehen`, e?.message ?? 'Unbekannter Fehler'); throw e; }
    if (!navigator.onLine) { setz({ warten: 'Kein Internet. Sobald es zurück ist, geht es weiter.' }); await pause(36e5, s, 'online'); }
    else { const ms = Math.min(6e5, Math.max(WARTEN[i], e?.nach ?? 0)); setz({ warten: `${e?.message ?? 'Störung.'} Der Doctor macht in ${ms < 9e4 ? `${Math.round(ms / 1000)} Sekunden` : `${Math.round(ms / 6e4)} Minuten`} weiter.` }); await pause(ms, s, 'online'); }
    setz({ warten: '' });
  }
}
const firma = (id: string) => jetzt().firmen.find(f => f.id === id);
export const starte = (id: string) => los(id, 'mission', s => { const b = firma(id)?.beispiel; const flug = () => fliege(umfeld(b ? probe() : quelle), id, s); return b ? flug() : zaeh(() => firma(id)?.name ?? '', s, flug); });
export const baueUm = (id: string, wunsch: string, stelle?: Stelle) => { if (VERBOTEN.test(wunsch)) return Promise.reject(new KiFehler('Das bauen wir nicht.')); return los(id, 'umbau', s => entwickle(umfeld(quelle), id, wunsch, s, stelle)); };
export const operiereFirma = (id: string, extra: string[]) => los(id, 'doctor', async s => { const r = await operiere(umfeld(quelle), id, extra, s); akte(r.besser ? 'geheilt' : 'befund', `App ${firma(id)?.name}`, r.besser ? `Mit KI repariert und nachgeprüft: ${r.bericht.punkte} Punkte.` : 'Die Reparatur hat nichts verbessert. Die alte Version bleibt.'); return r; });
export const starteNacht = (id: string, runden: number) => los(id, 'nacht', s => nachtschicht(umfeld(quelle), id, runden, nacht => setz({ nacht }), s));
export const stoppe = () => { setz({ auto: 0 }); stop?.abort(); };
beiAbgabe(stoppe);
/** CEO-Autopilot: eine Firma nach der anderen. Stoppt bei Fehler, Limit oder Notaus. */
export async function autopilot(feld: string, anzahl: number, arena: boolean, fertig: (id: string) => void) {
  frei(); setz({ auto: anzahl }); try { while (lage.auto > 0) { const id = gruende(feld, { arena }); fertig(id); await starte(id); setz({ auto: Math.max(0, lage.auto - 1) }); } } finally { setz({ auto: 0 }); }
}
export function rede(system: string, verlauf: { role: 'user' | 'assistant'; content: string }[], onText: (t: string) => void, temperatur: number, signal: AbortSignal) { return quelle({ art: 'chat', system, verlauf, onText, temperatur, max: 1200, signal }); }
