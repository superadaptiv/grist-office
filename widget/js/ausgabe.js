// ======================================================
// LV-APP · Ausgabe: Drucken (PDF), Excel, Einlesen (Excel, CSV, GAEB)
// ======================================================
"use strict";

// ------------------------------------------------------
// DRUCKEN – öffnet ein neues Fenster, Paged.js teilt die Seiten auf
// mode: "preise" (Kostenanschlag) · "bieter" (Ausschreibung, leere Preise) · "kurz" (ohne Langtexte)
// ------------------------------------------------------
const PRINT_CSS = `
@page { size: A4; margin: 18mm 18mm 22mm 20mm;
  @bottom-left { content: var(--foot); font: 8pt Inter, Arial, sans-serif; color: #777; }
  @bottom-right { content: "Seite " counter(page) " von " counter(pages); font: 8pt Inter, Arial, sans-serif; color: #777; } }
@page :first { @bottom-left { content: none; } @bottom-right { content: none; } }
* { box-sizing: border-box; }
body { font: 9.5pt/1.4 Inter, Arial, sans-serif; color: #111; margin: 0; }
.cover { break-after: page; }
.cover .office { display: flex; justify-content: space-between; align-items: flex-start; font-size: 8.5pt; color: #444; border-bottom: .5pt solid #999; padding-bottom: 6mm; }
.cover .office img { max-height: 16mm; max-width: 60mm; }
.cover .kind { font-size: 22pt; font-weight: 600; margin: 26mm 0 2mm; }
.cover .name { font-size: 14pt; margin-bottom: 12mm; }
.cover table { border-collapse: collapse; width: 100%; font-size: 10pt; }
.cover td { padding: 2.2mm 0; vertical-align: top; border-bottom: .3pt solid #ddd; }
.cover td:first-child { width: 48mm; color: #666; }
.box { border: .6pt solid #777; padding: 4mm 5mm; margin-top: 10mm; font-size: 9.5pt; }
.box .line { border-bottom: .5pt solid #777; height: 9mm; }
.box .lab { font-size: 7.5pt; color: #777; margin-top: 1mm; }
.sumbox td { padding: 2.5mm 0; }
.sumbox td.v { width: 50mm; border-bottom: .5pt solid #777; }
h2.sec { font-size: 12pt; margin: 0 0 3mm; }
.txt { white-space: pre-wrap; margin-bottom: 6mm; }
.t1 { font-size: 12pt; font-weight: 600; margin: 7mm 0 2mm; display: flex; gap: 3mm; break-after: avoid; }
.t2 { font-size: 10.5pt; font-weight: 600; margin: 5mm 0 1.5mm; display: flex; gap: 3mm; break-after: avoid; }
.oz { font-family: "JetBrains Mono", Consolas, monospace; font-size: 8.5pt; color: #555; }
.ttxt { white-space: pre-wrap; color: #333; margin: 0 0 2mm; padding-left: 3mm; border-left: 1pt solid #ccc; }
.pos { display: grid; grid-template-columns: 24mm 1fr 20mm 10mm 22mm 24mm; column-gap: 2mm; padding: 2mm 0; border-bottom: .3pt solid #ddd; break-inside: avoid; }
.pos .kt { font-weight: 600; }
.pos .lt { white-space: pre-wrap; color: #333; font-weight: 400; margin-top: 1mm; }
.pos .r { text-align: right; font-variant-numeric: tabular-nums; }
.pos .blank { border-bottom: .5pt solid #777; height: 4mm; margin-top: 2mm; }
.pos .tag { font-size: 7.5pt; color: #8a5a00; font-weight: 500; margin-left: 2mm; }
.head { display: grid; grid-template-columns: 24mm 1fr 20mm 10mm 22mm 24mm; column-gap: 2mm; font-size: 7.5pt; color: #666; border-bottom: .6pt solid #777; padding-bottom: 1mm; margin-top: 4mm; }
.head .r { text-align: right; }
.tsum { display: flex; justify-content: space-between; font-weight: 600; border-top: .6pt solid #777; padding: 1.5mm 0 3mm; margin-top: 1mm; break-before: avoid; }
.tsum.l2 { font-weight: 500; border-top-color: #bbb; }
.recap { break-before: page; }
.recap table { border-collapse: collapse; width: 100%; }
.recap td { padding: 1.8mm 0; border-bottom: .3pt solid #ddd; }
.recap td.r { text-align: right; width: 40mm; font-variant-numeric: tabular-nums; }
.recap tr.sub td:nth-child(2) { padding-left: 6mm; color: #444; }
.recap tr.tot td { font-weight: 600; border-top: .6pt solid #777; border-bottom: 0; }
.sign { margin-top: 22mm; display: grid; grid-template-columns: 1fr 1fr; gap: 14mm; }
.sign div { border-top: .5pt solid #777; padding-top: 1mm; font-size: 8pt; color: #666; }
table.ps { border-collapse: collapse; width: 100%; font-size: 8pt; }
table.ps th, table.ps td { padding: 1.4mm 1.5mm; border-bottom: .3pt solid #ddd; text-align: right; }
table.ps th:first-child, table.ps td:first-child, table.ps th:nth-child(2), table.ps td:nth-child(2) { text-align: left !important; }
.newpage { break-before: page; }
table.ps tr.t td { font-weight: 600; background: #f3f4f6; }
table.ps td.lo { background: #e3f0ec; } table.ps td.hi { color: #b91c1c; }
table.ps tfoot td { font-weight: 600; border-top: .6pt solid #777; }
`;

