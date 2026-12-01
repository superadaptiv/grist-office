// ======================================================
// LV-APP · Schritt 1 „Schreiben“: die Druckseite ist der Editor
// Links Inhalt und Mengen-Variablen, in der Mitte die Seite, unten Summe und nächster Schritt.
// ======================================================
"use strict";

let docView = localStorage.getItem("lv1.view") || "preise";   // preise | bieter | kurz
const showText = new Set();                                    // Titel, bei denen das Textfeld offen ist

// ------------------------------------------------------
// SPEICHERN: Feldänderungen sammeln und gebündelt schreiben
// ------------------------------------------------------
const saveQueue = new Map();   // "Tabelle:id" → {Feld: Wert}
let saveTimer = null, saving = null;
const pendingSaves = () => saveQueue.size > 0 || !!saving;
function queueSave(table, id, fields) {
  const k = table + ":" + id;
  saveQueue.set(k, { ...(saveQueue.get(k) || {}), ...fields });
  status("…");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushAll, 700);
}
async function flushAll() {
  clearTimeout(saveTimer);
  if (saving) await saving;
  if (!saveQueue.size) return;
  const actions = [...saveQueue].map(([k, f]) => { const [t, id] = k.split(":"); return ["UpdateRecord", t, Number(id), f]; });
  saveQueue.clear();
  saving = apply(actions, { refresh: false }).catch(() => {}).finally(() => { saving = null; });
  await saving;
  refreshHint();
}
function refreshHint() {
  const h = $("footHint"); if (!h || !lv() || document.body.dataset.screen !== "schreiben") return;
  const tmp = document.createElement("div"); tmp.innerHTML = footSchreiben(lv());
  h.innerHTML = tmp.querySelector("#footHint").innerHTML;
}

// ------------------------------------------------------
// DARSTELLUNG
// ------------------------------------------------------
SCREENS.schreiben = () => {
  const l = lv(), pr = project(), locked = isLocked(l);
  return {
    main: `${tocHtml(l)}<div class="stage" id="stage">
      <div class="sbar"><span class="muted small">Ansicht</span>
        <div class="seg">${[["preise", "mit Preisen"], ["bieter", "Ausschreibung"], ["kurz", "Kurz"]].map(([k, t]) => `<button data-act="docView" data-v="${k}" class="${docView === k ? "on" : ""}">${t}</button>`).join("")}</div>
        ${locked ? `<span class="lockhint">OZ sind fest (${esc(stand(l))})</span>` : ""}
        <span class="grow"></span><button class="btn sm" data-act="addTitle">+ Titel</button></div>
      <div class="paper" id="paper" data-view="${docView}">${paperHtml(l, pr, { edit: true })}</div></div>`,
    foot: footSchreiben(l),
    after: afterPaper
  };
};

function tocHtml(l) {
  const pid = refId(l.Projekt), ctx = varContext(pid);
  const titles = walk(null, l.id);
  return `<aside class="toc" id="toc"><div class="hd">Inhalt</div>
    <a data-act="jump" data-to="cover">Deckblatt</a><a data-act="jump" data-to="vorb">Vorbemerkungen</a>
    ${titles.map(t => `<a class="l${Math.min(3, level(t))}" data-act="jump" data-to="t-${t.id}">${esc(nodeOz(t))} ${esc(nodeName(t))}</a>`).join("")}
    <a data-act="jump" data-to="recap">Zusammenstellung</a>
    <div class="vars"><div class="hd">Mengen · Variablen</div>
    ${ctx.list.map(v => { const r = ctx.get(v); return `<div class="var" data-var="${v.id}">
      <input data-vf="Name" value="${esc(v.Name)}" placeholder="Name">
      <span class="v ${r.ok ? "" : "err"}" title="${esc(r.err || "")}">${r.ok ? fmtIn(r.value, 3) : "Fehler"} ${esc(v.Einheit || "")}</span>
      <input class="f" data-vf="Formel" value="${esc(String(v.Formel || "").replace(/\*/g, "×"))}" placeholder="Wert oder Formel"></div>`; }).join("")}
    <button class="link" data-act="addVar" style="padding-left:8px">+ Variable</button>
    <p class="muted small" style="padding:0 8px">Im Mengenfeld mit „=“ rechnen, z. B. <span class="mono">=Grundfläche × 0,8</span></p></div></aside>`;
}

