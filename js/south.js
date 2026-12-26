/* 紫禁城 · south：午門以南。御路兩側朝房、闕左右門、端門、天安門、外金水河、太廟、社稷壇、千步廊與大清門。
   平面量自衛星影像與 OpenStreetMap；太廟、天安門的殿座尺寸用實測數。長安左右門、千步廊、大清門今已不存，依舊照與文獻推測 */
(function () {
'use strict';
const GG = window.GG, E = GG.build, C = GG.C, PI = Math.PI, W3 = [255, 255, 255], lerp = GG.lerp;
const H = (B, s) => GG.hall(B, s), MB = 0xefece4, RED = C(0xa84535), uvOf = n => GG.AT[n].uv;
const near = (B, fn) => { const l = B.lod; B.lod = 1; B.lastKey = ''; fn(); B.lod = l; B.lastKey = ''; };
const TX = 215.2, SX = -215, AX = 58.4; // 太廟、社稷壇中軸；御路兩廡中線
const wall = (B, P, h, t, o) => { (GG.MAPL = GG.MAPL || []).push([P, Math.max(2.2, t + .8), 'wall']); for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; B.begin(a[0], a[1]); GG.wall(B, a[0], a[1], b[0], b[1], h, t, o); GG.occupy((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(a[0] - b[0]) + t + 1, Math.abs(a[1] - b[1]) + t + 1); } };
GG.MAPBOX = GG.MAPBOX || [];

/* ---------- 河道 ---------- */
const RIV = { // 外金水河、菖蒲河、太廟玉帶河
  jin: [[-161.2, 1004.4], [-238.1, 1004], [-242, 998.7], [-242.1, 996.1], [-241.4, 993.6], [-239.1, 989.1], [-161.2, 988.8], [-112.8, 995.6], [-32.2, 1004.9], [28.7, 1004.8], [103.4, 997.5], [148, 990.5], [162.7, 989.1], [239.1, 989.3], [242.2, 994.4], [242.4, 996.4], [242.5, 999.3], [239.2, 1005.1], [162.3, 1004.5], [90.1, 1015], [29, 1021.6], [-31.6, 1021.1], [-65.4, 1017.8], [-95.5, 1013.2], [-119.2, 1010.7], [-138.6, 1007]],
  chang: [[274.7, 992.5], [322.3, 990.8], [338, 989.6], [405.4, 992.6], [418.8, 992.2], [446.1, 989.7], [462, 989.7], [462, 995.6], [447.6, 993], [426.3, 995.3], [411.3, 996.1], [405.6, 996.4], [374.9, 994.2], [345.7, 993.3], [308.5, 995.6], [274.5, 996.3]].map(p => [p[0], p[1] + (p[1] > 992.7 ? 3 : -1.4)]),
  yu: [[113.0, 759.9], [134.3, 760.4], [135.9, 761.4], [137, 762.7], [144.5, 772.7], [145.5, 773.6], [146.8, 774], [220.1, 774.1], [272.1, 774.5], [281.8, 774.4], [284.1, 773.8], [285.9, 772.6], [289.7, 766.4], [291.5, 762.7], [293.2, 761.2], [296.2, 760.4], [317.4, 760], [317.4, 758.6], [293.9, 758.4], [291.5, 759.2], [289.4, 761], [285.7, 767.8], [283.1, 769.3], [280, 768.6], [208, 768], [157.7, 768.3], [145.8, 767.5], [141.1, 765.6], [138.9, 761.3], [137, 759.3], [134.2, 758.5], [113.0, 758.5]]
};
GG.SOUTHW = [RIV.jin, RIV.chang, RIV.yu];
/* 河岸石欄；cut 為橋頭、牆下不設欄的範圍 */
function bank(B, P, cut, h) {
  const n = P.length; let ar = 0; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; } const o = ar > 0 ? 1 : -1;
  for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .8) continue; const nx = (b[1] - a[1]) / l * o * .35, nz = -(b[0] - a[0]) / l * o * .35, m = Math.max(1, Math.round(l / 1.6)); let run = null;
    const flush = t => { if (run !== null && t - run > .01) { const p = [lerp(a[0], b[0], run) + nx, lerp(a[1], b[1], run) + nz], q = [lerp(a[0], b[0], t) + nx, lerp(a[1], b[1], t) + nz]; B.begin(p[0], p[1]); GG.rail(B, [p, q], 0, { side: o, skip1: t > .99, sp: Math.max(1.3, l / m), h }); } run = null; };
    for (let j = 0; j < m; j++) { const t = (j + .5) / m, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); if (cut.some(c => x > c[0] && x < c[2] && z > c[1] && z < c[3])) flush(j / m); else if (run === null) run = j / m; } flush(1); }
}
/* 多孔石拱橋：沿 z 跨河；A 為 [[孔心, 半跨, 拱頂高]…] */
E.bridgeN = function (B, x, z, L, w, rise, A, o) {
  o = o || {}; B.begin(x, z); B.push().move(x, 0, z).rotY(o.rot || 0); const n = 32, Z = L / 2, m = C(MB), y = t => .06 + rise * Math.sin(PI * t), bed = -1.95, zs = [], arch = v => { let h = bed; for (const [c, r, top] of A) { const q = (v - c) / r; if (Math.abs(q) < 1) h = Math.max(h, bed + Math.sqrt(1 - q * q) * (top - bed)); } return h; };
  for (let i = 0; i <= n; i++) zs.push(-Z + L * i / n); for (const [c, r] of A) for (const s of [-1, 1]) zs.push(c + s * r, c + s * r * .97, c + s * r * .86); zs.sort((a, b) => a - b);
  for (let i = 0; i < zs.length - 1; i++) { const za = zs[i], zb = zs[i + 1]; if (zb - za < .004) continue; const ya = y((za + Z) / L), yb = y((zb + Z) / L), ha = arch(za + .001), hb = arch(zb - .001);
    B.quad('slab', [-w / 2, yb, zb], [w / 2, yb, zb], [w / 2, ya, za], [-w / 2, ya, za], [0, -zb, w, -za], C(0xf2efe6));
    for (const s of [1, -1]) { const X = s * w / 2, P = [[X, ha, za], [X, hb, zb], [X, yb, zb], [X, ya, za]]; s > 0 ? B.quad('marble', P[1], P[0], P[3], P[2], [zb, 0, za, 1], m, .9) : B.quad('marble', P[0], P[1], P[2], P[3], [za, 0, zb, 1], m, .9); }
    if (ha > bed + .01 || hb > bed + .01) B.quad('marble', [-w / 2, ha, za], [w / 2, ha, za], [w / 2, hb, zb], [-w / 2, hb, zb], [0, za, w, zb], m, .42); }
  for (let i = 0; i < 10; i++) { const a = i / 10, b = (i + 1) / 10, p = B.world(0, y(a), -Z + L * a), q = B.world(0, y(b), -Z + L * b), c = B.world(-w / 2, 0, -Z + L * a - .02), d = B.world(w / 2, 0, -Z + L * b + .02); GG.PH.ramps.push([Math.min(c[0], d[0]), Math.min(c[2], d[2]), Math.max(c[0], d[0]), Math.max(c[2], d[2]), p[0], p[2], p[1], q[0], q[2], q[1]]); }
  if (o.rail !== false) for (const s of [1, -1]) { const P = []; for (let i = 0; i <= 8; i++) P.push([s * (w / 2 - .15), y(i / 8), -Z + L * i / 8]); GG.rail(B, P, 0, { side: s, sp: 1.55 }); for (const e of [-1, 1]) B.ball('marble', s * (w / 2 - .15), .42, e * (Z + .42), .16, .44, .44, m, 8, 6); }
  B.pop(); GG.occupy(x, z, o.rot ? L + 2 : w + 2, o.rot ? w + 2 : L + 2);
};

/* ---------- 三闕磚門：紅牆三券、漢白玉須彌座、單檐歇山黃瓦（大清門、長安左右門） ----------
   局部 x 為面闊，+z 為正面；arches [[x,w,起券高]…] */
