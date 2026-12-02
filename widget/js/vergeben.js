// ======================================================
// LV-APP · Schritt 3 „Vergeben“: Angebote einlesen, Preisspiegel, Zuschlag – alles auf einer Seite
// ======================================================
"use strict";

let psOnlyFlags = false, bidSel = null, psEdit = null;
const LOW = 0.6, HIGH = 1.4;   // auffällig unter 60 % bzw. über 140 % vom Mittel der anderen

const lvBids = (lvId = ui.lvId) => db.angebote.filter(b => refId(b.LV) === lvId);
const firmName = b => byId(db.firmen, refId(b?.Firma))?.Name || "Ohne Firma";
const shortName = b => firmName(b).replace(/\b(GmbH|KG|AG|e\.K\.|GbR|OHG|mbH|& Co\.?)\b/g, "").replace(/\s+/g, " ").trim() || firmName(b);
const bidActive = b => ["abgegeben", "Zuschlag", "Absage"].includes(b.Status);

function priceIndex() {
  const m = new Map();
  for (const r of db.preise) m.set(refId(r.Angebot) + ":" + refId(r.Position), r);
  return m;
}

// Preisspiegel und Wertung eines LV ausrechnen
function computeLv(l = lv()) {
  const idx = priceIndex(), bids = lvBids(l.id);
  const pos = walk(null, l.id).flatMap(t => positionsOf(t.id).map(p => ({ p, t, k: typeKey(p) })));
  const active = bids.filter(bidActive);
  const cells = new Map();
  for (const x of pos) {
    const m = new Map();
    for (const b of bids) {
      const r = idx.get(b.id + ":" + x.p.id);
      let c;
      if (!r || (!isTrue(r.Enthalten) && (r.EP === null || r.EP === undefined || r.EP === ""))) c = { state: "fehlt", ep: null };
      else if (isTrue(r.Enthalten)) c = { state: "enthalten", ep: 0, rec: r };
      else c = { state: "ok", ep: num(r.EP), rec: r };
      c.rec = r; c.gp = c.ep != null ? round2(c.ep * num(x.p.Menge)) : null;
      m.set(b.id, c);
    }
    const priced = active.filter(b => m.get(b.id).state === "ok");
    const eps = priced.map(b => m.get(b.id).ep);
    const min = eps.length > 1 ? Math.min(...eps) : null, max = eps.length > 1 ? Math.max(...eps) : null;
    for (const b of priced) {
      const c = m.get(b.id), others = priced.filter(o => o !== b).map(o => m.get(o.id).ep);
      const mean = others.length ? others.reduce((a, v) => a + v, 0) / others.length : null;
      if (mean > 0) { const q = c.ep / mean; c.dev = (q - 1) * 100; c.flag = q < LOW ? "low" : q > HIGH ? "high" : null; }
      if (min !== max) { c.min = c.ep === min; c.max = c.ep === max; }
    }
    cells.set(x.p.id, m);
  }
  const kaSum = lvTotal(l.id);
  const res = new Map();
  for (const b of bids) {
    let sum = 0; const missing = [], flags = [];
    for (const x of pos) {
      const c = cells.get(x.p.id).get(b.id);
      if (c.state === "fehlt" && x.k === "normal") missing.push(x);
      if (c.flag) flags.push({ x, c });
      if (x.k === "normal" && c.gp != null) sum += c.gp;
    }
    sum = round2(sum);
    const nl = round2(sum * num(b.Nachlass_Prozent) / 100);
    const netto = round2(sum - nl);
    const tsum = new Map();
    for (const t of walk(null, l.id)) {
      const ids = new Set([t, ...walk(t.id, l.id)].flatMap(n => positionsOf(n.id)).filter(counts).map(p => p.id));
      tsum.set(t.id, round2([...ids].reduce((s, id) => s + (cells.get(id).get(b.id).gp || 0), 0)));
    }
    res.set(b.id, { b, sum, nl, netto, missing, flags, tsum, priced: pos.filter(x => cells.get(x.p.id).get(b.id).state !== "fehlt").length,
      bieter: b.Summe_lt_Bieter == null || b.Summe_lt_Bieter === "" ? null : num(b.Summe_lt_Bieter), kaDev: kaSum ? (netto / kaSum - 1) * 100 : null });
  }
  const ranked = active.filter(b => res.get(b.id).priced).map(b => res.get(b.id)).sort((a, z) => a.netto - z.netto);
  ranked.forEach((r, i) => { r.rank = i + 1; });
  const winner = bids.find(b => b.Status === "Zuschlag");
  return { l, pos, bids, active, cells, res, ranked, kaSum, winner };
}

