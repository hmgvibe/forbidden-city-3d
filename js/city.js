/* 紫禁城 · city：城外。胡同四合院、三海、太廟、社稷壇、鐘鼓樓、正陽門與內城牆 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, PI = Math.PI, W3 = [255, 255, 255], lerp = GG.lerp, clamp = GG.clamp, m = 'city';
const FREE = [[-484, -676, 484, 486], [-226, -1220.5, 234, -676], [-460, 486, 390, 1008], [-48, 1000, 48, 1990], [-170, -3010, -30, -2690], [-3000, 1884, 3000, 1956], [-1600, 1008, 1600, 1058], [-192, 1000, 192, 1100]];
const wood = [C(0x6b2a20), C(0x5a3326), C(0x36503f), C(0x7a3226)], brick = [C(0x8b8883), C(0x9a968f), C(0x7f7c78)], tile = C(0x73777b), F1 = [-1, -1, -1, -1], FW = [-2, -2, -2, -2];

/* 一間房：w 面闊、d 進深、h 檐高；面向 +z */
function house(b, x, z, w, d, h, rot, o) {
  o = o || {}; b.push().move(x, 0, z).rotY(rot || 0); const X = w / 2, Z = d / 2, rh = d * (o.k || .34), bc = o.wall || brick[o.i % 3 | 0], tc = o.tile || tile, e = .55, L = X + .25, far = o.far;
  b.quad(m, [-X, 0, Z], [X, 0, Z], [X, h, Z], [-X, h, Z], F1, o.front ? wood[o.i % 4 | 0] : bc, [.7, .7, .45, .45]); b.quad(m, [X, 0, -Z], [-X, 0, -Z], [-X, h, -Z], [X, h, -Z], F1, bc, [.7, .7, .45, .45]);
  for (const s of [1, -1]) { const k = b.bucket(m), i0 = k.n; k.need(5, 9); for (const [zz, y] of [[Z, 0], [-Z, 0], [-Z, h], [0, h + rh * .97], [Z, h]]) b.vert(k, s * X, y, zz * s, s, 0, 0, -1, -1, bc, y ? .8 : .7); b.tri(k, i0, i0 + 1, i0 + 2); b.tri(k, i0, i0 + 2, i0 + 3); b.tri(k, i0, i0 + 3, i0 + 4); }
  const P = far ? [[Z + e, h - .12], [0, h + rh]] : [[Z + e, h - .12], [Z * .48, h + rh * .40], [0, h + rh]]; let v = 0; for (let i = 0; i < P.length - 1; i++) { const [z0, y0] = P[i], [z1, y1] = P[i + 1], l = Math.hypot(z0 - z1, y1 - y0); for (const s of [1, -1]) b.quad(m, [-s * L, y0, s * z0], [s * L, y0, s * z0], [s * L, y1, s * z1], [-s * L, y1, s * z1], [0, v, 2 * L / .42, v + l], tc, 1); v += l; }
  if (!far) { b.box(m, -L, h + rh - .1, -.16, L, h + rh + .26, .16, GG.mul(tc, .82), { f: 'tns', full: F1 }); for (const s of [1, -1]) b.quad(m, [-s * L, h - .22, s * (Z + e)], [s * L, h - .22, s * (Z + e)], [s * L, h - .10, s * (Z + e)], [-s * L, h - .10, s * (Z + e)], F1, GG.mul(tc, .7), .8);
    if (o.front) { const n = Math.max(1, Math.round(w / 3.3)); for (let i = 0; i < n; i++) { const a = -X + w * (i + .14) / n, c = -X + w * (i + .86) / n; b.quad(m, [a, n > 2 && i === (n >> 1) ? .1 : 1.0, Z + .03], [c, n > 2 && i === (n >> 1) ? .1 : 1.0, Z + .03], [c, h - .5, Z + .03], [a, h - .5, Z + .03], FW, C(0x5b5347), .6); } } }
  b.pop();
}
/* 樹冠：碎形球；uv 標記 −3，供四季換色 */
function crown(b, x, y, z, r, far, R) {
  const g = new THREE.IcosahedronGeometry(1, far ? 0 : 1), p = g.attributes.position, k = b.bucket(m), n = p.count, id = R(), nb = far ? 2 : 4; for (let c = 0; c < nb; c++) { const A = c * 2.2 + id * 6, o = c ? r * .56 : 0, cx = x + Math.cos(A) * o, cz = z + Math.sin(A) * o, cy = y + (c ? (R() - .62) * r * .55 : r * .22), s = r * (c ? .52 + R() * .20 : .74), a = R() * 9, i0 = k.n; k.need(n, n); for (let i = 0; i < n; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), f = 1 + .20 * Math.sin(X * 4.1 + a) * Math.cos(Z * 3.7 + a * 2) + .12 * Math.sin(Y * 6 + a) * Math.cos(X * 7 + Z * 5), V = [X * s * f, Y * s * .80 * f, Z * s * f], N = [cx - x + V[0], cy - y + V[1] + r * .2, cz - z + V[2]]; b.vert(k, cx + V[0], cy + V[1], cz + V[2], N[0], N[1], N[2], -3, id * .999, W3, clamp(.55 + .5 * (cy + V[1] - y) / r, .22, 1)); } for (let i = 0; i < n; i += 3) b.tri(k, i0 + i, i0 + i + 1, i0 + i + 2); }
  if (!far) { const T = C(0x5a4a3a); b.cyl(m, x, 0, y - r * .3, z, .22, 5, T, { u0: -1, u1: -1, v0: -1, v1: -1 }); }
}
/* 一宅：東西 26、南北 66 公尺，坐北朝南，前後兩三進 */
function lot(seed, far, kind, bare) {
  const b = new GG.Builder(), R = GG.rng(700 + seed * 37), j = (a, k) => a + (R() - .5) * k; let i = seed; const H = (x, z, w, d, h, rot, o) => house(b, x, z, w, d, h, rot, Object.assign({ far, i: i++, front: 1 }, o)), big = kind === 'mansion', T = big ? C([0x3e7a55, 0x5a6266, 0x3e7a55][seed % 3]) : tile;
  if (big) { H(0, 28, 24, 6, 4, 0, { tile: tile }); H(0, 16, 12, 6, 4.4, 0, { tile: T }); for (const s of [-1, 1]) { H(s * 10, 2, 16, 5.5, 3.8, -s * PI / 2, { tile: tile }); H(s * 10, -21, 13, 5.5, 3.6, -s * PI / 2, { tile: tile }); } H(0, -8, 17, 11, 5.6, 0, { tile: T, k: .42, wall: C(0x8c3a2c) }); H(0, -28.5, 23, 7, 4.4, 0, { tile: T }); }
  else {
    const w1 = j(22, 3), a = j(9, 2); H(j(0, 1), 29.8, w1, 4.8, 3.2, PI, { front: 0 }); for (const s of [-1, 1]) H(s * j(9.3, .6), 11 + j(0, 2), a, 4.8, 3.2, -s * PI / 2); H(0, -2.5 + j(0, 1), j(14.5, 2), 7.4, 4.0, 0, { k: .38 }); if (!far) { for (const s of [-1, 1]) H(s * 10.2, -3.6, 5, 4.6, 3.0, 0); H(0, 20.4, 3.4, 2.6, 3.3, 0, { tile: C(0x5f6a66) }); }
    if (seed % 5 !== 3) { for (const s of [-1, 1]) H(s * j(9.3, .6), -16 + j(0, 1.5), j(8, 1.5), 4.6, 3.1, -s * PI / 2); H(0, -28 + j(0, .8), j(21, 3), 6.2, 3.7, 0); } else { H(0, -21, 12, 6.6, 3.8, 0); H(j(0, 6), -30, 18, 4.4, 3.0, 0); }
  }
  const wl = (x0, z0, x1, z1) => { const c = C(0x86837d), f = far ? (x1 - x0 > z1 - z0 ? 'ns' : 'ew') : (x1 - x0 > z1 - z0 ? 'nst' : 'ewt'); b.box(m, x0, 0, z0, x1, 2.7, z1, c, { full: F1, f, sky: .7 }); }; wl(-13, 32.6, 13, 33); wl(-13, -33, 13, -32.6); if (!far) { wl(-13, -33, -12.6, 33); wl(12.6, -33, 13, 33); }
  for (const [x, z, r] of [[j(-3.0, 4), j(9.5, 5), j(4.9, 2)], [j(3, 5), j(-17, 6), j(4.6, 2.2)], [j(-10.5, 3), j(-24, 9), j(3.4, 1.4)], [j(11, 2), j(24, 10), j(3.6, 1.6)]]) if (R() < .82) { const y = r * .74 + 3.4 + R(); if (bare) bare.push([x, z, r]); else crown(b, x, y, z, r, far, R); }
  return b.geometry(m);
}

