// The paper wave that acts, the crowd's props, and everything that gets soaked. Pure functions of time.
import { V, M4, clamp, mix, smooth, hash, rng } from '../gl.js';
import { Mesh, ATLAS } from '../mesh.js';
import { face } from '../fold.js';
import { column, f2 } from './deniz.js';
import { mk, dk } from '../kisi.js';

const { add, sub, mul, cross, lerp } = V, { sin, cos, abs, min, max, hypot, exp, floor, PI } = Math, TAU = PI * 2;
const norm = a => { const l = hypot(a[0], a[1], a[2]); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0]; };
const nrm = (A, B, C) => norm(cross(sub(B, A), sub(C, A)));
export const bell = (x, c, w) => exp(-(((x - c) / w) ** 2));
export const GIZLI = () => [{ M: M4.chain(M4.t(0, -80, 0), M4.s(1e-3)) }];
export const egri = (P, k = 6) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; o.push(b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } } o.push(P[P.length - 1]); return o; };

// ---------------------------------------------------------------- keys: [frame, {values}, ease], overshoot is written by hand
const EG = { y: x => x * x * (3 - 2 * x), c: x => 1 - (1 - x) ** 3, g: x => x * x * x, d: x => x };
const kar = (a, b, e) => Array.isArray(b) ? b.map((v, i) => mix(a[i], v, e)) : typeof b === 'number' ? mix(a, b, e) : e < .5 ? a : b;
export function anahtar(f, K) {
  let a = { ...K[0][1] }; if (f <= K[0][0]) return a;
  for (let i = 1; i < K.length; i++) {
    const b = { ...a, ...K[i][1] };
    if (f < K[i][0]) { const e = (EG[K[i][2]] || EG.y)((f - K[i - 1][0]) / (K[i][0] - K[i - 1][0])), o = {}; for (const q in b) o[q] = q in a ? kar(a[q], b[q], e) : b[q]; return o; }
    a = b;
  }
  return a;
}

// ---------------------------------------------------------------- ribbon: a painted stroke, one or two sides
export function serit(m, P, w, yuz, col, { arka = null, lift = .004, ink = .5, mat = 'cel', ex = 0, c = null } = {}) {
  const L = P.length - 1, A = [], B = [], N = []; if (L < 1) return m;
  for (let i = 0; i <= L; i++) {
    const T = norm(sub(P[min(L, i + 1)], P[max(0, i - 1)])), y = typeof yuz === 'function' ? yuz(i / L, P[i]) : yuz, s = norm(cross(T, y)), q = w(i / L);
    A.push(add(P[i], mul(s, q))); B.push(sub(P[i], mul(s, q))); N.push(norm(cross(s, T)));
  }
  const lay = (h, cl, sg) => {
    m.mat(mat).ink(ink).ex(ex); m.col(cl); if (c) m.c = c; m.part(); let a = 0, b = 0;
    for (let i = 0; i <= L; i++) { const n = mul(N[i], sg), o = mul(N[i], h), x = m.v(add(A[i], o), n), y = m.v(add(B[i], o), n); if (i) m.f(a, b, x).f(x, b, y); a = x; b = y; }
    m.free();
  };
  lay(0, col, 1); if (arka) lay(-lift, arka, -1); return m;
}

