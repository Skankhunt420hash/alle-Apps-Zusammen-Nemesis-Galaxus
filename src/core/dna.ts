// Genesis: DNA beschreibt Neigungen, keine Schwächen (Regel aus der Holy-World-Verfassung).
// Sie wirkt wirklich: Sie steuert Anweisung und Temperatur jedes KI-Aufrufs.
import { GENE, neueId, ROLLEN, type Agent, type Dna, type Gen, type Rolle, type Stil } from './typen';

const d = (neugier: number, kreativ: number, analyse: number, mut: number, geschaeft: number, fuehrung: number): Dna => ({ neugier, kreativ, analyse, mut, geschaeft, fuehrung });
const a = (id: string, name: string, rolle: Rolle, dna: Dna, stil: Stil, farbe: string, wesen: string): Agent => ({ id, name, rolle, dna, stil, farbe, wesen, ep: 0, missionen: 0, wissen: [], eltern: [], generation: 1, an: true });
export const STAMM = (): Agent[] => [
  a('rick', 'Rick C-63', 'erfinder', d(95, 98, 70, 96, 60, 72), 'frech', '#c8ff2e', 'Genialer, verrückter Wissenschaftler. Hasst langweilige Ideen, liebt Dinge, die es noch nicht gibt, und sagt ehrlich, wenn etwas Mist ist.'),
  a('diane', 'Diane C-1', 'ceo', d(60, 62, 84, 58, 95, 96), 'sachlich', '#ff8f6b', 'Ruhiger Gegenpol zu Rick. Macht aus Wahnsinn einen Plan, den Menschen verstehen und bezahlen.'),
  a('kassandra', 'Kassandra', 'seher', d(88, 74, 90, 40, 66, 38), 'visionär', '#7fd4ff', 'Denkt in zwei Zeitlinien: du tust es, du tust es nicht. Behauptet nie, die Zukunft zu kennen.'),
  a('tribun', 'Tribun', 'rat', d(55, 44, 97, 62, 78, 70), 'knapp', '#f3e9c6', 'Spricht mit sieben Stimmen und lässt keine schwache Idee durch.'),
  a('forge', 'Forge', 'bauer', d(58, 66, 92, 55, 40, 45), 'knapp', '#ffb52e', 'Baut vollständige, laufende Apps. Keine Platzhalter, keine Ausreden.'),
  a('volt', 'Volt', 'bauer', d(90, 94, 68, 92, 42, 40), 'frech', '#ff5c38', 'Baut dasselbe wie Forge, aber wilder. Tritt in der Arena gegen ihn an.'),
  a('hunter', 'Hunter', 'pruefer', d(70, 40, 98, 66, 35, 42), 'knapp', '#ff9ec4', 'Klickt alles an, bis etwas bricht, und repariert es dann.'),
  a('nova', 'Nova', 'studio', d(76, 96, 52, 80, 88, 50), 'frech', '#f6d1ff', 'Macht aus einem Produkt eine Marke mit Gesicht, Stimme und Geschichte.'),
  a('omni', 'Omni', 'gehirn', d(84, 50, 94, 38, 48, 55), 'sachlich', '#9ff0d0', 'Vergisst nichts Wichtiges und erkennt, was das Team beim nächsten Mal besser macht.'),
];
export const temperatur = (x: Agent) => Math.round((0.25 + (x.dna.kreativ * 0.6 + x.dna.mut * 0.4) / 100 * 0.75) * 100) / 100;
export const stufe = (x: Agent) => 1 + Math.floor(Math.sqrt(x.ep / 50));
const STIL: Record<Stil, string> = { knapp: 'Du redest knapp und direkt.', frech: 'Du redest frech, energisch und mit Humor, aber nie beleidigend.', sachlich: 'Du redest ruhig, klar und konkret.', visionär: 'Du redest bildhaft und vorausschauend, aber konkret.' };
export function wesen(x: Agent): string {
  const stark = (Object.entries(x.dna) as [Gen, number][]).sort((p, q) => q[1] - p[1]).slice(0, 3).map(([k]) => GENE[k]);
  return `Du bist ${x.name}, ${ROLLEN[x.rolle].name} im NEMESIS EMPIRE. ${x.wesen} Deine stärksten Neigungen: ${stark.join(', ')}. ${STIL[x.stil]}${x.wissen.length ? '\nDas hast du in der Schule gelernt:\n- ' + x.wissen.slice(-8).join('\n- ') : ''}`;
}
const klemm = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
export function mischFarbe(p: string, q: string) { const f = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const x = f(p), y = f(q); return '#' + x.map((v, i) => Math.round(Math.sqrt((v * v + y[i] * y[i]) / 2)).toString(16).padStart(2, '0')).join(''); }
/** Fusionstank: jedes Gen von einem Elternteil oder dem Schnitt, dazu eine kleine Mutation. */
export function zuechte(p: Agent, q: Agent, name: string, rolle: Rolle, zufall = Math.random): Agent {
  const dna = Object.fromEntries((Object.keys(GENE) as Gen[]).map(k => { const w = zufall(); const basis = w < .4 ? p.dna[k] : w < .8 ? q.dna[k] : (p.dna[k] + q.dna[k]) / 2; return [k, klemm(basis + (zufall() - .4) * 16)]; })) as Dna;
  return { ...a(neueId(), name, rolle, dna, zufall() < .5 ? p.stil : q.stil, mischFarbe(p.farbe, q.farbe), `Kind von ${p.name} und ${q.name}. ${p.wesen} ${q.wesen}`.slice(0, 420)), wissen: [...new Set([...p.wissen.slice(-4), ...q.wissen.slice(-4)])], eltern: [p.name, q.name], generation: Math.max(p.generation, q.generation) + 1 };
}
export const klone = (x: Agent): Agent => ({ ...structuredClone(x), id: neueId(), name: x.name + ' II', eltern: [x.name], generation: x.generation + 1 });

export const exportiere = (x: Agent) => JSON.stringify({ format: 'nemesis.agent', v: 1, agent: { ...x, id: '' } }, null, 1);
export function importiere(t: string): Agent {
  let r: any; try { r = JSON.parse(t); } catch { throw new Error('Das ist keine Agenten-Datei.'); }
  const g = r?.agent; if (r?.format !== 'nemesis.agent' || !g?.name || !(g.rolle in ROLLEN)) throw new Error('Das ist keine Agenten-Datei.');
  const s = (x: unknown, n: number) => String(x ?? '').slice(0, n);
  return { id: neueId(), name: s(g.name, 40), rolle: g.rolle, stil: g.stil in STIL ? g.stil : 'knapp', farbe: /^#[0-9a-f]{6}$/i.test(g.farbe) ? g.farbe : '#c8ff2e', wesen: s(g.wesen, 600), dna: Object.fromEntries(Object.keys(GENE).map(k => [k, klemm(Number.isFinite(g.dna?.[k]) ? g.dna[k] : 50)])) as Dna, ep: Math.max(0, Number(g.ep) || 0), missionen: Math.max(0, Number(g.missionen) || 0), wissen: Array.isArray(g.wissen) ? g.wissen.slice(0, 20).map((w: unknown) => s(w, 300)) : [], eltern: Array.isArray(g.eltern) ? g.eltern.slice(0, 2).map((w: unknown) => s(w, 40)) : [], generation: Math.max(1, Number(g.generation) || 1), an: true };
}
