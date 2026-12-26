// The number nine tram: a loved, much repaired city car of 2036, drawn after photographs of European four axle
// cars (Oslo Gullfisk, Milan 1500) and of their bogies, pantographs and driver's stands.
// Metres, Y up, along Z, front toward +Z, doors on +X, rail top at y=0, gauge 1.0 m.
//   tram()          closed doors      tram(false) or tram('open')  no doors in the two doorways
//   doors(side,open)  the folding doors alone, open 0..1 (default 1), same coordinates
//   traminside()    floor, seats, lamps and the light that falls on them, same coordinates      tramopen()  all three together
//   the driver, the stand, poles, rails and straps belong to tram(): they have to show behind the glass from the street
//   garden()        the roof garden alone; tram(c,{garden:false}) leaves it out
// Only plants, straps and cords carry ex(), so drawing the car with sway moves those and nothing else.
import { Mesh, ATLAS, M4, rng } from '../mesh.js';

const PI = Math.PI, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mx = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const ad = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], su = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const ln = a => Math.hypot(a[0], a[1], a[2]), no = a => { const l = ln(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hx(a), B = hx(b); t = cl(t); return '#' + A.map((x, i) => Math.round(mx(x, B[i], t)).toString(16).padStart(2, '0')).join(''); };

const C = { cream: '#f0e4c6', cream2: '#dccaa0', red: '#a5352d', red2: '#842b28', odd: '#c0603a', dust: '#8e6a52', alu: '#c9c7ba', alu2: '#96968f', rub: '#34313a',
  iron: '#6c696f', iron2: '#46434b', steel: '#a2a19b', rust: '#95603c', prim: '#b88b72', wood: '#bd8a52', wood2: '#946339', lin: '#ead9b0', ceil: '#f3ecda',
  canvas: '#a3a293', canvas2: '#8b8c80', brass: '#c9a04c', glass: '#f7edcd', leaf: '#789a4c', leaf2: '#9bb45c', leaf3: '#567a45', soil: '#6f5038', porc: '#e9e2d0', gold: '#d8b159', green: '#4f6a58',
  teak: '#74401c', teak2: '#4c260f', moss: '#1f5348', moss2: '#173f38', sash: '#aab0ad' };     // inside: varnished wood, paint and metal, kept far apart because shade and bleaching pull them together

// ---------------------------------------------------------------- the shell: one outline shared by every part
// s = metres along the plan outline from the middle of the front (+ toward +X, always to the right of someone facing the car)
const HW = 1.2, ZS = 5.55, EXP = 2.6, YC = 2.66, BELT = 1.40, BAND = .085, SILL = 1.54, HEAD = 2.46, FLOOR = .80, BZ = 3.2;
export const WIRE = 4.93;                                          // height of the contact strips of the raised pantograph
const hw = y => y < 1.3 ? mx(1.155, HW, sm(.36, 1.05, y)) : mx(HW, 1.12, sm(1.45, YC, y));
const nf = y => y < 1.2 ? mx(.84, .95, sm(.36, 1, y)) : mx(.95, .76, sm(1.35, YC, y)), nb = y => nf(y) * .86;
const TAB = (() => { const T = [], n = 600; let L = 0, px = 0, pz = 1;
  for (let i = 0; i <= n; i++) { const a = PI / 2 * (1 - i / n), x = Math.max(0, Math.cos(a)) ** (2 / EXP), z = Math.max(0, Math.sin(a)) ** (2 / EXP);
    if (i) L += Math.hypot((x - px) * HW, (z - pz) * .95); px = x; pz = z; T.push([L, x, z]); } return T; })();
const Q = TAB[TAB.length - 1][0], H = 2 * Q + 2 * ZS;
const end = a => { a = cl(a, 0, Q); let lo = 0, hi = TAB.length - 1; while (hi - lo > 1) { const k = (lo + hi) >> 1; TAB[k][0] <= a ? lo = k : hi = k; }
  const A = TAB[lo], B = TAB[hi], t = (a - A[0]) / (B[0] - A[0] || 1); return [mx(A[1], B[1], t), mx(A[2], B[2], t)]; };
const wr = s => s > H ? s - 2 * H : s < -H ? s + 2 * H : s;
const raw = (s, y) => { s = wr(s); const a = Math.abs(s), g = s < 0 ? -1 : 1;
  if (a < Q) { const e = end(a); return [g * e[0] * hw(y), y, ZS + nf(y) * e[1]]; }
  if (a <= Q + 2 * ZS) return [g * hw(y), y, ZS - (a - Q)];
  const e = end(H - a); return [g * e[0] * hw(y), y, -ZS - nb(y) * e[1]]; };
const nrm = (s, y) => { const e = .012; return no(cr(su(raw(s + e, y), raw(s - e, y)), su(raw(s, y + e), raw(s, y - e)))); };
const dent = (s, y) => { const a = (wr(s) - 1.27) / .27, b = (y - .84) / .16, r = a * a + b * b; return r < 4 ? -.05 * Math.exp(-r * 1.5) * (1 + .5 * Math.sin(a * 5 + b * 3)) : 0; };
const on = (s, y, o = 0) => { const p = raw(s, y), n = nrm(s, y), d = o + dent(s, y); return [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d]; };
const R_ = z => Q + ZS - z, L_ = z => z > .8 ? -(Q + ZS - z) : 2 * H - (Q + ZS - z);      // side position z to s, right and left side
const S0 = -(Q + ZS - .8), S1 = S0 + 2 * H;                                                // the seam sits on a pillar of the left side
const BS = (() => { const A = []; for (let i = 0; i <= 15; i++) A.push(Q * i / 15, H - Q * i / 15); for (let i = 1; i < 27; i++) A.push(Q + 2 * ZS * i / 27);
  for (const c of [BZ, -BZ]) for (const d of [1.22, 1.28, 1.36, 1.42]) A.push(Q + ZS - c - d, Q + ZS - c + d);
  const B = [S0, S1]; for (const a of A) for (const g of [1, -1]) { let s = g * a; if (s < S0) s += 2 * H; if (s > S0 && s < S1) B.push(s); }
  return B.sort((a, b) => a - b).filter((s, i, D) => !i || s - D[i - 1] > .02); })();
const cols = (a, b) => [a, ...BS.filter(s => s > a + .03 && s < b - .03), b];
const belt = s => BELT - .17 * Math.max(0, 1 - Math.abs(wr(s)) / .8) ** 1.35;             // the band dips to a soft V at the nose
const skirt = s => { const a = Math.abs(wr(s)), z = ZS - (a - Q), d = Math.min(Math.abs(z - BZ), Math.abs(z + BZ));
  return .42 + .36 * (1 - sm(1.22, 1.42, d)) + .08 * Math.max(0, 1 - a) + .06 * Math.max(0, 1 - (H - a)); };

// openings: [s0, s1, y0, y1, corner radius]
const D1 = [R_(5.50), R_(4.66), 0, HEAD, .06], D2 = [R_(.64), R_(-.64), 0, HEAD, .06];
const win = (a, b) => [Math.min(a, b), Math.max(a, b), SILL, HEAD, .07];
const WR = [[4.46, 3.46], [3.20, 2.20], [1.94, .94], [-.94, -1.94], [-2.20, -3.20], [-3.46, -4.46], [-4.72, -5.42]].map(([a, b]) => win(R_(a), R_(b)));
const WL = [[5.42, 4.72], [4.46, 3.46], [3.20, 2.20], [1.94, .94], [.66, -.66], [-.94, -1.94], [-2.20, -3.20], [-3.46, -4.46], [-4.72, -5.42]].map(([a, b]) => win(L_(a), L_(b)));
const face4 = c => [[c - .62, c + .62, SILL, 2.28, .12], [c - 1.48, c - .74, SILL, 2.28, .10], [c + .74, c + 1.48, SILL, 2.28, .10], [c - .57, c + .57, 2.36, 2.60, .05]];
const HOLES = [D1, D2, ...WR, ...WL, ...face4(0), ...face4(H)];
const RUNS = [[S0, D1[0]], [D1[1], D2[0]], [D2[1], S1]];                                    // lines along the body stop at the two doorways

// ---------------------------------------------------------------- drawing tools on that shell
const place = (m, x, y, z, o, fn) => { m.push().mul(M4.basis(x, y, z, o)); fn(m); return m.pop(); };
const ax = (m, o, d, fn) => { d = no(d); const x = no(cr(d, Math.abs(d[1]) > .9 ? [0, 0, 1] : [0, 1, 0])); return place(m, x, d, cr(x, d), o, fn); };   // local Y along d
const sk = (m, s, y, o, fn) => { const z = nrm(s, y), x = no(cr([0, 1, 0], z)); return place(m, x, cr(z, x), z, on(s, y, o), fn); };                     // local Z out of the skin
const bar = (m, p, q, w, h, r = 0) => ax(m, p, su(q, p), () => m.box(w, ln(su(q, p)), h, r));
const rod = (m, p, q, r, g = 6) => m.tube([p, q], r, g);
const coil = (m, p, q, R, n, r) => ax(m, p, su(q, p), () => { const L = ln(su(q, p)), P = []; for (let i = 0; i <= n * 9; i++) { const f = i / 9 * 2 * PI; P.push([R * Math.cos(f), L * i / (n * 9), R * Math.sin(f)]); } m.tube(P, r, 5); });
const strip = (m, A, B, closed) => { m.part(); const n = A.length; for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; m.quad(A[i], A[j], B[j], B[i]); } return m.free(); };
const PIC = {}, pic = (k, w, h, fn) => PIC[k] || (PIC[k] = ATLAS.draw(w, h, fn));
const uvf = uv => { if (!uv) return () => [0, 0]; const t = new Mesh(); t.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], uv); let a, b;
  for (let i = 0; i < t.nv; i++) { const x = t.P[i * 3], y = t.P[i * 3 + 1], u = [t.U[i * 2], t.U[i * 2 + 1]]; if (x < .5 && y < .5) a = u; if (x > .5 && y > .5) b = u; }
  return (u, v) => [mx(a[0], b[0], u), mx(a[1], b[1], v)]; };
const sub = (uv, a, b) => [mx(uv[0], uv[2], a), uv[1], mx(uv[0], uv[2], b), uv[3]];

function skin(m, R, holes, o, cf) {                                // the body sheet with real openings, rounded corners included
  const E = holes.flatMap(h => [h[0], h[1]]), A = [...BS.filter(s => !E.some(e => Math.abs(e - s) < .035)), ...E].sort((a, b) => a - b).filter((s, i, B) => !i || s - B[i - 1] > 1e-4);
  const yy = (r, s) => typeof r == 'function' ? r(s) : r; m.part();
  const G = A.map(s => R.map(r => { const y = yy(r, s); m.col(cf(s, y)); return m.v(on(s, y, o), nrm(s, y), 0, 0); }));
  for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < R.length - 1; j++) { const s = (A[i] + A[i + 1]) / 2, y = (yy(R[j], s) + yy(R[j + 1], s)) / 2;
    if (holes.some(h => s > h[0] && s < h[1] && y > h[2] && y < h[3])) continue; const a = G[i][j], b = G[i + 1][j], c = G[i + 1][j + 1], d = G[i][j + 1]; m.f(a, b, c); m.f(a, c, d); }
  for (const h of holes) for (const [cx, dx] of [[h[0], 1], [h[1], -1]]) for (const [cy, dy] of [[h[2], 1], [h[3], -1]]) {
    if (cy <= yy(R[0], cx) || cy >= yy(R[R.length - 1], cx)) continue; const r = h[4], N = nrm(cx, cy), P = []; m.col(cf(cx, cy)); const q = m.v(on(cx, cy, o), N, 0, 0);
    for (let k = 0; k <= 4; k++) { const f = k / 4 * PI / 2; P.push(m.v(on(cx + dx * r * (1 - Math.cos(f)), cy + dy * r * (1 - Math.sin(f)), o), N, 0, 0)); } for (let k = 0; k < 4; k++) m.f(q, P[k], P[k + 1]); }
  return m.free();
}
function run(m, s0, s1, y, prof, c, ink = .5, cap) {               // a moulding along the body, prof = [[dy, out], ..]
  const Y = typeof y == 'function' ? y : () => y, S = cols(s0, s1); m.col(c).ink(ink).part();
  for (let k = 0; k < prof.length - 1; k++) { const [a, p] = prof[k], [b, q] = prof[k + 1]; let o = null;
    for (const s of S) { const y0 = Y(s), n = nrm(s, y0), N = no([n[0] * (b - a), n[1] * (b - a) - (q - p), n[2] * (b - a)]), i = m.v(on(s, y0 + a, p), N, 0, 0), j = m.v(on(s, y0 + b, q), N, 0, 0);
      if (o) { m.f(o[0], i, j); m.f(o[0], j, o[1]); } o = [i, j]; } }
  if (cap) for (const s of [s0, s1]) { const P = prof.map(([d, o]) => on(s, Y(s) + d, o)); for (let i = 1; i < P.length - 1; i++) m.tri(P[0], P[i], P[i + 1]); }
  return m.free();
}
function rr(h, o, g = 0) {                                          // rounded outline of an opening, laid on the skin
  let [a, b, c, d, r] = h; a -= g; b += g; c -= g; d += g; r = Math.max(.01, r + g); const P = [], K = [[b - r, c + r, -90], [b - r, d - r, 0], [a + r, d - r, 90], [a + r, c + r, 180]];
  K.forEach(([x, y, A], k) => { for (let i = 0; i <= 4; i++) { const f = (A + 90 * i / 4) * PI / 180; P.push([x + r * Math.cos(f), y + r * Math.sin(f)]); }
    const n = K[(k + 1) % 4], f = (A + 90) * PI / 180, p = [x + r * Math.cos(f), y + r * Math.sin(f)], q = [n[0] + r * Math.cos(f), n[1] + r * Math.sin(f)], j = Math.floor(Math.hypot(q[0] - p[0], q[1] - p[1]) / .19);
    for (let i = 1; i < j; i++) P.push([mx(p[0], q[0], i / j), mx(p[1], q[1], i / j)]); });
  return P.map(([s, y]) => on(s, y, o));
}
function riv(m, s, y, o = .001, r = .0115) { const n = nrm(s, y), p = on(s, y, o), t = no(cr([0, 1, 0], n)), b = cr(n, t), c = m.v(ad(p, sc(n, r * .75)), n, 0, 0), R = [];
  for (let i = 0; i < 6; i++) { const a = i * PI / 3, d = ad(sc(t, Math.cos(a)), sc(b, Math.sin(a))); R.push(m.v(ad(p, sc(d, r)), no(ad(d, sc(n, .5))), 0, 0)); } for (let i = 0; i < 6; i++) m.f(c, R[i], R[(i + 1) % 6]); }
function rivs(m, s0, s1, y, step, c, sd = 1, o = .001) { const r = rng(sd), Y = typeof y == 'function' ? y : () => y, n = Math.max(1, Math.round((s1 - s0 - .08) / step)); m.col(c).ink(.14).part();
  for (let i = 0; i <= n; i++) { const s = mx(s0 + .04, s1 - .04, i / n) + (r() - .5) * .012; if (r() < .985) riv(m, s, Y(s) + (r() - .5) * .003, o); } return m.free(); }
function blot(m, s, y, a, b, o, c, sd, n = 9) { const r = rng(sd), N = nrm(s, y), P = []; m.col(c).part(); for (let i = 0; i < n; i++) { const f = i / n * 2 * PI, k = .5 + .7 * r(); P.push(m.v(on(s + a * k * Math.cos(f), y + b * k * Math.sin(f), o), N, 0, 0)); }
  const q = m.v(on(s, y, o), N, 0, 0); for (let i = 0; i < n; i++) m.f(q, P[i], P[(i + 1) % n]); return m.free(); }
function line(m, A, w, c, o = .005, ink = 0) { m.col(c).ink(ink).part(); let a, b; const n = A.length; A.forEach(([s, y], i) => { const [s1, y1] = A[Math.min(n - 1, i + 1)], [s2, y2] = A[Math.max(0, i - 1)], d = Math.hypot(s1 - s2, y1 - y2) || 1, k = w * (i == 0 || i == n - 1 ? .25 : .5);
  const N = nrm(s, y), p = m.v(on(s - (y1 - y2) / d * k, y + (s1 - s2) / d * k, o), N, 0, 0), q = m.v(on(s + (y1 - y2) / d * k, y - (s1 - s2) / d * k, o), N, 0, 0); if (i) { m.f(a, b, q); m.f(a, q, p); } a = p; b = q; }); return m.free(); }
