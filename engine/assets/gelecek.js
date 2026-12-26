// gelecek.js: the giants of 2036 and everything the town hangs on them.
// One family with robotarm() of oda.js: cream enamel castings, steel, black rubber, brass, a red lamp.
// One unit = one metre. The arm bends in its own XY plane (+X is forward); the door of the foot looks to +Z.
import { Mesh, ATLAS, V, M4, rng, hex } from '../mesh.js';
import { clamp, mix, smooth, hash } from '../gl.js';
const { PI, cos, sin, hypot, atan2, acos, sqrt, abs, min, max, floor, round } = Math, TAU = PI * 2, DEG = PI / 180;
const T = (x, y, z) => M4.t(x, y, z), X = (...m) => M4.chain(...m);

/* ---------- colours ---------- */
const CR = hex('#ebdfc1'), CD = hex('#b9aa86'), ST = hex('#c0c4c0'), SD = hex('#8a8f8c'), BK = hex('#413f41'), BR = hex('#c79d4c'),
  OC = hex('#c08a35'), RU = hex('#8f5233'), RED = hex('#b9362a'), IR = hex('#59625f'), STN = hex('#a79b8a'), WOOD = hex('#8a6242'), WARM = hex('#ffd991');
const sh = (c, k) => c.map(v => clamp(v * k, 0, 255)), mx = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
export const RENK = { CR, CD, ST, SD, BK, BR, OC, RU, RED, IR, STN, WOOD, WARM };

/* ---------- the skeleton: one place knows where every joint is ---------- */
export const DK = { S: 18.7, L1: 20.5, L2: 21.5, K0: 4.9, KR: 1.75, F1: 4.4, F2: 5, EYE: [22.7, 3, 0] };
const FG = g => Array.isArray(g) ? g.map(x => x * DEG) : [mix(14, 52, g) * DEG, mix(39.5, 56, g) * DEG];
export const tipOf = g => { const [a, b] = FG(g); return [DK.K0 + DK.F1 * cos(a) + DK.F2 * cos(a - b), DK.KR + DK.F1 * sin(a) + DK.F2 * sin(a - b)]; };
export const gripFor = R => { let a = 0, b = 1; for (let i = 0; i < 22; i++) { const c = (a + b) / 2; if (tipOf(c)[1] < R) a = c; else b = c; } return (a + b) / 2; };
export function kin(o) {
  const { at = [0, 0, 0], ry = 0, s = 1, waist = 0, shoulder = 78, elbow = -40, wrist = -90, roll = 0 } = o;
  const A1 = shoulder * DEG, A2 = elbow * DEG, A3 = wrist * DEG;
  const B = X(T(...at), M4.ry(ry), M4.s(s, s, s)), W = M4.mul(B, M4.ry(waist)), S = [0, DK.S, 0];
  const e = [DK.L1 * cos(A1), DK.S + DK.L1 * sin(A1), 0], q = [e[0] + DK.L2 * cos(A2), e[1] + DK.L2 * sin(A2), 0];
  const K = X(W, T(...S), M4.rz(A1)), F = X(W, T(...e), M4.rz(A2)), H0 = X(W, T(...q), M4.rz(A3)), H = M4.mul(H0, M4.rx(roll));
  return { B, W, K, F, H0, H, S, e, q, A1, A2, A3, eye: M4.p(F, DK.EYE), E: M4.p(W, e), Q: M4.p(W, q), tip: M4.p(H0, [13.6, 0, 0]) };
}
export function reach(p, target) { // the pose that brings the wrist to a point of the world
  const { at = [0, 0, 0], ry = 0, s = 1 } = p, d = M4.d(M4.ry(-ry), V.sub(target, at)).map(v => v / s);
  const r = hypot(d[0], d[2]), h = d[1] - DK.S, L = min(hypot(r, h), (DK.L1 + DK.L2) * .9985), a = atan2(h, r);
  const b = acos(clamp((DK.L1 ** 2 + L * L - DK.L2 ** 2) / (2 * DK.L1 * L), -1, 1)), A1 = a + b;
  const A2 = atan2(L * sin(a) - DK.L1 * sin(A1), L * cos(a) - DK.L1 * cos(A1));
  return { ...p, waist: atan2(-d[2], d[0]), shoulder: A1 / DEG, elbow: A2 / DEG };
}
export function touch(p, tip, { hand = -88, len = 13.6, off = 0 } = {}) { // the pose that puts the finger tips on a point
  const { at = [0, 0, 0], s = 1 } = p, a = hand * DEG, dx = (tip[0] - at[0]) / s, dz = (tip[2] - at[2]) / s, R = hypot(dx, dz) || 1e-6;
  const r = R - len * cos(a) + off * sin(a), h = (tip[1] - at[1]) / s - len * sin(a) - off * cos(a), k = r / R;
  return { ...reach(p, [at[0] + dx * k * s, at[1] + h * s, at[2] + dz * k * s]), wrist: hand };
}
const on = (P, a, x, y, z = 0) => [P[0] + x * cos(a) - y * sin(a), P[1] + x * sin(a) + y * cos(a), (P[2] || 0) + z];
const rodM = (A, B, back) => { const y = V.norm(V.sub(B, A)), x = V.norm(V.cross(y, [0, 0, 1])), z = V.cross(x, y); return back ? M4.basis(V.mul(x, -1), V.mul(y, -1), z, B) : M4.basis(x, y, z, A); };