// ---------------------------------------------------------------- the paper wave: one folded sheet, posed like a cartoon body
const NU = 18, NV = 16, GL = [0, .046, .052, .026], LI = norm([.80, .38, .46]);
const TN = ['#a9a3be', '#c9c3d0', '#e6e0dc', '#fffaf0'], TB = ['#c0b29e', '#d6c9b2', '#e9dfc8', '#f4ecd8'];
const tepe = u => max(0, sin(PI * mix(.10, .93, u) ** .72)) ** .9;
export const DURUS = { H: 7.2, W: 12, c: .78, kol: 0, flex: 0, rise: 1, bow: 0, twist: 0, lean: 0, swell: 0, leg: 0, knee: 0, shiver: 0, ph: 0, frill: 0, flag: 0, yaw: 0, t: 0 };
// kol 0 = wave, 1 = double biceps (two fists and a head); bow = bends at the waist; twist = the upper body turns; leg = the foot splits into two legs
function bicim(o) {
  const P = [], H = max(.04, o.H * o.rise), K = clamp(o.kol), amp = o.W / NU * .36 * clamp(o.rise * 1.2), pz = -.32 * H;
  for (let i = 0; i <= NU; i++) {
    const u = i / NU, s = 1 - 2 * u, w = tepe(u), g0 = bell(u, .5, .135), g1 = bell(u, .13, .10) + bell(u, .87, .10);
    const hh = H * mix(.16 + .84 * w, .50 + .34 * g0 + .44 * g1, K), cc = clamp(mix(o.c * (1.12 - .85 * u) * (.35 + .75 * w), .16 + .16 * g0 + (.60 + .24 * o.flex) * g1, K));
    const fi = K * clamp(s * 2.1, -1, 1) * 1.38, tap = mix(1, .50, K), dx = sin(fi), dz = cos(fi), col = column(hh, cc, NV), gl = bell(u, .5, .14), sg = clamp(s * 4, -1, 1);
    P.push(col.map((p, j) => {
      const v = j / NV, a = col[max(0, j - 1)], b = col[min(NV, j + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, pl = (i % 2 ? 1 : -1) * (.14 + .86 * smooth(v, .10, .45)) * amp * (j % 2 ? 1 : .72), q = p[0] + (b[1] - a[1]) / l * pl;
      let x = -s * .5 * o.W * (1 - .26 * o.leg) * tap + dx * q + (1 - K) * ((j % 2 ? .30 : 0) * o.W / NU - (1 - u) * v * .09 * o.W), y = p[1] - (b[0] - a[0]) / l * pl, z = dz * q;
      x *= 1 + .09 * o.swell * sin(PI * min(1, v * 1.25)); z += .05 * H * o.swell * sin(PI * v);
      if (o.leg) y += o.leg * .36 * H * gl * (1 - v) ** 2.4;
      const yy = clamp(y / H); if (o.knee) x += sg * o.knee * .13 * H * sin(PI * clamp(yy / .55)); x += o.lean * H * yy ** 1.6;
      if (o.twist) { const n = 1 - .45 * min(1, abs(o.twist) / 2.2) * sin(PI * clamp(v * 1.3)), g = o.twist * smooth(v, .16, .60), X = x * n, Z = z - pz; x = X * cos(g) + Z * sin(g); z = pz - X * sin(g) + Z * cos(g); }
      if (o.bow && y > .28 * H) { const g = o.bow * smooth(y, .28 * H, .86 * H), Y = y - .28 * H, Z = z - pz; y = .28 * H + Y * cos(g) - Z * sin(g); z = pz + Z * cos(g) + Y * sin(g); }
      if (o.shiver) { const g = o.shiver * .028 * H * yy; x += g * sin(o.ph + v * 8 + u * 4); z += g * cos(o.ph * 1.1 + v * 7 - u * 5); }
      return [x, y, z];
    }));
  }
  return P;
}
const FAC = []; for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
  const a = [i, j], b = [i + 1, j], c = [i + 1, j + 1], d = [i, j + 1], h0 = j ? 1 : 0, h1 = j < NV - 1 ? 1 : 0, l = i ? 2 : 0, r = i < NU - 1 ? 2 : 0;
  (i + j) % 2 ? FAC.push([a, b, c, [h0, r, 3]], [a, c, d, [3, h1, l]]) : FAC.push([a, b, d, [h0, 3, l]], [b, c, d, [r, h1, 3]]);
}
let TON = null;
const tonlar = () => {
  if (TON) return TON; const P = bicim(DURUS), d = FAC.map((F, i) => V.dot(nrm(...[0, 1, 2].map(q => P[F[q][0]][F[q][1]])), LI) + (hash(i * 7.3) - .5) * .10);
  const s = [...d].sort((a, b) => a - b), l = [.20, .44, .70].map(q => s[floor(q * s.length)]); return TON = d.map(y => y < l[0] ? 0 : y < l[1] ? 1 : y < l[2] ? 2 : 3);
};
export function dalga(o0) {
  const o = { ...DURUS, ...o0 }, P = bicim(o), m = new Mesh(), T = tonlar(), H = max(.04, o.H * o.rise), F = face(), uv = F.uv;
  m.mat('cel').ex(.05); m.part();
  const tri = (A, B, C, n, col, ink, of) => { m.col(col).ink(ink); const k = mul(n, of || 0); m.f(m.v(add(A, k), n), m.v(add(B, k), n), m.v(add(C, k), n)); };
  FAC.forEach((G, q) => {
    const A = P[G[0][0]][G[0][1]], B = P[G[1][0]][G[1][1]], C = P[G[2][0]][G[2][1]], n = nrm(A, B, C), e = G[3], a = GL[e[1]], b = GL[e[2]], g = GL[e[0]], k = T[q];
    const at = (x, y, z) => [A[0] * x + B[0] * y + C[0] * z, A[1] * x + B[1] * y + C[1] * z, A[2] * x + B[2] * y + C[2] * z];
    const A1 = at(1 - b - g, b, g), B1 = at(a, 1 - a - g, g), C1 = at(a, b, 1 - a - b);
    tri(A1, B1, C1, n, TN[k], .85);
    const st = (p, r, r1, p1, kind) => { if (!kind) return; m.col(kind === 1 ? '#d2402f' : kind === 2 ? '#2f62c4' : '#8f9cc6').ink(.6); const w = m.v(p, n), x = m.v(r, n), y = m.v(r1, n), z = m.v(p1, n); m.f(w, x, y).f(w, y, z); };
    st(A, B, B1, A1, e[0]); st(B, C, C1, B1, e[1]); st(C, A, A1, C1, e[2]);
    const N = mul(n, -1); tri(A, B, C, N, TB[3 - k], .7, .02);
  });
  // the printed edge of the sheet runs along the foot: ANYTHING ANYWHERE, on the very same facets
  const vv = j => uv[1] + (uv[3] - uv[1]) * (1 - mix(16, 178, (j - 2) / 2) / F.H), uu = i => uv[0] + (uv[2] - uv[0]) * i / NU;
  FAC.forEach((G, q) => { const J = [G[0][1], G[1][1], G[2][1]]; if (min(...J) < 2 || max(...J) > 4) return; const R = [0, 1, 2].map(z => P[G[z][0]][G[z][1]]), n = nrm(...R); m.col(TN[T[q]]).ink(.5); m.f(...R.map((p, z) => m.v(add(p, mul(n, .016)), n, uu(G[z][0]), vv(G[z][1])))); });
  m.free();
  // paper foam: two rows of pinched claws on the lip
  const pen = (A, B, D, L, h) => { const M = lerp(A, B, .5), n0 = norm(cross(sub(B, A), D)), tip = add(add(M, mul(D, L)), [0, -L * .22, 0]), R = add(M, mul(n0, L * h)), a = nrm(A, R, tip), b = nrm(R, B, tip); m.part(); tri(A, R, tip, a, '#fffcf4', .8); tri(R, B, tip, b, '#d9d6e2', .8); tri(A, tip, R, mul(a, -1), '#e9dfc8', .6, .01); tri(R, tip, B, mul(b, -1), '#cfc4b0', .6, .01); m.free(); };
  const lip = (x, j) => { const i = min(NU - 1, floor(x)); return lerp(P[i][j], P[i + 1][j], x - i); };
  for (let r = 0; r < 2; r++) for (let k = 0; k < NU * 2; k++) {
    const x = (k + (r ? .5 : 0)) / 2; if (x + .52 > NU) continue; const u = x / NU, w = mix(tepe(u), .25 + .8 * (bell(u, .5, .13) + bell(u, .13, .1) + bell(u, .87, .1)), clamp(o.kol)), j = NV - r, A = lip(x, j), B = lip(x + .52, j), Q = lip(x + .25, NV - 2), D = norm(add(sub(lerp(A, B, .5), Q), mul([hash(k * 3 + r) - .5, 0, hash(k * 5 + r) - .5], .04 * H)));
    pen(A, B, D, H * (.045 + .085 * w) * (.65 + .7 * hash(k * 2.7 + r * 31)) * (.35 + .65 * clamp(o.c + o.kol)), .24);
  }
  // the frill: an accordion ruff of paper foam that springs out along the lip
  if (o.frill > .02) for (let r = 0; r < 2; r++) {
    const n4 = NU * 4, E = [], G = []; for (let k = 0; k <= n4; k++) { const x = min(NU - 1e-6, k / 4), u = x / NU, w = tepe(u), A = lip(x, NV - 1 - r), Q = lip(x, NV - 3 - r), up = norm(add(norm(sub(A, Q)), [0, .55 + r * .5, .25])), sd = (k % 2 ? 1 : -1) * .055 * H * w; const L = H * (.13 - .03 * r) * w * o.frill * (k % 2 ? 1.12 : .86) * (.86 + .28 * hash(k * 1.7 + r * 9)); E.push(add(A, [sd * .3, 0, 0])); G.push(add(add(A, mul(up, L)), [sd, 0, sd * .5])); }
    m.part(); for (let k = 0; k < n4; k++) { const a = E[k], b = E[k + 1], c = G[k + 1], d = G[k], n = nrm(a, b, c), cl = k % 2 ? '#fffdf6' : '#cddcea'; tri(a, b, c, n, cl, .9); tri(a, c, d, n, cl, .9); const t = lerp(d, c, .5), T2 = add(t, mul(norm(sub(t, lerp(a, b, .5))), H * .028 * tepe(k / n4))); tri(d, c, T2, n, k % 2 ? '#ffffff' : '#e2ebf3', .9); } m.free();
  }
  if (o.flag > .02) { // one small white corner, held up like a flag on a zigzag arm of paper
    const q = max(1, H / 2.4), C = P[NU - 2][NV], k = o.flag * q, n = 9, Z = []; for (let i = 0; i <= n; i++) Z.push(add(C, [((i % 2 ? .075 : -.075) + .22 * i / n) * q, 1.75 * k * i / n, (i % 2 ? .05 : -.05) * q]));
    m.part(); for (let i = 0; i < n; i++) { const a = Z[i], b = Z[i + 1], w = [.03 * q, 0, .10 * q], n1 = norm(cross(sub(b, a), w)), cl = i % 2 ? '#fffaf0' : '#d9d6e2'; tri(sub(a, w), add(a, w), add(b, w), n1, cl, 1); tri(sub(a, w), add(b, w), sub(b, w), n1, cl, 1); } m.free();
    const top = Z[n], S = 8, g = [], K1 = min(1, o.flag); for (let i = 0; i <= S; i++) { const x = i / S, wv = .13 * x * sin(o.t * 15 - x * 5) * q; g.push([add(top, [1.05 * x * K1 * q, -.06 * x * q + wv * .5, wv]), add(top, [1.05 * x * K1 * q, (-.68 * K1 - .10 * x) * q + wv * .4, wv + .04])]); }
    const c0 = m.C.length; m.part(); for (let i = 0; i < S; i++) { const [a, d] = g[i], [b, c] = g[i + 1], n1 = nrm(d, c, b), cl = i === 2 ? '#f0c9c4' : i === 5 ? '#c9d6f0' : '#ffffff'; tri(d, c, b, n1, cl, 1.2); tri(d, b, a, n1, cl, 1.2); } m.free(); for (let i = c0 + 3; i < m.C.length; i += 4) m.C[i] = GLOW; /* the flag stays white in the shade */
  }
  m.P0 = P; return m;
}

// ---------------------------------------------------------------- water round things
export function etek(foot, su, t, { seed = 0, k = 1, r = 3 } = {}) { // foam strokes round a foot line [[x,z]..]
  const m = new Mesh(), n = foot.length - 1, a = foot[0], b = foot[n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, ax = (b[0] - a[0]) / l, az = (b[1] - a[1]) / l;
  for (let q = 0; q < r; q++) for (const sg of [1, -1]) {
    let P = []; const flush = () => { if (P.length > 2) { const w0 = (.17 - .035 * q) * k * (.8 + .5 * hash(P.length + q * 3 + seed)); serit(m, P, u => w0 * max(0, sin(PI * clamp(u * .96 + .02))) ** .6, [0, 1, 0], '#ffffff', { mat: 'water', c: [255, 0, 0], ink: .5 }); } P = []; };
    for (let i = -2; i <= n * 2 + 2; i++) { const x = clamp(i / 2, 0, n), i0 = min(n - 1, floor(x)), p = [mix(foot[i0][0], foot[i0 + 1][0], x - i0), mix(foot[i0][1], foot[i0 + 1][1], x - i0)], ov = (i / 2 - x) * .7, d = sg * ((.30 + q * .62) * k + (f2(i * .37 + q * 9 + seed, t * .8 + sg * 3) - .5) * .8); if (f2(i * .29 + q * 5 + seed * 2, t * .5 + 7 * sg) < .30 + q * .07) { flush(); continue; } const X = p[0] - az * d + ax * ov, Z = p[1] + ax * d + az * ov; P.push([X, su(X, Z) + .05, Z]); }
    flush();
  }
  return m;
}
export function sicrama(T, { at, r = 1, v = 9, out = 3, n = 40, g = 9.8, w = .06, eye = [0, 3, 0], seed = 0, dur = 1.6, col = '#ffffff', alt = '#9cc9d6', tac = 1, near = 2.6 } = {}) {
  if (T <= 0 || T >= dur) return null; const m = new Mesh(), R = rng(seed + 5), fade = 1 - smooth(T, dur * .5, dur), yk = p => V.dist(p, eye) < near;
  const hh = tac * max(0, .46 * v * T * (1 - T / (.72 * dur))); // the crown: a torn ring of white water, two layers
  if (hh > .05) for (const L of [1, 0]) { const N = Math.max(9, Math.round(TAU * (r + .4 * out) / .5)) * 2, rb = r + out * .55 * T + (L ? .10 : 0); m.mat('cel').col(L ? alt : col).ink(.8).ex(.25).part(); let a0 = 0, b0 = 0; for (let i = 0; i <= N; i++) { const q = i % N, a = q / N * TAU, h = hh * (q % 2 ? .30 : 1) * (.45 + .8 * hash(q * 3.7 + seed)) * (L ? 1.12 : 1), rt = rb + .42 * h, y0 = at[1] - .25, A = m.v([at[0] + cos(a) * rb, y0, at[2] + sin(a) * rb], [cos(a), .3, sin(a)]), Bt = m.v([at[0] + cos(a) * rt, at[1] + h, at[2] + sin(a) * rt], [cos(a), .5, sin(a)]); if (i) m.f(a0, A, Bt).f(a0, Bt, b0); a0 = A; b0 = Bt; } m.free(); }
  for (let i = 0; i < n; i++) { // jets: round head, long thin tail
    const a = (i + R() * .9) / n * TAU, h = .40 + .60 * R(), o = out * (.4 + .8 * R()), vy = v * h, ln = .13 + .16 * R(), ph = R(), P = [];
    for (let s = 0; s <= 8; s++) { const q = T - s / 8 * ln; if (q <= 0) break; const y = at[1] + vy * q - .5 * g * q * q; if (y < at[1] - .4) continue; P.push([at[0] + cos(a) * (r + o * q), y, at[2] + sin(a) * (r + o * q)]); }
    if (P.length < 4 || yk(P[0])) continue; const W = w * (.45 + .9 * ph) * (.25 + .75 * fade), f = u => W * (u < .16 ? Math.sqrt(u / .16 + .02) : max(0, 1 - (u - .16) / .84) ** 1.25), K = norm(sub(eye, P[0]));
    serit(m, P.map(p => sub(p, mul(K, .03))), u => f(u) * 1.5 + .008, K, alt, { ink: .7 }); serit(m, P, f, K, col, { ink: .35 });
  }
  m.mat('cel').ink(.5).ex(.4).col(col);
  for (let i = 0; i < n * 3; i++) { const a = R() * TAU, vy = v * (.30 + .85 * R()), o = out * (.6 + 1.5 * R()), y = at[1] + vy * T - .5 * g * T * T, s = w * (.22 + .5 * R() * R()) * fade, p = [at[0] + cos(a) * (r + o * T), y, at[2] + sin(a) * (r + o * T)]; if (y < at[1] - .3 || s < .003 || yk(p)) continue; m.at(...p, q => q.ell(s, s * 1.5, s, 6, 4)); }
  return m.I.length ? m : null;
}
export const damla = () => { const m = new Mesh(); m.col('#eaf7f8').mat('cel').ex(.6).ink(.5); m.ell(1, 1.5, 1, 7, 5); return m; };
// falling drops from points [[x,y,z,floorY]..]; per = seconds between two drops of one point
export function damlat(t, pts, { per = 1.1, r = .016, seed = 0 } = {}) {
  const L = []; pts.forEach((p, i) => {
    const q = per * (.6 + .9 * hash(i * 3.1 + seed)), a = ((t / q + hash(i * 7.7 + seed)) % 1) * q, hang = .34 * q, f = a - hang, y = f < 0 ? p[1] - r * 1.2 : p[1] - 4.9 * f * f, s = f < 0 ? smooth(a, 0, hang) : 1;
    if (y < p[3]) { const e = p[3] - y; if (e < .5) for (let k = 0; k < 4; k++) { const b = k * 1.7 + i, d = e * .24; L.push({ M: M4.chain(M4.t(p[0] + cos(b) * d, p[3] + .02 + .07 * sin(PI * e / .5), p[2] + sin(b) * d), M4.s(r * .5, r * .4, r * .5)) }); } return; }
    L.push({ M: M4.chain(M4.t(p[0], y, p[2]), M4.s(r * s, r * s * (f < 0 ? 1.1 : 1 + min(2.2, f * 6)), r * s)) });
  });
  return L.length ? L : GIZLI();
}
export function akan(t, list) { // water running off the edge of the deck: [x, z, side, width]
  const m = new Mesh(); for (const [x, z, sg, w, y0 = 2.12] of list) for (const L of [1, 0]) {
    let P = []; const fl = () => { if (P.length > 2) serit(m, P, u => w * (L ? 1.5 : 1) * (.55 + .45 * sin(u * 9 + z)) * max(0, sin(PI * clamp(.06 + u * .9))) ** .4 + .003, [sg, .1, .35], L ? '#86b8c6' : '#f3fbfb', { ink: L ? .7 : .4, ex: .4 }); P = []; };
    for (let i = 0; i <= 16; i++) { const h = i / 16 * y0; if (f2(z * 3.7 + 5, h * 1.7 - t * 4.5 + z) < .34) { fl(); continue; } P.push([x + sg * (.03 + .16 * Math.sqrt(h) + (L ? -.02 : 0)), y0 - h, z + .03 * sin(h * 5 + z * 9 - t * 9)]); } fl();
  } return m;
}
export function birikinti(list) { // puddles that mirror the sky: [x, z, r]
  const m = new Mesh(); list.forEach(([x, z, r], q) => { const n = 26, R = a => r * (.66 + .5 * f2(cos(a) * 1.3 + q * 5, sin(a) * 1.3 + q * 3)), ring = (k, dy, col, ink, ex) => { m.mat('cel').col(col).ink(ink).ex(ex).part(); const c = m.v([x, dy, z], [0, 1, 0]); let p = 0, f = 0; for (let i = 0; i <= n; i++) { const a = i / n * TAU, s = R(a) * k, v = m.v([x + cos(a) * s * 1.5, dy, z + sin(a) * s], [0, 1, 0]); if (i) m.f(c, p, v); else f = v; p = v; } m.free(); };
    ring(1.07, .004, '#54524f', .3, .2); ring(1, .008, '#5f97b8', .6, .22); ring(.60, .011, '#83b6cf', 0, .22);
    for (let k = 0; k < 2; k++) { const a0 = 2 + k * 2.4 + q, P = []; for (let i = 0; i <= 8; i++) { const a = a0 + i * .13, s = R(a) * .80; P.push([x + cos(a) * s * 1.5, .015, z + sin(a) * s]); } serit(m, P, u => .016 * r / .4 * max(0, sin(PI * u)), [0, 1, 0], '#ffffff', { ink: 0, ex: 1 }); } }); return m;
}

// ---------------------------------------------------------------- props
const RAKAM = { 9: [[[.80, .70], [.56, .98], [.20, .76], [.44, .50], [.80, .70], [.74, .34], [.42, .02]]], 5: [[[.80, .95], [.55, .94], [.30, .93]], [[.30, .93], [.25, .57], [.54, .64], [.80, .34], [.52, .02], [.16, .13]]], 1: [[[.22, .72], [.42, .84], [.56, .97]], [[.56, .97], [.55, .5], [.56, .02]]], 0: [[[.52, .98], [.17, .72], [.18, .27], [.50, .02], [.83, .28], [.82, .73], [.52, .98]]], '.': [[[.14, .07], [.21, .05], [.28, .07]]] }, GEN = { 9: 1, 5: .98, 1: .74, 0: 1.02, '.': .42 };
// a score card: thick cardboard, hand painted digits on both sides; islak = the ink runs and the board sags
export function kart(no, { renk = '#23283a', islak = 0, seed = 0 } = {}) {
  const m = new Mesh(), W = .56, B = .40, D = .013, w = [...no].reduce((a, c) => a + GEN[c], 0), h = min(.31, .47 / w), y0 = -h / 2 + (islak ? .02 : 0);
  { const E = [], nx = 10, ny = 7; for (let i = 0; i < nx; i++) E.push([(i / nx - .5) * W, -B / 2, 0, -1]); for (let j = 0; j < ny; j++) E.push([W / 2, (j / ny - .5) * B, 1, 0]); for (let i = nx; i > 0; i--) E.push([(i / nx - .5) * W, B / 2, 0, 1]); for (let j = ny; j > 0; j--) E.push([-W / 2, (j / ny - .5) * B, -1, 0]);
    m.mat('cel').col(islak ? '#8f6b41' : '#c49a62').ink(1).ex(.05).part(); E.forEach((e, i) => { const f = E[(i + 1) % E.length], n = [e[2], e[3], 0], z = D / 2; m.f(m.v([e[0], e[1], -z], n), m.v([f[0], f[1], -z], n), m.v([f[0], f[1], z], n)).f(m.v([e[0], e[1], -z], n), m.v([f[0], f[1], z], n), m.v([e[0], e[1], z], n)); }); m.free(); }
  for (const sg of [1, -1]) {
    const z = sg * (D / 2 + .0004), F = (x, y, dz) => [x * sg, y, z + sg * (dz || 0)], n = [0, 0, sg];
    m.part(); const nx = 10, ny = 7; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const c = (a, b) => F((a / nx - .5) * W, (b / ny - .5) * B), wet = islak ? f2(i * .5 + seed, j * .6 + sg) : 0; m.col(islak ? (wet > .55 ? '#cdbd9c' : wet > .42 ? '#d9cbad' : '#e4d8bd') : '#fdf7e8').ink(.5).ex(islak ? .5 : .05); m.f(...[[i, j], [i + 1, j], [i + 1, j + 1]].map(q => m.v(c(...q), n))).f(...[[i, j], [i + 1, j + 1], [i, j + 1]].map(q => m.v(c(...q), n))); } m.free();
    const e = .026, ed = [[-W / 2 + e, -B / 2 + e], [W / 2 - e, -B / 2 + e], [W / 2 - e, B / 2 - e], [-W / 2 + e, B / 2 - e]]; for (let i = 0; i < 4; i++) { const a = ed[i], b = ed[(i + 1) % 4]; serit(m, [0, .33, .66, 1].map((u, k) => F(mix(a[0], b[0], u) + (hash(i + k) - .5) * .004, mix(a[1], b[1], u) + (hash(i * 3 + k) - .5) * .004, .001)), () => .0032, n, renk, { ink: 0 }); }
    let x = -w * h / 2; for (const c of no) {
      RAKAM[c].forEach((S, si) => { const P = egri(S.map(p => F(x + p[0] * h * .92, y0 + p[1] * h, .002)), 7), w0 = h * (c === '.' ? .085 : .088); serit(m, P, u => w0 * (.86 + .22 * sin(u * 5 + seed + si)) * (u < .04 || u > .97 ? .7 : 1), n, renk, { ink: 0, ex: .2 });
        if (islak) P.forEach((p, i) => { if (i % 3 || hash(i * 3.3 + si + seed + x) < .30) return; const L = .03 + .17 * hash(i * 5.1 + seed + x * 7), Q = [0, .3, .7, 1].map(u => [p[0] + .004 * sin(u * 7 + i), max(-B / 2 + .012, p[1] - L * u), p[2] + sg * .0006]); serit(m, Q, u => .0065 * (1 - .45 * u) * (.7 + .6 * hash(i)), n, i % 2 ? renk : '#6d6a78', { ink: 0, ex: .4 }); }); });
      x += GEN[c] * h;
    }
  }
  if (islak) m.warp((x, y, z) => { const q = max(0, y + .10), k = abs(x) / .28; return [x * (1 - .10 * q), y - .30 * q * k * k - .12 * q * q, z + 1.15 * q * q * (.5 + k * k) - .02]; }); return m;
}
export function telefon() { const m = new Mesh(); m.mat('cel').col('#20242e').ink(1).ex(.5).at(0, -.078, 0, q => q.box(.077, .156, .0095, .006)); m.col('#2c3240').at(.0, .032, .0052, q => q.box(.060, .036, .004, .003)); for (const [x, y] of [[-.016, .058], [.016, .058], [-.016, .042]]) { m.col('#0c0e14').ex(.9).at(x, y, .010, q => q.ell(.0085, .0085, .003, 9, 5)); } m.col('#ffe9a8').mat('glow').at(.016, .042, .010, q => q.ell(.004, .004, .002, 6, 4)); m.mat('glow').col('#a8dcee').ink(.3).part(); const n = [0, 0, -1], z = -.0056, q = (x0, y0, x1, y1, c, d) => { m.col(c); m.f(m.v([x0, y0, z - d], n), m.v([x1, y0, z - d], n), m.v([x1, y1, z - d], n)).f(m.v([x0, y0, z - d], n), m.v([x1, y1, z - d], n), m.v([x0, y1, z - d], n)); }; q(-.034, -.070, .034, .070, '#a9dff0', 0); q(-.034, -.070, .034, -.02, '#2f8ea6', .0004); q(-.018, -.03, .012, .036, '#fffaf0', .0008); m.free(); return m; }
export function flasT(k) { const m = new Mesh(); m.mat('glow').col('#ffffff').ink(0); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, L = (i % 2 ? .10 : .30) * k; serit(m, [[0, 0, 0], [cos(a) * L * .5, sin(a) * L * .5, 0], [cos(a) * L, sin(a) * L, 0]], u => .022 * k * (1 - u), [0, 0, 1], '#fffdf0', { mat: 'glow', ink: 0 }); } m.at(0, 0, 0, q => q.ell(.035 * k, .035 * k, .01, 8, 5)); return m; }
export function gazete() { const m = new Mesh(); for (const sg of [1, -1]) { const S = [sg * .30, 0, .10], n = norm([-sg * .1, 0, .3]), at = (x, y, d) => [S[0] * x, y, S[2] * x + d], Q = (x0, y0, x1, y1, c, d) => { m.col(c); m.f(m.v(at(x0, y0, d), n), m.v(at(x1, y0, d), n), m.v(at(x1, y1, d), n)).f(m.v(at(x0, y0, d), n), m.v(at(x1, y1, d), n), m.v(at(x0, y1, d), n)); }; m.mat('cel').ink(1).ex(0).part(); Q(0, 0, 1, .44, '#f1ead6', 0); Q(0, 0, 1, .44, '#e2d9c2', -.004); m.ink(0); for (const d of [.003, -.007]) { Q(.08, .36, .92, .41, '#2a2c34', d); Q(.08, .20, .46, .335, '#8b97a4', d); for (let i = 0; i < 9; i++) for (const x of [.08, .54]) { const y = .30 - i * .030; if (x < .1 && y > .18) continue; Q(x, y, x + .38 * (.8 + .2 * hash(i + x)), y + .012, '#8d8a84', d); } } m.free(); } return m; }
// two fish crates, .62 high, for a child who wants to see
export function kasalar() { const m = new Mesh(), C = ['#cf9f62', '#b98850', '#d9b077', '#a97843']; const K = (y, a, x, sd) => { m.push().t(x, y, 0).ry(a); const W = .68, D = .48, H = .30; m.mat('cel').ex(.05).col('#3b2a1c').ink(.6).at(0, .02, 0, q => q.box(W - .06, H - .04, D - .06, .004)); for (let i = 0; i < 3; i++) for (const sg of [1, -1]) { const y1 = .012 + i * .096; m.col(C[(i + sd) % 4]).ink(1).at((hash(i + sd) - .5) * .01, y1, sg * D / 2, q => q.box(W, .078, .018, .004)); m.col(C[(i + sd + 1) % 4]).at(sg * W / 2, y1, 0, q => q.box(.018, .078, D, .004)); } for (const sx of [1, -1]) for (const sz of [1, -1]) m.col('#8d6238').at(sx * (W / 2 - .03), 0, sz * (D / 2 - .03), q => q.box(.04, H, .04, .004)); for (let i = 0; i < 4; i++) m.col(C[(i * 3 + sd) % 4]).at(0, H - .004, (i - 1.5) * D / 4, q => q.box(W + .01, .018, D / 4 - .012, .004)); for (const sg of [1, -1]) { m.col('#f4ecd8').ink(.6).at(-.12, .115, sg * (D / 2 + .010), q => q.box(.20, .085, .004, .002)); for (let i = 0; i < 3; i++) m.col('#2b4f7a').ink(0).at(-.12 + (i - 1) * .055, .135, sg * (D / 2 + .013), q => q.box(.034, .045 - i % 2 * .015, .003, .001)); for (const nx of [-.31, .31]) for (let i = 0; i < 3; i++) m.col('#4a4d55').ink(0).at(nx, .05 + i * .096, sg * (D / 2 + .010), q => q.ell(.006, .006, .004, 6, 4)); } m.pop(); }; K(0, .11, 0, 0); K(.315, -.17, .02, 2); m.push().t(.30, .30, .20).ry(.5).rz(-1.0); m.add(balik({ L: .34 })); m.pop(); return m; }
// umbrella, handle at the origin, e: 0 shut .. 1 open
export function semsiye(e, { col = '#c9382c', alt = '#e8604c', ters = 0 } = {}) { const m = new Mesh(), n = 8, y0 = .92, R = mix(.045, .56, e) * (ters ? .8 : 1), h = ters ? .34 : mix(-.62, -.17, e); m.mat('cel').col('#6b4a2e').ink(1).ex(.3).tube([[0, -.06, 0], [0, y0 + .06, 0]], .009, 6); m.col('#3a2a1c').tube(egri([[0, .02, 0], [0, -.09, 0], [.035, -.125, 0], [.07, -.09, 0]], 4), .013, 7);
  for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, p = (a, v, k) => { const r = R * sin(v * PI / 2) * k, y = y0 + h * (1 - cos(v * PI / 2)) - (1 - k) * .3 * v; return [cos(a) * r, y, sin(a) * r]; }; m.col(i % 2 ? col : alt).ink(1).ex(.25).part(); const V0 = []; for (let j = 0; j <= 6; j++) for (let q = 0; q <= 4; q++) { const v = j / 6, a = mix(a0, a1, q / 4), sag = 1 - .10 * sin(PI * q / 4) * v, P = p(a, v, sag); V0.push(m.v(P, norm([cos(a) * v, 1.1 - v * .7, sin(a) * v]))); } for (let j = 0; j < 6; j++) for (let q = 0; q < 4; q++) { const s = j * 5 + q; m.f(V0[s], V0[s + 1], V0[s + 6]).f(V0[s], V0[s + 6], V0[s + 5]); } m.free(); m.col('#d9d4c8').tube([p(a0, .1, .98), p(a0, .55, .98), p(a0, 1, .98)].map(q => [q[0], q[1] - .008, q[2]]), .004, 4); } return m; }