const drip = (m, s, y0, y1, w, c, o = .004) => line(m, [0, .3, .65, 1].map(t => [s + .012 * Math.sin(t * 5 + s * 3), mx(y0, y1, t)]), w, c, o);
function decal(m, s0, s1, y0, y1, o, uv, n = 6, sag = 0) { const U = uvf(uv); m.part(); let a, b; for (let i = 0; i <= n; i++) { const t = i / n, s = mx(s0, s1, t), k = o + sag * Math.sin(t * 11), N = nrm(s, (y0 + y1) / 2), p = m.v(on(s, y0, k), N, ...U(t, 0)), q = m.v(on(s, y1, k), N, ...U(t, 1)); if (i) { m.f(a, p, q); m.f(a, q, b); } a = p; b = q; } return m.free(); }
function plate(m, R, uv, n = 36, z = 0, g = 1) { const U = uvf(uv), N = [0, 0, g]; m.part(); const c = m.v([0, 0, z], N, ...U(.5, .5)), P = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, x = Math.cos(a), y = Math.sin(a); P.push(m.v([R * x * g, R * y, z], N, ...U(.5 + x / 2, .5 + y / 2))); } for (let i = 0; i < n; i++) m.f(c, P[i], P[(i + 1) % n]); return m.free(); }
// the scenes bleach the car like paper (white .72): what must read as soot and iron is painted almost black. Polished steel and brass keep some light
const soot = (m, from, lo = .13, hi = .5) => { for (let i = from * 4; i < m.C.length; i += 4) { const l = (.3 * m.C[i] + .59 * m.C[i + 1] + .11 * m.C[i + 2]) / 255, k = mx(lo, hi, sm(.585, .63, l)); for (let j = 0; j < 3; j++) m.C[i + j] *= k; } };
const done = m => { m.wob(.004, 1.1, 5); for (let i = 1; i < m.nv * 3; i += 3) if (m.P[i] < .001) m.P[i] = .001; return m; };