// edit = Schreiben (alles änderbar) · cover = Ausschreiben (nur Deckblatt änderbar)
function paperHtml(l, pr, { edit = false, cover = false } = {}) {
  const inp = (t, id, f, v, ph = "", cls = "") => `<input class="${cls}" data-t="${t}" data-id="${id}" data-f="${f}" value="${esc(v ?? "")}" placeholder="${esc(ph)}">`;
  const ta = (t, id, f, v, ph = "") => `<textarea rows="1" data-t="${t}" data-id="${id}" data-f="${f}" placeholder="${esc(ph)}">${esc(v ?? "")}</textarea>`;
  const ro = (v, ph = "") => v ? br(v) : `<span class="muted">${esc(ph)}</span>`;
  const coverEdit = edit || cover;
  let h = `<section class="cover" id="cover"><div class="kind">Leistungsverzeichnis</div>
    <div class="nm">${edit ? inp(T.lvs, l.id, "LV_Nummer", l.LV_Nummer, "Nr.", "nr") + inp(T.lvs, l.id, "LV_Bezeichnung", l.LV_Bezeichnung, "Bezeichnung") : `<span>${esc(l.LV_Nummer)}</span><span>${esc(l.LV_Bezeichnung)}</span>`}</div>
    <dl><dt>Bauvorhaben</dt><dd>${esc([projLabel(pr), pr?.Strasse, [pr?.PLZ, pr?.Ort].filter(Boolean).join(" ")].filter(Boolean).join(", "))}</dd>
    ${pr?.Bauherr ? `<dt>Bauherr</dt><dd>${esc(pr.Bauherr)}</dd>` : ""}
    <dt>Gewerk</dt><dd>${edit ? inp(T.lvs, l.id, "Gewerk", l.Gewerk, "z. B. Rohbau") : esc(l.Gewerk || "")}</dd>
    ${[["Vergabeverfahren", "Vergabeart", "z. B. Beschränkte Ausschreibung"], ["Angebotsfrist", "Angebotsfrist", "z. B. Fr 18.12.2026, 12:00 Uhr"], ["Ausfuehrung", "Ausführung", "z. B. 01.02. – 30.04.2027"], ["Ort_Angebotsabgabe", "Ort der Angebotsabgabe", "Anschrift"]]
      .map(([f, lab, ph]) => coverEdit ? `<dt>${lab}</dt><dd>${f === "Ort_Angebotsabgabe" ? ta(T.lvs, l.id, f, l[f], ph) : inp(T.lvs, l.id, f, l[f], ph)}</dd>` : (l[f] ? `<dt>${lab}</dt><dd>${br(l[f])}</dd>` : "")).join("")}</dl>
    ${cover ? `<div class="bidbox"><b>Bieter</b><div class="line"></div><span class="muted small">Name, Anschrift, Stempel</span></div>` : ""}</section>
    <div class="txtblock" id="vorb"><div class="lab">Vorbemerkungen</div>${edit ? ta(T.lvs, l.id, "Vorbemerkung", l.Vorbemerkung, "Vorbemerkungen hier hineinschreiben …") : `<div class="small" style="white-space:pre-wrap">${ro(l.Vorbemerkung, "keine")}</div>`}</div>`;
  const bieter = !edit || docView === "bieter";
  const draw = parentId => {
    for (const t of childrenOf(parentId, l.id)) {
      const lvl = Math.min(3, level(t));
      h += `<div class="th l${lvl}" id="t-${t.id}" data-tid="${t.id}"><span class="oz">${esc(nodeOz(t))}</span>
        ${edit ? inp(T.titel, t.id, "Titelbezeichnung", t.Titelbezeichnung, "Titel") : `<span>${esc(nodeName(t))}</span>`}
        <span class="s pr-col" data-sum="${t.id}">${bieter ? "" : fmtMoney(nodeTotal(t.id))}</span></div>`;
      if (String(t.Vorbemerkung || "").trim() || (edit && showText.has(t.id))) h += `<div class="tvb">${edit ? ta(T.titel, t.id, "Vorbemerkung", t.Vorbemerkung, "Text zum Titel …") : `<div class="small" style="white-space:pre-wrap">${esc(t.Vorbemerkung)}</div>`}</div>`;
      for (const p of positionsOf(t.id)) h += posHtml(p, l, edit);
      if (edit && !childrenOf(t.id, l.id).length) h += `<button class="ins" data-act="insPos" data-tid="${t.id}">+ Position</button>`;
      draw(t.id);
      if (String(t.Nachbemerkung || "").trim()) h += `<div class="tvb"><div class="small" style="white-space:pre-wrap">${esc(t.Nachbemerkung)}</div></div>`;
      h += `<div class="tsum ${lvl > 1 ? "l2" : ""}"><span>Summe ${esc(nodeOz(t))} ${esc(nodeName(t))}</span><span class="pr-col" data-sum="${t.id}">${bieter ? "" : fmtMoney(nodeTotal(t.id))}</span></div>`;
    }
  };
  draw(null);
  if (edit && !childrenOf(null, l.id).length) h += `<p class="empty">Noch kein Titel. <button class="link" data-act="addTitle">+ Titel anlegen</button></p>`;
  const net = lvTotal(l.id), m = v => bieter ? "" : fmtMoney(v);
  h += `<div class="recap" id="recap"><b>Zusammenstellung</b>${walk(null, l.id).filter(t => level(t) <= 2).map(t => `<div class="r ${level(t) > 1 ? "sub" : ""}"><span>${esc(nodeOz(t))} ${esc(nodeName(t))}</span><span class="pr-col" data-sum="${t.id}">${m(nodeTotal(t.id))}</span></div>`).join("")}
    <div class="r tot"><span>Summe netto</span><span class="pr-col" data-total="net">${m(net)}</span></div>
    <div class="r"><span>zzgl. ${esc(settings.mwst)} % MwSt.</span><span class="pr-col" data-total="mwst">${m(net * mwstRate())}</span></div>
    <div class="r tot"><span>Summe brutto</span><span class="pr-col" data-total="brutto">${m(net * (1 + mwstRate()))}</span></div></div>
    <div class="txtblock"><div class="lab">Schlussbemerkungen</div>${edit ? ta(T.lvs, l.id, "Nachbemerkung", l.Nachbemerkung, "optional") : `<div class="small" style="white-space:pre-wrap">${ro(l.Nachbemerkung, "keine")}</div>`}</div>`;
  return h;
}

