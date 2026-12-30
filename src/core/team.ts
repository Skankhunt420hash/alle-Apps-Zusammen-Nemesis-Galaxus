// Das digitale Büro-Team, abgeleitet aus Nemesis-Employee: Mitarbeiter bereiten vor,
// der Chef gibt frei. Hier läuft alles nach festen Regeln auf dem Gerät. Es wird nie
// etwas ohne Fingertipp verschickt.
import { chf, datum, findeKunde, heute, kundeName, summen, tageZwischen } from './basis';
import type { Daten, Kunde } from './typen';

export const TEAM = {
  nora: { name: 'Nora', rolle: 'fasst Offerten nach' },
  max: { name: 'Max', rolle: 'holt offenes Geld' },
  rita: { name: 'Rita', rolle: 'schreibt Rechnungen' },
  lia: { name: 'Lia', rolle: 'macht Werbung' },
} as const;
export type Aufgabe = {
  id: string; wer: keyof typeof TEAM; art: 'entwurf' | 'nachfassen' | 'mahnen' | 'rechnung' | 'post' | 'bewertung';
  titel: string; grund: string; text: string; kunde?: Kunde; offerteId?: string; rechnungId?: string; rang: number;
};

const anrede = (k?: Kunde) => `Guten Tag${k?.name ? ' ' + k.name : ''}`;
const gruss = (d: Daten) => `Freundliche Grüsse\n${[d.betrieb.inhaber, d.betrieb.firma].filter(Boolean).join('\n')}`;

export function offertText(d: Daten, id: string): string {
  const o = d.offerten.find(x => x.id === id)!; const k = findeKunde(d, o.kundeId);
  return `${anrede(k)}\n\nVielen Dank für Ihre Anfrage. Hier ist unsere Offerte ${o.nr} für «${o.titel}» über CHF ${chf(summen(o).total)}, gültig bis ${datum(o.gueltigBis)}.\n\nPasst das für Sie? Dann reicht eine kurze Antwort.\n\n${gruss(d)}`;
}
export function rechnungText(d: Daten, id: string): string {
  const r = d.rechnungen.find(x => x.id === id)!; const k = findeKunde(d, r.kundeId);
  return `${anrede(k)}\n\nVielen Dank für den Auftrag. Im Anhang finden Sie die Rechnung ${r.nr} über CHF ${chf(summen(r).total)}, zahlbar bis ${datum(r.faellig)}. Den QR-Code können Sie direkt mit Ihrer Banking-App oder TWINT-fähigen Bank-App scannen.\n\n${gruss(d)}`.replace(' oder TWINT-fähigen Bank-App', '');
}
export function mahnText(d: Daten, id: string): string {
  const r = d.rechnungen.find(x => x.id === id)!; const k = findeKunde(d, r.kundeId);
  const fakt = `Rechnung ${r.nr} vom ${datum(r.datum)} über CHF ${chf(summen(r).total)} war am ${datum(r.faellig)} fällig`;
  const t = [
    `Im Alltag geht schnell etwas unter: Unsere ${fakt}. Dürfen wir Sie bitten, den Betrag in den nächsten 10 Tagen zu überweisen? Falls Sie schon bezahlt haben, ist diese Nachricht hinfällig.`,
    `Unsere ${fakt} und ist trotz Erinnerung noch offen. Bitte überweisen Sie den Betrag innert 10 Tagen. Gibt es ein Problem mit der Rechnung, melden Sie sich bitte kurz.`,
    `Unsere ${fakt}. Trotz zweier Erinnerungen ist keine Zahlung eingegangen. Bitte überweisen Sie den Betrag innert 10 Tagen. Andernfalls behalten wir uns weitere Schritte vor.`,
  ][Math.min(r.mahnungen.length, 2)];
  return `${anrede(k)}\n\n${t}\n\n${gruss(d)}`;
}
export function postText(d: Daten, id: string): string {
  const o = d.offerten.find(x => x.id === id)!;
  const tag = (s: string) => '#' + s.replace(/[^\p{L}\p{N}]/gu, '');
  // Nur Auftragstitel und Ort des eigenen Betriebs: nie Name oder Adresse des Kunden.
  return `Vorher und nachher: ${o.titel}.\n\n${o.positionen.filter(p => p.preis > 0 && !/anfahrt/i.test(p.text)).slice(0, 3).map(p => '• ' + p.text).join('\n')}\n\nEtwas Ähnliches geplant? Schreiben Sie uns, die Offerte kommt schnell.\n${d.betrieb.firma}${d.betrieb.ort ? ', ' + d.betrieb.ort : ''}\n\n${['handwerk', 'vorhernachher', d.betrieb.ort].filter(Boolean).map(tag).join(' ')}`;
}

