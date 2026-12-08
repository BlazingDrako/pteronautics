// Pteronautics: the umbrella site for Atlas and Loom.
//
// The live figures come straight from the programs, which GitHub Pages serves beside this site on the same
// origin (…/pteronautics-atlas/ and …/pteronautics-loom/). They are imported (or, for Loom,
// framed) at run time, so this page always shows the programs as they are; if one cannot be reached (or a module
// moves), its figures fall back to text and every link still works. To run locally, serve the folder that holds
// all three repositories (see README).

const ATLAS = new URL('../pteronautics-atlas/', document.baseURI).href;
const LOOM = new URL('../pteronautics-loom/', document.baseURI).href;
const $ = sel => document.querySelector(sel);

// ---------------------------------------------------------------- tiny DOM helpers (no dependency on either program)
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}

// ---------------------------------------------------------------- brand and theme (same behaviour as Atlas and Loom)
const BRAND_SVG = `<svg viewBox="0 4 100 100" aria-hidden="true">
<path class="bm-fill" d="M50 10 L54 24 L53 36 C62 35 70 33 78 31 C86 36 92 44 96 54 C80 52 68 56 60 66 L56 76 L50 70 L44 76 L40 66 C32 56 20 52 4 54 C8 44 14 36 22 31 C30 33 38 35 47 36 L46 24 Z"/>
<path class="bm-line" d="M50 10 L54 24 L53 36 C62 35 70 33 78 31 C86 36 92 44 96 54 C80 52 68 56 60 66 L56 76 L50 70 L44 76 L40 66 C32 56 20 52 4 54 C8 44 14 36 22 31 C30 33 38 35 47 36 L46 24 Z"/>
<path class="bm-line" d="M50 72 L50 84"/><path class="bm-flame" d="M50 82 L54 89 L50 97 L46 89 Z"/></svg>`;
for (const el of document.querySelectorAll('[data-brand]')) el.innerHTML = BRAND_SVG;

