import { neueId, type Einheit, type Leistung } from './typen';
type Z = [string, Einheit, number, number, number]; // Name, Einheit, Verkauf, Einkauf, Stunden pro Einheit

/** Startwerte zum Anpassen, keine Marktpreise. */
export const GEWERKE: Record<string, { name: string; zeilen: Z[] }> = {
  maler: { name: 'Maler', zeilen: [
    ['Wände streichen, 2 Anstriche', 'm²', 18, 3.2, 0.14], ['Decke streichen, 2 Anstriche', 'm²', 21, 3.2, 0.17], ['Abdecken und Abkleben', 'm²', 4.5, 0.8, 0.04],
    ['Risse und Löcher spachteln', 'm²', 12, 1.8, 0.1], ['Tür samt Rahmen lackieren', 'Stk.', 210, 22, 2], ['Tapete entfernen', 'm²', 14, 0.5, 0.14], ['Fassade streichen', 'm²', 38, 7.5, 0.28], ['Malerarbeit in Regie', 'Std.', 92, 0, 1]] },
  gipser: { name: 'Gipser', zeilen: [
    ['Gipskartonwand stellen', 'm²', 98, 32, 0.6], ['Decke abhängen', 'm²', 112, 36, 0.75], ['Grundputz auftragen', 'm²', 42, 9, 0.35], ['Abrieb 1.5 mm', 'm²', 36, 7, 0.28], ['Glattstrich', 'm²', 34, 5, 0.3], ['Gipserarbeit in Regie', 'Std.', 95, 0, 1]] },
  sanitaer: { name: 'Sanitär', zeilen: [
    ['WC ersetzen', 'Stk.', 780, 380, 3.5], ['Lavabo montieren', 'Stk.', 520, 240, 2.5], ['Armatur ersetzen', 'Stk.', 310, 170, 1.2], ['Boiler entkalken', 'Stk.', 390, 45, 3], ['Leitung verlegen', 'm', 78, 24, 0.5], ['Ablauf reinigen', 'Pauschal', 220, 10, 1.5], ['Sanitärarbeit in Regie', 'Std.', 115, 0, 1]] },
  elektro: { name: 'Elektro', zeilen: [
    ['Steckdose setzen', 'Stk.', 165, 32, 1.1], ['Lichtschalter ersetzen', 'Stk.', 95, 22, 0.6], ['Leuchte montieren', 'Stk.', 110, 8, 0.9], ['Kabel einziehen', 'm', 14, 3.2, 0.09], ['Sicherungskasten ersetzen', 'Pauschal', 2400, 1050, 11], ['Elektroarbeit in Regie', 'Std.', 118, 0, 1]] },
  schreiner: { name: 'Schreiner', zeilen: [
    ['Innentür liefern und montieren', 'Stk.', 980, 520, 3.5], ['Einbauschrank nach Mass', 'm', 1450, 560, 9], ['Fenster richten', 'Stk.', 140, 8, 1.2], ['Sockelleisten montieren', 'm', 16, 5, 0.09], ['Arbeitsplatte ersetzen', 'm', 420, 210, 1.8], ['Schreinerarbeit in Regie', 'Std.', 105, 0, 1]] },
  boden: { name: 'Bodenleger', zeilen: [
    ['Parkett verlegen', 'm²', 112, 58, 0.5], ['Parkett schleifen und versiegeln', 'm²', 48, 9, 0.36], ['Vinyl verlegen', 'm²', 78, 38, 0.35], ['Platten verlegen', 'm²', 128, 45, 0.85], ['Alten Boden entfernen', 'm²', 24, 3, 0.22], ['Unterlagsboden ausgleichen', 'm²', 26, 9, 0.16], ['Bodenlegerarbeit in Regie', 'Std.', 98, 0, 1]] },
  garten: { name: 'Gartenbau', zeilen: [
    ['Hecke schneiden', 'm', 15, 0.8, 0.14], ['Rasen mähen', 'm²', 0.9, 0.05, 0.008], ['Rollrasen verlegen', 'm²', 29, 11, 0.18], ['Gartenplatten verlegen', 'm²', 135, 52, 0.9], ['Baum fällen', 'Stk.', 680, 60, 6], ['Grüngut entsorgen', 'Pauschal', 180, 70, 1], ['Gartenarbeit in Regie', 'Std.', 85, 0, 1]] },
  reinigung: { name: 'Reinigung', zeilen: [
    ['Umzugsreinigung mit Abgabegarantie', 'm²', 11, 0.6, 0.13], ['Fenster reinigen', 'Stk.', 24, 0.6, 0.3], ['Büroreinigung', 'Std.', 52, 1, 1], ['Baureinigung', 'm²', 8.5, 0.5, 0.1], ['Teppich shampoonieren', 'm²', 9, 0.9, 0.09], ['Treppenhaus reinigen', 'Pauschal', 95, 3, 1.4]] },
  allround: { name: 'Allrounder / Hauswart', zeilen: [
    ['Möbel montieren', 'Std.', 78, 0, 1], ['Kleine Reparatur vor Ort', 'Pauschal', 145, 15, 1.4], ['Bild oder Regal montieren', 'Stk.', 48, 4, 0.5], ['Silikonfuge erneuern', 'm', 26, 3, 0.22], ['Entsorgung', 'Pauschal', 190, 70, 1.3], ['Arbeit in Regie', 'Std.', 82, 0, 1]] },
};
const ANFAHRT: Z = ['Anfahrt', 'Pauschal', 65, 12, 0.6];
export const startKatalog = (gewerk: string): Leistung[] =>
  [...(GEWERKE[gewerk] ?? GEWERKE.allround).zeilen, ANFAHRT].map(([name, einheit, preis, einkauf, zeit]) => ({ id: neueId(), name, einheit, preis, einkauf, zeit }));
