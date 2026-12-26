/* 紫禁城 · gaoxuan：大高玄殿。景山西側的皇家道觀，自南而北：牌樓三座與習禮亭一對、琉璃門兩道、大高玄門、鐘鼓樓、
   大高玄殿、九天應元雷壇、乾元閣。平面與屋頂大小量自衛星影像，乾元閣各層高度由修繕後的照片反算；
   習禮亭與東西牌樓已在 1956 至 1960 年間拆去，照 1890 年前後的舊照片復原 */
(function () {
'use strict';
const GG = window.GG, E = GG.build = GG.build || {}, C = GG.C, PI = Math.PI, W3 = [255, 255, 255], lerp = GG.lerp, uvOf = n => GG.AT[n].uv;
const near = (B, f) => { const l = B.lod; B.lod = 1; B.lastKey = ''; f(); B.lod = l; B.lastKey = ''; };
const X0 = -298.6, WL = -325.8, WR = -269.9, zF = -649.4, zP = -675.6, PX = 26.2; // 中軸；東西院牆；前院南牆；東西牌樓中心與距中軸
GG.PARKPAVE.push([WL + .4, -918.8, WR - .4, -689], [X0 - PX, -689, X0 + PX, zF]);
GG.WAYS.push([X0 - 2.7, -770.4, X0 + 2.7, -733, 1.8], [X0 - 1.6, -718.8, X0 + 1.6, -704.4, 1.6], [X0 - 1.6, -701.6, X0 + 1.6, -690, 1.6], [X0 - 1.6, -687.9, X0 + 1.6, zF + .6, 1.8], [X0 - 2.7, -839.2, X0 + 2.7, -805.4, 1.8], [X0 - 2.7, -899.2, X0 + 2.7, -869, 1.8]);

const wall = (B, P, h, t, o) => { GG.MAPL && GG.MAPL.push([P, 2.2, 'wall']); for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P[i], [c, d] = P[i + 1]; B.begin((a + c) / 2, (b + d) / 2); GG.wall(B, a, b, c, d, h, t, o); GG.occupy((a + c) / 2, (b + d) / 2, Math.abs(a - c) + 2, Math.abs(b - d) + 2); } };

/* 牌樓下的木柵欄：兩側間常閉，明間兩扇向內推開 */
function palisade(B, x, z, rot, w1, w2) {
  const col = C(0x6d2a20), H = 2.45, n = w => Math.max(4, Math.round(w / .17));
  B.begin(x, z); B.push().move(x, 0, z).rotY(rot);
  const leaf = w => { for (const y of [.30, 1.28, 2.14]) B.box('paint', 0, y, -.035, w, y + .10, .035, col, { f: 'nstb', sky: .8 }); for (const u of [.045, w - .045]) B.box('paint', u - .045, .05, -.05, u + .045, H, .05, col, { f: 'nsewt', sky: .8 }); const k = n(w); for (let i = 1; i < k; i++) { const u = i * w / k; B.box('paint', u - .022, .12, -.022, u + .022, H - .08, .022, col, { f: 'nsewt', sky: .8 }); } };
  for (const s of [-1, 1]) { const a = w1 / 2 + .46, b = w1 / 2 + w2 - .46, m = (b - a) / 2; for (const q of [0, 1]) { B.push().move(s > 0 ? a + q * m : -b + q * m, 0, 0); leaf(m); B.pop(); } GG.solid(B, s > 0 ? a : -b, -.08, s > 0 ? b : -a, .08, 0, H);
    const W = w1 / 2 - .5; B.push().move(s * (w1 / 2 - .46), 0, -.06).rotY(s > 0 ? PI * .54 : PI * .46); leaf(W); B.pop(); GG.solid(B, s * (w1 / 2 - .46) - .1, -W, s * (w1 / 2 - .46) + .1, 0, 0, H); }
  B.pop();
}

/* 習禮亭：十字折角平面，三重檐。下兩層隨柱網折轉，頂上十字脊、四面山花、中立寶頂 */
E.xiliting = function (B, x, z) {
  const b0 = .45, p = 1.7, c = 3.6, a = 5.2, h1 = 2.92, tk = { hw: .16, hh: .21, pitch: .27 }, red = C(0x7a2118), t = 1.05;
  GG.terrace(B, [[x - a - t, z - p - t, x + a + t, z + p + t], [x - c - t, z + p + t, x + c + t, z + c + t], [x - c - t, z - c - t, x + c + t, z - p - t], [x - p - t, z + c + t, x + p + t, z + a + t], [x - p - t, z - a - t, x + p + t, z - c - t]], 0, b0, { chi: false, rail: false });
  for (let k = 0; k < 4; k++) { B.begin(x, z); B.push().move(x, 0, z).rotY(k * PI / 2); GG.stairs(B, 0, a + t, 2.2, b0, {}); B.pop(); }
  B.begin(x, z); B.push().move(x, b0, z);
  E.foldLow(B, Object.assign({ p, c, a, h: h1, bh: .42, dg: .42, r: .17, ov: 1.3, d: 1.72, H: .95, y: h1 + .44, major: 0, beam: 'XUAN' }, tk));
  // 二層：退進一步，屋面一路升到上層檐下
  const s = .3, p2 = p - s, c2 = c - s, a2 = a - s, h2 = 4.36, dg2 = .40; B.box('paint', -c2 + .1, 3.6, -c2 + .1, c2 - .1, 5.6, c2 - .1, red, { f: 'nsew', sky: .5 }); for (let k = 0; k < 4; k++) { B.push().rotY(k * PI / 2); B.box('paint', -p2 + .1, 3.6, 0, p2 - .1, 5.4, a2 - .1, red, { f: 'sew', sky: .5 }); B.pop(); }
  { const P = [], ov = 1.12, R = Object.assign({ type: 'fold', ov, d: 1.98, H: 1.72, y: h2 + dg2 + .02, Lc: .9, vL: .8, tile: 'Y', lift: .26, out: .12, th: .28, beasts: 3, sp: .14, bs: .17, soffit: ov - .06, nu: 10, nv: 9, cornerChi: .42, luCol: 0x9a6a34 }, tk); [[1, 0], [0, -1], [-1, 0], [0, 1]].forEach(([ux, uz]) => { const m = [-uz, ux]; for (const [q, r] of [[-p2, a2], [p2, a2], [p2, c2], [c2, c2], [c2, p2]]) P.push([ux * q + m[0] * r, uz * q + m[1] * r]); }); R.P = P; R.A = p2 + ov; R.Z = a2 + ov;
    E.foldBand(B, { p: p2, c: c2, a: [a2, a2, a2, a2], h: h2, bh: .24, dg: dg2, r: .15, beam: 'XUAN', d3: 0, gap: GG.eaveGap(R, h2 + dg2, ov) }); GG.roof(B, R); }
  // 上層：方身四柱，十字脊
  const q = 2.75, h3 = 6.42, dg3 = .44, W = 2 * q, R3 = Object.assign({ type: 'cross', P0: q, C0: q, as: [q, q, q, q], w: 0, tg: 2.0, ov: 1.25, Z: q + 1.25, H: 2.72, y: h3 + dg3 + .02, tile: 'Y', lift: .24, out: .13, rh: .34, rw: .23, chi: .92, beasts: 3, sp: .17, bs: .21, soffit: 1.1, th: .28, nu: 11, nv: 8 }, tk);
  B.box('paint', -q + .08, 5.2, -q + .08, q - .08, h3 + dg3 + .9, q - .08, red, { f: 'nsew', sky: .5 });
  GG.entablature(B, W, W, h3, { bh: .40, dg: dg3, d3: 0, beam: 'XUAN', xs: [-q, q], zs: [-q, q], major: 0, r: .15, gap: GG.eaveGap(Object.assign({}, R3, { A: R3.Z }), h3 + dg3, 1.25) }); GG.roof(B, R3);
  B.lathe('metal', 0, R3.y + R3.H, 0, [[.38, -.10], [.40, .10], [.31, .22], [.27, .36], [.33, .43], [.33, .50], [.22, .56], [.20, .62], [.29, .72], [.335, .86], [.32, 1.00], [.23, 1.13], [.09, 1.20], [0, 1.21]], 16, C(0xe0a838), { sky: 1 });
  B.pop(); GG.occupy(x, z, 13.4, 13.4); GG.MAPR && GG.MAPR(x, z, 2 * a, 2 * a);
};

/* 一圈分面：把圓周切成 m 份，逐份以 +z 朝外作畫 */
const around = (B, m, f) => { for (let k = 0; k < m; k++) { B.push().rotY((k + .5) * 2 * PI / m); f(k); B.pop(); } };

/* 乾元閣：下層坤貞宇方形，黃琉璃腰檐；上層乾元閣圓形，環廊八柱，朱漆如意頭掛檐板，藍琉璃圓攢尖 */
E.qianyuan = function (B, x, z) {
  const b0 = 1.0, Q = 8.05, W = 13.2, red = C(0x9a2a20), yF = 9.35, r1 = 4.86, r2 = 5.36, rc = 5.12, ri = 3.95, n = 8, m = 32, h2 = yF + 3.28;
  GG.terrace(B, [[x - Q, z - Q, x + Q, z + Q]], 0, b0, { chi: false, brick: .7, gaps: [[x - 1.9, z + Q - .6, x + 1.9, z + Q + .5]] }); E.st(B, x, z + Q, 3.8, 0, b0);
  E.H(B, { x, z, y: b0, W, D: W, n: 3, m: 3, h: 3.5, base: .22, be: .7, dg: .46, ov: 1.95, r: .24, major: 1, d3: 0, tile: 'Y', roof: 'skirt', rise: 2.75, ro: { d: 4.35, H: 2.75, lu: 2, luCol: 0x8f6a3c }, front: 'dd', back: 'b', side: 'b', beasts: 5, sp: .27, chiS: 1.2, plaque: '坤貞宇', ps: .95, lanterns: false, stairs: [['s', 0, 5, { cheek: 0 }]] });
  B.begin(x, z); B.push().move(x, 0, z);
  const seg = (r, y0, y1, nm, k, div, dz, sk) => { const w = r * Math.tan(PI / m), u = uvOf(nm), a = lerp(u[0], u[2], (k % div) / div), b = lerp(u[0], u[2], (k % div + 1) / div), w1 = (r + dz) * Math.tan(PI / m); B.quad('atlas', [-w, y0, r], [w, y0, r], [w1, y1, r + dz], [-w1, y1, r + dz], [a, u[1], b, u[3]], W3, sk); };
  // 斗栱一圈承平座
  B.cyl('paint', 0, 6.6, 8.0, 0, r1 - .06, 40, C(0x2f5f50), { sky: .45 }); around(B, m, k => { seg(r1 - .04, 7.30, 7.72, k & 4 ? 'XUAN_A' : 'XUAN_B', k, 4, 0, .5); seg(r1 - .02, 7.72, 8.30, 'DOUGONG', k, 4, .30, .5); if (GG.SC.dg2a) GG.inst(B, k & 1 ? 'dg2a' : 'dg2b', 0, 7.72, r1, [.86, 0, 0], [0, .56, 0], [0, 0, .62]); });
  // 掛檐板與如意頭
  B.cyl('paint', 0, 8.30, yF, 0, r2, 48, red, { sky: .8 }); B.grid('paint', 48, 1, (i, j, o) => { const t = i / 48 * 2 * PI, r = lerp(r2, r1, j); o[0] = r * Math.sin(t); o[1] = 8.30; o[2] = r * Math.cos(t); o[3] = o[0]; o[4] = o[2]; o[5] = .35; }, C(0x5a1f18), false);
  B.cyl('paint', 0, yF - .10, yF + .02, 0, r2 + .05, 48, C(0xd8c8a4), { sky: .85 });
  near(B, () => { const g = C(0xd9a648), N = 44, w = r2 * Math.tan(PI / N); for (let k = 0; k < N; k++) { B.push().rotY(k * 2 * PI / N).move(0, 0, r2 + .012); const y = 8.34; B.poly && 0; for (const [u, v, r] of [[0, .30, .115], [-w * .52, .17, .085], [w * .52, .17, .085]]) B.ball('gold', u, y + v, 0, r, r * .92, .028, g, 8, 5); B.box('gold', -w, y + .02, -.01, w, y + .05, .016, g, { f: 'stb' }); B.pop(); } });
  // 平座地面、八柱、額枋雀替
  B.grid('paint', 48, 1, (i, j, o) => { const t = i / 48 * 2 * PI, r = lerp(ri - .1, r2, j); o[0] = r * Math.sin(t); o[1] = yF + .02; o[2] = r * Math.cos(t); o[3] = o[0]; o[4] = o[2]; o[5] = .7; }, C(0x8d8378), false);
  B.cyl('paint', 0, h2 - .5, h2 + .6, 0, ri + .3, 40, C(0x23453c), { sky: .4 });
  around(B, m, k => { const u = k & 4 ? 'XUAN_A' : 'XUAN_B'; seg(rc + .09, h2 - .42, h2, u, k, 4, 0, .62); { const r = rc - .09, w = r * Math.tan(PI / m), v = uvOf(u); B.quad('atlas', [w, h2 - .42, r], [-w, h2 - .42, r], [-w, h2, r], [w, h2, r], [v[0], v[1], lerp(v[0], v[2], .25), v[3]], W3, .4); const w2 = (rc + .09) * Math.tan(PI / m); B.quad('atlas', [-w, h2 - .42, r], [w, h2 - .42, r], [w2, h2 - .42, rc + .09], [-w2, h2 - .42, rc + .09], uvOf('SW_G'), W3, .4); } seg(rc + .06, h2, h2 + .44, 'DOUGONG', k, 4, .30, .5); if (GG.SC.dg2a) GG.inst(B, k & 1 ? 'dg2a' : 'dg2b', 0, h2, rc + .06, [.90, 0, 0], [0, .42, 0], [0, 0, .5]); });
  for (let k = 0; k < n; k++) { B.push().rotY((k + .5) * 2 * PI / n); GG.column(B, 0, rc, yF, h2, .145, { bh: .42, plinth: false }); // 廊柱與兩側雀替
    for (const s of [-1, 1]) { B.push().move(0, 0, rc).rotY(s * PI / n * .55); const u = uvOf('QUETI'), U = s > 0 ? u : [u[2], u[1], u[0], u[3]], a = s > 0 ? .10 : -1.15, b = s > 0 ? 1.15 : -.10, V = [U[2], U[1], U[0], U[3]]; B.quad('atlas', [a, h2 - .95, .04], [b, h2 - .95, .04], [b, h2 - .42, .04], [a, h2 - .42, .04], U, [255, 240, 214], .7); B.quad('atlas', [b, h2 - .95, -.04], [a, h2 - .95, -.04], [a, h2 - .42, -.04], [b, h2 - .42, -.04], V, [255, 240, 214], .45); B.pop(); } B.pop();
    B.push().rotY((k + .5) * 2 * PI / n); GG.column(B, 0, ri / Math.cos(PI / n) - .02, yF, h2 + .3, .16, { bh: .40, plinth: false }); B.pop();
    B.push().rotY(k * 2 * PI / n); const w = ri * Math.tan(PI / n) - .12; GG.infill(B, 'd', -w, w, ri, yF + .02, h2 - .55, {}); B.box('paint', -w, h2 - .55, ri - .1, w, h2 + .3, ri + .04, C(0x7e241a), { f: 's', sky: .45 }); B.pop(); }
  // 欄杆：望柱、尋杖、藍地花板
  around(B, m, k => { const r = r2 - .14, w = r * Math.tan(PI / m); B.box('paint', w - .05, yF, r - .05, w + .05, yF + 1.0, r + .05, red, { f: 'nsewt', sky: .8 }); for (const [y, t] of [[.86, .045], [.52, .035], [.08, .035]]) B.box('paint', -w, yF + y - t, r - t, w, yF + y + t, r + t, red, { f: 'nstb', sky: .8 }); B.box('paint', -w + .04, yF + .14, r - .015, w - .04, yF + .46, r + .015, C(0xe6dfcb), { f: 'ns', sky: .8 }); near(B, () => { B.box('paint', -w + .10, yF + .20, r - .022, w - .10, yF + .40, r + .022, C(0x2c69a4), { f: 'ns', sky: .8 }); B.box('paint', -.05, yF + .55, r - .03, .05, yF + .82, r + .03, C(0x2f7d62), { f: 'nsew', sky: .8 }); }); });
  const R = { type: 'cuanjian', ov: 1.15, sides: 40, Z: 6.32, H: 4.25, y: h2 + .46, tile: 'B', fin: .01, soffit: 2.3, nv: 10, pitch: .3, th: .30 }; GG.roof(B, R);
  // 寶頂：石色束腰座、藍頸、鎏金圓珠
  { const y = R.y + R.H - .22, L = (pr, c, mt) => B.lathe(mt || 'glaze', 0, y, 0, pr, 24, C(c), { sky: .95 }); L([[.86, -.10], [.80, .06], [.58, .18], [.50, .34], [.56, .44], [.52, .54]], 0xd9c79a); L([[.52, .54], [.44, .60], [.42, .74], [.52, .84], [.50, .92], [.42, .98]], 0x2c4f73); L([[.42, .98], [.50, 1.06], [.60, 1.24], [.64, 1.46], [.60, 1.70], [.46, 1.92], [.24, 2.06], [0, 2.10]], 0xe6b65a, 'metal'); }
  GG.plaque(B, '乾元閣', 0, h2 - .98, ri + .325, .86, .2);
  B.pop(); GG.occupy(x, z, 19, 19);
};

E.gaoxuan = function (B) {
  const HX = { tile: 'Y', major: 1, d3: 0, lanterns: false }, H = s => E.H(B, s), st = (...a) => E.st(B, ...a), hw = P => wall(B, P, 4.5, .9), lw = P => wall(B, P, 2.15, .8);
  // 前院：三座四柱九樓牌樓，柱腳深埋、不施戧柱
  const PL = { tile: 'Y', w1: 5.5, w2: 4.6, h1: 6.55, h2: 5.75, r: .29, nine: 1, chiS: .66, strut: 0, up: 1, lion: 1 }, pw = 5.5 / 2 + 4.6 + .46;
  for (const [x, z, r, a, b, f] of [[X0 - PX, zP, -PI / 2, '弘佑天民', '太極仙林', 1], [X0 + PX, zP, PI / 2, '孔綏皇祚', '先天明境', 1], [X0, zF, 0, '乾元資始', '大德曰生', 0]]) { E.pailou(B, x, 0, z, r, Object.assign({}, PL, { name: a, back: b })); if (f) palisade(B, x, z, r, 5.5, 4.6); }
  for (const s of [-1, 1]) { const x = X0 + s * PX; lw([[x, -688.3], [x, zP - pw]]); lw([[x, zP + pw], [x, zF], [X0 + s * pw, zF]]); E.xiliting(B, X0 + s * 15.6, -659.4); }
  // 第一道琉璃門：高牆上三座券門，門罩貼牆
  for (const [k, a, b] of [[-1, WL - X0, -6.6], [0, -6.6, 6.6], [1, 6.6, WR - X0]]) { const c = k * 13.2; GG.hoodGate(B, { x: X0 + c, z: -689, T: 1.35, h: 6.2, lo: 1.2, a: a - c, b: b - c, arch: { base: [-2.8, 2.8], bh: 1.1, minor: [] }, g: [{ x: 0, w: 2.6, hs: 1.95, X: 1.95, p: 1, plaque: '' }] }); }
  GG.MAPL && GG.MAPL.push([[[WL, -689], [WR, -689]], 2.4, 'wall']); GG.occupy(X0, -689, 58, 3.4);
  // 第二道：三座琉璃花門
  GG.glazeGate(B, { x: X0, z: -703, rot: 0, w: 2.7, p: 1.05, h: 3.5, fill: 22.6, fh: 4.2, plaque: '' }); for (const s of [-1, 1]) { GG.glazeGate(B, { x: X0 + s * 13.2, z: -703, rot: 0, w: 2.0, p: .85, h: 2.95, plaque: '' }); wall(B, [[s < 0 ? WL : WR, -703], [X0 + s * 15.02, -703]], 4.2, .9); } GG.MAPL && GG.MAPL.push([[[X0 - 12, -703], [X0 + 12, -703]], 2.2, 'wall']);
  // 外圍高牆
  hw([[WL, -919.2], [WL, -689]]); hw([[WR, -919.2], [WR, -689]]); hw([[WL, -919.2], [WR, -919.2]]);
  // 門前院：東西隔牆、值房、旗杆
  for (const s of [-1, 1]) { const x = X0 + s * 19.5; wall(B, [[x, -725.6], [x, -715.4]], 3.8, .8); GG.gate(B, { x, z: -714, w: 2.8, d: 1.2, h: 3.9, ow: 1.4, rot: s < 0 ? PI / 2 : -PI / 2 }); wall(B, [[x, -712.6], [x, -703.4]], 3.8, .8);
    H({ x: X0 + s * 24.0, z: -714.4, face: s < 0 ? 'e' : 'w', W: 15.6, D: 4.0, n: 5, m: 1, tile: 'X', major: 0, dg: 0, roof: 'gable', h: 2.9, base: .4, be: .5, ov: .55, rise: 1.9, side: 'b', back: 'b', front: 'wwd', beasts: 0, sp: .2, chi: .6, lanterns: false, stairs: [['s', 0, 2, {}]] });
    B.begin(X0 + s * 11.6, -720.6); B.push().move(X0 + s * 11.6, 0, -720.6); const mb = C(0xddd7c9); B.box('marble', -.75, 0, -.75, .75, .28, .75, mb, { f: 'nsewt' }); for (const u of [-1, 1]) B.box('marble', u * .34 - .13, .28, -.26, u * .34 + .13, 1.9, .26, mb, { f: 'nsewt' }); B.cyl('paint', 0, .28, 12.6, 0, .15, 12, red0, { r1: .10, sky: .85 }); B.lathe('metal', 0, 12.6, 0, [[.10, 0], [.15, .05], [.10, .12], [.17, .24], [.16, .36], [.06, .46], [0, .48]], 12, C(0xe6b45a), { sky: 1 }); GG.solid(B, -.6, -.4, .6, .4, 0, 3); B.pop(); GG.occupy(X0 + s * 11.6, -720.6, 2, 2);
    // 大高玄門兩側的牆與旁門
    wall(B, [[s < 0 ? WL : WR, -726], [X0 + s * 14.0, -726]], 4.2, .9); GG.gate(B, { x: X0 + s * 12.6, z: -726, w: 2.8, d: 1.3, h: 4.2, ow: 1.5 }); wall(B, [[X0 + s * 11.2, -726], [X0 + s * 6.7, -726]], 4.2, .9);
    // 鐘樓在東、鼓樓在西
    E.tower(B, { x: X0 + s * 21.3, z: -743.6, tile: 'Y', major: 0, dg: .32, beasts: 3, chiS: .95, sp: .24, r: .19 }, [{ W: 8.0, D: 8.4, n: 3, m: 3, h: 4.0, base: .7, be: .8, ov: 1.45, roof: 'skirt', ro: { d: 2.1, H: 1.4 }, rise: 1.4, front: 'bd', back: 'b', side: 'b', plaque: s < 0 ? '鼓樓' : '鐘樓', ps: .85, stairs: [['s', 0, 2.6, {}]] }, { y: 6.2, W: 6.7, D: 7.1, n: 3, m: 3, h: 2.75, ov: 1.35, roof: 'xieshan', rise: 3.1, front: 'w', back: 'w', side: 'w' }]); GG.occupy(X0 + s * 21.3, -743.6, 11.4, 12);
    // 四座配殿，綠琉璃
    const PD = { tile: 'G', major: 0, d3: 0, lanterns: false, face: s < 0 ? 'e' : 'w', h: 3.9, base: .8, be: .95, porch: 1.7, dg: .4, ov: 1.35, r: .22, roof: 'xieshan', back: 'b', side: 'b', beasts: 5, sp: .27, chiS: 1.15, ps: .95 };
    H(Object.assign({}, PD, { x: X0 + s * 21.4, z: -762, W: 20.4, D: 7.7, n: 5, m: 2, rise: 3.6, front: 'wdd', plaque: s < 0 ? '闡玄殿' : '演奧殿', stairs: [['s', 0, 4, {}]] }));
    H(Object.assign({}, PD, { x: X0 + s * 21.2, z: -826.4, W: 30.0, D: 7.5, n: 7, m: 2, rise: 3.5, front: 'wdd', plaque: s < 0 ? '天乙之殿' : '湧明之殿', stairs: [['s', 0, 4, {}]] })); }
  // 大高玄門
  H(Object.assign({}, HX, { x: X0, z: -726, W: 13.6, D: 8.8, n: 3, m: 2, h: 4.5, base: 1.0, be: 1.2, open: 1, front: 'none', back: 'GG', porchB: 3, side: 'b', dg: .5, ov: 1.7, r: .25, roof: 'xieshan', rise: 4.3, beasts: 5, sp: .3, chiS: 1.4, plaque: '大高玄門', ps: 1, lanterns: true, stairs: [['s', 0, 9.6, { rail: 1 }], ['n', 0, 9.6, { rail: 1 }]] }));
  // 大高玄殿：七間重檐廡殿，前出月臺，三出陛
  { const h = 1.45, zf = -778.4, zy = -770.8; GG.terrace(B, [[X0 - 20.7, -802.8, X0 + 20.7, zf], [X0 - 9.7, zf, X0 + 9.7, zy]], 0, h, { chi: false, brick: .8, gaps: [[X0 - 2.0, zy - .6, X0 + 2.0, zy + .6], [X0 - 7.2, zy - .6, X0 - 4.4, zy + .6], [X0 + 4.4, zy - .6, X0 + 7.2, zy + .6], [X0 - 1.9, -803.4, X0 + 1.9, -802.2]] });
    st(X0, zy, 3.8, 0, h, { dragon: 1.3 }); for (const q of [-1, 1]) st(X0 + q * 5.8, zy, 2.6, 0, h); st(X0, -802.8, 3.6, PI, h);
    H(Object.assign({}, HX, { x: X0, z: -790.6, y: h, W: 37.4, D: 20.0, n: 7, m: 5, h: 5.2, base: .4, be: 1.3, dg: .72, ov: 2.35, r: .34, roof: 'wudian', rise: 7.4, dbl: { d: 2.0, h: 8.6, dg: .8, sH: 2.1 }, front: 'wddd', back: 'bbbd', side: 'b', beasts: 9, sp: .36, chiS: 2.2, plaque: '大高玄殿', ps: 1.5, stairs: [['s', 0, 9, { cheek: 0 }], ['n', 0, 4, { cheek: 0 }]] })); }
  // 九天應元雷壇：綠琉璃黃剪邊廡殿
  { const h = 1.1, zf = -850.4, zy = -841.8; GG.terrace(B, [[X0 - 16.8, -867.2, X0 + 16.8, zf], [X0 - 9.8, zf, X0 + 9.8, zy]], 0, h, { chi: false, brick: .7, gaps: [[X0 - 1.9, zy - .6, X0 + 1.9, zy + .6], [X0 - 7.4, zy - .6, X0 - 4.8, zy + .6], [X0 + 4.8, zy - .6, X0 + 7.4, zy + .6], [X0 - 1.8, -867.8, X0 + 1.8, -866.6]] });
    st(X0, zy, 3.6, 0, h); for (const q of [-1, 1]) st(X0 + q * 6.1, zy, 2.4, 0, h); st(X0, -867.2, 3.4, PI, h);
    H(Object.assign({}, HX, { x: X0, z: -858.8, y: h, W: 30.0, D: 13.0, n: 5, m: 3, h: 5.0, base: .35, be: 1.1, dg: .62, ov: 2.05, r: .30, tile: 'G', trim: 'Y', roof: 'wudian', rise: 5.3, front: 'wdd', back: 'bbd', side: 'b', beasts: 7, sp: .33, chiS: 1.8, plaque: '九天應元雷壇', ps: 1.5, stairs: [['s', 0, 7, { cheek: 0 }], ['n', 0, 4, { cheek: 0 }]] })); }
  E.qianyuan(B, X0, -909.7);
};
const red0 = C(0x9c2a1f);

/* 院中古柏：位置取自衛星影像上的樹冠 */
GG.gaoxuanTrees = function (put, R) {
  const P = [[-22, -694], [-16.2, -693.6], [-5.6, -694.2], [7, -694], [16.4, -693.6], [22.4, -694], [-10.8, -749.6], [8.6, -748.6], [-11.6, -757.4], [9.6, -758.4], [-10.6, -765.6], [10.8, -766.6], [-14.2, -737], [14.6, -737.4], [-14.6, -816.6], [-7.6, -809.4], [5.6, -815.2], [9.4, -809], [-13.4, -823.8], [11.6, -823.4], [-7.4, -829.4], [6.8, -829.6], [-14.2, -833.4], [13, -834.6], [-7.6, -837], [8.2, -838], [-13, -844.6], [13.2, -846.2], [-13.4, -876.6], [13.8, -878], [-13.6, -890], [13.2, -891]];
  for (const [x, z] of P) put(R() < .7 ? 'cypress' : 'sabina', X0 + x + (R() - .5) * .6, z + (R() - .5) * .6, 3, .92 + R() * .24, .5, 1.25);
  for (const s of [-1, 1]) for (const z of [-681, -671.6]) put('cypress', X0 + s * 10.5, z, 3, 1.05, .5, 1.25); // 琉璃門前
  for (let z = -914; z < -694; z += 8.6) for (const x of [-262.6, -243.4]) put('locust', x + (R() - .5), z + (R() - .5) * 2, 4, .95 + R() * .15, .4); // 景山西街
};
})();
