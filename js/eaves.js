/* 紫禁城 · eaves：檐口。近景以實體模件表現勾頭、滴水、飛椽、檐椽；遠景用彩畫條帶 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, PI = Math.PI, W3 = [255, 255, 255], lerp = GG.lerp, clamp = GG.clamp;
/* 以 th=.42 為準的分層：灰背瓦口、飛椽、檐椽 */
const TB = .134, HF = .110, RR = .088, DL = .46;
GG.EAVE = { TB, HF, RR, DL };

/* 近景模件：x 以一壟（或一椽距）為 1，每件含兩壟；y、z 對瓦件以壟距、對椽以 th/.42 為尺度 */
function tileMod(b) {
  const m = 'eave', R = .25, g = (v, k) => [v, v, v], hq = GG.Q.taa, sg = hq ? 18 : 10; // 手機檔減面
  for (const x of [-.5, .5]) {
    b.push().move(x, -R + .015, 0).rotX(PI / 2); // y 軸轉向 +z
    b.lathe(m, 0, 0, 0, [[R, -.55], [R, .20], [R * 1.05, .22], [R * 1.05, .275], [R * .97, .295], [R * .86, .275]].filter((_, i) => hq || i !== 1), sg, g(236), { us: .02, vs: .02, sky: .95 });
    b.pop();
    b.grid(m, sg, hq ? 4 : 1, (u, v, p) => { const a = u * 2 * PI, r = R * .87 * (1 - v), c = Math.cos(a), s = Math.sin(a); p[0] = x + c * r; p[1] = -R + .015 + s * r; p[2] = .275 + .03 * v * v; p[3] = .25 + c * (1 - v) * .235; p[4] = .5 + s * (1 - v) * .47; p[5] = .95; }, g(246));
  }
  // 滴水：如意舌形
  for (const x of [0, 1]) {
    const H = [[.31, -.13], [.315, -.27], [.29, -.37], [.225, -.43], [.175, -.485], [.115, -.565], [.05, -.625], [0, -.665]].filter((_, i) => hq || !/^(1|3|5|6)$/.test(i)), nt = hq ? 6 : 2, top = i => { const t = i / nt; return [lerp(-.31, .31, t), -.25 + .12 * Math.pow(Math.abs(t * 2 - 1), 2)]; };
    const P = []; for (let i = 0; i <= nt; i++) P.push(top(i)); const right = H.slice(1), left = H.slice(1, -1).reverse().map(q => [-q[0], q[1]]); for (const q of right) P.push(q); for (const q of left) P.push(q);
    const V = P.map(q => new THREE.Vector2(q[0], q[1])); let cw = THREE.ShapeUtils.isClockWise(V); if (cw) { V.reverse(); P.reverse(); } const T = THREE.ShapeUtils.triangulateShape(V, []), k = b.bucket(m), n = P.length, tz = y => .12 - (y + .13) * .18;
    k.need(n * 6, T.length * 6 + n * 12); const i0 = k.n; for (const q of P) b.vert(k, x + q[0] * .93, -.40 + (q[1] + .40) * .94, tz(q[1]) + .055, 0, .17, 1, .75 + q[0] * .72, .5 + (q[1] + .39) * 1.55, g(250), .9); for (const t of T) b.tri(k, i0 + t[0], i0 + t[1], i0 + t[2]);
    { const i1 = k.n; k.need(n, T.length * 3); for (const q of P) b.vert(k, x + q[0], q[1], tz(q[1]), 0, 0, -1, .01, .01, g(150), .55); for (const t of T) b.tri(k, i1 + t[0], i1 + t[2], i1 + t[1]); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = P[i], D = P[j], ex = D[0] - A[0], ey = D[1] - A[1], l = Math.hypot(ex, ey) || 1, nx = ey / l, ny = -ex / l, q = k.n, f = (r, s) => b.vert(k, x + r[0] * (s ? .93 : 1), s ? -.40 + (r[1] + .40) * .94 : r[1], tz(r[1]) + (s ? .055 : 0), nx, ny, s ? .8 : .2, .01, .01, g(214), .8); f(A, 0); f(D, 0); f(D, 1); f(A, 1); b.tri(k, q, q + 1, q + 2); b.tri(k, q, q + 2, q + 3); }
  }
  // 檐頭釘帽
  for (const x of [-.5, .5]) b.lathe(m, x, -.02, -.34, hq ? [[.085, 0], [.095, .05], [.085, .10], [.05, .145], [0, .16]] : [[.088, 0], [.085, .10], [0, .16]], hq ? 8 : 5, g(250), { us: .001, vs: .001, sky: 1 });
  // 板瓦前緣
  for (const x of [0, 1]) b.grid(m, hq ? 6 : 3, 1, (u, v, p) => { const t = u * 2 - 1; p[0] = x + t * .31; p[1] = -.25 + .12 * t * t - (1 - v) * .001; p[2] = lerp(.13, -.45, v); p[3] = p[4] = .01; p[5] = .9; }, g(200));
}
/* 檐角騎脊的單筒勾頭：+z 朝外 */
function cornerMod(b) {
  const m = 'eave', R = .30, g = v => [v, v, v]; b.push().rotX(PI / 2); b.lathe(m, 0, 0, 0, [[R, -.9], [R, .20], [R * 1.06, .22], [R * 1.06, .28], [R * .96, .30], [R * .86, .28]], 18, g(236), { us: .02, vs: .02, sky: .95 }); b.pop();
  b.grid(m, 18, 4, (u, v, p) => { const a = u * 2 * PI, r = R * .87 * (1 - v), c = Math.cos(a), s = Math.sin(a); p[0] = c * r; p[1] = s * r; p[2] = .28 + .03 * v * v; p[3] = .25 + c * (1 - v) * .235; p[4] = .5 + s * (1 - v) * .47; p[5] = .95; }, g(246));
}
/* 當溝：x 沿脊、y 向上、z 向外，尺度為一壟 */
function gouMod(b) {
  const m = 'eave', nx = 6, ny = 3, P = (u, v, p) => { const x = u * 2 - 1, w = .37 * Math.sqrt(Math.max(0, 1 - Math.pow(1 - v, 2.4) * .82)), y = lerp(-.30, .30, v); p[0] = x * w; p[1] = y; p[2] = .02 + .15 * (1 - x * x) * (.55 + .45 * v) + (1 - v) * .05; p[3] = p[4] = .01; p[5] = .72 + .22 * v; };
  b.grid(m, nx, ny, P, [238, 238, 238]);
}
function rafterMod(b) {
  const A = GG.AT, G = A.SW_G.uv, F = A.RAFTEND.uv, cu = i => [lerp(F[0], F[2], i / 16), lerp(F[0], F[2], (i + 1) / 16)], fv = t => lerp(F[3], F[1], t / 96), sq = [fv(53), fv(17)], cr = [fv(92.5), fv(55.5)];
  for (const [x, i] of [[-.5, 5], [.5, 6]]) {
    const w = .25, [u0, u1] = cu(i), uu = t => lerp(u0, u1, t), Z = -.05;
    b.box('atlas', x - w, -HF, -DL - .02, x + w, 0, Z, W3, { full: G, f: 'ewb', sky: .62 });
    b.quad('atlas', [x - w, -HF, Z], [x + w, -HF, Z], [x + w, 0, Z], [x - w, 0, Z], [uu(.2), sq[0], uu(.8), sq[1]], W3, .85);
    b.grid('atlas', 16, 1, (u, v, p) => { const a = u * 2 * PI; p[0] = x + Math.cos(a) * w * .98; p[1] = -HF - RR + Math.sin(a) * RR; p[2] = lerp(-DL + .07, -DL - .34, v); p[3] = lerp(G[0], G[2], .5); p[4] = lerp(G[1], G[3], .5); p[5] = lerp(.62, .5, v); }, W3, true);
    b.grid('atlas', 16, 1, (u, v, p) => { const a = u * 2 * PI, r = 1 - v; p[0] = x + Math.cos(a) * w * .98 * r; p[1] = -HF - RR + Math.sin(a) * RR * r; p[2] = -DL + .07; p[3] = uu(.5 + Math.cos(a) * r * .29); p[4] = (cr[0] + cr[1]) / 2 + Math.sin(a) * r * (cr[1] - cr[0]) * .5; p[5] = .72; }, W3);
  }
}
GG.eaveInstances = function (q) {
  const mk = (mat, fn) => { const b = new GG.Builder(); fn(b); return b.geometry(mat); }, S = GG.SC; if (!GG.M.eave || !q.eave) return;
  S.dgou = new GG.Scatter('dgou', mk('eave', gouMod), null, GG.M.eave, { dist: q.eave * .8, cell: 30, colored: true, cast: false }); S.eaveG = new GG.Scatter('eaveG', mk('eave', cornerMod), null, GG.M.eave, { dist: q.eave, cell: 30, colored: true, cast: false });
  S.eaveT = new GG.Scatter('eaveT', mk('eave', tileMod), null, GG.M.eave, { dist: q.eave, cell: q.taa ? 30 : 14, colored: true, cast: q.key === 'ultra' }); S.eaveR = new GG.Scatter('eaveR', mk('atlas', rafterMod), null, GG.M.atlas, { dist: q.eave * .86, cell: 30, cast: false });
};