E.sanque = function (B, o) {
  const X = o.w / 2, Z = o.d / 2, h = o.h, A = o.arches.slice().sort((p, q) => p[0] - q[0]), bh = o.bh || 1.25, t = bh * .16; B.begin(o.x, o.z); B.push().move(o.x, 0, o.z).rotY(o.rot || 0);
  const xs = [-X].concat(A.flatMap(a => [a[0] - a[1] / 2, a[0] + a[1] / 2]), [X]);
  for (const s of [0, 1]) { B.push().rotY(s * PI); GG.faceN(B, 'plaster', -X, X, h, A.map(a => [s ? -a[0] : a[0], a[1], a[2]]), Z, RED); B.pop(); }
  B.box('plaster', -X, 0, -Z, X, h, Z, RED, { f: 'ew' });
  for (let i = 0; i < xs.length; i += 2) { const a = xs[i], b = xs[i + 1]; const p = i ? a + .01 : a - .16, q = i < xs.length - 2 ? b - .01 : b + .16; B.push().move((p + q) / 2, 0, 0); GG.xumi(B, (q - p) / 2, Z + .17, bh, .85); B.pop(); B.box('marble', i ? p : -X - .03, 0, -Z - .03, i < xs.length - 2 ? q : X + .03, bh - .01, Z + .03, C(0xdcd7cb), { f: 'nsew' }); GG.solid(B, a, -Z, b, Z, 0, h); }
  for (const [c, w, hs] of A) { GG.vault(B, c, w, hs, -Z, Z); GG.floor(B, c - w / 2, -Z, c + w / 2, Z, .02); B.box('marble', c - w / 2, 0, -Z - .3, c + w / 2, .05, Z + .3, C(0xd9d3c6), { f: 'nst' }); GG.solid(B, c - w / 2, -Z, c + w / 2, Z, hs + w * .4, h);
    /* 門扇緊閉：兩扇板門 */
    if (o.shut) { const y1 = hs + w * .30, z = -Z * .2; for (const s of [-1, 1]) GG.gateLeaf(B, [s < 0 ? c - w / 2 + .01 : c + .01, .06, z], 1, 0, w / 2 - .02, y1, -s); GG.solid(B, c - w / 2, z - .2, c + w / 2, z + .2, 0, hs + w / 2); B.quad('paint', [c - w / 2, y1, z], [c + w / 2, y1, z], [c + w / 2, hs + w / 2, z], [c - w / 2, hs + w / 2, z], [0, 0, 1, 1], C(0x7a2219), .5); B.quad('paint', [c + w / 2, y1, z - .02], [c - w / 2, y1, z - .02], [c - w / 2, hs + w / 2, z - .02], [c + w / 2, hs + w / 2, z - .02], [0, 0, 1, 1], C(0x7a2219), .5); } else GG.gateLeaves(B, c, w, hs + w * .22, -Z * .2); }
  const fr = .62, dg = .62, g = uvOf('DOUGONG'); GG.sides(B, X * 2 + .08, Z * 2 + .08, (i, L, d) => { const n = Math.max(1, Math.round(L / 4.4)); for (let k = 0; k < n; k++) { const a = -L / 2 + L * k / n, b = -L / 2 + L * (k + 1) / n; B.quad('atlas', [a, h, d], [b, h, d], [b, h + fr, d], [a, h + fr, d], uvOf(k & 1 ? 'XUAN_A' : 'XUAN_B'), W3, .8); const e0 = k ? 0 : .55, e1 = k < n - 1 ? 0 : .55; B.quad('atlas', [a, h + fr, d], [b, h + fr, d], [b + e1, h + fr + dg, d + .55], [a - e0, h + fr + dg, d + .55], g, W3, .6); } if (GG.SC.dg2a) { const m = Math.max(2, Math.round(L / .86)); for (let k = 0; k < m; k++) GG.inst(B, k & 1 ? 'dg2a' : 'dg2b', -L / 2 + (k + .5) * L / m, h + fr, d, [L / m * .9, 0, 0], [0, dg, 0], [0, 0, .9]); } });
  const ov = 1.75, y = h + fr + dg - .04; GG.roof(B, { type: 'xieshan', ov, A: X + ov, Z: Z + ov, H: o.rise || Z * .72, y, tile: 'Y', major: true, chi: 1.5, chiS: 1.7, lift: .5, nu: 14, nv: 6, hw: .26, hh: .32, rh: .5, rw: .34, th: .24, soffit: 1.5, beasts: 5, sp: .34, bs: .32 });
  (GG.PLAN || (GG.PLAN = [])).push([o.x, o.z, o.rot ? (Z + ov) * 2 : (X + ov) * 2, o.rot ? (X + ov) * 2 : (Z + ov) * 2, o.rot ? 1 : 0, 'Y', '', 'xieshan']);
  if (o.plaque) GG.plaqueOn(B, o.plaque, 1.3, h - .05, { yb: h, yt: h + fr, zf: Z + .04, zw: Z, dg }); B.pop(); GG.occupy(o.x, o.z, o.rot ? o.d + 6 : o.w + 4, o.rot ? o.w + 4 : o.d + 6);
};

/* ---------- 華表 ---------- */
E.huabiao = function (B, x, z, face) {
  const m = C(0xeeeae0), md = C(0xdcd6c8); B.begin(x, z); B.push().move(x, 0, z);
  B.push().move(0, 0, 0); GG.platform(B, 4.6, 4.6, .42, { phys: false }); B.pop(); GG.solid(B, -2.3, -2.3, 2.3, 2.3, 0, 1.5);
  for (const s of [0, 1, 2, 3]) { B.push().rotY(s * PI / 2); GG.rail(B, [[-2.1, 2.1], [2.1, 2.1]], .42, { side: -1, sp: 1.4, skip1: true, h: .9 }); B.pop(); }
  B.push().move(0, .42, 0); // 八角須彌座
  B.lathe('marble', 0, 0, 0, [[1.18, 0], [1.18, .16], [1.05, .22], [.96, .40], [.90, .44], [.90, .82], [.97, .88], [1.08, 1.02], [1.10, 1.18], [.70, 1.20]], 8, m);
  const y0 = 1.18, y1 = 8.7, r0 = .56, r1 = .47, rad = y => lerp(r0, r1, (y - y0) / (y1 - y0)); B.lathe('marble', 0, 0, 0, [[.68, y0], [.70, y0 + .14], [r0 + .02, y0 + .26], [r0, y0 + .30], [r1, y1], [r1 + .05, y1 + .06]], 20, m);
  /* 盤龍：繞柱兩匝半 */
  const pts = []; for (let i = 0; i <= 64; i++) { const t = i / 64, a = t * PI * 5 + .6, y = lerp(y0 + .7, y1 - 1.3, t), r = rad(y) + .03; pts.push([Math.cos(a) * r, y + Math.sin(t * 26) * .06, Math.sin(a) * r]); }
  const tube = (P, R, seg) => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], ra = R(i / (P.length - 1)), rb = R((i + 1) / (P.length - 1)), na = [a[0], 0, a[2]], nb = [b[0], 0, b[2]], u = v => { const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, 0, v[2] / l]; }, A = u(na), N = u(nb); for (let k = 0; k < seg; k++) { const p = -PI * .55 + PI * 1.1 * k / seg, q = -PI * .55 + PI * 1.1 * (k + 1) / seg, at = (o, n, r, v) => [o[0] + n[0] * Math.cos(v) * r, o[1] + Math.sin(v) * r, o[2] + n[2] * Math.cos(v) * r]; B.quad('marble', at(b, N, rb, p), at(a, A, ra, p), at(a, A, ra, q), at(b, N, rb, q), [0, 0, .2, .2], md, .86); } } };
  tube(pts, t => .13 * Math.min(1, t * 6 + .25) * (t > .93 ? 1.1 : 1), 5);
  { const e = pts[64], a = Math.atan2(e[2], e[0]); B.ball('marble', Math.cos(a) * (r1 + .14), e[1] + .16, Math.sin(a) * (r1 + .14), .22, .20, .22, m, 9, 7); near(B, () => { for (const s of [-1, 1]) B.ball('marble', Math.cos(a + s * .28) * (r1 + .2), e[1] + .36, Math.sin(a + s * .28) * (r1 + .2), .05, .12, .05, md, 6, 5); for (const k of [10, 24, 38, 52]) { const p = pts[k], v = Math.atan2(p[2], p[0]); for (const s of [-1, 1]) B.ball('marble', Math.cos(v + s * .26) * (rad(p[1]) + .03), p[1] + s * .20, Math.sin(v + s * .26) * (rad(p[1]) + .03), .10, .08, .10, md, 6, 5); } for (let k = 0; k < 26; k++) { const v = k * 2.4, y = lerp(y0 + .5, y1 - .4, (k + .5) / 26), r = rad(y) + .012; B.ball('marble', Math.cos(v) * r, y, Math.sin(v) * r, .15, .07, .15, md, 7, 5); } }); }
  /* 雲板：橫貫柱身，一大一小 */
  { const y = y1 - .62, O = [[-1.15, -.10], [-.9, -.26], [-.5, -.20], [.5, -.24], [1.0, -.30], [1.55, -.20], [1.95, .04], [2.02, .30], [1.75, .52], [1.42, .44], [1.2, .62], [.86, .50], [.5, .34], [-.5, .32], [-.8, .42], [-1.1, .30], [-1.24, .1]]; B.push().move(0, y, 0); B.extrude('marble', O, .18, m, { bevel: .025 }); B.pop(); near(B, () => { for (const [a, b, r] of [[1.35, .16, .20], [.9, .08, .15], [-.86, .06, .15]]) for (const s of [-1, 1]) B.ball('marble', a, y + b, s * .09, r, r, .05, md, 9, 6); }); }
  B.lathe('marble', 0, 0, 0, [[r1 + .05, y1 + .06], [.62, y1 + .16], [.80, y1 + .30], [.86, y1 + .42], [.80, y1 + .54], [.62, y1 + .60], [.62, y1 + .66], [.78, y1 + .80], [.80, y1 + .90], [0, y1 + .92]], 16, m); // 承露盤
  { B.push().move(0, y1 + .90, 0).rotY(face || 0); const b = (a, y, c, rx, ry, rz) => B.ball('marble', a, y, c, rx, ry, rz, m, 9, 7); b(0, .26, -.16, .26, .28, .32); b(0, .52, .02, .20, .30, .20); for (const s of [-1, 1]) { b(s * .15, .24, .18, .06, .26, .07); b(s * .22, .16, -.18, .09, .16, .20); } b(0, .86, .12, .17, .16, .20); b(0, .93, .28, .11, .08, .13); b(0, .80, .27, .09, .05, .11); for (const s of [-1, 1]) { b(s * .13, 1.0, .02, .04, .09, .05); b(s * .10, .70, -.10, .10, .16, .09); } b(0, .44, -.44, .07, .24, .07); B.pop(); } // 望天犼
  B.pop(); B.pop(); GG.occupy(x, z, 7, 7);
};

