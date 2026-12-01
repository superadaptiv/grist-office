// ======================================================
// BÜRO-APP · Seiten: Leistungsverzeichnisse, Projektdaten, Projektwahl, Druck, Einrichtung
// ======================================================
"use strict";

// ------------------------------------------------------
// LEISTUNGSVERZEICHNISSE (nur lesen, bearbeitet wird in der LV-App)
// ------------------------------------------------------
const STAND_BAR = { "Entwurf": ["c", "", ""], "Ausschreibung": ["d", "c", ""], "Beauftragt": ["d", "d", "d"] };
const STAND_TXT = { "Entwurf": "Schreiben", "Ausschreibung": "Ausschreiben", "Beauftragt": "Vergeben" };
SCREENS.lv = () => {
  if (!has[T.lvs]) return { title: "Leistungsverzeichnisse", head: "", foot: "",
    body: `<div class="none big">In diesem Grist-Dokument gibt es noch keine LVs.<br>Die LV-App als zweite Seite im selben Dokument einrichten, dann erscheinen ihre LVs hier.</div>` };
  const list = lvsOf(ui.projId), log = logOf(ui.projId);
  const total = list.reduce((s, l) => s + lvNetto(l.id), 0);
  return {
    title: "Leistungsverzeichnisse",
    head: "",
    body: `<div class="cap lvc"><b>Nr.</b><b>Bezeichnung</b><b>Stand</b><b class="num">Stunden</b><b class="num">Netto €</b></div>
      ${list.map(l => {
        const st = l.Bearbeitungsstand || "Entwurf", bar = STAND_BAR[st] || STAND_BAR.Entwurf;
        const h = log.filter(r => refId(r.LV) === l.id).reduce((s, r) => s + hoursOf(r), 0);
        const n = lvNetto(l.id), offen = log.filter(r => isOpen(r) && refId(r.LV) === l.id).length;
        return `<div class="r lvr" data-act="lvInfo"><span class="lv">${esc(lvLabel(l))}</span>
          <span class="n">${esc(l.LV_Bezeichnung || "Ohne Bezeichnung")}${l.Gewerk ? `<small>${esc(l.Gewerk)}</small>` : ""}</span>
          <div><div class="bar">${bar.map(c => `<i class="${c}"></i>`).join("")}</div><div class="st2">${STAND_TXT[st] || st}${offen ? ` · <span class="acc">${offen} offen</span>` : ""}</div></div>
          <span class="d">${h ? fmtH(h) : "–"}</span><span class="d">${n ? fmtMoney(n) : "–"}</span></div>`;
      }).join("") || `<div class="none">Dieses Projekt hat noch keine LVs.</div>`}
      <p class="note">LVs schreiben, ausschreiben und vergeben geht in der LV-App. Das gewählte Projekt ist dort dasselbe.</p>`,
    foot: `<div><div class="lab">Summe aller LVs</div><div class="v">${fmtMoney(total)} €</div></div><div><div class="lab">LVs</div><div class="v">${list.length}</div></div><span></span>`
  };
};
ACT.lvInfo = () => toast("Zum Bearbeiten die LV-App öffnen (eigene Seite in Grist).");

// ------------------------------------------------------
// PROJEKTDATEN
// ------------------------------------------------------
const PFIELDS = [["Projektnummer", "Projektnummer"], ["Projektname", "Projektname"], ["Bauherr", "Bauherr"], ["Strasse", "Straße"], ["PLZ", "PLZ"], ["Ort", "Ort"]];
SCREENS.projekt = () => {
  const p = proj();
  return {
    title: "Projektdaten", head: "",
    body: `<form id="pform" class="pform">${PFIELDS.map(([k, l]) => `<label class="pf ${({ Projektname: "s3", Bauherr: "s2", Strasse: "s2", Ort: "s3" })[k] || ""}"><span>${l}</span><input name="${k}" value="${esc(p?.[k])}"></label>`).join("")}</form>
      <p class="note">Dieselben Projektdaten wie in der LV-App. Änderungen werden beim Verlassen eines Feldes gespeichert.</p>`,
    foot: `<div><div class="lab">Einträge im Logbuch</div><div class="v">${logOf(ui.projId).length}</div></div><span></span><button data-act="delProject">Projekt löschen</button>`
  };
};
document.addEventListener("change", async e => {
  const f = e.target.closest?.("#pform"); if (!f || !ui.projId) return;
  await apply([["UpdateRecord", T.projekte, ui.projId, { [e.target.name]: e.target.value.trim() }]]);
  renderSide();
});
ACT.delProject = async () => {
  const p = proj(); if (!p) return;
  if (lvsOf(p.id).length || logOf(p.id).length) { toast("Löschen geht nur, wenn das Projekt keine LVs und keine Logbuch-Einträge hat."); return; }
  if (!(await confirmBox(`Projekt „${projLabel(p)}“ löschen?`, "Löschen"))) return;
  await apply([["RemoveRecord", T.projekte, p.id]]);
  ui.projId = projSorted()[0]?.id || null; ui.screen = "log"; saveUi(); renderAll();
};