export function aufgaben(d: Daten, tag = heute()): Aufgabe[] {
  const a: Aufgabe[] = [];
  for (const r of d.rechnungen) {
    const k = findeKunde(d, r.kundeId), t = summen(r).total;
    if (r.status === 'entwurf') a.push({ id: 're' + r.id, wer: 'rita', art: 'rechnung', titel: `Rechnung ${r.nr} verschicken`, grund: `${kundeName(k)}, CHF ${chf(t)}. Liegt als Entwurf bereit.`, text: '', kunde: k, rechnungId: r.id, rang: 2 });
    if (r.status === 'offen' && r.faellig < tag) {
      const letzte = r.mahnungen.at(-1);
      if (r.mahnungen.length < 3 && (!letzte || tageZwischen(letzte, tag) >= 10))
        a.push({ id: 'ma' + r.id, wer: 'max', art: 'mahnen', titel: `${kundeName(k)} an CHF ${chf(t)} erinnern`, grund: `Seit ${tageZwischen(r.faellig, tag)} Tagen überfällig. ${['Erste, freundliche Erinnerung.', 'Zweite Erinnerung.', 'Letzte Mahnung.'][r.mahnungen.length]}`, text: mahnText(d, r.id), kunde: k, rechnungId: r.id, rang: 1 });
    }
    if (r.status === 'bezahlt' && r.art === 'rechnung' && r.bezahltAm && tageZwischen(r.bezahltAm, tag) <= 45 && !r.bewertungAm && d.betrieb.bewertungslink)
      a.push({ id: 'be' + r.id, wer: 'lia', art: 'bewertung', titel: `${kundeName(k)} um eine Bewertung bitten`, grund: 'Hat bezahlt. Der beste Moment zum Fragen.', text: `${anrede(k)}\n\nVielen Dank für die Zahlung und das Vertrauen. Mögen Sie kurz schreiben, wie Sie mit uns zufrieden waren? Das hilft uns sehr:\n${d.betrieb.bewertungslink}\n\n${gruss(d)}`, kunde: k, rechnungId: r.id, rang: 5 });
  }
  for (const o of d.offerten) {
    const k = findeKunde(d, o.kundeId), t = summen(o).total;
    if (o.status === 'entwurf' && tageZwischen(o.datum, tag) >= 1) a.push({ id: 'en' + o.id, wer: 'nora', art: 'entwurf', titel: `Offerte ${o.nr} fertig machen`, grund: `${kundeName(k)} wartet seit ${tageZwischen(o.datum, tag)} ${tageZwischen(o.datum, tag) === 1 ? 'Tag' : 'Tagen'}.`, text: '', kunde: k, offerteId: o.id, rang: 3 });
    if (o.status === 'versendet') {
      const letzte = o.nachgefasst.at(-1) ?? o.gesendetAm ?? o.datum, still = tageZwischen(letzte, tag);
      if (still >= 5 && o.nachgefasst.length < 2) a.push({ id: 'na' + o.id, wer: 'nora', art: 'nachfassen', titel: `Bei ${kundeName(k)} nachfragen`, grund: `${o.titel}, CHF ${chf(t)}. Seit ${still} Tagen keine Antwort.`, text: `${anrede(k)}\n\nKonnten Sie unsere Offerte ${o.nr} für «${o.titel}» schon anschauen? Gerne beantworte ich Fragen oder passe etwas an.${o.gueltigBis >= tag ? ` Die Offerte gilt noch bis ${datum(o.gueltigBis)}.` : ''}\n\n${gruss(d)}`, kunde: k, offerteId: o.id, rang: 3 });
    }
    const rechnung = d.rechnungen.some(r => r.offerteId === o.id && r.art === 'rechnung' && r.status !== 'storniert');
    if (o.status === 'angenommen' && o.erledigtAm && !rechnung) a.push({ id: 'st' + o.id, wer: 'rita', art: 'rechnung', titel: `Rechnung für ${kundeName(k)} stellen`, grund: `${o.titel} ist fertig, CHF ${chf(t)} noch nicht verrechnet.`, text: '', kunde: k, offerteId: o.id, rang: 1.5 });
    if (o.erledigtAm && o.fotos.length >= 2 && !o.gepostetAm && tageZwischen(o.erledigtAm, tag) <= 60) a.push({ id: 'po' + o.id, wer: 'lia', art: 'post', titel: `Vorher-Nachher-Bild zu «${o.titel}»`, grund: `${o.fotos.length} Fotos vorhanden. Bild und Text sind schnell gemacht.`, text: postText(d, o.id), offerteId: o.id, rang: 6 });
  }
  return a.sort((x, y) => x.rang - y.rang);
}
