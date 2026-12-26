// Words folded out of one strip of paper. The strip runs through the letter from corner to corner and is folded over at every corner, so its two sides take turns.
import { V, M4, clamp, mix, smooth } from '../gl.js'; import { Mesh, MAT } from '../mesh.js';
const add = V.add, sub = V.sub, mul = V.mul, dot = V.dot, norm = V.norm;
// outer width (share of the height) and the centre line, 0..1 in both directions; every letter starts on the table
const L = {
  Y: [.74, [[.5, 0], [.5, .46], [1.02, 1.02], [.5, .46], [-.02, 1.02]]], E: [.60, [[1, 0], [0, 0], [0, .5], [.80, .5], [0, .5], [0, 1], [1, 1]]], S: [.60, [[0, 0], [1, 0], [1, .5], [0, .5], [0, 1], [1, 1]]],
  O: [.64, [[.45, 0], [1, 0], [1, 1], [0, 1], [0, 0], [.55, 0]]], R: [.64, [[0, 0], [0, 1], [1, 1], [1, .48], [0, .48], [.40, .48], [1.02, 0]]], H: [.64, [[0, 0], [0, 1.1], [0, .5], [1, .5], [1, 1.1], [1, 0]]], L: [.54, [[1, 0], [0, 0], [0, 1]]],
  '?': [.60, [[.5, .30], [.5, .56], [1, .56], [1, 1], [0, 1], [0, .70]], 1], '!': [.20, [[.5, .32], [.5, 1]], 1] };
