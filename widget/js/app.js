// ======================================================
// LV-APP · Rahmen: Seitenleiste, Kopfzeile im LV, drei Schritte, Fußleiste, Ereignisse, Start
// ======================================================
"use strict";


function currentScreen() {
  if (schema.missingTables.length === SCHEMA.length) return "setup";
  if (schema.missingTables.length || schema.missingCols.length) return "repair";
  if (ui.screen === "lv" && lv()) return ["", "schreiben", "ausschreiben", "vergeben", "abrechnen"][ui.step] || "schreiben";
  if (!project()) return "noproject";
  return ["log", "start"].includes(ui.screen) ? ui.screen : "log";
}

function renderAll() {
  const s = currentScreen();
  const inLv = ["schreiben", "ausschreiben", "vergeben", "abrechnen"].includes(s), setup = s === "setup" || s === "repair";
  document.body.dataset.screen = s;
  document.body.dataset.mode = setup ? "setup" : inLv ? "lv" : "page";
  $("top").hidden = !inLv;
  $("steps").hidden = !inLv;
  $("rail").hidden = setup;
  if (!setup) renderRail(inLv); else { $("pcol")?.remove(); document.body.classList.remove("pcol-open"); }
  if (inLv) {
    const st = stand(lv()), done = { 1: st !== "Entwurf", 2: st !== "Entwurf" && lvBids().some(b => b.Status !== "angefragt"), 3: st === "Beauftragt",
      4: lvRechs().some(r => rechArt(r) === "Schluss" && rechStatus(r) === "freigegeben") };
    $("steps").querySelectorAll("button").forEach(b => {
      const n = Number(b.dataset.step);
      b.disabled = n === 4 && st !== "Beauftragt" && ui.step !== 4;
      b.title = b.disabled ? "Abrechnen geht nach dem Zuschlag." : "";
      b.className = (n === ui.step ? "on " : "") + (done[n] && n !== ui.step ? "done" : "");
      b.querySelector("b").textContent = done[n] && n !== ui.step ? "✓" : n;
    });
    $("crumb").innerHTML = `<button class="back" data-act="home" title="Zurück zur Liste der LVs">← LVs</button>${crumbLv()}`;
  }
  let r = SCREENS[s]();
  if (r.title !== undefined) r = pageHtml(r);
  $("main").className = "main " + s + (inLv || setup ? "" : " pg");
  $("main").innerHTML = r.main;
  $("foot").className = "foot" + (setup ? "" : " cells");
  $("foot").hidden = !r.foot;
  $("foot").innerHTML = r.foot || "";
  r.after?.();
}

function crumbLv() {
  const l = lv();
  const same = db.lvs.filter(x => refId(x.Projekt) === refId(l.Projekt)).sort((a, b) => String(a.LV_Nummer).localeCompare(String(b.LV_Nummer), "de", { numeric: true }));
  return `<i>›</i><select id="lvSwitch" title="Anderes LV öffnen">${same.map(x => `<option value="${x.id}" ${x.id === l.id ? "selected" : ""}>${esc(lvLabel(x))}</option>`).join("")}</select>`;
}

// Öffnet ein LV im passenden Schritt
function openLv(id, step = null) {
  ui.lvId = id; ui.screen = "lv"; ui.posId = null;
  const l = lv();
  rememberProject(refId(l?.Projekt));
  ui.step = step || (stand(l) === "Entwurf" ? 1 : 3);
  if (step == null && stand(l) === "Ausschreibung" && !lvBids().length) ui.step = 2;
  if (step == null && stand(l) === "Beauftragt" && lvRechs(id).length) ui.step = 4;
  saveUi(); renderAll();
  $("main").scrollTop = 0;
}

ACT.home = async () => { await flushAll(); ui.screen = "start"; saveUi(); renderAll(); $("main").scrollTop = 0; };
ACT.step = async el => { await flushAll(); ui.step = Number(el.dataset.step); saveUi(); renderAll(); };

