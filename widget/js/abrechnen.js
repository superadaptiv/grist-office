// ======================================================
// LV-APP · Schritt 4 „Abrechnen“ (seit 1.5)
// Rechnungen der beauftragten Firma gegen ihr Angebot prüfen: kumulativ nach VOB/B oder als Einzelrechnung,
// Nachlass, Einbehalt und Skonto, Prüfvermerk, Freigabe an den Bauherrn. Zahlungen erfasst die App nicht.
// ======================================================
"use strict";

let rechSel = null;   // gewählte Rechnung
const RART_KURZ = { Abschlag: "AR", Teilschluss: "TSR", Schluss: "SR", Einzelrechnung: "ER" };
const RART_LANG = { Abschlag: "Abschlagsrechnung", Teilschluss: "Teilschlussrechnung", Schluss: "Schlussrechnung", Einzelrechnung: "Einzelrechnung" };
const rechArt = r => RECH_ART.includes(r?.Art) ? r.Art : "Abschlag";
const isKum = r => rechArt(r) !== "Einzelrechnung";
const rechLabel = r => rechArt(r) === "Schluss" ? "SR" : `${RART_KURZ[rechArt(r)]} ${r?.Lfd_Nr || "?"}`;
const rechStatus = r => RECH_STATUS.includes(r?.Status) ? r.Status : "eingegangen";
const rechDone = r => ["freigegeben", "zurückgewiesen"].includes(rechStatus(r));
const lvRechs = (lvId = ui.lvId) => db.rech.filter(r => refId(r.LV) === lvId)
  .sort((a, b) => num(a.Lfd_Nr) - num(b.Lfd_Nr) || num(a.Eingang) - num(b.Eingang) || a.id - b.id);
const winnerOf = (lvId = ui.lvId) => db.angebote.find(b => refId(b.LV) === lvId && b.Status === "Zuschlag") || null;
const pruefFrist = r => r?.Eingang ? num(r.Eingang) + (rechArt(r) === "Schluss" ? 30 : 21) * DAY : null;   // § 16 VOB/B
const hasVal = v => v !== null && v !== undefined && v !== "";
const rechTask = r => `${rechLabel(r)} ${shortName(byId(db.angebote, refId(r.Angebot)))} prüfen`;

function mengenOf(rid) {
  const m = new Map();
  for (const x of db.rmengen) if (refId(x.Rechnung) === rid) m.set(refId(x.Position), x);
  return m;
}
// Vertrags-EP: Preis aus dem Angebot mit Zuschlag; „enthalten“ = 0; ohne Preis der Einheitspreis der Position
function vertragsEP(b, p, idx) {
  const r = b ? idx.get(b.id + ":" + p.id) : null;
  if (r && isTrue(r.Enthalten)) return 0;
  return r && hasVal(r.EP) ? num(r.EP) : num(p.Einheitspreis);
}

// Eine Rechnung durchrechnen: Zeilen der Prüftabelle und Prüfvermerk
function computeRech(r, l = lv()) {
  const b = byId(db.angebote, refId(r.Angebot)) || winnerOf(l.id), idx = priceIndex();
  const valid = lvRechs(l.id).filter(x => rechStatus(x) !== "zurückgewiesen");
  const at = valid.indexOf(r), earlier = at < 0 ? valid : valid.slice(0, at);
  const prevKum = [...earlier].reverse().find(isKum) || null;
  const prevM = prevKum ? mengenOf(prevKum.id) : new Map();
  // Einzelrechnungen zählen für die Mengenkontrolle mit; bei kumulativen nur die seit der letzten kumulativen Rechnung
  const einzel = earlier.filter(x => !isKum(x) && (!prevKum || earlier.indexOf(x) > earlier.indexOf(prevKum))).map(x => mengenOf(x.id));
  const M = mengenOf(r.id), rows = [], kuerz = [];
  let leistung = 0, firma = 0, open = 0, checked = 0;
  for (const t of walk(null, l.id)) {
    rows.push({ t });
    for (const p of positionsOf(t.id)) {
      const m = M.get(p.id), ep = vertragsEP(b, p, idx);
      const qf = m && hasVal(m.Menge_Firma) ? num(m.Menge_Firma) : null;
      const qg = m && hasVal(m.Menge_geprueft) ? num(m.Menge_geprueft) : null;
      const bisher = prevM.has(p.id) && hasVal(prevM.get(p.id).Menge_geprueft) ? num(prevM.get(p.id).Menge_geprueft) : null;
      const einzelSum = einzel.reduce((s, mm) => s + num(mm.get(p.id)?.Menge_geprueft), 0);
      const gesamt = (isKum(r) ? (qg ?? bisher ?? 0) : (bisher ?? 0) + (qg ?? 0)) + einzelSum;
      const auftrag = num(p.Menge), pct = auftrag > 0 ? gesamt / auftrag * 100 : (gesamt > 0 ? 999 : 0);
      const betrag = round2((qg ?? 0) * ep), betragF = round2((qf ?? 0) * ep);
      const kz = qf !== null && qg !== null && qg < qf ? round2(betragF - betrag) : 0;
      leistung += betrag; firma += betragF;
      if (qf !== null) { if (qg === null) open++; else checked++; }
      const row = { p, t, m, ep, qf, qg, bisher, gesamt, pct, betrag, kz, grund: m?.Grund || "" };
      if (kz > 0) kuerz.push(row);
      rows.push(row);
    }
  }
  leistung = round2(leistung); firma = round2(firma);
  const nlP = num(b?.Nachlass_Prozent), nachlass = round2(leistung * nlP / 100), netto = round2(leistung - nachlass);
  const mwst = round2(netto * mwstRate()), brutto = round2(netto + mwst);
  const ebP = rechArt(r) === "Schluss" ? num(b?.Einbehalt_Gewaehrleistung_Prozent) : num(b?.Einbehalt_Ausfuehrung_Prozent);
  const einbehalt = round2(brutto * ebP / 100);
  const frei = isKum(r) ? earlier.filter(x => rechStatus(x) === "freigegeben") : [];
  const bisherFrei = round2(frei.reduce((s, x) => s + num(x.Freigegeben_Betrag), 0));
  const zahl = round2(brutto - einbehalt - bisherFrei);
  const skP = num(b?.Skonto_Prozent), skonto = zahl > 0 ? round2(zahl * skP / 100) : 0;
  const skontoBis = r.Eingang && num(b?.Skonto_Tage) ? num(r.Eingang) + num(b.Skonto_Tage) * DAY : null;
  return { r, l, b, rows, kuerz, prevKum, leistung, firma, nlP, nachlass, netto, mwst, brutto, ebP, einbehalt, frei, bisherFrei, zahl, skP, skonto, skontoBis, open, checked };
}

