// Recherche dans le texte du PDF: occurrences (sans casse ni accents près) d'une page, avec leur rectangle en unités PDF.
// ponytail: un mot coupé entre deux fragments de texte (césure, changement de police) n'est pas trouvé;
// le rectangle est estimé au prorata des caractères. Suffisant pour s'y rendre.
const fold = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export function matches(items, pageHeight, needle) {
  const n = fold(needle), out = [];
  if (!n) return out;
  for (const it of items) {
    const text = fold(it.str);
    for (let i = text.indexOf(n); i >= 0; i = text.indexOf(n, i + n.length)) {
      const h = Math.max(it.height, 8);
      out.push({ x: it.transform[4] + (it.width * i) / text.length, y: pageHeight - it.transform[5] - h, w: (it.width * n.length) / text.length, h: h + 3 });
    }
  }
  return out;
}
