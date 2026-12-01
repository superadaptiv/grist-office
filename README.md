# Büro-App für Grist

Aufgaben, Notizen und Stunden je Projekt – als Custom Widget für **Grist**, im selben Dokument wie die LV-App.
Beide Apps nutzen dieselbe Tabelle `Projekte` und dasselbe gewählte Projekt.

| 01 Logbuch | 02 Leistungsverzeichnisse | 03 Projektdaten |
|---|---|---|
| Ein Eingabefeld für alles. Offene Aufgaben oben, darunter der Verlauf nach Kalenderwochen. Abhaken fragt nach der Dauer, so wird aus der Aufgabe ein Zeiteintrag. ▶ misst die Zeit mit. | Die LVs des Projekts aus der LV-App mit Stand, Stunden und Netto-Summe (nur lesen). | Nummer, Name, Bauherr, Anschrift. Dieselben Daten wie in der LV-App. |

![Logbuch](docs/bilder/1_Logbuch.png)

**Einrichten:** siehe [docs/anleitung.md](docs/anleitung.md).

## Ordner

| Ordner / Datei | Inhalt |
|---|---|
| `widget/` | die App (eine Seite, keine Installation, keine Bibliotheken) |
| `widget/js/` | `kern` (Datenmodell, Grist, Datum/Dauer) · `logbuch` (Eingabe, Timer, Abhaken) · `seiten` (LVs, Projektdaten, Projektwahl, Druck, Einrichtung) · `app` (Rahmen) |
| `dev/mock-grist.js` | Grist-Nachbildung für die Vorschau ohne Grist |
| `docs/` | Anleitung, Bilder |
| `CHANGELOG.md` | was sich in welcher Version geändert hat |

## Ausprobieren ohne Grist

```bash
python3 -m http.server 8000
# Browser: http://localhost:8000/widget/index.html?demo        (Beispieldaten)
#          http://localhost:8000/widget/index.html?demo=leer   (leere Grist-Datei)
```
Änderungen in der Vorschau bleiben nur bis zum Neuladen erhalten. Alle Namen in den Beispielen sind erfunden.

## Versionen

Wie bei der LV-App: **Haupt.Neben.Korrektur**. Bei jeder neuen Version ändern sich `VERSION` in `widget/js/kern.js` und die Anhänge `?v=…` in `widget/index.html`.
