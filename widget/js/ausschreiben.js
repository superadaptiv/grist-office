// ======================================================
// LV-APP · Schritt 2 „Ausschreiben“: so sieht es der Bieter, Firmen wählen, Unterlagen erzeugen
// ======================================================
"use strict";

let pickLv = null, picked = new Set();   // Firmenauswahl (noch nicht angefragt)

const firmGewerke = f => String(f?.Gewerke || "").split(/[,;]/).map(s => s.trim().toLowerCase()).filter(Boolean);
function firmsForLv(l) {
  const g = String(l.Gewerk || "").trim().toLowerCase();
  return [...db.firmen].sort((a, b) => {
    const ma = g && firmGewerke(a).includes(g) ? 0 : 1, mb = g && firmGewerke(b).includes(g) ? 0 : 1;
    return ma - mb || String(a.Name).localeCompare(String(b.Name), "de");
  });
}

SCREENS.ausschreiben = () => {
  const l = lv(), pr = project(), bids = lvBids(l.id), asked = new Set(bids.map(b => refId(b.Firma)));
  if (pickLv !== l.id) {
    pickLv = l.id; picked = new Set();
    const g = String(l.Gewerk || "").trim().toLowerCase();
    if (!bids.length && g) db.firmen.filter(f => firmGewerke(f).includes(g)).forEach(f => picked.add(f.id));
  }
  const started = stand(l) !== "Entwurf";
  const firms = firmsForLv(l);
  const titles = walk(null, l.id);
  return {
    main: `<aside class="toc"><div class="hd">Inhalt</div><a data-act="jump" data-to="cover">Deckblatt</a><a data-act="jump" data-to="vorb">Vorbemerkungen</a>
      ${titles.map(t => `<a class="l${Math.min(3, level(t))}" data-act="jump" data-to="t-${t.id}">${esc(nodeOz(t))} ${esc(nodeName(t))}</a>`).join("")}<a data-act="jump" data-to="recap">Zusammenstellung</a></aside>
    <div class="stage" id="stage"><div class="sbar"><span class="muted small">So sieht es der Bieter. Frist und Vergabeart direkt auf dem Deckblatt eintragen.</span></div>
      <div class="paper" id="paper" data-view="bieter">${paperHtml(l, pr, { cover: true })}</div></div>
    <aside class="panel" id="panel"><h2>An Bieter senden</h2>
      <div class="muted small">${l.Gewerk ? `Firmen mit Gewerk „${esc(l.Gewerk)}“ stehen oben.` : "Tipp: Gewerk im Deckblatt (Schritt 1) eintragen, dann werden passende Firmen vorgewählt."}</div>
      <div class="lab">Firmen</div>
      ${firms.map(f => { const a = asked.has(f.id), b = bids.find(x => refId(x.Firma) === f.id);
        return `<label class="frm"><input type="checkbox" data-firm="${f.id}" ${a || picked.has(f.id) ? "checked" : ""} ${a ? "disabled" : ""}>
          <span>${esc(f.Name)}</span><small>${a ? `angefragt ${esc(fmtDateSec(b?.Angefragt_am))}` : esc(f.Gewerke || "")}</small></label>`; }).join("") || `<p class="muted small">Noch keine Firmen.</p>`}
      <button class="link" data-act="quickFirm">+ Firma hinzufügen</button>
      <div class="lab">Unterlagen</div>
      <div class="row-btns"><button class="btn" data-act="printBieter">LV als PDF</button><button class="btn" data-act="excelBieter">Excel zum Ausfüllen</button></div>
      <div class="row-btns"><button class="btn" data-act="copyMails">E-Mail-Adressen kopieren</button></div>
      <div class="note">${started ? "Die Ausschreibung läuft. Die OZ sind fest, Texte bleiben änderbar." : "Mit dem Start werden die OZ festgeschrieben. Texte bleiben änderbar."}</div>
    </aside>`,
    foot: footAusschreiben(l, bids, started),
    after: () => {
      const paper = $("paper");
      paper.querySelectorAll("textarea").forEach(autoGrow);
      paper.addEventListener("input", onPaperInput);
      paper.addEventListener("focusout", () => setTimeout(() => { if (!document.activeElement?.closest?.("#paper")) flushAll(); }, 0));
      $("panel").addEventListener("change", e => {
        const id = Number(e.target.dataset.firm); if (!id) return;
        e.target.checked ? picked.add(id) : picked.delete(id);
        $("foot").innerHTML = footAusschreiben(lv(), lvBids(ui.lvId), stand(lv()) !== "Entwurf");
      });
    }
  };
};

