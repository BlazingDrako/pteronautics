// The launch vehicle, its CubeSat and the Earth in WebGL2, with no library. Units are metres; the CubeSat is modelled at
// its true size inside the fairing, so the camera really does travel from a 72 m rocket down to a 34 cm satellite.

const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, TAU = 2 * Math.PI;
// 4×4 matrices, column-major
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]; return o; };
const move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], stretch = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }, rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
const apply = (m, p) => [0, 1, 2].map(i => m[i] * p[0] + m[i + 4] * p[1] + m[i + 8] * p[2] + m[i + 12]);

const MARK = 'M50 10 L54 24 L53 36 C62 35 70 33 78 31 C86 36 92 44 96 54 C80 52 68 56 60 66 L56 76 L50 70 L44 76 L40 66 C32 56 20 52 4 54 C8 44 14 36 22 31 C30 33 38 35 47 36 L46 24 Z';
export const PART = { stage1: 0, stage2: 1, fairL: 2, fairR: 3, shell: 4, arrayL: 5, arrayR: 6, battery: 7, power: 8, computer: 9, camera: 10 };
const PARTS = 11, SAT = [0, 62.4, 0];
// kinds: 0 painted hull, 1 carbon, 2 nozzle metal, 3 foil, 4 solar cells, 5 circuit board, 6 glass, 7 aluminium, 8 grid fin, 9 fairing lining
function mesh() {
  const V = [], E = [];
  const grid = (nu, nv, at, part, kind) => {
    const base = V.length / 10, P = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(at(i / nu, j / nv));
    const p = (i, j) => P[Math.min(nu, Math.max(0, i)) * (nv + 1) + Math.min(nv, Math.max(0, j))].pos;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const q = P[i * (nv + 1) + j], n = q.n || unit(cross(sub(p(i + 1, j), p(i - 1, j)), sub(p(i, j + 1), p(i, j - 1))));
      V.push(...q.pos, ...n, ...q.uv, part, kind);
      if (i < nu && j < nv) { const a = base + i * (nv + 1) + j, b = a + nv + 1; E.push(a, b, a + 1, b, b + 1, a + 1); }
    }
  };
  // a surface of revolution about y, from a list of [height, radius]
  const lathe = (prof, part, kind, { at = [0, 0], a0 = 0, a1 = TAU, seg = 72, sub: k = 1 } = {}) => grid((prof.length - 1) * k, seg, (u, v) => {
    const f = u * (prof.length - 1), i = Math.min(prof.length - 2, Math.floor(f)), t = f - i, y = prof[i][0] + (prof[i + 1][0] - prof[i][0]) * t, r = prof[i][1] + (prof[i + 1][1] - prof[i][1]) * t, a = a0 + (a1 - a0) * v;
    return { pos: [at[0] + r * Math.cos(a), y, at[1] + r * Math.sin(a)], uv: [a, y] };
  }, part, kind);
  const box = (c, s, part, kind, turn = 0) => {
    const ct = Math.cos(turn), st = Math.sin(turn), R = p => [p[0] * ct - p[2] * st, p[1], p[0] * st + p[2] * ct];
    for (let ax = 0; ax < 3; ax++) for (const d of [1, -1]) { const [b, e] = [(ax + 1) % 3, (ax + 2) % 3]; const n = [0, 0, 0]; n[ax] = d;
      grid(1, 1, (u, v) => { const p = [...c]; p[ax] += d * s[ax] / 2; p[b] += (u - 0.5) * s[b]; p[e] += (v - 0.5) * s[e]; return { pos: R(p), n: R(n), uv: ax === 1 ? [p[0], p[2]] : ax === 0 ? [p[2], p[1]] : [p[0], p[1]] }; }, part, kind); }
  };
  const bell = (y0, y1, r0, r1, part, at) => lathe(Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [y1 + (y0 - y1) * t, r0 + (r1 - r0) * Math.sin(t * Math.PI / 2) ** 0.85]; }), part, 2, { at, seg: 32 });
  // stage one
  lathe([[-0.2, 1.95], [1.6, 1.95], [1.9, 1.85]], 0, 1); lathe([[1.9, 1.85], [42, 1.85]], 0, 0, { sub: 24 }); lathe([[42, 1.86], [47.4, 1.86]], 0, 1, { sub: 4 }); lathe([[47.4, 1.86], [47.4, 1.78], [42.2, 1.78], [42.2, 0]], 0, 9);
  lathe([[-0.2, 1.95], [-0.05, 0]], 0, 1);
  bell(-1.7, 0, 0.16, 0.47, 0, [0, 0]); for (let i = 0; i < 8; i++) bell(-1.7, 0, 0.16, 0.47, 0, [1.32 * Math.cos(i * TAU / 8), 1.32 * Math.sin(i * TAU / 8)]);
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8; box([1.93, 5.6, 0], [0.34, 9.6, 1.15], 0, 1, a); box([2.75, 44.6, 0], [1.6, 0.34, 1.35], 0, 8, a); box([1.95, 44.6, 0], [0.3, 0.7, 0.5], 0, 7, a); box([1.88, 24, 0], [0.12, 27, 0.26], 0, 0, a); }
  // stage two
  lathe([[47.5, 1.85], [58, 1.85]], 1, 0, { sub: 8 }); lathe(Array.from({ length: 12 }, (_, i) => { const t = i / 11 * Math.PI / 2; return [47.5 - 0.7 * Math.sin(t), 1.72 * Math.cos(t)]; }), 1, 7); bell(42.9, 46.7, 0.24, 1.38, 1, [0, 0]);
  lathe([[46.9, 0.5], [46.5, 0.42], [46.5, 0.1]], 1, 1); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; lathe([[46.0, 0.17], [46.9, 0.17]], 1, 7, { at: [0.85 * Math.cos(a), 0.85 * Math.sin(a)], seg: 16 }); }
  lathe([[58, 1.7], [58.6, 1.62], [60.6, 0.55], [61.4, 0.5], [61.4, 0]], 1, 1); box([0, 61.8, 0], [0.34, 0.8, 0.34], 1, 7);
  // the fairing, in halves
  const nose = [[58, 1.86], [58.9, 2.35], [59.6, 2.6], [66, 2.6], ...Array.from({ length: 14 }, (_, i) => { const t = (i + 1) / 14; return [66 + 6 * t, 2.6 * Math.sqrt(Math.max(0, 1 - t ** 1.9))]; })];
  for (const [part, a0] of [[3, -Math.PI / 2], [2, Math.PI / 2]]) { lathe(nose, part, 0, { a0, a1: a0 + Math.PI, seg: 40, sub: 2 }); lathe(nose.map(([y, r]) => [y - 0.03, Math.max(0, r - 0.09)]), part, 9, { a0, a1: a0 + Math.PI, seg: 40, sub: 2 }); }
  // the 3U CubeSat, centred on its own origin: rails and skins, two deployed arrays, and what is inside
  const h = 0.17, w = 0.05;
  for (const x of [-1, 1]) for (const z of [-1, 1]) box([x * (w - 0.004), 0, z * (w - 0.004)], [0.0085, 2 * h, 0.0085], 4, 1);
  for (const y of [-1, 1]) for (const x of [-1, 1]) { box([x * w * 0.92, y * (h - 0.004), 0], [0.008, 0.008, 0.092], 4, 1); box([0, y * (h - 0.004), x * w * 0.92], [0.092, 0.008, 0.008], 4, 1); }
  for (const z of [-1, 1]) box([0, 0.004, z * 0.0485], [0.082, 0.312, 0.0012], 4, 4); for (const x of [-1, 1]) box([x * 0.0485, 0.004, 0], [0.0012, 0.312, 0.082], 4, 0);
  box([0, h - 0.002, 0], [0.084, 0.002, 0.084], 4, 0); for (const [x, z] of [[1, 1], [-1, -1]]) box([x * 0.03, h + 0.075, z * 0.03], [0.0022, 0.15, 0.0022], 4, 7);
  for (const m of [1, -1]) for (let i = 0; i < 3; i++) { const x = m * (0.108 + i * 0.104); box([x, 0, 0.0], [0.099, 0.326, 0.0022], m > 0 ? 6 : 5, 4); box([x - m * 0.052, 0, 0], [0.006, 0.26, 0.005], m > 0 ? 6 : 5, 1); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) lathe([[-0.033, 0], [-0.033, 0.0092], [0.033, 0.0092], [0.033, 0]], 7, 3, { at: [x * 0.0115 + (x > 0 ? 0.008 : -0.008), z * 0.0115 + (z > 0 ? 0.008 : -0.008)], seg: 20 });
  for (const y of [-0.037, 0.037]) box([0, y, 0], [0.086, 0.003, 0.086], 7, 5);
  for (const [part, chips] of [[8, [[-0.02, 0.018, 0.026, 0.011, 0.02], [0.02, 0.02, 0.018, 0.014, 0.018], [0.022, -0.02, 0.012, 0.016, 0.012], [-0.004, -0.024, 0.012, 0.016, 0.012], [-0.028, -0.022, 0.014, 0.009, 0.02]]], [9, [[0, 0.004, 0.03, 0.005, 0.03], [-0.03, -0.026, 0.012, 0.004, 0.018], [0.03, -0.026, 0.012, 0.004, 0.018], [0.03, 0.028, 0.016, 0.008, 0.01]]]]) { box([0, 0, 0], [0.088, 0.0022, 0.088], part, 5); for (const [x, z, a, b, c] of chips) box([x, 0.001 + b / 2, z], [a, b, c], part, 1); box([0, 0.006, -0.039], [0.06, 0.012, 0.006], part, 7); }
  box([0, 0.012, 0], [0.078, 0.036, 0.078], 10, 1); lathe([[-0.006, 0.034], [-0.046, 0.031], [-0.046, 0.026], [-0.04, 0.025]], 10, 7, { seg: 40 }); lathe(Array.from({ length: 8 }, (_, i) => [-0.036 - 0.006 * Math.cos(i / 7 * Math.PI / 2), 0.0255 * Math.sin(i / 7 * Math.PI / 2)]), 10, 6, { seg: 40 });
  return { V: new Float32Array(V), E: new Uint32Array(E) };
}

