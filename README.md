# Rezepte-App

Läuft ohne eigenen Server. Die Rezepte liegen lokal im Browser und können über ein privates GitHub-Repository abgeglichen werden.

„Importieren“, „Sichern“, „Abgleich“ und der Schalter „Bildschirm anlassen“ liegen hinter dem Zahnrad neben „Neues Rezept“.

## Abgleich für die Familie einrichten

1. Vorher auf jedem Gerät „Sichern“.
2. Auf github.com ein neues **privates** Repository anlegen, z. B. `rezepte-daten`.
3. Unter Settings > Developer settings > Personal access tokens > Fine-grained tokens einen Token erzeugen: nur dieses Repository, Berechtigung „Contents: Read and write“. Ohne Ablaufdatum ist es bequemer, aber weniger sicher.
4. Der Zugangscode ist `dein-name/rezepte-daten:TOKEN`. In der App auf „Abgleich“ tippen und einfügen. Auf iPhone/iPad in der installierten App, nicht in Safari.
5. Erst das Gerät mit der vollständigsten Sammlung verbinden, danach die anderen.

Abgeglichen wird beim Öffnen und nach Speichern, Löschen und Import. Bei gleichzeitigen Änderungen gewinnt die spätere. Löschen gilt für alle, Favoriten bleiben je Gerät. „Alles ersetzen“ löscht nichts bei den anderen. Beim ersten Mal mit vielen Fotos kann GitHub bremsen; dann später erneut abgleichen.

## Ausprobieren (Windows)

`index.html` doppelklicken und "Beispiele laden" wählen.

## Auf Handy und iPad installieren

Dafür muss die App einmal unter einer https-Adresse liegen. Beispiel GitHub Pages:

1. Auf github.com ein neues öffentliches Repository anlegen.
2. `index.html`, `sync.js`, `sw.js`, `manifest.webmanifest` und die drei Icons hochladen. **Rezeptdateien nicht hochladen**, sonst sind sie öffentlich.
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

In der App lassen sich Rezepte anlegen, bearbeiten und löschen. Ohne Abgleich gelten Änderungen nur auf diesem Gerät.

## Kategorien ändern

Die Liste steht in `index.html` unter `const KATEGORIEN` und in `digitalisieren-prompt.txt`. Beide Stellen gleich halten. Rezepte mit einer entfernten Kategorie verlieren sie; bleibt keine übrig, landen sie unter "Sonstiges".

## Auf andere Geräte übertragen

"Sichern" erzeugt eine einzige Datei mit allen Rezepten und Fotos. Diese auf den anderen Geräten importieren. Sie ist auch das Backup, denn Browserdaten können verloren gehen. Deshalb nach Änderungen neu sichern.

- **Hinzufügen** ergänzt neue Rezepte und übernimmt geänderte. Ist ein Rezept auf dem Gerät neuer als in der Sicherung, bleibt es erhalten. Wurde dasselbe Rezept auf zwei Geräten geändert, gewinnt die spätere Änderung. Gelöschte Rezepte werden dabei nicht mitgelöscht.
- Favoriten werden mit übertragen. Es gilt der zuletzt gesetzte oder entfernte Stern.
- **Alles ersetzen** löscht vorher die vorhandene Sammlung. Danach entspricht das Gerät genau der Datei.

Dateien vom LLM überschreiben vorhandene Rezepte mit gleichem Titel. Die App zeigt vorher, welche.
