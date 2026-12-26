/* 紫禁城 · lou：廊樓。前廊通上下兩層，層間琉璃掛檐板，樓上淨瓶欄杆與倒掛楣子（照吉雲樓、梵華樓、萃賞樓、閱是樓、養性齋照片） */
(function () {
'use strict';
const GG = window.GG, E = GG.build = GG.build || {}, C = GG.C, PI = Math.PI, lerp = GG.lerp, W3 = [255, 255, 255], uvOf = n => GG.AT[n].uv;
const near = (B, f) => { const l = B.lod; B.lod = 1; B.lastKey = ''; f(); B.lod = l; B.lastKey = ''; };
const ROT = { s: 0, n: PI, e: PI / 2, w: -PI / 2 };

/* 掛檐板：沿局部 x 軸 a..b，正面在 z；top 為板頂 */
E.guayan = function (B, a, b, z, top, h, o) {
  o = o || {}; const L = b - a, n = Math.max(1, Math.round(L / (h * 1.9))), g = uvOf('GUAYAN'); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); B.quad('atlas', [p, top - h, z], [q, top - h, z], [q, top, z], [p, top, z], g, W3, [.72, .72, .85, .85]); }
  B.box('marble', a - (o.e0 || 0), top, z - (o.d || .5), b + (o.e1 || 0), top + .075, z + .05, C(0xcfcabc), { f: 'nsewtb', sky: .9 });
  B.quad('paint', [a, top - h, z - (o.d || .5)], [b, top - h, z - (o.d || .5)], [b, top - h, z], [a, top - h, z], [0, 0, L, 1], C(0x3a2018), .32);
};
/* 淨瓶荷葉欄杆：沿局部 x 軸 a..b，立於 y */
E.pingrail = function (B, a, b, y, z) {
  const L = b - a; if (L < .35) return; const n = Math.max(1, Math.round(L / .66)), w = L / n, R = C(0xa23223), g = uvOf('PING'), bx = (x0, y0, x1, y1, t, f) => B.box('paint', x0, y + y0, z - t, x1, y + y1, z + t, R, { f: f || 'sntb', sky: .85 });
  bx(a, .045, b, .115, .035); bx(a, .41, b, .47, .035); bx(a, .80, b, .875, .045);
  for (let i = 0; i < n; i++) { const p = a + i * w, k = i & 3, v0 = lerp(g[1], g[3], k / 4), v1 = lerp(g[1], g[3], (k + 1) / 4); for (const s of [1, -1]) s > 0 ? B.quad('atlas', [p, y + .115, z + .012], [p + w, y + .115, z + .012], [p + w, y + .41, z + .012], [p, y + .41, z + .012], [g[0], v0, g[2], v1], W3, .8) : B.quad('atlas', [p + w, y + .115, z - .012], [p, y + .115, z - .012], [p, y + .41, z - .012], [p + w, y + .41, z - .012], [g[0], v0, g[2], v1], W3, .6); }
  near(B, () => { for (let i = 0; i <= n; i++) { const x = a + i * w; if (i && i < n) bx(x - .025, .115, x + .025, .41, .03, 'nsew'); } for (let i = 0; i < n; i++) { const x = a + (i + .5) * w; B.lathe('paint', x, y + .47, z, [[.022, 0], [.040, .035], [.044, .075], [.024, .13], [.022, .155], [.050, .185], [.074, .235], [.070, .30], [.052, .33]], 8, C(0xe6dcc6), { sky: .85 }); } });
};
/* 倒掛楣子：步步錦小欞，頂在 y */
E.meizi = function (B, a, b, y, z, h) {
  const L = b - a; if (L < .6) return; h = h || .34; const G = C(0x35694c), R = C(0x9a3020), bx = (x0, y0, x1, y1, c, t) => B.box('paint', x0, y0, z - t, x1, y1, z + t, c, { f: 'sntbew', sky: .6 });
  bx(a, y - .035, b, y, R, .02); bx(a, y - h, b, y - h + .03, R, .02); for (const s of [0, 1]) { const x = s ? b - .03 : a; bx(x, y - h - .10, x + .03, y, R, .02); }
  near(B, () => { const n = Math.max(2, Math.round(L / .62)), w = L / n; bx(a, y - h * .52, b, y - h * .52 + .018, G, .012); for (let i = 0; i < n; i++) { const x = a + (i + .5) * w; for (const q of [-.5, -.18, .18]) if (i || q > -.5) bx(x + q * w - .009, y - h + .03, x + q * w + .009, y - .035, G, .012); bx(x - w * .18, y - h * .28, x + w * .18, y - h * .28 + .016, G, .012); bx(x - w * .18, y - h * .78, x + w * .18, y - h * .78 + .016, G, .012); } });
};

