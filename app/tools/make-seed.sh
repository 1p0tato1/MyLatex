#!/bin/bash
# Fabrique bin/seed-cache : le cache Tectonic pré-rempli (fichiers TeX/polices courants) embarqué dans l'app,
# pour que la 1re compilation n'ait rien à télécharger. Nécessite Internet (une seule fois) et bin/tectonic.
set -euo pipefail
cd "$(dirname "$0")/../.."
SEED="${SEED:-$PWD/bin/seed-cache}"; T="$PWD/bin/tectonic"; W="$(mktemp -d)"
rm -rf "$SEED"; mkdir -p "$SEED"
# 1) les modèles intégrés, extraits de templates.js
node --input-type=module -e '
import { TEMPLATES } from "'"$PWD"'/app/src/templates.js";
import fs from "fs";
for (const [k, v] of Object.entries(TEMPLATES)) fs.writeFileSync(process.argv[1] + "/" + k + ".tex", typeof v === "string" ? v : v.text ?? v.tex ?? "");
' "$W"
# 2) un document avec les paquets les plus courants
cat > "$W/common.tex" <<'TEX'
\documentclass[11pt]{article}
\usepackage[utf8]{inputenc}\usepackage[T1]{fontenc}\usepackage{lmodern,amsmath,amssymb,amsthm,mathtools,graphicx,xcolor,hyperref,booktabs,tabularx,multirow,array,float,subcaption,enumitem,geometry,fancyhdr,natbib,algorithm,algorithmic,listings,tikz,pgfplots,siunitx,microtype,url,cleveref,babel,csquotes,setspace,caption,titlesec}
\begin{document}Hello $\int_0^1 x\,dx$ \textbf{bold} \emph{it}\end{document}
TEX
# 3) les langues de l'interface et les encadrés tcolorbox (un document par langue: un échec n'emporte pas les autres)
for l in french spanish ngerman english; do
  printf '%s\n' '\documentclass{article}' '\usepackage[T1]{fontenc}\usepackage{lmodern}' "\\usepackage[$l]{babel}" '\usepackage[most]{tcolorbox}' '\begin{document}\tableofcontents\section{A} \textbf{b} \emph{i} $x^2$ \begin{tcolorbox}[title=T]x\end{tcolorbox}\end{document}' > "$W/lang-$l.tex"
done
# 4) polices Latin Modern à toutes les tailles courantes (texte et maths, 10/11/12 pt)
for pt in 10 11 12; do
  { printf '%s\n' "\\documentclass[${pt}pt]{article}" '\usepackage[T1]{fontenc}\usepackage{lmodern,amsmath,amssymb}' '\begin{document}'
    for s in tiny scriptsize footnotesize small normalsize large Large LARGE huge Huge; do
      printf '%s\n' "{\\$s a \\textbf{b \\textit{c}} \\textit{d} \\texttt{e} \\textsc{f} \$x_{i_j}^2 \\sum \\mathbb{R}\\mathcal{F}\\mathrm{D}\\mathbf{v}\\mathtt{t} \\lesssim \\gtrsim \\square \\nmid \\mathfrak{g} \\approx\$ \\textsuperscript{re}\\par}"
    done
    printf '%s\n' '\end{document}'; } > "$W/fonts-$pt.tex"
done
# 4 bis) les polices par défaut de LaTeX (sans lmodern), texte, symboles et maths
for pt in 10 11 12; do
  { printf '%s\n' "\\documentclass[${pt}pt]{article}" '\usepackage[T1]{fontenc}\usepackage{textcomp,amsmath,amssymb,times}' '\renewcommand{\rmdefault}{cmr}' '\begin{document}'
    for s in tiny scriptsize footnotesize small normalsize large Large LARGE huge Huge; do
      printf '%s\n' "{\\$s a \\textbf{b \\textit{c}} \\textit{d} \\textsl{g} \\texttt{e} \\textsc{f} \\textsf{h} \\textbullet{} \\textcopyright{} \\textendash{} \\textasciitilde{} \$x_{i_j}^2 \\sum \\mathbb{R}\\mathcal{F}\\mathrm{D}\\mathbf{v}\\mathtt{t} \\lesssim \\square \\mathfrak{g}\$\\par}"
    done
    printf '%s\n' '\begin{itemize}\item a\begin{itemize}\item b\begin{itemize}\item c\end{itemize}\end{itemize}\end{itemize}\end{document}'; } > "$W/fonts-ec-$pt.tex"
done
# 5) les bibliothèques TikZ courantes
printf '%s\n' '\documentclass{article}' '\usepackage{tikz,pgfplots}' '\pgfplotsset{compat=1.18}' '\usepackage{xcolor,soul}' \
  '\usetikzlibrary{arrows,arrows.meta,positioning,calc,shapes.geometric,shapes.misc,shapes.arrows,shapes.multipart,fit,backgrounds,matrix,chains,trees,automata,patterns,intersections,through,angles,quotes,decorations.pathreplacing,decorations.pathmorphing,decorations.markings,shadows}' \
  '\begin{document}\hl{surligne} {\colorlet{mlhl}{cyan!30}\sethlcolor{mlhl}\hl{aussi}} \textcolor{red}{rouge}\begin{tikzpicture}[>=Stealth]\node[draw,rounded corners] (a) {a};\node[draw,right=of a] (b) {b};\draw[->] (a)--(b);\end{tikzpicture}\end{document}' > "$W/lang-tikz.tex"
# 6) les styles de bibliographie courants (un document par style)
BST="plain unsrt abbrv alpha plainnat unsrtnat abbrvnat apalike acm siam ieeetr IEEEtran"
printf '%s\n' '@article{k,author={A. B},title={T},journal={J},year={2020}}' > "$W/refs.bib"
for b in $BST; do
  printf '%s\n' '\documentclass{article}' '\begin{document}\cite{k}' "\\bibliographystyle{$b}\\bibliography{refs}" '\end{document}' > "$W/bib-$b.tex"
done
# le serveur de paquets lâche parfois: 3 essais (le cache garde ce qui est déjà arrivé), et un paquet incomplet arrête le build
for f in "$W"/*.tex; do echo "▶ $(basename "$f")"; ok=; for essai in 1 2 3; do (cd "$W" && TECTONIC_CACHE_DIR="$SEED" "$T" "$f" >/dev/null 2>&1) && { ok=1; break; }; done
  [ -n "$ok" ] || { case "$f" in */lang-*|*/fonts-*) echo "échec: $(basename "$f")"; exit 1 ;; *) echo "  (échec ignoré)" ;; esac; }
done
# Tectonic ignore les erreurs de BibTeX: on vérifie hors ligne que chaque .bst est bien dans le cache
for b in $BST; do (cd "$W" && TECTONIC_CACHE_DIR="$SEED" "$T" -C --keep-logs "bib-$b.tex" >/dev/null 2>&1) && grep -q "The style file: $b.bst" "$W/bib-$b.blg" && ! grep -q "couldn't open" "$W/bib-$b.blg" || { echo "échec: style $b"; exit 1; }; done
echo 9 > "$SEED/.seed-v"; rm -rf "$W"; du -sh "$SEED"
