# Einrichtung in 10 Minuten

## 1. Neues Repository auf GitHub

1. Auf github.com oben rechts **+ → New repository**. Name zum Beispiel `lv-app`, **Public** (für GitHub Pages im kostenlosen Tarif nötig, im Repo liegt nur Code, keine Projektdaten).
2. Auf **uploading an existing file** klicken und den **Inhalt** des Ordners `lv-app` hineinziehen (`widget`, `dev`, `docs`, `README.md`, `CHANGELOG.md`, `manifest.json`, `.nojekyll`).
3. **Commit changes**.
4. **Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save.**
5. Nach etwa einer Minute ist die App erreichbar unter
   `https://<DEIN-NAME>.github.io/lv-app/widget/`
   Zum Prüfen im Browser `…/widget/?demo` öffnen, dann erscheinen Beispieldaten.

## 2. Leere Grist-Datei

1. In Grist **Neues Dokument → Leeres Dokument**. Grist legt dabei eine leere `Table1` an, die darf bleiben.
2. **Neu hinzufügen → Seite hinzufügen → Widget auswählen: Benutzerdefiniert**, Daten: `Table1`, **Seite hinzufügen**.
3. Rechts im Bereich „Benutzerdefiniert“: **Benutzerdefinierte URL** wählen und `https://<DEIN-NAME>.github.io/lv-app/widget/` einfügen.
4. **Zugriffsebene: Vollständiger Dokumentzugriff** (sonst kann die App nichts speichern).
5. Die App zeigt „Willkommen“. **Tabellen anlegen** klicken. Das legt alle Tabellen an, auch das Logbuch. Mit dem Häkchen „Beispielprojekt“ gibt es gleich etwas zum Ausprobieren. Ohne Häkchen fragt die App gleich nach dem ersten Projekt.
6. Links unten ⚙ Einstellungen: Büro-Angaben, Logo und Firmen eintragen.

![Einrichtung](bilder/0_Einrichtung.png)

**Schon eine Datei mit der LV-App 1.1?** Neue Version hochladen (siehe 4.), Widget neu laden. Die App zeigt „Datenmodell ergänzen“ mit der Tabelle `Logbuch`. Ein Klick legt sie an, alle LVs und Projekte bleiben. Die eigene Büro-App-Seite kann dann gelöscht werden (die Tabelle `Logbuch` bleibt dabei erhalten).

Tipp: Die Seite mit dem Widget in Grist so breit wie möglich machen (die anderen Widgets der Seite entfernen). Die App ist für 1280 px und mehr gedacht und funktioniert ab etwa 1024 px.

## 3. Arbeiten

Links steht eine schmale Leiste: oben senkrecht das gewählte Projekt als **Nummer-ID** (z. B. „2601-ABC“), darunter die Register **01 Logbuch** und **02 AVA**, unten ⚙ Einstellungen und die laufende Zeit (■ stoppt sie).

**Projektspalte:** Ein Klick auf die Projektnummer öffnet daneben eine Spalte. Oben neben „Projekt“ öffnet **„wechseln ▾“** eine Liste der laufenden Projekte, „Abgeschlossen“ lässt sich darin aufklappen. Dort stehen die Projektdaten zum direkten Bearbeiten (Projektnummer und ID in der ersten Reihe, dann Name, Bauherr, Straße, PLZ, Ort; gespeichert beim Verlassen eines Feldes), darunter das Auswahlfeld **Status** (laufend · abgeschlossen), unten bündig die Liste **Projekte** mit den anderen Projekten, nach Projektnummer sortiert. Ganz unten steht der Reiter **Projekte**. Ein Klick fährt die Liste aus: oben „+ Neues Projekt“ und „Projekt löschen“ (geht nur ohne LVs und Logbuch-Einträge), darunter **Laufend** (vorgewählt) und **Abgeschlossen**, dann die Projekte. Höchstens 6 sind zu sehen, danach scrollt die Liste. Ab 7 Projekten gibt es ein Suchfeld, es findet alle. ✕ oder Esc schließt die Spalte.

![Projektspalte](bilder/3_Projektspalte.png)

### 01 Logbuch

![Logbuch](bilder/1_Logbuch.png)

