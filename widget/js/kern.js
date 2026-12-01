// ======================================================
// BÜRO-APP · Kern: Datenmodell, Grist-Zugriff, Zustand, Hilfen
// Ladereihenfolge: kern → logbuch → seiten → app
// ======================================================
"use strict";

const VERSION = "0.1.0";

// ------------------------------------------------------
// DATENMODELL
// Projekte ist dieselbe Tabelle wie in der LV-App. Logbuch gehört der Büro-App.
// LVs, Titel und Positionen werden nur gelesen (wenn die LV-App im selben Dokument ist).
// ------------------------------------------------------
const T = { projekte: "Projekte", log: "Logbuch", lvs: "Leistungsverzeichnisse", titel: "Titel", pos: "Positionen" };
const ch = list => JSON.stringify({ choices: list });
const ARTEN = ["Aufgabe", "Notiz", "Zeit"];
const TZ = "Europe/Berlin";

const SCHEMA = [
  { table: T.projekte, key: "projekte", own: true, cols: [
    { id: "Projektnummer", type: "Text" }, { id: "Projektname", type: "Text" }, { id: "Bauherr", type: "Text" },
    { id: "Strasse", type: "Text", label: "Straße" }, { id: "PLZ", type: "Text" }, { id: "Ort", type: "Text" }
  ]},
  { table: T.log, key: "log", own: true, cols: [
    { id: "Projekt", type: "Ref:Projekte", show: "Projektname" },
    { id: "Art", type: "Choice", widgetOptions: ch(ARTEN) },
    { id: "Titel", type: "Text" },
    { id: "Notiz", type: "Text", widgetOptions: JSON.stringify({ wrap: true }) },
    { id: "LV", type: "Ref:Leistungsverzeichnisse", show: "LV_Bezeichnung", needs: T.lvs },
    { id: "Faellig", type: "Date", label: "Fällig", widgetOptions: JSON.stringify({ dateFormat: "DD.MM.YYYY" }) },
    { id: "Erledigt", type: "Bool" },
    { id: "Datum", type: "Date", widgetOptions: JSON.stringify({ dateFormat: "DD.MM.YYYY" }) },
    { id: "Von", type: "Text" }, { id: "Bis", type: "Text" },
    { id: "Dauer", type: "Numeric", label: "Dauer (h)", widgetOptions: JSON.stringify({ decimals: 2, maxDecimals: 2 }) },
    { id: "Timer_Start", type: "DateTime:" + TZ, label: "Timer seit" },
    { id: "Angelegt", type: "DateTime:" + TZ }
  ]},
  { table: T.lvs, key: "lvs" }, { table: T.titel, key: "titel" }, { table: T.pos, key: "pos" }
];

const ACT = {};       // Klick-Aktionen: <button data-act="name">
const SCREENS = {};   // log | lv | projekt

// ------------------------------------------------------
// ZUSTAND
// Projekt-Auswahl mit denselben Schlüsseln wie die LV-App:
// beide Widgets liegen auf derselben Adresse und teilen sich so das gewählte Projekt.
// ------------------------------------------------------
const db = { projekte: [], log: [], lvs: [], titel: [], pos: [] };
const has = {};
let schema = { missingTables: [], missingCols: [] };
const ui = {
  screen: localStorage.getItem("bu.screen") || "log",
  filter: "alles",
  projId: Number(localStorage.getItem("lv1.proj")) || null,
  recent: (localStorage.getItem("lv1.recent") || "").split(",").map(Number).filter(Boolean),
  ask: null
};
function saveUi() {
  localStorage.setItem("bu.screen", ui.screen);
  localStorage.setItem("lv1.proj", ui.projId || "");
  localStorage.setItem("lv1.recent", ui.recent.join(","));
}