const qtyShow = v => num(v) ? fmtQty(v) : "";
const epShow = v => num(v) ? fmtMoney(v) : "";
function posHtml(p, l, edit) {
  const k = typeKey(p), f = String(p.Mengenformel || "").trim();
  const bieter = !edit || docView === "bieter";
  let chip = "";
  if (f) { const r = calcFormula(f, refId(l.Projekt)); chip = `<span class="chip ${r?.ok ? "" : "err"}" data-chip="${p.id}">Menge = ${esc(prettyFormula(f))}${r?.ok ? "" : " · " + esc(r.err)}</span>`; }
  if (!edit) return `<div class="pos"><span class="oz">${esc(p.Positionsnummer)}</span><div><div class="ktline"><span class="kt">${esc(p.Kurztext)}</span>${k !== "normal" ? `<span class="tag">${TYPE_LABEL[k]}</span>` : ""}</div>${p.Langtext ? `<div class="lt" style="white-space:pre-wrap">${esc(p.Langtext)}</div>` : ""}</div>
    <span class="r">${fmtQty(p.Menge)}</span><span>${esc(unitLabel(p.Einheit))}</span><div class="blank"></div><div class="blank"></div></div>`;
  return `<div class="pos ${k !== "normal" ? "nep" : ""} ${ui.posId === p.id ? "sel" : ""}" id="p-${p.id}" data-pid="${p.id}">
    <span class="oz">${esc(p.Positionsnummer)}</span>
    <div><div class="ktline"><input class="kt" data-t="${T.pos}" data-id="${p.id}" data-f="Kurztext" value="${esc(p.Kurztext || "")}" placeholder="Kurztext">${k !== "normal" ? `<span class="tag">${TYPE_LABEL[k]}</span>` : ""}</div>
      <textarea class="lt" rows="1" data-t="${T.pos}" data-id="${p.id}" data-f="Langtext" placeholder="Langtext …">${esc(p.Langtext || "")}</textarea>${chip}</div>
    <span class="r"><input data-t="${T.pos}" data-id="${p.id}" data-f="Menge" data-kind="qty" value="${esc(qtyShow(p.Menge))}" placeholder="Menge"></span>
    <span><input data-t="${T.pos}" data-id="${p.id}" data-f="Einheit" value="${esc(p.Einheit || "")}" list="meList" placeholder="ME"></span>
    <span class="r pr-col">${bieter ? "" : `<input data-t="${T.pos}" data-id="${p.id}" data-f="Einheitspreis" data-kind="num" value="${esc(epShow(p.Einheitspreis))}" placeholder="EP">`}</span>
    <span class="gp pr-col" data-gp="${p.id}">${bieter ? "" : k === "normal" ? fmtMoney(lineTotal(p)) : "nur EP"}</span></div>`;
}

