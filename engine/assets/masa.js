// The workshop table with its note, the arm lamp and the swivel chair.
// Drawn from photographs and museum measures. Metres.
import { Mesh, ATLAS, V, M4, rng, catmull } from '../mesh.js';

// ------------------------------------------------------------------ small tools
const PI = Math.PI, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const nz = v => { const l = Math.hypot(v[0], v[1], v[2]); return l > 1e-12 ? [v[0] / l, v[1] / l, v[2] / l] : [0, 1, 0]; };
const bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const ad = (p, u, a, w, b, n, c = 0) => [0, 1, 2].map(i => p[i] + u[i] * a + w[i] * b + (n ? n[i] * c : 0));
const seg = (a, b, n = 1) => Array.from({ length: n + 1 }, (_, i) => a.map((x, k) => mix(x, b[k], i / n)));
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const tone = (a, b, t) => '#' + hx(a).map((v, i) => Math.round(mix(v, hx(b)[i], cl(t))).toString(16).padStart(2, '0')).join('');

const DK = '#6b4629', LT = '#dcb884', RAW = '#b7986f', RAWD = '#94764f';
const BR = '#c79a3f', BRD = '#8a6728', BRL = '#e9cd7e', ST = '#8e9397', STD = '#5a5f63', STL = '#c0c4c4', RUST = '#8a5334';
const wood = (m, c, i = 1) => m.col(c).mat('paint').ink(i).ex(.08);
const metal = (m, c, e = .45, i = .7) => m.col(c).mat('cel').ink(i).ex(e);
const mark = (m, c) => m.col(c).mat('paint').ink(0).ex(0);

// closed sections joined into one solid: round where the turn is soft, crisp where it is sharp
const loft = (m, R, cap = 1, C) => {
  const L = R.length, K = R[0].length, N = []; m.id();
  for (let i = 0; i < L; i++) { const h = R[Math.min(L - 1, i + 1)], l = R[Math.max(0, i - 1)]; N.push(R[i].map((p, j) => V.cross(V.sub(R[i][(j + 1) % K], p), V.sub(h[j], l[j])))); }
  const soft = (x, y) => V.dot(nz(x), nz(y)) > .8 ? nz(V.add(x, y)) : nz(x);
  for (let j = 0; j < K; j++) {
    const q = (j + 1) % K, a = [], b = [];
    for (let i = 0; i < L; i++) { if (C) m.col(C(i)); a.push(m.v(R[i][j], soft(N[i][j], N[i][(j + K - 1) % K]))); b.push(m.v(R[i][q], soft(N[i][j], N[i][q]))); }
    for (let i = 1; i < L; i++) { m.f(a[i - 1], b[i - 1], b[i]); m.f(a[i - 1], b[i], a[i]); }
  }
  if (cap) for (const i of [0, L - 1]) {
    if (C) m.col(C(i));
    const c = [0, 1, 2].map(k => R[i].reduce((s, p) => s + p[k], 0) / K), n = nz(V.cross(V.sub(R[i][1], R[i][0]), V.sub(c, R[i][0]))), o = m.v(c, n), id = R[i].map(p => m.v(p, n));
    for (let j = 0; j < K; j++) m.f(o, id[j], id[(j + 1) % K]);
  }
  return m;
};
// a board or bar swept along P: k(t) -> [width, height, edge, how far the top is worn down]. rings: its eight corners at every station
const rings = (P, w, h, o = {}) => {
  const { up = [0, 1, 0], r = .003, k, smooth = 0 } = o, Q = smooth ? catmull(P, smooth) : P, L = Q.length;
  return Q.map((p, i) => {
    const T = nz(V.sub(Q[Math.min(L - 1, i + 1)], Q[Math.max(0, i - 1)])), S = nz(V.cross(T, up)), U = V.cross(S, T), q = k ? k(i / (L - 1)) : [1, 1, 1, 0];
    const W = w / 2 * q[0], H = h / 2 * q[1], D = q[3] || 0, c = Math.min(r * (q[2] ?? 1), W * .9, H * .9);
    return [[c - W, -H], [W - c, -H], [W, c - H], [W, H - c - D], [W - c, H - D], [c - W, H - D], [-W, H - c - D], [-W, c - H]].map(([s, u]) => ad(p, S, s, U, u));
  });
};
const beam = (m, P, w, h, o = {}) => loft(m, rings(P, w, h, o), o.cap ?? 1, o.C);
// surfaces to draw on: (t along, s across) -> [point, outward normal]. face: from corner a of a bar to the next one (0 under, 2 and 6 the sides, 4 the top); turnF: a turned body, (height, angle)
const face = (R, a) => (t, s) => {
  const x = cl(t) * (R.length - 1), i = Math.min(R.length - 2, Math.floor(x)), f = x - i, g = j => R[i][j].map((v, k) => mix(v, R[i + 1][j][k], f)), A = g(a), B = g(a + 1);
  return [A.map((v, k) => mix(v, B[k], s)), nz(V.cross(V.sub(R[i + 1][a], R[i][a]), V.sub(B, A)))];
};
const turnF = pr => (y, a) => { let i = 1; while (i < pr.length - 1 && pr[i][1] < y) i++; const p = pr[i - 1], q = pr[i], f = cl((y - p[1]) / (q[1] - p[1] || 1)), r = mix(p[0], q[0], f), n = nz([q[1] - p[1], p[0] - q[0], 0]), c = Math.cos(a), d = Math.sin(a); return [[c * r, y, d * r], [c * n[0], n[1], d * n[0]]]; };
// one brush line on such a surface. It keeps the id and the ink of the body under it, so it never cuts that body's outline
const stroke = (m, at, P, w, lift = .0004) => {
  const Q = P.map(([t, s]) => { const [p, n] = at(t, s); return [ad(p, n, lift, n, 0), n]; }), L = Q.length, a = [], b = [];
  for (let i = 0; i < L; i++) {
    const n = Q[i][1], T = nz(V.sub(Q[Math.min(L - 1, i + 1)][0], Q[Math.max(0, i - 1)][0])), S = nz(V.cross(T, n)), q = (typeof w === 'function' ? w(i / (L - 1)) : w) / 2;
    a.push(m.v(ad(Q[i][0], S, q, S, 0), n)); b.push(m.v(ad(Q[i][0], S, -q, S, 0), n));
  }
  for (let i = 1; i < L; i++) { m.f(a[i - 1], b[i - 1], b[i]); m.f(a[i - 1], b[i], a[i]); }
  return m;
};
const eye = (m, at, u, v, ru, rv, w, c, lift = .0005) => {
  const ring = k => Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 2 * PI; return [u + Math.cos(a) * ru * k, v + Math.sin(a) * rv * k]; });
  m.col(c); stroke(m, at, ring(1), w, lift); const [o, n] = at(u, v), i0 = m.v(ad(o, n, lift, n, 0), n), id = ring(.6).map(([a, b]) => { const [p, e] = at(a, b); return m.v(ad(p, e, lift, e, 0), e); }); const G = ring(.6), fl = V.dot(V.cross(V.sub(at(...G[0])[0], o), V.sub(at(...G[4])[0], o)), n) < 0 ? 1 : 0; for (let i = 1; i < id.length; i++) m.f(i0, id[i - 1 + fl], id[i - fl]);
};
// the tones of a wood's figure: dark line, middle line, pale line, broad dark band, broad pale band
const fig = (c, k = 1) => [tone(c, DK, .58 * k), tone(c, DK, .34 * k), tone(c, LT, .42 * k), tone(c, DK, .13 * k), tone(c, LT, .2 * k)];
// grain: whole lines from end to end that flow together, part round each knot [t, s, half length, half width] and close behind it; broad soft bands lie under them
const veins = (m, at, N, sd, cs, { w = .0014, T = 22, kn = [], wave = .014, broad = 0, lift = .0004, end = .02 } = {}) => {
  const q = rng(sd), E = m.e, f0 = q() * 6.28, g = 4 + q() * 3, path = (s, a, b) => Array.from({ length: T + 1 }, (_, k) => {
    const t = mix(a, b, k / T), f = f0 + s * 1.6; let y = s + wave * (Math.sin(t * g + f) + .35 * Math.sin(t * g * 2.7 + f * 2));
    for (const [kt, ks, rt, rs] of kn) { const d = s - ks; y += (d < 0 ? -1 : 1) * rs * Math.exp(-Math.abs(d) / (rs * 1.6)) * Math.exp(-(((t - kt) / rt) ** 2)); }
    return [t, cl(y, .015, .985)];
  });
  m.mat('cel').ex(0);
  for (let j = 0; j < broad; j++) { const wd = w * (3 + 2.6 * q()), f = q() * 6; m.col(cs[3 + j % 2]); stroke(m, at, path((j + .3 + q() * .4) / broad, 0, 1), t => wd * (.7 + .3 * Math.sin(t * 7 + f)), lift * .5); }
  for (let j = 0; j < N; j++) { const f = q() * 6, wd = w * (j % 3 ? .5 + q() * .35 : 1.1), P = path((j + .5 + (q() - .5) * .5) / N, q() * end, 1 - q() * end); m.col(cs[j % 3]); stroke(m, at, P, t => wd * (.68 + .32 * Math.sin(t * 8 + f)) * Math.min(1, .25 + t * 16, .25 + (1 - t) * 16), lift); }
  for (const [kt, ks, rt, rs] of kn) eye(m, at, kt, ks, rt * .5, rs * .78, w * .8, cs[0], lift * 1.2);
  return m.ex(E);
};
// a lathe-turned solid whose tone follows its profile. col(y, ny, r): ny > 0 looks up, ny < 0 looks down
const turned = (m, pr, K, col) => {
  const L = pr.length, N = []; for (let i = 0; i < L - 1; i++) N.push(nz([pr[i + 1][1] - pr[i][1], pr[i][0] - pr[i + 1][0], 0]));
  const nn = (i, j) => { const a = N[i], b = N[j]; return !a ? b : !b ? a : V.dot(a, b) < .79 ? null : nz(V.add(a, b)); }; m.id();
  for (let i = 0; i < L - 1; i++) {
    const e = [nn(i - 1, i) || N[i], nn(i, i + 1) || N[i]], o = m.nv;
    for (const u of [0, 1]) { const [r, y] = pr[i + u], [a, b] = e[u]; m.col(col(y, b, r)); for (let s = 0; s <= K; s++) { const t = s / K * 2 * PI, c = Math.cos(t), d = Math.sin(t); m.v([r * c, y, r * d], [a * c, b, a * d]); } }
    for (let s = 0; s < K; s++) { const q = o + s, p = q + K + 1; m.f(q, p, q + 1); m.f(q + 1, p, p + 1); }
  }
  return m;
};
const bx = (m, x, y, z, w, h, d, r = 0) => m.at(x, y, z, () => m.box(w, h, d, r));
// flat marks that lie on a surface with normal n
const strip = (m, P, w, n = [0, 1, 0]) => {
  const L = P.length, a = [], b = [];
  for (let i = 0; i < L; i++) { const T = nz(V.sub(P[Math.min(L - 1, i + 1)], P[Math.max(0, i - 1)])), S = nz(V.cross(T, n)), q = (typeof w === 'function' ? w(i / (L - 1)) : w) / 2; a.push(m.v(ad(P[i], S, q, S, 0), n)); b.push(m.v(ad(P[i], S, -q, S, 0), n)); }
  for (let i = 1; i < L; i++) { m.f(a[i - 1], b[i - 1], b[i]); m.f(a[i - 1], b[i], a[i]); }
  return m;
};
const blob = (m, c, u, w, sd = 1, k = .22, N = 14) => {
  const q = rng(sd), n = nz(V.cross(w, u)), o = m.v(c, n), id = [];
  for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, r = 1 - k + 2 * k * q(); id.push(m.v(ad(c, u, Math.cos(a) * r, w, Math.sin(a) * r), n)); }
  for (let i = 0; i < N; i++) m.f(o, id[i], id[(i + 1) % N]);
  return m;
};
const poly = (m, P, n) => { m.id(); const id = P.map(p => m.v(p, n)); for (let i = 1; i < P.length - 1; i++) m.f(id[0], id[i], id[i + 1]); return m; };
const decal = (m, c, R, U, w, h, uv) => m.quad(ad(c, R, -w / 2, U, -h / 2), ad(c, R, w / 2, U, -h / 2), ad(c, R, w / 2, U, h / 2), ad(c, R, -w / 2, U, h / 2), uv);
// wood figure on a face: O corner, A along the grain, B across it
const grain = (m, O, A, B, n, N, sd, cs, w = .0014, lift = .0004) => {
  const q = rng(sd), o = ad(O, n, lift, n, 0); m.mat('paint').ink(0).ex(0);
  for (let i = 0; i < N; i++) {
    const b = (i + .15 + q() * .7) / N, s = q() * .05, e = 1 - q() * .05, f = q() * 6, am = .01 + q() * .02, wd = w * (.45 + q() * .75), P = [];
    for (let k = 0; k <= 11; k++) { const t = mix(s, e, k / 11); P.push(ad(o, A, t, B, cl(b + Math.sin(t * 5 + f) * am + Math.sin(t * 13 + f * 2) * am * .25, .01, .99))); }
    m.col(cs[Math.floor(q() * cs.length)]); strip(m, P, t => wd * (.5 + .5 * Math.abs(Math.sin(t * 6 + f))) * Math.min(1, .15 + t * 14, .15 + (1 - t) * 14), n);
  }
  return m;
};
const flame = (m, O, A, B, n, c, N = 4, w = .0013) => {
  mark(m, c);
  for (let j = 0; j < N; j++) { const s = 1 - j * .21, P = []; for (let k = 0; k <= 12; k++) { const u = k / 6 - 1; P.push(ad(ad(O, n, .0004, n, 0), A, (1 - u * u * 1.1) * s + j * .02, B, u * s * (1 + .06 * Math.sin(k + j * 2)))); } strip(m, P, t => w * (.55 + .6 * Math.abs(Math.sin(t * 7 + j))), n); }
};
// fittings stand on a surface: local y looks out of it, local z runs down it
const on = (m, p, n, fn, a = 0) => { const x = nz(V.cross(Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], n)), z = V.cross(x, n); m.push().mul(M4.basis(x, n, z, p)).ry(a); fn(m); m.pop(); };
const screw = (m, p, n, r = .004, a = 0, c = ST) => on(m, p, n, () => { metal(m, c, .35, .4).part(); m.lathe([[r, 0], [r * .97, r * .22], [r * .62, r * .4], [0, r * .46]], 12); m.free(); m.col('#39332f').ink(0).ex(0); m.t(0, r * .36, 0); m.box(r * 1.75, r * .12, r * .28); }, a);
const peg = (m, p, n, r = .0036, sd = 1) => on(m, p, n, () => { wood(m, '#8f6539', .35); m.cyl(r, r * .93, .0009, 9); mark(m, '#5f3f25'); strip(m, [[0, .0012, 0], [r * .82, .0012, r * .25]], t => r * .34 * (1 - t * .8)); }, sd * 1.3);
const hex = (m, r, h) => m.cyl(r, r * .97, h, 6, r * .1);

