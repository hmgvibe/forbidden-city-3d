/* 紫禁城 · site：場地。宮牆、隨牆門、城牆、城門墩台、多層臺基、河渠、地面、景山、外城 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, lerp = GG.lerp, clamp = GG.clamp, PH = GG.PH, AT = GG.AT, W3 = [255, 255, 255];
const uvOf = n => AT[n].uv;
const RED = 0xa33a2a, PI2 = Math.PI / 2;
GG.occ = [];                       // 建物佔地 [x0,z0,x1,z1]，供植樹避讓
const occ = (x, z, w, d) => GG.occ.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
GG.occupy = occ;

/* ---------- 矩形聯集輪廓（外法線＝(dz,-dx)） ---------- */
GG.outline = function (R) {
  const uq = a => [...new Set(a.map(v => Math.round(v * 100) / 100))].sort((p, q) => p - q), X = uq(R.flatMap(r => [r[0], r[2]])), Z = uq(R.flatMap(r => [r[1], r[3]]));
  const inn = (i, j) => { if (i < 0 || j < 0 || i >= X.length - 1 || j >= Z.length - 1) return false; const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; return R.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3]); };
  const E = new Map(), add = (a, b) => { const k = a.join(); (E.get(k) || E.set(k, []).get(k)).push([a, b]); };
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) if (inn(i, j)) {
    const x0 = X[i], x1 = X[i + 1], z0 = Z[j], z1 = Z[j + 1];
    if (!inn(i, j + 1)) add([x1, z1], [x0, z1]); if (!inn(i - 1, j)) add([x0, z1], [x0, z0]); if (!inn(i, j - 1)) add([x0, z0], [x1, z0]); if (!inn(i + 1, j)) add([x1, z0], [x1, z1]);
  }
  const loops = [];
  for (const list of E.values()) while (list.length) {
    let [a, b] = list.pop(); const L = [a]; while (b.join() !== L[0].join()) { L.push(b); const n = E.get(b.join()); b = n.pop()[1]; }
    loops.push(L.filter((p, i) => { const q = L[(i + L.length - 1) % L.length], r = L[(i + 1) % L.length]; return Math.abs((p[0] - q[0]) * (r[1] - p[1]) - (p[1] - q[1]) * (r[0] - p[0])) > 1e-6; }));
  }
  return loops;
};

/* 多邊形須彌座臺基：rects 不重疊；gaps 為欄杆缺口 [x0,z0,x1,z1] */
GG.terrace = function (B, rects, y0, h, o) {
  o = o || {}; const m = C(0xefece4), md = C(0xdcd7cb), loops = GG.outline(rects), XU = GG.XUMI, L = h > .9 ? XU.L : [[0, .8, 0, 0], [.8, 1, .06, .06]];
  for (const P of loops) {
    const n = P.length, nor = P.map((p, i) => { const q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
    const off = e => P.map((p, i) => { const a = nor[(i + n - 1) % n], b = nor[i]; return [p[0] + e * (a[0] + b[0]), p[1] + e * (a[1] + b[1])]; });
    L.forEach((l, k) => { const Q = off(l[2]), R = off(l[3]), ya = y0 + h * l[0], yb = y0 + h * l[1], N = k < L.length - 1 ? L[k + 1][2] : -.3, T = N < l[3] - .001 ? off(N) : null, pe = k ? L[k - 1][3] : 0, Pv = k && pe < l[2] - .001 ? off(pe) : null, cv = l[4] && XU[l[4]];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, p = Q[i], q = Q[j], p2 = R[i], q2 = R[j], len = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]), U = cv && GG.carveU(l[4], len, yb - ya);
        for (let s = 0, c = Math.max(1, Math.ceil(len / 48)); s < c; s++) { const f = (A, C0, t) => [lerp(A[0], C0[0], t), lerp(A[1], C0[1], t)], a = f(p, q, s / c), b = f(p, q, (s + 1) / c), a2 = f(p2, q2, s / c), b2 = f(p2, q2, (s + 1) / c); B.begin((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
          B.quad(cv ? 'carve' : 'marble', [b[0], ya, b[1]], [a[0], ya, a[1]], [a2[0], yb, a2[1]], [b2[0], yb, b2[1]], cv ? [lerp(U[0], U[1], s / c), cv[0], lerp(U[0], U[1], (s + 1) / c), cv[1]] : [len * s / c, ya, len * (s + 1) / c, yb], l[2] < 0 && !cv ? md : m, l[4] === 'ws' ? .76 : l[4] === 'dn' ? .88 : l[2] < 0 && l[3] < 0 ? .8 : 1); }
        if (T) { const t0 = T[i], t1 = T[j]; B.quad('marble', [q2[0], yb, q2[1]], [p2[0], yb, p2[1]], [t0[0], yb, t0[1]], [t1[0], yb, t1[1]], [0, 0, len, .2], m, 1); }
        if (Pv) { const t0 = Pv[i], t1 = Pv[j]; B.quad('marble', [t1[0], ya, t1[1]], [t0[0], ya, t0[1]], [p[0], ya, p[1]], [q[0], ya, q[1]], [0, 0, len, .2], md, .55); } } });
    if (o.rail !== false) { const Q = off(-.12), gaps = o.gaps || [];
      for (let i = 0; i < n; i++) { const p = Q[i], q = Q[(i + 1) % n], ax = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) ? 0 : 1, a = p[ax], b = q[ax], dir = b > a ? 1 : -1, c = p[1 - ax]; let seg = [[Math.min(a, b), Math.max(a, b)]];
        for (const g of gaps) { const g0 = g[ax], g1 = g[ax + 2], c0 = g[1 - ax], c1 = g[3 - ax]; if (c < c0 || c > c1) continue; seg = seg.flatMap(s => g1 <= s[0] || g0 >= s[1] ? [s] : [[s[0], g0], [g1, s[1]]].filter(t => t[1] - t[0] > .5)); }
        for (const s of seg) { const s0 = dir > 0 ? s[0] : s[1], s1 = dir > 0 ? s[1] : s[0], mk = v => ax ? [c, v] : [v, c]; B.begin(ax ? c : (s0 + s1) / 2, ax ? (s0 + s1) / 2 : c); GG.rail(B, [mk(s0), mk(s1)], y0 + h, { chi: o.chi !== false, skip1: Math.abs(s1 - b) < .01 }); } } }
  }
  for (const r of rects) { B.begin((r[0] + r[2]) / 2, (r[1] + r[3]) / 2); B.quad(o.top || 'slab', [r[0], y0 + h + .004, r[3]], [r[2], y0 + h + .004, r[3]], [r[2], y0 + h + .004, r[1]], [r[0], y0 + h + .004, r[1]], [r[0], -r[3], r[2], -r[1]], C(o.topCol || 0xf2efe6));
    if (o.phys !== false) { GG.floor(B, r[0], r[1], r[2], r[3], y0 + h); GG.solid(B, r[0], r[1], r[2], r[3], 0, y0 + h - .06, 1); } }
};

