// Pteronautics: the umbrella site for Atlas and Loom.
//
// The page opens on one launch. js/ascent.js simulates it, js/rocket.js draws the vehicle, the Earth and the CubeSat, and
// scrolling flies it. Below: Atlas's disciplines, each with a moving drawing (js/panels.js), and Loom's CubeSat sample,
// framed live from ../pteronautics-loom/ so the page always shows Loom as it is.
import { createRocket, PART, SAT_AT } from './rocket.js';
import { fly, deltaV, LEO_NEED } from './ascent.js';
import { DRAWINGS } from './panels.js';

const ATLAS = new URL('../pteronautics-atlas/', document.baseURI).href;
const LOOM = new URL('../pteronautics-loom/', document.baseURI).href;
const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, span = (x, a, b) => clamp((x - a) / (b - a), 0, 1), smooth = x => x * x * (3 - 2 * x);

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.filter(k => k != null));
  return el;
}

for (const el of $$('[data-brand]')) el.innerHTML = '<svg viewBox="0 4 100 100" aria-hidden="true"><path class="bm-line" d="M50 10 L54 24 L53 36 C62 35 70 33 78 31 C86 36 92 44 96 54 C80 52 68 56 60 66 L56 76 L50 70 L44 76 L40 66 C32 56 20 52 4 54 C8 44 14 36 22 31 C30 33 38 35 47 36 L46 24 Z"/><path class="bm-flame" d="M50 82 L54 89 L50 97 L46 89 Z"/></svg>';