SCREENS.vergeben = () => {
  const l = lv(), C = computeLv(l);
  if (bidSel && !byId(db.angebote, bidSel)) bidSel = null;
  return { main: `<aside class="toc" id="bidList">${bidListHtml(C)}</aside><div class="stage" id="stage">${spiegelHtml(C)}</div>`,
    foot: footVergeben(C), after: afterVergeben };
};

function bidListHtml(C) {
  const rest = C.bids.filter(b => !C.ranked.some(r => r.b === b));
  const row = (r, b) => {
    const w = b.Status === "Zuschlag", sub = [];
    if (r && r.nl) sub.push(`inkl. ${fmtIn(b.Nachlass_Prozent, 2)} % Nachlass`);
    if (r && r.missing.length) sub.push(`<span class="w">${r.missing.length} ${r.missing.length === 1 ? "Preis fehlt" : "Preise fehlen"}</span>`);
    if (r && r.flags.length) sub.push(`<span class="w">${r.flags.length} auffällig</span>`);
    if (r && r.bieter != null && Math.abs(r.bieter - r.sum) > 0.05) sub.push(`<span class="w">Summe lt. Bieter weicht ab</span>`);
    if (w) sub.unshift("Zuschlag");
    if (!r) sub.push(b.Status === "ausgeschlossen" ? "ausgeschlossen" : b.Status === "angefragt" ? `angefragt ${fmtDateSec(b.Angefragt_am)} · noch kein Angebot` : esc(b.Status));
    return `<div class="bid ${bidSel === b.id ? "on" : ""} ${w ? "win" : ""} ${b.Status === "ausgeschlossen" ? "off" : ""}" data-act="selBid" data-id="${b.id}">
      <span class="rk">${r ? r.rank : "–"}</span><span class="nm">${esc(firmName(b))}</span><span class="num">${r ? fmtMoney(r.netto) : ""}</span>
      ${sub.length ? `<small>${sub.join(" · ")}</small>` : ""}</div>`;
  };
  const sel = byId(db.angebote, bidSel);
  return `<div class="hd">Angebote · nach Wertung</div>
    ${C.ranked.map(r => row(r, r.b)).join("")}${rest.map(b => row(null, b)).join("")}
    ${C.bids.length ? "" : `<p class="muted small" style="padding:0 8px">Noch keine Firma angefragt. Das geht in Schritt 2, oder einfach ein Angebot hier hineinziehen.</p>`}
    <div class="drop" id="drop" data-act="importBid">Angebot hierher ziehen<br><small>Excel, CSV oder GAEB X84</small></div>
    <div class="muted small" style="padding:0 8px">Kostenansatz ${fmtMoney(C.kaSum)} € netto</div>
    ${sel ? bidDetailHtml(sel, C.res.get(sel.id)) : ""}`;
}

function bidDetailHtml(b, r) {
  return `<div class="bdet"><b>${esc(firmName(b))}</b>
    <label class="fld" style="margin-top:8px"><span>Status</span><select data-bf="Status">${BID_STATUS.map(s => `<option ${s === b.Status ? "selected" : ""}>${s}</option>`).join("")}</select></label>
    <div class="grid2"><label class="fld"><span>Nachlass %</span><input data-bf="Nachlass_Prozent" data-kind="num" value="${esc(fmtIn(b.Nachlass_Prozent, 2))}"></label>
    <label class="fld"><span>Summe lt. Bieter</span><input data-bf="Summe_lt_Bieter" data-kind="num" value="${esc(fmtIn(b.Summe_lt_Bieter, 2))}"></label></div>
    <label class="fld"><span>Bemerkung</span><textarea data-bf="Bemerkung" rows="2">${esc(b.Bemerkung || "")}</textarea></label>
    ${r ? `<div class="small muted">Summe ${fmtMoney(r.sum)} €${r.nl ? ` − Nachlass ${fmtMoney(r.nl)} €` : ""} = <b>${fmtMoney(r.netto)} €</b>${r.kaDev != null ? ` · ${fmtPct(r.kaDev)} zum Ansatz` : ""}</div>` : ""}
    <div class="row-btns"><button class="btn sm" data-act="importBid" data-bid="${b.id}">Angebot einlesen</button><button class="btn sm danger" data-act="delBid" data-id="${b.id}">Entfernen</button></div></div>`;
}

