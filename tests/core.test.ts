import { expect, test, describe } from 'vitest';
// @ts-ignore interner Pfad, dient nur als unabhängige Gegenprobe
import { generateQRData } from '../node_modules/swissqrbill/lib/esm/shared/qr-code.js';
import { rechnungAus } from '../src/core/aktionen';
import { rappen, summen, chf, zahl, naechsteNr, waNummer, plusTage, tageZwischen } from '../src/core/basis';
import * as Q from '../src/core/qr';
import { ausText } from '../src/core/erfassen';
import { startKatalog } from '../src/core/katalog';
import { auftragsCheck, materialBedarf, stundenansatz } from '../src/core/kalkulation';
import { aufgaben, postText } from '../src/core/team';
import { csv, finanzen } from '../src/core/finanzen';
import { erstelle, pruefe, aktiv } from '../src/core/lizenz';
import { entwurf, pruefePositionen, waehle } from '../src/core/ki';
import { LEER, type Daten, type Offerte, type Position, type Rechnung } from '../src/core/typen';

const pos = (x: Partial<Position>): Position => ({ id: 'p', text: 'Test', menge: 1, einheit: 'Stk.', preis: 100, einkauf: 0, zeit: 0, ...x });
const off = (x: Partial<Offerte>): Offerte => ({ id: 'o', nr: 'OF-2026-001', kundeId: 'k', titel: 'Wohnzimmer', datum: '2026-12-01', gueltigBis: '2026-12-31', status: 'entwurf', positionen: [pos({})], rabatt: 0, mwstSatz: 8.1, notiz: '', fotos: [], nachgefasst: [], ...x });
const re = (x: Partial<Rechnung>): Rechnung => ({ id: 'r', nr: 'RE-2026-001', kundeId: 'k', titel: 'Wohnzimmer', datum: '2026-11-01', faellig: '2026-12-01', art: 'rechnung', positionen: [pos({})], rabatt: 0, mwstSatz: 0, status: 'offen', mahnungen: [], ...x });
const daten = (x: Partial<Daten>): Daten => ({ ...LEER, kunden: [{ id: 'k', name: 'Anna Muster', firma: '', strasse: 'Weg', nr: '1', plz: '8000', ort: 'Zürich', telefon: '', email: '' }], ...x });

describe('Geld', () => {
  test('Rappen und 5er-Rundung', () => {
    expect(rappen(1.005)).toBe(1.01); expect(rappen(-1.005)).toBe(-1.01);
    const s = summen({ positionen: [pos({ menge: 3, preis: 33.33 })], rabatt: 10, mwstSatz: 8.1 });
    expect(s).toEqual({ zwischen: 99.99, rabatt: 10, netto: 89.99, mwst: 7.29, rundung: 0.02, total: 97.3 });
  });
  test('Format und Eingabe', () => {
    expect(chf(1234567.5)).toBe("1'234'567.50"); expect(chf(-0.001)).toBe('0.00');
    expect(zahl("1'250,50")).toBe(1250.5); expect(zahl('abc')).toBe(0);
  });
  test('Nummern, Telefon, Datum', () => {
    expect(naechsteNr('RE', ['RE-2026-009', 'RE-2025-044'], '2026')).toBe('RE-2026-010');
    expect(waNummer('079 555 12 34')).toBe('41795551234'); expect(waNummer('+41 (0)79 555 12 34')).toBe('41795551234'); expect(waNummer('')).toBe('');
    expect(plusTage('2026-12-30', 30)).toBe('2027-01-29'); expect(tageZwischen('2026-03-28', '2026-03-30')).toBe(2);
  });
});

describe('QR-Rechnung', () => {
  const von = { name: 'Muster Maler GmbH', strasse: 'Bahnhofstrasse', nr: '12a', plz: '8001', ort: 'Zürich' }, an = { name: 'Anna Beispiel', strasse: 'Dorfweg', nr: '3', plz: '3000', ort: 'Bern' };
  test('IBAN und Referenzen', () => {
    expect(Q.ibanGueltig('CH93 0076 2011 6238 5295 7')).toBe(true); expect(Q.ibanGueltig('CH94 0076 2011 6238 5295 7')).toBe(false);
    expect(Q.istQrIban('CH44 3199 9123 0008 8901 2')).toBe(true); expect(Q.istQrIban('CH9300762011623852957')).toBe(false);
    expect(Q.qrReferenz('21000000000313947143000901')).toBe('210000000003139471430009017'); // Beispiel aus den SIX-Richtlinien
    expect(Q.rfReferenz('539007547034')).toBe('RF18539007547034'); // bekanntes ISO-11649-Beispiel
  });
  test.each(['CH9300762011623852957', 'CH4431999123000889012'])('Inhalt identisch mit Referenz-Bibliothek swissqrbill (%s)', iban => {
    const r = Q.referenz(iban, 'RE-2026-007');
    const soll = generateQRData({ currency: 'CHF', amount: 1949.75, reference: r.ref, message: 'Rechnung RE-2026-007',
      creditor: { account: iban, name: von.name, address: von.strasse, buildingNumber: von.nr, zip: 8001, city: von.ort, country: 'CH' },
      debtor: { name: an.name, address: an.strasse, buildingNumber: an.nr, zip: 3000, city: an.ort, country: 'CH' } });
    expect(Q.qrInhalt({ iban, von, an, betrag: 1949.75, nr: 'RE-2026-007', mitteilung: 'Rechnung RE-2026-007' }).split('\n')).toEqual(soll.split(/\r?\n/));
  });
  test('lehnt Unvollständiges ab', () => {
    expect(() => Q.qrInhalt({ iban: 'CH00', von, betrag: 5, nr: '1' })).toThrow(); expect(() => Q.qrInhalt({ iban: 'CH9300762011623852957', von, betrag: 0, nr: '1' })).toThrow();
  });
});