// Überblick je LV: Auftrag, zuletzt geprüft, freigegeben
function lvAbrechnung(lvId = ui.lvId) {
  const l = byId(db.lvs, lvId), w = winnerOf(lvId);
  const auftrag = w ? computeLv(l).res.get(w.id)?.netto || 0 : 0;
  const list = lvRechs(lvId).filter(x => rechStatus(x) !== "zurückgewiesen");
  const lastKum = [...list].reverse().find(isKum);
  const geprueft = lastKum ? computeRech(lastKum, l).netto : 0;
  const frei = round2(list.filter(x => rechStatus(x) === "freigegeben").reduce((s, x) => s + num(x.Freigegeben_Betrag), 0));
  return { auftrag, geprueft, frei, lastKum, n: list.length };
}

SCREENS.abrechnen = () => {
  const l = lv(), w = winnerOf(l.id), list = lvRechs(l.id);
  if (rechSel && !list.some(r => r.id === rechSel)) rechSel = null;
  if (!rechSel && list.length) rechSel = (list.find(r => !rechDone(r)) || list[list.length - 1]).id;
  const r = byId(db.rech, rechSel), R = r ? computeRech(r, l) : null;
  return { main: `<aside class="toc" id="rechList">${rechListHtml(l, w, list)}</aside><div class="stage" id="stage">${R ? pruefHtml(R) : rechEmptyHtml(w)}</div>`,
    foot: R ? footAbrechnen(R) : `${ftext(`<span class="muted">${w ? "Noch keine Rechnung erfasst." : "Erst nach dem Zuschlag."}</span>`)}<span></span>${w ? `<button class="p" data-act="newRech">+ Rechnung erfassen</button>` : ""}`,
    after: afterAbrechnen };
};

