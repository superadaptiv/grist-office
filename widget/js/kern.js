// ======================================================
// LV-APP · Kern: Datenmodell, Grist-Zugriff, Zustand, Hilfen
// Klassische Skripte mit gemeinsamen Globals. Ladereihenfolge:
// kern → rechnen → ausgabe → start → schreiben → ausschreiben → vergeben → abrechnen → einstellungen → buero → app
// ======================================================
"use strict";

const VERSION = "1.7.0";

// ------------------------------------------------------
// DATENMODELL (wird bei einer leeren Grist-Datei per Klick angelegt)
// ------------------------------------------------------
const T = {
  projekte: "Projekte", lvs: "Leistungsverzeichnisse", titel: "Titel", pos: "Positionen",
  vars: "Variablen", firmen: "Firmen", angebote: "Angebote", preise: "Angebotspreise",
  log: "Logbuch", rech: "Rechnungen", rmengen: "Rechnungsmengen"
};
const ch = list => JSON.stringify({ choices: list });
const EUR = JSON.stringify({ decimals: 2, maxDecimals: 2, numMode: "currency", currency: "EUR" });
const STAND = ["Entwurf", "Ausschreibung", "Beauftragt"];
const POSTYP = ["Normal", "Eventualposition", "Bedarfsposition", "Alternativposition"];
const PROJ_STATUS = ["laufend", "abgeschlossen"];
const BID_STATUS = ["angefragt", "abgegeben", "Zuschlag", "Absage", "ausgeschlossen"];
const RECH_ART = ["Abschlag", "Teilschluss", "Schluss", "Einzelrechnung"];
const RECH_STATUS = ["eingegangen", "in Prüfung", "geprüft", "freigegeben", "zurückgewiesen"];
const EINHEITEN = ["psch", "Stk", "m", "m2", "m3", "lfm", "kg", "t", "h", "Wo"];