describe('Erfassen aus Text', () => {
  const k = startKatalog('maler');
  test('typische Notiz', () => {
    const p = ausText('45 m2 Wände streichen, 2 Türen lackieren und Anfahrt', k);
    expect(p.map(x => [x.text, x.menge, x.einheit, x.preis, !!x.hinweis])).toEqual([['Wände streichen, 2 Anstriche', 45, 'm²', 18, false], ['Tür samt Rahmen lackieren', 2, 'Stk.', 210, false], ['Anfahrt', 1, 'Pauschal', 65, false]]);
  });
  test('Dezimalkomma, Zahlwort, Unbekanntes ohne geratenen Preis', () => {
    const p = ausText('22,5m² Decke streichen; drei Stunden Malerarbeit; Kronleuchter vergolden', k);
    expect(p.map(x => [x.menge, x.preis])).toEqual([[22.5, 21], [3, 92], [0, 0]]); expect(p[2].hinweis).toMatch(/Katalog/);
  });
  test('falsche Einheit bekommt keinen Preis', () => { const [p] = ausText('4 Stunden Wände streichen', k.filter(l => l.einheit === 'm²')); expect(p.preis).toBe(0); expect(p.hinweis).toBeTruthy(); });
  test('leer', () => expect(ausText('  ', k)).toEqual([]));
});

test('Kalkulation', () => {
  expect(materialBedarf({ laenge: 5, breite: 4, anzahl: 1, verschnitt: 10, preis: 30 })).toEqual({ flaeche: 20, menge: 22, kosten: 660 });
  expect(stundenansatz({ fixkosten: 2000, lohn: 6000, stunden: 100, marge: 20 })).toEqual({ kosten: 80, ansatz: 100 });
  const c = auftragsCheck(off({ positionen: [pos({ menge: 10, preis: 100, einkauf: 20, zeit: 0.5 })] }), { kostenStunde: 60 });
  expect([c.netto, c.material, c.stunden, c.gewinn, c.urteil]).toEqual([1000, 200, 5, 500, 'gut']); expect(c.puffer).toBeCloseTo(8.33, 1);
  expect(auftragsCheck(off({ positionen: [pos({ menge: 10, preis: 40, einkauf: 20, zeit: 0.5 })] }), { kostenStunde: 60 }).urteil).toBe('verlust');
});

describe('Team', () => {
  test('mahnt stufenweise und nicht zu früh', () => {
    expect(aufgaben(daten({ rechnungen: [re({})] }), '2026-12-01')).toHaveLength(0);
    expect(aufgaben(daten({ rechnungen: [re({})] }), '2026-12-02')[0].art).toBe('mahnen');
    expect(aufgaben(daten({ rechnungen: [re({ mahnungen: ['2026-12-05'] })] }), '2026-12-10')).toHaveLength(0);
    expect(aufgaben(daten({ rechnungen: [re({ mahnungen: ['2026-12-05'] })] }), '2026-12-15')[0].grund).toMatch(/Zweite/);
  });
  test('fasst höchstens zweimal nach', () => {
    const o = off({ status: 'versendet', gesendetAm: '2026-12-01' });
    expect(aufgaben(daten({ offerten: [o] }), '2026-12-05')).toHaveLength(0); expect(aufgaben(daten({ offerten: [o] }), '2026-12-06')[0].art).toBe('nachfassen');
    expect(aufgaben(daten({ offerten: [{ ...o, nachgefasst: ['2026-12-06', '2026-12-11'] }] }), '2026-12-30')).toHaveLength(0);
  });
  test('fertiger Auftrag ohne Rechnung fällt auf', () => expect(aufgaben(daten({ offerten: [off({ status: 'angenommen', erledigtAm: '2026-12-10' })] }), '2026-12-10')[0].art).toBe('rechnung'));
  test('Werbetext verrät den Kunden nicht', () => expect(postText(daten({ offerten: [off({})] }), 'o')).not.toMatch(/Anna|Muster|Weg/));
});