function rechListHtml(l, w, list) {
  if (!w) return `<div class="hd">Rechnungen</div><p class="muted small" style="padding:14px 18px">Abrechnen geht, sobald der Zuschlag erteilt ist (Schritt 3).</p>`;
  const S = lvAbrechnung(l.id), t0 = todayS();
  const row = r => {
    const st = rechStatus(r), fr = pruefFrist(r), late = !rechDone(r) && fr && fr - t0 <= 5 * DAY;
    const amt = st === "freigegeben" ? num(r.Freigegeben_Betrag) : num(r.Summe_lt_Firma);
    const sub = st === "freigegeben" ? `${fmtDay(r.Freigegeben_am, false)} freigegeben` : st === "zurückgewiesen" ? "zurückgewiesen"
      : `${st} · Eingang ${fmtDay(r.Eingang, false)}${fr ? ` · <span class="${late ? "w" : ""}">Prüffrist bis ${fmtDay(fr, false)}</span>` : ""}`;
    return `<div class="bid rch ${rechSel === r.id ? "on" : ""} ${st === "freigegeben" ? "ok" : ""} ${st === "zurückgewiesen" ? "off" : ""}" data-act="selRech" data-id="${r.id}">
      <span class="rk">${esc(rechArt(r) === "Schluss" ? "S" : r.Lfd_Nr || "?")}</span><span class="nm">${esc(rechLabel(r))} · ${esc(rechArt(r) === "Einzelrechnung" ? "Einzel" : rechArt(r))}</span><span class="num">${amt ? fmtMoney(amt) : ""}</span>
      <small>${sub}</small></div>`;
  };
  const pct = S.auftrag > 0 ? Math.min(100, S.geprueft / S.auftrag * 100) : 0;
  return `<div class="hd">Rechnungen · ${esc(firmName(w))}</div>
    <div class="rlist">${list.map(row).join("") || `<p class="muted small" style="padding:10px 18px">Noch keine Rechnung.</p>`}</div>
    <button class="rnew" data-act="newRech">+ Rechnung</button>
    <div class="rsum"><div><span>Auftrag netto</span><b>${fmtMoney(S.auftrag)}</b></div>
      <div><span>geprüft${S.lastKum ? " bis " + esc(rechLabel(S.lastKum)) : ""}</span><b>${fmtMoney(S.geprueft)}</b></div>
      <div class="bar"><i style="width:${pct.toFixed(1)}%"></i></div>
      <div><span>freigegeben brutto</span><b>${fmtMoney(S.frei)}</b></div></div>
    <div class="vtr"><div class="lab">Vertrag</div>
      <div class="vgrid">${[["Nachlass_Prozent", "Nachlass %"], ["Einbehalt_Ausfuehrung_Prozent", "Einbehalt Ausf. %"], ["Einbehalt_Gewaehrleistung_Prozent", "Gewährl. %"], ["Skonto_Prozent", "Skonto %"], ["Skonto_Tage", "Skonto Tage"]]
        .map(([k, lab]) => `<label><span>${lab}</span><input data-af="${k}" value="${esc(fmtIn(w[k], 2))}" inputmode="decimal"></label>`).join("")}</div></div>`;
}

function rechEmptyHtml(w) {
  if (!w) return `<div class="empty card" style="margin-top:40px">Dieses LV ist noch nicht beauftragt.<br><br><button class="btn" data-act="step" data-step="3">← Zu Vergeben</button></div>`;
  return `<div class="empty card" style="margin-top:40px">Hier werden die Rechnungen von ${esc(firmName(w))} gegen das Angebot geprüft.<br>
    Jede Abschlagsrechnung nennt die gesamte Leistung bis dahin, die App zieht frühere Freigaben, Einbehalt und Skonto ab.<br><br>
    <button class="btn p" data-act="newRech">+ Erste Rechnung erfassen</button></div>`;
}