export const wide = (txt, h, gap) => [...txt].reduce((a, c) => a + (c === ' ' ? .34 : L[c][0]) * h + gap * h, -gap * h);
// one letter: p = 0 nothing yet, 1 finished; the origin is the middle of its foot. s = width of the strip, everything in shares of the height h
function letter(m, c, p, h, s, cols, ink, bow, sag) {
  const [w, P, dotted] = L[c], X = q => [(s / 2 + q[0] * (w - s) - w / 2) * h, (s / 2 + q[1] * (1 - s)) * h, 0], N = P.map(X), n = N.length - 1, b = s * h / 2, D = N.slice(0, n).map((q, i) => norm(sub(N[i + 1], q))), th = .0045 * h;
  const F = N.map((q, i) => { if (i === 0 || i === n) return null; const a = D[i - 1], d = D[i], x = add(a, d); return V.len(x) < 1e-4 ? [-a[1], a[0], 0] : norm(x); });
  // a corner of the strip: where its edge (offset e to its left) meets the line of the fold; free ends are cut square, half a strip further out
  const cut = (i, d, e, out) => { const nl = [-d[1], d[0], 0], f = F[i]; if (!f) return add(add(N[i], mul(d, out * b)), mul(nl, e)); const k = dot(f, nl); return add(N[i], mul(f, e / k)); };
  let G = M4.id(); const q = p * (n + .55);
  for (let i = 0; i < n; i++) { const x = clamp((q - i) / 1.55); if (x <= 0) break; const d = D[i], grow = clamp(x / .34), t = clamp((x - .22) / .78), k = t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(8.4 * t) * (1 - t);
    // it shoots out straight ahead and flips over the fold toward the reader; the first piece gets up from the table
    if (i === 0) G = M4.rx(Math.PI / 2 * Math.abs(1 - k)); else { let ax = F[i]; if (V.cross(ax, d)[2] < 0) ax = mul(ax, -1); G = M4.chain(M4.t(...N[i]), M4.axis(ax, Math.PI * Math.abs(1 - k)), M4.t(...mul(N[i], -1))); }
    const A = cut(i, d, -b, -1), B = cut(i, d, b, -1), E1 = cut(i + 1, d, -b, 1), E2 = cut(i + 1, d, b, 1), C = V.lerp(A, E1, grow), Q = V.lerp(B, E2, grow), z = i * th, bo = bow * h * (i % 2 ? -1 : 1);
    slab(m, G, A, B, C, Q, z, th, i % 2 ? cols[1] : cols[0], i % 2 ? cols[0] : cols[1], ink, bo, sag, i > 0, i < n - 1); }
  if (dotted) { const x = clamp((p - .80) / .20), r = b * mix(.3, 1, x), y = b + .5 * h * (1 - x) ** 2; if (x > 0) slab(m, M4.id(), [-r, y - r, 0], [r, y - r, 0], [-r, y + r, 0], [r, y + r, 0], 0, th * 3, cols[0], cols[1], ink, 0, 0, false, false); }
}
// a flat piece of the strip with its two sides and four thin edges; darker where another layer lies over it
function slab(m, G, A, B, C, Q, z, th, front, back, ink, bow, sag, under, over) {
  const nu = 6, nv = 2, g = (u, v) => { const a = V.lerp(A, C, u), c = V.lerp(B, Q, u), p = V.lerp(a, c, v); return [p[0], p[1], z + bow * 4 * u * (1 - u) + (sag ? sag * p[1] * p[1] * 4 : 0)]; }, hx = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  for (const side of [1, -1]) { const c = hx(side > 0 ? front : back); m.mat(m.kat || 'sheet').ink(ink).ex(.04).part(); const base = m.nv, nn = M4.d(G, [0, 0, side]);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, p = add(g(u, j / nv), [0, 0, side * th * .40]), k = 1 - .13 * (over ? smooth(u, .72, 1) : 0) - .05 * (under ? smooth(1 - u, .80, 1) : 0); m.c = [c[0] * k, c[1] * k, c[2] * (.4 + .6 * k)]; m.v(M4.p(G, p), nn); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * (nv + 1) + j, b = a + 1, d = a + nv + 1, e = d + 1; side > 0 ? tri(m, a, b, e, d, nn) : tri(m, a, d, e, b, nn); } m.free(); }
}
// two triangles, turned so that they look along n whichever way the corners ran
function tri(m, a, b, c, d, n) { const P = i => [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]], o = V.cross(sub(P(b), P(a)), sub(P(c), P(a))); if (dot(o, n) >= 0) { m.f(a, b, c); m.f(a, c, d); } else { m.f(a, c, b); m.f(a, d, c); } }
// a whole word. e counts letters: 0 nothing, 1.5 the first and half of the second. pose(k) -> { hop, lean, turn, sq } for one letter
export function word(txt, e, { h = .21, s = .20, gap = .15, cols = ['#f8f3e6', '#e3d6ba'], pose = null, ink = .95, bow = .012, sag = 0, mat = 'sheet' } = {}) {
  const m = new Mesh(); m.kagit = 1; m.kat = mat; // 'keep' = its own colour even in the white world
  let x = -wide(txt, h, gap) / 2, k = 0; for (const c of txt) { const w = (c === ' ' ? .34 : L[c][0]) * h; if (c !== ' ') { const p = clamp(e - k), o = pose ? pose(k) || {} : {}; if (p > 0) { m.push().t(x + w / 2, o.hop || 0, 0); if (o.turn) m.ry(o.turn); if (o.lean) m.rz(o.lean); if (o.nod) m.rx(o.nod); if (o.sq) m.s(1 / Math.sqrt(1 + o.sq), 1 + o.sq, 1); letter(m, c, p, h, s, cols, ink, bow, sag); m.pop(); } k++; } x += w + gap * h; }
  return m; }
// what is left of the strip while the letters take it: eight layers, flat on the table, from x0 to x1 along the foot of the word
export function strip(x0, x1, d = .0375, lay = 8, { ink = .8, z = 0, mat = 'sheet' } = {}) { const m = new Mesh(); if (x1 - x0 < .004) return m; for (let i = 0; i < lay; i++) { m.col(i % 2 ? '#efe7d3' : '#f6f1e4').mat(mat).ink(i === 0 || i === lay - 1 ? ink : .35).ex(.04); m.at((x0 + x1) / 2, .0005 + i * .0007, z + .0006 * Math.sin(i * 2.3), q => q.box(x1 - x0 - .0008 * (i % 3), .00055, d - .0006 * (i % 2))); } return m; }
export const k_yes = () => word('YES', 3), k_sorry = () => word('SORRY', 5), k_soru = () => word('?', 1), k_hello = () => word('HELLO?', 6);