| Was | Wie |
|---|---|
| **Alle Aufgaben** | „Offen“ zeigt die offenen Aufgaben aller Projekte. Rechts in der Überschrift „Nur …“ wählen, um nur das gewählte Projekt zu sehen. Bei Aufgaben anderer Projekte steht das Projekt unter dem Titel. |
| **Für ein anderes Projekt** | Projektnummer vorne mittippen („2602 Statik anfragen Fr“) oder unter dem Feld auf das Projekt klicken. |
| **Aufgabe** | Ins Feld tippen, Enter. Mit „heute“, „morgen“, „Fr“ oder „04.12.“ bekommt sie eine Frist. Sie steht dann unter „Offen“. |
| **Notiz** | Mit „Notiz:“ beginnen. Sie landet direkt im Verlauf. |
| **Zeit direkt buchen** | „1,5h Baustelle“, „45 min Telefonat“ oder „8–9:30 Besprechung“. Mit „gestern“ oder einem Datum für einen anderen Tag. |
| **LV verknüpfen** | „LV 02“ irgendwo im Text. |
| **Zeit messen** | ▶ bei einer offenen Aufgabe. Stopp mit ■ in der Zeile oder links unten. Es läuft immer nur eine Zeit. |
| **Erledigen** | Kästchen anklicken, Dauer eintragen (oder von–bis), Enter. Die Aufgabe wandert mit ihrer Zeit in den Verlauf. |
| **Ändern, löschen, wieder öffnen** | Auf den Eintrag klicken. Im Fenster „erledigt“ abwählen öffnet eine Aufgabe wieder. |
| **Drucken** | Unten „Stundenliste drucken“ oder „Bautagebuch drucken“, Zeitraum wählen, im Druckfenster „Als PDF speichern“. |

Beim Start einer Ausschreibung und beim Zuschlag schreibt die App selbst eine Notiz ins Logbuch.

![Abhaken](bilder/7_Abhaken.png)

### 02 AVA (Ausschreibung, Vergabe, Abrechnung)

![LVs](bilder/2_LVs.png)

Die LVs des Projekts mit Fortschritt, Stunden aus dem Logbuch und Netto-Summe. „+ Neues LV“: Bezeichnung, Gewerk. Leer, als Kopie oder DIN 276. ⋯ bietet Kopieren, Zurück auf Entwurf und Löschen.
Ein Klick auf ein LV öffnet es. Oben stehen „← LVs“ (zurück zur Liste), die Auswahl der anderen LVs des Projekts und rechts die vier Schritte:

| Schritt | Was man tut |
|---|---|
| **1 Schreiben** | In die Seite klicken und schreiben. Über der gewählten Zeile erscheint die Leiste. Strg/Cmd + Enter = neue Position. Im Mengenfeld `=Grundfläche × 0,8` rechnet mit den Variablen links. |
| **2 Ausschreiben** | Frist und Vergabeart auf dem Deckblatt eintragen. Rechts Firmen wählen. „LV als PDF“ und „Excel zum Ausfüllen“ erzeugen und verschicken. **Ausschreibung starten** legt die Anfragen an und schreibt die OZ fest. |
| **3 Vergeben** | Angebotsdateien links hineinziehen. Die App ordnet über die OZ zu. Preise lassen sich in jeder Zelle von Hand ändern. Klick auf einen Bieter zeigt Status, Nachlass und Bemerkung. **Zuschlag erteilen**, dann **Vergabevorschlag drucken**. |
| **4 Abrechnen** | Erst nach dem Zuschlag. **+ Rechnung** erfassen, dann in der Prüftabelle die Mengen lt. Firma und die geprüften Mengen eintragen (gekürzt = Grund angeben). Rechts unten steht der Rechenweg bis zum Zahlbetrag. **Freigeben**, dann **Prüfvermerk drucken**. Die Prüffrist steht als Aufgabe im Logbuch. |

![Schreiben](bilder/4_LV_Schreiben.png)

![Abrechnen](bilder/9_LV_Abrechnen.png)

### Drucken

Drucken öffnet zuerst eine **Druckvorschau** in einem neuen Fenster: alle Seiten, oben „Schließen“ und „Drucken“. Im Druckfenster „Als PDF speichern“ wählen. Falls kein Fenster aufgeht: Pop-ups für die Grist-Adresse erlauben.