/* 檐口：s 為坡面參數，e(x, v) 回傳檐口上任一點 */
GG.eaveRow = function (B, s, e, bandCol) {
  const { pitch, th } = s, k = th / .42, sp = s.sp || pitch * 1.05, lo = s.XL(0), hi = s.XR(0), S = GG.SC, tc = C(bandCol), a = GG.AT.TILEEND.uv, r = GG.AT.RAFTEND.uv, h1 = Math.min(.24, pitch * .62), tb = TB * k, hf = HF * k, two = !!s.two, ld = B.lod;
  if (s.lite) { B.lod = 1; B.lastKey = ''; }
  const quad = (p, q, ya, yb, dz, uv, c, sk) => B.quad('atlas', [p[0], p[1] + ya, p[2] + dz], [q[0], q[1] + ya, q[2] + dz], [q[0], q[1] + yb, q[2] + dz], [p[0], p[1] + yb, p[2] + dz], uv, c, sk);
  const seg = (step, v, fn) => { const n = Math.max(1, Math.round((hi - lo) / step / 2)); for (let m = 0; m < n; m++) { const x0 = lo + 2 * m * step; fn(e(x0, v), e(x0 + 2 * step, v), 0, 1, m & 3); } };
  const near = S.eaveT && (s.two || s.only);
  seg(pitch, 0, (p, q, f0, f1, c) => quad(p, q, -h1 * .8, near ? .035 : h1 * .28, near ? .0 : .02, [lerp(a[0], a[2], (c + f0) / 4), a[1], lerp(a[0], a[2], (c + f1) / 4), a[3]], tc, .95));
  const V = t => lerp(r[3], r[1], t / 96), dk = C(0x5e1a12), pu = (c, f) => lerp(r[0], r[2], ((c * 2 + f * 2) % 16) / 16);
  if (two) {
    seg(sp, 0, (p, q, f0, f1, c) => { quad(p, q, -tb - hf, -tb + .012, -.062 * k, [pu(c, f0), V(53), pu(c, f1 - .001), V(16)], W3, .78); quad(p, q, -tb, -h1 * .4, -.05, [pu(c, 0) + .002, V(6), pu(c, 0) + .004, V(2)], W3, .8); });
    seg(sp, s.v1, (p, q, f0, f1, c) => { quad(p, q, -th, -tb - hf, 0, [pu(c, f0), V(93.5), pu(c, f1 - .001), V(55)], W3, .66); B.quad('paint', [p[0], p[1] - tb - hf, p[2]], [q[0], q[1] - tb - hf, q[2]], [q[0], q[1] - tb, q[2]], [p[0], p[1] - tb, p[2]], [0, 0, 1, 1], dk, .5); });
  } else if (!s.only) { const h2 = th - h1 * .55; if (h2 > .05) seg(sp, 0, (p, q, f0, f1, c) => quad(p, q, -th - .02, -h1 * .55, -.05, [pu(c, f0), r[1], pu(c, f1 - .001), r[3]], W3, .72)); }
  B.lod = ld; B.lastKey = '';
  if (!near) return;
  const col = new THREE.Color(tc[0] / 255, tc[1] / 255, tc[2] / 255), n3 = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], sc = (v, t) => [v[0] * t, v[1] * t, v[2] * t];
  for (let m = 0, n = Math.max(1, Math.round((hi - lo) / pitch / 2)); m < n; m++) { const x = lo + (m * 2 + 1) * pitch; const P = e(x, 0), A = e(Math.max(lo, x - pitch), 0), D = e(Math.min(hi, x + pitch), 0), T = n3(sub(D, A)), z = n3([-T[2], 0, T[0]]), o = [-z[0], 0, -z[2]], Zz = o[2] < 0 ? z : o, Y = cr(Zz, T); GG.inst(B, 'eaveT', P[0], P[1], P[2], sc(T, pitch), sc(Y, pitch), sc(Zz, pitch), col); }
  if (s.vs > 0) for (let m = 0, n = Math.max(1, Math.round((hi - lo) / sp / 2)); m < n; m++) { const x = lo + (m * 2 + 1) * sp; const P = e(x, 0), Q = e(s.fanX ? s.fanX(x, s.v1) : x, s.v1), A = e(Math.max(lo, x - sp), 0), D = e(Math.min(hi, x + sp), 0), T = n3(sub(D, A)), W = n3(sub(P, Q)), Y = n3(cr(W, T)); GG.inst(B, 'eaveR', P[0] - Y[0] * tb, P[1] - Y[1] * tb, P[2] - Y[2] * tb, sc(T, sp), sc(Y, k), sc(W, k)); }
};
})();
