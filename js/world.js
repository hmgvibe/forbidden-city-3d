/* 紫禁城 · world：樹木四季、水面倒影、全城組裝流程、遠近細節管理 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, clamp = GG.clamp, lerp = GG.lerp, U = GG.U, PI = Math.PI, W3 = [255, 255, 255];
const WY = GG.WATER_Y = -1.7;

/* ---------- 樹 ---------- */
class Cards { // 葉片卡
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.s = []; this.i = []; }
  card(cx, cy, cz, ax, ay, az, bx, by, bz, nx, ny, nz, shade, sky, sway) {
    const k = this.p.length / 3; for (const [a, b, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { this.p.push(cx + ax * a + bx * b, cy + ay * a + by * b, cz + az * a + bz * b); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(shade, shade, shade, sky); this.s.push(sway); } this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 4)); g.setAttribute('aSway', new THREE.Float32BufferAttribute(this.s, 1)); g.setIndex(this.i); return g; }
}
const rv = (R) => { const z = R() * 2 - 1, a = R() * PI * 2, s = Math.sqrt(1 - z * z); return [s * Math.cos(a), z, s * Math.sin(a)]; };
function blobs(K, list, R, n, size, o) { // list：橢球 [x,y,z,rx,ry,rz]
  o = o || {}; const tot = list.reduce((a, b) => a + b[3] * b[4] * b[5], 0);
  for (const b of list) { const m = Math.max(1, Math.round(n * b[3] * b[4] * b[5] / tot)); for (let i = 0; i < m; i++) { const d = rv(R), q = .55 + .45 * Math.sqrt(R()), x = b[0] + d[0] * b[3] * q, y = b[1] + d[1] * b[4] * q, z = b[2] + d[2] * b[5] * q, s = size * (.75 + R() * .5); let t = rv(R); if (o.flat) t[1] *= .15; if (o.up) t = [t[0], 0, t[2]]; const l = Math.hypot(...t) || 1; t = t.map(v => v / l); let w; if (o.up) w = [d[0] * .25, 1, d[2] * .25]; else { w = [t[1] * d[2] - t[2] * d[1], t[2] * d[0] - t[0] * d[2], t[0] * d[1] - t[1] * d[0]]; if (o.flat) { w = [-t[2], .25 * (R() - .5), t[0]]; } } const wl = Math.hypot(...w) || 1; w = w.map(v => v / wl); const ny = d[1] * .8 + .35, nl = Math.hypot(d[0], ny, d[2]) || 1, hgt = clamp((d[1] * q + 1) / 2, 0, 1); K.card(x, y, z, t[0] * s, t[1] * s, t[2] * s, w[0] * s * (o.sy || 1), w[1] * s * (o.sy || 1), w[2] * s * (o.sy || 1), d[0] / nl, ny / nl, d[2] / nl, .55 + .45 * hgt * q + (R() - .5) * .14, .38 + .62 * hgt * q, .5 + q * .8); } }
}
const KINDS = GG.TREES = {
  locust: { tex: 'leaf', h: 11, col: { spring: 0x8fae4e, summer: 0x5c8a35, autumn: 0xc2a03a, winter: null } },
  ginkgo: { tex: 'leaf', h: 13, col: { spring: 0x9ab85a, summer: 0x6c9a3c, autumn: 0xf0b91e, winter: null } },
  cypress: { tex: 'needle', h: 11, col: { spring: 0x64874c, summer: 0x587f48, autumn: 0x5d7846, winter: 0x5a7048 } },
  pine: { tex: 'needle', h: 9, col: { spring: 0x608c4c, summer: 0x548442, autumn: 0x5c7e46, winter: 0x587646 } },
  willow: { tex: 'willow', h: 9, col: { spring: 0xa8c25a, summer: 0x6f9a45, autumn: 0xb7a848, winter: null } },
  bloom: { tex: 'leaf', h: 5, col: { spring: 0xf2b8c6, summer: 0x5f8f3e, autumn: 0xb56a32, winter: null } }
};
function buildTrees(q) {
  let lo = false; const mkBark = (fn, l) => { lo = l; const b = new GG.Builder(); fn(b); return b.geometry('bark'); }, brk = C(0x6e5b48), grey = C(0x7a7064);
  const limb = (b, p, r0, r1, col) => { if (lo && r0 < .1) return; const n = p.length, big = r0 > .2, S = lo ? 1 : big ? 4 : 2, Q = [], g = i => p[clamp(i, 0, n - 1)]; for (let i = 0; i < n - 1; i++) for (let s = 0; s < S + (i === n - 2 ? 1 : 0); s++) { const t = s / S, A = g(i - 1), a = g(i), c = g(i + 1), d = g(i + 2); Q.push([0, 1, 2].map(k => .5 * (2 * a[k] + (c[k] - A[k]) * t + (2 * A[k] - 5 * a[k] + 4 * c[k] - d[k]) * t * t + (3 * a[k] - A[k] - 3 * c[k] + d[k]) * t * t * t))); }
    const m = Q.length - 1, dr = [Q[m][0] - Q[0][0], Q[m][1] - Q[0][1], Q[m][2] - Q[0][2]], ref = Math.abs(dr[0]) < Math.abs(dr[2]) ? [1, 0, 0] : [0, 0, 1], ph = r0 * 37; b.grid('bark', lo ? big ? 5 : 3 : big ? 10 : 5, m, (u, v, q) => { const i = Math.round(v * m), P = Q[i], a = Q[Math.max(0, i - 1)], c = Q[Math.min(m, i + 1)]; let tx = c[0] - a[0], ty = c[1] - a[1], tz = c[2] - a[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const dt = tx * ref[0] + ty * ref[1] + tz * ref[2]; let sx = ref[0] - dt * tx, sy = -dt * ty, sz = ref[2] - dt * tz; const h = Math.hypot(sx, sy, sz) || 1; sx /= h; sy /= h; sz /= h; const ux = ty * sz - tz * sy, uy = tz * sx - tx * sz, uz = tx * sy - ty * sx, A = u * PI * 2, y = P[1], r = lerp(r0, r1, v) * (big ? 1 + .55 * Math.exp(-Math.max(0, y + .1) * 3.2) * (1 + .35 * Math.sin(A * 5 + ph)) + .07 * Math.sin(A * 3 + y * 1.7 + ph) : 1), C0 = Math.cos(A) * r, S0 = Math.sin(A) * r; q[0] = P[0] + sx * C0 + ux * S0; q[1] = P[1] + sy * C0 + uy * S0; q[2] = P[2] + sz * C0 + uz * S0; q[3] = u; q[4] = v; q[5] = .85; }, col, false); };
  const geo = {}; for (const k in KINDS) {
    const R = GG.rng(k.length * 131 + 7), near = new Cards(), far = new Cards(), lowN = q.trees < 1 ? .55 : 1; let bark, L, sz, o = {}, nN, nF;
    if (k === 'locust' || k === 'ginkgo') { const g = k === 'ginkgo'; L = g ? [[0, 8.4, 0, 2.6, 4.2, 2.6], [.9, 6.4, .6, 2.6, 2, 2.4], [-1, 7, -.8, 2.4, 2.2, 2.4]] : [[0, 7.8, 0, 3.4, 2.6, 3.4], [2.1, 6.4, .8, 2.4, 1.7, 2.2], [-2, 6.6, -1, 2.5, 1.8, 2.4], [.4, 6.3, -2.2, 2.2, 1.6, 2.1], [-.6, 6.2, 2.2, 2.2, 1.5, 2.0]]; sz = 1.05; nN = 120; nF = 26; bark = b => { limb(b, [[0, -.3, 0], [.08, 1.6, .03], [-.05, 3.4, .05], [.1, 5.4, 0], [0, 8, 0]], .30, .07, grey); for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3, h0 = 3.2 + i * .45, r = 2.2 + (i % 2) * .7; limb(b, [[0, h0, 0], [Math.cos(a) * r * .45, h0 + 1.1, Math.sin(a) * r * .45], [Math.cos(a) * r, h0 + 2.6, Math.sin(a) * r]], .13, .03, grey); limb(b, [[Math.cos(a) * r * .5, h0 + 1.2, Math.sin(a) * r * .5], [Math.cos(a + .6) * r * .9, h0 + 2.2, Math.sin(a + .6) * r * .9], [Math.cos(a + .8) * r * 1.15, h0 + 3.2, Math.sin(a + .8) * r * 1.15]], .06, .015, grey); } }; }
    else if (k === 'cypress') { L = [[0, 3.6, 0, 1.5, 1.6, 1.5], [.3, 5.6, .1, 1.6, 1.8, 1.5], [-.25, 7.6, 0, 1.25, 1.8, 1.25], [.1, 9.6, 0, .8, 1.6, .8]]; sz = .56; o = { up: 1, sy: 1.1 }; nN = 210; nF = 24; bark = b => limb(b, [[0, -.3, 0], [.1, 1.5, .05], [-.05, 4, 0], [0, 9, 0]], .3, .05, brk); }
    else if (k === 'pine') { L = [[1.4, 4.6, .3, 2, .55, 1.7], [-1.5, 5.4, -.5, 2.1, .55, 1.8], [.5, 6.4, 1.2, 1.9, .5, 1.6], [-.3, 7.3, -.6, 2.2, .6, 2], [.4, 8.4, .1, 1.5, .5, 1.4]]; sz = .9; o = { flat: 1 }; nN = 130; nF = 26; bark = b => { limb(b, [[0, -.3, 0], [.3, 1.6, .1], [-.2, 3.4, 0], [.35, 5.6, .1], [.2, 8.2, 0]], .28, .07, C(0x7a5540)); for (const l of L) limb(b, [[.1, l[1] - 1.2, 0], [l[0] * .5, l[1] - .5, l[2] * .5], [l[0], l[1], l[2]]], .1, .03, C(0x7a5540)); }; }
    else if (k === 'willow') { L = [[0, 7.2, 0, 2.9, 1.5, 2.9]]; sz = .9; nN = 34; nF = 12; bark = b => { limb(b, [[0, -.3, 0], [.15, 2, .1], [0, 4.4, 0], [.1, 6.8, 0]], .32, .1, brk); for (let i = 0; i < 6; i++) { const a = i * 1.047; limb(b, [[0, 4 + i * .25, 0], [Math.cos(a) * 1.2, 6, Math.sin(a) * 1.2], [Math.cos(a) * 2.4, 6.9, Math.sin(a) * 2.4]], .12, .03, brk); } }; }
    else { L = [[0, 3.2, 0, 1.7, 1.2, 1.7], [.9, 2.7, .5, 1.1, .8, 1.1], [-.9, 2.9, -.4, 1.2, .8, 1.1]]; sz = .62; nN = 90; nF = 18; bark = b => { limb(b, [[0, -.2, 0], [.05, .9, .02], [-.03, 1.8, 0], [0, 3, 0]], .11, .03, brk); for (let i = 0; i < 6; i++) { const a = i * 1.05; limb(b, [[0, 1.2 + i * .15, 0], [Math.cos(a) * .7, 2.2, Math.sin(a) * .7], [Math.cos(a) * 1.4, 3.1, Math.sin(a) * 1.4]], .05, .012, brk); } }; }
    blobs(near, L, R, nN * lowN, sz, o); blobs(far, L, GG.rng(5), nF, k === 'cypress' ? 1.25 : sz * 2.05, o);
    if (k === 'willow') for (const [K, n, w] of [[near, 46 * lowN | 0, .75], [far, 12, 1.5]]) { const r = GG.rng(9); for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + r() * .3, d = 1.9 + r() * 1.5, h = 1.5 + r() * .9, y = 7.4 - d * .35 - h; const c = Math.cos(a), s = Math.sin(a); K.card(c * d, y, s * d, -s * w, 0, c * w, 0, h, 0, c * .8, .5, s * .8, .75 + r() * .25, .85, 1.6); } }
    geo[k] = { near: near.geo(), far: far.geo(), bark: mkBark(bark, false), barkF: mkBark(bark, true) };
  }
  GG.leafMats = {}; for (const k in KINDS) { const src = GG.M[KINDS[k].tex], m = src.clone(); GG.patch(m, 'leaf', { key: 'leaf' }); m.shadowSide = THREE.DoubleSide; GG.leafMats[k] = m; const D = 95 * q.lod; GG.SC['L_' + k] = new GG.Scatter('L_' + k, geo[k].near, geo[k].far, m, { dist: D, cell: 100, colored: true, castFar: true }); GG.SC['T_' + k] = new GG.Scatter('T_' + k, geo[k].bark, geo[k].barkF, GG.M.bark, { dist: 14 * q.lod, max: 170 * q.lod, cell: 100, cast: true }); }
}
GG.setSeason = function (s) { for (const k in KINDS) { const c = KINDS[k].col[s], S = GG.SC['L_' + k]; if (!S.group) continue; S.group.visible = c !== null; if (c !== null) GG.leafMats[k].color.set(c); } const g = { spring: [.92, 1.05, .62], summer: [.70, .95, .50], autumn: [1.15, .98, .58], winter: [1.05, .94, .72] }[s]; GG.M.ground.userData; U.uGrassC.value.setRGB(...g); if (GG.lotus) GG.lotus.visible = s === 'summer' || s === 'autumn'; if (GG.lotusF) GG.lotusF.visible = s === 'summer'; if (GG.lotusMat) GG.lotusMat.color.set(s === 'summer' ? 0x5c9a4a : 0x9a8848); };
const tm = new THREE.Matrix4(), tq = new THREE.Quaternion(), tv = new THREE.Vector3(), ts = new THREE.Vector3(), Yax = new THREE.Vector3(0, 1, 0);
GG.treePos = [];
function plant(k, x, y, z, R, s) { s = (s || 1) * (.78 + R() * .45); tq.setFromAxisAngle(Yax, R() * 6.283); tm.compose(tv.set(x, y, z), tq, ts.set(s * (.9 + R() * .2), s, s * (.9 + R() * .2))); const m = tm.clone(), v = .82 + R() * .34; GG.SC['L_' + k].add(m, new THREE.Color(v * (1 + (R() - .5) * .16), v, v * (1 + (R() - .5) * .12))); GG.SC['T_' + k].add(m); GG.treePos.push([x, z, k]); if (y < 60) GG.PH.boxes.push([x - .28, z - .28, x + .28, z + .28, y - 1, y + 3]); }
function inPoly(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
GG.inPoly = inPoly;
function occTest() { const G = new Map(), S = 16; for (const r of GG.occ) for (let i = Math.floor(r[0] / S); i <= Math.floor(r[2] / S); i++) for (let j = Math.floor(r[1] / S); j <= Math.floor(r[3] / S); j++) { const k = i + ',' + j; (G.get(k) || G.set(k, []).get(k)).push(r); } return (x, z, m) => { const l = G.get(Math.floor(x / S) + ',' + Math.floor(z / S)); return !!l && l.some(r => x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m); }; }
function plantAll(D, holes, q) {
  const R = GG.rng(2024), occ = occTest(), wat = (x, z) => holes.some(h => inPoly(h, x, z)), near = new Map(), key = (x, z) => Math.floor(x / 8) + ',' + Math.floor(z / 8), ok = (x, z, d) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = near.get(key(x + i * 8, z + j * 8)); if (l && l.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < d * d)) return false; } return true; };
  const wallsNear = (x, z) => GG.PH.boxes.length && WB(x, z), bx = new Map(); for (const b of GG.PH.boxes) { if (b[4] > 1.5) continue; for (let i = Math.floor((b[0] - 1) / 8); i <= Math.floor((b[2] + 1) / 8); i++) for (let j = Math.floor((b[1] - 1) / 8); j <= Math.floor((b[3] + 1) / 8); j++) { const k = i + ',' + j; (bx.get(k) || bx.set(k, []).get(k)).push(b); } } const WB = (x, z) => { const l = bx.get(key(x, z)); return !!l && l.some(b => x > b[0] - .9 && x < b[2] + .9 && z > b[1] - .9 && z < b[3] + .9); };
  const put = (k, x, z, d, s, m) => { if (Math.abs(x) < 3.2 && z > -745) return false; if (occ(x, z, m === undefined ? 1.2 : m) || wat(x, z) || wallsNear(x, z) || blocks(x, z) || !ok(x, z, d || 3)) return false; const kk = key(x, z); (near.get(kk) || near.set(kk, []).get(kk)).push([x, z]); plant(k, x, GG.hill(x, z), z, R, s); return true; };
  const eyes = []; if (GG.PLACES) { for (const v of GG.PLACES.map(p => p.view).concat(...GG.TOUR.map(t => t[2]))) { if (v[1] > GG.hill(v[0], v[2]) + 13) continue; const dx = v[3] - v[0], dz = v[5] - v[2], l = Math.hypot(dx, dz) || 1; eyes.push([v[0], v[2], dx / l, dz / l, Math.min(l - 2, 26)]); } }
  const blocks = (x, z) => eyes.some(e => { const ax = x - e[0], az = z - e[1], t = clamp(ax * e[2] + az * e[3], 0, e[4]); return Math.hypot(ax - e[2] * t, az - e[3] * t) < 2.6 + Math.max(0, 6 - t) * .3; });
  const pick = (w) => { let t = R() * w.reduce((a, b) => a + b[1], 0); for (const [k, p] of w) if ((t -= p) < 0) return k; return w[0][0]; };
  D.trees.forEach(t => put(pick([['cypress', 5], ['pine', 2], ['bloom', 1]]), t[0], t[1], 2, .85, .2));
  for (const g of D.grass) { const P = g[2], xs = P.map(p => p[0]), zs = P.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), cz = (z0 + z1) / 2, cx = (x0 + x1) / 2, ar = (x1 - x0) * (z1 - z0), gd = g[1]; const w = gd ? [['cypress', 4], ['pine', 2], ['bloom', 3], ['ginkgo', 1]] : cz > 120 ? [['locust', 5], ['cypress', 3], ['ginkgo', 1.2], ['bloom', 1]] : [['locust', 4], ['cypress', 3], ['pine', 1], ['ginkgo', 1]], d = gd ? 7.5 : 6.2, N = Math.min(400, ar / (d * d) * 1.6 | 0); if (!gd && !g[0] && cz < 0) continue; for (let i = 0; i < N; i++) { const x = lerp(x0, x1, R()), z = lerp(z0, z1, R()); if (inPoly(P, x, z)) put(pick(w), x, z, d); } void cx; }
  for (const s of [-1, 1]) for (const x of [24, 33]) for (let z = 500; z < 742; z += 7.5) put('locust', s * x, z, 4, 1, .3);
  for (const r of D.rows) { if (Math.abs(r[0][0]) < 60 && r[0][1] > 480) continue; let carry = 3; for (let i = 0; i < r.length - 1; i++) { const a = r[i], b = r[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; carry < l; carry += 7) { const t = carry / l, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); if (z > 780 || z < -1235) continue; put(Math.abs(x) > 380 ? 'willow' : 'locust', x, z, 4, 1, .3); } carry -= l; } }
  for (let z = -640; z < 460; z += 9) for (const s of [-1, 1]) if (z < 226 || z > 288) put('willow', s * 454.5 + (R() - .5), z + R() * 2, 4); for (let x = -440; x < 440; x += 10) { if (Math.abs(x) > 40) put('willow', x + R() * 3, -648.5, 4); if (Math.abs(x) > 110) put('willow', x + R() * 3, 467.5, 4); }
  // 御花園連理柏與古木
  for (const s of [-1, 1]) for (const [x, z] of [[8, -470], [27, -470], [28, -480], [30, -490], [38, -455], [26, -455], [14, -440], [24, -436], [36, -440], [40, -482], [46, -486], [10, -455], [33, -447], [47, -452]]) put(R() < .75 ? 'cypress' : R() < .5 ? 'pine' : 'bloom', s * x + R() * 2, z + R() * 2, 3, .9, .2);
  // 東西六宮庭院：海棠、玉蘭
  for (const x of [-149, -93.5, 94, 149.5]) for (const z of [-316, -368, -421]) for (const s of [-1, 1]) put('bloom', x + s * 8.5, z + 1, 3, .9, .3);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) put('locust', -141 + s * 6, 150 + i * 5.4, 4, 1.15, .1);
  // 景山
  const n = 900 * q.trees, path = (x, z) => Math.abs(x) < 7 && z > -770 || GG.hillPaths.some(p => { for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 3.4) return true; } return false; });
  for (let i = 0; i < n * 2.2; i++) { const x = lerp(-205, 208, R()), z = lerp(-1200, -692, R()); if (z < -1000 && Math.abs(x) < 70) continue; if (path(x, z) || GG.hillPads.some(p => Math.hypot(x - p[0], z - p[1]) < (p === GG.hillPads[0] ? 22 : 13))) continue; const h = GG.hill(x, z), top = h > 30; if (top && R() < .5) continue; put(pick(h > 2 ? [['cypress', 6], ['pine', 3], ['locust', 1.4]] : [['cypress', 4], ['locust', 3], ['ginkgo', 1.4], ['bloom', 1.6], ['pine', 2]]), x, z, 5.6, h > 22 ? .72 : .95); }
}
GG.hillPaths = [[[1, -684], [1, -724]], [[-12, -745], [-40, -768], [-75, -800], [-75, -829], [-40, -838], [6, -847]], [[14, -745], [44, -768], [84, -800], [84, -828], [46, -838], [6, -847]], [[84, -828], [120, -822], [153, -815], [186, -800], [206, -790]], [[-75, -829], [-112, -822], [-145, -811], [-180, -798], [-205, -790]], [[206, -790], [206, -1190]], [[-205, -790], [-205, -1190]], [[-205, -1005], [206, -1005]], [[1, -1005], [4, -1180]], [[-205, -735], [206, -735]], [[-205, -790], [-205, -735]], [[206, -790], [206, -735]], [[6, -860], [10, -900], [4, -940], [1, -1005]]];

