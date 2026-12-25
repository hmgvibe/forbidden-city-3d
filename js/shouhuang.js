/* 紫禁城 · shouhuang：景山北麓的壽皇殿、觀德殿兩組院落，後牆的集祥閣、興慶閣，東西兩面園門。
   平面與各殿大小量自衛星影像；壽皇殿形制據《日下舊聞考》：寶坊三、磚城門三、石獅二、戟門五間、大殿九室、左右山殿、東西配殿、碑亭井亭各二 */
(function () {
'use strict';
const GG = window.GG, E = GG.build = GG.build || {}, C = GG.C, PI = Math.PI, W3 = [255, 255, 255], uvOf = n => GG.AT[n].uv;
const near = (B, f) => { const l = B.lod; B.lod = 1; B.lastKey = ''; f(); B.lod = l; B.lastKey = ''; };
/* 庭中甬路，植樹時避開的地方 */
GG.WAYS.push([2.2, -1147, 5.4, -1121, 2.2], [1.9, -1099, 5.1, -1060, 2.2], [1.4, -1056.4, 4.6, -1019.6, 2.2]);
/* 景山北半的鋪地院落：地面與輿圖共用 */
GG.PARKPAVE = [[-51.5, -1191, 58, -1109.4], [-66, -1109, 72.6, -1058.4], [-18, -1057.6, 24.4, -1021], [130.4, -1107, 182.7, -1003.4], [184, -1023, 215, -1003.6], [152, -1003, 161, -994], [-160, -1210, -138, -1190], [148, -1206, 172, -1186]];
GG.shouBare = (x, z) => { if (z > -1003) return false; const u = Math.abs(x - 3.5);
  if (z > -1057) return x > -19 && x < 25.5 && z < -1022 || u < 13 && z < -1006 || u < 4 || x > 128 && x < 215 && z > -1056 && (x < 184 ? Math.abs(x - 156.7) < 15 || z > -1024 && Math.abs(x - 156.7) < 21 : Math.abs(x - 198.4) < 5);
  if (x > -68 && x < 74) return z < -1149 && z > -1196 && u < 32 || u < (z < -1110 ? 7 : 12) && z > -1150 || z < -1112 && z > -1150 && (Math.abs(x + 34.5) < 4 || Math.abs(x - 41.8) < 4) || z > -1108 && z < -1088 && (Math.abs(x + 40) < 5 || Math.abs(x - 44) < 6); return x > 129 && x < 184 && z > -1108 && (Math.abs(x - 156.7) < 16 || z < -1088); };

/* 磚石獅座與石獅 */
function lion(B, x, z, female, s) {
  B.begin(x, z); B.push().move(x, 0, z).scale(s, s, s); GG.xumi(B, .98, 1.42, 1.30, .22); const m = C(0xe2ddd0), t = 1.30; B.box('marble', -.74, t, -1.18, .74, t + .14, 1.22, m, { f: 'nsewt' }); GG.cast(B, (female ? 'lionF' : 'lionM') + 's', 0, t + .12, -.02, 1, 0xd9d3c4); B.pop(); GG.solidAt(x, 0, z, 1.1 * s, 1.55 * s, 4 * s); GG.occupy(x, z, 3.4, 4);
}

/* 碑亭：八角重檐攢尖。R 為下層檐柱中線到心的距離；南面敞開見碑，正三面隔扇，四隅檻窗 */
E.octaStele = function (B, x, z, R, name) {
  const n = 8, tn = Math.tan(PI / n), cs = Math.cos(PI / n), rr = R / cs, b0 = .95, h = 3.9, r2 = R - 1.05, h2 = 6.55, w = R * tn, w2 = r2 * tn; B.begin(x, z); B.push().move(x, 0, z);
  B.cyl('marble', 0, 0, b0 - .16, 0, (R + 1.36) / cs, n, C(0xdad5ca), { cap: 0 }); B.cyl('marble', 0, b0 - .16, b0, 0, (R + 1.45) / cs, n, C(0xefece4), { cap: 1 }); GG.floor(B, -R - 1, -R * .45, R + 1, R * .45, b0); GG.floor(B, -R * .45, -R - 1, R * .45, R + 1, b0); GG.floor(B, -R * .76, -R * .76, R * .76, R * .76, b0); GG.stairs(B, 0, R + 1.4, 2.9, b0, { tread: .34 });
  B.push().move(0, b0, 0);
  const band = (r, y, bh, dg, k, sp) => { const v = r * tn, u = uvOf(k & 1 ? 'XUAN_A' : 'XUAN_B'), g = uvOf('DOUGONG'); B.quad('atlas', [-v, y - bh, r + .12], [v, y - bh, r + .12], [v, y, r + .12], [-v, y, r + .12], u, W3, .7); B.quad('atlas', [v, y - bh, r - .1], [-v, y - bh, r - .1], [-v, y, r - .1], [v, y, r - .1], u, W3, .45); B.quad('atlas', [-v, y - bh, r - .1], [v, y - bh, r - .1], [v, y - bh, r + .12], [-v, y - bh, r + .12], uvOf('SW_G'), W3, .4); B.quad('atlas', [-v, y, r + .10], [v, y, r + .10], [(r + .10 + sp) * tn, y + dg, r + .10 + sp], [-(r + .10 + sp) * tn, y + dg, r + .10 + sp], [g[0], g[1], GG.lerp(g[0], g[2], Math.min(1, v / 2.6)), g[3]], W3, .5);
    if (GG.SC.dg2a) { const m = Math.max(3, Math.round(2 * v / .62)); for (let j = 0; j < m; j++) GG.inst(B, j & 1 ? 'dg2a' : 'dg2b', -v + (j + .5) * 2 * v / m, y, r + .08, [2 * v / m * .92, 0, 0], [0, dg, 0], [0, 0, sp * 1.5]); } };
  for (let k = 0; k < n; k++) {
    B.push().rotY((k + .5) * 2 * PI / n); GG.column(B, 0, rr, 0, h, .20, { bh: .5 }); GG.column(B, 0, r2 / cs, h + .3, h2, .16, { bh: .45, base: false }); B.pop();
    B.push().rotY(k * 2 * PI / n); band(R, h, .5, .42, k, .32); band(r2, h2, .45, .40, k + 1, .30);
    if (k) { GG.infill(B, k & 1 ? 'w' : 'd', -w + .2, w - .2, R - .02, 0, h - .5, {}); B.push().rotY(PI); GG.infill(B, k & 1 ? 'w' : 'd', -w + .2, w - .2, .10 - R, 0, h - .5, { lite: 1 }); B.pop(); } // 內外兩面
    B.box('paint', -w2 + .1, 5.42, r2 - .08, w2 - .1, h2 - .45, r2 + .04, C(0x8a2519), { f: 'ns', sky: .6 }); near(B, () => { const m = 5, q = (2 * w2 - .36) / m; for (let j = 0; j < m; j++) { const a = -w2 + .18 + j * q; B.box('gold', a + .05, 5.58, r2 + .04, a + q - .05, 5.61, r2 + .055, C(0xd9a040), { f: 'st' }); B.box('gold', a + .05, h2 - .60, r2 + .04, a + q - .05, h2 - .57, r2 + .055, C(0xd9a040), { f: 'sb' }); } });
    B.pop();
  }
  B.grid('coffer', n, 1, (i, j, p) => { const a = (i + .5) / n * PI * 2, r = (rr - .12) * (1 - j); p[0] = r * Math.sin(a); p[1] = h - .04; p[2] = r * Math.cos(a); p[3] = p[0] / .9 + .5; p[4] = p[2] / .9 + .5; p[5] = .5; }, W3, true);
  const rf = { type: 'cuanjian', sides: n, tile: 'Y', major: false, lift: .55, soffit: 1.25, hw: .26, hh: .32, nv: 6, beasts: 3, sp: .26 };
  GG.roof(B, Object.assign({}, rf, { ov: 1.55, Z: R + 1.85, H: 1.42, y: h + .32, fin: .01, Lc: R * .5, cut: r2 + .06 })); GG.roof(B, Object.assign({}, rf, { ov: 1.35, Z: r2 + 1.62, H: 3.1, y: h2 + .30, fin: 1.7, finMat: 'glaze', finCol: 0xe0a030, Lc: r2 * .5 }));
  // 碑：方趺、碑身、碑首
  B.box('marble', -1.15, 0, -.75, 1.15, .72, .75, C(0xdcd7ca), { f: 'nsewt' }); B.box('marble', -1.02, .72, -.62, 1.02, .84, .62, C(0xe8e4d8), { f: 'nsewt' }); B.box('marble', -.72, .84, -.21, .72, 2.72, .21, C(0xe8e4d8), { f: 'nsewt' }); B.box('marble', -.80, 2.72, -.27, .80, 3.42, .27, C(0xdcd7ca), { f: 'nsewtb' }); near(B, () => { for (const s of [1, -1]) { const g = s > 0 ? 's' : 'n', q = (a, b, c, d, e) => B.box('marble', a, b, s > 0 ? .21 : -.21 - e, c, d, s > 0 ? .21 + e : -.21, C(0xd2ccbe), { f: g + 'ewtb' }); q(-.68, .88, -.60, 2.68, .02); q(.60, .88, .68, 2.68, .02); for (let c = 0; c < 7; c++) B.box('paint', -.50 + c * .16, 1.02, s > 0 ? .21 : -.214, -.47 + c * .16, 2.56, s > 0 ? .214 : -.21, C(0x77705f), { f: g }); B.box('gold', -.20, 2.90, s > 0 ? .27 : -.285, .20, 3.26, s > 0 ? .285 : -.27, C(0xc99a3e), { f: g + 'ewtb' }); } });
  for (let k = 1; k < n; k++) { const a = k * 2 * PI / n, X = Math.sin(a), Z = Math.cos(a), ex = Math.abs(X) * .1 + Math.abs(Z) * w, ez = Math.abs(Z) * .1 + Math.abs(X) * w; GG.solid(B, X * R - ex * .92, Z * R - ez * .92, X * R + ex * .92, Z * R + ez * .92, 0, h); } GG.solid(B, -1.15, -.75, 1.15, .75, 0, 3.4); if (name) GG.plaque(B, name, 0, h - .55, R + .42, .9, .2); B.pop(); B.pop(); GG.occupy(x, z, 2 * R + 4, 2 * R + 6);
};

const HX = { tile: 'Y', major: 1, d3: 0, lanterns: false }, GB = { tile: 'Y', major: 0, dg: 0, roof: 'gable', side: 'b', back: 'b', lanterns: false };
const wall = (B, P, h, t, o) => { GG.MAPL && GG.MAPL.push([P, 2.2, 'wall']); for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P[i], [c, d] = P[i + 1]; B.begin((a + c) / 2, (b + d) / 2); GG.wall(B, a, b, c, d, h, t, o); GG.occupy((a + c) / 2, (b + d) / 2, Math.abs(a - c) + 2, Math.abs(b - d) + 2); } };

/* ---------- 壽皇殿 ---------- */
E.shouhuang = function (B) {
  const X = 3.8, h = 1.7, st = (...a) => E.st(B, ...a), H = s => E.H(B, s);
  // 三座寶坊：四柱三間九樓
  for (const [x, z, r] of [[3, -1017.8, 0], [-16.2, -1037.6, PI / 2], [22.5, -1037.6, PI / 2]]) E.pailou(B, x, 0, z, r, { tile: 'Y', w1: 5.4, w2: 4.7, h1: 6.9, h2: 5.55, r: .29, nine: 1, chiS: .66 });
  lion(B, -5.4, -1052, 1, 1.2); lion(B, 11.5, -1052, 0, 1.2);
  // 磚城門三座，琉璃門罩貼在高牆上
  GG.hoodGate(B, { x: 3.0, z: -1058.2, T: 1.7, h: 7.0, lo: 1.2, a: -69.6, b: 69.9, arch: { base: [-10.6, 10.6], bh: 1.15, minor: [[-9.9, -8.1, 3.35], [-3.45, -2.15, 3.35], [2.15, 3.45, 3.35], [8.1, 9.9, 3.35]] }, g: [-5.6, 0, 5.6].map(x => ({ x, w: x ? 2.5 : 2.7, hs: x ? 2.2 : 2.4, X: x ? 1.95 : 2.05, p: 1, plaque: '' })) });
  wall(B, [[-66.8, -1208.8], [-66.8, -1058.2]], 5.6, 1.2); wall(B, [[73.1, -1207.5], [73.1, -1058.2]], 5.6, 1.2); GG.MAPL && GG.MAPL.push([[[-66.8, -1058.2], [73.1, -1058.2]], 2.4, 'wall']);
  // 外院：神廚神庫、井亭
  for (const [x, z, f, W, D, n] of [[-59.9, -1075.2, 'e', 18.1, 6.9, 5], [66.3, -1075.1, 'w', 18.1, 6.9, 5], [-61.6, -1164.1, 'e', 21.2, 5.7, 7], [68.0, -1163.9, 'w', 21.2, 5.7, 7]]) H(Object.assign({}, GB, { x, z, face: f, W, D, n, m: 2, h: 3.6, base: .55, be: .8, ov: .9, rise: 2.7, front: 'wwd', beasts: 3, sp: .24, chi: .8, stairs: [['s', 0, 2.6, {}]] }));
  for (const x of [-49.3, 55.9]) { H(Object.assign({}, HX, { x, z: -1096.4, W: 4.9, D: 4.9, n: 1, m: 1, h: 3.2, base: .5, be: .85, open: 1, front: 'none', back: 'none', side: 'none', dg: .3, r: .17, ov: 1.15, roof: 'cuanjian', rise: 2.9, beasts: 3, sp: .2, ro: { fin: 1.1 }, stairs: [['s', 0, 2, {}]] })); B.begin(x, -1096.4); B.push().move(x, .5, -1096.4); B.cyl('marble', 0, 0, .62, 0, .62, 8, C(0xe2ddd0), { cap: 1 }); B.cyl('paint', 0, .621, .625, 0, .40, 12, C(0x0c0c0c), { cap: 1 }); GG.solid(B, -.6, -.6, .6, .6, 0, .7); B.pop(); }
  // 戟門（壽皇門）：五間廡殿，前後各三出陛
  { const f = (w, r) => [['s', 0, w, { rail: 1 }], ['s', -5.6, r, { rail: 1 }], ['s', 5.6, r, { rail: 1 }]], a = f(4.2, 3); H(Object.assign({}, HX, { x: 3.6, z: -1110, W: 23.6, D: 11.3, n: 5, m: 3, h: 4.9, base: 1.35, be: 1.4, rail: 1, chi: 0, open: 1, front: 'none', back: 'bGG', porchB: 3.4, side: 'b', dg: .6, ov: 1.8, r: .27, roof: 'wudian', rise: 5.0, beasts: 5, sp: .32, chiS: 1.6, plaque: '壽皇門', ps: 1.1, lanterns: true, stairs: a.concat(a.map(q => ['n', q[1], q[2], q[3]])) })); }
  // 內牆
  const iw = P => wall(B, P, 4.6, .95); iw([[-52, -1109.2], [-8.2, -1109.2]]); iw([[15.4, -1109.2], [58.5, -1109.2]]); iw([[-52, -1191.2], [-52, -1109.2]]); iw([[58.5, -1191.2], [58.5, -1109.2]]); iw([[-52, -1191.2], [-41.8, -1191.2]]); iw([[-41.8, -1191.2], [-41.8, -1187.4]]); iw([[-41.8, -1187.4], [-38.3, -1187.4]]); iw([[58.5, -1191.2], [49.6, -1191.2]]); iw([[49.6, -1191.2], [49.6, -1187.4]]); iw([[49.6, -1187.4], [46.2, -1187.4]]);
  for (const [x0, x1] of [[-25.45, -19.4], [27, 33.35]]) iw([[x0, -1187.4], [x1, -1187.4]]); // 山殿與大殿之間
  for (const x of [-43.4, 50.8]) { iw([[x, -1120.9], [x, -1116.9]]); GG.gate(B, { x, z: -1115.4, w: 3, d: 1.3, h: 4.2, ow: 1.5, rot: x < 0 ? PI / 2 : -PI / 2 }); iw([[x, -1113.9], [x, -1109.2]]); }
  // 東西配殿、碑亭、燎爐
  for (const s of [-1, 1]) { H(Object.assign({}, HX, { x: s < 0 ? -46.3 : 53.9, z: -1133.1, face: s < 0 ? 'e' : 'w', W: 23.8, D: 10.8, n: 5, m: 3, h: 4.4, base: 1.0, be: 1.1, porch: 1.9, dg: .48, ov: 1.6, r: .24, roof: 'xieshan', rise: 4.6, front: 'wdd', back: 'b', side: 'b', beasts: 5, sp: .3, chiS: 1.4, stairs: [['s', 0, 4.2, {}]] })); E.octaStele(B, s < 0 ? -32 : 39.8, -1158.5, 5.3); E.burner(B, s < 0 ? -22.5 : 30.1, -1124.6, 2.4);
    H(Object.assign({}, HX, { x: s < 0 ? -31.9 : 39.8, z: -1181.5, W: 12.9, D: 11.7, n: 3, m: 3, h: 4.3, base: 1.0, be: 1.0, porch: 1.7, dg: .5, ov: 1.6, r: .24, roof: 'xieshan', rise: 4.7, front: 'wd', back: 'b', side: 'b', beasts: 5, sp: .3, chiS: 1.4, plaque: s < 0 ? '綿禧殿' : '衍慶殿', ps: 1, stairs: [['s', 0, 3.6, {}]] })); }
  // 大殿：重檐廡殿九間，月臺三面出陛
  GG.terrace(B, [[X - 26.7, -1194, X + 26.7, -1167.2], [X - 18, -1167.2, X + 18, -1151.1]], 0, h, { chi: false, brick: .8, gaps: [[X - 2.1, -1152, X + 2.1, -1150], [X - 7.4, -1152, X - 4.2, -1150], [X + 4.2, -1152, X + 7.4, -1150], [X - 19, -1160.8, X - 17, -1157], [X + 17, -1160.8, X + 19, -1157]] });
  st(X, -1151.1, 4.2, 0, h, { dragon: 1.4 }); for (const q of [-1, 1]) { st(X + q * 5.8, -1151.1, 3.2, 0, h); st(X + q * 18, -1158.9, 3.8, q * PI / 2, h); }
  H(Object.assign({}, HX, { x: X, z: -1181.4, y: h, W: 46.2, D: 20.4, n: 9, m: 5, h: 5.7, base: .45, be: 1.35, dg: .8, ov: 2.8, roof: 'wudian', rise: 7.4, dbl: { d: 2.4, h: 9.6, dg: .85, sH: 2.4 }, front: 'wddd', side: 'b', back: 'b', beasts: 9, sp: .38, chiS: 2.3, plaque: '壽皇殿', ps: 1.6, lanterns: true, stairs: [['s', 0, 9, { cheek: 0 }]] }));
  // 北牆根下的長房
  H(Object.assign({}, GB, { x: -98.7, z: -1202.9, W: 59.6, D: 9.2, n: 17, m: 2, h: 3.9, base: .5, be: .8, ov: 1.0, porch: 1.5, rise: 3.5, front: 'wdw', beasts: 3, sp: .26, chi: .9, stairs: [['s', 0, 3, {}]] })); H(Object.assign({}, GB, { x: 102.8, z: -1201, W: 52.4, D: 8.6, n: 15, m: 2, h: 3.9, base: .5, be: .8, ov: 1.0, porch: 1.5, rise: 3.3, front: 'wdw', beasts: 3, sp: .26, chi: .9, stairs: [['s', 0, 3, {}]] }));
};

/* ---------- 集祥閣（東）、興慶閣（西）：磚臺上的方閣 ---------- */
E.brickTower = function (B, x, z, name) {
  const Q = 6.3, H0 = 3.9, w = 2.2, hs = 1.75; B.begin(x, z);
  GG.fort(B, [[x - Q, z - Q, x + Q, z + Q]], H0, { mat: 'brick', col: 0xe4e0d6, bt: .22, foot: .5, holes: [{ f: 's', at: z + Q, c: x, w, hs }], par: () => ({ h: .62 }) }); B.push().move(x, 0, z + Q); GG.vault(B, 0, w, hs, -1.5, .02); GG.gateLeaves(B, 0, w, hs + w * .22, -.9); B.box('plaster', -w / 2 - .2, 0, -1.6, w / 2 + .2, hs + w / 2 + .3, -1.5, C(0x1c1512), { f: 's', sky: .3 }); B.pop();
  E.H(B, Object.assign({}, HX, { x, z, y: H0, W: 8.6, D: 8.6, n: 3, m: 3, h: 3.9, base: .3, be: .5, dg: .45, ov: 2.0, r: .2, roof: 'cuanjian', rise: 5.0, beasts: 5, sp: .26, front: 'wd', back: 'wd', side: 'wd', ro: { fin: 1.9 }, plaque: name, ps: .95, stairs: [] })); GG.occupy(x, z, 16, 16);
};

/* ---------- 觀德殿：園東北的一路院落；其東為護國忠義廟 ---------- */
E.guande = function (B) {
  const H = s => E.H(B, s), W0 = 129.9, W1 = 183.2, cw = P => wall(B, P, 4.3, .9), GH = Object.assign({}, GB, { h: 3.7, base: .6, be: .8, ov: .95, rise: 3.0, beasts: 3, sp: .24, chi: .85 });
  GG.glazeGate(B, { x: 156.6, z: -1003.2, rot: 0, w: 2.9, p: 1.25, h: 3.4, fill: 53.3, fh: 4.3, plaque: '' }); GG.MAPL && GG.MAPL.push([[[W0, -1003.2], [W1, -1003.2]], 2.2, 'wall']);
  cw([[W0, -1107.5], [W0, -1003.2]]); cw([[W1, -1107.5], [W1, -1003.2]]); cw([[W0, -1107.5], [W1, -1107.5]]); cw([[W0, -1026], [147.4, -1026]]); cw([[166, -1026], [W1, -1026]]);
  for (const s of [-1, 1]) { const x = 157.1 + s * 19.6, a = 157.1 + s * 12.4, b = s < 0 ? W0 : W1; cw([[a, -1057.8], [x - s * 1.5, -1057.8]]); GG.gate(B, { x, z: -1057.8, w: 3, d: 1.3, h: 4.0, ow: 1.5 }); cw([[x + s * 1.5, -1057.8], [b, -1057.8]]); }
  H(Object.assign({}, GB, { x: 156.7, z: -1026, W: 18.6, D: 8.2, n: 5, m: 2, h: 4.1, base: .7, be: 1, open: 1, front: 'none', back: 'bbG', porchB: 2.8, ov: 1.2, rise: 3.6, r: .22, beasts: 5, sp: .26, chi: 1.05, plaque: '觀德門', ps: 1, lanterns: true, stairs: [['s', 0, 4.4, {}], ['n', 0, 4.4, {}]] }));
  H(Object.assign({}, HX, { x: 157.1, z: -1058, W: 24.8, D: 13.6, n: 5, m: 4, h: 4.8, base: 1.0, be: 1.2, porch: 2.2, dg: .55, ov: 1.8, r: .27, roof: 'xieshan', rise: 5.4, front: 'wdd', back: 'bbd', side: 'b', beasts: 5, sp: .32, chiS: 1.6, plaque: '觀德殿', ps: 1.15, lanterns: true, stairs: [['s', 0, 5, {}], ['n', 0, 3.4, {}]] }));
  for (const [x, f] of [[138, 'e'], [175.4, 'w']]) H(Object.assign({}, GH, { x, z: -1039.1, face: f, W: 11.2, D: 7.0, n: 3, m: 2, porch: 1.5, front: 'wd', stairs: [['s', 0, 2.8, {}]] }));
  H(Object.assign({}, GH, { x: 156.9, z: -1078.4, W: 24.8, D: 8.6, n: 7, m: 2, tile: 'X', porch: 1.6, front: 'wdd', rise: 3.3, stairs: [['s', 0, 3.4, {}]] }));
  // 護國忠義廟
  GG.glazeGate(B, { x: 198.3, z: -1003.4, rot: 0, w: 2.2, p: 1.0, h: 2.9, fill: 30.0, fh: 3.7, plaque: '' }); wall(B, [[213.2, -1003.4], [215.2, -1003.4]], 3.7, .8); wall(B, [[W1, -1023.2], [195.4, -1023.2]], 3.7, .8); wall(B, [[205, -1023.2], [215.2, -1023.2]], 3.7, .8); GG.MAPL && GG.MAPL.push([[[W1, -1003.4], [215.2, -1003.4]], 2.2, 'wall']);
  H(Object.assign({}, GH, { x: 200.2, z: -1023.6, W: 9.6, D: 7.4, n: 3, m: 2, h: 3.9, porch: 1.6, front: 'wd', rise: 3.2, stairs: [['s', 0, 2.8, {}]] })); H(Object.assign({}, GH, { x: 189, z: -1012, face: 'e', W: 8.4, D: 5.2, n: 3, m: 1, h: 3.2, rise: 2.4, front: 'wd', stairs: [['s', 0, 2, {}]] })); H(Object.assign({}, GH, { x: 209.6, z: -1012, face: 'w', W: 8.4, D: 5.2, n: 3, m: 1, h: 3.2, rise: 2.4, front: 'wd', stairs: [['s', 0, 2, {}]] })); H(Object.assign({}, GH, { x: 201.4, z: -1037, W: 8.4, D: 5.4, n: 3, m: 1, tile: 'X', h: 3.2, rise: 2.4, front: 'wd', stairs: [['s', 0, 2, {}]] }));
};

/* ---------- 園牆與山左裡門、山右裡門 ---------- */
E.parkWalls = function (B) {
  const w = P => wall(B, P, 4.2, .9);
  w([[-212.2, -1210.2], [-212.2, -953.2], [-207.2, -948.4], [-205.6, -945.2]]); w([[-205.6, -926.6], [-206.6, -922.8], [-211.4, -917.6], [-211.4, -699], [-208.6, -694.6], [-208.6, -684.8]]); w([[215.4, -1206.2], [215.2, -956.6], [210.9, -951.8], [209.3, -948.9]]); w([[209.3, -930.1], [211.4, -926.9], [216.2, -920.6], [215.6, -866], [213.9, -760], [213.9, -702], [212.2, -697], [212.2, -687.2]]);
  w([[-212.2, -1210.2], [215.4, -1206.2]]); w([[-208.6, -684.8], [-10, -685.8]]); w([[11.2, -685.9], [212.2, -687.2]]);
  for (const x of [-30.2, 30.7]) E.H(B, Object.assign({}, GB, { x, z: -692.5, W: 18.2, D: 6.8, n: 5, m: 2, h: 3.5, base: .45, be: .7, ov: .9, porch: 1.3, rise: 2.7, tile: 'X', front: 'wwd', face: 'n', beasts: 0, chi: .7, stairs: [['s', 0, 2.6, {}]] })); // 門內兩側值房
  for (const s of [-1, 1]) E.H(B, Object.assign({}, HX, { x: s < 0 ? -205.6 : 209.3, z: s < 0 ? -935.9 : -939.5, face: s < 0 ? 'w' : 'e', W: 18.4, D: 8.8, n: 5, m: 2, h: 4.3, base: .6, be: 1.0, open: 1, front: 'none', back: 'bbG', porchB: 3, side: 'b', dg: .45, ov: 1.55, r: .23, roof: 'xieshan', rise: 4.2, beasts: 3, sp: .3, chiS: 1.25, plaque: s < 0 ? '山右裡門' : '山左裡門', ps: 1, lanterns: true, stairs: [['s', 0, 4.4, {}], ['n', 0, 4.4, {}]] }));
};
})();