/* ---------- 宮牆：下肩城磚、紅牆、琉璃牆帽 ---------- */
const WALLS = [];
/* 先登記，全城蓋完由 settleWalls 接合端頭再砌：牆與牆、牆與門墩、牆與山牆之間不留縫 */
GG.wall = (B, x0, z0, x1, z1, h, t, o) => { if (Math.hypot(x1 - x0, z1 - z0) < .4) return; const p = B.world(x0, 0, z0), q = B.world(x1, 0, z1); WALLS.push({ e: [[p[0], p[2]], [q[0], q[2]]], y: p[1], h, t, o, layer: B.layer }); };
GG.settleWalls = function (B) {
  const n = WALLS.length, ends = [], solid = GG.PH.boxes.filter(b => b[4] < 1.6 && b[5] - b[4] > 2.4); let joined = 0;
  WALLS.forEach((w, i) => { const [a, b] = w.e, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; ends.push({ w, i, k: 0, p: a.slice(), u: [-u[0], -u[1]], ext: 0 }, { w, i, k: 1, p: b.slice(), u, ext: 0 }); });
  for (const e of ends) { const { p, u, w } = e; let ext = 0;
    // 與別的牆端相會：轉角補到對方外皮，同向則對接
    for (const f of ends) { if (f.i === e.i || Math.abs(f.p[0] - p[0]) > 1.6 || Math.abs(f.p[1] - p[1]) > 1.6 || Math.abs(f.w.y - w.y) > .5) continue; const c = u[0] * f.u[0] + u[1] * f.u[1], dx = f.p[0] - p[0], dz = f.p[1] - p[1], al = dx * u[0] + dz * u[1], la = Math.abs(dx * u[1] - dz * u[0]);
      if (Math.abs(c) < .3 && la < f.w.t + 1) { const k = al + f.w.t / 2 - .015; if (k > ext && k < 1.5) ext = k; } else if (c < -.95 && la < Math.max(w.t, f.w.t) * .6 && al > 0 && al < 1.5) ext = Math.max(ext, al / 2 + .03); }
    // 端頭正對的牆身、門墩、山牆
    let hit = 1.05; for (const lat of [-.3, 0, .3]) { const x = p[0] - u[1] * lat * w.t, z = p[1] + u[0] * lat * w.t, test = (x0, z0, x1, z1) => { if (x > x0 && x < x1 && z > z0 && z < z1) { hit = 0; return; } const d = Math.abs(u[0]) > .7 ? (u[0] > 0 ? x0 - x : x - x1) : (u[1] > 0 ? z0 - z : z - z1), X = x + u[0] * d, Z = z + u[1] * d; if (d > 0 && d < hit && X > x0 - .02 && X < x1 + .02 && Z > z0 - .02 && Z < z1 + .02) hit = d; };
      for (const b of solid) if (Math.abs(b[0] + b[2] - 2 * x) < b[2] - b[0] + 2.4 && Math.abs(b[1] + b[3] - 2 * z) < b[3] - b[1] + 2.4) test(b[0], b[1], b[2], b[3]);
      for (const v of WALLS) { if (v === w) continue; const [a, b] = v.e, h = v.t / 2, X0 = Math.min(a[0], b[0]), X1 = Math.max(a[0], b[0]), Z0 = Math.min(a[1], b[1]), Z1 = Math.max(a[1], b[1]); if (X1 - X0 > .1 && Z1 - Z0 > .1) continue; test(X0 - (X1 - X0 > .1 ? 0 : h), Z0 - (Z1 - Z0 > .1 ? 0 : h), X1 + (X1 - X0 > .1 ? 0 : h), Z1 + (Z1 - Z0 > .1 ? 0 : h)); } }
    if (hit > 0 && hit < 1.05) ext = Math.max(ext, hit + .12); e.ext = ext; if (ext > .02) joined++; }
  for (const e of ends) if (e.ext > .02) { const q = e.w.e[e.k]; q[0] += e.u[0] * e.ext; q[1] += e.u[1] * e.ext; }
  for (const w of WALLS) { const L = B.layer; B.layer = w.layer; B.push(); B.M = [1, 0, 0, 0, 0, 1, 0, w.y, 0, 0, 1, 0]; build(B, w.e[0][0], w.e[0][1], w.e[1][0], w.e[1][1], w.h, w.t, w.o); B.pop(); B.layer = L; }
  GG.wallStat = { walls: n, joined }; WALLS.length = 0;
};
const build = function (B, x0, z0, x1, z1, h, t, o) {
  o = o || {}; const L = Math.hypot(x1 - x0, z1 - z0); if (L < .4) return; const a = Math.atan2(-(z1 - z0), x1 - x0), tile = GG.TILE[o.tile || 'Y'], ch = clamp(h * .11, .34, .8), wh = h - ch, lo = o.lo === undefined ? clamp(h * .16, .5, 1.3) : o.lo, k = Math.max(1, Math.ceil(L / 64));
  for (let i = 0; i < k; i++) {
    const l = L / k, cx = lerp(x0, x1, (i + .5) / k), cz = lerp(z0, z1, (i + .5) / k), u0 = i * l; B.begin(cx, cz); B.push().move(cx, 0, cz).rotY(a); const X = l / 2 + .02, T = t / 2, e = T + .06;
    const ff = 'ns' + (i === 0 ? 'w' : '') + (i === k - 1 ? 'e' : '');
    if (lo) B.box('brick', -X, 0, -e, X, lo, e, W3, { f: ff + 't', ox: u0, sky: .95 });
    B.box('plaster', -X, lo, -T, X, wh, T, C(o.col || RED), { f: ff, ox: u0 });
    const w = T + .28, y = wh, tc = C(tile), gc = C(o.tile === 'X' ? 0x6f7276 : 0x2c7f4c); // 牆帽
    B.box('glaze', -X, y - .2, -T - .1, X, y, T + .1, o.tile === 'X' ? gc : C(tile), { f: 'nsb', sky: .8 });
    const sl = Math.hypot(w, ch), p = .34; for (const s of [1, -1]) { const A = [-X * s, y - .02, w * s], D = [X * s, y - .02, w * s], E = [X * s, y + ch * .86, .09 * s], F = [-X * s, y + ch * .86, .09 * s]; B.quad('tile', A, D, E, F, [u0 / p, 0, (u0 + l) / p, sl / (p * .8)], tc); B.quad('glaze', [A[0], y - .1, A[2]], [D[0], y - .1, D[2]], D, A, [0, 0, 1, 1], GG.mul(tc, .85), .9); B.quad('glaze', [A[0], y - .1, (T + .08) * s], [D[0], y - .1, (T + .08) * s], [D[0], y - .1, D[2]], [A[0], y - .1, A[2]], [0, 0, 1, 1], GG.mul(tc, .7), .5); }
    B.box('glaze', -X, y + ch * .74, -.11, X, y + ch, .11, tc, { f: 'tns' });
    if (i === 0) B.quad('glaze', [-X, y - .05, -w], [-X, y - .05, w], [-X, y + ch * .86, .09], [-X, y + ch * .86, -.09], [0, 0, 1, 1], tc); if (i === k - 1) B.quad('glaze', [X, y - .05, w], [X, y - .05, -w], [X, y + ch * .86, -.09], [X, y + ch * .86, .09], [0, 0, 1, 1], tc);
    if (o.phys !== false) { if (Math.abs(Math.sin(2 * a)) < .02) GG.solid(B, -l / 2, -T, l / 2, T, 0, h, wh); else { const p = B.world(-l / 2, 0, 0), q = B.world(l / 2, 0, 0); PH.segs.push([p[0], p[2], q[0], q[2], T, 0, h]); } }
    B.pop();
  }
};

