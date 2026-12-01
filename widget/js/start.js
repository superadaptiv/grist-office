// ======================================================
// LV-APP · LVs: Fortschritt, Projektwahl, neues LV, Projekt anlegen, LV-Menü
// (die Liste selbst zeichnet buero.js als Register 02)
// ======================================================
"use strict";


// Fortschritt eines LV über die drei Schritte
function lvProgress(l) {
  const st = stand(l), bids = lvBids(l.id), got = bids.filter(b => b.Status !== "angefragt");
  if (st === "Beauftragt") {
    const w = bids.find(b => b.Status === "Zuschlag");
    return { bars: ["d", "d", "d"], text: w ? `vergeben an ${firmName(w)}` : "vergeben" };
  }
  if (st === "Ausschreibung") {
    if (got.length) return { bars: ["d", "d", "c"], text: `Vergeben · ${got.length} von ${bids.length} Angeboten da` };
    return { bars: ["d", "c", ""], text: bids.length ? `Ausschreiben · an ${bids.length} Firmen${l.Angebotsfrist ? " · Frist " + l.Angebotsfrist : ""}` : "Ausschreiben" };
  }
  const ps = lvPositions(l.id), noQty = ps.filter(p => !num(p.Menge)).length;
  return { bars: ["c", "", ""], text: `Schreiben · ${ps.length} Positionen${noQty ? ` · ${noQty} ohne Menge` : ""}` };
}