/* ---------- 水 ---------- */
class Water {
  constructor(R, scene, T, q, polys) {
    this.R = R; this.scene = scene; this.q = q; this.on = q.reflect; this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = true; this.m = new THREE.Matrix4(); const b = new GG.Builder(); b.begin(0, 0); const V = [], I = []; let n = 0;
    for (const P of polys) { const v = P.map(p => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.isClockWise(v)) v.reverse(); for (const t of THREE.ShapeUtils.triangulateShape(v, [])) I.push(n + t[0], n + t[2], n + t[1]); for (const p of v) V.push(p.x, WY, p.y); n += v.length; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); this.polys = polys.map(P => { const xs = P.map(p => p[0]), zs = P.map(p => p[1]); return new THREE.Box3(new THREE.Vector3(Math.min(...xs), WY - .1, Math.min(...zs)), new THREE.Vector3(Math.max(...xs), WY + .1, Math.max(...zs))); });
    this.mat = new THREE.ShaderMaterial({ uniforms: { tR: { value: null }, tN: { value: T.waterN }, uM: { value: this.m }, uT: U.uTime, uSky: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uRe: { value: 0 }, uSunC: { value: new THREE.Color() }, uSunDir: U.uSunDir, uFogD: U.uFogD, uFogH: U.uFogH, uFogC: U.uFogC, uFogS: U.uFogS, uIce: U.uSnow, uRain: U.uWet, uAmb: { value: 1 } },
      vertexShader: 'varying vec3 vP; varying vec4 vR; uniform mat4 uM; void main(){ vP=position; vR=uM*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 vP; varying vec4 vR; uniform sampler2D tR,tN; uniform float uT,uRe,uIce,uAmb,uRain; uniform vec3 uSky,uHor,uSunC; ${GG.GLSL.NOISE} ${GG.GLSL.FOGP}
      void main(){ vec3 v=cameraPosition-vP; float d=length(v); v/=d; vec2 p=vP.xz; vec3 n1=texture2D(tN,p*.11+vec2(uT*.012,uT*.008)).xyz*2.-1., n2=texture2D(tN,p*.31-vec2(uT*.02,uT*.013)).xyz*2.-1.; float a=(.045+.11*uRain)/(1.+d*.012); vec2 dn=(n1.xy+n2.xy*.6)*a*(1.-uIce*.85); vec3 n=normalize(vec3(dn.x,1.,dn.y));
        float c=max(dot(n,v),0.); float F=.03+.97*pow(1.-c,5.); F=mix(F,1.,.10); vec3 r=reflect(-v,n); vec3 sky=mix(uHor,uSky,clamp(pow(max(r.y,0.),.6)*1.1,0.,1.)); vec3 rf=sky; if(uRe>.5){ vec2 q=vR.xy/vR.w; q+=dn*vec2(.9,1.6)*min(1.,14./d+.25); rf=texture2D(tR,clamp(q,.002,.998)).rgb; }
        float mu=gF(p*.13); vec3 deep=mix(vec3(.052,.082,.058),vec3(.085,.115,.075),mu)*uAmb; vec3 col=mix(deep,rf,F); float sp=pow(max(dot(r,uSunDir),0.),420.); col+=uSunC*sp*(1.-uIce)*1.4;
        if(uIce>0.){ float k=gF(p*.22+3.), cr=smoothstep(.49,.5,gF(p*.7))*smoothstep(.52,.51,gF(p*.7)); vec3 ice=mix(vec3(.50,.58,.62),vec3(.82,.86,.9),smoothstep(.42,.62,k))*uAmb*1.9; ice=mix(ice,ice*.8,cr); col=mix(col,mix(ice,rf,F*.55),uIce); }
        gl_FragColor=vec4(gFog(col,vP,cameraPosition),1.); }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.name = 'water'; this.mesh.frustumCulled = false; scene.add(this.mesh); this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.rt = null;
  }
  resize(w, h) { if (this.rt) this.rt.dispose(); this.rt = new THREE.WebGLRenderTarget(Math.max(2, w * .5 | 0), Math.max(2, h * .5 | 0), { type: THREE.HalfFloatType }); this.mat.uniforms.tR.value = this.rt.texture; }
  sync(sky) { const u = this.mat.uniforms, s = sky.dome.material.uniforms; u.uSky.value.copy(s.uZen.value); u.uHor.value.copy(s.uHor.value); u.uSunC.value.copy(s.uSunC.value).multiplyScalar(sky.keyI); u.uAmb.value = clamp(.18 + sky.keyI * .2 + (1 - sky.night) * .35, .1, 1.4); }
  update(cam, hide) {
    this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm); let vis = false; for (const b of this.polys) if (this.fr.intersectsBox(b) && b.distanceToPoint(cam.position) < 260) { vis = true; break; }
    this.mesh.visible = true; const u = this.mat.uniforms; if (!this.on || !vis || cam.position.y < WY + .3) { u.uRe.value = 0; return; }
    const V = this.cam, p = cam.position; V.fov = cam.fov; V.aspect = cam.aspect; V.near = cam.near; V.far = 1600; const d = new THREE.Vector3(); cam.getWorldDirection(d); V.position.set(p.x, 2 * WY - p.y, p.z); V.up.set(0, 1, 0).applyQuaternion(cam.quaternion); V.up.y *= -1; const t = new THREE.Vector3(p.x + d.x, 2 * WY - p.y - d.y, p.z + d.z); V.up.negate(); V.lookAt(t); V.updateMatrixWorld(); V.projectionMatrix.copy(cam.projectionMatrix); V.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    this.m.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(V.projectionMatrix).multiply(V.matrixWorldInverse);
    const r = this.R.r; this.mesh.visible = false; const vv = hide.map(o => o.visible); hide.forEach(o => o.visible = false); U.uClipY.value = WY + .02; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, V); r.setRenderTarget(null); U.uClipY.value = -1e5; hide.forEach((o, i) => o.visible = vv[i]); this.mesh.visible = true; u.uRe.value = 1;
  }
}