/* 石獅：高座漢白玉獅，朝 +z（rot=0） */
function lion(B, x, z, rot, female, s) { B.begin(x, z); B.push().move(x, 0, z).rotY(rot || 0).scale(s, s, s); GG.xumi(B, .98, 1.42, 1.30, .22); B.box('marble', -.74, 1.30, -1.18, .74, 1.44, 1.22, C(0xe2ddd0), { f: 'nsewt' }); GG.cast(B, (female ? 'lionF' : 'lionM') + 's', 0, 1.42, -.02, 1, 0xdcd7ca); B.pop(); GG.solidAt(x, 0, z, 1.1 * s, 1.55 * s, 4 * s); GG.occupy(x, z, 3.4 * s, 4 * s); }

/* 六角井亭（太廟）：六柱、坐凳欄杆、重昂斗栱；黃瓦盝頂，頂心開天井，圍脊六角立合角吻 */
E.hexpav = function (B, x, z, k0) {
  const n = 6, tn = Math.tan(PI / n), cs = Math.cos(PI / n), R = 3.15, w = R * tn, hc = 4.0, b0 = .62, Re = R + 1.85, rc = 1.3, H = 1.75, y1 = hc + .42; k0 = k0 || 1; B.begin(x, z); B.push().move(x, 0, z).scale(k0, k0, k0);
  B.cyl('brick', 0, 0, b0 - .16, 0, (R + 1.15) / cs, n, C(0xd9d5cc), {}); B.cyl('marble', 0, b0 - .16, b0, 0, (R + 1.22) / cs, n, C(MB), { cap: 1 }); GG.floor(B, -R - .9, -R * .55, R + .9, R * .55, b0); GG.floor(B, -R * .62, -R - .9, R * .62, R + .9, b0); GG.stairs(B, 0, R + 1.2, 2.2, b0, {});
  B.push().move(0, b0, 0);
  for (let k = 0; k < n; k++) { B.push().rotY(k * PI / 3); GG.column(B, w, R, 0, hc, .215, { bh: .42, major: 1 }); GG.solid(B, w - .2, R - .2, w + .2, R + .2, 0, 3.4);
    for (const [a, b, d, u] of [[hc - .46, hc, .13, k & 1 ? 'XUAN_A' : 'XUAN_B'], [hc - 1.02, hc - .72, .09, k & 1 ? 'SU_A' : 'SU_B']]) { B.quad('atlas', [-w, a, R + d], [w, a, R + d], [w, b, R + d], [-w, b, R + d], uvOf(u), W3, .7); B.quad('atlas', [w, a, R - d], [-w, a, R - d], [-w, b, R - d], [w, b, R - d], uvOf(u), W3, .45); B.quad('atlas', [-w, a, R - d], [w, a, R - d], [w, a, R + d], [-w, a, R + d], uvOf('SW_G'), W3, .35); B.quad('atlas', [-w, b, R + d], [w, b, R + d], [w, b, R - d], [-w, b, R - d], uvOf('SW_G'), W3, .5); }
    B.box('paint', -w, hc - .72, R - .05, w, hc - .46, R + .05, C(0x8a2519), { f: 'ns', sky: .5 });
    B.quad('atlas', [-w, hc, R + .10], [w, hc, R + .10], [w * 1.16, hc + .52, R + .60], [-w * 1.16, hc + .52, R + .60], uvOf('DOUGONG'), W3, .5); if (GG.SC.dg2a) { const m = 5; for (let j = 0; j < m; j++) GG.inst(B, j & 1 ? 'dg2a' : 'dg2b', -w + (j + .5) * 2 * w / m, hc, R + .08, [2 * w / m * .9, 0, 0], [0, .52, 0], [0, 0, .82]); }
    if (k) { B.box('paint', -w + .14, .42, R - .16, w - .14, .50, R + .16, C(0x9c2a1f), { f: 'nsewtb' }); B.box('paint', -w + .14, .04, R - .04, w - .14, .10, R + .04, C(0x7a2219), { f: 'nsewt' }); near(B, () => { for (let j = 0; j < 9; j++) { const a = -w + .2 + (2 * w - .4) * j / 8; B.box('paint', a - .022, .10, R - .025, a + .022, .42, R + .025, C(0x2f7a55), { f: 'nsew' }); } }); GG.solid(B, -w, R - .16, w, R + .16, 0, .5); }
    // 天井內壁：自天花收到圍脊
    { const a = (rc - .14) * tn, d = rc - .14, t = y1 + H - .1; B.quad('atlas', [a, hc - .03, d], [-a, hc - .03, d], [-a, hc + .5, d], [a, hc + .5, d], uvOf(k & 1 ? 'SU_A' : 'SU_B'), W3, .6); B.quad('paint', [a, hc + .5, d], [-a, hc + .5, d], [-a, t, d], [a, t, d], [0, 0, 1, 1], C(0x8a2519), .6); }
    B.pop(); }
  B.grid('coffer', n, 1, (i, j, p) => { const a = (i + .5 / n) * PI * 2, r = lerp((R - .1) / cs, (rc - .14) / cs, j); p[0] = r * Math.sin(a); p[1] = hc - .03; p[2] = r * Math.cos(a); p[3] = p[0] / .9 + .5; p[4] = p[2] / .9 + .5; p[5] = .5; }, W3, true);
  GG.roof(B, { type: 'cuanjian', ov: 1.5, sides: n, Z: Re, H, y: y1, tile: 'Y', fin: .01, cut: rc, ring: .5, lift: .52, Lc: 1.6, soffit: 1.3, hw: .24, hh: .30, nv: 6, beasts: 4, sp: .26 });
  B.cyl('marble', 0, 0, .58, 0, .74, 6, C(0xe2ddd0), { cap: 1 }); B.cyl('paint', 0, .581, .585, 0, .44, 12, C(0x0c0c0c), { cap: 1 }); GG.solid(B, -.62, -.62, .62, .62, 0, .7);
  B.pop(); B.pop(); (GG.PLAN || (GG.PLAN = [])).push([x, z, 10 * k0, 10 * k0, 0, 'Y', '', 'cuanjian']); GG.occupy(x, z, 11.5 * k0, 11.5 * k0);
};

