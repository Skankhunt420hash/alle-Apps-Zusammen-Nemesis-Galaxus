// Der Doctor in der laufenden App. Jede Untersuchung läuft echt. «Geheilt» heisst: repariert und danach nochmal geprüft.
import { useSyncExternalStore } from 'react';
import { repariere } from './core/doctor';
import { ersteHilfe } from './core/hilfe';
import { aktive, haengeAn } from './core/mission';
import { besser, pruefe } from './core/pruefstand';
import { ROLLEN, type Bericht, type Firma, type Rolle } from './core/typen';
import { arbeitetAn, echte, kiBereit, starte, vorschauKi } from './laufzeit';
import { nativ } from './plattform';
import { aendere, aendereFirma, akte, flicke, jetzt, LEER, schatten, schattenListe, schreibprobe, unterbrochen, VORSCHAU } from './speicher';

export type Stand = 'offen' | 'laeuft' | 'gut' | 'geheilt' | 'hinweis' | 'krank';
export type Diagnose = { id: string; name: string; stand: Stand; text: string; ziel?: string };
type Ergebnis = { gut: boolean; text: string; hinweis?: boolean; ziel?: string };
type Untersuchung = { id: string; name: string; still?: boolean; schau: () => Promise<Ergebnis>; heile?: () => Promise<string> };