const SCHEMA = [
  { table: T.projekte, cols: [
    { id: "Projektnummer", type: "Text" }, { id: "Kuerzel", type: "Text", label: "ID" }, { id: "Projektname", type: "Text" }, { id: "Bauherr", type: "Text" },
    { id: "Strasse", type: "Text", label: "Straße" }, { id: "PLZ", type: "Text" }, { id: "Ort", type: "Text" },
    { id: "Status", type: "Choice", widgetOptions: ch(PROJ_STATUS) }
  ]},
  { table: T.lvs, cols: [
    { id: "LV_Nummer", type: "Text", label: "LV-Nummer" }, { id: "LV_Bezeichnung", type: "Text", label: "LV-Bezeichnung" },
    { id: "Projekt", type: "Ref:Projekte", show: "Projektname" }, { id: "Gewerk", type: "Text" },
    { id: "Bearbeitungsstand", type: "Choice", widgetOptions: ch(STAND) },
    { id: "Vorbemerkung", type: "Text" }, { id: "Nachbemerkung", type: "Text" },
    { id: "Vergabeverfahren", type: "Text" }, { id: "Angebotsfrist", type: "Text" },
    { id: "Ausfuehrung", type: "Text", label: "Ausführung" }, { id: "Ort_Angebotsabgabe", type: "Text", label: "Ort Angebotsabgabe" }
  ]},
  { table: T.titel, cols: [
    { id: "Titelnummer", type: "Text" }, { id: "Titelbezeichnung", type: "Text" },
    { id: "Leistungsverzeichnis", type: "Ref:Leistungsverzeichnisse", show: "LV_Bezeichnung" },
    { id: "Uebergeordnet", type: "Ref:Titel", label: "Übergeordnet", show: "Titelbezeichnung" },
    { id: "Sortierung", type: "Numeric" }, { id: "Vorbemerkung", type: "Text" }, { id: "Nachbemerkung", type: "Text" }
  ]},
  { table: T.pos, cols: [
    { id: "Titel", type: "Ref:Titel", show: "Titelbezeichnung" }, { id: "Positionsnummer", type: "Text" },
    { id: "Sortierung", type: "Numeric" }, { id: "Kurztext", type: "Text" },
    { id: "Langtext", type: "Text", widgetOptions: JSON.stringify({ wrap: true }) },
    { id: "Menge", type: "Numeric", widgetOptions: JSON.stringify({ decimals: 3, maxDecimals: 3 }) },
    { id: "Mengenformel", type: "Text" }, { id: "Einheit", type: "Text" },
    { id: "Einheitspreis", type: "Numeric", widgetOptions: EUR },
    { id: "Gesamtpreis", type: "Numeric", isFormula: true, formula: "ROUND(($Menge or 0) * ($Einheitspreis or 0), 2)", widgetOptions: EUR },
    { id: "Positionstyp", type: "Choice", widgetOptions: ch(POSTYP) },
    { id: "LV", type: "Ref:Leistungsverzeichnisse", isFormula: true, formula: "$Titel.Leistungsverzeichnis", show: "LV_Bezeichnung" }
  ]},
  { table: T.vars, cols: [
    { id: "Projekt", type: "Ref:Projekte", show: "Projektname" }, { id: "Name", type: "Text" },
    { id: "Formel", type: "Text", label: "Formel / Wert" },
    { id: "Wert", type: "Numeric", widgetOptions: JSON.stringify({ decimals: 3, maxDecimals: 6 }) },
    { id: "Einheit", type: "Text" }, { id: "Sortierung", type: "Numeric" }
  ]},
  { table: T.firmen, cols: [
    { id: "Name", type: "Text" }, { id: "Gewerke", type: "Text" }, { id: "Ansprechpartner", type: "Text" },
    { id: "E_Mail", type: "Text", label: "E-Mail" }, { id: "Telefon", type: "Text" },
    { id: "Strasse", type: "Text", label: "Straße" }, { id: "PLZ", type: "Text" }, { id: "Ort", type: "Text" }
  ]},
  { table: T.angebote, cols: [
    { id: "LV", type: "Ref:Leistungsverzeichnisse", show: "LV_Bezeichnung" }, { id: "Firma", type: "Ref:Firmen", show: "Name" },
    { id: "Status", type: "Choice", widgetOptions: ch(BID_STATUS) }, { id: "Angefragt_am", type: "Date", label: "Angefragt am" },
    { id: "Eingang", type: "Date" }, { id: "Quelle", type: "Text" },
    { id: "Nachlass_Prozent", type: "Numeric", label: "Nachlass %" },
    { id: "Summe_lt_Bieter", type: "Numeric", label: "Summe lt. Bieter", widgetOptions: EUR },
    { id: "Bemerkung", type: "Text" },
    // Vertragswerte des Auftrags (seit 1.5, beim Zuschlag abgefragt)
    { id: "Einbehalt_Ausfuehrung_Prozent", type: "Numeric", label: "Einbehalt Ausführung %" },
    { id: "Einbehalt_Gewaehrleistung_Prozent", type: "Numeric", label: "Einbehalt Gewährleistung %" },
    { id: "Skonto_Prozent", type: "Numeric", label: "Skonto %" },
    { id: "Skonto_Tage", type: "Numeric", label: "Skonto Tage" }
  ]},
  { table: T.preise, cols: [
    { id: "Angebot", type: "Ref:Angebote", show: "id" }, { id: "Position", type: "Ref:Positionen", show: "Positionsnummer" },
    { id: "EP", type: "Numeric", widgetOptions: EUR }, { id: "Enthalten", type: "Bool" },
    { id: "GB", type: "Numeric", isFormula: true, formula: "ROUND(($Position.Menge or 0) * ($EP or 0), 2)", widgetOptions: EUR }
  ]},
  // Logbuch: Aufgaben, Zeiten und Notizen je Projekt. Eine erledigte Aufgabe mit Dauer ist zugleich ein Zeiteintrag.
  { table: T.log, cols: [
    { id: "Projekt", type: "Ref:Projekte", show: "Projektname" },
    { id: "Art", type: "Choice", widgetOptions: ch(["Aufgabe", "Notiz", "Zeit"]) },
    { id: "Titel", type: "Text" },
    { id: "Notiz", type: "Text", widgetOptions: JSON.stringify({ wrap: true }) },
    { id: "LV", type: "Ref:Leistungsverzeichnisse", show: "LV_Bezeichnung" },
    { id: "Faellig", type: "Date", label: "Fällig", widgetOptions: JSON.stringify({ dateFormat: "DD.MM.YYYY" }) },
    { id: "Erledigt", type: "Bool" },
    { id: "Datum", type: "Date", widgetOptions: JSON.stringify({ dateFormat: "DD.MM.YYYY" }) },
    { id: "Von", type: "Text" }, { id: "Bis", type: "Text" },
    { id: "Dauer", type: "Numeric", label: "Dauer (h)", widgetOptions: JSON.stringify({ decimals: 2, maxDecimals: 2 }) },
    { id: "Timer_Start", type: "DateTime:Europe/Berlin", label: "Timer seit" },
    { id: "Angelegt", type: "DateTime:Europe/Berlin" }
  ]},
  // Abrechnung (seit 1.5): eine Zeile je Rechnung, Mengen je Position und Rechnung (kumuliert bzw. bei Einzelrechnung nur neu)
  { table: T.rech, cols: [
    { id: "LV", type: "Ref:Leistungsverzeichnisse", show: "LV_Bezeichnung" },
    { id: "Angebot", type: "Ref:Angebote", show: "id" },
    { id: "Lfd_Nr", type: "Numeric", label: "Lfd. Nr." },
    { id: "Art", type: "Choice", widgetOptions: ch(RECH_ART) },
    { id: "Nummer_Firma", type: "Text", label: "Rechnungsnummer Firma" },
    { id: "Rechnungsdatum", type: "Date", widgetOptions: JSON.stringify({ dateFormat: "DD.MM.YYYY" }) },
    { id: "Eingang", type: "Date", widgetOptions: JSON.stringify({ dateFormat: "DD.MM.YYYY" }) },
    { id: "Leistung_bis", type: "Date", label: "Leistung bis", widgetOptions: JSON.stringify({ dateFormat: "DD.MM.YYYY" }) },
    { id: "Summe_lt_Firma", type: "Numeric", label: "Summe lt. Firma netto", widgetOptions: EUR },
    { id: "Status", type: "Choice", widgetOptions: ch(RECH_STATUS) },
    { id: "Geprueft_am", type: "Date", label: "Geprüft am", widgetOptions: JSON.stringify({ dateFormat: "DD.MM.YYYY" }) },
    { id: "Freigegeben_am", type: "Date", label: "Freigegeben am", widgetOptions: JSON.stringify({ dateFormat: "DD.MM.YYYY" }) },
    { id: "Freigegeben_Betrag", type: "Numeric", label: "Freigegeben €", widgetOptions: EUR },
    { id: "Bemerkung", type: "Text" }
  ]},
  { table: T.rmengen, cols: [
    { id: "Rechnung", type: "Ref:Rechnungen", show: "id" },
    { id: "Position", type: "Ref:Positionen", show: "Positionsnummer" },
    { id: "Menge_Firma", type: "Numeric", label: "Menge lt. Firma", widgetOptions: JSON.stringify({ decimals: 3, maxDecimals: 3 }) },
    { id: "Menge_geprueft", type: "Numeric", label: "Menge geprüft", widgetOptions: JSON.stringify({ decimals: 3, maxDecimals: 3 }) },
    { id: "Grund", type: "Text" },
    { id: "Betrag", type: "Numeric", isFormula: true, widgetOptions: EUR,
      formula: "ep = Angebotspreise.lookupOne(Angebot=$Rechnung.Angebot, Position=$Position)\nif ep and ep.Enthalten:\n  return 0\npreis = ep.EP if ep and ep.EP is not None else ($Position.Einheitspreis or 0)\nreturn ROUND(($Menge_geprueft or 0) * preis, 2)" }
  ]}
];
const DB_KEY = { [T.projekte]: "projekte", [T.lvs]: "lvs", [T.titel]: "titel", [T.pos]: "pos",
  [T.vars]: "vars", [T.firmen]: "firmen", [T.angebote]: "angebote", [T.preise]: "preise", [T.log]: "log",
  [T.rech]: "rech", [T.rmengen]: "rmengen" };

