// Compteur "3/12" dans le panneau de recherche (⌘F): CodeMirror n'en affiche pas.
import { ViewPlugin } from "@codemirror/view";
import { getSearchQuery } from "@codemirror/search";

const MAX = 10000; // au-delà on affiche "10000+": le compte est refait à chaque frappe
export function countLabel(query, state) {
  if (!query.search || !query.valid) return "";
  const { from, to } = state.selection.main, cursor = query.getCursor(state);
  let total = 0, at = 0;
  for (let m = cursor.next(); !m.done && total < MAX; m = cursor.next()) {
    total++;
    if (m.value.from === from && m.value.to === to) at = total;
  }
  return `${at || "–"}/${total}${total === MAX ? "+" : ""}`.replace("–/0", "0/0");
}

export const searchCount = ViewPlugin.define((view) => ({
  update() {
    // après la mise à jour: le panneau vient peut-être seulement d'être créé
    view.requestMeasure({ key: "search-count", read: () => view.dom.querySelector(".cm-search input[name=search]"), write: (input) => {
      if (!input) return;
      let out = input.parentNode.querySelector(".cm-search-count");
      if (!out) {
        out = Object.assign(document.createElement("span"), { className: "cm-search-count" });
        out.setAttribute("aria-live", "polite");
        out.style.cssText = "display:inline-block;min-width:5.5em;margin-right:6px;color:var(--muted);font-variant-numeric:tabular-nums";
        input.after(out);
      }
      const text = countLabel(getSearchQuery(view.state), view.state);
      if (out.textContent !== text) out.textContent = text;
    } });
  },
}));
