import { Mesh, ATLAS } from '../mesh.js';
// The workshop's coffee cup: thick enamel, a chipped rim, one long drip dried on the side, a ring of old coffee inside.
export function cup({ coffee = true } = {}) {
  const m = new Mesh(); const R = .041, H = .092;
  m.col('#f3ead8').ex(.55).part();
  m.lathe([[0, .0014], [R * .70, .0014], [R * .765, 0], [R * .825, .0012], [R * .875, .0050], [R * .915, .0110], [R * .95, .0200], [R * .98, .0340], [R, .06], [R * 1.01, H - .004], [R * 1.0, H], [R * .955, H + .001], [R * .93, H - .003], [R * .92, .05], [R * .84, .02], [R * .55, .010], [0, .009]], 56, { sharp: 50, same: true }).free();
  m.col('#2f5fae').ex(.5).ink(.7);  
  m.push().t(0, H, 0).torus(R * .985, .0023, 56, 8).pop();
  m.col('#2f5fae').push().t(0, .068, 0).lathe([[R * 1.012, 0], [R * 1.016, .0035]], 56).pop(); m.push().t(0, .060, 0).lathe([[R * 1.008, 0], [R * 1.010, .0014]], 56).pop();
  m.col('#f3ead8').ink(1).ex(.55); // the handle: one flat strip bent by hand, its ends spread out and fused to the wall, a worn blue line on each edge
  const h = [[.0340, .0752, 0], [.0440, .0768, 0], [.0560, .0758, 0], [.0655, .0698, 0], [.0705, .0600, 0], [.0700, .0490, 0], [.0648, .0392, 0], [.0560, .0322, 0], [.0450, .0290, 0], [.0340, .0286, 0]], hr = t => .0056 + .0017 * Math.exp(-((t - .11) ** 2) / .0060) + .0012 * Math.exp(-((t - .89) ** 2) / .0060);
  m.tube(h, hr, 20, { smooth: 9, up: [0, 0, 1], flat: [1.55, .40] }); m.col('#2f5fae').ink(.4).ex(.3); for (const z of [-1, 1]) m.tube(h.slice(1, -1).map((q, i) => [q[0], q[1], z * hr((i + 1) / 9) * 1.53]), .0009, 6, { smooth: 9 });
  if (coffee) { m.col('#3a2016').ex(.9).ink(.6); m.push().t(0, .078, 0).disc(R * .925, 48).pop(); m.col('#7a4a2a').ink(0).ex(0); m.push().t(0, .0783, 0).lathe([[R * .925, 0], [R * .86, .0001]], 48).pop(); }
  m.col('#6d3f24').ink(.35).ex(.2); m.tube([[-.012, .0905, .0402], [-.0125, .080, .0418], [-.0118, .066, .0420], [-.0122, .055, .0415]], t => .0011 + .0010 * t * t, 6, { smooth: 5, flat: [.35, 1] });
  m.col('#4a4440').ink(.4); m.push().t(.024, H - .0005, .0325).rx(.3).ell(.0040, .0016, .0022, 10, 6).pop();
  return m;
}
// @son
