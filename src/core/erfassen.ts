// Macht aus "45 m2 Wände streichen, 2 Türen lackieren und Anfahrt" Offertpositionen.
// Läuft ohne Internet und ohne KI. Regel aus dem Offert-Pilot: Preise kommen nur aus dem
// eigenen Katalog, nie geraten; Unklares wird markiert.
import { neueId, type Einheit, type Leistung, type Position } from './typen';

const ZAHLWORT: Record<string, number> = { ein: 1, eine: 1, einen: 1, einer: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwölf: 12 };
const EINHEIT: [RegExp, Einheit][] = [
  [/^(m2|m²|qm|quadratmeter[n]?|quadrat)$/i, 'm²'], [/^(std\.?|stunden?|h)$/i, 'Std.'],
  [/^(m|meter[n]?|lfm|laufmeter[n]?)$/i, 'm'], [/^(stk\.?|stück|mal|x|×)$/i, 'Stk.'], [/^(pauschal|pausch\.?)$/i, 'Pauschal'],
];
const FUELL = new Set(['und', 'mit', 'der', 'die', 'das', 'den', 'dem', 'im', 'in', 'an', 'am', 'auf', 'ca', 'etwa', 'noch', 'dazu', 'plus', 'sowie', 'samt', 'von', 'für', 'alle', 'wir', 'müssen', 'bitte', 'arbeit']);
const norm = (s: string) => s.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u').replace(/ß/g, 'ss');
const worte = (s: string) => (s.toLowerCase().match(/[a-zäöüß]{3,}/g) ?? []).filter(w => !FUELL.has(w)).map(norm);
const aehnlich = (a: string, b: string) => {
  const n = Math.min(a.length, b.length);
  if (n < 4) return a === b;
  let i = 0; while (i < n && a[i] === b[i]) i++;
  return i >= Math.max(4, Math.ceil(n * 0.7)) || (n >= 5 && (a.includes(b) || b.includes(a)));
};

export function passendeLeistung(text: string, katalog: Leistung[], einheit?: Einheit): Leistung | undefined {
  const w = worte(text);
  let best: Leistung | undefined, wert = 0;
  for (const l of katalog) {
    const lw = worte(l.name);
    const treffer = w.filter(x => lw.some(y => aehnlich(x, y))).length;
    if (!treffer || !w.length) continue;
    const s = treffer / w.length + treffer / Math.max(1, lw.length) + (einheit && einheit === l.einheit ? 0.4 : 0);
    if (treffer / w.length >= 0.5 && s > wert) { best = l; wert = s; }
  }
  return best;
}

export function ausText(text: string, katalog: Leistung[]): Position[] {
  const teile = text.replace(/(\d),(\d)/g, '$1.$2').split(/[,;\n]+|\.\s+|\s+(?:und|sowie|plus|dazu)\s+(?=(?:\d|ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|noch|anfahrt|die\s|das\s|den\s))/i).map(s => s?.trim().replace(/\.$/, '')).filter(s => s && /[a-zäöü]{3}/i.test(s));
  return teile.slice(0, 30).map(roh => {
    let rest = roh.replace(/(\d)(m2|m²|qm|m|h|x|std)\b/gi, '$1 $2').replace(/(\d)m²/g, '$1 m²');
    let menge = 0, einheit: Einheit | undefined;
    const tok = rest.split(/\s+/);
    for (let i = 0; i < tok.length; i++) {
      const n = /^\d+(\.\d+)?$/.test(tok[i]) ? Number(tok[i]) : ZAHLWORT[tok[i].toLowerCase()];
      if (!n) continue;
      menge = n;
      const e = EINHEIT.find(([r]) => r.test(tok[i + 1] ?? ''));
      einheit = e?.[1];
      tok.splice(i, e ? 2 : 1);
      break;
    }
    rest = tok.join(' ').trim() || roh;
    const l = passendeLeistung(rest, katalog, einheit);
    const einmalig = l?.einheit === 'Pauschal';
    const einheitPasst = !einheit || !l || l.einheit === einheit || (einheit === 'Stk.' && einmalig);
    const m = menge || (einmalig ? 1 : 0);
    const hinweis = !l ? 'Nicht im Katalog. Preis ergänzen.' : !einheitPasst ? `Katalogpreis gilt pro ${l.einheit}. Menge prüfen.` : !m ? 'Menge fehlt.' : undefined;
    return l && einheitPasst
      ? { id: neueId(), text: l.name, menge: m, einheit: l.einheit, preis: l.preis, einkauf: l.einkauf, zeit: l.zeit, hinweis }
      : { id: neueId(), text: rest[0].toUpperCase() + rest.slice(1), menge: m, einheit: einheit ?? 'Pauschal', preis: 0, einkauf: 0, zeit: 0, hinweis };
  });
}