/* 廊樓：s 同 GG.hall；h1、h2 兩層柱高，p 前廊深；ends 山牆封廊，gua 掛楣子，ring 三面出廊 */
E.langlou = function (B, s) {
  const D = s.D, W = s.W, p = s.p || GG.clamp(D * .2, 1.0, 1.5), base = s.base, h1 = s.h1 || 3.15, h2 = s.h2 || 2.75, bh = .30, t = .60, F2 = base + h1 + .30, r = s.r || .15, xs = s.xs || GG.bays(W, s.n, 1), rot = ROT[s.face || 's'], win = s.win || 'w', op = s.ring ? [0, 2, 3] : [0];
  const com = Object.assign({}, s, { r, bh, lanterns: false, dbl: null, lou: 0, xs: s.xs }), ringO = s.ring ? { around: p, porch: 0 } : { porch: p };
  GG.hall(B, Object.assign({}, com, ringO, { h: h1, dg: 0, roof: 'none', ov: .3, plaque: null, back: s.back || 'b', side: s.side || 'b', two: 0 }));
  GG.hall(B, Object.assign({}, com, ringO, { y: (s.y || 0) + F2, base: 0, nb: 1, platform: false, stairs: [], h: h2, front: s.up || s.front, back: s.upBack || (s.back || 'b').replace(/b/g, 'r'), side: s.upSide || (s.side || 'b').replace(/b/g, 'r'), columns: true }));
  B.begin(s.x, s.z); B.push().move(s.x, s.y || 0, s.z).rotY(rot);
  const e = .24, ring = s.ring, zP = D / 2 - p;
  // 樓板、掛檐板
  B.box('paint', -W / 2, F2 - .10, ring ? -D / 2 : zP - .2, W / 2, F2 - .005, D / 2 + e, C(0x6a4634), { f: 'tb', sky: .55 }); E.guayan(B, -W / 2 - e, W / 2 + e, D / 2 + e, F2 - .075, t, { d: e + .22, e0: .05, e1: .05 });
  for (const q of [1, -1]) { B.push().rotY(q * PI / 2); const lo = ring ? -D / 2 : zP - .1, a = q > 0 ? -D / 2 : lo, b = q > 0 ? -lo : D / 2; if (!s.ends) E.guayan(B, q > 0 ? -D / 2 - e : a, q > 0 ? b : D / 2 + e, W / 2 + e, F2 - .075, t, { d: e + .22 }); B.pop(); }
  B.box('paint', -W / 2 + .05, F2 - .075 - t, ring ? -D / 2 + p : -D / 2 + .05, W / 2 - .05, F2, ring ? D / 2 - p : zP - .05, C(0x7a2118), { f: 'nsew', sky: .5 });
  if (!s.ends && !ring) for (const q of [1, -1]) B.box('plaster', q * W / 2 - .132, base + h1 - .05, -D / 2 - .06, q * W / 2 + .132, F2 + .05, zP + .05, C(GG.COL.wall), { f: 'nsew', sky: .75 }); if (!ring) B.box('plaster', -W / 2, base + h1 - .05, -D / 2 - .132, W / 2, F2 + .05, -D / 2 + .1, C(GG.COL.wall), { f: 'nsew', sky: .7 });
  // 欄杆、楣子
  const bay = (P, z, f) => { for (let i = 0; i < P.length - 1; i++) f(P[i] + r * .9, P[i + 1] - r * .9, z, i); }, zr = ring ? GG.bays(D, s.m || 2, .3) : [zP, D / 2];
  bay(xs, D / 2, (a, b, z) => { E.pingrail(B, a, b, F2, z); if (s.gua) { E.meizi(B, a, b, F2 + h2 - bh, z); E.meizi(B, a, b, base + h1 - bh, z); } });
  if (ring) { B.push().rotY(PI); E.guayan(B, -W / 2 - e, W / 2 + e, D / 2 + e, F2 - .075, t, { d: e + .22 }); bay(xs.map(v => -v).reverse(), D / 2, (a, b, z) => E.pingrail(B, a, b, F2, z)); B.pop(); }
  if (!s.ends) for (const q of [1, -1]) { B.push().rotY(q * PI / 2); bay(q > 0 ? zr.map(v => -v).reverse() : zr, W / 2, (a, b, z) => { E.pingrail(B, a, b, F2, z); if (s.gua) { E.meizi(B, a, b, F2 + h2 - bh, z); E.meizi(B, a, b, base + h1 - bh, z); } }); B.pop(); }
  if (s.ends) for (const q of [1, -1]) { const x = q * W / 2, H = F2 + h2, br = s.ends === 'g'; B.box('brick', x - .24, base, -D / 2 - .095, x + .24, br ? H : base + 1.0, D / 2 + .34, C(0xffffff), { f: 'nsewt', sky: .85 }); if (!br) B.box('plaster', x - .20, base + 1.0, -D / 2 - .05, x + .20, H, D / 2 + .30, C(GG.COL.wall), { f: 'nsew', sky: .8 }); GG.solid(B, x - .24, zP, x + .24, D / 2 + .34, 0, H); }
  B.pop();
};