function officeHead() {
  const s = settings;
  const left = [s.buero, s.anschrift, s.kontakt].filter(Boolean).map(br).join("<br>");
  return `<div class="office"><div>${left || "&nbsp;"}</div>${s.logo ? `<img src="${esc(s.logo)}">` : ""}</div>`;
}

// Druckvorschau: eigenes Fenster mit Leiste „Drucken / Schließen“. Gedruckt wird erst auf Klick.
const PREVIEW_CSS = `@media screen{
  html{background:#e9e9e9}body{margin:0;padding:64px 0 40px}
  .pv-bar{position:fixed;top:0;left:0;right:0;z-index:100;display:flex;align-items:center;gap:10px;height:52px;padding:0 20px;background:#fff;border-top:6px solid #111;border-bottom:1px solid #111;font:14px Inter,"Helvetica Neue",Arial,sans-serif;color:#111}
  .pv-bar b{font-weight:400;font-size:16px;margin-right:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .pv-bar small{color:#7a7a7a;margin-right:8px}
  .pv-bar button{font:inherit;border:1px solid #111;background:#fff;padding:7px 16px;cursor:pointer}
  .pv-bar button.p{background:#111;color:#fff}.pv-bar button.p:hover{background:#e8410c;border-color:#e8410c}
  .pagedjs_pages{display:flex;flex-direction:column;align-items:center;gap:18px}
  .pagedjs_page{background:#fff;border:1px solid #bdbdbd}
  body.pv-plain>.pv-doc{background:#fff;width:210mm;min-height:297mm;margin:0 auto;padding:16mm 14mm 16mm 18mm;box-sizing:border-box;border:1px solid #bdbdbd}
}
@media print{.pv-bar{display:none!important}body.pv-plain>.pv-doc{padding:0}}`;
const previewBar = title => `<div class="pv-bar"><b>Druckvorschau · ${esc(title)}</b><small id="pvInfo"></small><button onclick="window.close()">Schließen</button><button class="p" onclick="window.print()">Drucken</button></div>`;
function openWin() {
  const w = window.open("", "_blank");
  if (!w) toast("Das Vorschaufenster wurde blockiert. Bitte Pop-ups für Grist erlauben.");
  return w;
}
function openPrint(title, body, { foot = "", landscape = false } = {}) {
  const w = openWin(); if (!w) return;
  const base = new URL("./", location.href).href;
  w.document.open();
  w.document.write(`<!doctype html><html lang="de"><head><meta charset="utf-8"><base href="${esc(base)}"><title>${esc(title)}</title>
<style>${PRINT_CSS}:root{--foot:"${String(foot).replace(/"/g, "'")}"}${landscape ? "@page{size:A4 landscape}" : ""}</style>
<script>window.PagedConfig={after:f=>{var st=document.createElement("style");st.textContent=${JSON.stringify(PREVIEW_CSS).replace(/</g, "\\u003c")};document.head.appendChild(st);
  document.body.insertAdjacentHTML("afterbegin",${JSON.stringify(previewBar(title)).replace(/</g, "\\u003c")});
  var n=document.querySelectorAll(".pagedjs_page").length;document.getElementById("pvInfo").textContent=n+(n===1?" Seite":" Seiten");}};<\/script>
<script src="vendor/paged.polyfill.min.js"><\/script></head><body>${body}</body></html>`);
  w.document.close();
}
// Einfache Ausdrucke ohne Seitenumbruch-Werkzeug (Stundenliste, Bautagebuch): ganzes HTML-Dokument in die Vorschau
function openPreviewDoc(title, html) {
  const w = openWin(); if (!w) return;
  const doc = html.replace("</head>", `<style>${PREVIEW_CSS}</style></head>`)
    .replace(/<body([^>]*)>/, `<body$1 class="pv-plain">${previewBar(title)}<div class="pv-doc">`).replace("</body>", "</div></body>");
  w.document.open(); w.document.write(doc); w.document.close();
}