// one hand for everything written: strokes, never a typeface
const G = {
  4: [[[.42, 1], [.03, .34], [.62, .36]], [[.43, .64], [.41, 0]]], 0: [[[.3, 1], [.1, .82], [.04, .42], [.18, .03], [.42, .04], [.56, .45], [.5, .86], [.27, 1]]], 1: [[[.14, .78], [.33, 1], [.32, 0]]],
  7: [[[.04, .97], [.58, 1], [.24, 0]], [[.16, .5], [.5, .52]]], 6: [[[.48, .97], [.2, .7], [.05, .3], [.2, .02], [.45, .05], [.52, .32], [.34, .53], [.08, .36]]],
  m: [[[0, .5], [.02, 0]], [[.02, .34], [.15, .51], [.27, .43], [.27, 0]], [[.27, .34], [.42, .51], [.55, .42], [.57, .02], [.64, .03]]], o: [[[.25, .5], [.05, .38], [.06, .1], [.27, 0], [.46, .14], [.43, .41], [.22, .5]]],
  N: [[[.02, 0], [.03, 1], [.53, .02], [.55, 1]]], I: [[[.16, 0], [.17, 1]]], V: [[[0, 1], [.27, 0], [.56, 1]]], S: [[[.52, .86], [.3, 1], [.08, .82], [.16, .57], [.42, .44], [.52, .2], [.28, 0], [.03, .14]]],
  A: [[[0, 0], [.28, 1], [.56, 0]], [[.1, .36], [.46, .35]]], M: [[[0, 0], [.05, 1], [.3, .35], [.56, 1], [.6, 0]]], P: [[[.04, 0], [.05, 1], [.4, .98], [.52, .76], [.38, .53], [.05, .5]]],
  L: [[[.05, 1], [.04, 0], [.5, .02]]], E: [[[.52, 1], [.05, .99], [.05, 0], [.52, .01]], [[.05, .52], [.42, .53]]], W: [[[0, 1], [.15, 0], [.3, .65], [.45, 0], [.6, 1]]], X: [[[0, 1], [.55, 0]], [[.55, 1], [0, 0]]], '.': [[[.05, .02], [.1, .05]]],
};
const lay = (s, fn) => { let x = 0; for (const c of s) { if (c !== ' ') for (const p of G[c]) fn(p.map(([a, b]) => [x + a, b])); x += { ' ': .42, m: .82, I: .4, 1: .5, '.': .3 }[c] || .74; } };
const hand = (g, s, x, y, h, { w = 3, c = '#3d3c42', sd = 3, n = 2, sl = .1 } = {}) => {
  const q = rng(sd); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c;
  for (let k = 0; k < n; k++) lay(s, P => {
    const T = P.map(([a, b]) => [x + (a + b * sl) * h + (q() - .5) * h * .035, y - b * h + (q() - .5) * h * .035]);
    g.globalAlpha = k ? .5 : .88; g.lineWidth = w * (.8 + q() * .4); g.beginPath(); g.moveTo(T[0][0], T[0][1]);
    if (T.length > 4) for (let i = 1; i < T.length - 1; i++) g.quadraticCurveTo(T[i][0], T[i][1], (T[i][0] + T[i + 1][0]) / 2, (T[i][1] + T[i + 1][1]) / 2);
    for (const p of T.length > 4 ? T.slice(-1) : T.slice(1)) g.lineTo(p[0], p[1]); g.stroke();
  });
  g.globalAlpha = 1;
};
const scribe = (m, s, o, R, U, h, w, n) => lay(s, P => { const T = P.map(([a, b]) => ad(o, R, (a + b * .12) * h, U, b * h)); strip(m, T.length > 4 ? catmull(T, 3) : T, t => w * (.7 + .4 * Math.sin(t * 5 + 1)), n); });
const PIC = {}, pic = (k, w, h, f) => PIC[k] || (PIC[k] = ATLAS.draw(w, h, f));

export const LEG = [-0.72, 0.32];

const TURN = [[.0262, .205], [.0262, .208], [.0305, .209], [.0305, .213], [.0325, .2145], [.0352, .2185], [.0352, .2225], [.0325, .2265], [.0285, .228], [.0235, .231], [.0205, .237], [.0212, .243], [.0262, .2475], [.0262, .2515], [.0235, .2525], [.0268, .262], [.0312, .278], [.0338, .298], [.0342, .316], [.0325, .338], [.0288, .364], [.0245, .392], [.021, .42], [.0187, .446], [.018, .464], [.0192, .476], [.0235, .4785], [.0235, .4825], [.0262, .484], [.0282, .4885], [.0262, .493], [.0215, .4945], [.0194, .502], [.0198, .51], [.0232, .517], [.0285, .5195], [.0285, .5245], [.0255, .5265], [.0262, .541]];
// the turning in fine steps, so light and shadow bend with every swelling
const fine = k => [...TURN.slice(0, 3), ...catmull(TURN.slice(3, 9), k), ...catmull(TURN.slice(8, 13), k).slice(1), TURN[13], ...catmull(TURN.slice(14, 26), k), TURN[26], ...catmull(TURN.slice(27, 32), k), ...catmull(TURN.slice(31, 36), k).slice(1), ...TURN.slice(36)];

// a turned leg: square foot, lathe-cut shoulders, vase and rings, square head. Its grain is cut by saw planes, so a line that starts at the floor ends under the table top
const leg = (m, X, Z, y0, sd) => m.at(X, 0, Z, () => {
  const F = y0 > 0, q = rng(sd), base = ['#b68a58', '#ae8250', '#b98d5b', '#aa7e4d'][sd % 4], wr = [0, 1, 2, 3].map(() => .0025 + q() * .003);
  const SX = [1, -1, -1, 1], SZ = [1, 1, -1, -1];
  const sec = (h, r) => {
    const P = [], at = (c, a) => [(h - r[c]) * SX[c] + Math.cos(a) * r[c], (h - r[c]) * SZ[c] + Math.sin(a) * r[c]];
    for (let c = 0; c < 4; c++) { for (let i = 0; i < 5; i++) P.push(at(c, (c + i / 4) * PI / 2)); const A = P[P.length - 1], B = at((c + 1) % 4, (c + 1) * PI / 2); for (let i = 1; i < 6; i++) P.push([mix(A[0], B[0], i / 6), mix(A[1], B[1], i / 6)]); }
    return P;
  };
  // the outer front corner of the short foot has been kicked and knocked round
  const W = y => { const e = 1 - cl((y - .004) / .074), s = e * e * (3 - 2 * e); return F ? [.0035 + .002 * s, .0035 + .0145 * s, .0035, .0035 + .003 * s] : wr.map((r, i) => r + .003 * s * (i === sd % 4 ? 2 : .4)); };
  const Y = [0, .0022, .007, .018, .036, .06, .09, .13, .186].map(y => y0 + y * (.186 - y0) / .186), FC = ['#543722', '#65442a', '#795335', '#8f6641', '#a2774a'].map(c => tone(c, base, .1));
  wood(m, base).part();
  loft(m, Y.map((y, i) => sec(i ? .035 : .0323, W(y)).map(([x, z]) => [x, y, z])), 1, i => FC[i] || base);
  const sh = (ya, yb, h, r) => Array.from({ length: 8 }, (_, i) => { const s = i / 7, Rm = .0262 + .0265 * (1 - s) ** 1.7; return sec(h, r).map(([x, z]) => { const k = Math.min(1, Rm / Math.hypot(x, z)); return [x * k, mix(ya, yb, s), z * k]; }); });
  loft(m, sh(.186, .205, .035, W(.186)), 0); loft(m, sh(.561, .541, .037, [.003, .003, .003, .003]), 0);
  loft(m, [.561, .7016].map(y => sec(.037, [.003, .003, .003, .003]).map(([x, z]) => [x, y, z])), 1);
  // the lathe work: beads rubbed pale, coves dark with polish and dust, every downward slope a little deeper
  const T = fine(F ? 3 : 2), KT = F ? 48 : 30, sk = turnF(T), hit = (y, L) => L.some(([a, b]) => y > a && y < b);
  turned(m, T, KT, (y, ny) => tone(tone(base, LT, (hit(y, [[.2138, .2272], [.2465, .252], [.4835, .4942], [.5192, .5268]]) ? .28 : 0) + .3 * Math.max(0, ny)), DK, (hit(y, [[.2285, .246], [.4944, .517]]) ? .34 : hit(y, [[.4776, .4832]]) ? .16 : 0) + .42 * Math.max(0, -ny)));
  m.free();
  const kb = m.k, cs = fig(base, F ? .95 : .75), NJ = F ? 17 : 8, KN = F ? [[.0535, -.0048, .017, .004]] : [];
  // where saw plane j stands at height y; on the short foot the planes part round a knot
  const saw = (j, y) => { const c = ((j + .5) / NJ * 2 - 1) * .0335; let x = c + .0011 * Math.sin(y * 17 + j * .3 + sd) + .0005 * Math.sin(y * 46 + j * .5); for (const [ky, kx, ry, rx] of KN) { const d = c - kx; x += (d < 0 ? -1 : 1) * rx * Math.exp(-Math.abs(d) / (rx * 1.7)) * Math.exp(-(((y - ky) / ry) ** 2)); } return x; };
  const rule = (at, Ys, pos, j, wd) => { let P = []; const put = () => { if (P.length > 2) stroke(m, at, P, t => wd * (.7 + .3 * Math.sin(t * 9 + j)) * Math.min(1, .7 + t * 8, .7 + (1 - t) * 8)); P = []; }; for (const y of Ys) { const p = pos(y); if (p === null) put(); else P.push([y, p]); } put(); };
  const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)), YT = T.map(p => p[1]).filter((y, i, a) => !i || y - a[i - 1] > 2e-5), lim = y => F ? W(y)[1] - .035 + .0012 : -.03, front = h => (y, x) => [[x, y, h], [0, 0, 1]];
  const gird = (y, a, b) => .0262 + .0265 * Math.max(0, 1 - (y - a) / (b - a)) ** 1.7, neck = (h, a, b) => (y, x) => { const g = gird(y, a, b), z = Math.min(h, Math.sqrt(Math.max(0, g * g - x * x))); return [[x, y, z], z < h ? nz([x / g, a < b ? .7 : -.7, z / g]) : [0, 0, 1]]; };
  m.mat('cel').ex(0);
  if (F) veins(m, (t, s) => { const y = mix(.0075, .1855, t); return [[mix(lim(y), .0306, s), y, .035], [0, 0, 1]]; }, 0, 5, cs, { w: .0017, T: 26, broad: 6, wave: .02 });
  for (let j = 0; j < NJ; j++) {
    const wd = j % 3 ? .0009 : F ? .0017 : .0015; m.col(cs[j % 3]);
    rule(front(.035), steps(y0 + .0045, .1857, F ? 28 : 10), y => { const x = saw(j, y); return x < lim(y) || x > .0304 ? null : x; }, j, wd);
    rule(front(.037), steps(.5612, .7005, 8), y => { const x = saw(j, y); return Math.abs(x) > .0326 ? null : x; }, j, wd);
    for (const [h, a, b] of [[.035, .186, .205], [.037, .561, .541]]) rule(neck(h, a, b), steps(a, b, 6), y => { const x = saw(j, y); return Math.abs(x) > Math.min(h - .004, gird(y, a, b) - .0006) ? null : x; }, j, wd);
    if (!F || j % 2 === 0) for (const e of F && Math.abs((j + .5) / NJ * 2 - 1) > .4 ? [1, -1] : [1]) rule(sk, YT, y => { const c = saw(j, y) / sk(y, 0)[0][0]; return Math.abs(c) > .985 ? null : e * Math.acos(c); }, j, wd);
  }
  if (F) eye(m, front(.035), .0535, -.0048, .0075, .0027, .0011, cs[0]);
  for (const n of [[-1, 0, 0], [1, 0, 0], [0, 0, -1]]) {
    const p = (a, y, h) => n[2] ? [a, y, -h] : [n[0] * h, y, a], hi = y => F && n[0] < 0 ? .0338 - W(y)[1] : .03, sn = sd * 9 + n[0] + 2;
    veins(m, (t, s) => { const y = mix(y0 + .0035, .1855, t); return [p(mix(-.03, hi(y), s), y, .035), n]; }, F ? 11 : 5, sn, cs, { w: F ? .0015 : .0013, T: F ? 26 : 10, wave: .02, broad: F ? 4 : 0, kn: F && n[0] > 0 ? [[.4, .42, .07, .07]] : [] });
    veins(m, (t, s) => [p(mix(-.0322, .0322, s), mix(.5615, .701, t), .037), n], 5, sn + 40, cs, { w: .0013, T: 8, wave: .02 });
  }
  // rings the turner scored with the point of the chisel; they go right round
  for (const [y, c, w] of [[.3052, DK, .0018], [.3068, LT, .0011], [.3142, DK, .0015], [.3156, LT, .001], [.4392, DK, .0014], [.4405, LT, .0009]]) { m.col(tone(base, c, c === DK ? .66 : .55)); stroke(m, sk, Array.from({ length: KT + 1 }, (_, i) => [y, i / KT * 2 * PI]), w, .0006); }
  for (let i = 0; i < (F ? 54 : 27); i++) q(); // the later marks keep their places
  // pegs of the two joints, never quite in line
  const ox = X < 0 ? -1 : 1, oz = Z > 0 ? 1 : -1;
  for (const [y, z, k] of [[.133, -.012, 1], [.108, -.009, 2]]) peg(m, [ox * .0352, y, z * oz], [ox, 0, 0], .0037, k + sd);
  for (const [y, z, k] of [[.594, -.014, 1], [.668, -.011, 2]]) peg(m, [ox * .0372, y, z * oz], [ox, 0, 0], .0036, k + sd);
  if (Z > 0) for (const [x, y, k] of [[-.012, .573, 3], [-.014, .69, 4]]) peg(m, [x * ox, y, .0372], [0, 0, 1], .0032, k + sd);
  m.k = kb; m.fix = true; // from here on every mark belongs to the leg itself
  // shoe scuffs and a tide line from years of mopping
  for (const [x0, y0, a, n] of F ? [[-.01, .034, -.3, 4], [.004, .062, -.22, 3], [.004, .021, -.12, 2]] : [[-.012, .04, -.25, 4]]) for (let i = 0; i < n; i++) { const x = x0 + (q() - .5) * .012, y = y0 + (i - n / 2) * .0021 + (q() - .5) * .0012, e = Math.min(.031, x + .007 + q() * .015), wd = .0007 + .0005 * (i % 3); mark(m, i % 4 === 1 ? tone(base, LT, .42) : tone(base, '#3a271b', .3 + q() * .26)); strip(m, seg([x, y, .0355], [e, y + (e - x) * a, .0355], 5), t => wd * Math.sin(PI * (.06 + .88 * t)) ** .6, [0, 0, 1]); }
  if (!F) { m.free(); return; }
  // --- the short foot, the film's closest shot ---
  const f = [0, 0, 1], s = [-1, 0, 0];
  // bare pale wood on the rounded corner, with a ragged border
  for (const [c, g, l, h] of [['#bb9160', .45, .0002, .08], ['#d3ad79', 1, .0004, .066]]) { mark(m, c); m.grid(8, 14, (u, v) => { const y = mix(.0072, h, v), r = W(y)[1], pad = (.1 + .1 * Math.sin(v * 9) + .3 * v * v) * g, a = PI / 2 + PI / 2 * mix(pad, 1 - pad * .8, u); return [-(.035 - r) + Math.cos(a) * (r + l), y + .003 * Math.sin(u * 7 + 1) * v, .035 - r + Math.sin(a) * (r + l)]; }); }
  mark(m, '#8d6440'); for (const [a, y, L] of [[1.85, .02, .02], [2.2, .012, .026], [2.55, .03, .018]]) { const P = seg([0, y, 0], [0, y + L, 0], 5).map(p => { const r = W(p[1])[1]; return [-(.035 - r) + Math.cos(a) * (r + .0008), p[1], .035 - r + Math.sin(a) * (r + .0008)]; }); strip(m, P, t => .001 * Math.sin(PI * (.1 + .8 * t)), [Math.cos(a), 0, Math.sin(a)]); }
  // a drying crack climbs from the floor, open at the foot
  const cr = [[.0135, .0045], [.0125, .014], [.0142, .025], [.0128, .037], [.0139, .05], [.0133, .064]];
  mark(m, '#2f1f15'); strip(m, catmull(cr.map(([x, y]) => [x, y, .0356]), 3), t => .0012 * (1 - t) + .00025, f); mark(m, '#cfa873'); strip(m, catmull(cr.map(([x, y]) => [x + .0013 * (1 - y * 12), y, .0355]), 3), t => .0009 * (1 - t), f);
  // chips broken out of the lower edge, fresh wood inside
  for (const [x, w, h, k] of [[-.0045, .0098, .0047, 3], [.0262, .0052, .0069, 5], [.0105, .0034, .0023, 8]]) {
    const r = rng(k), T = [[-1, 0], [-.94, .42], [-.68, .5], [-.62, .84], [-.3, .9], [-.2, 1], [.1, .94], [.16, .58], [.52, .5], [.6, .24], [1, 0]].map(([u, v], i) => [x + (u + (r() - .5) * (i % 10 ? .1 : 0)) * w, .0047 + v * h * (.85 + r() * .3), .0354]);
    mark(m, '#cda470'); poly(m, T, f); mark(m, '#ab7f4d'); for (let i = 1; i < 5; i++) strip(m, [[x + (i / 2.5 - 1) * w * .8, .005, .0356], [x + (i / 2.5 - 1) * w * .62, .005 + h * (.34 + .3 * r()) * (1 - Math.abs(i / 2.5 - 1)), .0356]], .0007, f);
    mark(m, '#5c3c25'); strip(m, T.map(p => [p[0], p[1] + .0001, .0358]), t => .0009 * Math.sin(PI * t) ** .6 * (1.15 - t * .7), f);
  }
  // knocks from the vacuum cleaner and the chair, round dents with a lit lip
  for (const [x, y, r] of [[.0238, .0862, .0025], [-.0185, .0815, .0018]]) { mark(m, tone(base, DK, .5)); blob(m, [x, y, .0354], [r, 0, 0], [0, r * .75, 0], 4, .1, 10); mark(m, '#d6b07c'); strip(m, [-2.6, -2, -1.4, -.8, -.4].map(a => [x + Math.cos(a) * r, y + Math.sin(a) * r * .75, .0357]), .0007, f); }
  // the joiner's chiselled number for this leg, and old wall paint
  for (let i = 0; i < 3; i++) { const x = .012 + i * .0052, y = .1705 + i * .0004; mark(m, '#4b311f'); strip(m, [[x, y, .0356], [x + .0009, y + .0108 - i * .0008, .0356]], t => .0015 - .0007 * t, f); mark(m, LT); strip(m, [[x + .0011, y, .0357], [x + .002, y + .0105, .0357]], .0005, f); }
  for (const [x, y, r, c] of [[-.029, .172, .0016, '#cfd6c4'], [-.0265, .1665, .0009, '#cfd6c4'], [.029, .036, .0013, '#cfd6c4'], [-.006, .044, .0008, '#a9553f']]) { m.col(c).mat('cel').ink(0).ex(.2); blob(m, [x, y, .0357], [r, 0, 0], [0, r * 1.25, 0], 3, .15, 9); }
  // the outer side: one long furniture scrape, black heel rubber
  for (const [y, a, b, wd, c] of [[.0555, -.027, .019, .0017, '#cfa873'], [.0582, -.019, .012, .0009, '#cfa873'], [.0528, -.024, .004, .0011, '#573a26']]) { mark(m, c); strip(m, seg([-.0356, y, a], [-.0356, y + (b - a) * .16, b], 8), t => wd * (.75 + .25 * Math.sin(t * 23)) * Math.sin(PI * (.04 + .92 * t)) ** .5, s); }
  for (let i = 0; i < 5; i++) { const z = -.026 + i * .0085, y = .018 + q() * .03; mark(m, i % 2 ? '#3f3029' : '#6d4a2e'); strip(m, [[-.0356, y, z], [-.0356, y + .004, z + .008]], t => .0021 * Math.sin(PI * (.1 + .8 * t)), s); }
  m.free();
});