/* ---------- 隨牆門／琉璃門：沿局部 x 橫跨，門洞開敞 ---------- */
GG.gate = function (B, o) {
  const L = o.w, T = Math.max(1.5, o.d), h = o.h || 6, big = o.big === undefined ? T >= 2.6 && L > 4.6 : o.big, ow = o.ow || clamp(L * .46, 1.8, 4.2), ph = big ? h * .60 : h * .66, oh = Math.min(ph - .25, ow * 1.18 + .4), tile = o.tile || 'Y', X = L / 2 - (big ? .35 : .1), Z = big ? Math.min(T / 2 - .3, 1.5) : Math.min(T / 2, .9);
  B.begin(o.x, o.z); B.push().move(o.x, o.y || 0, o.z).rotY(o.rot || 0);
  for (const s of [-1, 1]) { const a = s < 0 ? -X : ow / 2, b = s < 0 ? -ow / 2 : X; B.box('marble', a - .05, 0, -Z - .08, b + .05, .8, Z + .08, C(0xefece4), { f: 'nsewt' }); B.box('plaster', a, .8, -Z, b, ph, Z, C(RED), { f: 'nsew' }); GG.solid(B, a, -Z, b, Z, 0, h, ph);
    if (big) for (const q of [1, -1]) { const m = (a + b) / 2, r = Math.min((b - a) * .33, .7), y = ph * .55; GG.inst(B, 'boss', m, y, q * Z, [r * q * .69, r * .9, 0], [-r * q * .69, r * .9, 0], [0, 0, q * r]); } }
  B.box('plaster', -ow / 2, oh, -Z, ow / 2, ph, Z, C(RED), { f: 'nsb', sky: .6 });
  // 門扇內開
  if (o.leaf !== false) for (const s of [-1, 1]) { const x = s * (ow / 2 - .08), lw = Math.min(ow / 2, 1.9), z1 = -Z * .4, z2 = z1 - lw; GG.gateLeaf(B, [x - s * .05, .10, s < 0 ? z1 : z2], 0, s, lw, oh - .12, -s); GG.solid(B, x - .08, z2, x + .08, z1, 0, oh); }
  B.box('marble', -ow / 2, 0, -.14, ow / 2, .09, .14, C(0xcfc8b8), { f: 'nst' });
  const dg = big ? .42 : .0, U = uvOf('XUAN_A'), bh = big ? .5 : .34;
  for (const s of [1, -1]) { const z = Z + .05, q = (x0, x1, y0, y1, uv, zz) => s > 0 ? B.quad('atlas', [x0, y0, z], [x1, y0, z], [x1, y1, z + zz], [x0, y1, z + zz], uv, W3, .7) : B.quad('atlas', [x1, y0, -z], [x0, y0, -z], [x0, y1, -z - zz], [x1, y1, -z - zz], uv, W3, .7); q(-X - .04, X + .04, ph, ph + bh, U, 0); if (dg) q(-X - .04, X + .04, ph + bh, ph + bh + dg, uvOf('DOUGONG'), .25); }
  { const x = X + .04, z = Z + .05, g = uvOf('SW_G'); for (const s of [1, -1]) { B.quad('atlas', [s * x, ph, s * z], [s * x, ph, -s * z], [s * x, ph + bh, -s * z], [s * x, ph + bh, s * z], g, W3, .6); if (dg) B.quad('atlas', [s * x, ph + bh, s * z], [s * x, ph + bh, -s * z], [s * x, ph + bh + dg, -s * (z + .25)], [s * x, ph + bh + dg, s * (z + .25)], g, W3, .5); }
    B.quad('atlas', [-x, ph, -z], [x, ph, -z], [x, ph, z], [-x, ph, z], g, W3, .4); }
  const y = ph + bh + dg, rz = Z + (big ? .75 : .45), rh = Math.max(.6, h - y); 
  GG.roof(B, big ? { type: 'xieshan', A: X + .7, Z: rz, H: rh * .82, y: y - .08, tile, trim: o.trim, chi: .62, lift: .22, nu: 6, nv: 4, hw: .2, hh: .24, rh: .3, rw: .22, th: .2, soffit: .6 } : { type: 'gable', A: X + .18, Z: rz, H: rh * .8, y: y - .05, tile, chi: .42, hw: .18, hh: .2, rh: .24, rw: .2, th: .16, nv: 3, headB: false, soffit: .4 });
  if (o.plaque) for (const s of [1, -1]) { B.push(); if (s < 0) B.rotY(Math.PI); if (s > 0) GG.plaque(B, o.plaque, 0, ph - .1, Z + .32, .95, .2); B.pop(); }
  B.pop(); occ(o.x, o.z, o.rot ? T + 2 : L, o.rot ? L : T + 2);
};