// a mackerel, nose at +x, belly down; bend = the tail swings
export function balik({ L = .42, sirt = '#2b6f80', bar = '#173f4d', yan = '#d7e8ea', karin = '#fdf3ec', bend = 0 } = {}) {
  const m = new Mesh(), nu = 26, nv = 18, hy = u => L * (.012 + .118 * max(0, sin(PI * u ** .62)) ** .85 * (1 - .30 * u)), cx = u => L * (.5 - u), cz = u => bend * L * .55 * u * u, V0 = []; m.mat('cel').ink(1).ex(.55).part();
  for (let i = 0; i <= nu; i++) { const u = i / nu * .94 + .001, h = hy(u); for (let j = 0; j <= nv; j++) { const a = j / nv * TAU, c = cos(a), s = sin(a); const y = c * h, z = s * h * .56, br = c > .28 && sin(u * 62 + c * 3.4) > .15; m.col(c > .22 ? (br ? bar : sirt) : c > -.42 ? yan : karin); V0.push(m.v([cx(u), y, z + cz(u)], norm([(u - .4) * .3, c, s * 1.5]))); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; m.f(V0[a], V0[a + 1], V0[a + nv + 2]).f(V0[a], V0[a + nv + 2], V0[a + nv + 1]); } m.free();
  const fin = (P, c) => { m.part().col(c).ex(.3); const n = nrm(P[0], P[1], P[2]); for (let i = 1; i < P.length - 1; i++) m.f(m.v(P[0], n), m.v(P[i], n), m.v(P[i + 1], n)); m.free(); }, X = u => cx(u), Zt = cz(.94);
  fin([[X(.92), 0, Zt], [X(1.04), .10 * L, Zt * 1.25], [X(1.14), .20 * L, Zt * 1.6], [X(1.02), .01 * L, Zt * 1.2]], bar); fin([[X(.92), 0, Zt], [X(1.02), -.01 * L, Zt * 1.2], [X(1.13), -.19 * L, Zt * 1.6], [X(1.03), -.09 * L, Zt * 1.25]], sirt);
  fin([[X(.30), hy(.30) * .92, cz(.3)], [X(.34), hy(.3) + .085 * L, cz(.34)], [X(.40), hy(.4) + .05 * L, cz(.4)], [X(.46), hy(.46) * .9, cz(.46)]], bar); fin([[X(.62), hy(.62) * .9, cz(.62)], [X(.67), hy(.67) + .045 * L, cz(.67)], [X(.76), hy(.76) * .9, cz(.76)]], bar); fin([[X(.60), -hy(.60) * .9, cz(.6)], [X(.68), -hy(.66) - .045 * L, cz(.66)], [X(.74), -hy(.74) * .9, cz(.74)]], yan);
  for (const sg of [1, -1]) { const h = hy(.10) * .56; fin([[X(.25), -.01 * L, sg * hy(.25) * .56 * .98], [X(.37), -.055 * L, sg * (hy(.3) * .56 + .035 * L)], [X(.40), .0, sg * (hy(.3) * .56 + .02 * L)]], sirt); m.col('#fbf3dc').ex(.8).ink(1).at(X(.10), hy(.10) * .22, sg * h * .80, q => q.ell(.026 * L, .026 * L, .012 * L, 10, 6)); m.col('#10151c').ex(1).at(X(.097), hy(.10) * .24, sg * (h * .80 + .008 * L), q => q.ell(.014 * L, .015 * L, .008 * L, 8, 5)); serit(m, [[X(.19), hy(.19) * .7, sg * hy(.19) * .42], [X(.215), 0, sg * hy(.21) * .575], [X(.19), -hy(.19) * .7, sg * hy(.19) * .42]], () => .004 * L, [0, 0, sg], bar, { ink: 0 }); } return m;
}
// a clinker rowing boat, 4.4 m, bow at +x, water line at y = 0
export function sandal() {
  const m = new Mesh(), L = 4.4, S = 14, K = 6, by = u => .80 * max(0, sin(PI * mix(.10, 1, u) ** .8)) ** .55, sheer = u => .46 + .34 * (2 * u - .8) ** 2 * .7, keel = u => -.16 + .30 * max(0, u - .74) ** 1.4 * 4, P = (u, k, sg, o) => { const v = k / K, b = by(u) * Math.sin(v * PI / 2) ** .75, y = mix(keel(u), sheer(u), 1 - Math.cos(v * PI / 2) ** 1.1); return [(u - .5) * L, y, sg * (b + o)]; };
  const cs = ['#8f2f26', '#8f2f26', '#f0e8d4', '#f0e8d4', '#f0e8d4', '#2f7f95'];
  for (const sg of [1, -1]) for (let k = 0; k < K; k++) for (const inn of [0, 1]) { m.mat('cel').col(inn ? (k % 2 ? '#9a6a3e' : '#8a5c34') : cs[k]).ink(inn ? .7 : 1).ex(inn ? .05 : .25).part(); let a, b; for (let i = 0; i <= S; i++) { const u = i / S, o = inn ? -.025 : 0, p = P(u, k, sg, o + (inn ? 0 : .030)), q = P(u, k + 1.04 > K ? K : k + 1.04, sg, o), n = mul(norm([0, -.35, sg]), inn ? -1 : 1), x = m.v(p, n), y = m.v(q, n); if (i) m.f(a, b, x).f(x, b, y); a = x; b = y; } m.free(); }
  m.mat('cel').col('#6b4426').ink(1).ex(.2); for (const sg of [1, -1]) m.tube(Array.from({ length: S + 1 }, (_, i) => add(P(i / S, K, sg, .01), [0, .015, 0])), .034, 6); m.tube([[L / 2 - .02, keel(1) - .05, 0], [L / 2 + .05, .3, 0], [L / 2 + .06, sheer(1) + .10, 0]], .045, 6); m.col('#7d5230').at(-L / 2 + .02, .0, 0, q => q.box(.05, sheer(0), by(0) * 2, .01));
  for (const u of [.18, .44, .70]) m.col('#b98a55').at((u - .5) * L, .20, 0, q => q.box(.24, .035, by(u) * 1.9, .008)); for (let i = 1; i < 9; i++) for (const sg of [1, -1]) m.col('#6f4a2b').ink(.7).tube([.6, 2, 3.6, 5.8].map(k => P(i / 9.5, k, sg, -.05)), .016, 4);
  for (const sg of [1, -1]) { m.col('#d9b684').ink(1).tube([[-.45, .52, sg * .35], [-.75, .50, sg * 1.0], [-1.15, .20, sg * 2.15]], .022, 6); m.col('#2f7f95').at(-1.22, .10, sg * 2.35, q => { q.ry(-sg * .33).rz(.18).box(.13, .025, .55, .008); }); } return m;
}
// seaweed thrown over something: strands hang from a point p, spread r
export function yosun(m, p, { n = 9, L = .6, r = .06, seed = 0, eye = [0, 0, 1], sal = 0 } = {}) { const C = ['#24502f', '#3b6d36', '#62833a', '#2f6147', '#7c9444']; for (let i = 0; i < n; i++) { const a = hash(i * 3.1 + seed) * TAU, l = L * (.35 + .75 * hash(i * 5.7 + seed)), k = 9, P = []; for (let j = 0; j <= k; j++) { const v = j / k, o = r * (1 + .35 * sin(v * 3)); P.push([p[0] + cos(a) * o + .035 * sin(v * 7 + i) + sal * v * v * .1, p[1] + .05 * sin(v * PI * 1.1) * (v < .3 ? 1 : 0) - l * v, p[2] + sin(a) * o + .03 * cos(v * 6 + i * 2)]); } const w0 = .016 + .022 * hash(i * 2.3 + seed); serit(m, P, u => w0 * (.55 + .45 * abs(sin(u * 13 + i))) * (1 - .6 * u * u) * (u < .05 ? .6 : 1), norm(add(eye, [cos(a) * .5, .1, sin(a) * .5])), C[i % 5], { arka: C[(i + 2) % 5], ink: .7, ex: .45 }); if (i % 2) for (let q = 0; q < 3; q++) { const b = P[2 + q * 2]; m.col(C[(i + q) % 5]).ex(.5).ink(.6).at(b[0] + w0, b[1], b[2], x => x.ell(.011, .014, .011, 6, 4)); } } return m; }
// the mountain far behind the town: ridges, snow, a cloud collar
export function uzakdag() { const m = new Mesh(), nx = 86, nz = 26, rd = (x, z) => 1 - abs(2 * f2(x, z) - 1), Hh = (x, z) => { const d = hypot(x / 760, z / 620), k = max(0, 1 - d) ** 1.25, e = max(0, 1 - hypot((x + 520) / 520, (z + 80) / 480)) ** 1.2 * .52, g = max(0, 1 - hypot((x - 640) / 560, (z - 40) / 500)) ** 1.2 * .44; return 860 * max(k, e, g) * (.74 + .34 * rd(x * .0052 + 3, z * .0052)) + 70 * (rd(x * .014, z * .014 + 9) - .5) * min(1, k * 3 + e + g); }, G = [], nn = (x, z) => norm([Hh(x - 14, z) - Hh(x + 14, z), 28, Hh(x, z - 14) - Hh(x, z + 14)]); m.mat('cel').ink(.7).ex(0).part();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - .5) * 2500, z = (j / nz - .5) * 1200, h = Hh(x, z), n = nn(x, z), s = h - 350 - 190 * (f2(x * .011, z * .011 + 4) - .5) * 2 - 130 * (1 - n[1]); m.col(s > 0 ? (n[0] > .1 ? '#fffdf7' : '#dfe9f4') : h > 190 + 90 * f2(x * .02, z * .02) ? (n[0] > .1 ? '#9fa3b8' : '#7c86a3') : '#6f9a92'); G.push(m.v([x, h, z], n)); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; m.f(G[a], G[a + 1], G[a + nx + 2]).f(G[a], G[a + nx + 2], G[a + nx + 1]); } m.free(); return m; }
// the edge of a very big shadow: local +z is the way it travels
export function golgeKenar() { const m = new Mesh(), n = 90; m.mat('cel').col('#444444').ink(0).part(); let a, b; for (let i = 0; i <= n; i++) { const x = (i / n - .5) * 520, z = 5.5 * (f2(x * .11 + 3, 1) - .5) * 2 + 1.3 * sin(x * .9), p = m.v([x, 0, z], [0, 1, 0]), q = m.v([x, 0, -420], [0, 1, 0]); if (i) m.f(a, b, p).f(p, b, q); a = p; b = q; } m.free(); return m; }
// ---------------------------------------------------------------- the sheet as wet laundry over a lamp arm (arm along x, y = 0)
let WET = null; // the printed side after the sea: the same drawing, stained, the letters running
export function islakYuz() {
  if (WET) return WET; const F = face(), w = 1008, h = 720, S = ATLAS.S; return WET = ATLAS.draw(w, h, g => {
    g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, w, h); const sx = F.uv[0] * S, sy = F.uv[1] * S, up = 96; g.globalAlpha = .82; g.drawImage(g.canvas, sx, sy, F.W, F.H, 0, -up, w, h); g.globalAlpha = 1; g.fillStyle = '#e9e2d2'; g.fillRect(0, h - up, w, up);
    for (let i = 0; i < 26; i++) { const x = hash(i * 3.1) * w, y = hash(i * 5.3) * h, r = 30 + 90 * hash(i * 7.9); g.globalAlpha = .10; g.fillStyle = i % 2 ? '#9c8f74' : '#8fb0b8'; g.beginPath(); g.ellipse(x, y, r * 1.3, r, i, 0, 7); g.fill(); g.globalAlpha = .22; g.strokeStyle = '#a8977a'; g.lineWidth = 2.2; g.stroke(); }
    for (let i = 0; i < 74; i++) { const x = 34 + hash(i * 2.3) * (w - 68), y = h - up - 34 - 50 * hash(i * 4.1), L = 40 + 130 * hash(i * 6.7), q = 2 + 6 * hash(i * 8.3); g.globalAlpha = .20 + .34 * hash(i); const G = g.createLinearGradient(0, y, 0, y + L); G.addColorStop(0, '#20222c'); G.addColorStop(1, 'rgba(60,70,110,0)'); g.fillStyle = G; g.beginPath(); g.moveTo(x - q, y); g.lineTo(x + q, y); g.lineTo(x + q * .4 + 3, y + L); g.lineTo(x - q * .4 + 3, y + L); g.fill(); } g.globalAlpha = 1;
  });
}
export function camasir({ kay = 0, sik = 0, bas = 0, sal = 1, t = 0 } = {}) {
  const m = new Mesh(), uv = islakYuz(), nu = 44, nv = 36, B = .56 - kay, L = 1.62, W = .98;
  const p = (a, s) => {
    const d = s * L - B, q = abs(d), sg = d >= 0 ? 1 : -1, k = smooth(q, .03, .55), ov = max(0, abs(a) * W - .30), sa = a < 0 ? -1 : 1, sw = sal * k * (.030 * sin(t * 1.7 + a * 1.3) + .012 * sin(t * 3.9 + a * 4));
    let x = a * W * (1 - .16 * k) - sa * .42 * ov ** 1.6, y = .058 - max(0, q - .035) * (1 - .05 * sin(a * 6)) - 1.02 * ov ** 1.22, z = sg * (.070 * smooth(q, 0, .06) + .030 * k) + k * (.060 * sin(a * 9.2 + .8 + d * .8) + .024 * sin(a * 20 + 2 - d * 2)) + sw + ov * .10 * sin(a * 5);
    if (sik && a > .1) { const w = sik * smooth(a, .12, .46) * smooth(d, .30, .66), fi = (a - .1) / .9 * TAU * 1.15 + d * 15 * sik + 1.2 * sik, r = .050 + .016 * sin(d * 40 + fi); x = mix(x, .47 + r * cos(fi) + .03 * sin(d * 9), w); z = mix(z, .10 + r * sin(fi), w); y = mix(y, y + .13 * sik + .10 * ov, w); }
    if (bas && a < 0) { const w = bas * smooth(-a, .10, .95) * smooth(d, .26, 1.0); x -= w * .16 + bas * .05 * w; y += w * .74 + .05 * w * sin(-a * 5); z += w * (.36 - .22 * smooth(-a, .7, 1)); }
    return [x, y, z];
  };
  m.mat('cel').col('#ffffff').ink(1).ex(.45).part(); const G = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * 2 - 1, s = j / nv, e = .012, P = p(a, s), n = norm(cross(sub(p(min(1, a + e), s), p(max(-1, a - e), s)), sub(p(a, max(0, s - e)), p(a, min(1, s + e))))); G.push([P, n, uv[0] + (uv[2] - uv[0]) * (i / nu), uv[1] + (uv[3] - uv[1]) * s]); }
  const id = G.map(q => m.v(...q)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; m.f(id[a], id[a + 1], id[a + nu + 2]).f(id[a], id[a + nu + 2], id[a + nu + 1]); } m.free();
  m.col('#cfc6b2').ink(.8).ex(.4).part(); const bk = G.map(([P, n]) => m.v(sub(P, mul(n, .008)), mul(n, -1))); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; m.f(bk[a], bk[a + 1], bk[a + nu + 2]).f(bk[a], bk[a + nu + 2], bk[a + nu + 1]); } m.free();
  for (const [a0, s0, a1, s1, c] of [[-.96, .52, .96, .52, '#c24a3c'], [-.33, .02, -.33, .98, '#4a70b8'], [.33, .02, .33, .98, '#4a70b8'], [-.96, .78, .96, .78, '#4a70b8']]) { const P = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = mix(a0, a1, u), s = mix(s0, s1, u), e = .012, n = norm(cross(sub(p(min(1, a + e), s), p(max(-1, a - e), s)), sub(p(a, max(0, s - e)), p(a, min(1, s + e))))); P.push([add(p(a, s), mul(n, .004)), n]); } serit(m, P.map(q => q[0]), () => .0045, u => P[Math.round(u * 40)][1], c, { ink: 0, ex: .3 }); }
  m.hem = [-.98, -.7, -.42, -.12, .16, .42, .66, .98].map(a => p(a, 1)); m.uc = p(1, 1); return m;
}
// the lip comes down: heavy ropes of water that fall over the lens
export function perde(T, eye, { n = 96, seed = 3 } = {}) { const m = new Mesh(); if (T <= 0) return null;
  for (let i = 0; i < n; i++) { const h = hash(i * 3.7 + seed), h2 = hash(i * 9.1 + seed), d = mix(26, 4.2, h2) * (1 - .40 * T), x = eye[0] + ((i + .5) / n - .5) * 3.6 * d + (h - .5) * 2, tip = eye[1] + d * (1.75 - 3.3 * T ** 1.35 * (.62 + .65 * h)), top = eye[1] + d * 2.4, P = []; for (let j = 0; j <= 10; j++) { const v = j / 10; P.push([x + sin(v * 6 + i + T * 5) * .035 * d * (1 - v), mix(tip, top, v), eye[2] + d + v * d * .35]); }
    const w = d * (.014 + .040 * h) * (.8 + T), K = norm(sub(eye, P[0])), k = i % 5; serit(m, P, u => w * (u < .06 ? Math.sqrt(u / .06 + .03) * .6 : .6 + .9 * u) * (.88 + .16 * sin(u * 15 + i)), K, '#ffffff', { mat: 'water', c: k === 1 ? [0, 255, 0] : k === 3 ? [40, 190, 0] : [255, 0, 0], ink: .5 });
    m.mat('water').ink(.4).ex(0); m.c = [255, 0, 0]; for (let q = 0; q < 3; q++) { const r = w * (.10 + .22 * hash(i + q * 3)); m.at(x + (hash(i * q + 2) - .5) * w * 6, tip - w * (1 + 4 * hash(q * 5 + i)), eye[2] + d, b => b.ell(r, r * 1.9, r, 6, 4)); } } return m; }