// brass bail pull; k picks its history
const pull = (m, x, y, k) => m.at(x, y, 0, () => {
  const a = k ? .035 : -.02, d = .0415;
  for (const s of [-1, 1]) on(m, [s * d, 0, 0], [0, 0, 1], () => { metal(m, BR, .5, .6).part(); m.lathe([[.0135, 0], [.0137, .0011], [.0118, .0021], [.0112, .0019], [.0092, .003], [.0052, .0036], [.0048, .0085], [.0061, .0105], [.0058, .0135], [.003, .0155], [0, .0158]], 22); m.free(); mark(m, BRD); m.mat('cel'); for (let i = 0; i < 3; i++) blob(m, [Math.cos(i * 2.2 + s) * .0085, .0033, Math.sin(i * 2.2 + s) * .0085], [.0016, 0, 0], [0, 0, .0011], i + 3, .3, 7); });
  m.push(); m.rz(a);
  const P = [[-d, 0, .0095], [-d - .0045, -.0065, .0125], [-d + .001, -.0225, .0165], [-.0205, -.0305, .0185], [0, -.0318, .019], [.0205, -.0305, .0185], [d - .001, -.0225, .0165], [d + .0045, -.0065, .0125], [d, 0, .0095]];
  metal(m, k ? '#bd9040' : BR, .55, .75).part(); m.tube(P, t => .0023 + .0019 * bell(t, .5, .16), 9, { smooth: 5 });
  for (const t of k ? [-.013, .013] : [-.0165, -.0055, .0055, .0165]) m.at(t, -.0315 + t * t * 5, .0188, () => { m.rz(PI / 2 + t * 6); m.torus(.0036, .0011, 14, 6); }); m.free();
  metal(m, BRL, .8, 0); m.tube(P.slice(3, 6).map(p => [p[0], p[1] + .0026, p[2] + .0024]), t => .0006 * Math.sin(PI * t) + .0001, 4, { smooth: 4 }); m.pop();
  if (!k) screw(m, [d, 0, .0152], [0, 0, 1], .0042, .7, '#a7acae'); // the steel screw that never belonged here
});