const DEFAULT_SETTINGS = { buero: "", anschrift: "", kontakt: "", mwst: 19, step: 10, logo: "", ansicht: "preise" };

const ACT = {};       // Klick-Aktionen: <button data-act="name">
const SCREENS = {};   // Darstellung je Bildschirm (log, start, schreiben, ausschreiben, vergeben, abrechnen …)

// ------------------------------------------------------
// ZUSTAND
// ------------------------------------------------------
const db = { projekte: [], lvs: [], titel: [], pos: [], vars: [], firmen: [], angebote: [], preise: [], log: [], rech: [], rmengen: [] };
let schema = { missingTables: [], missingCols: [] };
let settings = { ...DEFAULT_SETTINGS };
const ui = {
  screen: localStorage.getItem("lv1.screen") || "log",     // log (01 Logbuch) | start (02 AVA: Ausschreibung, Vergabe, Abrechnung) | lv (im LV)
  step: Number(localStorage.getItem("lv1.step")) || 1,      // 1 Schreiben · 2 Ausschreiben · 3 Vergeben · 4 Abrechnen
  lvId: Number(localStorage.getItem("lv1.lv")) || null,
  projId: Number(localStorage.getItem("lv1.proj")) || null,   // gewähltes Projekt
  recent: (localStorage.getItem("lv1.recent") || "").split(",").map(Number).filter(Boolean),  // zuletzt benutzte Projekte
  posId: null, titleId: null,
  filter: "alles",   // Logbuch: alles | Aufgabe | Zeit | Notiz
  ask: null,         // Logbuch: Aufgabe, die gerade abgehakt wird (Abfrage der Zeit)
  pcol: false,       // Projektspalte neben der Seitenleiste offen
  psw: false,        // Projektspalte: Umschalter oben offen
  pcOpen: {},        // Projektspalte: aufgeklappte Gruppe „Abgeschlossen“ im Umschalter
  pcFilt: "laufend", // Projektspalte: Filter der Liste unten
  pcDrw: false,      // Projektspalte: Liste unten ausgefahren
  scope: localStorage.getItem("lv1.scope") || "alle",   // Logbuch „Offen“: alle Projekte oder nur das gewählte
  target: null       // Logbuch: Projekt für den nächsten Eintrag (null = gewähltes Projekt)
};
if (ui.screen === "projekt") { ui.screen = "log"; ui.pcol = true; }   // früheres Register 03
function saveUi() {
  localStorage.setItem("lv1.screen", ui.screen);
  localStorage.setItem("lv1.step", ui.step);
  localStorage.setItem("lv1.lv", ui.lvId || "");
  localStorage.setItem("lv1.proj", ui.projId || "");
  localStorage.setItem("lv1.recent", ui.recent.join(","));
  localStorage.setItem("lv1.scope", ui.scope);
}

