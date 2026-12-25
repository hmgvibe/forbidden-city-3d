/* 紫禁城 · gates：實榻大門。厚板拼縫、鎏金門釘、獸面鋪首銜環、上下包葉、背面穿帶與門簪，皆為實體 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, PI = Math.PI, lerp = GG.lerp, W3 = [255, 255, 255];
const RD = C(0xa3261d), RK = C(0x7d1c15), GL = [255, 172, 60], GD = [232, 146, 46];
/* 門釘行列（自下而上）與門扇各部比例，貼圖與模件共用 */
const G = GG.GATE = { x0: .105, x1: .895, y0: .115, y1: .915, r: .036, lo: .052, hi: .034, T: .058 };
let q = null; const kinds = new Map();
/* 門釘半徑：矮門釘距小，半徑跟著收 */
const rad = (A, n, rows) => Math.min(n > 7 ? G.r : G.r * 1.22, (G.y1 - G.y0) * A / (rows - 1) * .32);
/* 門扇幾何：寬 1、高 A（與實際同比例），正面在 z=0、背面在 z=-T；左右對稱，鏡像門扇共用 */
function board(A, n, rows) {
  const b = new GG.Builder(), m = 'paint', T = G.T, N = 6, R = GG.rng(77), k0 = .0028, d = .006; b.sky = .72;
  for (let i = 0; i < N; i++) { // 拼板：板縫刻成淺槽
    const a = i / N, c = (i + 1) / N, k = .90 + R() * .16, col = GG.mul(RD, k), dk = GG.mul(RK, .62), x0 = a + (i ? k0 : 0), x1 = c - (i < N - 1 ? k0 : 0);
    b.quad(m, [x0, 0, 0], [x1, 0, 0], [x1, A, 0], [x0, A, 0], [x0 * 2, 0, x1 * 2, A * 2], col, .72);
    if (i) b.quad(m, [a, 0, -d], [x0, 0, 0], [x0, A, 0], [a, A, -d], [0, 0, .02, A], dk, .34); if (i < N - 1) b.quad(m, [x1, 0, 0], [c, 0, -d], [c, A, -d], [x1, A, 0], [0, 0, .02, A], dk, .34);
    b.quad(m, [1 - a, 0, -T], [1 - c, 0, -T], [1 - c, A, -T], [1 - a, A, -T], [a, 0, c, A], GG.mul(RK, k), .5);
  }
  b.box(m, 0, 0, -T, 1, A, -.0005, RK, { f: 'ewtb', sky: .55 });
  for (const t of [.10, .30, .50, .70, .90]) b.box(m, .03, A * t - .034, -T - .022, .97, A * t + .034, -T, GG.mul(RK, 1.08), { f: 'nsewtb', sky: .5 }); // 穿帶
  /* 漆面要知道釘位才畫得出釘腳的陰影與積塵：uv 記門釘格座標，aG 記行列與格子比例 */
  const g = b.geometry(m), p = g.attributes.position, c = p.count, uv = new Float32Array(c * 2), aG = new Float32Array(c * 4), sx = (G.x1 - G.x0) / (n - 1), sy = (G.y1 - G.y0) / (rows - 1);
  for (let i = 0; i < c; i++) { uv[i * 2] = (p.getX(i) - G.x0) / sx; uv[i * 2 + 1] = (p.getY(i) / A - G.y0) / sy; aG.set([n, rows, p.getZ(i) > -T * .5 ? sx / rad(A, n, rows) : 0, sy * A / sx], i * 4); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aG', new THREE.BufferAttribute(aG, 4)); return g;
}
/* 鎏金件：門釘、包葉、帽釘 */
function brass(A, n, rows, seg) {
  const b = new GG.Builder(), m = 'metal', r = rad(A, n, rows), low = seg < 14;
  const dome = low ? [[1.20, 0], [1.01, .11], [.95, .36], [.70, .66], [.34, .83], [.05, .868], [0, .870]] : [[1.22, 0], [1.20, .07], [1.02, .11], [.97, .26], [.84, .50], [.60, .71], [.32, .83], [.05, .868], [0, .870]];
  const knob = (x, y, s, P, k, c) => { b.push().move(x, y, 0).rotX(PI / 2); b.lathe(m, 0, 0, 0, P.map(e => [e[0] * s, e[1] * s]), k, c, { sky: .86 }); b.pop(); };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) knob(lerp(G.x0, G.x1, i / (n - 1)), lerp(G.y0, G.y1, j / (rows - 1)) * A, r, dome, seg, GL);
  const e = .010, t = .007; // 包葉：上下起邊、中嵌卷草、一列帽釘
  for (const [a, c] of [[0, G.lo * A], [A - G.hi * A, A]]) {
    for (const y of [a, c - e]) b.box(m, 0, y, -G.T * .5, 1, y + e, t * 1.5, GL, { f: 'nsewtb', sky: .8 });
    if (!GG.M.gband) b.quad(m, [0, a + e, t], [1, a + e, t], [1, c - e, t], [0, c - e, t], [0, 0, 1, 1], GD, .8);
    for (let i = 0; i < 9; i++) knob(lerp(.04, .96, i / 8), (a + c) / 2, .0085, [[1, 0], [.9, .5], [.5, .9], [0, 1]], low ? 5 : 8, GL);
  }
  return b.geometry(m);
}
function bandGeo(A) { const b = new GG.Builder(), e = .010, t = .007; for (const [a, c] of [[0, G.lo * A], [A - G.hi * A, A]]) { const k = Math.max(1, Math.round(1 / (c - a - 2 * e) / 2)) / 4; b.quad('gband', [0, a + e, t], [1, a + e, t], [1, c - e, t], [0, c - e, t], [0, 0, k, 1], W3, .85); } return b.geometry('gband'); }
/* 遠景：一塊厚板加貼圖 */
function slab(A) { const b = new GG.Builder(), u = GG.AT.SW_R.uv, w = [(u[0] + u[2]) / 2, (u[1] + u[3]) / 2, (u[0] + u[2]) / 2 + .002, (u[1] + u[3]) / 2 + .002]; b.quad('atlas', [0, 0, 0], [1, 0, 0], [1, A, 0], [0, A, 0], GG.AT.GATE.uv, W3, .62); b.box('atlas', 0, 0, -G.T, 1, A, 0, [200, 180, 175], { full: w, f: 'newt', sky: .5 }); return b.geometry('atlas'); }

