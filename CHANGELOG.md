# Changelog

## 0.6.8

### Fixed
- **Citations shown as `?`:** a bibliography style missing offline (such as `unsrtnat`) went unnoticed. The common styles are now bundled, and a missing one is offered for download.

## 0.6.7

### Fixed
- **TikZ libraries** such as `arrows.meta` failed to load offline: the common ones are now bundled, and a missing one is offered for download.
- **`soul`** (used by the highlight button) and LaTeX's default fonts are now bundled too.

## 0.6.6

### Improved
- **Visual mode** uses the full width of the editor pane.
- **Warnings:** “Underfull” spacing notices are hidden. A character missing from the font is now reported as one clear message naming it.

## 0.6.5

### Improved
- **Switching between Code and Visual** keeps the cursor's line at the same height on screen.

## 0.6.4

### Fixed
- **Visual mode:** clicking at the end of a line no longer puts the cursor on the next line (it happened below equations).
- **Full screen:** the top bar now uses the space left free for the window buttons.

## 0.6.3

### New
- **Search in the PDF:** the magnifier above the preview, or ⌘F after clicking in it.
- **Table button:** choose rows and columns.
- **Paste an image** (⌘V) into the code: it is saved in `figures/` and inserted as a figure.
- **Visual mode shows PNG and JPEG figures.**
- **Update banner with a progress bar and percentage.** It is used by updates that start from this version.
- The built-in guide (English and French) covers the recent features.

## 0.6.2

### Improved
- **Find (⌘F)** now shows the current match and the total (3/12).
- **Text selected in the PDF stays visible** when you click back into the code, and ⌘C copies it while nothing is selected in the code.

## 0.6.1

### Fixed
- **`\usepackage[french]{babel}` failed with “Unknown option 'french'”** on a fresh install: French, English, German and Spanish are now bundled, along with `tcolorbox` and common 10/11/12 pt fonts.
- A missing babel language, or a font missing at PDF creation, is now detected and offered for download.

## 0.6.0

### New
- **In-app updates:** when a new version is published, the **Update** button downloads it, checks its signature, replaces the app and restarts. Open tabs and unsaved drafts come back.

Installing 0.6.0 itself is still manual; later versions update from inside the app.

## 0.5.0

### New
- **Text color and highlighting** from the editor toolbar: preset or custom colors, and a transparent swatch that removes the effect, even from part of a colored passage. The needed packages (`xcolor`, `soul`) are added to the preamble.
- **Visual mode shows colors and highlights**, with the LaTeX commands hidden.
- **Add files to an open folder:** the + button of the folder bar creates a new file or copies an existing one.
- The **+ button** next to the tabs now offers a new file, an existing file or an existing folder.

### Improved
- **Smoother PDF preview:** pages appear before their selectable text is built, and off-screen text layers are released.
- **Lower memory use:** the PDF engine and SyncTeX index are released after 15 s of inactivity, drawn pages are released while the window is hidden, and page images are smaller at high zoom.

### Development
- `app/tools/release.sh dev` builds "MyLatex Dev", a test copy with its own settings and cache that runs next to the installed app.

## 0.4.0

### New
- **Open a folder** (File → Open Folder…, ⇧⌘O): the folder's files appear as tabs under the top bar, you can browse into subfolders, and the main document is picked automatically when only one `.tex` file has a `\documentclass`. Images and PDFs are revealed in Finder.
- **Select and copy text in the PDF preview.**
- **Stop a compilation** with the Stop button or ⌘. — it appears when a compile takes more than 1.5 s.
- **Update notification:** MyLatex tells you when a newer version is published on GitHub, with a Download button. It checks at launch and once a day, and can be turned off in Preferences.

### Safer
- **Files changed outside the app** (another editor, `git pull`…) are reloaded when you come back to MyLatex. If you also have unsaved changes, you choose between Overwrite and Reload; saving and auto-save never silently overwrite them.
- **Compilations that loop forever are stopped** after 3 minutes (15 minutes when packages are being downloaded).

### Changed
- The Compile button is hidden while Autocompile is on.
- Save As keeps the extension of non-`.tex` files (`.bib`, `.sty`…), and those files no longer start a compilation on their own.
- Automated tests now run on every build.

## 0.3.0
- Renamed from Plume to MyLatex, with a new icon (settings from Plume are not carried over automatically)
- Help → LaTeX Essentials: five downloadable cheat sheets
- Enter creates a new `\item`; Tab accepts autocompletion
- Hidden title bar
- Fixed Visual mode: crash on empty commands, overlapping math in lists, clicks on formulas
- Error banner can be dismissed

## 0.2.0
- Preferences window (⌘,), 4 UI languages (EN/FR/ES/DE), guides in EN/FR
- English + French spell checking (Bloom-filter dictionaries, automatic or manual language)
- Auto-close brackets/`$`/`\begin…\end`, move/duplicate line
- 7 built-in templates (article, ICML, NeurIPS, IEEE, beamer, CV, letter)
- Collapsible PDF pane, new icon, `.dmg` installer

## 0.1.0
- First release: Tectonic compile with progress, tabs, SyncTeX, Visual mode, themes, autocomplete, outline
