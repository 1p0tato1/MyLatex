// Tableau booktabs de `rows` lignes (en-tête compris) sur `cols` colonnes; `${}` = champs à remplir (Tab).
export function table(rows, cols) {
  const row = () => "    " + Array(cols).fill("${}").join(" & ") + " \\\\\n";
  return "\\begin{table}[ht]\n  \\centering\n  \\begin{tabular}{" + "l".repeat(cols) + "}\n    \\toprule\n" + row() + "    \\midrule\n" +
    Array.from({ length: rows - 1 }, row).join("") + "    \\bottomrule\n  \\end{tabular}\n  \\caption{${}}\n  \\label{tab:${}}\n\\end{table}\n";
}