export function sandalci() { // the rowing boat with a man in oilskins, reading the paper
  const m = sandal(), O = '#e8742c'; m.mat('cel').ink(1).ex(.35); m.col(O).at(-.34, .24, 0, q => q.lathe([[0, 0], [.30, .02], [.28, .30], [.22, .52], [.09, .62], [0, .63]], 14)); m.col('#e2a47c').ex(.1).at(-.30, 1.00, 0, q => q.ell(.125, .14, .12, 12, 9)); m.col('#f3efe6').at(-.24, .92, 0, q => q.ell(.10, .11, .11, 10, 7)); m.col('#f2b632').ex(.4).at(-.32, 1.06, 0, q => q.rz(.12).lathe([[.25, -.03], [.24, -.01], [.145, .01], [.13, .10], [.07, .15], [0, .16]], 14));
  for (const sg of [1, -1]) { m.col(O).ex(.35).tube([[-.32, .74, sg * .20], [-.16, .52, sg * .33], [.12, .56, sg * .24]], .066, 8); m.col('#e2a47c').ex(.1).at(.15, .57, sg * .24, q => q.ell(.05, .055, .04, 8, 6)); m.col(O).ex(.35).tube([[-.26, .30, sg * .13], [.10, .36, sg * .16], [.16, .02, sg * .16]], .085, 8); m.col('#31424e').at(.21, .0, sg * .16, q => q.box(.27, .12, .12, .03)); }
  m.push().t(.20, .48, 0).ry(PI / 2).s(.95); m.add(gazete()); m.pop(); return m;
}

