// ======================================================
// BÜRO-APP · Logbuch: Eingabe, offene Aufgaben, Verlauf, Timer
// ======================================================
"use strict";

// ------------------------------------------------------
// SCHNELLEINGABE
//   „Bauherr anrufen morgen“        → Aufgabe, fällig morgen
//   „Notiz: Sockel prüfen“          → Notiz
//   „1,5h Baustelle“ · „8–9:30 …“   → Zeit, gleich erledigt
//   „… LV 02“                       → mit LV 02 verknüpft
// ------------------------------------------------------
const WD_WORDS = { mo: 1, montag: 1, di: 2, dienstag: 2, mi: 3, mittwoch: 3, do: 4, donnerstag: 4, fr: 5, freitag: 5, sa: 6, samstag: 6, so: 0, sonntag: 0 };
function parseQuick(text) {
  let s = " " + String(text || "").trim() + " ";
  const out = { art: "Aufgabe", titel: "", faellig: null, datum: null, von: "", bis: "", dauer: 0, lv: null };
  const cut = re => { const m = re.exec(s); if (m) s = s.replace(m[0], " "); return m; };

  if (cut(/^\s*(notiz|n)\s*:\s*/i)) out.art = "Notiz";
  // Zeitraum 8–9:30 / 13:00-14:30
  let m = cut(/\s(\d{1,2}(?::\d{2})?)\s*[–-]\s*(\d{1,2}(?::\d{2})?)(?:\s*uhr)?(?=\s)/i);
  if (m && normTime(m[1]) && normTime(m[2])) { out.von = normTime(m[1]); out.bis = normTime(m[2]); out.dauer = spanH(out.von, out.bis); out.art = "Zeit"; }
  // Dauer 1,5h / 1:30h / 90 min
  m = cut(/\s(\d+(?:[.,]\d+)?|\d+:\d{2})\s*(h|std|stunden?|min|m)(?=\s)/i);
  if (m) { const u = m[2].toLowerCase(); const v = u.startsWith("m") ? parseDauer(m[1] + "m") : parseDauer(m[1]); if (v > 0) { out.dauer = v; out.art = "Zeit"; } }
  // LV 02
  m = /\s(?:#)?lv\s*0*(\d{1,3})(?=\s)/i.exec(s);
  if (m) { const l = lvsOf(ui.projId).find(x => Number(x.LV_Nummer) === Number(m[1])); if (l) { out.lv = l.id; s = s.replace(m[0], " "); } }
  // Datum
  let day = null;
  m = cut(/\s(heute|morgen|übermorgen|gestern|vorgestern)(?=\s)/i);
  if (m) day = today() + ({ heute: 0, morgen: 1, "übermorgen": 2, gestern: -1, vorgestern: -2 })[m[1].toLowerCase()] * DAY;
  if (day === null) {
    m = cut(/\s(?:am\s+|bis\s+)?(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?=\s)/i);
    if (m) {
      let y = m[3] ? +m[3] : new Date().getFullYear(); if (y < 100) y += 2000;
      day = Date.UTC(y, +m[2] - 1, +m[1]) / 1000;
      if (!m[3] && day < today() - 60 * DAY) day = Date.UTC(y + 1, +m[2] - 1, +m[1]) / 1000;
    }
  }
  if (day === null) {
    m = cut(/\s(?:am\s+|bis\s+)?(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|mo|di|mi|do|fr|sa|so)\.?(?=\s)/i);
    if (m) { const want = WD_WORDS[m[1].toLowerCase()], t = today(); let diff = (want - dOf(t).getUTCDay() + 7) % 7; if (diff === 0) diff = 7; day = t + diff * DAY; }
  }
  if (out.art === "Zeit") out.datum = day ?? today();
  else if (out.art === "Aufgabe") out.faellig = day;
  else out.datum = day ?? today();
  out.titel = s.replace(/\s+/g, " ").trim().replace(/^[-–:,]\s*/, "");
  return out;
}
function quickHint(p) {
  if (!p.titel && !p.dauer) return `<span class="muted">Mit Datum („morgen“, „Fr“, „04.12.“) wird es eine Aufgabe mit Frist. „1,5h …“ oder „8–9:30 …“ bucht Zeit. „Notiz: …“ ist eine Notiz.</span>`;
  const bits = [`<b>${p.art}</b>`];
  if (p.faellig) bits.push("fällig " + fmtDay(p.faellig));
  if (p.art === "Zeit") bits.push(fmtDay(p.datum) + (p.von ? ` ${p.von}–${p.bis}` : ""), fmtH(p.dauer) + " h");
  if (p.lv) bits.push(lvLabel(byId(db.lvs, p.lv)));
  return "wird: " + bits.join(" · ");
}
async function addQuick(text) {
  const p = parseQuick(text);
  if (!p.titel) { toast(p.art === "Zeit" ? "Bitte noch dazuschreiben, was gemacht wurde." : "Bitte einen Text eingeben."); return false; }
  const rec = { Projekt: ui.projId, Art: p.art, Titel: p.titel, Erledigt: p.art !== "Aufgabe", Angelegt: nowSec() };
  if (p.faellig) rec.Faellig = p.faellig;
  if (p.datum) rec.Datum = p.datum;
  if (p.von) { rec.Von = p.von; rec.Bis = p.bis; }
  if (p.dauer) rec.Dauer = Math.round(p.dauer * 100) / 100;
  if (p.lv && has[T.lvs]) rec.LV = p.lv;
  await apply([["AddRecord", T.log, null, rec]]);
  return true;
}

// ------------------------------------------------------
// TIMER: läuft immer nur einer. Stopp addiert die Zeit zur Dauer der Aufgabe.
// ------------------------------------------------------
function stopActions(r) {
  if (!r || !isRunning(r)) return [];
  const start = num(r.Timer_Start) * 1000;
  const upd = { Timer_Start: null, Dauer: Math.round((num(r.Dauer) + elapsedH(r)) * 100) / 100 };
  if (!r.Von) upd.Von = clock(start);
  upd.Bis = clock(Date.now());
  if (!r.Datum) upd.Datum = localDay(start);
  return [["UpdateRecord", T.log, r.id, upd]];
}
ACT.timer = async el => {
  const r = byId(db.log, Number(el.dataset.id)); if (!r) return;
  if (isRunning(r)) { await apply(stopActions(r)); toast(`Gestoppt. ${fmtH(byId(db.log, r.id)?.Dauer)} h auf „${r.Titel}“.`); return; }
  await apply([...stopActions(running()), ["UpdateRecord", T.log, r.id, { Timer_Start: nowSec() }]]);
};
ACT.stopRunning = async () => { const r = running(); if (r) await apply(stopActions(r)); };

// ------------------------------------------------------
// ABHAKEN: aus der Aufgabe wird ein Zeiteintrag
// ------------------------------------------------------
ACT.check = el => { ui.ask = Number(el.dataset.id); renderAll(); setTimeout(() => $("askDauer")?.select(), 30); };
ACT.askCancel = () => { ui.ask = null; renderAll(); };
async function bookAsk(withTime) {
  const r = byId(db.log, ui.ask); if (!r) return;
  const upd = { Erledigt: true, Timer_Start: null, Datum: num(r.Datum) || today() };
  if (withTime) {
    const von = normTime($("askVon")?.value), bis = normTime($("askBis")?.value);
    let h = parseDauer($("askDauer")?.value);
    if (von && bis) { upd.Von = von; upd.Bis = bis; if (!(h > 0)) h = spanH(von, bis); }
    if (!(h >= 0)) { toast("Dauer bitte als 1:30 oder 1,5 eingeben."); return; }
    upd.Dauer = Math.round(h * 100) / 100;
    if (!upd.Von && isRunning(r)) { upd.Von = r.Von || clock(num(r.Timer_Start) * 1000); upd.Bis = clock(Date.now()); }
  } else upd.Dauer = 0;
  ui.ask = null;
  await apply([["UpdateRecord", T.log, r.id, upd]]);
}
ACT.askBook = () => bookAsk(true);
ACT.askNoTime = () => bookAsk(false);
ACT.reopen = async el => { await apply([["UpdateRecord", T.log, Number(el.dataset.id), { Erledigt: false }]]); };

// ------------------------------------------------------
// BEARBEITEN
// ------------------------------------------------------
ACT.edit = el => openEntry(byId(db.log, Number(el.dataset.id)));
function openEntry(r) {
  if (!r) return;
  const lvOpts = has[T.lvs] ? `<label class="fld"><span>LV</span><select name="LV"><option value="">–</option>${lvsOf(ui.projId).map(l => `<option value="${l.id}" ${refId(r.LV) === l.id ? "selected" : ""}>${esc(lvLabel(l) + " " + (l.LV_Bezeichnung || ""))}</option>`).join("")}</select></label>` : "";
  dialog(`<h2>Eintrag</h2>
    <div class="seg3">${ARTEN.map(a => `<label><input type="radio" name="Art" value="${a}" ${r.Art === a ? "checked" : ""}><span>${a}</span></label>`).join("")}</div>
    <label class="fld"><span>Titel</span><input name="Titel" value="${esc(r.Titel)}" required></label>
    <label class="fld"><span>Notiz</span><textarea name="Notiz" rows="3">${esc(r.Notiz)}</textarea></label>
    <div class="grid2"><label class="fld"><span>Fällig (Aufgabe)</span><input type="date" name="Faellig" value="${dateInput(r.Faellig)}"></label>${lvOpts}</div>
    <div class="grid4"><label class="fld"><span>Datum</span><input type="date" name="Datum" value="${dateInput(r.Datum)}"></label>
      <label class="fld"><span>Von</span><input name="Von" value="${esc(r.Von)}" placeholder="08:00"></label>
      <label class="fld"><span>Bis</span><input name="Bis" value="${esc(r.Bis)}" placeholder="09:30"></label>
      <label class="fld"><span>Dauer</span><input name="Dauer" value="${num(r.Dauer) ? fmtH(r.Dauer) : ""}" placeholder="1:30"></label></div>
    <label class="chk"><input type="checkbox" name="Erledigt" ${isTrue(r.Erledigt) ? "checked" : ""}> erledigt</label>
    <div class="dlg-btns"><button value="del" class="btn danger left">Löschen</button><button value="cancel" class="btn">Abbrechen</button><button value="ok" class="btn p">Speichern</button></div>`,
  { onSubmit: async (fd, v) => {
      if (v === "del") { if (!(await confirmBox(`„${r.Titel}“ löschen?`, "Löschen"))) return false; await apply([["RemoveRecord", T.log, r.id]]); return; }
      const von = normTime(fd.get("Von")), bis = normTime(fd.get("Bis"));
      if (von === null || bis === null) { toast("Zeit bitte als 08:00 eingeben."); return false; }
      let h = parseDauer(fd.get("Dauer"));
      if (!fd.get("Dauer") && von && bis) h = spanH(von, bis);
      if (!(h >= 0)) { toast("Dauer bitte als 1:30 oder 1,5 eingeben."); return false; }
      const upd = { Art: fd.get("Art") || "Aufgabe", Titel: String(fd.get("Titel")).trim(), Notiz: fd.get("Notiz"),
        Faellig: fromDateInput(fd.get("Faellig")), Datum: fromDateInput(fd.get("Datum")), Von: von, Bis: bis,
        Dauer: Math.round(h * 100) / 100, Erledigt: fd.get("Erledigt") === "on" || fd.get("Art") === "Zeit" };
      if (has[T.lvs] && fd.has("LV")) upd.LV = Number(fd.get("LV")) || 0;
      await apply([["UpdateRecord", T.log, r.id, upd]]);
    } });
}

// ------------------------------------------------------
// DARSTELLUNG
// ------------------------------------------------------
const FILTERS = [["alles", "Alles"], ["aufgaben", "Aufgaben"], ["zeit", "Zeit"], ["notizen", "Notizen"]];
ACT.filter = el => { ui.filter = el.dataset.f; renderAll(); };

function openRow(r) {
  const run = isRunning(r), f = num(r.Faellig), late = f && f < today();
  const when = f ? (f === today() ? "heute" : late ? "seit " + fmtDay(f, false) : fmtDay(f)) : "";
  const lv = byId(db.lvs, refId(r.LV));
  if (ui.ask === r.id) {
    const pre = num(r.Dauer) + elapsedH(r);
    return `<div class="r ask"><span class="c x"></span><div class="n">${esc(r.Titel)}<small>Erledigt. Wie lange hat es gedauert?</small></div>
      <div class="askf"><input id="askDauer" value="${pre ? fmtH(pre) : ""}" placeholder="1:30"><span>oder</span><input id="askVon" placeholder="von" value="${esc(r.Von || "")}"><input id="askBis" placeholder="bis"></div>
      <div class="askb"><button class="btn p" data-act="askBook">Als Zeit buchen</button><button class="btn" data-act="askNoTime">ohne Zeit</button><button class="btn" data-act="askCancel">✕</button></div></div>`;
  }
  return `<div class="r ${run ? "run" : ""}">
    <button class="c" data-act="check" data-id="${r.id}" title="Erledigt"></button>
    <div class="n" data-act="edit" data-id="${r.id}">${esc(r.Titel)}${run ? `<small>läuft seit ${clock(num(r.Timer_Start) * 1000)}</small>` : r.Notiz ? `<small>${esc(r.Notiz.split("\n")[0])}</small>` : ""}</div>
    <span class="lv">${esc(lvLabel(lv))}</span>
    <span class="w ${late ? "late" : ""}">${when}</span>
    <span class="d" ${run ? `data-tick="${num(r.Timer_Start)}" data-base="${num(r.Dauer)}"` : ""}>${run || num(r.Dauer) ? fmtH(num(r.Dauer) + elapsedH(r)) : ""}</span>
    <button class="tp" data-act="timer" data-id="${r.id}" title="${run ? "Stopp" : "Zeit messen"}">${run ? "■" : "▶"}</button></div>`;
}
function logRow(r) {
  const lv = byId(db.lvs, refId(r.LV));
  const ic = r.Art === "Notiz" ? ["·", ""] : r.Art === "Zeit" ? ["h", "z"] : ["✓", "z"];
  const t = r.Von ? r.Von : num(r.Angelegt) && !r.Datum ? clock(num(r.Angelegt) * 1000) : "";
  const sub = [r.Art === "Aufgabe" ? "Aufgabe erledigt" : r.Art, lvLabel(lv), r.Von && r.Bis ? `${r.Von}–${r.Bis}` : "", r.Notiz ? r.Notiz.split("\n")[0] : ""].filter(Boolean).join(" · ");
  return `<div class="lg" data-act="edit" data-id="${r.id}"><span class="dt">${fmtDay(dayOf(r))} ${t}</span><span class="ic ${ic[1]}">${ic[0]}</span>
    <div>${esc(r.Titel)}<small>${esc(sub)}</small></div><span class="d">${num(r.Dauer) ? fmtH(r.Dauer) : ""}</span></div>`;
}

SCREENS.log = () => {
  const all = logOf(ui.projId);
  const open = all.filter(isOpen).sort((a, b) => (num(a.Faellig) || 9e12) - (num(b.Faellig) || 9e12) || num(a.Angelegt) - num(b.Angelegt));
  let hist = all.filter(r => !isOpen(r));
  if (ui.filter === "zeit") hist = hist.filter(r => num(r.Dauer) > 0);
  if (ui.filter === "notizen") hist = hist.filter(r => r.Art === "Notiz");
  if (ui.filter === "aufgaben") hist = hist.filter(r => r.Art === "Aufgabe");
  hist.sort((a, b) => dayOf(b) - dayOf(a) || (minutes(b.Von) ?? 0) - (minutes(a.Von) ?? 0) || num(b.Angelegt) - num(a.Angelegt));
  // Verlauf nach Kalenderwochen
  let histHtml = "", wk = null;
  for (const r of hist) {
    const w = weekStart(dayOf(r));
    if (w !== wk) {
      wk = w;
      const h = sumH(all, w, w + 7 * DAY);
      histHtml += `<div class="cap"><b>KW ${isoWeek(w)} · ${fmtDay(w, false)}–${fmtDay(w + 6 * DAY, false)}</b><span>${h ? fmtH(h) + " h" : ""}</span></div>`;
    }
    histHtml += logRow(r);
  }
  const showOpen = ui.filter === "alles" || ui.filter === "aufgaben";
  const ws = weekStart(today());
  return {
    title: "Logbuch",
    head: `<div class="tabs">${FILTERS.map(([k, l]) => `<button class="${ui.filter === k ? "on" : ""}" data-act="filter" data-f="${k}">${l}</button>`).join("")}</div>`,
    body: `<div class="inp"><span class="pl">+</span><input id="qi" autocomplete="off" placeholder="Was ist passiert oder was ist zu tun?"><span class="k">Enter</span></div>
      <div class="hint" id="qh">${quickHint(parseQuick(""))}</div>
      ${showOpen ? `<div class="cap"><b>Offen</b><span>${open.length} · fällig</span></div>
      ${open.map(openRow).join("") || `<div class="none">Nichts offen.</div>`}` : ""}
      ${histHtml || `<div class="cap"><b>Verlauf</b><span></span></div><div class="none">Noch keine Einträge.</div>`}`,
    foot: `<div><div class="lab">Diese Woche</div><div class="v">${fmtHd(sumH(all, ws, ws + 7 * DAY))}</div></div>
      <div><div class="lab">Projekt gesamt</div><div class="v">${fmtHd(sumH(all))}</div></div><span></span>
      <button data-act="print" data-kind="tagebuch">Bautagebuch drucken</button><button class="p" data-act="print" data-kind="stunden">Stundenliste drucken</button>`
  };
};

// Eingabefeld: Hinweis live, Enter speichert
document.addEventListener("input", e => { if (e.target.id === "qi") $("qh").innerHTML = quickHint(parseQuick(e.target.value)); });
document.addEventListener("keydown", async e => {
  if (e.key === "Escape" && ui.ask && !$("dlg").open) { ACT.askCancel(); return; }
  if (e.key !== "Enter") return;
  if (e.target.id === "qi") {
    e.preventDefault();
    const v = e.target.value; if (!v.trim()) return;
    e.target.disabled = true;
    try { if (await addQuick(v)) { renderAll(); $("qi")?.focus(); } }
    finally { const q = $("qi"); if (q) q.disabled = false; }
  } else if (["askDauer", "askVon", "askBis"].includes(e.target.id)) { e.preventDefault(); bookAsk(true); }
});
