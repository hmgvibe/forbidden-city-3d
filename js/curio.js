/* 紫禁城 · curio：零星的精工。琉璃花卉盒子、江山社稷金殿、靈沼軒鐵構、斷虹橋石獅 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, PI = Math.PI, lerp = GG.lerp, clamp = GG.clamp;
const YL = [238, 178, 58], YD = [206, 140, 40], GN = [52, 138, 84], GD = [34, 104, 64], WH = [240, 230, 204], TE = [56, 128, 140];

/* 牡丹：三層花瓣向外翻，面向 +z */
function peony(c, x, y, r, a, b, z) {
  z = z || 0; const pet = (n, R, w, l, dz, col, ph, k) => { for (let i = 0; i < n; i++) { const t = i / n * PI * 2 + ph, u = Math.cos(t), v = Math.sin(t); c.ell(x + u * R * r, y + v * R * r, z + dz * r, l * r, w * r, .13 * r, { rot: [0, 0, t], k: .010, c: col }); for (const e of [-.34, 0, .34]) { const T = t + e * w / R * 1.2, q = R + l * .62; c.ell(x + Math.cos(T) * q * r, y + Math.sin(T) * q * r, z + (dz + .05) * r, .15 * r, .15 * r, .10 * r, { k: .012, c: col }); } } };
  pet(6, .62, .30, .34, .06, a, .2); pet(5, .40, .24, .26, .22, b, .6); pet(4, .20, .17, .17, .36, a, .1); c.ell(x, y, z + .42 * r, .15 * r, .15 * r, .12 * r, { k: .01, c: YD }); for (let i = 0; i < 6; i++) { const t = i / 6 * PI * 2; c.ell(x + Math.cos(t) * .13 * r, y + Math.sin(t) * .13 * r, z + .50 * r, .045 * r, .045 * r, .05 * r, { k: .003, c: YL }); }
}
/* 葉：三裂、中脈下凹 */
function leaf(c, x, y, a, l, col, z) {
  z = z || .02; const u = Math.cos(a), v = Math.sin(a), p = (s, t) => [x + u * s * l - v * t * l, y + v * s * l + u * t * l];
  for (const [s, t, d, L, w] of [[.52, 0, 0, .50, .20], [.36, .20, .62, .32, .13], [.36, -.20, -.62, .32, .13]]) { const q = p(s, t); c.ell(q[0], q[1], z, L * l, w * l, .045 * l + .014, { rot: [0, 0, a + d], k: .018, c: col }); }
  const m = p(0, 0), e = p(.98, 0); c.cone([m[0], m[1], z + .045 * l + .012], .010, [e[0], e[1], z + .02 * l + .006], .006, { k: .006, sub: 1 });
}
const stem = (c, P, col) => c.tube(P.map(q => [q[0], q[1], q[2] || .01]), P.map((_, i) => .034 - i * .003), { k: .012, c: col || GD, n: 4 });

