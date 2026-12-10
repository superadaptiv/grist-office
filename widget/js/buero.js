// ======================================================
// LV-APP · Logbuch: Eingabe, offene Aufgaben, Verlauf, Timer
// (früher eigene Büro-App, seit 1.2.0 Teil der LV-App)
// ======================================================
"use strict";

// ------------------------------------------------------
// DATUM UND DAUER (Grist: Date = Sekunden ab 1970, Mitternacht UTC)
// ------------------------------------------------------
const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const DAY = 86400;
const ARTEN = ["Aufgabe", "Notiz", "Zeit"];
const nowSec = () => Math.floor(Date.now() / 1000);
function localDay(ms = Date.now()) { const d = new Date(ms); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 1000; }
const todayS = () => localDay();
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
function fmtH(h) { const m = Math.round(num(h) * 60); return `${Math.floor(m / 60)}:${two(m % 60)}`; }
const fmtHd = h => num(h).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + " h";
const fmtSec = h => { const s = Math.round(h * 3600); return `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };
// "1:30" · "1,5" · "1.5h" · "90m" → Stunden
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
  const m = /^(\d{1,2})(?::|\.)?(\d{2})?$/.exec(s);
  if (!m) return null;
  const h = +m[1], mi = m[2] ? +m[2] : 0;
  return h < 24 && mi < 60 ? `${two(h)}:${two(mi)}` : null;
}
const minutes = t => { const m = /^(\d{2}):(\d{2})$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };
function spanH(von, bis) { const a = minutes(von), b = minutes(bis); return a === null || b === null ? 0 : ((b - a + 1440) % 1440) / 60; }

// Ereignis aus dem LV als Notiz ins Logbuch (Ausschreibung gestartet, Zuschlag)
const logAction = (l, titel, notiz = "") => ["AddRecord", T.log, null, { Projekt: refId(l?.Projekt) || 0, LV: l?.id || 0, Art: "Notiz", Titel: titel, Notiz: notiz, Erledigt: true, Datum: todayS(), Angelegt: nowSec() }];

// ------------------------------------------------------
// ABFRAGEN
// ------------------------------------------------------
const lvShort = l => l ? `LV ${l.LV_Nummer || "?"}` : "";
// „2601-ABC Anbau Musterstraße 1“ für Hinweise und die graue Zeile unter fremden Aufgaben
const projShort = p => p ? [projCode(p), p.Projektname].filter((x, i, a) => x && a.indexOf(x) === i).join(" ") : "";
const logOf = pid => db.log.filter(r => refId(r.Projekt) === pid);
const lvsOf = pid => db.lvs.filter(l => refId(l.Projekt) === pid).sort((a, b) => String(a.LV_Nummer || "").localeCompare(String(b.LV_Nummer || ""), "de", { numeric: true }));
const isOpen = r => r.Art === "Aufgabe" && !isTrue(r.Erledigt);
const isRunning = r => num(r.Timer_Start) > 0;
const running = () => db.log.find(isRunning) || null;
const elapsedH = r => isRunning(r) ? Math.max(0, nowSec() - num(r.Timer_Start)) / 3600 : 0;
const hoursOf = r => (isOpen(r) ? 0 : num(r.Dauer));
const dayOf = r => num(r.Datum) || (num(r.Angelegt) ? localDay(num(r.Angelegt) * 1000) : 0);
function sumH(list, from = null, to = null) {
  return list.reduce((s, r) => { const d = dayOf(r); return (from === null || (d >= from && d < to)) ? s + hoursOf(r) : s; }, 0);
}

// ------------------------------------------------------
// SCHNELLEINGABE
//   „Bauherr anrufen morgen“        → Aufgabe, fällig morgen
//   „Notiz: Sockel prüfen“          → Notiz
//   „1,5h Baustelle“ · „8–9:30 …“   → Zeit, gleich erledigt
//   „… LV 02“                       → mit LV 02 verknüpft
//   „2602 Statik anfragen Fr“       → für Projekt 2602 (Nummer oder Nummer-ID vorne)
// ------------------------------------------------------
const WD_WORDS = { mo: 1, montag: 1, di: 2, dienstag: 2, mi: 3, mittwoch: 3, do: 4, donnerstag: 4, fr: 5, freitag: 5, sa: 6, samstag: 6, so: 0, sonntag: 0 };
function parseQuick(text) {
  let s = " " + String(text || "").trim() + " ";
  const out = { art: "Aufgabe", titel: "", faellig: null, datum: null, von: "", bis: "", dauer: 0, lv: null, proj: ui.target || project()?.id };
  const cut = re => { const m = re.exec(s); if (m) s = s.replace(m[0], " "); return m; };

  // Projekt als erstes Wort: „2602 …“ oder „2602-ABC …“
  let m = /^\s*(\S+)\s/.exec(s);
  const w = m && m[1].toLowerCase();
  const pn = w && db.projekte.find(p => [p.Projektnummer, projCode(p)].some(x => x && String(x).trim().toLowerCase() === w));
  if (pn) { out.proj = pn.id; s = s.replace(m[0], " "); }

  if (cut(/^\s*(notiz|n)\s*:\s*/i)) out.art = "Notiz";
  // Zeitraum 8–9:30 / 13:00-14:30
  m = cut(/\s(\d{1,2}(?::\d{2})?)\s*[–-]\s*(\d{1,2}(?::\d{2})?)(?:\s*uhr)?(?=\s)/i);
  if (m && normTime(m[1]) && normTime(m[2])) { out.von = normTime(m[1]); out.bis = normTime(m[2]); out.dauer = spanH(out.von, out.bis); out.art = "Zeit"; }
  // Dauer 1,5h / 1:30h / 90 min
  m = cut(/\s(\d+(?:[.,]\d+)?|\d+:\d{2})\s*(h|std|stunden?|min|m)(?=\s)/i);
  if (m) { const u = m[2].toLowerCase(); const v = u.startsWith("m") ? parseDauer(m[1] + "m") : parseDauer(m[1]); if (v > 0) { out.dauer = v; out.art = "Zeit"; } }
  // LV 02
  m = /\s(?:#)?lv\s*0*(\d{1,3})(?=\s)/i.exec(s);
  if (m) { const l = lvsOf(out.proj).find(x => Number(x.LV_Nummer) === Number(m[1])); if (l) { out.lv = l.id; s = s.replace(m[0], " "); } }
  // Datum
  let day = null;
  m = cut(/\s(heute|morgen|übermorgen|gestern|vorgestern)(?=\s)/i);
  if (m) day = todayS() + ({ heute: 0, morgen: 1, "übermorgen": 2, gestern: -1, vorgestern: -2 })[m[1].toLowerCase()] * DAY;
  if (day === null) {
    m = cut(/\s(?:am\s+|bis\s+)?(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?=\s)/i);
    if (m) {
      let y = m[3] ? +m[3] : new Date().getFullYear(); if (y < 100) y += 2000;
      day = Date.UTC(y, +m[2] - 1, +m[1]) / 1000;
      if (!m[3] && day < todayS() - 60 * DAY) day = Date.UTC(y + 1, +m[2] - 1, +m[1]) / 1000;
    }
  }
  if (day === null) {
    m = cut(/\s(?:am\s+|bis\s+)?(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|mo|di|mi|do|fr|sa|so)\.?(?=\s)/i);
    if (m) { const want = WD_WORDS[m[1].toLowerCase()], t = todayS(); let diff = (want - dOf(t).getUTCDay() + 7) % 7; if (diff === 0) diff = 7; day = t + diff * DAY; }
  }
  if (out.art === "Zeit") out.datum = day ?? todayS();
  else if (out.art === "Aufgabe") out.faellig = day;
  else out.datum = day ?? todayS();
  out.titel = s.replace(/\s+/g, " ").trim().replace(/^[-–:,]\s*/, "");
  return out;
}
// „für 2601-ABC Anbau … ↓“: Klick öffnet die Projektwahl für diesen Eintrag (nur bei mehreren Projekten)
function projHint(p) {
  if (db.projekte.length < 2) return "";
  return `für <span class="pj" data-act="targetMenu">${esc(projShort(byId(db.projekte, p.proj)))} ↓</span>`;
}
function quickHint(p) {
  const ph = projHint(p);
  if (!p.titel && !p.dauer) return (ph ? ph + " · " : "") + `<span class="muted">Mit Datum („morgen“, „Fr“, „04.12.“) wird es eine Aufgabe mit Frist. „1,5h …“ oder „8–9:30 …“ bucht Zeit. „Notiz: …“ ist eine Notiz.</span>`;
  const bits = [`<b>${p.art}</b>`];
  if (ph) bits.push(ph);
  if (p.faellig) bits.push("fällig " + fmtDay(p.faellig));
  if (p.art === "Zeit") bits.push(fmtDay(p.datum) + (p.von ? ` ${p.von}–${p.bis}` : ""), fmtH(p.dauer) + " h");
  if (p.lv) bits.push(lvShort(byId(db.lvs, p.lv)));
  return "wird: " + bits.join(" · ");
}
async function addQuick(text) {
  const p = parseQuick(text);
  if (!p.titel) { toast(p.art === "Zeit" ? "Bitte noch dazuschreiben, was gemacht wurde." : "Bitte einen Text eingeben."); return false; }
  const rec = { Projekt: p.proj, Art: p.art, Titel: p.titel, Erledigt: p.art !== "Aufgabe", Angelegt: nowSec() };
  if (p.faellig) rec.Faellig = p.faellig;
  if (p.datum) rec.Datum = p.datum;
  if (p.von) { rec.Von = p.von; rec.Bis = p.bis; }
  if (p.dauer) rec.Dauer = Math.round(p.dauer * 100) / 100;
  if (p.lv) rec.LV = p.lv;
  await apply([["AddRecord", T.log, null, rec]]);
  ui.target = null;
  if (p.proj !== project()?.id) toast(`${p.art} für ${projShort(byId(db.projekte, p.proj))} gespeichert.`);
  return true;
}

// Projekt für den nächsten Eintrag wählen: kleine Liste unter dem Hinweis, das Eingabefeld bleibt stehen
function closeTargetMenu() { $("tmenu")?.remove(); }
ACT.targetMenu = el => {
  if ($("tmenu")) { closeTargetMenu(); return; }
  const cur = ui.target || project()?.id;
  const all = projSorted(), lauf = all.filter(p => projStatus(p) === "laufend" || p.id === cur);
  const m = document.createElement("div"); m.id = "tmenu"; m.className = "tmenu";
  const r = el.getBoundingClientRect();
  m.style.left = r.left + "px"; m.style.top = (r.bottom + 6) + "px";
  const item = p => `<button class="tmo ${p.id === cur ? "on" : ""}" data-act="pickTarget" data-id="${p.id}"><i>${esc(projCode(p))}</i><span>${esc(projLabel(p))}</span></button>`;
  const draw = q => {
    const ql = q.trim().toLowerCase();
    const list = ql ? all.filter(p => [p.Projektnummer, p.Kuerzel, p.Projektname, p.Bauherr, p.Ort].join(" ").toLowerCase().includes(ql)) : lauf;
    m.querySelector(".tml").innerHTML = list.map(item).join("") || `<div class="tmnone">Kein Projekt gefunden.</div>`;
  };
  m.innerHTML = `<input placeholder="Projekt suchen …" autocomplete="off"><div class="tml"></div>`;
  document.body.appendChild(m);
  const inp = m.querySelector("input");
  inp.addEventListener("input", () => draw(inp.value));
  inp.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); m.querySelector(".tmo")?.click(); }
    if (e.key === "Escape") { closeTargetMenu(); $("qi")?.focus(); }
  });
  draw(""); inp.focus();
};
ACT.pickTarget = el => {
  const id = Number(el.dataset.id);
  ui.target = id === project()?.id ? null : id;
  closeTargetMenu();
  const q = $("qi"); if (!q) return;
  $("qh").innerHTML = quickHint(parseQuick(q.value));
  q.focus();
};
document.addEventListener("mousedown", e => { if ($("tmenu") && !e.target.closest("#tmenu, [data-act=targetMenu]")) closeTargetMenu(); });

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
  const upd = { Erledigt: true, Timer_Start: null, Datum: num(r.Datum) || todayS() };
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
  renderAll();   // sofort neu zeichnen: das Dauerfeld hat noch den Fokus und würde das Nachladen sonst aufhalten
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
  const pid = refId(r.Projekt) || project()?.id;
  const projOpt = db.projekte.length > 1 ? `<label class="fld"><span>Projekt</span><select name="Projekt">${projSorted().map(p => `<option value="${p.id}" ${p.id === pid ? "selected" : ""}>${esc(projShort(p))}</option>`).join("")}</select></label>` : "";
  const lvOpts = `<label class="fld"><span>LV</span><select name="LV"><option value="">–</option>${lvsOf(pid).map(l => `<option value="${l.id}" ${refId(r.LV) === l.id ? "selected" : ""}>${esc(lvLabel(l))}</option>`).join("")}</select></label>`;
  dialog(`<h2>Eintrag</h2>
    <div class="seg3">${ARTEN.map(a => `<label><input type="radio" name="Art" value="${a}" ${r.Art === a ? "checked" : ""}><span>${a}</span></label>`).join("")}</div>
    <label class="fld"><span>Titel</span><input name="Titel" value="${esc(r.Titel)}" required></label>
    ${projOpt}
    <label class="fld"><span>Notiz</span><textarea name="Notiz" rows="3">${esc(r.Notiz)}</textarea></label>
    <div class="grid2"><label class="fld"><span>Fällig (Aufgabe)</span><input type="date" name="Faellig" value="${dateInput(r.Faellig)}"></label>${lvOpts}</div>
    <div class="grid4"><label class="fld"><span>Datum</span><input type="date" name="Datum" value="${dateInput(r.Datum)}"></label>
      <label class="fld"><span>Von</span><input name="Von" value="${esc(r.Von)}" placeholder="08:00"></label>
      <label class="fld"><span>Bis</span><input name="Bis" value="${esc(r.Bis)}" placeholder="09:30"></label>
      <label class="fld"><span>Dauer</span><input name="Dauer" value="${num(r.Dauer) ? fmtH(r.Dauer) : ""}" placeholder="1:30"></label></div>
    <label class="chk"><input type="checkbox" name="Erledigt" ${isTrue(r.Erledigt) ? "checked" : ""}> erledigt</label>
    <div class="dlg-btns"><button value="del" class="btn danger left">Löschen</button><button value="cancel" class="btn">Abbrechen</button><button value="ok" class="btn p">Speichern</button></div>`,
  { onSubmit: async (fd, v) => {
      if (v === "del") { if (!(await confirmBox(`„${r.Titel}“ löschen?`, "Löschen", true))) return false; await apply([["RemoveRecord", T.log, r.id]]); return; }
      const von = normTime(fd.get("Von")), bis = normTime(fd.get("Bis"));
      if (von === null || bis === null) { toast("Zeit bitte als 08:00 eingeben."); return false; }
      let h = parseDauer(fd.get("Dauer"));
      if (!fd.get("Dauer") && von && bis) h = spanH(von, bis);
      if (!(h >= 0)) { toast("Dauer bitte als 1:30 oder 1,5 eingeben."); return false; }
      const upd = { Art: fd.get("Art") || "Aufgabe", Titel: String(fd.get("Titel")).trim(), Notiz: fd.get("Notiz"),
        Faellig: fromDateInput(fd.get("Faellig")), Datum: fromDateInput(fd.get("Datum")), Von: von, Bis: bis,
        Dauer: Math.round(h * 100) / 100, Erledigt: fd.get("Erledigt") === "on" || fd.get("Art") === "Zeit" };
      if (fd.has("LV")) upd.LV = Number(fd.get("LV")) || 0;
      const np = Number(fd.get("Projekt"));
      if (np && np !== pid) {   // in ein anderes Projekt verschoben: LV nur behalten, wenn es dort auch liegt
        upd.Projekt = np;
        if (upd.LV && refId(byId(db.lvs, upd.LV)?.Projekt) !== np) upd.LV = 0;
      }
      await apply([["UpdateRecord", T.log, r.id, upd]]);
    } });
}

// ------------------------------------------------------
// DARSTELLUNG
// ------------------------------------------------------
const FILTERS = [["alles", "Alles"], ["aufgaben", "Aufgaben"], ["zeit", "Zeit"], ["notizen", "Notizen"]];
ACT.filter = el => { ui.filter = el.dataset.f; renderAll(); };
ACT.scope = el => { ui.scope = el.dataset.v; saveUi(); renderAll(); };

function openRow(r) {
  const run = isRunning(r), f = num(r.Faellig), late = f && f < todayS();
  const when = f ? (f === todayS() ? "heute" : late ? "seit " + fmtDay(f, false) : fmtDay(f)) : "";
  const lv = byId(db.lvs, refId(r.LV));
  const pid = refId(r.Projekt), other = pid !== project()?.id ? projShort(byId(db.projekte, pid)) : "";
  const sub = [other, run ? `läuft seit ${clock(num(r.Timer_Start) * 1000)}` : r.Notiz ? r.Notiz.split("\n")[0] : ""].filter(Boolean).map(esc).join(" · ");
  if (ui.ask === r.id) {
    const pre = num(r.Dauer) + elapsedH(r);
    return `<div class="r ask"><span class="c x"></span><div class="n">${esc(r.Titel)}<small>${other ? esc(other) + " · " : ""}Erledigt. Wie lange hat es gedauert?</small></div>
      <div class="askf"><input id="askDauer" value="${pre ? fmtH(pre) : ""}" placeholder="1:30"><span>oder</span><input id="askVon" placeholder="von" value="${esc(r.Von || "")}"><input id="askBis" placeholder="bis"></div>
      <div class="askb"><button class="btn p" data-act="askBook">Als Zeit buchen</button><button class="btn" data-act="askNoTime">ohne Zeit</button><button class="btn" data-act="askCancel">✕</button></div></div>`;
  }
  return `<div class="r ${run ? "run" : ""}">
    <button class="c" data-act="check" data-id="${r.id}" title="Erledigt"></button>
    <div class="n" data-act="edit" data-id="${r.id}">${esc(r.Titel)}${sub ? `<small>${sub}</small>` : ""}</div>
    <span class="lv">${esc(lvShort(lv))}</span>
    <span class="w ${late ? "late" : ""}">${when}</span>
    <span class="d" ${run ? `data-tick="${num(r.Timer_Start)}" data-base="${num(r.Dauer)}"` : ""}>${run || num(r.Dauer) ? fmtH(num(r.Dauer) + elapsedH(r)) : ""}</span>
    <button class="tp" data-act="timer" data-id="${r.id}" title="${run ? "Stopp" : "Zeit messen"}">${run ? "■" : "▶"}</button></div>`;
}
function logRow(r) {
  const lv = byId(db.lvs, refId(r.LV));
  const ic = r.Art === "Notiz" ? ["·", ""] : r.Art === "Zeit" ? ["h", "z"] : ["✓", "z"];
  const t = r.Von ? r.Von : num(r.Angelegt) && !r.Datum ? clock(num(r.Angelegt) * 1000) : "";
  const sub = [r.Art === "Aufgabe" ? "Aufgabe erledigt" : r.Art, lvShort(lv), r.Von && r.Bis ? `${r.Von}–${r.Bis}` : "", r.Notiz ? r.Notiz.split("\n")[0] : ""].filter(Boolean).join(" · ");
  return `<div class="lg" data-act="edit" data-id="${r.id}"><span class="dt">${fmtDay(dayOf(r))} ${t}</span><span class="ic ${ic[1]}">${ic[0]}</span>
    <div>${esc(r.Titel)}<small>${esc(sub)}</small></div><span class="d">${num(r.Dauer) ? fmtH(r.Dauer) : ""}</span></div>`;
}

SCREENS.log = () => {
  const all = logOf(project()?.id);
  const multi = db.projekte.length > 1, alle = multi && ui.scope === "alle";
  const open = (alle ? db.log.filter(r => byId(db.projekte, refId(r.Projekt))) : all).filter(isOpen).sort((a, b) => (num(a.Faellig) || 9e12) - (num(b.Faellig) || 9e12) || num(a.Angelegt) - num(b.Angelegt));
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
  const ws = weekStart(todayS());
  return {
    title: "Logbuch",
    head: `<div class="tabs">${FILTERS.map(([k, l]) => `<button class="${ui.filter === k ? "on" : ""}" data-act="filter" data-f="${k}">${l}</button>`).join("")}</div>`,
    body: `<div class="inp"><span class="pl">+</span><input id="qi" autocomplete="off" placeholder="Was ist passiert oder was ist zu tun?"><span class="k">Enter</span></div>
      <div class="hint" id="qh">${quickHint(parseQuick(""))}</div>
      ${showOpen ? `<div class="cap"><b>Offen${alle ? " · alle Projekte" : ""}</b>${multi
        ? `<span class="sc">${open.length} · <u class="${alle ? "on" : ""}" data-act="scope" data-v="alle">Alle Projekte</u> / <u class="${alle ? "" : "on"}" data-act="scope" data-v="projekt">Nur ${esc(projCode(project()))}</u></span>`
        : `<span>${open.length} · fällig</span>`}</div>
      ${open.map(openRow).join("") || `<div class="none">Nichts offen.</div>`}` : ""}
      ${histHtml || `<div class="cap"><b>Verlauf</b><span></span></div><div class="none">Noch keine Einträge.</div>`}`,
    foot: `<div class="eq"><div class="lab">Diese Woche</div><div class="v sm">${fmtHd(sumH(all, ws, ws + 7 * DAY))}</div></div>
      <div class="eq"><div class="lab">Projekt gesamt</div><div class="v sm">${fmtHd(sumH(all))}</div></div><span></span>
      <button data-act="print" data-kind="tagebuch" ${all.length ? "" : `disabled title="Noch keine Einträge."`}>Bautagebuch drucken</button><button class="p" data-act="print" data-kind="stunden" ${all.some(r => num(r.Dauer) > 0) ? "" : `disabled title="Noch keine Stunden gebucht."`}>Stundenliste drucken</button>`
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

// ======================================================
// 02 LEISTUNGSVERZEICHNISSE (Liste des Projekts, Öffnen führt in die drei Schritte)
// ======================================================
SCREENS.start = () => {
  const p = project(), list = lvsOf(p.id), log = logOf(p.id);
  const sum = round2(list.reduce((s, l) => s + lvTotal(l.id), 0));
  return {
    title: "Ausschreibung & Vergabe",
    head: `<button class="btn p" data-act="newLv" data-project="${p.id}">+ Neues LV</button>`,
    body: `<div class="cap lvc"><b>Nr.</b><b>Bezeichnung</b><b>Stand</b><b class="num">Stunden</b><b class="num">Netto €</b><b></b></div>
      ${list.map(l => {
        const g = lvProgress(l), n = lvTotal(l.id);
        const h = log.filter(r => refId(r.LV) === l.id).reduce((s, r) => s + hoursOf(r), 0);
        const offen = log.filter(r => isOpen(r) && refId(r.LV) === l.id).length;
        return `<div class="r lvr" data-act="openLv" data-id="${l.id}"><span class="lv">${esc(lvShort(l))}</span>
          <span class="n">${esc(l.LV_Bezeichnung || "Ohne Bezeichnung")}${l.Gewerk ? `<small>${esc(l.Gewerk)}</small>` : ""}</span>
          <div><div class="bar">${g.bars.map(c => `<i class="${c}"></i>`).join("")}</div><div class="st2">${esc(g.text)}${offen ? ` · <span class="acc">${offen} offen</span>` : ""}</div></div>
          <span class="d">${h ? fmtH(h) : "–"}</span><span class="d">${n ? fmtMoney(n) : "–"}</span>
          <button class="more" data-act="lvMenu" data-id="${l.id}" title="Mehr">⋯</button></div>`;
      }).join("") || `<div class="none">Dieses Projekt hat noch kein LV.<br><button class="btn p" data-act="newLv" data-project="${p.id}">+ Erstes LV anlegen</button></div>`}`,
    foot: `<div class="eq"><div class="lab">Summe netto</div><div class="v">${fmtMoney(sum)} €</div></div>
      <div class="eq"><div class="lab">Summe brutto</div><div class="v">${fmtMoney(sum * (1 + mwstRate()))} €</div></div><span></span>`
  };
};

// ======================================================
// PROJEKTSPALTE: Projektdaten bearbeiten, Projekt wechseln, neu, löschen
// Öffnet sich mit Klick auf Projektnummer-ID in der Seitenleiste.
// ======================================================
function projCol(p) {
  const f = (k, l, c = "") => `<label class="pc ${c}"><span>${l}</span><input name="${k}" value="${esc(p?.[k] || "")}" autocomplete="off"></label>`;
  const others = projSorted().filter(x => x.id !== p?.id);
  const nLv = p ? lvsOf(p.id).length : 0, nLog = p ? logOf(p.id).length : 0;
  const item = x => `<button class="pco" data-act="pickProject" data-id="${x.id}" data-q="${esc([x.Projektnummer, x.Kuerzel, x.Projektname, x.Bauherr, x.Ort].join(" ").toLowerCase())}"><i>${esc(projCode(x) === projLabel(x) ? "" : projCode(x))}</i><span>${esc(projLabel(x))}</span></button>`;
  // key: "abgeschlossen" (Liste unten) oder "sw" (Umschalter oben), damit beide getrennt auf- und zuklappen
  const group = (st, key = st) => {
    const list = others.filter(x => projStatus(x) === st);
    if (st === "laufend") return list.map(item).join("") || (key === "sw" ? `<div class="pcnone">Keine weiteren laufenden Projekte.</div>` : "");
    if (!list.length) return "";
    const open = !!ui.pcOpen[key];
    return `<button class="pcg" data-act="pcGroup" data-st="${key}">Abgeschlossen <b>${list.length}</b><span>${open ? "▴" : "▾"}</span></button>
      <div class="pcgl" ${open ? "" : "hidden"}>${list.map(item).join("")}</div>`;
  };
  return `<div class="pch"><b>Projekt</b>${others.length ? `<button class="psw ${ui.psw ? "on" : ""}" data-act="pswToggle" title="Projekt wechseln">wechseln ${ui.psw ? "▴" : "▾"}</button>` : ""}<button data-act="projMenu" title="Schließen (Esc)">✕</button></div>
    ${ui.psw ? `<div class="pswd">${group("laufend", "sw")}${group("abgeschlossen", "sw")}</div>` : ""}
    ${p ? `<div class="pcbig"><div class="pnr">${esc(projCode(p))}</div><div class="pnm">${esc(projLabel(p))}</div></div>
    <form id="pform" class="pcf" onsubmit="return false">
      <div class="pcr">${f("Projektnummer", "Projektnummer", "h")}${f("Kuerzel", "ID", "h")}</div>
      ${f("Projektname", "Projektname")}${f("Bauherr", "Bauherr")}${f("Strasse", "Straße")}
      <div class="pcr">${f("PLZ", "PLZ", "w1")}${f("Ort", "Ort", "w2")}</div>
      <label class="pc pst"><span>Status</span><select name="Status">${PROJ_STATUS.map(st => `<option value="${st}" ${projStatus(p) === st ? "selected" : ""}>${st}</option>`).join("")}</select></label>
    </form>
` : ""}
    <div class="grow"></div>
    <div class="pcdrw ${ui.pcDrw ? "open" : ""}" id="pcDrw">
    <div class="pcact"><button class="pco add" data-act="newProject">+ Neues Projekt</button>
    ${p ? `<button class="pcdel" data-act="delProject" ${nLv || nLog ? `disabled title="Geht nur ohne LVs und Logbuch-Einträge."` : ""}>Projekt löschen</button>` : ""}</div>
    <div class="pch sub pcfl">${PROJ_STATUS.map(st => `<button class="pcft ${pcFilt() === st ? "on" : ""}" data-act="pcFilt" data-st="${st}">${st}</button>`).join("")}</div>
    ${others.length > 6 ? `<input type="search" id="pcSearch" class="pcq" placeholder="Projekt suchen …" autocomplete="off">` : ""}
    <div id="pcList">${others.map(x => item(x).replace('class="pco"', `class="pco" data-st="${projStatus(x)}" ${projStatus(x) === pcFilt() ? "" : "hidden"}`)).join("")}
      <div class="pcnone" ${others.some(x => projStatus(x) === pcFilt()) ? "hidden" : ""}>${pcFilt() === "laufend" ? "Keine weiteren laufenden Projekte." : "Keine abgeschlossenen Projekte."}</div></div></div>
    <button class="pctab ${ui.pcDrw ? "on" : ""}" data-act="pcDrawer" title="Projektliste ein- und ausfahren"><b>Projekte</b><span>${ui.pcDrw ? "▾" : "▴"}</span></button>`;
}
ACT.pswToggle = () => { ui.psw = !ui.psw; renderAll(); };
// Filter der Projektliste unten: laufend (Standard) oder abgeschlossen
const pcFilt = () => ui.pcFilt || "laufend";
ACT.pcFilt = el => { ui.pcFilt = el.dataset.st; ui.pcDrw = true; renderAll(); };
// Projektliste von unten ein- und ausfahren (ohne Neuzeichnen, damit es gleitet)
ACT.pcDrawer = () => {
  ui.pcDrw = !ui.pcDrw;
  $("pcDrw")?.classList.toggle("open", ui.pcDrw);
  const t = document.querySelector("#pcol .pctab"); if (t) { t.classList.toggle("on", ui.pcDrw); t.querySelector("span").textContent = ui.pcDrw ? "▾" : "▴"; }
  if (ui.pcDrw) setTimeout(() => $("pcSearch")?.focus(), 200);
};
ACT.pcGroup = el => { ui.pcOpen[el.dataset.st] = !ui.pcOpen[el.dataset.st]; renderAll(); };
document.addEventListener("change", async e => {
  const f = e.target.closest?.("#pform"); const p = project(); if (!f || !p) return;
  await apply([["UpdateRecord", T.projekte, p.id, { [e.target.name]: e.target.value.trim() }]], { refresh: false });
  Object.assign(p, { [e.target.name]: e.target.value.trim() });
  // nur Kopf und Seitenleiste nachführen, damit das nächste Feld den Fokus behält
  const big = document.querySelector("#pcol .pcbig");
  if (big) big.innerHTML = `<div class="pnr">${esc(projCode(p))}</div><div class="pnm">${esc(projLabel(p))}</div>`;
  const v = document.querySelector("#rail .vnr"); if (v) v.textContent = projCode(p);
  if (e.target.name === "Status") { renderAll(); toast(e.target.value === "laufend" ? "Projekt läuft." : "Projekt steht jetzt unter „Abgeschlossen“."); }
});
document.addEventListener("input", e => {
  if (e.target.id !== "pcSearch") return;
  const q = e.target.value.trim().toLowerCase();
  // die Suche findet laufende und abgeschlossene Projekte
  let n = 0;
  document.querySelectorAll("#pcList .pco").forEach(b => { b.hidden = q ? !b.dataset.q.includes(q) : b.dataset.st !== pcFilt(); if (!b.hidden) n++; });
  const none = document.querySelector("#pcList .pcnone"); if (none) { none.hidden = !!n; if (q) none.textContent = "Kein Projekt gefunden."; }
});
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.id === "pcSearch") { e.preventDefault(); document.querySelector("#pcList .pco:not([hidden])")?.click(); }
  if (e.key === "Enter" && e.target.closest?.("#pform")) e.target.blur();
});
ACT.delProject = async () => {
  const p = project(); if (!p) return;
  if (lvsOf(p.id).length || logOf(p.id).length) { toast("Löschen geht nur, wenn das Projekt keine LVs und keine Logbuch-Einträge hat."); return; }
  if (!(await confirmBox(`Projekt „${projLabel(p)}“ wirklich löschen?`, "Löschen", true))) return;
  const vids = db.vars.filter(x => refId(x.Projekt) === p.id).map(x => x.id);
  await apply([...(vids.length ? [["BulkRemoveRecord", T.vars, vids]] : []), ["RemoveRecord", T.projekte, p.id]]);
  ui.recent = ui.recent.filter(x => x !== p.id); ui.projId = null; ui.screen = "log"; ui.pcol = false;
  saveUi(); renderAll(); toast("Projekt gelöscht.");
};

// ======================================================
// DRUCKEN: Stundenliste und Bautagebuch
// ======================================================
function ranges() {
  const t = todayS(), w = weekStart(t), m = monthStart(t);
  return [["woche", "Diese Woche", w, w + 7 * DAY], ["vorwoche", "Letzte Woche", w - 7 * DAY, w], ["monat", "Dieser Monat", m, addMonths(m, 1)],
    ["vormonat", "Letzter Monat", addMonths(m, -1), m], ["alles", "Alles", 0, 9e12]];
}
ACT.print = el => {
  const kind = el.dataset.kind;
  dialog(`<h2>${kind === "stunden" ? "Stundenliste" : "Bautagebuch"} drucken</h2>
    <div class="opts">${ranges().map(([k, l, a, b], i) => `<label><input type="radio" name="r" value="${k}" ${i === (kind === "stunden" ? 3 : 0) ? "checked" : ""}><div>${l}<small>${a ? fmtDayY(a) + " – " + fmtDayY(b - DAY) : "alle Einträge"}</small></div></label>`).join("")}
    <label><input type="radio" name="r" value="frei"><div>Zeitraum<small><input type="date" name="von"> – <input type="date" name="bis"></small></div></label></div>
    <div class="dlg-btns"><button value="cancel" class="btn">Abbrechen</button><button value="ok" class="btn p">Vorschau</button></div>`,
  { onSubmit: fd => {
      let a, b; const k = fd.get("r");
      if (k === "frei") { a = fromDateInput(fd.get("von")); b = fromDateInput(fd.get("bis")); if (!a || !b) { toast("Bitte Von und Bis wählen."); return false; } b += DAY; }
      else [, , a, b] = ranges().find(r => r[0] === k);
      printDoc(kind, a, b);
    } });
};
function printDoc(kind, a, b) {
  const p = project(), all = logOf(p?.id).filter(r => !isOpen(r)).filter(r => { const d = dayOf(r); return d >= a && d < b; });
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
    const l = byId(db.lvs, refId(r.LV));
    body += `<tr><td>${kind === "stunden" ? fmtDay(d) : esc(r.Art)}</td><td>${r.Von ? esc(r.Von + "–" + (r.Bis || "")) : ""}</td>
      <td>${esc(r.Titel)}${r.Notiz && kind === "tagebuch" ? `<div class="nt">${br(r.Notiz)}</div>` : ""}</td><td>${esc(lvShort(l))}</td><td class="n">${num(r.Dauer) ? fmtH(r.Dauer) : ""}</td></tr>`;
  }
  flush();
  const title = kind === "stunden" ? "Stundenliste" : "Bautagebuch";
  const office = [settings.buero, settings.anschrift].filter(Boolean).map(esc).join(" · ");
  const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${title} ${esc(p?.Projektnummer || "")}</title><style>
    @page{size:A4;margin:16mm 14mm 16mm 18mm}
    body{font:10pt/1.4 Inter,"Helvetica Neue",Arial,sans-serif;color:#111;margin:0}
    .of{font-size:8.5pt;color:#555;margin-bottom:6pt}
    .top{border-top:4pt solid #111;padding-top:8pt;display:flex;justify-content:space-between;align-items:flex-end}
    h1{font-weight:300;font-size:22pt;margin:0;letter-spacing:-.02em}
    .meta{font-size:9pt;color:#555;text-align:right}
    .pr{display:grid;grid-template-columns:auto 1fr auto;gap:0 14pt;border-bottom:1pt solid #111;padding:8pt 0;margin-bottom:6pt}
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
    ${office ? `<div class="of">${office}</div>` : ""}
    <div class="top"><h1>${title}</h1><div class="meta">${fmtDayY(from)} – ${fmtDayY(to)}<br>gedruckt ${fmtDayY(todayS())}</div></div>
    <div class="pr"><b>${esc(p?.Projektnummer || "")}</b><span>${esc(projLabel(p))}${p?.Bauherr ? " · " + esc(p.Bauherr) : ""}</span><span>${esc([p?.Strasse, [p?.PLZ, p?.Ort].filter(Boolean).join(" ")].filter(Boolean).join(", "))}</span></div>
    <table><thead><tr><th>${kind === "stunden" ? "Datum" : "Art"}</th><th>Zeit</th><th>Tätigkeit</th><th>LV</th><th class="n">Std.</th></tr></thead><tbody>${body || `<tr><td colspan="5">Keine Einträge in diesem Zeitraum.</td></tr>`}</tbody></table>
    <div class="sum"><span>Summe</span><b class="n">${fmtH(total)} h</b></div>
    ${kind === "stunden" ? `<div class="sign"><div>Datum, Unterschrift</div><div>Datum, Unterschrift Bauherr</div></div>` : ""}
  </body></html>`;
  openPreviewDoc(`${title} ${p?.Projektnummer || ""}`.trim(), html);
}