// ---------------------------------------------------------------- people: the film's own cast, acted here, dry and soaked
const iki = (p, pole, fd, n) => ({ L: ['c', p, pole, fd, n], R: ['c', ...[p, pole, fd, n].map(v => [-v[0], v[1], v[2]])] }), el = (c, s = 0) => ({ L: { curl: c, spread: s }, R: { curl: c, spread: s } }), pz = o => mk({ use: { L: 1, R: 1 }, ...o });
const SEV = { smile: 1, brow: .5, open: .45, look: [0, .4] }, UST = { L: [0, 0, .24], R: [0, 0, -.24] }, IP = [.05, .04, .03, .04, .06];
const BAS = { hips: { p: [.012, -.012, 0], r: [-.02, .05, .03] }, spine: [-.02, 0, -.02], chest: [-.03, 0, -.02], neck: [-.05, 0, 0], head: [-.17, .04, .05] };
export const POZ = {
  seyir: pz({ ...BAS, face: { smile: .7, brow: .35, open: .12, look: [0, .4] } }),
  hayran: pz({ ...BAS, hips: { p: [0, -.012, -.02], r: [-.05, 0, 0] }, head: [-.30, 0, .03], arm: { R: ['c', [-.10, 1.30, .22], [-1, -.7, 0], [.55, .80, .1], [.35, -.2, -.9]] }, hand: { R: { curl: [.2, .15, .15, .2, .25] } }, face: { open: .65, brow: .9, smile: .5, look: [0, .6] } }),
  urk: pz({ ...BAS, hips: { p: [0, -.03, -.05], r: [-.12, 0, 0] }, head: [-.10, 0, 0], clav: { L: [0, 0, .12], R: [0, 0, -.12] }, arm: iki([.19, 1.42, .28], [1, -.6, 0], [-.12, .94, .32], [.12, .25, .96]), hand: el(IP, 1), face: { open: .8, brow: 1, smile: .1, look: [0, .2] } }),
  kAlt: pz({ ...BAS, arm: iki([.23, 1.03, .27], [1, -.4, -.7], [-.18, .10, .97], [-.80, -.55, -.1]), hand: el([.5, .6, .6, .6, .55]), face: { smile: .7, brow: .35, open: .12, look: [0, .4] } }),
  kUst: pz({ ...BAS, hips: { p: [0, .004, 0], r: [-.03, 0, 0] }, chest: [-.05, 0, 0], head: [-.14, 0, .05], clav: UST, arm: iki([.215, 1.70, .12], [1, -.2, -.15], [-.10, .96, .26], [-.95, 0, .30]), hand: el([.5, .55, .55, .55, .5]), face: SEV }),
  alkisA: pz({ ...BAS, arm: iki([.155, 1.24, .27], [1, -.7, -.3], [-.22, .74, .63], [-.96, .05, -.28]), hand: el(IP), face: SEV }),
  alkisM: pz({ ...BAS, arm: iki([.095, 1.25, .28], [1, -.7, -.3], [-.13, .76, .63], [-.97, .02, -.16]), hand: el(IP), face: SEV }),
  alkisB: pz({ ...BAS, chest: [-.01, 0, -.02], arm: iki([.047, 1.26, .29], [1, -.7, -.3], [-.05, .78, .62], [-.99, 0, -.05]), hand: el(IP), face: { ...SEV, open: .7 } }),
  foto: pz({ ...BAS, head: [-.10, 0, .03], arm: iki([.098, 1.44, .28], [.9, -1, -.1], [-.30, .80, .52], [-.86, -.10, -.50]), hand: el([.35, .5, .6, .65, .7]), face: { smile: .9, brow: .3, open: .2, look: [0, .3] } }),
  sevA: pz({ ...BAS, hips: { p: [0, .01, 0], r: [-.05, 0, .03] }, chest: [-.08, 0, 0], clav: UST, arm: iki([.36, 1.68, .03], [1, -.3, -.3], [.24, .96, .08], [0, -.1, 1]), hand: el(IP, 1), face: { ...SEV, open: .9 } }),
  sevB: pz({ ...BAS, hips: { p: [0, -.03, 0], r: [-.02, 0, -.03] }, chest: [-.04, 0, 0], clav: UST, arm: iki([.30, 1.62, .10], [1, -.4, -.3], [.05, .98, .15], [0, -.1, 1]), hand: el([.8, 1, 1, 1, 1]), face: { ...SEV, open: .7 } }),
  isaret: pz({ ...BAS, hips: { p: [0, -.02, .04], r: [.02, .10, 0] }, clav: { R: [0, .12, -.14] }, arm: { R: ['s', [-.11, .16, .35], [-.4, -1, -.2], [-.22, .42, .88], [.6, -.75, .35]], L: ['w', [.215, 1.01, .03], [1, .1, -.55], [-.45, -.35, .82], [-.85, -.1, -.5]] }, hand: { R: { curl: [.6, 0, .85, 1, 1] }, L: { curl: [.1, .3, .35, .4, .45] } }, face: SEV }),
  uyku: pz({ hips: { p: [.02, -.03, 0], r: [.02, .04, .05] }, spine: [.06, 0, -.03], chest: [.10, 0, -.03], neck: [.20, 0, .06], head: [.26, .06, .20], face: { shut: 1, open: .25 } }),
  cA: pz({ hips: { p: [0, -.15, -.03], r: [.28, 0, 0] }, spine: [.14, 0, 0], chest: [.05, 0, 0], neck: [-.1, 0, 0], head: [-.38, .05, 0], arm: iki([.30, 1.02, -.16], [.6, .2, -1], [.3, -.6, -.75], [-.9, 0, -.3]), hand: el([.5, .8, .8, .8, .8]), leg: { L: [[.10, .05], .15], R: [[-.10, -.02], -.15] }, face: { open: .7, smile: 1, brow: .5, look: [0, .8] } }),
  cZ: pz({ hips: { p: [0, .02, 0], r: [-.08, .06, .02] }, spine: [-.06, 0, 0], chest: [-.10, 0, 0], neck: [-.08, 0, 0], head: [-.26, 0, .04], clav: UST, arm: iki([.33, 1.70, .03], [1, -.3, -.3], [.26, .95, .08], [0, -.1, 1]), hand: el(IP, 1), leg: { L: [[.13, .10], .25, .14, .5], R: [[-.12, -.10], -.2, .07, .6] }, face: { open: 1, smile: 1, brow: .9, look: [0, .7] } }),
  cB: pz({ hips: { p: [0, -.03, .03], r: [.02, .08, 0] }, chest: [-.04, .05, 0], neck: [-.06, 0, 0], head: [-.24, -.06, 0], clav: { R: [0, .1, -.2], L: [0, 0, .2] }, arm: { R: ['c', [-.24, 1.66, .24], [-1, -.5, -.2], [-.10, .82, .55], [.6, -.5, .5]], L: ['c', [.30, 1.55, .12], [1, -.5, -.3], [.05, .97, .2], [-.9, 0, .3]] }, hand: { R: { curl: [.6, 0, .9, 1, 1] }, L: { curl: [.9, 1.1, 1.1, 1.1, 1.1] } }, leg: { L: [[.11, .06], .2], R: [[-.10, -.04], -.2] }, face: { open: .95, smile: .9, brow: .9, look: [0, .8] } }),
  // wet, looking down at the word (oz0 oz1 oz2), then sorry for it (oz3 oz4), then slowly at whoever said "Again" (ozYL ozYR), then hit by a small one (ozK); ozC = the child, bent over it
  oz0: pz({ ...BAS, hips: { p: [0, -.02, .02], r: [.10, 0, 0] }, spine: [.05, 0, 0], chest: [.06, 0, 0], neck: [.16, 0, 0], head: [.22, .05, .03], face: { smile: -.2, shut: .20, brow: .2, open: 0, look: [0, -.7] } }),
  oz1: pz({ ...BAS, hips: { p: [.02, -.03, .02], r: [.14, .06, .02] }, spine: [.06, 0, 0], chest: [.05, 0, -.02], neck: [.14, 0, 0], head: [.20, -.08, -.06], face: { smile: -.1, shut: .15, brow: .35, open: .08, look: [0, -.7] } }),
  oz2: pz({ ...BAS, hips: { p: [-.01, -.02, .03], r: [.12, -.05, 0] }, spine: [.05, 0, 0], chest: [.07, 0, 0], neck: [.18, 0, 0], head: [.18, .04, .08], face: { smile: -.25, shut: .25, brow: .1, open: 0, look: [0, -.7] } }),
  oz3: pz({ ...BAS, hips: { p: [0, -.02, .02], r: [.12, 0, 0] }, spine: [.05, 0, 0], chest: [.05, 0, 0], neck: [.14, 0, .04], head: [.18, .05, .20], arm: { R: ['c', [-.035, 1.235, .165], [-1, -.7, -.1], [.88, .38, .12], [.05, -.25, -.95]] }, hand: { R: { curl: [.2, .12, .12, .14, .2] } }, face: { smile: .30, shut: .08, brow: .95, open: .12, look: [0, -.7] } }),
  oz4: pz({ ...BAS, hips: { p: [0, -.02, .02], r: [.13, 0, 0] }, spine: [.05, 0, 0], chest: [.05, 0, 0], neck: [.14, 0, -.04], head: [.18, -.05, -.20], arm: iki([.055, 1.19, .20], [1, -.7, -.2], [-.60, .75, .25], [-.75, -.55, .2]), hand: el([.3, .35, .4, .45, .5]), face: { smile: .25, shut: .1, brow: 1, open: .10, look: [0, -.7] } }),
  ozYL: pz({ ...BAS, hips: { p: [0, -.01, .01], r: [.05, .12, 0] }, neck: [.10, .22, 0], head: [.10, .38, .04], face: { smile: -.45, shut: .30, brow: -.25, open: 0, look: [.8, -.4] } }),
  ozYR: pz({ ...BAS, hips: { p: [0, -.01, .01], r: [.05, -.12, 0] }, neck: [.10, -.22, 0], head: [.10, -.38, -.04], face: { smile: -.45, shut: .30, brow: -.25, open: 0, look: [-.8, -.4] } }),
  ozK: pz({ ...BAS, hips: { p: [0, -.03, -.02], r: [.02, 0, 0] }, clav: UST, neck: [-.04, 0, 0], head: [.02, .06, .05], face: { smile: -.35, shut: 1, brow: -.5, open: 0, look: [0, 0] } }),
  ozC: pz({ ...BAS, hips: { p: [0, -.06, .03], r: [.34, 0, 0] }, spine: [.10, 0, 0], chest: [.08, 0, 0], neck: [.06, 0, 0], head: [-.02, .05, .06], arm: iki([.17, .86, .30], [1, -.2, -.6], [-.1, -.65, .72], [-.5, -.6, -.5]), hand: el([.2, .2, .2, .22, .25]), face: { open: .30, smile: .55, brow: .8, look: [0, -.4] } }),
  cS: pz({ ...BAS, head: [-.34, 0, 0], arm: iki([.27, 1.06, .10], [1, 0, -.6], [.2, -.7, .6], [-.8, -.3, .2]), hand: el([.2, .3, .3, .3, .3], .6), face: { open: .5, smile: .9, brow: .9, look: [0, .8] } }),
};
const yz = (p, h, f) => ({ ...p, ...h, face: { ...p.face, ...f } });
export const poz = s => { const [a, b] = s.includes(':') ? s.split(':') : ['', s], p = POZ[b]; if (!a) return p; const h = p.head;
  if (a === 'sus') return yz(p, {}, { smile: -.12, open: .06, brow: .15, look: [0, .5] });
  if (a === 'don') return yz(p, { neck: [-.10, 0, 0], head: [-.36, h[1] * .4, h[2] * .4], chest: [p.chest[0] - .04, p.chest[1], p.chest[2]] }, { smile: 0, open: .6, brow: .95, look: [0, .85], shut: b === 'uyku' ? 1 : 0 });
  if (a === 'isl') return yz(p, { neck: [.02, 0, 0], head: [.03, h[1] * .5, h[2] * .4] }, { smile: -.28, open: 0, brow: -.12, shut: b === 'uyku' ? 1 : .26, look: [0, -.05] });
  if (a === 'kir') return yz(poz('isl:' + b), {}, { shut: 1 }); if (a === 'yan') return yz(poz('isl:' + b), {}, { look: [.9, -.1] }); return p; };

