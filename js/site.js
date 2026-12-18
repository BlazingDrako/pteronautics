// Pteronautics: the umbrella site for Atlas and Loom.
//
// The live figures come straight from the programs, which GitHub Pages serves beside this site on the same
// origin (…/pteronautics-atlas/ and …/pteronautics-loom/). Atlas's card drawings are bundled in js/previews.js and
// Loom is framed at run time, so the page always shows Loom as it is; if it cannot be reached its figure falls back
// to text and every link still works. To run locally, serve the folder that holds all three repositories (see README).
//
// The three scenes behind the page are drawn here on canvases: Earth's limb at orbital sunrise (the hero), potential
// flow round a Joukowski wing section (Atlas) and four woven threads (Loom). Each runs only while it is on screen.

const ATLAS = new URL('../pteronautics-atlas/', document.baseURI).href;
const LOOM = new URL('../pteronautics-loom/', document.baseURI).href;
const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------------------------------------------------------------- tiny DOM helper (no dependency on either program)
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

// ---------------------------------------------------------------- brand
const BRAND_SVG = `<svg viewBox="0 4 100 100" aria-hidden="true">
<path class="bm-fill" d="M50 10 L54 24 L53 36 C62 35 70 33 78 31 C86 36 92 44 96 54 C80 52 68 56 60 66 L56 76 L50 70 L44 76 L40 66 C32 56 20 52 4 54 C8 44 14 36 22 31 C30 33 38 35 47 36 L46 24 Z"/>
<path class="bm-line" d="M50 10 L54 24 L53 36 C62 35 70 33 78 31 C86 36 92 44 96 54 C80 52 68 56 60 66 L56 76 L50 70 L44 76 L40 66 C32 56 20 52 4 54 C8 44 14 36 22 31 C30 33 38 35 47 36 L46 24 Z"/>
<path class="bm-line" d="M50 72 L50 84"/><path class="bm-flame" d="M50 82 L54 89 L50 97 L46 89 Z"/></svg>`;
for (const el of $$('[data-brand]')) el.innerHTML = BRAND_SVG;

// ---------------------------------------------------------------- the bar: glass once you scroll, the section you are in, progress
{
  const nav = $('[data-nav]'), bar = $('[data-progress]'), links = $$('.nav-links a');
  const paint = () => {
    nav.classList.toggle('solid', scrollY > 40);
    bar.style.transform = `scaleX(${clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight), 0, 1)})`;
    let on = null;
    for (const a of links) { const s = $(a.getAttribute('href')); if (s && s.getBoundingClientRect().top < innerHeight * 0.45) on = a; }
    for (const a of links) a.classList.toggle('on', a === on);
  };
  addEventListener('scroll', paint, { passive: true });
  addEventListener('resize', paint);
  paint();
}