// ------------------------------------------------------
// HILFEN
// ------------------------------------------------------
const $ = id => document.getElementById(id);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[c]);
const br = v => esc(v).replace(/\r?\n/g, "<br>");
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const round2 = v => Math.round((num(v) + Number.EPSILON) * 100) / 100;
const pad = (v, n) => String(v ?? "").trim().padStart(n, "0");
const isTrue = v => v === true || v === 1 || v === "true";
function refId(v) {
  if (Array.isArray(v)) return v.length > 1 && v[0] === "R" ? refId(v[2]) : null;
  if (v && typeof v === "object") return refId(v.id ?? v.rowId);
  const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null;
}
function rows(table) {
  if (!table || !Array.isArray(table.id)) return [];
  const keys = Object.keys(table).filter(k => k !== "id");
  return table.id.map((id, i) => { const r = { id }; for (const k of keys) r[k] = table[k][i]; return r; });
}
// "1.250,50" · "1250,5" · "12.5" → Zahl
function parseDe(text) {
  let s = String(text ?? "").trim().replace(/\s|€/g, "").replace("−", "-");
  if (!s) return 0;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return num(s);
}
const fmtMoney = v => num(v).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtQty = v => num(v).toLocaleString("de-DE", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const fmtIn = (v, d) => v === null || v === undefined || v === "" ? "" : num(v).toLocaleString("de-DE", { minimumFractionDigits: 0, maximumFractionDigits: d });
const fmtPct = v => (v > 0 ? "+ " : v < 0 ? "− " : "") + Math.abs(v).toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " %";
const today = () => new Date().toLocaleDateString("de-DE");
const dateSec = () => Math.floor(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) / 1000);
const fmtDateSec = s => s ? new Date(s * 1000).toLocaleDateString("de-DE", { timeZone: "UTC" }) : "";
const unitLabel = u => String(u || "").replace(/^m2$/, "m²").replace(/^m3$/, "m³");