GG.buildCity = function (B, D) {
  const q = GG.Q, R = GG.rng(77), S = GG.SC, ext = q.city || 1; GG.temples(D);
  // 景山內的附屬殿房
  for (const c of D.city) { if (!c[6]) continue; const [x, z, w0, d0, rot] = c; if (z > -1216 && z < -655 && x > -216 && x < 218) continue; /* 景山內的房舍另行細建 */ const lng = w0 >= d0, w = lng ? w0 : d0, d = lng ? d0 : w0, h = d < 10 ? 3.4 : 4.6, X = w / 2, Z = d / 2, col = C(0x8e2a1e), rh = d * .27, e = .5, tc = C(GG.TILE.Y); B.begin(Math.floor(x / 380) * 380, Math.floor(z / 380) * 380); B.push().move(x, 0, z).rotY(-(rot + (lng ? 0 : 90)) * PI / 180); B.box('plaster', -X, 0, -Z, X, h, Z, col, { f: 'nsew' }); for (const s of [1, -1]) { B.quad('tile', [-s * (X + .2), h - .1, s * (Z + e)], [s * (X + .2), h - .1, s * (Z + e)], [s * (X + .2), h + rh, 0], [-s * (X + .2), h + rh, 0], [0, 0, w / .4, d / .8], tc); B.quad('plaster', [s * X, h, s * Z], [s * X, h, -s * Z], [s * X, h + rh, 0], [s * X, h + rh, 0], [0, 0, d, rh], col); } B.pop(); }
  // 四合院
  const N = 6, dist = 430 * q.lod, gate = p => p.y > 8.6 || Math.abs(p.x) > 398 || p.z > 474 || p.z < -640; for (let i = 0; i < N; i++) { const k = i === N - 1 ? 'mansion' : ''; const s = S['lot' + i] = new GG.Scatter('lot' + i, lot(i, 0, k), lot(i, 1, k), GG.M.city, { dist, cell: 420, colored: true, castFar: false }); s.gate = gate; if (q.trees >= 1) { const t = []; S['yard' + i] = new GG.Scatter('yard' + i, lot(i, 0, k, t), lot(i, 1, k, []), GG.M.city, { dist, cell: 420, colored: true, castFar: false }); S['yard' + i].gate = gate; S['yard' + i].tr = t; } }
  const NR = q.trees < 1 ? null : q.taa ? [-1400, -2250, 1050, 1560] : [-1150, -1900, 760, 1300], real = (x, z) => NR && x > NR[0] && x < NR[2] && z > NR[1] && z < NR[3], yt = GG.yardTrees = [], v3 = new THREE.Vector3();
  const X = 2450 * ext, zN = -3050 * ext, zS = 2650 * ext, hit = (x0, z0, x1, z1) => FREE.some(f => x1 > f[0] && x0 < f[2] && z1 > f[1] && z0 < f[3]) || [x0, (x0 + x1) / 2, x1].some(x => [z0, (z0 + z1) / 2, z1].some(z => GG.inPark(x, z) || [[0, 0], [22, 0], [-22, 0], [0, 22], [0, -22]].some(([a, c]) => GG.inLakeO(x + a, z + c)))), M4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), Yv = new THREE.Vector3(0, 1, 0);
  let row = 0; for (let z = -640 + 73 * Math.ceil((zN + 640) / 73); z < zS; z += 73 + (row % 6 === 0 ? 9 : 0), row++) { let k = 0; for (let x = -X; x < X;) { const w = 26 * lerp(.86, 1.18, R()); if (++k % 9 === 0) { x += 13 + (k % 27 === 0 ? 10 : 0); continue; } const cx = x + w / 2; x += w + .3; const zz = z + (R() - .5) * 2.4; if (hit(cx - w / 2, zz - 33, cx + w / 2, zz + 33)) continue; const v = R() < .035 ? N - 1 : R() * (N - 1) | 0, g = .86 + R() * .28; M4.compose(new THREE.Vector3(cx, -.02, zz), qt.setFromAxisAngle(Yv, (R() - .5) * .02), new THREE.Vector3(w / 26, .92 + R() * .2, 1)); if (cx > -1350 && cx < 640 && zz > -1800 && zz < 1140) (GG.cityLots = GG.cityLots || []).push([cx, zz, w]); const yd = real(cx, zz); S[(yd ? 'yard' : 'lot') + v].add(M4.clone(), new THREE.Color(g, g * (.98 + R() * .03), g * (.95 + R() * .06)), ''); if (yd) for (const t of S['yard' + v].tr) { v3.set(t[0], 0, t[1]).applyMatrix4(M4); yt.push([v3.x, v3.z, t[2]]); } } }
  // 街樹
  { const mk = far => { const b = new GG.Builder(), r = GG.rng(5); crown(b, 0, 6.6, 0, 4.3, far, r); return b.geometry(m); }; const s = S.lotT = new GG.Scatter('lotT', mk(0), mk(1), GG.M.city, { dist: dist * .8, cell: 420, colored: true, castFar: false }); s.gate = gate; const G = 9500 * ext * ext; for (let i = 0; i < G; i++) { const x = (R() * 2 - 1) * X, z = lerp(zN, zS, R()); if (FREE.some((f, k) => k !== 6 && x > f[0] - 3 && x < f[2] + 3 && z > f[1] - 3 && z < f[3] + 3) || [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]].some(([a, c]) => GG.inLakeO(x + a, z + c)) || GG.inPark(x, z) && (R() < .35 || GG.shoreD(x, z) < 24)) continue; const k = .62 + R() * .72, g = .82 + R() * .36; if (real(x, z)) { yt.push([x, z, k * 4.6, 1]); continue; } M4.compose(new THREE.Vector3(x, 0, z), qt.setFromAxisAngle(Yv, R() * 6.28), new THREE.Vector3(k, k * (.85 + R() * .3), k)); s.add(M4.clone(), new THREE.Color(g, g, g * .96), ''); } }
  landmarks(B);
};

