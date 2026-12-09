import assert from "node:assert";
import { EditorState } from "@codemirror/state";
import { SearchQuery } from "@codemirror/search";
import { countLabel } from "./search-count.js";
const doc = "un deux un trois UN";
const label = (search, anchor = 0, head = anchor) => countLabel(new SearchQuery({ search }), EditorState.create({ doc, selection: { anchor, head } }));
assert.equal(label("un"), "–/3"); // aucune occurrence sélectionnée
assert.equal(label("un", 0, 2), "1/3");
assert.equal(label("un", 8, 10), "2/3");
assert.equal(label("un", 17, 19), "3/3");
assert.equal(label("zzz"), "0/0");
assert.equal(label(""), "");
console.log("ok");