function footAusschreiben(l, bids, started) {
  const n = picked.size;
  if (!started) return `<span class="muted">${n} ${n === 1 ? "Firma" : "Firmen"} gewählt${l.Angebotsfrist ? " · Frist " + esc(l.Angebotsfrist) : ""}</span><span class="grow"></span>
    <button class="btn" data-act="step" data-step="1">← Zurück zu Schreiben</button>
    <button class="btn p big" data-act="startTender" ${n ? "" : "disabled"}>Ausschreibung starten${n ? ` (${n} ${n === 1 ? "Firma" : "Firmen"})` : ""}</button>`;
  return `<span class="muted">An ${bids.length} Firmen angefragt${l.Angebotsfrist ? " · Frist " + esc(l.Angebotsfrist) : ""}</span><span class="grow"></span>
    ${n ? `<button class="btn" data-act="startTender">${n} ${n === 1 ? "Firma" : "Firmen"} nachträglich anfragen</button>` : ""}
    <button class="btn p big" data-act="step" data-step="3">Weiter zu Vergeben →</button>`;
}

ACT.startTender = async () => {
  await flushAll();
  const l = lv(), ids = [...picked];
  if (!ids.length) return;
  const acts = [["BulkAddRecord", T.angebote, ids.map(() => null), { LV: ids.map(() => l.id), Firma: ids, Status: ids.map(() => "angefragt"), Angefragt_am: ids.map(() => dateSec()) }]];
  const first = stand(l) === "Entwurf";
  if (first) acts.push(["UpdateRecord", T.lvs, l.id, { Bearbeitungsstand: "Ausschreibung" }]);
  const names = ids.map(id => byId(db.firmen, id)?.Name).filter(Boolean);
  acts.push(logAction(l, `${lvShort(l)} an ${ids.length} ${ids.length === 1 ? "Firma" : "Firmen"} ${first ? "ausgeschrieben" : "zusätzlich angefragt"}`, names.join(", ")));
  await apply(acts);
  picked = new Set();
  renderAll();
  toast(first ? "Ausschreibung gestartet. Jetzt PDF und Excel erzeugen und an die Firmen schicken." : "Firmen hinzugefügt.", 5000);
};
ACT.printBieter = async () => { await flushAll(); printLv("bieter"); };
ACT.excelBieter = async () => { await flushAll(); exportXlsx(false); };
ACT.copyMails = async () => {
  const bids = lvBids(ui.lvId);
  const ids = new Set([...bids.map(b => refId(b.Firma)), ...picked]);
  const mails = db.firmen.filter(f => ids.has(f.id) && f.E_Mail).map(f => f.E_Mail);
  if (!mails.length) return toast("Bei den gewählten Firmen ist keine E-Mail-Adresse eingetragen.");
  try { await navigator.clipboard.writeText(mails.join("; ")); toast(`${mails.length} Adressen kopiert. In das BCC-Feld der E-Mail einfügen.`); }
  catch { dialog(`<h2>E-Mail-Adressen</h2><textarea style="width:100%;height:120px">${esc(mails.join("; "))}</textarea><div class="dlg-btns"><button value="ok" class="btn p">Schließen</button></div>`); }
};
ACT.quickFirm = () => {
  const l = lv();
  dialog(`<h2>Neue Firma</h2><label class="fld"><span>Name</span><input name="Name" required></label>
    <div class="grid2"><label class="fld"><span>Gewerke (mit Komma getrennt)</span><input name="Gewerke" value="${esc(l?.Gewerk || "")}"></label><label class="fld"><span>E-Mail</span><input name="E_Mail" type="email"></label>
    <label class="fld"><span>Ansprechpartner</span><input name="Ansprechpartner"></label><label class="fld"><span>Telefon</span><input name="Telefon"></label></div>
    <div class="dlg-btns"><button value="cancel" class="btn">Abbrechen</button><button value="ok" class="btn p">Anlegen</button></div>`, {
    onSubmit: async fd => {
      const r = await apply([["AddRecord", T.firmen, null, Object.fromEntries(["Name", "Gewerke", "E_Mail", "Ansprechpartner", "Telefon"].map(k => [k, fd.get(k) || ""]))]]);
      picked.add(newId(r)); renderAll();
    }
  });
};