function landmarks(B) {
  const H = s => GG.hall(B, s), big = { major: 1, d3: 0 };
  GG.build.sanhai(B);
  // 鼓樓、鐘樓
  const tower = (x, z, w, d, hb, stone) => { B.begin(x, z); B.push().move(x, 0, z); B.box(stone ? 'marble' : 'brick', -w / 2, 0, -d / 2, w / 2, hb, d / 2, C(stone ? 0xb9b6ae : 0xffffff), { f: 'nsewt' }); B.box('paint', -w / 2 + 1, hb, -d / 2 + 1, w / 2 - 1, hb + .5, d / 2 - 1, C(0xb8b4aa), { f: 'nsewt' }); for (const s of [1, -1]) for (const k of [-1, 0, 1]) { const X = k * w * .27; B.quad('paint', [X - s * 2.4, 0, s * (d / 2 + .06)], [X + s * 2.4, 0, s * (d / 2 + .06)], [X + s * 2.4, 6.2, s * (d / 2 + .06)], [X - s * 2.4, 6.2, s * (d / 2 + .06)], [0, 0, 1, 1], C(0x15110e), .4); } B.pop(); };
  tower(-100, -2750, 56, 34, 9, 0); H(Object.assign({}, big, { x: -100, z: -2750, y: 9, W: 46, D: 24, n: 7, m: 5, h: 7.6, base: .8, stairs: [], roof: 'xieshan', rise: 8.4, ov: 3, dg: .8, dbl: { d: 2, h: 13.4, dg: .8, sH: 2.6, win: 1 }, front: 'bwd', back: 'bwd', side: 'b', beasts: 7, sp: .4, chiS: 2.4, tile: 'K', trim: 'G' }));
  tower(-100, -2930, 31, 31, 15, 1); H(Object.assign({}, big, { x: -100, z: -2930, y: 15, W: 19, D: 19, n: 3, m: 3, h: 9, base: .8, stairs: [], roof: 'xieshan', rise: 7.4, ov: 2.8, dg: .7, dbl: { d: 1.4, h: 13, dg: .7, sH: 2.2 }, front: 'bdb', back: 'bdb', side: 'b', beasts: 5, sp: .4, chiS: 2.1, tile: 'K', trim: 'G' }));
  // 內城南牆、正陽門與箭樓
  const wall = (x0, x1, z) => { for (let a = x0; a < x1; a += 300) { const b = Math.min(x1, a + 300); B.begin((a + b) / 2, z); B.box('brick', a, 0, z - 9, b, 11.4, z + 9, C(0xffffff), { f: 'nst' }); for (const s of [-1, 1]) B.box('brick', a, 11.4, z + s * 8.6 - .4, b, 12.9, z + s * 8.6 + .4, C(0xf0f0f0), { f: 'nst' }); for (let c = a + 60; c < b; c += 120) B.box('brick', c - 9, 0, z + 9, c + 9, 11.6, z + 21, C(0xf4f4f4), { f: 'sewt' }); } }; wall(-2990, -46, 1920); wall(46, 2990, 1920);
  GG.gateBlock(B, { x: 0, z: 1920, w: 95, d: 32, h: 14, arches: [[0, 6, 4.6]] }); H(Object.assign({}, big, { x: 0, z: 1920, y: 14, W: 41, D: 21, n: 7, m: 3, h: 7.4, base: .8, around: 3, stairs: [], roof: 'xieshan', rise: 9, ov: 3, dg: .9, dbl: { d: 2.6, h: 14.5, dg: .95, sH: 2.8, win: 1 }, front: 'bwd', back: 'bwd', side: 'b', beasts: 7, sp: .42, chiS: 2.5, tile: 'K', trim: 'G' }));
  B.begin(0, 2030); B.push().move(0, 0, 2030); B.box('brick', -31, 0, -16, 31, 12, 16, C(0xffffff), { f: 'nsewt' }); B.box('brick', -27, 12, -11, 27, 27, 11, C(0xe8e6e2), { f: 'nsew' }); for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) { const X = -24 + i * 4; B.quad('paint', [X - .6, 14 + r * 3.2, 11.05], [X + .6, 14 + r * 3.2, 11.05], [X + .6, 15.6 + r * 3.2, 11.05], [X - .6, 15.6 + r * 3.2, 11.05], [0, 0, 1, 1], C(0x231512), .5); } GG.roof(B, { type: 'xieshan', ov: 3, A: 30, Z: 14, H: 8, y: 27, tile: 'K', trim: 'G', major: true, beasts: 7, sp: .42, chiS: 2.4, soffit: 2.6 }); B.pop();
  GG.build.south(B); // 午門以南：見 south.js
}
/* 壇廟柏林與湖岸垂柳 */
GG.temples = () => {};
GG.plantCity = function (put, R) {
  for (const [x, z, r, st] of GG.yardTrees || []) { const u = R(), k = u < .72 ? 'yard' : u < .80 ? 'ginkgo' : u < .92 && r < 4.6 ? 'bloom' : 'yard'; const sz = clamp(r / (k === 'yard' ? 5.6 : k === 'ginkgo' ? 4.4 : 3.2), .5, 1.25); if (st) put(k, x, z, 3.4, sz, 1.2); else GG.plantTree(k, x, 0, z, R, sz, 1); }
  GG.plantLakes(put, R, GG.Q);
};
})();