/* ---------- 御路兩側 ---------- */
const bays = n => { let s = ''; for (let i = 0; i < n; i++) s += i % 3 === 1 ? 'd' : 'w'; return s; };
const GREY = { tile: 'X', m: 2, h: 3.9, base: .5, be: .75, porch: 1.6, dg: 0, ov: 1.1, roof: 'gable', rise: 3.0, back: 'b', side: 'b', chi: .9, gov: .02, lite: 1, stairs: [] };
const YMEN = { tile: 'Y', m: 2, open: 1, front: 'none', side: 'b', major: 1, d3: 0, dg: .5, ov: 1.9, openEnds: 1, roof: 'xieshan', rise: 4.4, beasts: 5, sp: .32, chiS: 1.4 };
E.avenue = function (B) {
  for (const s of [-1, 1]) {
    const X = s * AX, f = s > 0 ? 'w' : 'e', row = (z0, z1, n) => { H(B, Object.assign({}, GREY, { x: X, z: (z0 + z1) / 2, face: f, W: z1 - z0 - .5, D: 7.6, n, front: bays(n) })); GG.occupy(X, (z0 + z1) / 2, 12, z1 - z0); }, link = (z0, z1) => wall(B, [[X, z0], [X, z1]], 4.2, 1.1);
    const men = (z, W, n, nm) => H(B, Object.assign({}, YMEN, { x: X, z, face: f, W, D: 9.4, n, h: n > 3 ? 5.0 : 4.6, base: .62, be: 1.05, porchB: 4.7, back: n > 3 ? 'bGG' : 'bG', plaque: nm, ps: 1.1, stairs: [['s', 0, n > 3 ? 15 : 6, { cheek: .3 }], ['n', 0, n > 3 ? 15 : 6, { cheek: .3 }]] }));
    wall(B, [[s * 59, 473.4], [s * 59, 475.9]], 4.2, 1.1); row(475.5, 488.5, 3); link(488.2, 491.2); men(503.65, 25.4, 5, s > 0 ? '闕左門' : '闕右門'); link(516.2, 518.4); row(518.1, 690, 37); link(689.8, 692.2); men(699.5, 14.9, 3, s > 0 ? '廟右門' : '社左門'); link(706.8, 709.2); row(709, 731, 5); link(730.8, 745.4);
    link(783.4, 785.6); row(785.2, 835.6, 13); link(835.4, 838.2); men(850.5, 25.2, 5, s > 0 ? '太廟街門' : '社稷街門'); link(862.8, 865.6); row(865.3, 914.2, 13); wall(B, [[X, 914], [X, 931]], 4.2, 1.1);
  }
  E.gateTower(B, 764.4, 39.2, 117.3, 12.2, 763.6, '端門'); E.gateTower(B, 949.7, 38.6, 118, 13, 949.6, '天安門');
};
/* 端門、天安門：五券城臺，臺上重檐歇山，面闊九間、進深五間，四周迴廊與石欄 */
E.gateTower = function (B, z, d, w, h, zh, name) {
  const X1 = w / 2 - 1.55, X0 = X1 - 4.7, n0 = -d / 2 + 3.0, n1 = d / 2 - 9.4, wells = [[-X1, n0, -X0, n1], [X0, n0, X1, n1]], P = { h: .62, red: 1 }; // 東西兩端露天梯道：北面開小券門，四段踏跺上臺
  GG.gateBlock(B, { x: 0, z, w, d, h, wells, doors: [-1, 1].map(s => [s * (X0 + X1) / 2, 1.8, 2.1, 3.0]), par: () => P, pin: .213, arches: [[0, 5.25, 4.9], [-14.7, 4.43, 4.0], [14.7, 4.43, 4.0], [-26.9, 3.83, 3.5], [26.9, 3.83, 3.5]], round: 1, xu: 1.59 });
  for (const s of [-1, 1]) { const x0 = s < 0 ? -X1 : X0, x1 = s < 0 ? -X0 : X1, za = z + n0, zb = z + n1, nf = 4, ld = 1.6, st = 15, L = (zb - za - 1.5 - ld * (nf - 1)) / nf, r = (h - .02) / nf; B.begin((x0 + x1) / 2, (za + zb) / 2);
    const m = C(0xd6d1c6), v = (X, f) => f > 0 ? B.quad('plaster', [X, 0, zb], [X, 0, za], [X, h, za], [X, h, zb], [0, 0, zb - za, h], RED, .7) : B.quad('plaster', [X, 0, za], [X, 0, zb], [X, h, zb], [X, h, za], [0, 0, zb - za, h], RED, .7); v(x0, 1); v(x1, -1); const c = (x0 + x1) / 2, dw = .9; // 井壁
    B.push().move(0, 0, za); GG.faceN(B, 'plaster', x0, x1, h, [[c, 1.8, 2.1]], 0, RED, { sky: .7 }); B.pop(); B.quad('brick', [x0, .02, za + 1.5], [x1, .02, za + 1.5], [x1, .02, za], [x0, .02, za], [x0, 0, x1, 1.5], C(0xbdb9ae), .6); GG.floor(B, x0, za - .1, x1, za + 1.6, .02); void dw;
    for (let i = 0; i < nf; i++) { const a = za + 1.5 + i * (L + ld), y0 = .02 + r * i, y1 = y0 + r; for (let j = 0; j < st; j++) { const p = a + L * j / st, q = a + L * (j + 1) / st, u = y0 + r * j / st, t = y0 + r * (j + 1) / st; B.quad('slab', [x1, u, p], [x0, u, p], [x0, t, p], [x1, t, p], [x0, u, x1, t], GG.mul(m, .92), .7); B.quad('slab', [x0, t, q], [x1, t, q], [x1, t, p], [x0, t, p], [x0, -q, x1, -p], m, .85); }
      GG.PH.ramps.push([x0, a, x1, a + L, c, a, y0, c, a + L, y1]); if (i < nf - 1) { const b = a + L; B.quad('slab', [x0, y1, b + ld], [x1, y1, b + ld], [x1, y1, b], [x0, y1, b], [x0, -b - ld, x1, -b], m, .85); GG.floor(B, x0, b - .05, x1, b + ld + .05, y1); } }
    const I = s * (X0 - .3), O = s * (X1 + .27); GG.parapet(B, I, za - .3, I, zb, h, P); GG.parapet(B, Math.min(I, O), za - .3, Math.max(I, O), za - .3, h, P); }
  H(B, { x: 0, z: zh, y: h, W: 57.14, D: 27.2, n: 9, m: 5, h: 7, base: .9, be: 2.6, rail: 1, chi: 0, around: 3, major: 1, d3: 0, dg: 1, ov: 3.3, roof: 'xieshan', rise: 9.2, dbl: { d: 3, h: 11.8, dg: 1.1, sH: 2.9 }, front: 'wddd', back: 'wddd', side: 'b', beasts: 9, sp: .42, chiS: 2.8, plaque: name, ps: 2, stairs: [['s', 0, 5, {}], ['n', 0, 5, {}]] });
  GG.MAPBOX.push(['#96402f', -w / 2, z - d / 2, w / 2, z + d / 2], ['#b5afa2', -w / 2 + 1.4, z - d / 2 + 1.4, w / 2 - 1.4, z + d / 2 - 1.4]); GG.occupy(0, z, w + 6, d + 6);
};