function pruefHtml(R) {
  const r = R.r, ro = rechDone(r), fr = pruefFrist(r), t0 = todayS(), late = !ro && fr && fr - t0 <= 5 * DAY;
  const f = (k, lab, kind = "text", cls = "") => {
    const v = kind === "date" ? dateInput(r[k]) : kind === "num" ? fmtIn(r[k], 2) : r[k] ?? "";
    return `<label class="rf ${cls}"><span>${lab}</span><input data-rf="${k}" data-kind="${kind}" ${kind === "date" ? 'type="date"' : ""} value="${esc(v)}" ${ro ? "disabled" : ""}></label>`;
  };
  const art = `<label class="rf"><span>Art</span><select data-rf="Art" ${ro ? "disabled" : ""}>${RECH_ART.map(a => `<option ${a === rechArt(r) ? "selected" : ""}>${a}</option>`).join("")}</select></label>`;
  let h = `<div class="rhead">${f("Nummer_Firma", "Rechnung Nr.")}${art}${f("Rechnungsdatum", "Datum", "date")}${f("Eingang", "Eingang", "date")}${f("Leistung_bis", "Leistung bis", "date")}${f("Summe_lt_Firma", "lt. Firma netto", "num", "n")}
    <div class="rst"><span>${esc(rechStatus(r))}</span>${ro ? "" : fr ? `<b class="${late ? "w" : ""}">Prüffrist bis ${fmtDayY(fr)}</b>` : ""}</div></div>
    <div class="pshead"><h2>${esc(rechLabel(r))} · ${esc(RART_LANG[rechArt(r)])}</h2><span class="muted">${isKum(r) ? "kumuliert: gesamte Leistung bis zum Stichtag" : "nur die neue Leistung dieser Rechnung"}${R.open ? ` · <span class="w">${R.open} noch nicht geprüft</span>` : ""}</span>
      <span class="grow" style="margin-left:auto"></span>
      ${ro ? (rechStatus(r) === "freigegeben" ? `<button class="btn sm" data-act="unfreeRech">Freigabe zurücknehmen</button>` : "") : `<button class="btn sm" data-act="rechWieFirma" ${R.rows.some(x => x.p && x.qf !== null && x.qg === null) ? "" : "disabled"}>Wie Firma übernehmen</button>
      <button class="btn sm" data-act="rejectRech">Zurückweisen</button><button class="btn sm danger" data-act="delRech">Löschen</button>`}</div>
    <table class="ps rt"><thead><tr><th>OZ</th><th>Leistung</th><th>Auftrag</th><th>EP €</th><th>${R.prevKum ? "bis " + esc(rechLabel(R.prevKum)) : "bisher"}</th><th>lt. Firma</th><th>geprüft</th><th>Betrag €</th><th>Kürzung €</th></tr></thead><tbody>`;
  const tsum = new Map();
  for (const x of R.rows) if (x.p) for (const a of ancestors(x.t)) tsum.set(a.id, round2((tsum.get(a.id) || 0) + x.betrag));
  for (const x of R.rows) {
    if (!x.p) { h += `<tr class="t"><td>${esc(nodeOz(x.t))}</td><td>${esc(nodeName(x.t))}</td><td></td><td></td><td></td><td></td><td></td><td>${fmtMoney(tsum.get(x.t.id) || 0)}</td><td></td></tr>`; continue; }
    const p = x.p, k = typeKey(p), over = x.pct > 110 ? "o2" : x.pct > 100 ? "o1" : "";
    const inp = (fld, v) => `<input class="q" data-pid="${p.id}" data-f="${fld}" data-k="${p.id}:${fld}" value="${v === null ? "" : esc(fmtIn(v, 3))}" inputmode="decimal" ${ro ? "disabled" : ""}>`;
    h += `<tr class="${x.kz > 0 ? "kz" : ""}"><td>${esc(p.Positionsnummer)}</td>
      <td>${esc(p.Kurztext || "")}${k !== "normal" ? ` <small class="muted">${esc(TYPE_LABEL[k])}</small>` : ""}${x.kz > 0 || x.grund ? `<input class="gr" data-pid="${p.id}" data-f="Grund" data-k="${p.id}:Grund" placeholder="Grund der Kürzung" value="${esc(x.grund)}" ${ro ? "disabled" : ""}>` : ""}</td>
      <td>${fmtQty(p.Menge)} ${esc(unitLabel(p.Einheit))}</td><td>${fmtMoney(x.ep)}</td><td class="ka">${x.bisher === null ? "–" : fmtQty(x.bisher)}</td>
      <td class="qc">${inp("Menge_Firma", x.qf)}</td><td class="qc g ${over}" title="${over ? `${fmtIn(x.pct, 0)} % der Auftragsmenge` : ""}">${inp("Menge_geprueft", x.qg)}</td>
      <td>${x.qg === null ? "" : fmtMoney(x.betrag)}</td><td class="kzv">${x.kz > 0 ? "− " + fmtMoney(x.kz) : ""}</td></tr>`;
  }
  h += `</tbody></table>
    <div class="legend">Mengen ${isKum(r) ? "kumuliert seit Beginn" : "nur für diese Rechnung"}. Orange: mehr als 100 % der Auftragsmenge, kräftig ab 110 % (§ 2 Abs. 3 VOB/B, die Entscheidung trifft der Prüfer). Enter springt zur nächsten Zeile.</div>
    ${rechnungsBlock(R)}`;
  return h;
}

// Rechenweg wie im Prüfvermerk
function rechenZeilen(R) {
  const z = [["Leistung geprüft" + (isKum(R.r) ? ", kumuliert" : ""), R.leistung]];
  if (R.nachlass) z.push([`− Nachlass ${fmtIn(R.nlP, 2)} %`, -R.nachlass], ["= Leistung netto", R.netto, "s"]);
  z.push([`+ ${fmtIn(settings.mwst, 2)} % MwSt.`, R.mwst], ["= Leistung brutto", R.brutto, "s"]);
  if (R.einbehalt) z.push([`− ${rechArt(R.r) === "Schluss" ? "Gewährleistungseinbehalt" : "Sicherheitseinbehalt"} ${fmtIn(R.ebP, 2)} %`, -R.einbehalt]);
  if (isKum(R.r) && R.frei.length) z.push([`− bisher freigegeben (${R.frei.map(rechLabel).join(", ")})`, -R.bisherFrei]);
  z.push(["= Zahlbetrag", R.zahl, "z"]);
  if (R.skonto) z.push([`− Skonto ${fmtIn(R.skP, 2)} %${R.skontoBis ? " bei Zahlung bis " + fmtDayY(R.skontoBis) : ""}`, -R.skonto], ["= Zahlbetrag mit Skonto", round2(R.zahl - R.skonto), "s"]);
  return z;
}
function rechnungsBlock(R) {
  return `<div class="rcalc"><div class="lab">Rechnung</div>${rechenZeilen(R).map(([t, v, c]) => `<div class="${c || ""}"><span>${esc(t)}</span><b>${v < 0 ? "− " + fmtMoney(-v) : fmtMoney(v)} €</b></div>`).join("")}</div>`;
}