// ---------------------------------------------------------------- the launch
// One entry per chapter: the rocket's lean from vertical, where the camera stands (degrees round and up), how far off in
// metres, the point it looks at, where that lands on the stage, the height the Earth is seen from (km), and what the vehicle is doing.
const CHAPTERS = [
  { tilt: 40, az: -8, el: 2, dist: 182, target: [0, 33, 0], shift: [0.38, 0.1], alt: 110, dim: 1, burn1: 1, burn2: 0, wind: 1, sep: 0, fair: 0, free: 0, wings: 0, apart: 0, level: 0, spin: 0 },
  { tilt: 60, az: 10, el: 4, dist: 104, target: [0, 47, 0], shift: [0.4, 0.1], alt: 160, dim: 0.95, burn1: 0, burn2: 1, wind: 0.6, sep: 1, fair: 0, free: 0, wings: 0, apart: 0, level: 0, spin: 0 },
  { tilt: 74, az: 56, el: 8, dist: 40, target: [0, 60, 0], shift: [0.44, 0.06], alt: 210, dim: 0.95, burn1: 0, burn2: 0.8, wind: 0.45, sep: 2.4, fair: 0.5, free: 0, wings: 0, apart: 0, level: 0, spin: 0 },
  { tilt: 88, az: 26, el: 17, dist: 2.4, target: SAT_AT, shift: [0.42, -0.07], alt: 420, dim: 0.55, burn1: 0, burn2: 0, wind: 0, sep: 4, fair: 3, free: 1, wings: 1, apart: 1, level: 1, spin: 0 },
];
{
  const flight = $('[data-flight]'), stage = $('[data-stage]'), sections = $$('[data-chapter]'), svg = $('[data-threads]'), hud = $('[data-hud]');
  const copies = sections.map(s => s.firstElementChild), sim = fly(10), clock = t => `T+${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`, km = v => v < 9950 ? (v / 1e3).toFixed(1) : Math.round(v / 1e3).toLocaleString('en-US');
  const EVENTS = [[sim.maxq.t, 'Max Q'], [sim.sep, 'Staging'], [sim.fairing, 'Fairing'], [sim.cutoff, 'Orbit'], [sim.cutoff + 180, 'CubeSat']], LAST = sim.cutoff + 200;
  const TIMES = [sim.maxq.t - 8, sim.sep + 11, sim.fairing + 5, LAST];
  $('[data-fair-time]').textContent = clock(sim.fairing); $('[data-fair-alt]').textContent = `${Math.round(sim.at(sim.fairing).h / 1e3)} km`; $('[data-maxq]').textContent = `${(sim.maxq.q / 1e3).toFixed(1)} kPa`; $('[data-fair-q]').textContent = `${sim.at(sim.fairing).q.toFixed(1)} Pa`;
  const rail = $('[data-events]'); rail.append(...EVENTS.map(([t, name]) => h('li', { style: `left:${Math.sqrt(t / LAST) * 100}%`, 'data-at': t }, h('span', {}, name))));
  let craft = null; try { craft = createRocket($('[data-sky]'), $('[data-craft]')); } catch (e) { console.error(e); } if (!craft) document.documentElement.classList.add('no-gl');

  const load = $('[data-payload]'), budget = () => {
    const p = +load.value, [a, b] = deltaV(p), all = a + b, spare = all - LEO_NEED, f = v => (v / 1e3).toFixed(2);
    load.style.setProperty('--at', `${(p - load.min) / (load.max - load.min) * 100}%`); $('[data-payload-out]').textContent = `${p.toFixed(1)} t`; $('[data-dv1]').style.width = `${a / 145}%`; $('[data-dv2]').style.width = `${b / 145}%`; $('[data-dv]').textContent = `${f(all)} km/s`;
    const v = $('[data-verdict]'); v.textContent = spare >= 0 ? `Reaches low orbit with ${f(spare)} km/s to spare.` : `Falls ${f(-spare)} km/s short of low orbit.`; v.classList.toggle('short', spare < 0);
  };
  $('[data-need]').style.left = `${LEO_NEED / 145}%`; load.addEventListener('input', budget); budget();

  // CubeSat requirements → parts, each with a thread drawn from the words to the part that meets them
  const reqs = $$('[data-part]'); let chosen = null;
  const threads = reqs.map(() => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = '<path/><circle r="4"/>'; svg.append(g); return g; });
  const pick = b => { chosen = b; for (const r of reqs) r.setAttribute('aria-pressed', String(r === b)); wake(); };
  for (const b of reqs) for (const e of ['pointerenter', 'focus', 'click']) b.addEventListener(e, () => pick(b)); $('[data-reqs]').addEventListener('pointerleave', () => pick(null));

  let gone = 0, rush = 0, lastY = scrollY, rest = 0, chapter = -1, tops = [], seen = true, raf = 0, last = 0, time = 0, pos = null, px = 0, py = 0; const st = { focus: 0, lit: Array(11).fill(1), x: 0, y: 0 };
  const measure = () => { const y0 = scrollY; tops = sections.map(s => s.getBoundingClientRect().top + y0); };
  const where = () => { let i = 0; while (i < tops.length - 1 && scrollY >= tops[i + 1]) i++; if (i === tops.length - 1) return i; return i + smooth(span((scrollY - tops[i]) / (tops[i + 1] - tops[i]), 0.44, 1)); };
  const frame = now => {
    raf = 0; if (!seen || !craft) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016), ease = r => REDUCE ? 1 : 1 - Math.exp(-dt * r); last = now; if (!REDUCE) time += dt;
    const goal = where(); pos = pos == null ? goal : lerp(pos, goal, ease(7)); if (Math.abs(goal - pos) < 1e-4) pos = goal;
    const i = Math.min(CHAPTERS.length - 2, Math.floor(pos)), f = pos - i, a = CHAPTERS[i], b = CHAPTERS[i + 1], s = {};
    for (const k of Object.keys(a)) s[k] = Array.isArray(a[k]) ? a[k].map((v, j) => lerp(v, b[k][j], f)) : lerp(a[k], b[k], f);
    s.dist = a.dist * (b.dist / a.dist) ** f; const w = (a.dist - s.dist) / (a.dist - b.dist); s.target = a.target.map((v, j) => lerp(v, b.target[j], i === 2 ? w : f));   // an even zoom, however large
    if (i === 0) { s.burn1 = 1 - span(f, 0.3, 0.42); const k = span(f, 0.42, 1); s.sep = k * k * (2 - k); s.burn2 = span(f, 0.76, 0.9); }
    if (i === 1) s.fair = 0.5 * span(f, 0.45, 1) ** 1.3;
    if (i === 2) { s.burn2 = 0.8 * (1 - span(f, 0.05, 0.25)); s.free = span(f, 0.35, 0.95) ** 2; s.wings = smooth(span(f, 0.68, 0.88)); s.apart = smooth(span(f, 0.82, 1)); s.spin = (1 - smooth(span(f, 0.35, 0.95))) * 1.6; }
    s.dist *= Math.max(1, 1.5 / (innerWidth / innerHeight)); st.x = lerp(st.x, REDUCE ? 0 : px, ease(2.5)); st.y = lerp(st.y, REDUCE ? 0 : py, ease(2.5));
    const calm = pos > 2.5 ? 0.4 : 1;
    // under way: it climbs into frame, surges and sways against the camera, and leaves the ice it sheds behind
    const thrust = clamp(1 - Math.max(0, pos - 2) * 3, 0, 1), arrive = REDUCE ? 1 : 1 - (1 - clamp(time / 2.6, 0, 1)) ** 4; rush = lerp(rush, REDUCE ? 0 : clamp(Math.abs(scrollY - lastY) / dt / 2600, 0, 1), ease(4)); lastY = scrollY; s.wind *= 1 + rush * 0.8; gone += dt * (40 + 340 * s.wind) * (1 + rush);
    const wave = (w, p, a) => REDUCE ? 0 : Math.sin(time * w + p) * a * thrust, climb = REDUCE ? 0 : 1 - Math.exp(-rest / 14);      // sway, and the slow pitch-over of a real ascent
    s.vapour = clamp(1 - pos * 1.8, 0, 1); s.roll = wave(0.37, 0, 0.13) + wave(0.83, 2, 0.03); s.dist *= 1 + wave(0.29, 1.2, 0.05) - rush * 0.05 * thrust; s.tilt += climb * 5 * thrust; s.alt += climb * 14 * thrust;
    s.shift = [s.shift[0] + wave(0.47, 0.6, 0.022) + wave(1.13, 0, 0.006), s.shift[1] + wave(0.59, 2.1, 0.026) + wave(1.37, 1, 0.006)];
    s.target = [s.target[0], s.target[1] + (1 - arrive) * 130 * (pos < 0.5 ? 1 : 0) - (REDUCE ? 0 : Math.sin(time * 0.62) * 0.022 * s.dist * thrust + rush * 0.03 * s.dist * thrust), s.target[2]]; s.tilt += REDUCE ? 0 : Math.sin(time * 0.41 + 1) * 2.2 * thrust; s.gone = gone; s.az += st.x * 5 * calm + (REDUCE ? 0 : Math.sin(time * 0.24)) * 5 * calm; s.el += st.y * 2 * calm;
    const parts = chosen && pos > 2.6 ? chosen.dataset.part.split(' ').map(p => PART[p]) : null; st.focus = lerp(st.focus, parts ? 1 : 0, ease(9)); st.lit = st.lit.map((v, k) => lerp(v, !parts || parts.includes(k) ? 1 : 0, ease(9)));
    craft.draw({ ...s, time, focus: st.focus, lit: st.lit });
    const at = pos > 2.98 ? 3 : i; if (at !== chapter) { chapter = at; rest = 0; } if (!REDUCE) rest = Math.min([60, 25, 150, 1e5][at], rest + dt);   // the clock keeps running while you read
    const T = lerp(TIMES[i], TIMES[i + 1], f) + rest * (at === 3 ? 1 : 1 - f), q = sim.at(T); $('[data-t]').textContent = clock(T); $('[data-v]').textContent = Math.round(q.v * 3.6).toLocaleString('en-US'); $('[data-h]').textContent = km(q.h); $('[data-x]').textContent = km(q.x);
    hud.style.setProperty('--p', Math.min(1, Math.sqrt(T / LAST))); for (const li of rail.children) li.classList.toggle('past', T >= +li.dataset.at);
    hud.style.opacity = span(flight.getBoundingClientRect().bottom / innerHeight, 0.72, 0.95); for (const c of copies) { const y = Math.abs(c.getBoundingClientRect().top) / innerHeight, o = 1 - span(y, 0.01, 0.09); c.style.opacity = o; c.style.visibility = o ? '' : 'hidden'; }   // words fade in place; they never cross the bars
    const show = span(pos, 2.88, 3) * +copies[3].style.opacity; svg.style.opacity = show;
    if (show > 0) { const box = stage.getBoundingClientRect(); reqs.forEach((r, k) => { const o = r.getBoundingClientRect(), x0 = o.right - box.left, y0 = o.top - box.top + o.height / 2, [x1, y1] = craft.project(PART[r.dataset.part.split(' ')[0]]), m = Math.max(60, (x1 - x0) * 0.5), g = threads[k];
      g.firstChild.setAttribute('d', `M${x0} ${y0} C${x0 + m} ${y0} ${x1 - m} ${y1} ${x1} ${y1}`); g.lastChild.setAttribute('cx', x1); g.lastChild.setAttribute('cy', y1); g.setAttribute('class', chosen === r ? 'on' : chosen ? 'off' : ''); }); }
    if (!REDUCE) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf && seen) raf = requestAnimationFrame(frame); };
  addEventListener('resize', () => { measure(); wake(); }); addEventListener('scroll', wake, { passive: true });
  addEventListener('pointermove', e => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; document.documentElement.classList.toggle('landed', !seen); wake(); }, { rootMargin: '-72px 0px 0px 0px' }).observe(flight);
  document.fonts.load('700 40px "Space Grotesk"').then(() => { craft?.letter(); measure(); wake(); }); measure(); wake();
}