/* ---------- 太廟 ---------- */
E.taimiao = function (B) {
  const X = TX, Y = { tile: 'Y', major: 1, d3: 0 }, W = (P, h, t, o) => wall(B, P, h, t, o), side = (z, W0, n) => { for (const s of [-1, 1]) H(B, Object.assign({}, Y, { x: X + s * 51.8, z, face: s > 0 ? 'w' : 'e', W: W0, D: 10.8, n, m: 2, h: 4.7, base: .95, be: 1.3, porch: 2.3, dg: .42, ov: 1.75, roof: 'xieshan', rise: 4.6, front: n > 9 ? 'wdd' : 'wd', back: 'b', side: 'b', beasts: 5, sp: .30, chiS: 1.35, stairs: n > 9 ? [['s', 0, 5, {}], ['s', -W0 * .3, 3.4, {}], ['s', W0 * .3, 3.4, {}]] : [['s', 0, 4, {}]] })); };
  // 內壇牆：南北琉璃門與牆同高，兩面出檐
  const g3 = (o) => GG.hoodGate(B, Object.assign({ x: X, T: 1.9, lo: 1.3, a: -103.4, b: 102.8, back: 1, arch: { bh: 1.35, base: [-11.9, 11.9], minor: [] } }, o));
  g3({ z: 799.4, h: 8.5, g: [-8.0, 0, 8.0].map(x => ({ x, w: x ? 2.7 : 3.1, hs: x ? 2.75 : 3.0, X: x ? 2.35 : 2.55, p: 1, ov: .8, plaque: '' })) });
  g3({ z: 530.7, h: 7.6, rot: PI, a: -102.8, b: 103.4, g: [-8.4, 0, 8.4].map(x => ({ x, w: x ? 2.7 : 3.0, hs: x ? 2.5 : 2.7, X: x ? 2.35 : 2.55, p: 1, ov: .8, plaque: '' })) });
  for (const s of [-1, 1]) W([[X + s * 103.1, 530.2], [X + s * 103.1, 799.9]], 8.0, 1.9, { lo: 1.3 }); GG.MAPL.push([[[X - 103, 799.4], [X + 103, 799.4]], 2.6, 'wall'], [[[X - 103, 530.7], [X + 103, 530.7]], 2.6, 'wall']);
  // 祧廟
  const T0 = 1.6; GG.terrace(B, [[X - 32.8, 536.6, X + 32.8, 560.6], [X - 17.6, 560.6, X + 17.6, 569.9]], 0, T0, { brick: 1.1, chi: false, gaps: [[X - 10.1, 569, X - 6.3, 570.6], [X - 2.1, 569, X + 2.1, 570.6], [X + 6.3, 569, X + 10.1, 570.6], [X - 18.2, 561.2, X - 17, 565.2], [X + 17, 561.2, X + 18.2, 565.2]] });
  for (const d of [-8.2, 0, 8.2]) E.st(B, X + d, 569.9, d ? 3.6 : 4.2, 0, T0); for (const s of [-1, 1]) E.st(B, X + s * 17.6, 563.2, 3.4, s * PI / 2, T0);
  H(B, Object.assign({}, Y, { x: X, z: 548.4, y: T0, W: 61.99, D: 20.33, n: 9, m: 4, h: 6.7, base: .16, be: 1.7, porch: 0, dg: .82, ov: 2.7, roof: 'wudian', tui: .11, rise: 7.6, front: 'wdddd', back: 'b', side: 'b', beasts: 7, sp: .40, chiS: 2.1, stairs: [] })); side(566.3, 20.5, 5);
  // 祧廟南牆：五座隨牆琉璃門
  GG.hoodGate(B, { x: X, z: 577.8, T: 1.3, h: 6.2, a: -57.4, b: 55.6, back: 1, g: [-27.1, -8.5, 0, 8.5, 27.1].map(x => ({ x, w: Math.abs(x) > 20 ? 2.2 : x ? 2.6 : 3, h: Math.abs(x) > 20 ? 2.9 : x ? 3.2 : 3.5, p: x ? 1.05 : 1.2, plaque: '' })) }); GG.MAPL.push([[[X - 57, 577.8], [X + 55.6, 577.8]], 2.2, 'wall']);
  // 享殿三層石臺；後面石臺與寢殿相連成工字，同高
  const L = [[41.4, 618.2, 664.7, 30.9, 680.9], [38.3, 621.5, 661.5, 27.6, 677.8], [35.6, 624.8, 658.4, 24.4, 674.8]], q = 3.46 / 3, st = [[-7.9, 3.6], [0, 4.7], [8.1, 3.6]];
  L.forEach(([a, zn, zs, b, zt], i) => { const gaps = st.map(([d, w]) => [X + d - w / 2, zt - 1, X + d + w / 2, zt + 1]).concat([[X - 30.5, zn - .5, X + 30.5, zn + .5]]); if (!i) gaps.push([X - b - 1, 665.4, X - b + 1, 668.8], [X + b - 1, 665.4, X + b + 1, 668.8]);
    GG.terrace(B, [[X - a, zn, X + a, zs], [X - b, zs, X + b, zt]], q * i, q, { brick: 1.0, gaps }); for (const [d, w] of st) E.st(B, X + d, zt, w, 0, q, { at: q * i, dragon: d ? 0 : 2.2 }); });
  GG.terrace(B, [[X - 35, 585.6, X + 35, 613.3], [X - 30.5, 613.3, X + 30.5, 624.8]], 0, 3.46, { brick: 1.0, gaps: [[X - 30.5, 624, X + 30.5, 625.5], [X - 31.5, 613.8, X - 29.5, 617.2], [X + 29.5, 613.8, X + 31.5, 617.2], [X - 2.1, 584.6, X + 2.1, 586.6]] });
  for (const s of [-1, 1]) { E.st(B, X + s * 30.5, 615.5, 3.4, s * PI / 2, 3.46, { tread: .27 }); E.st(B, X + s * 30.9, 667.1, 3.4, s * PI / 2, q); } E.st(B, X, 585.6, 4.2, PI, 3.46, { tread: .24 });
  H(B, Object.assign({}, Y, { x: X, z: 642.3, y: 3.46, W: 68.2, D: 29.4, n: 11, m: 6, h: 9.2, base: .14, be: 1.0, porch: 0, dg: 1.15, ov: 3.5, roof: 'wudian', tui: .07, rise: 9.9, dbl: { d: 3.4, h: 14.9, dg: 1.2, sH: 3.2 }, front: 'wddddd', back: 'bbbbdd', side: 'b', beasts: 9, sp: .48, chiS: 3.0, plaque: '太廟', ps: 1.9, stairs: [] }));
  H(B, Object.assign({}, Y, { x: X, z: 597.4, y: 3.46, W: 62.31, D: 20.54, n: 9, m: 4, h: 6.9, base: .14, be: 1.2, dg: .85, ov: 2.8, roof: 'wudian', tui: .11, rise: 7.7, front: 'wdddd', back: 'bbbbd', side: 'b', beasts: 7, sp: .42, chiS: 2.2, stairs: [] })); side(614.2, 21, 5); side(691.3, 73, 15);
  for (const s of [-1, 1]) { const x = X + s * 56.6, w = (a, b) => W([[x, a], [x, b]], 4.6, 1.1); w(531, 556.2); w(576.4, 603.8); w(624.6, 655); w(727.6, 744.6); for (const z of [664, 685]) GG.occupy(X + s * 26, z, 1, 1); } // 配殿之間的院牆
  // 御道
  // 戟門與兩側旁門
  H(B, Object.assign({}, Y, { x: X, z: 744.8, W: 37.9, D: 15.6, n: 5, m: 2, xs: [-18.95, -11.9, -5.05, 5.05, 11.9, 18.95], h: 6.1, base: 1.4, be: 2.0, rail: 1, chi: 0, open: 1, openEnds: 1, front: 'none', back: 'bGG', porchB: 7.8, side: 'b', dg: .72, ov: 2.35, roof: 'wudian', tui: .05, rise: 6.0, beasts: 7, sp: .38, chiS: 1.9, stairs: [['s', 0, 4.8, { dragon: 2 }], ['s', -8.2, 3.6, {}], ['s', 8.2, 3.6, {}], ['n', 0, 4.8, { dragon: 2 }], ['n', -8.2, 3.6, {}], ['n', 8.2, 3.6, {}]] }));
  { B.begin(X, 744.8); B.push().move(X, 1.4, 744.8); for (const f of [0, 1]) { B.push().rotY(f * PI); for (const s of [-1, 1]) { const a = Math.min(s * 12.3, s * 18.55), b = a + 6.25, z = f ? .30 : .345, q = (p0, p1, y0, y1, d, c) => B.quad('plaster', [p0, y0, z + d], [p1, y0, z + d], [p1, y1, z + d], [p0, y1, z + d], [p0, y0, p1, y1], C(c), .62); q(a, b, 1.5, 5.0, 0, 0x41705a); q(a + .10, b - .10, 1.6, 4.9, .006, 0xd6bf86); } B.pop(); } B.pop(); } // 梢間牆面抹黃、綠邊
  for (const s of [-1, 1]) H(B, Object.assign({}, Y, { x: X + s * 31.1, z: 744.8, W: 8.2, D: 6.6, n: 3, m: 2, h: 4.3, base: .7, be: 1, open: 1, front: 'none', back: 'bG', porchB: 3.3, side: 'b', dg: .42, ov: 1.6, roof: 'xieshan', rise: 3.2, beasts: 3, sp: .28, chiS: 1.1, stairs: [['s', 0, 3, {}], ['n', 0, 3, {}]] }));
  { const w = (a, b) => W([[a, 744.8], [b, 744.8]], 5.4, 1.2); w(X - 102.4, X - 35.4); w(X - 26.8, X - 19.4); w(X + 19.4, X + 26.8); w(X + 35.4, X + 102.4); }
  // 玉帶河七橋、井亭、神庫神廚
  const br = [[0, 4.4], [-8.1, 3.4], [8.1, 3.4], [-31.1, 3.5], [31.1, 3.5], [-59.8, 2.6], [59.8, 2.6]]; for (const [d, w] of br) E.bridgeN(B, X + d, 771.1, 7.9, w, .42, [[0, 2.35, -.15]]); bank(B, RIV.yu, br.map(([d, w]) => [X + d - w / 2 - .1, 766, X + d + w / 2 + .1, 777]));
  for (const s of [-1, 1]) { E.hexpav(B, X + s * 59.8, 760.8); H(B, Object.assign({}, Y, { x: X + s * 87, z: 783.2, face: s > 0 ? 'w' : 'e', W: 22, D: 7.6, n: 5, m: 2, h: 3.9, base: .6, porch: 1.6, dg: .3, ov: 1.3, roof: 'gable', xuan: 1, gov: 1.1, rise: 3.0, front: 'wd', back: 'b', side: 'b', beasts: 3, sp: .28, chiS: 1.1 })); }
  // 東南隅：宰牲亭、犧牲所與進鮮井亭，自成一院，北面開門
  E.hexpav(B, 252.1, 958.4, .94); H(B, Object.assign({}, Y, { x: 273.8, z: 953.4, face: 'w', W: 20.6, D: 7.0, n: 5, m: 2, h: 4.4, base: .6, porch: 1.4, dg: .34, ov: 1.1, roof: 'gable', rise: 3.3, front: 'wd', back: 'b', side: 'b', beasts: 3, sp: .28, chiS: 1.1 }));
  H(B, Object.assign({}, Y, { x: 286.6, z: 952.9, W: 9.8, D: 12.0, n: 3, m: 3, h: 4.6, base: .6, dg: .4, ov: 1.7, roof: 'xieshan', rise: 4.2, dbl: { d: 1.7, h: 7.6, dg: .42, sH: 1.7 }, front: 'wd', back: 'b', side: 'b', beasts: 5, sp: .30, chiS: 1.3, plaque: '宰牲亭', ps: .9 }));
  H(B, Object.assign({}, Y, { x: 262.6, z: 945.2, face: 'n', W: 4.0, D: 5.4, n: 1, m: 2, h: 3.5, base: .4, be: .6, open: 1, front: 'none', back: 'G', porchB: 2.7, side: 'b', dg: .3, ov: 1.1, roof: 'gable', rise: 2.3, beasts: 3, sp: .24, chiS: .9, stairs: [['s', 0, 2.4, {}], ['n', 0, 2.4, {}]] })); { const w = (a, b, c, d) => W([[a, b], [c, d]], 3.6, .8); w(243.4, 945.2, 260.5, 945.2); w(264.7, 945.2, 270.5, 945.2); w(277.2, 943.6, 294.6, 943.6); w(243.4, 945.2, 243.4, 966); w(294.6, 943.6, 294.6, 966); }
  // 外圍牆：東牆與西南兩側
  W([[386.6, 478.6], [386.6, 745]], 5.6, 1.2); W([[386.6, 745], [378.2, 745]], 5.6, 1.2); W([[378.2, 745], [378.2, 966.8]], 5.6, 1.2); W([[386.6, 478.6], [463.5, 478.6]], 4.2, .9); W([[463.5, 478.6], [463.5, 494.8]], 4.2, .9);
  W([[93.5, 464.2], [93.5, 502.4]], 5.0, 1.1); W([[93.5, 511.6], [93.5, 530.2]], 5.0, 1.1); W([[93.5, 464.2], [125, 464.2]], 4.6, 1.0); W([[63.2, 529.6], [111.6, 529.6]], 5.0, 1.1); GG.glazeGate(B, { x: 93.5, z: 507, rot: -PI / 2, w: 2.8, p: 1.1, h: 3.2, plaque: '' });
};