// ---------------------------------------------------------------- pictures (drawn once, about 60,000 pixels of the atlas)
const FONT = '"Avenir Next Condensed","Arial Narrow","Helvetica Neue",Arial,sans-serif';
const put = (g, t, x, y, w, px, c, f = 800) => { g.save(); g.font = `${f} ${px}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = c; const k = w / (g.measureText(t).width || w); g.translate(x, y); g.scale(k, 1); g.fillText(t, 0, 0); g.restore(); };
const SIGN = () => pic('sign', 300, 62, (g, w, h) => { g.fillStyle = '#2d2a32'; g.fillRect(0, 0, w, h); g.fillStyle = '#38343d'; for (const x of [58, 141, 222]) g.fillRect(x, 0, 2, h); g.fillRect(0, 9, w, 1); g.fillRect(0, 51, w, 2);
  put(g, '9', 13, 33, 30, 60, '#f6e9c4'); let x = 62; for (const [c, k] of [['A', 27], ['N', 27], ['Y', 26], ['W', 36], ['H', 27], ['E', 23], ['R', 26], ['E', 23]]) { put(g, c, x, 33 + (x * 7 % 3 - 1), k, 50, '#f6e9c4'); x += k + 2; } });
const NINE = () => pic('nine', 128, 128, (g, w) => { const c = w / 2, d = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill(); }; d(64, '#9d332c'); d(56, '#f6efdc'); put(g, '9', 36, 69, 57, 112, '#9d332c', 900);
  g.fillStyle = '#b98d6a'; for (const [x, y, r] of [[24, 98, 5], [30, 104, 3], [106, 44, 4], [64, 7, 3], [64, 121, 3]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
const NUM = () => pic('num', 96, 40, (g, w, h) => { g.clearRect(0, 0, w, h); put(g, '209', 7, 23, 84, 40, '#4a2222', 900); put(g, '209', 4, 20, 84, 40, '#dcb861', 900); });
const STICK = () => pic('stick', 288, 48, (g) => { const B = ['#f3e3b0', '#cfe0d2', '#f0cdb8', '#dfd6ea', '#f6ecd2', '#c9d9e6'], K = '#6b4a44'; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const x = i * 48 + 24; g.fillStyle = '#fbf5e6'; g.fillRect(i * 48 + 1, 1, 46, 46); g.fillStyle = B[i]; g.fillRect(i * 48 + 4, 4, 40, 40); g.strokeStyle = g.fillStyle = K; g.lineWidth = 3; g.beginPath();
  if (i == 0) { g.arc(x, 24, 8, 0, 7); for (let k = 0; k < 8; k++) { const a = k * PI / 4; g.moveTo(x + 11 * Math.cos(a), 24 + 11 * Math.sin(a)); g.lineTo(x + 16 * Math.cos(a), 24 + 16 * Math.sin(a)); } g.stroke(); }
  if (i == 1) { g.ellipse(x - 3, 24, 11, 6, 0, 0, 7); g.moveTo(x + 7, 24); g.lineTo(x + 15, 17); g.lineTo(x + 15, 31); g.closePath(); g.stroke(); } if (i == 2) { g.moveTo(x, 35); g.bezierCurveTo(x - 22, 20, x - 8, 8, x, 18); g.bezierCurveTo(x + 8, 8, x + 22, 20, x, 35); g.fill(); }
  if (i == 3) { for (let k = 0; k < 10; k++) { const a = k * PI / 5 - PI / 2, r = k % 2 ? 7 : 16; g[k ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), 25 + r * Math.sin(a)); } g.closePath(); g.stroke(); } if (i == 4) { g.moveTo(x - 11, 17); g.lineTo(x - 8, 33); g.lineTo(x + 6, 33); g.lineTo(x + 9, 17); g.closePath(); g.moveTo(x + 9, 20); g.arc(x + 9, 25, 5, -PI / 2, PI / 2); g.stroke(); }
  if (i == 5) { g.moveTo(x - 13, 31); g.arc(x - 7, 26, 6, PI, 0); g.arc(x + 5, 24, 9, PI, 0); g.lineTo(x + 14, 31); g.closePath(); g.stroke(); } } });

const nz = (s, y) => .5 + .25 * Math.sin(s * 2.7 + y * 5.1) + .25 * Math.sin(s * 5.9 - y * 3.3 + 1.7);
const low = (s, y) => mix(mix(C.red, C.red2, .30 * nz(s + 4, y * 2)), C.dust, .62 * (1 - sm(.40, .92, y)) * nz(s, y) + .03);
const upp = (s, y) => mix(C.cream, C.cream2, .5 * (1 - sm(1.48, 1.74, y)) * nz(s, y) + .45 * sm(2.44, 2.66, y) * nz(s * 1.7, y));

function shell(m) {
  const dr = [D1, D2]; m.mat('cel').ex(0).ink(1);
  skin(m, [0, .05, .2, .4, .6, .8, 1].map(t => s => mx(skirt(s), belt(s), t)), dr, 0, low);
  skin(m, [s => belt(s) + BAND, SILL, 1.8, 2.05, 2.28, 2.36, HEAD, 2.60, YC], HOLES, 0, upp);
  m.ink(.6); skin(m, [.77, .92, 1.1, 1.50], dr, -.055, (s, y) => mix(mix(C.moss, C.moss2, .7 * nz(s * 3, y)), C.dust, .5 * (1 - sm(.78, 1.0, y)) * nz(s * 5, y)));
  skin(m, [1.50, SILL, 1.8, 2.28, 2.36, HEAD, 2.474, 2.48, 2.60, 2.70], HOLES, -.056, (s, y) => y > 2.477 ? mix(C.moss, C.moss2, .8 * nz(s * 2, y)) : mix(C.teak, C.teak2, .8 * nz(s * 4, y * 3)));
  for (const [a, b] of RUNS) {
    run(m, a, b, belt, [[0, 0], [.008, .017], [BAND - .008, .017], [BAND, 0]], C.alu, .7, true);
    run(m, a, b, skirt, [[-.012, -.02], [-.012, .013], [.028, .013], [.034, 0]], C.alu2, .7, true);
    run(m, a, b, s => belt(s) - .105, [[0, .004], [.013, .004]], C.gold, 0);
    rivs(m, a, b, s => belt(s) - .038, .15, C.red, 3); rivs(m, a, b, s => skirt(s) + .062, .19, C.red2, 4); rivs(m, a, b, s => belt(s) + BAND + .022, .17, C.cream2, 5);
  }
  for (const [a, b] of [[S0, -.66], [.66, H - .66], [H + .66, S1]]) run(m, a, b, 2.525, [[0, .004], [.02, .004]], C.red, 0);
  rivs(m, S0, S1, 2.605, .2, C.cream2, 6);
  run(m, S0, S1, YC, [[-.034, 0], [-.034, .036], [-.012, .056], [.014, .056], [.014, .036], [.004, .02]], C.cream2, .8);
  for (const h of dr) run(m, h[0] - .05, h[1] + .05, 2.505, [[0, 0], [-.012, .045], [.0, .05], [.02, 0]], C.alu, .6, true);
  // panel joints with a rivet row on both sides, never quite evenly spaced
  for (const s of [R_(4.55), R_(3.31), R_(2.05), R_(.80), R_(-.80), R_(-2.1), R_(-3.32), R_(-4.6), L_(4.58), L_(3.33), L_(2.08), L_(.805), L_(-.79), L_(-2.05), L_(-3.34), L_(-4.6), H - .98, H + 1.0, -1.02]) {
    const y0 = skirt(s) + .04, y1 = belt(s) - .006; line(m, [[s, y0], [s + .003, (y0 + y1) / 2], [s, y1]], .011, C.red2, .003, .25);
    m.col(C.red).ink(.12).part(); for (let i = 0; i < 6; i++) for (const g of [-1, 1]) riv(m, s + g * .032, mx(y0 + .07, y1 - .09, i / 5)); m.free(); }
}
const inn = (m, s, y, o, r) => ax(m, on(s, y, o), sc(nrm(s, y), -1), () => m.cyl(r, r * .8, .0045, 6));     // a screw head that looks into the car
function windows(m) {
  const r = rng(31);
  HOLES.forEach((h, i) => { if (!h[2]) return; const side = h[3] == HEAD; m.col(C.lin).ink(.5); strip(m, rr(h, .001), rr(h, side ? -.03 : -.06), true);
    if (side) { m.col(C.teak2).ink(.5); strip(m, rr(h, -.03), rr(h, -.062), true); m.col(C.sash).ink(.6); strip(m, rr(h, -.036), rr(h, -.036, -.026), true); strip(m, rr(h, -.036, -.026), rr(h, -.014, -.026), true); strip(m, rr(h, -.014, -.026), rr(h, -.014), true); }
    m.col(C.rub).ink(.5).tube(rr(h, .006, .009), .0155, 5, { closed: true });
    if (h[3] != HEAD) return; const w = h[1] - h[0], y = 2.165, wide = w > .8;                   // side windows: fixed light below, two sliding vents above
    m.col(C.sash).ink(.55); bar(m, on(h[0] + .022, y, -.025), on(h[1] - .022, y, -.025), .022, .034, .004);
    for (const [e, g] of [[h[0], 1], [h[1], -1]]) { const q = e + g * .034; m.col(C.brass).ink(.5); sk(m, q, y - .032, -.0395, () => m.box(.044, .064, .007)); m.col(C.steel).ink(.3); for (const d of [-.02, .02]) inn(m, q, y + d, -.043, .0068); }
    m.col(C.sash).ink(.45); if (!wide) return;
    const q = mx(h[0], h[1], .5 + (r() - .5) * .04), op = r() < .55 ? r() * .4 * w : 0; bar(m, on(q, y, -.022), on(q, HEAD - .004, -.022), .018, .026);
    bar(m, on(q - op + .02, y, -.044), on(q - op + .02, HEAD - .004, -.044), .014, .024); if (op) bar(m, on(q - op + .02, y + .27, -.044), on(Math.min(h[1] - .01, q - op + w * .46), y + .27, -.044), .014, .02);
    if (i == 7 || i == 14 || i == 12) { const yb = [1.98, 1.72, 2.06][i % 3], cc = i == 14 ? '#cfd2b4' : '#e2cf9e'; m.col(cc).ink(.6); decal(m, h[0] + .03, h[1] - .03, yb, HEAD - .01, -.05, null, 8, .006); m.col(C.wood2).ink(.5); bar(m, on(h[0] + .03, yb, -.05), on(h[1] - .03, yb + .012, -.05), .018, .022); m.col(C.porc).ink(.4); rod(m, on((h[0] + h[1]) / 2, yb, -.05), on((h[0] + h[1]) / 2 + .01, yb - .13, -.05), .004, 4); m.at(...on((h[0] + h[1]) / 2 + .01, yb - .15, -.05), () => m.ball(.014, 8, 6)); } });
  for (const h of [D1, D2]) { const P = o => { const q = [], c = h[4]; for (const y of [skirt(h[0]), .8, 1.2, 1.7, 2.1]) q.push([h[0], y]); for (let k = 0; k <= 4; k++) { const f = PI - k / 4 * PI / 2; q.push([h[0] + c + c * Math.cos(f), HEAD - c + c * Math.sin(f)]); }
    for (let k = 0; k <= 4; k++) { const f = PI / 2 - k / 4 * PI / 2; q.push([h[1] - c + c * Math.cos(f), HEAD - c + c * Math.sin(f)]); } for (const y of [2.1, 1.7, 1.2, .8, skirt(h[1])]) q.push([h[1], y]); return q.map(([s, y]) => on(s, y, o)); };
    m.col(C.lin).ink(.5); strip(m, P(.001), P(-.09)); m.col(C.rub).ink(.55).tube(P(.004), .015, 5); }
}

function posts(m) {                                                 // inside: a varnished board on every pillar, brass screws, a scarf joint, here and there a coat hook
  const r = rng(91); [...[4.56, 3.33, 2.07, .79, -.79, -2.07, -3.33, -4.59].map(R_), ...[4.59, 3.33, 2.07, .80, -.80, -2.07, -3.33, -4.59].map(L_)].forEach((s, i) => {
    const n = sc(nrm(s, 2), -1), A = on(s, 1.515, -.0755), B = on(s, 2.462, -.0755), at = (t, z = 0) => [mx(A[0], B[0], t), mx(A[1], B[1], t), A[2] + z];
    m.col(mix(C.teak, '#94592c', .3 + .5 * r())).ink(.65); bar(m, on(s, 1.515, -.066), on(s, 2.462, -.066), .018, .135, .005);
    m.col(C.brass).ink(.4); for (const t of [.05, .5 + .06 * r(), .95]) for (const z of [-.05, .05]) ax(m, at(t, z), n, () => m.cyl(.0085, .007, .0045, 6));
    const t = .2 + .2 * r(); m.col(C.teak2).ink(0); bar(m, at(t, -.066), at(t + .014, .066), .003, .005);
    if (i % 3 == 1) { const p = at(.84); m.col(C.brass).ink(.6).tube([p, ad(ad(p, sc(n, .03)), [0, -.014, 0]), ad(ad(p, sc(n, .052)), [0, .004, 0]), ad(ad(p, sc(n, .05)), [0, .03, 0])], .0055, 6, { smooth: 3 }); } });
}

// the roof: f 0 at the cantrail, 1 at the ridge
const roofP = (s, f) => { s = wr(s); const a = f * PI / 2, c = Math.max(0, Math.cos(a)) ** .72, y = YC + .585 * Math.sin(a) ** .92, A = Math.abs(s), g = s < 0 ? -1 : 1; let e = 1, z;
  if (A < Q) { const k = end(A); e = k[0]; z = ZS - .75 * (1 - c) + k[1] * nf(YC) * c; } else if (A <= Q + 2 * ZS) z = mx(ZS - .75 * (1 - c), -ZS + .7 * (1 - c), (A - Q) / (2 * ZS)); else { const k = end(H - A); e = k[0]; z = -ZS + .7 * (1 - c) - k[1] * nb(YC) * c; }
  return [g * e * 1.12 * c, y, z]; };
const roofN = (s, f) => { f = cl(f, .02, .97); const n = no(cr(su(roofP(s + .02, f), roofP(s - .02, f)), su(roofP(s, f + .015), roofP(s, f - .015)))); return n[1] < 0 ? sc(n, -1) : n; };
const onr = (s, f, o = 0) => ad(roofP(s, f), sc(roofN(s, f), o));
const ry = x => YC + .585 * Math.sin(Math.acos(Math.min(1, Math.abs(x) / 1.12) ** (1 / .72))) ** .92;       // roof height at x on the straight part
const rx = y => 1.12 * Math.cos(Math.asin(cl((y - YC) / .585) ** (1 / .92))) ** .72;                             // and the other way round
const insul = (m, x, y, z, h = .13) => { m.col(C.porc).ink(.4); m.at(x, y, z, () => m.lathe([[.045, 0], [.045, .02], [.028, .032], [.05, .05], [.028, .066], [.05, .084], [.028, .1], [.034, h], [0, h]], 12)); };

function roof(m) {
  m.ink(.9).part(); const F = [0, .06, .16, .3, .45, .6, .75, .88, 1], G = BS.map(s => F.map(f => { m.col(mix(C.canvas, C.canvas2, .75 * nz(s * 1.3, f * 6) + (f < .1 ? .3 : 0))); return m.v(roofP(s, f), roofN(s, f), 0, 0); }));
  for (let i = 0; i < BS.length - 1; i++) for (let j = 0; j < F.length - 1; j++) { m.f(G[i][j], G[i + 1][j], G[i + 1][j + 1]); m.f(G[i][j], G[i + 1][j + 1], G[i][j + 1]); } m.free();
  m.col(C.canvas2).ink(.35); for (const z of [4.7, 3.55, 2.4, 1.15, -.1, -1.3, -2.45, -3.6, -4.75]) for (const s of [R_(z), L_(z)]) m.tube([.02, .15, .3, .5, .75, 1].map(f => onr(s, f, .004)), .011, 4);       // sewn seams of the canvas
  for (const [s, f0, f1, w, c] of [[R_(3.0), .12, .42, .32, '#b4ab91'], [L_(1.6), .2, .5, .4, '#8f9486'], [R_(-2.9), .06, .22, .26, '#b7a98a']]) { m.col(c).ink(.35).part(); const P = [[0, 0], [1, .06], [.96, 1], [.04, .93]].map(([a, b]) => onr(s + (a - .5) * w, mx(f0, f1, b), .009)); m.quad(...P); m.free(); m.col(C.rub).ink(0); for (let k = 0; k < 6; k++) for (const e of [.05, .95]) { const p = onr(s + (mx(.08, .92, k / 5) - .5) * w, mx(f0, f1, e), .012), q = onr(s + (mx(.08, .92, k / 5) - .5) * w + .008, mx(f0, f1, e) + .025, .012); rod(m, p, q, .003, 3); } }
  // walkway planks beside the current collector
  for (const g of [-1, 1]) for (const [x, k] of [[.70, 0], [.80, 1]]) { const y = ry(x) + .055 - k * .035; m.col(k ? C.wood2 : C.wood).ink(.6); bar(m, [g * x, y, .95 + k * .1], [g * (x + .004), y, 4.35 - k * .14], .085, .024); if (!k) { m.col(C.iron).ink(.4); for (const z of [1.1, 2.2, 3.3, 4.2]) m.at(g * .75, y - .07, z, () => m.box(.2, .06, .05)); } }
  // two resistor boxes with louvres, standing on porcelain
  for (const [z, l, c] of [[.42, .74, '#8f8d86'], [4.12, .62, '#a59b86']]) { for (const g of [-1, 1]) for (const e of [-1, 1]) insul(m, g * .34, ry(.34) - .012, z + e * l * .38, .11); const y = ry(.34) + .095; m.col(c).ink(.8); m.at(0, y, z, () => { m.box(.86, .25, l, .015); m.col(mix(c, C.alu, .5)).at(.0, .25, 0, () => m.box(.92, .025, l + .06, .008)); m.col(mix(c, C.iron2, .45)).ink(.35);
    for (let k = 0; k < 6; k++) for (const g of [-1, 1]) { m.at(g * .436, .035 + k * .034, 0, () => m.box(.018, .014, l * .86)); m.at(0, .035 + k * .034, g * (l / 2 + .006), () => m.box(.72, .014, .018)); } m.col(C.iron).ink(.25); for (const a of [-.38, .38]) for (const b of [-1, 1]) m.at(a, .275, b * l * .42, () => m.cyl(.014, .012, .014, 6)); }); }
  m.col(C.cream2).ink(.6); for (const [x, z] of [[.88, 3.0], [-.88, 3.1], [.89, 1.35], [-.88, 1.25]]) ax(m, [x, ry(x) + .06, z - .19], [0, 0, 1], () => m.lathe([[.02, 0], [.055, .06], [.07, .16], [.07, .24], [.05, .34], [.02, .38]], 12));   // torpedo vents
  m.col(C.rub).ink(.5).tube([[.36, 3.36, .75], [.42, 3.27, .95], [.44, 3.26, 1.3], [.5, 3.33, 1.62]], .017, 6, { smooth: 4 }).tube([[-.3, 3.37, 3.8], [-.36, 3.28, 3.5], [-.42, 3.27, 3.2], [-.5, 3.34, 2.97]], .017, 6, { smooth: 4 }).tube([[.1, 3.38, .06], [.3, 3.27, -.18], [.75, 3.13, -.3], [1.02, 2.88, -.36], [1.13, 2.7, -.4]], .015, 6, { smooth: 4 });
  panto(m, 2.3);
}
function panto(m, z0) {                                            // the diamond collector, raised to the wire
  const y0 = 3.375, yk = 4.10, yh = 4.84, kz = .98; for (const g of [-1, 1]) for (const e of [-1, 1]) insul(m, g * .5, ry(.5) - .012, z0 + e * .55, .14);
  m.col(C.red2).ink(.7); for (const g of [-1, 1]) bar(m, [g * .5, y0, z0 - .66], [g * .5, y0, z0 + .66], .05, .055, .006); for (const e of [-1, 1]) bar(m, [-.58, y0, z0 + e * .55], [.58, y0, z0 + e * .55], .05, .05, .006);
  for (const e of [-1, 1]) { const zb = z0 + e * .3, za = z0 + e * kz, zt = z0 + e * .07; m.col(C.iron).ink(.7); rod(m, [-.64, y0 + .055, zb], [.64, y0 + .055, zb], .034, 8); m.col(C.red).ink(.75);
    for (const g of [-1, 1]) { rod(m, [g * .58, y0 + .055, zb], [g * .47, yk, za], .023, 7); rod(m, [g * .47, yk, za], [g * .40, yh, zt], .0165, 6); m.col(C.brass).ink(.5); ax(m, [g * .47 - .03, yk, za], [1, 0, 0], () => m.cyl(.036, .036, .06, 10)); m.col(C.red); }
    m.ink(.55); rod(m, [-.47, yk, za], [.47, yk, za], .015); rod(m, [-.53, y0 + .35, mx(zb, za, .45)], [.53, y0 + .35, mx(zb, za, .45)], .011, 5); rod(m, [-.47, yk, za], [.435, (yk + yh) / 2, (za + zt) / 2], .009, 5); rod(m, [.47, yk, za], [-.435, (yk + yh) / 2, (za + zt) / 2], .009, 5); rod(m, [-.58, y0 + .055, zb], [.525, y0 + .37, mx(zb, za, .47)], .009, 5); }
  m.col(C.steel).ink(.5); for (const x of [-.2, .2]) { coil(m, [x, y0 + .02, z0 - .22], [x, y0 + .02, z0 + .16], .03, 8, .0065); rod(m, [x, y0 + .02, z0 + .16], [x, y0 + .055, z0 + .3], .008, 4); }
  for (const g of [-1, 1]) { m.col(C.iron).ink(.6); bar(m, [g * .4, yh, z0 - .15], [g * .4, yh, z0 + .15], .03, .03); }
  for (const e of [-1, 1]) { const P = []; for (let i = 0; i <= 16; i++) { const x = mx(-.86, .86, i / 16), k = Math.max(0, (Math.abs(x) - .56) / .3); P.push([x, yh + .055 - .19 * k * k, z0 + e * .115]); } m.col(C.iron2).ink(.7).tube(P, .021, 6); m.col('#b9774a').ink(.35); bar(m, [-.52, yh + .077, z0 + e * .115], [.52, yh + .077, z0 + e * .115], .03, .013); }
  m.col(C.wood).ink(.35).tube([[.5, 4.02, z0 - .9], [.6, 3.6, z0 - 1.6], [.8, 3.2, z0 - 1.9]], .006, 4, { smooth: 5 });   // the cord that pulls it down
}

function lamps(m) {
  for (const g of [-1, 1]) ax(m, on(g * .64, 1.02, -.05), [g * .1, -.02, 1], () => {
    m.col(C.red).ink(.95).lathe([[.212, 0], [.2, .05], [.182, .1], [.17, .16], [.162, .178], [.148, .176]], 32); m.col(C.alu).ink(.6).lathe([[.15, .15], [.163, .18], [.153, .197], [.14, .19], [.14, .165]], 32);
    m.col(C.glass).ink(.4).lathe([[.141, .176], [.122, .2], [.08, .217], [0, .225]], 28); m.col('#dcc78d').ink(0); for (const x of [-.075, -.03, .03, .075]) m.tube([-1, -.5, 0, .5, 1].map(t => { const z = t * Math.sqrt(.118 ** 2 - x * x), q = Math.hypot(x, z) / .141; return [x, .228 - .045 * q * q * q, z]; }), .004, 4);
    m.col(C.alu2).ink(.5).lathe([[.036, .214], [.036, .236], [.022, .246], [0, .248]], 14);
    m.col(C.red2).ink(.85).grid(18, 2, (u, v) => { const f = mx(.09, .91, u) * PI, r = mx(.172, .18, v); return [r * Math.cos(f), mx(.12, .262 - .07 * Math.abs(Math.cos(f)), v), r * Math.sin(f)]; });
    m.col(C.steel).ink(.3); for (const f of [.8, 2.3, 4.1, 5.5]) m.at(.166 * Math.cos(f), .176, .166 * Math.sin(f), () => m.cyl(.009, .007, .012, 6)); });
}
function buffers(m, c, g) {                                         // bumper, lifeguard planks, coupling, hoses: c is the middle (0 front, H rear)
  const by = s => .548 + .06 * (Math.abs(s - c) / 1.2) ** 2.2, P = [[-.075, .015], [-.078, .1], [-.05, .13], [.05, .13], [.078, .1], [.075, .015]], k = '#55525a', B0 = m.nv;
  for (const [a, b, q] of [[-1.24, -.475, 0], [-.46, .46, .004], [.475, 1.24, -.003]]) run(m, c + a, c + b, s => by(s) + q, P, a < -1 ? mix(k, C.prim, .25) : k, .9, true);
  run(m, c - 1.17, c + 1.17, by, [[-.015, .128], [-.015, .147], [.015, .147], [.015, .128]], '#cfc6ae', .6, true);
  for (const a of [-.467, .467, -1.0, 1.0]) { const s = c + a; m.col(C.iron).ink(.6); sk(m, s, by(s) - .1, .02, () => { m.at(0, 0, .05, () => m.box(.05, .2, .105, .006)); m.col(C.steel).ink(.2); for (const y of [.055, .145]) ax(m, [0, y, .102], [0, 0, 1], () => m.cyl(.013, .011, .014, 6)); }); }
  run(m, c - .98, c - .17, .30, [[0, -.12], [0, -.075], [.085, -.075], [.085, -.12]], C.wood, .6, true); run(m, c + .17, c + .98, .305, [[0, -.12], [0, -.075], [.085, -.075], [.085, -.12]], '#a8764a', .6, true); run(m, c - 1.0, c + 1.0, .185, [[0, -.13], [0, -.085], [.09, -.085], [.09, -.13]], C.wood2, .6, true);
  m.col(C.iron).ink(.5); for (const a of [-.72, -.28, .28, .72]) sk(m, c + a, .17, -.076, () => m.at(0, 0, .008, () => m.box(.035, .36, .012)));
  const z = g > 0 ? ZS : -ZS; m.col(C.iron).ink(.75); bar(m, [0, .405, z], [0, .39, z + g * 1.02], .1, .075, .01); m.at(0, .30, z + g * 1.06, () => { m.col('#4a474e').ink(.85).box(.23, .17, .16, .022); m.col(C.iron2).ink(.4).at(0, .06, g * .082, () => m.box(.13, .05, .006)); m.col(C.steel).at(.0, .16, 0, () => m.cyl(.022, .022, .075, 10)); m.at(0, .255, 0, () => ax(m, [0, 0, 0], [0, 0, 1], () => m.torus(.028, .007, 14, 5))); });
  m.col(C.rub).ink(.6); for (const [a, d, l] of [[.52, .17, 0], [-.55, .13, .03]]) { const p = on(c + a, .46, .03), q = on(c + a * .62, .40 + l, .07); m.tube([p, ad(p, [0, -.08, g * .05]), [(p[0] + q[0]) / 2, .36 - d, p[2] + g * .06], q], .019, 7, { smooth: 5 }); m.col(C.brass); m.at(q[0], q[1] - .02, q[2], () => m.cyl(.027, .024, .05, 10)); m.col(C.rub); }
  soot(m, B0, .04, .16);
}
function front(m) {
  lamps(m); buffers(m, 0, 1);
  // the cloth destination blind behind its frame, with the roller above
  for (const c of [0, H]) { m.col('#b98a5a').ink(.5); decal(m, c - .6, c + .6, 2.33, 2.63, -.085, null, 10); m.col('#2d2a32').ink(.3); decal(m, c - .565, c + .565, 2.362, 2.598, -.034, SIGN(), 14, .003); m.col(C.wood).ink(.4).tube([-.55, -.3, 0, .3, .55].map(a => on(c + a, 2.592, -.024)), .011, 6); m.col(C.alu).ink(.55).tube(rr([c - .57, c + .57, 2.36, 2.60, .05], .012, .034), .011, 5, { closed: true });
    // peaked visor over the blind
    const V = (u, v, d) => { const s = mx(-1.04, 1.04, u), k = (c ? .12 : .21) * (1 - (s / 1.05) ** 2) ** .6; return on(c + s, 2.634 - .045 * v * v + d, .01 + k * v); }; m.col(C.red).ink(.85).part(); m.grid(26, 3, (u, v) => V(u, v, .012)); m.grid(26, 3, (u, v) => V(u, v, -.006)); m.free(); const P = []; for (let i = 0; i <= 26; i++) P.push(V(i / 26, 1, .003)); m.col(C.alu).ink(.5).tube(P, .0125, 6); }
  // the round plate on the roof: a red nine on white enamel, seen over people's heads
  place(m, [.9994, .035, 0], [-.035, .9994, 0], [0, 0, 1], [0, 3.05, 5.96], () => { m.col(C.iron).ink(.7); for (const g of [-1, 1]) { rod(m, [g * .1, -.02, .03], [g * .06, .16, 0], .013); rod(m, [g * .1, .05, -.3], [g * .07, .2, -.02], .009, 5); } m.at(0, .375, 0, () => { m.col('#f6efdc').ink(.6); plate(m, .238, NINE(), 40, .018, 1); plate(m, .238, NINE(), 40, -.018, -1); ax(m, [0, 0, 0], [0, 0, 1], () => { m.col(C.alu).ink(.95).torus(.24, .021, 40, 8); }); m.col(C.steel).ink(.3); for (const y of [-.215, .215]) ax(m, [0, y, .016], [0, 0, 1], () => m.cyl(.011, .009, .012, 6)); }); });
  m.col(low(0, .87)).ink(0); decal(m, -.17, .17, .80, .935, .0045, NUM(), 4);
  // grab rail for the window cleaner, wipers parked as they please, mirrors on double arms
  m.col(C.alu2).ink(.6).tube([-.56, -.4, -.2, 0, .2, .4, .56].map(s => on(s, 1.455, .055)), .012, 7); for (const s of [-.54, 0, .54]) rod(m, on(s, 1.455, 0), on(s, 1.455, .055), .009, 5);
  for (const [s, a, b, y] of [[-.3, -.34, -.12, 2.13], [.3, .02, .46, 1.79]]) { m.col(C.rub).ink(.55); ax(m, on(s, 1.512, .0), nrm(s, 1.51), () => m.cyl(.024, .02, .035, 10)); m.tube([on(s, 1.512, .034), on(mx(s, (a + b) / 2, .6), 1.72, .042), on((a + b) / 2, mx(1.62, y, .55), .03)], .008, 5); m.tube([on(a, 1.62, .024), on((a + b) / 2, mx(1.62, y, .5), .028), on(b, y, .024)], .0095, 4); }
  for (const g of [-1, 1]) { const p = on(g * 1.62, 2.36, 0), q = on(g * 1.62, 2.16, 0), t = [g * 1.37, 2.2 + g * .015, p[2] + .24]; m.col(C.iron).ink(.6).tube([p, ad(p, [g * .13, .02, .1]), ad(t, [0, .13, 0])], .0125, 6, { smooth: 5 }).tube([q, ad(q, [g * .12, .0, .1]), ad(t, [0, -.05, 0])], .0125, 6, { smooth: 5 }); place(m, [.96, 0, -g * .28], [0, 1, 0], [g * .28, 0, .96], ad(t, [0, -.13, 0]), () => { m.col(C.rub).ink(.85).box(.165, .27, .035, .016); m.at(0, .015, -.02, () => { m.col('#d5ddd8').ink(.3).box(.137, .24, .006, .002); }); }); }
  // small round side lamps, the push button for the door and its little hood
  for (const [s, y, c] of [[1.73, 1.68, '#cf4a35'], [-1.73, 1.68, '#cf4a35'], [D2[0] - .11, 1.68, '#d9a13c']]) ax(m, on(s, y, 0), nrm(s, y), () => { m.col(C.alu).ink(.55).lathe([[.043, 0], [.043, .014], [.034, .02], [.034, .014]], 16); m.col(c).ink(.4).lathe([[.033, .012], [.026, .03], [0, .037]], 14); });
}
function tail(m) {
  buffers(m, H, -1); for (const g of [-1, 1]) for (const [a, y, r, c] of [[.88, 1.03, .062, '#cb4232'], [.72, 1.03, .045, '#dfa143']]) ax(m, on(H + g * a, y, -.004), nrm(H + g * a, y), () => { m.col(C.alu).ink(.7).lathe([[r + .014, 0], [r + .012, .03], [r, .038], [r - .004, .03]], 20); m.col(c).ink(.5).lathe([[r - .003, .028], [r * .75, .05], [0, .06]], 18); });
  // the gardener's ladder up to the roof
  const a = H + .52, b = H + .84; m.col(C.steel).ink(.75); for (const s of [a, b]) m.tube([on(s, .72, .02), on(s, .78, .085), on(s, 1.4, .085), on(s, 2.0, .085), on(s, 2.62, .1), ad(on(s, 2.86, .04), [0, 0, .06]), ad(on(s, 2.95, -.1), [0, 0, .08])], .0145, 7); for (let i = 0; i < 7; i++) { const y = .92 + i * .285 + (i == 3 ? .012 : 0); rod(m, on(a, y, .085), on(b, y + (i == 4 ? .02 : 0), .085), .0125, 6); }
  sk(m, H - .05, 1.12, .012, () => { m.col('#f6efdc').ink(.6); plate(m, .125, NINE(), 28, .012); ax(m, [0, 0, .006], [0, 0, 1], () => m.col(C.alu2).ink(.7).torus(.127, .011, 28, 6)); });
  m.col(C.green).ink(.7); sk(m, H - .62, 1.18, 0, () => m.at(0, 0, .05, () => m.box(.2, .14, .1, .012)));              // socket box
}

const FR = [[-1.26, .47], [-.58, .47], [-.5, .30], [.5, .30], [.58, .47], [1.26, .47], [1.26, .57], [1.12, .64], [.64, .64], [.44, .54], [-.44, .54], [-.64, .64], [-1.12, .64], [-1.26, .57]];
function bogie(m, zc, k) {
  const N = k == 1 ? C.iron : mix(C.iron, C.rust, .22);
  for (const g of [-1, 1]) {                                        // cast side frame, bridge shaped, with lightening holes
    m.col(N).ink(.85); place(m, [0, 0, -g], [0, 1, 0], [g, 0, 0], [g * .80, 0, zc], () => { m.extrude(FR, .075, { r: .01 }); m.col(C.iron2).ink(.3); for (const [x, y, r] of [[-.33, .42, .04], [.33, .42, .04], [-.72, .555, .034], [.72, .555, .034], [-1.08, .555, .026], [1.08, .555, .026]]) m.at(x, y, 0, () => plate(m, r, null, 14, .0425)); m.col(N).ink(.25); for (const x of [-.52, -.2, .2, .52]) m.at(x, .5 + (Math.abs(x) > .4 ? .03 : 0), .04, () => ax(m, [0, 0, 0], [0, 0, 1], () => m.cyl(.014, .011, .012, 6))); });
    const X = g * .885; m.ink(.55); for (let i = 0; i < 5; i++) { const L = .40 - .07 * i; m.col(i % 2 ? C.steel : C.alu2).tube([-1, -.66, -.33, 0, .33, .66, 1].map(t => [X, .315 + .021 * i + .075 * t * t * (L / .4) ** 2, zc + t * L]), .034, 6, { flat: [1, .26], up: [1, 0, 0] }); }
    m.col(C.iron).ink(.6); m.at(X, .29, zc, () => m.box(.085, .15, .085, .008)); for (const e of [-1, 1]) rod(m, [X, .385, zc + e * .39], [X - g * .03, .53, zc + e * .41], .015, 6);
    m.col(C.iron2).ink(.6); m.at(g * .54, .032, zc, () => m.box(.075, .078, .84, .01)); for (const e of [-1, 1]) { m.col(C.steel).ink(.5); m.at(g * .54, .02, zc + e * .44, () => m.box(.08, .1, .07, .008)); coil(m, [g * .54, .11, zc + e * .28], [g * .54, .30, zc + e * .28], .024, 5, .006); m.col(C.iron2); }   // magnetic track brake
  }
  m.col(C.iron2).ink(.5); m.at(0, .40, zc, () => m.box(1.6, .15, .26, .012)); for (const e of [-1, 1]) ax(m, [-.36, .37, zc + e * .46], [1, 0, 0], () => m.lathe([[.12, 0], [.19, .03], [.19, .69], [.12, .72]], 18));
  for (const e of [-1, 1]) { const z = zc + e * .9; m.col(C.iron).ink(.5); ax(m, [-.8, .33, z], [1, 0, 0], () => m.cyl(.05, .05, 1.6, 12));
    for (const g of [-1, 1]) {
      ax(m, [g * .5, .33, z], [g, 0, 0], () => { m.col(C.iron2).ink(.5).lathe([[0, -.03], [.30, -.03]], 28); m.col(C.steel).ink(.85).lathe([[.30, -.03], [.352, -.028], [.35, -.006], [.332, .004], [.328, .095], [.30, .1]], 36); m.col(N).ink(.7).lathe([[.30, .1], [.288, .07], [.16, .045], [.105, .055], [.095, .1], [0, .105]], 28); m.col(C.iron2).ink(.3); for (let i = 0; i < 5; i++) { const f = i / 5 * 2 * PI + k + e + g * .4; m.at(.222 * Math.cos(f), .066, .222 * Math.sin(f), () => m.disc(.042, 12, 0)); } });
      m.col(N).ink(.7); m.at(g * .80, .22, z, () => { m.box(.16, .235, .21, .016); m.at(0, 0, 0, () => m.box(.12, .03, .52, .008)); }); for (const a of [-1, 1]) { m.col(C.red2).ink(.6); coil(m, [g * .80, .25, z + a * .195], [g * .80, .47, z + a * .195], .044, 4, .0125); m.col(N).ink(.4); m.at(g * .8, .455, z + a * .195, () => m.cyl(.06, .06, .018, 12)); }
      ax(m, [g * .88, .335, z], [g, 0, 0], () => { m.col(e * g > 0 && k == 1 ? '#b5563c' : C.alu2).ink(.65).lathe([[.088, 0], [.088, .018], [.07, .034], [.028, .038], [.024, .05], [0, .05]], 16); m.col(C.iron2).ink(.2); for (let i = 0; i < 4; i++) { const f = i * PI / 2 + .78; m.at(.074 * Math.cos(f), .02, .074 * Math.sin(f), () => m.cyl(.011, .01, .016, 6)); } });
      // brake shoe against the outer side of the tread, its hanger, and the sand pipe in front of the wheel
      const A = []; for (let i = 0; i <= 6; i++) { const f = mx(-.46, .46, i / 6); A.push([.338 * Math.cos(f), .338 * Math.sin(f)]); } for (let i = 6; i >= 0; i--) { const f = mx(-.40, .40, i / 6); A.push([.395 * Math.cos(f), .395 * Math.sin(f)]); }
      m.col(C.rust).ink(.6); place(m, [0, 0, e], [0, 1, 0], [-e, 0, 0], [g * .55, .33, z], () => m.extrude(A, .085)); m.col(C.iron).ink(.5); bar(m, [g * .55, .33, z + e * .405], [g * .56, .68, z + e * .37], .03, .02);
      m.col(C.steel).ink(.5).tube([[g * .66, .70, z + e * .52], [g * .62, .42, z + e * .5], [g * .56, .075, z + e * .36]], .0165, 6, { smooth: 5 }); }
    m.col(C.iron).ink(.45); rod(m, [-.6, .33, zc + e * 1.315], [.6, .33, zc + e * 1.315], .018, 6); }
}
function under(m) {
  m.col(C.iron2).ink(.5); m.at(0, .72, 0, () => m.box(1.62, .045, 12.1)); for (const [x, a, b] of [[-1.0, -5.5, 5.5], [1.0, .68, 4.6], [1.0, -5.5, -.68]]) m.at(x, .66, (a + b) / 2, () => m.box(.12, .1, b - a));
  for (const [g, e, c] of [[1, 1, C.green], [1, -1, C.green], [-1, 1, '#5d6e60'], [-1, -1, C.green]]) for (const q of [-1, 1]) { const z = e * BZ + q * 1.50; m.col(c).ink(.6); m.at(g * .82, .47, z, () => { m.box(.26, .21, .17, .012); m.col(C.iron).at(0, .205, 0, () => m.box(.28, .02, .19, .005)); }); }                   // sand boxes
  m.col('#6a675f').ink(.75); m.at(-.86, .27, .05, () => { m.box(.42, .42, 1.9, .02); m.col(C.iron2).ink(.35); for (let i = 0; i < 9; i++) m.at(-.215, .06, -.8 + i * .2, () => m.box(.012, .24, .035)); });
  m.col(C.green).ink(.75); m.at(.84, .29, 1.22, () => { m.box(.40, .40, .84, .018); m.col(C.brass).ink(.4); for (const z of [-.25, .25]) m.at(.205, .2, z, () => m.box(.012, .07, .05, .004)); });
  m.col('#8d5148').ink(.75); ax(m, [.86, .45, -1.72], [0, 0, 1], () => m.lathe([[0, 0], [.09, .015], [.145, .06], [.15, .1], [.15, .8], [.145, .84], [.09, .885], [0, .9]], 20)); m.col(C.iron).ink(.5); for (const z of [-1.5, -1.08]) ax(m, [.86, .45, z], [0, 0, 1], () => m.torus(.153, .011, 20, 5));
  // the step boxes below the doorways: slatted tread, metal nosing, riser
  for (const [z0, z1, c] of [[4.66, 5.50, C.green], [-.64, .64, '#56705c']]) { const z = (z0 + z1) / 2, l = z1 - z0; m.col(c).ink(.75); m.at(1.0, .335, z, () => m.box(.32, .085, l - .02, .008)); m.at(.835, .42, z, () => m.box(.02, .38, l)); for (const e of [z0 + .008, z1 - .008]) m.at(.99, .42, e, () => m.box(.3, .38, .016)); m.col(C.wood).ink(.45); for (let i = 0; i < 4; i++) m.at(.885 + i * .072, .42, z, () => m.box(.056, .02, l - .05, .004)); m.col(C.alu).ink(.6); m.at(1.165, .405, z, () => m.box(.028, .045, l - .02, .005)); m.at(.83, .79, z, () => m.box(.05, .018, l - .02, .004)); }
}

// ---------------------------------------------------------------- the roof garden (ex() grows with height: it sways, the car does not)
function plants(m) {
  const r = rng(404), soil = (x, z) => 3.265 + .02 * Math.sin(x * 9 + z * 5) + .015 * Math.sin(z * 11), T = [[-.62, -2.0], [-2.13, -3.46], [-3.6, -4.86]];
  const leafy = (p, d, l, w, e) => { const u = no(cr(d, [.3, .2, .9])), n = no(cr(u, d)), a = m.v(p, n, 0, 0), b = m.v(ad(ad(p, sc(d, l * .5)), sc(u, w)), n, 0, 0), c = m.v(ad(p, sc(d, l)), n, 0, 0), f = m.v(ad(ad(p, sc(d, l * .5)), sc(u, -w)), n, 0, 0); m.f(a, b, c); m.f(a, c, f); };
  T.forEach(([a, b], t) => { const L = a - b, z = (a + b) / 2, cc = [C.wood, '#a9794c', '#b9905e'][t]; m.ex(0).col(cc).ink(.75); for (const g of [-1, 1]) for (const k of [0, 1]) m.at(g * (.735 + .003 * k), 3.095 + k * .108, z + .008 * k, () => m.box(.03, .102, L + (k ? .03 : 0), .005)); m.col(C.wood2); for (const e of [a, b]) m.at(0, 3.12, e, () => m.box(1.46, .18, .03, .005));
    m.col(C.iron).ink(.35); for (const g of [-1, 1]) for (const e of [a - .06, b + .06]) m.at(g * .757, 3.10, e, () => m.box(.01, .2, .035)); m.col(C.soil).ink(.4).grid(8, 10, (u, v) => { const x = mx(-.72, .72, u), q = mx(b, a, v); return [x, soil(x, q), q]; });
    m.ink(.22); for (let i = 0; i < 46; i++) { m.part().col([C.leaf, C.leaf2, C.leaf3][i % 3]); const e = r() < .62, cx = e ? (r() < .5 ? -1 : 1) * mx(.52, .70, r()) : mx(-.6, .6, r()), cz = mx(b + .05, a - .05, r()), n = 5, hh = (e ? .15 : .1) + .16 * r(); for (let j = 0; j < n; j++) { const f = r() * 6.3, x = cx + .04 * Math.cos(f), q = cz + .04 * Math.sin(f), h = hh * (.6 + .6 * r()), w = .008, dx = Math.cos(f), dz = Math.sin(f), y = soil(x, q) - .01, N = no([dx, .5, dz]);
      m.ex(0); const A = m.v([x - dz * w, y, q + dx * w], N, 0, 0), B = m.v([x + dz * w, y, q - dx * w], N, 0, 0); m.ex(.35); const D = m.v([x + dx * h * .16 - dz * w * .7, y + h * .6, q + dz * h * .16 + dx * w * .7], N, 0, 0), E = m.v([x + dx * h * .16 + dz * w * .7, y + h * .6, q + dz * h * .16 - dx * w * .7], N, 0, 0); m.ex(.9); const F = m.v([x + dx * h * .5, y + h, q + dz * h * .5], N, 0, 0); m.f(A, B, E); m.f(A, E, D); m.f(D, E, F); } m.free(); }
    // herbs and little bushes, taller along the edges so the street sees them
    for (let i = 0; i < 7; i++) { const g = i % 2 ? 1 : -1, x = g * mx(.4, .64, r()), q = mx(b + .12, a - .12, (i + r() * .6) / 7), hh = .16 + .2 * r(); m.col([C.leaf3, C.leaf, '#8aa567'][i % 3]).ink(.4).part(); for (let j = 0; j < 26; j++) { const u = r(), f = r() * 6.3, k = .13 * Math.sin(PI * (.25 + .7 * u)); m.ex(.6 * u); leafy([x + k * Math.cos(f), soil(x, q) + hh * u, q + k * Math.sin(f)], no([Math.cos(f), .7, Math.sin(f)]), .075, .022); } m.free(); }
    for (let i = 0; i < 13; i++) { const g = r() < .5 ? -1 : 1, x = g * mx(.3, .7, Math.sqrt(r())), q = mx(b + .06, a - .06, r()), h = .2 + .2 * r(), y = soil(x, q), tx = x + g * .05 * r(), tz = q + (r() - .5) * .08; m.col(C.leaf3).ink(.2).part(); const A = [0, 1, 2].map(k => { m.ex(0); return m.v([x + .005 * Math.cos(k * 2.1), y, q + .005 * Math.sin(k * 2.1)], [Math.cos(k * 2.1), 0, Math.sin(k * 2.1)], 0, 0); }), B = [0, 1, 2].map(k => { m.ex(1); return m.v([tx + .004 * Math.cos(k * 2.1), y + h, tz + .004 * Math.sin(k * 2.1)], [Math.cos(k * 2.1), 0, Math.sin(k * 2.1)], 0, 0); }); for (let k = 0; k < 3; k++) { const j = (k + 1) % 3; m.f(A[k], A[j], B[j]); m.f(A[k], B[j], B[k]); } m.free();
      const cc = ['#e6b94e', '#dd7a56', '#f4ecd6', '#cf93b0', '#8fa6c9'][i % 5], R = .034 + .016 * r(); m.ex(1).col(cc).ink(.4).part(); for (let k = 0; k < 7; k++) { const f = k / 7 * 6.283 + i, d = no([Math.cos(f), .35, Math.sin(f)]); leafy([tx, y + h, tz], d, R * 1.5, R * .42); } m.free(); m.col('#a9713a').ink(.3).at(tx, y + h + .004, tz, () => m.ball(R * .34, 7, 5)); }
    // strands that hang over the gutter
    for (let i = 0; i < 5; i++) { const g = (i + t) % 2 ? 1 : -1, q = mx(b + .1, a - .1, (i + .3 + .5 * r()) / 5), l = .22 + .34 * r(), P = [[g * .7, 3.29, q]]; for (let k = 1; k <= 6; k++) { const u = k / 6; const y = 3.31 - l * u ** 1.3 - .1 * u; P.push([g * Math.max(.775, rx(y) + .028), y, q + .05 * Math.sin(k * 1.4 + i)]); } m.ex(.15).col(C.leaf3).ink(.25).tube(P, .006, 4); m.col(i % 2 ? C.leaf : C.leaf2).ink(.35).part(); P.forEach((p, k) => { if (k) for (const e of [-1, 1]) { m.ex(.12 * k); leafy(p, no([g * .5, -.5 + .2 * e, e * .8]), .085, .028); } }); m.free(); } });
  // one sunflower that nobody planted, leaning over the rear left corner
  const S = [[-.46, 3.26, -4.55], [-.47, 3.5, -4.56], [-.5, 3.74, -4.6], [-.57, 3.9, -4.68]]; m.ex(.3).col(C.leaf3).ink(.6).tube(S, t => .014 - .004 * t, 6, { smooth: 4 }); m.part().col(C.leaf); for (const [p, d] of [[S[1], [.8, .3, .3]], [S[1], [-.8, .2, -.2]], [S[2], [.4, .1, -.9]], [S[2], [-.7, .3, .5]]]) leafy(p, no(d), .2, .055); m.free();
  m.ex(.8); ax(m, S[3], [-.55, .35, -.75], () => { m.part().col('#e8b63f').ink(.6); for (let i = 0; i < 15; i++) { const f = i / 15 * 6.283; leafy([.06 * Math.cos(f), .012, .06 * Math.sin(f)], no([Math.cos(f), .12 + .1 * (i % 3), Math.sin(f)]), .1, .024); } m.free(); m.col('#7a5230').ink(.5).lathe([[0, -.02], [.05, -.012], [.076, .012], [.06, .03], [0, .036]], 18); });
  // a nesting box on a stick between two trays, its door toward the street
  m.ex(0).col(C.wood2).ink(.6); rod(m, [.44, 3.2, -2.065], [.46, 3.62, -2.07], .014, 6); m.at(.46, 3.6, -2.07, () => { m.col('#c7895a').ink(.8).box(.17, .19, .15, .006); m.extrude([[-.085, .188], [.085, .188], [0, .252]], .14); m.col('#8fa58f'); for (const g of [-1, 1]) place(m, [g * .8, -.6, 0], [g * .6, .8, 0], [0, 0, 1], [g * .055, .22, 0], () => m.box(.155, .016, .2, .003)); m.col(C.rub).ink(.5); ax(m, [.0865, .11, 0], [1, 0, 0], () => m.disc(.027, 14, 0)); m.col(C.wood2).ink(.4); rod(m, [.08, .055, 0], [.125, .055, 0], .005, 5); });
  // a dented watering can on a cord
  m.ex(0).at(.52, ry(.52) + .01, -.28, () => { m.col('#9fb0a4').ink(.8).lathe([[0, 0], [.092, 0], [.095, .02], [.088, .17], [.094, .18], [.05, .205]], 18); m.tube([[0, .04, .08], [0, .1, .18], [0, .2, .27]], t => .02 - .008 * t, 8); m.col('#b8c4b6').at(0, .2, .27, () => m.ell(.036, .02, .03, 10, 6)); m.col('#7f8f85').ink(.6).tube([[0, .19, .05], [0, .29, 0], [0, .24, -.1], [0, .07, -.094]], .009, 6, { smooth: 5 }); }); m.col(C.wood).ink(.3).tube([[.52, ry(.52) + .24, -.28], [.6, 3.3, -.42], [.72, 3.26, -.61]], .006, 4, { smooth: 4 });
  return m.ex(0);
}

// ---------------------------------------------------------------- age: chips to primer and steel, scrapes, patches, stickers
function marks(m) {
  const r = rng(77), chip = (s, y, a, b, k) => { m.ink(.1); blot(m, s, y, a, b, .004, C.prim, k, 10); if (a > .018) blot(m, s + a * .1, y - b * .1, a * .6, b * .55, .0075, C.steel, k + 500, 8); };
  for (let i = 0; i < 40; i++) { const s = mx(S0, S1, r()); if ((s > D1[0] - .1 && s < D1[1] + .1) || (s > D2[0] - .1 && s < D2[1] + .1)) continue; chip(s, skirt(s) + .055 + .1 * r() * r(), .014 + .04 * r(), .01 + .022 * r(), 100 + i); }
  for (const [h, n] of [[D1, 7], [D2, 11]]) for (let i = 0; i < n; i++) { const g = i % 2; chip(g ? h[1] + .035 : h[0] - .035, mx(.6, 1.34, r()), .012, .02 + .035 * r(), 200 + i + n * 20); }
  for (let i = 0; i < 8; i++) { const s = (r() - .5) * 2.3, y = .60 + .34 * r() * r(); if (Math.abs(s) > .22 || y < .74) chip(s, y, .008 + .034 * r() * r(), .007 + .012 * r(), 300 + i); }
  // the dent at the right front corner: creases and scraped paint
  m.ink(.1); blot(m, 1.25, .86, .19, .05, .005, C.prim, 41, 13); blot(m, 1.31, .855, .11, .024, .0085, C.steel, 42, 11); for (const [a, b, c, d] of [[1.02, .97, 1.5, .93], [1.05, .76, 1.46, .73], [1.12, .81, 1.6, .785]]) line(m, [0, .3, .6, 1].map(t => [mx(a, c, t), mx(b, d, t) + .008 * Math.sin(t * 9)]), .011, C.red2, .006, .3); for (const y of [.80, .825, .885, .905]) line(m, [[1.1 + (y - .8), y], [1.3, y + .004], [1.47 + (y - .8) * .8, y - .004]], .007, C.prim, .0065);
  // rain from the gutter and below the window corners
  for (const h of [...WR, ...WL]) for (const s of [h[0] + .03, h[1] - .04]) { if (r() < .75) drip(m, s, 1.385, 1.38 - .1 - .24 * r(), .018 + .02 * r(), C.red2); if (r() < .5) drip(m, s + (s < (h[0] + h[1]) / 2 ? -.09 : .09), 2.6, 2.5 - .3 * r(), .02, '#d9c8a0'); }
  for (const z of [-4.5, -1.9, 1.95, 4.45]) for (const s of [R_(z), L_(z)]) { m.ink(0); blot(m, s, skirt(s) + .07, .05 + .04 * r(), .022, .0045, C.rust, 600 + z * 10 | 0, 8); drip(m, s + .02, skirt(s) + .09, skirt(s) + .03, .02, C.rust, .005); }
  // a riveted repair plate in an older red, and fresh touch-up paint that ran
  const a = L_(-2.36), b = L_(-3.05), p0 = Math.min(a, b), p1 = Math.max(a, b); run(m, p0, p1, .94, [[0, 0], [0, .011], [.33, .011], [.33, 0]], '#94483c', .7, true); rivs(m, p0, p1, .965, .1, '#94483c', 8, .011); rivs(m, p0, p1, 1.245, .1, '#94483c', 9, .011);
  m.ink(.12); blot(m, R_(-1.32), 1.0, .22, .13, .0045, '#ae3b32', 51, 14); for (const [d, l] of [[-.1, .16], [.02, .24], [.09, .12]]) drip(m, R_(-1.32) + d, .95, .95 - l, .022, '#ae3b32', .005);
  m.ink(.12); blot(m, -1.62, 1.86, .06, .05, .004, C.cream2, 52); blot(m, R_(-.79), 2.2, .05, .11, .004, '#fbf3dc', 53, 11);
  // the row of stickers passengers left beside the middle door
  [[1.33, 1.215, .05], [1.22, 1.225, -.08], [1.115, 1.205, .02], [1.0, 1.222, .11], [.9, 1.208, -.04], [.80, 1.13, .16]].forEach(([z, y, t], i) => sk(m, R_(z), y - .04, .0045 + i * .0004, () => { m.col('#fbf5e6').ink(.3); const w = .042, c = Math.cos(t), s = Math.sin(t), q = (x, h) => [x * c - h * s, .04 + x * s + h * c, 0]; m.quad(q(-w, -w), q(w, -w), q(w, w), q(-w, w), sub(STICK(), i / 6, (i + 1) / 6)); }));
  // enamel route boards on both sides and the gold fleet number
  for (const s of [R_(2.7), L_(2.7)]) { run(m, s - .40, s + .40, 1.105, [[0, 0], [0, .016], [.165, .016], [.165, 0]], C.alu, .7, true); m.col('#2d2a32').ink(.25); decal(m, s - .385, s + .385, 1.112, 1.263, .0195, SIGN(), 2); } m.ink(0); for (const s of [R_(3.98), L_(3.98), L_(-4.15)]) m.col(low(s, 1.16)) && decal(m, s - .15, s + .15, 1.10, 1.225, .0045, NUM(), 1);
}

// ---------------------------------------------------------------- folding doors: panels hinged in pairs, open 0 closed .. 1 folded into the step well
function leaf(m, A, B, c, k) {
  const w = Math.hypot(B[0] - A[0], B[1] - A[1]) - .008, x = no([B[0] - A[0], 0, B[1] - A[1]]), i0 = m.nv, y0 = .465, y1 = 2.42, t = .034, f = .052, d = k % 2;
  place(m, x, [0, 1, 0], cr(x, [0, 1, 0]), [A[0], 0, A[1]], () => { const b = (a, e, p, q, z = t, o = 0) => m.at((a + e) / 2, p, o, () => m.box(e - a, q - p, z, .005));
    m.col(c).ink(.75); b(.004, f, y0, y1); b(w - f, w, y0, y1); b(f, w - f, y1 - .08, y1); b(f, w - f, 1.375, 1.50); b(f, w - f, y0, y0 + .13); m.col(mix(c, C.red2, .3)).ink(.5); b(f, w - f, y0 + .13, 1.375, .014); m.col(c).ink(.45); b(w / 2 - .013, w / 2 + .013, y0 + .2, 1.31, .024);
    m.col(C.alu2).ink(.5); b(.014, w - .014, y0 + .012, y0 + .115, t + .008); m.col(C.alu).ink(.35); b(.006, w - .002, 1.405, 1.46, t + .007); m.col(C.rub).ink(.3); b(f, f + .012, 1.5, y1 - .08, .022); b(w - f - .012, w - f, 1.5, y1 - .08, .022); b(f, w - f, 1.5, 1.512, .022); b(f, w - f, y1 - .092, y1 - .08, .022); b(d ? w - .001 : -.004, d ? w + .006 : .005, y0, y1, .026);
    m.col(C.steel).ink(.35); for (const y of [.72, 1.34, 2.2]) m.at(d ? .004 : w, y + .01 * k, .019, () => m.cyl(.012, .012, .09, 8)); m.col(C.brass).ink(.5); if (d) m.tube([[w - .03, 1.02, .018], [w - .03, 1.03, .05], [w - .03, 1.3, .05], [w - .03, 1.31, .018]], .009, 6);
    m.col(C.prim).ink(0); for (let i = 0; i < 3; i++) { const q = y0 + .16 + .17 * i + .05 * (k % 3); m.at(i % 2 ? .02 : w - .022, q, t / 2 + .002, () => m.box(.012, .03 + .01 * i, .003)); } });
  for (let i = i0; i < m.nv; i++) m.P[i * 3] += hw(m.P[i * 3 + 1]) - HW;                 // follow the lean of the body side
}
function leaves(m, open) { const a = cl(open) * 1.46, x0 = HW - .046; m.mat('cel').ex(0);
  const pair = (zj, g, w, c, k) => { const p = [x0, zj], q = [x0 - w * Math.sin(a), zj - g * w * Math.cos(a)], e = [x0, zj - g * 2 * w * Math.cos(a)]; if (g > 0) { leaf(m, p, q, c, k); leaf(m, q, e, c, k + 1); } else { leaf(m, e, q, c, k + 1); leaf(m, q, p, c, k); } };
  pair(5.494, 1, .4165, C.red, 2); pair(.634, 1, .3155, C.odd, 4); pair(-.634, -1, .3155, C.odd, 6); return m; }

// ---------------------------------------------------------------- who drives it: the crowd's own figure kit, one more person in the company's uniform
// (younger than the conductor at the stop, no moustache), on the stool, right hand on the controller, left hand on the brake wheel
const SEAT = [-.52, .92, 5.36];
const CREW = await (async () => { try {
  const { CAST, POSE, person } = await import('./insanlar.js'), base = CAST[13], S = POSE.sit, dark = '#2b1d1c';
  const own = { ...base, name: 'tram driver', skin: '#b97f5b', make(f, m, r, full) { return base.make(new Proxy(f, { get: (t, k) => k === 'tache' ? () => t : k === 'hair' ? o => t.hair({ ...o, col: dark }) : k === 'face' ? o => t.face({ ...o, age: .15, brow: { ...o.brow, col: dark } }) : typeof t[k] === 'function' ? t[k].bind(t) : t[k], set: (t, k, v) => { t[k] = v; return true; } }), m, r, full); } };
  CAST.push(own); const p = person(CAST.length - 1); CAST.pop();                             // person() has read its entry by now: the cast is left as it was
  return (await p).done().still({ ...S, hips: { p: [0, -.33, 0], r: [-.10, 0, 0] }, spine: [.04, -.04, 0], chest: [.03, -.05, 0], neck: [0, .08, 0], head: [-.02, .30, -.03],
    arm: { R: { to: [-.35, 1.05, .405], pole: [-.8, -.7, -.3], f: [-.06, -.28, .96], n: [.05, -.95, -.28] }, L: { to: [.295, .915, .36], pole: [.8, -.7, -.3], f: [-.12, -.36, .92], n: [-.1, -.92, -.37] } },
    hand: { L: { curl: [.6, .8, .85, .85, .85], spread: 0 }, R: { curl: [.55, .75, .8, .85, .85], spread: 0 } },
    leg: { L: { to: [.13, .012, .33], pole: [.25, 0, 1], foot: [0, .14], toe: 0 }, R: { to: [-.13, .012, .36], pole: [-.25, 0, 1], foot: [0, -.12], toe: 0 } } });
} catch (e) { console.warn('eksik surucu ' + e); return null; } })();
function crew(m) { if (!CREW) return; const b = m.nv; m.add(CREW, M4.t(...SEAT)); for (let i = b * 4; i < m.C.length; i += 4) if (m.C[i + 2] > m.C[i] * 1.15 && m.C[i] + m.C[i + 1] + m.C[i + 2] < 420) for (let j = 0; j < 3; j++) m.C[i + j] *= .3; }      // the cloth dark enough to survive the bleaching

export function tram(closed = true, o = {}) {
  const m = new Mesh(); shell(m); windows(m); roof(m); front(m); tail(m); posts(m); const b = m.nv; under(m); bogie(m, BZ, 1); bogie(m, -BZ, 2); soot(m, b, .13, .55); marks(m); if (o.garden !== false) plants(m);
  m.mat('cel').ex(0); rails(m); stand(m); bead(m); crew(m);
  m.col(C.ceil).ink(.5).ex(0).grid(12, 14, (u, v) => { const x = mx(-1.05, 1.05, u); return [x, 2.67 + .36 * (1 - (x / 1.06) ** 2), mx(-5.6, 5.6, v)]; });             // the arched ceiling seen through the windows
  if (closed !== false && closed !== 'open') leaves(m, 0); return done(m);
}
export function doors(side = 1, open = 1) { const m = leaves(new Mesh(), open); done(m); if (side < 0) for (let i = 0; i < m.nv; i++) { m.P[i * 3] *= -1; m.N[i * 3] *= -1; } return m; }
export function garden() { return done(plants(new Mesh().mat('cel'))); }

const SY = FLOOR + .435, ROWL = [3.20, 2.25, 1.30, -3.30], ROWR = [3.25, 2.30, 1.35, -1.45, -2.40, -3.35], RAIL = 2.36;
export const SEATS = [...ROWL.flatMap(z => [[-.86, SY, z], [-.42, SY, z]]), ...ROWR.map(z => [.85, SY, z])];   // top of each seat pan, everybody faces +Z
export const DRIVER = [-.05, FLOOR, 5.42];
const arch = x => 2.67 + .36 * (1 - (x / 1.06) ** 2);               // height of the ceiling at x
const NOTE = () => pic('note', 480, 46, (g, w, h) => [['MIND THE', 'STEP', '#f3e6c2', '#8a3a30'], ['ON TIME', 'SINCE TUESDAY', '#dfe6d3', '#3f5a4c'], ['FOUND', 'ONE UMBRELLA', '#f6edd8', '#4a3f4c'], ['PLEASE HOLD', 'ON TO SOMETHING', '#ecd2b4', '#6a3b30']].forEach(([a, b, c, k], i) => { const x = i * 120; g.fillStyle = c; g.fillRect(x, 0, 120, h); g.strokeStyle = k; g.lineWidth = 2; g.strokeRect(x + 4, 4, 112, h - 8); put(g, a, x + 16, 15, 88, 17, k, 800); put(g, b, x + 12, 32, 96, 15, k, 700); }));
const TAG = () => pic('tag', 60, 32, (g, w, h) => { g.fillStyle = '#efe0b8'; g.fillRect(0, 0, w, h); put(g, 'LOST', 14, 17, 40, 22, '#7c332c', 800); g.fillStyle = '#7c5a40'; g.beginPath(); g.arc(7, 16, 3, 0, 7); g.fill(); });
const DIAL = () => pic('dial', 64, 64, (g, w) => { g.fillStyle = '#f4ecd6'; g.fillRect(0, 0, w, w); g.strokeStyle = '#4a4148'; g.lineWidth = 2; for (let i = 0; i <= 10; i++) { const a = PI * (.75 + 1.5 * i / 10), k = i % 5 ? 23 : 19; g.beginPath(); g.moveTo(32 + k * Math.cos(a), 32 + k * Math.sin(a)); g.lineTo(32 + 27 * Math.cos(a), 32 + 27 * Math.sin(a)); g.stroke(); } g.strokeStyle = '#a5352d'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 32); g.lineTo(17, 21); g.stroke(); });

function bench(m, x, z, w, k) {                                     // varnished slats on a cast iron frame
  const r = rng(900 + k), v = ['#b56f41', '#a9653c', '#c07c4a'][k % 3], fix = k == 4 ? 2 : k == 7 ? 9 : -1, F = FLOOR; m.ink(.5);
  [[.222, .42], [.166, .438], [.105, .434], [.042, .425], [-.021, .416], [-.084, .411], [-.147, .415]].forEach(([a, b], i) => { m.col(i == fix ? '#e0bd86' : mix(v, C.wood2, .45 * r())); m.at(x + (r() - .5) * .006, F + b, z + a, () => m.box(w, .016, .053, .004)); });
  [[-.222, .50], [-.237, .567], [-.253, .634], [-.269, .701], [-.285, .768]].forEach(([a, b], i) => { m.col(i + 7 == fix ? '#e0bd86' : mix(v, C.wood2, .45 * r())); place(m, [1, 0, 0], [0, .973, -.23], [0, .23, .973], [x + (r() - .5) * .006, F + b, z + a], () => m.box(w, .055, .014, .004)); });
  m.col(mix(v, C.wood2, .4)).ink(.65).tube([[x - w / 2, F + .853, z - .305], [x + w / 2, F + .853, z - .305]], .021, 8);
  for (const g of [-1, 1]) { const X = x + g * (w / 2 - .055); m.col(C.iron2).ink(.55); m.tube([[X, F, z + .235], [X, F + .07, z + .17], [X, F + .22, z + .145], [X, F + .34, z + .18], [X, F + .415, z + .225]], .0125, 6, { smooth: 3 }); m.tube([[X, F, z - .25], [X, F + .1, z - .18], [X, F + .27, z - .165], [X, F + .42, z - .19], [X, F + .84, z - .316]], .0125, 6, { smooth: 3 }); m.tube([[X, F + .408, z + .22], [X, F + .398, z], [X, F + .4, z - .185]], .010, 5); m.tube([[X, F + .22, z + .145], [X, F + .17, z], [X, F + .24, z - .165]], .008, 5, { smooth: 3 }); for (const e of [.235, -.25]) m.at(X, F, z + e, () => m.box(.055, .012, .07, .003)); }
  const q = x + (x < 0 ? 1 : -1) * (w / 2 - .02); m.col(C.steel).ink(.7).tube([[q, F + .66, z - .275], [q, F + .88, z - .352], [q, F + 1.03, z - .385], [q, F + 1.075, z - .35], [q, F + 1.04, z - .30], [q, F + .89, z - .268]], .0135, 7, { smooth: 4 });      // the grip on the corner of the back
}
function strap(m, x, z, k, r) {
  const a = (r() - .5) * .3, l = .15 + .035 * r(), c = k % 5 == 2 ? '#7a4422' : '#3a2018'; place(m, [0, 0, 1], [Math.sin(a), Math.cos(a), 0], [-Math.cos(a), Math.sin(a), 0], [x, RAIL, z], () => {
    m.ex(0).col(c).ink(.55); ax(m, [-.015, 0, 0], [1, 0, 0], () => m.cyl(.0215, .0215, .03, 10)); m.ex(.3); m.at(0, -l, 0, () => m.box(.027, l, .009, .002)); m.ex(.35).col(C.brass).ink(.3); m.at(0, -l * .5, .003, () => m.box(.035, .022, .01, .002));
    if (k == 6) m.ex(.6).col('#cbb083').ink(.55).tube([[0, -l, 0], [-.05, -l - .05, 0], [-.04, -l - .12, 0], [.03, -l - .125, 0], [.05, -l - .05, 0]], .007, 6, { closed: true, smooth: 4 }); else { m.ex(.6).col(k % 3 ? '#542c18' : '#eadfc6').ink(.7); m.at(0, -l - .055, 0, () => ax(m, [0, 0, 0], [0, 0, 1], () => m.torus(.055, .0095, 18, 5))); } }); m.ex(0);
}
function stand(m) {                                                 // where the driver works: controller, brake wheel, gauges, stool
  const F = FLOOR; m.ink(.5); for (let i = 0; i < 8; i++) { m.col(i % 3 ? C.wood2 : '#a3744a'); m.at(-.46, F + .002, 5.20 + i * .088, () => m.box(1.04 - .012 * i * i * .4, .024, .058, .004)); }
  m.push().t(-.68, F, 5.99).s(1, 1.07, 1); m.col('#403d45').ink(.9).lathe([[.2, 0], [.2, .05], [.175, .075], [.172, .78], [.19, .8], [.197, .83], [.197, .86]], 30); m.col(C.steel).ink(.4); for (const y of [.12, .72]) m.at(0, y, 0, () => m.torus(.176, .008, 30, 5)); m.col('#4c4952').ink(.55).at(0, .17, -.172, () => m.box(.17, .5, .022, .008)); m.col(C.brass).ink(.4).at(0, .5, -.186, () => m.box(.09, .05, .006, .002)); for (const y of [.22, .62]) m.at(.092, y, -.172, () => m.cyl(.011, .011, .05, 8));
  m.col(C.brass).ink(.75).lathe([[.19, .86], [.186, .876], [.06, .884], [.052, .925], [.034, .945], [0, .948]], 30); m.col('#6d4c2a').ink(0); for (let i = 0; i < 10; i++) { const f = 2.2 + i * .3; bar(m, [.13 * Math.cos(f), .884, .13 * Math.sin(f)], [.17 * Math.cos(f), .881, .17 * Math.sin(f)], .008, .004); }
  m.col(C.brass).ink(.7).tube([[0, .935, 0], [-.07, .95, -.05], [-.15, .945, -.105], [-.2, .95, -.14]], t => .019 - .006 * t, 8, { smooth: 4 }); m.col('#8d5132').ink(.65).at(-.2, .94, -.14, () => m.lathe([[.012, 0], [.02, .02], [.016, .05], [.027, .085], [.022, .115], [0, .122]], 14)); m.col(C.steel).ink(.5).tube([[.12, .88, .05], [.12, .92, .05], [.165, .93, -.02]], .009, 6).at(.165, .915, -.02, () => m.ball(.018, 10, 7)); m.pop();
  // hand brake: brass wheel with S spokes on a column, chain drum at its foot
  m.push().t(-.18, F, 5.98).s(1, 1.07, 1); m.col(C.iron).ink(.7).lathe([[.075, 0], [.075, .02], [.04, .05], [.032, .1], [.028, .84], [.036, .86], [.036, .9]], 16); m.col(C.steel).ink(.5).at(0, .2, 0, () => m.lathe([[.06, 0], [.045, .02], [.045, .07], [.06, .09]], 16)); m.at(0, .905, 0, () => { m.col(C.brass).ink(.85).torus(.185, .0145, 40, 8); m.ink(.6).lathe([[.036, -.02], [.04, 0], [.03, .025], [.014, .04], [0, .042]], 16); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .3, P = []; for (let j = 0; j <= 8; j++) { const t = j / 8, f = a + .5 * Math.sin(t * 2 * PI) * (1 - t * .3), d = mx(.03, .18, t); P.push([d * Math.cos(f), .004, d * Math.sin(f)]); } m.tube(P, .009, 6); } m.col('#8d5132').ink(.5).at(.13, .012, -.13, () => m.lathe([[.012, 0], [.018, .03], [.022, .07], [0, .085]], 12)); }); m.pop();
  // wooden shelf below the windscreen: two gauges with their copper pipes, a tea glass, a geranium
  run(m, -.66, .66, 1.468, [[0, -.058], [0, -.23], [.022, -.23], [.022, -.058]], C.wood, .65, true);
  for (const [x, R] of [[-.09, .062], [.07, .05]]) { ax(m, [x, 1.415, 6.23], [0, .3, -1], () => { m.col(C.brass).ink(.75).lathe([[R * .9, -.05], [R, -.04], [R + .008, .0], [R, .012], [R - .006, .006]], 24); }); place(m, [-1, 0, 0], [0, .958, .287], [0, .287, -.958], [x, 1.415 + .002, 6.223], () => { m.col('#f4ecd6').ink(.3); plate(m, R - .004, DIAL(), 22, .003); }); }
  m.col('#b9774a').ink(.45).tube([[-.09, 1.37, 6.26], [-.09, 1.2, 6.27], [-.05, 1.08, 6.27], [-.05, .82, 6.25]], .009, 6, { smooth: 4 }).tube([[.07, 1.37, 6.26], [.075, 1.24, 6.27], [.02, 1.13, 6.27], [.02, .82, 6.25]], .008, 6, { smooth: 4 });
  m.at(-.50, 1.492, 6.30, () => { m.col('#c9784a').ink(.6).lathe([[.036, 0], [.05, .075], [.055, .078], [.055, .09], [.045, .086]], 16); m.col(C.leaf).ink(.4).part(); const r = rng(8); for (let i = 0; i < 16; i++) { const f = r() * 6.3, u = .05 + .09 * r(), d = no([Math.cos(f), .5, Math.sin(f)]), p = [.03 * Math.cos(f), .06 + u, .03 * Math.sin(f)], n = [0, 1, 0], s = no(cr(d, n)), a = m.v(p, n, 0, 0), b = m.v(ad(ad(p, sc(d, .03)), sc(s, .026)), n, 0, 0), c = m.v(ad(p, sc(d, .065)), n, 0, 0), e = m.v(ad(ad(p, sc(d, .03)), sc(s, -.026)), n, 0, 0); m.f(a, b, c); m.f(a, c, e); } m.free(); m.col('#d65c4a').ink(.4); for (const [a, b, c] of [[.02, .19, 0], [-.03, .17, .03], [0, .165, -.04]]) m.at(a, b, c, () => m.ball(.022, 9, 6)); });
  m.at(.50, 1.492, 6.30, () => { m.col('#dfe4d8').ink(.6).lathe([[.026, 0], [.03, .04], [.034, .085], [.03, .083], [.027, .03]], 16); m.col('#a9612f').ink(.2).disc(.0295, 14, .062); m.col(C.porc).ink(.5).lathe([[.02, -.002], [.052, .004], [.056, .01]], 18); });
  m.push().t(-.52, F + .024, 5.36).s(1, .874, 1); m.col(C.iron).ink(.65).lathe([[.15, 0], [.15, .014], [.03, .04], [.024, .1], [.024, .56]], 20); m.at(0, .2, 0, () => m.torus(.11, .009, 24, 6)); for (const f of [0, 2.1, 4.2]) rod(m, [.02 * Math.cos(f), .2, .02 * Math.sin(f)], [.11 * Math.cos(f), .2, .11 * Math.sin(f)], .007, 5); m.col('#8e4a3c').ink(.8).lathe([[.06, .555], [.165, .565], [.182, .59], [.172, .622], [.09, .634], [0, .628]], 24); m.col('#c08a55').ink(.35); m.quad([.03, .637, -.02], [.1, .634, -.03], [.11, .632, .05], [.025, .637, .055]); m.pop();
  // the half wall behind the driver, tongue and groove, with the red extinguisher; a blue bead against bad luck hangs behind the glass
  for (let i = 0; i < 9; i++) { m.col(mix('#a86a40', C.wood2, .5 * ((i * 7) % 5) / 5)).ink(.45); m.at(-1.085 + i * .076, F, 4.86, () => m.box(.074, .92 + .002 * (i % 3), .024, .004)); } m.col(C.wood2).ink(.6); m.at(-.78, F + .92, 4.86, () => m.box(.72, .035, .055, .008)); m.col(C.brass).ink(.6).tube([[-1.1, F + 1.04, 4.86], [-.42, F + 1.04, 4.86], [-.42, F + .95, 4.86]], .011, 7); m.col(C.steel).ink(.7).tube([[-.42, F, 4.86], [-.42, arch(-.42), 4.86]], .0165, 9);
  m.at(-.66, F + .22, 4.955, () => { m.col('#c2402f').ink(.8).lathe([[.05, 0], [.057, .015], [.057, .3], [.04, .34], [.018, .355], [.018, .38]], 18); m.col(C.iron2).ink(.5).at(0, .38, 0, () => m.box(.03, .03, .08, .005)); m.tube([[0, .39, .03], [.06, .36, .04], [.075, .2, .02], [.06, .1, .01]], .008, 6, { smooth: 4 }); m.col('#f4ecd6').ink(.2).at(0, .14, .056, () => m.box(.05, .08, .005)); });
}
function bead(m) { m.at(-.06, 2.10, 6.28, () => { m.col('#3a2018').ink(.4); rod(m, [0, .04, 0], [0, .22, .02], .003, 4); ax(m, [0, 0, 0], [0, 0, 1], () => { m.col('#123f9c').ink(.7).lathe([[0, -.006], [.043, -.006], [.047, 0], [.043, .006], [0, .006]], 22); m.col('#f4f1e4').ink(.3).disc(.027, 18, .0075); m.col('#5fb2dc').ink(.2).disc(.018, 16, .0085); m.col('#0a0a12').ink(0).disc(.009, 12, .0095); }); }); }
function rails(m) {                                                 // poles with flanges, the two hand rails, leather straps
  const F = FLOOR, r = rng(55);
  m.col(C.steel); for (const [x, z] of [[.63, .74], [.63, -.74], [.70, 4.56], [-.28, -1.35], [-.28, -2.45], [-.24, .30], [.40, -4.55]]) { const y = arch(x); m.col(C.steel).ink(.7).tube([[x, F, z], [x, y, z]], .0165, 9); m.col(C.alu2).ink(.5); m.at(x, F, z, () => m.lathe([[.045, 0], [.045, .008], [.022, .03]], 14)); m.at(x, y - .03, z, () => m.lathe([[.022, 0], [.045, .022], [.045, .03]], 14)); m.at(x, RAIL - .022, z, () => m.lathe([[.0175, 0], [.026, .012], [.026, .032], [.0175, .044]], 12)); }
  for (const x of [-.44, .44]) { m.col(C.steel).ink(.65).tube([[x, RAIL, -4.7], [x, RAIL, 4.98]], .0145, 8); for (const z of [-4.68, -3.1, -1.5, .1, 1.7, 3.2, 4.33, 4.95]) { const y = arch(x); m.col(C.brass).ink(.45); rod(m, [x, RAIL, z], [x, y, z], .009, 6); m.at(x, y - .016, z, () => m.lathe([[.012, 0], [.034, .012], [.034, .018]], 12)); m.at(x, RAIL - .02, z, () => m.lathe([[.012, 0], [.023, .02], [.012, .04]], 10)); } }
  [[-.44, 3.7], [-.44, 2.75], [-.44, 2.1], [-.44, .75], [-.44, -.42], [-.44, -1.0], [-.44, -2.0], [-.44, -2.75], [-.44, -3.9], [.44, 3.75], [.44, 2.6], [.44, 1.15], [.44, .52], [.44, -.38], [.44, -.98], [.44, -2.7], [.44, -3.75], [-.44, 4.76], [-.44, 4.52], [.44, 4.76], [.44, 4.52]].forEach(([x, z], k) => strap(m, x, z + (r() - .5) * .08, k, r));
}
// ---------------------------------------------------------------- the light inside: the sun thrown back by the panes across the street, in through the left windows
// Every pane over there hangs a little differently, so each window has its own slope: ty = fall, tz = drift per metre across the car. A ray is named by the place
// where it crosses the glass (z, y). Sash, rail, vents and blinds are cut out there; benches, poles and people by a depth map laid on the glass. What is reached is
// drawn again over the same triangles in the colour of the light, with the same ink ids, so battens, slats and lines stay what they were.
const GLASS = -1.165, SUN = (() => { const r = rng(31), V = HOLES.map(h => { const w = h[1] - h[0]; if (!h[2] || h[3] != HEAD || w <= .8) return []; const q = mx(h[0], h[1], .5 + (r() - .5) * .04), op = r() < .55 ? r() * .4 * w : 0; return [q, q - op + .02].map(s => (s - h[0]) / w); });      // the same dice as windows(): the vents cast their own bars
  return [[4.46, 3.46, .62, -.30], [3.20, 2.20, .70, -.34], [1.94, .94, .66, -.31], [.66, -.66, .72, -.36], [-.94, -1.94, .66, -.32], [-2.20, -3.20, .70, -.35], [-3.46, -4.46, .64, -.30]].map(([z1, z0, ty, tz], k) => ({ z0, z1, ty, tz, bars: V[10 + k].map(f => mx(z0, z1, f)), blind: k == 2 ? 1.98 : k == 4 ? 2.06 : 9, far: k })); })();
const pane = (L, z, y) => { const a = Math.min(z - L.z0, L.z1 - z) - .026, b = Math.min(y - SILL, HEAD - y) - .026; let d = a < .045 && b < .045 ? .045 - Math.hypot(.045 - a, .045 - b) : Math.min(a, b);      // metres to the nearest bar, below zero behind one
  d = Math.min(d, Math.abs(y - 2.165) - .019, L.blind - y); if (y > 2.165) for (const q of L.bars) d = Math.min(d, Math.abs(z - q) - .011); return d; };
// the people as the scene seats them (kalabalik.js, SITS and HANG): they shade the floor, laps and knees catch the light. Change the seating there, change it here
const RIDERS = await (async () => { try {
  const { CAST, POSE, person } = await import('./insanlar.js'), mute = fn => { const d = ATLAS.draw; ATLAS.draw = () => [0, 0, 0, 0]; try { return fn(); } finally { ATLAS.draw = d; } };      // these copies only lend their shape, their pictures are drawn once, by the crowd
  const lend = (k, q) => { const c = CAST[k]; CAST.push({ ...c, make(f, m, r, full) { f.k = k; return mute(() => c.make(f, m, rng(100 + k), full)); } }); const p = person(CAST.length - 1); CAST.pop(); return p.then(f => mute(() => f.done().still(POSE[q]))); };
  return await Promise.all([...[[0, 7, 'sitsleep', 1], [1, 3, 'sitread', 1], [2, 10, 'sit', 1], [3, 13, 'sitread', 1], [5, 1, 'sitsleep', 0], [8, 5, 'sitread', 1], [10, 2, 'sit', 0]].map(async ([n, k, q, warm]) => ({ m: await lend(k, q), at: [SEATS[n][0], SEATS[n][1] - .46, SEATS[n][2]], ry: 0, warm })),
    ...[[.34, 2.6, 0, -.5], [-.34, .75, 6, .4]].map(async ([x, z, k, ry]) => ({ m: await lend(k, 'strap'), at: [x, FLOOR, z], ry, warm: 0 }))]);
} catch (e) { console.warn('eksik yolcu ' + e); return []; } })();
function veil(L, solids) {                                          // the first thing every ray meets, on a grid of one centimetre
  const q = .01, nz = Math.ceil((L.z1 - L.z0) / q) + 1, ny = Math.ceil((HEAD - SILL) / q) + 1, D = new Float32Array(nz * ny).fill(9), u = [0, 0, 0], v = [0, 0, 0], d = [0, 0, 0];
  for (const { P, I } of solids) for (let t = 0; t < I.length; t += 3) {
    for (let j = 0; j < 3; j++) { const i = I[t + j] * 3; d[j] = P[i] - GLASS; u[j] = (P[i + 2] - L.tz * d[j] - L.z0) / q; v[j] = (P[i + 1] + L.ty * d[j] - SILL) / q; }
    const ua = Math.min(u[0], u[1], u[2]), ub = Math.max(u[0], u[1], u[2]), va = Math.min(v[0], v[1], v[2]), vb = Math.max(v[0], v[1], v[2]); if (ub < 0 || ua > nz - 1 || vb < 0 || va > ny - 1 || Math.min(d[0], d[1], d[2]) < .03) continue;
    for (let j = 0; j < 3; j++) { const a = Math.round(u[j]), b = Math.round(v[j]); if (a >= 0 && b >= 0 && a < nz && b < ny && d[j] < D[b * nz + a]) D[b * nz + a] = d[j]; }
    const den = (v[1] - v[2]) * (u[0] - u[2]) + (u[2] - u[1]) * (v[0] - v[2]); if (Math.abs(den) < 1e-9) continue;
    for (let b = Math.max(0, Math.ceil(va)); b <= Math.min(ny - 1, Math.floor(vb)); b++) for (let a = Math.max(0, Math.ceil(ua)); a <= Math.min(nz - 1, Math.floor(ub)); a++) {
      const w0 = ((v[1] - v[2]) * (a - u[2]) + (u[2] - u[1]) * (b - v[2])) / den, w1 = ((v[2] - v[0]) * (a - u[2]) + (u[0] - u[2]) * (b - v[2])) / den, w2 = 1 - w0 - w1; if (w0 < -1e-3 || w1 < -1e-3 || w2 < -1e-3) continue; const e = w0 * d[0] + w1 * d[1] + w2 * d[2]; if (e < D[b * nz + a]) D[b * nz + a] = e; } }
  const B = D.map((d, i) => pane(L, L.z0 + (i % nz) * q, SILL + Math.floor(i / nz) * q) < 0 ? 0 : d);      // the same with the bars in it
  const see = (z, y, e) => { const a = (z - L.z0) / q, b = (y - SILL) / q, i = Math.floor(a), j = Math.floor(b); let g = 0, w = 0; for (let y1 = j - 1; y1 <= j + 2; y1++) for (let x1 = i - 1; x1 <= i + 2; x1++) { const k = Math.max(0, 1.7 - Math.abs(a - x1)) * Math.max(0, 1.7 - Math.abs(b - y1)); w += k; if (x1 < 0 || y1 < 0 || x1 >= nz || y1 >= ny || D[y1 * nz + x1] > e - .035) g += k; } return g / w; };      // share of light that arrives, soft over two centimetres
  see.all = (Z, Y, E) => { const U = Z.map(z => (z - L.z0) / q), V = Y.map(y => (y - SILL) / q), den = (V[1] - V[2]) * (U[0] - U[2]) + (U[2] - U[1]) * (V[0] - V[2]); if (Math.abs(den) < 1e-3) return -1;      // a whole triangle: 1 lit, 0 dark, -1 a border runs through it
    const f = (a, b) => { const w0 = ((V[1] - V[2]) * (a - U[2]) + (U[2] - U[1]) * (b - V[2])) / den, w1 = ((V[2] - V[0]) * (a - U[2]) + (U[0] - U[2]) * (b - V[2])) / den; return w0 * E[0] + w1 * E[1] + (1 - w0 - w1) * E[2]; }, o = f(0, 0), da = f(1, 0) - o, db = f(0, 1) - o; let on = 0, off = 0;
    const a0 = Math.max(-1, Math.floor(Math.min(...U)) - 3), a1 = Math.min(nz, Math.ceil(Math.max(...U)) + 3), b0 = Math.max(-1, Math.floor(Math.min(...V)) - 3), b1 = Math.min(ny, Math.ceil(Math.max(...V)) + 3);
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { if (a < 0 || b < 0 || a >= nz || b >= ny || B[b * nz + a] <= o + a * da + b * db - .035) off = 1; else on = 1; if (on && off) return -1; }
    return on; };
  return see;
}
const PAPER = [.97, .955, .92], pale = c => mx(.70, 1.02, sm(.02, .5, .3 * c[0] + .59 * c[1] + .11 * c[2]));
// the colour that shows as "this surface in that light" after the scene has bleached the inside by .30 (w: how much the surface itself is bleached)
const warmth = (c, w, g) => { const k = pale(c), A = c.map((x, i) => mx(x, PAPER[i] * k, w) * g[i]), l = .3 * A[0] + .59 * A[1] + .11 * A[2], T = A.map((x, i) => (mx(x, l * [1.32, .98, .62][i], .5) + .015) / 1.3); let q = T; for (let n = 0; n < 3; n++) { const p = pale(q); q = T.map((x, i) => cl((x - .30 * PAPER[i] * p) / .70)); } return q.map(x => x * 255); };
const FINE = [.055, .065, .1, .14, .16, .2, .2], LAPS = 3, SOFT = 2;      // per window, near to far: how finely its light is cut, how many of them warm laps, how many have the two-tone edge
function sunlight(m, deck, people) {
  const own = { P: m.P.slice(), N: m.N.slice(), C: m.C.slice(), K: m.K.slice(), U: m.U.slice(), I: m.I.slice() }, solids = [own], lit = [{ o: own, off: .0025, w: .30, g: 1 }], CORE = [1.30, 1.12, .84], EDGE = [1.06, .78, .58];
  for (let i = 0; i < deck; i++) for (let j = 0; j < 3; j++) own.N[i * 3 + j] = j == 1 ? 1 : 0;                      // the floor is a sheet: it is lit from above
  const rest = new Mesh(); rails(rest); if (people) rest.at(.06, 1.02, 3.44, q => q.ell(.12, .23, .17, 14, 9)).at(.07, 1.26, 3.52, q => q.ell(.09, .10, .12, 12, 8)); solids.push(rest);      // poles, and the dog's shadow
  if (people) for (const r of RIDERS) { const n = r.m.P.length, P = new Float32Array(n), N = new Float32Array(n), c = Math.cos(r.ry), s = Math.sin(r.ry); for (let i = 0; i < n; i += 3) for (const [A, B, o] of [[r.m.P, P, r.at], [r.m.N, N, [0, 0, 0]]]) { B[i] = A[i] * c + A[i + 2] * s + o[0]; B[i + 1] = A[i + 1] + o[1]; B[i + 2] = A[i + 2] * c - A[i] * s + o[2]; }
    const o = { P, N, C: r.m.C, K: r.m.K, U: r.m.U, I: r.m.I }; solids.push(o); if (r.warm) lit.push({ o, off: .009, w: 0, g: 1.1, foot: r.at[1] }); }
  const blend = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); m.mt = 2;
  for (const L of SUN) { const see = veil(L, solids), q = Math.hypot(1, L.ty, L.tz), to = [-1 / q, L.ty / q, -L.tz / q];
    for (const { o, off, w, g, foot } of lit) { if (foot !== undefined && L.far >= LAPS) continue; const n = o.P.length / 3, Z = new Float32Array(n), Y = new Float32Array(n), lap = foot !== undefined, core = CORE.map(x => x * g), edge = EDGE.map(x => x * g); for (let i = 0; i < n; i++) { const d = o.P[i * 3] - GLASS; Z[i] = o.P[i * 3 + 2] - L.tz * d; Y[i] = o.P[i * 3 + 1] + L.ty * d; }
      const S = v => { const d = v[0] - GLASS, z = v[2] - L.tz * d, y = v[1] + L.ty * d; let s = pane(L, z, y); if (s < -.06) return s; s = Math.min(s, (see(z, y, d) - .5) * .045, (v[3] * to[0] + v[4] * to[1] + v[5] * to[2] - .10) * .2); return lap ? Math.min(s, (.66 - v[1] + foot) * .5) : s; };      // on people only up to the lap: above it they sway too far from their light
      const lay = (T, s, h, tone, up, K) => { const F = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, a = s[i] - h, b = s[j] - h; if (a > 0) F.push(T[i]); if ((a > 0) != (b > 0)) F.push(blend(T[i], T[j], a / (a - b))); } if (F.length < 3) return;
        m.k = K[0]; m.w = !lap || Math.min(...s) > .012 ? K[1] : 0; m.e = .25; const I = F.map(v => { m.c = warmth([v[6] / 255, v[7] / 255, v[8] / 255], w, tone); return m.v([v[0] + v[3] * up, v[1] + v[4] * up, v[2] + v[5] * up], [v[3], v[4], v[5]]); }); for (let i = 2; i < I.length; i++) m.f(I[0], I[i - 1], I[i]); };
      const vx = i => [o.P[i * 3], o.P[i * 3 + 1], o.P[i * 3 + 2], o.N[i * 3], o.N[i * 3 + 1], o.N[i * 3 + 2], o.C[i * 4], o.C[i * 4 + 1], o.C[i * 4 + 2]], miss = (z, y) => Math.max(...z) < L.z0 || Math.min(...z) > L.z1 || Math.max(...y) < SILL || Math.min(...y) > HEAD;
      for (let t = 0; t < o.I.length; t += 3) { const a = o.I[t], b = o.I[t + 1], c = o.I[t + 2]; if (o.C[a * 4 + 3] || o.U[a * 2] + o.U[a * 2 + 1] > 0 || miss([Z[a], Z[b], Z[c]], [Y[a], Y[b], Y[c]])) continue;
        const st = [[vx(a), vx(b), vx(c)]], K = [o.K[a * 3], o.K[a * 3 + 1]]; if (st[0].every(v => v[3] * to[0] + v[4] * to[1] + v[5] * to[2] < .10)) continue;
        while (st.length) { const T = st.pop(), d = T.map(v => v[0] - GLASS), z = T.map((v, i) => v[2] - L.tz * d[i]), y = T.map((v, i) => v[1] + L.ty * d[i]), h = .006 + .004 * d[0]; if (miss(z, y)) continue;
          const e = [far(T[0], T[1]), far(T[1], T[2]), far(T[2], T[0])], i = e.indexOf(Math.max(...e));
          if (e[i] > FINE[L.far]) { const all = see.all(z, y, d); if (!all) continue; if (all > 0) { const s = T.map(S); if (Math.min(...s) > h + .003) { lay(T, s, h, core, off + .0012, K); continue; } }
            const j = (i + 1) % 3, k = (i + 2) % 3, M = blend(T[i], T[j], .5); st.push([T[i], M, T[k]], [M, T[j], T[k]]); continue; }
          const s = T.map(S); if (Math.max(...s) <= 0) continue; if (L.far >= SOFT) { lay(T, s, 0, core, off, K); continue; } if (Math.min(...s) < h + .003) lay(T, s, 0, edge, off, K); lay(T, s, h, core, off + .0012, K); } } } }
  m.mt = 0; m.w = 1; m.e = 0; m.k = 0; return m;
}
function boards(m) {                                                // the lower walls inside: painted boards, a wooden rib under every pillar, a dado rail, a steel kick plate and its screws
  const r = rng(77), id = () => { m.part(); return m.k; }, E = [id(), id()], T = [id(), id()], R = id(), G = id(), Q = id(), hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mul = (c, f) => c.map(x => Math.min(255, x * f)), mixc = (a, b, t) => a.map((x, i) => mx(x, b[i], t));
  const paint = hex('#3f7a6a'), dirt = hex('#4a4a3e'), sun = hex('#d08a4c'), wood = hex('#935a33'), steel = hex('#9b9c9e'); m.mat('cel').ex(0);
  const plane = (s, q, n, k, w, c) => { m.k = k; m.w = w; const i = q.map(([y, d, z], j) => { m.c = c[j] || c[0]; return m.v([s * (hw(y) - d), y, z], n); }); if (s < 0) i.reverse(); for (let j = 2; j < i.length; j++) m.f(i[0], i[j - 1], i[j]); };      // corners as height, distance in from the skin, place along the car
  const screw = (s, y, d, z, a) => plane(s, [0, 1, 2, 3, 4].map(i => [y + a * Math.cos(i * 1.2566), d, z - a * Math.sin(i * 1.2566)]), [-s, 0, 0], Q, .4, [mul(steel, 1.15)]);
  for (const [s, a, b] of [[-1, -5.3, 4.63], [1, -5.3, -.74], [1, .74, 4.63]]) {
    const n = Math.round((b - a) / .125); for (let i = 0; i < n; i++) { const z0 = mx(a, b, i / n), z1 = mx(a, b, (i + 1) / n), f = .93 + r() * .14, w = .05 + .3 * sm(-1.5, 3.2, z0), g = s > 0 ? .30 * sm(-4.5, 1, z0) : .06, Y = [.90, 1.17, 1.445];      // the lit floor throws some warmth back on the right wall
      const c = Y.map((y, j) => mixc(mixc(mul(paint, f * [.9, 1, 1.05][j]), dirt, j ? 0 : .35), sun, g * (1 - (y - .9) / .75))); for (let j = 0; j < 2; j++) plane(s, [[Y[j], .0675, z0], [Y[j], .0675, z1], [Y[j + 1], .0675, z1], [Y[j + 1], .0675, z0]], [-s, 0, 0], E[i & 1], w, [c[j], c[j], c[j + 1], c[j + 1]]); }
    const k = Math.max(1, Math.round((b - a) / 1.24)); for (let i = 0; i < k; i++) { const z0 = mx(a, b, i / k), z1 = mx(a, b, (i + 1) / k), lo = mul(steel, .62), hi = mul(steel, .95 + r() * .1);
      plane(s, [[.801, .073, z0], [.801, .073, z1], [.905, .073, z1], [.905, .073, z0]], [-s, 0, 0], T[i & 1], .5, [lo, lo, hi, hi]); plane(s, [[.905, .0675, z1], [.905, .0675, z0], [.905, .073, z0], [.905, .073, z1]], [0, 1, 0], T[i & 1], .5, [mul(steel, 1.3)]); for (let j = 0; j < 4; j++) screw(s, .886, .0745, mx(z0, z1, (j + .5) / 4), .0075); }
    for (const z of [4.59, 3.33, 2.07, .80, -.80, -2.07, -3.33, -4.59]) { const z0 = z - .036, z1 = z + .036, y0 = .906, y1 = 1.445, c = mul(wood, .92 + r() * .16); if (z0 < a || z1 > b) continue;
      plane(s, [[y0, .079, z0], [y0, .079, z1], [y1, .079, z1], [y1, .079, z0]], [-s, 0, 0], R, .5, [mul(c, .8), mul(c, .8), c, c]); plane(s, [[y0, .0675, z0], [y0, .079, z0], [y1, .079, z0], [y1, .0675, z0]], [0, 0, -1], R, .5, [mul(c, .7)]); plane(s, [[y0, .0675, z1], [y1, .0675, z1], [y1, .079, z1], [y0, .079, z1]], [0, 0, 1], R, .5, [mul(c, 1.12)]); for (const y of [.95, 1.40]) screw(s, y, .0805, z, .008); }
    plane(s, [[1.445, .082, a], [1.445, .082, b], [1.475, .082, b], [1.475, .082, a]], [-s, 0, 0], G, .5, [wood, wood, mul(wood, 1.1), mul(wood, 1.1)]); plane(s, [[1.475, .060, b], [1.475, .060, a], [1.475, .082, a], [1.475, .082, b]], [0, 1, 0], G, .5, [mul(wood, 1.25)]); plane(s, [[1.445, .0675, a], [1.445, .0675, b], [1.445, .082, b], [1.445, .082, a]], [0, -1, 0], G, .5, [mul(wood, .6)]); }
  m.k = 0; m.w = 1;
}
function glints(m) {                                                // the light on the way in: on the sill and on the far cheek of each left window
  m.mat('glow').ex(.25).ink(0).col('#f2b06a'); SUN.forEach((L, k) => { const h = HOLES[10 + k], q = (a, b, c, d) => m.quad(on(...a), on(...b), on(...c), on(...d)), y1 = Math.min(2.39, L.blind);
    q([h[0] + .003, SILL + .075, -.038], [h[0] + .003, SILL + .075, -.0615], [h[0] + .003, y1, -.0615], [h[0] + .003, y1, -.038]); for (let i = 0; i < 4; i++) { const a = mx(h[0] + .08, h[1] - .08, i / 4), b = mx(h[0] + .08, h[1] - .08, (i + 1) / 4); q([a, SILL + .003, -.0615], [b, SILL + .003, -.0615], [b, SILL + .003, -.038], [a, SILL + .003, -.038]); } }); m.mat('cel').ex(0);
}
// { riders: false } leaves the light on laps and the shadows of people out, for an empty car
export function traminside(o = {}) {
  const m = new Mesh().mat('cel').ex(0), r = rng(55), F = FLOOR, W = z => { const q = Math.abs(z) - ZS, d = z > 0 ? nf(.8) : nb(.8); return (hw(.8) - .06) * (q <= 0 ? 1 : Math.max(.001, 1 - (q / d) ** EXP) ** (1 / EXP)); }, ze = ZS + nf(.8) * .96, zr = -ZS - nb(.8) * .96;
  // floor with the two step wells left out, worn battens in the aisle, trapdoors to the motors
  m.col('#b08055').ink(.7).grid(4, 36, (u, v) => { const z = mx(zr, 5.50, v), a = W(z); return [mx(-a, Math.min(a, .83), u), F, z]; }); m.grid(4, 8, (u, v) => { const z = mx(5.50, ze, v), a = W(z); return [mx(-a, a, u), F, z]; }); for (const [a, b] of [[-5.9, -.64], [.64, 4.66]]) m.grid(1, 12, (u, v) => { const z = mx(a, b, v); return [mx(.83, W(z), u), F, z]; });
  const deck = m.nv; m.ink(.22); for (let i = 0; i < 12; i++) { const x = -.15 + i * .064; for (const [a, b] of [[-5.3, -2.86], [-1.94, 1.9], [2.74, 4.7]]) { m.col(mix('#c49a68', '#94653f', .5 * Math.abs(i - 5.5) / 5.5 + .25 * r())); m.at(x + (r() - .5) * .004, F, (a + b) / 2, () => m.box(.034, .011, b - a)); } }
  for (const z of [-2.40, 2.32]) { m.col('#9c6b45').ink(.5).at(.2, F, z, () => m.box(.72, .008, .80)); m.col(C.brass).ink(.5); for (const g of [-1, 1]) { m.at(.2 + g * .37, F, z, () => m.box(.026, .014, .87, .003)); m.at(.2, F, z + g * .42, () => m.box(.72, .014, .026, .003)); } m.col(C.steel).ink(.4).at(.2, F + .012, z + .3, () => m.torus(.03, .005, 14, 5)); for (const a of [-.37, .37]) for (const b of [-.42, .42]) m.at(.2 + a, F + .013, z + b, () => m.cyl(.008, .006, .005, 6)); }
  for (const [a, b] of [[-.64, .64], [4.66, 5.50]]) m.col(C.alu).ink(.6).at(.822, F, (a + b) / 2, () => m.box(.045, .012, b - a, .003));
  ROWL.forEach((z, i) => bench(m, -.64, z, .90, i)); ROWR.forEach((z, i) => bench(m, .86, z, .47, i + 4));
  // wind screens beside the middle doorway, poles with flanges
  for (const z of [.74, -.74]) { m.col('#a86a40').ink(.7).at(.875, F + .06, z, () => m.box(.50, .80, .026, .006)); m.col(mix('#a86a40', C.lin, .35)).ink(.4).at(.875, F + .16, z, () => m.box(.38, .58, .034, .008)); m.col(C.brass).ink(.6).tube([[1.11, F + .93, z], [.68, F + .93, z], [.63, F + .88, z], [.63, F, z]], .012, 7); }
  m.ex(.12).col('#8d5d3f').ink(.35).tube(Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = (t * 6) % 1; return [.70, arch(.70) - .05 - .035 * Math.sin(u * PI), mx(-4.9, 4.9, t)]; }), .005, 4); m.ex(0).col(C.brass).ink(.35); for (let i = 0; i <= 6; i++) m.at(.70, arch(.70) - .055, mx(-4.9, 4.9, i / 6), () => m.torus(.012, .004, 10, 4));
  // opal lamps on dark bases, one of them replaced by a caged bulb; timber ribs of the ceiling; mouldings and sills
  [4.25, 2.6, 1.0, -.62, -2.25, -3.9].forEach((z, i) => m.at(0, arch(0), z, () => { m.col('#5e463a').ink(.7).lathe([[.05, -.05], [.075, -.03], [.08, -.004]], 18); if (i == 3) { m.col('#f8e6b4').ink(.5).lathe([[0, -.15], [.03, -.14], [.042, -.11], [.03, -.075], [.018, -.05]], 14); m.col(C.steel).ink(.45); for (let k = 0; k < 6; k++) { const f = k * PI / 3; m.tube([[.045, -.05], [.062, -.09], [.058, -.14], [0, -.175]].map(([a, y]) => [a * Math.cos(f), y, a * Math.sin(f)]), .004, 4, { smooth: 3 }); } m.at(0, -.1, 0, () => m.torus(.063, .004, 18, 4)); } else m.col('#fbf1d6').ink(.65).lathe([[0, -.178], [.03, -.176], [.075, -.16], [.098, -.13], [.092, -.095], [.062, -.07], [.045, -.048]], 22); }));
  m.col(C.teak).ink(.55); for (const z of [4.62, 3.33, 2.07, .80, -.80, -2.07, -3.33, -4.6]) m.tube(Array.from({ length: 13 }, (_, i) => { const x = mx(-1.05, 1.05, i / 12); return [x, arch(x) - .006, z]; }), .014, 4);
  run(m, S0, S1, 2.472, [[0, -.074], [.011, -.074], [.011, -.058]], C.wood, .35); run(m, S0, S1, 2.632, [[0, -.058], [0, -.078], [.02, -.078], [.02, -.058]], C.wood, .45); for (const [a, b] of RUNS) run(m, a, b, 1.496, [[0, -.056], [0, -.10], [.022, -.10], [.022, -.056]], C.wood, .55, true);
  [[R_(3.96), 1], [R_(2.70), 3], [R_(1.42), 0], [R_(-1.42), 2], [R_(-2.72), 1], [R_(-3.9), 3], [L_(3.96), 2], [L_(2.72), 0], [L_(1.45), 3], [L_(-1.5), 1], [L_(-2.66), 0], [L_(-3.98), 2]].forEach(([s, i], k) => { m.col('#f3e6c2').ink(.3); decal(m, s + .185, s - .185, 2.489 + (k == 4 ? .004 : 0), 2.625, -.066, sub(NOTE(), i / 4, (i + 1) / 4), 3); decal(m, s - .185, s + .185, 2.489, 2.625, -.0625, null, 1); });
  // orange ticket machine on its pole, with a tongue of paper
  m.at(.63, 1.60, .74, () => { m.col('#d9803a').ink(.85); m.at(-.0, 0, .075, () => { m.box(.19, .30, .13, .022); m.col('#f0dfb6').ink(.4).at(0, .17, .067, () => m.box(.13, .08, .006, .002)); m.col(C.iron2).ink(.35).at(0, .10, .067, () => m.box(.12, .016, .008)); m.col('#fbf5e6').ink(.4).tube([[0, .108, .068], [0, .1, .1], [0, .06, .115], [0, .02, .105]], .028, 6, { flat: [1, .05], up: [1, 0, 0], smooth: 4 }); m.col(C.brass).ink(.5); ax(m, [.045, .055, .066], [0, 0, 1], () => m.lathe([[.018, 0], [.018, .012], [.006, .016], [0, .016]], 12)); m.tube([[.096, .2, .02], [.13, .2, .02], [.135, .25, .03]], .007, 6).at(.135, .26, .03, () => m.ball(.014, 9, 6)); }); m.col(C.steel).ink(.4); for (const y of [.05, .23]) m.at(0, y, 0, () => m.cyl(.024, .024, .022, 12)); });
  // the lost umbrella, hooked over the hand rail among the straps
  m.push().t(.44, RAIL, -1.98).ex(.3); m.col('#a8693b').ink(.7).tube([[.055, -.07, 0], [.052, 0, 0], [.03, .03, 0], [0, .036, 0], [-.028, .022, 0], [-.036, -.02, 0], [-.036, -.1, 0], [-.036, -.3, 0]], .0095, 7, { smooth: 4 }); m.t(-.036, -.92, 0); m.col(C.steel).ink(.4).lathe([[0, 0], [.004, 0], [.005, .06]], 7); m.col('#3f7472').ink(.85).lathe([[.006, .05], [.018, .075], [.034, .2], [.043, .4], [.038, .56], [.02, .62], [.011, .63]], 18); m.col('#2f5a5a').ink(.4); for (let i = 0; i < 6; i++) m.tube([0, .25, .5, .75, 1].map(t => { const f = i * PI / 3 + t * 1.1, d = [.019, .031, .042, .042, .024][Math.round(t * 4)]; return [d * Math.cos(f), .075 + t * .53, d * Math.sin(f)]; }), .0045, 4, { smooth: 3 }); m.col('#e6c078').ink(.4).at(0, .4, 0, () => m.torus(.044, .006, 18, 5));
  m.col('#d9c39a').ink(.2).tube([[.012, .66, 0], [.05, .60, .03], [.06, .54, .04]], .0025, 4); m.col('#efe0b8').ink(.5); m.quad([.02, .46, .044], [.125, .455, .044], [.127, .52, .044], [.022, .525, .044], TAG()); m.pop().ex(0);
  // a broom and a bucket in the rear corner: somebody sweeps this car
  m.col('#c49a68').ink(.6).tube([[-.62, F + .03, -5.5], [-.82, 2.2, -5.78]], .012, 7); m.col('#c9a54e').ink(.6).at(-.615, F, -5.49, () => m.lathe([[.085, 0], [.06, .1], [.022, .17], [.018, .2]], 12)); m.at(-.28, F, -5.72, () => { m.col('#8fa3a0').ink(.75).lathe([[0, .004], [.095, .004], [.125, .22], [.132, .225], [.12, .215]], 20); m.col(C.steel).ink(.4).tube([[-.127, .21, 0], [-.1, .28, .05], [0, .3, .09], [.1, .28, .05], [.127, .21, 0]], .005, 5, { smooth: 4 }); });
  boards(m); glints(m); return sunlight(done(m), deck, o.riders !== false);
}
export function tramopen() { return tram(false).add(doors()).add(traminside({ riders: false })); }
// @son
