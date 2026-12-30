import type { Daten, Kunde, Position } from './typen';

/** Kaufmännisch auf Rappen. toPrecision fängt Gleitkommafehler wie 1.005 ab. */
export const rappen = (x: number) => Math.sign(x) * Math.round(Number((Math.abs(x) * 100).toPrecision(12))) / 100;
const fuenfRappen = (x: number) => Math.round(Number((x * 20).toPrecision(12))) / 20;

export type Summen = { zwischen: number; rabatt: number; netto: number; mwst: number; rundung: number; total: number };
export function summen(d: { positionen: Position[]; rabatt: number; mwstSatz: number }): Summen {
  const zwischen = rappen(d.positionen.reduce((s, p) => s + rappen(p.menge * p.preis), 0));
  const rabatt = rappen(zwischen * d.rabatt / 100);
  const netto = rappen(zwischen - rabatt);
  const mwst = rappen(netto * d.mwstSatz / 100);
  const genau = rappen(netto + mwst);
  const total = rappen(fuenfRappen(genau));
  return { zwischen, rabatt, netto, mwst, rundung: rappen(total - genau), total };
}

export function chf(x: number, stellen = 2): string {
  const [g, r] = Math.abs(x).toFixed(stellen).split('.');
  return (x < 0 && Number(x.toFixed(stellen)) !== 0 ? '-' : '') + g.replace(/\B(?=(\d{3})+(?!\d))/g, "'") + (r ? '.' + r : '');
}

/** Zahl aus Benutzereingabe: 1'250.50, 1250,5, 12 */
export function zahl(s: string): number {
  const n = Number(String(s).replace(/['’\s]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const heute = () => iso(new Date());
const alsDatum = (s: string) => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t, 12); };
export const plusTage = (s: string, n: number) => { const d = alsDatum(s); d.setDate(d.getDate() + n); return iso(d); };
export const tageZwischen = (a: string, b: string) => Math.round((alsDatum(b).getTime() - alsDatum(a).getTime()) / 86400000);
export const datum = (s: string) => { const [j, m, t] = s.split('-'); return `${t}.${m}.${j}`; };

export function naechsteNr(prefix: string, vorhandene: string[], jahr: string): string {
  const start = `${prefix}-${jahr}-`;
  const max = vorhandene.filter(n => n.startsWith(start)).reduce((m, n) => Math.max(m, Number(n.slice(start.length)) || 0), 0);
  return start + String(max + 1).padStart(3, '0');
}

export const kundeName = (k?: Kunde) => (k ? k.firma || k.name : 'Kunde fehlt');
export const findeKunde = (d: Daten, id: string) => d.kunden.find(k => k.id === id);
/** Schweizer Nummer für wa.me: 079 123 45 67 → 41791234567 */
export function waNummer(t: string): string {
  let n = t.replace(/\(0\)/g, '').replace(/[^\d+]/g, '');
  if (n.startsWith('+')) n = n.slice(1); else if (n.startsWith('00')) n = n.slice(2); else if (n.startsWith('0')) n = '41' + n.slice(1);
  return n.length >= 10 ? n : '';
}