function typeKey(p) {
  const t = String(p?.Positionstyp || "").toLowerCase();
  if (t.startsWith("eventual")) return "eventual";
  if (t.startsWith("bedarf")) return "bedarf";
  if (t.startsWith("alternativ")) return "alternativ";
  return "normal";
}
const TYPE_LABEL = { normal: "Normal", eventual: "Eventual", bedarf: "Bedarf", alternativ: "Alternativ" };
const TYPE_VALUE = { normal: "Normal", eventual: "Eventualposition", bedarf: "Bedarfsposition", alternativ: "Alternativposition" };
const counts = p => typeKey(p) === "normal";
const lineTotal = p => round2(num(p.Menge) * num(p.Einheitspreis));

// ------------------------------------------------------
// MODELL
// ------------------------------------------------------
const byId = (list, id) => list.find(r => r.id === id);
const lv = () => byId(db.lvs, ui.lvId);
const projectOf = l => byId(db.projekte, refId(l?.Projekt));
// Aktuelles Projekt: im LV das Projekt des LV, sonst das gewählte (oder zuletzt/erste vorhandene)
const project = () => {
  if (ui.screen === "lv" && lv()) return projectOf(lv());
  return byId(db.projekte, ui.projId) || ui.recent.map(id => byId(db.projekte, id)).find(Boolean) || projSorted().find(p => projStatus(p) === "laufend") || projSorted()[0] || null;
};
const projSorted = () => [...db.projekte].sort((a, b) => String(a.Projektnummer || "").localeCompare(String(b.Projektnummer || ""), "de", { numeric: true }));
// „Archiv“ aus 1.4.x-Vorabständen zählt als abgeschlossen
const projStatus = p => ["abgeschlossen", "Archiv"].includes(p?.Status) ? "abgeschlossen" : "laufend";
function rememberProject(id) {
  if (!id) return;
  ui.projId = id;
  ui.recent = [id, ...ui.recent.filter(x => x !== id)].slice(0, 5);
}
const lvLabel = l => `LV ${l?.LV_Nummer || "?"} ${l?.LV_Bezeichnung || ""}`.trim();
// Kurzform für die Seitenleiste: Projektnummer-ID, z. B. 2601-ABC
const projCode = p => p ? ([p.Projektnummer, p.Kuerzel].map(x => String(x || "").trim()).filter(Boolean).join("-") || projLabel(p)) : "";
const projLabel = p => p ? (p.Projektname || p.Projektnummer || "Projekt") : "";
const stand = l => STAND.includes(l?.Bearbeitungsstand) ? l.Bearbeitungsstand : "Entwurf";
const isLocked = (l = lv()) => stand(l) !== "Entwurf";
const bySort = (a, b) => num(a.Sortierung) - num(b.Sortierung) || a.id - b.id;
const parentOf = t => refId(t?.Uebergeordnet);
const titlesOf = lvId => db.titel.filter(t => refId(t.Leistungsverzeichnis) === lvId);
function childrenOf(parentId, lvId = ui.lvId) {
  return titlesOf(lvId).filter(t => (parentOf(t) || null) === (parentId || null)).sort(bySort);
}
const positionsOf = tid => db.pos.filter(p => refId(p.Titel) === tid).sort(bySort);
function ancestors(t) {
  const chain = []; let cur = t, g = 0;
  while (cur && g++ < 10) { chain.unshift(cur); cur = byId(db.titel, parentOf(cur)); }
  return chain;
}
const level = t => ancestors(t).length;
const nodeOz = t => ancestors(t).map(a => pad(a.Titelnummer, 2)).join(".");
const nodeName = t => t?.Titelbezeichnung || "Ohne Bezeichnung";
function walk(parentId = null, lvId = ui.lvId, out = []) {
  for (const t of childrenOf(parentId, lvId)) { out.push(t); walk(t.id, lvId, out); }
  return out;
}
function nodeTotal(tid) {
  let s = positionsOf(tid).filter(counts).reduce((a, p) => a + lineTotal(p), 0);
  for (const c of childrenOf(tid, refId(byId(db.titel, tid)?.Leistungsverzeichnis))) s += nodeTotal(c.id);
  return round2(s);
}
const lvTotal = (lvId = ui.lvId) => round2(childrenOf(null, lvId).reduce((s, t) => s + nodeTotal(t.id), 0));
const lvPositions = (lvId = ui.lvId) => walk(null, lvId).flatMap(t => positionsOf(t.id));
const mwstRate = () => num(settings.mwst) / 100;
const stepPos = () => Math.max(1, Math.round(num(settings.step)) || 10);
const makePosOz = (t, i) => `${nodeOz(t)}.${pad((i + 1) * stepPos(), 4)}`;

