# Nemesis Meister

Büro-App für Schweizer Handwerksbetriebe: vom Foto zur bezahlten Rechnung.
Läuft als Web-App und als Android-App, ohne Konto, ohne eigenen Server und ohne Netz.

**Ablauf:** Arbeit tippen, sprechen oder fotografieren → Offerte → Gewinn prüfen → Unterschrift → QR-Rechnung → Erinnerung → Vorher-Nachher-Bild als Werbung.

## Was aus welchem Projekt stammt

| Projekt | Teil in dieser App |
|---|---|
| Offert-Pilot | Kalkulation und Positionen (übernommen und angepasst) |
| Know-Future | Prüfung, ob sich ein Auftrag lohnt |
| Employee AI | Büro-Team, das Schritte vorbereitet; der Mensch gibt frei |
| CloneForge | Wechsel zwischen günstigen KI-Modellen mit Preisdeckel |
| Finanzen AI | Einnahmen, offene Beträge, CSV |
| Influencer / Videos AI | Vorher-Nachher-Bild mit fertigem Text |

Bis auf die Kalkulation sind es neu geschriebene Umsetzungen der Idee, kein kopierter Code.

## Befehle

Braucht Node 24 oder neuer (für die Android-Schritte).

```bash
npm ci
npm run dev          # Entwicklung
npm test             # Rechnen, QR-Inhalt, Lizenz, Texterkennung
npm run build        # Web-App nach dist/
npm run e2e          # ganzer Ablauf im Browser (nach build; braucht Playwright und Chromium)
npm run android      # Web-App ins Android-Projekt übernehmen
```

GitHub Actions baut bei jedem Push eine Test-APK (Actions → Lauf → Artifacts).

## Vor dem Verkauf eintragen

Als Repository-Variablen (Settings → Secrets and variables → Actions → Variables) oder in `.env`:

- `VITE_KONTAKT_WHATSAPP`: Nummer für Bestellungen, z. B. `41790000000`
- `VITE_ZAHLLINK`: Zahlungslink

Preise stehen in `src/config.ts`.

## Freischaltcodes

Drei Dokumente sind gratis, danach braucht es einen signierten Code. Betreiberseite: Mehr → siebenmal auf die Versionszeile tippen, dann den privaten Schlüssel einfügen. **Der private Schlüssel gehört nie ins Repository.** Geht er verloren, muss ein neues Schlüsselpaar in `src/config.ts`; alte Codes gelten dann nicht mehr.

## Grenzen

- Daten liegen nur auf dem Gerät. Regelmässig unter Mehr → Sicherung exportieren. Browser können Daten löschen, besonders Safari ohne Installation auf dem Startbildschirm.
- Die Gratisgrenze wird auf dem Gerät geprüft und lässt sich technisch umgehen.
- Katalogpreise sind Startwerte, keine Marktpreise. Der Betrieb trägt seine eigenen ein.
- KI ist freiwillig und braucht einen OpenRouter-Schlüssel. Ohne sie arbeitet die eingebaute Texterkennung.
- Keine Buchhaltung und keine Steuerberatung.