## 4. Update auf eine neue Version

1. Neue Dateien auf GitHub hochladen (gleiche Ordner, vorhandene Dateien werden ersetzt), **Commit changes**.
2. Nach etwa einer Minute in Grist das Widget neu laden (Seite neu laden reicht).
3. Wenn eine Version neue Spalten braucht, zeigt die App „Datenmodell ergänzen“. Ein Klick legt sie an, vorhandene Daten bleiben.

## 5. Datenmodell

| Tabelle | Spalten |
|---|---|
| **Projekte** | Projektnummer, Kuerzel (ID), Projektname, Bauherr, Strasse, PLZ, Ort, Status (laufend · abgeschlossen) |
| **Leistungsverzeichnisse** | LV_Nummer, LV_Bezeichnung, Projekt → Projekte, Gewerk, Bearbeitungsstand (Entwurf · Ausschreibung · Beauftragt), Vorbemerkung, Nachbemerkung, Vergabeverfahren, Angebotsfrist, Ausfuehrung, Ort_Angebotsabgabe |
| **Titel** | Titelnummer, Titelbezeichnung, Leistungsverzeichnis → LV, Uebergeordnet → Titel, Sortierung, Vorbemerkung, Nachbemerkung |
| **Positionen** | Titel → Titel, Positionsnummer (OZ), Sortierung, Kurztext, Langtext, Menge, Mengenformel, Einheit, Einheitspreis (Kostenansatz), Gesamtpreis (Formel), Positionstyp, LV (Formel) |
| **Variablen** | Projekt → Projekte, Name, Formel, Wert, Einheit, Sortierung |
| **Firmen** | Name, Gewerke (Text, mit Komma), Ansprechpartner, E_Mail, Telefon, Strasse, PLZ, Ort |
| **Angebote** | LV → LV, Firma → Firmen, Status (angefragt · abgegeben · Zuschlag · Absage · ausgeschlossen), Angefragt_am, Eingang, Quelle, Nachlass_Prozent, Summe_lt_Bieter, Bemerkung, Einbehalt_Ausfuehrung_Prozent, Einbehalt_Gewaehrleistung_Prozent, Skonto_Prozent, Skonto_Tage |
| **Angebotspreise** | Angebot → Angebote, Position → Positionen, EP, Enthalten, GB (Formel) |
| **Rechnungen** | LV → LV, Angebot → Angebote, Lfd_Nr, Art (Abschlag · Teilschluss · Schluss · Einzelrechnung), Nummer_Firma, Rechnungsdatum, Eingang, Leistung_bis, Summe_lt_Firma, Status (eingegangen · in Prüfung · geprüft · freigegeben · zurückgewiesen), Geprueft_am, Freigegeben_am, Freigegeben_Betrag, Bemerkung |
| **Rechnungsmengen** | Rechnung → Rechnungen, Position → Positionen, Menge_Firma, Menge_geprueft, Grund, Betrag (Formel) |
| **Logbuch** | Projekt → Projekte, Art (Aufgabe · Notiz · Zeit), Titel, Notiz, LV → Leistungsverzeichnisse, Faellig, Erledigt, Datum, Von, Bis, Dauer (Stunden), Timer_Start, Angelegt |

Eine erledigte Aufgabe mit Dauer **ist** der Zeiteintrag. Es gibt keine zweite Zeile dafür.

Büro-Angaben, MwSt. und Logo speichert Grist in den Optionen des Widgets.
Die Tabellen- und Spaltennamen sind dieselben wie im alten LV-Editor. Daten lassen sich deshalb später übernehmen (Grist: Tabelle als CSV exportieren und in die neue Datei importieren).

## Noch nicht drin (Ideen für spätere Versionen)

- Handy: Logbuch geht, LVs schreiben ist für große Bildschirme gedacht
- GAEB X83 an die Bieter ausgeben
- Nebenangebote
- Nachträge, Stundenlohnzettel, Aufmaß einlesen (Excel, GAEB X31)
- Kostenübersicht über alle LVs
- Positionen aus einer Bibliothek übernehmen