const drawer = (m, X, open, k) => m.at(X, .5853, .3492 + open, () => {
  if (open) { m.ry(.013); m.rx(.012); }
  const w = .663, h = .0945, c = k ? '#ad804e' : '#b68957', f = [0, 0, 1], q = rng(60 + k), cs = [tone(c, DK, .54), tone(c, DK, .34), tone(c, LT, .5)];
  wood(m, c); beam(m, seg([-w / 2, h / 2, -.0105], [w / 2, h / 2, -.0105], 14), .021, h, { r: .0019, k: t => [1, 1, 1 + 1.1 * Math.sin(t * 13 + k * 2) ** 2] });
  mark(m, tone(c, DK, .2)); blob(m, [.004, .052, .0002], [.092, 0, 0], [0, .034, 0], 8 + k, .13, 22); // thirty years of hands
  grain(m, [-w / 2 + .012, .01, 0], [w - .024, 0, 0], [0, h - .02, 0], f, 21, 90 + k, cs, .0019, .0004);
  flame(m, [k ? .17 : -.3, .046, 0], [k ? -.13 : .16, 0, 0], [0, .024, 0], f, cs[1], 5); flame(m, [k ? -.29 : .29, .05, 0], [k ? .1 : -.12, 0, 0], [0, .02, 0], f, cs[1], 4);
  // the bead round the edge, worn away in two places
  wood(m, tone(c, LT, .2), .45);
  for (const y of [.0052, h - .0052]) for (const [a, b] of y > .05 ? [[-w / 2 + .005, -.03], [.045, w / 2 - .005]] : [[-w / 2 + .005, w / 2 - .005]]) beam(m, seg([a, y, .0008], [b, y, .0008]), .0036, .0032, { r: .0011 });
  for (const s of [-1, 1]) beam(m, seg([s * (w / 2 - .0052), .007, .0008], [s * (w / 2 - .0052), h - .007, .0008]), .0036, .0032, { r: .0011, up: [1, 0, 0] });
  mark(m, tone(c, DK, .55)); for (const y of [.0082, h - .0082]) strip(m, seg([-w / 2 + .008, y, .0003], [w / 2 - .008, y, .0003], 3), .0009, f);
  // rubbed arc under the swinging handle, key scratches, dents, an inky thumb
  mark(m, LT); for (const s of [-1, 1]) strip(m, catmull([[s * .046, .031, .0007], [s * .036, .0225, .0007], [s * .02, .0195, .0007], [s * .004, .0188, .0007]], 4), t => .0016 * Math.sin(PI * (.05 + .9 * t)), f);
  for (let i = 0; i < 13; i++) { const x = (q() - .5) * .56, y = .018 + q() * .06, L = .008 + q() * .03, a = (q() - .5) * 1.1; mark(m, i % 3 ? LT : DK); strip(m, [[x, y, .0008], [x + L * Math.cos(a), cl(y + L * Math.sin(a), .01, .085), .0008]], t => .0009 * Math.sin(PI * (.1 + .8 * t)), f); }
  pull(m, 0, .056, k);
  if (k) {
    // keyhole plate, the ghost of an older handle with its plugged holes, glue of a lost label
    on(m, [0, .0805, .0002], f, () => { metal(m, BR, .5, .5); m.cyl(.0075, .007, .0013, 20, .0004); m.col('#2e211a').ink(0).ex(0); blob(m, [0, .0016, -.0012], [.0019, 0, 0], [0, 0, .0019], 2, .05, 10); poly(m, [[-.0009, .0016, 0], [.0009, .0016, 0], [.0014, .0016, .0046], [-.0014, .0016, .0046]], [0, 1, 0]); });
    for (const s of [-1, 1]) { mark(m, tone(c, LT, .2)); blob(m, [.185 + s * .03, .049, .0005], [.0135, 0, 0], [0, .0118, 0], 5 + s, .1, 16); peg(m, [.185 + s * .03, .049, .0006], f, .0034, s + 4); }
    mark(m, tone(c, LT, .38)); poly(m, [[-.2335, .0355, .0006], [-.1705, .0362, .0006], [-.1712, .0648, .0006], [-.2328, .0641, .0006]], f); m.col('#dccda4').mat('cel'); poly(m, [[-.2322, .037, .0008], [-.2066, .0374, .0008], [-.2092, .0418, .0008], [-.2041, .0452, .0008], [-.2098, .0498, .0008], [-.2036, .0548, .0008], [-.2071, .0634, .0008], [-.2316, .0628, .0008]], f); m.col('#8a86a0'); for (const [y, e] of [[.0552, -.2125], [.0462, -.2085]]) strip(m, Array.from({ length: 8 }, (_, i) => [mix(-.2285, e, i / 7), y + .0013 * Math.sin(i * 2.4), .001]), .0008, f);
    mark(m, '#3b4766'); for (let i = 0; i < 5; i++) strip(m, [-1, -.5, 0, .5, 1].map(u => [.082 + u * .005, .0745 + i * .0016 - u * u * .0016, .0009]), t => .0007 * Math.sin(PI * (.1 + .8 * t)), f);
  } else {
    // a brass label frame with a card in her handwriting
    m.col('#e9dcbc').mat('cel').ink(.4).ex(0); m.at(-.205, .05, .0011, () => { m.rz(.012); decal(m, [0, 0, 0], [1, 0, 0], [0, 1, 0], .057, .0205, pic('samples', 168, 60, (g, W, H) => { g.fillStyle = '#e9dcbc'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(150,104,52,.22)'; g.fillRect(0, H - 13, W, 13); g.fillRect(0, 0, 10, H); hand(g, 'SAMPLES', 14, 44, 30, { w: 3.4, c: '#33405f', sd: 6, sl: .14 }); })); });
    metal(m, BR, .45, .5); for (const s of [-1, 1]) { beam(m, seg([-.236, .05 + s * .0125, .0014], [-.174, .05 + s * .0125, .0014]), .0024, .0042, { r: .0008 }); beam(m, seg([-.205 + s * .0305, .039, .0014], [-.205 + s * .0305, .061, .0014]), .0024, .0036, { r: .0008, up: [1, 0, 0] }); screw(m, [-.205 + s * .0305, .05, .0025], f, .0019, s * .6, BRD); }
  }
  // the box behind the front: sides, bottom, back, dovetails
  for (const s of [-1, 1]) {
    wood(m, '#c5a478', .8); bx(m, s * (w / 2 - .0063), .004, -.2405, .0115, .083, .439, .0008);
    grain(m, [s * (w / 2 - .0005), .01, -.455], [0, 0, .43], [0, .07, 0], [s, 0, 0], 6, 20 + k + s, ['#a98658', '#d6b98f'], .0012, .0003);
    for (const [y, a] of [[.0185, .0082], [.0455, .0094], [.0725, .0078]]) { wood(m, '#d0b083', .45); poly(m, [[s * (w / 2 + .0003), y - a * .66, -.0222], [s * (w / 2 + .0003), y - a, -.0062], [s * (w / 2 + .0003), y + a * 1.02, -.0058], [s * (w / 2 + .0003), y + a * .7, -.0222]], [s, 0, 0]); mark(m, '#9a7646'); for (let i = 0; i < 3; i++) strip(m, [[s * (w / 2 + .0006), y - a * .45 + i * a * .45, -.021], [s * (w / 2 + .0006), y - a * .5 + i * a * .5, -.008]], .0005, [s, 0, 0]); }
    mark(m, '#e2cda3'); strip(m, seg([s * (w / 2 - .0002), .0062, -.44], [s * (w / 2 - .0002), .0062, -.03], 4), .0035, [s, 0, 0]); // where it rides on the runner
  }
  wood(m, '#c3a57d', .7); bx(m, 0, .0065, -.235, w - .024, .0045, .43); wood(m, '#b8986b', .7); bx(m, 0, .011, -.4535, w - .024, .066, .0115);
  grain(m, [-.3, .0065, -.44], [.6, 0, 0], [0, 0, .4], [0, -1, 0], 14, 70 + k, ['#a5855a', '#d2b78f', '#ad8c60'], .002, .0003);
  if (!k) { // under it, the joiner's pencil
    mark(m, '#4a4543'); scribe(m, 'No 7', [-.255, .0058, -.12], [1, 0, 0], [0, 0, 1], .046, .0024, [0, -1, 0]); for (const P of [[[-.1, -.13], [-.055, -.06]], [[-.055, -.06], [-.012, -.132]], [[-.012, -.132], [-.103, -.128]]]) strip(m, P.map(([x, z]) => [x, .0058, z]), .0018, [0, -1, 0]);
    // material samples filed on edge, a pencil, a sheet caught in the front
    const C = ['#7f9678', '#c9824f', '#dccba6', '#5f7486', '#a8584a', '#c7b26a', '#8d7a94'];
    for (let i = 0; i < 13; i++) { m.col(C[(i * 3) % 7]).mat('cel').ink(.5).ex(.12); m.at(-.29 + i * .0098 + q() * .003, .012, -.044 + q() * .004, () => { m.ry(PI / 2 + (q() - .5) * .2); m.rz((q() - .5) * .08); m.box(.036, .06 + q() * .019, .0021 + q() * .0014, .0004); }); }
    m.col('#d9a53c').mat('cel').ink(.5).ex(.3); m.tube([[.12, .03, -.05], [.262, .078, -.031]], .0036, 6); m.col('#c98a86').ink(.4); m.tube([[.262, .078, -.031], [.271, .081, -.0298]], .0037, 8);
    const S = catmull([[.045, -.05], [.074, -.034], [.0958, -.019], [.0967, -.004], [.0885, .0042], [.071, .0062]].map(([y, z]) => [0, y, z]), 4), L = S.length - 1;
    m.col('#ece1c6').mat('cel').ink(.7).ex(0); m.grid(8, L, (u, v) => { const p = S[Math.round(v * L)]; return [.07 + u * .088 + v * .012, p[1] + .0008 - .012 * v * v * u, p[2] + .0025 * v * Math.sin(u * 3)]; });
    mark(m, '#8f9aa4'); m.mat('cel'); for (let i = 0; i < 4; i++) strip(m, S.slice(-8, -2).map((p, j) => [.088 + i * .016 + j * .0004, p[1] + .0008 - .003 * i * j / 8, p[2] + .0024]), .0007, f);
  }
});

const vise = m => m.at(.735, .74, .165, () => {
  m.ry(-.07); const P = '#46696c', q = rng(23), U = [0, 1, 0];
  metal(m, P, .22, .9).part(); m.lathe([[.045, 0], [.0465, .002], [.0462, .006], [.043, .009], [.0335, .0112], [.0315, .0155]], 30); for (const s of [-1, 1]) m.at(0, 0, s * .049, () => m.cyl(.0165, .0155, .0088, 18, .0012)); m.free();
  for (const s of [-1, 1]) { metal(m, STL, .4, .5); m.at(0, .0088, s * .052, () => m.cyl(.0092, .0092, .0014, 16)); metal(m, s > 0 ? ST : RUST, .3, .6); m.at(0, .0102, s * .052, () => { m.ry(s * .4); hex(m, .0066, .005); m.t(0, .005, 0); m.cyl(.0035, .003, .003, 10); }); metal(m, ST, .3, .6); m.at(0, -.0522, s * .052, () => { m.cyl(.0034, .0034, .014, 10); m.t(0, .0075, 0); m.ry(s); hex(m, .0066, .0055); m.t(0, .0055, 0); m.cyl(.0105, .0105, .0012, 14); }); }
  metal(m, ST, .4, .6); m.at(0, .0155, 0, () => m.cyl(.034, .034, .0042, 28));
  beam(m, seg([-.074, .047, 0], [.07, .047, 0]), .0235, .0255, { r: .0022 });
  metal(m, P, .3, .95).part(); m.extrude([[-.052, .0195], [.027, .0195], [.03, .034], [.024, .047], [.027, .066], [.037, .073], [.037, .0985], [.0145, .0985], [.0075, .083], [-.006, .0745], [-.05, .072], [-.0565, .066], [-.0585, .04]], .043, { r: .0034 }); bx(m, .0262, .0735, 0, .0235, .0255, .0785, .0036); m.free();
  m.part(); m.extrude([[.0635, .031], [.091, .031], [.0995, .042], [.0985, .058], [.0885, .075], [.0635, .076]], .037, { r: .0034 }); bx(m, .0757, .0735, 0, .0235, .0255, .0785, .0036); m.free();
  metal(m, STL, .5, .6); bx(m, -.0325, .0718, 0, .036, .0052, .037, .001);
  for (const x of [.0402, .0617]) { metal(m, x < .05 ? '#a3a7a6' : '#989c9b', .35, .6); bx(m, x, .0795, 0, .0047, .0198, .0765, .0006); m.col('#5d5a56').ink(0).ex(0); for (let i = 0; i < 15; i++) strip(m, [[x - .0021, .0995, -.036 + i * .0051], [x + .0021, .0995, -.0345 + i * .0051]], .0006, U); for (const z of [-.024, .024]) screw(m, [x + (x < .05 ? .0024 : -.0024), .0895, z], [x < .05 ? 1 : -1, 0, 0], .0035, z * 40, STD); }
  on(m, [.0985, .0475, 0], [1, 0, 0], () => { metal(m, ST, .45, .7).part(); m.lathe([[.0145, 0], [.0158, .0025], [.0142, .0075], [.0104, .0092], [.0104, .0155], [.0138, .0175], [.0138, .0325], [.0112, .036], [0, .0368]], 24); m.free(); });
  const a = .62, A = [.1235, .0475 - Math.cos(a) * .05, -Math.sin(a) * .05], B = [.1235, .0475 + Math.cos(a) * .064, Math.sin(a) * .064]; metal(m, STL, .6, .7); m.tube([A, B], .0038, 10); for (const p of [A, B]) m.at(p[0], p[1], p[2], () => m.ball(.0067, 14, 9));
  metal(m, ST, .4, .6); m.tube([[-.02, .028, .021], [-.02, .028, .034], [-.026, .03, .058]], .0032, 8, { smooth: 4 }); m.at(-.026, .03, .058, () => m.ball(.0062, 12, 8));
  // paint knocked off down to iron, rust starting in it
  for (let i = 0; i < 17; i++) { const x = i % 2 ? .0262 : .0757, z = (q() - .5) * .07, e = q() > .5 ? .0085 : -.0075, r = .0012 + q() * .0032; m.col(i % 4 ? '#9a9d99' : RUST).mat('cel').ink(0).ex(.15); blob(m, [x + e * (.5 + q() * .5), .0993, z], [r, 0, 0], [0, 0, r * (.8 + q())], i + 3, .3, 8); }
  for (let i = 0; i < 9; i++) { const y = .035 + q() * .034, x = -.048 + q() * .06; m.col(i % 3 ? '#8f9490' : RUST); blob(m, [x, y, .0219], [.001 + q() * .0025, 0, 0], [0, .001 + q() * .002, 0], i + 40, .3, 8); }
});

export function table() {
  const m = new Mesh(), q = rng(41), U = [0, 1, 0], D = [0, -1, 0];
  // the top: five oak boards with open joints, the outer edges worn down by forearms
  const Zb = [-.4, -.252, -.081, .0755, .2415, .4], Cb = ['#a47848', '#bd9363', '#9e7244', '#b48959', '#c09766'];
  const dent = [[-.655, .0045, .006], [-.41, .003, .004], [-.235, .0055, .009], [.115, .003, .005], [.372, .006, .007], [.505, .0035, .004], [.71, .005, .008]];
  for (let b = 0; b < 5; b++) {
    const c = Cb[b], z0 = Zb[b] + (b ? .0005 + q() * .0006 : 0), z1 = Zb[b + 1] - (b < 4 ? .0005 + q() * .0006 : 0), xa = -.8 + (b === 2 ? 0 : q() * .0024), xb = .8 - (b === 1 ? 0 : q() * .0024), out = b === 0 || b === 4;
    const X = out ? seg([xa], [xb], 28).map(p => p[0]) : [xa, -.4, 0, .4, xb]; if (b === 4) { for (const [x, , w] of dent) X.push(x - w * 1.5, x - w * .7, x, x + w * .7, x + w * 1.5); X.sort((s, t) => s - t); }
    const r0 = x => b ? .0013 : .0035 + .0075 * bell(x, -.02, .32), r1 = x => b < 4 ? .0013 : .0034 + .0055 * bell(x, .05, .4) + dent.reduce((s, [d, h, w]) => s + h * bell(x, d, w), 0);
    wood(m, c); loft(m, X.map(x => { const a = r0(x), e = r1(x), T = .74, y = r => (s => T - r + r * s); return [[z0 + .001, .702], [z1 - .001, .702], [z1, .7035], [z1, T - e], [z1 - e + e * .866, y(e)(.5)], [z1 - e + e * .5, y(e)(.866)], [z1 - e, T], [z0 + a, T], [z0 + a - a * .5, y(a)(.866)], [z0 + a - a * .866, y(a)(.5)], [z0, T - a], [z0, .7035]].map(([z, h]) => [x, h, z]); }));
    if (out) { const zc = b ? .322 : -.328; mark(m, tone(c, LT, .3)); blob(m, [b ? .06 : -.02, .7402, zc], [.46, 0, 0], [0, 0, .05], 6 + b, .2, 30); }
    const cs = [tone(c, DK, .5), tone(c, DK, .32), tone(c, DK, .18), tone(c, LT, .5)];
    grain(m, [xa + .012, .74, z0 + .008], [xb - xa - .024, 0, 0], [0, 0, z1 - z0 - .018], U, 15, 50 + b, cs, .0021, .0004); if (out) grain(m, [-.785, .7045, b ? .4 : -.4], [1.57, 0, 0], [0, .0235, 0], [0, 0, b ? 1 : -1], 17, 61 + b, cs, .0017, .0003);
    const fx = [-.62, .1, -.3, .52, -.05][b], fz = (z0 + z1) / 2; flame(m, [fx, .74, fz], [b % 2 ? -.3 : .34, 0, 0], [0, 0, .045], U, cs[1], 6, .0017); flame(m, [[.24, -.46, .42, -.24, .36][b], .74, fz + .008], [.2, 0, 0], [0, 0, .035], U, cs[1], 4, .0015);
    if (b === 1 || b === 3 || b === 4) { const kx = [0, .47, 0, -.52, .6][b]; for (const [r, k] of [[.013, .3], [.0092, .6], [.0052, .95]]) { mark(m, tone(c, '#4a2f1c', k)); blob(m, [kx, .7404 + k * .0002, fz], [r * 1.5, 0, 0], [0, 0, r], 5 + b, .1, 14); } mark(m, cs[0]); for (const s of [-1, 1]) for (const r of [.018, .024]) strip(m, [-1, -.6, -.2, .2, .6, 1].map(u => [kx + u * .055, .7405, fz + s * (r * (1 - u * u * .55))]), t => .0015 * Math.sin(PI * (.08 + .84 * t)), U); }
    // end grain, both ends
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = s > 0 ? xb + .0004 : xa - .0004, z = mix(z0 + .012, z1 - .03, i / 6); mark(m, i % 2 ? '#7c5532' : '#94693f'); strip(m, [0, .25, .5, .75, 1].map(t => [x, .7055 + t * .031, z + .016 * t * t * (b % 2 ? 1 : -1) + .012]), t => .0014 * Math.sin(PI * (.1 + .8 * t)), [s, 0, 0]); }
    // raw underside with the marks of the saw
    mark(m, tone(RAW, RAWD, q() * .4)); m.quad([xa + .003, .7016, z0 + .002], [xb - .003, .7016, z0 + .002], [xb - .003, .7016, z1 - .002], [xa + .003, .7016, z1 - .002]);
    for (let i = 0; i < 22; i++) { const x = -.68 + i * .064 + q() * .02; mark(m, i % 3 ? RAWD : '#c9ac83'); strip(m, [0, .5, 1].map(t => [x + .012 * t * (1 - t) * 4, .7012, mix(z0 + .004, z1 - .004, t)]), .0011, D); }
  }
  // the pale front edge, rubbed to bare wood
  mark(m, '#d6b17c'); for (const [a, b] of [[-.58, -.27], [-.21, .33], [.42, .66]]) strip(m, seg([a], [b], 16).map(([x]) => { const e = .0034 + .0055 * bell(x, .05, .4); return [x, .74 - e * .29 + .0006, .4 - e * .29 + .0006]; }), t => (.003 + .0035 * Math.abs(Math.sin(t * 17 + a * 9))) * Math.sin(PI * (.03 + .94 * t)) ** .4, [0, .707, .707]);
  // knife cuts, each a dark line with a raised lit lip
  for (let i = 0; i < 48; i++) { const x = (i < 32 ? -.14 : .3) + (q() - .5) * .52, z = (i < 32 ? .2 : -.1) + (q() - .5) * .3, a = (q() - .5) * .9 + (i % 5 ? 0 : 1.3), L = .02 + q() * .1, dx = Math.cos(a) * L / 2, dz = Math.sin(a) * L / 2; if (Math.abs(z) + Math.abs(dz) > .385) continue; const P = o => [[x - dx, .7409, z - dz + o], [x + dx * .1, .7409, z + o + (q() - .5) * .0008], [x + dx, .7409, z + dz + o]]; mark(m, '#4d3220'); strip(m, P(0), t => (i % 4 ? .0011 : .0019) * Math.sin(PI * (.08 + .84 * t)), U); mark(m, LT); strip(m, P(.0011), t => .0008 * Math.sin(PI * (.1 + .8 * t)), U); }
  // soldering iron burns along the front edge
  for (const [x, L, k] of [[-.52, .021, 1], [-.4985, .0145, 2], [-.312, .024, 3], [.2425, .018, 4], [.268, .0235, 5], [.2835, .011, 6]]) { mark(m, '#7a4f30'); blob(m, [x, .7406, .386 - L], [.0056, 0, 0], [.002, 0, L * 1.12], k, .13, 14); mark(m, '#38241a'); blob(m, [x, .7408, .388 - L], [.0031, 0, 0], [.0014, 0, L * .85], k + 3, .16, 12); mark(m, '#97683f'); blob(m, [x + .002, .729, .4005], [.0036 + L * .05, 0, 0], [0, .0036 + L * .12, 0], k, .26, 13); if (k % 3 !== 1) { mark(m, '#633f26'); blob(m, [x + .0025, .7304, .4007], [.0012 + L * .04, 0, 0], [0, .0016 + L * .06, 0], k + 2, .3, 10); } }
  // ink: a blot, its drops, a run along the joint and what came through below
  mark(m, '#5b6078'); blob(m, [.345, .7405, .112], [.0265, 0, 0], [0, 0, .021], 12, .17, 24); mark(m, '#2f3c5e'); blob(m, [.343, .7407, .111], [.0215, 0, 0], [0, 0, .0165], 12, .2, 24);
  for (let i = 0; i < 10; i++) { const a = q() * 6.28, d = .03 + q() * .05, r = .0009 + q() * .0026; blob(m, [.345 + Math.cos(a) * d, .7407, .112 + Math.sin(a) * d * .8], [r * 1.3, 0, 0], [0, 0, r], i, .15, 9); }
  strip(m, seg([.3, .7406, .0762], [.402, .7406, .0762], 6), t => .0034 * Math.sin(PI * (.05 + .9 * t)), U); for (const [x, r] of [[.33, .0042], [.352, .0028], [.374, .0019]]) blob(m, [x, .7009, .0757], [r * 1.6, 0, 0], [0, 0, r], 4, .2, 10);
  // coffee rings: old, pale, broken
  for (const [x, z, R, sd, c] of [[.165, .19, .0385, 3, '#85592f'], [.212, .222, .0385, 5, '#926338'], [-.31, .035, .041, 8, '#7f5430'], [-.05, -.235, .0385, 11, '#795030']]) { const g = rng(sd); let a = g() * 6; for (let k = 0; k < 3; k++) { const L = 1 + g() * 1.1, P = []; for (let i = 0; i <= 14; i++) { const t = a + L * i / 14; P.push([x + Math.cos(t) * R * (1 + .01 * Math.sin(t * 3 + sd)), .7406, z + Math.sin(t) * R]); } mark(m, c); strip(m, P, t => (.0026 + .0013 * Math.sin(t * 9 + k)) * Math.sin(PI * (.03 + .94 * t)) ** .5, U); a += L + .3 + g() * .6; } }
  // hammer dents, drill touches, specks of every paint ever mixed here
  for (let i = 0; i < 16; i++) { const x = (q() - .5) * 1.3, z = (q() - .5) * .7, r = .0016 + q() * .0028; mark(m, '#7a5331'); blob(m, [x, .7406, z], [r, 0, 0], [0, 0, r * .9], i, .1, 9); mark(m, LT); strip(m, [.3, .9, 1.5, 2.1].map(a => [x + Math.cos(a) * r, .7408, z + Math.sin(a) * r]), .0007, U); }
  for (let i = 0; i < 26; i++) { const r = .0008 + q() * .0021; m.col(['#cfd6c4', '#a9553f', '#d9c48e', '#6d8a86'][i % 4]).mat('cel').ink(0).ex(.15); blob(m, [(q() - .5) * 1.5, .7408, (q() - .5) * .74], [r, 0, 0], [0, 0, r * (.8 + q() * .5)], i, .15, 8); }

  leg(m, LEG[0], LEG[1], .004, 7); leg(m, .72, .32, 0, 8); leg(m, -.72, -.32, 0, 9); leg(m, .72, -.32, 0, 10);

  // low stretchers, sawn straight from end to end; where shoes have rested only the varnish is gone, never the wood
  for (const s of [-1, 1]) {
    const c = s < 0 ? '#ad8050' : '#b28555', R = rings(seg([s * .72, .121, -.287], [s * .72, .121, .287], 4), .031, .05, { r: .0032 }); wood(m, c); loft(m, R);
    for (const e of [2, 6]) veins(m, face(R, e), 6, 31 + s * 3 + e, fig(c, .8), { w: .0015, T: 28, broad: 2, kn: e === 2 ? [[.64, .5, .045, .15]] : [] }); veins(m, face(R, 4), 4, 36 + s, fig(c, .7), { w: .0013, T: 28 });
    m.col('#b8a78f'); for (const [a, b] of [[.05, .27], [.73, .97]]) stroke(m, face(R, 4), seg([a, .5], [b, .52], 8), t => (.017 + .005 * Math.sin(t * 9 + a * 30)) * Math.sin(PI * (.06 + .88 * t)) ** .4, .0006);
    wood(m, '#a3764a', .8); bx(m, s * .744, .1065, .0005, .0175, .0295, .0245, .0018); mark(m, '#5a3b24'); strip(m, [[s * .7532, .1085, .001], [s * .7532, .1345, -.0006]], .0021, [s, 0, 0]); peg(m, [s * .7358, .1215, .031], [s, 0, 0], .0034, 3);
  }
  const sc = '#ab7e4e', SR = rings(seg([-.7055, .121, 0], [.7055, .121, 0], 6), .034, .054, { r: .0034 }); wood(m, sc); loft(m, SR);
  for (const e of [2, 6]) veins(m, face(SR, e), 7, 37 + e, fig(sc, .85), { w: .0016, T: 40, broad: 3, wave: .02, kn: [[.3, .42, .02, .15], [.79, .62, .017, .13]] }); veins(m, face(SR, 4), 4, 53, fig(sc, .7), { w: .0014, T: 40 });
  m.col('#d6b07c'); for (const [a, b, w] of [[.25, .55, .02], [.57, .7, .014]]) stroke(m, face(SR, 4), seg([a, .5], [b, .5], 14), t => w * Math.sin(PI * (.04 + .92 * t)) ** .45, .0006); m.col('#dcb886'); stroke(m, face(SR, 3), seg([.18, .5], [.74, .5], 32), t => .0042 * Math.sin(PI * (.03 + .94 * t)) ** .4, .0005);
  for (let i = 0; i < 12; i++) { const x = -.25 + q() * .5; mark(m, i % 2 ? '#4b3524' : '#e2c597'); strip(m, [[x, .1212, .0177], [x + .012 + q() * .03, .126 + q() * .012, .0177]], t => .0014 * Math.sin(PI * (.1 + .8 * t)), [0, 0, 1]); }

  // the frame under the top, drawer rails, runners
  wood(m, '#a87b4b'); bx(m, 0, .6822, .336, 1.368, .0196, .027, .0014); wood(m, '#b08352'); beam(m, seg([-.6845, .573, .336], [.6845, .573, .336], 16), .027, .0208, { r: .0016, k: t => [1, 1, 1 + 1.4 * Math.sin(t * 19) ** 2] });
  grain(m, [-.67, .5655, .3495], [1.34, 0, 0], [0, .015, 0], [0, 0, 1], 5, 81, ['#8a6036', '#c49b68'], .0012, .0003); wood(m, '#a87c4c'); bx(m, 0, .5832, .3368, .0305, .0992, .0252, .0014);
  for (const s of [-1, 1]) { wood(m, s < 0 ? '#b18453' : '#a97d4d'); bx(m, s * .731, .561, 0, .021, .1408, .566, .0014); grain(m, [s * .7415, .57, -.275], [0, 0, .55], [0, .122, 0], [s, 0, 0], 10, 44 + s, ['#8a6036', '#9b7043', '#c79e6b'], .0017, .0003); flame(m, [s * .7415, .632, -.18], [0, 0, .24], [0, .035, 0], [s, 0, 0], '#8f653a', 5, .0015); mark(m, RAW); m.quad([s * .7202, .563, -.28], [s * .7202, .563, .28], [s * .7202, .7, .28], [s * .7202, .7, -.28]); wood(m, '#b59468', .7); bx(m, s * .703, .5715, .02, .034, .0135, .56, .001); for (const z of [-.2, .02, .24]) screw(m, [s * .703, .5713, z], D, .0042, z * 9, RUST); }
  wood(m, '#ad8150'); bx(m, 0, .561, -.331, 1.366, .1408, .021, .0014); grain(m, [-.66, .572, -.3415], [1.32, 0, 0], [0, .118, 0], [0, 0, -1], 13, 47, ['#8a6036', '#9b7043', '#c79e6b'], .0018, .0003); flame(m, [-.35, .632, -.3415], [.3, 0, 0], [0, .04, 0], [0, 0, -1], '#8f653a', 6, .0016); flame(m, [.5, .628, -.3415], [-.24, 0, 0], [0, .035, 0], [0, 0, -1], '#8f653a', 5, .0016); mark(m, RAW); m.quad([-.68, .563, -.3202], [.68, .563, -.3202], [.68, .7, -.3202], [-.68, .7, -.3202]);
  wood(m, '#b59468', .7); bx(m, 0, .5715, .01, .06, .0135, .62, .001); for (const x of [-.36, .36]) { wood(m, '#a98456', .8); bx(m, x, .6845, -.215, .052, .0168, .2, .002); for (const z of [-.285, -.215, -.15]) screw(m, [x + (z + .2) * .06, .6843, z], D, .0048, z * 30 + x, z < -.2 ? RUST : ST); }

  drawer(m, -.3494, .055, 0); drawer(m, .3494, 0, 1);

  // an iron corner somebody once hoped would stop the wobble
  metal(m, '#6d6a66', .2, .8).part(); beam(m, [[-.7225, .1475, .222], [-.7225, .1475, .2838]], .0185, .0026, { r: .0006 }); beam(m, [[-.7225, .1465, .2837], [-.7225, .1995, .2837]], .0185, .0026, { r: .0006, up: [0, 0, 1] }); m.free();
  for (const z of [.234, .262]) screw(m, [-.7225, .1488, z], U, .0041, z * 50, z > .25 ? ST : RUST); screw(m, [-.7225, .162, .2824], [0, 0, -1], .0041, .4, RUST); screw(m, [-.7225, .184, .2824], [0, 0, -1], .0041, 1.9, ST);
  m.col(RUST).mat('cel').ink(0).ex(0); for (let i = 0; i < 6; i++) blob(m, [-.7225 + (q() - .5) * .014, .14895, .225 + q() * .05], [.0025, 0, 0], [0, 0, .0016], i, .35, 8);
  // old chewing gum, pressed with a thumb
  for (const [x, y, z, r, c] of [[-.618, .5626, .338, .0088, '#c79a94'], [-.594, .5626, .331, .0064, '#a9b09a'], [-.27, .5713, .02, 0, '#c79a94'], [-.13, .7016, -.22, .0095, '#b9a79a'], [.19, .7016, -.255, .0078, '#c79a94']]) if (r) m.at(x, y, z, () => { m.col(c).mat('cel').ink(.7).ex(.25); m.push(); m.s(1.2, .42, 1); m.ell(r, r, r, 16, 8); m.pop(); m.col(tone(c, '#5a3f3a', .4)).ink(0).ex(0); for (let i = 0; i < 4; i++) strip(m, [-1, -.4, .3, 1].map(u => [(-.4 + i * .27) * r + .0008 * u * u, -r * .43, u * r * .5]), .0006, D); });
  // cobweb between leg and stretcher, dust on the runner ends
  m.col('#cfc8ba').mat('cel').ink(0).ex(0); for (const [a, b] of [[[-.704, .19, .29], [-.704, .1465, .2]], [[-.7, .176, .288], [-.705, .1465, .225]], [[-.702, .165, .2875], [-.7045, .1465, .25]], [[-.7035, .172, .253], [-.7045, .158, .272]], [[-.7035, .161, .23], [-.7045, .152, .262]]]) strip(m, [a, ad(seg(a, b, 2)[1], D, .003, D, 0), b], .00045, [1, 0, 0]);
  // the workshop's inventory plate on the right head block
  m.at(.72, .632, .3572, () => {
    m.rz(-.025); metal(m, BR, .4, .7); m.at(0, -.0125, .0005, () => m.box(.049, .025, .0012, .0004)); m.col('#c39844').ink(0).ex(.25);
    decal(m, [0, 0, .0014], [1, 0, 0], U, .0475, .0235, pic('plate', 216, 107, (g, W, H) => { const r = rng(9); g.fillStyle = '#c39a47'; g.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { g.strokeStyle = i % 2 ? 'rgba(240,214,140,.35)' : 'rgba(110,78,28,.28)'; g.lineWidth = 1 + r() * 2; g.beginPath(); const x = r() * W, y = r() * H; g.moveTo(x, y); g.lineTo(x + 20 + r() * 50, y + (r() - .5) * 14); g.stroke(); } g.strokeStyle = '#6a4a1c'; g.lineWidth = 2.5; g.strokeRect(9, 9, W - 18, H - 18); hand(g, 'INV.', 24, 50, 25, { w: 4, c: '#4f3614', n: 1, sl: 0 }); hand(g, 'No', 116, 50, 25, { w: 4, c: '#4f3614', n: 1, sl: 0 }); hand(g, '0417', 52, 92, 34, { w: 5.5, c: '#4a3112', n: 1, sl: 0, sd: 8 }); }));
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { metal(m, BRL, .6, .4); m.at(x * .0222, y * .0102, .0014, () => m.ell(.0014, .0014, .001, 9, 6)); }
  });
  vise(m);
  return m;
}

// the note she taped to the short leg after measuring it
export function legnote() {
  const m = new Mesh(), q = rng(15), w = .054, h = .062, ex = Array.from({ length: 17 }, () => q() - .5), ey = Array.from({ length: 15 }, () => q() - .5);
  const uv = pic('note', 300, 344, (g, W, H) => {
    const r = rng(12); g.fillStyle = '#efe6cd'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(112,146,166,${.26 + r() * .14})`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(i * 25 + 5, 0); g.lineTo(i * 25 + 4 + r() * 2, H); g.stroke(); g.beginPath(); g.moveTo(0, i * 25 + 9); g.lineTo(W, i * 25 + 8 + r() * 2); g.stroke(); }
    for (const [x, y, R, a] of [[262, 30, 130, .2], [20, 330, 110, .24], [150, 180, 60, .07]]) { const s = g.createRadialGradient(x, y, 4, x, y, R); s.addColorStop(0, `rgba(176,126,64,${a})`); s.addColorStop(1, 'rgba(176,126,64,0)'); g.fillStyle = s; g.fillRect(0, 0, W, H); }
    g.fillStyle = 'rgba(70,66,70,.1)'; g.beginPath(); g.ellipse(214, 268, 34, 22, .5, 0, 7); g.fill();
    hand(g, '4 mm', 30, 136, 92, { w: 8.5, sd: 4, n: 3 });
    const line = (P, k = 6) => { for (let i = 0; i < 2; i++) { g.strokeStyle = '#3d3c42'; g.globalAlpha = i ? .5 : .88; g.lineWidth = k * (.85 + r() * .3); g.beginPath(); P.forEach(([x, y], j) => g[j ? 'lineTo' : 'moveTo'](x + (r() - .5) * 3, y + (r() - .5) * 3)); g.stroke(); } g.globalAlpha = 1; };
    line([[34, 199], [96, 196], [172, 198]]); line([[31, 227], [100, 229], [175, 226]]); for (let i = 0; i < 6; i++) line([[44 + i * 23, 230], [34 + i * 23, 246]], 3); // the foot, the floor
    line([[103, 164], [104, 190]], 4.5); line([[95, 181], [104, 191], [112, 180]], 4.5); line([[104, 262], [103, 235]], 4.5); line([[96, 245], [103, 234], [112, 246]], 4.5);
    line([[232, 172], [235, 236], [233, 308]], 9); line([[208, 280], [233, 311], [260, 277]], 9);
  });
  m.at(LEG[0] - .0015, .099, LEG[1] + .0354, () => {
    m.rz(-.05); m.col('#efe6cd').mat('cel').ink(.75).ex(0);
    const P = (u, v) => { const j = Math.round(u * 16), k = Math.round(v * 14); return [(u - .5) * w + (u > .99 ? ex[k % 17] * .0022 : 0), v * h + (v < .01 ? ey[j % 15] * .0034 + .001 : 0), .0005 + .0085 * (1 - v) ** 3 * (.25 + .9 * u * u) + .0006 * Math.sin(v * 8) * u]; };
    m.grid(16, 14, P, { uv });
    m.col('#fbf5e4').ink(0); strip(m, Array.from({ length: 17 }, (_, i) => { const p = P(i / 16, 0); return [p[0], p[1] + .0004, p[2] + .0003]; }), t => .0009 + .0005 * Math.sin(t * 31), [0, 0, 1]);
    // two strips of yellowed tape, bitten off, lifting at one end
    for (const [x, y, a, L, c, sd] of [[-.0185, .0585, .52, .03, '#d6bb80', 3], [.0195, .0592, -.4, .026, '#ddc58e', 7]]) m.at(x, y, .0011, () => { const r = rng(sd), e = Array.from({ length: 14 }, () => (r() - .5) * .0026); m.rz(a); m.col(c).mat('cel').ink(.55).ex(.18); m.grid(10, 6, (u, v) => [(u - .5) * L + (u < .01 ? e[Math.round(v * 6)] : u > .99 ? e[7 + Math.round(v * 6)] : 0), (v - .5) * .0125, .0002 + .0024 * cl(u - .8) * 5 * (sd === 7 ? 1 : .1) + .0003 * Math.sin(u * 9 + v * 3)]); m.col(tone(c, '#f4e7c2', .5)).ink(0); for (let i = 0; i < 3; i++) strip(m, [[-.3 * L + i * .004, -.0035 + i * .003, .0009], [.05 * L + i * .004, -.003 + i * .003, .0009]], .0008, [0, 0, 1]); });
  });
  return m;
}
// the pose is fixed here: base at the origin, head half a metre up and 30 cm toward +X
const TILT = .244, RIM = [.318, .47, 0], SHX = [Math.cos(TILT), Math.sin(TILT), 0], SHU = [-Math.sin(TILT), Math.cos(TILT), 0];
export const BULB = [.3093, .5049, 0];
const BELL = [[.0692, .0004], [.0708, .0012], [.0712, .0026], [.0702, .0039], [.0686, .0046], [.0667, .0135], [.0632, .0265], [.0582, .041], [.0516, .0545], [.0436, .0665], [.0358, .0755], [.0294, .0812], [.0262, .0842], [.0252, .088], [.025, .1085], [.0258, .1095], [.0258, .1125], [.0242, .1138]];
const bellAt = (a, y) => { let i = 5; while (i < BELL.length - 1 && BELL[i][1] < y) i++; const p = BELL[i - 1], n = BELL[i], r = mix(p[0], n[0], cl((y - p[1]) / (n[1] - p[1]))), l = Math.hypot(n[0] - p[0], n[1] - p[1]), sr = (n[0] - p[0]) / l, sy = (n[1] - p[1]) / l, c = Math.cos(a), s = Math.sin(a), N = [c * sy, -sr, s * sy]; return { p: ad([c * r, y, s * r], N, .0005, N, 0), n: N, t: [-s, 0, c], s: [c * sr, sy, s * sr] }; };

// a tension spring, wound close and even from hook to hook
const spring = (m, a, b, R, w) => {
  const L = Math.hypot(...V.sub(b, a)), d = nz(V.sub(b, a)), s = nz(V.cross(d, [0, 0, 1])), u = V.cross(s, d), h = .0125, K = 12, n = Math.round((L - 2 * h) / (w * 2.15)), P = [ad(a, s, R * .5, d, -.0035), ad(a, s, -R * .55, d, -.002), ad(a, s, -R * .5, d, .004)];
  for (let i = 0; i <= n * K; i++) { const t = i / K * 2 * PI; P.push(ad(ad(a, d, h + (L - 2 * h) * i / (n * K), d, 0), s, Math.cos(t) * R, u, Math.sin(t) * R)); }
  P.push(ad(b, s, -R * .5, d, -.004), ad(b, s, -R * .55, d, .002), ad(b, s, R * .5, d, .0035)); m.tube(P, w, 5);
};
// two cloth-covered wires twisted round each other
const cord = (m, pts, R, r, pitch, c1, c2) => {
  const C = catmull(pts, 14), D = [0]; for (let i = 1; i < C.length; i++) D.push(D[i - 1] + Math.hypot(...V.sub(C[i], C[i - 1])));
  const n = Math.round(D[D.length - 1] / pitch * 7), Q = []; let j = 0; for (let i = 0; i <= n; i++) { const x = D[D.length - 1] * i / n; while (j < C.length - 2 && D[j + 1] < x) j++; Q.push(seg(C[j], C[j + 1])[0].map((v, k) => mix(v, C[j + 1][k], cl((x - D[j]) / (D[j + 1] - D[j] || 1))))); }
  let s = [0, 0, 1]; const F = Q.map((p, i) => { const T = nz(V.sub(Q[Math.min(n, i + 1)], Q[Math.max(0, i - 1)])); s = nz(ad(s, T, -V.dot(s, T), T, 0)); return [s, V.cross(T, s)]; });
  [c1, c2].forEach((c, k) => { m.col(c).mat('cel').ink(.5).ex(.05); m.tube(Q.map((p, i) => { const a = i / 7 * 2 * PI + k * PI; return ad(p, F[i][0], Math.cos(a) * R, F[i][1], Math.sin(a) * R); }), r, 5); });
};

export function lamp() {
  const m = new Mesh(), q = rng(5), Z = [0, 0, 1], U = [0, 1, 0], GR = '#43725a', GD = '#2d4f40', GL = '#86b096', IR = '#4b443e';
  const A = [0, .128, 0], E = [-.132, .445, 0], S = ad(RIM, SHX, -.036, SHU, .1025), d = nz(V.sub(S, E)), T = ad(E, d, -.034, d, 0), A2 = ad(A, d, -.034, d, 0), up = p => z => [p[0], p[1], z];
  const chip = (c, u, w, k, rust) => { m.mat('cel').ink(0).ex(0).col(GL); blob(m, c, V.mul(u, 1.32), V.mul(w, 1.32), k, .2, 11); const n = nz(V.cross(w, u)); m.col(rust ? RUST : IR); blob(m, ad(c, n, .0002, n, 0), u, w, k, .24, 11); m.col('#8b8780'); blob(m, ad(c, n, .0004, u, -.2), V.mul(u, .3), V.mul(w, .3), k + 1, .3, 7); };
  // cast base in three steps on worn felt
  m.col('#3d332d').mat('cel').ink(.5).ex(0); m.box(.143, .002, .143);
  const sq = (h, r) => { const P = []; for (let c = 0; c < 4; c++) for (let i = 0; i < 6; i++) { const a = (c + i / 5) * PI / 2; P.push([(h - r) * [1, -1, -1, 1][c] + Math.cos(a) * r, (h - r) * [1, 1, -1, -1][c] + Math.sin(a) * r]); } return P; };
  const tier = (h, r, a, b) => loft(m, [[h - .0012, a], [h, a + .0018], [h, b - .0044], [h - .0007, b - .0023], [h - .0022, b - .0007], [h - .0046, b]].map(([s, y]) => sq(s, r).map(([x, z]) => [x, y, z])));
  metal(m, GR, .42, 1); tier(.075, .0115, .0015, .0208); m.col(tone(GR, GL, .1)); tier(.0594, .0092, .0206, .035); m.col(GR); tier(.0438, .0074, .0348, .0478);
  mark(m, '#a9a18c'); m.mat('cel'); for (const [h, y] of [[.0594, .0212], [.0438, .0354]]) for (const [a, x, b] of [[-1, -.7, .5], [1, -.3, .85]]) { strip(m, seg([x * h, y, a * (h + .0024)], [b * h, y, a * (h + .0024)], 5), t => .0036 + .0014 * Math.sin(t * 9 + h * 90), U); strip(m, seg([a * (h + .0024), y, -b * h], [a * (h + .0024), y, -x * h], 5), t => .0032 + .0014 * Math.sin(t * 7), U); }
  chip([.0655, .0212, .066], [.0052, 0, -.0022], [.0016, 0, .003], 3); chip([-.0705, .0212, .031], [0, 0, .0062], [-.0021, 0, 0], 4, 1); chip([.028, .0098, .0755], [.0042, 0, 0], [0, .0028, 0], 6); chip([-.047, .006, .0755], [.0068, 0, 0], [0, .0021, 0], 7, 1); chip([.0405, .0482, .02], [.0014, 0, 0], [0, 0, .0044], 8); chip([.0755, .0125, -.024], [0, 0, .0052], [0, .003, 0], 9); chip([-.036, .0282, .0599], [.0029, 0, 0], [0, .0021, 0], 10);
  mark(m, '#7fa58d'); m.mat('cel'); for (let i = 0; i < 9; i++) { const x = (q() - .5) * .11, y = .006 + q() * .008; strip(m, [[x, y, .0755], [x + .006 + q() * .016, y + (q() - .5) * .004, .0755]], .0006, Z); }
  for (const [x, z, k] of [[.0325, .0325, 1], [-.0325, .0325, 2], [-.0325, -.0325, 3], [.0325, -.0325, 4]]) screw(m, [x, .0477, z], U, .0036, k * 1.1, k === 2 ? ST : BR);
  // swivel post and the two cheek plates that carry the arms and springs
  metal(m, BR, .5, .8).part(); m.lathe([[.0225, .0476], [.0225, .0508], [.0195, .0528], [.0135, .0545], [.0128, .0665], [.0142, .0682], [.0142, .0712], [.0196, .0728], [.0196, .0788]], 28); m.free(); metal(m, STD, .3, .5); m.at(0, .0745, .0195, () => { m.rx(PI / 2); m.cyl(.0036, .0034, .0125, 10); m.t(0, .0125, 0); m.cyl(.0074, .0074, .004, 14, .0008); });
  const ck = [[-.0465, .0905], [-.0455, .1045], [-.0385, .123], [-.0275, .1275], [-.009, .1375], [.0065, .1385], [.0215, .1315], [.0365, .1165], [.0385, .1005], [.0325, .0915], [.0145, .084], [.012, .0788], [-.012, .0788], [-.0145, .084]];
  for (const s of [-1, 1]) { metal(m, s > 0 ? BR : '#bb8d37', .5, .9); m.at(0, 0, s * .0262, () => m.extrude(ck, .0026, { r: .0006 })); m.col(BRD).mat('cel').ink(0).ex(0); strip(m, [...ck, ck[0]].map(([x, y]) => [-.004 + (x + .004) * .87, .1095 + (y - .1095) * .84, s * .0278]), .0008, [0, 0, s]); m.col('#a7812f'); for (let i = 0; i < 5; i++) strip(m, [[-.034 + i * .013 + q() * .006, .096 + q() * .012, s * .0278], [-.026 + i * .013 + q() * .008, .1 + q() * .014, s * .0278]], .0007, [0, 0, s]); }
  // pins, washers and nuts, each turned to its own angle
  const pin = (p, half, r, k, c = ST) => { metal(m, STL, .5, .5); m.tube([[p[0], p[1], -half], [p[0], p[1], half]], r, 10); for (const s of [-1, 1]) on(m, [p[0], p[1], s * (half - .0055)], [0, 0, s], () => { metal(m, BRL, .5, .4); m.cyl(r * 2.3, r * 2.3, .001, 16); metal(m, c, .4, .6); m.t(0, .001, 0); m.ry(k * 1.7 + s); hex(m, r * 1.85, .0036); }); };
  pin(A, .035, .0031, 1); pin(A2, .034, .0026, 2, BR); const B1 = [.0285, .1045, 0], B2 = [-.0365, .0985, 0]; pin(B1, .033, .0024, 3); pin(B2, .033, .0024, 4, BR);
  // lower arms: a pair of square bars, three rods between them, the third bar behind
  const arm = (a, b, z, w, k, o = {}) => { metal(m, k, .4, .95); beam(m, seg([a[0], a[1], z], [b[0], b[1], z], 6), w, w, { r: .0011, up: Z, ...o }); };
  const ld = nz(V.sub(E, A)), ln = [ld[1], -ld[0], 0], lo = ad(A, ld, -.008, ld, 0), hi = ad(E, ld, .009, ld, 0), at = t => ad(A, V.sub(E, A), t, ld, 0);
  for (const s of [-1, 1]) { arm(lo, hi, s * .0165, .0078, s > 0 ? '#a7a8a0' : '#9b9c95'); mark(m, '#6f6d66'); m.mat('cel'); for (let i = 0; i < 8; i++) { const c = at(.12 + q() * .8); strip(m, [[c[0] + .001, c[1], s * .0208], [c[0] - .003 - q() * .004, c[1] + .009 + q() * .012, s * .0208]], .0006, [0, 0, s]); } m.col(RUST); for (const t of [.06, .52, .93]) { const c = at(t); blob(m, [c[0], c[1], s * .0207], [.0021, 0, 0], [0, .0034, 0], t * 50 + s, .35, 9); } }
  arm(ad(A2, ld, -.007, ld, 0), ad(T, ld, .007, ld, 0), 0, .0068, '#969790');
  for (const t of [.27, .56, .84]) pin(at(t), .0262, .002, t * 9, t > .5 ? BR : ST);
  // three springs in a V; the front one has been stretched once and never went back
  const SP = at(.44), SQ = ad(A2, ld, .15, ln, 0); pin(ad(SP, ln, .0105, ld, 0), .0235, .0021, 5); m.at(0, 0, 0, () => { metal(m, BR, .4, .6); for (const s of [-1, 1]) beam(m, [[SP[0], SP[1], s * .0113], ad([SP[0], SP[1], s * .0113], ln, .0155, ld, 0)], .0024, .011, { r: .0006, up: ld }); });
  for (const s of [-1, 1]) { metal(m, s > 0 ? '#a9adad' : ST, .55, .42); spring(m, [B1[0], B1[1], s * .0095], ad([SP[0], SP[1], s * .0062], ln, .0105, ld, 0), .0056, .0013); }
  metal(m, '#989c9c', .55, .42); spring(m, [B2[0], B2[1], .001], ad([SQ[0], SQ[1], .001], ln, -.0092, ld, 0), .0056, .0013); pin(ad(SQ, ln, -.0092, ld, 0), .0085, .0019, 6, BR); metal(m, BR, .4, .6); for (const s of [-1, 1]) beam(m, [[SQ[0], SQ[1], s * .0045], ad([SQ[0], SQ[1], s * .0045], ln, -.0125, ld, 0)], .0016, .009, { r: .0005, up: ld });
  // the elbow: friction discs, a wing nut, the tail of the upper arm
  for (const s of [-1, 1]) on(m, [E[0], E[1], s * .0205], [0, 0, s], () => { metal(m, BR, .6, .8).part(); m.lathe([[.0152, 0], [.0156, .0008], [.0156, .0024], [.0142, .0033], [.0102, .0036], [.0095, .0047], [.0068, .005], [.0068, .0062], [0, .0063]], 28); m.free(); m.col(BRD).ink(0).ex(0); for (let i = 0; i < 12; i++) { const a = i / 6 * PI; strip(m, [[Math.cos(a) * .0112, .00375, Math.sin(a) * .0112], [Math.cos(a) * .0136, .00365, Math.sin(a) * .0136]], .0007, U); } metal(m, STL, .5, .6); m.t(0, .006, 0); m.cyl(.0044, .0038, .0062, 12); if (s > 0) for (const w of [-1, 1]) { m.push(); m.ry(.5); m.tube([[w * .003, .003, 0], [w * .0085, .0075, 0], [w * .0125, .0095, 0]], t => .0019 + .0017 * bell(t, .8, .3), 8, { flat: [1, .5] }); m.pop(); } });
  metal(m, STL, .4, .5); m.tube([[E[0], E[1], -.021], [E[0], E[1], .021]], .0036, 10); for (const s of [-1, 1]) { metal(m, BR, .5, .7); beam(m, [ad([E[0], E[1], s * .0076], d, .008, d, 0), ad([T[0], T[1], s * .0076], d, -.009, d, 0)], .0022, .0155, { r: .0007, up: V.cross(Z, d) }); } pin(T, .0165, .0026, 7, BR);
  // the single upper arm, thinner toward the head, with a brass ferrule at each end
  const ua = t => ad(E, V.sub(S, E), t, d, 0); metal(m, '#a7a8a0', .42, 1); beam(m, seg(ad(T, d, -.008, d, 0), ad(S, d, -.012, d, 0), 16), .0104, .0104, { r: .0014, up: V.cross(Z, d), k: t => [1 - .13 * t, 1 - .13 * t, 1] });
  for (const [a, b] of [[.05, .085], [.885, .945]]) { metal(m, BR, .55, .7); beam(m, [ua(a), ua(b)], .0126, .0126, { r: .0018, up: V.cross(Z, d) }); }
  mark(m, '#6f6d66'); m.mat('cel'); for (let i = 0; i < 12; i++) { const a = .1 + q() * .72, p = ua(a), e = ua(a + .01 + q() * .035); strip(m, [[p[0], p[1] + (q() - .5) * .006, .0053], [e[0], e[1] + (q() - .5) * .006, .0051]], .0006, Z); } m.col(RUST); for (const t of [.3, .62, .79]) { const p = ua(t); blob(m, [p[0], p[1] - .002, .0053], [.0034, 0, 0], [0, .0014, 0], t * 60, .35, 9); }
  // red cloth tape where the arm was gripped for years
  m.col('#b9a67c').mat('cel').ink(.5).ex(0); for (let i = 0; i < 4; i++) { const p = ua(.715 + i * .021); beam(m, [p, ad(p, d, .0098, d, 0)], .0112 + i * .0002, .0112 + i * .0002, { r: .002, up: nz(ad(V.cross(Z, d), Z, .1, d, 0)) }); }

  // --- the head: enamelled bell, ring clamp, bakelite cap, bulb ---
  m.push().mul(M4.basis(SHX, SHU, Z, RIM));
  m.part(); for (const [a, b, c, e] of [[0, 4, tone(GR, GL, .3), .7], [4, 7, GR, .5], [7, 9, tone(GR, GD, .14), .5], [9, 12, tone(GR, '#4a4630', .36), .4], [12, 17, tone(GR, GD, .2), .5]]) { metal(m, c, e, 1); m.lathe(BELL.slice(a, b + 1), 56); } m.free();
  // the inside: white enamel lit by the bulb. The ring round the socket is the brightest, and the tone deepens step by step toward the lip
  const GK = [[0, '#8e6030'], [.005, '#a87439'], [.013, '#bd8945'], [.026, '#cf9d53'], [.041, '#dfb166'], [.0545, '#eec77c'], [.066, '#f9dc9b'], [.0755, '#ffedc2'], [.0815, '#fff8e0'], [.1, '#fff8e0']], glow = y => { let i = 1; while (i < GK.length - 1 && GK[i][0] < y) i++; return tone(GK[i - 1][1], GK[i][1], (y - GK[i - 1][0]) / (GK[i][0] - GK[i - 1][0])); };
  const IN = [...BELL.slice(0, 4), ...catmull(BELL.slice(4, 12), 2)].map(([r, y]) => [r - .0016, y + .0006]).concat([[.0232, .0832], [.0176, .0836]]), inner = turnF(IN), arc = (y, a, b, n, h = 0) => Array.from({ length: n + 1 }, (_, i) => [y + h * Math.sin(PI * i / n), mix(a, b, i / n)]);
  m.part(); m.mat('glow').ink(.35).ex(0); turned(m, IN, 56, glow);
  for (const [c, y, a, b, h, w] of [['#f8d997', .031, 3.75, 5.2, .003, .0036], ['#e6bd74', .0185, 4.7, 5.85, .002, .0024], ['#97682f', .0088, 3.2, 5.0, 0, .0018]]) { m.col(c); stroke(m, inner, arc(y, a, b, 20, h), t => w * Math.sin(PI * (.05 + .9 * t)) ** .7, -.0007); } m.free();
  // vent holes let a little of it out
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI + .13, o = bellAt(a, .0788); m.col(GD).mat('cel').ink(0).ex(0); blob(m, o.p, V.mul(o.t, .0036), V.mul(o.s, .0033), i, .05, 12); m.col('#f7cf7e').mat('glow').ex(.1); blob(m, ad(o.p, o.n, .0002, o.s, -.0004), V.mul(o.t, .0026), V.mul(o.s, .0022), i, .05, 11); }
  // heat has browned the shoulder; chips down to iron, scratches, dust above
  const ch = (a, y, u, w, k, r) => { const o = bellAt(a, y); chip(o.p, V.mul(o.t, u), V.mul(o.s, w), k, r); };
  ch(1.25, .0085, .0062, .0033, 11); ch(1.52, .0066, .003, .0018, 12, 1); ch(.35, .0092, .0044, .0036, 13, 1); ch(2.35, .0072, .0082, .0023, 14); ch(1.9, .0375, .0022, .0027, 15); ch(4.3, .008, .0064, .003, 16, 1); ch(5.4, .012, .0036, .0034, 17); ch(.95, .0905, .002, .0024, 18);
  m.mat('cel').ink(0).ex(0); for (let i = 0; i < 16; i++) { const a = q() * 2 * PI, y = .013 + q() * .045, P = []; for (let k = 0; k < 4; k++) P.push(bellAt(a + k * (.03 + q() * .02), y + k * (q() - .4) * .0025).p); m.col(i % 3 ? '#7fa88e' : GD); strip(m, P, t => .0008 * Math.sin(PI * (.1 + .8 * t)), bellAt(a + .05, y).n); }
  m.col('#a8a48e'); for (let i = 0; i < 7; i++) { const a = i * .9 + q() * .3, P = []; for (let k = 0; k < 8; k++) P.push(bellAt(a + k * .075, .0838 - .0006 * Math.sin(k)).p); strip(m, P, t => .0021 * Math.sin(PI * (.06 + .88 * t)), bellAt(a + .26, .083).n); }
  // the caution label, one corner gone
  { const uv = pic('watt', 116, 64, (g, W, H) => { g.fillStyle = '#e6d7ae'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(128,84,38,.28)'; g.fillRect(0, H - 15, W, 15); g.strokeStyle = '#a4483a'; g.lineWidth = 3; g.strokeRect(5, 5, W - 10, H - 10); hand(g, '60W', 14, 33, 21, { w: 3.6, c: '#7c2f28', n: 1, sl: 0 }); hand(g, 'MAX', 60, 52, 17, { w: 3, c: '#7c2f28', n: 1, sl: 0, sd: 5 }); }); m.col('#e6d7ae').mat('cel').ink(.4).ex(.1); m.grid(8, 4, (u, v) => { const o = bellAt(1.06 - (u - .5) * .4 * (1 - (v > .7 && u > .8 ? .14 : 0)), .0185 + v * .0135); return ad(o.p, o.n, .0002, o.s, 0); }, { uv }); }
  // ring clamp and its fork, tightened by a knurled screw
  metal(m, BR, .55, .8).part(); m.lathe([[.0262, .0962], [.0282, .0966], [.0284, .098], [.0284, .107], [.0282, .1084], [.0262, .1088]], 40); m.free(); metal(m, BR, .5, .8); for (const s of [-1, 1]) bx(m, -.0342, .0965, s * .0078, .0172, .012, .0034, .0009); metal(m, STL, .5, .5); m.tube([[-.0368, .1025, -.0125], [-.0368, .1025, .013]], .0024, 10); on(m, [-.0368, .1025, -.0098], [0, 0, -1], () => { metal(m, ST, .4, .6); hex(m, .0048, .0034); });
  on(m, [-.0368, .1025, .0098], [0, 0, 1], () => { metal(m, BRL, .5, .7).part(); m.lathe([[.0042, 0], [.0042, .002], [.0074, .0028], [.0078, .0036], [.0078, .0088], [.0072, .0098], [0, .0101]], 24); m.free(); m.col(BRD).ink(0).ex(0); for (let i = 0; i < 18; i++) { const a = i / 9 * PI; strip(m, [[Math.cos(a) * .0081, .0038, Math.sin(a) * .0081], [Math.cos(a) * .0081, .0087, Math.sin(a) * .0081]], .0008, [Math.cos(a), 0, Math.sin(a)]); } });
  on(m, [.0284, .1025, 0], [1, 0, 0], () => { metal(m, BR, .5, .6); m.box(.011, .0045, .0062, .0008); m.t(.0025, .0045, 0); screw(m, [0, 0, 0], U, .0026, .5, ST); });
  // cap of ribbed bakelite, its brass switch, the grommet
  metal(m, '#3e3330', .5, .9).part(); m.lathe([[.0236, .1132], [.0212, .1152], [.0196, .1166], [.0192, .1282], [.0178, .1312], [.0124, .1348], [.0088, .1358]], 32); for (let i = 0; i < 18; i++) { const a = i / 9 * PI; m.tube([[Math.cos(a) * .0195, .1172, Math.sin(a) * .0195], [Math.cos(a) * .0191, .1284, Math.sin(a) * .0191]], .0011, 5); } m.free();
  metal(m, BRL, .6, .6); m.tube([[.004, .1235, .0185], [.0055, .1262, .0255], [.0062, .1275, .0288]], .0016, 7); m.at(.0065, .128, .0302, () => m.ball(.0031, 10, 7)); metal(m, BR, .5, .5); m.at(.0035, .122, .0182, () => { m.rx(PI / 2 - .2); m.cyl(.0048, .0044, .0024, 14); }); metal(m, '#5a4a44', .2, .5); m.at(0, .1352, 0, () => m.lathe([[.0072, 0], [.0074, .003], [.0056, .0058], [.0044, .0088]], 14));
  // the bulb is seen from below, from the same side in every shot: VW points from it to the eye
  const VW = [.2165, -.722, .6565], a0 = Math.atan2(VW[2], VW[0]), vh = Math.hypot(VW[0], VW[2]);
  // porcelain socket, then the brass collar the bulb is screwed into
  m.part(); m.mat('glow').ink(.6).ex(0); turned(m, [[.0138, .0622], [.017, .0624], [.0186, .0636], [.019, .0656], [.019, .0745], [.018, .0758], [.0176, .0838]], 36, (y, ny) => ny < -.35 ? '#e2bd80' : y > .0745 ? '#d9b070' : '#f1d6a2'); m.free();
  const TH = [[.0115, .045], [.0132, .0456], [.0137, .0468], [.0127, .0481]]; for (let i = 0; i < 4; i++) TH.push([.0124, .0488 + i * .0032], [.0139, .0499 + i * .0032], [.0139, .0506 + i * .0032], [.0124, .0517 + i * .0032]); TH.push([.013, .0626]);
  m.part(); m.ink(.45); turned(m, TH, 34, (y, ny, r) => r > .0131 ? '#efbf5e' : '#8a5a20'); m.col('#ffe9ac'); for (const [a, w] of [[.42, .0024], [-.95, .0014]]) stroke(m, turnF(TH), TH.map(p => [p[1], a0 + a]), w, .0005); m.free();
  // the glass, open on the near side: its far wall glows, the rim of it is drawn, and the filament stands free inside on its wires
  const GP = catmull([[.0004, .0085], [.0064, .0091], [.0121, .0115], [.0165, .0155], [.0189, .0208], [.0195, .0265], [.0183, .0325], [.0155, .038], [.0127, .0423], [.0114, .0458]], 4), nu = 30;
  m.part(); m.mat('glow').ink(.65).ex(0); const g0 = m.nv;
  GP.forEach(([r, y], i) => { const l = GP[Math.max(0, i - 1)], h = GP[Math.min(GP.length - 1, i + 1)], [c, s] = nz([h[1] - l[1], l[0] - h[0], 0]), A = Math.acos(cl((.1 - s * VW[1]) / Math.max(1e-6, c * vh), -1, 1)); for (let j = 0; j <= nu; j++) { const a = a0 + A + (2 * PI - 2 * A) * j / nu, n = [Math.cos(a) * c, s, Math.sin(a) * c], v = V.dot(n, VW); m.col(tone(tone('#dc9a42', '#ffdc92', cl((-v - .35) / .6)), '#9c591c', cl((v + .5) / .56) ** 1.5 * .95)); m.v([Math.cos(a) * r, y, Math.sin(a) * r], n); } });
  for (let i = 1; i < GP.length; i++) for (let j = 0; j < nu; j++) { const p = g0 + (i - 1) * (nu + 1) + j, q = p + nu + 1; m.f(p, p + 1, q + 1); m.f(p, q + 1, q); }
  const eX = [-Math.sin(a0), 0, Math.cos(a0)], gY = nz(V.sub([0, 1, 0], V.mul(VW, VW[1]))), at3 = (x, y, z = 0) => ad(ad([0, .0262, 0], eX, x, gY, y), VW, z, VW, 0), WF = [[-.0098, .0046], [-.0049, -.0046], [0, .0043], [.0049, -.0046], [.0098, .0046]];
  m.ink(.3).col('#f6cf86'); m.tube([[0, .0455, 0], [0, .04, 0], [0, .0355, 0]], t => .0042 - .0022 * t, 10);
  m.ink(0).col('#74431a'); for (const s of [-1, 1]) m.tube([[eX[0] * s * .0016, .0368, eX[2] * s * .0016], at3(s * .0068, .0082), at3(s * .0098, .0046)], .00045, 5, { smooth: 3 }); m.tube([[0, .0358, 0], at3(0, .0043)], .0004, 4);
  m.col('#ffedb8'); strip(m, catmull(WF.map(([x, y]) => at3(x, y, -.002)), 4), t => .0056 - .002 * Math.abs(t * 2 - 1), VW); m.col('#fffdf2').ex(1); m.tube(WF.map(([x, y]) => at3(x, y)), .0009, 7, { smooth: 4 });
  m.ex(.1).col('#fff3d0'); const GF = turnF(GP); stroke(m, GF, Array.from({ length: 9 }, (_, i) => [mix(.017, .036, i / 8), a0 + .9 - .12 * Math.sin(i / 8 * PI)]), t => .0026 * Math.sin(PI * (.08 + .84 * t)) ** .7, .0002); stroke(m, GF, Array.from({ length: 5 }, (_, i) => [mix(.0145, .0195, i / 4), a0 - .7]), t => .0013 * Math.sin(PI * (.1 + .8 * t)), .0002); m.free();
  m.pop();

  // the cable: out of the cap, tied along the arm, slack at the elbow, down behind the third bar
  const w3 = (x, y, z = 0) => ad(ad(RIM, SHX, x, SHU, y), Z, z, Z, 0);
  const path = [w3(0, .141), w3(-.001, .157, .001), w3(-.018, .1745, .003), w3(-.048, .166, .007), ad(ua(.905), [-.31, .95, 0], .024, Z, .011), ad(ua(.82), U, .004, Z, .0098), ad(ua(.66), U, -.014, Z, .0112), ad(ua(.5), U, 0, Z, .0098), ad(ua(.34), U, -.017, Z, .0114), ad(ua(.17), U, 0, Z, .0098), [-.112, .437, .024], [-.151, .4655, .034], [-.19, .452, .027], [-.193, .412, .014], [-.163, .374, .0085], [-.1385, .336, .0088], [-.127, .262, .0115], [-.0795, .189, .0085], [-.083, .127, .013], [-.106, .075, .021], [-.113, .025, .01], [-.108, .0062, -.022], [-.101, .0056, -.066], [-.099, .0085, -.099], [-.084, .0155, -.1135]];
  cord(m, path, .0017, .00195, .0178, '#a5503c', '#7f3a2f');
  for (const [p, dr, k] of [[ad(ua(.82), Z, .0042, U, .001), d, 1], [ad(ua(.5), Z, .0042, U, 0), d, 2], [ad(ua(.17), Z, .0042, U, 0), d, 3], [[-.1322, .336, .0036], ld, 4], [[-.0705, .189, .0036], ld, 5]]) for (let i = 0; i < 3; i++) on(m, ad(p, dr, (i - 1) * .0021, dr, 0), nz(ad(dr, Z, (i - 1) * .06, Z, 0)), () => { m.col(k % 2 ? '#d8c9a2' : '#cbb98e').mat('cel').ink(.35).ex(0); m.torus(k > 3 ? .0088 : .0098, .0011, 14, 5); });

  // a mended battery block feeds it: carry handle gone, gauge still honest
  m.at(-.044, 0, -.1135, () => { m.ry(.05); metal(m, '#3b3634', .1, .5); for (const x of [-.027, .027]) for (const z of [-.016, .016]) bx(m, x, 0, z, .009, .003, .009, .0008); metal(m, '#d3c8a8', .3, .95); bx(m, 0, .0025, 0, .074, .034, .046, .0045); metal(m, '#7c8b7a', .25, .8); bx(m, 0, .0305, 0, .0748, .0085, .0468, .003);
    metal(m, BR, .5, .5); on(m, [-.037, .0135, 0], [-1, 0, 0], () => { m.cyl(.0078, .0072, .005, 16, .0008); metal(m, '#4a3f3a', .2, .5); m.t(0, .004, 0); m.cyl(.0052, .0044, .007, 12); });
    on(m, [.013, .0165, -.0232], [0, 0, -1], () => { metal(m, STD, .3, .5); m.cyl(.0098, .0095, .002, 22); m.col('#f0e4c4').ink(0).ex(.1); m.disc(.008, 20, .0022); m.col('#a4483a'); strip(m, [[0, .0025, .003], [.0042, .0025, -.005]], .0011, U); m.col('#3a3532'); for (let i = 0; i < 5; i++) { const a = -2.6 + i * .52; strip(m, [[Math.cos(a) * .0058, .0024, Math.sin(a) * .0058], [Math.cos(a) * .0073, .0024, Math.sin(a) * .0073]], .0007, U); } });
    m.col('#c9ab6c').mat('cel').ink(.4).ex(.1); on(m, [-.012, .039, .002], U, () => { m.ry(.2); m.box(.013, .0006, .0474); }); m.col('#8c5a3a').ink(0); for (let i = 0; i < 5; i++) blob(m, [-.034 + i * .016, .0065 + q() * .012, .0233], [.0014 + q() * .003, 0, 0], [0, .001 + q() * .0014, 0], i + 60, .35, 8); });
  return m;
}

export function chair() {
  const m = new Mesh(), q = rng(29), U = [0, 1, 0], OK = '#a87442', cs = ['#7a5130', '#8d6139', '#c79a63'];
  // four arched feet on an iron hub, each toe worn its own way, on casters that point anywhere
  [.62, 2.27, 3.72, 5.41].forEach((a, i) => {
    const c = Math.cos(a), s = Math.sin(a), P = [[.026, .151], [.08, .149], [.145, .128], [.205, .0935], [.248, .0735], [.283, .0655]].map(([r, y]) => [c * r, y, s * r]), side = [-s, 0, c];
    const fc = tone(OK, i % 2 ? DK : LT, .1 + .05 * i), FR = rings(P, .034, .044, { r: .0042, smooth: 3, k: t => [1 - .1 * t, 1.08 - .38 * t, 1 + 1.6 * t * t] }); wood(m, fc); loft(m, FR);
    for (const e of [2, 6]) veins(m, face(FR, e), 5, 70 + i * 9 + e, fig(fc), { w: .0016, T: 15, wave: .03, broad: 2 }); veins(m, face(FR, 4), 3, 110 + i, fig(fc), { w: .0013, T: 15 });
    m.col('#d4ab74'); stroke(m, face(FR, 4), seg([.52, .5], [.99, .5], 14), t => (.004 + .012 * t) * (.8 + .3 * Math.sin(t * 13 + i)), .0006);
    metal(m, '#5d5a56', .25, .7); beam(m, P.slice(0, 3).map(([x, y, z], k) => [x, y + [.0252, .0248, .0215][k], z]), .019, .0034, { r: .0008, smooth: 3 }); for (const r of [.062, .118]) screw(m, [c * r, r < .1 ? .1772 : .1625, s * r], nz([c * .18, 1, s * .18]), .0048, a * r * 60, r < .1 ? STD : RUST);
    const x = c * .262, z = s * .262; m.at(x, 0, z, () => {
      metal(m, STD, .35, .6); m.at(0, .0465, 0, () => m.cyl(.0088, .0088, .0065, 14)); m.ry([.4, 2.9, 1.3, 5.2][i]); m.at(0, .0435, 0, () => m.cyl(.0125, .0105, .0042, 16));
      for (const k of [-1, 1]) { metal(m, STD, .3, .6); beam(m, [[.001, .045, k * .0098], [.007, .033, k * .0108], [.0135, .0195, k * .0108]], .0022, .0105, { r: .0005, smooth: 3, up: [1, .4, 0] }); }
      m.at(.0135, .0192, 0, () => { m.rx(PI / 2); m.t(0, -.0078, 0); metal(m, '#4a4039', .3, .8).part(); m.lathe([[.006, 0], [.0168, .0002], [.0188, .0018], [.0192, .0042], [.0192, .0114], [.0188, .0138], [.0168, .0154], [.006, .0156]], 16); m.free(); metal(m, STL, .4, .4); m.t(0, -.0052, 0); m.cyl(.0032, .0032, .026, 8); });
      m.col('#9b9181').mat('cel').ink(0).ex(0); if (i % 2) for (let j = 0; j < 2; j++) m.tube(catmull([[.006 + j * .002, .0205, .0085], [.012, .0265 + j * .002, .009], [.02, .018 - j * .003, .0086]], 3), .0004, 3); // hair wound round the axle
    });
  });
  // hub, threaded spindle, hand wheel
  metal(m, '#5d5a56', .3, .9).part(); m.lathe([[.0225, .117], [.0315, .1195], [.034, .124], [.034, .1705], [.0395, .1735], [.0395, .1785], [.0285, .1825], [.0235, .1885], [.0222, .232], [.0252, .2345], [.0252, .2415], [.0205, .2445]], 28); m.free(); mark(m, RUST); m.mat('cel'); for (let i = 0; i < 6; i++) { const a = i * 1.1; blob(m, [Math.cos(a) * .0236, .2 + q() * .025, Math.sin(a) * .0236], [-Math.sin(a) * .0028, 0, Math.cos(a) * .0028], [0, .0065, 0], i, .35, 8); }
  metal(m, '#85888a', .45, .5).part(); m.lathe([[.0128, .242], ...Array.from({ length: 24 }, (_, i) => [i % 2 ? .0148 : .0124, .2445 + i * .0052]), [.0128, .372]], 14); m.free(); mark(m, '#3d3631'); m.mat('cel'); for (let i = 0; i < 4; i++) strip(m, seg([.0149, .262 + i * .021, -.004], [.0149, .272 + i * .021, .004], 2), .0032, [1, 0, 0]); // old grease
  metal(m, '#6a6763', .3, .9).part(); m.at(0, .3085, 0, () => { m.lathe([[.0165, -.009], [.0225, -.0075], [.0235, .006], [.0175, .0085]], 20); m.torus(.0465, .0062, 24, 7); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .3; m.tube([[Math.cos(a) * .019, 0, Math.sin(a) * .019], [Math.cos(a) * .043, 0, Math.sin(a) * .043]], .0048, 7); } }); m.free();
  // tilt iron with its coil spring, under a saddle seat
  metal(m, '#5d5a56', .3, .8); m.at(0, .3685, 0, () => m.cyl(.0315, .0335, .0145, 22, .0015)); for (const s of [-1, 1]) { beam(m, [[s * .045, .3925, -.135], [s * .045, .3885, -.05], [s * .045, .3885, .05], [s * .045, .3925, .135]], .021, .0062, { r: .001, smooth: 4 }); for (const z of [-.118, .118]) screw(m, [s * .045, .3888, z], [0, -1, 0], .0048, z * 20, z < 0 ? RUST : STD); } beam(m, seg([-.062, .3815, 0], [.062, .3815, 0]), .032, .009, { r: .0015 });
  metal(m, '#7b7d7d', .4, .7); m.tube(Array.from({ length: 51 }, (_, i) => { const t = i / 9 * 2 * PI, r = .0155 + .003 * Math.sin(i / 50 * PI); return [Math.cos(t) * r, .3865 - i * .00078, -.0795 + Math.sin(t) * r]; }), .0026, 5); m.tube([[0, .3985, -.0795], [0, .333, -.0795]], .0034, 8); m.at(0, .333, -.0795, () => m.ell(.0125, .0052, .0125, 12, 6));
  const hw = z => .236 * (1 - Math.abs(cl((z - .004) / .236, -1, 1)) ** 5.5) ** .3 * (z < 0 ? 1 - .1 * (z / .22) ** 2 : 1), top = (x, z) => .4335 - .0085 * bell(Math.abs(x), .105, .075) * bell(z, -.03, .14) - .013 * cl((z - .165) / .06) ** 2 + .0045 * cl((-z - .15) / .07);
  const Zs = [-.224, -.219, -.208, -.18, -.14, -.09, -.04, .02, .08, .13, .17, .197, .215, .226, .2305]; wood(m, OK); loft(m, Zs.map(z => { const w = hw(z), P = []; for (let i = 0; i <= 12; i++) { const x = mix(w - .006, -w + .006, i / 12); P.push([x, top(x, z), z]); } P.push([-w + .0012, top(w, z) - .0035, z], [-w, top(w, z) - .0095, z], [-w + .0035, .4035, z], [-w + .012, .3985, z], [w - .012, .3985, z], [w - .0035, .4035, z], [w, top(w, z) - .0095, z], [w - .0012, top(w, z) - .0035, z]); return P; }));
  for (let i = 0; i < 80; i++) q(); // the later marks keep their places
  m.mat('cel').ex(0); for (const sd of [-1, 1]) for (let j = 0; j < 5; j++) { const f = j * .5 + sd; m.col(cs[(j + (sd > 0 ? 1 : 0)) % 3]); strip(m, Array.from({ length: 19 }, (_, i) => { const z = mix(-.185, .192, i / 18), x = sd * (hw(z) - .0085 - j * .0072 - .0016 * Math.sin(z * 26 + f)); return [x, top(x, z) + .0007, z]; }), t => (j % 2 ? .0011 : .0018) * (.7 + .3 * Math.sin(t * 9 + f)) * Math.min(1, .2 + t * 12, .2 + (1 - t) * 12), U); }
  veins(m, (t, s) => [[mix(-.19, .19, t), mix(.4045, .4195, s), .2306], [0, 0, 1]], 4, 12, fig(OK), { w: .0014, T: 24, lift: .0006 }); m.col('#d6ae78'); strip(m, seg([-.16], [.17], 14).map(([x]) => [x, top(x, .226) + .0003, .2262]), t => .0055 + .003 * Math.sin(t * 11), [0, .8, .6]);
  // the leather pad: buttoned, cracked, split once and sewn again
  const tuft = [[0, .005], [-.098, -.088], [.098, -.088], [-.1, .096], [.1, .096]], pr = (x, z) => ((Math.abs(x) / .194) ** 4.5 + (Math.abs(z + .004) / .191) ** 4.5) ** (1 / 4.5), LE = '#7d4a34';
  const padY = (x, z) => { const r = cl(pr(x, z)); return .4345 + .0259 * (1 - r ** 5) ** .55 - tuft.reduce((s, [a, b]) => s + .0068 * bell(Math.hypot(x - a, z - b), 0, .021), 0) + .0011 * Math.sin(x * 47 + z * 21) * (1 - r) - .0026 * bell(Math.abs(x), .08, .05) * bell(z, -.02, .09); };
  const padP = (r, a) => { const c = Math.cos(a), s = Math.sin(a), k = 1 / ((Math.abs(c) / .194) ** 4.5 + (Math.abs(s) / .191) ** 4.5) ** (1 / 4.5); return [c * k * r, s * k * r - .004]; };
  m.col(LE).mat('cel').ink(1).ex(.22); m.grid(44, 12, (u, v) => { const [x, z] = padP(Math.sqrt(v) * .9995 + .0001, u * 2 * PI); return [x, padY(x, z), z]; });
  m.col('#5f3626').ink(.6).ex(.3); m.tube(Array.from({ length: 44 }, (_, i) => { const [x, z] = padP(1.004, i / 44 * 2 * PI); return [x, .4372 + .0008 * Math.sin(i * 1.3), z]; }), .0046, 5, { closed: true });
  const onPad = P => P.map(([x, z]) => [x, padY(x, z) + .0007, z]);
  for (const [a, b] of tuft) { m.col('#5a3324').mat('cel').ink(.7).ex(.35); m.at(a, padY(a, b) + .0012, b, () => m.ell(.0078, .0034, .0078, 11, 5)); m.ink(0).ex(0); for (let i = 0; i < 6; i++) { const t = i * 1.05 + a * 9, L = .017 + q() * .017; strip(m, onPad([.0085, .014, .02, .0085 + L].map(r => [a + Math.cos(t) * r, b + Math.sin(t + r * 3) * r])), k => .0015 * (1 - k) + .0002, U); } }
  m.mat('cel').ink(0).ex(0); m.col('#a26a4a'); for (const [x, z, a, b, k] of [[-.075, .152, .05, .015, 3], [.06, .158, .062, .013, 4], [.16, .03, .012, .06, 5], [-.165, -.02, .01, .05, 6]]) { const g = rng(k), P = Array.from({ length: 16 }, (_, i) => { const t = i / 16 * 2 * PI, r = .8 + g() * .4; return [x + Math.cos(t) * a * r, z + Math.sin(t) * b * r]; }), o = onPad([[x, z]])[0], id0 = m.v(o, U), id = onPad(P).map(p => m.v(p, U)); id.forEach((v, i) => m.f(id0, v, id[(i + 1) % 16])); }
  for (let i = 0; i < 36; i++) { const x = (q() - .5) * .3, z = (q() - .5) * .3, a = q() * 6.28, L = .009 + q() * .021, P = [[x, z]]; for (let k = 1; k < 4; k++) P.push([x + Math.cos(a + Math.sin(k * 2.1 + i) * .6) * L * k / 3, z + Math.sin(a + Math.sin(k * 2.1 + i) * .6) * L * k / 3]); m.col(i % 3 ? '#c08d68' : '#532e20'); strip(m, onPad(P).map(p => [p[0], p[1] + .0005, p[2]]), t => .0011 * Math.sin(PI * (.1 + .8 * t)), U); }
  { const P = [[.035, .066], [.052, .058], [.069, .061], [.088, .05]], S = onPad(P).map(p => [p[0], p[1] + .0008, p[2]]); m.col('#3d2118'); strip(m, catmull(S, 4), t => .0032 * Math.sin(PI * (.06 + .88 * t)), U); m.col('#e3d3ae'); for (let i = 0; i < 8; i++) { const t = i / 7, x = mix(.037, .086, t), z = mix(.0645, .0515, t) - .003 * Math.sin(t * 6); strip(m, onPad([[x - .002, z - .0052], [x + .001, z], [x + .0022, z + .0054]]).map(p => [p[0], p[1] + .0014, p[2]]), .0013, U); } }
  // back: posts, broad top rail, seven bent slats, one of them replaced. The grain is whole brush lines that swing round the knots
  const lean = y => -.2 - .115 * ((y - .42) / .45) ** 1.25, bow = (x, y) => lean(y) - .04 * (1 - (x / .215) ** 2);
  // one piece of wood with its figure; L: [face, lines, seed, options]
  const bar = (P, w, h, o, c, ink, L, k = 1) => { const R = rings(P, w, h, o); wood(m, c, ink); loft(m, R, 1, o.C); for (const [e, n, sd, u] of L) veins(m, face(R, e), n, sd, fig(c, k), { w: .0017, T: R.length - 1, wave: .03, ...u }); return R; };
  for (const s of [-1, 1]) bar([.392, .47, .56, .66, .76, .838].map((y, i) => [s * (.196 + i * .0045), y, lean(Math.max(y, .42)) + .008]), .035, .0225, { r: .0034, smooth: 2, up: [0, 0, 1] }, tone(OK, DK, s < 0 ? .06 : .14), 1, [[4, 5, 21 + s, { T: 20, broad: 2, kn: [[s < 0 ? .36 : .68, .45, .05, .15]] }], [2, 3, 24 + s], [6, 3, 27 + s], [0, 4, 31 + s]]);
  const rail = (y, half, h, d, c, dy, L) => bar(Array.from({ length: 15 }, (_, i) => { const x = mix(-half, half, i / 14); return [x, y + dy * (1 - (x / half) ** 2), bow(x, y)]; }), d, h, { r: .0052, k: t => [1, 1 - .16 * Math.abs(t * 2 - 1) ** 5, 1 + .5 * Math.sin(t * 9) ** 2] }, c, 1, L);
  const TR = rail(.862, .238, .092, .0225, tone(OK, LT, .08), .008, [[2, 12, 41, { w: .0024, T: 28, broad: 4, kn: [[.29, .4, .065, .13], [.73, .63, .055, .11]] }], [6, 10, 43, { w: .0022, T: 28, broad: 3, kn: [[.6, .5, .06, .13]] }], [4, 3, 45, { w: .0014 }]]);
  m.col('#dcb884'); stroke(m, face(TR, 4), seg([.14, .5], [.86, .5], 20), t => .0085 * Math.sin(PI * (.05 + .9 * t)) ** .5, .0006); stroke(m, face(TR, 3), seg([.2, .5], [.8, .5], 18), t => .004 * Math.sin(PI * (.05 + .9 * t)) ** .5, .0005);
  rail(.488, .196, .042, .0195, tone(OK, DK, .1), 0, [[2, 5, 47, { broad: 2 }], [6, 4, 49], [4, 2, 51]]);
  for (let i = 0; i < 28; i++) q();
  for (let i = 0; i < 7; i++) {
    const x = -.144 + i * .048 + (q() - .5) * .003, odd = i === 4, c = odd ? '#c8a877' : tone(OK, i % 2 ? DK : LT, .05 + q() * .1), P = [.502, .58, .665, .75, .825].map((y, k) => [x * (1 + k * .012), y, bow(x, y) + [.001, .015, .019, .011, .001][k]]);
    bar(P, .0275 + (odd ? .002 : 0), .0072, { r: .0019, smooth: 2, up: [0, 0, 1] }, c, .9, [[4, 4, 60 + i, { w: .0016, T: 16, wave: .05, broad: 1, kn: i === 2 ? [[.55, .4, .07, .2]] : i === 5 ? [[.3, .62, .06, .18]] : [] }], [0, 3, 80 + i, { wave: .05 }]], odd ? .7 : 1); const ks = m.k;
    if (i === 1) { metal(m, '#b87443', .55, .5); const y0 = .622, p = P[2]; m.tube(Array.from({ length: 33 }, (_, k) => { const t = k / 7 * 2 * PI; return [p[0] + Math.cos(t) * .0152, y0 + k * .00076, bow(x, .63) + .0178 + Math.sin(t) * .0056]; }), .0011, 4); mark(m, '#40291b'); m.k = ks; strip(m, [[p[0] - .004, .6, bow(x, .6) + .0215], [p[0] + .003, .635, bow(x, .635) + .0232], [p[0] - .002, .676, bow(x, .676) + .0232]], t => .0014 * Math.sin(PI * (.1 + .8 * t)), [0, 0, 1]); }
  }
  // flat arms rubbed pale at the ends, slanting posts, round-headed bolts, one arm bound with cloth
  for (const s of [-1, 1]) {
    const c = tone(OK, s > 0 ? LT : DK, .08), P = [[s * .213, .652, -.253], [s * .238, .658, -.16], [s * .256, .661, -.03], [s * .262, .659, .085], [s * .259, .654, .158]];
    bar(P, .056, .0205, { r: .0058, smooth: 4, k: t => [(.72 + .42 * t) * (t > .9 ? Math.sqrt(1 - ((t - .9) / .116) ** 2) : 1), 1, 1 + .5 * t], C: i => tone(c, '#dcb988', cl((i / 16 - .55) * 1.5) * (s > 0 ? .75 : .55)) }, c, 1, [[4, 7, 101 + s, { w: .0018, T: 32, kn: [[s > 0 ? .36 : .62, .55, .05, .13]] }], [2, 3, 104 + s], [6, 3, 107 + s]]);
    bar([[s * .2255, .4, .052], [s * .2465, .47, .068], [s * .255, .57, .088], [s * .2585, .6505, .095]], .037, .0185, { r: .0035, smooth: 4, up: [1, 0, 0] }, tone(OK, DK, .12), 1, [[4, 5, 111 + s, { broad: 2 }], [0, 5, 114 + s, { broad: 2 }], [2, 2, 117 + s], [6, 2, 120 + s]]);
    const bolt = (p, n, k) => on(m, p, n, () => { metal(m, k % 3 ? STD : RUST, .4, .5); m.cyl(.0092, .0092, .001, 10); m.t(0, .001, 0); m.lathe([[.0072, 0], [.0062, .0026], [0, .0044]], 9); }, k);
    bolt([s * .2465, .425, .058], [s, 0, 0], 1); bolt([s * .2492, .449, .0625], [s, 0, 0], 2); bolt([s * .2145, .628, lean(.628) + .008], [s, 0, 0], 3); bolt([s * .2135, .85, bow(.21, .862) + .0116], [0, 0, 1], 4); bolt([s * .212, .878, bow(.21, .862) + .0116], [0, 0, 1], 5); bolt([s * .212, .864, bow(.21, .862) - .0116], [0, 0, -1], 3); bolt([s * .185, .489, bow(.185, .488) - .0102], [0, 0, -1], 7); peg(m, [s * .257, .6695, .096], U, .0052, s + 3);
  }
  m.col('#b7a27a').mat('cel').ink(.5).ex(0); for (let i = 0; i < 6; i++) { const z = -.105 + i * .0125; beam(m, [[-.2475 - i * .0011, .6602, z], [-.249 - i * .0011, .6604, z + .0135]], .0498 + i * .0012 + (i % 2) * .0008, .0232 + (i % 2) * .0006, { r: .0062, up: [.03 * (i % 2 ? 1 : -1), 1, 0] }); } m.tube(catmull([[-.279, .655, -.043], [-.285, .641, -.038], [-.282, .625, -.041], [-.286, .612, -.036]], 4), t => .0016 * (1 - t * .7), 4, { flat: [1, .4] });
  // the cords that hold the pad
  m.col('#5f3626').mat('cel').ink(.4).ex(0); for (const s of [-1, 1]) { m.tube([[s * .166, .4385, -.176], [s * .186, .446, -.196], [s * .214, .4475, -.2], [s * .2195, .4465, -.216], [s * .197, .4455, -.2255], [s * .172, .4445, -.21]], .0024, 5, { smooth: 4 }); m.tube([[s * .174, .4445, -.2105], [s * .168, .425, -.2235], [s * .172 + .004, .392 - s * .012, -.227]], t => .0021 - .0007 * t, 5, { smooth: 4 }); }
  return m;
}
// @son