const SUN = unit([0.28, -0.155, -0.96]), VEC = a => `vec3(${a.map(v => v.toFixed(5)).join(',')})`;
const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p, int n) { float s = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for (int i = 0; i < n; i++) { s += a * noise(p); p = m * p + 5.1; a *= .5; } return s; }`;
const MESH_V = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUV; layout(location=3) in vec2 aK;
uniform mat4 uVP, uPart[${PARTS}]; uniform vec3 uEye; out vec3 vR, vN, vO; out vec2 vUV; flat out ivec2 vK;
void main() { mat4 m = uPart[int(aK.x + .5)]; vec4 w = m * vec4(aP, 1.); vR = w.xyz; vN = mat3(m) * aN; vO = aP; vUV = aUV; vK = ivec2(aK + .5); gl_Position = uVP * w; }`;   // positions are already relative to the eye
const MESH_F = `#version 300 es
precision highp float; precision highp int;
in vec3 vR, vN, vO; in vec2 vUV; flat in ivec2 vK; out vec4 o;
uniform sampler2D uName; uniform float uBurn1, uBurn2, uFocus, uLit[${PARTS}], uTime, uClose; uniform vec3 uKey;
const vec3 SUN = ${VEC(SUN)};
${NOISE}
vec3 around(vec3 r, float rough) {                      // what a shiny surface sees: space, the Earth below, the sunrise, a soft key light
  float down = smoothstep(-.02 - rough * .5, -.45 - rough * .3, r.y), rim = exp(-pow((r.y + .16) / (.05 + rough * .3), 2.));
  vec3 c = vec3(.012, .016, .024) + vec3(.03, .055, .10) * down + vec3(.30, .40, .52) * rim * (.25 + .9 * max(dot(r, SUN), 0.));
  float k = dot(r, uKey); c += vec3(.93, .96, 1.) * smoothstep(.62 - rough * .8, .94 + rough * .1, k) * (1.25 - rough * .7);
  return c; }
float mark(vec2 p) { return max(abs(p.x), abs(p.y)) < .5 ? texture(uName, vec2(.0061 + (p.x + .5) * .2344, .0083 + (p.y + .5) * .4687)).r : 0.; }   // p runs −½ … ½
float line(float x, float w) { return 1. - smoothstep(w, w + fwidth(x) * 1.4, abs(fract(x + .5) - .5)); }
void main() {
  int part = vK.x, kind = vK.y; vec3 v = normalize(-vR), n = normalize(vN); if (dot(n, v) < 0.) n = -n;
  vec3 base = vec3(.8), glow = vec3(0.); float metal = 0., rough = .4;
  if (kind == 0) {
    base = vec3(.90, .905, .91); rough = .3;
    float a = vUV.x * 1.85, y = vUV.y, streak = fbm(vec2(a * 3.2, y * .16), 4);
    if (part == 4) {                                     // the CubeSat's side panels wear the same paint and lettering
      base = vec3(.90, .905, .91); vec2 q = vec2(vUV.x * sign(n.x + n.y * .001) * -1., vUV.y); if (abs(n.y) < .5) { base = mix(base, vec3(.03), mark((q - vec2(0., .098)) / .062)); vec2 t = vec2((vUV.y + .135) / .19, .5 - q.x / .0238); if (t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1.) base = mix(base, vec3(.03), texture(uName, vec2(t.x, .75 + t.y * .25)).r); base = mix(base, vec3(.03, .032, .036), step(abs(vUV.y + .147), .0035)); }
    } else {
    base *= .97 + .05 * streak; rough += .10 * streak;
    base *= 1. - .13 * line(y / 6.7, .0016); }
    if (part == 0) {
      float soot = smoothstep(17., 1.5, y + 5. * streak) * .62; base = mix(base, vec3(.10, .10, .105), soot); rough = mix(rough, .75, soot);
      vec2 t = vec2((y - 12.5) / 26., (fract(vUV.x / 6.28318 * 2.) - .5) * 5.81 / 3.25 + .5);
      if (t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1.) base = mix(base, vec3(.035, .04, .05), texture(uName, vec2(t.x, .75 + t.y * .25)).r);
    }
    if (part == 0 && (y > 39.6 || abs(y - 38.9) < .16)) { base = vec3(.03, .032, .036); rough = .4; }
    if (part == 1) { if (y > 56.8 || abs(y - 56.1) < .16) { base = vec3(.03, .032, .036); rough = .4; } float an = vUV.x - 1.5708; base = mix(base, vec3(.03, .032, .036), mark(vec2(-an * 1.85, y - 52.) / 3.3)); }
    if (part == 2 || part == 3) { if (y < 59.6 || abs(y - 60.2) < .14) { base = vec3(.03, .032, .036); rough = .4; } float seam = smoothstep(.05, .02, abs(vO.x)); base *= 1. - .5 * seam; }
  } else if (kind == 1) { base = vec3(.030, .032, .036); rough = .42; float s = uClose > .5 ? 1. : line(vO.y / .9, .02); base += .02 * s; }
  else if (kind == 2) { base = vec3(.34, .31, .29); metal = 1.; rough = .3; float y0 = part == 0 ? -1.7 : 42.9, len = part == 0 ? 1.7 : 3.8, k = clamp((vO.y - y0) / len, 0., 1.);
    base *= .8 + .2 * line(vO.y * (part == 0 ? 9. : 5.), .12); base = mix(vec3(.30, .20, .17), base, smoothstep(0., .7, k)); glow = (part == 0 ? uBurn1 * vec3(1.6, .75, .4) * smoothstep(.5, 0., k) : uBurn2 * vec3(1.9, .42, .1) * smoothstep(.95, .1, k) * .65); }
  else if (kind == 3) { vec2 q = (part == 7 ? vUV * vec2(1.2, 90.) : vUV * 70.); float a = noise(q), b = noise(q + 9.); n = normalize(n + (vec3(a, b, noise(q + 3.)) - .5) * (part == 7 ? .12 : .26)); base = part == 7 ? mix(vec3(.05, .053, .06), vec3(.82), smoothstep(.0005, .0, abs(abs(vO.y) - .021) - .002)) : vec3(.9, .7, .4); if (part == 7 && abs(vO.y) > .0315) base = vec3(.8); metal = part == 7 ? .0 : 1.; rough = .3; }
  else if (kind == 4) { vec2 q = vec2(part == 4 ? vUV.x : abs(vUV.x) - .0585, vUV.y - .163); vec2 c = q / vec2(part == 4 ? .041 : .0347, .0408); vec2 g = abs(fract(c) - .5); float gap = max(smoothstep(.465, .48, g.x), smoothstep(.465, .48, g.y)); float bus = max(line(c.x * 3. + .5, .02), line(c.y * 14., .05) * .4);
    float cut = smoothstep(.86, .88, g.x + g.y); gap = max(gap, cut); base = mix(vec3(.012, .024, .085), vec3(.45, .48, .52), bus * .6); base = mix(base, vec3(.62, .63, .62), gap); rough = mix(.12, .5, gap); metal = .35 * (1. - gap); if (abs(n.z) < .5 && part != 4) { base = vec3(.5); metal = .6; } }
  else if (kind == 5) { vec2 q = vUV * 420.; float tr = step(.82, noise(floor(q * vec2(1., .22)))) * step(.3, fract(q.x)); base = mix(vec3(.016, .019, .026), vec3(.60, .50, .30), tr * .5); rough = .38; vec2 e = abs(vUV) - .038; if (length(e) < .0032) { base = vec3(.8, .62, .25); metal = 1.; } }
  else if (kind == 6) { base = vec3(.01, .012, .03); rough = .03; metal = .0; glow = vec3(.05, .03, .16) * pow(1. - max(dot(n, v), 0.), 2.); }
  else if (kind == 7) { base = vec3(.72, .74, .77); metal = 1.; rough = .32; }
  else if (kind == 8) { vec2 q = vUV * 5.2; if (abs(n.y) > .5) { vec2 r = vec2(q.x + q.y, q.x - q.y) * .72, g = abs(fract(r) - .5); vec2 lim = abs(fract(r)); if (max(g.x, g.y) < .41) discard; } base = vec3(.16, .155, .15); metal = .8; rough = .5; }
  else { base = vec3(.42, .43, .42); rough = .8; base *= 1. - .25 * line(vO.y / .8, .02); }
  vec3 r = reflect(-v, n); float nv = max(dot(n, v), 0.), nl = max(dot(n, SUN), 0.); vec3 f0 = mix(vec3(.045), base, metal), F = f0 + (max(vec3(1. - rough), f0) - f0) * pow(1. - nv, 5.);
  vec3 hv = normalize(SUN + v); float al = rough * rough + .002, nh = max(dot(n, hv), 0.), d = al * al / (3.14159 * pow(nh * nh * (al * al - 1.) + 1., 2.));
  vec3 sun = vec3(2.1, 2.2, 2.35), c = base * (1. - metal) * (sun * nl + vec3(.10, .125, .16) * (.40 - .45 * n.y) + vec3(.96, .98, 1.) * pow(max(dot(n, uKey) * .72 + .28, 0.), 1.7) * 1.02);
  c += F * around(r, rough) * (1. - .35 * rough) + F * sun * min(d, 28.) * nl * .22;
  if (part <= 1) { float yb = part == 0 ? 0. : 42.; vec3 fire = vec3(1., .62, .36) * (part == 0 ? uBurn1 : uBurn2); c += base * fire * exp(-(vO.y - yb) * .55) * (kind == 1 || kind == 7 || kind == 2 ? 2.2 : .7); }
  c += glow; float lum = dot(c, vec3(.3, .59, .11)); c = mix(c, mix(vec3(lum), c, uLit[part]) * mix(.20, 1.12, uLit[part]), uFocus);
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.);
}`;