function spiegelHtml(C) {
  // gewählte Firma ohne Preise bekommt eine leere Spalte zum Eintippen („Preise von Hand eintragen“)
  const cols = [...C.ranked.map(r => r.b), ...C.bids.filter(b => !C.ranked.some(r => r.b === b) && (C.res.get(b.id).priced || b.id === bidSel))];
  const nFlags = C.ranked.reduce((s, r) => s + r.flags.length + r.missing.length, 0);
  if (!cols.length) return `<div class="pshead"><h2>Preisspiegel</h2></div><div class="empty card">Sobald ein Angebot eingelesen ist, stehen hier alle Preise nebeneinander.<br><br>
    <button class="btn" data-act="importBid">Angebot einlesen</button> <button class="btn" data-act="handBid">Preise von Hand eintragen</button></div>`;
  let h = `<div class="pshead"><h2>Preisspiegel</h2><span class="muted">${nFlags ? `${nFlags} Auffälligkeiten` : "keine Auffälligkeiten"}</span><span class="grow" style="margin-left:auto"></span>
    <div class="seg"><button data-act="psFilter" data-v="0" class="${psOnlyFlags ? "" : "on"}">alle</button><button data-act="psFilter" data-v="1" class="${psOnlyFlags ? "on" : ""}">nur auffällige</button></div>
    <button class="btn sm" data-act="handBid">+ Preise von Hand</button></div>
    <table class="ps"><thead><tr><th>OZ</th><th>Kurztext</th><th>Menge</th><th>Ansatz EP</th>
    ${cols.map(b => { const r = C.res.get(b.id); return `<th class="${b.Status === "Zuschlag" ? "win" : ""}" title="${esc(firmName(b))}">${r.rank ? `<span class="rkc">${r.rank}</span>` : ""}${esc(shortName(b))}</th>`; }).join("")}</tr></thead><tbody>`;
  for (const t of walk(null, C.l.id)) {
    const posT = positionsOf(t.id);
    const shownPos = posT.filter(p => !psOnlyFlags || cols.some(b => { const c = C.cells.get(p.id).get(b.id); return c.flag || (c.state === "fehlt" && counts(p)); }));
    if (psOnlyFlags && !shownPos.length) continue;
    h += `<tr class="t"><td class="mono">${esc(nodeOz(t))}</td><td>${esc(nodeName(t))}</td><td></td><td class="ka">${fmtMoney(nodeTotal(t.id))}</td>${cols.map(b => `<td>${fmtMoney(C.res.get(b.id).tsum.get(t.id))}</td>`).join("")}</tr>`;
    for (const p of shownPos) {
      h += `<tr><td class="mono">${esc(p.Positionsnummer)}</td><td>${esc(p.Kurztext)}${typeKey(p) !== "normal" ? ` <span class="pill y">${TYPE_LABEL[typeKey(p)]}</span>` : ""}</td>
        <td>${fmtIn(p.Menge, 3)} ${esc(unitLabel(p.Einheit))}</td><td class="ka">${fmtMoney(p.Einheitspreis)}</td>
        ${cols.map(b => { const c = C.cells.get(p.id).get(b.id);
          const cls = ["c", c.min ? "lo" : "", c.max ? "hi" : "", c.flag ? "aw" : "", c.state === "fehlt" ? "miss" : ""].join(" ");
          const tip = c.flag ? `${c.flag === "low" ? "auffällig niedrig" : "auffällig hoch"}: ${fmtPct(c.dev)} zum Mittel der anderen` : "";
          const txt = c.state === "fehlt" ? (counts(p) ? "fehlt" : "–") : c.state === "enthalten" ? "enthalten" : fmtMoney(c.ep);
          return `<td class="${cls}" data-cell="${b.id}:${p.id}" title="${esc(tip)}">${txt}</td>`; }).join("")}</tr>`;
    }
  }
  h += `</tbody><tfoot>
    <tr><td></td><td>Summe netto</td><td></td><td class="ka">${fmtMoney(C.kaSum)}</td>${cols.map(b => `<td>${fmtMoney(C.res.get(b.id).sum)}</td>`).join("")}</tr>
    <tr><td></td><td>Nachlass</td><td></td><td></td>${cols.map(b => { const r = C.res.get(b.id); return `<td>${r.nl ? "− " + fmtMoney(r.nl) : ""}</td>`; }).join("")}</tr>
    <tr><td></td><td>Wertungssumme netto</td><td></td><td></td>${cols.map(b => `<td>${fmtMoney(C.res.get(b.id).netto)}</td>`).join("")}</tr>
    <tr class="rank"><td></td><td>zum Kostenansatz</td><td></td><td></td>${cols.map(b => { const r = C.res.get(b.id); return `<td>${r.kaDev != null ? fmtPct(r.kaDev) : ""}</td>`; }).join("")}</tr>
    </tfoot></table>
    <div class="legend">grün = niedrigster Preis · rot = höchster · orange Rahmen = auffällig (unter 60 % oder über 140 % vom Mittel der anderen) · in eine Zelle klicken, um einen Preis von Hand zu ändern</div>`;
  return h;
}