function footSchreiben(l) {
  const net = lvTotal(l.id), ps = lvPositions(l.id);
  const noQ = ps.filter(p => !num(p.Menge)).length, noT = ps.filter(p => !String(p.Kurztext || "").trim()).length, noP = ps.filter(p => !num(p.Einheitspreis)).length;
  const hints = [noQ ? `<span class="warn">${noQ} ohne Menge</span>` : `<span class="ok">✓ Alle Mengen da</span>`,
    noT ? `<span class="warn">${noT} ohne Kurztext</span>` : "", noP ? `<span class="muted">${noP} ohne Kostenansatz</span>` : ""].filter(Boolean).join(" · ");
  return `<span class="muted">LV netto</span><span class="sum" data-total="foot">${fmtMoney(net)} €</span><span class="muted small" data-total="footb">brutto ${fmtMoney(net * (1 + mwstRate()))} €</span>
    <span class="hint" id="footHint">${hints}</span><span class="grow"></span>
    <button class="btn" data-act="printLv">Drucken</button><button class="btn" data-act="excelLv">Excel</button>
    <button class="btn p big" data-act="step" data-step="2">${isLocked(l) ? "Weiter zu Ausschreiben →" : "Fertig – weiter zu Ausschreiben →"}</button>`;
}

// ------------------------------------------------------
// NACH DEM ZEICHNEN: Felder anbinden
// ------------------------------------------------------
function autoGrow(ta) { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + "px"; }
function afterPaper() {
  const paper = $("paper"); if (!paper) return;
  if (!$("meList")) document.body.insertAdjacentHTML("beforeend", `<datalist id="meList">${EINHEITEN.map(e => `<option value="${e}">`).join("")}</datalist>`);
  paper.querySelectorAll("textarea").forEach(autoGrow);
  paper.addEventListener("input", onPaperInput);
  paper.addEventListener("focusin", onPaperFocus);
  paper.addEventListener("focusout", onPaperBlur);
  paper.addEventListener("keydown", onPaperKey);
  const toc = $("toc");
  toc?.addEventListener("input", onVarInput);
  toc?.addEventListener("focusout", onVarBlur);
  if (ui.posId) showBar(document.getElementById("p-" + ui.posId));
}

function fieldValue(el) {
  const k = el.dataset.kind;
  if (k === "num") return round2(parseDe(el.value));
  return el.value;
}
function onPaperInput(e) {
  const el = e.target;
  if (el.tagName === "TEXTAREA") autoGrow(el);
  const t = el.dataset.t, id = Number(el.dataset.id), f = el.dataset.f;
  if (!t || !id) return;
  const rec = byId(db[DB_KEY[t]], id); if (!rec) return;
  if (el.dataset.kind === "qty") {
    const v = el.value.trim();
    if (v.startsWith("=")) {
      const r = calcFormula(v, refId(lv().Projekt));
      rec.Mengenformel = v;
      const fields = { Mengenformel: v };
      if (r?.ok) { rec.Menge = r.value; fields.Menge = r.value; }
      queueSave(t, id, fields);
      setChip(id, v, r);
    } else {
      rec.Menge = parseDe(v); rec.Mengenformel = "";
      queueSave(t, id, { Menge: rec.Menge, Mengenformel: "" });
      setChip(id, "", null);
    }
  } else {
    const v = fieldValue(el);
    rec[f] = v;
    queueSave(t, id, { [f]: v });
  }
  if (["Menge", "Einheitspreis"].includes(f)) updateTotals();
  if (f === "Titelbezeichnung" || f === "LV_Bezeichnung" || f === "LV_Nummer") updateNames();
}
function setChip(pid, f, r) {
  const pos = $("p-" + pid); if (!pos) return;
  let c = pos.querySelector("[data-chip]");
  if (!f) { c?.remove(); return; }
  if (!c) { c = document.createElement("span"); c.className = "chip"; c.dataset.chip = pid; pos.querySelector(".lt").after(c); }
  c.className = "chip" + (r?.ok ? "" : " err");
  c.textContent = `Menge = ${prettyFormula(f)}` + (r?.ok ? ` = ${fmtIn(r.value, 3)}` : ` · ${r?.err || ""}`);
}
function updateTotals() {
  const l = lv(); if (!l) return;
  const bieter = docView === "bieter";
  document.querySelectorAll("[data-gp]").forEach(el => { const p = byId(db.pos, Number(el.dataset.gp)); if (p && !bieter) el.textContent = counts(p) ? fmtMoney(lineTotal(p)) : "nur EP"; });
  if (!bieter) document.querySelectorAll("[data-sum]").forEach(el => { el.textContent = fmtMoney(nodeTotal(Number(el.dataset.sum))); });
  const net = lvTotal(l.id), set = (k, v) => document.querySelectorAll(`[data-total="${k}"]`).forEach(el => { el.textContent = v; });
  if (!bieter) { set("net", fmtMoney(net)); set("mwst", fmtMoney(net * mwstRate())); set("brutto", fmtMoney(net * (1 + mwstRate()))); }
  set("foot", fmtMoney(net) + " €"); set("footb", `brutto ${fmtMoney(net * (1 + mwstRate()))} €`);
}
function updateNames() {
  for (const t of walk(null, ui.lvId)) {
    const a = document.querySelector(`#toc [data-to="t-${t.id}"]`); if (a) a.textContent = `${nodeOz(t)} ${nodeName(t)}`;
  }
  const s = $("lvSwitch"); if (s) s.options[s.selectedIndex].textContent = lvLabel(lv());
}