/* ---------- 帶券洞的牆面：局部面向 +z ---------- */
const archPts = (cx, w, hs, sq) => sq ? [[cx - w / 2, 0], [cx - w / 2, hs], [cx + w / 2, hs], [cx + w / 2, 0]] : [[cx - w / 2, 0]].concat(Array.from({ length: 11 }, (_, i) => { const a = Math.PI - Math.PI * i / 10; return [cx + w / 2 * Math.cos(a), hs + w / 2 * Math.sin(a)]; }), [[cx + w / 2, 0]]);
function faceN(B, mat, x0, x1, y1, holes, z, col, o) {
  o = o || {}; const P = [[x0, 0]]; holes.slice().sort((a, b) => a[0] - b[0]).forEach(h => P.push(...archPts(h[0], h[1], h[2], h[3]))); P.push([x1, 0], [x1, y1], [x0, y1]);
  const V = P.map(p => new THREE.Vector2(p[0], p[1])), f = THREE.ShapeUtils.triangulateShape(V, []), b = B.bucket(mat); b.need(P.length, f.length * 3); const i0 = b.n; for (const p of P) B.vert(b, p[0], p[1], z, 0, 0, 1, p[0] * (o.k || 1), p[1] * (o.k || 1), col, 1); for (const t of f) { const A = P[t[0]], q = P[t[1]], r = P[t[2]]; ((q[0] - A[0]) * (r[1] - A[1]) - (q[1] - A[1]) * (r[0] - A[0])) > 0 ? B.tri(b, i0 + t[0], i0 + t[1], i0 + t[2]) : B.tri(b, i0 + t[0], i0 + t[2], i0 + t[1]); }
}
function vault(B, cx, w, hs, z0, z1, sq, col) { const P = archPts(cx, w, hs, sq); let L = 0; for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let k = 0; k < 4; k++) { const a = lerp(z1, z0, k / 4), b = lerp(z1, z0, (k + 1) / 4), s = t => .34 + .5 * Math.pow(Math.abs(t - .5) * 2, 2); B.quad('brick', [p[0], p[1], a], [p[0], p[1], b], [q[0], q[1], b], [q[0], q[1], a], [-a, L, -b, L + l], C(col || 0xd8d4cc), [s(k / 4), s((k + 1) / 4), s((k + 1) / 4), s(k / 4)]); } L += l; } }
/* 城門：兩扇內開貼壁，門釘朝門洞；扇高依券腳弧線收住，不戳進券頂 */
function leaves(B, cx, w, h, z, o) { const lw = w / 2 - .02, T = GG.GATE.T * lw, f = .07 + T; h = Math.min(h, h - w * .22 + Math.sqrt(f * (w - f)) - .05); for (const s of [-1, 1]) GG.gateLeaf(B, [cx + s * (w / 2 - f), .05, s < 0 ? z : z - lw], 0, s, lw, h - .05, -s, o); }
GG.faceN = faceN; GG.vault = vault; GG.gateLeaves = leaves;

