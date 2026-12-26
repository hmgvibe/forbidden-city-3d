/* 紫禁城 · huabiao：華表。八角蓮座、盤龍流雲柱、一長一短的雲板、仰覆蓮承露盤、昂首的犼；四角望柱各蹲小獅 */
(function () {
'use strict';
const GG = window.GG, E = GG.build = GG.build || {}, C = GG.C, PI = Math.PI, lerp = GG.lerp, clamp = GG.clamp, K = [205, 198, 182], W = [255, 255, 255];
const LEN = 6.3, R0 = .50, R1 = .43, rad = y => lerp(R0, R1, clamp(y / LEN, 0, 1)), AE = PI * .5 + .5; // 柱身長、下上半徑；龍頭所在方位（+z 偏左）
/* 柱面座標：角 a、高 y、離柱面 off */
const at = (a, y, off) => { const r = rad(y) + off; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
/* 龍身中線：自下而上繞兩匝，身段起伏 */
const N = 150, BODY = [], BR = []; for (let i = 0; i <= N; i++) { const t = i / N, a = AE - (1 - t) * PI * 4.1, y = .72 + t * 3.92 + Math.sin(t * PI * 9) * .10 * Math.sin(t * PI); BODY.push([a, y]); BR.push(.165 * Math.min(1, .26 + t * 3.2) * (t > .9 ? 1 - (t - .9) * 1.6 : 1)); }
const PTS = BODY.map((q, i) => at(q[0], q[1], BR[i] * .42)), SUM = [0]; for (let i = 1; i <= N; i++) SUM[i] = SUM[i - 1] + Math.hypot(...[0, 1, 2].map(k => PTS[i][k] - PTS[i - 1][k]));
/* 渦卷：面上一道凸起的螺線，pos(u,v) 給出面上的點 */
const whorl = (c, pos, r, sg, t0, wd) => { const n = 22, P = [], W2 = []; for (let i = 0; i <= n; i++) { const u = i / n, a = t0 + sg * u * PI * 3.1, q = r * (.86 - u * .74); P.push(pos(Math.cos(a) * q, Math.sin(a) * q, q / r)); W2.push(r * wd * (1 - u * .22)); } c.tube(P, W2, { k: r * .05, n: 1 }); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/* 龍身附近的鱗片座標 */
function scales(x, y, z) {
  const a = Math.atan2(z, x); let b = 9, q = 0; for (let i = 0; i <= N; i++) { const p = PTS[i], d = (x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2; if (d < b) { b = d; q = i; } } b = Math.sqrt(b); if (b > BR[q] * 1.14) return null;
  const A = PTS[Math.max(0, q - 1)], D = PTS[Math.min(N, q + 1)], T = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], l = Math.hypot(...T), c = Math.cos(a), s = Math.sin(a); T[0] /= l; T[1] /= l; T[2] /= l;
  const p = PTS[q], u = [x - p[0], y - p[1], z - p[2]], along = u[0] * T[0] + u[1] * T[1] + u[2] * T[2], B = [T[1] * s, T[2] * c - T[0] * s, -T[1] * c], v = Math.atan2(u[0] * B[0] + u[1] * B[1] + u[2] * B[2], u[0] * c + u[2] * s) * BR[q], k = .066;
  return [-(SUM[q] + along) / k, v / k, .95, 3];
}
/* 腿：由龍身第 i 點伸出，up 朝上或朝下，dir 為沿柱面的方向 */
const LEGS = [[.24, 1, 1], [.36, -1, 1], [.66, 1, -1], [.76, -1, 1]].map(([t, up, dir]) => { const i = Math.round(t * N), [a, y] = BODY[i], P = (u, v, o) => at(a + u / rad(y), y + v, o); return { P, up, dir, a, y, paw: [a + dir * .50 / rad(y), y + up * .60] }; });
function shaft() {
  const c = new GG.Clay(); c.fine = true; c.cone([0, -.06, 0], R0, [0, LEN + .06, 0], R1, { k: .01 });
  c.tube(PTS.filter((_, i) => i % 3 === 0), BR.filter((_, i) => i % 3 === 0), { k: .022, n: 1 });
  for (let i = 6; i < N - 6; i += 2) { const p = PTS[i], q = PTS[i + 1], r = BR[i], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dy, dz), a = BODY[i][0], h = Math.hypot(dx, dz) / l, tx = dx / l, tz = dz / l, ty = dy / l, n = [-ty * tx / h, h, -ty * tz / h], o = [Math.cos(a) * .4, 0, Math.sin(a) * .4], m = [n[0] * .92 + o[0], n[1] * .92, n[2] * .92 + o[2]]; // 背鰭
    c.cone([p[0] + m[0] * r * .82, p[1] + m[1] * r * .82, p[2] + m[2] * r * .82], .030, [p[0] + m[0] * (r + .055) - tx * .05, p[1] + m[1] * (r + .055) - ty * .05, p[2] + m[2] * (r + .055) - tz * .05], .008, { k: .008, c: K }); }
  for (const { P, up, dir } of LEGS) {
    c.tube([P(0, 0, .07), P(dir * .20, up * .20, .10), P(dir * .36, up * .33, .085), P(dir * .24, up * .46, .07), P(dir * .44, up * .58, .065)], [.115, .100, .070, .054, .050], { k: .024 }); const f = P(dir * .50, up * .60, .06); c.ell(f[0], f[1], f[2], .075, .070, .075, { k: .02 });
    for (let j = 0; j < 5; j++) { const g = [-1.15, -.55, 0, .55, 2.6][j], u = Math.cos(g) * dir, v = Math.sin(g), L = j === 4 ? .13 : .19; c.tube([P(dir * .50, up * .60, .06), P(dir * .50 + u * L * .55, up * .60 + v * L * .55, .105), P(dir * .50 + u * L, up * .60 + v * L, .060)], [.034, .029, .021], { k: .008 }).cone(P(dir * .50 + u * L, up * .60 + v * L, .062), .022, P(dir * .50 + u * (L + .085), up * .60 + v * (L + .085), .012), .005, { k: .004, c: K }); }
    for (let j = 0; j < 4; j++) { const e = j * .085; c.tube([P(dir * (.36 - e * .4), up * (.33 - e), .09), P(dir * (.50 - e * .3), up * (.30 - e * .9), .085), P(dir * (.62 - e * .2), up * (.38 - e * .7), .045)], [.036, .028, .006], { k: .010, c: j & 1 ? K : W }); } }
  { const [a, y] = BODY[0], P = (u, v, o) => at(a + u / R0, y + v, o); for (const [u, v, w] of [[-.42, .10, .05], [-.46, -.10, .055], [-.34, -.26, .05], [-.30, .24, .04]]) c.tube([P(.02, 0, .04), P(u * .45, v * .3, .06), P(u * .85, v * 1.1, .045), P(u * 1.1, v * .8, .02)], [w, w, w * .6, .006], { k: .014 }); } // 尾焰
  /* 流雲：避開龍身與爪，填滿餘地 */
  const rn = GG.rng(91), put = []; for (let k = 0; k < 5000 && put.length < 90; k++) { const a = rn() * PI * 2, y = .20 + rn() * (LEN - .40), R = k < 1200 ? .125 + rn() * .035 : .088 + rn() * .03, near = (b, v) => Math.hypot(wrap(a - b) * rad(y), y - v); if (y > 4.42 && y < 5.10 && Math.abs(wrap(a - AE)) < .85 || Math.abs(y - 5.42) < .22 + R && Math.abs(Math.cos(a)) > .5) continue; let bad = false; for (let i = 0; i <= N && !bad; i += 2) bad = near(BODY[i][0], BODY[i][1]) < BR[i] + R * 1.25; for (const L of LEGS) bad = bad || near(L.paw[0], L.paw[1]) < R + .24 || near(L.a + L.dir * .3 / rad(y), L.y + L.up * .3) < R + .15; for (const q of put) bad = bad || Math.hypot(wrap(a - q[0]) * rad(y) * .66, y - q[1]) < (R + q[2]) * 1.30; if (bad) continue; put.push([a, y, R]);
    const s = rn() < .5 ? 1 : -1, P = (u, v, o) => at(a + u / rad(y), y + v, o), lobe = (u, v, r, sg) => { const p = P(u, v, -r * .62); c.ell(p[0], p[1], p[2], r * 1.02, r * 1.02, r * 1.02, { k: .010 }); whorl(c, (x, w, q) => P(u + x, v + w, r * (Math.sqrt(1.04 - q * q) - .62) + .004), r, sg, sg > 0 ? -.4 : PI + .4, .17); };
    lobe(0, 0, R, s); lobe(s * R * 1.22, -R * .42, R * .68, -s); lobe(-s * R * 1.16, -R * .50, R * .60, s); // 雲頭三朵，後拖一尾
    c.tube([P(-s * R * 1.3, -R * .85, .004), P(-s * R * 2.1, -R * .74, .016), P(-s * R * 2.9, -R * .30, .014), P(-s * R * 3.6, R * .30, .002)], [R * .34, R * .27, R * .17, .005], { k: .012 }); }
  return c;
}
/* 龍頭：吻朝 +z，另行轉到柱上 */
function dhead(horn) { const c = new GG.Clay(); c.fine = true; c.tube([[0, -.24, -.34], [0, -.12, -.16], [0, 0, 0]], [.14, .15, .15], { k: .03 }); GG.sculptures.head(c, 0, 0, 0, 1, horn, 1, !horn); return c; }
/* 雲板：長端在 +x，層層卷雲，兩面同紋 */
function board() {
  const c = new GG.Clay(), t = .092, L = [[.70, .13, .205], [.74, -.13, .185], [1.04, .17, .225], [1.06, -.12, .19], [1.36, .10, .22], [1.36, .38, .165], [1.62, .27, .175], [1.82, .44, .125], [1.58, -.02, .14], [-.68, .12, .195], [-.70, -.12, .175], [-.95, .05, .20], [-.98, .29, .145], [-1.19, .19, .135], [-1.31, .33, .085]]; c.fine = true;
  c.put(() => ({ b: [-1.42, -.36, -t, 1.96, .62, t], f: (x, y, z) => { let m = Math.max(Math.abs(x) - 1.1, Math.abs(y + .0) - .15); for (const q of L) { const d = Math.hypot(x - q[0], y - q[1]) - q[2], h = clamp(.5 + .5 * (m - d) / .03, 0, 1); m = m + (d - m) * h - .03 * h * (1 - h); } const e = .035, a = Math.max(m + e, 0), b = Math.max(Math.abs(z) - t + e, 0); return Math.min(Math.max(m, Math.abs(z) - t), 0) + Math.hypot(a, b) - (a || b ? e : 0); } }), { k: .004 });
  for (const s of [1, -1]) { for (const [x, y, r] of L) whorl(c, (u, v) => [x + u, y + v, s * t * 1.02], r, (y > .05 ? 1 : -1) * (x > 0 ? 1 : -1), x > 0 ? PI : 0, .13);
    for (const v of [.10, .035, -.03, -.095]) for (const e of [1, -1]) c.tube([[e * .36, v, s * t], [e * .46, v * 1.05, s * t], [e * .54, v * 1.2, s * t * .96]], [.018, .020, .008], { k: .006 }); }
  return c;
}
/* 望天犼：蹲坐昂首 */
function hou() {
  const c = new GG.Clay(); c.fine = true; c.ell(0, .70, -.40, .42, .50, .52, { k: .1 }).cone([0, .80, -.34], .38, [0, 1.36, .06], .31, { k: .16 }).ell(0, 1.12, .24, .31, .44, .25, { k: .12 }).tube([[0, 1.32, .08], [0, 1.58, .15], [0, 1.80, .16]], [.32, .27, .25], { k: .1 });
  for (const s of [1, -1]) {
    c.ell(s * .30, 1.08, .18, .16, .32, .21, { k: .09 }).ell(s * .39, .46, -.30, .19, .39, .45, { k: .05, rot: [-.25, 0, 0] }).tube([[s * .30, 1.04, .26], [s * .33, .76, .36], [s * .325, .46, .42], [s * .32, .20, .46]], [.18, .14, .112, .110], { k: .07 }).ell(s * .32, .15, .56, .155, .110, .22, { k: .06 }).ell(s * .43, .13, .14, .13, .10, .30, { k: .05 });
    for (let i = -1.5; i < 2; i++) c.ell(s * .32 + i * .08, .125, .73 - Math.abs(i) * .03, .046, .068, .078, { k: .010 }); for (const [x, y, z, r] of [[.45, 1.08, .18, .13], [.56, .56, -.36, .15]]) { c.ell(s * x, y, z, .05, r, r, { k: .02 }).mark(6, s * (x - .02), y, z, r * 1.04, [s, .06, .05]); for (let i = 0; i < 5; i++) { const a = lerp(-.5, 1.5, i / 4), u = Math.cos(a), v = Math.sin(a); c.tube([[s * x, y + v * r * .9, z - u * r * .9], [s * x, y + v * r * 1.9, z - u * r * 1.9], [s * (x - .03), y + v * r * 2.6 + .08, z - u * r * 2.5]], [r * .3, r * .24, .01], { k: .012, c: i & 1 ? K : W }); } }
    for (let i = 0; i < 4; i++) c.tube([[s * (.20 + i * .03), 1.72 - i * .15, .06 - i * .03], [s * (.31 + i * .02), 1.64 - i * .15, -.10 - i * .03], [s * (.30 + i * .02), 1.74 - i * .15, -.26 - i * .03]], [.070, .058, .010], { k: .014, c: i & 1 ? K : W });
  }
  for (let i = 0; i < 9; i++) { const t = i / 8; c.cone([0, lerp(1.70, .70, t), lerp(-.06, -.90, Math.pow(t, .8))], .058, [0, lerp(1.76, .76, t), lerp(-.20, -1.02, Math.pow(t, .8))], .012, { k: .012, c: K }); }
  for (const [a, l] of [[-.5, .42], [-.15, .60], [.22, .58], [.6, .40]]) c.tube([[0, .32, -.86], [a * .10, .62, -1.00], [a * .34, .62 + l * .55, -1.02], [a * .42, .66 + l, -.88]], [.090, .085, .060, .010], { k: .020, c: a > 0 ? K : W });
  return c;
}
/* 須彌座束腰：八面，各開一幅卷雲 */
function waist() {
  const c = new GG.Clay(), R = .74, H = .17, n = [0, 1, 2, 3].map(i => [Math.cos(i * PI / 4 + PI / 8), Math.sin(i * PI / 4 + PI / 8)]); c.fine = true;
  c.put(() => ({ b: [-R * 1.1, -H, -R * 1.1, R * 1.1, H, R * 1.1], f: (x, y, z) => { let m = Math.abs(y) - H; for (const q of n) m = Math.max(m, Math.abs(x * q[0] + z * q[1]) - R); return m; } }), { k: .004 });
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8, u = [-Math.sin(a), Math.cos(a)], P = (s, y, o) => [Math.cos(a) * (R + o) + u[0] * s, y, Math.sin(a) * (R + o) + u[1] * s], L = (s, y, r) => { const p = P(s, y, -r * .55); c.ell(p[0], p[1], p[2], r, r, r, { k: .010 }); whorl(c, (x, w, q) => P(s + x, y + w, r * (Math.sqrt(1.02 - q * q) - .55) + .003), r, s < 0 ? -1 : 1, PI / 2, .18); }; L(0, .015, .085); for (const s of [-1, 1]) { L(s * .125, -.03, .060); c.tube([P(s * .16, -.07, .008), P(s * .21, -.02, .012), P(s * .24, .05, .004)], [.022, .018, .005], { k: .008, c: K }); } }
  return c;
}
const prev = GG.buildRegalia; GG.buildRegalia = function (q) {
  prev(q); const S = GG.SC, M = GG.M, hi = q.key === 'low' ? 1.3 : q.key === 'mid' ? 1.15 : q.key === 'ultra' ? .82 : 1, mat = M.hstone, add = (n, c, h, hf, o, s) => { const A = Object.assign({ cav: 1, cv: .03, deco: 1, ao: .12, tone: .80 }, o), g = x => s ? x.scale(s, s, s) : x; S[n] = new GG.Scatter(n, g(c.mesh(h * hi, A)), g(c.mesh(hf, A)), mat, { dist: 26 * q.lod, max: 700, cell: 80, colored: true }); };
  add('hbShaft', shaft(), .0205, .062, { ao: .075, flow: scales }); add('hbHead', dhead(2), .0165, .05, null, .92); add('hbBoard', board(), .0205, .05); add('hbHou', hou(), .036, .085, { ao: .2, flow: (x, y, z) => { const k = .085, a = Math.atan2(x, z + .28 + (y - .7) * .1), b = clamp((1.60 - y) / .15, 0, 1) * clamp((y - .30) / .1, 0, 1); return b > 0 && !(y < .62 && z > .2) ? [(1.6 - y) / k, a * .38 / k + 40, .8 * b, 3] : null; } }, .42); add('hbHouH', dhead(0), .0165, .05, null, .70); add('hbWaist', waist(), .021, .06);
};
/* 蓮瓣一圈：n 瓣，y0→y1 為瓣根到瓣尖，後排錯半瓣 */
function lotus(B, n, r0, r1, y0, y1, oct, col) {
  const up = y1 > y0, seg = n * (B.lod0 ? 6 : 12), F = 10, H = Math.abs(y1 - y0); B.grid('hstone', seg, F, (u, v, o) => {
    const th = u * PI * 2, w = up ? v : 1 - v, s = Math.abs((u * n) % 1 - .5) * 2, tip = 1 - .40 * Math.pow(s, 3.2), s2 = 1 - s, tip2 = .98 - .40 * Math.pow(s2, 3.2), fr = w < tip, bk = !fr && w < tip2, e = fr ? Math.sqrt(Math.max(0, 1 - Math.pow(s / Math.pow(1.0001 - Math.max(0, (w - .38) / .62), .42), 2))) : 0;
    let r = lerp(r0, r1, Math.pow(w, 1.5)) + (fr ? .010 + .034 * (e || 0) + .016 * w : bk ? -.004 : -.022 * w) * Math.min(1, w * 6); if (oct) { const a = ((th % (PI / 4)) + PI / 4) % (PI / 4) - PI / 8; r *= Math.cos(PI / 8) / Math.cos(a) * 1.03; }
    o[0] = Math.cos(th) * r; o[1] = lerp(Math.min(y0, y1), Math.max(y0, y1), v); o[2] = -Math.sin(th) * r; o[3] = fr ? .3 * (e || 0) : 0; o[4] = fr ? .45 * (1 - Math.min(1, (e || 0) * 1.6)) : .55; o[5] = (fr ? .70 + .25 * (e || 0) : .46) * (up ? .95 : 1);
  }, col);
}
E.huabiao = function (B, x, z, face) {
  const m = C(0xe6e0d2), md = C(0xd8d1c1), IN = (n, X, Y, Z, s, ry, rx) => { B.push().move(X, Y, Z).rotY(ry || 0); if (rx) B.rotX(rx); if (s) B.scale(s, s, s); GG.SC[n].add(B.matrix4(), new THREE.Color(0xe9e3d6), B.layer); B.pop(); };
  B.begin(x, z); B.push().move(x, 0, z); GG.platform(B, 4.6, 4.6, .34, { phys: false }); GG.solid(B, -2.3, -2.3, 2.3, 2.3, 0, 1.5); B.push().move(0, .34, 0);
  /* 石欄：四角望柱蹲獅，獅與犼同向 */
  const S = GG.SC, HX = 1.98, D = [0, 0, 1];
  if (S.panel && S.postS && S.plion0) { const f = face ? -1 : 1; for (let i = 0; i < 4; i++) { const px = i & 1 ? HX : -HX, pz = i & 2 ? HX : -HX; GG.inst(B, 'postS', px, 0, pz, [1.25, 0, 0], [0, .95, 0], [0, 0, 1.25]); GG.inst(B, 'plion' + (i & 1), px, 1.012, pz, [f * 1.15, 0, 0], [0, 1.15, 0], [0, 0, f * 1.15]); B.push().rotY(i * PI / 2); const w = (HX - .15); for (const s of [-1, 1]) GG.inst(B, 'panel', s * w / 2, 0, HX, [w, 0, 0], [0, .95, 0], [0, 0, 1]); B.pop(); } }
  else for (let s = 0; s < 4; s++) { B.push().rotY(s * PI / 2); GG.rail(B, [[-2.1, 2.1], [2.1, 2.1]], 0, { side: -1, sp: 1.4, skip1: true, h: .9 }); B.pop(); }
  /* 八角須彌座 */
  const oc = { a0: PI / 8, us: 0, vs: 0 }, RD = { us: 0, vs: 0 }, O = (P, c) => B.lathe('hstone', 0, 0, 0, P, 8, c || m, oc); O([[1.06, 0], [1.06, .13], [1.03, .15], [.70, .152]]); lotus(B, 24, .80, 1.00, .32, .145, 1, m); O([[.80, .32], [.80, .345], [.70, .352]]); IN('hbWaist', 0, .515, 0); O([[.70, .678], [.80, .685], [.80, .71]]); lotus(B, 24, .80, 1.00, .71, .885, 1, m); O([[.80, .895], [1.02, .885], [1.05, .90], [1.05, .985], [1.02, 1.0], [.5, 1.002]]);
  B.lathe('hstone', 0, 0, 0, [[.68, 1.0], [.70, 1.03], [.69, 1.09], [.60, 1.12], [.545, 1.16], [.53, 1.20]], 28, m, RD);
  const y0 = 1.14, yt = y0 + LEN; IN('hbShaft', 0, y0, 0, 0, face || 0);
  { const p = at(AE, BODY[N][1], 0), a = AE, tx = Math.sin(a), tz = -Math.cos(a), dx = Math.cos(a) * .80 - tx * .60, dz = Math.sin(a) * .80 - tz * .60; B.push().move(0, y0, 0).rotY(face || 0); IN('hbHead', p[0] + Math.cos(a) * .17, p[1] + .10, p[2] + Math.sin(a) * .17, 0, Math.atan2(dx, dz), -.30); B.pop(); }
  IN('hbBoard', 0, y0 + 5.42, 0, 1.06, x < 0 ? PI : 0); // 長端朝外，左右成對
  /* 承露盤：覆蓮、束腰、仰蓮、圓盤 */
  B.lathe('hstone', 0, 0, 0, [[R1 + .01, yt - .02], [R1 + .05, yt + .01], [R1 + .05, yt + .05]], 28, m, RD); B.lathe('hstone', 0, 0, 0, [[R1 + .04, yt + .05], [.655, yt + .066], [.63, yt + .085], [.55, yt + .125], [.46, yt + .18], [.43, yt + .25]], 28, md, RD); lotus(B, 14, .44, .66, yt + .25, yt + .06, 0, m); B.lathe('hstone', 0, 0, 0, [[.44, yt + .25], [.46, yt + .27], [.42, yt + .30], [.42, yt + .34], [.46, yt + .37], [.44, yt + .39], [.44, yt + .41]], 28, md, RD); lotus(B, 14, .44, .70, yt + .39, yt + .62, 0, m); B.lathe('hstone', 0, 0, 0, [[.60, yt + .59], [.70, yt + .60], [.735, yt + .625], [.735, yt + .69], [.70, yt + .715], [.0005, yt + .72]], 32, m, RD);
  B.push().move(0, yt + .715, 0).rotY(face || 0); IN('hbHou', 0, 0, .03); IN('hbHouH', 0, .800, .115, 0, 0, -.52); B.pop();
  B.pop(); B.pop(); GG.occupy(x, z, 7, 7);
};
})();
