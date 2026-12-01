// ======================================================
// LV-APP · Rechnen: Formeln im Mengenfeld und Variablen je Projekt
// Eigener kleiner Rechenkern (kein eval): + − × / : ( ), Komma, Variablen
// ======================================================
"use strict";

const varKey = s => String(s ?? "").trim().replace(/\s+/g, "_").toLowerCase();
const ID_RE = /[\p{L}_][\p{L}\p{N}_]*/uy;

function tokens(src) {
  const s = String(src ?? ""), out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const n = /\d+(?:[.,]\d+)?/y; n.lastIndex = i;
    let m = n.exec(s);
    if (m) { out.push({ t: "num", v: Number(m[0].replace(",", ".")) }); i += m[0].length; continue; }
    if (c === "[") {
      const e = s.indexOf("]", i);
      if (e < 0) throw new Error("„]“ fehlt");
      out.push({ t: "id", v: s.slice(i + 1, e).trim() }); i = e + 1; continue;
    }
    // „x“ als Malzeichen: 3,20 x 2,75
    if ((c === "x" || c === "X") && out.length && ["num", ")", "id"].includes(out[out.length - 1].t) && !/[\p{L}_]/u.test(s[i + 1] || "")) {
      out.push({ t: "*" }); i++; continue;
    }
    ID_RE.lastIndex = i; m = ID_RE.exec(s);
    if (m) { out.push({ t: "id", v: m[0] }); i += m[0].length; continue; }
    const op = { "+": "+", "-": "-", "−": "-", "–": "-", "*": "*", "×": "*", "·": "*", "/": "/", ":": "/", "÷": "/", "(": "(", ")": ")" }[c];
    if (!op) throw new Error(`Zeichen „${c}“ ist nicht erlaubt`);
    out.push({ t: op }); i++;
  }
  return out;
}

function evaluate(src, resolve) {
  const tk = tokens(src), refs = new Set();
  if (!tk.length) return { value: 0, refs, empty: true };
  let i = 0;
  const peek = () => tk[i]?.t;
  const starts = t => t === "num" || t === "id" || t === "(";
  function expr() {
    let v = term();
    while (peek() === "+" || peek() === "-") { const o = tk[i++].t, r = term(); v = o === "+" ? v + r : v - r; }
    return v;
  }
  function term() {
    let v = factor();
    for (;;) {
      if (peek() === "*" || peek() === "/") {
        const o = tk[i++].t, r = factor();
        if (o === "/" && r === 0) throw new Error("Division durch 0");
        v = o === "*" ? v * r : v / r;
      } else if (starts(peek())) v *= factor();
      else return v;
    }
  }
  function factor() {
    const t = tk[i++];
    if (!t) throw new Error("Formel unvollständig");
    if (t.t === "-") return -factor();
    if (t.t === "+") return factor();
    if (t.t === "num") return t.v;
    if (t.t === "id") { refs.add(varKey(t.v)); return resolve(t.v); }
    if (t.t === "(") { const v = expr(); if (tk[i++]?.t !== ")") throw new Error("Klammer „)“ fehlt"); return v; }
    throw new Error(t.t === ")" ? "Klammer „(“ fehlt" : `„${t.t}“ an falscher Stelle`);
  }
  const value = expr();
  if (i < tk.length) throw new Error(tk[i].t === ")" ? "Klammer „(“ fehlt" : "Formel nicht verständlich");
  if (!Number.isFinite(value)) throw new Error("Ergebnis ungültig");
  return { value, refs };
}

const varsOf = pid => db.vars.filter(v => refId(v.Projekt) === pid).sort(bySort);

// Alle Variablen eines Projekts ausrechnen (mit Erkennung von Ringbezügen)
function varContext(pid) {
  const list = varsOf(pid), byKey = new Map(list.map(v => [varKey(v.Name), v]));
  const out = new Map(), busy = new Set();
  const calc = v => {
    const k = varKey(v.Name);
    if (out.has(k)) return out.get(k);
    if (busy.has(k)) throw new Error(`Ringbezug bei „${v.Name}“`);
    busy.add(k);
    let r;
    try { r = { value: evaluate(v.Formel, resolve).value, ok: true }; }
    catch (e) { r = { value: 0, ok: false, err: e.message }; }
    busy.delete(k); out.set(k, r);
    return r;
  };
  const resolve = name => {
    const v = byKey.get(varKey(name));
    if (!v) throw new Error(`„${name}“ ist keine Variable`);
    const r = calc(v);
    if (!r.ok) throw new Error(`„${name}“: ${r.err}`);
    return r.value;
  };
  list.forEach(calc);
  return { list, get: v => out.get(varKey(v.Name)), resolve };
}

// Mengenformel einer Position: "=Grundfläche × 0,8" oder "Grundfläche × 0,8"
function calcFormula(src, pid) {
  const f = String(src || "").trim().replace(/^=/, "");
  if (!f) return null;
  const ctx = varContext(pid);
  try { return { value: Math.round(evaluate(f, ctx.resolve).value * 1000) / 1000, ok: true }; }
  catch (e) { return { ok: false, err: e.message }; }
}
const prettyFormula = s => String(s || "").replace(/^=\s*/, "").replace(/\*/g, "×");

// Nach Änderung einer Variable: Mengen aller Formel-Positionen des Projekts (nur nicht gesperrte LVs) neu rechnen
function recalcActions(pid) {
  const actions = [];
  for (const l of db.lvs.filter(x => refId(x.Projekt) === pid && !isLocked(x))) {
    for (const p of lvPositions(l.id)) {
      if (!String(p.Mengenformel || "").trim()) continue;
      const r = calcFormula(p.Mengenformel, pid);
      if (r?.ok && Math.abs(num(p.Menge) - r.value) > 1e-9) { p.Menge = r.value; actions.push(["UpdateRecord", T.pos, p.id, { Menge: r.value }]); }
    }
  }
  return actions;
}
