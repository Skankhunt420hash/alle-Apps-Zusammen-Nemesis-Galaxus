// Beispielbetrieb zum Vorführen. Frei erfunden; IBAN ist das öffentliche SIX-Beispiel.
import { heute, plusTage } from './basis';
import { startKatalog } from './katalog';
import { LEER, neueId, type Daten, type Offerte, type Position, type Rechnung } from './typen';

export function demo(alt: Daten): Daten {
  const t = heute(), vor = (n: number) => plusTage(t, -n), j = t.slice(0, 4), kat = startKatalog('maler');
  const p = (name: string, menge: number): Position => { const l = kat.find(x => x.name.startsWith(name))!; return { id: neueId(), text: l.name, menge, einheit: l.einheit, preis: l.preis, einkauf: l.einkauf, zeit: l.zeit }; };
  const kunden = [
    { id: 'd1', name: 'Sandra Keller', firma: '', strasse: 'Lindenweg', nr: '14', plz: '8400', ort: 'Winterthur', telefon: '079 555 01 14', email: 'sandra@example.ch' },
    { id: 'd2', name: 'Marco Brunner', firma: 'Verwaltung Brunner AG', strasse: 'Industriestrasse', nr: '8', plz: '8304', ort: 'Wallisellen', telefon: '044 555 02 08', email: 'marco@example.ch' },
    { id: 'd3', name: 'Elif Yilmaz', firma: '', strasse: 'Seestrasse', nr: '51', plz: '8610', ort: 'Uster', telefon: '076 555 03 51', email: 'elif@example.ch' }];
  const o = (nr: number, kundeId: string, titel: string, tage: number, positionen: Position[], x: Partial<Offerte>): Offerte => ({ id: 'do' + nr, nr: `OF-${j}-00${nr}`, kundeId, titel, datum: vor(tage), gueltigBis: plusTage(vor(tage), 30), status: 'versendet', positionen, rabatt: 0, mwstSatz: 8.1, notiz: '', fotos: [], nachgefasst: [], gesendetAm: vor(tage), ...x });
  const wohn = [p('Abdecken', 62), p('Wände', 62), p('Decke', 28), p('Tür', 3), p('Anfahrt', 1)], haus = [p('Risse', 40), p('Wände', 180), p('Anfahrt', 2)], kueche = [p('Wände', 24), p('Decke', 12), p('Anfahrt', 1)], fass = [p('Fassade', 140), p('Malerarbeit', 12)];
  const r = (nr: number, off: Offerte, tage: number, x: Partial<Rechnung>): Rechnung => ({ id: 'dr' + nr, nr: `RE-${j}-00${nr}`, offerteId: off.id, kundeId: off.kundeId, titel: off.titel, datum: vor(tage), faellig: plusTage(vor(tage), 30), art: 'rechnung', positionen: off.positionen, rabatt: 0, mwstSatz: 8.1, status: 'offen', mahnungen: [], ...x });
  const o1 = o(1, 'd2', 'Treppenhaus streichen', 70, haus, { status: 'angenommen', entschiedenAm: vor(64), erledigtAm: vor(50) }), o2 = o(2, 'd3', 'Küche streichen', 55, kueche, { status: 'angenommen', entschiedenAm: vor(52), erledigtAm: vor(45) });
  return { ...LEER, ki: alt.ki, lizenz: alt.lizenz, verbraucht: alt.verbraucht, eingerichtet: true, demo: true, leistungen: kat, kunden,
    betrieb: { ...LEER.betrieb, firma: 'Malerei Sonnenberg', inhaber: 'Reto Sonnenberg', strasse: 'Werkstrasse', nr: '5', plz: '8400', ort: 'Winterthur', telefon: '052 555 00 05', email: 'info@example.ch', iban: 'CH93 0076 2011 6238 5295 7', mwst: true, uid: 'CHE-000.000.000', gewerk: 'maler' },
    offerten: [o(4, 'd3', 'Fassade Nordseite', 0, fass, { status: 'entwurf', gesendetAm: undefined }), o(3, 'd1', 'Wohnzimmer und Gang', 8, wohn, {}), o2, o1],
    rechnungen: [r(2, o2, 44, { status: 'bezahlt', bezahltAm: vor(20) }), r(1, o1, 48, {})] };
}
