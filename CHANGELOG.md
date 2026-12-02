# Änderungen

## 1.4.3 – 02.12.2026

- **Seitenleiste:** Register heißt jetzt **02 AVA** (der Seitentitel bleibt „Ausschreibung & Vergabe“). Projektfeld, „01 Logbuch“ und „02 AVA“ sind je 3 Rasterzeilen hoch und enden auf Linien der Projektspalte. Beim Überfahren mit der Maus und beim gewählten Register wird die Schrift rot, der orange Balken entfällt.
- **Unterste Linie durchgehend:** laufende Zeit (bzw. ⚙), „Projekt löschen“ und Fußleiste sind gleich hoch.
- **Kopfzeile der Seiten** genau 1,5 Rasterzeilen hoch (87 px).
- **Projektstatus** ist ein Auswahlfeld mit **laufend · abgeschlossen**. „Archiv“ entfällt, so gesetzte Projekte gelten als abgeschlossen.
- **Projektspalte:** neuer Umschalter **„wechseln ▾“** oben neben „Projekt“ mit den laufenden Projekten, „Abgeschlossen“ zum Aufklappen. Die Liste unten heißt jetzt **„Projekte“** und steht unten bündig über „Projekt löschen“. Die Zeile mit LVs und Einträgen entfällt.
- **Logbuch:** „Diese Woche“ und „Projekt gesamt“ gleich breit. „Bautagebuch drucken“ und „Stundenliste drucken“ sind grau, solange es nichts zu drucken gibt.

## 1.4.2 – 02.12.2026

- **Projektspalte:** Projektnummer und ID stehen eine Zeile höher, direkt unter dem Projektnamen. Die Linie darunter schließt mit dem Projektfeld der Leiste ab, die Felder darunter rücken mit nach oben.

## 1.4.1 – 02.12.2026

- **Projektliste nach Projektnummer sortiert**, aufsteigend.
- **Keine fette Schrift** mehr beim gewählten Register in der Leiste, nur der orange Balken bleibt.
- **Raster 58 px:** Leiste und Projektspalte teilen dieselben Linien. Das Projektfeld ist 4 Zeilen hoch, „01 Logbuch“ 3 Zeilen, „02 Ausschreibung & Vergabe“ 4 Zeilen.
- **Projektstatus** laufend · abgeschlossen · Archiv, in der Projektspalte unter PLZ/Ort. In der Liste stehen laufende Projekte offen, „Abgeschlossen“ und „Archiv“ sind eingeklappte Gruppen mit Anzahl. Die Suche findet alle. Neue Projekte sind „laufend“, bestehende ohne Status gelten als laufend.
- **Stunden in der Fußleiste des Logbuchs 20 % kleiner** (17,6 statt 22 px).
- **Datenmodell:** neue Spalte **Projekte.Status**. In einer vorhandenen Datei zeigt die App „Datenmodell ergänzen“, ein Klick legt sie an.

## 1.4.0 – 02.12.2026

- **Schmale Seitenleiste auf allen Seiten** (64 px): oben senkrecht **Projektnummer-ID**, darunter die Register senkrecht beschriftet, **01 Logbuch** (mit Zahl der offenen Aufgaben) und **02 Ausschreibung & Vergabe**, unten ⚙ Einstellungen und die laufende Zeit mit Stopp. Das gewählte Register ist fett mit orangem Balken links. Die Seiten haben dadurch mehr Platz.
- **Register 03 Projektdaten entfällt.** Ein Klick auf die Projektnummer-ID öffnet stattdessen die **Projektspalte** neben der Leiste, der Inhalt rückt nach rechts. Darin: Projektdaten direkt bearbeiten (gespeichert beim Verlassen eines Feldes), Zahl der LVs und Einträge, **Projekt wechseln** (zuletzt benutzte zuerst, ab 7 Projekten mit Suche), **+ Neues Projekt** und **Projekt löschen**. ✕ oder Esc schließt sie. Das Menü „wechseln ↓“ entfällt.
- **Neues Feld ID** bei den Projekten, ein Kürzel wie „ABC“. Es steht in der Projektspalte in der ersten Reihe neben der Projektnummer. Ohne ID zeigt die Leiste nur die Nummer.
- **Reiter rechtsbündig:** Die Schritte im LV (Schreiben · Ausschreiben · Vergeben) stehen jetzt rechts wie die Reiter im Logbuch, in gleicher Schrift. ⚙ ist aus der LV-Kopfzeile in die Leiste gewandert.
- **Datenmodell:** neue Spalte **Projekte.Kuerzel** (Bezeichnung „ID“). In einer vorhandenen Datei zeigt die App „Datenmodell ergänzen“, ein Klick legt sie an.

