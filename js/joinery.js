/* 紫禁城 · joinery：大木與裝修的近景模件。斗栱有卷殺、昂嘴與升斗；隔扇有邊梃、菱花欞條與花蕊 */
(function () {
'use strict';
const GG = window.GG, PI = Math.PI, W3 = [255, 255, 255], lerp = GG.lerp;
const mid = n => { const u = GG.AT[n].uv; return [(u[0] + u[2]) / 2, (u[1] + u[3]) / 2]; };
/* 內縮多邊形（逆時針） */
const inset = (P, d) => P.map((p, i) => { const n = P.length, a = P[(i + n - 1) % n], c = P[(i + 1) % n], N = (u, v) => { const x = v[0] - u[0], y = v[1] - u[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; }, m = N(a, p), q = N(p, c), k = d / Math.max(.45, 1 + m[0] * q[0] + m[1] * q[1]); return [p[0] + (m[0] + q[0]) * k, p[1] + (m[1] + q[1]) * k]; });
/* 板：外廓 P 置於平面 at(u,v,w)，正面 w1、背面 w0；金線勾邊、內填本色 */
function plate(b, P, w0, w1, at, main, o) {
  o = o || {}; const k = b.bucket('atlas'), um = mid(main), ug = mid('SW_Y'), n = P.length, sk = o.sky || .55, col = o.col || W3, A = at(0, 0, 0), dir = (u, v, w) => { const q = at(u, v, w); return [q[0] - A[0], q[1] - A[1], q[2] - A[2]]; };
  const V = P.map(p => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.isClockWise(V)) { V.reverse(); P = P.slice().reverse(); } const T = THREE.ShapeUtils.triangulateShape(V, []), I = inset(P, o.rim === undefined ? .016 : o.rim);
  const face = (w, s) => { k.need(n * 4, n * 6 + T.length * 3); const N = dir(0, 0, s), put = (q, u, c) => { const p = at(q[0], q[1], w); return b.vert(k, p[0], p[1], p[2], N[0], N[1], N[2], u[0], u[1], c, sk); }, f = (a, c, d) => s * o.hand > 0 ? b.tri(k, a, c, d) : b.tri(k, a, d, c); let i0 = k.n; for (const p of P) put(p, ug, W3); for (const p of I) put(p, ug, W3); for (let i = 0; i < n; i++) { const j = (i + 1) % n; f(i0 + i, i0 + j, i0 + n + j); f(i0 + i, i0 + n + j, i0 + n + i); } i0 = k.n; for (const p of I) put(p, um, col); for (const t of T) f(i0 + t[0], i0 + t[1], i0 + t[2]); };
  face(w1, 1); if (o.back) face(w0, -1);
  const c2 = GG.mul(col, .82); for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], ex = q[0] - p[0], ey = q[1] - p[1], l = Math.hypot(ex, ey) || 1, N = dir(ey / l, -ex / l, 0); if (o.skip && o.skip(p, q)) continue; k.need(4, 6); const i0 = k.n; for (const [r, w] of [[p, w0], [q, w0], [q, w1], [p, w1]]) { const a = at(r[0], r[1], w); b.vert(k, a[0], a[1], a[2], N[0], N[1], N[2], um[0], um[1], c2, sk * .86); } if (o.hand > 0) { b.tri(k, i0, i0 + 1, i0 + 2); b.tri(k, i0, i0 + 2, i0 + 3); } else { b.tri(k, i0, i0 + 2, i0 + 1); b.tri(k, i0, i0 + 3, i0 + 2); } }
}
const XY = z => (u, v, w) => [u, v, z + w], ZY = x => (u, v, w) => [x + w, v, u];
/* 升斗：上平、下欹 */
function dou(b, x, y, z, w, h, d, sw, sk) {
  const k = b.bucket('atlas'), u = GG.AT[sw].uv, a = w / 2, c = d / 2, t = .72, y1 = y + h * .46; const side = (P, N) => { k.need(4, 6); const i0 = k.n; P.forEach((p, i) => b.vert(k, p[0], p[1], p[2], N[0], N[1], N[2], [u[0], u[2], u[2], u[0]][i], [u[1], u[1], u[3], u[3]][i], W3, sk)); b.tri(k, i0, i0 + 1, i0 + 2); b.tri(k, i0, i0 + 2, i0 + 3); };
  for (const [X, Z, r] of [[a, c, 0], [c, a, PI / 2], [c, a, -PI / 2]]) { const cs = Math.cos(r), sn = Math.sin(r), R = (px, py, pz) => [x + px * cs + pz * sn, py, z - px * sn + pz * cs], N = (px, py, pz) => [px * cs + pz * sn, py, -px * sn + pz * cs]; side([R(-X * t, y, Z * t), R(X * t, y, Z * t), R(X, y1, Z), R(-X, y1, Z)], N(0, -.5, 1)); side([R(-X, y1, Z), R(X, y1, Z), R(X, y + h, Z), R(-X, y + h, Z)], N(0, 0, 1)); }
}
/* 一攢斗栱：n 為出踩層數，v 為青綠相間 */
function dougong(b, n, v) {
  const A = v ? 'SW_G' : 'SW_B', G = v ? 'SW_B' : 'SW_G', st = .82 / n, ah = st * .60, sh = st * .40, pj = .245, sk = z => lerp(.36, .60, Math.min(1, z / .7));
  // 栱墊板：朱地、三寶珠
  b.quad('atlas', [-.5, 0, .045], [.5, 0, .045], [.5, 1, .045], [-.5, 1, .045], [...mid('SW_R'), mid('SW_R')[0] + .002, mid('SW_R')[1] + .002], [205, 180, 180], .34);
  const disc = (x, y, z, r, sw, c) => { const k = b.bucket('atlas'), m = mid(sw), i0 = k.n; k.need(10, 24); b.vert(k, x, y, z, 0, 0, 1, m[0], m[1], c || W3, .42); for (let i = 0; i <= 8; i++) { const a = i / 8 * 2 * PI; b.vert(k, x + Math.cos(a) * r, y + Math.sin(a) * r * .9, z, 0, 0, 1, m[0], m[1], c || W3, .42); } for (let i = 0; i < 8; i++) b.tri(k, i0, i0 + 1 + i, i0 + 2 + i); };
  for (const e of [-1, 1]) { const X = e * .485; for (const [dx, y, r, s] of [[0, .33, .058, A], [-.055, .20, .058, G], [.055, .20, .058, G]]) { disc(X + dx * e, y, .050, r, 'SW_Y'); disc(X + dx * e, y, .054, r * .66, s); } }
  dou(b, 0, 0, .06, .30, .17, .30, G, .5); // 坐斗
  for (let i = 0; i < n; i++) {
    const y = .15 + i * st, top = i === n - 1, z = i * pj;
    for (let k = 0; k <= i; k++) { // 瓜栱、萬栱、枋
      const zz = k * pj + .045, d = i - k, a = d ? .385 : .245; if (d > 1) { b.box('atlas', -.5, y + ah * .2, zz - .035, .5, y + ah, zz + .035, W3, { full: GG.AT[k & 1 ? G : A].uv, f: 'sb', sky: sk(zz) }); continue; }
      const r = ah * .52, P = [[-a, y + ah], [-a, y + r], [-a + .022, y + r * .52], [-a + .055, y + r * .18], [-a + .10, y], [a - .10, y], [a - .055, y + r * .18], [a - .022, y + r * .52], [a, y + r], [a, y + ah]];
      plate(b, P, -.042, .042, XY(zz), (k + d) & 1 ? G : A, { sky: sk(zz), hand: 1, skip: (p, q) => p[1] > y + ah - .001 && q[1] > y + ah - .001 }); for (const s of [-1, 0, 1]) if (s || k === i) dou(b, s * (a - .055), y + ah, zz, .125, sh, .125, (k + d) & 1 ? A : G, sk(zz) - .03);
    }
    // 翹、昂、耍頭
    const e = z + pj + .05; let P; if (i === 0 && n > 2) P = [[-.06, y + ah], [-.06, y], [e - .13, y], [e - .06, y + ah * .12], [e - .02, y + ah * .34], [e, y + ah * .62], [e, y + ah]];
    else if (top) P = [[-.06, y + ah], [-.06, y], [e - .10, y], [e - .07, y - .01], [e + .02, y + .02], [e + .045, y + ah * .45], [e - .005, y + ah * .62], [e - .02, y + ah]];
    else P = [[-.06, y + ah], [-.06, y], [e - .16, y - .005], [e + .04, y - .115], [e + .115, y - .125], [e + .125, y - .075], [e + .03, y + ah * .34], [e - .07, y + ah]];
    plate(b, P, -.052, .052, ZY(0), A, { sky: .56, hand: -1, back: true, skip: (p, q) => p[0] < -.05 && q[0] < -.05 }); if (!top) dou(b, 0, y + ah, z + pj + .02, .15, sh, .15, G, .54);
  }
  // 挑檐枋與蓋斗板
  const zf = n * pj - .01; b.box('atlas', -.505, .915, zf - .045, .505, 1, zf + .045, W3, { full: GG.AT.SW_G.uv, f: 'sb', sky: .55 }); { const m = mid('SW_R'); b.quad('atlas', [-.5, .84, .06], [.5, .84, .06], [.5, .93, zf - .04], [-.5, .93, zf - .04], [m[0], m[1], m[0] + .002, m[1] + .002], [190, 170, 170], .36); }
}

/* 隔扇：與 atlas 圖樣逐線對位，加上厚度。x、y 為 0..1，z 為公尺 */
function lattice(b, U, W, H, x0, y0, x1, y1, s) { // 皆為圖樣像素，y 向下
  const m = 'atlas', k = b.bucket(m), h = s * Math.sqrt(3) / 2, Z0 = .004, Z1 = .024, hw = 2.3, dk = mid('SW_R'), T = Math.sqrt(3), uv = (x, y) => [lerp(U[0], U[2], x / W), lerp(U[3], U[1], y / H)], q = (x, y, z, n, c, sk, flat) => { const t = flat ? dk : uv(x, y); return b.vert(k, x / W, 1 - y / H, z, n[0], n[1], n[2], t[0], t[1], c, sk); };
  const bar = (ax, ay, bx, by) => { // 裁於格心之內
    let t0 = 0, t1 = 1; const dx = bx - ax, dy = by - ay; for (const [p, d, lo, hi] of [[ax, dx, x0, x1], [ay, dy, y0, y1]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return; continue; } let a = (lo - p) / d, c = (hi - p) / d; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); } if (t1 - t0 < .002) return;
    const A = [ax + dx * t0, ay + dy * t0], B = [ax + dx * t1, ay + dy * t1], l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < 6) return; const nx = -(B[1] - A[1]) / l * hw, ny = (B[0] - A[0]) / l * hw; k.need(12, 18); let i = k.n; // 正面
    q(A[0] + nx, A[1] + ny, Z1, [0, 0, 1], W3, .74); q(B[0] + nx, B[1] + ny, Z1, [0, 0, 1], W3, .74); q(B[0] - nx, B[1] - ny, Z1, [0, 0, 1], W3, .74); q(A[0] - nx, A[1] - ny, Z1, [0, 0, 1], W3, .74); const ori = (B[0] - A[0]) * -(-ny - ny) - -(B[1] - A[1]) * (-nx - nx) > 0; ori ? (b.tri(k, i, i + 1, i + 2), b.tri(k, i, i + 2, i + 3)) : (b.tri(k, i, i + 2, i + 1), b.tri(k, i, i + 3, i + 2));
    for (const s of [1, -1]) { i = k.n; const N = [nx * s / hw, -ny * s / hw, 0], c = [120, 96, 92]; q(A[0] + nx * s, A[1] + ny * s, Z0, N, c, .5, 1); q(B[0] + nx * s, B[1] + ny * s, Z0, N, c, .5, 1); q(B[0] + nx * s, B[1] + ny * s, Z1, N, c, .62, 1); q(A[0] + nx * s, A[1] + ny * s, Z1, N, c, .62, 1); (s > 0) === ori ? (b.tri(k, i, i + 2, i + 1), b.tri(k, i, i + 3, i + 2)) : (b.tri(k, i, i + 1, i + 2), b.tri(k, i, i + 2, i + 3)); } };
  const Wd = x1 - x0, Hd = y1 - y0; for (let j = -Math.ceil(Hd / s) - 4; j < Wd / s * 1.2 + Math.ceil(Hd / s); j++) { const X = x0 + j * s; bar(X, y0, X + Hd / T, y1); bar(X, y1, X + Hd / T, y0); } for (let j = 0; j <= Hd / h + 1; j++) bar(x0, y0 + j * h, x1, y0 + j * h);
  for (let j = 0; j <= Hd / h + 1; j++) for (let i = -1; i <= Wd / s + 1; i++) { const px = x0 + (i + (j & 1) * .5) * s, py = y0 + j * h; if (px < x0 + 3 || px > x1 - 3 || py < y0 + 3 || py > y1 - 3) continue; k.need(7, 18); const g = mid('SW_Y'), c0 = k.n; b.vert(k, px / W, 1 - py / H, Z1 + .009, 0, 0, 1, g[0], g[1], W3, .8); for (let a = 0; a < 6; a++) { const t = a * PI / 3 + PI / 6; b.vert(k, (px + Math.cos(t) * 3.7) / W, 1 - (py - Math.sin(t) * 3.7) / H, Z1 + .001, Math.cos(t) * .7, Math.sin(t) * .7, .7, g[0], g[1], [214, 170, 150], .7); } for (let a = 0; a < 6; a++) b.tri(k, c0, c0 + 1 + a, c0 + 1 + (a + 1) % 6); }
}
/* 邊框：圖樣像素矩形列，正面取原圖、側面取朱色 */
function frame(b, U, W, H, L, t) { for (const [x0, y0, x1, y1] of L) { const a = x0 / W, c = x1 / W, lo = 1 - y1 / H, hi = 1 - y0 / H; b.quad('atlas', [a, lo, t], [c, lo, t], [c, hi, t], [a, hi, t], [lerp(U[0], U[2], a), lerp(U[1], U[3], lo), lerp(U[0], U[2], c), lerp(U[1], U[3], hi)], W3, .78); const m = mid('SW_R'); b.box('atlas', a, lo, 0, c, hi, t, [170, 150, 145], { full: [m[0], m[1], m[0] + .002, m[1] + .002], f: 'tbew', sky: .6 }); } }
GG.joinery = function (mk, q) {
  const S = GG.SC, M = GG.M, D = q.lod, A = GG.AT; const near = q.leaf || (q.join || 0) * .62; if (!near) return;
  if (q.join) for (const [n, t, v] of [['dg3a', 3, 0], ['dg3b', 3, 1], ['dg2a', 2, 0], ['dg2b', 2, 1]]) { const o = S[n]; S[n] = new GG.Scatter(n, mk('atlas', b => dougong(b, t, v)), o.near, M.atlas, { dist: q.join, max: o.dist, cell: 44, cast: false, castFar: false }); }
  const leaf = (nm, parts, lat, extra) => { const r = A[nm], W = r.w / parts, H = r.h, u = r.uv, U = [u[0], u[1], u[0] + (u[2] - u[0]) / parts, u[3]]; return mk('atlas', b => { const m = extra.m, L = lat(H); lattice(b, U, W, H, m, extra.top, W - m, L, 21); frame(b, U, W, H, extra.fr(W, H, L), .034); }); };
  const add = (n, g) => { S[n] = new GG.Scatter(n, g, null, M.atlas, { dist: near, cell: 30, cast: false }); };
  add('leafD', leaf('DOOR4', 4, H => H * .56, { m: 12, top: 30, fr: (W, H, L) => [[0, 0, 11, H], [W - 11, 0, W, H], [11, 0, W - 11, 29], [11, L + 1, W - 11, L + 10], [11, L + 36, W - 11, L + 46], [11, H - 42, W - 11, H - 32], [11, H - 10, W - 11, H]] }));
  add('leafW', leaf('WIN4', 4, H => H * .8, { m: 12, top: 30, fr: (W, H, L) => [[0, 0, 11, H], [W - 11, 0, W, H], [11, 0, W - 11, 29], [11, L + 1, W - 11, L + 10], [11, H - 14, W - 11, H]] }));
  { const r = A.DENG, W = r.w, H = r.h, U = r.uv, m = 20; add('leafL', mk('atlas', b => { // 燈籠框：邊梃與欞條
    frame(b, U, W, H, [[0, 0, m - 1, H], [W - m + 1, 0, W, H], [m - 1, 0, W - m + 1, 17], [m - 1, H - 17, W - m + 1, H]], .034); const q = mid('SW_R'), hw = 3.2, X = m + 8, Y = 26, w = W - 2 * m - 16, h = H - 52, u = w / 2, v = h / 3, a = u * .27, c = v * .33, bar = (x0, y0, x1, y1) => { const vt = Math.abs(x1 - x0) < 1; const L = [vt ? x0 - hw : Math.min(x0, x1), vt ? Math.min(y0, y1) : y0 - hw, vt ? x0 + hw : Math.max(x0, x1), vt ? Math.max(y0, y1) : y0 + hw]; const p = L[0] / W, r2 = L[2] / W, lo = 1 - L[3] / H, hi = 1 - L[1] / H; b.quad('atlas', [p, lo, .022], [r2, lo, .022], [r2, hi, .022], [p, hi, .022], [lerp(U[0], U[2], p), lerp(U[1], U[3], lo), lerp(U[0], U[2], r2), lerp(U[1], U[3], hi)], W3, .76); b.box('atlas', p, lo, .003, r2, hi, .022, [130, 105, 100], { full: [q[0], q[1], q[0] + .002, q[1] + .002], f: vt ? 'ew' : 'tb', sky: .55 }); };
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const x = X + (i + .5) * u, y = Y + (j + .5) * v, e = u * .10; bar(x - a + e, y - c, x + a - e, y - c); bar(x - a + e, y + c, x + a - e, y + c); bar(x - a, y - c + e, x - a, y + c - e); bar(x + a, y - c + e, x + a, y + c - e); for (const s of [-1, 1]) for (const t of [-.45, .45]) { bar(x + s * a, y + t * c, x + s * u / 2, y + t * c); bar(x + t * a, y + s * c, x + t * a, y + s * v / 2); } }
    bar(X, Y, X + w, Y); bar(X, Y + h, X + w, Y + h); bar(X, Y, X, Y + h); bar(X + w, Y, X + w, Y + h); })); }
  add('leafT', leaf('TRANS', 3, H => H - 14, { m: 10, top: 14, fr: (W, H) => [[0, 0, 9, H], [W - 9, 0, W, H], [9, 0, W - 9, 13], [9, H - 13, W - 9, H]] }));
};
/* 為一面裝修佈置隔扇模件：k 為扇數 */
GG.leaves = (B, nm, k, a, b, ya, yb, z, two) => { if (!GG.SC[nm]) return; const w = (b - a) / k; for (let i = 0; i < k; i++) { GG.inst(B, nm, a + i * w, ya, z, [w, 0, 0], [0, yb - ya, 0], [0, 0, 1]); if (two) GG.inst(B, nm, a + (i + 1) * w, ya, z - .1, [-w, 0, 0], [0, yb - ya, 0], [0, 0, -1]); } };
})();