// ------------------------------------------------------
// HILFEN
// ------------------------------------------------------
const $ = id => document.getElementById(id);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[c]);
const br = v => esc(v).replace(/\r?\n/g, "<br>");
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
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
const byId = (list, id) => list.find(r => r.id === id) || null;
const fmtMoney = v => num(v).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ---------- Datum: Grist speichert Date als Sekunden ab 1970, Mitternacht UTC ----------
const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const DAY = 86400;
const nowSec = () => Math.floor(Date.now() / 1000);
function localDay(ms = Date.now()) { const d = new Date(ms); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 1000; }
const today = () => localDay();
const dOf = s => new Date(s * 1000);
const two = n => String(n).padStart(2, "0");
function fmtDay(s, withWd = true) {
  if (!s) return "";
  const d = dOf(s);
  return (withWd ? WD[d.getUTCDay()] + " " : "") + `${two(d.getUTCDate())}.${two(d.getUTCMonth() + 1)}.`;
}
const fmtDayY = s => s ? fmtDay(s, false) + dOf(s).getUTCFullYear() : "";
const weekStart = s => s - ((dOf(s).getUTCDay() + 6) % 7) * DAY;
function isoWeek(s) {
  const d = dOf(s); const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 864e5 + 1) / 7);
}
const monthStart = s => { const d = dOf(s); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000; };
const addMonths = (s, n) => { const d = dOf(s); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1) / 1000; };
const clock = ms => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
function dateInput(s) { if (!s) return ""; const d = dOf(s); return `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}`; }
function fromDateInput(v) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 1000 : null; }

// ---------- Dauer: Stunden als Dezimalzahl, Anzeige h:mm ----------
function fmtH(h) {
  const m = Math.round(num(h) * 60);
  return `${Math.floor(m / 60)}:${two(m % 60)}`;
}
const fmtHd = h => num(h).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + " h";
// "1:30" · "1,5" · "1.5h" · "90m" · "45 min" → Stunden
function parseDauer(t) {
  const s = String(t || "").trim().toLowerCase().replace(/\s+/g, "");
  if (!s) return 0;
  let m = /^(\d+):(\d{1,2})h?$/.exec(s); if (m) return +m[1] + +m[2] / 60;
  m = /^(\d+(?:[.,]\d+)?)(m|min)$/.exec(s); if (m) return parseFloat(m[1].replace(",", ".")) / 60;
  m = /^(\d+(?:[.,]\d+)?)(h|std)?$/.exec(s); if (m) return parseFloat(m[1].replace(",", "."));
  return NaN;
}
// "8" · "8:30" · "830" → "08:30"
function normTime(t) {
  const s = String(t || "").trim(); if (!s) return "";
  let m = /^(\d{1,2})(?::|\.)?(\d{2})?$/.exec(s);
  if (!m) return null;
  const h = +m[1], mi = m[2] ? +m[2] : 0;
  return h < 24 && mi < 60 ? `${two(h)}:${two(mi)}` : null;
}
const minutes = t => { const m = /^(\d{2}):(\d{2})$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };
function spanH(von, bis) {
  const a = minutes(von), b = minutes(bis);
  if (a === null || b === null) return 0;
  return ((b - a + 1440) % 1440) / 60;
}

// ------------------------------------------------------
// ABFRAGEN
// ------------------------------------------------------
const proj = () => byId(db.projekte, ui.projId) || null;
const projSorted = () => [...db.projekte].sort((a, b) => String(b.Projektnummer || "").localeCompare(String(a.Projektnummer || ""), "de", { numeric: true }));
const projLabel = p => p ? (p.Projektname || p.Projektnummer || "Projekt") : "";
const logOf = pid => db.log.filter(r => refId(r.Projekt) === pid);
const lvsOf = pid => db.lvs.filter(l => refId(l.Projekt) === pid).sort((a, b) => String(a.LV_Nummer || "").localeCompare(String(b.LV_Nummer || ""), "de", { numeric: true }));
const lvLabel = l => l ? `LV ${l.LV_Nummer || "?"}` : "";
const isOpen = r => r.Art === "Aufgabe" && !isTrue(r.Erledigt);
const isRunning = r => num(r.Timer_Start) > 0;
const running = () => db.log.find(isRunning) || null;
const elapsedH = r => isRunning(r) ? Math.max(0, nowSec() - num(r.Timer_Start)) / 3600 : 0;
const hoursOf = r => (isOpen(r) ? 0 : num(r.Dauer));
const dayOf = r => num(r.Datum) || (num(r.Angelegt) ? localDay(num(r.Angelegt) * 1000) : 0);
function sumH(list, from = null, to = null) {
  return list.reduce((s, r) => { const d = dayOf(r); return (from === null || (d >= from && d < to)) ? s + hoursOf(r) : s; }, 0);
}
// Netto-Summe eines LV wie in der LV-App: nur normale Positionen
function lvNetto(lvId) {
  const tids = new Set(db.titel.filter(t => refId(t.Leistungsverzeichnis) === lvId).map(t => t.id));
  return db.pos.filter(p => tids.has(refId(p.Titel)) && (!p.Positionstyp || p.Positionstyp === "Normal"))
    .reduce((s, p) => s + (p.Gesamtpreis != null ? num(p.Gesamtpreis) : num(p.Menge) * num(p.Einheitspreis)), 0);
}

