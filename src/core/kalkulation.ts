// Übernommen aus Nemesis-Offert-Pilot (trade-calculations.ts) und erweitert um
// den Auftrags-Check, die Idee aus Nemesis-Know-Future: zwei Zeitlinien vergleichen.
import { rappen, summen } from './basis';
import type { Betrieb, Offerte } from './typen';

export function materialBedarf(i: { laenge: number; breite: number; anzahl: number; verschnitt: number; preis: number }) {
  if (!Object.values(i).every(Number.isFinite) || i.laenge <= 0 || i.breite <= 0 || i.anzahl <= 0 || i.verschnitt < 0 || i.verschnitt > 100 || i.preis < 0) return null;
  const flaeche = rappen(i.laenge * i.breite * i.anzahl);
  const menge = rappen(flaeche * (1 + i.verschnitt / 100));
  return { flaeche, menge, kosten: rappen(menge * i.preis) };
}

export function stundenansatz(i: { fixkosten: number; lohn: number; stunden: number; marge: number }) {
  if (!Object.values(i).every(Number.isFinite) || i.fixkosten < 0 || i.lohn < 0 || i.stunden <= 0 || i.marge < 0 || i.marge >= 100 || i.fixkosten + i.lohn <= 0) return null;
  const kosten = (i.fixkosten + i.lohn) / i.stunden;
  return { kosten: rappen(kosten), ansatz: rappen(kosten / (1 - i.marge / 100)) };
}

export type Check = {
  netto: number; material: number; stunden: number; lohn: number; gewinn: number; marge: number;
  proStunde: number; puffer: number; urteil: 'gut' | 'knapp' | 'verlust'; lueckenhaft: boolean;
};
/** Rechnet, was vom Auftrag übrig bleibt, wenn er `mehr` Prozent länger dauert als geplant. */
export function auftragsCheck(o: Pick<Offerte, 'positionen' | 'rabatt' | 'mwstSatz'>, b: Pick<Betrieb, 'kostenStunde'>, mehr = 0): Check {
  const netto = summen(o).netto;
  const material = rappen(o.positionen.reduce((s, p) => s + p.menge * p.einkauf, 0));
  const plan = o.positionen.reduce((s, p) => s + p.menge * (p.einheit === 'Std.' ? 1 : p.zeit), 0);
  const stunden = plan * (1 + mehr / 100);
  const lohn = rappen(stunden * b.kostenStunde);
  const gewinn = rappen(netto - material - lohn);
  const marge = netto > 0 ? gewinn / netto * 100 : 0;
  const maxStunden = b.kostenStunde > 0 ? (netto - material) / b.kostenStunde : 0;
  return {
    netto, material, stunden, lohn, gewinn, marge,
    proStunde: stunden > 0 ? (netto - material) / stunden : 0,
    puffer: maxStunden - stunden,
    urteil: gewinn < 0 ? 'verlust' : marge < 10 ? 'knapp' : 'gut',
    lueckenhaft: o.positionen.some(p => p.menge > 0 && p.preis > 0 && p.einheit !== 'Std.' && !p.zeit && !p.einkauf),
  };
}