## 1.3.2 – 01.12.2026

- Register 02 heißt jetzt **Ausschreibung & Vergabe** (vorher „Leistungsverzeichnisse“).

## 1.3.1 – 01.12.2026

- Kopfzeile der Leistungsverzeichnisse ist jetzt so hoch wie bei Logbuch und Projektdaten (vorher 30 px zu tief).
- Seitentitel „Logbuch“, „Leistungsverzeichnisse“, „Projektdaten“ 15 % kleiner (37 statt 44 px).
- Projektnummer in der Seitenleiste 20 % kleiner (51 statt 64 px).

## 1.3.0 – 01.12.2026

- **Druckvorschau:** Jeder Ausdruck (Kostenanschlag, Ausschreibung, Kurz-LV, Preisspiegel, Vergabevorschlag, Stundenliste, Bautagebuch) öffnet zuerst eine Vorschau mit allen Seiten auf grauem Grund. Oben stehen die Seitenzahl, „Schließen“ und „Drucken“. Gedruckt wird erst nach dem Klick auf „Drucken“, als PDF über „Als PDF speichern“.

## 1.2.0 – 01.12.2026

Die Büro-App ist jetzt Teil der LV-App. Eine App, ein Grist-Dokument, ein Projekt im Blick.

- **Neue Seitenleiste:** links das gewählte Projekt (Nummer, Name, Bauherr, Anschrift), darunter drei Register: **01 Logbuch · 02 Leistungsverzeichnisse · 03 Projektdaten**. Unten die laufende Zeit mit Stopp und ⚙ Einstellungen. „wechseln ↓“ öffnet die Projektwahl mit Suche.
- **Im LV** klappt die Leiste auf einen 64 px breiten Streifen zusammen (Projekt hochkant, 01 02 03, laufende Zeit). Oben stehen „← LVs“, die LV-Auswahl und die drei Schritte.
- **01 Logbuch:** Aufgaben, Zeiten und Notizen in einer Liste. Ein Eingabefeld versteht „morgen“, „Fr“, „04.12.“, „1,5h“, „8–9:30“, „LV 02“ und „Notiz: …“. ▶ misst die Zeit an einer Aufgabe. Beim Abhaken fragt die App nach der Dauer, dann wird die Aufgabe zum Zeiteintrag. Verlauf nach Kalenderwochen mit Stunden. Stundenliste und Bautagebuch drucken.
- **Automatisch im Logbuch:** „LV 04 an 3 Firmen ausgeschrieben“ beim Start der Ausschreibung und „Zuschlag LV 02 an …“ beim Zuschlag.
- **02 Leistungsverzeichnisse:** die LVs des Projekts mit Fortschritt, Stunden aus dem Logbuch, offenen Aufgaben und Netto-Summe. ⋯ öffnet Kopieren, Zurück auf Entwurf und Löschen wie bisher.
- **03 Projektdaten:** direkt in der Seite bearbeiten, gespeichert beim Verlassen eines Feldes. Löschen geht nur ohne LVs und Logbuch-Einträge.
- **Neue Gestaltung:** weiß, schwarze Linien, eine Akzentfarbe (Orange), gerade Kanten, keine Schatten, dünne Schrift. Gilt für alle Seiten, auch Schreiben, Ausschreiben und Vergeben.
- **Datenmodell:** neue Tabelle **Logbuch**. Bestehende Daten bleiben. In einer vorhandenen Datei zeigt die App „Datenmodell ergänzen“, ein Klick legt die Tabelle an.
- Das Beispielprojekt der Ersteinrichtung bringt jetzt auch Logbuch-Einträge mit.
- Die eigene Büro-App 0.1.0 wird nicht mehr gebraucht.