/* 城台女牆：沿 pts，外側垛口 */
GG.parapet = function (B, x0, z0, x1, z1, y, o) {
  o = o || {}; const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), k = Math.max(1, Math.ceil(L / 60));
  for (let i = 0; i < k; i++) { const l = L / k, cx = lerp(x0, x1, (i + .5) / k), cz = lerp(z0, z1, (i + .5) / k); B.begin(cx, cz); B.push().move(cx, y, cz).rotY(a); const c = o.red ? C(RED) : C(0xe6e2da), m = o.red ? 'plaster' : 'brick', h = o.h || .8;
    B.box(m, -l / 2, 0, -.22, l / 2, h, .22, c, { f: 'nst' + (i ? '' : 'w') + (i === k - 1 ? 'e' : '') });
    if (o.merlon) { const n = Math.max(1, Math.round(l / 2.15)), s = l / n; for (let j = 0; j < n; j++) { const x = -l / 2 + (j + .5) * s; B.box(m, x - s * .36, h, -.2, x + s * .36, h + .82, .2, c, { f: 'nsewt' }); } }
    else if (o.cap) { B.box('glaze', -l / 2, h, -.34, l / 2, h + .12, .34, C(GG.TILE.Y), { f: 'tnsb' }); B.box('glaze', -l / 2, h + .12, -.2, l / 2, h + .3, .2, C(GG.TILE.Y), { f: 'tns' }); }
    B.pop(); }
  PH.segs.push([x0, z0, x1, z1, .24, (o.wy || 0) + y - .5, (o.wy || 0) + y + 1.6]);
};
/* 城牆：axis 'x'|'z'，自 a0 至 a1，中線 c，外側方向 out=±1 */
GG.cityWall = function (B, ax, a0, a1, c, out, o) {
  o = o || {};
  const H = 9.9, L = a1 - a0, k = Math.ceil(L / 48), br = C(0xe2ded6);
  for (let i = 0; i < k; i++) { const p = lerp(a0, a1, (i + .5) / k), l = L / k, x = ax === 'x' ? p : c, z = ax === 'x' ? c : p; B.begin(x, z); B.push().move(x, 0, z).rotY(ax === 'x' ? (out > 0 ? 0 : Math.PI) : (out > 0 ? Math.PI / 2 : -Math.PI / 2)); const X = l / 2, u = i * l;
    B.quad('brick', [-X, 0, 4.31], [X, 0, 4.31], [X, H, 3.33], [-X, H, 3.33], [u, 0, u + l, H], br); B.quad('brick', [X, 0, -4.31], [-X, 0, -4.31], [-X, H, -3.33], [X, H, -3.33], [u, 0, u + l, H], br); B.quad('slab', [-X, H, 3.33], [X, H, 3.33], [X, H, -3.33], [-X, H, -3.33], [u, 0, u + l, 6.66], C(0xb9b5ab));
    GG.floor(B, -X, -3.3, X, 3.3, H); GG.solid(B, -X, -4, X, 4, 0, H - .06); GG.occlude(B, -X, -3.33, X, 3.33, 0, H); B.pop(); }
  const s = out, p0 = a0 + (o.t0 || 0), p1 = a1 - (o.t1 || 0), A = (o, u, v) => ax === 'x' ? [u, c + o, v, c + o] : [c + o, u, c + o, v]; GG.parapet(B, ...A(3.1 * s, p0, p1), H, { merlon: 1, h: .82 });
  let cur = p0; for (const g of (o.gaps || []).slice().sort((a, b) => a[0] - b[0]).concat([[p1, p1]])) { if (g[0] - cur > .5) GG.parapet(B, ...A(-3.1 * s, cur, g[0]), H, { h: .85 }); cur = g[1]; if (g[1] > g[0]) { // 馬道頂平臺
      const m = (g[0] + g[1]) / 2, l = (g[1] - g[0]) / 2, q = A(-6.05 * s, m, m); B.begin(q[0], q[1]); B.push().move(q[0], 0, q[1]).rotY(ax === 'x' ? 0 : PI2); B.box('brick', -l, 0, -2.3, l, H, 2.3, C(0xe2ded6), { f: 'nsew' }); B.quad('slab', [-l, H + .003, 3], [l, H + .003, 3], [l, H + .003, -3], [-l, H + .003, -3], [0, 0, 2 * l, 6], C(0xb9b5ab)); GG.floor(B, -l, -3.2, l, 3.2, H); GG.solid(B, -l, -2.3, l, 2.3, 0, H - .06); B.pop(); const e = A(-8.1 * s, g[0], g[1]); GG.parapet(B, ...e, H, { h: .85 }); } }
};
/* 馬道：沿局部 +x 上行，自 (x,z) 高 0 至長 L 高 h，寬 w；outer 側砌女牆 */
GG.horseRamp = function (B, x, z, rot, L, h, w, side) {
  B.begin(x, z); B.push().move(x, 0, z).rotY(rot); const v = w / 2, br = C(0xe2ded6), up = [0, 0], uv = [0, 0, w, L];
  B.quad('slab', [0, 0.02, v], [L, h, v], [L, h, -v], [0, 0.02, -v], [0, 0, L, w], C(0xb9b5ab));
  for (const s of [1, -1]) { const Z = v * s; s > 0 ? B.quad('brick', [0, 0, Z], [L, 0, Z], [L, h, Z], [0, .02, Z], [0, 0, L, h], br) : B.quad('brick', [L, 0, Z], [0, 0, Z], [0, .02, Z], [L, h, Z], [0, 0, L, h], br); }
  const Z = side * (v - .2); for (const f of [1, -1]) { const q = Z + f * .2; f > 0 ? B.quad('brick', [0, 0, q], [L, h, q], [L, h + .85, q], [0, .85, q], [0, 0, L, .85], br) : B.quad('brick', [L, h, q], [0, 0, q], [0, .85, q], [L, h + .85, q], [0, 0, L, .85], br); } B.quad('brick', [0, .85, Z + .2], [L, h + .85, Z + .2], [L, h + .85, Z - .2], [0, .85, Z - .2], [0, 0, L, .4], br); B.quad('brick', [L, 0, v], [L, 0, -v], [L, h, -v], [L, h, v], [0, 0, w, h], br);
  const p = B.world(0, 0, 0), q = B.world(L, h, 0), c = [B.world(0, 0, -v), B.world(L, 0, v)]; PH.ramps.push([Math.min(c[0][0], c[1][0]), Math.min(c[0][2], c[1][2]), Math.max(c[0][0], c[1][0]), Math.max(c[0][2], c[1][2]), p[0], p[2], 0, q[0], q[2], h]);
  for (let i = 0; i < 12; i++) { const a = B.world(L * i / 12, 0, Z), b = B.world(L * (i + 1) / 12, 0, Z); PH.segs.push([a[0], a[2], b[0], b[2], .25, -1, h * (i + 1) / 12 + 1.1]); const a2 = B.world(L * i / 12, 0, -Z), b2 = B.world(L * (i + 1) / 12, 0, -Z); PH.segs.push([a2[0], a2[2], b2[0], b2[2], .25, -1, Math.max(.0, h * i / 12 - .5)]); }
  B.pop(); void up; void uv;
};
/* 城門墩台：局部 +z 朝外；arches=[[dx,w,hs],…] */
GG.gateBlock = function (B, o) {
  const X = o.w / 2, Z = o.d / 2, h = o.h, col = C(RED), A = o.arches || []; B.begin(o.x, o.z); B.push().move(o.x, 0, o.z).rotY(o.rot || 0);
  const holesO = A.map(a => [a[0], a[1] + .5, a[2] + a[1] / 2 + .35, 1]), holesI = A.map(a => [a[0], a[1], a[2]]);
  faceN(B, 'plaster', -X, X, h, holesO, Z, col); for (const a of A) { const q = holesO.find(t => t[0] === a[0]); vault(B, a[0], q[1], q[2], Z - 1.3, Z, 1, 0xc8c2b6); }
  A.forEach(a => { B.push(); const w = a[1] + .5, yy = a[2] + a[1] / 2 + .35; const P = [[a[0] - w / 2, 0]].concat(archPts(a[0], a[1], a[2]), [[a[0] + w / 2, 0], [a[0] + w / 2, yy], [a[0] - w / 2, yy]]), V = P.map(p => new THREE.Vector2(p[0], p[1])), f = THREE.ShapeUtils.triangulateShape(V, []), b = B.bucket('brick'); b.need(P.length, f.length * 3); const i0 = b.n; for (const p of P) B.vert(b, p[0], p[1], Z - 1.3, 0, 0, 1, p[0], p[1], C(0xd8d4cc), .7); for (const t of f) B.tri(b, i0 + t[0], i0 + t[1], i0 + t[2]); B.pop(); });
  for (const a of A) { vault(B, a[0], a[1], a[2], -Z, Z - 1.3); leaves(B, a[0], a[1], a[2] + a[1] * .22, 0, o.leaf); }
  B.push().rotY(Math.PI); faceN(B, 'plaster', -X, X, h, holesI.map(q => [-q[0], q[1], q[2]]), Z, col); B.pop();
  B.box('plaster', -X, 0, -Z, X, h, Z, col, { f: 'ew' }); B.quad('slab', [-X, h, Z], [X, h, Z], [X, h, -Z], [-X, h, -Z], [0, 0, 2 * X, 2 * Z], C(0xc9c5bb));
  // 石座、黃琉璃腰檐
  const seg = (z, s) => { const xs = [-X].concat(A.slice().sort((p, q) => p[0] - q[0]).flatMap(a => [a[0] - a[1] / 2 - .3, a[0] + a[1] / 2 + .3]).map(v => v * 1), [X]); for (let i = 0; i < xs.length; i += 2) B.box('marble', xs[i], 0, z - .1, xs[i + 1], 1.15, z + .1, C(0xe6e1d6), { f: 'nstew' }); }; seg(Z); seg(-Z); for (const s of [-1, 1]) B.box('marble', s * X - .1, 0, -Z, s * X + .1, 1.15, Z, C(0xe6e1d6), { f: 'ewt' });
  for (const s of [1, -1]) B.box('glaze', -X - .12, h - .5, s * Z - .14, X + .12, h - .14, s * Z + .14, C(GG.TILE.Y), { f: 'nstb' }); for (const s of [1, -1]) B.box('glaze', s * X - .14, h - .5, -Z, s * X + .14, h - .14, Z, C(GG.TILE.Y), { f: 'ewtb' });
  GG.floor(B, -X, -Z, X, Z, h); const xs = [-X].concat(A.slice().sort((p, q) => p[0] - q[0]).flatMap(a => [a[0] - a[1] / 2, a[0] + a[1] / 2]), [X]); for (let i = 0; i < xs.length; i += 2) GG.solid(B, xs[i], -Z, xs[i + 1], Z, 0, h - .06, 1); for (const a of A) GG.solid(B, a[0] - a[1] / 2, -Z, a[0] + a[1] / 2, Z, a[2] + a[1] * .4, h - .06);
  B.pop(); occ(o.x, o.z, o.rot && Math.abs(Math.sin(o.rot)) > .5 ? o.d : o.w, o.rot && Math.abs(Math.sin(o.rot)) > .5 ? o.w : o.d);
};