function footAbrechnen(R) {
  const r = R.r, st = rechStatus(r), diff = hasVal(r.Summe_lt_Firma) ? round2(R.netto - num(r.Summe_lt_Firma)) : null;
  return `${fcell("lt. Firma netto", hasVal(r.Summe_lt_Firma) ? `${fmtMoney(r.Summe_lt_Firma)} €` : "–", "ka")}
    ${fcell("geprüft netto", `${fmtMoney(R.netto)} €`)}${diff ? fcell("Differenz", `${diff < 0 ? "− " : "+ "}${fmtMoney(Math.abs(diff))} €`, "ka") : ""}
    ${fcell("Zahlbetrag", `${fmtMoney(R.zahl)} €`)}<span></span>
    <button data-act="printPruef">Prüfvermerk drucken</button>
    ${st === "freigegeben" ? ftext(`<div class="lab">freigegeben</div><div class="v">${fmtDayY(r.Freigegeben_am)}</div>`, "end") : st === "zurückgewiesen" ? ftext(`<span class="muted">zurückgewiesen</span>`, "end")
      : `<button class="p" data-act="freeRech" ${R.open || R.leistung <= 0 ? `disabled title="${R.open ? "Erst alle Mengen prüfen." : "Noch keine geprüfte Menge."}"` : ""}>Freigeben →</button>`}`;
}

// ------------------------------------------------------
// EINGABEN
// ------------------------------------------------------
function afterAbrechnen() {
  const list = $("rechList"), st = $("stage");
  list.addEventListener("change", onVertrag);
  st.addEventListener("change", onRechField);
  st.addEventListener("keydown", e => {
    if (e.key !== "Enter" || !e.target.matches("input.q, input.gr")) return;
    e.preventDefault();
    const all = [...st.querySelectorAll(`input.q[data-f="${e.target.dataset.f === "Grund" ? "Menge_geprueft" : e.target.dataset.f}"]:not([disabled])`)];
    const i = all.findIndex(x => x.dataset.pid === e.target.dataset.pid);
    (all[i + (e.target.dataset.f === "Grund" ? 0 : 1)] || e.target).focus();
    if (all[i + 1]) all[i + 1].select?.();
  });
  st.addEventListener("focusin", e => { if (e.target.matches("input.q")) e.target.select(); });
}
async function refocus(fn) {
  await fn();
  const k = document.activeElement?.dataset?.k;
  renderAll();
  if (k) { const el = document.querySelector(`[data-k="${k}"]`); el?.focus(); el?.select?.(); }
}
async function onVertrag(e) {
  const k = e.target.dataset.af, w = winnerOf(); if (!k || !w) return;
  const v = e.target.value.trim() ? parseDe(e.target.value) : null;
  await apply([["UpdateRecord", T.angebote, w.id, { [k]: v }]], { refresh: false });
  w[k] = v; renderAll();
}
async function onRechField(e) {
  const r = byId(db.rech, rechSel); if (!r || rechDone(r)) return;
  const t = e.target;
  if (t.dataset.rf) {
    const kind = t.dataset.kind, k = t.dataset.rf;
    const v = kind === "date" ? fromDateInput(t.value) : kind === "num" ? (t.value.trim() ? parseDe(t.value) : null) : t.value;
    await refocus(async () => { await apply([["UpdateRecord", T.rech, r.id, { [k]: v }]], { refresh: false }); r[k] = v; });
    return;
  }
  const pid = Number(t.dataset.pid), f = t.dataset.f; if (!pid || !f) return;
  const v = f === "Grund" ? t.value.trim() : (t.value.trim() ? parseDe(t.value) : null);
  await refocus(() => saveMenge(r, pid, { [f]: v }));
}
async function saveMenge(r, pid, vals) {
  const m = mengenOf(r.id).get(pid);
  if (m) { await apply([["UpdateRecord", T.rmengen, m.id, vals]], { refresh: false }); Object.assign(m, vals); }
  else {
    const res = await apply([["AddRecord", T.rmengen, null, { Rechnung: r.id, Position: pid, ...vals }]], { refresh: false });
    db.rmengen.push({ id: newId(res), Rechnung: r.id, Position: pid, ...vals });
  }
  await statusAfterEdit(r);
}
// eingegangen → in Prüfung (erste geprüfte Menge) → geprüft (alle Mengen lt. Firma geprüft)
async function statusAfterEdit(r) {
  const R = computeRech(r), st = rechStatus(r);
  let to = null;
  if (R.checked && !R.open && ["eingegangen", "in Prüfung"].includes(st)) to = { Status: "geprüft", Geprueft_am: todayS() };
  else if (R.open && st === "geprüft") to = { Status: "in Prüfung" };
  else if (R.checked && st === "eingegangen") to = { Status: "in Prüfung" };
  if (to) { await apply([["UpdateRecord", T.rech, r.id, to]], { refresh: false }); Object.assign(r, to); }
}