function lvPrintHtml(mode, l = lv()) {
  const pr = projectOf(l), bieter = mode === "bieter", kurz = mode === "kurz";
  const kind = bieter ? "Leistungsverzeichnis" : kurz ? "Kurz-LV" : "Kostenanschlag";
  const money = v => bieter ? "" : fmtMoney(v);
  const info = [
    ["Bauvorhaben", [projLabel(pr), pr?.Strasse, [pr?.PLZ, pr?.Ort].filter(Boolean).join(" ")].filter(Boolean).join(", ")],
    ["Bauherr", pr?.Bauherr], ["Gewerk", l.Gewerk], ["Vergabeart", l.Vergabeverfahren],
    ["Angebotsfrist", l.Angebotsfrist], ["Ausführung", l.Ausfuehrung], ["Ort der Angebotsabgabe", l.Ort_Angebotsabgabe],
    ["Stand", today()]
  ].filter(r => String(r[1] || "").trim());
  let h = `<section class="cover">${officeHead()}
    <div class="kind">${kind}</div><div class="name">LV ${esc(l.LV_Nummer)} · ${esc(l.LV_Bezeichnung)}</div>
    <table>${info.map(r => `<tr><td>${esc(r[0])}</td><td>${br(r[1])}</td></tr>`).join("")}</table>
    ${bieter ? `<div class="box"><b>Bieter</b><div class="line"></div><div class="lab">Name, Anschrift, Stempel</div>
      <table class="sumbox" style="width:100%;margin-top:4mm"><tr><td>Angebotssumme netto</td><td class="v"></td></tr>
      <tr><td>zzgl. ${esc(settings.mwst)} % MwSt.</td><td class="v"></td></tr><tr><td><b>Angebotssumme brutto</b></td><td class="v"></td></tr></table></div>`
      : `<div class="box"><table class="sumbox" style="width:100%"><tr><td>Summe netto</td><td style="text-align:right">${fmtMoney(lvTotal(l.id))} €</td></tr>
      <tr><td>zzgl. ${esc(settings.mwst)} % MwSt.</td><td style="text-align:right">${fmtMoney(lvTotal(l.id) * mwstRate())} €</td></tr>
      <tr><td><b>Summe brutto</b></td><td style="text-align:right"><b>${fmtMoney(lvTotal(l.id) * (1 + mwstRate()))} €</b></td></tr></table></div>`}
  </section>`;
  if (String(l.Vorbemerkung || "").trim()) h += `<h2 class="sec">Vorbemerkungen</h2><div class="txt">${esc(l.Vorbemerkung)}</div>`;
  h += `<div class="head"><span>OZ</span><span>Leistung</span><span class="r">Menge</span><span>ME</span><span class="r">EP €</span><span class="r">GB €</span></div>`;
  const draw = parentId => {
    for (const t of childrenOf(parentId, l.id)) {
      const lv1 = level(t) === 1;
      h += `<div class="${lv1 ? "t1" : "t2"}"><span class="oz">${esc(nodeOz(t))}</span><span>${esc(nodeName(t))}</span></div>`;
      if (String(t.Vorbemerkung || "").trim()) h += `<div class="ttxt">${esc(t.Vorbemerkung)}</div>`;
      for (const p of positionsOf(t.id)) {
        const k = typeKey(p);
        h += `<div class="pos"><span class="oz">${esc(p.Positionsnummer)}</span>
          <div><span class="kt">${esc(p.Kurztext)}</span>${k !== "normal" ? `<span class="tag">${TYPE_LABEL[k]}</span>` : ""}${!kurz && p.Langtext ? `<div class="lt">${esc(p.Langtext)}</div>` : ""}</div>
          <span class="r">${fmtQty(p.Menge)}</span><span>${esc(unitLabel(p.Einheit))}</span>
          ${bieter ? `<div class="blank"></div><div class="blank"></div>` : `<span class="r">${fmtMoney(p.Einheitspreis)}</span><span class="r">${k === "normal" ? fmtMoney(lineTotal(p)) : "nur EP"}</span>`}</div>`;
      }
      draw(t.id);
      if (String(t.Nachbemerkung || "").trim()) h += `<div class="ttxt">${esc(t.Nachbemerkung)}</div>`;
      h += `<div class="tsum ${lv1 ? "" : "l2"}"><span>Summe ${esc(nodeOz(t))} ${esc(nodeName(t))}</span><span>${money(nodeTotal(t.id))}</span></div>`;
    }
  };
  draw(null);
  const net = lvTotal(l.id);
  h += `<section class="recap"><h2 class="sec">Zusammenstellung</h2><table>`;
  for (const t of walk(null, l.id).filter(t => level(t) <= 2)) {
    h += `<tr class="${level(t) === 1 ? "" : "sub"}"><td class="oz" style="width:20mm">${esc(nodeOz(t))}</td><td>${esc(nodeName(t))}</td><td class="r">${money(nodeTotal(t.id))}</td></tr>`;
  }
  h += `<tr class="tot"><td></td><td>Summe netto</td><td class="r">${money(net)}</td></tr>
    <tr><td></td><td>zzgl. ${esc(settings.mwst)} % MwSt.</td><td class="r">${money(net * mwstRate())}</td></tr>
    <tr class="tot"><td></td><td>Summe brutto</td><td class="r">${money(net * (1 + mwstRate()))}</td></tr></table>`;
  if (String(l.Nachbemerkung || "").trim()) h += `<h2 class="sec" style="margin-top:10mm">Schlussbemerkungen</h2><div class="txt">${esc(l.Nachbemerkung)}</div>`;
  if (bieter) h += `<div class="sign"><div>Ort, Datum</div><div>Unterschrift, Stempel des Bieters</div></div>`;
  h += `</section>`;
  return { html: h, title: `${kind} ${lvLabel(l)}`, foot: `${projLabel(pr)} · ${lvLabel(l)} · ${kind}` };
}
function printLv(mode, l = lv()) {
  if (!l) return;
  const p = lvPrintHtml(mode, l);
  openPrint(p.title, p.html, { foot: p.foot });
}