function footVergeben(C) {
  const w = C.winner, best = C.ranked[0];
  if (w) { const r = C.res.get(w.id);
    return `${ftext(`<div class="lab">Zuschlag an</div><div class="v">${esc(firmName(w))}</div>`)}${fcell("Auftrag netto", `${fmtMoney(r.netto)} €`)}<span></span>
      <button data-act="undoAward">Zuschlag zurücknehmen</button><button class="p" data-act="printSpiegel">Vergabevorschlag drucken</button>`; }
  if (!best) return `${ftext(`<span class="muted">Noch kein Angebot eingelesen.</span>`)}<span></span><button data-act="step" data-step="2">← Zurück zu Ausschreiben</button>`;
  return `${ftext(`<div class="lab">Vorschlag</div><div class="v">${esc(firmName(best.b))}</div>`)}${fcell("Angebot netto", `${fmtMoney(best.netto)} €`)}
    ${best.kaDev != null || best.missing.length ? fcell("Kostenansatz", `${best.kaDev != null ? fmtPct(best.kaDev) : "–"}${best.missing.length ? ` · <span style="color:var(--w)">${best.missing.length === 1 ? "1 Preis fehlt" : best.missing.length + " Preise fehlen"}</span>` : ""}`) : ""}<span></span>
    <button data-act="printSpiegel">Preisspiegel drucken</button><button class="p" data-act="award" data-id="${best.b.id}">Zuschlag erteilen →</button>`;
}

