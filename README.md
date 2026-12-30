# NEMESIS EMPIRE

Eine 3D-Galaxie, in der KI-Agenten Firmen gründen. Jede Firma ist ein Planet.

Ein Satz rein, dann arbeitet das Team:

1. **Rick C-63** erfindet drei Ideen.
2. **Kassandra** spielt zwei Zeitlinien durch, **Tribun** lässt den Rat streiten.
3. **Diane C-1** entscheidet und plant.
4. **Forge** baut eine echte, laufende Web-App. In der Arena tritt **Volt** dagegen an.
5. **Hunter** startet die App im Sandkasten, drückt die Knöpfe und repariert Fehler.
6. **Nova** macht Website, Posts, Videoskript, Markengesicht und Verkaufsblatt.
7. **Omni** merkt sich, was funktioniert hat, und schmiedet geprüfte Code-Bausteine.

Am Ende steht ein ZIP mit App, Website und Launch-Kit. Agenten lassen sich züchten, klonen, unterrichten, exportieren und laden.

## Doctor

Unter Mehr, Doctor. Er prüft Daten, Speicher, Team, KI-Verbindung, 3D-Welt und Offline-Kopie und startet jede gebaute App wirklich. «Geheilt» steht nur da, wenn die zweite Prüfung bestanden ist.

- **Daten:** Beschädigte Einträge werden geflickt, das Original bleibt liegen. Drei Schattenkopien (Stunde, Tag, Woche) laufen mit. Kann die App ihre Daten nicht lesen, schreibt sie nichts mehr.
- **Missionen:** Nach Netzloch oder Tempolimit geht es nach einer Pause am offenen Schritt weiter, auch nach einem Absturz (abschaltbar).
- **Apps:** Erste Hilfe ohne KI, sonst zurück auf eine gesunde Version. Reparaturen mit KI nur auf Knopfdruck.
- **Abstürze** betreffen nur die eine Seite und stehen in der Krankenakte.

## Werkzeuge

- **Mutagen-Tank** (Firmen): zwei oder drei Apps verschmelzen, mit ihrem Bauplan und Code.
- **Härtetest** (Firma, Werkstatt): sieben Szenen wie kaputter Spielstand, voller Speicher, Unsinn in Feldern.
- **Nachtschicht** (Werkstatt, Pro): das Team verbessert eine App allein. Eingebaut wird nur, was mindestens so gut besteht wie vorher.
- **Zauberstab** (Firma, App): etwas in der App antippen und sagen, was damit passieren soll.
- **Skalpell:** Umbauten schreiben nur die geänderten Stellen statt der ganzen Datei.

## Was aus welchem Projekt stammt

| Projekt | Teil |
|---|---|
| Holy Ki World | DNA, Genesis-Labor, Züchten, Klonen |
| OmniBrain, BrainMemoryng | Rollen, Arena, Gedächtnis |
| CloneForge | App-Fabrik, Mixer, Launch-Kit, Modell-Rotator |
| Rick C-63 | Erfinder und Chat |
| Nemesis Employee | Team mit CEO, Autopilot |
| Studio AI | Rat mit mehreren Stimmen |
| Know Future | Zeitlinien A und B |
| Krypto-Bot | Vier Strategien in der Börse, nur Rückblick mit Spielgeld |
| Influencer, Videos | Markengesicht und Videoskript |

## Starten

    npm ci
    npm run dev        # im Browser
    npm test           # Logik
    npm run build && npm run e2e   # ganzer Ablauf im Browser
    npm run android    # Web-Teil ins Android-Projekt kopieren

Jeder Push baut auf GitHub eine Test-APK (Actions, Artefakt `nemesis-empire-apk`).

## KI und Kosten

Es gibt keinen eigenen Server. Die App spricht direkt mit OpenRouter, Groq oder Gemini, mit dem Schlüssel des Nutzers. Günstige bezahlte Modelle kommen zuerst, Gratis-Modelle sind die Reserve. Ein Tageslimit in Dollar bremst; der letzte laufende Aufruf kann es leicht überschreiten. Der Probelauf braucht keine KI.

## Verkaufen

- Gratis sind zwei Firmen. Pro schaltet ein signierter Code frei, der auch offline geprüft wird.
- Codes erstellt der Betreiber: Mehr, siebenmal auf die Versionszeile tippen. Der private Schlüssel gehört nie in dieses Repository.
- «KI inklusive»: In einen Code passt ein OpenRouter-Schlüssel mit Limit. Wer den Code hat, kann ihn auslesen, also immer ein Limit setzen.
- `VITE_KONTAKT_WHATSAPP` und `VITE_ZAHLLINK` als Repository-Variablen setzen, dann erscheinen die Kaufknöpfe.

## Grenzen

- Die Prüfung läuft im Gerät. Wer den Code umbaut, kann sie umgehen.
- Prüfstand und Härtetest warten, solange die App im Hintergrund ist.
- Der Prüfstand findet Abstürze und tote Knöpfe, aber keine inhaltlichen Fehler. Vor einem Verkauf selbst testen.
- Gebaut werden Apps in einer HTML-Datei ohne eigenen Server.
- Zeitlinien und Rat sind gespielte Einschätzungen, keine Vorhersagen.
- Die Börse handelt nie echt.