/* ---------- 地面、水面 ---------- */
GG.SPLAT = { x: -460, z: -1240, w: 920, h: 2040 };
GG.buildSplat = function (D, extra) {
  const S = GG.SPLAT, W = 1024, H = 2048, cv = GG.canvas(W, H), x = cv.getContext('2d'); x.setTransform(W / S.w, 0, 0, H / S.h, -S.x * W / S.w, -S.z * H / S.h); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(S.x, S.z, S.w, S.h);
  const poly = (p, c) => { x.fillStyle = c; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.fill(); }, rect = (a, b, c, d, f) => { x.fillStyle = f; x.fillRect(a, b, c - a, d - b); }, line = (p, w, c) => { x.strokeStyle = c; x.lineWidth = w; x.lineJoin = 'round'; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke(); };
  const G = '#f00', ST = '#0f0', DT = '#00f';
  rect(-460, -1240, 460, -655, DT); rect(-460, 470, -100, 800, DT); rect(100, 470, 460, 800, DT); rect(-460, -655, -395, 800, DT); rect(395, -655, 460, 800, DT);
  for (const g of D.grass) if (!g[1]) poly(g[2], G);
  extra({ poly, rect, line, G, ST, DT });
  const t = GG.mkTex(cv, { linear: true, repeat: false }); t.generateMipmaps = true; GG.splat.value = t; GG.splatCanvas = cv; return t;
};
/* 植樹後補上樹池泥土與 alpha＝樹冠投影（秋葉分布） */
GG.pits = [];
GG.readSplat = () => { const cv = GG.splatCanvas, w = cv.width, h = cv.height; GG.splatPx = { w, h, d: cv.getContext('2d').getImageData(0, 0, w, h).data, a: null }; };
GG.finishSplat = function () {
  const S = GG.SPLAT, { w: W, h: H, d: src } = GG.splatPx, d = new Uint8Array(W * H * 4), A = new Float32Array(W * H), a8 = GG.splatPx.a = new Uint8Array(W * H), RR = { locust: 6.0, ginkgo: 4.4, cypress: 1.6, pine: 2.6, lace: 2.4, willow: 4.6, bloom: 3 };
  const disc = (x, z, r, f) => { const cx = (x - S.x) * W / S.w, cy = (z - S.z) * H / S.h, rx = r * W / S.w, ry = r * H / S.h; for (let j = Math.max(0, Math.floor(cy - ry)); j <= Math.min(H - 1, cy + ry); j++) for (let i = Math.max(0, Math.floor(cx - rx)); i <= Math.min(W - 1, cx + rx); i++) { const t = Math.hypot((i + .5 - cx) / rx, (j + .5 - cy) / ry); if (t < 1) f(j * W + i, t); } };
  for (const [x, z, k] of GG.treePos) { const w = k === 'cypress' || k === 'pine' || k === 'lace' ? .32 : 1; disc(x, z, RR[k] || 3, (p, t) => { A[p] = Math.min(1, A[p] + (1 - t * t) * w); }); }
  for (const [x, z] of GG.pits) disc(x, z, 1.05, (p, t) => { src[p * 4 + 2] = Math.max(src[p * 4 + 2], 255 * Math.min(1, (1.12 - t) * 2.2)); });
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = (j * W + i) * 4, p = ((H - 1 - j) * W + i) * 4; d[p] = src[q]; d[p + 1] = src[q + 1]; d[p + 2] = src[q + 2]; d[p + 3] = a8[q >> 2] = A[q >> 2] * 255; }
  const old = GG.splat.value; GG.splat.value = GG.dataTex(d, W, H, { linear: true, repeat: false, aniso: 4 }); if (old) old.dispose();
};
/* 帶洞地面 */
/* ---------- 御道與甬路：青白石板逐塊鋪砌，中列大石、兩側牙石，板邊倒角相接成縫 ---------- */
const WAYS = GG.WAYS = [ // [x0,z0,x1,z1,中列板寬(0＝單列),板長範圍]
  [-1.72, 325, 1.72, 760, 2.6], [-1.72, 230, 1.72, 299, 2.6], [-1.72, 92, 1.72, 197, 2.6], [-1.72, -204, 1.72, -171, 2.6], [-1.72, -594, 1.72, -576, 2.6], [-1.72, -461, 1.72, -429, 2.6], [-2.5, -684, 2.5, -594, 3.9],
  ...[-15.5, 15.5].flatMap(x => [[x - .8, 325, x + .8, 362], [x - .8, 96, x + .8, 197]]), ...[160, 125].flatMap(z => [[-97, z - .8, -1.74, z + .8], [1.74, z - .8, 97, z + .8]]), [-109, 299.6, 109, 301.4], [-95, -174.8, -1.74, -173], [1.74, -174.8, 95, -173],
  [184.3, 220, 187.3, 262, 2.2], [-221, 220, -218, 262, 2.2], [291.8, -234, 294.8, -150, 2.2], [-222.8, -176, -219.8, -160, 2.2]
];
GG.flagStone = function (B, x0, z0, x1, z1, y, R, o) {
  o = o || {}; const b = o.bevel || .013, dp = o.drop || .008, t = () => y + (R() - .5) * (o.rough === undefined ? .007 : o.rough), h = [t(), t(), t(), t()], v = .80 + R() * .30, w = R(), c = w < .16 ? C(0xd8cdb8) : w < .5 ? C(0xcfd0cb) : C(0xc2c6c6), col = GG.mul(c, v), dk = GG.mul(c, v * .80), ou = R() * 3, ov = R() * 3, sw = R() < .5, f = R() < .5 ? -1 : 1;
  const uv = (x, z) => sw ? [ou + z * f, ov + x] : [ou + x * f, ov - z], P = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], I = [[x0 + b, z1 - b], [x1 - b, z1 - b], [x1 - b, z0 + b], [x0 + b, z0 + b]], k = B.bucket('flag'); k.need(20, 30);
  const V = (p, yy, nx, ny, nz, cc, s) => { const u = uv(p[0], p[1]); return B.vert(k, p[0], yy, p[1], nx, ny, nz, u[0], u[1], cc, s); }, nx = (h[0] + h[3] - h[1] - h[2]) / 2 / (x1 - x0), nz = (h[2] + h[3] - h[0] - h[1]) / 2 / (z1 - z0) * 1;
  const q = I.map((p, i) => V(p, h[i], nx, 1, nz, col, 1)); B.tri(k, q[0], q[1], q[2]); B.tri(k, q[0], q[2], q[3]);
  [[0, 1, 0, 1], [1, 2, 1, 0], [2, 3, 0, -1], [3, 0, -1, 0]].forEach(([i, j, ax, az]) => { const a = V(P[i], y - dp, ax * .16, 1, az * .16, dk, .74), e = V(P[j], y - dp, ax * .16, 1, az * .16, dk, .74), g = V(I[j], h[j], ax * .30, 1, az * .30, col, .97), m = V(I[i], h[i], ax * .30, 1, az * .30, col, .97); B.tri(k, a, e, g); B.tri(k, a, g, m); });
};
GG.buildWay = function (B, holes) {
  const R = GG.rng(1420), wet = (x, z) => holes.some(h => GG.inPoly(h, x, z)), Y = .034;
  const strip = (x0, z0, x1, z1, l0, l1) => { const ew = x1 - x0 > z1 - z0, a = ew ? x0 : z0, e = ew ? x1 : z1; let p = a; while (p < e - .01) { let l = l0 + R() * (l1 - l0); if (e - p - l < l0 * .6) l = e - p; const X0 = ew ? p : x0, X1 = ew ? p + l : x1, Z0 = ew ? z0 : p, Z1 = ew ? z1 : p + l, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2; p += l; if (wet(cx, cz) || wet(X0, Z0) || wet(X1, Z1) || wet(X0, Z1) || wet(X1, Z0)) continue; B.begin(cx, cz); GG.flagStone(B, X0, Z0, X1, Z1, Y, R); } };
  for (const [x0, z0, x1, z1, m] of WAYS) { const ew = x1 - x0 > z1 - z0, W = ew ? z1 - z0 : x1 - x0; if (!m) { strip(x0, z0, x1, z1, .9, 1.7); continue; } const e = (W - m) / 2; if (ew) { strip(x0, z0 + e, x1, z1 - e, 1.1, 1.6); strip(x0, z0, x1, z0 + e, .9, 1.9); strip(x0, z1 - e, x1, z1, .9, 1.9); } else { strip(x0 + e, z0, x1 - e, z1, 1.1, 1.65); strip(x0, z0, x0 + e, z1, .9, 1.9); strip(x1 - e, z0, x1, z1, .9, 1.9); } }
};
GG.groundPlane = function (B, holes, waterY) {
  B.begin(0, 0); B.poly('ground', [[-464, -1290], [464, -1290], [464, 1010], [-464, 1010]], holes, 0, W3, 1); GG.cityGround(B);
  for (const h of holes) { // 駁岸
    const n = h.length; let ar = 0; for (let i = 0; i < n; i++) { const a = h[i], b = h[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; } const P = ar > 0 ? h : h.slice().reverse(); // 使內側朝水
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(l / 60)); for (let j = 0; j < k; j++) { const p = [lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)], q = [lerp(a[0], b[0], (j + 1) / k), lerp(a[1], b[1], (j + 1) / k)]; B.begin((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); B.quad('brick', [p[0], waterY - 1.2, p[1]], [q[0], waterY - 1.2, q[1]], [q[0], 0, q[1]], [p[0], 0, p[1]], [l * j / k, waterY - 1.2, l * (j + 1) / k, 0], C(0xc9c6bd), .8); } }
  }
};