const STREAKS = 230, STREAK_V = `#version 300 es
precision highp float; layout(location=0) in vec4 aS; uniform mat4 uVP, uM; uniform vec2 uRes; uniform float uGo, uMid, uLong, uWide; out float vA, vS, vT;
void main() { int k = gl_VertexID; float end = float(k & 1), side = float(k >> 1) * 2. - 1., H = 230.; float y = mod(aS.y * H - uGo * (.75 + .5 * aS.w), H) - H * .5, r = 5. + 62. * aS.x + uWide * .25, a = aS.z * 6.28318;
  vec3 p = vec3(r * cos(a), uMid + y, r * sin(a)); vec4 c0 = uVP * (uM * vec4(p, 1.)), c1 = uVP * (uM * vec4(p + vec3(0., uLong * (.5 + aS.w), 0.), 1.)); if (min(c0.w, c1.w) < 1.) { gl_Position = vec4(2., 2., 2., 1.); vA = 0.; return; }
  vec2 d = normalize((c1.xy / c1.w - c0.xy / c0.w) * uRes + 1e-4); vec4 c = mix(c0, c1, end); float px = uWide > 0. ? uRes.y * uWide * (.6 + aS.x) / c.w : clamp(uRes.y * .22 / c.w, .7, 5.); c.xy += vec2(-d.y, d.x) * side * px / uRes * c.w; vS = side; vT = end; vA = (uWide > 0. ? 1. : 1. - end * .9) * smoothstep(.5, .3, abs(y) / H) * clamp(60. / c.w, .12, .8); gl_Position = c; }`, STREAK_F = `#version 300 es
precision highp float; in float vA, vS, vT; out vec4 o; uniform float uA, uWide; void main() { float soft = uWide > 0. ? pow(max(1. - vS * vS, 0.), 2.) * pow(max(4. * vT * (1. - vT), 0.), 1.5) : 1.; o = vec4(.82, .9, 1., 1.) * vA * uA * soft; }`;
const FULL = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0., 1.); }`;
// exhaust: marched through a column of glowing gas below a nozzle; it swells as the outside air thins
const PLUME_F = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 uRes, uShift; uniform mat3 uCam; uniform float uTan, uTime, uPower, uSpread, uLen, uR0; uniform vec3 uFrom, uAxis;   // nozzle place relative to the eye, and which way the gas goes
${NOISE}
void main() {
  vec2 q = (gl_FragCoord.xy / uRes * 2. - 1. - uShift) * vec2(uRes.x / uRes.y, 1.) * uTan; vec3 rd = normalize(uCam * vec3(q, -1.));
  float da = dot(rd, uAxis), oa = dot(-uFrom, uAxis); vec3 dp = rd - uAxis * da, op = -uFrom - uAxis * oa; float R = uR0 + uSpread * 1.25;
  float A = dot(dp, dp), B = dot(op, dp), C = dot(op, op) - R * R, D = B * B - A * C; if (D < 0.) { o = vec4(0.); return; }
  D = sqrt(D); float t0 = (-B - D) / A, t1 = (-B + D) / A, a = -oa / da, b = (uLen - oa) / da; t0 = max(max(t0, min(a, b)), 0.); t1 = min(t1, max(a, b)); if (t1 <= t0) { o = vec4(0.); return; }
  float dt = (t1 - t0) / 20., t = t0 + dt * hash(gl_FragCoord.xy + fract(uTime)); vec3 c = vec3(0.); vec3 side = normalize(cross(uAxis, vec3(.3, .2, .9))), up = cross(side, uAxis);
  for (int i = 0; i < 20; i++) {
    float s = oa + da * t; vec3 p = op + dp * t; float k = clamp(s / uLen, 0., 1.), r = uR0 + uSpread * pow(k, .55), x = length(p) / r, ang = atan(dot(p, side), dot(p, up));
    float wisps = .25 + 1.9 * noise(vec2(ang * 3., s * .16 - uTime * 15.)) * noise(vec2(ang * 8. + 3., s * .07 - uTime * 9.));
    float dens = exp(-x * x * 3.2) * pow(1. - k, 2.2) / (r / uR0), core = exp(-x * x * 26. * (1. + k)) * exp(-s / (uR0 * 10.)) * (.8 + .4 * noise(vec2(s * .5 - uTime * 34., 2.))), edge = exp(-pow((x - .82) * 6., 2.)) * pow(1. - k, 1.6) / (r / uR0);
    c += (vec3(1., .50, .22) * dens * wisps * 1.0 + vec3(.32, .42, 1.) * edge * .42 * wisps + vec3(1., .86, .72) * core * 5.) * dt / uR0; t += dt; }
  c *= uPower * .62; c = 1. - exp(-c); c = pow(c, vec3(.8)); o = vec4(c, max(c.r, max(c.g, c.b)));
}`;
const EARTH_F = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 uRes, uShift; uniform mat3 uCam; uniform float uTan, uTime, uAlt, uRange, uDim;
const vec3 SUN = ${VEC(SUN)}; const float R = 6371.;
${NOISE}
void main() {
  vec2 q = (gl_FragCoord.xy / uRes * 2. - 1. - uShift) * vec2(uRes.x / uRes.y, 1.) * uTan; vec3 d = normalize(uCam * vec3(q, -1.)), c = vec3(0.);
  float oy = R + uAlt, b = oy * d.y, disc = b * b - (oy * oy - R * R), near = sqrt(max(oy * oy - b * b, 0.)) - R; vec3 closest = normalize(vec3(0., oy, 0.) - d * min(b, 0.));
  bool ground = disc > 0. && b < 0.; float sd = max(dot(d, SUN), 0.);
  if (ground) {
    float t = -b - sqrt(disc); vec3 n = (vec3(0., oy, 0.) + d * t) / R; vec2 p = n.xz * R + vec2(uRange, 900.), w = p + 60. * vec2(fbm(p * .006, 3), fbm(p * .006 + 7., 3)); float day = dot(n, SUN), far = exp(-t * .00075);
    float land = smoothstep(.47, .53, fbm(w * .0016 + 2., 5)), town = fbm(w * .012 + 4., 4), web = pow(1. - abs(noise(w * .03) * 2. - 1.), 9.) + pow(1. - abs(noise(w * .055 + 9.) * 2. - 1.), 12.) * .6;
    float fine = mix(.32, pow(noise(p * .55), 3.) * 1.6, far), lights = land * (pow(smoothstep(.42, .82, town), 2.4) * 2.6 + web * smoothstep(.36, .62, town) * .30) * fine;
    float cl = smoothstep(.46, .82, fbm(w * vec2(.0042, .0065) + 20., 5));
    c = mix(vec3(.004, .008, .018), vec3(.008, .011, .016), land) + vec3(.62, .60, .58) * lights * (1. - .85 * cl) * .30 + vec3(.032, .041, .055) * cl;
    float dawn = smoothstep(-.09, .16, day); c += mix(vec3(.012, .026, .048), vec3(.15, .18, .22), cl) * dawn * .8;
    float air = exp(-max(-b - 0., 0.) * 0.) * pow(clamp(t / sqrt(2. * R * uAlt), 0., 1.), 5.); float lit = smoothstep(-.12, .22, dot(closest, SUN)); c = c * (1. - .7 * air) + mix(vec3(.012, .026, .05), vec3(.20, .33, .52), lit) * air * (.35 + 1.1 * pow(sd, 3.)); 
  } else {
    vec2 s = vec2(atan(d.x, -d.z) * 210., asin(d.y) * 210.), i = floor(s), f = fract(s) - .5; float h = hash(i); if (h > .991) { float m = pow(fract(h * 311.7), 5.); vec2 off = vec2(hash(i + 3.), hash(i + 9.)) - .5; c += vec3(.85, .91, 1.) * exp(-dot(f - off * .6, f - off * .6) * 70.) * (.06 + .5 * m); }
  }
  if (b < 0.) {                                          // the air at the limb, carried a little way over the ground so the edge is soft
      float lit = smoothstep(-.12, .22, dot(closest, SUN)), up = max(near, 0.), low = exp(-up / 7.), mid = exp(-up / 17.), hi = exp(-up / 24.), to = pow(sd, 4.), edge = ground ? exp(near / 2.5) : 1.;
      c += edge * ((vec3(.08, .17, .34) * hi * .6 + vec3(.32, .50, .74) * mid * .7) * (.10 + .95 * lit) * (.35 + 1.0 * pow(sd, 2.)) + vec3(.70, .84, 1.) * low * (.10 + 1.1 * lit * to)); }
  c += vec3(.62, .76, .95) * (pow(sd, 260.) * .16 + pow(sd, 40.) * .05) * (ground ? .5 : 1.);
  c *= uDim; c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)) + (hash(gl_FragCoord.xy) - .5) / 200., 1.);
}`;

function program(gl, v, f) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, u };
}

/** Set up both canvases. Returns draw(state), project(part) for a part's place on the stage in CSS px, and letter(). */
export function createRocket(skyCanvas, canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true }), sg = skyCanvas.getContext('webgl2', { antialias: false, alpha: false }); if (!gl || !sg) return null;
  const body = program(gl, MESH_V, MESH_F), plume = program(gl, FULL, PLUME_F), streaks = program(gl, STREAK_V, STREAK_F), earth = program(sg, FULL, EARTH_F), { V, E } = mesh();
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, E, gl.STATIC_DRAW);
  [[3, 0], [3, 3], [2, 6], [2, 8]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o * 4); }); gl.bindVertexArray(null);
  const ice = gl.createVertexArray(); gl.bindVertexArray(ice); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: STREAKS * 4 }, Math.random), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(null);
  const empty = gl.createVertexArray(), tex = gl.createTexture();
  const letter = () => { const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'); x.fillRect(0, 0, 2048, 1024); x.fillStyle = '#fff'; x.font = '700 168px "Space Grotesk", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.letterSpacing = '34px'; x.fillText('PTERONAUTICS', 1040, 138, 1960); x.setTransform(4.6, 0, 0, 4.6, 26, 494); x.fill(new Path2D(MARK)); x.fill(new Path2D('M50 82 L54 89 L50 97 L46 89 Z')); x.resetTransform();
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 8); };
  letter(); let W = 0, H = 0, VP, world, n = 0, key = '';
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 1.5), cw = Math.round(w * d), ch = Math.round(h * d); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; const k = 1; skyCanvas.width = Math.round(w * k); skyCanvas.height = Math.round(h * k); n = 0; } W = w; H = h; };
  const draw = s => {
    size(); const M = mul(rotZ(-s.tilt * Math.PI / 180), rotY(s.roll)), az = s.az * Math.PI / 180, el = s.el * Math.PI / 180, tan = Math.tan(15 * Math.PI / 180);
    const back = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], right = unit(cross([0, 1, 0], back)), up = cross(back, right), eye = apply(M, s.target).map((v, i) => v + back[i] * s.dist);
    // how each part has moved, in the rocket's frame
    const f = s.fair, a = s.apart, sat = mul(mul(move(SAT[0], SAT[1], SAT[2]), rotZ(s.tilt * Math.PI / 180 * s.level)), rotY(s.spin));
    const clear = Math.max(0, s.sep - 0.42) / 0.58, half = m => mul(move(m * (f * 3 + f * f * 9), -f * f * f * 24, 0), mul(move(m * 1.9, 58, 0), mul(rotZ(-m * f * 0.95), move(-m * 1.9, -58, 0))));
    const array = m => mul(sat, mul(move(m * (0.055 + a * 0.1), 0, 0), mul(stretch(Math.max(0.04, s.wings), 1, 1), move(-m * 0.055, 0, 0)))), inner = (y, y2) => mul(sat, move(0, y + (y2 - y) * a, 0));
    const local = [mul(move(clear * 9, -s.sep * 17 - s.free * 400, -clear * 15), mul(move(0, 22, 0), mul(rotZ(-clear * 0.1), move(0, -22, 0)))), move(0, -s.free * 70, 0), half(-1), half(1), mul(sat, move(0, a * 0.31, 0)), array(-1), array(1), inner(-0.035, -0.055), inner(0.03, 0.035), inner(0.075, 0.105), inner(-0.12, -0.165)];
    const rel = mul(move(...eye.map(v => -v)), M); world = local.map(m => mul(rel, m));
    const near = s.dist * 0.04, far = s.dist * 40 + 250, sy = 1 / tan, sx = sy * H / W, zz = -(far + near) / (far - near), zw = -2 * far * near / (far - near); VP = new Float32Array(16);
    for (let c = 0; c < 3; c++) { const [X, Y, Z] = [right[c], up[c], back[c]]; VP[c * 4] = sx * X - s.shift[0] * Z; VP[c * 4 + 1] = sy * Y - s.shift[1] * Z; VP[c * 4 + 2] = zz * Z; VP[c * 4 + 3] = -Z; } VP[14] = zw;
    const cam = [...right, ...up, ...back], view = [s.az, s.el, ...s.shift, s.alt, s.dim].map(v => v.toFixed(3)).join();
    if (view !== key || n++ % 2 === 0) { key = view; const u = earth.u; sg.viewport(0, 0, skyCanvas.width, skyCanvas.height); sg.useProgram(earth.p); sg.uniform2f(u.uRes, skyCanvas.width, skyCanvas.height); sg.uniform2f(u.uShift, ...s.shift); sg.uniformMatrix3fv(u.uCam, false, cam); sg.uniform1f(u.uTan, tan); sg.uniform1f(u.uAlt, s.alt); sg.uniform1f(u.uRange, s.time * 60); sg.uniform1f(u.uDim, s.dim); sg.drawArrays(sg.TRIANGLES, 0, 3); }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(plume.p); gl.bindVertexArray(empty); const p = plume.u;
    gl.uniform2f(p.uRes, canvas.width, canvas.height); gl.uniform2f(p.uShift, ...s.shift); gl.uniformMatrix3fv(p.uCam, false, cam); gl.uniform1f(p.uTan, tan); gl.uniform1f(p.uTime, s.time % 100);
    for (const [power, part, y, r0, len, spread] of [[s.burn1, 0, -1.5, 1.75, 150, 11], [s.burn2, 1, 43, 1.25, 60, 17]]) if (power > 0.01) { const m = world[part]; gl.uniform1f(p.uPower, power * (part ? 1 : 1.35)); gl.uniform1f(p.uR0, r0); gl.uniform1f(p.uLen, len); gl.uniform1f(p.uSpread, spread); gl.uniform3f(p.uFrom, ...apply(m, [0, y, 0])); gl.uniform3f(p.uAxis, -m[4], -m[5], -m[6]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.useProgram(body.p); gl.bindVertexArray(vao); const u = body.u, keyDir = unit(right.map((v, i) => -v * 0.75 + up[i] * 0.45 + back[i] * 0.6));
    gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uPart, false, world.flat()); gl.uniform3f(u.uKey, ...keyDir); gl.uniform1f(u.uBurn1, s.burn1); gl.uniform1f(u.uBurn2, s.burn2); gl.uniform1f(u.uFocus, s.focus); gl.uniform1fv(u.uLit, s.lit); gl.uniform1f(u.uClose, s.dist < 10 ? 1 : 0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.drawElements(gl.TRIANGLES, E.length, gl.UNSIGNED_INT, 0);
    if (s.wind > 0.01) { const w = streaks.u; gl.enable(gl.BLEND); gl.depthMask(false); gl.useProgram(streaks.p); gl.bindVertexArray(ice); gl.uniformMatrix4fv(w.uVP, false, VP); gl.uniformMatrix4fv(w.uM, false, rel); gl.uniform2f(w.uRes, canvas.width, canvas.height); gl.uniform1f(w.uGo, s.gone); gl.uniform1f(w.uMid, s.target[1]); gl.uniform1f(w.uWide, 0); gl.uniform1f(w.uLong, 3 + 14 * s.wind); gl.uniform1f(w.uA, Math.min(0.4, 0.27 * s.wind)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, STREAKS);
      /* thin cloud, only low down */ if (s.vapour > 0.01) { gl.uniform1f(w.uWide, 9); gl.uniform1f(w.uLong, 80); gl.uniform1f(w.uA, 0.1 * s.vapour); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 34); } gl.depthMask(true); }
    gl.bindVertexArray(null);
  };
  const ANCHOR = { 5: [-0.21, 0.02, 0.002], 6: [0.21, 0.02, 0.002], 7: [0, 0, 0.03], 8: [0, 0.004, 0.044], 9: [0, 0.004, 0.044] };
  const project = part => { if (!VP) return [0, 0]; const w = apply(world[part], ANCHOR[part] || [0, 0, 0]), c = i => VP[i] * w[0] + VP[i + 4] * w[1] + VP[i + 8] * w[2] + VP[i + 12]; return [(c(0) / c(3) + 1) / 2 * W, (1 - c(1) / c(3)) / 2 * H]; };
  return { draw, project, letter };
}
export const SAT_AT = SAT;