/* ---------- 社稷壇 ---------- */
const SOIL = [0x35322e, 0x5c7578, 0x9a4a36, 0xd6cfbd, 0xbf9a4c]; // 北玄、東青、南赤、西白、中黃
E.sheji = function (B) {
  const X = SX, Z = 667.4, Y = { tile: 'Y', major: 1, d3: 0 }, W = (P, h, t, o) => wall(B, P, h, t, o);
  // 三層方壇，上鋪五色土
  B.begin(X, Z); B.push().move(X, 0, Z); [[8.925, 0, .32], [8.45, .32, .64], [7.975, .64, .96]].forEach(([a, y0, y1], i) => { B.box('marble', -a, y0, -a, a, y1, a, C(MB), { f: 'nsew' }); const b = i < 2 ? a - .5 : 7.35; for (const [p, r, s, t] of [[-a, b, a, a], [-a, -a, a, -b], [-a, -b, -b, b], [b, -b, a, b]]) B.quad('slab', [p, y1, t], [s, y1, t], [s, y1, r], [p, y1, r], [p, -t, s, -r], C(0xeae6dc), 1); GG.floor(B, -a, -a, a, a, y1); });
  { const s = 7.35, k = 1.55, tri = (P, c) => { const b = B.bucket('plaster'), i0 = b.n; b.need(P.length, (P.length - 2) * 3); for (const p of P) B.vert(b, p[0], p[2], p[1], 0, 1, 0, p[0] * .5, p[1] * .5, C(c), 1); for (let i = 2; i < P.length; i++) B.tri(b, i0, i0 + i - 1, i0 + i); }, h = .93, c = 1.02, edge = (a, b, col) => { const n = 7; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const g = (u, v) => { const o = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], q = [lerp(o[0], o[0] * k / s, v), lerp(o[1], o[1] * k / s, v)]; return [q[0], q[1], lerp(h, c, v) + (v > .3 && v < .7 ? .03 : 0)]; }; tri([g(i / n, j / 2), g((i + 1) / n, j / 2), g((i + 1) / n, (j + 1) / 2), g(i / n, (j + 1) / 2)], col); } };
    edge([s, -s], [-s, -s], SOIL[0]); edge([s, s], [s, -s], SOIL[1]); edge([-s, s], [s, s], SOIL[2]); edge([-s, -s], [-s, s], SOIL[3]); tri([[-k, k, c], [k, k, c], [k, -k, c], [-k, -k, c]], SOIL[4]); B.box('marble', -.26, 1.0, -.26, .26, 1.14, .26, C(0xe2ddd0), { f: 'nsewt' }); }
  B.pop(); for (const r of [0, 1, 2, 3]) E.st(B, X + [0, 7.975, 0, -7.975][r], Z + [7.975, 0, -7.975, 0][r], 3.2, [0, PI / 2, PI, -PI / 2][r], .96, { rail: 0, riser: .24, tread: .36 }); GG.occupy(X, Z, 24, 24);
  // 壝牆：四面琉璃各依方色，正中立漢白玉欞星門
  const J = 30.6, wei = (x0, z0, x1, z1, cb) => { const v = Math.abs(x0 - x1) < .1, col = C(cb), dk = GG.mul(col, .78), a = Math.min(v ? z0 : x0, v ? z1 : x1), b = Math.max(v ? z0 : x0, v ? z1 : x1), n = Math.max(1, Math.round((b - a) / 14)); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), m = (p + q) / 2, l = (q - p) / 2; B.begin(v ? x0 : m, v ? m : z0); B.push().move(v ? x0 : m, 0, v ? m : z0).rotY(v ? PI / 2 : 0); B.box('marble', -l, 0, -.42, l, .24, .42, C(0xdcd7cb), { f: 'nsewt' }); B.box('glaze', -l, .24, -.325, l, 1.02, .325, col, { f: 'nsew' }); for (const s of [1, -1]) { B.box('glaze', -l, .95, s > 0 ? .325 : -.38, l, 1.02, s > 0 ? .38 : -.325, dk, { f: s > 0 ? 'stb' : 'ntb' }); B.quad('tile', [-s * l, 1.03, s * .52], [s * l, 1.03, s * .52], [s * l, 1.29, s * .06], [-s * l, 1.29, s * .06], [0, 0, l * 2 / .28, 2], col); B.quad('glaze', [-s * l, .97, s * .51], [s * l, .97, s * .51], [s * l, 1.04, s * .52], [-s * l, 1.04, s * .52], [0, 0, 1, 1], dk, .8); B.quad('glaze', [s * l, .97, s * .51], [-s * l, .97, s * .51], [-s * l, 1.0, s * .32], [s * l, 1.0, s * .32], [0, 0, 1, 1], dk, .45); } B.box('glaze', -l, 1.24, -.09, l, 1.36, .09, dk, { f: 'nsewt' }); near(B, () => { for (let k = 0; k < Math.round(l * 2 / 2.4); k++) { const u = -l + (k + .5) * 2.4; if (u < l - .2) for (const s of [1, -1]) B.box('glaze', u - .02, .26, s > 0 ? .32 : -.337, u + .02, .95, s > 0 ? .337 : -.32, dk, { f: s > 0 ? 'sew' : 'new' }); } }); B.pop(); }
    GG.solidAt((x0 + x1) / 2, 0, (z0 + z1) / 2, v ? .4 : (b - a) / 2, v ? (b - a) / 2 : .4, 1.4); };
  [[0, -J, 0x2f3133], [J, 0, 0x2a5f6c], [0, J, 0x7e3022], [-J, 0, 0xd2cdbf]].forEach(([dx, dz, c]) => { for (const s of [-1, 1]) dz ? wei(X + s * 1.78, Z + dz, X + s * (J + .325), Z + dz, c) : wei(X + dx, Z + s * 1.78, X + dx, Z + s * (J - .325), c); });
  for (const r of [0, 1, 2, 3]) { const x = X + [0, J, 0, -J][r], z = Z + [J, 0, -J, 0][r], m = C(MB), d = C(0xdad5c8); B.begin(x, z); B.push().move(x, 0, z).rotY(r * PI / 2); B.box('marble', -2.1, 0, -1.2, 2.1, .12, 1.2, d, { f: 'nsewt' }); GG.floor(B, -2.1, -1.2, 2.1, 1.2, .12); for (const s of [-1, 1]) { const c = s * 1.5; B.box('marble', c - .23, .1, -.23, c + .23, 4.3, .23, m, { f: 'nsew' }); B.box('marble', c - .30, 4.3, -.30, c + .30, 4.40, .30, d, { f: 'nsewtb' }); B.lathe('marble', c, 4.40, 0, [[.24, 0], [.27, .1], [.20, .2], [.25, .3], [.25, .62], [.16, .74], [0, .78]], 10, m); B.box('marble', c - .42, .1, -.95, c + .42, .42, .95, m, { f: 'nsewt' }); for (const e of [-1, 1]) { B.push().move(c, .42 + .46, e * .60).rotZ(PI / 2); B.lathe('marble', 0, -.15, 0, [[0, 0], [.44, 0], [.46, .06], [.46, .24], [.44, .30], [0, .30]], 14, m); B.pop(); } B.push().move(c + s * .23, 3.30, 0); B.extrude('marble', (s > 0 ? [[0, -.30], [.5, -.34], [.92, -.12], [1.0, .22], [.7, .46], [.34, .36], [0, .42]] : [[0, .42], [-.34, .36], [-.7, .46], [-1.0, .22], [-.92, -.12], [-.5, -.34], [0, -.30]]), .18, m, { bevel: .02 }); B.pop(); GG.solid(B, c - .4, -.95, c + .4, .95, 0, 4); } for (const [a, b, t] of [[2.92, 3.22, .15], [3.50, 3.92, .17]]) B.box('marble', -1.3, a, -t, 1.3, b, t, m, { f: 'nstb' }); B.box('marble', -1.3, 3.22, -.09, 1.3, 3.50, .09, d, { f: 'ns' }); near(B, () => { for (const a of [-.8, 0, .8]) for (const e of [-1, 1]) B.ball('marble', a, 3.71, e * .17, .16, .13, .05, d, 9, 6); }); B.pop(); }
  // 拜殿、戟殿
  H(B, Object.assign({}, Y, { x: X, z: 597.7, W: 38, D: 21.6, n: 5, m: 3, h: 6.2, base: 1.0, be: 1.4, dg: .78, ov: 2.3, roof: 'xieshan', rise: 7.4, front: 'wdd', back: 'wdd', side: 'b', beasts: 7, sp: .38, chiS: 2.0, plaque: '拜殿', ps: 1.4, stairs: [['s', 0, 4.4, {}], ['s', -7.7, 3.2, {}], ['s', 7.7, 3.2, {}], ['n', 0, 4.4, {}]] }));
  H(B, Object.assign({}, Y, { x: X, z: 560.5, W: 36.2, D: 15.2, n: 5, m: 2, h: 5.8, base: 1.0, be: 1.3, dg: .7, ov: 2.15, roof: 'xieshan', rise: 5.8, front: 'wdd', back: 'wdd', side: 'b', beasts: 5, sp: .36, chiS: 1.8, plaque: '戟殿', ps: 1.2, stairs: [['s', 0, 4.4, {}], ['s', -7.4, 3.2, {}], ['s', 7.4, 3.2, {}], ['n', 0, 4.4, {}]] }));
  // 內壇牆與四門
  const men = (x, z, f, W0, D, n, nm) => H(B, Object.assign({}, Y, { x, z, face: f, W: W0, D, n, m: 2, h: 4.7, base: .5, be: .8, open: 1, front: 'none', back: n > 1 ? 'GG' : 'G', porchB: D / 2, side: 'b', dg: .42, ov: 1.55, roof: 'xieshan', rise: 3.3, beasts: 3, sp: .28, chiS: 1.2, plaque: nm, ps: .9, stairs: [['s', 0, n > 1 ? 13 : 5, {}], ['n', 0, n > 1 ? 13 : 5, {}]] }));
  men(X, 532.7, 'n', 17.4, 5.8, 3, ''); men(X, 799.8, 's', 9.6, 4.2, 1, ''); men(-317.8, 668.4, 'w', 9.6, 5.0, 1, ''); men(-111.5, 667, 'e', 9.6, 5.0, 1, '');
  const g = 5.0, t = 1.3, WL = P => W(P, g, t); WL([[-318.5, 532.3], [X - 8.6, 532.3]]); WL([[X + 8.6, 532.3], [-111.7, 532.3]]); WL([[-318.5, 800.1], [X - 4.7, 800.1]]); WL([[X + 4.7, 800.1], [-111.7, 800.1]]); WL([[-318.5, 532.3], [-318.5, 663.8]]); WL([[-318.5, 673], [-318.5, 800.1]]); WL([[-111.7, 532.3], [-111.7, 662.4]]); WL([[-111.7, 671.6], [-111.7, 800.1]]);
  // 神庫、神廚、宰牲亭
  for (const [z, W0] of [[717.6, 25.4], [750, 25.8]]) H(B, Object.assign({}, Y, { x: -298.3, z, face: 'e', W: W0, D: 9.4, n: 5, m: 2, h: 4.3, base: .7, porch: 1.8, dg: .34, ov: 1.4, roof: 'gable', xuan: 1, gov: 1.2, rise: 3.6, front: 'wd', back: 'b', side: 'b', beasts: 3, sp: .28, chiS: 1.2 }));
  H(B, Object.assign({}, Y, { x: -340.8, z: 743, W: 9.6, D: 9.6, n: 3, m: 3, h: 4.0, base: .7, dg: .4, ov: 1.5, roof: 'xieshan', rise: 3.0, dbl: { d: 1.5, h: 6.6, dg: .4, sH: 1.5 }, front: 'wd', back: 'b', side: 'b', beasts: 3, sp: .28, chiS: 1.1, plaque: '宰牲亭', ps: .8 }));
  { const c = [[-352, 732], [-330.2, 732], [-330.2, 754], [-352, 754]], w = (a, b) => W([a, b], 3.6, .8); w(c[0], c[1]); w(c[3], c[2]); w(c[0], c[3]); w(c[1], [-330.2, 740.4]); w([-330.2, 745.6], c[2]); GG.glazeGate(B, { x: -330.2, z: 743, rot: PI / 2, w: 2.0, p: .95, h: 2.7, plaque: '' }); }
  // 外壇牆
  W([[-438, 465.6], [-438, 1018]], 5.6, 1.2); W([[-93.5, 464.2], [-93.5, 502.4]], 5.0, 1.1); W([[-93.5, 511.6], [-93.5, 530.2]], 5.0, 1.1); W([[-111.4, 530.2], [-63.2, 530.2]], 5.0, 1.1); W([[-110, 464.2], [-110, 499.2]], 5.0, 1.1); W([[-110, 508.4], [-110, 530.8]], 5.0, 1.1); W([[-110, 464.2], [-93.5, 464.2]], 4.6, 1.0);
  GG.glazeGate(B, { x: -93.5, z: 507, rot: PI / 2, w: 2.8, p: 1.1, h: 3.2, plaque: '' }); GG.glazeGate(B, { x: -110, z: 503.8, rot: PI / 2, w: 2.8, p: 1.1, h: 3.2, plaque: '' });
};