// Mengenfeld: beim Bearbeiten die Formel zeigen, sonst die Zahl
function onPaperFocus(e) {
  const el = e.target;
  if (el.dataset.kind === "qty") { const p = byId(db.pos, Number(el.dataset.id)); if (p?.Mengenformel) el.value = String(p.Mengenformel).startsWith("=") ? p.Mengenformel : "=" + p.Mengenformel; }
  const pos = el.closest(".pos"), th = el.closest(".th");
  if (pos) { selectPos(Number(pos.dataset.pid)); }
  else if (th) { selectTitle(Number(th.dataset.tid)); }
}
function onPaperBlur(e) {
  const el = e.target;
  if (el.dataset.kind === "qty") { const p = byId(db.pos, Number(el.dataset.id)); if (p) el.value = qtyShow(p.Menge); }
  if (el.dataset.kind === "num") { const p = byId(db.pos, Number(el.dataset.id)); if (p) el.value = epShow(p[el.dataset.f]); }
  setTimeout(() => { if (!document.activeElement?.closest?.("#paper")) flushAll(); }, 0);
}
function onPaperKey(e) {
  const pos = e.target.closest(".pos");
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); if (pos) ACT.insPos({ dataset: { after: pos.dataset.pid } }); else if (ui.titleId) ACT.insPos({ dataset: { tid: ui.titleId } }); }
  else if ((e.metaKey || e.ctrlKey) && (e.key === "s" || e.key === "S")) { e.preventDefault(); flushAll(); }
  else if (e.key === "Enter" && e.target.classList.contains("kt")) { e.preventDefault(); pos.querySelector(".lt").focus(); }
  else if (e.key === "Escape") { e.target.blur(); hideBar(); }
}

// ------------------------------------------------------
// AUSWAHL UND WERKZEUGLEISTE
// ------------------------------------------------------
function selectPos(id) {
  if (ui.posId === id && document.querySelector(`#paper .fl[data-for="p${id}"]`)) return;
  ui.posId = id; ui.titleId = null;
  document.querySelectorAll(".pos.sel, .th.sel").forEach(x => x.classList.remove("sel"));
  const el = $("p-" + id); el?.classList.add("sel");
  showBar(el);
}
function selectTitle(id) {
  if (ui.titleId === id && document.querySelector(`#paper .fl[data-for="t${id}"]`)) return;
  ui.titleId = id; ui.posId = null;
  document.querySelectorAll(".pos.sel, .th.sel").forEach(x => x.classList.remove("sel"));
  const el = $("t-" + id); el?.classList.add("sel");
  showBar(el, true);
}
function hideBar() { document.querySelector("#paper .fl")?.remove(); }
function showBar(el, isTitle = false) {
  hideBar();
  if (!el) return;
  const paper = $("paper"), bar = document.createElement("div");
  bar.className = "fl";
  bar.dataset.for = isTitle ? "t" + el.dataset.tid : "p" + el.dataset.pid;
  if (isTitle) {
    const t = byId(db.titel, Number(el.dataset.tid));
    bar.innerHTML = `<button data-act="insPos" data-tid="${t.id}">+ Position</button><button data-act="addSub" data-tid="${t.id}">+ Untertitel</button><button data-act="addTitle" data-after="${t.id}">+ Titel danach</button><button data-act="addText" data-tid="${t.id}">+ Text</button>
      <span class="sep"></span><button data-act="moveTitle" data-dir="-1" title="nach oben">↑</button><button data-act="moveTitle" data-dir="1" title="nach unten">↓</button><span class="sep"></span><button data-act="delTitle" title="Titel löschen">Löschen</button>`;
  } else {
    const p = byId(db.pos, Number(el.dataset.pid)), k = typeKey(p);
    bar.innerHTML = `<button data-act="insPos" data-after="${p.id}">+ Position</button><button data-act="addTitle" data-after="${ancestors(byId(db.titel, refId(p.Titel)))[0]?.id || ""}">+ Titel</button><button data-act="addText" data-tid="${refId(p.Titel)}">+ Text</button>
      <span class="sep"></span>${["eventual", "bedarf", "alternativ"].map(x => `<button data-act="posType" data-k="${x}" class="${k === x ? "on" : ""}">${TYPE_LABEL[x]}</button>`).join("")}
      <span class="sep"></span><button data-act="movePos" data-dir="-1" title="nach oben">↑</button><button data-act="movePos" data-dir="1" title="nach unten">↓</button><button data-act="dupPos" title="Kopie darunter">Kopie</button><button data-act="delPos" title="Position löschen">Löschen</button>`;
  }
  bar.addEventListener("mousedown", e => e.preventDefault());   // Fokus im Feld behalten
  paper.appendChild(bar);
  const top = el.offsetTop - bar.offsetHeight - 8;
  bar.style.top = Math.max(4, top) + "px";
  bar.style.left = Math.max(8, Math.min(el.offsetLeft + 80, paper.clientWidth - bar.offsetWidth - 8)) + "px";
}

