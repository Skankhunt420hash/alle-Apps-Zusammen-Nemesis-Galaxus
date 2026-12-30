// Der Teil des Doctors, der ohne Oberfläche auskommt: Daten flicken, Apps ohne KI verarzten, Krankenakte führen.
// Regel: Nichts wird still weggeworfen. Jede Änderung steht als Befund da, das Original bleibt als Kopie liegen.
import { STAMM } from './dna';
import { lese } from './mission';
import { farbe, GENE, leereSchritte, liste, neueId, ROLLEN, SCHRITTE, text, texte, type Agent, type Bericht, type Crash, type Daten, type Dna, type Eintrag, type Erinnerung, type Firma, type Gen, type Rolle, type Satz, type Schritt, type SchrittId, type Skill, type Stil, type Version } from './typen';

const objekt = (x: unknown): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x);
const zahl = (x: unknown, sonst = 0) => typeof x === 'number' && Number.isFinite(x) ? x : sonst;
const klemm = (x: unknown, sonst: number) => Math.max(0, Math.min(100, Math.round(zahl(x, sonst))));
const STILE: Stil[] = ['knapp', 'frech', 'sachlich', 'visionär'];

export const leererBericht = (): Bericht => ({ punkte: 0, fehler: [], warnungen: [], geklickt: 0, speichert: false, echt: false });
const bericht = (x: any): Bericht => objekt(x) ? { punkte: klemm(x.punkte, 0), fehler: texte(x.fehler, 20, 400), warnungen: texte(x.warnungen, 20, 400), geklickt: zahl(x.geklickt), speichert: !!x.speichert, echt: !!x.echt } : leererBericht();
const crash = (x: any): Crash | undefined => objekt(x) && Array.isArray(x.szenen) ? { am: zahl(x.am), szenen: liste(x.szenen, y => ({ id: text(y?.id, 20), name: text(y?.name, 80), ok: y?.ok === true, befunde: texte(y?.befunde, 8, 300) }), 12) } : undefined;
const version = (x: any, nr: number): Version | null => objekt(x) && typeof x.html === 'string' && x.html.length > 20
  ? { nr: Number.isInteger(x.nr) && x.nr > 0 ? x.nr : nr, html: x.html, bericht: bericht(x.bericht), notiz: text(x.notiz, 300) || 'Ohne Notiz', am: zahl(x.am), von: text(x.von, 60), modell: text(x.modell, 120), ...(x.kosten ? { kosten: zahl(x.kosten) } : {}), ...(crash(x.crash) ? { crash: crash(x.crash) } : {}) } : null;