function afterVergeben() {
  const list = $("bidList");
  list.addEventListener("change", onBidField);
  list.addEventListener("input", e => { if (e.target.tagName === "TEXTAREA") onBidField(e); });
  const drop = $("drop");
  ["dragenter", "dragover"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", e => { const f = e.dataTransfer.files[0]; if (f) importFile(f, null); });
  $("stage").addEventListener("click", e => { const td = e.target.closest("td[data-cell]"); if (td && !td.querySelector("input")) editCell(td); });
}

function onBidField(e) {
  const f = e.target.dataset.bf; if (!f) return;
  const b = byId(db.angebote, bidSel); if (!b) return;
  const v = e.target.dataset.kind === "num" ? (e.target.value.trim() ? parseDe(e.target.value) : null) : e.target.value;
  b[f] = v;
  queueSave(T.angebote, b.id, { [f]: v });
  if (e.type === "change") flushAll().then(() => renderAll());
}

ACT.selBid = el => { bidSel = bidSel === Number(el.dataset.id) ? null : Number(el.dataset.id); renderAll(); };
ACT.psFilter = el => { psOnlyFlags = el.dataset.v === "1"; renderAll(); };
ACT.delBid = async el => {
  const b = byId(db.angebote, Number(el.dataset.id)); if (!b) return;
  if (!await confirmBox(`Angebot von „${firmName(b)}“ mit allen Preisen entfernen?`, "Entfernen", true)) return;
  const prs = db.preise.filter(x => refId(x.Angebot) === b.id).map(x => x.id);
  await apply([...(prs.length ? [["BulkRemoveRecord", T.preise, prs]] : []), ["RemoveRecord", T.angebote, b.id]]);
  bidSel = null; renderAll();
};

// Preis in einer Zelle von Hand ändern
function editCell(td) {
  const [bid, pid] = td.dataset.cell.split(":").map(Number);
  const r = db.preise.find(x => refId(x.Angebot) === bid && refId(x.Position) === pid);
  const old = r ? (isTrue(r.Enthalten) ? "enthalten" : fmtIn(r.EP, 2)) : "";
  td.classList.add("ed");
  td.innerHTML = `<input value="${esc(old)}">`;
  const inp = td.querySelector("input"); inp.focus(); inp.select();
  let done = false;
  const finish = async save => {
    if (done) return; done = true;
    if (save && inp.value.trim() !== old) await savePrice(bid, pid, inp.value);
    renderAll();
  };
  inp.addEventListener("keydown", e => { if (e.key === "Enter") finish(true); if (e.key === "Escape") finish(false); });
  inp.addEventListener("blur", () => finish(true));
}
async function savePrice(bid, pid, text) {
  const c = cellPrice(text), r = db.preise.find(x => refId(x.Angebot) === bid && refId(x.Position) === pid);
  const b = byId(db.angebote, bid), acts = [];
  if (c.ep == null && !c.enthalten) { if (r) acts.push(["RemoveRecord", T.preise, r.id]); }
  else if (r) acts.push(["UpdateRecord", T.preise, r.id, { EP: c.ep, Enthalten: !!c.enthalten }]);
  else acts.push(["AddRecord", T.preise, null, { Angebot: bid, Position: pid, EP: c.ep, Enthalten: !!c.enthalten }]);
  if (b && b.Status === "angefragt") acts.push(["UpdateRecord", T.angebote, b.id, { Status: "abgegeben", Eingang: dateSec(), Quelle: "von Hand" }]);
  if (acts.length) await apply(acts);
}

// Firma wählen und eine leere Spalte zum Eintippen anlegen
ACT.handBid = () => bidderDialog({ title: "Preise von Hand eintragen", onPick: async bid => {
  const b = byId(db.angebote, bid);
  if (b.Status === "angefragt") await apply([["UpdateRecord", T.angebote, bid, { Status: "abgegeben", Eingang: dateSec(), Quelle: "von Hand" }]]);
  bidSel = bid; renderAll();
  toast("Jetzt in die Zellen der neuen Spalte klicken und Preise eintragen.");
}});

// Dialog: Angebot einer Firma wählen (vorhanden, andere Firma oder neue Firma)
function bidderDialog({ title, pre = null, extra = "", onPick, okLabel = "Weiter", onOpen = null }) {
  const bids = lvBids();
  const other = db.firmen.filter(f => !bids.some(b => refId(b.Firma) === f.id));
  dialog(`<h2>${esc(title)}</h2>
    <label class="fld"><span>Von welcher Firma?</span><select name="who" id="bdWho">
      ${bids.length ? `<optgroup label="Angefragt">${bids.map(b => `<option value="b${b.id}" ${pre === b.id ? "selected" : ""}>${esc(firmName(b))}${C_hasPrices(b.id) ? " (hat schon Preise)" : ""}</option>`).join("")}</optgroup>` : ""}
      ${other.length ? `<optgroup label="Weitere Firmen">${other.map(f => `<option value="f${f.id}">${esc(f.Name)}</option>`).join("")}</optgroup>` : ""}
      <option value="new" ${!bids.length && !other.length ? "selected" : ""}>+ Neue Firma …</option></select></label>
    <label class="fld" id="bdNew"><span>Name der neuen Firma</span><input name="newName" id="bdNewName"></label>
    ${extra}
    <div class="dlg-btns"><button value="cancel" class="btn">Abbrechen</button><button value="ok" class="btn p" id="bdOk">${esc(okLabel)}</button></div>`, {
    wide: !!extra,
    onOpen: f => { const s = () => { $("bdNew").hidden = f.who.value !== "new"; }; f.who.addEventListener("change", s); s(); onOpen?.(f); },
    onSubmit: async fd => {
      const who = fd.get("who");
      let bid;
      if (who.startsWith("b")) bid = Number(who.slice(1));
      else {
        let fid = Number(who.slice(1));
        if (who === "new") {
          const name = String(fd.get("newName") || "").trim();
          if (!name) { toast("Bitte einen Namen eingeben."); return false; }
          const r = await apply([["AddRecord", T.firmen, null, { Name: name, Gewerke: lv().Gewerk || "" }]], { refresh: false });
          fid = newId(r);
        }
        const r = await apply([["AddRecord", T.angebote, null, { LV: ui.lvId, Firma: fid, Status: "angefragt" }]]);
        bid = newId(r);
      }
      await onPick(bid, fd);
    }
  });
}
const C_hasPrices = bid => db.preise.some(x => refId(x.Angebot) === bid);

// ------------------------------------------------------
// ANGEBOT EINLESEN
// ------------------------------------------------------
let impBid = null;
ACT.importBid = el => { impBid = Number(el?.dataset?.bid) || null; const fi = $("fileIn"); fi.value = ""; fi.onchange = () => fi.files[0] && importFile(fi.files[0], impBid); fi.click(); };

async function importFile(file, bidId) {
  let sheets, firm = "", kennung = null, source;
  try {
    const name = file.name.toLowerCase();
    if (/\.(x84|x83|d84|xml)$/.test(name)) { const g = readGaeb(await file.text()); sheets = g.sheets; firm = g.firm; source = "GAEB"; }
    else if (name.endsWith(".csv")) { sheets = readCsv(await file.text()); source = "CSV"; }
    else { sheets = await readXlsx(await file.arrayBuffer()); source = "Excel"; }
  } catch (e) { return toast("Die Datei ließ sich nicht lesen: " + e.message, 6000); }
  const k = sheets.find(s => s.name === "_lv");
  if (k && String(k.rows[0]?.[0]) === "lv-app") {
    kennung = { lvId: Number(k.rows[0][2]), rows: new Map(k.rows.slice(2).map(r => [Number(r[0]), Number(r[2])])) };
    source = "Bieter-Excel";
    if (kennung.lvId !== ui.lvId) toast("Achtung: Diese Excel-Datei gehört zu einem anderen LV. Die Zuordnung läuft über die OZ.", 6000);
  }
  const main = sheets.filter(s => s.name !== "_lv").sort((a, b) => b.rows.length - a.rows.length)[0];
  const guess = source === "GAEB" ? { head: 0, oz: 0, ep: 4 } : kennung ? { head: 4, oz: 0, ep: 5 } : guessColumns(main.rows);
  // Firma erraten: aus GAEB oder dem Dateinamen
  const words = (firm + " " + file.name).toLowerCase();
  const preBid = bidId || lvBids().find(b => { const n = firmName(b).toLowerCase().split(/\s+/).filter(w => w.length > 3); return n.some(w => words.includes(w)); })?.id
    || lvBids().find(b => b.Status === "angefragt" && !C_hasPrices(b.id))?.id || null;
  const st = { rows: main.rows, head: guess.head, oz: guess.oz, ep: guess.ep, kennung, source, file: file.name };
  const maxC = Math.max(...st.rows.slice(0, 60).map(r => r.length), 1);
  const colOpts = sel => Array.from({ length: maxC }, (_, i) => `<option value="${i}" ${sel === i ? "selected" : ""}>Spalte ${colName(i)} · ${esc(String(st.rows[st.head]?.[i] ?? "").slice(0, 20))}</option>`).join("");
  const extra = `<p class="small muted">Datei: ${esc(file.name)} · ${esc(source)}${firm ? ` · Bieter laut Datei: ${esc(firm)}` : ""}</p>
    ${kennung || source === "GAEB" ? "" : `<div class="grid2"><label class="fld"><span>Spalte mit der OZ</span><select id="impOz">${colOpts(st.oz)}</select></label>
      <label class="fld"><span>Spalte mit dem Einheitspreis (EP)</span><select id="impEp"><option value="">– bitte wählen –</option>${colOpts(st.ep)}</select></label></div>
      <div class="imp-prev" id="impPrev"></div>`}
    <div id="impSum" class="small"></div>`;
  bidderDialog({ title: "Angebot einlesen", pre: preBid, extra, okLabel: "Preise übernehmen",
    onOpen: () => {
      const upd = () => {
        if ($("impOz")) { st.oz = Number($("impOz").value); st.ep = $("impEp").value === "" ? null : Number($("impEp").value); drawPreview(st); }
        const m = matchPrices(st);
        $("impSum").innerHTML = st.ep == null ? `<span style="color:var(--w)">Bitte die Spalte mit dem Einheitspreis wählen.</span>`
          : `<b>${m.list.length}</b> Preise erkannt · ${m.missing} Positionen ohne Preis · ${m.unknown} Zeilen mit unbekannter OZ`;
        $("bdOk").disabled = st.ep == null || !m.list.length;
      };
      $("impOz")?.addEventListener("change", upd); $("impEp")?.addEventListener("change", upd);
      upd();
    },
    onPick: async bid => {
      const m = matchPrices(st);
      const old = db.preise.filter(x => refId(x.Angebot) === bid).map(x => x.id);
      const b = byId(db.angebote, bid);
      const acts = [];
      if (old.length) acts.push(["BulkRemoveRecord", T.preise, old]);
      acts.push(["BulkAddRecord", T.preise, m.list.map(() => null), { Angebot: m.list.map(() => bid), Position: m.list.map(x => x.pid), EP: m.list.map(x => x.ep), Enthalten: m.list.map(x => !!x.enthalten) }]);
      acts.push(["UpdateRecord", T.angebote, bid, { Status: b?.Status === "angefragt" || !b?.Status ? "abgegeben" : b.Status, Eingang: dateSec(), Quelle: `${st.source}: ${st.file}` }]);
      await apply(acts);
      bidSel = bid; renderAll();
      toast(`${m.list.length} Preise von „${firmName(byId(db.angebote, bid))}“ übernommen.`);
    }
  });
}
function matchPrices(st) {
  const byOz = new Map(lvPositions().map(p => [ozKey(p.Positionsnummer), p.id]));
  const list = [], seen = new Set(); let unknown = 0;
  if (st.ep == null) return { list, missing: byOz.size, unknown };
  st.rows.forEach((r, i) => {
    if (i <= st.head) return;
    const c = cellPrice(r[st.ep]);
    if (c.ep == null) return;
    let pid = st.kennung?.rows.get(i + 1);
    const inLv = id => { const p = byId(db.pos, id); return p && titlesOf(ui.lvId).some(t => t.id === refId(p.Titel)); };
    if (!pid || !inLv(pid)) pid = byOz.get(ozKey(r[st.oz]));
    if (!pid) { if (String(r[st.oz] ?? "").trim()) unknown++; return; }
    if (seen.has(pid)) return;
    seen.add(pid); list.push({ pid, ep: c.ep, enthalten: c.enthalten });
  });
  return { list, missing: byOz.size - seen.size, unknown };
}
function drawPreview(st) {
  const el = $("impPrev"); if (!el) return;
  el.innerHTML = `<table>${st.rows.slice(st.head, st.head + 12).map(r => `<tr>${Array.from({ length: Math.min(10, Math.max(r.length, st.ep + 1 || 0)) }, (_, i) => `<td class="${i === st.oz || i === st.ep ? "hl" : ""}">${esc(r[i] ?? "")}</td>`).join("")}</tr>`).join("")}</table>`;
}

// ------------------------------------------------------
// ZUSCHLAG
// ------------------------------------------------------
ACT.award = async el => {
  const b = byId(db.angebote, Number(el.dataset.id)), C = computeLv(), r = C.res.get(b.id);
  const warn = r.missing.length ? `\n\nAchtung: In diesem Angebot ${r.missing.length === 1 ? "fehlt 1 Preis" : `fehlen ${r.missing.length} Preise`}.` : "";
  // Vertragswerte für die Abrechnung: kein fester Standard, je Auftrag abgefragt (leer = 0 %)
  const VW = [["Einbehalt_Ausfuehrung_Prozent", "Einbehalt Ausführung %", "auf Abschläge"], ["Einbehalt_Gewaehrleistung_Prozent", "Einbehalt Gewährleistung %", "auf die Schlussrechnung"],
    ["Skonto_Prozent", "Skonto %", ""], ["Skonto_Tage", "Skonto Tage", "ab Eingang der Rechnung"]];
  const vals = await new Promise(res => {
    dialog(`<h2>Zuschlag erteilen</h2><p class="dlg-text">Zuschlag an <b>${esc(firmName(b))}</b> über <b>${fmtMoney(r.netto)} € netto</b>?<br>Die anderen Angebote bekommen den Status „Absage“, das LV den Stand „Beauftragt“.${esc(warn).replace(/\n/g, "<br>")}</p>
      <div class="lab" style="margin-top:14px">Vertragswerte für die Abrechnung</div>
      <div class="grid2">${VW.map(([k, lab, hint]) => `<label class="fld"><span>${lab}${hint ? ` <small class="muted">${hint}</small>` : ""}</span><input name="${k}" value="${esc(fmtIn(b[k], 2))}" inputmode="decimal" placeholder="0"></label>`).join("")}</div>
      <div class="dlg-btns"><button value="cancel" class="btn">Abbrechen</button><button value="ok" class="btn p">Zuschlag erteilen</button></div>`,
      { onSubmit: fd => res(Object.fromEntries(VW.map(([k]) => [k, String(fd.get(k) || "").trim() ? parseDe(fd.get(k)) : null]))) });
    $("dlg").addEventListener("close", () => res(null), { once: true });
  });
  if (!vals) return;
  const acts = [["UpdateRecord", T.angebote, b.id, { Status: "Zuschlag", ...vals }], ["UpdateRecord", T.lvs, ui.lvId, { Bearbeitungsstand: "Beauftragt" }]];
  for (const o of C.active) if (o.id !== b.id) acts.push(["UpdateRecord", T.angebote, o.id, { Status: "Absage" }]);
  acts.push(logAction(lv(), `Zuschlag ${lvShort(lv())} an ${firmName(b)}`, `${fmtMoney(r.netto)} € netto`));
  await apply(acts);
  renderAll();
  toast("Zuschlag erteilt. Der Vergabevorschlag lässt sich jetzt drucken, Rechnungen kommen in Schritt 4.", 5000);
};
ACT.undoAward = async () => {
  if (lvRechs().length) { toast("Zum Zuschlag gibt es schon Rechnungen. Erst die Rechnungen in Schritt 4 löschen.", 5000); return; }
  if (!await confirmBox("Zuschlag zurücknehmen? Alle Angebote gelten dann wieder als abgegeben.", "Zurücknehmen")) return;
  const acts = [["UpdateRecord", T.lvs, ui.lvId, { Bearbeitungsstand: "Ausschreibung" }]];
  for (const b of lvBids()) if (["Zuschlag", "Absage"].includes(b.Status)) acts.push(["UpdateRecord", T.angebote, b.id, { Status: "abgegeben" }]);
  await apply(acts); renderAll();
};

// Preisspiegel / Vergabevorschlag drucken (quer)
ACT.printSpiegel = () => {
  const C = computeLv(), l = C.l, pr = projectOf(l), cols = C.ranked.map(r => r.b);
  const w = C.winner, best = w ? C.res.get(w.id) : C.ranked[0];
  let h = `<section>${officeHead()}<h2 style="font-size:16pt;margin:8mm 0 1mm">${w ? "Vergabevorschlag" : "Preisspiegel"}</h2>
    <div style="margin-bottom:5mm">${esc(projLabel(pr))} · ${esc(lvLabel(l))} · Stand ${today()}</div>
    <table class="ps"><thead><tr><th>Rang</th><th>Bieter</th><th>Summe netto</th><th>Nachlass</th><th>Wertung netto</th><th>brutto</th><th>zum Ansatz</th><th style="text-align:left">Hinweise</th></tr></thead><tbody>
    ${C.ranked.map(r => `<tr><td>${r.rank}</td><td>${esc(firmName(r.b))}</td><td>${fmtMoney(r.sum)}</td><td>${r.nl ? fmtMoney(r.nl) : ""}</td><td><b>${fmtMoney(r.netto)}</b></td><td>${fmtMoney(r.netto * (1 + mwstRate()))}</td><td>${r.kaDev != null ? fmtPct(r.kaDev) : ""}</td><td style="text-align:left">${[r.missing.length ? r.missing.length + (r.missing.length === 1 ? " Preis fehlt" : " Preise fehlen") : "", r.flags.length ? r.flags.length + " auffällig" : ""].filter(Boolean).join(", ")}</td></tr>`).join("")}
    <tr><td></td><td>Kostenansatz</td><td>${fmtMoney(C.kaSum)}</td><td></td><td></td><td></td><td></td><td></td></tr></tbody></table>
    ${best ? `<p style="margin-top:6mm">${w ? "Der Zuschlag wurde erteilt an" : "Es wird vorgeschlagen, den Zuschlag zu erteilen an"} <b>${esc(firmName(best.b))}</b> über <b>${fmtMoney(best.netto)} € netto</b> (${fmtMoney(best.netto * (1 + mwstRate()))} € brutto).</p>` : ""}
    <div class="sign"><div>Ort, Datum</div><div>Unterschrift</div></div></section>
    <section class="newpage"><h2 class="sec">Preisspiegel (Einheitspreise)</h2><table class="ps"><thead><tr><th>OZ</th><th>Kurztext</th><th>Menge</th><th>Ansatz</th>${cols.map(b => `<th>${C.res.get(b.id).rank}. ${esc(shortName(b))}</th>`).join("")}</tr></thead><tbody>`;
  for (const t of walk(null, l.id)) {
    h += `<tr class="t"><td>${esc(nodeOz(t))}</td><td>${esc(nodeName(t))}</td><td></td><td>${fmtMoney(nodeTotal(t.id))}</td>${cols.map(b => `<td>${fmtMoney(C.res.get(b.id).tsum.get(t.id))}</td>`).join("")}</tr>`;
    for (const p of positionsOf(t.id)) h += `<tr><td>${esc(p.Positionsnummer)}</td><td>${esc(p.Kurztext)}</td><td>${fmtIn(p.Menge, 3)} ${esc(unitLabel(p.Einheit))}</td><td>${fmtMoney(p.Einheitspreis)}</td>${cols.map(b => { const c = C.cells.get(p.id).get(b.id); return `<td class="${c.min ? "lo" : ""} ${c.max ? "hi" : ""}">${c.state === "fehlt" ? "fehlt" : c.state === "enthalten" ? "enth." : fmtMoney(c.ep)}${c.flag ? " !" : ""}</td>`; }).join("")}</tr>`;
  }
  h += `</tbody><tfoot><tr><td></td><td>Wertungssumme netto</td><td></td><td>${fmtMoney(C.kaSum)}</td>${cols.map(b => `<td>${fmtMoney(C.res.get(b.id).netto)}</td>`).join("")}</tr></tfoot></table>
    <p style="font-size:7.5pt;color:#666">! = auffällig (unter 60 % oder über 140 % vom Mittel der anderen Bieter)</p></section>`;
  openPrint(`${w ? "Vergabevorschlag" : "Preisspiegel"} ${lvLabel(l)}`, h, { foot: `${projLabel(pr)} · ${lvLabel(l)} · ${w ? "Vergabevorschlag" : "Preisspiegel"}`, landscape: true });
};
