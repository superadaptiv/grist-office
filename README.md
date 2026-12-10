# LV-App für Grist

Projekte führen und Leistungsverzeichnisse schreiben, ausschreiben und vergeben – als ein Custom Widget für **Grist**.
Links steht immer eine schmale Leiste mit dem Projekt (Nummer-ID, z. B. „2601-ABC“) und zwei Registern:

| 01 Logbuch | 02 AVA |
|---|---|
| Aufgaben, Zeiten und Notizen. Offen stehen die Aufgaben aller Projekte. Eine erledigte Aufgabe wird zum Zeiteintrag. Stundenliste und Bautagebuch drucken. | Die LVs des Projekts. Ein LV öffnet sich in vier Schritten: **1 Schreiben · 2 Ausschreiben · 3 Vergeben · 4 Abrechnen**. |

Ein Klick auf die Projektnummer öffnet die **Projektspalte**: Nummer, ID, Name, Bauherr, Anschrift bearbeiten und das Projekt wechseln.

![Logbuch](docs/bilder/1_Logbuch.png)

![LV schreiben](docs/bilder/4_LV_Schreiben.png)

**Einrichten:** siehe [docs/anleitung.md](docs/anleitung.md). Kurz gesagt: leere Grist-Datei anlegen, Widget mit der URL hinzufügen, auf „Tabellen anlegen“ klicken.

## Ordner

| Ordner / Datei | Inhalt |
|---|---|
| `widget/` | die App (eine Seite, keine Installation, keine Bibliotheken außer Paged.js für den Druck) |
| `widget/js/` | `kern` (Datenmodell, Grist) · `rechnen` (Formeln, Variablen) · `ausgabe` (Druck, Excel, Einlesen) · `start` (neues LV, Projektwahl) · `schreiben` · `ausschreiben` · `vergeben` · `abrechnen` (Rechnungen prüfen, Prüfvermerk) · `einstellungen` · `buero` (Seitenleiste, Logbuch, LV-Liste, Projektspalte, Stundenliste) · `app` (Rahmen) |
| `dev/mock-grist.js` | Grist-Nachbildung für die Vorschau ohne Grist |
| `docs/` | Anleitung, Datenmodell, Bilder |
| `CHANGELOG.md` | was sich in welcher Version geändert hat |

## Ausprobieren ohne Grist

```bash
python3 -m http.server 8000
# Browser: http://localhost:8000/widget/index.html?demo        (Beispieldaten)
#          http://localhost:8000/widget/index.html?demo=leer   (leere Grist-Datei)
```
Änderungen in der Vorschau bleiben nur bis zum Neuladen erhalten. Alle Namen und Firmen in den Beispielen sind erfunden.

## Versionen

Die Versionsnummer folgt dem Muster **Haupt.Neben.Korrektur** (z. B. `1.2.0`):
- **Korrektur** (1.0.**1**): Fehler behoben, nichts Neues.
- **Neben** (1.**1**.0): neue Funktion, bestehende Daten bleiben wie sie sind.
- **Haupt** (**2**.0.0): das Datenmodell ändert sich so, dass etwas umgebaut werden muss.

Bei jeder neuen Version ändern sich `VERSION` in `widget/js/kern.js` und die Anhänge `?v=…` in `widget/index.html`, damit der Browser keine alten Dateien zeigt. Jede Version steht in `CHANGELOG.md`.