// ---------------------------------------------------------------- the statement, lit word by word as it is read
{
  const p = $('[data-lit]'); p.innerHTML = p.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' '); const words = [...p.children];
  const light = () => { const r = p.getBoundingClientRect(), k = REDUCE ? 1 : span(innerHeight * 0.86 - r.top, 0, innerHeight * 0.42 + r.height * 0.5); words.forEach((w, i) => { w.style.opacity = 0.16 + 0.84 * clamp(k * (words.length + 5) - i, 0, 5) / 5; }); };
  addEventListener('scroll', light, { passive: true }); addEventListener('resize', light); light();
}

// ---------------------------------------------------------------- Atlas: five disciplines, one open at a time
const ATLAS_TOOLS = [
  ['Aerodynamics', 'Aero', [
    ['airfoil', 'Airfoil Lab', 'Viscous airfoil analysis with live pressure, streamlines, boundary layer, transition and stall.'],
    ['wings', 'Wings & 3D Aero', 'Lift across the span, tip vortices and induced drag, and where a wing stalls first.'],
    ['compressible', 'Shocks & Nozzles', 'Shocks, expansion fans and nozzles you can see, down to Mach diamonds in the plume.'],
    ['cfd', 'Fluid Flow Sandbox', 'Real-time 2-D viscous flow on your GPU: draw obstacles and drag them through the fluid.']]],
  ['Propulsion', 'Propulsion', [
    ['cycles', 'Thermodynamic Cycles', 'Otto, Diesel, Brayton and pulse cycles, in a running cylinder or a gas turbine.'],
    ['rocket', 'Rocket Engines', 'Size a liquid engine from a thrust requirement, burn a solid grain back, stage a launcher.'],
    ['space', 'Space Propulsion', 'Nuclear thermal rockets, ion and Hall thrusters, arcjets and sails, each engine shown working.'],
    ['turbine', 'Jet Engine Cycles', 'Turbojets to scramjets station by station, with a cut-away and a T–s diagram.'],
    ['heat', 'Heat Transfer', 'Layered walls, convection correlations, and radiation from the Planck spectrum to shields.'],
    ['rotors', 'Propellers & Rotors', 'Blade element momentum theory, helicopter power and autorotation, multirotor endurance.']]],
  ['Structures', 'Structures', [
    ['structures', 'Structures Workbench', 'Free-body diagrams, frames and trusses, 2-D FEA, sections, vibration and buckling.'],
    ['materials', 'Fatigue & Composites', 'Watch a crack grow cycle by cycle, count a flight\'s load cycles, and build a laminate ply by ply.']]],
  ['Flight & space', 'Flight & space', [
    ['flight', 'Flight & Atmosphere', 'The standard atmosphere, performance, the envelope and stability for five aircraft.'],
    ['gnc', 'Guidance & Navigation', 'Control loops, fly-by-wire, autopilots, navigation and INS/GNSS filtering.'],
    ['orbits', 'Orbital Mechanics', 'The six elements in 3D, transfers, ground tracks and Δv budgets from the pad to Mars.'],
    ['launch', 'Launch & Reentry', 'Fly a gravity turn through max-Q into orbit, then bring a capsule home through reentry.'],
    ['spacecraft', 'Spacecraft Systems', 'Flip a spinning body, slew it with reaction wheels, and close its power, thermal and link budgets.']]],
  ['Reference', 'Reference', [
    ['formulas', 'Formula Library', 'Aerospace formulas you can solve for any variable, with a plot and units.']]],
];
{
  const box = $('[data-disciplines]'), LINES = ['See the air move, from a wing section to a shock wave.', 'Size an engine, then watch it run.', 'Load it, bend it, crack it, fix it.', 'Fly the climb, reach the orbit, come home.', 'Every formula, solvable for any variable.'];
  const panels = ATLAS_TOOLS.map(([name, , tools], i) => h('section', { class: 'panel', 'aria-label': name }, h('canvas', { 'aria-hidden': 'true' }), h('button', { type: 'button', 'aria-expanded': 'false' }, h('span', {}, name)), h('div', { class: 'panel-body' }, h('p', {}, LINES[i]), h('ul', {}, ...tools.map(([id, title, blurb]) => h('li', {}, h('a', { href: `${ATLAS}#/${id}`, title: blurb }, title)))))));
  box.append(...panels); let open = 0, raf = 0, seen = false, t0 = performance.now(); const times = panels.map((_, i) => 1.3 + i * 0.4);
  const paint = i => { const c = panels[i].firstChild, d = Math.min(devicePixelRatio || 1, 1.5), w = c.clientWidth, hh = c.clientHeight; if (!w) return; if (c.width !== Math.round(w * d) || c.height !== Math.round(hh * d)) { c.width = Math.round(w * d); c.height = Math.round(hh * d); } const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, hh); DRAWINGS[i](x, w, hh, times[i]); };
  const loop = now => { raf = 0; if (!seen) return; times[open] += Math.min(0.05, (now - t0) / 1000); t0 = now; paint(open); raf = requestAnimationFrame(loop); };
  const set = i => { open = i; panels.forEach((p, j) => { p.classList.toggle('open', i === j); p.querySelector('button').setAttribute('aria-expanded', String(i === j)); }); };
  panels.forEach((p, i) => { p.addEventListener('pointerenter', () => set(i)); p.addEventListener('focusin', () => set(i)); p.querySelector('button').addEventListener('click', () => set(i)); });
  const all = () => panels.forEach((_, i) => paint(i)); set(0); document.fonts.ready.then(all); addEventListener('resize', all);
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; if (seen && !REDUCE && !raf) { t0 = performance.now(); raf = requestAnimationFrame(loop); } }).observe(box);
}

