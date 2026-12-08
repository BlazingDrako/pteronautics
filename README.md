# Pteronautics

The home page of the Pteronautics family: free, open-source aerospace engineering that runs in the browser.

| Program | What it's for | Site |
| --- | --- | --- |
| **Pteronautics Atlas** | Learn how the physics works, one concept at a time, with a live visual for every concept | https://blazingdrako.github.io/pteronautics-atlas/ |
| **Pteronautics Loom** | Model the system in SysML: requirements, functions, logical and physical architecture, interfaces and verification, traced end to end | https://blazingdrako.github.io/pteronautics-loom/ |

This repository is only the umbrella site: https://blazingdrako.github.io/pteronautics/

## How the live figures work

GitHub Pages serves this site and the two programs from the same origin, side by side:

```
https://blazingdrako.github.io/pteronautics/          this site
https://blazingdrako.github.io/pteronautics-atlas/    Atlas
https://blazingdrako.github.io/pteronautics-loom/     Loom
```

So the page frames Loom live from `../pteronautics-loom/`, and links into Atlas:

- **From Atlas:** the line-art preview of every tool, on the tool cards. Atlas's Home no longer uses them, so they are kept here in `js/previews.js`.
- **From Loom:** the CubeSat power system sample, live and read-only (pan, zoom, select), in a frame: Loom's `embed.html` builds the sample and shows the view the tabs pick (the Systems V, a block diagram, an activity, equations, requirements, states). It is drawn by Loom with Loom's own styles, which is why it is a frame rather than an import, in Loom's dark theme, like the page.

Loom is never copied or screenshotted, so the page always shows it as it is. If it cannot be reached, its figure falls back to text and every link still works. If you rename or move these files in Loom, update `js/site.js`:

- Loom: `embed.html` (and `src/embed.js`); the view names in `js/site.js` (`VIEWS` in the Loom section) are diagram names in Loom's CubeSat sample

The tool names and one-line summaries of Atlas's tools are written into `js/site.js` (the `ATLAS_TOOLS` list), following the Atlas home page; update them there when Atlas gains a tool.

The page is dark and cinematic, like Atlas's Home: three full-screen live scenes drawn on canvases in `js/site.js` (Earth's limb at orbital sunrise with a satellite crossing; potential flow round a Joukowski wing section, coloured by speed, that you pitch by moving over it; Loom's four layer threads woven across a warp), words in poster type over them, and frosted-glass panels. Each scene runs only while it is on screen and holds still for people who ask for reduced motion. `css/tokens.css` is a copy of Atlas's `css/tokens.css` (keep them in step), `css/base.css` holds the fonts and the brand mark, and the preview styles come from Atlas (`css/previews.css`), so the site keeps its look on its own.

## Run it locally

Clone the three repositories side by side, then serve them together:

```bash
git clone https://github.com/BlazingDrako/pteronautics
```

```bash
git clone https://github.com/BlazingDrako/pteronautics-atlas
```

```bash
git clone https://github.com/BlazingDrako/pteronautics-loom
```

```bash
python3 pteronautics/serve.py
```

It opens http://localhost:8780/pteronautics/ and serves only those three folders, only to this computer (folders named `Atlas` and `Loom` work too). Without the programs beside it, the page still works and shows its fallbacks.

## Publishing

GitHub Pages serves the `main` branch as it is (Settings → Pages → Deploy from a branch: `main`, root). `.nojekyll` makes Pages serve the files without processing them.

## License

Copyright (C) 2026 Andrew Aguiar. Free software under the GNU General Public License v3.0 (see `LICENSE` and `COPYRIGHT`). The bundled fonts are under the SIL Open Font License (see `assets/fonts/`).