/* ---------- painted pictures (few and small: the atlas belongs to the whole film) ---------- */
const PIC = {}, pic = (k, w, h, fn) => PIC[k] || (PIC[k] = ATLAS.draw(w, h, fn));
const SANS = '"Arial Black", "Helvetica Neue", Arial, sans-serif', SER = 'Georgia, "Times New Roman", serif';
const yaz = (g, s, x, y, px, col, f = SANS, w = 900) => { g.fillStyle = col; g.font = `${w} ${px}px ${f}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
const cizik = (g, w, h, n, seed, a = .85) => { // worn paint: scratches taken out again
  const r = rng(seed); g.save(); g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round';
  for (let i = 0; i < n; i++) { g.globalAlpha = a * (.4 + r() * .6); g.lineWidth = .6 + r() * r() * 3.4; const x = r() * w, y = r() * h, l = 2 + r() * 12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * (r() - .3), y + l * (r() - .5) * .8); g.stroke(); }
  g.restore();
};
const P_NO = () => pic('no', 660, 92, (g, w, h) => { for (let i = 0; i < 10; i++) yaz(g, String(i), 33 + 66 * i, 48, 88, '#8e2f25'); cizik(g, w, h, 460, 5); });
const digit = d => { const u = P_NO(), k = (u[2] - u[0]) / 10; return [u[0] + k * (d + .04), u[1], u[0] + k * (d + .96), u[3]]; };
const P_SOZ = () => pic('soz', 300, 120, (g, w, h) => { // painted by the children, in two evenings
  yaz(g, 'BE GENTLE', 132, 46, 42, '#a5382b', '"Chalkboard SE", "Comic Sans MS", sans-serif', 700);
  g.strokeStyle = '#a5382b'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(22, 78); g.quadraticCurveTo(120, 90, 236, 74); g.stroke();
  g.fillStyle = '#c9493a'; g.beginPath(); g.moveTo(270, 62); g.bezierCurveTo(244, 40, 250, 20, 270, 34); g.bezierCurveTo(290, 20, 297, 40, 270, 62); g.fill();
  for (let i = 0; i < 7; i++) { const x = 40 + i * 28, y = 103 - (i % 2) * 6; g.fillStyle = '#d99a35'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + cos(k * 1.257) * 6, y + sin(k * 1.257) * 6, 4, 0, TAU); g.fill(); } g.fillStyle = '#6d4a24'; g.beginPath(); g.arc(x, y, 3.4, 0, TAU); g.fill(); }
  cizik(g, w, h, 90, 8, .7);
});
const P_KAPI = () => pic('kapi', 120, 56, (g, w, h) => { g.fillStyle = '#f1e6cb'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8e2f25'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); yaz(g, 'KNOCK', w / 2, 20, 19, '#5a2b22'); yaz(g, 'FIRST', w / 2, 39, 19, '#5a2b22'); });

/* ---------- the pen, and pieces that repeat ---------- */
const MN = ["cel", "paint", "glow", "water", "sheet", "glass"];
const pen = (m, c, ink = .9, ex = .12, mat = 0) => m.col(c).mat(MN[mat]).ink(ink).ex(ex);
const zc = (m, x, y, z0, z1, r0, r1 = r0, seg = 28, b = .06) => m.at(x, y, z0, () => { m.rx(PI / 2); m.cyl(r0, r1, z1 - z0, seg, b); });
const xc = (m, x0, x1, y, z, r0, r1 = r0, seg = 24, b = .05) => m.at(x0, y, z, () => { m.rz(-PI / 2); m.cyl(r0, r1, x1 - x0, seg, b); });
const bx = (m, x, y, z, w, h, d, r = .05) => m.at(x, y, z, () => m.box(w, h, d, r));
const lamba = (m, x, y, z, r = .16, c = WARM, ex = .8) => { pen(m, c, .5, ex, 2); m.at(x, y, z, () => m.ball(r, 8, 6)); };
const egri = (P, n = 6) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push(b.map((v, j) => .5 * (2 * v + (c[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t2 + (3 * v - a[j] - 3 * c[j] + d[j]) * t3))); } } o.push(P[P.length - 1]); return o; };
const link = (L, r0, r1, n = 12) => { const a = acos((r0 - r1) / L), P = []; for (let i = 0; i <= n; i++) { const t = a + (TAU - 2 * a) * i / n; P.push([cos(t) * r0, sin(t) * r0]); } for (let i = 0; i <= n; i++) { const t = -a + 2 * a * i / n; P.push([L + cos(t) * r1, sin(t) * r1]); } return P; };
const side = (m, s, z, fn) => m.at(0, 0, s * z, () => { if (s < 0) m.ry(PI); fn(s); }); // the same work on both faces of a slab
const wrap = (m, R, y0, y1, a0, a1, uv, n = 6, sk = 0) => { // a picture or a stripe bent round an upright cylinder
  const P = (a, y) => [sin(a) * R, y, cos(a) * R];
  for (let i = 0; i < n; i++) { const a = mix(a0, a1, i / n), b = mix(a0, a1, (i + 1) / n), q = uv && [mix(uv[0], uv[2], i / n), uv[1], mix(uv[0], uv[2], (i + 1) / n), uv[3]]; if (q) m.quad(P(a, y0), P(b, y0), P(b + sk, y1), P(a + sk, y1), q); else m.quad(P(a, y0), P(b, y0), P(b + sk, y1), P(a + sk, y1)); }
};
const rivs = (m, L, r = .11, c = CD) => { // rivet heads: [point, normal]
  pen(m, c, .5, .3); m.part();
  for (const [p, n] of L) { const u = V.norm(V.cross(abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], n)), w = V.cross(n, u), k = m.v(V.add(p, V.mul(n, r * .75)), n), a = []; for (let i = 0; i < 6; i++) { const t = i / 6 * TAU, d = V.add(V.mul(u, cos(t)), V.mul(w, sin(t))); a.push(m.v(V.add(p, V.mul(d, r)), V.norm(V.add(V.mul(d, .85), V.mul(n, .5))))); } for (let i = 0; i < 6; i++) m.f(k, a[i], a[(i + 1) % 6]); }
  m.free();
};
const ring = (R, y, n, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * TAU; return [[sin(a) * R, y, cos(a) * R], [sin(a), 0, cos(a)]]; });
const arc = (R, y, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [sin(a) * R, y, cos(a) * R]; });
const zbolts = (m, x, y, z, R, n, s = 1, r = .13) => rivs(m, Array.from({ length: n }, (_, i) => [[x + cos(i / n * TAU) * R, y + sin(i / n * TAU) * R, z], [0, 0, s]]), r, SD);
const pas = (m, a, y, l, w, R, k = .5) => { // a rust streak that runs down a cylinder
  pen(m, mx(CR, RU, k), 0, 0); m.part(); const q = w / R, P = (t, s) => { const b = a + s * (q * (1 - t * t) * .5 + .002) + sin(t * 5 + a * 7) * q * .12; return m.v([sin(b) * R, y - l * t, cos(b) * R], [sin(b), 0, cos(b)]); };
  for (let i = 0; i < 4; i++) { const A = P((i + 1) / 4, -1), B = P((i + 1) / 4, 1), C = P(i / 4, 1), D = P(i / 4, -1); m.f(A, B, C); m.f(A, C, D); } m.free();
};
export const rail = (m, P, h = 1.05, c = ST) => { pen(m, c, .7, .2); m.part(); for (const p of P) m.at(p[0], p[1], p[2], () => m.cyl(.05, .05, h, 5)); for (const k of [h, h * .55]) m.tube(P.map(p => [p[0], p[1] + k, p[2]]), .05, 5); m.free(); };
const ladder = (m, a, b, out, from = 2.2) => { // rungs, and the safety hoops round the climber
  const d = V.sub(b, a), L = V.len(d), y = V.mul(d, 1 / L), s = V.norm(V.cross(y, out)), P = (t, u, o) => V.add(V.add(a, V.mul(y, t)), V.add(V.mul(s, u), V.mul(out, o)));
  pen(m, ST, .7, .2); m.part(); for (const u of [-.3, .3]) m.tube([P(0, u, .28), P(L, u, .28)], .055, 5); for (let t = .4; t < L; t += .5) m.tube([P(t, -.3, .28), P(t, .3, .28)], .035, 4); m.free();
  if (from < L) { m.part(); const H = (t, q) => P(t, sin(q) * .52, .55 + cos(q) * .55); for (let t = from; t <= L; t += 1.5) m.tube([-1.9, -1.2, -.5, .2, .8, 1.4, 1.9].map(q => H(t, q)), .04, 4); for (const q of [-1.1, 0, 1.1]) m.tube([H(from, q), H(L - .1, q)], .032, 4); m.free(); }
};
const port = (m, a, y, R, r = .42, ex = .4) => m.at(sin(a) * R, y, cos(a) * R, () => { m.ry(a); m.rx(PI / 2); pen(m, BR, .9, .35); m.torus(r, .09, 18, 6); pen(m, WARM, .5, ex, 2); m.disc(r, 16, .03); pen(m, IR, .5, .1); bx(m, 0, .04, 0, r * 2, .03, .05, 0); bx(m, 0, .04, 0, .05, .03, r * 2, 0); });

/* ---------- washing, pots ---------- */
const KUM = ['#f3ead6', '#c9574a', '#6f93b5', '#e0b24f', '#86a877', '#e9c9bd', '#5d6f9b'].map(hex);
export const giysi = (m, k, c, w = 0, e = 0) => { // hangs from the origin along -y; w is the wind
  const q = k % 4, prof = q === 0 ? v => (v < .34 ? 1 : .56) : q === 1 ? () => 1 : q === 2 ? v => .8 + v * .2 : () => .5, W = [1.25, 1.7, .8, .6][q], H = [1.15, 1.5, 1.25, .6][q], c2 = mx(c, [255, 255, 255], .4);
  pen(m, c, .9, 0); m.part(); m.grid(6, 7, (u, v) => { m.c = q === 1 && (floor(v * 6.9) % 2) ? c2 : c; m.e = e * v; return [(u - .5) * W * prof(v), -v * H, (sin(w + u * 3.2 + v * 2) * .17 + .1 * sin(w * .7)) * v]; }, { two: true }); m.free(); m.ex(0);
};
export const ip = (m, a, b, sag, n, seed, w = 0, e = 0, bz = 1) => { // a washing line with n pieces on it
  const r = rng(seed), d = V.sub(b, a), P = t => [a[0] + d[0] * t, a[1] + d[1] * t - sag * 4 * t * (1 - t), a[2] + d[2] * t], q = atan2(-d[2], d[0]);
  pen(m, SD, .6, 0); m.tube(Array.from({ length: 9 }, (_, i) => P(i / 8)), .03, 4);
  for (let i = 0; i < n; i++) { const p = P((i + .55 + r() * .2) / (n + .2)), k = floor(r() * 4), c = KUM[floor(r() * 7)]; m.at(p[0], p[1], p[2], () => { m.ry(q); m.s(bz, bz, bz); giysi(m, k, c, w + i * 1.3, e); }); }
};
export const saksi = (m, seed = 1, s = 1) => { // a pot with something red in flower
  const r = rng(seed * 17 + 3); pen(m, hex('#b3623f'), .9, .05); m.part(); m.lathe([[0, 0], [.2 * s, 0], [.28 * s, .4 * s], [.32 * s, .4 * s], [.32 * s, .5 * s], [0, .5 * s]], 12); m.free();
  for (let i = 0; i < 7; i++) { pen(m, mx(hex('#4c7a4a'), hex('#86a65a'), r()), .7, 0); m.at((r() - .5) * .42 * s, (.6 + r() * .32) * s, (r() - .5) * .42 * s, () => m.ell(.19 * s, .15 * s, .19 * s, 7, 5)); }
  for (let i = 0; i < 6; i++) { pen(m, r() < .6 ? hex('#d8503f') : hex('#f2b9b0'), .6, .1); m.at((r() - .5) * .6 * s, (.82 + r() * .32) * s, (r() - .5) * .6 * s, () => m.ball(.08 * s, 6, 4)); }
};

/* ---------- the foot: as big as a house, with a door and a bench ---------- */
export function taban() {
  const m = new Mesh(), r = rng(71);
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; pen(m, sh(STN, .86 + r() * .26), .9, .05); m.at(sin(a) * 7.5, 0, cos(a) * 7.5, () => { m.ry(a); m.box(1.5, .42 + r() * .08, 1.05, .09); }); }
  pen(m, CR, 1.6, .2); m.part(); m.lathe([[0, .4], [6.8, .4], [7.1, .75], [7.1, 2.2], [6.95, 2.5], [4.95, 2.6], [4.66, 2.85], [4.5, 3.4], [4.5, 8.75], [4.78, 9.15], [4.78, 9.6], [0, 9.6]], 48); m.free();
  for (let i = 0; i < 44; i++) { pen(m, i % 2 ? BK : OC, .3, .1); wrap(m, 7.14, .95, 1.45, i / 44 * TAU, (i + 1) / 44 * TAU, null, 1, .06); }
  for (const [R, y, n, q] of [[7.11, 1.9, 64, .11], [4.51, 3.75, 40, .12], [4.51, 8.35, 40, .12], [4.79, 9.38, 40, .09]]) rivs(m, ring(R, y, n), q);
  for (const a of [.98, 1.78, 2.72, 3.55, 4.4, 5.3]) m.at(0, 0, 0, () => { m.ry(a); pen(m, CR, 1.1, .2); bx(m, 0, 2.7, 4.62, .5, 6, .62, .1); pen(m, CD, .6, 0); bx(m, -1.6, 3.5, 4.36, .07, 5.1, .2, 0); });
  for (let i = 0; i < 15; i++) pas(m, r() * TAU, 3.6 + r() * 5, .8 + r() * 2.2, .18 + r() * .4, 4.525, .3 + r() * .4);
  for (let i = 0; i < 12; i++) pas(m, .5 + r() * 5.2, 2.2, .4 + r() * .5, .2 + r() * .5, 7.115, .4);
  m.at(0, 2.6, 4.45, () => { // the door of whoever looks after it
    pen(m, SD, 1.1, .2); bx(m, 0, 0, .05, 2.2, 2.8, .6, .06); pen(m, hex('#3f6a5e'), 1, .15); bx(m, 0, .06, .38, 1.55, 2.45, .12, .04); pen(m, hex('#345a50'), .7, .1); bx(m, 0, .2, .45, 1.1, .55, .05, .02);
    m.at(0, 1.86, .455, () => { m.rx(PI / 2); pen(m, WARM, .6, .5, 2); m.disc(.33, 14, 0); pen(m, BR, .8, .35); m.torus(.35, .055, 16, 5); }); pen(m, BR, .7, .4); m.at(.58, 1.2, .5, () => m.ball(.08, 8, 6));
    pen(m, hex('#f1e6cb'), .8, 0); m.quad([-.44, .92, .47], [.44, .92, .47], [.44, 1.33, .47], [-.44, 1.33, .47], P_KAPI());
    for (const s of [-1, 1]) { pen(m, RED, 1.1, .1); m.at(s * .82, 3.1, .85, () => { m.rz(-s * .46); m.box(1.95, .14, 1.9, .03); }); pen(m, WOOD, .9, .05); m.at(s * 1.4, 0, 1.6, () => m.cyl(.08, .07, 2.95, 7)); }
    pen(m, CR, .8, .05); m.tri([-1.4, 2.95, 1.72], [1.4, 2.95, 1.72], [0, 3.62, 1.72], [0, 0, 1]); lamba(m, 0, 2.82, 1.3, .2); pen(m, RED, .9, .2); bx(m, 1.36, 1.05, .4, .45, .6, .3, .06);
  });
  for (let i = 0; i < 9; i++) { pen(m, sh(STN, .95 + (i % 2) * .1), .9, .05); bx(m, 0, 0, 7 + i * .36, 2.7, 2.6 - i * .288, .37, .03); } for (const s of [-1, 1]) rail(m, [0, 1, 2, 3].map(i => [s * 1.3, 2.6 - i * .77, 7 + i * .96]), .95, IR);
  rail(m, arc(6.72, 2.52, .24, TAU - .24, 34), 1.05, IR);
  m.at(sin(.68) * 5.7, 2.56, cos(.68) * 5.7, () => { m.ry(.68); for (let i = 0; i < 4; i++) { pen(m, sh(WOOD, 1 + i * .06), .8, .05); bx(m, 0, .45, -.22 + i * .15, 2, .06, .12, .02); } for (let i = 0; i < 3; i++) { pen(m, sh(WOOD, 1.1), .8, .05); m.at(0, .66 + i * .17, -.36 - i * .03, () => m.box(2, .12, .05, .02)); } pen(m, IR, .8, .1); for (const s of [-.85, .85]) { bx(m, s, 0, .15, .07, .46, .07, 0); bx(m, s, 0, -.33, .07, 1.08, .07, 0); } });
  [[1.1, 1], [1.24, 1.3], [.36, 1.1], [-.36, 1.1], [-.62, 1.4], [-.8, .9], [2.6, 1.2], [3.7, 1.3]].forEach(([a, s], i) => m.at(sin(a) * 6.2, 2.55, cos(a) * 6.2, () => saksi(m, i + 2, s)));
  for (const [a, y] of [[-.55, 6.2], [.55, 6.2], [1.38, 6.9], [2.3, 5.6], [3.13, 6.9], [4, 5.4], [4.85, 6.6], [5.75, 4.9]]) port(m, a, y, 4.53);
  ladder(m, [sin(2) * 4.52, 2.6, cos(2) * 4.52], [sin(2) * 4.52, 9.7, cos(2) * 4.52], [sin(2), 0, cos(2)]);
  pen(m, IR, 1.1, .1); m.part(); m.lathe([[4.6, 8.66], [6.2, 8.66], [6.24, 8.9], [4.6, 8.9]], 44); m.free(); rail(m, arc(6.12, 8.9, 0, TAU, 30), 1.05, ST);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .1; pen(m, IR, .8, .1); m.tube([[sin(a) * 4.5, 7.7, cos(a) * 4.5], [sin(a) * 6, 8.68, cos(a) * 6]], .09, 5); lamba(m, sin(a + .2) * 6.05, 8.5, cos(a + .2) * 6.05, .13, i % 3 ? WARM : hex('#ff9a5c'), .9); }
  for (const [a, c] of [[1.5, BR], [1.6, ST], [5.02, BR]]) { pen(m, c, .8, .3); m.tube(egri([[sin(a) * 6.8, 2.5, cos(a) * 6.8], [sin(a) * 5, 2.9, cos(a) * 5], [sin(a) * 4.7, 4.4, cos(a) * 4.7], [sin(a) * 4.7, 8.6, cos(a) * 4.7]], 5), .11, 6); }
  return m;
}
export function camasir() { // what the neighbours hang on it (drawn with sway)
  const m = new Mesh(), P = (a, y, R = 6.5) => [sin(a) * R, y, cos(a) * R];
  ip(m, P(3.8, 8.5), P(5, 8.4), .25, 5, 4, .4, 1); ip(m, P(1.15, 8.5), P(1.85, 8.5), .2, 3, 9, 1.4, 1); return m;
}
export const no = d => { const m = new Mesh(); pen(m, CR, 0, .1); for (const t of [-1.37, 1.38]) wrap(m, 4.57, 4.2, 8.1, t - .36, t + .36, digit(d), 8); return m; };

/* ---------- the turning tower, shoulder, motor, counterweights ---------- */
export function kule() {
  const m = new Mesh(), r = rng(5);
  pen(m, SD, .8, .35); m.part(); for (let i = 0; i < 52; i++) m.at(0, 9.62, 0, () => { m.ry(i / 52 * TAU); bx(m, 0, 0, 4.5, .3, .9, .5, .03); }); m.free();
  pen(m, CR, 1.5, .2); m.part(); m.lathe([[0, 10.5], [4.64, 10.5], [4.64, 11.6], [4.35, 12], [0, 12.1]], 44); m.free(); rivs(m, ring(4.65, 11.1, 40), .1);
  for (let i = 0; i < 32; i++) { pen(m, i % 2 ? BK : OC, .3, .1); wrap(m, 4.67, 10.55, 10.85, i / 32 * TAU, (i + 1) / 32 * TAU, null, 1, .05); }
  pen(m, CR, 1.5, .2); bx(m, -.3, 12, -.6, 6.4, 6.4, 6.6, .6); pen(m, CD, 1, .1); bx(m, -.3, 12.7, 2.72, 4.4, 3, .16, .06); bx(m, 2.9, 12.9, -1.2, .18, 3.6, 3.4, .06);
  rivs(m, [-2.2, -1.1, 0, 1.1].flatMap(x => [[[x - .1, 12.95, 2.8], [0, 0, 1]], [[x - .1, 15.4, 2.8], [0, 0, 1]]]), .11);
  pen(m, CR, 1.7, .22); m.part(); zc(m, 0, DK.S, -4.2, 2.95, 3.78, 3.78, 44, .2); m.free(); pen(m, SD, 1, .35); zc(m, 0, DK.S, -4.75, -4.15, 3.2, 3.4, 36, .1); zbolts(m, 0, DK.S, -4.22, 3.55, 20, -1, .15);
  pen(m, BK, 1.1, .12); zc(m, 0, DK.S, -8, -4.7, 2.35, 2.35, 32, .15); for (let i = 0; i < 8; i++) { pen(m, sh(BK, 1.12), .7, .15); zc(m, 0, DK.S, -7.7 + i * .38, -7.52 + i * .38, 2.62, 2.62, 32, .03); } pen(m, BR, 1, .4); zc(m, 0, DK.S, -8.35, -7.95, 1.2, 1.5, 24, .08); zbolts(m, 0, DK.S, -8.03, 1.95, 10, -1);
  for (let i = 0; i < 5; i++) { pen(m, i % 2 ? sh(IR, 1.1) : IR, 1.2, .12); bx(m, -5.8 - (i % 2) * .08, 11.9 + i * 1.3, -.5, 2.5, 1.2, 5.8, .1); } pen(m, OC, .9, .1); bx(m, -7.06, 12.1, -.5, .12, .8, 4.6, .03); pen(m, ST, 1, .3); for (const z of [-2.2, 1.2]) { m.at(-5.8, 18.4, z, () => { m.rx(PI / 2); m.torus(.36, .1, 14, 6); }); xc(m, -7.3, -3.2, 15.2, z, .16); }
  for (const z of [3.2, 5.45]) { pen(m, CR, 1.1, .2); m.at(2.6, 12.1, z, () => m.extrude(link(1.9, 1.5, .8, 8), .3, { r: .05 })); } pen(m, CR, 1.2, .2); bx(m, 1.6, 10.8, 4.2, 3.2, 1.9, 2.6, .2); pen(m, BR, .9, .4); zc(m, 4.5, 12.1, 3, 5.7, .36, .36, 14, .04);
  pen(m, IR, 1, .1); bx(m, 3.7, 15.4, -1.4, 2.6, .16, 6.2, .02); rail(m, [[2.5, 15.56, -4.45], [4.95, 15.56, -4.45], [4.95, 15.56, -2.9], [4.95, 15.56, -1.4], [4.95, 15.56, .1], [4.95, 15.56, 1.65], [2.8, 15.56, 1.65]], 1.05); ladder(m, [3, 12.1, 1.2], [3, 16.6, 1.2], [1, 0, 0], 1.6);
  pen(m, SD, .9, .25); for (const x of [2.9, 4.5]) bx(m, x, 9.1, -5.2, .16, 12, .2, 0); m.part(); for (let i = 0; i < 9; i++) m.tube([[2.9, 9.6 + i * 1.3, -5.2], [4.5, 9.6 + (i + 1) * 1.3 - .1, -5.2]], .05, 4); m.free(); pen(m, SD, 1, .3); zc(m, 3.7, 21.2, -5.4, -5, .42, .42, 14);
  pen(m, IR, .9, .1); m.at(-.8, 22.4, -2, () => m.cyl(.3, .24, .5, 10)); lamba(m, -.8, 23.1, -2, .34, hex('#ff5a3c'), 1); for (let i = 0; i < 4; i++) lamba(m, -4.7, 11.95 + i * 2, 2.5, .13, WARM, .9);
  for (let i = 0; i < 7; i++) { const x = -2.6 + r() * 4.8; pen(m, mx(CR, RU, .35 + r() * .3), 0, 0); m.tri([x - .1 - r() * .12, 17.6, 2.72], [x + .16, 17.6, 2.72], [x, 16.2 - r() * 1, 2.72], [0, 0, 1]); }
  return m;
}
export function asansor() { const m = new Mesh(); pen(m, RED, 1.1, .15); bx(m, 0, 0, 0, 1.5, 2.3, 1.2, .08); pen(m, WARM, .6, .5, 2); m.quad([.55, .9, -.62], [-.55, .9, -.62], [-.55, 1.9, -.62], [.55, 1.9, -.62]); pen(m, IR, .9, .1); bx(m, 0, 2.3, 0, 1.6, .16, 1.3, .03); bx(m, 0, .9, -.63, .06, 1, .04, 0); pen(m, SD, .6, .1); m.tube([[0, 2.4, 0], [0, 4, 0]], .05, 4); return m; }

/* ---------- the two long bones ---------- */
export function ustkol() {
  const m = new Mesh(), r = rng(12), Z = 4.3, L = DK.L1, yt = x => mix(3.45, 2.75, x / L);
  pen(m, CR, 1.7, .22); m.at(0, 0, Z, () => m.extrude(link(L, 3.45, 2.75, 16), 2.6, { r: .16 }));
  for (const s of [-1, 1]) m.at(0, 0, Z, () => side(m, s, 1.3, s => {
    pen(m, CD, 1, .06); m.at(s * 3.9, 0, .02, () => { if (s < 0) m.ry(PI); m.extrude(link(12.6, 2.05, 1.7, 9), .08, { r: 0 }); });
    pen(m, CR, 1, .2); for (const [x, a] of [[5.2, .9], [9.6, -.9], [15.8, .9]]) m.at(s * x, 0, .05, () => { m.rz(a * s); m.at(0, -2.15, 0, () => m.box(.55, 4.3, .34, .06)); });
    pen(m, CR, 1.1, .2); bx(m, s * 7.3, -1.75, .08, 3.9, 3.5, .42, .1); rivs(m, [-1.7, 1.7].flatMap(a => [-1.5, 1.5].map(b => [[s * 7.3 + a, b, .3], [0, 0, 1]])), .1);
    for (const [x, R] of [[0, 2.35], [L, 1.95]]) { pen(m, ST, 1.2, .4); m.at(s * x, 0, 0, () => zc(m, 0, 0, 0, .34, R, R, 32, .08)); pen(m, SD, .8, .3); m.at(s * x, 0, .3, () => zc(m, 0, 0, 0, .12, R * .62, R * .62, 26, .04)); pen(m, BR, .9, .45); m.at(s * x, 0, .38, () => zc(m, 0, 0, 0, .3, R * .3, R * .24, 18, .05)); zbolts(m, s * x, 0, .35, R * .82, 12, 1, .14); }
    for (let i = 0; i < 6; i++) { pen(m, i % 2 ? BK : OC, .3, .1); const x = s * (17.05 + i * .24), w = s * .24, k = s * .7; m.quad([x - (s < 0 ? .24 : 0), -2.6, .03], [x + (s < 0 ? 0 : .24), -2.6, .03], [x + (s < 0 ? 0 : .24), 2.6, .03], [x - (s < 0 ? .24 : 0), 2.6, .03]); }
    const Rv = []; for (let x = 2.8; x < 17; x += .85) for (const q of [-1, 1]) Rv.push([[s * x, q * (yt(x) - .34), .02], [0, 0, 1]]); rivs(m, Rv, .11);
    for (let i = 0; i < 6; i++) { const x = s * (3 + r() * 13), l = .7 + r() * 1.3; pen(m, mx(CR, RU, .3 + r() * .3), 0, 0); m.tri([x, 2.6, .03], [x + .1 + r() * .22, 2.6, .03], [x - s * l, 2.45, .03], [0, 0, 1]); }
  }));
  ladder(m, [2.4, yt(2.4), Z], [17.6, yt(17.6), Z], [0, 1, 0], 1.2);
  pen(m, CR, 1.1, .2); for (const z of [3.2, 5.4]) m.at(9.2, -2.4, z, () => { m.rz(-PI / 2); m.extrude(link(1.25, 1.15, .62, 8), .26, { r: .04 }); }); pen(m, BR, .8, .4); zc(m, 9.2, -3.65, 3, 5.6, .3, .3, 12, .03);
  pen(m, CR, 1.1, .2); bx(m, 10, 2.6, 2.75, 1.1, 1.5, .5, .1); pen(m, BR, .8, .4); zc(m, 10, 3.75, 1.7, 3.2, .3, .3, 12, .03);
  for (let i = 0; i < 6; i++) { pen(m, SD, .7, .2); bx(m, 4 + i * 2.3, -yt(4 + i * 2.3) - .16, Z, .16, .2, 1.4, .02); } lamba(m, 1, -3.6, Z, .2, WARM, .9);
  return m;
}
export const nk = d => { const m = new Mesh(), u = digit(d); pen(m, CR, 0, .1); for (const s of [-1, 1]) m.at(0, 0, 4.3, () => side(m, s, 1.61, s => m.quad([s * 5.7, s * 1.1, 0], [s * 5.7, -s * 1.1, 0], [s * 8.9, -s * 1.1, 0], [s * 8.9, s * 1.1, 0], u))); return m; };
export function onkol() {
  const m = new Mesh(), r = rng(33);
  pen(m, CR, 1.6, .22); m.part(); zc(m, 0, 0, -2.7, 3, 2.78, 2.78, 38, .18); m.free(); pen(m, ST, 1.1, .4); zc(m, 0, 0, -3.05, -2.65, 2.1, 2.3, 30, .08); zbolts(m, 0, 0, -2.72, 2.52, 14, -1, .14); pen(m, BR, .9, .45); zc(m, 0, 0, -3.35, -3, .6, .8, 18, .05);
  pen(m, CR, 1.3, .2); m.at(-3.9, -1.15, 0, () => m.box(5.4, 2.3, 2.5, .3)); for (const z of [-1.5, 1.5]) { pen(m, BK, 1, .12); xc(m, -6.4, -3.1, .5, z, 1.05, 1.05, 22, .08); for (let i = 0; i < 5; i++) { pen(m, sh(BK, 1.15), .6, .15); xc(m, -6.1 + i * .55, -5.9 + i * .55, .5, z, 1.2, 1.2, 22, .02); } }
  pen(m, BR, 1.5, .4); xc(m, -9.4, -7.35, 0, 0, 2.38, 2.38, 34, .18); pen(m, sh(BR, .8), .9, .3); xc(m, -9.62, -9.3, 0, 0, 1.5, 1.7, 26, .06); pen(m, CR, 1, .2); xc(m, -7.5, -6, 0, 0, 1.1, 1.1, 20); pen(m, CR, 1, .2); bx(m, -5.5, -2.75, 2.3, 1, 1.9, .5, .1); pen(m, BR, .8, .4); zc(m, -5.5, -2.35, 1.7, 2.9, .28, .28, 12, .03);
  pen(m, CR, 1.7, .22); m.at(0, 0, 0, () => { m.rz(-PI / 2); m.part(); m.lathe([[0, 1.6], [2.35, 1.7], [2.5, 2.6], [2.42, 5], [2.05, 11.5], [1.85, 15.2], [2.02, 15.5], [2.02, 16.2], [1.75, 16.4], [0, 16.4]], 34); m.free(); });
  for (const [x, R] of [[3.1, 2.56], [10.4, 2.17]]) { pen(m, SD, .9, .35); xc(m, x, x + .42, 0, 0, R, R - .02, 34, .03); }
  for (let i = 0; i < 20; i++) { pen(m, i % 2 ? BK : OC, .3, .1); m.at(0, 0, 0, () => { m.rz(-PI / 2); wrap(m, 2.05, 15.55, 16.15, i / 20 * TAU, (i + 1) / 20 * TAU, null, 1, .14); }); }
  for (const s of [-1, 1]) side(m, s, 2.3, s => { pen(m, CR, 1.1, .2); bx(m, s * 7, -1.15, -.1, 5.4, 2.3, .6, .12); pen(m, CR, 0, .1); m.quad([s * 7 - 2.4, -.98, .215], [s * 7 + 2.4, -.98, .215], [s * 7 + 2.4, .95, .215], [s * 7 - 2.4, .95, .215], P_SOZ()); rivs(m, [-2.55, 2.55].flatMap(a => [-1, 1].map(b => [[s * 7 + a, b * .98, .2], [0, 0, 1]])), .09); });
  pen(m, IR, 1, .1); bx(m, 7.4, 2.72, 0, 13.6, .14, 2, .02); for (let i = 0; i < 7; i++) bx(m, 1.2 + i * 2, 2, 0, .14, .8, 1.5, 0); for (const z of [-.95, .95]) rail(m, Array.from({ length: 9 }, (_, i) => [.7 + i * 1.68, 2.86, z]), 1.05); for (let i = 0; i < 4; i++) lamba(m, 1.5 + i * 3.9, 2.6, i % 2 ? .98 : -.98, .14, WARM, .9);
  pen(m, ST, 1.4, .5); xc(m, 16.2, 20.3, 0, 0, 1.28, 1.28, 28, .04); pen(m, sh(ST, .82), .8, .3); xc(m, 18.9, 19.2, 0, 0, 1.4, 1.4, 28, .03); pen(m, CR, 1.4, .2); bx(m, 20.3, -1.3, 0, 1.2, 2.6, 4.5, .2); for (const z of [-1.98, 1.98]) m.at(20.4, 0, z, () => m.extrude(link(1.1, 1.3, 1.1, 9), .5, { r: .06 }));
  for (const z of [-1.95, 1.95]) { pen(m, CR, 1.1, .2); m.at(20.3, 1, z, () => { m.rz(.7); m.extrude(link(3.1, .62, .5, 8), .24, { r: .04 }); }); pen(m, BR, .8, .4); zc(m, 22.7, 3, z - .2, z + .2, .32, .32, 12, .03); }
  pen(m, CR, 1, .2); bx(m, 13.5, -2.7, 0, .9, 1.1, .5, .08); pen(m, BR, .8, .4); zc(m, 13.5, -2.45, -.5, .5, .24, .24, 10, .02);
  return m;
}
/* ---------- wrist, palm, fingers, eye ---------- */
export function bilek() { const m = new Mesh(); pen(m, ST, 1.3, .45); zc(m, 0, 0, -1.7, 1.7, 1.3, 1.3, 28, .08); pen(m, BR, .8, .4); for (const z of [-2.35, 2.25]) zc(m, 0, 0, z, z + .12, .7, .7, 16, .02); pen(m, CR, 1.3, .2); xc(m, .3, 1.6, 0, 0, 1.25, 1.5, 28, .08); for (let i = 0; i < 4; i++) { pen(m, i % 2 ? sh(BK, 1.2) : BK, .7, .15); xc(m, 1.5 + i * .22, 1.72 + i * .22, 0, 0, 1.72 - (i % 2) * .14, 1.72 - (i % 2) * .14, 28, .05); } pen(m, CR, .9, .2); bx(m, 1.7, -2.2, 0, .8, 1, .4, .06); pen(m, BR, .8, .4); zc(m, 1.7, -1.95, -.42, .42, .22, .22, 10, .02); return m; }
export function el() {
  const m = new Mesh(); pen(m, CR, 1.6, .22); m.at(0, 0, 0, () => { m.rz(-PI / 2); m.part(); m.lathe([[0, 2.3], [1.7, 2.3], [2.3, 2.75], [2.4, 3.1], [2.4, 4.7], [2.1, 5.15], [0, 5.25]], 34); m.free(); });
  for (let i = 0; i < 24; i++) { pen(m, i % 2 ? BK : OC, .3, .1); m.at(0, 0, 0, () => { m.rz(-PI / 2); wrap(m, 2.42, 3.2, 3.75, i / 24 * TAU, (i + 1) / 24 * TAU, null, 1, .13); }); } m.at(0, 0, 0, () => { m.rz(-PI / 2); rivs(m, ring(2.41, 4.35, 24), .1); });
  pen(m, SD, .9, .3); xc(m, 5.2, 5.5, 0, 0, 1.2, 1, 24, .05); lamba(m, 5.5, 0, 0, .5, WARM, .6);
  for (let i = 0; i < 3; i++) m.at(0, 0, 0, () => { m.rx(i / 3 * TAU); for (const z of [-.72, .72]) { pen(m, CR, 1.1, .2); m.at(3.7, 1.75, z, () => m.extrude(link(1.2, .8, .68, 8), .34, { r: .05 })); } pen(m, BR, .9, .45); zc(m, 4.9, 1.75, -1, 1, .3, .3, 14, .03); });
  return m;
}
export function parmak() { const m = new Mesh(); pen(m, CR, 1.4, .22); m.extrude(link(4.4, .72, .6, 10), .92, { r: .1 }); for (const s of [-1, 1]) side(m, s, .47, s => { pen(m, CD, .8, .05); m.at(s * 1.05, 0, 0, () => { if (s < 0) m.ry(PI); m.extrude(link(2.2, .36, .3, 6), .05, { r: 0 }); }); pen(m, ST, .9, .4); for (const x of [0, 4.4]) m.at(s * x, 0, 0, () => zc(m, 0, 0, 0, .16, .46, .42, 18, .03)); }); pen(m, ST, .9, .45); m.tube([[.5, .95, 0], [2.4, .98, 0]], .2, 9); pen(m, BR, .8, .45); m.tube([[2.3, .98, 0], [4.1, .82, 0]], .12, 8); return m; }
export function uc() {
  const m = new Mesh(); pen(m, CR, 1.4, .22); m.extrude([[-.3, -.5], [1.4, -.52], [3.2, -.3], [4.3, -.42], [4.5, .1], [4.2, .55], [2.6, .72], [.9, .78], [-.2, .6], [-.62, .1]], .96, { r: .1 }); pen(m, ST, .9, .4); for (const z of [-.62, .5]) zc(m, 0, 0, z, z + .12, .44, .44, 18, .02);
  pen(m, sh(BK, .92), 1.3, .16); m.part(); m.at(4.42, -.02, 0, () => m.ell(.62, .54, .56, 20, 14)); m.free(); for (const [d, q] of [[.2, .515], [.36, .447], [.49, .338], [.57, .218]]) { pen(m, sh(BK, 1.5), .45, .1); m.at(4.42 + d, -.02, 0, () => { m.rz(PI / 2); m.torus(q, .028, 24, 5); }); } pen(m, sh(BK, 1.35), .5, .1); for (let i = 0; i < 4; i++) m.at(3.75 + i * .22, -.56 + (i > 1 ? (i - 1) * .06 : 0), 0, () => m.box(.1, .12, .9, .02)); return m;
}
export function goz() { const m = new Mesh(); pen(m, CR, 1.6, .25); m.at(0, 0, 0, () => { m.rx(PI / 2); m.part(); m.lathe([[0, -1.55], [.8, -1.35], [1.32, -.8], [1.52, 0], [1.42, .62], [1.3, .8], [1.16, .8], [1.06, .55], [0, .5]], 30); m.free(); pen(m, BK, 1, .2); m.at(0, .8, 0, () => m.torus(1.24, .13, 28, 7)); pen(m, BR, .8, .5); m.at(0, .7, 0, () => m.torus(1.08, .07, 26, 6)); }); pen(m, SD, .9, .3); xc(m, -1.8, 1.8, 0, 0, .3, .3, 12, .03); return m; }
export function mercek() { const m = new Mesh(); m.at(0, 0, 0, () => { m.rx(PI / 2); [[1.05, .6, '#a01812', .25], [.86, .72, '#e02a1a', .55], [.6, .82, '#ff5536', .8], [.34, .9, '#ff9468', 1], [.16, .95, '#fff0da', 1]].forEach(([r, y, c, e], i) => { pen(m, hex(c), i ? 0 : .8, e, 2); m.part(); m.lathe([[r, y - .1], [r * .94, y], [0, y + .05]], 26); m.free(); }); }); return m; }
export function kapak() { const m = new Mesh(); pen(m, CR, 1.4, .25); m.part(); m.grid(16, 12, (u, v) => { const p = (u - .5) * 2.7, f = v * 2.5; return [sin(p) * 1.62, cos(p) * sin(f) * 1.62, cos(p) * cos(f) * 1.62]; }, { two: true }); m.free(); pen(m, BK, .9, .15); m.tube(Array.from({ length: 15 }, (_, i) => { const p = (i / 14 - .5) * 2.7; return [sin(p) * 1.64, 0, cos(p) * 1.64]; }), .08, 6); return m; }
/* ---------- the hydraulics ---------- */
const ram = (L, R) => { const m = new Mesh(); pen(m, SD, 1.1, .3); m.at(0, .35, 0, () => m.cyl(R, R, L - .35, 18, .05)); pen(m, CR, .9, .2); m.at(0, .7, 0, () => m.cyl(R * 1.12, R * 1.12, .5, 18, .04)); pen(m, BR, 1, .45); m.at(0, L - .45, 0, () => m.cyl(R * 1.2, R * 1.12, .5, 18, .05)); pen(m, ST, 1, .3); zc(m, 0, 0, -R * .8, R * .8, R * .95, R * .95, 16, .04); return m; };
const rodP = (L, R) => { const m = new Mesh(); pen(m, hex('#dfe4e2'), 1, .7); m.cyl(R, R, L, 14, .02); pen(m, ST, 1, .3); zc(m, 0, 0, -R * 1.4, R * 1.4, R * 1.75, R * 1.75, 16, .04); return m; };
const PARTS = { taban, camasir, kule, asansor, ustkol, onkol, bilek, el, parmak, uc, goz, mercek, kapak, silA: () => ram(8.9, .62), milA: () => rodP(9, .36), silB: () => ram(5.6, .5), milB: () => rodP(6.4, .3), silC: () => ram(5.4, .36), milC: () => rodP(5.6, .21) };
const partOf = n => PARTS[n] ? PARTS[n]() : /^no\d$/.test(n) ? no(+n[2]) : nk(+n[2]);

/* ---------- a pose becomes a list of parts ---------- */
export function pieces(o) {
  const k = kin(o), L = [], add = (n, M, tint) => L.push([n, M, tint]), { S, e, q, A1, A2, A3 } = k, W = k.W, d = o.no ?? 7;
  add('taban', k.B); add('camasir', k.B); add('no' + d, k.B); add('kule', W); add('ustkol', k.K); add('nk' + d, k.K); add('onkol', k.F); add('bilek', k.H0); add('el', k.H);
  add('asansor', M4.mul(W, T(3.7, mix(9.4, 17.5, o.lift ?? .3), -5.9)));
  const rr = (A, B, a, b) => { add(a, M4.mul(W, rodM(A, B))); add(b, M4.mul(W, rodM(A, B, true))); };
  for (const z of [3.75, 4.85]) rr([4.5, 12.1, z], on(S, A1, 9.2, -3.65, z), 'silA', 'milA');
  rr(on(S, A1, 10, 3.75, 2.3), on(e, A2, -5.5, -2.35, 2.3), 'silB', 'milB'); rr(on(e, A2, 13.5, -2.45), on(q, A3, 1.7, -1.95), 'silC', 'milC');
  for (let i = 0; i < 3; i++) { const g = o.grip === undefined ? .4 : Array.isArray(o.grip) ? o.grip[i] : o.grip, [a, b] = FG(g), P = X(k.H, M4.rx(i / 3 * TAU), T(DK.K0, DK.KR, 0), M4.rz(a)); add('parmak', P); add('uc', X(P, T(DK.F1, 0, 0), M4.rz(-b))); }
  const E = o.eyeAt || k.eye, z = V.norm(V.sub(o.look || V.add(E, M4.d(k.F, [1, -.4, 0])), E)), x = V.norm(V.cross([0, 1, 0], z)), Y = V.cross(z, x), B = M4.mul(M4.basis(x, Y, z, E), M4.s(o.eyeS || 1.25, o.eyeS || 1.25, o.eyeS || 1.25)), lid = o.lid || [50, 44], v = o.eye ?? 1;
  add('goz', B); add('mercek', B, [v, v, v]); add('kapak', M4.mul(B, M4.rx(-lid[0] * DEG))); add('kapak', X(B, M4.rx(lid[1] * DEG), M4.s(1, -1, 1)));
  k.eye = E; return { L, k };
}
// loose things that hang between the joints: drawn again for every frame, so they really follow
export function kablolar(o, k, t = 0) {
  const m = new Mesh(), { S, e, q, A1, A2, A3 } = k, sw = sin(t * .09 + (o.no || 0)) * .18, a = (P, A, x, y, z) => on(P, A, x, y, z);
  pen(m, OC, 1.2, .15); m.part(); m.tube(egri([[-2.4, 15, -3.3], [-7, 17.2 + sw, -3.6], [-8.6, 22.5, -3 + sw], a(S, A1, 7.5, 5 + sw, -.8), a(S, A1, 15, 5.2, -.2), a(e, A1, 2.6, 5.2 + sw, .2), a(e, A2, -1.4, 5.4, -.9), a(e, A2, 1.5, 3.8, -1.7), a(e, A2, 4.6, 2.1, -1.7)], 6), .42, 9); m.free();
  pen(m, BK, 1, .15); m.part(); m.tube(egri([a(e, A2, 13.5, 1.9, -1.5), a(e, A2, 17.5, 3.2 + sw, -2.1), a(e, A2, 20.6, 2.4, -2.6), a(q, A3, .4, 2.5, -2.4), a(q, A3, 2.4, 2.5 + sw, -1.6), a(q, A3, 3.6, 1.9, -1)], 6), .2, 7); m.free();
  if (o.eyeAt) { const p = M4.p(M4.inv(k.W), o.eyeAt), b = a(e, A2, 19.5, 1.2, 0); pen(m, SD, 1.1, .3); m.part(); m.tube(egri([b, V.add(V.lerp(b, p, .35), [0, 2.6, 0]), V.add(V.lerp(b, p, .8), [0, 2, 0]), V.add(p, [0, 1.2, 0])], 7), .3, 9); m.free(); }
  if (o.wash !== false) ip(m, a(e, A2, 2.4, -2.2, 2.75), a(e, A2, 15.4, -1.5, 2.3), .6, 8, 20 + (o.no || 0), t * .13, 0, 1.6); // the neighbours' line, under the forearm where the wind is best
  return m;
}
export function devkol(o = {}) { const { L, k } = pieces(o), m = new Mesh(); for (const [n, M] of L) m.add(partOf(n), M); m.add(kablolar(o, k), k.W); return m; }
export function ekip(R, nos = [7]) { // the whole family on one set of models
  const C = {}, get = n => C[n] || (C[n] = R.model(partOf(n))); for (const n of Object.keys(PARTS)) get(n); for (const d of nos) { get('no' + d); get('nk' + d); }
  return { get, draw(list, t = 0) { const G = {}, out = []; for (const o of list) { const { L, k } = pieces(o); for (const [n, M, tint] of L) (G[n] || (G[n] = [])).push(tint || o.tint ? { M, tint: tint || o.tint } : { M }); out.push({ m: R.temp(kablolar(o, k, t)), M: k.W }); } for (const n in G) out.push({ m: R.tinst(get(n), G[n]), sway: n === 'camasir' ? 1 : undefined }); return out; } };
}

/* ================= what the town puts round them ================= */
const P_AY = () => pic('ay', 256, 256, (g, w) => {
  const c = w / 2, R = c - 1, r = rng(9), q = g.createRadialGradient(c - 16, c - 20, 10, c, c, R);
  q.addColorStop(0, '#fffaf0'); q.addColorStop(.72, '#fbeed4'); q.addColorStop(1, '#ecd9b8'); g.fillStyle = q; g.fillRect(0, 0, w, w);
  const soft = (x, y, a, b, t, o, col) => { g.fillStyle = col; for (let i = 0; i < 6; i++) { g.globalAlpha = o / 4; const k = 1.12 - i * .06; g.beginPath(); g.ellipse(c + x * R, c + y * R, a * R * k, b * R * k, t, 0, TAU); g.fill(); } };
  for (const [x, y, a, b, t, o] of [[-.36, -.3, .3, .25, .3, .62], [.12, -.36, .19, .16, 0, .6], [.36, -.14, .2, .17, .5, .62], [.62, -.2, .11, .15, .2, .55], [.55, .14, .15, .2, .1, .5], [-.6, .06, .2, .38, .2, .55], [-.24, .34, .2, .13, .3, .46], [-.1, .02, .16, .1, .5, .42], [.3, .32, .12, .12, 0, .4]]) soft(x, y, a, b, t, o, '#a99d94');
  for (let i = 0; i < 34; i++) { const a = r() * TAU, d = sqrt(r()) * .92, s = .012 + r() * r() * .05; soft(cos(a) * d, sin(a) * d, s * 1.3, s * 1.3, 0, .34, '#b3a490'); soft(cos(a) * d - s * .3, sin(a) * d - s * .3, s, s, 0, .5, '#fff8e8'); }
  g.globalAlpha = .34; g.strokeStyle = '#fffaf0'; g.lineCap = 'round'; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + r() * .3, l = R * (.22 + r() * .5); g.lineWidth = 1 + r() * 2.4; g.beginPath(); g.moveTo(c - .1 * R + cos(a) * 9, c + .64 * R + sin(a) * 9); g.lineTo(c - .1 * R + cos(a) * l, c + .64 * R + sin(a) * l); g.stroke(); }
  g.globalAlpha = 1; soft(-.1, .64, .055, .055, 0, 1, '#fffdf6');
});
const P_GAZ = () => pic('gazete', 1024, 200, (g, w, h) => { // four pages side by side: back, front, two, three
  g.fillStyle = '#efe6d0'; g.fillRect(0, 0, w, h); const r = rng(31), I = '#2c2723', K = '#3d3833', kol = (x, y, a, n) => { g.fillStyle = '#8c8475'; for (let i = 0; i < n; i++) g.fillRect(x, y + i * 5, a * (i % 6 === 5 ? .35 + r() * .4 : .92 + r() * .08), 2); }, foto = (x, y, a, b) => { g.fillStyle = '#b9b0a0'; g.fillRect(x, y, a, b); g.fillStyle = '#6e675d'; g.fillRect(x, y + b - 14, a, 14); };
  yaz(g, 'WEATHER', 60, 17, 13, I, SER, 900); yaz(g, 'CHESS', 190, 17, 13, I, SER, 900); kol(14, 30, 48, 32); kol(70, 30, 48, 32); g.strokeStyle = I; g.lineWidth = 2; g.strokeRect(134, 30, 108, 108); for (let i = 0; i < 64; i++) if ((i + (i >> 3)) % 2) { g.fillStyle = '#6e675d'; g.fillRect(134 + (i % 8) * 13.5, 30 + (i >> 3) * 13.5, 13.5, 13.5); } kol(134, 148, 50, 9); kol(192, 148, 50, 9);
  yaz(g, 'THE EVENING FOLD', 384, 17, 19, I, SER, 700); g.fillStyle = I; g.fillRect(268, 29, 232, 1.6); g.fillRect(268, 32, 232, .8); yaz(g, 'ALL IS WELL', 384, 48, 25, I, SER, 900); foto(268, 64, 112, 74); g.strokeStyle = K; g.lineWidth = 5; g.beginPath(); g.moveTo(292, 124); g.lineTo(298, 90); g.lineTo(330, 76); g.lineTo(346, 96); g.stroke(); g.fillStyle = K; g.fillRect(284, 118, 18, 9); g.beginPath(); g.arc(346, 108, 7, 0, TAU); g.fill(); g.beginPath(); g.moveTo(340, 104); g.lineTo(341, 95); g.lineTo(346, 101); g.lineTo(351, 95); g.lineTo(352, 104); g.fill(); yaz(g, 'Cat comes home', 324, 147, 11, I, SER, 700); kol(268, 156, 52, 8); kol(328, 156, 52, 8); kol(390, 66, 50, 26); kol(448, 66, 50, 26);
  yaz(g, 'LOST AND FOUND', 640, 20, 22, I, SER, 900); g.fillStyle = I; g.fillRect(524, 34, 232, 1.4); foto(524, 42, 112, 84); g.strokeStyle = g.fillStyle = K; g.lineWidth = 4; g.beginPath(); g.arc(580, 88, 30, PI, 0); g.fill(); g.beginPath(); g.moveTo(580, 88); g.lineTo(580, 110); g.arc(574, 110, 6, 0, PI); g.stroke(); kol(524, 134, 52, 12); kol(584, 134, 52, 12); kol(646, 42, 50, 30); kol(704, 42, 50, 30);
  yaz(g, 'KITE RESCUED', 896, 20, 22, I, SER, 900); g.fillStyle = I; g.fillRect(780, 34, 232, 1.4); foto(900, 42, 112, 84); g.fillStyle = K; g.beginPath(); g.moveTo(956, 48); g.lineTo(978, 74); g.lineTo(956, 106); g.lineTo(934, 74); g.fill(); g.strokeStyle = K; g.lineWidth = 2.5; g.beginPath(); g.moveTo(956, 106); g.quadraticCurveTo(978, 112, 960, 122); g.stroke(); kol(780, 42, 50, 30); kol(838, 42, 50, 30); kol(900, 134, 52, 12); kol(960, 134, 50, 12);
});
const P_SAAT = () => pic('saat', 200, 200, (g, w) => {
  const c = w / 2, q = g.createRadialGradient(c, c, 20, c, c, c); q.addColorStop(0, '#fff3d2'); q.addColorStop(.8, '#f5dda6'); q.addColorStop(1, '#d9b06a'); g.fillStyle = q; g.fillRect(0, 0, w, w);
  g.strokeStyle = '#3a2a20'; g.lineWidth = 4; g.beginPath(); g.arc(c, c, c - 7, 0, TAU); g.stroke(); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; g.lineWidth = i % 5 ? 1.4 : 4.5; g.beginPath(); g.moveTo(c + cos(a) * (c - 9), c + sin(a) * (c - 9)); g.lineTo(c + cos(a) * (c - 20), c + sin(a) * (c - 20)); g.stroke(); }
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { g.save(); g.translate(c, c); g.rotate(i / 12 * TAU); yaz(g, s, 0, -(c - 34), 20, '#3a2a20', SER, 700); g.restore(); });
});
export const resimler = () => { for (const f of [P_NO, P_SOZ, P_KAPI, P_AY, P_GAZ, P_SAAT]) f(); };
const yuvarlak = (m, r, q, n = 48) => { m.part(); const P = (x, y) => m.v([x * r, y * r, 0], [0, 0, 1], mix(q[0], q[2], (x * .98 + 1) / 2), mix(q[3], q[1], (y * .98 + 1) / 2)), c = P(0, 0), a = []; for (let i = 0; i <= n; i++) a.push(P(cos(i / n * TAU), sin(i / n * TAU))); for (let i = 0; i < n; i++) m.f(c, a[i], a[i + 1]); m.free(); };
export function ay() { const m = new Mesh(); pen(m, hex('#fff3da'), 0, .36, 2); yuvarlak(m, 1, P_AY(), 64); return m; }
export function yirtik(seed, L = 60, H = 5, c0 = [40, 50, 92], c1 = [168, 182, 226]) { // a torn strip of cloud with a silver edge
  const m = new Mesh(), r = rng(seed), p = Array.from({ length: 6 }, () => r() * TAU); pen(m, c0, 0, 0, 2);
  const e = (u, s) => sin(PI * u) ** .55 * (.55 + .2 * sin(u * 9 + p[0] + s) + .13 * sin(u * 23 + p[1] + s * 2) + .09 * sin(u * 51 + p[2] + s * 3) + .05 * sin(u * 97 + p[3]));
  m.grid(84, 8, (u, v) => { const a = (v - .5) * 2; m.c = mx(c0, c1, abs(a) ** 3 * (a > 0 ? 1 : .4) * (.6 + .4 * sin(u * 7 + p[2]))); return [(u - .5) * L + sin(u * 14 + p[4]) * .6, a * H * .5 * e(min(.9999, max(.0001, u)), a > 0 ? 1 : 2.4) + sin(u * 4 + p[5]) * H * .25, 0]; }); return m;
}
export function yildiz(n, seed, R) { const m = new Mesh(), r = rng(seed); for (let i = 0; i < n; i++) { const a = r() * TAU, y = .13 + r() * .85, c = sqrt(1 - y * y), d = [sin(a) * c, y, cos(a) * c], x = V.norm(V.cross([0, 1, 0], d)), u = V.cross(d, x), s = (.16 + r() ** 5 * .62) * R / 240; pen(m, mx([190, 205, 255], [255, 240, 214], r()), 0, .2 + r() * .7, 2); m.part(); const q = [[0, -s], [s, 0], [0, s], [-s, 0]].map(([e, f]) => m.v(V.add(V.mul(d, R), V.add(V.mul(x, e), V.mul(u, f))), d)); m.f(q[0], q[1], q[2]); m.f(q[0], q[2], q[3]); m.free(); } return m; }
export const ampul = (m, a, b, n, sag, s = .13) => { const P = t => [mix(a[0], b[0], t), mix(a[1], b[1], t) - sag * 4 * t * (1 - t), mix(a[2], b[2], t)]; pen(m, BK, .5, 0); m.tube(Array.from({ length: 13 }, (_, i) => P(i / 12)), .035, 4); for (let i = 0; i < n; i++) { const p = P((i + .5) / n); pen(m, BK, .4, .1); m.at(p[0], p[1] - .16, p[2], () => m.cyl(.05, .05, .14, 5)); lamba(m, p[0], p[1] - .28, p[2], s, i % 4 === 2 ? hex('#ffb072') : WARM, 1); } };
const tugla = (m, x, y, z, w, h, d, r, c = hex('#a8604a')) => { const n = max(1, round(h / .3)); for (let j = 0; j < n; j++) for (let i = 0; i < 2; i++) { const o = (j % 2 ? .62 : .38) * w; pen(m, sh(c, .82 + r() * .34), .55, .03); bx(m, x + (i ? o / 2 : (o - w) / 2 + 0), y + j * h / n, z, i ? w - o - .03 : o - .03, h / n - .035, d, .02); } };
export function teras(W, { seed = 1, side: sd = 1, hut = true, D = 10 } = {}) { // a roof the family lives on: front edge z=0, back z=-D, floor y=0
  const m = new Mesh(), r = rng(seed * 31 + 7), w = W / 2, n = round(W / .95), q = round(D / .95), a = W / n, b = D / q;
  pen(m, hex('#8d8078'), 1.3, 0); m.at(0, -.42, -D / 2, () => m.box(W + .1, .42, D + .1, .03)); for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { pen(m, sh(hex((i + j) % 2 ? '#c08e6c' : '#a87b60'), .88 + r() * .24), .3, .03); m.at(-w + a * (i + .5), 0, -b * (j + .5), () => m.box(a - .05, .045, b - .05, 0)); }
  const par = (x, z, l, t) => m.at(x, 0, z, () => { m.ry(t); pen(m, hex('#cdbda2'), 1.1, .03); m.box(l, .52, .26, .03); pen(m, hex('#eadcc0'), .9, .05); bx(m, 0, .52, 0, l + .1, .1, .4, .03); }); par(0, -.14, W, 0); par(0, -D + .14, W, 0); for (const s of [-1, 1]) par(s * (w - .14), -D / 2, D, PI / 2);
  rail(m, Array.from({ length: 9 }, (_, i) => [mix(-w + .3, w - .3, i / 8), .6, -.14]), .5, IR);
  if (hut) m.at(sd * (w - 1.75), 0, -D + 1.75, () => { pen(m, hex('#d8c39c'), 1.4, .04); m.box(2.9, 2.5, 2.7, .06); pen(m, IR, 1.2, .2); m.at(0, 2.5, 0, () => { m.rz(sd * .09); m.box(3.3, .16, 3.1, .04); }); pen(m, hex('#4a3a34'), 1, .1); bx(m, 0, .05, 1.36, 1.15, 2.05, .08, .02); pen(m, WARM, .5, .5, 2); m.quad([-.46, .1, 1.41], [.46, .1, 1.41], [.46, 2, 1.41], [-.46, 2, 1.41]); pen(m, hex('#7a5136'), 1, .1); m.at(-.5, .06, 1.42, () => { m.ry(-1.1); m.at(.48, 0, 0, () => m.box(.94, 1.95, .07, .02)); }); lamba(m, .95, 2.15, 1.5, .15); pen(m, SD, .9, .3); m.at(-.9, 2.6, -.5, () => m.cyl(.18, .18, .8, 9)); });
  tugla(m, -sd * (w - 1), 0, -D + .95, 1.1, 1.9, .8, r); for (let i = 0; i < 3; i++) { pen(m, hex('#b46a4a'), .9, .05); m.at(-sd * (w - 1) + (i - 1) * .33, 1.88, -D + .95, () => m.lathe([[.1, 0], [.14, 0], [.11, .5], [.14, .55], [.1, .55]], 9)); }
  for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, z = -.9 - floor(i / 2) * 1.5 - r() * .5; m.at(s * (w - .62), .04, z, () => saksi(m, seed * 9 + i, .95 + r() * .6)); } for (let i = 0; i < 3; i++) m.at(mix(-w + 1.6, w - 1.6, i / 2) + r() * .6, .04, -.62, () => saksi(m, seed * 9 + 20 + i, 1.05));
  for (const s of [-1, 1]) { pen(m, WOOD, .9, .05); m.at(s * (w - .35), 0, -.4, () => m.cyl(.06, .05, 3.1, 7)); } for (const s of [-1, 1]) ampul(m, [s * (w - .35), 3.05, -.4], [sd * (w - 1.75), 2.75, -D + 3], 9, .32, .1); ampul(m, [-w + .35, 3.05, -.4], [w - .35, 3.05, -.4], 10, .3, .1);
  pen(m, hex('#7d99a8'), 1, .2); m.at(-sd * (w - 2.6), .05, -D + 1.1, () => m.cyl(.55, .55, 1.1, 18, .05)); pen(m, SD, .8, .3); m.at(-sd * (w - 2.6), 1.15, -D + 1.1, () => m.cyl(.6, .1, .22, 18, .02)); return m;
}
export function tavan(W, { xd = 0 } = {}) { // a slate attic with one open window and somebody's lamp behind it
  const m = new Mesh(), r = rng(77), w = W / 2, H = 3.4, B = 2, D = 10, a = atan2(B, H), n = round(W / .6), hyp = hypot(B, H); const sl = [hex('#5d6c80'), hex('#6c7a8c'), hex('#52607a'), hex('#77808f')];
  pen(m, hex('#4c586c'), 1.3, .1); m.part(); m.quad([-w, 0, 0], [w, 0, 0], [w, H, -B], [-w, H, -B]); m.quad([w, 0, 0], [w, 0, -D], [w, H, -D + B], [w, H, -B]); m.quad([-w, 0, -D], [-w, 0, 0], [-w, H, -B], [-w, H, -D + B]); m.quad([w, 0, -D], [-w, 0, -D], [-w, H, -D + B], [w, H, -D + B]); m.free();
  m.at(0, 0, .03, () => { m.rx(-a); for (let j = 0; j < 8; j++) for (let i = 0; i <= n; i++) { const x = -w + (i - (j % 2 ? .5 : 0)) * W / n, x0 = max(-w, x), x1 = min(w, x + W / n); if (x1 - x0 < .1 || (abs((x0 + x1) / 2 - xd) < 1.25 && j < 7)) continue; pen(m, sh(sl[floor(r() * 4)], .85 + r() * .3), .4, .16); const y = j * hyp / 8; m.quad([x0 + .02, y, .05], [x1 - .02, y, .05], [x1 - .02, y + hyp / 8 + .03, .015], [x0 + .02, y + hyp / 8 + .03, .015]); } });
  pen(m, SD, 1, .3); bx(m, 0, H - .06, -B - .04, W + .2, .16, .34, .04); m.at(0, H, -D / 2, () => m.box(W - .1, .1, D - 2 * B, .02)); pen(m, hex('#cdbda2'), 1, .05); bx(m, 0, -.3, .02, W + .3, .34, .5, .05); tugla(m, -w + 1.2, H - .2, -4, 1.2, 2.1, .9, r); tugla(m, w - 1.4, H - .2, -5.4, 1, 1.7, .9, r); for (const [x, y, z] of [[-w + 1, H + 1.88, -4], [-w + 1.45, H + 1.88, -4], [w - 1.4, H + 1.48, -5.4]]) { pen(m, hex('#b46a4a'), .9, .05); m.at(x, y, z, () => m.lathe([[.12, 0], [.17, 0], [.13, .55], [.17, .6], [.1, .6]], 10)); }
  m.at(xd, 0, 0, () => { // the window
    pen(m, hex('#f6c67c'), .4, .12, 2); m.quad([-1, .75, -2.7], [1, .75, -2.7], [1, 2.7, -2.7], [-1, 2.7, -2.7]); pen(m, hex('#e0a45c'), .4, .05, 2); for (const s of [-1, 1]) m.quad([s, .75, s < 0 ? 0 : -2.7], [s, .75, s < 0 ? -2.7 : 0], [s, 2.7, s < 0 ? -2.7 : 0], [s, 2.7, s < 0 ? 0 : -2.7]); pen(m, hex('#c98a4c'), .4, 0, 2); m.quad([-1, .75, 0], [1, .75, 0], [1, .75, -2.7], [-1, .75, -2.7]); m.quad([-1, 2.7, -2.7], [1, 2.7, -2.7], [1, 2.7, 0], [-1, 2.7, 0]);
    pen(m, hex('#7c4c38'), .7, .1); bx(m, -.55, 1.75, -2.66, .5, .6, .05, .02); pen(m, hex('#8fb0a8'), .5, .1); bx(m, -.55, 1.81, -2.63, .38, .48, .04, 0); lamba(m, .55, 2.35, -1.9, .2, hex('#fff0c8'), 1);
    pen(m, hex('#efe4ca'), 1.2, .08); for (const s of [-1, 1]) bx(m, s * 1.1, .3, -.55, .24, 2.6, 1.7, .04); bx(m, 0, .3, .1, 2.44, .5, .44, .05); bx(m, 0, 2.7, -.5, 2.44, .24, 1.8, .04); pen(m, IR, 1.1, .2); for (const s of [-1, 1]) m.at(s * .72, 3.18, -.55, () => { m.rz(-s * .5); m.box(1.72, .1, 2.2, .03); }); pen(m, hex('#efe4ca'), .9, .05); m.tri([-1.2, 2.94, .42], [1.2, 2.94, .42], [0, 3.56, .42], [0, 0, 1]);
    for (const s of [-1, 1]) m.at(s * 1, .82, .3, () => { m.ry(s * 1.05); m.at(s * .46, 0, 0, () => { pen(m, hex('#3f6a5e'), .9, .1); for (const k of [-.42, .42]) bx(m, k, 0, 0, .08, 1.86, .07, .02); for (const k of [0, .9, 1.78]) bx(m, 0, k, 0, .92, .08, .07, .02); pen(m, hex('#ffd99a'), .3, .15, 2); m.quad([-.38, .08, 0], [.38, .08, 0], [.38, 1.78, 0], [-.38, 1.78, 0]); }); });
    pen(m, WOOD, .9, .05); bx(m, 0, .5, .48, 2.2, .3, .34, .03); for (let i = 0; i < 5; i++) m.at(-.88 + i * .44, .45, .48, () => saksi(m, 60 + i, .62)); lamba(m, 1.25, 2.5, .5, .12);
  }); return m;
}
export function baca() { // four generations of masons, one lean
  const m = new Mesh(), r = rng(19); pen(m, hex('#b9a78e'), 1.2, .05); bx(m, 0, 0, 0, 1.9, .5, 1.6, .06);
  for (let j = 0; j < 17; j++) m.at(.018 * j * j * .32 + .1 * sin(j * .8), .5 + j * .29, .06 * sin(j * 1.1), () => { m.ry(.1 * sin(j * .7)); m.rz(-.012 * j); for (let i = 0; i < 4; i++) { const o = j % 2 ? .08 : -.08; pen(m, sh(hex(['#b0614a', '#9c5442', '#c0755a', '#8e4e40'][floor(r() * 4)]), .9 + r() * .2), .6, .03); bx(m, i < 2 ? (i ? .33 : -.33) + o : (i > 2 ? .33 : -.33) - o, 0, i < 2 ? .28 : -.28, .62, .26, .52, .03); } });
  m.at(1.63, 5.42, 0, () => { m.rz(-.2); pen(m, hex('#cdbda2'), 1.1, .05); bx(m, 0, 0, 0, 1.7, .22, 1.5, .05); for (const x of [-.4, .4]) { pen(m, hex('#b46a4a'), 1, .05); m.at(x, .2, 0, () => m.lathe([[.2, 0], [.26, 0], [.2, .62], [.27, .7], [.18, .7]], 12)); } }); return m;
}
export function semsiye() { // the umbrella for two: hangs from the pinch point
  const m = new Mesh(); pen(m, WOOD, 1, .15); m.tube(egri([[0, .5, 0], [0, -1, 0], [0, -2.9, 0], [.12, -3.2, 0], [.34, -3.12, 0], [.36, -2.92, 0]], 5), .075, 8); pen(m, BR, .8, .4); m.at(0, -.6, 0, () => m.cyl(.16, .05, .3, 10));
  for (let i = 0; i < 12; i++) { const c = i % 2 ? hex('#c8463a') : hex('#f4e7cc'); pen(m, c, .9, .08); m.grid(4, 8, (u, v) => { const a = (i + u) / 12 * TAU, q = 2.75 * v; m.c = sh(c, 1 - .12 * v * sin(PI * u)); return [cos(a) * q, -.5 - 1.45 * v ** 1.8 + .22 * sin(PI * u) * v * v, sin(a) * q]; }, { two: true }); pen(m, IR, .5, .2); const a = i / 12 * TAU; m.tube([[0, -1.7, 0], [cos(a) * 1.35, -1, sin(a) * 1.35]], .022, 4); pen(m, BR, .4, .4); m.at(cos(a) * 2.76, -1.96, sin(a) * 2.76, () => m.ball(.05, 5, 4)); }
  pen(m, BK, .5, 0); m.tube([[.5, -1.05, .1], [.5, -1.9, .1]], .02, 4); pen(m, hex('#ffcf85'), .7, .55, 2); m.at(.5, -2.12, .1, () => m.ell(.26, .3, .26, 14, 9)); return m;
}
export function bank() { const m = new Mesh(); for (let i = 0; i < 4; i++) { pen(m, sh(hex('#5f8a78'), .95 + i * .05), .9, .08); bx(m, 0, .4, -.2 + i * .14, 1.9, .06, .11, .02); } for (let i = 0; i < 3; i++) { pen(m, hex('#6b9684'), .9, .08); m.at(0, .62 + i * .16, -.32 - i * .03, () => m.box(1.9, .11, .05, .02)); } pen(m, IR, .9, .2); for (const s of [-.82, .82]) { m.tube([[s, 0, .24], [s, .42, .22], [s, .42, -.26], [s, 1.05, -.4]], .04, 6); m.tube([[s, .42, -.26], [s, 0, -.36]], .04, 6); m.tube([[s, .42, .2], [s, .68, .2], [s, .68, -.3]], .035, 6); } return m; }
export function okuma() { // the reading corner: somebody carried a living room up five floors
  const m = new Mesh(), R1 = hex('#a8433a'), R2 = hex('#c25a4a'); for (const [a, b, c, y] of [[4.4, 3.4, '#8e3b3a', .05], [4, 3, '#d9b98a', .06], [3.7, 2.7, '#3f5f73', .07], [2.6, 1.7, '#c9803f', .08]]) { pen(m, hex(c), .7, 0); bx(m, 0, y, .1, a, .015, b, 0); } for (let i = 0; i < 26; i++) for (const s of [-1, 1]) { pen(m, hex('#e9d8b4'), .3, 0); bx(m, s * 2.28, .05, -1.55 + i * .132, .2, .012, .05, 0); }
  pen(m, WOOD, .9, .1); for (const x of [-.42, .42]) for (const z of [-.42, .36]) m.at(x, .06, z, () => m.cyl(.035, .055, .16, 7)); pen(m, R1, 1.4, .08); bx(m, 0, .2, 0, 1.12, .2, 1, .06); pen(m, R2, 1.1, .08); bx(m, 0, .36, .06, .68, .13, .8, .05); pen(m, R1, 1.4, .08); m.at(0, .3, -.44, () => { m.rx(-.16); m.box(1.06, 1, .22, .1); for (const s of [-1, 1]) m.at(s * .5, .5, .1, () => m.box(.16, .5, .3, .07)); }); for (const s of [-1, 1]) { pen(m, R1, 1.2, .08); bx(m, s * .5, .25, 0, .2, .42, .96, .08); pen(m, hex('#efe4ca'), .7, 0); bx(m, s * .5, .665, .12, .22, .02, .36, 0); }
  pen(m, BR, 1, .4); m.at(2.05, .05, -.5, () => { m.cyl(.24, .2, .06, 16, .02); m.cyl(.025, .025, 2.05, 7); }); pen(m, hex('#ffcf86'), 1.1, .5, 2); m.at(2.05, 1.8, -.5, () => m.lathe([[.42, 0], [.24, .48]], 20)); pen(m, hex('#fff2cf'), .4, 1, 2); m.at(2.05, 1.86, -.5, () => m.disc(.36, 16, 0)); pen(m, BR, .6, .4); m.at(2.05, 1.8, -.5, () => m.torus(.42, .02, 20, 5));
  pen(m, WOOD, 1, .15); m.at(1.15, .05, .1, () => { m.cyl(.03, .03, .55, 7); m.at(0, .54, 0, () => m.cyl(.36, .36, .045, 20, .01)); m.cyl(.22, .05, .05, 12); }); pen(m, hex('#f4ead2'), .8, .3); m.at(1.05, .64, .2, () => m.lathe([[.05, 0], [.085, .03], [.09, .1], [.08, .1], [.05, .03]], 12)); [['#3f6a5e', .3], ['#c79d4c', .27], ['#6b4a7c', .24]].forEach(([c, w], i) => { pen(m, hex(c), .7, .05); m.at(1.27, .635 + i * .05, -.06, () => { m.ry(i * .3); m.box(w, .045, .2, .01); }); });
  for (const s of [-1, 1]) { pen(m, hex('#5a7a94'), .8, .05); m.at(s * .16 + .72, .09, .95, () => { m.ry(s * .2 + .3); m.ell(.07, .06, .16, 9, 6); }); } return m;
}
const SAYFA = [.385, .58], kivrim = (s, v, u) => { const N = 8, L = SAYFA[0] * s / N, k = sin(PI * u); let x = 0, z = 0; for (let i = 0; i < N; i++) { const q = (i + .5) / N * s, a = u * PI * .97 + k * ((q - .55) * .9 - (1 - v) * .55); x += cos(a) * L; z += sin(a) * L; } const w = Math.max(1 - smooth(u, 0, .25), smooth(u, .75, 1)); return [x, v * SAYFA[1] + k * .05 * s, z + .012 + (.1 * s * s - .02) * w]; };
export const kose = u => kivrim(1, 1, u); // where the finger holds the page
export function gazete(u) { // open newspaper, outer pages to +Z; one page swings over from +x to -x
  const m = new Mesh(), q = P_GAZ(), d = (q[2] - q[0]) / 4, pg = i => [q[0] + d * i, q[1], q[0] + d * (i + 1), q[3]], b = pg(2); pen(m, hex('#efe6d0'), .9, 0);
  m.grid(8, 6, (a, v) => [-SAYFA[0] * (1 - a), v * SAYFA[1], .1 * (1 - a) ** 2 - .02], { two: true, uv: pg(0) }); m.grid(8, 6, (a, v) => [SAYFA[0] * a, v * SAYFA[1], .1 * a * a - .02], { two: true, uv: pg(3) }); m.grid(12, 8, (a, v) => kivrim(a, v, u), { two: true, uv: u < .5 ? pg(1) : [b[2], b[1], b[0], b[3]] }); return m;
}
export function fener() { // the town's street lamp: cast iron, older than every giant
  const m = new Mesh(), c = hex('#2f3b3d'); pen(m, c, 1.1, .2); m.part(); m.lathe([[0, 0], [.3, 0], [.3, .16], [.22, .22], [.2, .62], [.12, .78], [.085, 1.1], [.07, 3.3], [.1, 3.36], [.06, 3.46], [0, 3.46]], 12); m.free(); pen(m, c, .9, .2); m.tube([[-.42, 3.05, 0], [.42, 3.05, 0]], .028, 6); for (const k of [-1, 1]) m.at(k * .42, 3.05, 0, () => m.ball(.05, 7, 5)); m.at(0, .42, 0, () => m.torus(.215, .03, 14, 5));
  pen(m, hex('#ffdf9e'), .8, .75, 2); m.at(0, 3.5, 0, () => { m.ry(PI / 4); m.lathe([[.16, 0], [.27, .5], [0, .52]], 4); }); pen(m, c, 1, .2); m.at(0, 3.46, 0, () => m.cyl(.2, .2, .05, 8)); m.at(0, 3.99, 0, () => { m.ry(PI / 4); m.lathe([[.36, 0], [.3, .06], [.1, .3], [.04, .42], [0, .5]], 4); }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; m.tube([[cos(a) * .165, 3.5, sin(a) * .165], [cos(a) * .28, 4, sin(a) * .28]], .018, 4); } return m;
}
export function sepet() { const m = new Mesh(), c = hex('#b98548'); for (let j = 0; j < 6; j++) { pen(m, sh(c, .85 + (j % 2) * .25), .7, .05); m.at(0, .06 + j * .09, 0, () => m.torus(.46 + j * .03, .055, 26, 6)); } pen(m, sh(c, .7), .8, 0); m.at(0, .02, 0, () => m.cyl(.44, .44, .05, 20)); pen(m, hex('#c9574a'), .9, 0); m.at(0, .44, 0, () => m.ell(.56, .16, .56, 18, 8)); pen(m, sh(c, .9), 1.1, .1); m.tube(egri([[-.62, .5, 0], [-.58, 1.15, 0], [-.26, 1.62, 0], [0, 1.72, 0], [.26, 1.62, 0], [.58, 1.15, 0], [.62, .5, 0]], 5), .055, 8); return m; }
export function ucurtma() { const m = new Mesh(), P = [[0, 2.3], [1.65, .35], [0, -2.3], [-1.65, .35]], C = ['#d8503f', '#f3e3bd', '#e0a03c', '#4f86a8']; for (let i = 0; i < 4; i++) { pen(m, hex(C[i]), 1.2, .1); const a = P[i], b = P[(i + 1) % 4]; m.tri([0, .35, .28], [b[0], b[1], 0], [a[0], a[1], 0]); } pen(m, WOOD, .9, .1); m.tube([[0, 2.3, -.05], [0, -2.3, -.05]], .05, 5); m.tube([[-1.65, .35, -.05], [0, .35, .2], [1.65, .35, -.05]], .05, 5); return m; }
export function saatkulesi() { // clock centre at y=36, front to +Z
  const m = new Mesh(), r = rng(3), C1 = hex('#c9b590'), C2 = hex('#e6d5b0'); pen(m, C1, 1.6, .03); bx(m, 0, 0, -3.6, 8, 41, 7.2, .15); pen(m, C2, 1.2, .05); for (const s of [-1, 1]) bx(m, s * 3.8, 0, -.1, 1, 41, .7, .08); for (const y of [9, 18, 30.6, 41]) bx(m, 0, y, -3.6, 9.2, .8, 8.4, .1);
  for (const y of [3, 11.5, 20.5]) for (const x of [-1.6, 1.6]) { pen(m, r() < .7 ? WARM : hex('#33496a'), .7, .35, 2); m.quad([x - .55, y, .06], [x + .55, y, .06], [x + .55, y + 3, .06], [x - .55, y + 3, .06]); pen(m, C2, .8, .05); bx(m, x, y - .3, .1, 1.7, .25, .35, .03); bx(m, x, y, .08, .08, 3, .06, 0); }
  m.at(0, 36, .1, () => { pen(m, hex('#fff0cc'), 1.2, .3, 2); yuvarlak(m, 3.7, P_SAAT(), 48); pen(m, BR, 1.6, .4); m.at(0, 0, .05, () => { m.rx(PI / 2); m.torus(3.85, .3, 44, 8); }); pen(m, hex('#2c221c'), .8, .1); m.at(0, 0, .2, () => { m.rz(-.62); m.box(.34, 3, .1, .02); }); m.at(0, 0, .24, () => { m.rz(1.9); m.box(.42, 2.1, .1, .02); }); });
  pen(m, C2, 1.2, .05); for (const x of [-3.4, 3.4]) for (const z of [-.6, -6.6]) bx(m, x, 41.8, z, 1.1, 5, 1.1, .08); pen(m, BR, 1.2, .4); m.at(0, 42.6, -3.6, () => m.lathe([[1.5, 0], [1.2, .8], [.95, 2], [.3, 2.6], [0, 2.7]], 20)); pen(m, hex('#4c6a76'), 1.6, .2); m.at(0, 46.8, -3.6, () => { m.ry(PI / 4); m.lathe([[6.4, 0], [5.6, 1], [2.2, 6], [.3, 11.5], [0, 11.6]], 4); }); pen(m, BR, 1, .5); m.at(0, 58.2, -3.6, () => m.ball(.5, 10, 8)); return m;
}
export function bez() { const m = new Mesh(); pen(m, hex('#e6b83f'), 1.2, 0); m.grid(14, 12, (u, v) => { const x = (u - .5) * 3.4, y = (v - .5) * 3, q = hypot(x, y); return [x, y, .16 * sin(x * 3 + y) + .5 * smooth(q, 0, 2.2)]; }, { two: true }); return m; }
export function balkon() { const m = new Mesh(); pen(m, hex('#d9c8a4'), 1.2, .05); bx(m, 0, -.16, .6, 2.9, .16, 1.35, .04); for (const x of [-1.1, 1.1]) bx(m, x, -.62, .35, .2, .48, .7, .05); pen(m, IR, .8, .2); for (let i = 0; i < 15; i++) m.at(-1.36 + i * .1943, 0, 1.2, () => m.cyl(.024, .024, .95, 5)); for (const s of [-1.36, 1.36]) for (let i = 1; i < 6; i++) m.at(s, 0, 1.2 - i * .2, () => m.cyl(.024, .024, .95, 5)); m.tube([[-1.36, .95, .05], [-1.36, .95, 1.2], [1.36, .95, 1.2], [1.36, .95, .05]], .045, 6); pen(m, hex('#b3623f'), 1, .05); m.at(.35, 0, .72, () => m.lathe([[0, 0], [.24, 0], [.34, .46], [.4, .46], [.4, .58], [0, .58]], 14)); pen(m, hex('#7f9a56'), .9, 0); m.tube(egri([[.35, .5, .72], [.32, 1.25, .74], [.5, 1.6, .8], [.78, 1.5, .86], [.86, 1.24, .9]], 5), .04, 6); for (const [x, y, a] of [[.2, .95, 1], [.5, .85, -1]]) m.at(x, y, .76, () => { m.rz(a); m.ell(.09, .28, .04, 8, 6); }); for (let i = 0; i < 7; i++) { pen(m, hex('#f3c6b4'), .6, .1); m.at(.87 + cos(i * .9) * .13, 1.12, .92 + sin(i * .9) * .13, () => { m.rz(cos(i * .9) * .5); m.ell(.07, .17, .05, 7, 5); }); } return m; }
export function panjur() { const m = new Mesh(); for (let i = 0; i < 11; i++) { pen(m, sh(hex('#7f8d86'), .92 + (i % 2) * .16), .6, .1); bx(m, 0, -(i + 1) / 11, 0, 1, 1 / 11 - .012, .06, .01); } return m; }
export function kasa() { const m = new Mesh(), r = rng(4); pen(m, hex('#5e432e'), .8, 0); bx(m, 0, .03, 0, .66, .4, .46, 0); for (const z of [-.25, .25]) for (let i = 0; i < 3; i++) { pen(m, sh(hex('#a97c50'), .85 + r() * .3), .8, .03); bx(m, 0, .02 + i * .155, z, .74, .135, .03, .008); } for (const x of [-.35, .35]) for (let i = 0; i < 3; i++) { pen(m, sh(hex('#a97c50'), .85 + r() * .3), .8, .03); bx(m, x, .02 + i * .155, 0, .03, .135, .5, .008); } for (let i = 0; i < 4; i++) { pen(m, sh(hex('#b78a5c'), .9 + r() * .2), .7, .03); bx(m, 0, .47, -.19 + i * .127, .76, .03, .115, .008); } return m; }