/* ---------- 景山 ---------- */
const PK = [[-212, 0], [-190, 12], [-145, 27], [-112, 25], [-75, 36], [-36, 34], [6, 45.5], [46, 34], [84, 36], [122, 25], [153, 27], [196, 12], [216, 0]];
const zc = x => -847 + Math.pow(Math.abs(x - 6) / 150, 1.6) * 35;
const pads = [[6, -847, 45.5, 13], [84, -828, 36, 9], [-75, -829, 36, 9], [153, -815, 27, 8], [-145, -811, 27, 8]];
GG.hillPads = pads;
GG.hill = function (x, z) {
  if (x < -211 || x > 215 || z > -752 || z < -990) return 0; let i = 0; while (i < PK.length - 2 && x > PK[i + 1][0]) i++; let t = clamp((x - PK[i][0]) / (PK[i + 1][0] - PK[i][0]), 0, 1); t = t * t * (3 - 2 * t); const R = lerp(PK[i][1], PK[i + 1][1], t), d = z - zc(x), w = d > 0 ? 88 : 128, q = clamp(Math.abs(d) / w, 0, 1), P = Math.pow(1 - q * q * (3 - 2 * q), 1.12); let h = R * P + (P > .02 && P < .98 ? (Math.sin(x * .11 + z * .07) + Math.sin(z * .13 - x * .05)) * .5 * Math.min(1, R * P / 6) : 0);
  for (const p of pads) { const r = Math.hypot(x - p[0], z - p[1]); if (r < p[3] * 2) h = lerp(p[2], h, GG.smooth(p[3], p[3] * 2, r)); } return Math.max(0, h * GG.smooth(-752, -770, z));
};
GG.buildHill = function (B) { const x0 = -212, x1 = 216, z0 = -992, z1 = -750, st = 6, nx = 4, nz = 3; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const X0 = lerp(x0, x1, a / nx), X1 = lerp(x0, x1, (a + 1) / nx), Z0 = lerp(z0, z1, b / nz), Z1 = lerp(z0, z1, (b + 1) / nz); B.begin((X0 + X1) / 2, (Z0 + Z1) / 2); B.grid('ground', Math.round((X1 - X0) / st), Math.round((Z1 - Z0) / st), (u, v, p) => { const x = lerp(X0, X1, u), z = lerp(Z1, Z0, v); p[0] = x; p[1] = GG.hill(x, z) + .03; p[2] = z; p[3] = x; p[4] = -z; p[5] = 1; }, W3); } };

})();
