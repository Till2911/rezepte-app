# Rezepte-App

Läuft ohne Server. Alle Rezepte liegen lokal im Browser des jeweiligen Geräts.

## Ausprobieren (Windows)

`index.html` doppelklicken und "Beispiele laden" wählen.

## Auf Handy und iPad installieren

Dafür muss die App einmal unter einer https-Adresse liegen. Beispiel GitHub Pages:

1. Auf github.com ein neues öffentliches Repository anlegen.
2. `index.html`, `sw.js`, `manifest.webmanifest` und die drei Icons hochladen. **Rezeptdateien nicht hochladen**, sonst sind sie öffentlich.
3. Unter Settings > Pages den Branch `main` auswählen.
4. Die angezeigte Adresse auf dem Gerät öffnen:
   - iPad/iPhone (Safari): Teilen > Zum Home-Bildschirm
   - Android (Chrome): Menü > App installieren
   - Windows (Edge/Chrome): Installieren-Symbol in der Adressleiste
5. Rezepte erst in der installierten App importieren. Auf iPad und iPhone hat sie einen anderen Speicher als Safari.

Danach funktioniert die App offline.

## Rezepte digitalisieren

1. Rezepte als JPG fotografieren (iPhone: Einstellungen > Kamera > Formate > Maximale Kompatibilität).
2. Fotos stapelweise mit dem Text aus `digitalisieren-prompt.txt` an ein LLM geben.
3. Ergebnis mit den Fotos vergleichen, vor allem Mengen.
4. In der App "Importieren" wählen und JSON-Datei und Fotos zusammen markieren.

## Rezepte ändern

In der App lassen sich Rezepte anlegen, bearbeiten und löschen. Änderungen gelten zunächst nur auf diesem Gerät.

## Kategorien ändern

Die Liste steht in `index.html` unter `const KATEGORIEN` und in `digitalisieren-prompt.txt`. Beide Stellen gleich halten. Rezepte mit einer entfernten Kategorie verlieren sie; bleibt keine übrig, landen sie unter "Sonstiges".

## Auf andere Geräte übertragen

"Sichern" erzeugt eine einzige Datei mit allen Rezepten und Fotos. Diese auf den anderen Geräten importieren. Sie ist auch das Backup, denn Browserdaten können verloren gehen. Deshalb nach Änderungen neu sichern.

- **Hinzufügen** ergänzt neue Rezepte und übernimmt geänderte. Ist ein Rezept auf dem Gerät neuer als in der Sicherung, bleibt es erhalten. Wurde dasselbe Rezept auf zwei Geräten geändert, gewinnt die spätere Änderung. Gelöschte Rezepte werden dabei nicht mitgelöscht.
- Favoriten werden mit übertragen. Es gilt der zuletzt gesetzte oder entfernte Stern.
- **Alles ersetzen** löscht vorher die vorhandene Sammlung. Danach entspricht das Gerät genau der Datei.

Dateien vom LLM überschreiben vorhandene Rezepte mit gleichem Titel. Die App zeigt vorher, welche.