// ------------------------------------------------------
// GRIST: LADEN, SPEICHERN, EINRICHTEN
// ------------------------------------------------------
async function fetchAll() {
  const load = id => grist.docApi.fetchTable(id).catch(() => null);
  const res = await Promise.all(SCHEMA.map(d => load(d.table)));
  schema = { missingTables: [], missingCols: [] };
  SCHEMA.forEach((d, i) => {
    const t = res[i];
    db[DB_KEY[d.table]] = rows(t);
    if (!t) { schema.missingTables.push(d.table); return; }
    for (const c of d.cols) if (!(c.id in t)) schema.missingCols.push({ table: d.table, ...c });
  });
}

let statusTimer = null;
function status(text, cls = "") {
  const el = $("status"); if (!el) return;
  el.textContent = text; el.className = "status " + cls;
  clearTimeout(statusTimer);
  if (cls === "ok") statusTimer = setTimeout(() => { el.textContent = ""; }, 1500);
}
function toast(msg, ms = 3200) {
  const el = $("toast"); if (!el) return;
  el.textContent = msg; el.hidden = false;
  clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, ms);
}

async function apply(actions, { refresh = true } = {}) {
  if (!actions.length) return null;
  status("Speichern …");
  try {
    const res = await grist.docApi.applyUserActions(actions);
    if (refresh) await fetchAll();
    status("Gespeichert", "ok");
    return res;
  } catch (e) {
    console.error(e);
    status("Fehler", "err");
    toast("Speichern fehlgeschlagen: " + (e.message || e), 6000);
    throw e;
  }
}
const retIds = res => (res?.retValues || []).map(v => Array.isArray(v) ? v : refId(v));
const newId = (res, i = 0) => refId(res?.retValues?.[i]);

const colInfo = c => ({ type: c.type, isFormula: !!c.isFormula, formula: c.formula || "", label: c.label || c.id,
  ...(c.widgetOptions ? { widgetOptions: c.widgetOptions } : {}) });

// Legt fehlende Tabellen und Spalten an: erst Tabellen mit einfachen Spalten, dann Referenzen und Formeln
async function setupSchema() {
  const actions = [], later = [];
  for (const d of SCHEMA) {
    if (!schema.missingTables.includes(d.table)) continue;
    const plain = d.cols.filter(c => !c.type.startsWith("Ref:") && !c.isFormula);
    actions.push(["AddTable", d.table, plain.map(c => ({ id: c.id, ...colInfo(c) }))]);
    d.cols.filter(c => c.type.startsWith("Ref:") || c.isFormula).forEach(c => later.push({ table: d.table, ...c }));
  }
  const added = [...later, ...schema.missingCols];
  for (const c of added) actions.push(["AddColumn", c.table, c.id, colInfo(c)]);
  await apply(actions);
  await setRefDisplay(added.filter(c => c.show && c.show !== "id"));
  await fetchAll();
}
// Referenzspalten zeigen in Grist Namen statt Zeilennummern
async function setRefDisplay(refCols) {
  if (!refCols.length) return;
  try {
    const [tables, cols] = await Promise.all([grist.docApi.fetchTable("_grist_Tables"), grist.docApi.fetchTable("_grist_Tables_column")]);
    const tRef = {}; rows(tables).forEach(t => { tRef[t.tableId] = t.id; });
    const colRows = rows(cols);
    const colRef = (table, colId) => colRows.find(c => c.parentId === tRef[table] && c.colId === colId)?.id;
    const actions = [];
    for (const c of refCols) {
      const ref = colRef(c.table, c.id), vis = colRef(c.type.slice(4), c.show);
      if (!ref || !vis) continue;
      actions.push(["ModifyColumn", c.table, c.id, { visibleCol: vis }]);
      actions.push(["SetDisplayFormula", c.table, null, ref, `$${c.id}.${c.show}`]);
    }
    if (actions.length) await grist.docApi.applyUserActions(actions);
  } catch (e) { console.info("Anzeigespalten bitte in Grist von Hand setzen.", e); }
}

