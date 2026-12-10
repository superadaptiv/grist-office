// ======================================================
// Nachbildung der Grist-API für die lokale Vorschau ohne Grist
// (seit 1.2.0 mit Logbuch)
//   widget/index.html?demo       → Beispieldaten
//   widget/index.html?demo=leer  → leere Grist-Datei (zeigt die Ersteinrichtung)
// Alles liegt nur im Speicher und ist nach dem Neuladen wieder wie am Anfang.
// Die Namen und Firmen sind erfunden.
// ======================================================
(function () {
  const empty = new URLSearchParams(location.search).get("demo") === "leer";
  const store = {};   // Tabelle → { cols: Set, rows: [] }
  const table = (name, cols, rowsIn = []) => { store[name] = { cols: new Set(cols), rows: rowsIn.map((r, i) => ({ id: i + 1, ...r })) }; };

  if (!empty) {
    table("Projekte", ["Projektnummer", "Kuerzel", "Projektname", "Bauherr", "Strasse", "PLZ", "Ort", "Status"], [
      { Projektnummer: "2501", Kuerzel: "AMS", Projektname: "Anbau Musterstraße 1", Bauherr: "Familie Muster", Strasse: "Musterstraße 1", PLZ: "12345", Ort: "Musterstadt" },
      { Projektnummer: "2602", Kuerzel: "GBA", Projektname: "Garage Birkenallee", Bauherr: "Erika Beispiel", Strasse: "Birkenallee 3", PLZ: "12345", Ort: "Musterstadt", Status: "laufend" },
      { Projektnummer: "2410", Kuerzel: "KTS", Projektname: "Kita Sonnenweg", Bauherr: "Stadt Musterstadt", Ort: "Musterstadt", Status: "abgeschlossen" },
      { Projektnummer: "2603", Kuerzel: "DGU", Projektname: "Dachgeschoss Umbau", Bauherr: "Familie Klein", Ort: "Musterstadt", Status: "laufend" },
      { Projektnummer: "2305", Kuerzel: "EFW", Projektname: "Neubau EFH Weber", Bauherr: "Familie Weber", Ort: "Beispielheim", Status: "abgeschlossen" },
      { Projektnummer: "2298", Kuerzel: "SRH", Projektname: "Sanierung Rathaus", Bauherr: "Gemeinde Beispielheim", Ort: "Beispielheim", Status: "abgeschlossen" }]);
    table("Leistungsverzeichnisse", ["LV_Nummer", "LV_Bezeichnung", "Projekt", "Gewerk", "Bearbeitungsstand", "Vorbemerkung", "Nachbemerkung", "Vergabeverfahren", "Angebotsfrist", "Ausfuehrung", "Ort_Angebotsabgabe"], [
      { LV_Nummer: "02", LV_Bezeichnung: "Rohbauarbeiten", Projekt: 1, Gewerk: "Rohbau", Bearbeitungsstand: "Ausschreibung", Vorbemerkung: "Die Baustelle ist über die Musterstraße anfahrbar. Lagerflächen stehen nur im Vorgarten zur Verfügung.\nAlle Leistungen sind nach VOB/C auszuführen. Der Bestand ist während der Arbeiten bewohnt.", Nachbemerkung: "", Vergabeverfahren: "Beschränkte Ausschreibung", Angebotsfrist: "Fr 18.12.2026, 12:00 Uhr", Ausfuehrung: "01.02. – 30.04.2027", Ort_Angebotsabgabe: "Planungsbüro Muster, Beispielweg 2, 12345 Musterstadt" },
      { LV_Nummer: "04", LV_Bezeichnung: "Dachabdichtung", Projekt: 1, Gewerk: "Dach", Bearbeitungsstand: "Entwurf", Vorbemerkung: "" },
      { LV_Nummer: "01", LV_Bezeichnung: "Rohbau Garage", Projekt: 2, Gewerk: "Rohbau", Bearbeitungsstand: "Entwurf", Vorbemerkung: "" }]);
    const T = [], P = [];
    let tid = 0, pidN = 0;
    const addT = (lv, nr, name, parent = 0, sort = 1) => { T.push({ id: ++tid, Leistungsverzeichnis: lv, Titelnummer: nr, Titelbezeichnung: name, Uebergeordnet: parent, Sortierung: sort, Vorbemerkung: "", Nachbemerkung: "" }); return tid; };
    const addP = (t, oz, sort, kt, lt, m, me, ep, f = "", typ = "Normal") => { P.push({ id: ++pidN, Titel: t, Positionsnummer: oz, Sortierung: sort, Kurztext: kt, Langtext: lt, Menge: m, Mengenformel: f, Einheit: me, Einheitspreis: ep, Positionstyp: typ }); };
    // LV 02 Rohbau (aus dem Beispiel-PDF, gekürzt)
    let a = addT(1, "01", "Baustelleneinrichtung", 0, 1), a1 = addT(1, "01", "Baustelleneinrichtung", a, 1);
    addP(a1, "01.01.0010", 1, "Baustelleneinrichtung", "Baustelle mit allen zur ordnungsgemäßen Erbringung der Leistungen notwendigen Einrichtungen, Geräten und Werkzeugen einrichten, vorhalten und räumen.", 1, "psch", 4800);
    let b = addT(1, "02", "Abbruch- und Erdarbeiten", 0, 2), b1 = addT(1, "01", "Abbrucharbeiten", b, 1), b2 = addT(1, "02", "Erdarbeiten", b, 2);
    T.find(x => x.id === b).Vorbemerkung = "Die Arbeiten erfolgen im bewohnten Bestand. Staubschutzwände sind in die Einheitspreise einzurechnen.";
    addP(b1, "02.01.0010", 1, "Abbruch Kellertreppe", "Abbruch und Entsorgung der vorhandenen Kellertreppe aus Stahlbeton, einschl. Podest.", 1, "psch", 950);
    addP(b1, "02.01.0020", 2, "Vergrößern der Öffnung im EG", "Vergrößern des Durchgangs zwischen Bestand und Anbau im EG, inkl. Abstützmaßnahmen, Abfuhr und Entsorgung.", 1, "psch", 2400);
    addP(b2, "02.02.0010", 1, "Erdaushub", "Erdaushub für die neue Bodenplatte, Fundamentaushub, frostsicher bis 80 cm unter GOK. Boden lösen, laden und abfahren.", 52.7, "m3", 48, "=Grundfläche × 0,8");
    addP(b2, "02.02.0020", 2, "Rohrgrabenaushub", "Rohrgrabenaushub unterhalb der Bodenplatte, inkl. Sandeinbettung und Wiederverfüllen.", 8.5, "lfm", 65);
    let c = addT(1, "03", "Betonarbeiten", 0, 3);
    addP(c, "03.0010", 1, "Sauberkeitsschicht", "Falls erforderlich: Sauberkeitsschicht Beton C12/15, Dicke bis 5 cm.", 1, "psch", 650, "", "Eventualposition");
    addP(c, "03.0020", 2, "Streifenfundament herstellen", "Unbewehrtes Streifenfundament C25/30, b/h 60/80, gemäß Statik.", 31.9, "m", 145, "=Wandlänge");
    addP(c, "03.0030", 3, "Bodenplatte herstellen", "Bodenplatte C25/30, Stahlbeton, Dicke 20 cm, inkl. Randschalung.", 65.875, "m2", 120, "=Grundfläche");
    addP(c, "03.0040", 4, "Kellerwände herstellen", "Kellerwände aus Stahlbeton gem. Statik, d = 20 cm.", 76.56, "m2", 185, "=Wandlänge × Raumhöhe_KG");
    let d = addT(1, "04", "Abdichtung", 0, 4);
    addP(d, "04.0010", 1, "Abdichtung Kellerwände", "Abdichtung der Betonkellerwände mit Bitumenbahn, bis ca. 30 cm über GOK.", 76.56, "m2", 42, "=Wandlänge × Raumhöhe_KG");
    addP(d, "04.0020", 2, "Dämmung unter Bodenplatte", "XPS druckfest, 14 cm, unter Bodenplatte und entlang der Frostschürze.", 65.875, "m2", 38, "=Grundfläche");
    // LV 04 Dachabdichtung (Entwurf)
    let e = addT(2, "01", "Abdichtung Flachdach", 0, 1);
    addP(e, "01.0010", 1, "Dampfsperre", "Dampfsperre aus Bitumenbahn mit Alu-Einlage, vollflächig verklebt.", 65.875, "m2", 18, "=Grundfläche");
    addP(e, "01.0020", 2, "Wärmedämmung Gefälle", "Gefälledämmung EPS, im Mittel 20 cm.", 0, "m2", 45);
    addP(e, "01.0030", 3, "Abdichtung zweilagig", "Zweilagige Abdichtung aus Polymerbitumenbahnen.", 0, "m2", 52);
    // LV 01 Garage
    let g = addT(3, "01", "Erdarbeiten", 0, 1);
    addP(g, "01.0010", 1, "Oberboden abtragen", "Oberboden 30 cm abtragen und seitlich lagern.", 6.48, "m3", 18, "=Garage_Fläche × 0,3");
    table("Titel", ["Titelnummer", "Titelbezeichnung", "Leistungsverzeichnis", "Uebergeordnet", "Sortierung", "Vorbemerkung", "Nachbemerkung"], T.map(({ id, ...r }) => r));
    table("Positionen", ["Titel", "Positionsnummer", "Sortierung", "Kurztext", "Langtext", "Menge", "Mengenformel", "Einheit", "Einheitspreis", "Gesamtpreis", "Positionstyp", "LV"], P.map(({ id, ...r }) => r));
    table("Variablen", ["Projekt", "Name", "Formel", "Wert", "Einheit", "Sortierung"], [
      { Projekt: 1, Name: "Grundfläche", Formel: "8,25 × 7,985", Einheit: "m²", Sortierung: 1 },
      { Projekt: 1, Name: "Wandlänge", Formel: "2 × (8,25 + 7,70)", Einheit: "m", Sortierung: 2 },
      { Projekt: 1, Name: "Raumhöhe_KG", Formel: "2,40", Einheit: "m", Sortierung: 3 },
      { Projekt: 2, Name: "Garage_Fläche", Formel: "3,60 × 6,00", Einheit: "m²", Sortierung: 1 }]);
    table("Firmen", ["Name", "Gewerke", "Ansprechpartner", "E_Mail", "Telefon", "Strasse", "PLZ", "Ort"], [
      { Name: "Muster Bau GmbH", Gewerke: "Rohbau", E_Mail: "angebote@muster-bau.example" },
      { Name: "Bau Beispiel KG", Gewerke: "Rohbau, Erdarbeiten", E_Mail: "info@bau-beispiel.example" },
      { Name: "Beispiel-Bau AG", Gewerke: "Rohbau", E_Mail: "kalkulation@beispiel-bau.example" },
      { Name: "Hoch & Tief GmbH", Gewerke: "Rohbau", E_Mail: "buero@hochtief-muster.example" },
      { Name: "Dach Muster GmbH", Gewerke: "Dach", E_Mail: "dach@muster.example" }]);
    const now = Math.floor(Date.UTC(2026, 10, 20) / 1000);
    table("Angebote", ["LV", "Firma", "Status", "Angefragt_am", "Eingang", "Quelle", "Nachlass_Prozent", "Summe_lt_Bieter", "Bemerkung", "Einbehalt_Ausfuehrung_Prozent", "Einbehalt_Gewaehrleistung_Prozent", "Skonto_Prozent", "Skonto_Tage"], [
      { LV: 1, Firma: 1, Status: "abgegeben", Angefragt_am: now, Eingang: now + 86400 * 8, Quelle: "Bieter-Excel", Nachlass_Prozent: 2 },
      { LV: 1, Firma: 2, Status: "abgegeben", Angefragt_am: now, Eingang: now + 86400 * 9, Quelle: "GAEB" },
      { LV: 1, Firma: 3, Status: "abgegeben", Angefragt_am: now, Eingang: now + 86400 * 9, Quelle: "Excel" },
      { LV: 1, Firma: 4, Status: "angefragt", Angefragt_am: now }]);
    // Preise: Faktor je Bieter, dazu eine auffällig niedrige Zeile und ein fehlender Preis
    const fac = { 1: [0.97, 1.02, 0.39, 1.03, 1.0, 1.05, 1.06, 1.04, 1.02, 0.98, 1.0], 2: [0.94, 0.92, 0.99, 0.96, 0.94, 0.98, 0.96, 0.94, 0.92, 0.97, 0.95], 3: [1.02, 1.0, 1.05, 1.02, null, 1.06, 1.04, 1.02, 1.0, 1.04, 1.03] };
    const pr = [];
    for (const [bid, fs] of Object.entries(fac)) P.filter(p => p.id <= 11).forEach((p, i) => { if (fs[i] != null) pr.push({ Angebot: Number(bid), Position: p.id, EP: Math.round(p.Einheitspreis * fs[i] * 100) / 100, Enthalten: false }); });

    // Logbuch: relativ zu heute, damit „diese Woche“ immer etwas zeigt
    const d0 = new Date(), T0 = Date.UTC(d0.getFullYear(), d0.getMonth(), d0.getDate()) / 1000, D = 86400;
    const at = (day, hh, mm = 0) => { const x = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + day, hh, mm); return Math.floor(x.getTime() / 1000); };
    table("Logbuch", ["Projekt", "Art", "Titel", "Notiz", "LV", "Faellig", "Erledigt", "Datum", "Von", "Bis", "Dauer", "Timer_Start", "Angelegt"], [
      { Projekt: 1, Art: "Aufgabe", Titel: "Vergabevorschlag Rohbau an Bauherr", LV: 1, Faellig: T0 - 3 * D, Erledigt: false, Angelegt: at(-6, 9) },
      { Projekt: 1, Art: "Aufgabe", Titel: "Submission LV 04 vorbereiten", LV: 2, Faellig: T0, Erledigt: false, Dauer: 0.5, Timer_Start: Math.floor(Date.now() / 1000) - 42 * 60, Angelegt: at(-2, 10) },
      { Projekt: 1, Art: "Aufgabe", Titel: "Rückruf Bauherr wegen Bemusterung", Notiz: "Fliesen Bad OG: Muster 2 oder 3.", Faellig: T0, Erledigt: false, Angelegt: at(-1, 15) },
      { Projekt: 1, Art: "Aufgabe", Titel: "Statik Terrassentür anfragen", Erledigt: false, Angelegt: at(-1, 16) },
      { Projekt: 1, Art: "Aufgabe", Titel: "Baustelle Rundgang", Notiz: "Mängel notiert, Fotos im Ordner.", LV: 1, Erledigt: true, Datum: T0, Von: "08:00", Bis: "09:30", Dauer: 1.5, Angelegt: at(-1, 17) },
      { Projekt: 1, Art: "Notiz", Titel: "Abdichtung Sockel Nordseite prüfen", Notiz: "Bitumenbahn Ecke Nord-West nicht hochgezogen. Mit Bauleiter klären.", Datum: T0, Angelegt: at(0, 7, 55) },
      { Projekt: 1, Art: "Aufgabe", Titel: "Mengen Kellerwände prüfen", LV: 1, Erledigt: true, Datum: T0 - D, Von: "14:00", Bis: "15:12", Dauer: 1.2, Angelegt: at(-4, 9) },
      { Projekt: 1, Art: "Zeit", Titel: "LV 04 Vorbemerkungen", LV: 2, Erledigt: true, Datum: T0 - D, Von: "11:05", Bis: "12:05", Dauer: 1, Angelegt: at(-1, 12) },
      { Projekt: 1, Art: "Zeit", Titel: "Jour fixe Rohbau", Erledigt: true, Datum: T0 - 7 * D, Von: "09:00", Bis: "11:00", Dauer: 2, Angelegt: at(-7, 11) },
      { Projekt: 1, Art: "Aufgabe", Titel: "Positionen Abdichtung", LV: 1, Erledigt: true, Datum: T0 - 8 * D, Von: "13:00", Bis: "17:00", Dauer: 4, Angelegt: at(-9, 9) },
      { Projekt: 2, Art: "Aufgabe", Titel: "Bauantrag Unterlagen nachreichen", Faellig: T0 + 3 * D, Erledigt: false, Angelegt: at(-3, 9) },
      { Projekt: 2, Art: "Aufgabe", Titel: "Brandschutz Stellungnahme nachfordern", Notiz: "Prüfingenieur hat noch nicht geantwortet.", Faellig: T0 - 2 * D, Erledigt: false, Angelegt: at(-5, 9) },
      { Projekt: 4, Art: "Aufgabe", Titel: "Termin Vermesser bestätigen", Faellig: T0, Erledigt: false, Angelegt: at(-2, 8) },
      { Projekt: 4, Art: "Aufgabe", Titel: "Angebote Zimmerer einholen", Faellig: T0 + 9 * D, Erledigt: false, Angelegt: at(-1, 8) },
      { Projekt: 2, Art: "Zeit", Titel: "Telefonate Bauamt", Erledigt: true, Datum: T0, Von: "09:30", Bis: "11:00", Dauer: 1.5, Angelegt: at(0, 11) }]);
    table("Angebotspreise", ["Angebot", "Position", "EP", "Enthalten", "GB"], pr);
    table("Rechnungen", ["LV", "Angebot", "Lfd_Nr", "Art", "Nummer_Firma", "Rechnungsdatum", "Eingang", "Leistung_bis", "Summe_lt_Firma", "Status", "Geprueft_am", "Freigegeben_am", "Freigegeben_Betrag", "Bemerkung"], []);
    table("Rechnungsmengen", ["Rechnung", "Position", "Menge_Firma", "Menge_geprueft", "Grund", "Betrag"], []);

    // ?demo&abr: LV 02 ist an Bau Beispiel KG vergeben, AR 1 und AR 2 sind freigegeben, AR 3 liegt zur Prüfung vor
    if (new URLSearchParams(location.search).has("abr")) {
      const L = store["Leistungsverzeichnisse"].rows, A = store["Angebote"].rows;
      L[0].Bearbeitungsstand = "Beauftragt";
      A.forEach(b => { if (b.LV === 1 && b.Status === "abgegeben") b.Status = "Absage"; });
      Object.assign(A[1], { Status: "Zuschlag", Nachlass_Prozent: 2, Einbehalt_Ausfuehrung_Prozent: 5, Einbehalt_Gewaehrleistung_Prozent: 5, Skonto_Prozent: 2, Skonto_Tage: 14 });
      const D = 86400, T0 = Date.UTC(d0.getFullYear(), d0.getMonth(), d0.getDate()) / 1000;
      const R = [
        { LV: 1, Angebot: 2, Lfd_Nr: 1, Art: "Abschlag", Nummer_Firma: "RE-2026-0281", Rechnungsdatum: T0 - 60 * D, Eingang: T0 - 58 * D, Leistung_bis: T0 - 62 * D, Summe_lt_Firma: 4661.66, Status: "freigegeben", Geprueft_am: T0 - 50 * D, Freigegeben_am: T0 - 50 * D, Freigegeben_Betrag: 5270.01 },
        { LV: 1, Angebot: 2, Lfd_Nr: 2, Art: "Abschlag", Nummer_Firma: "RE-2026-0350", Rechnungsdatum: T0 - 30 * D, Eingang: T0 - 28 * D, Leistung_bis: T0 - 31 * D, Summe_lt_Firma: 13962.89, Status: "freigegeben", Geprueft_am: T0 - 20 * D, Freigegeben_am: T0 - 20 * D, Freigegeben_Betrag: 10515.04 },
        { LV: 1, Angebot: 2, Lfd_Nr: 3, Art: "Abschlag", Nummer_Firma: "RE-2026-0412", Rechnungsdatum: T0 - 8 * D, Eingang: T0 - 6 * D, Leistung_bis: T0 - 11 * D, Summe_lt_Firma: 33057.06, Status: "in Prüfung" }];
      table("Rechnungen", [...store["Rechnungen"].cols], R);
      // kumulierte Mengen je Rechnung: [Position, lt. Firma, geprüft, Grund]
      const Q = {
        1: [[1, 0.5, 0.5], [2, 1, 1], [4, 30, 30], [5, 4, 4]],
        2: [[1, 0.8, 0.8], [2, 1, 1], [3, 1, 1], [4, 52.7, 52.7], [5, 8.5, 8.5], [7, 31.9, 31.9]],
        3: [[1, 1, 1], [2, 1, 1], [3, 1, 1], [4, 58.4, 54.2, "Aufmaß: 54,20 m³"], [5, 8.5, 8.5], [6, 0, 0], [7, 31.9, 31.9], [8, 65.875, 65.875], [9, 50, 38.28, "erst halbe Höhe betoniert"], [10, 0, 0], [11, 65.875, 0, "noch nicht eingebaut"]]
      };
      const RM = [];
      for (const [rid, list] of Object.entries(Q)) for (const [p, f, g, gr] of list) RM.push({ Rechnung: Number(rid), Position: p, Menge_Firma: f, Menge_geprueft: g, Grund: gr || "" });
      table("Rechnungsmengen", [...store["Rechnungsmengen"].cols], RM);
      store["Logbuch"].rows.push({ id: store["Logbuch"].rows.length + 1, Projekt: 1, Art: "Aufgabe", Titel: "AR 3 Bau Beispiel prüfen", LV: 1, Faellig: R[2].Eingang + 21 * D, Erledigt: false, Notiz: "Rechnung RE-2026-0412 · 33.057,06 € netto lt. Firma", Angelegt: at(-6, 10) });
    }
  }

  // Formelspalten wie in Grist berechnen
  const byId = (t, id) => store[t]?.rows.find(r => r.id === id);
  function formula(t, r, c) {
    if (t === "Positionen" && c === "Gesamtpreis") return Math.round((r.Menge || 0) * (r.Einheitspreis || 0) * 100) / 100;
    if (t === "Positionen" && c === "LV") return byId("Titel", r.Titel)?.Leistungsverzeichnis || 0;
    if (t === "Rechnungsmengen" && c === "Betrag") {
      const re = byId("Rechnungen", r.Rechnung), p = byId("Positionen", r.Position);
      const ep = store["Angebotspreise"].rows.find(x => x.Angebot === re?.Angebot && x.Position === r.Position);
      const preis = ep?.Enthalten ? 0 : ep && ep.EP != null ? ep.EP : (p?.Einheitspreis || 0);
      return Math.round((r.Menge_geprueft || 0) * preis * 100) / 100;
    }
    if (t === "Angebotspreise" && c === "GB") return Math.round((byId("Positionen", r.Position)?.Menge || 0) * (r.EP || 0) * 100) / 100;
    return undefined;
  }
  function columnar(t) {
    const s = store[t], out = { id: s.rows.map(r => r.id) };
    for (const c of s.cols) out[c] = s.rows.map(r => { const f = formula(t, r, c); return f !== undefined ? f : (r[c] ?? null); });
    return out;
  }

  let options = empty ? {} : { buero: "Planungsbüro Muster", anschrift: "Beispielweg 2\n12345 Musterstadt", kontakt: "Tel. 0000 000000\ninfo@planung-muster.example", mwst: 19, step: 10 };
  window.grist = {
    ready() {}, onRecords() {}, on() {},
    onOptions(cb) { setTimeout(() => cb(options), 0); },
    widgetApi: { async setOptions(o) { options = { ...o }; } },
    docApi: {
      async fetchTable(t) {
        if (!store[t]) throw new Error("Table not found: " + t);
        return JSON.parse(JSON.stringify(columnar(t)));
      },
      async applyUserActions(actions) {
        const ret = [];
        const next = t => Math.max(0, ...store[t].rows.map(r => r.id)) + 1;
        for (const [type, t, ...a] of actions) {
          const s = store[t];
          if (type === "AddTable") { store[t] = { cols: new Set(a[0].map(c => c.id)), rows: [] }; ret.push(null); }
          else if (type === "AddColumn") { s.cols.add(a[0]); ret.push(null); }
          else if (type === "ModifyColumn" || type === "SetDisplayFormula") ret.push(null);
          else if (type === "AddRecord") { const id = next(t); s.rows.push({ id, ...a[1] }); ret.push(id); }
          else if (type === "BulkAddRecord") { const ids = []; a[0].forEach((_, i) => { const id = next(t), rec = { id }; for (const [k, v] of Object.entries(a[1])) rec[k] = v[i]; s.rows.push(rec); ids.push(id); }); ret.push(ids); }
          else if (type === "UpdateRecord") { Object.assign(s.rows.find(r => r.id === a[0]) || {}, a[1]); ret.push(null); }
          else if (type === "BulkUpdateRecord") { a[0].forEach((id, i) => { const r = s.rows.find(x => x.id === id); if (r) for (const [k, v] of Object.entries(a[1])) r[k] = v[i]; }); ret.push(null); }
          else if (type === "RemoveRecord") { s.rows = s.rows.filter(r => r.id !== a[0]); ret.push(null); }
          else if (type === "BulkRemoveRecord") { s.rows = s.rows.filter(r => !a[0].includes(r.id)); ret.push(null); }
          else throw new Error("Mock: unbekannte Aktion " + type);
        }
        await new Promise(r => setTimeout(r, 40));
        return { actionNum: 1, retValues: ret };
      }
    }
  };
})();
