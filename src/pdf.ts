import { jsPDF } from 'jspdf';
import QR from 'qrcode';
import { chf, datum, findeKunde, summen } from './core/basis';
import { adresseVollstaendig, qrInhalt, referenz, referenzAnzeige, vierer, type Adresse } from './core/qr';
import type { Daten, Kunde, Offerte, Rechnung } from './core/typen';

const kundeAdr = (k?: Kunde): Adresse | undefined => k && { name: k.firma || k.name, strasse: k.strasse, nr: k.nr, plz: k.plz, ort: k.ort };
const zeilen = (a: Adresse) => [a.name, `${a.strasse} ${a.nr}`.trim(), `${a.plz} ${a.ort}`.trim()].filter(Boolean);

function zahlteil(p: jsPDF, d: Daten, r: Rechnung, total: number) {
  const b = d.betrieb, von: Adresse = { name: b.firma, strasse: b.strasse, nr: b.nr, plz: b.plz, ort: b.ort }, an = kundeAdr(findeKunde(d, r.kundeId));
  const mitteilung = `Rechnung ${r.nr}`, ref = referenz(b.iban, r.nr), y0 = 192;
  const qr = QR.create(qrInhalt({ iban: b.iban, von, an, betrag: total, nr: r.nr, mitteilung }), { errorCorrectionLevel: 'M' });
  p.setTextColor(0).setDrawColor(0).setLineWidth(0.15).setFont('helvetica', 'normal').setFontSize(7);
  p.text('Vor der Einzahlung abzutrennen', 105, y0 - 1.5, { align: 'center' });
  p.setLineDashPattern([1.2, 1.2], 0).line(0, y0, 210, y0).line(62, y0, 62, 297).setLineDashPattern([], 0);
  const titel = (t: string, x: number) => p.setFont('helvetica', 'bold').setFontSize(11).text(t, x, y0 + 8.5);
  titel('Empfangsschein', 5); titel('Zahlteil', 67);
  const block = (x: number, y: number, kopf: string, ls: string[], gross: boolean, breite: number) => {
    const h = gross ? 3.9 : 3.2;
    p.setFont('helvetica', 'bold').setFontSize(gross ? 8 : 6).text(kopf, x, y); y += h;
    p.setFont('helvetica', 'normal').setFontSize(gross ? 10 : 8);
    for (const l of ls.flatMap(s => p.splitTextToSize(s, breite) as string[])) { p.text(l, x, y); y += h; }
    return y + h * 0.6;
  };
  const ecken = (x: number, y: number, w: number, h: number) => { p.setLineWidth(0.26); for (const [cx, cy, dx, dy] of [[x, y, 3, 2], [x + w, y, -3, 2], [x, y + h, 3, -2], [x + w, y + h, -3, -2]]) p.line(cx, cy, cx + dx, cy).line(cx, cy, cx, cy + dy); };
  const voll = an && adresseVollstaendig(an);
  const info = (x: number, y: number, gross: boolean, breite: number) => {
    y = block(x, y, 'Konto / Zahlbar an', [vierer(b.iban), ...zeilen(von)], gross, breite);
    y = block(x, y, 'Referenz', [referenzAnzeige(ref.typ, ref.ref)], gross, breite);
    if (gross) y = block(x, y, 'Zusätzliche Informationen', [mitteilung], gross, breite);
    if (voll) block(x, y, 'Zahlbar durch', zeilen(an), gross, breite);
    else { block(x, y, 'Zahlbar durch (Name/Adresse)', [], gross, breite); ecken(x, y + 1.5, gross ? 65 : 52, gross ? 25 : 20); }
  };
  info(5, y0 + 14, false, 52); info(118, y0 + 8.5, true, 85);
  const betrag = chf(total).replace(/'/g, ' ');
  for (const [x, gross] of [[5, false], [67, true]] as const) { block(x, y0 + 71, 'Währung', ['CHF'], gross, 20); block(x + (gross ? 14 : 12), y0 + 71, 'Betrag', [betrag], gross, 40); }
  p.setFont('helvetica', 'bold').setFontSize(6).text('Annahmestelle', 57, y0 + 84, { align: 'right' });
  // QR 46 x 46 mm mit Schweizerkreuz 7 mm
  const n = qr.modules.size, g = 46 / n, qx = 67, qy = y0 + 17; p.setFillColor(0, 0, 0);
  for (let z = 0; z < n; z++) for (let s = 0; s < n; s++) {
    if (!qr.modules.get(z, s)) continue; let w = 1; while (s + w < n && qr.modules.get(z, s + w)) w++;
    p.rect(qx + s * g, qy + z * g, w * g + 0.01, g + 0.01, 'F'); s += w;
  }
  const m = [qx + 23, qy + 23]; p.setFillColor(255, 255, 255).rect(m[0] - 3.5, m[1] - 3.5, 7, 7, 'F'); p.setFillColor(0, 0, 0).rect(m[0] - 3, m[1] - 3, 6, 6, 'F');
  p.setFillColor(255, 255, 255).rect(m[0] - 0.6, m[1] - 1.95, 1.2, 3.9, 'F').rect(m[0] - 1.95, m[1] - 0.6, 3.9, 1.2, 'F');
}

export function dokument(d: Daten, x: Offerte | Rechnung): { blob: Blob; name: string } {
  const p = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const b = d.betrieb, k = findeKunde(d, x.kundeId), re = 'faellig' in x ? x : null, of = re ? null : x as Offerte, s = summen(x);
  const L = 20, R = 190; let y = 20;
  const t = (txt: string, tx: number, ty: number, o: { g?: number; f?: boolean; r?: boolean; grau?: boolean } = {}) => p.setFont('helvetica', o.f ? 'bold' : 'normal').setFontSize(o.g ?? 10).setTextColor(o.grau ? 95 : 20).text(txt, tx, ty, { align: o.r ? 'right' : 'left' });
  const fuss = () => { if (d.demo) { p.setFontSize(9).setTextColor(190, 40, 20).text('MUSTER, nicht bezahlen', 105, 10, { align: 'center' }); } };
  const neu = (h: number) => { if (y + h > 280) { fuss(); p.addPage(); y = 22; } };
  if (b.logo) try { const i = p.getImageProperties(b.logo), f = Math.min(45 / i.width, 20 / i.height); p.addImage(b.logo, L, 14, i.width * f, i.height * f); } catch { /* Logo unlesbar: Text genügt */ }
  t(b.firma, R, y, { f: true, g: 12, r: true });
  [`${b.strasse} ${b.nr}`.trim(), `${b.plz} ${b.ort}`.trim(), b.telefon, b.email, b.web, b.mwst && b.uid ? `${b.uid} MWST` : b.uid].filter(Boolean).forEach((z, i) => t(z, R, y + 5 + i * 4.3, { g: 9, r: true, grau: true }));
  y = 56; if (k) [k.firma, k.name, `${k.strasse} ${k.nr}`.trim(), `${k.plz} ${k.ort}`.trim()].filter(Boolean).forEach((z, i) => t(z, L, y + i * 5));
  y = 88; const art = of ? 'Offerte' : re!.art === 'anzahlung' ? 'Anzahlungsrechnung' : 'Rechnung';
  t(`${art} ${x.nr}`, L, y, { f: true, g: 18 }); y += 7;
  for (const z of p.setFont('helvetica', 'normal').setFontSize(11).splitTextToSize(x.titel, 165)) { t(z, L, y, { g: 11 }); y += 5; }
  t(`Datum ${datum(x.datum)}     ${of ? 'Gültig bis ' + datum(of.gueltigBis) : 'Zahlbar bis ' + datum(re!.faellig)}`, L, y + 1, { g: 9, grau: true }); y += 11;
  const kopf = () => { t('Leistung', L, y, { f: true, g: 9 }); t('Menge', 126, y, { f: true, g: 9, r: true }); t('Preis', 158, y, { f: true, g: 9, r: true }); t('CHF', R, y, { f: true, g: 9, r: true }); p.setDrawColor(20).setLineWidth(0.4).line(L, y + 2, R, y + 2); y += 7.5; };
  kopf();
  for (const o of x.positionen) {
    const ls = p.setFont('helvetica', 'normal').setFontSize(10).splitTextToSize(o.text, 84) as string[];
    if (y + ls.length * 4.6 > 275) { fuss(); p.addPage(); y = 22; kopf(); }
    ls.forEach((z, i) => t(z, L, y + i * 4.6)); t(`${chf(o.menge, Number.isInteger(o.menge) ? 0 : 2)} ${o.einheit}`, 126, y, { r: true }); t(chf(o.preis), 158, y, { r: true }); t(chf(o.menge * o.preis), R, y, { r: true });
    y += ls.length * 4.6 + 1.6; p.setDrawColor(222).setLineWidth(0.15).line(L, y - 1.6, R, y - 1.6); y += 2.8;
  }
  neu(34); const z = (a: string, w: number, f = false) => { t(a, 126, y, { f, g: f ? 12 : 10 }); t(chf(w), R, y, { f, r: true, g: f ? 12 : 10 }); y += f ? 7 : 5.2; };
  y += 1; if (s.rabatt || x.mwstSatz) z('Zwischentotal', s.zwischen); if (s.rabatt) z(`Rabatt ${x.rabatt}%`, -s.rabatt); if (x.mwstSatz) z(`MWST ${x.mwstSatz}%`, s.mwst); if (s.rundung) z('Rundung', s.rundung);
  p.setDrawColor(20).setLineWidth(0.4).line(126, y - 2.6, R, y - 2.6); y += 2.4; z('Total CHF', s.total, true);
  if (of?.notiz) { const ls = p.setFont('helvetica', 'normal').setFontSize(10).splitTextToSize(of.notiz, 165) as string[]; for (const l of ls) { neu(6); t(l, L, y); y += 4.8; } y += 3; }
  if (of) {
    neu(40); y += 6;
    if (of.unterschrift) { try { p.addImage(of.unterschrift, 'PNG', L, y, 55, 18); } catch { /* egal */ } t(`Angenommen am ${datum(of.entschiedenAm ?? of.datum)}`, L, y + 24, { g: 9, grau: true }); }
    else { t('Einverstanden, Ort und Datum', L, y + 18, { g: 9, grau: true }); t('Unterschrift', 110, y + 18, { g: 9, grau: true }); p.setDrawColor(120).setLineWidth(0.2).line(L, y + 13, 95, y + 13).line(110, y + 13, R, y + 13); }
  } else if (s.total > 0) { if (y > 184) { fuss(); p.addPage(); } fuss(); zahlteil(p, d, re!, s.total); return { blob: p.output('blob'), name: `Rechnung-${x.nr}.pdf` }; }
  fuss(); return { blob: p.output('blob'), name: `${art}-${x.nr}.pdf` };
}