// ------------------------------------------------------
// OZ: Nummerieren (nur im Entwurf), freie Nummer bei festen OZ
// ------------------------------------------------------
function renumberActions(lvId = ui.lvId) {
  if (isLocked(byId(db.lvs, lvId))) return [];
  const actions = [];
  const upd = (table, row, values) => {
    if (Object.keys(values).some(k => String(row[k] ?? "") !== String(values[k]))) {
      Object.assign(row, values); actions.push(["UpdateRecord", table, row.id, values]);
    }
  };
  const visit = parentId => {
    childrenOf(parentId, lvId).forEach((t, i) => upd(T.titel, t, { Titelnummer: pad(i + 1, 2), Sortierung: i + 1 }));
    childrenOf(parentId, lvId).forEach(t => {
      positionsOf(t.id).forEach((p, i) => upd(T.pos, p, { Positionsnummer: makePosOz(t, i), Sortierung: i + 1 }));
      visit(t.id);
    });
  };
  visit(null);
  return actions;
}
function freeOz(t, before, after) {
  const st = stepPos();
  const tail = p => num(String(p?.Positionsnummer || "").split(".").pop());
  const a = before ? tail(before) : 0;
  const b = after ? tail(after) : a + 2 * st;
  const n = after ? Math.floor((a + b) / 2) : a + st;
  if (n <= a || n >= b) return null;
  return `${nodeOz(t)}.${pad(n, 4)}`;
}

// ------------------------------------------------------
// DIALOGE (ein gemeinsames Fenster)
// ------------------------------------------------------
function dialog(html, { wide = false, onSubmit = null, onOpen = null } = {}) {
  const d = $("dlg");
  d.className = wide ? "wide" : "";
  d.innerHTML = `<form method="dialog" class="dlg-form">${html}</form>`;
  const f = d.querySelector("form");
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const btn = e.submitter;
    if (btn && btn.value === "cancel") { d.close(); return; }
    if (onSubmit) { const keep = await onSubmit(new FormData(f), btn?.value, f); if (keep === false) return; }
    d.close();
  });
  d.querySelectorAll('button[value="cancel"], button[value="del"]').forEach(b => b.formNoValidate = true);   // Abbrechen geht auch bei leeren Pflichtfeldern
  d.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => d.close()));
  if (!d.open) d.showModal();
  onOpen?.(f);
  return f;
}
function confirmBox(text, okLabel = "OK", danger = false) {
  return new Promise(res => {
    dialog(`<p class="dlg-text">${esc(text).replace(/\n/g, "<br>")}</p>
      <div class="dlg-btns"><button value="cancel" class="btn">Abbrechen</button><button value="ok" class="btn ${danger ? "danger" : "p"}">${esc(okLabel)}</button></div>`,
      { onSubmit: () => res(true) });
    $("dlg").addEventListener("close", () => res(false), { once: true });
  });
}

function downloadBlob(blob, name) {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
const fileSafe = s => String(s).normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^\w.-]+/g, "_").replace(/_+/g, "_");

// Fußleisten-Felder (wie im Logbuch): Beschriftung oben, Wert darunter
const fcell = (lab, val, cls = "") => `<div class="eq ${cls}"><div class="lab">${lab}</div><div class="v">${val}</div></div>`;
const ftext = (html, cls = "") => `<div class="tx ${cls}">${html}</div>`;