let KAP = null, SAR = false;
const islat = f => { // wet hair lies on the skull, strands stick to the forehead
  const C = [0, .03, .02], R = [.100, .125, .122], P = f.m.P, F = f.b.FM; for (const [a, b] of KAP.h) for (let i = a; i < b; i++) { const d = sub(f.cz([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), C), k = hypot(d[0] / R[0], d[1] / R[1], d[2] / R[2]); if (!(k > 1.02) || k > 3) continue; const p = M4.p(F, add(C, mul(d, (1.02 + (k - 1.02) * .36) / k))); P[i * 3] = p[0]; P[i * 3 + 1] = p[1]; P[i * 3 + 2] = p[2]; }
  [-.054, -.030, -.006, .022, .046].forEach((u, i) => f.stroke([[u * 1.05, .098], [u + .004 * (i % 2 ? 1 : -1), .072], [u * .94, .048 - .010 * hash(i * 3 + f.k)], [u * .9 + .003, .026 - .022 * hash(i * 5 + f.k)]], t => .014 * (1 - .78 * t), dk(KAP.col, .15), { l: .0024, ink: .5 }));
};
const sar = K => { const h0 = K.hair, s0 = K.sew; K.hair = function (o) { const a = this.m.nv, r = h0.call(this, o); if (KAP) { KAP.h.push([a, this.m.nv]); if (o && typeof o.col === 'string') KAP.col = o.col; } return r; }; K.sew = function (...q) { if (KAP && KAP.wet) islat(this); return s0.apply(this, q); }; };
const GOR = new WeakSet(), islakRenk = (m, skin) => { if (GOR.has(m.C)) return m; GOR.add(m.C); const s = new Mesh().col(skin).c, e = new Mesh().col('#fbf3e4').c, C = m.C, K = m.K, n = C.length / 4; for (let i = 0; i < n; i++) { const c = [C[i * 4], C[i * 4 + 1], C[i * 4 + 2]], d = q => abs(c[0] - q[0]) + abs(c[1] - q[1]) + abs(c[2] - q[2]); if (d(e) < 4) continue; const sk = d(s) < 42, k = sk ? [.96, .97, 1] : [.66, .72, .80]; for (let j = 0; j < 3; j++) C[i * 4 + j] = c[j] * k[j]; K[i * 3 + 2] = max(K[i * 3 + 2], sk ? .40 : .50); } return m; };
export async function oyuncu(R, H, k, { wet = false } = {}) {
  if (!SAR) { SAR = true; sar(Object.getPrototypeOf(await H.person(k))); }
  KAP = { h: [], wet, col: '#3a2a20' }; let f; try { f = await H.person(k); } finally { KAP = null; } f.done();
  const C = new Map(), tp = M4.p(f.b.FM, [0, .165, .005]);
  return { f, wet, get(key, fn) { let q = C.get(key); if (q) return q; const m = f.still(fn()); if (wet) islakRenk(m, f.o.skin); const g = s => f.at('hand.' + s, f.grip(s)); q = { m: R.model(m), mesh: m, L: g('L'), R: g('R'), top: f.at('head', tp) }; C.set(key, q); return q; } };
}
export function cocuk(H) { // the child in the yellow raincoat joins the cast; returns the index
  const i = H.CAST.findIndex(c => c.name === 'raincoat child'); if (i >= 0) return i; const c = '#f7c31d', d = '#d9930f', b2 = '#2c3c60';
  H.CAST.push({ ...H.CAST[2], name: 'raincoat child', skin: '#eab692', s: .70, sig: 'stand', make(f) {
    const Y = f.b.Y; f.bare({}); f.face({ eye: { up: .0185, lo: .0120, r: .0126, w: .0210, wing: .10, iris: '#3f7a5a' }, brow: { col: '#8d3f1c', y: .038, w: .0078, x1: .060 }, mouth: { w: .024, n: .7, a: .012 }, freckles: 1, blush: .42, gap: 1 });
    f.hair({ n: 13, edge: [[0, .030], [38, .026], [62, .0], [95, -.045], [180, -.085]], th: [.012, .016, .012], amp: .006, jag: .014, col: '#b2522b' });
    f.legs({ hem: .09, off: .004, col: '#3c5f96', fold: 0, smooth: 2, ink: .8 }); f.shoes({ col: '#d8402f', sole: '#f3ead6', top: .165, w: 1.2, toe: .62, th: .022, ex: .7, shaft: .055 });
    const g = f.top({ hem: 2.35, neck: 4.95, off: .024, arm: .021, afl: .012, col: c, fold: .005 }), t = f.tail(g, { y0: Y(2.35), y1: Y(1.32), fl: .072, col: c, wn: 7, wave: .012 }); f.seam(g); f.cuffs(g, .92, .032, d, { th: .008 });
    f.line(g, .012, Y(4.7), Y(2.4), .0045, d); f.line(t, .012, Y(2.35), Y(1.36), .0045, d); f.btn(g, [[-.012, Y(4.25)], [-.012, Y(3.65)], [-.012, Y(3.05)]], .015, b2); f.flap(t, 30, 58, Y(1.98), .052, d); f.flap(t, -58, -30, Y(1.98), .052, d);
    f.hd(m => { m.push().t(0, .012, -.004).rx(.30); m.mat('cel').ink(1).ex(.55); const nu = 26, nv = 12, S = (u, v, o) => { const th = mix(-2.30, 2.30, u), ph = mix(-.95, PI / 2, v), r = cos(ph), k = 1 + o + .012 * sin(th * 5) * r; return [.150 * k * sin(th) * r, .172 * k * sin(ph) + .012, -.156 * k * cos(th) * r]; };
      for (const [o, cl] of [[0, c], [-.045, '#c98a12']]) { m.col(cl).part(); const V0 = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = S(i / nu, j / nv, o); V0.push(m.v(p, mul(norm([p[0], p[1] * .8, p[2]]), o ? -1 : 1))); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; m.f(V0[a], V0[a + 1], V0[a + nu + 2]).f(V0[a], V0[a + nu + 2], V0[a + nu + 1]); } m.free(); }
      const E = []; for (let j = 0; j <= nv; j++) E.push(S(0, j / nv, -.01)); for (let j = nv - 1; j >= 0; j--) E.push(S(1, j / nv, -.01)); m.col(d).tube(E, .0085, 7); m.pop(); });
  } }); return H.CAST.length - 1;
}
// @son