// ------------------------------------------------------
// PROJEKT WECHSELN · NEUES PROJEKT
// ------------------------------------------------------
function pickProject(id) {
  ui.projId = id; ui.ask = null;
  ui.recent = [id, ...ui.recent.filter(x => x !== id)].slice(0, 5);
  saveUi(); closeMenu(); renderAll();
}
function closeMenu() { $("pmenu")?.remove(); }
ACT.projMenu = el => {
  if ($("pmenu")) { closeMenu(); return; }
  const m = document.createElement("div"); m.id = "pmenu"; m.className = "pmenu";
  const r = el.getBoundingClientRect();
  m.style.left = r.left + "px"; m.style.top = (r.bottom + 6) + "px";
  const draw = q => {
    const ql = q.trim().toLowerCase();
    const match = p => !ql || `${p.Projektnummer} ${p.Projektname} ${p.Bauherr}`.toLowerCase().includes(ql);
    const recent = ql ? [] : ui.recent.map(id => byId(db.projekte, id)).filter(Boolean);
    const rest = projSorted().filter(p => match(p) && !recent.includes(p));
    const item = p => `<button class="pm-it ${p.id === ui.projId ? "on" : ""}" data-act="pick" data-id="${p.id}"><span>${esc(projLabel(p))}</span><small>${esc(p.Projektnummer)}</small></button>`;
    m.querySelector(".pm-list").innerHTML = (recent.length ? `<div class="pm-hd">Zuletzt</div>${recent.map(item).join("")}` : "")
      + (rest.length ? `<div class="pm-hd">${ql ? "Treffer" : "Alle Projekte"}</div>${rest.map(item).join("")}` : "")
      + (!recent.length && !rest.length ? `<div class="pm-none">Kein Projekt gefunden.</div>` : "");
  };
  m.innerHTML = `<input placeholder="Projekt suchen …"><div class="pm-list"></div><button class="pm-new" data-act="newProject">+ Neues Projekt …</button>`;
  document.body.appendChild(m);
  const inp = m.querySelector("input");
  inp.addEventListener("input", () => draw(inp.value));
  inp.addEventListener("keydown", e => { if (e.key === "Enter") { const b = m.querySelector(".pm-it"); if (b) pickProject(Number(b.dataset.id)); } if (e.key === "Escape") closeMenu(); });
  draw(""); inp.focus();
};
ACT.pick = el => pickProject(Number(el.dataset.id));
document.addEventListener("mousedown", e => { if ($("pmenu") && !e.target.closest("#pmenu, [data-act=projMenu]")) closeMenu(); });

function nextProjectNo() {
  const yy = String(new Date().getFullYear()).slice(2);
  const n = db.projekte.map(p => String(p.Projektnummer || "")).filter(s => s.startsWith(yy) && /^\d{4}$/.test(s)).map(Number);
  return n.length ? String(Math.max(...n) + 1) : yy + "01";
}
ACT.newProject = () => {
  closeMenu();
  dialog(`<h2>Neues Projekt</h2>
    <div class="grid2"><label class="fld"><span>Projektnummer</span><input name="Projektnummer" value="${nextProjectNo()}"></label>
    <label class="fld"><span>Bauherr</span><input name="Bauherr"></label></div>
    <label class="fld"><span>Projektname</span><input name="Projektname" required placeholder="z. B. Anbau Musterstraße 1"></label>
    <div class="grid3"><label class="fld"><span>Straße</span><input name="Strasse"></label><label class="fld"><span>PLZ</span><input name="PLZ"></label><label class="fld"><span>Ort</span><input name="Ort"></label></div>
    <div class="dlg-btns"><button value="cancel" class="btn">Abbrechen</button><button value="ok" class="btn p">Anlegen</button></div>`,
  { onSubmit: async fd => {
      const rec = Object.fromEntries(PFIELDS.map(([k]) => [k, String(fd.get(k) || "").trim()]));
      const res = await apply([["AddRecord", T.projekte, null, rec]]);
      ui.screen = "log"; pickProject(newId(res));
    }, onOpen: f => f.Projektname.focus() });
};