const THEME_KEY = 'pteronautics-theme';
const resolved = () => { const t = document.documentElement.dataset.theme; return t === 'light' || t === 'dark' ? t : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; };
const ICON = { sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2 V4 M12 20 V22 M2 12 H4 M20 12 H22 M4.9 4.9 L6.3 6.3 M17.7 17.7 L19.1 19.1 M4.9 19.1 L6.3 17.7 M17.7 6.3 L19.1 4.9"/>', moon: '<path d="M20 14.5 A8 8 0 1 1 9.5 4 A6.5 6.5 0 0 0 20 14.5 Z"/>' };
const themeBtn = $('[data-theme-btn]');
function applyTheme() {
  document.documentElement.dataset.resolvedTheme = resolved();
  const dark = resolved() === 'dark';
  themeBtn.innerHTML = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[dark ? 'sun' : 'moon']}</svg>`;
  themeBtn.title = themeBtn.ariaLabel = dark ? 'Switch to the light theme' : 'Switch to the dark theme';
  dispatchEvent(new Event('themechange'));
}
themeBtn.addEventListener('click', () => {
  const t = resolved() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem(THEME_KEY, t); } catch { }
  applyTheme();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
applyTheme();

const whenVisible = (el, fn) => {
  if (typeof IntersectionObserver === 'undefined') return fn();
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '400px' });
  io.observe(el);
};
const fallback = (el, text) => el && el.replaceChildren(h('div', { class: 'ph' }, text));

// ---------------------------------------------------------------- the top bar: solid once the page scrolls; the section you are in
{
  const top = $('[data-top]');
  const links = [...document.querySelectorAll('.top-links a')];
  const paint = () => {
    top.classList.toggle('solid', scrollY > 24);
    let on = null;
    for (const a of links) { const s = document.querySelector(a.getAttribute('href')); if (s && s.getBoundingClientRect().top < innerHeight * 0.4) on = a; }
    for (const a of links) a.classList.toggle('on', a === on);
  };
  addEventListener('scroll', paint, { passive: true });
  addEventListener('resize', paint);
  paint();
}

// ---------------------------------------------------------------- drawings: the hero's flow and Loom's threads
const NS = 'http://www.w3.org/2000/svg';
const LAYERS = ['var(--layer-r)', 'var(--layer-f)', 'var(--layer-l)', 'var(--layer-p)'];
const pathD = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
const svgEl = (vb, inner) => `<svg xmlns="${NS}" viewBox="${vb}" preserveAspectRatio="xMidYMid slice">${inner}</svg>`;

// a NACA 4-digit section (upper and lower surface, chord 1, leading edge at the origin)
function naca(m, p, t, n = 60) {
  const up = [], lo = [];
  for (let i = 0; i <= n; i++) {
    const x = (1 - Math.cos(Math.PI * i / n)) / 2;
    const yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    const yc = x < p ? m / (p * p) * (2 * p * x - x * x) : m / ((1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x * x);
    up.push([x, yc + yt]); lo.push([x, yc - yt]);
  }
  return { up, lo };
}

// the hero: streamlines bend round a wing section, and the four that pass closest leave it as Loom's threads
function heroFlow() {
  const W = 1600, H = 900, LE = 960, C = 420, YC = 430, AOA = 6 * Math.PI / 180;
  const place = ([x, y]) => { const X = x * C, Y = -y * C; return [LE + X * Math.cos(AOA) - Y * Math.sin(AOA), YC + X * Math.sin(AOA) + Y * Math.cos(AOA)]; };
  const { up, lo } = naca(0.02, 0.4, 0.12);
  const U = up.map(place), L = lo.map(place);
  const foil = pathD([...U, ...L.slice().reverse()]) + 'Z';
  const TE = U[U.length - 1][0], TEy = U[U.length - 1][1];
  // the section's centre line and half thickness at x, sampled on a fine grid
  const lerp = (P, x) => { for (let i = 1; i < P.length; i++) if (P[i][0] >= x) { const [a, b] = [P[i - 1], P[i]], t = (x - a[0]) / ((b[0] - a[0]) || 1); return a[1] + t * (b[1] - a[1]); } return P[P.length - 1][1]; };
  const centre = x => x < LE ? YC + (x - LE) * Math.tan(AOA) * Math.exp((x - LE) / 160)
    : x > TE ? TEy + (x - TE) * Math.tan(AOA) * 0.6 * Math.exp(-(x - TE) / 420)
      : (lerp(U, x) + lerp(L, x)) / 2;
  const half = x => x <= LE || x >= TE ? 0 : (lerp(L, x) - lerp(U, x)) / 2;
  const stream = (y0) => {
    const d = y0 - YC, s = Math.sign(d) || 1, ad = Math.abs(d);
    const follow = Math.exp(-((d / 300) ** 2)), push = 1.15 * Math.exp(-ad / 240), blur = 8 + ad * 0.5;
    const pts = [];
    for (let x = -40; x <= W + 40; x += 12) {
      // thickness felt further out is smoothed over a wider stretch
      let t = 0, n = 0;
      for (let k = -3; k <= 3; k++) { const w = Math.exp(-k * k / 4); t += w * half(x + k * blur); n += w; }
      pts.push([x, y0 + follow * (centre(x) - YC) + s * push * (t / n) + s * Math.max(0, 1 - ad / 60) * 6]);
    }
    return pts;
  };
  let lines = '', runs = '', threads = '';
  const rows = [];
  for (let y0 = YC - 15 - 30 * 15; y0 <= H + 30; y0 += 30) rows.push(y0);
  const near = rows.slice().sort((a, b) => Math.abs(a - YC) - Math.abs(b - YC)).slice(0, 4).sort((a, b) => a - b);
  rows.forEach((y0, k) => {
    let pts = stream(y0);
    if (near.includes(y0)) pts = pts.filter(p => p[0] <= LE - 140);   // the stretch before the wing stays plain
    const d = pathD(pts);
    lines += `<path class="fl-stream" d="${d}"/>`;
    if (k % 2 && !near.includes(y0)) runs += `<path class="fl-run" d="${d}" style="animation-delay:${(-k * 0.37) % 2.2}s"/>`;
  });
  near.forEach((y0, i) => {
    // from just ahead of the wing the line takes a layer's colour; behind it the four weave across one another
    const pts = stream(y0).filter(p => p[0] >= LE - 152).map(([x, y]) => {
      const r = Math.max(0, Math.min(1, (x - TE - 30) / 280));
      return [x, y + r * ((TEy + 40 - y) * 0.6 + 30 * Math.sin((x - TE) / 64 + i * Math.PI / 2))];
    });
    const d = pathD(pts), c = LAYERS[i];
    threads += `<path class="fl-glow" d="${d}" style="stroke:${c}"/><path class="fl-thread" d="${d}" style="stroke:${c}"/><path class="fl-spark" pathLength="1000" d="${d}" style="stroke:${c};animation-delay:${-i * 1.75}s"/>`;
    const kx = TE + 330 + i * 64, kp = pts.reduce((a, p) => Math.abs(p[0] - kx) < Math.abs(a[0] - kx) ? p : a);
    threads += `<circle class="fl-knot" cx="${kp[0].toFixed(1)}" cy="${kp[1].toFixed(1)}" r="5" style="stroke:${c}"/>`;
  });
  return svgEl(`0 0 ${W} ${H}`, lines + runs + threads + `<path class="fl-foil" d="${foil}"/>`);
}

// Loom's band: the four layer threads woven across a warp
function loomThreads() {
  const W = 1000, H = 600;
  let warp = '', out = '';
  for (let x = 40; x < W; x += 48) warp += `<path class="lt-warp" d="M${x} 0V${H}"/>`;
  LAYERS.forEach((c, i) => {
    const pts = [];
    for (let x = -20; x <= W + 20; x += 10) pts.push([x, H * 0.5 + (90 + i * 18) * Math.sin(x / (150 + i * 23) + i * 1.3) * (0.4 + 0.6 * Math.sin(x / 520 + i))]);
    const d = pathD(pts);
    out += `<path class="lt-glow" d="${d}" style="stroke:${c}"/><path class="lt-line" d="${d}" style="stroke:${c}"/><path class="lt-run" pathLength="1000" d="${d}" style="stroke:${c};animation-delay:${-i * 2.2}s"/>`;
  });
  return svgEl(`0 0 ${W} ${H}`, warp + out);
}
$('[data-hero-art]').innerHTML = heroFlow();
$('[data-loom-art]').innerHTML = loomThreads();

// ---------------------------------------------------------------- Atlas: every tool, with Atlas's own preview drawings
// (titles and one-line summaries follow Atlas's tool list in js/app.js; the drawings are Atlas's, copied into js/previews.js)
const ATLAS_TOOLS = [
  ['Aerodynamics', 'Wings, shocks and flow you can paint into.', [
    ['airfoil', 'Airfoil Lab', 'Viscous airfoil analysis with live pressure, streamlines, boundary layer, transition and stall.'],
    ['wings', 'Wings & 3D Aero', 'Lift across the span, tip vortices and induced drag, and where a wing stalls first.'],
    ['compressible', 'Shocks & Nozzles', 'Shocks, expansion fans and nozzles you can see, down to Mach diamonds in the plume.'],
    ['cfd', 'Fluid Flow Sandbox', 'Real-time 2-D viscous flow on your GPU: draw obstacles and drag them through the fluid.']]],
  ['Propulsion', 'Cycles, rockets, jets and rotors, station by station.', [
    ['cycles', 'Thermodynamic Cycles', 'Otto, Diesel, Brayton and pulse cycles, in a running cylinder or a gas turbine.'],
    ['rocket', 'Rocket Engines', 'Size a liquid engine from a thrust requirement, burn a solid grain back, stage a launcher.'],
    ['turbine', 'Jet Engine Cycles', 'Turbojets to scramjets station by station, with a cut-away and a T–s diagram.'],
    ['heat', 'Heat Transfer', 'Layered walls, convection correlations, and radiation from the Planck spectrum to shields.'],
    ['rotors', 'Propellers & Rotors', 'Blade element momentum theory, helicopter power and autorotation, multirotor endurance.']]],
  ['Structures', 'Beams, frames and materials that bend where you push.', [
    ['structures', 'Structures Workbench', 'Free-body diagrams, frames and trusses, 2-D FEA, sections, vibration and buckling.'],
    ['materials', 'Fatigue & Composites', 'Watch a crack grow cycle by cycle, count a flight\'s load cycles, and build a laminate ply by ply.']]],
  ['Flight & space', 'From the atmosphere to orbit and back.', [
    ['flight', 'Flight & Atmosphere', 'The standard atmosphere, performance, the envelope and stability for five aircraft.'],
    ['gnc', 'Guidance & Navigation', 'Control loops, fly-by-wire, autopilots, navigation and INS/GNSS filtering.'],
    ['orbits', 'Orbital Mechanics', 'The six elements in 3D, transfers, ground tracks and Δv budgets from the pad to Mars.'],
    ['launch', 'Launch & Reentry', 'Fly a gravity turn through max-Q into orbit, then bring a capsule home through reentry.'],
    ['spacecraft', 'Spacecraft Systems', 'Flip a spinning body, slew it with reaction wheels, and close its power, thermal and link budgets.']]],
  ['Reference', 'Every formula, solved for any variable.', [
    ['formulas', 'Formula Library', 'Aerospace formulas you can solve for any variable, with a plot and units.']]],
];
{
  const box = $('[data-atlas-tools]');
  const count = ATLAS_TOOLS.reduce((n, g) => n + g[2].length, 0);
  $('[data-tool-count]').textContent = String(count).padStart(2, '0');
  const pad = n => String(n).padStart(2, '0');
  const arrow = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>';
  const tool = (PREVIEWS, [id, title, blurb]) => {
    const art = PREVIEWS && PREVIEWS[id] ? (() => { try { return PREVIEWS[id](); } catch { return ''; } })() : '';
    return h('a', { class: 'tool m-card', href: `${ATLAS}#/${id}` },
      h('div', { class: 'card-preview', html: art }),
      h('div', { class: 'tool-body' }, h('div', { class: 'tool-name' }, h('span', {}, title), h('i', { html: arrow })), h('span', { class: 'tool-blurb' }, blurb)));
  };
  const paint = (PREVIEWS = null) => {
    box.replaceChildren(...ATLAS_TOOLS.map(([group, line, tools]) => h('div', { class: 'discipline' },
      h('div', { class: 'disc-head' }, h('h4', { class: 'disc-name' }, group, h('span', { class: 'mono' }, pad(tools.length))), h('p', { class: 'disc-line' }, line)),
      h('div', { class: 'disc-tools' }, tools.map(t => tool(PREVIEWS, t))))));
  };
  paint();
  import('./previews.js').then(m => {
    paint(m.PREVIEWS);
    // Atlas's band: one of its drawings, large, always moving
    const art = $('[data-atlas-art]');
    if (m.PREVIEWS.orbits) art.replaceChildren(h('div', { class: 'card-preview big', html: m.PREVIEWS.orbits() }));
  }).catch(() => { });
}

