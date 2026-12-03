import assert from "node:assert";
import { recolor, cssColor, wrappers, deletion } from "./src/color.js";
const css = (s) => wrappers(s).map((w) => cssColor(w.open[0]));
assert.deepEqual(css("\\textcolor{red}{a} \\textcolor[HTML]{FF8800}{b} \\hl{c}"), ["#ff0000", "#FF8800", "#ffff00"]);
assert.deepEqual(css("{\\definecolor{mlhl}{HTML}{C8A2FF}\\sethlcolor{mlhl}\\hl{a}}"), ["#C8A2FF"]);
assert.deepEqual(css("{\\colorlet{mlhl}{green!40}\\sethlcolor{mlhl}\\hl{a}}"), ["color-mix(in srgb, #00ff00 40%, #ffffff)"]);
assert.deepEqual(css("\\textcolor{green!60!black}{a}"), ["color-mix(in srgb, #00ff00 60%, #000000)"]);
// applique à la sélection marquée par [[ ]] et renvoie le résultat avec la nouvelle sélection (null = refusé)
const run = (s, kind, color) => {
  const from = s.indexOf("[["), to = s.indexOf("]]") - 2, doc = s.replace("[[", "").replace("]]", "");
  const c = recolor(doc, from, to, kind, color); if (!c) return null;
  const d = doc.slice(0, c.from) + c.insert + doc.slice(c.to);
  return d.slice(0, c.a) + "[[" + d.slice(c.a, c.h) + "]]" + d.slice(c.h);
};
const plain = (s) => s.replace("[[", "").replace("]]", "");
for (const kind of ["text", "hl"]) {
  const colors = ["red", "green!40", "#ff8800", ...(kind === "hl" ? ["yellow"] : [])];
  for (const x of colors) {
    const once = run("a [[mot]] b", kind, x);
    assert.equal(run(once, kind, null), "a [[mot]] b"); // enlever
    for (const y of colors) assert.equal(run(once, kind, y), run("a [[mot]] b", kind, y)); // remplacer, pas empiler
  }
}
assert.equal(run("[[x]]", "text", "#ff8800"), "\\textcolor[HTML]{FF8800}{[[x]]}");
assert.equal(run("\\textbf{[[x]]}", "text", null), "\\textbf{[[x]]}");
// enlever sur une partie: le reste garde l'effet
assert.equal(run("\\hl{fixed [[hypothesis]]}", "hl", null), "\\hl{fixed} [[hypothesis]]");
assert.equal(run("\\hl{[[fixed]] hypothesis}", "hl", null), "[[fixed]] \\hl{hypothesis}");
assert.equal(plain(run("\\hl{a [[b]] c}", "hl", null)), "\\hl{a} b \\hl{c}");
assert.equal(plain(run("\\hl{fix[[ed]]}", "hl", null)), "\\hl{fix}ed");
assert.equal(plain(run("\\textcolor{red}{fixed [[hypothesis]]}", "text", "blue")), "\\textcolor{red}{fixed} \\textcolor{blue}{hypothesis}");
// les deux effets ensemble: enlever l'un garde l'autre
assert.equal(plain(run("\\textcolor{red}{\\hl{fixed [[hypothesis]]}}", "hl", null)), "\\textcolor{red}{\\hl{fixed} hypothesis}");
assert.equal(plain(run("\\hl{\\textcolor{red}{fixed [[hypothesis]]}}", "hl", null)), "\\textcolor{red}{\\hl{fixed} hypothesis}");
assert.equal(plain(run("\\textcolor{red}{\\hl{fixed [[hypothesis]]}}", "text", null)), "\\textcolor{red}{\\hl{fixed}} \\hl{hypothesis}");
// sélection qui inclut les commandes, ou à cheval sur le bord
assert.equal(plain(run("[[\\hl{fixed} hypothesis]]", "hl", null)), "fixed hypothesis");
assert.equal(plain(run("\\hl{fixed [[hypo} the]]sis", "hl", null)), "\\hl{fixed} hypo thesis");
// couper au milieu d'un autre argument casserait le LaTeX: refusé
assert.equal(run("\\hl{a \\textbf{b [[c]]} d}", "hl", null), null);
assert.equal(plain(run("\\hl{a [[\\textbf{b c}]] d}", "hl", null)), "\\hl{a} \\textbf{b c} \\hl{d}");
assert.equal(run("[[a} b]]", "hl", "yellow"), null);
const del = (doc, a, b, forward = false) => deletion(doc, a, b, forward).reverse().reduce((d, [x, y]) => d.slice(0, x) + d.slice(y), doc);
const D = "a \\hl{bc} d"; // a=0, \hl{ = 2..6, bc = 6..8, } = 8
assert.equal(del(D, 8, 9), "a \\hl{b} d"); // retour arrière après "}": efface "c"
assert.equal(del(D, 2, 6), "a\\hl{bc} d"); // retour arrière au début du passage: efface l'espace avant
assert.equal(del(D, 2, 6, true), "a \\hl{c} d");
assert.equal(del(D, 8, 9, true), "a \\hl{bc}d");
assert.equal(del("a \\hl{b} d", 6, 7), "a  d"); // dernière lettre: l'enveloppe part aussi
assert.equal(del(D, 0, 7), "\\hl{c} d"); // sélection à cheval: l'accolade reste
assert.equal(del(D, 2, 9), "a  d");
assert.equal(del("\\textcolor{red}{\\hl{x}}y", 21, 22), "y");
console.log("ok")