ACT.docView = el => { docView = el.dataset.v; localStorage.setItem("lv1.view", docView); renderAll(); };
ACT.jump = el => { document.getElementById(el.dataset.to)?.scrollIntoView({ behavior: "smooth", block: "start" }); document.querySelectorAll("#toc a.on").forEach(a => a.classList.remove("on")); el.classList.add("on"); };
ACT.printLv = async () => { await flushAll(); printLv(docView); };
ACT.excelLv = async () => { await flushAll(); exportXlsx(true); };

// ------------------------------------------------------
// STRUKTUR: Positionen und Titel einfügen, verschieben, löschen
// ------------------------------------------------------
async function rerender(focusSel) {
  const acts = renumberActions();
  if (acts.length) await apply(acts); else await fetchAll();
  const y = $("stage")?.scrollTop;
  renderAll();
  if ($("stage") && y != null) $("stage").scrollTop = y;
  if (focusSel) { const el = document.querySelector(focusSel); if (el) { el.focus(); el.scrollIntoView({ block: "nearest" }); } }
}

ACT.insPos = async el => {
  await flushAll();
  const after = byId(db.pos, Number(el.dataset.after));
  const t = byId(db.titel, after ? refId(after.Titel) : Number(el.dataset.tid));
  if (!t) return;
  const list = positionsOf(t.id), i = after ? list.indexOf(after) : list.length - 1;
  const before = list[i], next = list[i + 1];
  const sort = before ? (next ? (num(before.Sortierung) + num(next.Sortierung)) / 2 : num(before.Sortierung) + 1) : 1;
  let oz = makePosOz(t, list.length);
  if (isLocked()) { oz = freeOz(t, before, next); if (!oz) return toast("Hier ist keine freie OZ mehr. Bitte weiter unten einfügen."); }
  const r = await apply([["AddRecord", T.pos, null, { Titel: t.id, Sortierung: sort, Positionsnummer: oz, Menge: 0, Einheit: before?.Einheit || "", Einheitspreis: 0, Positionstyp: "Normal" }]]);
  ui.posId = newId(r);
  await rerender(`#p-${ui.posId} .kt`);
};
ACT.dupPos = async () => {
  await flushAll();
  const p = byId(db.pos, ui.posId); if (!p) return;
  const t = byId(db.titel, refId(p.Titel)), list = positionsOf(t.id), next = list[list.indexOf(p) + 1];
  let oz = makePosOz(t, list.length);
  if (isLocked()) { oz = freeOz(t, p, next); if (!oz) return toast("Hier ist keine freie OZ mehr."); }
  const f = ["Kurztext", "Langtext", "Menge", "Mengenformel", "Einheit", "Einheitspreis", "Positionstyp"];
  const r = await apply([["AddRecord", T.pos, null, { Titel: t.id, Sortierung: next ? (num(p.Sortierung) + num(next.Sortierung)) / 2 : num(p.Sortierung) + 1, Positionsnummer: oz, ...Object.fromEntries(f.map(k => [k, p[k] ?? ""])) }]]);
  ui.posId = newId(r);
  await rerender(`#p-${ui.posId} .kt`);
};
ACT.delPos = async () => {
  await flushAll();
  const p = byId(db.pos, ui.posId); if (!p) return;
  const used = db.preise.filter(x => refId(x.Position) === p.id).map(x => x.id);
  if (used.length && !await confirmBox(`Zu dieser Position gibt es ${used.length} Angebotspreise. Trotzdem löschen?`, "Löschen", true)) return;
  const list = positionsOf(refId(p.Titel)), nb = list[list.indexOf(p) + 1] || list[list.indexOf(p) - 1];
  await apply([...(used.length ? [["BulkRemoveRecord", T.preise, used]] : []), ["RemoveRecord", T.pos, p.id]]);
  ui.posId = nb?.id || null;
  await rerender(nb ? `#p-${nb.id} .kt` : null);
  toast("Position gelöscht. In Grist mit Strg/Cmd + Z rückgängig.");
};
ACT.movePos = async el => {
  if (isLocked()) return toast("Die OZ sind fest. Positionen lassen sich nicht mehr verschieben.");
  await flushAll();
  const p = byId(db.pos, ui.posId); if (!p) return;
  const dir = Number(el.dataset.dir), t = byId(db.titel, refId(p.Titel)), list = positionsOf(t.id), i = list.indexOf(p), j = i + dir;
  if (j >= 0 && j < list.length) {
    const o = list[j];
    await apply([["UpdateRecord", T.pos, p.id, { Sortierung: o.Sortierung }], ["UpdateRecord", T.pos, o.id, { Sortierung: p.Sortierung }]]);
  } else {
    // in den vorigen / nächsten Titel mit Positionen wechseln
    const leafs = walk(null, ui.lvId).filter(x => !childrenOf(x.id).length), k = leafs.indexOf(t) + dir;
    if (k < 0 || k >= leafs.length) return;
    const dst = leafs[k], dl = positionsOf(dst.id);
    await apply([["UpdateRecord", T.pos, p.id, { Titel: dst.id, Sortierung: dir < 0 ? (dl.length ? num(dl[dl.length - 1].Sortierung) + 1 : 1) : (dl.length ? num(dl[0].Sortierung) - 1 : 1) }]]);
  }
  await rerender(`#p-${p.id} .kt`);
};
ACT.posType = async el => {
  const p = byId(db.pos, ui.posId); if (!p) return;
  const k = typeKey(p) === el.dataset.k ? "normal" : el.dataset.k;
  p.Positionstyp = TYPE_VALUE[k];
  queueSave(T.pos, p.id, { Positionstyp: TYPE_VALUE[k] });
  await flushAll();
  await rerender(`#p-${p.id} .kt`);
};
ACT.addText = async el => {
  const t = byId(db.titel, Number(el.dataset.tid)); if (!t) return;
  showText.add(t.id);
  await rerender(`#t-${t.id} + .tvb textarea`);
};
ACT.addTitle = async el => {
  await flushAll();
  const after = byId(db.titel, Number(el?.dataset?.after));
  const sibs = childrenOf(after ? parentOf(after) : null);
  const i = after ? sibs.indexOf(after) : sibs.length - 1, next = sibs[i + 1];
  const sort = after ? (next ? (num(after.Sortierung) + num(next.Sortierung)) / 2 : num(after.Sortierung) + 1) : (sibs.length ? num(sibs[sibs.length - 1].Sortierung) + 1 : 1);
  const r = await apply([["AddRecord", T.titel, null, { Leistungsverzeichnis: ui.lvId, Uebergeordnet: after ? parentOf(after) || 0 : 0, Sortierung: sort, Titelnummer: pad(sibs.length + 1, 2), Titelbezeichnung: "" }]]);
  ui.titleId = newId(r); ui.posId = null;
  await rerender(`#t-${ui.titleId} input`);
};
ACT.addSub = async el => {
  await flushAll();
  const t = byId(db.titel, Number(el.dataset.tid)); if (!t) return;
  if (level(t) >= 3) return toast("Mehr als drei Ebenen gehen nicht.");
  const kids = childrenOf(t.id), own = positionsOf(t.id);
  const acts = [["AddRecord", T.titel, null, { Leistungsverzeichnis: ui.lvId, Uebergeordnet: t.id, Sortierung: kids.length + 1, Titelnummer: pad(kids.length + 1, 2), Titelbezeichnung: "" }]];
  const r = await apply(acts);
  const sub = newId(r);
  // vorhandene Positionen des Titels wandern in den ersten Untertitel
  if (own.length && !kids.length) await apply(own.map(p => ["UpdateRecord", T.pos, p.id, { Titel: sub }]));
  ui.titleId = sub;
  await rerender(`#t-${sub} input`);
};
ACT.moveTitle = async el => {
  if (isLocked()) return toast("Die OZ sind fest. Titel lassen sich nicht mehr verschieben.");
  await flushAll();
  const t = byId(db.titel, ui.titleId); if (!t) return;
  const sibs = childrenOf(parentOf(t)), i = sibs.indexOf(t), o = sibs[i + Number(el.dataset.dir)];
  if (!o) return;
  await apply([["UpdateRecord", T.titel, t.id, { Sortierung: o.Sortierung }], ["UpdateRecord", T.titel, o.id, { Sortierung: t.Sortierung }]]);
  await rerender(`#t-${t.id} input`);
};
ACT.delTitle = async () => {
  await flushAll();
  const t = byId(db.titel, ui.titleId); if (!t) return;
  const all = [t, ...walk(t.id)], pids = all.flatMap(x => positionsOf(x.id)).map(p => p.id);
  if (pids.length && !await confirmBox(`Titel „${nodeName(t)}“ mit ${pids.length} Positionen löschen?`, "Löschen", true)) return;
  const prs = db.preise.filter(x => pids.includes(refId(x.Position))).map(x => x.id);
  await apply([...(prs.length ? [["BulkRemoveRecord", T.preise, prs]] : []), ...(pids.length ? [["BulkRemoveRecord", T.pos, pids]] : []), ["BulkRemoveRecord", T.titel, all.map(x => x.id)]]);
  ui.titleId = null;
  await rerender();
};

