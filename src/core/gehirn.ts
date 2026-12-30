// BrainMemoryng: Arbeitsgedächtnis (laufende Mission), Episoden (Firmen), Wissen (Lektionen),
// Können (geprüfte Bausteine) und die Nacht (zusammenführen und vergessen).
import { neueId, type Erinnerung, type Skill } from './typen';
const STOPP = new Set('und oder der die das ein eine einen mit für ist sind nicht von auf den dem des im in zu als auch wird werden bei immer nie man sich es app apps'.split(' '));
export const worte = (t: string) => new Set(t.toLowerCase().split(/[^a-zäöüß0-9]+/).filter(w => w.length > 2 && !STOPP.has(w)));
export function aehnlich(a: string, b: string) { const x = worte(a), y = worte(b); let n = 0; x.forEach(w => { if (y.has(w)) n++; }); return n / (x.size + y.size - n || 1); }
const GEHEIM = /(sk-[\w-]{10,}|ghp_\w{20,}|gsk_\w{20,}|AIza[\w-]{20,}|PRIVATE KEY|passwor[dt]\s*[:=])/i;
export function merke(alt: Erinnerung[], neu: { text: string; art: Erinnerung['art']; aus: string }[]): Erinnerung[] {
  const l = [...alt];
  for (const n of neu) {
    if (!n.text || GEHEIM.test(n.text)) continue;
    const i = l.findIndex(e => aehnlich(e.text, n.text) > .55);
    if (i >= 0) l[i] = { ...l[i], staerke: Math.min(9, l[i].staerke + 1), am: Date.now() }; else l.push({ id: neueId(), ...n, staerke: 1, am: Date.now() });
  }
  return nacht(l);
}
const wert = (e: Erinnerung, t = Date.now()) => e.staerke * 2 + (e.art === 'vorliebe' ? 6 : 0) - (t - e.am) / 864e5 / 14;
export const nacht = (l: Erinnerung[], max = 120) => l.length <= max ? l : [...l].sort((a, b) => wert(b) - wert(a)).slice(0, max);
export const erinnere = (l: Erinnerung[], frage: string, n = 6) => [...l].map(e => ({ e, p: aehnlich(e.text, frage) * 60 + wert(e) })).sort((a, b) => b.p - a.p).slice(0, n).map(x => x.e);
export const alsText = (l: Erinnerung[]) => l.length ? '\n\nLEKTIONEN AUS FRÜHEREN MISSIONEN (beachten):\n' + l.map(e => '- ' + e.text).join('\n') : '';
export const bausteine = (s: Skill[]) => { const x = s.filter(k => k.ok && k.an).slice(-5); return x.length ? '\n\nGEPRÜFTE BAUSTEINE (darfst du wörtlich übernehmen, wenn sie passen):\n' + x.map(k => `// ${k.name}: ${k.zweck}\n${k.code}`).join('\n\n') : ''; };