ACT.selRech = async el => { await flushAll(); rechSel = Number(el.dataset.id); renderAll(); $("stage").scrollTop = 0; };

ACT.rechWieFirma = async () => {
  const r = byId(db.rech, rechSel); if (!r) return;
  const R = computeRech(r), todo = R.rows.filter(x => x.p && x.qf !== null && x.qg === null);
  if (!todo.length) return;
  await apply(todo.map(x => ["UpdateRecord", T.rmengen, x.m.id, { Menge_geprueft: x.qf }]), { refresh: false });
  todo.forEach(x => { x.m.Menge_geprueft = x.qf; });
  await statusAfterEdit(r);
  renderAll(); toast(`${todo.length} ${todo.length === 1 ? "Menge" : "Mengen"} wie Firma übernommen.`);
};

// Neue Rechnung: Kopf abfragen, Aufgabe im Logbuch zum Ende der Prüffrist
ACT.newRech = () => {
  const l = lv(), w = winnerOf(l.id); if (!w) { toast("Erst den Zuschlag erteilen."); return; }
  const list = lvRechs(l.id), nr = Math.max(0, ...list.map(x => num(x.Lfd_Nr))) + 1;
  dialog(`<h2>Rechnung erfassen</h2><p class="muted small">${esc(lvLabel(l))} · ${esc(firmName(w))}</p>
    <div class="grid2"><label class="fld"><span>Art</span><select name="Art">${RECH_ART.map(a => `<option ${a === "Abschlag" ? "selected" : ""}>${a}</option>`).join("")}</select></label>
    <label class="fld"><span>Laufende Nr.</span><input name="Lfd_Nr" value="${nr}" inputmode="numeric"></label></div>
    <div class="grid2"><label class="fld"><span>Rechnungsnummer der Firma</span><input name="Nummer_Firma" autocomplete="off"></label>
    <label class="fld"><span>Summe lt. Firma netto €</span><input name="Summe_lt_Firma" inputmode="decimal"></label></div>
    <div class="grid2"><label class="fld"><span>Rechnungsdatum</span><input type="date" name="Rechnungsdatum"></label>
    <label class="fld"><span>Eingang</span><input type="date" name="Eingang" value="${dateInput(todayS())}"></label></div>
    <label class="fld"><span>Leistung bis</span><input type="date" name="Leistung_bis"></label>
    <p class="muted small">Eine zurückgewiesene Rechnung kommt korrigiert mit derselben laufenden Nummer neu herein.</p>
    <div class="dlg-btns"><button value="cancel" class="btn">Abbrechen</button><button value="ok" class="btn p">Erfassen</button></div>`,
  { onOpen: f => f.Nummer_Firma.focus(), onSubmit: async fd => {
    const rec = { LV: l.id, Angebot: w.id, Lfd_Nr: num(fd.get("Lfd_Nr")) || nr, Art: fd.get("Art"), Nummer_Firma: fd.get("Nummer_Firma").trim(),
      Summe_lt_Firma: fd.get("Summe_lt_Firma").trim() ? parseDe(fd.get("Summe_lt_Firma")) : null,
      Rechnungsdatum: fromDateInput(fd.get("Rechnungsdatum")), Eingang: fromDateInput(fd.get("Eingang")) || todayS(),
      Leistung_bis: fromDateInput(fd.get("Leistung_bis")), Status: "eingegangen" };
    const res = await apply([["AddRecord", T.rech, null, rec]]);
    const r = byId(db.rech, newId(res));
    rechSel = r.id;
    await apply([["AddRecord", T.log, null, { Projekt: refId(l.Projekt) || 0, LV: l.id, Art: "Aufgabe", Titel: rechTask(r), Notiz: [r.Nummer_Firma ? "Rechnung " + r.Nummer_Firma : "", hasVal(r.Summe_lt_Firma) ? fmtMoney(r.Summe_lt_Firma) + " € netto lt. Firma" : ""].filter(Boolean).join(" · "), Faellig: pruefFrist(r), Erledigt: false, Angelegt: nowSec() }]]);
    renderAll(); toast(`${rechLabel(r)} erfasst. Im Logbuch steht die Aufgabe bis ${fmtDay(pruefFrist(r), false)}.`, 4500);
  } });
};

// offene Aufgabe „AR 3 … prüfen“ im Logbuch abhaken
function closeTaskActs(r, note) {
  const t = db.log.find(x => x.Art === "Aufgabe" && !isTrue(x.Erledigt) && refId(x.LV) === refId(r.LV) && x.Titel === rechTask(r));
  return t ? [["UpdateRecord", T.log, t.id, { Erledigt: true, Datum: todayS(), Notiz: [t.Notiz, note].filter(Boolean).join(" · ") }]] : [];
}

