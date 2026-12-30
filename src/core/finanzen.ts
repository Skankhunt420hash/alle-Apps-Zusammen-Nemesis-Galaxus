import { chf, findeKunde, heute, kundeName, summen } from './basis';
import type { Daten } from './typen';

export function finanzen(d: Daten, tag = heute()) {
  const offen = d.rechnungen.filter(r => r.status === 'offen');
  const s = (l: typeof offen) => l.reduce((x, r) => x + summen(r).total, 0);
  const jahr = tag.slice(0, 4);
  const [j, m] = tag.split('-').map(Number);
  const monate = Array.from({ length: 6 }, (_, i) => {
    const x = new Date(j, m - 6 + i, 1); const key = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`;
    return { key, name: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'][x.getMonth()], betrag: s(d.rechnungen.filter(r => r.status === 'bezahlt' && r.bezahltAm?.startsWith(key))) };
  });
  const entschieden = d.offerten.filter(o => o.status === 'angenommen' || o.status === 'abgelehnt');
  const imJahr = d.rechnungen.filter(r => (r.status === 'offen' || r.status === 'bezahlt') && r.datum.startsWith(jahr));
  return {
    offen: s(offen), ueberfaellig: s(offen.filter(r => r.faellig < tag)), anzahlOffen: offen.length,
    bezahltJahr: s(d.rechnungen.filter(r => r.status === 'bezahlt' && r.bezahltAm?.startsWith(jahr))),
    mwstJahr: imJahr.reduce((x, r) => x + summen(r).mwst, 0),
    pipeline: d.offerten.filter(o => o.status === 'versendet').reduce((x, o) => x + summen(o).total, 0),
    quote: entschieden.length ? Math.round(entschieden.filter(o => o.status === 'angenommen').length / entschieden.length * 100) : null,
    monate,
  };
}

/** CSV für den Treuhänder. Semikolon und BOM, damit Excel es direkt richtig öffnet. */
export function csv(d: Daten): string {
  const f = (x: string) => { const s = /^[=+\-@\t\r]/.test(x) ? "'" + x : x; return `"${s.replace(/"/g, '""')}"`; };
  const n = (x: number) => chf(x).replace(/'/g, '');
  const z = d.rechnungen.filter(r => r.status !== 'entwurf').map(r => { const s = summen(r); return [f(r.nr), r.datum, r.faellig, f(kundeName(findeKunde(d, r.kundeId))), f(r.titel), n(s.netto), String(r.mwstSatz), n(s.mwst), n(s.rundung), n(s.total), r.status, r.bezahltAm ?? ''].join(';'); });
  return '\uFEFF' + ['Nummer;Datum;Fällig;Kunde;Titel;Netto;MWST-Satz;MWST;Rundung;Total;Status;Bezahlt am', ...z].join('\r\n');
}