const GLOW = (() => { const q = new Mesh(); q.mat('glow').col('#ffffff'); q.v([0, 0, 0], [0, 1, 0]); return q.C[3]; })();

// the sheet in the air, bent like a diver, its corners flapping, the sun coming through it (y = its back, z = the way it flies)
export function ucan(t, { W = 4.4, L = 3.2 } = {}) {
  const m = new Mesh(), nx = 12, nz = 9, S = norm([.30, -.62, -.72]);
  const pt = (i, j) => { const u = i / nx * 2 - 1, v = j / nz * 2 - 1, e = Math.abs(u) ** 3; return [u * W / 2 * (1 - .05 * v * v), .46 * (1 - v * v) + .17 * Math.sin(v * 3.6 + u * 1.4 - t * 19) * (.35 + .65 * Math.abs(v)) - .34 * e * (.5 + .5 * Math.sin(t * 15 + u * 1.5 + v * 2)), v * L / 2 * (1 - .05 * u * u)]; };
  for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { // twelve panels: the creases of the folded sheet
    m.mat('glow').ink(.6).ex(0).part();
    for (let i = a * 3; i < a * 3 + 3; i++) for (let j = b * 3; j < b * 3 + 3; j++) { const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)];
      for (const [x, y, z] of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { let n = norm(cross(sub(y, x), sub(z, x))); if (n[1] > 0) n = mul(n, -1); const k = clamp(.72 + 1.1 * (n[0] * S[0] + n[1] * S[1] + n[2] * S[2] - .62), 0, 1); m.c = [mix(196, 255, k), mix(208, 253, k), mix(232, 246, k)]; const A = m.v(x, n), B2 = m.v(y, n), C2 = m.v(z, n); m.f(A, B2, C2).f(A, C2, B2); } }
    m.free(); }
  return m;
}