/* 影壁中心盒子：寬 4.6、高 3.0 */
function medal() {
  const c = new GG.Clay();
  for (const s of [-1, 1]) { stem(c, [[0, -1.18], [s * .75, -1.0], [s * 1.25, -.45], [s * 1.60, .15]]); stem(c, [[0, -1.18], [s * .55, -.60], [s * .95, .35], [s * .70, .95]]); stem(c, [[s * 1.25, -.45], [s * 1.75, -.55], [s * 2.05, -.10]]); }
  for (const s of [-1, 1]) for (const [x, y, a, l, k] of [[.42, -1.10, -.35, .52, 0], [.95, -.98, -.1, .50, 1], [1.45, -.72, .1, .46, 0], [.62, -.62, .3, .46, 1], [1.80, .30, .7, .46, 0], [1.55, .62, 1.0, .44, 1], [1.12, .82, .5, .44, 0], [.98, 1.02, 1.2, .40, 1], [.36, 1.02, 1.3, .44, 0], [.30, -.86, -1.1, .42, 1], [2.05, -.28, -.2, .36, 1], [.98, .05, .1, .40, 0], [1.98, .02, .9, .34, 1], [.10, .86, 1.75, .40, 1]]) leaf(c, s * x, y, s > 0 ? a : PI - a, l, k ? GN : GD, .03);
  peony(c, 0, -.02, .74, YL, WH, .06); for (const s of [-1, 1]) { peony(c, s * 1.32, .16, .50, WH, YL, .05); peony(c, s * .72, 1.02, .34, YL, YL, .05); peony(c, s * .78, -.92, .34, WH, WH, .05); peony(c, s * 2.02, -.30, .24, YL, WH, .04); }
  c.ell(0, 1.28, .05, .13, .19, .10, { c: YL, k: .01 }).ell(0, 1.18, .05, .15, .09, .10, { c: GN, k: .02 });
  return c;
}
/* 岔角：直角在原點、向 +x +y 展開，約 1.15 見方 */
function corner() {
  const c = new GG.Clay(); stem(c, [[.06, .06], [.30, .32], [.62, .34], [1.02, .14]]); stem(c, [[.06, .06], [.32, .30], [.34, .62], [.14, 1.02]]);
  for (const [x, y, a, l, k] of [[.62, .30, -.2, .34, 0], [.30, .62, 1.77, .34, 0], [.82, .12, .1, .30, 1], [.12, .82, 1.47, .30, 1], [.52, .52, .78, .34, 1], [.16, .10, -.1, .30, 0], [.10, .16, 1.67, .30, 0]]) leaf(c, x, y, a, l, k ? GN : GD, .02);
  peony(c, .34, .34, .27, YL, WH, .04); peony(c, .92, .20, .14, WH, YL, .03); peony(c, .20, .92, .14, WH, YL, .03); return c;
}
GG.buildCurios = function (q) {
  const S = GG.SC, M = GG.M, hi = q.key === 'low' ? 1.6 : q.taa ? .72 : 1, far = 40 * q.lod, A = { ao: .10, tone: .55 }, D = o => Object.assign({ dist: far, max: 420, cell: 60, castFar: false }, o);
  { const c = medal(); S.medal = new GG.Scatter('medal', c.mesh(.030 * hi, A), c.mesh(.075, A), M.glaze, D()); } { const c = corner(); S.medalc = new GG.Scatter('medalc', c.mesh(.022 * hi, A), c.mesh(.055, A), M.glaze, D()); }
  // 橋頭小石獅：蹲坐蓮座，連座高 .52
  { const f = [0, 1].map(k => GG.sculptures.lion(!!k)), g = (c, h) => c.mesh(h, { ao: .22, tone: .5 }).scale(.158, .158, .158); f.forEach((c, k) => { S['plion' + k] = new GG.Scatter('plion' + k, g(c, .060 * Math.max(1, hi)), g(c, .16), M.marble, D({ dist: 14 * q.lod, max: 160 })); }); }
};
/* 金殿：下方上圓、鎏金瓦壟、四面槅扇。原點在石座頂 */
GG.goldHall = function (B) {
  const c = C(0xeab84a), d = C(0xc08a28), k = C(0xd9a236), m = 'metal'; const bx = (x0, y0, z0, x1, y1, z1, col, f) => B.box(m, x0, y0, z0, x1, y1, z1, col || c, f ? { f } : undefined);
  for (const [r, a, b] of [[.70, 0, .05], [.64, .05, .11], [.67, .11, .16]]) bx(-r, a, -r, r, b, r, k); // 須彌座
  const R = .50, H = .92, y0 = .16; bx(-R + .05, y0, -R + .05, R - .05, y0 + H, R - .05, d, 'nsew');
  GG.sides(B, 2 * R, 2 * R, (i, L, hd) => { for (let j = 0; j <= 4; j++) { const x = -R + .5 * R * j; B.cyl(m, x, y0, y0 + H, hd, .026, 8, c); B.ball(m, x, y0 + .012, hd, .040, .016, .040, c, 8, 3); }
    for (let j = 0; j < 4; j++) { const a = -R + .5 * R * j + .035, b = a + .5 * R - .07, z = hd - .012, e = .014, F = (x0, ya, x1, yb, zz, col) => bx(x0, ya, zz - .02, x1, yb, zz, col, 'nstbew'); F(a, y0 + .02, a + e, y0 + .74, z, c); F(b - e, y0 + .02, b, y0 + .74, z, c); for (const y of [.02, .28, .34, .72]) F(a, y0 + y, b, y0 + y + e, z, c);
      for (let t = 1; t < 6; t++) F(lerp(a, b, t / 6) - .0035, y0 + .35, lerp(a, b, t / 6) + .0035, y0 + .72, z - .004, c); for (let t = 1; t < 10; t++) F(a, y0 + .35 + .037 * t - .0035, b, y0 + .35 + .037 * t + .0035, z - .006, c); B.ball(m, (a + b) / 2, y0 + .16, z - .014, .062, .082, .018, c, 10, 5); B.ball(m, (a + b) / 2, y0 + .16, z - .004, .026, .040, .016, k, 8, 4); }
    bx(-R - .02, y0 + .76, hd - .03, R + .02, y0 + .83, hd + .025, k, 'nstb'); bx(-R - .02, y0 + .85, hd - .03, R + .02, y0 + H, hd + .02, c, 'nstb'); for (let j = 0; j < 13; j++) { const x = lerp(-R, R, j / 12); for (let t = 0; t < 3; t++) bx(x - .016 - .006 * t, y0 + H + .024 * t, hd - .02, x + .016 + .006 * t, y0 + H + .024 * t + .018, hd + .03 + .030 * t, t & 1 ? k : c, 'nsewb'); } });
  // 下層方檐
  const E = .80, I = .40, ya = y0 + H + .07, HH = .26, f = v => ya + HH * (v * .66 + v * v * .34), cor = (x, v) => .10 * Math.pow(clamp((Math.abs(x) / lerp(E, I, v) - .55) / .45, 0, 1), 2) * (1 - v); const N = 11;
  for (let s = 0; s < 4; s++) { B.push().rotY(s * PI / 2); B.grid(m, 14, 6, (i, j, p) => { const w = lerp(E, I, j), x = (i * 2 - 1) * w; p[0] = x; p[1] = f(j) + cor(x, j); p[2] = w; p[3] = i; p[4] = j; p[5] = 1; }, c); B.grid(m, 14, 1, (i, j, p) => { const w = lerp(E, R + .02, j), x = (i * 2 - 1) * w; p[0] = x; p[1] = lerp(f(0) + cor(x, 0) - .028, ya - .012, j); p[2] = w; p[3] = i; p[4] = j; p[5] = .5; }, d, true);
    for (let i = -N; i <= N; i++) { const x = i / N * (E - .03), P = []; for (let j = 0; j <= 5; j++) { const v = j / 5 * (Math.abs(x) <= I ? 1 : (E - Math.abs(x)) / (E - I)); P.push([x, f(v) + cor(x, v) + .004, lerp(E, I, v) + (j ? 0 : .012)]); } if (P[0][2] - P[5][2] < .02) continue; B.sweep(m, P, [[.017, 0], [.011, .017], [0, .022], [-.011, .017], [-.017, 0]], c); B.ball(m, x, P[0][1] + .004, E + .012, .019, .019, .008, k, 8, 4); }
    const P = []; for (let j = 0; j <= 6; j++) { const v = j / 6, w = lerp(E, I, v); P.push([w, f(v) + .10 * (1 - v) + .012, w]); } B.sweep(m, P, [[.030, 0], [.030, .040], [.012, .058], [-.012, .058], [-.030, .040], [-.030, 0]], k); for (let j = 0; j < 3; j++) B.ball(m, P[0][0] - .05 * j - .03, P[0][1] + .062 - j * .012, P[0][2] - .05 * j - .03, .016, .026, .016, c, 6, 4); B.pop(); }
  // 圓身與圓攢尖
  const y1 = ya + HH; B.cyl(m, 0, y1 - .05, y1 + .30, 0, .40, 28, d, {}); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; B.cyl(m, .405 * Math.cos(a), y1 - .02, y1 + .30, .405 * Math.sin(a), .020, 7, c); } B.lathe(m, 0, y1, 0, [[.415, 0], [.440, .012], [.440, .040], [.412, .050]], 32, k); B.lathe(m, 0, y1 + .22, 0, [[.415, 0], [.440, .012], [.440, .060], [.50, .080]], 32, k);
  const y2 = y1 + .30, Q = .66, G = v => y2 + .46 * (v * .55 + v * v * .45); B.grid(m, 40, 8, (i, j, p) => { const a = i * 2 * PI, r = lerp(Q, .05, j); p[0] = r * Math.sin(a); p[1] = G(j); p[2] = r * Math.cos(a); p[3] = i; p[4] = j; p[5] = 1; }, c); B.grid(m, 40, 1, (i, j, p) => { const a = i * 2 * PI, r = lerp(Q, .42, j); p[0] = r * Math.sin(a); p[1] = lerp(G(0) - .026, y2 - .006, j); p[2] = r * Math.cos(a); p[3] = i; p[4] = j; p[5] = .5; }, d, true);
  for (let i = 0; i < 36; i++) { const a = i / 36 * PI * 2, P = []; for (let j = 0; j <= 6; j++) { const v = j / 6 * (i & 1 ? .62 : .96), r = lerp(Q, .05, v); P.push([r * Math.sin(a), G(v) + .004, r * Math.cos(a)]); } B.sweep(m, P, [[.016, 0], [.010, .016], [0, .021], [-.010, .016], [-.016, 0]], c, { scale: t => 1 - .55 * t }); B.ball(m, (Q + .008) * Math.sin(a), G(0) + .004, (Q + .008) * Math.cos(a), .018, .018, .018, k, 7, 4); }
  B.lathe(m, 0, y2 + .43, 0, [[.10, 0], [.13, .02], [.12, .05], [.07, .07], [.06, .10], [.11, .13], [.14, .17], [.14, .20], [.09, .24], [.05, .27], [.07, .30], [.09, .35], [.08, .40], [.03, .46], [0, .49]], 20, c);
};
/* 靈沼軒：西式石構一層、鐵構二層，四角亭與中央八角亭，未完工的骨架 */
GG.ironPalace = function (B) {
  const st = C(0xe6dfd0), sd = C(0xcfc6b4), ir = C(0x54544e), rust = C(0x6e4c38), W = 7.0, D = 4.6, T = 4.6; const bar = (a, b, r, col, sg) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; if (Math.hypot(dx, dz) < 1e-4) B.cyl('bronze', a[0], Math.min(a[1], b[1]), Math.max(a[1], b[1]), a[2], r, sg || 6, col || ir); else B.sweep('bronze', [a, b], [[r, -r], [r, r], [-r, r], [-r, -r], [r, -r]], col || ir, { fix: Math.abs(dz) > Math.abs(dx) ? 1 : 0 }); };
  // 石作：花崗石臺、券廊、腰檐
  B.box('marble', -W - 2.2, 0, -D - 2.2, W + 2.2, .42, D + 2.2, sd, { f: 'nsewt' }); B.box('marble', -W - 1.9, .42, -D - 1.9, W + 1.9, .62, D + 1.9, st, { f: 'nsewt' }); B.push().move(0, .62, 0);
  GG.sides(B, 2 * W, 2 * D, (i, L, hd) => { const n = i < 2 ? 5 : 3, l = L - 2.2, w = l / n, arcs = Array.from({ length: n }, (_, k) => [-l / 2 + (k + .5) * w, w * .52, 1.75, 0]); for (const [zz, s] of [[hd, 1], [hd - .5, -1]]) { if (s < 0) { B.push().move(0, 0, zz).rotY(PI); GG.faceN(B, 'marble', -L / 2, L / 2, T, arcs.map(q => [-q[0], q[1], q[2], 0]), 0, sd); B.pop(); } else GG.faceN(B, 'marble', -L / 2, L / 2, T, arcs, zz, st); }
    for (const q of arcs) { const r = q[1] / 2, P = []; for (let a = 0; a <= 12; a++) { const t = a / 12 * PI; P.push([q[0] + Math.cos(t) * r, q[2] + Math.sin(t) * r]); } for (let a = 0; a < 12; a++) { const A = P[a], E = P[a + 1]; B.quad('marble', [A[0], A[1], hd], [A[0], A[1], hd - .5], [E[0], E[1], hd - .5], [E[0], E[1], hd], [0, 0, .5, .3], sd, .5); } for (const s of [-1, 1]) { const x = q[0] + s * r; s < 0 ? B.quad('marble', [x, 0, hd], [x, 0, hd - .5], [x, q[2], hd - .5], [x, q[2], hd], [0, 0, .5, 1.75], sd, .5) : B.quad('marble', [x, 0, hd - .5], [x, 0, hd], [x, q[2], hd], [x, q[2], hd - .5], [0, 0, .5, 1.75], sd, .5); }
      const O = []; for (let a = 0; a <= 14; a++) { const t = .03 + a / 14 * (PI - .06); O.push([q[0] + Math.cos(t) * (r + .10), q[2] + Math.sin(t) * (r + .10), hd + .02]); } B.sweep('marble', O, [[.07, -.10], [.07, .10], [-.07, .10], [-.07, -.10]], st); B.box('marble', q[0] - .13, q[2] + r + .02, hd, q[0] + .13, q[2] + r + .42, hd + .16, st, { f: 'nsewtb' }); B.box('marble', q[0] - r - .22, q[2] - .10, hd, q[0] - r + .02, q[2] + .06, hd + .10, st); B.box('marble', q[0] + r - .02, q[2] - .10, hd, q[0] + r + .22, q[2] + .06, hd + .10, st); }
    for (let k = 0; k <= n; k++) { const x = -l / 2 + k * w; B.box('marble', x - .16, 0, hd, x + .16, T - .62, hd + .10, st, { f: 'sew' }); B.box('marble', x - .21, T - .74, hd, x + .21, T - .60, hd + .16, st); B.box('marble', x - .21, 0, hd, x + .21, .30, hd + .15, st, { f: 'sewt' }); }
    B.quad('carve', [-L / 2, T - .60, hd + .04], [L / 2, T - .60, hd + .04], [L / 2, T - .12, hd + .04], [-L / 2, T - .12, hd + .04], [0, 0, Math.round(L / 1.9), 1], st, .9); B.box('marble', -L / 2 - .1, T - .14, hd - .5, L / 2 + .1, T, hd + .24, st, { f: 'stbew' }); });
  B.box('marble', -W, T - .10, -D, W, T, D, sd, { f: 'tb' });
  const ring = (kx, kz, r, y, w, n, col) => { for (let k = 0; k < n; k++) { const a = (k + .5) / n * PI * 2, b = (k + 1.5) / n * PI * 2; bar([kx + r * Math.cos(a), y, kz + r * Math.sin(a)], [kx + r * Math.cos(b), y, kz + r * Math.sin(b)], w, col); } };
  /* 鐵亭：柱、三道圈梁、券拱、欄杆、肋架穹頂 */
  const kiosk = (kx, kz, r, y, h, dome, n) => { const V = Array.from({ length: n }, (_, k) => { const a = (k + .5) / n * PI * 2; return [kx + r * Math.cos(a), kz + r * Math.sin(a)]; });
    for (const v of V) { bar([v[0], y, v[1]], [v[0], y + h, v[1]], .062, ir, 8); B.cyl('bronze', v[0], y, y + .22, v[1], .11, 8, ir); B.cyl('bronze', v[0], y + h - .30, y + h - .18, v[1], .10, 8, ir); }
    ring(kx, kz, r, y + .06, .035, n); ring(kx, kz, r, y + .82, .035, n); ring(kx, kz, r, y + h - .55, .030, n); ring(kx, kz, r + .02, y + h, .060, n);
    for (let k = 0; k < n; k++) { const A = V[k], E = V[(k + 1) % n], P = []; for (let i = 1; i < 6; i++) { const t = i / 6; bar([lerp(A[0], E[0], t), y + .06, lerp(A[1], E[1], t)], [lerp(A[0], E[0], t), y + .82, lerp(A[1], E[1], t)], .012, ir, 4); } for (let i = 0; i <= 8; i++) { const t = i / 8; P.push([lerp(A[0], E[0], t), y + h - .98 + .42 * Math.sin(PI * t), lerp(A[1], E[1], t)]); } for (let i = 0; i < 8; i++) bar(P[i], P[i + 1], .020); for (const t of [.25, .5, .75]) bar([lerp(A[0], E[0], t), y + h - .98 + .42 * Math.sin(PI * t), lerp(A[1], E[1], t)], [lerp(A[0], E[0], t), y + h, lerp(A[1], E[1], t)], .012, ir, 4); }
    const R = r + .28, pr = t => [R * Math.cos(t * PI / 2) + .10 * (t > 0 ? 1 : 0), y + h + .06 + dome * Math.sin(t * PI / 2) + (t > .8 ? (t - .8) * dome * .9 : 0)]; B.lathe('bronze', kx, 0, kz, [[R + .10, y + h], [R + .10, y + h + .07], [R, y + h + .10]].concat([.0, .2, .4, .6, .8, .94].map(t => pr(t))), n, rust, {}); for (let k = 0; k < n; k++) { const a = (k + .5) / n * PI * 2, P = [0, .2, .4, .6, .8, .94].map(t => { const q = pr(t); return [kx + (q[0] + .015) * Math.cos(a), q[1] + .01, kz + (q[0] + .015) * Math.sin(a)]; }); for (let i = 0; i < 5; i++) bar(P[i], P[i + 1], .024); }
    const e = pr(.94); B.lathe('bronze', kx, e[1], kz, [[.20, -.02], [.22, .06], [.10, .12], [.07, .26], [.15, .36], [.15, .44], [.06, .54], [.022, .70], [.018, 1.15], [0, 1.2]], 10, ir); };
  B.push().move(0, T, 0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { B.cyl('marble', a * (W + .15), -T, -.14, b * (D + .15), 1.42, 8, st, { u1: 6 }); B.lathe('marble', a * (W + .15), -.62, b * (D + .15), [[1.44, 0], [1.52, .06], [1.52, .14], [1.44, .20], [1.44, .44], [1.62, .54], [1.62, .64], [0, .64]], 8, st); B.lathe('marble', a * (W + .15), -T, b * (D + .15), [[1.60, 0], [1.60, .26], [1.44, .34]], 8, st); kiosk(a * (W + .15), b * (D + .15), 1.22, 0, 3.1, 1.25, 8); }
  kiosk(0, 0, 2.15, 0, 5.2, 1.9, 8);
  // 四面鐵柱廊與連繫梁
  GG.sides(B, 2 * W, 2 * D, (i, L, hd) => { const n = i < 2 ? 5 : 3, l = L - 2.4, y = 3.1; for (let k = 0; k <= n; k++) { const x = lerp(-l / 2, l / 2, k / n); bar([x, 0, hd - .1], [x, y, hd - .1], .07, ir, 8); B.cyl('bronze', x, 0, .22, hd - .1, .12, 8, ir); B.cyl('bronze', x, y - .28, y - .16, hd - .1, .11, 8, ir); if (k < n) { const x2 = lerp(-l / 2, l / 2, (k + 1) / n), P = []; for (let t = 0; t <= 8; t++) P.push([lerp(x, x2, t / 8), y - .92 + .52 * Math.sin(PI * t / 8), hd - .1]); for (let t = 0; t < 8; t++) bar(P[t], P[t + 1], .024); for (let t = 1; t < 9; t++) bar([lerp(x, x2, t / 9), .10, hd - .1], [lerp(x, x2, t / 9), .84, hd - .1], .013, ir, 4); } }
    for (const [yy, r] of [[.10, .030], [.86, .040], [y, .085], [y - .42, .030]]) bar([-l / 2, yy, hd - .1], [l / 2, yy, hd - .1], r); });
  for (const x of [-4.4, -2.2, 2.2, 4.4]) bar([x, 3.1, -D + .1], [x, 3.1, D - .1], .060, rust); for (const z of [-2.1, 2.1]) bar([-W + .1, 3.02, z], [W - .1, 3.02, z], .060, rust);
  B.pop(); B.pop();
};
})();