// ---------- Einrichtung ----------
SCREENS.setup = () => ({ main: `<div class="center-card card">
  <div class="kick">Logbuch · AVA · Projektdaten</div>
  <h1>Willkommen</h1>
  <p>Diese Grist-Datei ist noch leer. Ein Klick legt alle Tabellen an, die die App braucht:</p>
  <p class="muted small">${SCHEMA.map(d => esc(d.table)).join(" · ")}</p>
  <label class="chk"><input type="checkbox" id="withDemo" checked> Mit einem kleinen Beispielprojekt zum Ausprobieren</label>
  <div class="row-btns"><button class="btn p big" data-act="setup">Tabellen anlegen</button></div>
  <p class="muted small">Alles lässt sich in Grist mit Strg/Cmd + Z rückgängig machen. Version ${VERSION}</p></div>` });
SCREENS.repair = () => ({ main: `<div class="center-card card">
  <h2>Datenmodell ergänzen</h2><p>In dieser Grist-Datei fehlen Teile, die die App braucht:</p>
  <ul class="small">${schema.missingTables.map(t => `<li>Tabelle ${esc(t)}</li>`).join("")}${schema.missingCols.map(c => `<li>Spalte ${esc(c.table)}.${esc(c.id)}</li>`).join("")}</ul>
  <div class="row-btns"><button class="btn p big" data-act="setup">Jetzt anlegen</button></div></div>` });
ACT.setup = async () => {
  const demo = $("withDemo")?.checked;
  await setupSchema();
  if (demo) await createDemo();
  toast(demo ? "Fertig. Ein Beispielprojekt ist angelegt." : "Fertig. Jetzt das erste Projekt anlegen.");
  ui.screen = "log"; saveUi();
  renderAll();
  if (!demo && !db.projekte.length) ACT.newProject();
};

// Kleines Beispiel: Projekt, LV mit zwei Titeln, Variablen, drei Firmen
async function createDemo() {
  const r1 = await apply([["AddRecord", T.projekte, null, { Projektnummer: "2601", Kuerzel: "BAN", Projektname: "Beispiel Anbau", Bauherr: "Familie Muster", Strasse: "Musterweg 1", PLZ: "12345", Ort: "Musterstadt" }]], { refresh: false });
  const pid = newId(r1);
  rememberProject(pid); saveUi();
  const r2 = await apply([
    ["AddRecord", T.lvs, null, { LV_Nummer: "01", LV_Bezeichnung: "Rohbauarbeiten", Projekt: pid, Gewerk: "Rohbau", Bearbeitungsstand: "Entwurf",
      Vorbemerkung: "Alle Leistungen sind nach VOB/C auszuführen. Die Baustelle ist über den Musterweg anfahrbar.", Vergabeverfahren: "Beschränkte Ausschreibung" }],
    ["BulkAddRecord", T.vars, [null, null], { Projekt: [pid, pid], Name: ["Grundfläche", "Wandlänge"], Formel: ["8,25 × 7,90", "2 × (8,25 + 7,90)"], Einheit: ["m²", "m"], Sortierung: [1, 2] }],
    ["BulkAddRecord", T.firmen, [null, null, null], { Name: ["Muster Bau GmbH", "Bau Beispiel KG", "Hoch & Tief GmbH"], Gewerke: ["Rohbau", "Rohbau, Erdarbeiten", "Rohbau"], E_Mail: ["info@muster-bau.example", "angebot@bau-beispiel.example", "kontakt@hochtief.example"] }]
  ], { refresh: false });
  const lid = newId(r2);
  const r3 = await apply([["BulkAddRecord", T.titel, [null, null], { Titelnummer: ["01", "02"], Titelbezeichnung: ["Erdarbeiten", "Betonarbeiten"], Leistungsverzeichnis: [lid, lid], Sortierung: [1, 2] }]], { refresh: false });
  const [t1, t2] = r3.retValues[0];
  const P = (t, oz, s, kt, lt, m, f, me, ep, typ = "Normal") => ({ Titel: t, Positionsnummer: oz, Sortierung: s, Kurztext: kt, Langtext: lt, Menge: m, Mengenformel: f, Einheit: me, Einheitspreis: ep, Positionstyp: typ });
  const list = [
    P(t1, "01.0010", 1, "Oberboden abtragen", "Oberboden abtragen, seitlich lagern, Dicke ca. 30 cm.", 19.553, "=Grundfläche × 0,3", "m3", 18),
    P(t1, "01.0020", 2, "Baugrube ausheben", "Baugrube ausheben, Boden laden und abfahren, Bodenklasse 3–5.", 52.136, "=Grundfläche × 0,8", "m3", 48),
    P(t2, "02.0010", 1, "Sauberkeitsschicht", "Falls erforderlich: Sauberkeitsschicht C12/15, Dicke bis 5 cm.", 1, "", "psch", 650, "Eventualposition"),
    P(t2, "02.0020", 2, "Streifenfundament", "Streifenfundament C25/30, b/h 60/80, gemäß Statik.", 32.3, "=Wandlänge", "m", 145),
    P(t2, "02.0030", 3, "Bodenplatte", "Bodenplatte C25/30, Dicke 20 cm, inkl. Randschalung.", 65.175, "=Grundfläche", "m2", 120)
  ];
  const cols = Object.keys(list[0]);
  await apply([["BulkAddRecord", T.pos, list.map(() => null), Object.fromEntries(cols.map(c => [c, list.map(x => x[c])]))]], { refresh: false });
  // Logbuch: zwei offene Aufgaben, eine erledigte mit Zeit, eine Notiz
  const t0 = todayS(), now = nowSec();
  const L = [
    { Art: "Aufgabe", Titel: "Mengen Bodenplatte mit Statik abgleichen", LV: lid, Faellig: t0 + DAY, Erledigt: false },
    { Art: "Aufgabe", Titel: "Firmen für Rohbau anfragen", LV: lid, Faellig: t0 + 7 * DAY, Erledigt: false },
    { Art: "Aufgabe", Titel: "Bestand aufmessen", Erledigt: true, Datum: t0 - DAY, Von: "09:00", Bis: "11:30", Dauer: 2.5 },
    { Art: "Notiz", Titel: "Zufahrt nur über den Musterweg", Notiz: "Bauherr wünscht keine Baufahrzeuge in der Gartenstraße.", Erledigt: true, Datum: t0 }
  ].map(x => ({ Projekt: pid, Angelegt: now, ...x }));
  const keys = [...new Set(L.flatMap(Object.keys))];
  await apply([["BulkAddRecord", T.log, L.map(() => null), Object.fromEntries(keys.map(k => [k, L.map(x => x[k] ?? null)]))]]);
}

