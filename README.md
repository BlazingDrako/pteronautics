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

- **From Loom:** the CubeSat power system sample, live and read-only (pan, zoom, select), in a frame: Loom's `embed.html` builds the sample and shows the view the tabs pick (the Systems V, a block diagram, an activity, equations, requirements, states). It is drawn by Loom with Loom's own styles, which is why it is a frame rather than an import, in Loom's dark theme, like the page.

Loom is never copied or screenshotted, so the page always shows it as it is. If it cannot be reached, its figure falls back to text and every link still works. If you rename or move these files in Loom, update `js/site.js`:

- Loom: `embed.html` (and `src/embed.js`); the view names in `js/site.js` (`VIEWS` in the Loom section) are diagram names in Loom's CubeSat sample

The tool names and one-line summaries of Atlas's tools are written into `js/site.js` (the `ATLAS_TOOLS` list), following the Atlas home page; update them there when Atlas gains a tool.

The page opens on one launch, drawn with WebGL2 and no library. Scrolling flies a made-up two-stage rocket through staging and fairing separation, then closes in on the 3U CubeSat it carries, modelled at its true size, and takes it apart. The requirements beside it are the ones in Loom's CubeSat sample (EPS-001 to EPS-004); update them in `index.html` if the sample changes.

- `js/ascent.js`: the launch simulation behind the telemetry and the payload slider (point mass, round still Earth, drag, a linear-tangent second stage solved for a 200 km circular orbit). The Earth is drawn from higher up than the telemetry says, so its curve shows.
- `js/rocket.js`: the vehicle, exhaust, Earth and CubeSat. `createRocket()` returns `draw(state)`.
- `js/panels.js`: the moving drawing for each of Atlas's five disciplines, on 2-D canvases.
- `js/site.js`: the page. `CHAPTERS` holds each chapter's camera and what the vehicle is doing. The clock runs on while a chapter is being read, and the streaks of ice are there to show motion rather than to scale.

Everything is drawn only while it is on screen, and nothing moves by itself for people who ask for reduced motion. Without WebGL2 the page keeps its words and links over a plain backdrop. The layout is designed for desktop. `css/tokens.css` is a copy of Atlas's (keep them in step) and `css/base.css` holds the fonts.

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