/* 養性齋：凹字形轉角樓，向東開口。內側與兩翼東頭上下通廊，外側封牆；屋頂為連脊轉角廡殿。
   檐口位置依衛星影像：正樓 x −69.45…−62.15，北翼 z −458.0…−450.9，南翼 z −439.8…−432.7，兩翼東到 x −56.2 */
E.yangxing = function (B) {
  const xm = -65.8, zN = -454.45, zS = -436.25, d = 2.5, Z = 3.55, p = 1.2, x1 = -57.25, xw = xm - d, xe = xm + d, base = .6, h1 = 3.3, h2 = 2.7, F2 = base + h1 + .3, top = F2 + h2, r = .15, bh = .30, e = .24, t = .60, zc = (zN + zS) / 2, nm = '養性齋';
  const O = { x: xm, z: zc, tone: [Math.round(xm), Math.round(zc)] }, at = (x, z, dx, dz, f) => { B.begin(x, z); B.push().move(x, 0, z).rotY(Math.atan2(dx, dz)); f(); B.pop(); };
  GG.terrace(B, [[xw - .7, zN - d - .7, x1 + .8, zN + d + .8], [xw - .7, zN, xe + .8, zS], [xw - .7, zS - d - .8, x1 + .8, zS + d + .7]], 0, base, { rail: false, chi: false }); E.st(B, xe + .8, zc, 3.6, PI / 2, base, { rail: 0 });
  /* 柱：外圈廊柱、內圈門窗柱，兩層同位 */
  const zi = GG.bays(zS - zN - 2 * d, 3, 1).map(v => v + zc), xi = [xe, (xe + x1 - p) / 2, x1 - p, x1], cols = new Map(), put = (x, z, sky) => cols.set(x.toFixed(2) + ',' + z.toFixed(2), [x, z, sky]);
  for (const z of zi) { put(xe, z, .85); if (z > zi[0] && z < zi[3]) put(xe - p, z, .55); }
  for (const [c, q] of [[zN, 1], [zS, -1]]) { const f = c + q * d, g = f - q * p, o = c - q * d; for (const x of xi) put(x, f, .85); put(x1, g, .85); put(x1, o, .85); for (const x of [xe - p, xi[1], x1 - p]) put(x, g, .55); put(x1 - p, o, .7); for (let i = 0; i < 4; i++) put(lerp(xw, x1 - p, i / 3), o, .7); }
  B.begin(xm, zc); for (const [x, z, sky] of cols.values()) { GG.column(B, x, z, base, base + h1, r, { bh, sky, lite: 1 }); GG.column(B, x, z, F2, top, r, { bh, sky, lite: 1, nb: 1 }); if (x > xe - .1) GG.solid(B, x - r, z - r, x + r, z + r, 0, 3); }
  /* 樓板、廊頂 */
  const R = [[xw, zN - d, x1, zN + d], [xw, zN + d, xe, zS - d], [xw, zS - d, x1, zS + d]]; for (const q of R) { B.box('paint', q[0], F2 - .10, q[1], q[2], F2 - .005, q[3], C(0x6a4634), { f: 'tb', sky: .5 }); B.quad('coffer', [q[0], top - .02, q[1]], [q[2], top - .02, q[1]], [q[2], top - .02, q[3]], [q[0], top - .02, q[3]], [0, 0, Math.round((q[2] - q[0]) / .9), Math.round((q[3] - q[1]) / .9)], W3, .24); }
  /* 一面：m 外法線，P 各柱在局部 x 的位置，g 通廊（門窗退後 p），c0、c1 兩端為陽角 1／陰角 −1 */
  const rf = { Z, A: 8, H: 2.6, ov: Z - d, th: .32 }, yE = top + .28 - (Z - d) / Z * rf.H * .64 * .92; rf.y = yE;
  const face = (x, z, dx, dz, P, o) => at(x, z, dx, dz, () => { const a = P[0], b = P[P.length - 1], L = b - a, m = (a + b) / 2, ps = P.map(v => v - m), gp = GG.eaveGap(rf, top, Z - d);
    B.push().move(m, 0, -d); GG.entablature(B, L, 2 * d, base + h1, { bh, dg: 0, beam: 'SU', xs: ps, zs: [-d, d], r, two: o.g, faces: [0], gap: () => .02 }); GG.entablature(B, L, 2 * d, top, { bh, dg: 0, beam: 'SU', xs: ps, zs: [-d, d], r, two: o.g, faces: [0], gap: gp }); B.pop();
    E.guayan(B, a - (o.c0 || 0) * e, b + (o.c1 || 0) * e, e, F2 - .075, t, { d: e + .22 }); B.quad('paint', [a, F2 - .075 - t, .04], [b, F2 - .075 - t, .04], [b, F2, .04], [a, F2, .04], [0, 0, 1, 1], C(0x7a2118), .5);
    if (o.g) for (let i = 0; i < P.length - 1; i++) E.pingrail(B, P[i] + r * .9, P[i + 1] - r * .9, F2, 0); });
  const wall = (x, z, dx, dz, P, lo, up) => at(x, z, dx, dz, () => { for (let i = 0; i < P.length - 1; i++) { const a = P[i] + (lo[i] === 'b' ? 0 : r * .8), b = P[i + 1] - (lo[i] === 'b' ? 0 : r * .8), ua = P[i] + (up[i] === 'r' ? 0 : r * .8), ub = P[i + 1] - (up[i] === 'r' ? 0 : r * .8); GG.infill(B, lo[i], a, b, 0, base, base + h1 - bh, { lat: 1 }); GG.infill(B, up[i], ua, ub, 0, F2, top - bh, { lat: 1 }); for (const y of [base + h1, top]) B.quad('atlas', [P[i], y - bh, .13], [P[i + 1], y - bh, .13], [P[i + 1], y + .32, .13], [P[i], y + .32, .13], uvOf('SU_' + (i & 1 ? 'B' : 'A')), W3, .4); } });
  // 正樓東面、兩翼內側與東頭
  const zl = zi.map(v => zc - v).reverse(); face(xe, zc, 1, 0, zl, { g: 1, c0: -1, c1: -1 }); wall(xe - p, zc, 1, 0, [zl[0] - p, zl[1], zl[2], zl[3] + p], 'wdw', 'www');
  for (const [c, q] of [[zN, 1], [zS, -1]]) { const X = xi.map(v => v * q).sort((a, b) => a - b), Xw = [xe - p, xi[1], x1 - p].map(v => v * q).sort((a, b) => a - b); face(0, c + q * d, 0, q, X, { g: 1, c0: q > 0 ? -1 : 1, c1: q > 0 ? 1 : -1 }); wall(0, c + q * (d - p), 0, q, Xw, 'ww', 'ww');
    const zz = [c - q * d, c + q * (d - p), c + q * d].map(v => c - v).sort((a, b) => a - b); face(x1, c, 1, 0, zz, { g: 1, c0: 1, c1: 1 }); wall(x1 - p, c, 1, 0, q > 0 ? [-(d - p), d] : [-d, d - p], 'w', 'w');
    const o = [0, 1, 2, 3].map(i => lerp(xw, x1 - p, i / 3) * -q).concat([x1 * -q]).sort((a, b) => a - b); face(0, c - q * d, 0, -q, o, { c0: 1, c1: 1 }); const oi = [0, 1, 2, 3].map(i => lerp(xw, x1 - p, i / 3) * -q).sort((a, b) => a - b); wall(0, c - q * d, 0, -q, oi, 'bbb', 'www');
    const g0 = Math.min((x1 - p) * -q, x1 * -q), g1 = Math.max((x1 - p) * -q, x1 * -q); at(0, c - q * d, 0, -q, () => { E.pingrail(B, g0 + r * .9, g1 - r * .9, F2, 0); GG.infill(B, 'b', g0, g1, 0, base, base + h1 - bh, { two: 1 }); }); }
  wall(xw, zc, -1, 0, [-(zS + d - zc), 0, zS + d - zc], 'bb', 'rr'); at(xw, zc, -1, 0, () => { const L = zS + d - zc; B.box('plaster', -L, base + h1 - bh, -.1, L, F2 + .05, .05, C(GG.COL.wall), { f: 'nsew', sky: .7 }); B.box('plaster', -L, top - bh, -.1, L, top + .34, .05, C(GG.COL.wall), { f: 'nsew', sky: .6 }); });
  for (const [a, b, c, f] of [[xw, zN - d, x1 - p, zN + d - p], [xw, zN, xe - p, zS], [xw, zS - d + p, x1 - p, zS + d]]) GG.solid(B, a, b, c, f, 0, top); for (const [a, b] of [[zN - d, 1], [zS + d, 1]]) GG.solid(B, x1 - p, a - .2, x1, a + .2, 0, 4);
  B.begin(xm, zc); GG.roof(B, { type: 'path', P: [[x1 + Z - d - Z, zN], [xm, zN], [xm, zS], [x1 + Z - d - Z, zS]], Z, A: 8, H: rf.H, y: yE, ov: Z - d, tile: 'Y', beasts: 5, sp: .2, bs: .24, chi: .8, soffit: (Z - d) * .96, tone: O.tone });
  at(xe, zc, 1, 0, () => GG.plaque(B, nm, 0, base + h1 - bh - .28, .34, .9, .30));
  const N = GG.named || (GG.named = {}); N[nm] = { x: xm, z: zc, y: base, W: zS - zN - 2 * d, D: 2 * d, porch: p, face: 'e' }; for (const [x, z, w, dd, v] of [[(xw + x1) / 2, zN, x1 - xw + 2 * (Z - d), 2 * Z, 0], [(xw + x1) / 2, zS, x1 - xw + 2 * (Z - d), 2 * Z, 0], [xm, zc, 2 * Z, zS - zN, 1]]) (GG.PLAN || (GG.PLAN = [])).push([x, z, w, dd, v, 'Y', '', 'path']);
};