/* ---------- 天安門外：外金水橋、華表、石獅、皇城南牆、長安左右門、千步廊、大清門 ---------- */
E.tplaza = function (B) {
  const W = (P, h, t, o) => wall(B, P, h, t, o), br = [[0, 9.6, 1013, 38], [-13.9, 7.4, 1013, 34], [13.9, 7.4, 1013, 34], [-24.8, 6.3, 1012.9, 33], [24.8, 6.3, 1012.9, 33]], A = [[0, 3.1, .34], [-6.5, 2.4, .02], [6.5, 2.4, .02]];
  for (const [x, w, z, L] of br) E.bridgeN(B, x, z, L, w, x ? 1.25 : 1.5, A); for (const s of [-1, 1]) E.bridgeN(B, s * 156, 996.9, 27, 12.4, .9, A);
  bank(B, RIV.jin, br.map(([x, w]) => [x - w / 2 - .1, 990, x + w / 2 + .1, 1036]).concat([-1, 1].map(s => [s * 156 - 6.3, 980, s * 156 + 6.3, 1014]), [[-180, 980, -176, 1014], [176, 980, 180, 1014]]));
  E.huabiao(B, -19.5, 915, PI); E.huabiao(B, 19.5, 915, PI); E.huabiao(B, -47.4, 1028.7, 0); E.huabiao(B, 47.4, 1028.7, 0);
  for (const s of [-1, 1]) { lion(B, s * 19.3, 985, 0, s < 0, 1.25); lion(B, s * 33, 1037, 0, s < 0, 1.25); }
  // 皇城南牆
  for (const s of [-1, 1]) { W([[s * 58.6, 966], [s * 250, 966]], 7.2, 1.7, { lo: 1.2 }); W([[s * 250, 966], [s * 250, 1018]], 7.2, 1.7, { lo: 1.2 }); } W([[250, 966.8], [378.2, 966.8]], 5.6, 1.2);
  W([[250, 1018], [1000, 1018]], 7.2, 1.7, { lo: 1.2 }); W([[-250, 1018], [-470, 1018]], 7.2, 1.7, { lo: 1.2 }); W([[-470, 1018], [-676, 1034]], 7.2, 1.7, { lo: 1.2 });
  // 丁字形禁地：長安左右門、千步廊、大清門
  for (const s of [-1, 1]) {
    E.sanque(B, { x: s * 178, z: 1050, rot: s * PI / 2, w: 25, d: 9.6, h: 6.6, shut: 1, plaque: s > 0 ? '長安左門' : '長安右門', arches: [[0, 4.2, 2.9], [-7.6, 3.6, 2.5], [7.6, 3.6, 2.5]] });
    W([[s * 178, 966], [s * 178, 1038]], 6.4, 1.5); W([[s * 178, 1062], [s * 178, 1092]], 6.4, 1.5); W([[s * 178, 1092], [s * 41, 1092]], 6.4, 1.5); W([[s * 41, 1092], [s * 41, 1655]], 6.4, 1.5); W([[s * 41, 1655], [s * 16.8, 1655]], 6.4, 1.5);
    B.begin(s * 178, 997); B.box('brick', s * 178 - .95, -2.9, 987.2, s * 178 + .95, .3, 989.6, C(0xd0ccc2), { f: 'nsewt' }); B.box('brick', s * 178 - .95, -2.9, 1003.4, s * 178 + .95, .3, 1006.2, C(0xd0ccc2), { f: 'nsewt' }); B.box('marble', s * 178 - .95, -.75, 989.6, s * 178 + .95, .3, 1003.4, C(0xe2ddd0), { f: 'ewb' }); for (let i = 0; i < 9; i++) B.box('metal', s * 178 - .05, -2.9, 990.4 + i * 1.5, s * 178 + .05, -.75, 990.5 + i * 1.5, C(0x3a3a3a), { f: 'nsew' }); // 牆下水關
    const gal = o => H(B, Object.assign({}, GREY, { D: 6.8, h: 3.5, base: .4, porch: 1.5, rise: 2.7, ov: 1.0, front: 'w', m: 1 }, o)); for (let i = 0; i < 5; i++) gal({ x: s * 35.6, z: 1101 + 108 * (i + .5), face: s > 0 ? 'w' : 'e', W: 107.4, n: 22 }); gal({ x: s * 107, z: 1086.6, face: 'n', W: 124, n: 34 });
  }
  E.sanque(B, { x: 0, z: 1655, w: 34, d: 12, h: 7.2, shut: 1, plaque: '大清門', arches: [[0, 5.2, 3.5], [-11, 4.6, 2.7], [11, 4.6, 2.7]] }); for (const s of [-1, 1]) lion(B, s * 10, 1669, 0, s < 0, 1.15);
  // 大清門外：石欄圍成的方場；各門前立下馬碑
  for (const s of [-1, 1]) { for (const [a, b] of [[1669, 1762], [1778, 1872]]) for (let z = a; z < b - 1; z += (b - a) / 3) { B.begin(s * 43, z); GG.rail(B, [[s * 43, z], [s * 43, z + (b - a) / 3]], 0, { side: s > 0 ? -1 : 1, sp: 2.1 }); } B.begin(s * 27, 1872); GG.rail(B, [[s * 43, 1872], [s * 12, 1872]], 0, { side: s > 0 ? 1 : -1, sp: 2.1 }); GG.rail(B, [[s * 43, 1669], [s * 19, 1669]], 0, { side: s > 0 ? -1 : 1, sp: 2.1 });
    for (const [x, z, t] of [[s * 23, 1674, 0], [s * 189, 1036, 1]]) { B.begin(x, z); B.push().move(x, 0, z).rotY(t * PI / 2); B.box('marble', -.95, 0, -.5, .95, .34, .5, C(0xd6d1c5), { f: 'nsewt' }); B.box('marble', -.55, .34, -.17, .55, 3.2, .17, C(0xe6e1d5), { f: 'nsew' }); B.box('carve', -.64, 3.2, -.24, .64, 3.95, .24, C(0xe9e4d8), { f: 'nsewtb' }); for (const e of [-1, 1]) B.box('marble', -.34, .7, e > 0 ? .17 : -.185, .34, 2.95, e > 0 ? .185 : -.17, C(0xd2ccbf), { f: e > 0 ? 'sewtb' : 'newtb' }); B.pop(); GG.solidAt(x, 0, z, .9, .9, 4); } }
  for (let z = 1104; z < 1900; z += 50) if (z < 1640 || z > 1660) { B.begin(0, z + 25); const e = Math.min(z + 50, z < 1640 ? 1648 : 1902), a = z; B.quad('slab', [-3.4, .02, e], [3.4, .02, e], [3.4, .02, a], [-3.4, .02, a], [-3.4, -e, 3.4, -a], C(0xe2ded2), 1); }
};
E.south = function (B) { E.avenue(B); E.taimiao(B); E.sheji(B); E.tplaza(B); };

