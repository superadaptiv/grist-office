# Einrichtung

Die Büro-App kommt als **zweite Seite in dasselbe Grist-Dokument wie die LV-App**. Dann teilen sich beide die Projekte.
Sie läuft auch allein; die Seite „Leistungsverzeichnisse“ bleibt dann leer.

## 1. Auf GitHub ablegen

Genau wie bei der LV-App:
1. Neues Repository, Name zum Beispiel `buero-app`, **Public**.
2. Den **Inhalt** des Ordners `buero-app` hochladen (`widget`, `dev`, `docs`, `README.md`, `CHANGELOG.md`, `manifest.json`, `.nojekyll`), **Commit changes**.
3. **Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save.**
4. Nach etwa einer Minute erreichbar unter `https://<DEIN-NAME>.github.io/buero-app/widget/`.
   Zum Prüfen `…/widget/?demo` öffnen.

Wichtig: Beide Apps sollten unter **demselben GitHub-Namen** liegen (`<DEIN-NAME>.github.io/lv-app` und `<DEIN-NAME>.github.io/buero-app`). Nur dann merken sie sich dasselbe gewählte Projekt.

## 2. In Grist einbinden

1. Das Grist-Dokument der LV-App öffnen.
2. **Neu hinzufügen → Seite hinzufügen → Widget auswählen: Benutzerdefiniert**, Daten: `Table1` (oder eine andere Tabelle), **Seite hinzufügen**. Seite zum Beispiel „Büro“ nennen.
3. Rechts: **Benutzerdefinierte URL** `https://<DEIN-NAME>.github.io/buero-app/widget/`.
4. **Zugriffsebene: Vollständiger Dokumentzugriff.**
5. Die App zeigt „Willkommen“ mit der fehlenden Tabelle `Logbuch`. **Tabellen anlegen** klicken. Die vorhandenen Projekte bleiben, wie sie sind.

Wird die LV-App erst später ins Dokument geholt, zeigt die Büro-App „Datenmodell ergänzen“ für die Spalte `Logbuch.LV`. Ein Klick legt sie an.

## 3. Arbeiten

| Was | Wie |
|---|---|
| **Projekt wählen** | Oben in der Leiste „Projekt wechseln ↓“. Suche, zuletzt benutzte, „+ Neues Projekt …“. |
| **Aufgabe** | Ins Feld tippen, Enter. Mit „heute“, „morgen“, „Fr“ oder „04.12.“ bekommt sie eine Frist. Ohne Datum steht sie unten in „Offen“. |
| **Notiz** | Mit „Notiz:“ beginnen. Sie landet direkt im Verlauf. |
| **Zeit direkt buchen** | „1,5h Baustelle“, „45 min Telefonat“ oder „8–9:30 Besprechung“. Mit „gestern“ oder einem Datum für einen anderen Tag. |
| **LV verknüpfen** | „LV 02“ irgendwo im Text. |
| **Zeit messen** | ▶ bei einer offenen Aufgabe. Stopp mit ■ in der Zeile oder unten in der Leiste. |
| **Erledigen** | Kästchen anklicken, Dauer eintragen (oder von–bis), Enter. Die Aufgabe wandert mit ihrer Zeit in den Verlauf. |
| **Ändern, löschen, wieder öffnen** | Auf den Eintrag klicken. Im Fenster „erledigt“ abwählen öffnet eine Aufgabe wieder. |
| **Drucken** | Unten „Stundenliste drucken“ oder „Bautagebuch drucken“, Zeitraum wählen, im Druckfenster „Als PDF speichern“. |

## 4. Datenmodell

| Tabelle | Spalten |
|---|---|
| **Projekte** (gemeinsam mit der LV-App) | Projektnummer, Projektname, Bauherr, Strasse, PLZ, Ort |
| **Logbuch** | Projekt → Projekte, Art (Aufgabe · Notiz · Zeit), Titel, Notiz, LV → Leistungsverzeichnisse, Faellig, Erledigt, Datum, Von, Bis, Dauer (Stunden), Timer_Start, Angelegt |

Gelesen, aber nicht geändert: Leistungsverzeichnisse, Titel, Positionen (für Stand und Netto-Summe).

Eine erledigte Aufgabe mit Dauer **ist** der Zeiteintrag. Es gibt keine zweite Zeile dafür.

## Noch nicht drin (Ideen für 0.2)

- Automatische Einträge aus der LV-App im Logbuch („LV 03 an 3 Bieter versendet“). Dafür muss die LV-App selbst ins Logbuch schreiben.
- Status „laufend / abgeschlossen“ für Projekte.
- LV-App im neuen grafischen Stil.