// ---------------------------------------------------------------- Loom: the CubeSat sample, live in a frame
// Loom's embed page builds a sample model and shows one of its views, read-only (pan, zoom, select). It is drawn
// by Loom with Loom's own styles, so it sits in a frame; the tabs choose the view, and the frame follows the
// site's theme.
{
  const box = $('[data-loom]'), tabs = $('[data-loom-tabs]'), frameBox = $('[data-loom-frame]'), cap = $('[data-loom-caption]');
  const VIEWS = [
    ['v:home', 'Systems V', 'The Systems V: how far each stage is, from stakeholder needs down to the parts and back up through verification.'],
    ['Power system structure', 'Blocks', 'A block definition diagram: the spacecraft, its electrical power system and what they are made of.'],
    ['Power flow', 'Activity', 'An activity diagram: harvesting, storing and regulating power, in swimlanes for the blocks that do each step.'],
    ['Energy budget', 'Equations', 'A parametric diagram: the orbit-average power, solved live and checked against its 7 W requirement.'],
    ['Power requirements', 'Requirements', 'A requirement diagram: what satisfies each requirement and which test verifies it.'],
    ['Power modes', 'States', 'A state machine: the power system\'s safe, sunlit and eclipse modes.'],
  ];
  let frame = null, current = '';
  const src = (view) => `${LOOM}embed.html?sample=cubesat&view=${encodeURIComponent(view)}&theme=${resolved()}`;
  const show = (view) => {
    current = view;
    for (const b of tabs.querySelectorAll('button')) b.setAttribute('aria-selected', String(b.dataset.view === view));
    const v = VIEWS.find(x => x[0] === view);
    if (!frame) {
      frame = h('iframe', { title: 'A live view of the CubeSat sample in Pteronautics Loom', loading: 'lazy', src: src(view) });
      frame.addEventListener('load', () => frameBox.querySelector('.ph')?.remove());
      frameBox.append(frame);
    } else frame.src = src(view);
    cap.textContent = `${v ? v[2] : ''} Drag to pan, scroll to zoom.`;
  };
  if (box) {
    tabs.replaceChildren(...VIEWS.map(([view, label]) => h('button', { type: 'button', role: 'tab', 'data-view': view, 'aria-selected': 'false', onclick: () => show(view) }, label)));
    whenVisible(box, () => {
      // only frame Loom when it is there; otherwise keep the link
      fetch(LOOM + 'embed.html', { method: 'HEAD' }).then(r => { if (!r.ok) throw new Error(String(r.status)); show(VIEWS[0][0]); })
        .catch(() => { fallback(frameBox, 'The live model loads from Loom, which could not be reached just now.'); tabs.hidden = true; cap.textContent = ''; });
    });
    addEventListener('themechange', () => { frame?.contentWindow?.postMessage({ theme: resolved() }, location.origin); });
  }
}