/* 帶腰檐的樓閣：下層覆瓦披檐，其上掛檐板與迴廊欄杆（延暉閣、景祺閣） */
E.yaolou = function (B, s) {
  const { x, z } = s, face = s.face || 's', F2 = s.F2, U = s.U, D = s.D; const com = { x, z, face, beam: s.beam || 'SU', tile: s.tile || 'Y', trim: s.trim, beasts: s.beasts || 0, sp: .28, lite: 1, major: 0, lanterns: false };
  GG.hall(B, Object.assign({}, com, { W: s.W, D, n: s.n, m: s.m, base: s.base, be: s.be || 1.0, h: s.h1, dg: s.dg, ov: s.ov, r: .18, porch: s.porch || 0, roof: 'skirt', rise: s.sH, ro: { d: s.sd, H: s.sH }, front: s.front, back: s.back || 'b', side: s.side || 'b', stairs: s.stairs }));
  GG.hall(B, Object.assign({}, com, { y: F2, base: 0, nb: 1, platform: false, stairs: [], W: U.W, D: U.D, n: U.n, m: U.m, around: U.p, h: U.h, dg: U.dg === undefined ? .28 : U.dg, ov: U.ov || 1.3, r: .14, bh: .34, roof: s.roof, rise: U.rise, chiS: s.chiS, front: U.front, back: U.back || U.front, side: U.side || U.front, plaque: s.plaque, ps: s.ps, columns: true }));
  B.begin(x, z); B.push().move(x, 0, z).rotY(ROT[face]); const e = .22, t = .62, faces = [[0, U.W, U.D], [PI, U.W, U.D], [PI / 2, U.D, U.W], [-PI / 2, U.D, U.W]], y0 = s.base + s.h1 + s.dg;
  B.box('paint', -U.W / 2, F2 - .10, -U.D / 2, U.W / 2, F2 - .005, U.D / 2, C(0x6a4634), { f: 'tb', sky: .6 });
  for (const [a, w, d] of faces) { B.push().rotY(a); E.guayan(B, -w / 2 - e, w / 2 + e, d / 2 + e, F2 - .075, t, { d: e + .22, e0: .05, e1: .05 }); const P = GG.bays(w, a % PI ? U.m : U.n, a % PI ? .3 : 1); for (let i = 0; i < P.length - 1; i++) { E.pingrail(B, P[i] + .13, P[i + 1] - .13, F2, d / 2); if (s.gua) E.meizi(B, P[i] + .13, P[i + 1] - .13, F2 + U.h - .34, d / 2, .30); }
    // 腰檐上口至掛檐板之間的彩畫枋
    const q = d / 2 - .06, n = P.length - 1, yb = y0 + .2; for (let i = 0; i < n; i++) B.quad('atlas', [P[i], yb, q], [P[i + 1], yb, q], [P[i + 1], F2 - .075 - t * .9, q], [P[i], F2 - .075 - t * .9, q], uvOf('XUAN_' + (i & 1 ? 'B' : 'A')), W3, [.6, .6, .4, .4]); B.pop(); }
  B.pop();
};