/** Prüft jeden Datensatz und macht daraus einen, mit dem die App sicher laufen kann. */
export function repariere(r: any, leer: () => Daten): { daten: Daten; befunde: string[]; verlust: boolean } {
  const b: string[] = []; let verlust = false; const l = leer();
  if (!objekt(r)) return { daten: l, befunde: ['Der Hauptspeicher war unlesbar.'], verlust: true };

  // Agenten
  const ids = new Set<string>(); const stamm = STAMM();
  const agent = (x: any): Agent | null => {
    if (!objekt(x)) { b.push('Ein Agent war nicht zu retten.'); verlust = true; return null; }
    const vorlage = stamm.find(s => s.id === x.id); const mangel: string[] = [], name = text(x.name, 40) || (mangel.push('Name'), vorlage?.name ?? 'Ohne Namen');
    let id = text(x.id, 40); if (!id || ids.has(id)) { id = neueId(); mangel.push('Kennung'); } ids.add(id);
    const dna = Object.fromEntries((Object.keys(GENE) as Gen[]).map(k => { if (typeof x.dna?.[k] !== 'number' || !Number.isFinite(x.dna[k])) { if (!mangel.includes('DNA')) mangel.push('DNA'); return [k, vorlage?.dna[k] ?? 50]; } return [k, klemm(x.dna[k], 50)]; })) as Dna;
    const rolle: Rolle = x.rolle in ROLLEN ? x.rolle : (mangel.push('Aufgabe'), vorlage?.rolle ?? 'erfinder');
    const stil: Stil = STILE.includes(x.stil) ? x.stil : (mangel.push('Stil'), vorlage?.stil ?? 'knapp');
    const f = farbe(x.farbe, ''); if (!f) mangel.push('Farbe');
    if (!Array.isArray(x.wissen) || !Array.isArray(x.eltern)) mangel.push('Wissen');
    if (mangel.length) b.push(`Agent ${name}: ${mangel.join(', ')} wiederhergestellt.`);
    return { id, name, rolle, dna, stil, wesen: text(x.wesen, 600), farbe: f || vorlage?.farbe || '#c8ff2e', ep: Math.max(0, zahl(x.ep)), missionen: Math.max(0, zahl(x.missionen)), wissen: texte(x.wissen, 20, 300), eltern: texte(x.eltern, 2, 40), generation: Math.max(1, zahl(x.generation, 1)), an: x.an !== false };
  };
  const agenten = (Array.isArray(r.agenten) && r.agenten.length ? r.agenten : stamm).map(agent).filter(Boolean) as Agent[];
  if (!Array.isArray(r.agenten)) b.push('Die Liste der Agenten fehlte. Das Stammteam ist zurück.');
  for (const rolle of Object.keys(ROLLEN) as Rolle[]) if (!agenten.some(a => a.rolle === rolle)) { const n = stamm.find(s => s.rolle === rolle)!; agenten.push(ids.has(n.id) ? { ...n, id: neueId() } : n); b.push(`${n.name} fehlte im Team und ist zurück.`); }

  // Firmen
  const fids = new Set<string>();
  const firma = (x: any): Firma | null => {
    if (!objekt(x)) { b.push('Eine Firma war nicht zu retten.'); verlust = true; return null; }
    const name = text(x.name, 80) || 'Namenlose Welt', sag = (t: string) => b.push(`Firma ${name}: ${t}`);
    let id = text(x.id, 40); if (!id || fids.has(id)) { id = neueId(); sag('neue Kennung.'); } fids.add(id);
    const nrn = new Set<number>(); const roh = Array.isArray(x.versionen) ? x.versionen : [];
    const versionen = roh.map((v: any, i: number) => version(v, i + 1)).filter((v: Version | null): v is Version => !!v).map((v: Version) => { while (nrn.has(v.nr)) v = { ...v, nr: v.nr + 1 }; nrn.add(v.nr); return v; }) as Version[];
    if (versionen.length < roh.length) { sag(`${roh.length - versionen.length} kaputte Version entfernt.`); verlust = true; }
    const lies = <T>(k: string, f: (y: any) => T): T | undefined => { if (x[k] === undefined || x[k] === null) return undefined; try { return f(x[k]); } catch { sag(`«${k}» war beschädigt und wird neu gemacht.`); verlust = true; return undefined; } };
    const ideen = lies('ideen', y => lese.idee({ ideen: y })), zukunft = lies('zukunft', lese.zukunft), rat = lies('rat', lese.rat), plan = lies('plan', y => lese.plan(y, ideen?.length ?? 1)), studio = lies('studio', lese.studio), rivale = x.rivale ? version(x.rivale, 1) ?? undefined : undefined;
    const gelernt = Array.isArray(x.gelernt) ? texte(x.gelernt, 6, 300) : undefined;
    let aktiv = zahl(x.aktiv); if (versionen.length && !nrn.has(aktiv)) { aktiv = [...versionen].sort((p, q) => q.bericht.punkte - p.bericht.punkte || q.nr - p.nr)[0].nr; sag(`beste Version ${aktiv} eingesetzt.`); }
    // Ein Schritt gilt nur als fertig, wenn sein Ergebnis wirklich da ist.
    const da: Record<SchrittId, boolean> = { idee: !!ideen, zukunft: !!zukunft, rat: !!rat, plan: !!plan, bau: versionen.length > 0, pruefung: versionen.length > 0, studio: !!studio, lernen: true };
    const schritte = leereSchritte(); if (!objekt(x.schritte)) sag('Fortschritt neu berechnet.');
    for (const s of SCHRITTE) {
      const y = objekt(x.schritte?.[s]) ? x.schritte[s] : null; const stand: Schritt['stand'] = !y ? (da[s] && s !== 'lernen' ? 'fertig' : 'wartet') : y.stand === 'laeuft' ? 'wartet' : ['wartet', 'fertig', 'fehler'].includes(y.stand) ? y.stand : 'wartet';
      schritte[s] = { ...(y ? { agent: text(y.agent, 40) || undefined, modell: text(y.modell, 120) || undefined, kosten: zahl(y.kosten), von: zahl(y.von) || undefined, bis: zahl(y.bis) || undefined, notiz: text(y.notiz, 500) || undefined } : {}), stand };
      if (stand === 'fertig' && !da[s]) { schritte[s] = { stand: 'wartet' }; sag(`Schritt «${s}» hatte kein Ergebnis und läuft nochmal.`); }
    }
    return { id, name, auftrag: text(x.auftrag, 1500), arena: !!x.arena, am: zahl(x.am), ...(x.beispiel ? { beispiel: true } : {}), farbe: farbe(x.farbe, '#ff5c38'), schritte, ideen, zukunft, rat, plan, versionen, aktiv: versionen.length ? aktiv : 0, rivale, studio, gelernt, ...(Array.isArray(x.eltern) ? { eltern: texte(x.eltern, 3, 40) } : {}), ...(x.anlauf ? { anlauf: zahl(x.anlauf) } : {}) };
  };
  if (!Array.isArray(r.firmen)) b.push('Die Liste der Firmen fehlte.');
  const firmen = (Array.isArray(r.firmen) ? r.firmen : []).map(firma).filter(Boolean) as Firma[];

  // Alles Übrige
  const erinnerungen = liste(r.erinnerungen, (e): Erinnerung => ({ id: text(e?.id, 40) || neueId(), text: text(e?.text, 400), art: ['lektion', 'fehler', 'vorliebe'].includes(e?.art) ? e.art : 'lektion', staerke: Math.max(1, Math.min(9, zahl(e?.staerke, 1))), am: zahl(e?.am), aus: text(e?.aus, 80) }), 400).filter(e => e.text);
  const skills = liste(r.skills, (s): Skill => ({ id: text(s?.id, 40) || neueId(), name: text(s?.name, 80), zweck: text(s?.zweck, 200), code: text(s?.code, 6000), test: text(s?.test, 500), ok: !!s?.ok, an: !!s?.an, aus: text(s?.aus, 80) }), 40).filter(s => s.name && s.code);
  const chats = objekt(r.chats) ? Object.fromEntries(Object.entries(r.chats).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, liste(v, (s): Satz => ({ wer: s?.wer === 'ich' ? 'ich' : 'er', text: text(s?.text, 20000) }), 400).filter(s => s.text)])) : {};
  const ki = { ...l.ki, ...(objekt(r.ki) ? { openrouter: text(r.ki.openrouter, 400), groq: text(r.ki.groq, 400), gemini: text(r.ki.gemini, 400), limit: Math.max(0, zahl(r.ki.limit, l.ki.limit)), nurGratis: !!r.ki.nurGratis } : {}) };
  const daten: Daten = {
    v: 1, start: !!r.start || firmen.length > 0, agenten, firmen, erinnerungen, skills, ki, chats,
    ausgabe: objekt(r.ausgabe) ? { tag: text(r.ausgabe.tag, 10), usd: Math.max(0, zahl(r.ausgabe.usd)), gesamt: Math.max(0, zahl(r.ausgabe.gesamt)) } : l.ausgabe,
    siege: objekt(r.siege) ? Object.fromEntries(Object.entries(r.siege).filter(([, n]) => typeof n === 'number' && Number.isFinite(n))) as Record<string, number> : {},
    verbraucht: Math.max(0, zahl(r.verbraucht)), lizenz: text(r.lizenz, 4000),
    akte: liste(r.akte, (e): Eintrag => ({ id: text(e?.id, 40) || neueId(), am: zahl(e?.am), art: ['geheilt', 'befund', 'absturz'].includes(e?.art) ? e.art : 'befund', was: text(e?.was, 300), tat: text(e?.tat, 400) }), AKTE_MAX).filter(e => e.was),
    doctor: { auto: r.doctor?.auto !== false },
  };
  return { daten, befunde: b, verlust };
}

export const AKTE_MAX = 60;
/** Neueste Einträge zuerst. Dasselbe innerhalb von zehn Minuten wird nicht wiederholt. */
export const notiere = (l: Eintrag[], art: Eintrag['art'], was: string, tat: string, am = Date.now()): Eintrag[] =>
  l.some(e => e.was === was && e.art === art && am - e.am < 6e5) ? l : [{ id: neueId(), am, art, was: was.slice(0, 300), tat: tat.slice(0, 400) }, ...l].slice(0, AKTE_MAX);