// ------------------------------------------------------
// VARIABLEN (links)
// ------------------------------------------------------
let varTimer = null;
function onVarInput(e) {
  const row = e.target.closest("[data-var]"); if (!row) return;
  const v = byId(db.vars, Number(row.dataset.var)), f = e.target.dataset.vf;
  if (f === "Name") { if (!v._old) v._old = v.Name; v.Name = e.target.value.trim(); }
  else v.Formel = e.target.value;
  const ctx = varContext(refId(lv().Projekt)), r = ctx.get(v);
  if (r) { v.Wert = r.ok ? r.value : null; const s = row.querySelector(".v"); s.className = "v " + (r.ok ? "" : "err"); s.title = r.err || ""; s.textContent = (r.ok ? fmtIn(r.value, 3) : "Fehler") + " " + (v.Einheit || ""); }
  queueSave(T.vars, v.id, { Name: v.Name, Formel: v.Formel, Wert: r?.ok ? r.value : null });
  clearTimeout(varTimer);
  varTimer = setTimeout(recalcAll, 900);
}
async function onVarBlur(e) {
  const row = e.target.closest("[data-var]"); if (!row) return;
  const v = byId(db.vars, Number(row.dataset.var));
  if (e.target.dataset.vf === "Name" && v?._old && v._old !== v.Name) { await renameVar(v._old, v.Name); delete v._old; }
}
async function recalcAll() {
  await flushAll();
  const acts = recalcActions(refId(lv().Projekt));
  if (acts.length) { await apply(acts, { refresh: false }); toast(`${acts.length} Mengen neu berechnet.`); }
  if (!document.activeElement?.closest?.("#toc")) renderAll();
  else { document.querySelectorAll("#paper [data-kind=qty]").forEach(el => { const p = byId(db.pos, Number(el.dataset.id)); if (p && el !== document.activeElement) el.value = qtyShow(p.Menge); }); updateTotals(); }
}
async function renameVar(oldName, newName) {
  if (!oldName || !newName) return;
  const pid = refId(lv().Projekt);
  const esc2 = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(\\[\\s*${esc2(oldName)}\\s*\\]|(?<![\\p{L}\\p{N}_])${esc2(oldName)}(?![\\p{L}\\p{N}_]))`, "giu");
  const acts = [];
  for (const v of varsOf(pid)) { const n = String(v.Formel || "").replace(re, newName); if (n !== v.Formel) { v.Formel = n; acts.push(["UpdateRecord", T.vars, v.id, { Formel: n }]); } }
  for (const l of db.lvs.filter(x => refId(x.Projekt) === pid)) for (const p of lvPositions(l.id)) {
    const n = String(p.Mengenformel || "").replace(re, newName);
    if (n !== (p.Mengenformel || "")) { p.Mengenformel = n; acts.push(["UpdateRecord", T.pos, p.id, { Mengenformel: n }]); }
  }
  if (acts.length) { await apply(acts, { refresh: false }); toast(`„${oldName}“ in ${acts.length} Formeln umbenannt.`); }
}
ACT.addVar = async () => {
  await flushAll();
  const pid = refId(lv().Projekt), n = varsOf(pid).length;
  const r = await apply([["AddRecord", T.vars, null, { Projekt: pid, Name: "Variable" + (n + 1), Formel: "", Sortierung: n + 1 }]]);
  renderAll();
  const el = document.querySelector(`[data-var="${newId(r)}"] input`); el?.focus(); el?.select();
};
