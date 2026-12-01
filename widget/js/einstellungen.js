// ======================================================
// LV-APP · Einstellungen: Büro (Briefkopf, MwSt., Logo) und Firmenliste
// Büro-Angaben liegen in den Widget-Optionen von Grist, Firmen in der Tabelle „Firmen“.
// ======================================================
"use strict";

let setTab = "buero";
ACT.settings = () => openSettings();

function openSettings() {
  const s = settings;
  const tabs = `<div class="tabs2"><button type="button" data-tab="buero" class="${setTab === "buero" ? "on" : ""}">Büro</button><button type="button" data-tab="firmen" class="${setTab === "firmen" ? "on" : ""}">Firmen (${db.firmen.length})</button></div>`;
  const buero = `<label class="fld"><span>Büro / Planer</span><input name="buero" value="${esc(s.buero)}"></label>
    <div class="grid2"><label class="fld"><span>Anschrift</span><textarea name="anschrift">${esc(s.anschrift)}</textarea></label><label class="fld"><span>Kontakt</span><textarea name="kontakt">${esc(s.kontakt)}</textarea></label></div>
    <div class="grid2"><label class="fld"><span>MwSt. in %</span><input name="mwst" value="${esc(String(s.mwst).replace(".", ","))}"></label><label class="fld"><span>Schrittweite der OZ</span><input name="step" value="${esc(s.step)}"></label></div>
    <label class="fld"><span>Logo für den Druck (PNG oder JPG, klein halten)</span><input type="file" id="logoIn" accept="image/png,image/jpeg"></label>
    <div id="logoPrev">${s.logo ? `<img src="${esc(s.logo)}" style="max-height:48px"> <button type="button" class="link" id="logoDel">entfernen</button>` : ""}</div>
    <p class="muted small">Version ${VERSION}</p>`;
  const firmen = `<table class="ftable"><thead><tr><th>Name</th><th>Gewerke</th><th>E-Mail</th><th>Ansprechpartner</th><th>Telefon</th><th></th></tr></thead><tbody>
    ${db.firmen.map(f => `<tr data-fid="${f.id}">${["Name", "Gewerke", "E_Mail", "Ansprechpartner", "Telefon"].map(k => `<td><input data-ff="${k}" value="${esc(f[k] || "")}"></td>`).join("")}
      <td><button type="button" class="icon" data-delfirm="${f.id}" title="Löschen">×</button></td></tr>`).join("")}</tbody></table>
    <button type="button" class="link" id="addFirm">+ Firma</button><p class="muted small">Gewerke mit Komma trennen. Firmen mit passendem Gewerk werden beim Ausschreiben vorgewählt.</p>`;
  let logo = s.logo;
  dialog(`<h2>Einstellungen</h2>${tabs}${setTab === "buero" ? buero : firmen}
    <div class="dlg-btns"><button value="cancel" class="btn">Schließen</button>${setTab === "buero" ? `<button value="ok" class="btn p">Speichern</button>` : ""}</div>`, {
    wide: setTab === "firmen",
    onOpen: f => {
      f.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", async () => { await flushAll(); setTab = b.dataset.tab; openSettings(); }));
      $("logoIn")?.addEventListener("change", e => {
        const file = e.target.files[0]; if (!file) return;
        if (file.size > 400000) { toast("Das Logo ist zu groß (max. 400 KB)."); return; }
        const rd = new FileReader();
        rd.onload = () => { logo = rd.result; $("logoPrev").innerHTML = `<img src="${logo}" style="max-height:48px">`; };
        rd.readAsDataURL(file);
      });
      $("logoDel")?.addEventListener("click", () => { logo = ""; $("logoPrev").innerHTML = ""; });
      f.querySelectorAll("[data-ff]").forEach(inp => inp.addEventListener("input", () => {
        const id = Number(inp.closest("tr").dataset.fid), r = byId(db.firmen, id);
        r[inp.dataset.ff] = inp.value; queueSave(T.firmen, id, { [inp.dataset.ff]: inp.value });
      }));
      f.querySelectorAll("[data-delfirm]").forEach(b => b.addEventListener("click", async () => {
        const id = Number(b.dataset.delfirm);
        if (db.angebote.some(a => refId(a.Firma) === id)) return toast("Diese Firma hat schon Angebote und bleibt deshalb in der Liste.");
        await flushAll(); await apply([["RemoveRecord", T.firmen, id]]); openSettings();
      }));
      $("addFirm")?.addEventListener("click", async () => {
        await flushAll(); await apply([["AddRecord", T.firmen, null, { Name: "" }]]); openSettings();
        const rowsF = document.querySelectorAll(".ftable tbody tr"); rowsF[rowsF.length - 1]?.querySelector("input")?.focus();
      });
      $("dlg").addEventListener("close", () => { flushAll().then(() => { if (!isTyping()) renderAll(); }); }, { once: true });
    },
    onSubmit: async fd => {
      settings = { ...settings, buero: fd.get("buero") || "", anschrift: fd.get("anschrift") || "", kontakt: fd.get("kontakt") || "",
        mwst: parseDe(fd.get("mwst")) || 19, step: Math.max(1, Math.round(parseDe(fd.get("step")))) || 10, logo };
      try { await grist.widgetApi.setOptions(settings); toast("Gespeichert."); }
      catch (e) { toast("Speichern nicht möglich. Hat das Widget vollen Dokumentzugriff?"); }
      renderAll();
    }
  });
}
