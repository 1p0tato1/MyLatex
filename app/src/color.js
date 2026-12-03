// Couleur du texte ("text") et surlignage ("hl"). Une couleur est un nom xcolor ("red", "green!40") ou "#rrggbb"; null = enlever.
// soul (\hl) coupe les lignes, contrairement à \colorbox, mais n'accepte pas "green!40" directement: d'où \colorlet / \definecolor.
const OPEN = {
  text: /\\textcolor(?:\[HTML\])?\{[^{}]*\}\{/g,
  hl: /\{\\(?:colorlet\{mlhl\}|definecolor\{mlhl\}\{HTML\})\{[^{}]*\}\\sethlcolor\{mlhl\}\\hl\{|\\hl\{/g,
};
function pair(kind, c) {
  const hex = c[0] === "#" && c.slice(1).toUpperCase();
  if (kind === "text") return [hex ? `\\textcolor[HTML]{${hex}}{` : `\\textcolor{${c}}{`, "}"];
  if (c === "yellow") return ["\\hl{", "}"];
  return [`{\\${hex ? `definecolor{mlhl}{HTML}{${hex}}` : `colorlet{mlhl}{${c}}`}\\sethlcolor{mlhl}\\hl{`, "}}"];
}
// couleur xcolor ("green!60!black", "red!40") ou HTML -> CSS, pour le mode Visual
const BASE = { red: "#ff0000", green: "#00ff00", blue: "#0000ff", yellow: "#ffff00", cyan: "#00aeef", magenta: "#ec008c", orange: "#ff8000", violet: "#800080", purple: "#bf0040", pink: "#ffbfbf", lime: "#bfff00", brown: "#bf8040", teal: "#008080", olive: "#808000", gray: "#808080", black: "#000000", white: "#ffffff" };
export function cssColor(open) {
  const hex = /\{HTML\]?\}?\{([0-9a-fA-F]{6})\}|\[HTML\]\{([0-9a-fA-F]{6})\}/.exec(open);
  if (hex) return "#" + (hex[1] || hex[2]);
  const expr = /\\(?:textcolor|colorlet\{mlhl\})\{([^{}]*)\}/.exec(open)?.[1] ?? "yellow"; // \hl{ seul
  const [first, ...mix] = expr.split("!");
  let css = BASE[first] || first;
  for (let i = 0; i < mix.length; i += 2) css = `color-mix(in srgb, ${css} ${+mix[i]}%, ${BASE[mix[i + 1]] || mix[i + 1] || "#ffffff"})`;
  return css;
}
// accolade fermante de celle ouverte juste avant i (-1 si aucune)
function closing(doc, i) {
  for (let depth = 1; i < doc.length; i++) {
    if (doc[i] === "\\") i++;
    else if (doc[i] === "{") depth++;
    else if (doc[i] === "}" && !--depth) return i;
  }
  return -1;
}
// toutes les enveloppes de couleur du document: [start, inner[ contenu inner..stop, [stop, end[ fermeture
export function wrappers(doc) {
  const out = [];
  for (const kind in OPEN) for (const m of doc.matchAll(OPEN[kind])) {
    const inner = m.index + m[0].length, stop = closing(doc, inner), close = m[0][0] === "{" ? "}}" : "}";
    if (stop >= 0 && doc.startsWith(close, stop)) out.push({ kind, open: [m[0], close], start: m.index, inner, stop, end: stop + close.length });
  }
  return out.sort((x, y) => x.start - y.start);
}
// peut-on entourer ce morceau ? (accolades et $ équilibrés)
function balanced(s) {
  const t = s.replace(/\\[^a-zA-Z]/g, "").replace(/\\[a-zA-Z]+/g, "");
  let depth = 0;
  for (const ch of t) if (ch === "{") depth++; else if (ch === "}" && --depth < 0) return false;
  return !depth && (t.split("$").length - 1) % 2 === 0 && !/(^|[^\\])(\\\\)*\\$/.test(s);
}
// Applique `color` à la sélection. Les enveloppes touchées sont défaites puis reposées, pour que le reste garde sa couleur.
// Renvoie le remplacement {from, to, insert} et la nouvelle sélection {a, h}, ou null si la coupure casserait le LaTeX.
export function recolor(doc, from, to, kind, color) {
  const same = { from, to, insert: doc.slice(from, to), a: from, h: to };
  const all = wrappers(doc);
  let lo = from, hi = to, used = [];
  for (let grown = true; grown; ) {
    grown = false;
    for (const w of all) if (!used.includes(w) && w.start < hi && w.end > lo) { used.push(w); lo = Math.min(lo, w.start); hi = Math.max(hi, w.end); grown = true; }
  }
  used.sort((x, y) => x.start - y.start); // la plus intérieure en dernier: elle l'emporte
  if (from === to) { // curseur seul: insère une enveloppe vide
    if (!color) return same;
    const [b, z] = pair(kind, color);
    return { from, to, insert: b + z, a: from + b.length, h: from + b.length };
  }
  // caractères sans le balisage de couleur, chacun avec ses couleurs et "sélectionné ou non"
  const chars = [];
  for (let i = lo; i < hi; i++) {
    if (used.some((w) => (i >= w.start && i < w.inner) || (i >= w.stop && i < w.end))) continue;
    const c = { ch: doc[i], sel: i >= from && i < to, text: null, hl: null };
    for (const w of used) if (i >= w.inner && i < w.stop) c[w.kind] = w.open;
    if (c.sel) c[kind] = color ? pair(kind, color) : null;
    chars.push(c);
  }
  if (!chars.some((c) => c.sel)) return same;
  let out = "", ok = true;
  const text = (list) => list.map((c) => c.ch).join("");
  // découpe en suites de même couleur; les espaces du bord restent hors de l'enveloppe
  const emit = (list, kinds) => {
    const [k, ...rest] = kinds;
    if (!k) { for (const c of list) { c.at = lo + out.length; out += c.ch; } return; }
    for (let i = 0, j; i < list.length; i = j) {
      const open = list[i][k];
      for (j = i + 1; j < list.length && list[j][k]?.[0] === open?.[0]; j++);
      let s = i, e = j;
      if (open) { while (s < e && /\s/.test(list[s].ch)) s++; while (e > s && /\s/.test(list[e - 1].ch)) e--; }
      emit(list.slice(i, s), rest);
      const body = list.slice(s, e);
      if (body.length) {
        if (open) { ok &&= balanced(text(body)); out += open[0]; }
        emit(body, rest);
        if (open) out += open[1];
      }
      emit(list.slice(e, j), rest);
    }
  };
  emit(chars, ["text", "hl"]); // \hl à l'intérieur de \textcolor: soul supporte mal l'inverse
  if (!ok) return null;
  const sel = chars.filter((c) => c.sel);
  return { from: lo, to: hi, insert: out, a: sel[0].at, h: sel.at(-1).at + 1 };
}

// Mode Visual: le balisage est invisible, effacer ne doit donc toucher que le texte visible.
// Pour une suppression [a, b], renvoie les morceaux à effacer; une enveloppe vidée de son texte part en entier.
export function deletion(doc, a, b, forward) {
  const ws = wrappers(doc), whole = (w) => a <= w.start && b >= w.end;
  const markup = ws.filter((w) => !whole(w)).flatMap((w) => [[w.start, w.inner], [w.stop, w.end]]);
  const hidden = (p) => markup.find(([x, y]) => p >= x && p < y);
  const gone = new Set();
  for (let p = a; p < b; p++) if (!hidden(p)) gone.add(p);
  if (!gone.size) { // que du balisage: on efface le caractère visible voisin
    let p = forward ? b : a - 1, m;
    while ((m = hidden(p))) p = forward ? m[1] : m[0] - 1;
    if (p >= 0 && p < doc.length) gone.add(p);
  }
  for (const w of [...ws].reverse()) { // les plus intérieures d'abord
    let left = 0, hit = false;
    for (let p = w.inner; p < w.stop; p++) if (gone.has(p)) hit = true; else if (!ws.some((x) => (p >= x.start && p < x.inner) || (p >= x.stop && p < x.end))) left++;
    if (hit && !left) for (let p = w.start; p < w.end; p++) gone.add(p);
  }
  const out = [];
  for (const p of [...gone].sort((x, y) => x - y)) if (out.at(-1)?.[1] === p) out.at(-1)[1]++; else out.push([p, p + 1]);
  return out;
}
