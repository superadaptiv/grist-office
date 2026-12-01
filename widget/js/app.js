// ======================================================
// BÜRO-APP · Rahmen: Seitenleiste, Wechsel der Register, Ereignisse, Start
// ======================================================
"use strict";

const REG = [["log", "01", "Logbuch"], ["lv", "02", "Leistungsverzeichnisse"], ["projekt", "03", "Projektdaten"]];

function renderSide() {
  const p = proj(), run = running();
  const open = p ? logOf(p.id).filter(isOpen).length : 0;
  const cnt = { log: open ? `${open} offen` : "", lv: has[T.lvs] && p ? String(lvsOf(p.id).length) : "", projekt: "" };
  const rp = run ? byId(db.projekte, refId(run.Projekt)) : null;
  $("side").innerHTML = `<div class="blk"><div class="sw"><b>Büro</b><button data-act="projMenu">Projekt wechseln ↓</button></div>
    ${p ? `<div class="pnr">${esc(p.Projektnummer || "–")}</div><div class="pnm">${esc(projLabel(p))}</div>
    <div class="pmeta">${esc(p.Bauherr || "")}${p.Bauherr ? "<br>" : ""}${esc([p.Strasse, [p.PLZ, p.Ort].filter(Boolean).join(" ")].filter(Boolean).join(", "))}</div>`
      : `<div class="pnr">–</div><div class="pnm">Kein Projekt</div>`}</div>
    <nav class="nav">${REG.map(([k, n, l]) => `<a class="${ui.screen === k ? "on" : ""}" data-act="go" data-s="${k}"><i>${n}</i>${l}<small>${cnt[k]}</small></a>`).join("")}</nav>
    <div class="grow"><span id="status" class="status"></span></div>
    <div class="tm">${run ? `<div class="lab">Zeit läuft${rp && rp.id !== ui.projId ? " · " + esc(rp.Projektnummer || projLabel(rp)) : ""}</div>
      <div class="t"><b data-tick="${num(run.Timer_Start)}" data-base="${num(run.Dauer)}" data-sec="1">${fmtSec(num(run.Dauer) + elapsedH(run))}</b><button class="st" data-act="stopRunning" title="Stopp"><span></span></button></div><small>${esc(run.Titel)}</small>`
      : `<div class="lab">Keine Zeit läuft</div><small class="muted">▶ bei einer Aufgabe startet die Zeitmessung.</small>`}</div>`;
}
const fmtSec = h => { const s = Math.round(h * 3600); return `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };

function renderAll() {
  document.body.dataset.screen = ui.screen;
  closeMenu();
  if (schema.missingTables.length || schema.missingCols.length) { $("app").innerHTML = setupScreen(); $("app").className = "app solo"; return; }
  $("app").className = "app";
  $("app").innerHTML = `<aside class="side" id="side"></aside><main class="main"><div class="hd"><h1 id="title"></h1><div id="head" class="hdr"></div></div><div class="body" id="body"></div><footer class="foot" id="foot"></footer></main>`;
  if (!proj() && db.projekte.length) { ui.projId = projSorted()[0].id; saveUi(); }
  renderSide();
  if (!proj()) {
    $("title").textContent = "Projekte";
    $("body").innerHTML = `<div class="none big">Noch kein Projekt angelegt.<br><button class="btn p big" data-act="newProject">+ Neues Projekt</button></div>`;
    $("foot").innerHTML = ""; return;
  }
  const v = (SCREENS[ui.screen] || SCREENS.log)();
  $("title").textContent = v.title;
  $("head").innerHTML = v.head || "";
  $("body").innerHTML = v.body;
  $("foot").innerHTML = v.foot || "";
  $("foot").hidden = !v.foot;
}
ACT.go = el => { ui.screen = el.dataset.s; ui.ask = null; saveUi(); renderAll(); };

// Laufende Zeit jede Sekunde nachführen, ohne neu zu zeichnen
setInterval(() => {
  document.querySelectorAll("[data-tick]").forEach(el => {
    const h = num(el.dataset.base) + Math.max(0, nowSec() - num(el.dataset.tick)) / 3600;
    el.textContent = el.dataset.sec ? fmtSec(h) : fmtH(h);
  });
}, 1000);

// ---------- Ereignisse ----------
document.addEventListener("click", async e => {
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act]; if (!fn) return;
  e.preventDefault();
  try { await fn(el, e); } catch (err) { console.error(err); toast("Fehler: " + (err.message || err), 6000); }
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
  return $("dlg").open || ui.ask || $("pmenu") || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && (a.value || a.closest("#pform")));
}

async function init() {
  grist.ready({ requiredAccess: "full", allowSelectBy: false });
  grist.onRecords(() => scheduleRefresh());
  grist.on("message", m => { if (m && (m.dataChange || m.tableId)) scheduleRefresh(); });
  // Projektwahl aus der LV-App übernehmen, wenn dort gewechselt wird
  window.addEventListener("storage", e => { if (e.key === "lv1.proj" && Number(e.newValue) && Number(e.newValue) !== ui.projId) { ui.projId = Number(e.newValue); renderAll(); } });
  try { await fetchAll(); }
  catch (e) { console.error(e); $("app").innerHTML = `<div class="setup"><h1>Keine Verbindung zu Grist</h1><p>Bitte beim Widget die Zugriffsebene „Vollständiger Dokumentzugriff“ einstellen.</p></div>`; return; }
  renderAll();
}
init();
