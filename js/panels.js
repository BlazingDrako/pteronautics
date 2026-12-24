// The moving drawings behind Atlas's five disciplines, on 2-D canvases. Each takes (ctx, w, h, t) and draws one frame.
const TAU = 2 * Math.PI, WHITE = a => `rgba(255,255,255,${a})`, BLUE = a => `rgba(120,186,255,${a})`, FIRE = a => `rgba(255,150,84,${a})`;
const path = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };

// potential flow round a Joukowski section, traced once as streamlines
const FLOW = (() => {
  const cx = -0.09, cy = 0.09, R = Math.hypot(1 - cx, cy), al = 0.16, G = 2 * TAU * R * Math.sin(al + Math.asin(cy / R));
  const map = (x, y) => { const d = x * x + y * y; return [x + x / d, y - y / d]; };
  const vel = (x, y) => {                                // dw/dζ = e^-iα − R²e^iα/ζ² + iΓ/2πζ about the circle's centre
    const X = x - cx, Y = y - cy, r2 = X * X + Y * Y, a = Math.cos(al), b = Math.sin(al), qx = (X * X - Y * Y) / (r2 * r2), qy = -2 * X * Y / (r2 * r2), k = G / (TAU * r2);
    return [a - R * R * (a * qx - b * qy) + k * Y, -(-b - R * R * (a * qy + b * qx) + k * X)];
  };
  const lines = []; for (let i = 0; i < 30; i++) { let x = -4.6, y = -3.3 + i * 0.2 - 0.02; const l = []; for (let n = 0; n < 420; n++) { const v = vel(x, y), s = 0.026 / Math.hypot(...v), m = vel(x + v[0] * s / 2, y + v[1] * s / 2), q = 0.026 / Math.hypot(...m); x += m[0] * q; y += m[1] * q; if (n % 5 === 0) l.push(map(x, y)); } lines.push(l); }
  return { lines, wing: Array.from({ length: 121 }, (_, i) => map(cx + R * Math.cos(i / 120 * TAU), cy + R * Math.sin(i / 120 * TAU))) };
})();
function aero(c, w, h, t) {
  const k = Math.min(w, h * 1.1) / 4.6, X = p => [w * 0.52 + p[0] * k, h * 0.42 - p[1] * k];
  FLOW.lines.forEach((l, i) => { path(c, l.map(X)); c.setLineDash([]); c.strokeStyle = WHITE(0.13); c.lineWidth = 1; c.stroke(); c.setLineDash([46, 210]); c.lineDashOffset = -t * 130 - i * 71; c.strokeStyle = i > 15 ? BLUE(0.95) : WHITE(0.75); c.lineWidth = 1.6; c.stroke(); });
  c.setLineDash([]); path(c, FLOW.wing.map(X)); c.fillStyle = '#000'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
}
// a rocket nozzle and the shock diamonds in its exhaust
function propulsion(c, w, h, t) {
  const k = Math.min(w / 5.6, h / 6), x0 = w * 0.5 - 2.5 * k, y0 = h * 0.42, wall = x => x < 0.55 ? 0.62 : x < 0.95 ? 0.62 - 0.42 * (1 - Math.cos((x - 0.55) / 0.4 * Math.PI)) / 2 : 0.2 + 0.62 * Math.sqrt((x - 0.95) / 0.95);
  const g = c.createLinearGradient(x0, 0, x0 + 5.4 * k, 0); g.addColorStop(0, FIRE(0.65)); g.addColorStop(0.3, FIRE(0.28)); g.addColorStop(1, FIRE(0)); const jet = x => 0.82 - 0.05 * (x - 1.9) + 0.07 * Math.sin((x - 1.9) * 4.4), top = [], bot = [];
  for (let i = 0; i <= 90; i++) { const x = i / 90 * 5.6, r = x < 1.9 ? wall(x) : jet(x); top.push([x0 + x * k, y0 - r * k]); bot.unshift([x0 + x * k, y0 + r * k]); } path(c, [...top, ...bot]); c.fillStyle = g; c.fill();
  c.lineWidth = 1.4; for (let i = 0; i < 5; i++) { const a = 1.9 + i * 0.72, b = a + 0.72, m = (a + b) / 2, f = 1 - i / 5.4, r = jet(a), p = 0.75 + 0.25 * Math.sin(t * 9 + i * 1.7); for (const s of [1, -1]) { path(c, [[x0 + a * k, y0 + s * r * k], [x0 + b * k, y0 - s * jet(b) * k]]); c.strokeStyle = WHITE(0.6 * f); c.stroke(); } const q = c.createRadialGradient(x0 + m * k, y0, 0, x0 + m * k, y0, 0.42 * k); q.addColorStop(0, `rgba(255,232,205,${0.85 * f * p})`); q.addColorStop(1, FIRE(0)); c.fillStyle = q; c.fillRect(x0 + (m - 0.5) * k, y0 - 0.5 * k, k, k); }
  for (let i = 0; i < 90; i++) { const s = (i * 0.618) % 1, u = (i * 0.377 + t * (0.55 + s * 0.3)) % 1, x = u * u * 5.6, r = (x < 1.9 ? wall(x) : jet(x)) * (s * 2 - 1) * 0.92; c.fillStyle = WHITE(0.75 * (1 - u)); c.fillRect(x0 + x * k, y0 + r * k, 2 + u * 9, 1.3); }
  for (const s of [1, -1]) { path(c, Array.from({ length: 60 }, (_, i) => [x0 + i / 59 * 1.9 * k, y0 + s * wall(i / 59 * 1.9) * k])); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); } path(c, [[x0, y0 - 0.62 * k], [x0, y0 + 0.62 * k]]); c.stroke();
}
// a cantilever truss swinging in its first bending mode, members coloured by stretch
function structures(c, w, h, t) {
  const N = 9, k = Math.min(w / 6.2, h / 5), x0 = w * 0.5 - 2.7 * k, y0 = h * 0.42, amp = 0.85 * Math.sin(t * 1.7), node = (i, s) => { const u = i / N, d = amp * (u * u * (3 - u)) / 2, a = amp * (6 * u - 3 * u * u) / 2 / 5.4; return [x0 + (u * 5.4 - s * 0.42 * a * 1.4) * k, y0 - (d + s * 0.42) * k]; };
  const bar = (p, q, f) => { path(c, [p, q]); c.strokeStyle = f > 0 ? `rgba(255,150,84,${0.45 + 0.55 * Math.min(1, f)})` : f < 0 ? `rgba(120,186,255,${0.45 + 0.55 * Math.min(1, -f)})` : WHITE(0.45); c.lineWidth = 1.3 + 2.4 * Math.min(1, Math.abs(f)); c.stroke(); };
  for (let i = 0; i < N; i++) { const m = (1 - i / N) * amp * 1.2; bar(node(i, 1), node(i + 1, 1), -m); bar(node(i, -1), node(i + 1, -1), m); bar(node(i, i % 2 ? 1 : -1), node(i + 1, i % 2 ? -1 : 1), 0); bar(node(i + 1, 1), node(i + 1, -1), 0); }
  for (let i = 0; i <= N; i++) for (const s of [1, -1]) { c.beginPath(); c.arc(...node(i, s), 3.6, 0, TAU); c.fillStyle = '#000'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke(); }
  path(c, [[x0, y0 - 1.1 * k], [x0, y0 + 1.1 * k]]); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); c.lineWidth = 1; c.strokeStyle = WHITE(0.5); for (let i = -5; i < 6; i++) { path(c, [[x0, y0 + i * 0.2 * k], [x0 - 0.18 * k, y0 + (i * 0.2 + 0.18) * k]]); c.stroke(); }
}
// a Hohmann transfer between two circular orbits, timed by Kepler's equation
function space(c, w, h, t) {
  const k = Math.min(w, h * 0.92) / 2.5, x0 = w * 0.5, y0 = h * 0.42, r1 = 0.42, r2 = 1.05, a = (r1 + r2) / 2, e = (r2 - r1) / (r2 + r1), ring = (r, s) => { c.beginPath(); c.arc(x0, y0, r * k, 0, TAU); c.strokeStyle = s; c.lineWidth = 1; c.stroke(); };
  const g = c.createRadialGradient(x0 - 0.1 * k, y0 - 0.1 * k, 0, x0, y0, 0.24 * k); g.addColorStop(0, '#a9d2ff'); g.addColorStop(0.55, '#2c62a8'); g.addColorStop(1, '#081a33'); c.fillStyle = g; c.beginPath(); c.arc(x0, y0, 0.23 * k, 0, TAU); c.fill(); ring(r1, WHITE(0.5)); ring(r2, WHITE(0.5));
  const el = E => [x0 + a * (Math.cos(E) - e) * k, y0 - a * Math.sqrt(1 - e * e) * Math.sin(E) * k]; path(c, Array.from({ length: 80 }, (_, i) => el(i / 79 * Math.PI))); c.setLineDash([5, 7]); c.strokeStyle = FIRE(0.9); c.lineWidth = 1.6; c.stroke(); c.setLineDash([]);
  const T = 9, u = (t % T) / T, at = s => { if (s < 0.3) { const q = -(0.3 - s) / 0.3 * TAU; return [x0 + r1 * Math.cos(q) * k, y0 - r1 * Math.sin(q) * k]; } if (s < 0.68) { const m = (s - 0.3) / 0.38 * Math.PI; let E = m; for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E)); return el(E); } const q = Math.PI + (s - 0.68) / 0.32 * 1.7; return [x0 + r2 * Math.cos(q) * k, y0 - r2 * Math.sin(q) * k]; };
  for (let i = 26; i >= 0; i--) { const s = u - i * 0.0042; if (s < 0) continue; c.beginPath(); c.arc(...at(s), i ? 2.4 : 5, 0, TAU); c.fillStyle = WHITE(i ? 0.5 * (1 - i / 27) : 1); c.fill(); }
  for (const s of [0.3, 0.68]) { const d = u - s; if (d > 0 && d < 0.09) { c.beginPath(); c.arc(...at(s), d / 0.09 * 0.2 * k, 0, TAU); c.strokeStyle = FIRE(1 - d / 0.09); c.lineWidth = 2; c.stroke(); } }
}
// the rocket equation, read off its own curve
function reference(c, w, h, t) {
  const k = Math.min(w, h * 0.9), x0 = w * 0.5 - k * 0.38, y0 = h * 0.66, W = k * 0.78, H = k * 0.56, f = x => Math.log(1 + 19 * x) / Math.log(20);
  c.strokeStyle = WHITE(0.12); c.lineWidth = 1; for (let i = 0; i <= 8; i++) { path(c, [[x0 + W * i / 8, y0], [x0 + W * i / 8, y0 - H]]); c.stroke(); path(c, [[x0, y0 - H * i / 8], [x0 + W, y0 - H * i / 8]]); c.stroke(); }
  path(c, Array.from({ length: 100 }, (_, i) => [x0 + W * i / 99, y0 - H * f(i / 99)])); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.stroke(); const x = 0.5 - 0.46 * Math.cos(t * 0.6), X = x0 + W * x, Y = y0 - H * f(x);
  path(c, [[X, y0], [X, Y], [x0, Y]]); c.strokeStyle = BLUE(0.9); c.lineWidth = 1.4; c.stroke(); c.beginPath(); c.arc(X, Y, 6, 0, TAU); c.fillStyle = '#fff'; c.fill();
  c.font = `500 ${Math.max(14, k * 0.042)}px "Space Grotesk"`; c.fillStyle = WHITE(0.9); c.textAlign = 'left'; c.fillText(`m₀/m₁ = ${(1 + 19 * x).toFixed(1)}`, x0, y0 + k * 0.075); c.textAlign = 'right'; c.fillText(`Δv = ${(f(x) * Math.log(20)).toFixed(2)} vₑ`, x0 + W, y0 + k * 0.075);
}
export const DRAWINGS = [aero, propulsion, structures, space, reference];