/* 方亭四面出抱廈的下層：柱、額枋斗栱、門窗，與一圈折角同高的屋簷。p 抱廈半寬、c 方亭半寬、a 抱廈前沿（可給 [南,東,北,西]） */
E.foldLow = function (B, q) {
  const { p, c, h, bh, dg, r, ov, d, H } = q, aa = Array.isArray(q.a) ? q.a : [q.a, q.a, q.a, q.a], ra = q.ra || r, P = []; // 柱網折線：自南抱廈左前角起
  [[1, 0], [0, -1], [-1, 0], [0, 1]].forEach(([ux, uz], k) => { const m = [-uz, ux], a = aa[k]; for (const [s, t] of [[-p, a], [p, a], [p, c], [c, c], [c, p]]) P.push([ux * s + m[0] * t, uz * s + m[1] * t]); });
  const lim = Math.min(Math.min(...aa) - c, c - p), R = { type: 'fold', P, A: p + ov, Z: Math.max(...aa) + ov, ov, d, H, y: q.y, Lc: lim * .9, vL: .8, tile: 'Y', lift: .22 * Math.min(1.8, lim), out: .1 * Math.min(1.8, lim), hw: q.hw, hh: q.hh, th: .34, beasts: 3, sp: .11 * Math.min(1.8, lim), bs: .14 * Math.min(1.8, lim), soffit: ov - .08, nu: 10, nv: 8, cornerChi: q.hh * 2.1, collar: q.collar, pitch: q.pitch }, gap = GG.eaveGap(R, h + dg, ov), o = { major: q.major, two: q.two };
  E.foldBand(B, Object.assign({}, q, { a: aa, gap }));
  for (let k = 0; k < 4; k++) { const a = aa[k]; B.push().rotY(k * PI / 2);
    for (const s of [-p, p]) { GG.column(B, s, a, 0, h, ra, { bh }); GG.solid(B, s - .2, a - .2, s + .2, a + .2, 0, 3); } GG.column(B, c, c, 0, h, r, { bh });
    if (!q.open) { const fc = q.front ? q.front[k] : 'd', W = (x0, x1, z, n) => q.win ? q.win(B, x0, x1, z, h - bh, n) : GG.infill(B, 'w', x0, x1, z, 0, h - bh, o); fc ? GG.infill(B, fc, -p + ra * .9, p - ra * .9, a, 0, h - bh, o) : W(-p + ra * .9, p - ra * .9, a, 4);
      for (const s of [-1, 1]) { B.push().rotY(s * PI / 2); W(s > 0 ? -a + ra * .9 : c + .02, s > 0 ? -c - .02 : a - ra * .9, p, Math.max(1, Math.round((a - c) / 1.35))); B.pop(); W(s > 0 ? p + .02 : -c + r * .9, s > 0 ? c - r * .9 : -p - .02, c, 1); } }
    GG.solid(B, -p - .15, 0, p + .15, a + .1, 0, h - .1); GG.solid(B, -c, -c, c, c, 0, h - .1); B.pop(); }
  GG.roof(B, R);
};
/* 沿折角平面的一圈額枋斗栱：抱廈正面、抱廈兩側、方亭角上的短面 */
E.foldBand = function (B, q) {
  const { p, c, a: aa, h, bh, dg, r, beam, gap } = q, ent = (w, dd, xs, zs, f, two) => GG.entablature(B, w, dd, h, { bh, dg, d3: q.d3 === undefined ? 1 : q.d3, dsp: dg * .98, beam, xs, zs, major: 0, r, faces: [0], two, gap });
  for (let k = 0; k < 4; k++) { const a = aa[k]; B.push().rotY(k * PI / 2); B.push().move(0, 0, a / 2); ent(2 * p, a, [-p, p], [-a / 2, a / 2], 0, 1); B.pop();
    for (const s of [-1, 1]) { B.push().rotY(s * PI / 2).move(s * -(a + c) / 2, 0, p - (a - c) / 2); ent(a - c, a - c, [(c - a) / 2, (a - c) / 2], [0, 1]); B.pop(); B.push().move(s * (p + c) / 2, 0, c - (c - p) / 2); ent(c - p, c - p, [(p - c) / 2, (c - p) / 2], [0, 1]); B.pop(); } B.pop(); }
};
/* 萬春亭、千秋亭：方亭四面出抱廈，十字折角平面。下檐一圈折角同高，圍脊以上收作圓亭，圓攢尖頂，彩色琉璃寶頂上承華蓋（照萬春亭照片） */
E.foldPavilion = function (B, x, z, name) {
  const p = 2.0, c = 3.95, a = 5.9, h = 3.7, bh = .46, dg = .44, tP = p + 1.35, tC = c + 1.35, tA = a + 1.5, b1 = 1.1, W5 = C(0xf4efe4), GL = c => ({ c: C(c) });
  GG.terrace(B, [[x - tA, z - tP, x + tA, z + tP], [x - tC, z + tP, x + tC, z + tC], [x - tC, z - tC, x + tC, z - tP], [x - tP, z + tC, x + tP, z + tA], [x - tP, z - tA, x + tP, z - tC]], 0, b1, { chi: false, gaps: [[x - 1.75, z + tA - .6, x + 1.75, z + tA + .5], [x - 1.75, z - tA - .5, x + 1.75, z - tA + .6], [x + tA - .6, z - 1.75, x + tA + .5, z + 1.75], [x - tA - .5, z - 1.75, x - tA + .6, z + 1.75]] });
  for (let k = 0; k < 4; k++) { B.begin(x, z); B.push().move(x, 0, z).rotY(k * PI / 2); GG.stairs(B, 0, tA + .1, 3.2, b1, {}); B.pop(); }
  B.begin(x, z); B.push().move(x, b1, z);
  E.foldLow(B, { p, c, a, h, bh, dg, r: .18, ov: 1.2, d: 2.05, H: 1.3, y: h + dg, major: 1, beam: 'XUAN', hw: .19, hh: .24 });
  // 圓亭身：十二柱、紅壁方格窗，額枋彩畫、五踩斗栱一圈
  const r0 = 2.42, n = 12, y0 = 5.2, y1 = 6.28, bq = .54, dq = .62, tn = Math.tan(PI / n), rr = r0 / Math.cos(PI / n), w = r0 * tn; B.cyl('paint', 0, y0, y1 - bq + .02, 0, r0 - .06, 36, C(0x86241b), { sky: .62 });
  const Q = { type: 'cuanjian', ov: 1, sides: 28, Z: 4.42, H: 2.62, y: 7.02, tile: 'Y', fin: .01, soffit: 2.05, nv: 9, pitch: .3, th: .36 }, G = Math.max(.05, Q.y + Q.H * GG.roofProfT('cuanjian', (4.42 - r0 - dq * .5) / 4.42, .36) - .2 - y1 - dq);
  for (let k = 0; k < n; k++) { B.push().rotY((k + .5) * 2 * PI / n); GG.column(B, 0, rr - .03, y0, y1, .125, { bh: bq, plinth: false }); B.pop(); B.push().rotY(k * 2 * PI / n); const u = uvOf(k & 1 ? 'XUAN_B' : 'XUAN_A'), v = uvOf('DOUGONG'), g = uvOf('SW_G'), z1 = r0 + .1;
    B.quad('atlas', [-w - .03, y1 - bq, z1], [w + .03, y1 - bq, z1], [w + .03, y1, z1], [-w - .03, y1, z1], u, W3, [.62, .62, .46, .46]); B.quad('atlas', [-w, y1 - bq, r0 - .06], [w, y1 - bq, r0 - .06], [w + .03, y1 - bq, z1], [-w - .03, y1 - bq, z1], g, W3, .35);
    const o1 = r0 + .06, o2 = o1 + dq * .5; B.quad('atlas', [-w, y1, o1], [w, y1, o1], [o2 * tn, y1 + dq, o2], [-o2 * tn, y1 + dq, o2], v, GG.mul(W3, .55), [.5, .5, .36, .36]); B.quad('atlas', [-o2 * tn, y1 + dq, o2], [o2 * tn, y1 + dq, o2], [o2 * tn, y1 + dq + G + .02, o2 - .04], [-o2 * tn, y1 + dq + G + .02, o2 - .04], g, GG.mul(W3, .5), .3);
    for (let j = 0; j < 3; j++) GG.inst(B, (j + k) & 1 ? 'dg2a' : 'dg2b', (j - 1) * w * .66, y1, r0 + .06, [w * .64, 0, 0], [0, dq, 0], [0, 0, dq * .95]);
    { const a0 = w - .2, b0 = y0 + .30, b2 = y1 - bq - .07, zz = r0 - .02; B.quad('atlas', [-a0, b0, zz], [a0, b0, zz], [a0, b2, zz], [-a0, b2, zz], uvOf('GRID'), W3, .6); for (const f of [[-a0 - .05, b0 - .05, a0 + .05, b0], [-a0 - .05, b2, a0 + .05, b2 + .05], [-a0 - .05, b0, -a0, b2], [a0, b0, a0 + .05, b2]]) B.box('paint', f[0], f[1], zz - .05, f[2], f[3], zz + .05, C(0x8a2519), { f: 'nsewtb', sky: .62 }); near(B, () => { for (const f of [[-a0 - .012, b0 - .012, a0 + .012, b0], [-a0 - .012, b2, a0 + .012, b2 + .012], [-a0 - .012, b0, -a0, b2], [a0, b0, a0 + .012, b2]]) B.box('gold', f[0], f[1], zz + .03, f[2], f[3], zz + .062, C(0xd9a040), { f: 'nsewtb', sky: .6 }); }); }
    B.pop(); }
  GG.roof(B, Q);
  // 寶頂：黃琉璃座，青綠寶瓶繞黃色雲龍，頸上華蓋垂珠，頂出鎏金珠
  { const y = Q.y + Q.H - .16, L = (pr, c) => B.lathe('glaze', 0, y, 0, pr, 24, C(c), { sky: .95 }); L([[.62, -.12], [.60, .02], [.50, .10], [.44, .22], [.38, .30], [.40, .36], [.34, .42]], 0xd79a3c); L([[.34, .42], [.30, .47], [.33, .52]], 0x2f6a4c);
    L([[.33, .52], [.43, .62], [.47, .76], [.45, .92], [.36, 1.04], [.26, 1.10]], 0x2b5f63); L([[.26, 1.10], [.34, 1.15], [.35, 1.22], [.25, 1.28]], 0xc98f38); L([[.25, 1.28], [.29, 1.38], [.27, 1.48], [.17, 1.55], [.15, 1.72]], 0x2c5b4c); L([[.15, 1.70], [.42, 1.74], [.50, 1.80], [.50, 1.98], [.44, 2.06], [.20, 2.12], [0, 2.14]], 0x24504a);
    const f = t => t < .5 ? lerp(.36, .485, t / .5) : lerp(.485, .33, (t - .5) / .5); for (const s of [0, 1]) { const q = []; for (let i = 0; i <= 26; i++) { const t = i / 26, th = s * PI + t * PI * 2.4, r = f(t) + .015; q.push([r * Math.sin(th), y + .56 + .44 * t, r * Math.cos(th)]); } B.sweep('glaze', q, [[.028, 0], [0, .035], [-.028, 0], [0, -.02], [.028, 0]], C(0xe0a53c), { sky: .95 }); }
    for (let k = 0; k < 8; k++) { const t = k * PI / 4, sx = Math.sin(t), cz = Math.cos(t); B.ball('glaze', .50 * sx, y + 1.89, .50 * cz, .075, .11, .075, C(k & 1 ? 0xd79a3c : 0x3b7f8c), 8, 5); near(B, () => { B.cyl('glaze', .49 * sx, y + 1.52, y + 1.80, .49 * cz, .024, 6, C(0x2b5f63)); B.ball('glaze', .49 * sx, y + 1.50, .49 * cz, .045, .06, .045, C(0xd79a3c), 6, 4); }); }
    B.lathe('metal', 0, y + 2.12, 0, [[.10, 0], [.07, .05], [.13, .12], [.14, .20], [.08, .28], [0, .32]], 14, C(0xf2c04a), { sky: 1 }); }
  GG.plaque(B, name, 0, 5.92, r0 + .385, 1.0, .34); B.pop(); GG.occupy(x, z, 2 * tA + 2.6, 2 * tA + 2.6);
};
})();