// ---------------------------------------------------------------- the hero's mission clock
{
  const el = $('[data-clock]'), t0 = performance.now(), p = n => String(n).padStart(2, '0');
  const tick = () => { const s = Math.floor((performance.now() - t0) / 1000); el.textContent = `T+ ${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; };
  tick(); setInterval(tick, 1000);
}

// ---------------------------------------------------------------- words arriving on screen, a beat apart within each section
{
  const els = $$('[data-reveal]');
  const groups = new Map();
  for (const el of els) { const s = el.closest('section, header, footer') || document.body; const n = groups.get(s) || 0; el.style.setProperty('--d', `${Math.min(n, 6) * 90}ms`); groups.set(s, n + 1); }
  if (REDUCE || typeof IntersectionObserver === 'undefined') els.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.01 });
    els.forEach(el => io.observe(el));
  }
}

// ---------------------------------------------------------------- a scene: a canvas that redraws itself while on screen
const FRAME_MS = 1000 / 30;
function scene(canvas, { init, frame, dprMax = 1.5 }) {
  const ctx = canvas.getContext('2d');
  const S = { w: 0, h: 0, t: 0, dt: 0, ctx, canvas };
  let on = false, raf = 0, last = 0;
  const size = () => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, dprMax);
    S.w = r.width; S.h = r.height;
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    init && init(S);
  };
  // background scenes are decoration: 30 frames a second looks the same and halves the drawing work
  const loop = (now) => {
    if (on && !REDUCE) raf = requestAnimationFrame(loop);
    if (last && now - last < FRAME_MS - 3) return;
    S.dt = Math.min(0.05, last ? (now - last) / 1000 : 0.033); last = now; S.t += S.dt;
    frame(S);
  };
  const start = () => { if (on) return; on = true; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
  const stop = () => { on = false; cancelAnimationFrame(raf); };
  new ResizeObserver(() => { size(); if (!on || REDUCE) frame(S); }).observe(canvas);
  if (typeof IntersectionObserver !== 'undefined') new IntersectionObserver(es => es[0].isIntersecting ? start() : stop()).observe(canvas);
  else start();
  return S;
}

// ---------------------------------------------------------------- hero: Earth's limb at orbital sunrise, a satellite crossing
{
  const canvas = $('[data-scene="earth"]');
  let stars = [], lights = [];
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  scene(canvas, {
    init(S) {
      if (!stars.length) {
        for (let i = 0; i < 520; i++) stars.push({ x: rnd(), y: rnd(), r: rnd() < .92 ? .4 + rnd() * .7 : 1.1 + rnd() * .8, a: .25 + rnd() * .75, f: .5 + rnd() * 2.5, p: rnd() * 6.3 });
        // city lights on the night side: clusters along the limb
        for (let c = 0; c < 46; c++) {
          const cx = rnd() * .72, cd = 6 + rnd() * 150, n = 6 + Math.floor(rnd() * 22);
          for (let i = 0; i < n; i++) lights.push({ x: cx + (rnd() - .5) * .03, d: Math.max(3, cd + (rnd() - .5) * 26), a: .25 + rnd() * .75 });
        }
      }
    },
    frame(S) {
      const { ctx, w, h, t } = S;
      const lift = clamp(scrollY / Math.max(1, h), 0, 1) * h * 0.18;
      const R = Math.max(w * 1.55, h * 1.9), cx = w * 0.56, top = h * 0.64 - lift, cy = top + R;
      const limbY = x => cy - Math.sqrt(Math.max(0, R * R - (x - cx) ** 2));
      // space
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#020308'); sky.addColorStop(.7, '#050913'); sky.addColorStop(1, '#081226');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
      for (const s of stars) {
        const x = s.x * w, y = s.y * h * 0.95 - lift * 0.25;
        if (y > limbY(x) - 2) continue;
        ctx.globalAlpha = s.a * (0.65 + 0.35 * Math.sin(t * s.f + s.p));
        ctx.fillStyle = '#dfe9ff'; ctx.fillRect(x, y, s.r, s.r);
      }
      ctx.globalAlpha = 1;
      // the sun, just rising over the limb on the right
      const sx = w * 0.86, sy = limbY(sx) - 2;
      let g = ctx.createRadialGradient(sx, sy, 0, sx, sy, h * 1.1);
      g.addColorStop(0, 'rgba(255, 226, 190, .32)'); g.addColorStop(.25, 'rgba(120, 170, 255, .10)'); g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // atmosphere: a thin blue shell, brightest towards the sun
      g = ctx.createRadialGradient(cx, cy, R * 0.995, cx, cy, R * 1.035);
      g.addColorStop(0, 'rgba(90, 170, 255, .55)'); g.addColorStop(.18, 'rgba(70, 150, 245, .30)'); g.addColorStop(.5, 'rgba(40, 100, 220, .08)'); g.addColorStop(1, 'rgba(20, 60, 160, 0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.035, 0, Math.PI * 2); ctx.fill();
      // the planet
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
      g = ctx.createLinearGradient(0, top, 0, top + h * 0.45);
      g.addColorStop(0, '#0d2442'); g.addColorStop(.12, '#071426'); g.addColorStop(1, '#02050a');
      ctx.fillStyle = g; ctx.fillRect(0, top - 10, w, h);
      g = ctx.createRadialGradient(sx, sy, 0, sx, sy, w * 0.55);
      g.addColorStop(0, 'rgba(120, 180, 240, .45)'); g.addColorStop(.35, 'rgba(50, 110, 190, .15)'); g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g; ctx.fillRect(0, top - 10, w, h);
      for (const l of lights) {
        const x = l.x * w, y = limbY(x) + l.d;
        ctx.globalAlpha = l.a * clamp(1 - l.x * 1.25, 0, 1) * clamp(l.d / 24, 0, 1) * (0.85 + 0.15 * Math.sin(t * 3 + l.d));
        ctx.fillStyle = '#ffc27a'; ctx.fillRect(x, y, 1.3, 1.3);
      }
      ctx.restore(); ctx.globalAlpha = 1;
      // the limb itself
      g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(110, 180, 255, .18)'); g.addColorStop(.55, 'rgba(150, 205, 255, .55)'); g.addColorStop(.86, 'rgba(235, 246, 255, 1)'); g.addColorStop(1, 'rgba(170, 215, 255, .6)');
      ctx.strokeStyle = g;
      ctx.globalCompositeOperation = 'lighter';
      for (const [lw, a] of [[10, .10], [4, .22], [1.4, 1]]) { ctx.globalAlpha = a; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 2 * Math.PI); ctx.stroke(); }
      // sunburst on the limb
      g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 90);
      g.addColorStop(0, 'rgba(255, 255, 255, .95)'); g.addColorStop(.12, 'rgba(255, 236, 210, .55)'); g.addColorStop(1, 'rgba(255, 200, 150, 0)');
      ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(sx - 90, sy - 90, 180, 180);
      ctx.save(); ctx.translate(sx, sy); ctx.scale(9, .35);
      g = ctx.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, 'rgba(255, 240, 220, .55)'); g.addColorStop(1, 'rgba(255, 240, 220, 0)');
      ctx.fillStyle = g; ctx.fillRect(-60, -60, 120, 120); ctx.restore();
      ctx.globalCompositeOperation = 'source-over';
      // an orbit, and something on it
      const Ro = R + Math.min(h * 0.24, w * 0.16);
      ctx.globalAlpha = .22; ctx.strokeStyle = '#cfe3ff'; ctx.lineWidth = 1; ctx.setLineDash([2, 7]);
      ctx.beginPath(); ctx.arc(cx, cy, Ro, Math.PI, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
      const u = ((t * 0.018) % 1.25) - 0.1, X = u * w, ph = Math.asin(clamp((X - cx) / Ro, -1, 1));
      for (let k = 0; k < 28; k++) {
        const a0 = ph - (k + 1) * 0.0022, a1 = ph - k * 0.0022;
        ctx.globalAlpha = 0.7 * (1 - k / 28); ctx.lineWidth = 1.6; ctx.strokeStyle = '#9fd6ff';
        ctx.beginPath(); ctx.arc(cx, cy, Ro, a0 - Math.PI / 2, a1 - Math.PI / 2); ctx.stroke();
      }
      const px = cx + Ro * Math.sin(ph), py = cy - Ro * Math.cos(ph);
      g = ctx.createRadialGradient(px, py, 0, px, py, 16); g.addColorStop(0, 'rgba(220, 240, 255, .9)'); g.addColorStop(1, 'rgba(160, 210, 255, 0)');
      ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(px - 16, py - 16, 32, 32);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 1.8, 0, Math.PI * 2); ctx.fill();
    },
  });
}

// ---------------------------------------------------------------- Atlas: potential flow round a Joukowski section, coloured by speed
// The section is the Joukowski map z = ζ + c²/ζ of a circle (centre μ, radius a through ζ = c), with the Kutta
// circulation Γ = 4πUa·sin(α + β); the screen turns with α so the free stream always runs left to right.
{
  const canvas = $('[data-scene="flow"]'), section = canvas.closest('section');
  const alphaEl = $('[data-alpha]'), clEl = $('[data-cl]');
  const c = 1, mu = [-0.09, 0.075], a = Math.hypot(c - mu[0], mu[1]), beta = Math.asin(mu[1] / a);
  const cmul = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
  const cdiv = (p, q) => { const d = q[0] * q[0] + q[1] * q[1] || 1e-12; return [(p[0] * q[0] + p[1] * q[1]) / d, (p[1] * q[0] - p[0] * q[1]) / d]; };
  const csqrt = ([x, y]) => { const r = Math.hypot(x, y); return [Math.sqrt((r + x) / 2), (y < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (r - x) / 2))]; };
  // the section in its own frame, and its chord
  const shape = [];
  for (let i = 0; i <= 160; i++) { const th = (i / 160) * Math.PI * 2, z = [mu[0] + a * Math.cos(th), mu[1] + a * Math.sin(th)]; const iz = cdiv([c * c, 0], z); shape.push([z[0] + iz[0], z[1] + iz[1]]); }
  const xs = shape.map(p => p[0]), chord = Math.max(...xs) - Math.min(...xs), xMid = (Math.max(...xs) + Math.min(...xs)) / 2;
  // colours: slower than the free stream warm, faster cool (Atlas's pressure colours)
  const N = 24, COL = [];
  const mix = (p, q, t) => p.map((v, i) => Math.round(v + (q[i] - v) * t));
  for (let k = 0; k < N; k++) {
    const s = k / (N - 1) * 2 - 1;   // −1 slow … +1 fast
    const rgb = s < 0 ? mix([214, 224, 236], [255, 112, 84], Math.sqrt(-s)) : mix([214, 224, 236], [70, 170, 235], Math.sqrt(s));
    COL.push(`rgb(${rgb.join(',')})`);
  }
  let alpha = 6 * Math.PI / 180, target = alpha, hover = false, ps = [], frames = 0;
  section.addEventListener('pointermove', e => {
    const r = section.getBoundingClientRect();
    hover = true; target = (13 - 15 * clamp((e.clientY - r.top) / r.height, 0, 1)) * Math.PI / 180;
  });
  section.addEventListener('pointerleave', () => { hover = false; });
  const geo = S => { const s = Math.min(S.w * 0.42, S.h * 1.1) / chord; return { s, ox: S.w * 0.66 - xMid * s, oy: S.h * 0.44 }; };
  // the velocity on screen (px/s) at screen point (x, y), or null inside the section
  const vel = (x, y, G, rot, U) => {
    const zs = [(x - G.ox) / G.s, -(y - G.oy) / G.s];
    const z = cmul(zs, rot);
    const sq = csqrt([z[0] * z[0] - z[1] * z[1] - 4 * c * c, 2 * z[0] * z[1]]);
    let zeta = [(z[0] + sq[0]) / 2, (z[1] + sq[1]) / 2];
    const alt = [(z[0] - sq[0]) / 2, (z[1] - sq[1]) / 2];
    if (Math.hypot(alt[0] - mu[0], alt[1] - mu[1]) > Math.hypot(zeta[0] - mu[0], zeta[1] - mu[1])) zeta = alt;
    const zp = [zeta[0] - mu[0], zeta[1] - mu[1]];
    if (Math.hypot(zp[0], zp[1]) < a * 1.003) return null;
    const Gam = 4 * Math.PI * a * Math.sin(alpha + beta);
    const ea = [Math.cos(alpha), Math.sin(alpha)], ema = [ea[0], -ea[1]];
    const zp2 = cmul(zp, zp);
    const t1 = cdiv(cmul([a * a, 0], ea), zp2), t2 = cdiv([0, Gam / (2 * Math.PI)], zp);
    const W = [ema[0] - t1[0] + t2[0], ema[1] - t1[1] + t2[1]];          // u − iv in the ζ-plane
    const dz = cdiv([c * c, 0], cmul(zeta, zeta));
    let V = cdiv(W, [1 - dz[0], -dz[1]]);                                   // u − iv in the section's frame
    V = [V[0], -V[1]];                                                     // u + iv
    V = cmul(V, [rot[0], -rot[1]]);                                        // back to the screen frame
    const q = Math.hypot(V[0], V[1]);
    if (q > 2.6) { V = [V[0] / q * 2.6, V[1] / q * 2.6]; }
    return [V[0] * U, -V[1] * U, q];
  };
  const spawn = (S, edge) => ({ x: edge ? -10 - Math.random() * 40 : Math.random() * S.w, y: Math.random() * S.h, age: 0, life: 2 + Math.random() * 5 });
  scene(canvas, {
    dprMax: 1.5,
    init(S) {
      const n = Math.round(clamp(S.w * S.h / 900, 700, 2200));
      ps = Array.from({ length: n }, () => spawn(S, false));
      S.ctx.fillStyle = '#04060a'; S.ctx.fillRect(0, 0, S.w, S.h);
    },
    frame(S) {
      const { ctx, w, h, dt } = S;
      if (!hover) target = (6 + 4.5 * Math.sin(S.t * 0.22)) * Math.PI / 180;
      alpha += (target - alpha) * Math.min(1, dt * 2.2);
      const G = geo(S), rot = [Math.cos(alpha), Math.sin(alpha)], U = w * 0.085;
      // trails fade
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = REDUCE ? '#04060a' : `rgba(4, 6, 10, ${(1 - 0.9 ** (dt * 60)).toFixed(3)})`; ctx.fillRect(0, 0, w, h); // same trail length at any frame rate
      const paths = COL.map(() => new Path2D());
      const steps = REDUCE ? 40 : 1, dtt = REDUCE ? 0.03 : dt;
      for (const p of ps) {
        for (let k = 0; k < steps; k++) {
          const v = vel(p.x, p.y, G, rot, U);
          p.age += dtt;
          if (!v || p.age > p.life) { Object.assign(p, spawn(S, false)); break; }
          const nx = p.x + v[0] * dtt, ny = p.y + v[1] * dtt;
          const idx = clamp(Math.round((clamp((v[2] - 1) / 0.45, -1, 1) * 0.5 + 0.5) * (N - 1)), 0, N - 1);
          paths[idx].moveTo(p.x, p.y); paths[idx].lineTo(nx, ny);
          p.x = nx; p.y = ny;
          if (p.x > w + 20 || p.y < -20 || p.y > h + 20) { Object.assign(p, spawn(S, true)); break; }
        }
      }
      ctx.lineWidth = 1.15; ctx.lineCap = 'round'; ctx.globalAlpha = .9;
      paths.forEach((pa, i) => { ctx.strokeStyle = COL[i]; ctx.stroke(pa); });
      ctx.globalAlpha = 1;
      // the section
      const foil = new Path2D();
      shape.forEach((z, i) => { const q = cmul(z, [rot[0], -rot[1]]); const X = G.ox + q[0] * G.s, Y = G.oy - q[1] * G.s; i ? foil.lineTo(X, Y) : foil.moveTo(X, Y); });
      foil.closePath();
      const fg = ctx.createLinearGradient(0, G.oy - G.s * 0.4, 0, G.oy + G.s * 0.4);
      fg.addColorStop(0, '#16202e'); fg.addColorStop(1, '#06090e');
      ctx.fillStyle = fg; ctx.fill(foil);
      ctx.strokeStyle = 'rgba(235, 244, 255, .7)'; ctx.lineWidth = 1.2; ctx.stroke(foil);
      // the readouts
      if (frames++ % 6 === 0) {
        alphaEl.textContent = (alpha * 180 / Math.PI).toFixed(1);
        clEl.textContent = (8 * Math.PI * a * Math.sin(alpha + beta) / chord).toFixed(2);
      }
    },
  });
}

// ---------------------------------------------------------------- Loom: four threads, one per layer, woven across a warp
{
  const canvas = $('[data-scene="threads"]');
  const LAYER = ['255,139,114', '45,212,191', '167,139,250', '58,160,216'];   // R F L P, as in Loom's dark theme
  const yAt = (S, i, x, t) => {
    const u = x / S.w;
    return S.h * 0.46 + (i - 1.5) * S.h * 0.025
      + S.h * (0.15 + 0.025 * i) * Math.sin(u * Math.PI * 2 * (1.25 + 0.22 * i) + t * (0.32 + 0.05 * i) + i * 1.7) * (0.55 + 0.45 * Math.sin(u * 3.1 + i + t * 0.07));
  };
  scene(canvas, {
    frame(S) {
      const { ctx, w, h, t } = S;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#04060a'); bg.addColorStop(.5, '#060a12'); bg.addColorStop(1, '#04060a');
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      // the warp, and faint weft
      ctx.strokeStyle = 'rgba(200, 220, 255, .045)'; ctx.lineWidth = 1;
      ctx.beginPath(); for (let x = 24; x < w; x += 44) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, h); } ctx.stroke();
      ctx.strokeStyle = 'rgba(200, 220, 255, .035)';
      for (let j = 0; j < 9; j++) { ctx.beginPath(); for (let x = 0; x <= w; x += 12) { const y = h * (0.1 + j * 0.1) + 10 * Math.sin(x / 140 + j + t * 0.1); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const line = new Path2D();
        for (let x = -10; x <= w + 10; x += 6) { const y = yAt(S, i, x, t); x > -10 ? line.lineTo(x, y) : line.moveTo(x, y); }
        for (const [lw, al] of [[16, .05], [6, .12], [1.8, .95]]) { ctx.lineWidth = lw; ctx.strokeStyle = `rgba(${LAYER[i]},${al})`; ctx.stroke(line); }
        // beads riding the thread
        for (let j = 0; j < 3; j++) {
          const x = (((t * 0.035 + j / 3 + i * 0.09) % 1) * 1.1 - 0.05) * w, y = yAt(S, i, x, t);
          const g = ctx.createRadialGradient(x, y, 0, x, y, 18);
          g.addColorStop(0, `rgba(${LAYER[i]},.9)`); g.addColorStop(1, `rgba(${LAYER[i]},0)`);
          ctx.fillStyle = g; ctx.fillRect(x - 18, y - 18, 36, 36);
          ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    },
  });
}

// ---------------------------------------------------------------- Atlas: every tool, with Atlas's own preview drawings
// (titles and one-line summaries follow Atlas's tool list in js/app.js; the drawings are Atlas's, copied into js/previews.js)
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
  const box = $('[data-atlas-tools]'), seg = $('[data-filter]');
  const all = ATLAS_TOOLS.flatMap(([group, , tools]) => tools.map(t => [group, ...t]));
  const WORDS = { 14: 'Fourteen', 15: 'Fifteen', 16: 'Sixteen', 17: 'Seventeen', 18: 'Eighteen', 19: 'Nineteen', 20: 'Twenty' };
  $('[data-tool-count]').textContent = String(all.length).padStart(2, '0');
  $('[data-tool-words]').textContent = WORDS[all.length] || String(all.length);
  // two wide cards make the full grid come out even: 2 × 2 + 16 = 20 = 5 rows of 4
  const WIDE = new Set(['airfoil', 'rocket']);
  let filter = 'all';
  const paint = (PREVIEWS = null) => {
    box.replaceChildren(...all.map(([group, id, title, blurb]) => {
      const art = PREVIEWS && PREVIEWS[id] ? (() => { try { return PREVIEWS[id](); } catch { return ''; } })() : '';
      return h('a', { class: 'card glass m-card' + (WIDE.has(id) && filter === 'all' ? ' wide' : ''), href: `${ATLAS}#/${id}`, 'data-group': group, hidden: filter !== 'all' && filter !== group },
        h('div', { class: 'card-preview', html: art }),
        h('div', { class: 'card-body' },
          h('div', { class: 'card-name' }, h('span', {}, title)),
          h('span', { class: 'card-text' }, blurb)));
    }));
  };
  let previews = null;
  const tabs = [['all', 'All', all.length], ...ATLAS_TOOLS.map(([g, short, t]) => [g, short, t.length])];
  seg.replaceChildren(...tabs.map(([key, label, n]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(key === filter), onclick: () => {
    filter = key;
    for (const b of seg.children) b.setAttribute('aria-selected', String(b.dataset.key === key));
    paint(previews);
  }, 'data-key': key }, label, h('span', { class: 'n' }, String(n)))));
  paint();
  import('./previews.js').then(m => { previews = m.PREVIEWS; paint(previews); }).catch(() => { });
}

