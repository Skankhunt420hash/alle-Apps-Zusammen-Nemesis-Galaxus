// Swiss QR Code nach SIX Implementation Guidelines QR-Rechnung 2.3:
// ausschliesslich strukturierte Adressen (Typ S).
export type Adresse = { name: string; strasse: string; nr: string; plz: string; ort: string; land?: string };

const mod97 = (s: string) => {
  let r = 0;
  for (const c of s.replace(/[A-Z]/g, x => String(x.charCodeAt(0) - 55))) r = (r * 10 + Number(c)) % 97;
  return r;
};
export const sauber = (s: string) => s.replace(/\s/g, '').toUpperCase();
export const ibanGueltig = (s: string) => { const i = sauber(s); return /^(CH|LI)\d{7}[0-9A-Z]{12}$/.test(i) && mod97(i.slice(4) + i.slice(0, 4)) === 1; };
export const istQrIban = (s: string) => { const iid = Number(sauber(s).slice(4, 9)); return iid >= 30000 && iid <= 31999; };
export const vierer = (s: string) => sauber(s).replace(/(.{4})(?=.)/g, '$1 ');

/** ISO 11649 (RF…) für normale IBAN */
export function rfReferenz(nr: string): string {
  const kern = nr.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 21);
  return 'RF' + String(98 - mod97(kern + 'RF00')).padStart(2, '0') + kern;
}
/** 27-stellige QR-Referenz mit Prüfziffer Modulo 10 rekursiv, nur mit QR-IBAN */
export function qrReferenz(nr: string): string {
  const z = nr.replace(/\D/g, '').slice(-26).padStart(26, '0');
  const t = [0, 9, 4, 6, 8, 2, 7, 1, 3, 5];
  let c = 0;
  for (const x of z) c = t[(c + Number(x)) % 10];
  return z + ((10 - c) % 10);
}
export const referenz = (iban: string, nr: string) => istQrIban(iban) ? { typ: 'QRR' as const, ref: qrReferenz(nr) } : { typ: 'SCOR' as const, ref: rfReferenz(nr) };
export const referenzAnzeige = (typ: string, ref: string) => typ === 'QRR' ? ref.replace(/^(\d{2})(\d{5})(\d{5})(\d{5})(\d{5})(\d{5})$/, '$1 $2 $3 $4 $5 $6') : vierer(ref);

const feld = (s: string, max: number) => s.replace(/[\r\n]+/g, ' ').trim().slice(0, max);
export const adresseVollstaendig = (a: Adresse) => !!(a.name.trim() && a.plz.trim() && a.ort.trim());
const adr = (a: Adresse) => ['S', feld(a.name, 70), feld(a.strasse, 70), feld(a.nr, 16), feld(a.plz, 16), feld(a.ort, 35), a.land || 'CH'];

export function qrInhalt(p: { iban: string; von: Adresse; an?: Adresse; betrag: number; nr: string; mitteilung?: string }): string {
  if (!ibanGueltig(p.iban)) throw new Error('Die IBAN ist ungültig.');
  if (!adresseVollstaendig(p.von)) throw new Error('Die Adresse des Betriebs ist unvollständig.');
  if (!(p.betrag >= 0.01 && p.betrag <= 999999999.99)) throw new Error('Der Betrag muss grösser als null sein.');
  const r = referenz(p.iban, p.nr);
  const an = p.an && adresseVollstaendig(p.an) ? adr(p.an) : Array(7).fill('');
  return ['SPC', '0200', '1', sauber(p.iban), ...adr(p.von), ...Array(7).fill(''), p.betrag.toFixed(2), 'CHF', ...an, r.typ, r.ref, feld(p.mitteilung || '', 140), 'EPD'].join('\n');
}
