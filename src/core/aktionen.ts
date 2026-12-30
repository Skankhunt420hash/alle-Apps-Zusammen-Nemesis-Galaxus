import { heute, naechsteNr, plusTage, summen } from './basis';
import { neueId, type Daten, type Offerte, type Rechnung } from './typen';

export function neueOfferte(d: Daten, x: Partial<Offerte> = {}): Offerte {
  const t = heute();
  return { id: neueId(), nr: naechsteNr('OF', d.offerten.map(o => o.nr), t.slice(0, 4)), kundeId: '', titel: '', datum: t, gueltigBis: plusTage(t, d.betrieb.gueltigTage), status: 'entwurf', positionen: [], rabatt: 0, mwstSatz: d.betrieb.mwst ? d.betrieb.mwstSatz : 0, notiz: '', fotos: [], nachgefasst: [], ...x };
}
/** Schlussrechnung zieht bereits gestellte Anzahlungen ab. prozent < 100 ergibt eine Anzahlungsrechnung. */
export function rechnungAus(d: Daten, o: Offerte, prozent = 100): Rechnung {
  const t = heute(), basis = { id: neueId(), nr: naechsteNr('RE', d.rechnungen.map(r => r.nr), t.slice(0, 4)), offerteId: o.id, kundeId: o.kundeId, titel: o.titel, datum: t, faellig: plusTage(t, d.betrieb.zahlungsfrist), mwstSatz: o.mwstSatz, status: 'entwurf' as const, mahnungen: [] };
  const pos = (text: string, preis: number) => ({ id: neueId(), text, menge: 1, einheit: 'Pauschal' as const, preis, einkauf: 0, zeit: 0 });
  if (prozent < 100) return { ...basis, art: 'anzahlung', rabatt: 0, positionen: [pos(`Anzahlung ${prozent}% gemäss Offerte ${o.nr}`, Math.round(summen(o).netto * prozent) / 100)] };
  const anz = d.rechnungen.filter(r => r.offerteId === o.id && r.art === 'anzahlung' && (r.status === 'offen' || r.status === 'bezahlt'));
  const rab = summen(o).rabatt;
  // Mit Anzahlungen wird der Rabatt als eigene Zeile geführt, sonst würde er auch den Abzug kürzen.
  return { ...basis, art: 'rechnung', rabatt: anz.length ? 0 : o.rabatt, positionen: [...o.positionen, ...(anz.length && rab ? [pos(`Rabatt ${o.rabatt}%`, -rab)] : []), ...anz.map(r => pos(`Abzüglich Anzahlung ${r.nr}`, -summen(r).netto))] };
}