// ---------------------------------------------------------------- Loom: the CubeSat sample, live in a frame
// Loom's embed page builds a sample model and shows one of its views, read-only (pan, zoom, select). It is drawn
// by Loom with Loom's own styles, so it sits in a frame; the tabs choose the view. The page is always dark.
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
  let frame = null;
  const src = (view) => `${LOOM}embed.html?sample=cubesat&view=${encodeURIComponent(view)}&theme=dark`;
  const show = (view) => {
    for (const b of tabs.querySelectorAll('button')) b.setAttribute('aria-selected', String(b.dataset.view === view));
    const v = VIEWS.find(x => x[0] === view);
    if (!frame) {
      frame = h('iframe', { title: 'A live view of the CubeSat sample in Pteronautics Loom', loading: 'lazy', src: src(view) });
      frame.addEventListener('load', () => frameBox.querySelector('.ph')?.remove());
      frameBox.append(frame);
    } else frame.src = src(view);
    cap.textContent = `${v ? v[2] : ''} Drag to pan, scroll to zoom.`;
  };
  tabs.replaceChildren(...VIEWS.map(([view, label]) => h('button', { type: 'button', role: 'tab', 'data-view': view, 'aria-selected': 'false', onclick: () => show(view) }, label)));
  const load = () => fetch(LOOM + 'embed.html', { method: 'HEAD' }).then(r => { if (!r.ok) throw new Error(String(r.status)); show(VIEWS[0][0]); })
    .catch(() => { frameBox.replaceChildren(h('div', { class: 'ph' }, 'The live model loads from Loom, which could not be reached just now.')); tabs.hidden = true; cap.textContent = ''; });
  if (typeof IntersectionObserver === 'undefined') load();
  else { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '400px' }); io.observe(box); }
}