// ------------------------------------------------------
// EXCEL (.xlsx ohne Bibliothek)
// ------------------------------------------------------
const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function makeZip(files, type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") {
  const enc = new TextEncoder(), parts = [], central = [];
  let offset = 0;
  const u16 = v => [v & 0xFF, (v >>> 8) & 0xFF], u32 = v => [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF];
  for (const [name, text] of files) {
    const nameB = enc.encode(name), data = enc.encode(text), crc = crc32(data);
    const head = [...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nameB.length), ...u16(0)];
    parts.push(new Uint8Array(head), nameB, data);
    central.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nameB.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]), nameB);
    offset += head.length + nameB.length + data.length;
  }
  const cd = central.reduce((s, b) => s + b.length, 0);
  const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cd), ...u32(offset), ...u16(0)]);
  return new Blob([...parts, ...central, end], { type });
}
const XS = { text: 0, bold: 1, qty: 2, money: 3, moneyB: 4, wrap: 5, head: 6, title: 7, note: 8, h1: 9, sub: 10, center: 11, input: 12 };
const XLSX_STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.000"/><numFmt numFmtId="165" formatCode="#,##0.00"/></numFmts>
<fonts count="5"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><i/><sz val="9"/><color rgb="FF777777"/><name val="Arial"/></font><font><b/><sz val="13"/><name val="Arial"/></font><font><sz val="9"/><color rgb="FF666666"/><name val="Arial"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1F1F3"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF8DC"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="3"><border/><border><bottom style="thin"><color rgb="FF999999"/></bottom></border><border><top style="thin"><color rgb="FF999999"/></top></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="13">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="165" fontId="1" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" horizontal="right"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" horizontal="center"/></xf>
<xf numFmtId="165" fontId="0" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyFill="1" applyAlignment="1" applyProtection="1"><alignment vertical="top"/><protection locked="0"/></xf>
</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
const xmlEsc = v => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
const colName = i => i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + i % 26);
function sheetXml(rowsIn, { cols = [], freeze, landscape, footer = "", protect } = {}) {
  const out = rowsIn.map((cells, r) => `<row r="${r + 1}">${(cells || []).map((c, i) => {
    if (c == null) return "";
    const ref = colName(i) + (r + 1), cell = typeof c === "object" ? c : { v: c }, s = cell.s ?? 0;
    if (cell.f) return `<c r="${ref}" s="${s}"><f>${xmlEsc(cell.f)}</f><v>${Number(cell.v) || 0}</v></c>`;
    if (typeof cell.v === "number" && isFinite(cell.v)) return `<c r="${ref}" s="${s}"><v>${cell.v}</v></c>`;
    if (cell.v == null || cell.v === "") return s ? `<c r="${ref}" s="${s}"/>` : "";
    return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(cell.v)}</t></is></c>`;
  }).join("")}</row>`).join("");
  const pane = freeze ? `<pane ySplit="${freeze}" topLeftCell="A${freeze + 1}" activePane="bottomLeft" state="frozen"/>` : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0">${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="13"/>
${cols.length ? `<cols>${cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>` : ""}
<sheetData>${out}</sheetData>
${protect ? '<sheetProtection sheet="1" objects="1" scenarios="1" formatColumns="0" formatRows="0"/>' : ""}
<pageMargins left="0.6" right="0.4" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>
<pageSetup paperSize="9" orientation="${landscape ? "landscape" : "portrait"}" fitToWidth="1" fitToHeight="0"/>
<headerFooter><oddFooter>&amp;L&amp;8 ${xmlEsc(footer)}&amp;R&amp;8 Seite &amp;P von &amp;N</oddFooter></headerFooter></worksheet>`;
}
function buildWorkbook(sheets) {
  return makeZip([
    ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xmlEsc(s.name.slice(0, 31))}" sheetId="${i + 1}"${s.hidden ? ' state="hidden"' : ""} r:id="rId${i + 1}"/>`).join("")}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
    ["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", XLSX_STYLES],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, s.xml])
  ]);
}