// ---------- Ereignisse ----------
document.addEventListener("click", async e => {
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act];
  if (!fn) return;
  e.preventDefault();
  try { await fn(el, e); } catch (err) { console.error(err); toast("Fehler: " + (err.message || err), 6000); }
});
document.addEventListener("change", async e => {
  if (e.target.id === "lvSwitch") { await flushAll(); openLv(Number(e.target.value), ui.step); }
});

// Grist meldet Änderungen → neu laden, aber nie während der Eingabe
let refreshTimer = null, loading = false;
function scheduleRefresh() { clearTimeout(refreshTimer); refreshTimer = setTimeout(refresh, 500); }
async function refresh() {
  if (loading) return;
  if (isTyping()) { scheduleRefresh(); return; }
  loading = true;
  try { await fetchAll(); if (!isTyping()) renderAll(); } catch (e) { console.error(e); }
  finally { loading = false; }
}
function isTyping() {
  const a = document.activeElement;
  if (a?.id === "qi" && !a.value) return pendingSaves() || $("dlg").open;   // leeres Logbuch-Eingabefeld hält nichts auf
  if ($("tmenu")) return true;   // Projektwahl für einen neuen Eintrag ist offen
  return pendingSaves() || $("dlg").open || ui.ask || (a && a.closest?.("#main, #pcol") && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
}

async function init() {
  grist.ready({ requiredAccess: "full", allowSelectBy: false });
  grist.onOptions(opts => { settings = { ...DEFAULT_SETTINGS, ...(opts || {}) }; if (!isTyping() && document.body.dataset.screen) renderAll(); });
  grist.onRecords(() => scheduleRefresh());
  grist.on("message", m => { if (m && (m.dataChange || m.tableId)) scheduleRefresh(); });
  status("Laden …");
  try { await fetchAll(); status(""); }
  catch (e) { console.error(e); $("main").innerHTML = `<div class="center-card card"><h2>Keine Verbindung zu Grist</h2><p>Bitte beim Widget die Zugriffsebene „Vollständiger Dokumentzugriff“ einstellen.</p></div>`; return; }
  renderAll();
}
init();
