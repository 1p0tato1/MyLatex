// Avertissements de Tectonic -> {file, line, msg} ou {file, line, char} (caractère absent de la police); le bruit renvoie null.
// Un caractère absent arrive sur plusieurs lignes: "paper.tex:4: " (vide), "could not represent character …", puis des conseils.
export function warnParser() {
  let at = null; // position annoncée par la ligne vide précédente
  return (line) => {
    const m = line.match(/^warning: (?:(.+?\.tex):(\d+): )?(.*)$/);
    if (!m) return null;
    const [, file, n, msg] = m, here = file ? { file, line: +n } : null;
    if (here && !msg.trim()) { at = here; return null; }
    const ch = msg.match(/^could not represent character "(.+?)" \((0x[0-9a-f]+)\)/i);
    if (ch) { const pos = here || at; at = null; return { file: pos?.file, line: pos?.line || 0, char: `${ch[1]} (${ch[2]})` }; }
    // Underfull: simple espacement, rien à corriger (Overfull, lui, est gardé: le texte dépasse dans la marge)
    if (/^Underfull |warnings were issued|^\s*(you may need to load|choose a different font)/.test(msg)) return null;
    return { file, line: n ? +n : 0, msg };
  };
}