// ---------- Projektwähler (in der Seitenleiste) ----------
function closeProjMenu() { $("pmenu")?.remove(); }
ACT.projMenu = (el, e) => {
  e?.stopPropagation();
  if ($("pmenu")) return closeProjMenu();
  const m = document.createElement("div");
  m.id = "pmenu"; m.className = "pmenu";
  const r = el.getBoundingClientRect();
  m.style.left = r.left + "px"; m.style.top = (r.bottom + 6) + "px";
  m.innerHTML = `<input type="search" id="pmSearch" placeholder="Projekt suchen …" autocomplete="off"><div id="pmList"></div>
    <button class="pm-new" data-act="newProject">+ Neues Projekt …</button>`;
  document.body.appendChild(m);
  const cur = project()?.id;
  const item = p => `<button class="pm-it ${p.id === cur ? "on" : ""}" data-act="pickProject" data-id="${p.id}"><span>${esc(projLabel(p))}</span><small>${esc(p.Projektnummer || "")}</small></button>`;
  const draw = () => {
    const q = $("pmSearch").value.trim().toLowerCase();
    const all = projSorted();
    let h;
    if (q) {
      const hit = all.filter(p => [p.Projektname, p.Projektnummer, p.Bauherr, p.Ort].join(" ").toLowerCase().includes(q));
      h = hit.length ? hit.map(item).join("") : `<div class="pm-none">Kein Projekt gefunden.</div>`;
    } else {
      const rec = ui.recent.map(id => byId(db.projekte, id)).filter(Boolean).slice(0, 3);
      const rest = all.filter(p => !rec.includes(p));
      h = (rec.length ? `<div class="pm-hd">Zuletzt</div>${rec.map(item).join("")}` : "") +
          (rest.length ? `<div class="pm-hd">${rec.length ? "Alle Projekte" : "Projekte"}</div>${rest.map(item).join("")}` : "");
    }
    $("pmList").innerHTML = h;
  };
  draw();
  $("pmSearch").addEventListener("input", draw);
  $("pmSearch").addEventListener("keydown", ev => {
    if (ev.key === "Enter") { ev.preventDefault(); $("pmList").querySelector(".pm-it")?.click(); }
    if (ev.key === "Escape") closeProjMenu();
  });
  $("pmSearch").focus();
};
document.addEventListener("mousedown", e => { if ($("pmenu") && !e.target.closest("#pmenu, [data-act=projMenu]")) closeProjMenu(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeProjMenu(); });

ACT.pickProject = async el => {
  closeProjMenu();
  await flushAll();
  rememberProject(Number(el.dataset.id));
  if (ui.screen === "lv") ui.screen = "start";
  ui.posId = null; ui.ask = null;
  saveUi(); renderAll();
};

ACT.openLv = el => openLv(Number(el.dataset.id));

// ---------- Neues LV ----------
function nextLvNr(pid) {
  const nrs = db.lvs.filter(l => refId(l.Projekt) === pid).map(l => parseInt(l.LV_Nummer, 10)).filter(Number.isFinite);
  return pad((nrs.length ? Math.max(...nrs) : 0) + 1, 2);
}
const gewerkList = () => [...new Set([...db.lvs.map(l => l.Gewerk), ...db.firmen.flatMap(f => String(f.Gewerke || "").split(/[,;]/))].map(s => String(s || "").trim()).filter(Boolean))].sort();

ACT.newLv = el => {
  const pre = Number(el?.dataset?.project) || project()?.id || "";
  const others = db.lvs.map(l => `<option value="${l.id}">${esc(projLabel(projectOf(l)))} · ${esc(lvLabel(l))}</option>`).join("");
  dialog(`<h2>Neues LV</h2>
    <label class="fld"><span>Projekt</span><select name="pid" id="nlPid">${db.projekte.map(p => `<option value="${p.id}" ${p.id === pre ? "selected" : ""}>${esc(p.Projektnummer ? p.Projektnummer + " · " : "")}${esc(projLabel(p))}</option>`).join("")}<option value="new" ${db.projekte.length ? "" : "selected"}>+ Neues Projekt …</option></select></label>
    <div id="nlProj" class="grid2"><label class="fld"><span>Projektnummer</span><input name="pnr"></label><label class="fld"><span>Projektname</span><input name="pname"></label>
      <label class="fld"><span>Bauherr</span><input name="bauherr"></label><label class="fld"><span>Ort</span><input name="ort"></label></div>
    <div class="grid3"><label class="fld"><span>LV-Nr.</span><input name="nr" id="nlNr"></label><label class="fld"><span>Bezeichnung</span><input name="name" required placeholder="z. B. Rohbauarbeiten"></label>
      <label class="fld"><span>Gewerk</span><input name="gewerk" list="gwList"><datalist id="gwList">${gewerkList().map(g => `<option value="${esc(g)}">`).join("")}</datalist></label></div>
    <div class="opts">
      <label><input type="radio" name="inhalt" value="leer" checked><div>Leer beginnen<small>Ein erster Titel ist schon da.</small></div></label>
      ${db.lvs.length ? `<label><input type="radio" name="inhalt" value="kopie"><div>Aus einem anderen LV kopieren<small><select name="src" style="margin-top:6px;width:100%">${others}</select></small></div></label>` : ""}
      <label><input type="radio" name="inhalt" value="din276"><div>Kostenschätzung nach DIN 276<small>Kostengruppen 100 bis 800 als Gliederung</small></div></label>
    </div>
    <div class="dlg-btns"><button value="cancel" class="btn">Abbrechen</button><button value="ok" class="btn p">LV anlegen</button></div>`, {
    onOpen: f => {
      const sync = () => { const nw = f.pid.value === "new"; $("nlProj").hidden = !nw; f.nr.value = nw ? "01" : nextLvNr(Number(f.pid.value)); };
      f.pid.addEventListener("change", sync); sync();
      f.name.focus();
    },
    onSubmit: async (fd) => {
      let pid = fd.get("pid");
      if (pid === "new") {
        const r = await apply([["AddRecord", T.projekte, null, { Projektnummer: fd.get("pnr"), Projektname: fd.get("pname") || "Neues Projekt", Bauherr: fd.get("bauherr"), Ort: fd.get("ort") }]], { refresh: false });
        pid = newId(r);
      }
      pid = Number(pid);
      const r = await apply([["AddRecord", T.lvs, null, { Projekt: pid, LV_Nummer: fd.get("nr"), LV_Bezeichnung: fd.get("name"), Gewerk: fd.get("gewerk"), Bearbeitungsstand: "Entwurf" }]]);
      const lid = newId(r), how = fd.get("inhalt");
      if (how === "kopie") await copyLvContent(Number(fd.get("src")), lid);
      else if (how === "din276") await insertDin276(lid);
      else await apply([["AddRecord", T.titel, null, { Leistungsverzeichnis: lid, Titelnummer: "01", Titelbezeichnung: "", Sortierung: 1 }]]);
      openLv(lid, 1);
      setTimeout(() => document.querySelector(".th input")?.focus(), 50);
    }
  });
};

// Titel und Positionen eines LV in ein anderes kopieren (Mengen und Preise bleiben als Kostenansatz)
async function copyLvContent(srcId, dstId) {
  const src = byId(db.lvs, srcId);
  if (src) await apply([["UpdateRecord", T.lvs, dstId, { Vorbemerkung: src.Vorbemerkung || "", Nachbemerkung: src.Nachbemerkung || "" }]], { refresh: false });
  const map = new Map();
  for (const t of walk(null, srcId)) {
    const r = await apply([["AddRecord", T.titel, null, { Leistungsverzeichnis: dstId, Titelnummer: t.Titelnummer, Titelbezeichnung: t.Titelbezeichnung, Sortierung: t.Sortierung, Uebergeordnet: map.get(parentOf(t)) || 0, Vorbemerkung: t.Vorbemerkung || "", Nachbemerkung: t.Nachbemerkung || "" }]], { refresh: false });
    map.set(t.id, newId(r));
  }
  const list = walk(null, srcId).flatMap(t => positionsOf(t.id).map(p => ({ Titel: map.get(t.id), Positionsnummer: p.Positionsnummer, Sortierung: p.Sortierung, Kurztext: p.Kurztext || "", Langtext: p.Langtext || "", Menge: num(p.Menge), Mengenformel: p.Mengenformel || "", Einheit: p.Einheit || "", Einheitspreis: num(p.Einheitspreis), Positionstyp: p.Positionstyp || "Normal" })));
  if (list.length) await apply([["BulkAddRecord", T.pos, list.map(() => null), Object.fromEntries(Object.keys(list[0]).map(k => [k, list.map(x => x[k])]))]], { refresh: false });
  await fetchAll();
  ui.lvId = dstId;
  const acts = renumberActions(dstId);
  if (acts.length) await apply(acts);
}

const DIN276 = [
  ["100 Grundstück", ["110 Grundstückswert", "120 Grundstücksnebenkosten", "130 Rechte Dritter"]],
  ["200 Vorbereitende Maßnahmen", ["210 Herrichten", "220 Öffentliche Erschließung", "230 Nichtöffentliche Erschließung", "240 Ausgleichsmaßnahmen und -abgaben", "250 Übergangsmaßnahmen"]],
  ["300 Bauwerk – Baukonstruktionen", ["310 Baugrube / Erdbau", "320 Gründung, Unterbau", "330 Außenwände / Vertikale Baukonstruktionen, außen", "340 Innenwände / Vertikale Baukonstruktionen, innen", "350 Decken / Horizontale Baukonstruktionen", "360 Dächer", "370 Infrastrukturanlagen", "380 Baukonstruktive Einbauten", "390 Sonstige Maßnahmen für Baukonstruktionen"]],
  ["400 Bauwerk – Technische Anlagen", ["410 Abwasser-, Wasser-, Gasanlagen", "420 Wärmeversorgungsanlagen", "430 Raumlufttechnische Anlagen", "440 Elektrische Anlagen", "450 Kommunikations-, sicherheits- und informationstechnische Anlagen", "460 Förderanlagen", "470 Nutzungsspezifische und verfahrenstechnische Anlagen", "480 Gebäude- und Anlagenautomation", "490 Sonstige Maßnahmen für technische Anlagen"]],
  ["500 Außenanlagen und Freiflächen", ["510 Erdbau", "520 Gründung, Unterbau", "530 Oberbau, Deckschichten", "540 Baukonstruktionen", "550 Technische Anlagen", "560 Einbauten in Außenanlagen und Freiflächen", "570 Vegetationsflächen", "580 Wasserflächen", "590 Sonstige Maßnahmen für Außenanlagen und Freiflächen"]],
  ["600 Ausstattung und Kunstwerke", ["610 Allgemeine Ausstattung", "620 Besondere Ausstattung", "630 Informationstechnische Ausstattung", "640 Künstlerische Ausstattung", "690 Sonstige Ausstattung"]],
  ["700 Baunebenkosten", ["710 Bauherrenaufgaben", "720 Vorbereitung der Objektplanung", "730 Objektplanung", "740 Fachplanung", "750 Künstlerische Leistungen", "760 Allgemeine Baunebenkosten", "790 Sonstige Baunebenkosten"]],
  ["800 Finanzierung", ["810 Finanzierungsnebenkosten", "820 Fremdkapitalzinsen", "830 Eigenkapitalzinsen", "840 Bürgschaften"]]
];
async function insertDin276(lid) {
  const r = await apply([["BulkAddRecord", T.titel, DIN276.map(() => null), { Leistungsverzeichnis: DIN276.map(() => lid), Titelnummer: DIN276.map((_, i) => pad(i + 1, 2)), Titelbezeichnung: DIN276.map(x => x[0]), Sortierung: DIN276.map((_, i) => i + 1) }]], { refresh: false });
  const tids = r.retValues[0], list = [];
  DIN276.forEach((g, i) => g[1].forEach((k, j) => list.push({ Titel: tids[i], Positionsnummer: `${pad(i + 1, 2)}.${pad((j + 1) * stepPos(), 4)}`, Sortierung: j + 1, Kurztext: "KG " + k, Menge: 1, Einheit: "psch", Einheitspreis: 0, Positionstyp: "Normal" })));
  await apply([["BulkAddRecord", T.pos, list.map(() => null), Object.fromEntries(Object.keys(list[0]).map(k => [k, list.map(x => x[k])]))]]);
}

// ---------- Projekt-Maske (neu und bearbeiten) ----------
const PROJ_FIELDS = [["Projektnummer", "Projektnummer"], ["Projektname", "Projektname"], ["Bauherr", "Bauherr"], ["Strasse", "Straße"], ["PLZ", "PLZ"], ["Ort", "Ort"]];
function nextProjNr() {
  const nrs = db.projekte.map(p => parseInt(p.Projektnummer, 10)).filter(Number.isFinite);
  return nrs.length ? String(Math.max(...nrs) + 1) : "";
}
function projectDialog(p) {
  closeProjMenu();
  const isNew = !p, v = p || { Projektnummer: nextProjNr() };
  const nLv = p ? db.lvs.filter(l => refId(l.Projekt) === p.id).length : 0;
  dialog(`<h2>${isNew ? "Neues Projekt" : "Projektdaten"}</h2>
    <div class="grid2">${PROJ_FIELDS.map(([k, lab]) => `<label class="fld"><span>${lab}</span><input name="${k}" value="${esc(v[k] || "")}" ${k === "Projektname" ? "required" : ""}></label>`).join("")}</div>
    <p class="muted small">Die Daten erscheinen auf dem Deckblatt jedes LV dieses Projekts.</p>
    <div class="dlg-btns">${isNew ? "" : `<button value="del" class="btn danger left" formnovalidate ${nLv ? `disabled title="Geht nur ohne LVs. Dieses Projekt hat ${nLv} LV${nLv > 1 ? "s" : ""}."` : ""}>Projekt löschen</button>`}
      <button value="cancel" class="btn" formnovalidate>Abbrechen</button><button value="ok" class="btn p">${isNew ? "Projekt anlegen" : "Speichern"}</button></div>`, {
    onOpen: f => (isNew ? f.Projektname : f.Projektnummer).focus(),
    onSubmit: async (fd, btn) => {
      if (btn === "del") {
        setTimeout(async () => {
          if (!await confirmBox(`Projekt „${projLabel(p)}“ wirklich löschen?`, "Löschen", true)) return;
          const vids = db.vars.filter(x => refId(x.Projekt) === p.id).map(x => x.id);
          const acts = [];
          if (vids.length) acts.push(["BulkRemoveRecord", T.vars, vids]);
          acts.push(["RemoveRecord", T.projekte, p.id]);
          await apply(acts);
          ui.recent = ui.recent.filter(x => x !== p.id);
          if (ui.projId === p.id) ui.projId = null;
          ui.screen = "start"; saveUi(); renderAll(); toast("Projekt gelöscht.");
        }, 0);
        return;
      }
      const rec = Object.fromEntries(PROJ_FIELDS.map(([k]) => [k, String(fd.get(k) || "").trim()]));
      if (isNew) {
        const r = await apply([["AddRecord", T.projekte, null, rec]]);
        rememberProject(newId(r));
        ui.screen = "log"; saveUi();
        toast("Projekt angelegt.");
      } else await apply([["UpdateRecord", T.projekte, p.id, rec]]);
      renderAll();
    }
  });
}
ACT.editProject = el => projectDialog(byId(db.projekte, Number(el?.dataset?.id)) || project());
ACT.newProject = () => projectDialog(null);

// ---------- LV-Menü ----------
ACT.lvMenu = (el, e) => {
  e.stopPropagation();
  const l = byId(db.lvs, Number(el.dataset.id)); if (!l) return;
  dialog(`<h2>${esc(lvLabel(l))}</h2>
    <div class="opts">
      <label><input type="radio" name="w" value="open" checked><div>Öffnen</div></label>
      <label><input type="radio" name="w" value="copy"><div>Kopieren<small>als neues LV im selben Projekt</small></div></label>
      ${stand(l) !== "Entwurf" ? `<label><input type="radio" name="w" value="reopen"><div>Zurück auf Entwurf<small>OZ werden wieder automatisch nummeriert</small></div></label>` : ""}
      <label><input type="radio" name="w" value="del"><div>Löschen<small>mit allen Titeln, Positionen und Angeboten</small></div></label>
    </div><div class="dlg-btns"><button value="cancel" class="btn">Abbrechen</button><button value="ok" class="btn p">Weiter</button></div>`, {
    onSubmit: async fd => {
      const w = fd.get("w");
      if (w === "open") return openLv(l.id);
      if (w === "reopen") { await apply([["UpdateRecord", T.lvs, l.id, { Bearbeitungsstand: "Entwurf" }]]); return renderAll(); }
      if (w === "copy") {
        const pid = refId(l.Projekt);
        const r = await apply([["AddRecord", T.lvs, null, { Projekt: pid, LV_Nummer: nextLvNr(pid), LV_Bezeichnung: (l.LV_Bezeichnung || "") + " (Kopie)", Gewerk: l.Gewerk || "", Bearbeitungsstand: "Entwurf" }]]);
        await copyLvContent(l.id, newId(r));
        ui.screen = "start"; saveUi(); renderAll(); toast("LV kopiert."); return;
      }
      if (w === "del") {
        setTimeout(async () => {
          if (!await confirmBox(`„${lvLabel(l)}“ wirklich löschen? Titel, Positionen und Angebote dieses LV werden mit gelöscht.`, "Löschen", true)) return;
          const tids = titlesOf(l.id).map(t => t.id), pids = db.pos.filter(p => tids.includes(refId(p.Titel))).map(p => p.id);
          const bids = db.angebote.filter(b => refId(b.LV) === l.id).map(b => b.id);
          const prs = db.preise.filter(x => bids.includes(refId(x.Angebot))).map(x => x.id);
          const acts = [];
          if (prs.length) acts.push(["BulkRemoveRecord", T.preise, prs]);
          if (bids.length) acts.push(["BulkRemoveRecord", T.angebote, bids]);
          if (pids.length) acts.push(["BulkRemoveRecord", T.pos, pids]);
          if (tids.length) acts.push(["BulkRemoveRecord", T.titel, tids]);
          acts.push(["RemoveRecord", T.lvs, l.id]);
          await apply(acts);
          if (ui.lvId === l.id) { ui.lvId = null; ui.screen = "start"; saveUi(); }
          renderAll(); toast("LV gelöscht.");
        }, 0);
      }
    }
  });
};