// ======================================================
// SEITENLEISTE: schmal (64 px) auf allen Seiten
// Projektnummer-ID senkrecht, zwei Register, Einstellungen, laufende Zeit.
// ======================================================
const REG = [["log", "01", "Logbuch"], ["start", "02", "AVA"]];
function renderRail(inLv) {
  const p = project(), run = running(), el = $("rail");
  const cur = inLv ? "start" : ui.screen;
  const rp = run ? byId(db.projekte, refId(run.Projekt)) : null;
  const open = p ? logOf(p.id).filter(isOpen).length : 0;
  el.className = "rail slim";
  el.innerHTML = `<button class="vnr" data-act="projMenu" title="${esc(p ? projLabel(p) + " · " : "")}Projektdaten und Projekt wechseln">${esc(projCode(p) || "Projekt")}</button>
    ${REG.map(([k, n, l]) => `<a class="${cur === k ? "on" : ""}" data-act="go" data-s="${k}" title="${esc(l)}"><span class="vl"><i>${n}</i>${esc(l)}</span>${k === "log" && open ? `<em title="${open} offen">${open}</em>` : ""}</a>`).join("")}
    <div class="grow"></div>
    <button class="vs" data-act="settings" title="Einstellungen">⚙</button>
    ${run ? `<button class="vt" data-act="stopRunning" title="Zeit läuft: ${esc(run.Titel)}${rp && rp.id !== p?.id ? " · " + esc(projCode(rp)) : ""} · Stopp"><b data-tick="${num(run.Timer_Start)}" data-base="${num(run.Dauer)}">${fmtH(num(run.Dauer) + elapsedH(run))}</b><span></span></button>` : ""}`;
  // Projektspalte daneben
  let col = $("pcol");
  if (ui.pcol) {
    if (!col) { col = document.createElement("aside"); col.id = "pcol"; col.className = "pcol"; $("app").appendChild(col); }
    const q = $("pcSearch")?.value || "";
    col.innerHTML = projCol(p);
    if (q && $("pcSearch")) { $("pcSearch").value = q; $("pcSearch").dispatchEvent(new Event("input", { bubbles: true })); }
  } else col?.remove();
  document.body.classList.toggle("pcol-open", !!ui.pcol);
}
ACT.go = async el => {
  await flushAll();
  ui.screen = el.dataset.s; ui.ask = null; ui.posId = null;
  saveUi(); renderAll();
  $("main").scrollTop = 0;
};

// Projektseiten: Titel, Kopf, Inhalt und Fußleiste in Zellen
function pageHtml(v) {
  return { main: `<div class="hd"><h1>${esc(v.title)}</h1><div class="hdr">${v.head || ""}</div></div><div class="body" id="body">${v.body}</div>`, foot: v.foot, after: v.after };
}
SCREENS.noproject = () => ({ title: "Willkommen", head: "",
  body: `<div class="none big">Noch kein Projekt angelegt.<br><button class="btn p big" data-act="newProject">+ Erstes Projekt anlegen</button></div>` });

// Laufende Zeit jede Sekunde nachführen, ohne neu zu zeichnen
setInterval(() => {
  document.querySelectorAll("[data-tick]").forEach(el => {
    const h = num(el.dataset.base) + Math.max(0, nowSec() - num(el.dataset.tick)) / 3600;
    el.textContent = el.dataset.sec ? fmtSec(h) : fmtH(h);
  });
}, 1000);