/* ---------- 鋪地：r 草、g 石、b 土，黑為海墁城磚 ---------- */
const PV = [ // 磚墁範圍，亦為樹木避讓
  [-64, 466, 64, 966], [-60, 966, 60, 1041], [-13, 1041, 13, 1092], [64, 497.5, 386, 509.5], [-438, 499, -64, 509.5], // 御路、天安門前、壇廟北路
  [TX - 13, 509, TX + 13, 531], [TX - 2.2, 800, TX + 2.2, 847], ...[-31.1, -8.1, 8.1, 31.1].map(d => [TX + d - 1.6, 800, TX + d + 1.6, 847]), [64, 845.6, TX + 40, 850.6], [TX - 57, 531, TX + 56, 744], [TX - 102, 745, TX + 102, 799], // 太廟
  [SX - 13.5, 486, SX + 13.5, 532], [SX - 22, 532, SX + 22, 586], [SX - 32, 586, SX + 32, 699], [SX - 5, 698, SX + 5, 850], [SX - 5, 845.6, -64, 850.6], [SX + 30, 663, -111, 671.5], [-318, 663.5, SX - 30, 672], [-292, 700, -285, 766], [-292, 760, SX - 6, 766], // 社稷壇
  [64, 695, 80, 704], [-104, 695, -64, 704], [-104, 671, -96, 704], [-330, 740.5, -318, 746] ];
/* 輿圖底色：御路、天安門前與千步廊鋪磚，兩壇多柏，五色土 */
GG.mapSouth = function (box, poly, K) {
  box(-438, 466, -64, 1018, '#7f9360'); box(64, 466, 386, 966, '#7f9360'); box(250, 966, 457, 1018, '#94a071'); box(-59, 407, 59, 966, K.pave); box(-178, 966, 178, 1092, K.pave); box(-41, 1092, 41, 1655, K.pave); box(-43, 1669, 43, 1700, K.pave);
  for (const r of PV) box(r[0], r[1], r[2], r[3], K.pave); for (const k of [-1, 1]) box(TX + k * 80 - 23, 532, TX + k * 80 + 23, 744, '#b7ab8c'); box(TX - 35, 585, TX + 35, 625, K.stone); box(TX - 41.4, 618, TX + 41.4, 664.7, K.stone); box(TX - 31, 664, TX + 31, 681, K.stone); box(TX - 33, 536, TX + 33, 561, K.stone); box(TX - 17.6, 560, TX + 17.6, 570, K.stone); box(-1.7, 785, 1.7, 1655, K.stone);
  { const a = 8.9, b = 7.4, z = 667.4; box(SX - a, z - a, SX + a, z + a, K.stone); [[[-b, -b], [b, -b], '#4a4642'], [[b, -b], [b, b], '#5f7f88'], [[b, b], [-b, b], '#a5503a'], [[-b, b], [-b, -b], '#e4dfd2']].forEach(([p, q, c]) => poly([[SX, z], [SX + p[0], z + p[1]], [SX + q[0], z + q[1]]], c)); box(SX - 1.6, z - 1.6, SX + 1.6, z + 1.6, '#cfa24a'); }
};
for (const [x, w, z, L] of [[0, 9.6, 1013, 38], [-13.9, 7.4, 1013, 34], [13.9, 7.4, 1013, 34], [-24.8, 6.3, 1012.9, 33], [24.8, 6.3, 1012.9, 33], [-156, 12.4, 996.9, 27], [156, 12.4, 996.9, 27], ...[[0, 4.4], [-8.1, 3.4], [8.1, 3.4], [-31.1, 3.5], [31.1, 3.5], [-59.8, 2.6], [59.8, 2.6]].map(([d, w]) => [TX + d, w, 771.1, 7.9])]) GG.MAPBOX.push(['stone', x - w / 2, z - L / 2, x + w / 2, z + L / 2]);
/* 甬路石板 */
GG.WAYS.push([TX - 1.4, 801.4, TX + 1.4, 845.4, 1.9], [TX - 2.4, 686.2, TX + 2.4, 731.2, 3.2], [TX - 2.4, 758.6, TX + 2.4, 766.8, 3.2], [TX - 2.4, 775.4, TX + 2.4, 797.2, 3.2], ...[-8.1, 8.1].flatMap(d => [[686.2, 731.2], [758.6, 766.8], [775.4, 797.2]].map(([a, b]) => [TX + d - .9, a, TX + d + .9, b])),
  [SX - 1.7, 699.6, SX + 1.7, 797, 2.4], [SX - 1.7, 679.2, SX + 1.7, 696.3, 2.4], [SX - 1.7, 612.8, SX + 1.7, 635.4, 2.4], [SX - 1.7, 639, SX + 1.7, 655.6, 2.4], [SX + 11.8, 665.7, SX + 29, 669.1, 2.4], [SX - 29, 665.7, SX - 11.8, 669.1, 2.4], [SX - 1.7, 570.6, SX + 1.7, 584.4, 2.4], [SX - 1.7, 538.4, SX + 1.7, 550.2, 2.4]);
GG.southSplat = function (s) {
  const { rect, line, ST, DT } = s, F = 'rgb(116,0,139)'; rect(-460, 470, 460, 1112, DT);
  rect(-438, 466, -64, 966, F); rect(64, 466, 386, 966, F); rect(-250, 966, 250, 1006, F); rect(-250, 1004, -60, 1024, F); rect(60, 1004, 250, 1024, F);
  for (const k of [-1, 1]) rect(TX + k * 80 - 23, 532, TX + k * 80 + 23, 744, DT); for (const r of PV) rect(r[0], r[1], r[2], r[3], '#000'); rect(-41.4, 1092, 41.4, 1112, '#000'); rect(-176, 1034, 176, 1092, '#000');
  rect(-172, 1046, 172, 1054, ST); void line;
};
/* ---------- 種樹：御路旁老槐，兩壇柏林 ---------- */
GG.southTrees = function (put, R, q) {
  for (const s of [-1, 1]) { for (let z = 527; z < 736; z += 9.6) if (Math.abs(z - 699.5) > 9) put('locust', s * (45.6 + (R() - .5) * 1.6), z + (R() - .5) * 2.4, 4, 1, .3); for (let z = 795; z < 912; z += 9.8) if (Math.abs(z - 850.5) > 10) put('locust', s * (47.5 + (R() - .5) * 1.4), z + (R() - .5) * 2, 4, .95, .3); }
  const st = { low: 11.4, mid: 8.7, high: 7.3 }[q.key] || 6.8, on = (x, z) => PV.some(r => x > r[0] - 1.6 && x < r[2] + 1.6 && z > r[1] - 1.6 && z < r[3] + 1.6);
  const fill = (x0, z0, x1, z1, d) => { for (let z = z0; z < z1; z += st) for (let x = x0; x < x1; x += st) { const X = x + R() * st, Z = z + R() * st, u = R(); if (R() > d || on(X, Z) || X > x1 || Z > z1) continue; const k = u < .46 ? 'sabina' : u < .84 ? 'cypress' : u < .93 ? 'pine' : 'locust'; put(k, X, Z, st * .55, k === 'locust' ? .8 : .86 + R() * .22, .8, k === 'cypress' ? 1.35 : 1.08); } };
  fill(66, 467, 385, 528, .92); fill(66, 531, 110, 966, .92); fill(320, 531, 385, 745, .92); fill(320, 745, 376, 966, .92); fill(110, 803, 320, 966, .92); // 太廟外圍
  fill(114, 746, 150, 758, .7); fill(281, 746, 316, 758, .7); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let z = 540; z < 740; z += 10.5) put(R() < .6 ? 'cypress' : 'sabina', TX + s * (66 + i * 13.5 + (R() - .5) * 2), z + (R() - .5) * 2.5, 4, .95, .8, 1.2); // 內壇兩側柏列
  for (const s of [-1, 1]) for (const [a, b] of [[536, 553], [579, 602], [627, 652]]) for (let z = a; z < b; z += 6.5) put('sabina', TX + s * (50.5 + (R() - .5) * 2), z, 4, .8, .3); for (const s of [-1, 1]) for (const [x, z] of [[24, 752], [27, 759], [36, 755], [40, 762], [45, 754], [50, 751]]) put(R() < .5 ? 'pine' : 'sabina', TX + s * x, z, 4, 1, .4); // 配殿之間、戟門兩旁
  fill(-436, 467, -112, 530, .92); fill(-436, 533, -321, 966, .92); fill(-316, 803, -66, 966, .92); fill(-108, 533, -66, 966, .92); fill(-436, 966, -254, 1015, .8); fill(-316, 535, -114, 798, .84); // 社稷壇
  fill(-248, 968, -64, 986, .5); fill(64, 968, 248, 986, .5); // 天安門兩翼
};
})();