// ---------- 3D-Welt meldet sich hier an ----------
export const welt = { laeuft: null as boolean | null, neu: null as null | (() => void) };
const warte = (ms: number) => new Promise(r => setTimeout(r, ms));
const mb = (n: number) => n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} KB` : n < 1e9 ? `${(n / 1e6).toFixed(1)} MB` : `${(n / 1e9).toFixed(1)} GB`;
const ANBIETER = { openrouter: 'OpenRouter', groq: 'Groq', gemini: 'Gemini' } as const;

const UNTERSUCHUNGEN: Untersuchung[] = [
  { id: 'daten', name: 'Daten', still: true, schau: async () => { const r = repariere(jetzt(), LEER), d = jetzt(); return r.befunde.length ? { gut: false, text: r.befunde.join(' ') } : { gut: true, text: `${d.firmen.length} ${d.firmen.length === 1 ? 'Firma' : 'Firmen'}, ${d.agenten.length} Agenten und ${d.erinnerungen.length} ${d.erinnerungen.length === 1 ? 'Lektion' : 'Lektionen'} sind unversehrt.` }; }, heile: async () => flicke().join(' ') },
  { id: 'speicher', name: 'Speicher', schau: async () => {
      if (VORSCHAU) return { gut: true, hinweis: true, text: 'Die Vorschau speichert nichts dauerhaft. Die richtige App schon.' }; if (!await schreibprobe()) return { gut: true, hinweis: true, text: 'Auf diesem Gerät lässt sich nichts dauerhaft speichern. Mach eine Sicherung, bevor du schliesst.', ziel: 'sicherung' };
      const e = await navigator.storage?.estimate?.().catch(() => null), sicher = nativ || await navigator.storage?.persisted?.().catch(() => false); const platz = e?.quota ? `${mb(e.usage ?? 0)} belegt, ${mb(e.quota - (e.usage ?? 0))} frei.` : 'Schreiben und Lesen geht.';
      if (e?.quota && (e.usage ?? 0) / e.quota > .85) return { gut: true, hinweis: true, text: `Fast voll: ${platz} Lösch alte Firmen.`, ziel: 'firmen' }; return sicher ? { gut: true, text: platz } : { gut: false, text: `${platz} Der Browser darf die Daten bei Platzmangel löschen.` };
    }, heile: async () => { const ok = await navigator.storage?.persist?.().catch(() => false); return ok ? 'Dauerhafter Speicher ist jetzt zugesichert.' : ''; } },
  { id: 'schatten', name: 'Schattenkopien', still: true, schau: async () => { if (VORSCHAU) return { gut: true, text: 'Nur in der richtigen App.' }; const d = jetzt(); if (!d.firmen.length && d.agenten.length <= 8 && !d.erinnerungen.length) return { gut: true, text: 'Noch nichts zu sichern.' }; const l = await schattenListe(); return l.length && Date.now() - l[0].am < 6048e5 ? { gut: true, text: `${l.length} Kopien lesbar, die neuste vom ${new Date(l[0].am).toLocaleString('de-CH', { dateStyle: 'short', timeStyle: 'short' })}.` } : { gut: false, text: 'Es gibt keine aktuelle Kopie.' }; }, heile: async () => await schatten(true) ? 'Neue Schattenkopie angelegt.' : '' },
  { id: 'team', name: 'Team', schau: async () => { const fehlt = luecken(); return fehlt.length ? { gut: false, text: `Niemand ist im Einsatz für: ${fehlt.map(r => ROLLEN[r].name).join(', ')}. So bleibt jede Mission stehen.` } : { gut: true, text: 'Alle acht Aufgaben sind besetzt.' }; }, heile: async () => { const l = luecken(), namen: string[] = []; aendere(d => ({ ...d, agenten: d.agenten.map(a => { if (l.includes(a.rolle) && a.id === d.agenten.filter(x => x.rolle === a.rolle).sort((p, q) => q.ep - p.ep)[0].id) { namen.push(a.name); return { ...a, an: true }; } return a; }) })); return `${namen.join(' und ')} wieder im Einsatz.`; } },
  { id: 'ki', name: 'KI-Verbindung', schau: async () => {
      if (vorschauKi()) return { gut: true, text: 'Claude antwortet in dieser Vorschau.' }; if (!kiBereit()) return { gut: true, hinweis: true, text: VORSCHAU ? 'Die KI der Vorschau ist nicht freigegeben. Der Probelauf geht trotzdem.' : 'Noch kein Schlüssel eingetragen.', ziel: VORSCHAU ? undefined : 'ki' };
      if (!navigator.onLine) return { gut: true, hinweis: true, text: 'Kein Internet. Fertige Apps laufen trotzdem.' };
      const { zustand, code, text } = await echte.untersuche(); const n = (s: string) => (Object.keys(ANBIETER) as (keyof typeof ANBIETER)[]).filter(a => zustand[a] === s).map(a => ANBIETER[a]).join(', ');
      if (n('abgelehnt')) return { gut: true, hinweis: true, text: `Schlüssel abgelehnt: ${n('abgelehnt')}. Trag ihn neu ein.${n('ok') ? ` ${n('ok')} springt solange ein.` : ''}`, ziel: 'ki' }; if (!code || !text) return { gut: false, text: n('weg') ? `${n('weg')} antwortet nicht.` : 'Kein passendes Modell gefunden.' };
      return { gut: true, text: `${n('ok')} bereit, ${code} Modelle zum Bauen in Reserve.${n('weg') ? ` ${n('weg')} antwortet gerade nicht.` : ''}` };
    }, heile: async () => { await warte(2500); return 'Modell-Liste neu geholt.'; } },
  { id: 'missionen', name: 'Missionen', schau: async () => { const l = jetzt().firmen.filter(f => !f.versionen.length || Object.values(f.schritte).some(s => s.stand !== 'fertig')); return l.length ? { gut: true, hinweis: true, text: `${l.map(f => f.name).join(', ')}: noch nicht fertig. Öffnen und «Weitermachen» drücken.`, ziel: 'firma-' + l[0].id } : { gut: true, text: jetzt().firmen.length ? 'Jede Mission ist zu Ende geflogen.' : 'Noch keine Mission gestartet.' }; } },
  { id: 'welt', name: '3D-Welt', still: true, schau: async () => welt.laeuft === false ? { gut: false, text: 'Die Galaxie ist stehen geblieben.' } : { gut: true, text: welt.laeuft ? 'Die Galaxie zeichnet.' : 'Startet, sobald du die Galaxie öffnest.' }, heile: async () => { welt.neu?.(); await warte(1800); return 'Galaxie neu gestartet.'; } },
  { id: 'offline', name: 'Offline-Kopie', schau: async () => { if (VORSCHAU || nativ || !import.meta.env.PROD || !('serviceWorker' in navigator)) return { gut: true, text: nativ ? 'Die App ist fest installiert.' : 'Nur in der installierten App nötig.' }; const r = await navigator.serviceWorker.getRegistration().catch(() => undefined); const n = r?.active ? (await (await caches.open('empire-1')).keys()).length : 0; return n > 3 ? { gut: true, text: `${n} Dateien liegen bereit. Die App startet auch ohne Netz.` } : { gut: false, text: 'Die Kopie für den Start ohne Netz ist unvollständig.' }; }, heile: async () => { await meldeOffline(); await warte(1500); return 'Offline-Kopie neu angelegt.'; } },
];
export async function meldeOffline() { await navigator.serviceWorker.register('./sw.js'); const r = await navigator.serviceWorker.ready; r.active?.postMessage(await (await fetch('./dateien.json')).json()); }
const luecken = () => (Object.keys(ROLLEN) as Rolle[]).filter(r => !jetzt().agenten.some(a => a.rolle === r && a.an));

// ---------- Visite ----------
type Bild = { laeuft: boolean; liste: Diagnose[]; am: number }; let bild: Bild = { laeuft: false, liste: [], am: 0 }; const h = new Set<() => void>();
const setz = (x: Partial<Bild>) => { bild = { ...bild, ...x }; h.forEach(f => f()); };
export const useVisite = () => useSyncExternalStore(f => { h.add(f); return () => { h.delete(f); }; }, () => bild);
async function untersuche(u: Untersuchung): Promise<Diagnose> {
  const fertig = (stand: Stand, e: { text: string; ziel?: string }): Diagnose => ({ id: u.id, name: u.name, stand, text: e.text, ziel: e.ziel });
  try {
    const e = await u.schau(); if (e.gut) return fertig(e.hinweis ? 'hinweis' : 'gut', e); if (!u.heile) return fertig('krank', e);
    const tat = await u.heile(), danach = await u.schau(); if (danach.gut && !danach.hinweis) { akte('geheilt', `${u.name}: ${e.text}`, tat || danach.text); return fertig('geheilt', { text: tat || danach.text }); }
    return fertig(u.id === 'speicher' ? 'hinweis' : 'krank', { ...danach, ziel: danach.ziel ?? (u.id === 'speicher' ? 'sicherung' : undefined) });
  } catch (x: any) { return fertig('krank', { text: 'Die Untersuchung ist selbst gescheitert: ' + (x?.message ?? 'unbekannt') }); }
}
/** Eine App prüfen. Gratis-Mittel in dieser Reihenfolge: Erste Hilfe, dann eine ältere Version, die besser läuft. */
export async function untersucheApp(f: Firma): Promise<Diagnose> {
  const kopf = { id: 'app-' + f.id, name: f.name, ziel: 'firma-' + f.id }, v = aktive(f)!; const alt = await pruefe(v.html); const setzeBericht = (nr: number, b: Bericht) => aendereFirma(f.id, y => ({ ...y, versionen: y.versionen.map(x => x.nr === nr ? { ...x, bericht: b } : x) })); setzeBericht(v.nr, alt);
  if (!alt.fehler.length && !alt.warnungen.length) return { ...kopf, stand: 'gut', text: `${alt.punkte} Punkte, ${alt.geklickt} Knöpfe gedrückt.` };
  const e = ersteHilfe(v.html, f.name); if (e.taten.length) { const b = await pruefe(e.html); if (besser(b, alt) > 0) { aendereFirma(f.id, y => haengeAn(y, { ...v, nr: Math.max(...y.versionen.map(q => q.nr)) + 1, html: e.html, bericht: b, crash: undefined, kosten: undefined, notiz: 'Erste Hilfe: ' + e.taten.join(', '), am: Date.now(), von: 'Doctor' }, true)); akte('geheilt', `App ${f.name}: ${[...alt.fehler, ...alt.warnungen][0]}`, `${e.taten.join(', ')}. ${alt.punkte} auf ${b.punkte} Punkte.`); return { ...kopf, stand: b.fehler.length ? 'krank' : 'geheilt', text: `${e.taten.join(', ')}: ${alt.punkte} auf ${b.punkte} Punkte.` }; } }
  if (alt.fehler.length) for (const x of [...f.versionen].reverse().filter(x => x.nr !== v.nr && x.bericht.echt && besser(x.bericht, alt) > 0)) { const b = await pruefe(x.html); setzeBericht(x.nr, b); if (besser(b, alt) > 0 && !b.fehler.length) { aendereFirma(f.id, y => ({ ...y, aktiv: x.nr })); akte('geheilt', `App ${f.name}: Version ${v.nr} ist defekt`, `Zurück auf Version ${x.nr}, die ${b.punkte} Punkte hat.`); return { ...kopf, stand: 'geheilt', text: `Version ${v.nr} war defekt. Version ${x.nr} läuft und ist wieder aktiv.` }; } }
  return { ...kopf, stand: alt.fehler.length ? 'krank' : 'hinweis', text: [...alt.fehler, ...alt.warnungen].slice(0, 3).join(' ') };
}
export async function visite(apps = true) {
  if (bild.laeuft) return; const fs = apps ? jetzt().firmen.filter(f => aktive(f)) : [];
  setz({ laeuft: true, am: Date.now(), liste: [...UNTERSUCHUNGEN.map(u => ({ id: u.id, name: u.name, stand: 'offen' as const, text: '' })), ...fs.map(f => ({ id: 'app-' + f.id, name: f.name, stand: 'offen' as const, text: '' }))] });
  const zeig = (id: string, x: Partial<Diagnose>) => setz({ liste: bild.liste.map(d => d.id === id ? { ...d, ...x } : d) });
  try {
    for (const u of UNTERSUCHUNGEN) { zeig(u.id, { stand: 'laeuft' }); const [r] = await Promise.all([untersuche(u), warte(220)]); zeig(u.id, r); }
    for (const { id } of fs) { zeig('app-' + id, { stand: 'laeuft' }); const f = jetzt().firmen.find(x => x.id === id); if (!f) { zeig('app-' + id, { stand: 'gut', text: 'Gelöscht.' }); continue; } if (arbeitetAn(id)) { zeig('app-' + id, { stand: 'hinweis', text: 'Daran wird gerade gebaut.' }); continue; } try { zeig('app-' + id, await untersucheApp(f)); } catch (e: any) { zeig('app-' + id, { stand: 'krank', text: e.message }); } }
  } finally { setz({ laeuft: false }); }
}
/** Beim Start und still: nur, was schnell geht und nichts kostet. */
export async function morgenrunde(sag: (t: string) => void) {
  const vorher = jetzt().akte[0]; let n = vorher?.art === 'geheilt' && Date.now() - vorher.am < 2e4 ? 1 : 0; for (const u of UNTERSUCHUNGEN.filter(x => x.still && x.id !== 'welt')) if ((await untersuche(u)).stand === 'geheilt') n++;
  if (n) sag(n === 1 ? 'Der Doctor hat etwas repariert. Steht in der Krankenakte.' : `Der Doctor hat ${n} Dinge repariert.`);
  // Eine Mission, die beim Absturz oder Schliessen mitten im Flug war, fliegt weiter. Höchstens zweimal, dann entscheidet der Chef.
  const f = jetzt().firmen.find(x => unterbrochen.includes(x.id)); if (!f || !jetzt().doctor.auto || (f.anlauf ?? 0) >= 2 || !f.beispiel && !kiBereit()) return;
  aendereFirma(f.id, y => ({ ...y, anlauf: (y.anlauf ?? 0) + 1 })); akte('geheilt', `Mission ${f.name} wurde beim letzten Mal unterbrochen`, 'Am offenen Schritt wieder gestartet.'); sag(`${f.name} fliegt weiter.`); try { await starte(f.id); sag(`${jetzt().firmen.find(x => x.id === f.id)?.name} ist fertig!`); } catch (e: any) { sag(e.message); }
}

// ---------- Blackbox ----------
/** Meldet Abstürze in die Krankenakte. Lärm des Browsers zählt nicht. */
export function blackbox() {
  const merk = (t: string, wo: string) => { if (!t || /ResizeObserver|Script error|AbortError|Gestoppt/i.test(t)) return; akte('absturz', t.slice(0, 200), wo); };
  addEventListener('error', e => { if (e.message) merk(e.message, `${(e.filename || '').split('/').pop()}:${e.lineno}`); });
  addEventListener('unhandledrejection', e => merk(e.reason?.message ?? String(e.reason), 'Im Hintergrund'));
}