ACT.freeRech = async () => {
  const r = byId(db.rech, rechSel); if (!r) return;
  const R = computeRech(r), l = lv();
  if (!await confirmBox(`${rechLabel(r)} freigeben?\n\nZahlbetrag ${fmtMoney(R.zahl)} € brutto${R.skonto ? ` (mit Skonto ${fmtMoney(R.zahl - R.skonto)} €)` : ""}.\nDie Freigabe geht an den Bauherrn. Danach lässt sich die Rechnung nicht mehr ändern, die Freigabe aber zurücknehmen.`, "Freigeben")) return;
  const acts = [["UpdateRecord", T.rech, r.id, { Status: "freigegeben", Freigegeben_am: todayS(), Freigegeben_Betrag: R.zahl, Geprueft_am: r.Geprueft_am || todayS() }],
    ...closeTaskActs(r, "freigegeben"),
    logAction(l, `Freigabe ${rechLabel(r)} ${shortName(R.b)}`, `${fmtMoney(R.zahl)} € brutto zur Zahlung · geprüft netto ${fmtMoney(R.netto)} €`)];
  await apply(acts); renderAll();
  toast(`${rechLabel(r)} freigegeben. Der Prüfvermerk lässt sich jetzt drucken.`, 4500);
};
ACT.unfreeRech = async () => {
  const r = byId(db.rech, rechSel); if (!r) return;
  const later = lvRechs().filter(x => x !== r && num(x.Lfd_Nr) > num(r.Lfd_Nr) && rechStatus(x) === "freigegeben");
  if (later.length) { toast(`Erst die Freigabe von ${later.map(rechLabel).join(", ")} zurücknehmen.`, 4500); return; }
  if (!await confirmBox(`Freigabe von ${rechLabel(r)} zurücknehmen? Die Rechnung lässt sich dann wieder bearbeiten.`, "Zurücknehmen")) return;
  await apply([["UpdateRecord", T.rech, r.id, { Status: "geprüft", Freigegeben_am: null, Freigegeben_Betrag: null }]]); renderAll();
};
ACT.rejectRech = () => {
  const r = byId(db.rech, rechSel); if (!r) return;
  dialog(`<h2>${esc(rechLabel(r))} zurückweisen</h2><p class="muted small">Ist eine Rechnung nicht prüfbar, geht sie mit Begründung an die Firma zurück. Die korrigierte Fassung wird mit derselben laufenden Nummer neu erfasst.</p>
    <label class="fld"><span>Begründung</span><textarea name="Grund" rows="3" required>${esc(r.Bemerkung || "")}</textarea></label>
    <div class="dlg-btns"><button value="cancel" class="btn">Abbrechen</button><button value="ok" class="btn danger">Zurückweisen</button></div>`,
  { onOpen: f => f.Grund.focus(), onSubmit: async fd => {
    const g = fd.get("Grund").trim();
    await apply([["UpdateRecord", T.rech, r.id, { Status: "zurückgewiesen", Bemerkung: g }], ...closeTaskActs(r, "zurückgewiesen"),
      logAction(lv(), `${rechLabel(r)} ${shortName(byId(db.angebote, refId(r.Angebot)))} zurückgewiesen`, g)]);
    renderAll();
  } });
};
ACT.delRech = async () => {
  const r = byId(db.rech, rechSel); if (!r) return;
  if (!await confirmBox(`${rechLabel(r)} mit allen Mengen löschen?`, "Löschen", true)) return;
  const ids = db.rmengen.filter(x => refId(x.Rechnung) === r.id).map(x => x.id);
  await apply([...(ids.length ? [["BulkRemoveRecord", T.rmengen, ids]] : []), ["RemoveRecord", T.rech, r.id], ...closeTaskActs(r, "Rechnung gelöscht")]);
  rechSel = null; renderAll();
};

