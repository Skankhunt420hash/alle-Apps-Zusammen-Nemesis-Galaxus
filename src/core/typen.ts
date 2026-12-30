export type Einheit = 'Std.' | 'Stk.' | 'm²' | 'm' | 'Pauschal';
export const EINHEITEN: Einheit[] = ['Std.', 'Stk.', 'm²', 'm', 'Pauschal'];

export type Betrieb = {
  firma: string; inhaber: string; strasse: string; nr: string; plz: string; ort: string;
  email: string; telefon: string; web: string; iban: string; uid: string;
  mwst: boolean; mwstSatz: number; gewerk: string; logo: string;
  /** Was eine Arbeitsstunde den Betrieb selbst kostet (Lohn, Sozialkosten, Fahrzeug, Werkzeug) */
  kostenStunde: number;
  zahlungsfrist: number; gueltigTage: number; bewertungslink: string;
};
export type Kunde = { id: string; name: string; firma: string; strasse: string; nr: string; plz: string; ort: string; telefon: string; email: string };
/** einkauf = Materialkosten pro Einheit, zeit = Arbeitsstunden pro Einheit */
export type Leistung = { id: string; name: string; einheit: Einheit; preis: number; einkauf: number; zeit: number };
export type Position = { id: string; text: string; menge: number; einheit: Einheit; preis: number; einkauf: number; zeit: number; hinweis?: string };

export type OffertStatus = 'entwurf' | 'versendet' | 'angenommen' | 'abgelehnt';
export type Offerte = {
  id: string; nr: string; kundeId: string; titel: string; datum: string; gueltigBis: string; status: OffertStatus;
  positionen: Position[]; rabatt: number; mwstSatz: number; notiz: string; fotos: string[];
  gesendetAm?: string; entschiedenAm?: string; unterschrift?: string; nachgefasst: string[]; erledigtAm?: string; gepostetAm?: string;
};
export type RechnungStatus = 'entwurf' | 'offen' | 'bezahlt' | 'storniert';
export type Rechnung = {
  id: string; nr: string; offerteId?: string; kundeId: string; titel: string; datum: string; faellig: string;
  art: 'rechnung' | 'anzahlung'; positionen: Position[]; rabatt: number; mwstSatz: number; status: RechnungStatus;
  bezahltAm?: string; mahnungen: string[]; bewertungAm?: string;
};
export type Ki = { an: boolean; schluessel: string; modell: string };
export type Daten = {
  v: 1; eingerichtet: boolean; demo: boolean; betrieb: Betrieb; kunden: Kunde[]; leistungen: Leistung[];
  offerten: Offerte[]; rechnungen: Rechnung[]; lizenz: string; verbraucht: number; ki: Ki; sicherungAm?: string;
};

export const LEER: Daten = {
  v: 1, eingerichtet: false, demo: false,
  betrieb: { firma: '', inhaber: '', strasse: '', nr: '', plz: '', ort: '', email: '', telefon: '', web: '', iban: '', uid: '', mwst: false, mwstSatz: 8.1, gewerk: 'maler', logo: '', kostenStunde: 58, zahlungsfrist: 30, gueltigTage: 30, bewertungslink: '' },
  kunden: [], leistungen: [], offerten: [], rechnungen: [], lizenz: '', verbraucht: 0, ki: { an: false, schluessel: '', modell: '' },
};
export const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
