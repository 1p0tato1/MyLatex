import assert from "node:assert";
import { warnParser } from "./src/warns.js";
const parse = warnParser();
const out = [
  "warning: w.tex:4: ",
  'warning: could not represent character "’" (0x2019) in font "ec-lmr10"',
  "warning:   you may need to load the `fontspec` package and use (e.g.) \\setmainfont to",
  "warning:   choose a different font that covers the unrepresentable character(s)",
  "warning: w.tex:4: Underfull \\hbox (badness 10000) detected at line 4",
  "warning: w.tex:7: Overfull \\hbox (3pt too wide) in paragraph at lines 7--8",
  "warning: warnings were issued by the TeX engine; use --print and/or --keep-logs for details.",
  "note: autre chose",
].map(parse).filter(Boolean);
assert.deepEqual(out, [{ file: "w.tex", line: 4, char: "’ (0x2019)" }, { file: "w.tex", line: 7, msg: "Overfull \\hbox (3pt too wide) in paragraph at lines 7--8" }]);
console.log("ok");
