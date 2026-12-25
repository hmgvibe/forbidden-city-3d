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
  if (!s.ends && !ring) for (const q of [1, -1]) B.box('plaster', q * W / 2 - .12, base + h1 - .05, -D / 2 - .06, q * W / 2 + .12, F2 + .05, zP + .05, C(GG.COL.wall), { f: 'nsew', sky: .75 }); if (!ring) B.box('plaster', -W / 2, base + h1 - .05, -D / 2 - .12, W / 2, F2 + .05, -D / 2 + .1, C(GG.COL.wall), { f: 'nsew', sky: .7 });
  // 欄杆、楣子
  const bay = (P, z, f) => { for (let i = 0; i < P.length - 1; i++) f(P[i] + r * .9, P[i + 1] - r * .9, z, i); }, zr = ring ? GG.bays(D, s.m || 2, .3) : [zP, D / 2];
  bay(xs, D / 2, (a, b, z) => { E.pingrail(B, a, b, F2, z); if (s.gua) { E.meizi(B, a, b, F2 + h2 - bh, z); E.meizi(B, a, b, base + h1 - bh, z); } });
  if (!s.ends) for (const q of [1, -1]) { B.push().rotY(q * PI / 2); bay(q > 0 ? zr.map(v => -v).reverse() : zr, W / 2, (a, b, z) => { E.pingrail(B, a, b, F2, z); if (s.gua) { E.meizi(B, a, b, F2 + h2 - bh, z); E.meizi(B, a, b, base + h1 - bh, z); } }); B.pop(); }
  if (s.ends) for (const q of [1, -1]) { const x = q * W / 2, H = F2 + h2, br = s.ends === 'g'; B.box('brick', x - .24, base, -D / 2 - .08, x + .24, br ? H : base + 1.0, D / 2 + .34, C(0xffffff), { f: 'nsewt', sky: .85 }); if (!br) B.box('plaster', x - .20, base + 1.0, -D / 2 - .05, x + .20, H, D / 2 + .30, C(GG.COL.wall), { f: 'nsew', sky: .8 }); GG.solid(B, x - .24, zP, x + .24, D / 2 + .34, 0, H); }
  B.pop();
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
})();