// ---------------------------------------------------------------- Loom: the CubeSat sample, live in a frame
const VIEWS = [
  ['v:home', 'Systems V', 'The Systems V: how far each stage is, from stakeholder needs down to the parts and back up through verification.'],
  ['Power system structure', 'Blocks', 'A block definition diagram: the spacecraft, its electrical power system and what they are made of.'],
  ['Power flow', 'Activity', 'An activity diagram: harvesting, storing and regulating power, in swimlanes for the blocks that do each step.'],
  ['Energy budget', 'Equations', 'A parametric diagram: the orbit-average power, solved live and checked against its 7 W requirement.'],
  ['Power requirements', 'Requirements', 'A requirement diagram: what satisfies each requirement and which test verifies it.'],
  ['Power modes', 'States', 'A state machine: the power system\'s safe, sunlit and eclipse modes.'],
];
{
  const box = $('[data-loom]'), tabs = $('[data-loom-tabs]'), frameBox = $('[data-loom-frame]'), cap = $('[data-loom-caption]'); let frame = null;
  const show = view => {
    for (const b of tabs.children) b.setAttribute('aria-pressed', String(b.dataset.view === view));
    const src = `${LOOM}embed.html?sample=cubesat&view=${encodeURIComponent(view)}&theme=dark`;
    if (!frame) { frame = h('iframe', { title: 'A live view of the CubeSat sample in Pteronautics Loom', src }); frame.addEventListener('load', () => frameBox.querySelector('.ph')?.remove()); frameBox.append(frame); } else frame.src = src;
    cap.textContent = `${VIEWS.find(v => v[0] === view)[2]} Drag to pan, scroll to zoom.`;
  };
  tabs.append(...VIEWS.map(([view, label]) => h('button', { type: 'button', 'data-view': view, 'aria-pressed': 'false', onclick: () => show(view) }, label)));
  const load = () => fetch(LOOM + 'embed.html', { method: 'HEAD' }).then(r => { if (!r.ok) throw new Error(String(r.status)); show(VIEWS[0][0]); })
    .catch(() => { frameBox.replaceChildren(h('div', { class: 'ph' }, 'The live model could not be loaded. Open Loom to see it.')); tabs.hidden = true; cap.textContent = ''; });
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '400px' }); io.observe(box);
}