// withPrices = false: Bieter-Excel. EP-Felder gelb und frei, GB rechnet mit, verstecktes Blatt „_lv“ für den Rücklauf
function exportXlsx(withPrices, l = lv()) {
  const pr = projectOf(l), out = [], idRows = [];
  const add = cells => { out.push(cells); return out.length; };
  add([{ v: projLabel(pr), s: XS.h1 }]);
  add([{ v: lvLabel(l), s: XS.bold }]);
  add([{ v: `${withPrices ? "Kostenanschlag" : "Bitte die gelben Felder (EP) ausfüllen"} · Stand ${today()}`, s: XS.sub }]);
  add([]);
  const H = XS.head;
  add(["OZ", "Kurztext", "Langtext", "Menge", "ME", "EP in €", "GB in €", "Art"].map(v => ({ v, s: H })));
  const sumRef = new Map();
  const draw = parentId => {
    for (const t of childrenOf(parentId, l.id)) {
      add([]); add([{ v: nodeOz(t), s: XS.title }, { v: nodeName(t), s: XS.title }]);
      const refs = [];
      for (const p of positionsOf(t.id)) {
        const k = typeKey(p), r = out.length + 1;
        add([{ v: p.Positionsnummer }, { v: p.Kurztext || "", s: XS.wrap }, { v: p.Langtext || "", s: XS.wrap }, { v: num(p.Menge), s: XS.qty },
          { v: unitLabel(p.Einheit), s: XS.center }, withPrices ? { v: num(p.Einheitspreis), s: XS.money } : { v: "", s: XS.input },
          k === "normal" ? { f: `ROUND(D${r}*F${r},2)`, v: withPrices ? lineTotal(p) : 0, s: XS.money } : { v: "nur EP", s: XS.note },
          { v: k === "normal" ? "" : TYPE_LABEL[k] }]);
        if (k === "normal") refs.push(`G${r}`);
        idRows.push([r, p.Positionsnummer, p.id]);
      }
      draw(t.id);
      childrenOf(t.id, l.id).forEach(c => sumRef.has(c.id) && refs.push(sumRef.get(c.id)));
      const r = add([null, { v: `Summe ${nodeOz(t)} ${nodeName(t)}`, s: XS.bold }, null, null, null, null, { f: refs.join("+") || "0", v: withPrices ? nodeTotal(t.id) : 0, s: XS.moneyB }]);
      sumRef.set(t.id, `G${r}`);
    }
  };
  draw(null);
  add([]);
  const top = childrenOf(null, l.id).map(t => sumRef.get(t.id));
  const net = withPrices ? lvTotal(l.id) : 0;
  const rn = add([null, { v: "Summe netto", s: XS.bold }, null, null, null, null, { f: top.join("+") || "0", v: net, s: XS.moneyB }]);
  const rv = add([null, { v: `zzgl. ${settings.mwst} % MwSt.` }, null, null, null, null, { f: `ROUND(G${rn}*${mwstRate()},2)`, v: round2(net * mwstRate()), s: XS.money }]);
  add([null, { v: "Summe brutto", s: XS.bold }, null, null, null, null, { f: `G${rn}+G${rv}`, v: round2(net * (1 + mwstRate())), s: XS.moneyB }]);
  const sheets = [{ name: `LV ${l.LV_Nummer || ""}`, xml: sheetXml(out, { cols: [13, 34, 64, 11, 7, 12, 14, 11], freeze: 5, landscape: true, protect: !withPrices, footer: `${projLabel(pr)} · ${lvLabel(l)}` }) }];
  if (!withPrices) sheets.push({ name: "_lv", hidden: true, xml: sheetXml([["lv-app", "LV-Kennung", l.id], ["Zeile", "OZ", "Position"], ...idRows].map(r => r.map(v => ({ v })))) });
  const name = fileSafe(`${pr?.Projektnummer || "LV"}_LV${l.LV_Nummer}_${l.LV_Bezeichnung}${withPrices ? "" : "_Bieter"}`) + ".xlsx";
  downloadBlob(buildWorkbook(sheets), name);
  toast(`„${name}“ heruntergeladen.`);
}