test('Finanzen und CSV', () => {
  const d = daten({ rechnungen: [re({}), re({ id: 'r2', nr: 'RE-2026-002', titel: '=SUMME(A1)', status: 'bezahlt', bezahltAm: '2026-12-03' })] });
  const f = finanzen(d, '2026-12-30'); expect([f.offen, f.ueberfaellig, f.bezahltJahr, f.monate.at(-1)!.betrag]).toEqual([100, 100, 100, 100]);
  expect(csv(d)).toContain(`"'=SUMME(A1)"`);
});

test('Freischaltcode', async () => {
  const paar = async () => { const k: any = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); return [await crypto.subtle.exportKey('jwk', k.privateKey), await crypto.subtle.exportKey('jwk', k.publicKey)]; };
  const [pr, pu] = await paar(), [fremd] = await paar();
  const c = await erstelle({ n: 'Müller Söhne', b: '2027-01-31' }, pr, pu);
  expect(await pruefe(c, pu)).toEqual({ n: 'Müller Söhne', b: '2027-01-31' });
  expect(aktiv(await pruefe(c, pu), '2027-01-31')).toBe(true); expect(aktiv(await pruefe(c, pu), '2027-02-01')).toBe(false);
  const [a, , s] = c.split('.'); expect(await pruefe([a, btoa('{"n":"x","b":"2099-01-01"}').replace(/=/g, ''), s].join('.'), pu)).toBeNull();
  await expect(erstelle({ n: 'x', b: '2027-01-01' }, fremd, pu)).rejects.toThrow(); expect(await pruefe('Quatsch', pu)).toBeNull();
});

describe('KI', () => {
  const kat = [{ id: 'deepseek/deepseek-chat-v3', pricing: { prompt: '0.0000003', completion: '0.000001' }, architecture: { input_modalities: ['text'] } }, { id: 'teuer/opus', pricing: { prompt: '0.000015', completion: '0.00007' } }, { id: 'x/y:free', pricing: { prompt: '0', completion: '0' }, architecture: { input_modalities: ['text', 'image'] } }];
  const ki = { an: true, schluessel: 'k', modell: '' }, l = startKatalog('maler');
  test('günstig zuerst, gratis als Reserve, teuer nie', () => { expect(waehle(kat, false)).toEqual(['deepseek/deepseek-chat-v3', 'x/y:free']); expect(waehle(kat, true)).toEqual(['x/y:free']); });
  test('erfundene Preise und IDs werden verworfen', () => { const r = pruefePositionen({ titel: 'T', positionen: [{ text: 'A', menge: 2, preis: 999, katalog: 'gibtsnicht', einheit: 'Stk.' }] }, l); expect(r.positionen[0].preis).toBe(0); expect(r.positionen[0].hinweis).toMatch(/Preis/); });
  test('wechselt bei Fehler, stoppt bei falschem Schlüssel', async () => {
    const benutzt: string[] = [];
    const hole = (async (u: string, o: any) => { if (u.endsWith('/models')) return Response.json({ data: kat }); const m = JSON.parse(o.body).model; benutzt.push(m); return m.includes('deepseek') ? new Response('', { status: 429 }) : Response.json({ choices: [{ message: { content: '```json\n{"titel":"Bad","positionen":[{"text":"Wand","menge":5,"einheit":"m²","katalog":"' + l[0].id + '"}]}\n```' } }] }); }) as any;
    const r = await entwurf(ki, 'x', [], l, hole); expect(benutzt).toEqual(['deepseek/deepseek-chat-v3', 'x/y:free']); expect(r.positionen[0].preis).toBe(18);
    await expect(entwurf(ki, 'x', [], l, (async (u: string) => u.endsWith('/models') ? Response.json({ data: kat }) : new Response('', { status: 401 })) as any)).rejects.toThrow(/abgelehnt/);
  });
});

test('Schlussrechnung zieht Anzahlung korrekt ab, auch mit Rabatt', () => {
  const o = off({ status: 'angenommen', rabatt: 10, positionen: [pos({ preis: 1000 })] });
  const a = { ...rechnungAus(daten({ offerten: [o] }), o, 30), status: 'bezahlt' as const };
  const s = rechnungAus(daten({ offerten: [o], rechnungen: [a] }), o);
  expect(summen(a).netto).toBe(270); expect(summen(s).netto).toBe(630);
  expect(summen(a).total + summen(s).total).toBeCloseTo(summen(o).total, 1);
});
