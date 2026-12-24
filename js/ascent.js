// A two-stage launch to a 200 km circular orbit, simulated when the page loads. No drawing here.
//
// Point mass in a plane over a round, still Earth: thrust, gravity, and drag in an exponential atmosphere. The first stage
// follows a set pitch programme; the second steers by a linear tangent law whose two constants are solved so that it
// arrives at circular speed, level, at the right height. The vehicle is made up, with ordinary numbers for its size.

const G0 = 9.80665, RE = 6371e3, MU = 3.986e14;
export const STAGES = [
  { prop: 400, dry: 25, isp: 300, thrust: 7600 },     // t, t, s, kN
  { prop: 105, dry: 4.5, isp: 345, thrust: 950 },
];
const FAIRING = 1.9, CD = 0.4, AREA = Math.PI * 2.6 ** 2, TARGET = 200e3;
export const LEO_NEED = 9400;                          // m/s, a usual allowance for low orbit with its losses

/** Ideal velocity change of each stage, m/s, with a payload in tonnes (Tsiolkovsky). */
export function deltaV(payload) {
  const [a, b] = STAGES, top = b.prop + b.dry + payload;
  return [a.isp * G0 * Math.log((a.prop + a.dry + top) / (a.dry + top)), b.isp * G0 * Math.log(top / (b.dry + payload))];
}

export function fly(payload = 10) {
  const [a, b] = STAGES, burn = a.prop * 1e3 / (a.thrust * 1e3 / (a.isp * G0));
  const step = (s, dt, thrust, flow, pitch) => {
    const r = RE + s.h, v = Math.hypot(s.vr, s.vt), rho = 1.225 * Math.exp(-s.h / 7200), q = rho * v * v / 2, D = q * CD * AREA, T = thrust * 1e3;
    const ar = (T * Math.sin(pitch) - D * s.vr / (v || 1)) / s.m - MU / r / r + s.vt * s.vt / r, at = (T * Math.cos(pitch) - D * s.vt / (v || 1)) / s.m - s.vr * s.vt / r;
    s.vr += ar * dt; s.vt += at * dt; s.h = Math.max(0, s.h + s.vr * dt); s.x += s.vt * RE / r * dt; s.m -= flow * dt; s.t += dt; s.q = q;
  };
  const log = [], note = s => log.push([s.t, Math.hypot(s.vr, s.vt), s.h, s.x, s.q]);
  const s = { t: 0, h: 0, x: 0, vr: 0, vt: 0, q: 0, m: (a.prop + a.dry + b.prop + b.dry + payload + FAIRING) * 1e3 };
  let maxq = [0, 0]; const dt = 0.25;
  while (s.t < burn) { note(s); const k = Math.min(1, Math.max(0, (s.t - 10) / (burn - 10))); step(s, dt, a.thrust, a.prop * 1e3 / burn, Math.PI / 2 - 1.17 * k ** 0.62); if (s.q > maxq[1]) maxq = [s.t, s.q]; }
  const sep = s.t; s.m -= a.dry * 1e3;
  for (let i = 0; i < 8 / dt; i++) { note(s); step(s, dt, 0, 0, 0); }
  const start = { ...s }, flow = b.thrust * 1e3 / (b.isp * G0);
  const second = (A, B, keep, h = 1) => {
    const z = { ...start }; let fair = 0;
    for (let n = 0; n < 2400; n++) {
      if (keep) note(z); if (!fair && z.h > 110e3) { fair = z.t; z.m -= FAIRING * 1e3; }
      if (z.vt >= Math.sqrt(MU / (RE + z.h)) || z.m < (b.dry + payload) * 1e3) break;
      step(z, h, b.thrust, flow, Math.atan(A - B * (z.t - start.t) / 300));
    }
    return { ...z, fair };
  };
  let A = 0.6, B = 0.6;
  for (let i = 0; i < 30; i++) {                        // Newton on (height, climb rate)
    const f = (p, q) => { const z = second(p, q); return [(z.h - TARGET) / 1e4, z.vr / 100]; }, e = 1e-3, y = f(A, B), ya = f(A + e, B), yb = f(A, B + e);
    if (Math.hypot(...y) < 0.02) break;
    const [j, k, l, m] = [(ya[0] - y[0]) / e, (yb[0] - y[0]) / e, (ya[1] - y[1]) / e, (yb[1] - y[1]) / e], d = j * m - k * l; if (!d) break;
    const c = (v) => Math.max(-0.2, Math.min(0.2, v)); A -= c((m * y[0] - k * y[1]) / d); B -= c((j * y[1] - l * y[0]) / d);
  }
  const end = second(A, B, true); note(end);
  const at = t => {                                     // state at a time; after cut-off it coasts round the orbit
    if (t >= end.t) return { t, v: Math.hypot(end.vr, end.vt), h: end.h, x: end.x + (t - end.t) * end.vt * RE / (RE + end.h), q: 0 };
    let i = 0, j = log.length - 1; while (j - i > 1) { const m = (i + j) >> 1; if (log[m][0] <= t) i = m; else j = m; }
    const k = Math.min(1, Math.max(0, (t - log[i][0]) / (log[j][0] - log[i][0] || 1))), g = n => log[i][n] + (log[j][n] - log[i][n]) * k;
    return { t, v: g(1), h: g(2), x: g(3), q: g(4) };
  };
  return { at, maxq: { t: maxq[0], q: maxq[1] }, sep, fairing: end.fair, cutoff: end.t, spare: end.m / 1e3 - b.dry - payload, end };
}