// ------------------------------------------------------
// EINLESEN: .xlsx, .csv, GAEB X84
// ------------------------------------------------------
async function unzip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf);
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("Keine gültige Excel-Datei.");
  const n = v.getUint16(eocd + 10, true); let p = v.getUint32(eocd + 16, true);
  const files = {}, dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nlen = v.getUint16(p + 28, true), xlen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    files[dec.decode(u8.subarray(p + 46, p + 46 + nlen))] = { method, csize, off };
    p += 46 + nlen + xlen + clen;
  }
  return async name => {
    const f = files[name]; if (!f) return null;
    const start = f.off + 30 + v.getUint16(f.off + 26, true) + v.getUint16(f.off + 28, true);
    const data = u8.subarray(start, start + f.csize);
    if (f.method === 0) return dec.decode(data);
    const s = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return await new Response(s).text();
  };
}
async function readXlsx(buf) {
  const read = await unzip(buf);
  const xml = t => new DOMParser().parseFromString(t || "<x/>", "application/xml");
  const tags = (d, tag) => [...d.getElementsByTagName(tag)];
  const wb = xml(await read("xl/workbook.xml")), rels = xml(await read("xl/_rels/workbook.xml.rels"));
  const relMap = {}; tags(rels, "Relationship").forEach(r => { relMap[r.getAttribute("Id")] = r.getAttribute("Target"); });
  const ss = tags(xml(await read("xl/sharedStrings.xml")), "si").map(si => tags(si, "t").map(t => t.textContent).join(""));
  const sheets = [];
  for (const s of tags(wb, "sheet")) {
    const rid = s.getAttribute("r:id") || s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
    let target = relMap[rid] || ""; target = target.startsWith("/") ? target.slice(1) : "xl/" + target.replace(/^\.\//, "");
    const d = xml(await read(target)), grid = [];
    for (const row of tags(d, "row")) {
      const r = Number(row.getAttribute("r")) - 1, cells = grid[r] = [];
      let ci = 0;
      for (const c of tags(row, "c")) {
        const ref = c.getAttribute("r");
        if (ref) ci = [...ref.match(/^[A-Z]+/)[0]].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1;
        const t = c.getAttribute("t"), vEl = tags(c, "v")[0];
        let val = vEl ? vEl.textContent : null;
        if (t === "s") val = ss[Number(val)] ?? "";
        else if (t === "inlineStr") val = tags(c, "t").map(x => x.textContent).join("");
        else if (t === "str" || t === "e") val = val ?? "";
        else if (t === "b") val = val === "1";
        else if (val != null && val !== "") val = Number(val);
        cells[ci++] = val;
      }
    }
    for (let i = 0; i < grid.length; i++) if (!grid[i]) grid[i] = [];
    sheets.push({ name: s.getAttribute("name"), rows: grid });
  }
  return sheets;
}
function readCsv(text) {
  text = text.replace(/^﻿/, "");
  const first = text.split(/\r?\n/, 1)[0] || "";
  const delim = [";", "\t", ","].map(d => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const out = []; let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cur); out.push(row); row = []; cur = ""; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); out.push(row); }
  return [{ name: "CSV", rows: out }];
}
function readGaeb(text) {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.getElementsByTagName("parsererror").length) throw new Error("Die GAEB-Datei ist kein gültiges XML.");
  const kids = (el, name) => [...el.children].filter(c => c.localName === name);
  const nn = v => v == null || String(v).trim() === "" ? null : Number(String(v).trim());
  const out = [["OZ", "Kurztext", "Menge", "Einheit", "EP"]];
  const walkC = (el, parts) => {
    for (const body of kids(el, "BoQBody")) {
      for (const c of kids(body, "BoQCtgy")) walkC(c, [...parts, c.getAttribute("RNoPart")]);
      for (const il of kids(body, "Itemlist")) for (const it of kids(il, "Item")) {
        const g = k => kids(it, k)[0]?.textContent;
        const d = it.getElementsByTagNameNS("*", "OutlineText")[0] || it.getElementsByTagNameNS("*", "OutlTxt")[0];
        out.push([[...parts, it.getAttribute("RNoPart")].join("."), d ? d.textContent.replace(/\s+/g, " ").trim() : "", nn(g("Qty")), (g("QU") || "").trim(), nn(g("UP"))]);
      }
    }
  };
  const boq = doc.getElementsByTagNameNS("*", "BoQ")[0];
  if (!boq) throw new Error("In der GAEB-Datei wurde kein Leistungsverzeichnis gefunden.");
  walkC(boq, []);
  const firm = (doc.getElementsByTagNameNS("*", "CTR")[0] || doc).getElementsByTagNameNS("*", "Name1")[0]?.textContent?.trim() || "";
  return { sheets: [{ name: "GAEB", rows: out }], firm };
}
// Spalten erraten: OZ und EP
function guessColumns(rowsIn) {
  const test = { oz: /^(oz|pos(\.|ition)?(\s*nr\.?)?|ordnungszahl|nr\.?)$/i, ep: /^(ep|e\.?p\.?|einheitspreis|preis\s*\/?\s*einheit)/i };
  for (let r = 0; r < Math.min(rowsIn.length, 40); r++) {
    const cells = (rowsIn[r] || []).map(v => String(v ?? "").trim().replace(/\s*(in\s*)?€\s*$/i, "").trim());
    const oz = cells.findIndex(c => test.oz.test(c)), ep = cells.findIndex(c => test.ep.test(c));
    if (oz >= 0 && ep >= 0) return { head: r, oz, ep };
  }
  return { head: 0, oz: 0, ep: null };
}
// OZ vergleichen: „1.1.10“ = „01.01.0010“
const ozKey = v => String(v ?? "").trim().replace(/\s+/g, "").split(/[.,]/).filter(x => x !== "").map(x => /^\d+$/.test(x) ? String(Number(x)) : x.toUpperCase()).join(".");
function cellPrice(v) {
  if (v == null) return { ep: null };
  if (typeof v === "number") return { ep: v };
  const s = String(v).trim();
  if (!s) return { ep: null };
  if (/enth|inkl|incl/i.test(s)) return { ep: 0, enthalten: true };
  if (!/^[-−]?[\d.,\s€]+$/.test(s) || !/\d/.test(s)) return { ep: null };
  return { ep: parseDe(s) };
}
