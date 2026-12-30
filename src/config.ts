/** Angaben des Anbieters. Leer = Knopf wird nicht gezeigt. */
export const APP = "Nemesis Meister";
export const PREIS_MONAT = 29;
export const PREIS_JAHR = 290;
/** WhatsApp-Nummer für Bestellungen, z. B. 41791234567 */
export const KONTAKT_WHATSAPP: string = import.meta.env?.VITE_KONTAKT_WHATSAPP ?? "";
/** Stripe- oder TWINT-Zahlungslink */
export const ZAHLLINK: string = import.meta.env?.VITE_ZAHLLINK ?? "";
/** Öffentlicher Schlüssel zum Prüfen der Freischaltcodes. Der private liegt nur beim Betreiber. */
export const OEFFENTLICH: JsonWebKey = {"kty":"EC","crv":"P-256","x":"YgI4b7p1HDMKTTNf5xHecKD8g_n6UbFBiFa_uv3IlaA","y":"WTreNdkD77r_jnEIe7xx-FgIwvlaEp3cOQ6HklsfV7A"};