/* ---------- 組裝 ---------- */
const MOAT = [[[-450, -644], [-24, -644], [-24, -594], [-398, -594], [-398, 235], [-450, 235]], [[450, -644], [450, 235], [398, 235], [398, -594], [24, -594], [24, -644]], [[-450, 279], [-398, 279], [-398, 411], [-95, 411], [-95, 463], [-450, 463]], [[450, 279], [450, 463], [95, 463], [95, 411], [398, 411], [398, 279]]];
GG.MOAT = MOAT;
GG.World = class {
  constructor(R, scene, q) { this.R = R; this.scene = scene; this.q = q; this.lod = []; this.layers = {}; this.B = new GG.Builder(); }
  steps() {
    const D = window.GG_DATA, B = this.B, q = this.q, E = GG.build, S = [], add = (n, w, f) => S.push([n, w, f]); const holes = this.holes = D.water.concat([[[-267, -50.6], [-267, -43.8], [-250.4, -43.8], [-250.4, -50.6]]], MOAT);
    add('燒製琉璃、繪製彩畫', 14, () => { GG.T = GG.buildTextures(q); });
    add('備料開工', 3, () => { GG.buildSplat(D, s => this.splat(s)); GG.buildMaterials(GG.T, q); GG.buildInstances(); GG.buildSculpts(q); buildTrees(q); });
    add('平整地基，疏濬護城河', 2, () => { GG.groundPlane(B, holes, WY); GG.buildHill(B); this.moatEdge(B); });
    add('砌築三臺，豎立太和、中和、保和三殿', 8, () => { E.outer(B); });
    add('築城牆、午門與角樓', 8, () => { E.wumen(B); E.walls(B); });
    add('營建乾清宮、交泰殿、坤寧宮', 6, () => { E.inner(B); });
    add('疊石御花園', 4, () => { E.garden(B); });
    add('修造文華、武英、寧壽、慈寧諸宮', 8, () => { E.wings(B); E.river(B, D); });
    add('堆築景山', 3, () => { E.jingshan(B); });
    const n = D.b.length, k = 6; for (let i = 0; i < k; i++) add('蓋造九千間房（' + '一二三四五六'[i] + '／六）', 5, () => E.auto(B, D, Math.floor(n * i / k), Math.floor(n * (i + 1) / k)));
    add('隔牆開門', 4, () => { E.minorWalls(B, D); });
    if (GG.furnish) add('陳設寶座、銅獅、日晷', 5, () => GG.furnish(B, this));
    add('鋪陳外城民居', 3, () => GG.buildCity(B, D));
    add('植柏種柳', 5, () => plantAll(D, holes, q));
    add('匯入場景', 8, () => this.commit());
    return S;
  }
  splat(s) {
    const { rect, line, G, ST } = s; rect(-1.7, 325, 1.7, 760, ST); rect(-1.7, 230, 1.7, 299, ST); rect(-1.7, 92, 1.7, 197, ST); rect(-1.7, -204, 1.7, -171, ST); rect(-1.7, -594, 1.7, -576, ST); rect(-1.7, -461, 1.7, -429, ST); rect(-2.5, -684, 2.5, -594, ST);
    for (const x of [-15.5, 15.5]) { rect(x - .8, 325, x + .8, 362, ST); rect(x - .8, 96, x + .8, 197, ST); } for (const z of [160, 125]) rect(-97, z - .8, 97, z + .8, ST); rect(-109, 299.6, 109, 301.4, ST); rect(-95, -174.8, 95, -173, ST);
    for (const x of [185.8, -219.5]) rect(x - 1.5, 220, x + 1.5, 262, ST); rect(291.8, -234, 294.8, -150, ST); rect(-222.8, -176, -219.8, -160, ST);
    rect(-212, -1210, 215, -686, G); for (const p of GG.hillPaths) line(p, 4.2, ST); rect(-20, -735, 24, -686, '#000'); rect(-32, -1210, 42, -1095, '#000');
  }
  moatEdge(B) { for (const P of MOAT) { const n = P.length; let ar = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; } const o = ar > 0 ? 1 : -1; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l * o * .3, nz = -(b[0] - a[0]) / l * o * .3; GG.parapet(B, a[0] + nx, a[1] + nz, b[0] + nx, b[1] + nz, 0, { h: .95 }); } } }
  commit() {
    const G = this.B.flush(GG.M, { lod: this.lod }); this.tris = this.B.tris; for (const k in G) { this.scene.add(G[k]); this.layers[k] = G[k]; } this.B = null;
    for (const k in GG.SC) { const s = GG.SC[k]; if (s.count) (s.layer && this.layers[s.layer] || this.scene).add(s.build()); else { s.sets = []; s.group = new THREE.Group(); } }
    this.plaques(); const FAR = { coffer: 170, floor: 190, bronze: 300, rafter: 400, relief: 420, pebble: 200, cloth: 200 }; this.mid = []; this.scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.name && !o.userData.lod) { const f = FAR[o.name.split('/')[0]]; if (f) { o.userData.far = f; this.mid.push(o); } } if (o.isMesh && o.name && /^(gray|plaster|glaze|ground)\//.test(o.name)) { const c = o.geometry.boundingSphere.center; if (Math.abs(c.x) > 470 || c.z > 700 || c.z < -1240) o.castShadow = false; } });
  }
  plaques() {
    const g = this.plq = new THREE.Group(); g.name = 'plaques'; const box = new THREE.BoxGeometry(1, 1, .1), back = GG.patch(new THREE.MeshStandardMaterial({ color: 0x8a5a1c, roughness: .6 }), 'nosnow', { key: 'pq' }), cache = {};
    for (const p of GG.dynPlaques) { const k = p.text + (p.horiz ? 'h' : ''); let t = cache[k]; if (!t) { const x = GG.plaqueTexture(p.text, p.horiz); t = cache[k] = { r: x.userData.w / x.userData.h, m: GG.patch(new THREE.MeshStandardMaterial({ map: x, roughness: .55, emissive: 0xffffff, emissiveMap: x, emissiveIntensity: 0 }), 'nosnow', { key: 'plq' }) }; } const m = new THREE.Mesh(box, [back, back, back, back, t.m, back]); m.applyMatrix4(p.m); m.scale.multiply(ts.set(p.h * t.r, p.h, p.h > 1.4 ? 1.2 : .7)); m.updateMatrix(); m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = true; m.userData.text = p.text; (p.layer && this.layers[p.layer] || g).add(m); }
    this.scene.add(g); this.plaqueMats = Object.values(cache).map(c => c.m);
  }
  update(cam, k) { // 遠近細節
    const p = cam.position, d = 125 * this.q.lod * (k || 1); for (const m of this.mid) { const s = m.geometry.boundingSphere; m.visible = s.center.distanceTo(p) - s.radius < m.userData.far * (k || 1); } for (const m of this.lod) { const s = m.geometry.boundingSphere; m.visible = s.center.distanceTo(p) - s.radius < d; } for (const n in GG.SC) if (GG.SC[n].sets.length) GG.SC[n].update(p, k || 1); const pq = this.plq.children; for (let i = 0; i < pq.length; i++) { const e = pq[i].matrix.elements; const dx = e[12] - p.x, dz = e[14] - p.z; pq[i].visible = dx * dx + dz * dz < 26000; }
  }
};
/* 筒子河荷葉與荷花 */
GG.buildLotus = function (scene, q) {
  const R = GG.rng(77), n = q.key === 'low' ? 700 : 1900, m = new THREE.Matrix4(), g = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), mat = GG.lotusMat = new THREE.MeshStandardMaterial({ map: GG.T.lotus, alphaTest: .4, roughness: .7, side: THREE.DoubleSide }); GG.patch(mat, 'nosnow', { key: 'lotus' });
  const pads = new THREE.InstancedMesh(g, mat, n), fb = new GG.Builder(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? .10 : .13; fb.ball('cloth', Math.cos(a) * r, .10 + (i % 2) * .05, Math.sin(a) * r, .075, .14, .075, C(0xf3b4c4), 6, 5); } fb.ball('cloth', 0, .1, 0, .06, .07, .06, C(0xe8c048), 6, 4); fb.box('cloth', -.012, -.5, -.012, .012, .02, .012, C(0x5a7a3a)); const F = new THREE.InstancedMesh(fb.geometry('cloth'), GG.M.cloth, n / 9 | 0), cl = []; for (let i = 0; i < 46; i++) { const s = R() < .5 ? -1 : 1, sou = R() < .32; cl.push(sou ? [s * lerp(105, 390, R()), R() < .5 ? 417 : 457, 24] : [s * (R() < .5 ? 404 : 444), lerp(-580, 225, R()), 30]); }
  let f = 0; const qn = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); for (let i = 0; i < n; i++) { const c = cl[i % cl.length], sou = c[2] === 24, u = (R() + R() - 1), x = sou ? c[0] + u * 26 : c[0] + (R() - .5) * 9, z = sou ? c[1] + (R() - .5) * 9 : c[1] + u * 30, h = R() < .4 ? R() * .5 : .03, s = .7 + R() * .8; qn.setFromAxisAngle(Y, R() * 6.28); m.compose(ts.set(x, WY + h, z).clone(), qn, new THREE.Vector3(s, s, s)); pads.setMatrixAt(i, m); pads.setColorAt(i, new THREE.Color().setHSL(.27 + (R() - .5) * .06, .5, .55 + R() * .25)); if (i % 9 === 0 && f < F.count) { m.compose(new THREE.Vector3(x + .4, WY + .55 + R() * .3, z), qn, new THREE.Vector3(1.3, 1.3, 1.3)); F.setMatrixAt(f++, m); } }
  pads.receiveShadow = true; GG.lotus = new THREE.Group(); GG.lotus.add(pads, F); GG.lotusF = F; for (const o of [pads, F]) { o.computeBoundingSphere(); o.frustumCulled = false; } scene.add(GG.lotus);
};
GG.Water = Water;
})();