/* 獸面鋪首：半徑 1，面向 +z，口中銜環 */
function pushou() {
  const c = new GG.Clay(), K = GD, Y = GL; c.fine = true;
  c.ell(0, 0, 0, 1.0, 1.0, .13, { c: K, k: .02 }); for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI; c.ell(Math.cos(a) * .93, Math.sin(a) * .93, .10, .075, .075, .07, { c: Y, k: .010 }); }
  c.ell(0, .02, .16, .74, .74, .24, { c: Y, k: .06 }).ell(0, -.16, .34, .50, .36, .26, { c: Y, k: .10 }).ell(0, .08, .42, .26, .30, .24, { c: Y, k: .08 }); // 面、吻、鼻梁
  c.ell(0, -.04, .62, .20, .13, .13, { c: Y, k: .05 });
  c.sym(s => {
    c.ell(s * .10, -.07, .72, .045, .040, .05, { sub: 1, k: .02 }).ell(s * .19, -.05, .62, .10, .09, .10, { c: Y, k: .03 }); // 鼻翼
    c.ell(s * .31, .17, .42, .155, .14, .13, { c: Y, k: .02 }).ell(s * .31, .17, .53, .075, .075, .06, { c: K, k: .008 }).ell(s * .31, .165, .585, .030, .030, .03, { sub: 1, k: .008 }); // 眼
    c.tube([[s * .10, .30, .46], [s * .30, .40, .44], [s * .54, .34, .30]], [.085, .095, .040], { c: Y, k: .02 }).tube([[s * .52, .10, .30], [s * .50, -.12, .30], [s * .40, -.28, .34]], [.06, .08, .06], { c: Y, k: .05 }); // 眉、頰
    c.tube([[s * .36, .50, .28], [s * .52, .74, .24], [s * .40, .88, .22]], [.085, .065, .025], { c: K, k: .02 }).ell(s * .66, .44, .18, .13, .18, .08, { c: Y, k: .02, rot: [0, 0, -s * .6] }); // 角、耳
    for (const [x, y, r] of [[.18, .60, .13], [.74, .14, .13], [.74, -.16, .12], [.64, -.42, .12], [.46, -.62, .11]]) c.snail(s * x, y, .20, r, [s * .35, .2, .9], { c: Y }); // 鬃
    c.cone([s * .22, -.30, .50], .045, [s * .20, -.46, .54], .012, { c: W3, k: .008 }); // 獠牙
    c.tube([[s * .04, -.24, .60], [s * .24, -.25, .54], [s * .38, -.36, .40]], [.045, .050, .030], { c: Y, k: .02 }); // 上唇
  });
  c.ell(0, .68, .22, .10, .13, .10, { c: Y, k: .03 }).ell(0, -.37, .48, .24, .075, .16, { sub: 1, k: .03 }).ell(0, -.52, .38, .26, .09, .16, { c: Y, k: .04 }).tube([[-.10, -.68, .30], [0, -.80, .26], [.10, -.68, .30]], [.06, .03, .06], { c: K, k: .03 }); // 髻、口、下頜、鬚
  const P = [], n = 22; for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI + PI / 2; P.push([Math.cos(a) * .60, -.98 + Math.sin(a) * .60, .56 - .10 * (1 - Math.sin(a)) * .5]); } c.tube(P, .075, { c: Y, k: .004, n: 2 }); c.ell(0, -1.58, .46, .13, .10, .11, { c: K, k: .02 }); // 環
  return c;
}
/* 門簪：六瓣短柱，朝 +z */
function zan(seg) {
  const b = new GG.Builder(), m = 'metal', P = []; for (let i = 0; i <= seg; i++) { const a = i / seg * 2 * PI; P.push([Math.cos(a) * (1 + .10 * Math.cos(6 * a)), Math.sin(a) * (1 + .10 * Math.cos(6 * a))]); }
  const ring = (r0, z0, r1, z1, c, mat, sk) => { for (let i = 0; i < seg; i++) { const p = P[i], e = P[i + 1]; b.quad(mat, [p[0] * r0, p[1] * r0, z0], [e[0] * r0, e[1] * r0, z0], [e[0] * r1, e[1] * r1, z1], [p[0] * r1, p[1] * r1, z1], [0, 0, .1, .1], c, sk); } };
  ring(1, 0, 1, 1.10, C(0x2c7f58), m, .6); ring(1.06, 1.10, 1.06, 1.24, GL, m, .8); ring(1.06, 1.24, .82, 1.24, GL, m, .9); ring(.82, 1.24, .76, 1.18, GD, m, .7); ring(.76, 1.18, .01, 1.18, C(0x2f62a8), m, .85); b.push().move(0, 0, 1.18).rotX(PI / 2); b.lathe(m, 0, 0, 0, [[.40, 0], [.36, .10], [.20, .17], [0, .19]], seg >> 1, GL, { sky: .9 }); b.pop(); return b.geometry(m);
}
/* 琉璃花：隨牆門兩側的菱形中心花。黃釉起邊、綠地、牡丹與卷葉，半徑 1、面向 +z */
function flower() {
  const c = new GG.Clay(), GN = C(0x1c6b42), G2 = C(0x3a9a5c), Y = C(0xdc9428), Y2 = C(0xefb63e), WT = C(0xf2e6c8); c.fine = true;
  c.box(0, 0, .02, .70, .70, .05, { c: GN, k: .01 }); for (const s of [-1, 1]) { c.box(s * .67, 0, .07, .055, .725, .075, { c: Y, k: .015 }); c.box(0, s * .67, .07, .725, .055, .075, { c: Y, k: .015 }); }
  for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, u = Math.cos(a), v = Math.sin(a), p = (r, t, z) => [u * r - v * t, v * r + u * t, z]; // 四角卷葉
    for (const s of [-1, 1]) { c.tube([p(.30, s * .06, .10), p(.50, s * .20, .13), p(.62, s * .10, .12), p(.60, s * .02, .10)], [.030, .045, .036, .018], { c: G2, k: .012 }); c.tube([p(.34, s * .12, .10), p(.42, s * .30, .13), p(.36, s * .42, .11)], [.030, .050, .014], { c: G2, k: .012 }); }
    c.ell(...p(.72, 0, .12), .085, .085, .06, { c: Y, k: .012 }); }
  for (const [n, r, w, z, col, o] of [[7, .285, .150, .12, Y, 0], [6, .175, .125, .19, Y2, .45], [5, .085, .080, .25, WT, .2]]) for (let i = 0; i < n; i++) { const a = o + i / n * 2 * PI; c.ell(Math.cos(a) * r, Math.sin(a) * r, z, w, w * .74, .050, { c: col, k: .006, rot: [0, -.42, a] }); }
  c.ell(0, 0, .28, .07, .07, .06, { c: Y, k: .01 }); return c;
}
GG.buildGates = function (Q) {
  q = Q; kinds.clear(); const S = GG.SC, M = GG.M, D = q.lod, c = pushou(), hi = q.key === 'low' ? 1.5 : q.key === 'ultra' ? .62 : q.taa ? .75 : 1, o = { cav: 1, cv: .05, deco: 1, ao: .16, tone: .55 };
  S.pushou = new GG.Scatter('pushou', c.mesh((q.taa ? .048 : .068) * hi, o), c.mesh(.17, o), M.metal, { dist: (q.taa ? 16 : 11) * D, max: 60 * D, cell: 30, colored: true, cast: q.taa, castFar: false });
  { const f = flower(), A = { tone: .62, ao: .12 }; S.boss = new GG.Scatter('boss', f.mesh(q.taa ? .030 * hi : .058 * hi, A), f.mesh(.13, A), M.glaze, { dist: 13 * D, max: 160, cell: 40, cast: q.taa, castFar: false }); }
  if (GG.hoodRelief) GG.hoodRelief(q, hi);
  S.zan = new GG.Scatter('zan', zan(q.key === 'low' ? 12 : 24), null, M.metal, { dist: 60 * D, max: 60 * D, cell: 30, cast: false });
};
/* 依高寬比與門釘數取用模件，誤差在百分之三以內 */
function kind(A, n, rows) {
  const s = Math.round(Math.log(A) / .06), k = 'gate' + s + '_' + n + 'x' + rows; let e = kinds.get(k); if (e) return e; const S = GG.SC, M = GG.M, D = q.lod, a = Math.exp(s * .06), dist = 36 * D, seg = q.key === 'low' ? 7 : q.taa ? (q.key === 'ultra' ? 20 : 16) : 13, o = { dist, max: 460, cell: 30, castFar: true };
  S[k] = new GG.Scatter(k, board(a, n, rows), slab(a), M.lacquer, o); S[k].farMat = M.atlas; S[k + 'b'] = new GG.Scatter(k + 'b', brass(a, n, rows, seg), null, M.metal, { dist, max: dist, cell: 30, cast: false }); if (M.gband) S[k + 'c'] = new GG.Scatter(k + 'c', bandGeo(a), null, M.gband, { dist, max: dist, cell: 30, cast: false });
  kinds.set(k, e = { k, a }); return e;
}
/* 一扇門：p 為正面左下角，ux,uz 為向右的單位向量（正面朝 (-uz,0,ux)）；knob：鋪首靠哪一側（1 右、-1 左、0 無） */
GG.gateLeaf = function (B, p, ux, uz, w, h, knob, o) {
  o = o || {}; const n = o.n || (w < .95 ? 7 : 9), rows = o.rows || n, { k, a } = kind(h / w, n, rows), X = [ux * w, 0, uz * w], Y = [0, h / a, 0], Z = [-uz * w, 0, ux * w];
  for (const s of ['', 'b', 'c']) if (GG.SC[k + s]) GG.inst(B, k + s, p[0], p[1], p[2], X, Y, Z);
  if (knob) { const at = i => lerp(G.x0, G.x1, i / (n - 1)) * w, y = j => lerp(G.y0, G.y1, j / (rows - 1)) * h, j = h > 3.8 ? Math.max(1.5, Math.floor(rows * .3) + .5) : (rows - 1) / 2 - .5, i = knob > 0 ? n - 1.5 : .5, dx = at(1) - at(0), dy = y(1) - y(0), R = Math.max(.085 * w * .8, Math.min(.5 * Math.hypot(dx, dy) - G.r * w * 1.15, dx * .95)), u = at(i), z = .012 * w; GG.inst(B, 'pushou', p[0] + ux * u - uz * z, p[1] + y(j), p[2] + uz * u + ux * z, [ux * R, 0, uz * R], [0, R, 0], [-uz * R, 0, ux * R], new THREE.Color(1, .88, .56)); }
  (GG.gateLog = GG.gateLog || []).push([+w.toFixed(2), +h.toFixed(2), k]);
};
/* 門楣上四枚門簪，沿局部 x、朝 z 正向或負向 */
GG.gatePegs = function (B, cx, y, z, w, r, dir) { for (const t of [-.36, -.13, .13, .36]) GG.inst(B, 'zan', cx + t * w, y, z, [r * dir, 0, 0], [0, r, 0], [0, 0, r * dir]); };
})();