// ------------------------------------------------------
// GRIST: LADEN, SPEICHERN, EINRICHTEN
// ------------------------------------------------------
async function fetchAll() {
  const res = await Promise.all(SCHEMA.map(d => grist.docApi.fetchTable(d.table).catch(() => null)));
  schema = { missingTables: [], missingCols: [] };
  SCHEMA.forEach((d, i) => { has[d.table] = !!res[i]; db[d.key] = rows(res[i]); });
  SCHEMA.forEach((d, i) => {
    if (!d.own) return;
    const t = res[i];
    if (!t) { schema.missingTables.push(d.table); return; }
    for (const c of d.cols) if (!(c.id in t) && (!c.needs || has[c.needs])) schema.missingCols.push({ table: d.table, ...c });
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
async function apply(actions) {
  if (!actions.length) return null;
  status("Speichern …");
  try {
    const res = await grist.docApi.applyUserActions(actions);
    await fetchAll();
    status("Gespeichert", "ok");
    return res;
  } catch (e) {
    console.error(e); status("Fehler", "err");
    toast("Speichern fehlgeschlagen: " + (e.message || e), 6000);
    throw e;
  }
}
const newId = (res, i = 0) => refId(res?.retValues?.[i]);
const colInfo = c => ({ type: c.type, isFormula: false, label: c.label || c.id, ...(c.widgetOptions ? { widgetOptions: c.widgetOptions } : {}) });

async function setupSchema() {
  const actions = [], later = [];
  for (const d of SCHEMA) {
    if (!d.own || !schema.missingTables.includes(d.table)) continue;
    const cols = d.cols.filter(c => !c.needs || has[c.needs]);
    actions.push(["AddTable", d.table, cols.filter(c => !c.type.startsWith("Ref:")).map(c => ({ id: c.id, ...colInfo(c) }))]);
    cols.filter(c => c.type.startsWith("Ref:")).forEach(c => later.push({ table: d.table, ...c }));
  }
  const added = [...later, ...schema.missingCols];
  for (const c of added) actions.push(["AddColumn", c.table, c.id, colInfo(c)]);
  await apply(actions);
  await setRefDisplay(added.filter(c => c.show));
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
// DIALOG (ein gemeinsames Fenster)
// ------------------------------------------------------
function dialog(html, { onSubmit = null, onOpen = null, wide = false } = {}) {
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
  d.querySelectorAll('button[value="cancel"], button[value="del"]').forEach(b => b.formNoValidate = true);
  if (!d.open) d.showModal();
  onOpen?.(f);
  return f;
}
function confirmBox(text, okLabel = "OK") {
  return new Promise(res => {
    dialog(`<p class="dlg-text">${br(text)}</p><div class="dlg-btns"><button value="cancel" class="btn">Abbrechen</button><button value="ok" class="btn p">${esc(okLabel)}</button></div>`,
      { onSubmit: () => res(true) });
    $("dlg").addEventListener("close", () => res(false), { once: true });
  });
}
