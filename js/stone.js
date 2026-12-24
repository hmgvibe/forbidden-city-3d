/* 紫禁城 · stone：漢白玉欄杆精模。望柱雲龍柱頭、仰覆蓮頸、海棠池欄板、荷葉淨瓶與八角尋杖。
   刻紋拼在一張圖（1024²），幾何依真實比例；遠處換回簡形。 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, PI = Math.PI, lerp = GG.lerp, sm = GG.smooth;
const N = 1024, uv = (a, b, c, d) => [a / N, b / N, c / N, d / N];
const HEAD = uv(1, 2, 719, 298), SHAFT = uv(730, 2, 808, 298), PLAIN = uv(860, 60, 960, 200), PANEL = uv(1, 312, 1022, 718), PETAL = uv(1, 732, 719, 798);

GG.stoneTex = function (T) {
  const frame = (e, a, b, w) => sm(a, a + w, e) * (1 - sm(b - w, b, e));
  [T.rail, T.railN] = GG.ornSheet(N, N, [['walk', 40, 26, 640, 250, .72]], { lo: 206, hi: 250, k: 15, cav: 1.7, base: (i, j) => {
    if (j < 300 && i < 720) { const y = j / 300, a = i / 720 * PI * 2; let h = .20 + .30 * Math.max(sm(.055, .02, y), sm(.945, .98, y)) + .10 * (frame(y, .062, .085, .008) + frame(y, .915, .938, .008)); // 雲頭：上下兩列渦卷
      for (const [n, Y, r, o] of [[9, .13, .085, 0], [9, .87, .085, .5]]) { let d = (a / (PI * 2) * n + o) % 1 - .5; const u = d * (2.4 / n) , v = (y - Y), q = Math.hypot(u, v); if (q < r) h += .20 * (.55 + .45 * Math.cos(q / r * 11 - Math.atan2(v, u))) * (1 - sm(r * .7, r, q)); } return h; }
    if (j < 300 && i >= 728 && i < 810) { const e = Math.min(i - 730, 807 - i, j - 2, 297 - j); return .60 - .16 * sm(6, 9, e) + .12 * frame(e, 11, 17, 2) - .06 * sm(17, 20, e); }
    if (j < 300) return .58;
    if (j < 720) { const X = Math.abs(i - 511.5), Y = Math.abs(j - 515), hx = 462, hy = 148, d = Math.min(hx - X, hy - Y), dc = Math.hypot(X - hx, Y - hy) - 40, e = Math.min(d, dc); return .66 - .10 * frame(-e, 12, 19, 2.5) - .30 * sm(0, 9, e) + .16 * frame(e, 15, 27, 4) - .05 * sm(27, 34, e); }
    if (j < 800 && i < 720) { const v = (j - 732) / 66, t = i / 720 * 14, s = Math.abs(t % 1 - .5) * 2, up = v > .5, y = up ? (v - .5) * 2 : (.5 - v) * 2, R = .92 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, y - .25) / .74, 2.2))), e = R - s; return .22 + .46 * sm(0, .16, e) - .16 * sm(.26, .40, e) + .18 * sm(.50, .75, e) * (1 - y * .5); }
    return .58;
  } });
};

GG.stoneInstances = function (q) {
  const S = GG.SC, M = GG.M; if (!M.rail) return; const w = C(0xf4f1ea), md = C(0xe9e4da), mk = fn => { const b = new GG.Builder(); fn(b); return b.geometry('rail'); };
  const box = (b, x0, y0, z0, x1, y1, z1, f, U, c) => b.box('rail', x0, y0, z0, x1, y1, z1, c || w, { f, full: U || PLAIN });
  /* 帶貼圖區的旋轉體：rows＝[[半徑,高,區內 v,天光]...]；mod(θ,j) 可做花瓣邊 */
  const turn = (b, x, z, rows, R, n, sx, sz, mod) => { const k = b.bucket('rail'), m = rows.length; k.need((n + 1) * m, n * (m - 1) * 6); const i0 = k.n; for (let j = 0; j < m; j++) { const A = rows[Math.max(0, j - 1)], B = rows[Math.min(m - 1, j + 1)], dr = B[0] - A[0], dy = B[1] - A[1]; for (let i = 0; i <= n; i++) { const t = i / n * PI * 2, c = Math.cos(t), s = Math.sin(t), r = rows[j][0] * (mod ? mod(t, j) : 1); b.vert(k, x + r * c * sx, rows[j][1], z - r * s * sz, dy * c / sx, -dr, -dy * s / sz, lerp(R[0], R[2], i / n), lerp(R[1], R[3], rows[j][2]), w, rows[j][3] === undefined ? 1 : rows[j][3]); } }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = i0 + j * (n + 1) + i; b.tri(k, a, a + 1, a + n + 1); b.tri(k, a + 1, a + n + 2, a + n + 1); } };
  const prism = (b, x0, x1, P, f) => { const n = P.length, k = b.bucket('rail'); k.need(n * 4, n * 6); for (let i = 0; i < n; i++) { const A = P[i], B = P[(i + 1) % n], ny = A[0] - B[0], nz = B[1] - A[1], i0 = k.n, s = f(ny, nz); for (const [x, p, u, v] of [[x0, A, 0, 0], [x1, A, 1, 0], [x1, B, 1, 1], [x0, B, 0, 1]]) b.vert(k, x, p[1], p[0], 0, ny, nz, lerp(PLAIN[0], PLAIN[2], u), lerp(PLAIN[1], PLAIN[3], v), w, s); b.tri(k, i0, i0 + 1, i0 + 2); b.tri(k, i0, i0 + 2, i0 + 3); } };
  const post = mk(b => {
    box(b, -.12, 0, -.12, .12, .90, .12, 'nsew', SHAFT); box(b, -.128, .885, -.128, .128, .915, .128, 'bnsew'); box(b, -.142, .915, -.142, .142, .958, .142, 'tbnsew');
    turn(b, 0, 0, [[.108, .958, 0, .8], [.130, .975, .12, .8], [.132, .990, .26], [.104, 1.012, .5, .7], [.128, 1.032, .74], [.133, 1.050, .9], [.122, 1.066, 1, .85]], PETAL, 20, 1, 1);
    turn(b, 0, 0, [[.117, 1.062, 0, .85], [.120, 1.075, .04], [.120, 1.352, .90], [.114, 1.384, .97]], HEAD, 22, 1, 1); turn(b, 0, 0, [[.114, 1.384, .1], [.096, 1.408, .3], [.060, 1.426, .6], [.0005, 1.434, 1]], PLAIN, 16, 1, 1);
  });
  const seat = mk(b => { box(b, -.12, 0, -.12, .12, .90, .12, 'nsew', SHAFT); box(b, -.128, .885, -.128, .128, .915, .128, 'bnsew'); box(b, -.142, .915, -.142, .142, .958, .142, 'tbnsew'); turn(b, 0, 0, [[.108, .958, 0, .8], [.130, .975, .12, .8], [.132, .990, .26], [.104, 1.012, .5, .7], [.128, 1.032, .74], [.140, 1.050, .9], [.140, 1.068, 1, .9]], PETAL, 20, 1, 1); turn(b, 0, 0, [[.140, 1.068, .1], [.0005, 1.069, 1]], PLAIN, 16, 1, 1); });
  const postF = mk(b => { box(b, -.12, 0, -.12, .12, .94, .12, 'nsew', SHAFT); turn(b, 0, 0, [[.135, .94, 0], [.118, 1.0, .1], [.118, 1.37, .96], [.0005, 1.43, 1]], HEAD, 6, 1, 1); });
  const O = (cy, a, h, c) => [[a, cy - h + c], [a, cy + h - c], [a - c, cy + h], [-a + c, cy + h], [-a, cy + h - c], [-a, cy - h + c], [-a + c, cy - h], [a - c, cy - h]];
  const lit = (ny) => ny > 0 ? 1 : ny < -.01 ? .55 : .92;
  const vase = (b, x) => { turn(b, x, 0, [[.070, .598, 0, .6], [.074, .612, .1, .7], [.050, .624, .2, .6], [.060, .640, .3, .75], [.074, .660, .4, .8], [.070, .678, .5, .8], [.044, .694, .6, .6], [.052, .702, .7, .6]], PLAIN, 12, 1.0 / 1.3, .80); turn(b, x, 0, [[.052, .700, 0, .6], [.110, .716, .4, .7], [.140, .734, .8, .75], [.128, .746, 1, .8]], PLAIN, 18, 1.0 / 1.3, .66, (t, j) => j ? 1 + .10 * Math.cos(t * 6) * j / 3 : 1); };
  const panel = mk(b => {
    box(b, -.5, 0, -.095, .5, .095, .095, 'ns', PLAIN, md); prism(b, -.5, .5, [[.095, .095], [.072, .118], [-.072, .118], [-.095, .095]], () => .95);
    box(b, -.5, .112, -.062, .5, .565, .062, 'ns', PANEL); box(b, -.5, .560, -.078, .5, .598, .078, 'tbns');
    prism(b, -.5, .5, O(.800, .086, .060, .026), lit); for (const x of [-.5, 0, .5]) vase(b, x);
  });
  const panelF = mk(b => { box(b, -.5, 0, -.07, .5, .57, .07, 'nst', PANEL); box(b, -.5, .74, -.08, .5, .86, .08, 'nstb'); for (const x of [-.5, 0, .5]) box(b, x - .05, .57, -.045, x + .05, .74, .045, 'nsew'); });
  const o = k => ({ dist: k * q.lod, cell: 60 });
  S.post = new GG.Scatter('post', post, postF, M.rail, o(30)); S.panel = new GG.Scatter('panel', panel, panelF, M.rail, o(30)); S.postS = new GG.Scatter('postS', seat, seat, M.rail, o(30)); delete S.postc;
  // 古鏡柱礎：方石與地面平，圓盤凹弧收上柱腳（單位為柱半徑）
  S.colb = new GG.Scatter('colb', mk(b => { turn(b, 0, 0, [[1.68, .046, 0, .62], [1.66, .062, .05, .76], [1.62, .076, .10, .84], [1.50, .096, .22, .86], [1.37, .134, .38, .86], [1.26, .198, .54, .86], [1.185, .275, .71, .86], [1.15, .340, .86, .80], [1.135, .372, .94, .70], [1.05, .390, 1, .42]], PLAIN, 40, 1, 1); box(b, -2.05, -.05, -2.05, 2.05, .050, 2.05, 'tnsew', PLAIN, md); }), null, M.rail, { dist: 60 * q.lod, cell: 60, castFar: false, colored: true });
};
})();