## 1.1.0 – 30.11.2026

- **Projektwähler oben links:** zeigt das aktuelle Projekt. Ein Klick öffnet eine Liste mit Suche, „Zuletzt“ und „Alle Projekte“. Enter wählt den ersten Treffer. Das Wechseln geht von überall, auch mitten im LV.
- **Projekt-Maske:** „+ Neues Projekt …“ im Wähler und „✎ Projektdaten“ auf der Startseite öffnen dieselbe Maske (Projektnummer, Projektname, Bauherr, Straße, PLZ, Ort). Die nächste Projektnummer wird vorgeschlagen. „Projekt löschen“ geht nur ohne LVs.
- **Startseite:** zeigt nur noch das gewählte Projekt mit Bauherr, Anschrift, Summe aller LVs und seinen LVs.
- Die App merkt sich das zuletzt gewählte Projekt.
- Ersteinrichtung ohne Beispiel startet mit „Neues Projekt“.
- Behoben: „Abbrechen“ in Dialogen ging nicht, wenn ein Pflichtfeld leer war.

## 1.0.0 – 29.11.2026

Neuanfang als eigenes Repository. Die App kann nur noch LV schreiben, ausschreiben und vergeben.

- **Start:** alle LVs nach Projekt, mit Fortschritt über die drei Schritte und Netto-Summe. Neues LV leer, als Kopie eines anderen LV oder als Kostenschätzung nach DIN 276.
- **Schreiben:** die Druckseite ist der Editor. Deckblatt, Vorbemerkungen, Titel (3 Ebenen), Positionen und Schlussbemerkungen werden direkt auf der Seite geschrieben. Eine schwarze Leiste über der gewählten Zeile bietet + Position, + Titel, + Text, Eventual/Bedarf/Alternativ, verschieben, kopieren, löschen. OZ werden automatisch vergeben und ab dem Start der Ausschreibung festgeschrieben.
- **Mengen:** Variablen je Projekt links unter dem Inhalt. Im Mengenfeld mit „=“ rechnen (`=Grundfläche × 0,8`). Ändert sich eine Variable, werden alle Mengen neu gerechnet (nicht in LVs, deren Ausschreibung läuft).
- **Ausschreiben:** Bieteransicht mit leeren Preisfeldern, Frist und Vergabeart direkt auf dem Deckblatt, Firmen nach Gewerk vorgewählt, LV als PDF, Excel zum Ausfüllen (mit Kennung für den Rücklauf), E-Mail-Adressen kopieren.
- **Vergeben:** Angebote per Ziehen einlesen (Bieter-Excel, fremde Excel, CSV, GAEB X84), Preise auch von Hand. Preisspiegel mit niedrigstem und höchstem Preis, auffälligen Preisen (unter 60 % / über 140 % vom Mittel der anderen) und fehlenden Preisen. Rangfolge mit Nachlass, Zuschlag mit einem Klick, Vergabevorschlag drucken.
- **Druck:** Kostenanschlag, Ausschreibung (leere Preisfelder, Bieter- und Unterschriftsfeld) und Kurz-LV, mit Seitenzahlen und Logo. Preisspiegel quer.
- **Einstellungen:** Büro-Angaben, MwSt., Schrittweite der OZ, Logo und Firmenliste.
- **Ersteinrichtung:** In einer leeren Grist-Datei legt ein Klick alle Tabellen an, auf Wunsch mit einem Beispielprojekt.

Nicht mehr dabei (gegenüber dem alten LV-Editor 4.6): Notizen, Aufgaben, Zeiterfassung, Kalenderabo, Bauzeitenplan, Gewerke-Tabelle, Nebenangebote, Druckstil „Klassisch“.