// ------------------------------------------------------
// PRÜFVERMERK (A4, Druckvorschau)
// ------------------------------------------------------
ACT.printPruef = () => {
  const r = byId(db.rech, rechSel); if (!r) return;
  const R = computeRech(r), l = R.l, pr = projectOf(l), firm = R.b ? byId(db.firmen, refId(R.b.Firma)) : null;
  const kv = (a, b) => `<td>${esc(a)}</td><td><b>${esc(b || "–")}</b></td>`;
  const zahlText = R.skonto ? `${fmtMoney(R.zahl)} € (mit Skonto ${fmtMoney(R.zahl - R.skonto)} €${R.skontoBis ? " bei Zahlung bis " + fmtDayY(R.skontoBis) : ""})` : `${fmtMoney(R.zahl)} €`;
  const h = `<section class="pv">${officeHead()}
    <div class="pvh"><h2>Prüfvermerk ${esc(RART_LANG[rechArt(r)])}${rechArt(r) === "Schluss" ? "" : " " + esc(r.Lfd_Nr || "")}</h2>
      <div>${r.Geprueft_am ? "geprüft " + fmtDayY(r.Geprueft_am) : "Stand " + today()}${pruefFrist(r) ? "<br>Prüffrist bis " + fmtDayY(pruefFrist(r)) : ""}</div></div>
    <table class="kv"><tbody>
      <tr>${kv("Bauvorhaben", [pr?.Projektnummer, projLabel(pr)].filter(Boolean).join(" · "))}${kv("Bauherr", pr?.Bauherr)}</tr>
      <tr>${kv("Leistung", lvLabel(l))}${kv("Firma", firm?.Name)}</tr>
      <tr>${kv("Rechnung", [r.Nummer_Firma, r.Rechnungsdatum ? "vom " + fmtDayY(r.Rechnungsdatum) : ""].filter(Boolean).join(" "))}${kv("Eingang", fmtDayY(r.Eingang))}</tr>
      <tr>${kv("Summe lt. Firma", hasVal(r.Summe_lt_Firma) ? fmtMoney(r.Summe_lt_Firma) + " € netto" : "")}${kv("Leistung bis", fmtDayY(r.Leistung_bis))}</tr>
    </tbody></table>
    <table class="calc"><tbody>${rechenZeilen(R).map(([t, v, c]) => `<tr class="${c || ""}"><td>${esc(t)}</td><td>${v < 0 ? "− " + fmtMoney(-v) : fmtMoney(v)} €</td></tr>`).join("")}</tbody></table>
    ${R.kuerz.length ? `<h3>Kürzungen gegenüber der Rechnung</h3><table class="ps kz"><thead><tr><th>OZ</th><th>Leistung</th><th>lt. Firma</th><th>geprüft</th><th>€</th><th style="text-align:left">Grund</th></tr></thead><tbody>
      ${R.kuerz.map(x => `<tr><td>${esc(x.p.Positionsnummer)}</td><td>${esc(x.p.Kurztext)}</td><td>${fmtQty(x.qf)}</td><td>${fmtQty(x.qg)}</td><td>− ${fmtMoney(x.kz)}</td><td style="text-align:left">${esc(x.grund)}</td></tr>`).join("")}</tbody></table>` : ""}
    <p class="note">${isKum(r) ? "Alle Mengen kumuliert seit Beginn." : "Einzelrechnung: nur die Leistung dieser Rechnung."} Einheitspreise laut Auftrag${R.b?.Eingang ? " (Angebot vom " + fmtDayY(R.b.Eingang) + ")" : ""}.</p>
    <div class="frei">Sachlich und rechnerisch richtig. Zur Zahlung freigegeben: <b>${zahlText}</b></div>
    <div class="sign"><div>Datum, Unterschrift Bauleitung</div><div>Datum, Unterschrift Bauherr</div></div></section>`;
  openPrint(`Prüfvermerk ${rechLabel(r)} · ${lvLabel(l)}`, `<style>${PRUEF_CSS}</style>${h}`, { foot: `${projLabel(pr)} · ${lvLabel(l)} · Prüfvermerk ${rechLabel(r)}` });
};
const PRUEF_CSS = `.pv .office{display:flex;justify-content:space-between;align-items:flex-start;font-size:8pt;color:#444}.pv .office img{max-height:14mm;max-width:55mm}
.pv .sign{margin-top:14mm;break-inside:avoid}.pv .frei{break-inside:avoid}
.pv .pvh{display:flex;justify-content:space-between;align-items:flex-end;border-top:1.2pt solid #111;margin-top:4mm;padding-top:3mm}
.pv .pvh h2{font-size:17pt;font-weight:400;margin:0}.pv .pvh div{text-align:right;font-size:8.5pt;color:#555}
.pv table.kv{width:100%;margin:4mm 0;border-collapse:collapse;font-size:9pt}.pv table.kv td{padding:.8mm 0;vertical-align:top;width:25%}.pv table.kv td:nth-child(odd){color:#555}
.pv table.calc{width:100%;border-collapse:collapse;border-top:.6pt solid #111;font-size:10pt}.pv table.calc td{padding:1.2mm 1.5mm;border-bottom:.3pt solid #ccc}
.pv table.calc td:last-child{text-align:right;font-family:"JetBrains Mono",Menlo,monospace}.pv table.calc tr.s td{border-bottom:.6pt solid #111}
.pv table.calc tr.z td{font-size:12.5pt;border-top:1.2pt solid #111;border-bottom:1.2pt solid #111;padding:2.4mm 1.5mm}
.pv h3{font-size:8pt;letter-spacing:.08em;text-transform:uppercase;font-weight:500;margin:6mm 0 1mm}
.pv .note{font-size:8pt;color:#555;margin:3mm 0}.pv .frei{border:.6pt solid #111;padding:3mm 4mm;margin:4mm 0 0;font-size:10pt}`;