// ------------------------------------------------------
// DRUCKEN: Stundenliste und Bautagebuch (Druck über ein unsichtbares Fenster)
// ------------------------------------------------------
function ranges() {
  const t = today(), w = weekStart(t), m = monthStart(t);
  return [["woche", "Diese Woche", w, w + 7 * DAY], ["vorwoche", "Letzte Woche", w - 7 * DAY, w], ["monat", "Dieser Monat", m, addMonths(m, 1)],
    ["vormonat", "Letzter Monat", addMonths(m, -1), m], ["alles", "Alles", 0, 9e12]];
}
ACT.print = el => {
  const kind = el.dataset.kind;
  dialog(`<h2>${kind === "stunden" ? "Stundenliste" : "Bautagebuch"} drucken</h2>
    <div class="opts">${ranges().map(([k, l, a, b], i) => `<label><input type="radio" name="r" value="${k}" ${i === (kind === "stunden" ? 3 : 0) ? "checked" : ""}><span>${l}</span><small>${a ? fmtDayY(a) + " – " + fmtDayY(b - DAY) : "alle Einträge"}</small></label>`).join("")}
    <label><input type="radio" name="r" value="frei"><span>Zeitraum</span><small><input type="date" name="von"> – <input type="date" name="bis"></small></label></div>
    <div class="dlg-btns"><button value="cancel" class="btn">Abbrechen</button><button value="ok" class="btn p">Drucken</button></div>`,
  { onSubmit: fd => {
      let a, b, k = fd.get("r");
      if (k === "frei") { a = fromDateInput(fd.get("von")); b = fromDateInput(fd.get("bis")); if (!a || !b) { toast("Bitte Von und Bis wählen."); return false; } b += DAY; }
      else [, , a, b] = ranges().find(r => r[0] === k);
      printDoc(kind, a, b);
    } });
};
function printDoc(kind, a, b) {
  const p = proj(), all = logOf(ui.projId).filter(r => !isOpen(r)).filter(r => { const d = dayOf(r); return d >= a && d < b; });
  const list = (kind === "stunden" ? all.filter(r => num(r.Dauer) > 0) : all)
    .sort((x, y) => dayOf(x) - dayOf(y) || (minutes(x.Von) ?? 0) - (minutes(y.Von) ?? 0) || num(x.Angelegt) - num(y.Angelegt));
  const from = list.length ? dayOf(list[0]) : a, to = list.length ? dayOf(list[list.length - 1]) : b - DAY;
  const total = list.reduce((s, r) => s + num(r.Dauer), 0);
  let body = "", day = null, dayH = 0;
  const flush = () => { if (day !== null && kind === "stunden") body += `<tr class="ds"><td colspan="4">Summe ${fmtDay(day)}</td><td class="n">${fmtH(dayH)}</td></tr>`; };
  for (const r of list) {
    const d = dayOf(r);
    if (d !== day) { flush(); day = d; dayH = 0; if (kind === "tagebuch") body += `<tr class="dh"><td colspan="5">${fmtDay(d)}${dOf(d).getUTCFullYear()}</td></tr>`; }
    dayH += num(r.Dauer);
    const lv = byId(db.lvs, refId(r.LV));
    body += `<tr><td>${kind === "stunden" ? fmtDay(d) : esc(r.Art === "Aufgabe" ? "Aufgabe" : r.Art)}</td><td>${r.Von ? esc(r.Von + "–" + (r.Bis || "")) : ""}</td>
      <td>${esc(r.Titel)}${r.Notiz && kind === "tagebuch" ? `<div class="nt">${br(r.Notiz)}</div>` : ""}</td><td>${esc(lvLabel(lv))}</td><td class="n">${num(r.Dauer) ? fmtH(r.Dauer) : ""}</td></tr>`;
  }
  flush();
  const title = kind === "stunden" ? "Stundenliste" : "Bautagebuch";
  const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${title} ${esc(p?.Projektnummer || "")}</title><style>
    @page{size:A4;margin:16mm 14mm 16mm 18mm}
    body{font:10pt/1.4 Inter,"Helvetica Neue",Arial,sans-serif;color:#111;margin:0}
    .top{border-top:4pt solid #111;padding-top:8pt;display:flex;justify-content:space-between;align-items:flex-end}
    h1{font-weight:300;font-size:22pt;margin:0;letter-spacing:-.02em}
    .meta{font-size:9pt;color:#555;text-align:right}
    .pr{display:grid;grid-template-columns:auto 1fr auto;gap:0 14pt;border-bottom:1pt solid #111;padding:8pt 0;margin-bottom:6pt;font-size:10pt}
    .pr b{font-weight:500}
    table{width:100%;border-collapse:collapse}
    th{text-align:left;font-weight:500;font-size:8pt;letter-spacing:.06em;text-transform:uppercase;border-bottom:1pt solid #111;padding:5pt 4pt}
    td{padding:5pt 4pt;border-bottom:.5pt solid #ccc;vertical-align:top}
    .n{text-align:right;font-family:"JetBrains Mono",Consolas,monospace;white-space:nowrap}
    tr.ds td{border-bottom:1pt solid #111;font-weight:500}
    tr.dh td{padding-top:12pt;border-bottom:1pt solid #111;font-weight:500}
    .nt{color:#555;font-size:9pt;margin-top:2pt}
    .sum{display:flex;justify-content:space-between;border-top:2pt solid #111;margin-top:10pt;padding-top:6pt;font-size:12pt}
    .sign{margin-top:40pt;display:grid;grid-template-columns:1fr 1fr;gap:30pt;font-size:8.5pt;color:#555}.sign div{border-top:.5pt solid #111;padding-top:3pt}
  </style></head><body>
    <div class="top"><h1>${title}</h1><div class="meta">${fmtDayY(from)} – ${fmtDayY(to)}<br>gedruckt ${fmtDayY(today())}</div></div>
    <div class="pr"><b>${esc(p?.Projektnummer || "")}</b><span>${esc(projLabel(p))}${p?.Bauherr ? " · " + esc(p.Bauherr) : ""}</span><span>${esc([p?.Strasse, [p?.PLZ, p?.Ort].filter(Boolean).join(" ")].filter(Boolean).join(", "))}</span></div>
    <table><thead><tr><th>${kind === "stunden" ? "Datum" : "Art"}</th><th>Zeit</th><th>Tätigkeit</th><th>LV</th><th class="n">Std.</th></tr></thead><tbody>${body || `<tr><td colspan="5">Keine Einträge in diesem Zeitraum.</td></tr>`}</tbody></table>
    <div class="sum"><span>Summe</span><b class="n">${fmtH(total)} h</b></div>
    ${kind === "stunden" ? `<div class="sign"><div>Datum, Unterschrift</div><div>Datum, Unterschrift Bauherr</div></div>` : ""}
  </body></html>`;
  const fr = document.createElement("iframe");
  fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(fr);
  fr.contentDocument.open(); fr.contentDocument.write(html); fr.contentDocument.close();
  setTimeout(() => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { console.error(e); } setTimeout(() => fr.remove(), 60000); }, 300);
}

// ------------------------------------------------------
// EINRICHTUNG
// ------------------------------------------------------
function setupScreen() {
  const missing = [...schema.missingTables, ...new Set(schema.missingCols.map(c => c.table + "." + c.id))];
  return `<div class="setup"><div class="pnr">Büro</div>
    <h1>${schema.missingTables.length ? "Willkommen" : "Datenmodell ergänzen"}</h1>
    <p>Die Büro-App braucht ${schema.missingTables.length ? "diese Tabellen" : "diese Spalten"} im Grist-Dokument:</p>
    <ul>${missing.map(m => `<li>${esc(m)}</li>`).join("")}</ul>
    <p class="muted">${has[T.projekte] ? "Die Projekte der LV-App werden mitbenutzt." : "Liegt die LV-App im selben Dokument, nutzen beide dieselbe Tabelle „Projekte“."} Vorhandene Daten bleiben, wie sie sind.</p>
    <button class="btn p big" data-act="setup">${schema.missingTables.length ? "Tabellen anlegen" : "Spalten ergänzen"}</button></div>`;
}
ACT.setup = async () => { await setupSchema(); renderAll(); };
