/* 紫禁城 · annex：對照照片補建的小品——弧牆八角門小樓（碧琳館、竹香館）、英華殿三券門、
   奉先門外六角井亭、西華門兩側盝頂長庫、金水河西段的石帶與板橋、料場 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, lerp = GG.lerp, PI = Math.PI, AT = GG.AT, W3 = [255, 255, 255], E = GG.build = GG.build || {};
const uvOf = n => AT[n].uv, MB = 0xefece4, near = (B, f) => { const l = B.lod; B.lod = 1; B.lastKey = ''; f(); B.lod = l; B.lastKey = ''; };

/* ---------- 弧牆小樓 ---------- */
/* o：x,z 樓心；朝東；sc 弧牆進深；tile/trim；name；seed；lamp 1 石燈 2 石座 */
E.lodge = function (B, o) {
  const { x, z } = o, RED = C(0xa8382a), G = C(0x2c8a58), YL = C(0xd9a02c), TQ = C(0x3aa79a), PU = C(0x5a4d86), F2 = 3.05, dp = o.dp || 6.2; GG.occupy(x + 1.5, z, 10, 13);
  // 樓身三間，兩側各附一間低屋，坐在疊石臺上
  const st = { face: 'e', base: 0, platform: false, stairs: [], lanterns: false, tile: o.tile, trim: o.trim, beam: 'SU', d3: 0, sp: .16, chi: .01, lite: 1, back: 'b', side: 'b' };
  E.H(B, Object.assign({}, st, { x, z, y: F2, W: 5.4, D: 3.0, n: 3, xs: [-2.7, -1.25, 1.25, 2.7], m: 1, h: 2.45, bh: .3, dg: .2, r: .11, ov: .95, roof: 'juanxie', rise: 1.5, front: 'w', beasts: 3, name0: o.name }));
  for (const s of [-1, 1]) E.H(B, Object.assign({}, st, { x: x - .15, z: z + s * 3.55, y: F2, W: 1.7, D: 2.3, n: 1, m: 1, h: 1.75, bh: .24, dg: .12, r: .09, ov: .6, roof: 'juanxie', rise: .95, front: 'w', beasts: 0 }));
  B.begin(x, z); B.push().move(x, 0, z).rotY(PI / 2); // 局部 +z 朝東
  GG.plaque(B, o.name, 0, F2 + 2.35, 1.5 + .28, .62, .16);
  B.box('rock', -4.5, 0, -1.6, 4.5, F2, 1.62, C(0xb4aea0), { f: 'nsew' }); B.box('slab', -4.6, F2 - .16, -1.7, 4.6, F2 + .01, 1.78, C(MB), { f: 'nsewt' }); GG.solid(B, -4.6, -1.7, 4.6, 1.75, 0, F2 + 4);
  // 弧牆中線：半橢圓，兩端外撇
  const N = 40, P = [[-5.7, .55], [-5.25, .75]]; for (let i = 0; i <= N; i++) { const t = -PI / 2 + PI * i / N; P.push([5.05 * Math.sin(t), 1.15 + (dp - 1.15) * Math.cos(t)]); } P.push([5.25, .75], [5.7, .55]);
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const Lt = S[S.length - 1], T = .24;
  const at = s => { const q = Math.max(0, Math.min(Lt, s + Lt / 2)); let i = 1; while (i < S.length - 1 && S[i] < q) i++; const a = P[i - 1], b = P[i], t = (q - S[i - 1]) / (S[i] - S[i - 1]), l = S[i] - S[i - 1]; const a0 = P[Math.max(0, i - 2)], b1 = P[Math.min(P.length - 1, i + 1)], n0 = [-(b[1] - a0[1]), b[0] - a0[0]], n1 = [-(b1[1] - a[1]), b1[0] - a[0]], n = [lerp(n0[0], n1[0], t), lerp(n0[1], n1[1], t)], m = Math.hypot(n[0], n[1]); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), n[0] / m, n[1] / m]; };
  const pt = (s, y, d) => { const a = at(s); return [a[0] + a[2] * d, y, a[1] + a[3] * d]; };
  // sd=1 外面、-1 內面；縱帶 s0..s1，上下緣可斜
  const pane = (mat, s0, s1, y0a, y0b, y1a, y1b, d, col, sky) => { if (y1a - y0a < .004 && y1b - y0b < .004) return; const D = Math.abs(d), sd = d < 0 ? -1 : 1; for (const k of [0]) { const a = pt(s0, y0a, D * sd), b = pt(s1, y0b, D * sd), c = pt(s1, y1b, D * sd), e = pt(s0, y1a, D * sd); sd > 0 ? B.quad(mat, a, b, c, e, [s0, y0a, s1, y1a], col, sky) : B.quad(mat, b, a, e, c, [s1, y0b, s0, y1b], col, sky); } };
  const H = 3.05, LO = .86, A = 1.02, K = .60, yb = .30, yt = 2.42, lo = s => Math.abs(s) >= A ? yb + K : Math.abs(s) > A - K ? yb + (Math.abs(s) - (A - K)) : yb, hi = s => Math.abs(s) >= A ? yt - K : Math.abs(s) > A - K ? yt - (Math.abs(s) - (A - K)) : yt;
  const WN = [[2.05, 1.12, TQ], [3.35, .62, YL], [4.25, .62, o.tile === 'G' ? PU : TQ]], cuts = [-Lt / 2, Lt / 2, -A, -(A - K), A - K, A]; for (const w of WN) for (const s of [-1, 1]) cuts.push(s * w[0] - w[1] / 2, s * w[0] + w[1] / 2); for (let s = -Lt / 2; s < Lt / 2; s += .5) cuts.push(s); cuts.sort((p, q) => p - q);
  const wy0 = 1.18, wy1 = 2.36, win = s => WN.some(w => Math.abs(Math.abs(s) - w[0]) < w[1] / 2);
  for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i], b = cuts[i + 1], m = (a + b) / 2; if (b - a < .01) continue; const dr = Math.abs(m) < A;
    for (const d of [T, -T]) { if (dr) { pane('paint', a, b, 0, 0, lo(a), lo(b), d, C(0xb8ab9c)); pane('plaster', a, b, hi(a), hi(b), H, H, d, RED); } else { pane('paint', a, b, 0, 0, LO, LO, d, C(0xb8ab9c)); if (win(m)) { pane('plaster', a, b, LO, LO, wy0, wy0, d, RED); pane('plaster', a, b, wy1, wy1, H, H, d, RED); } else pane('plaster', a, b, LO, LO, H, H, d, RED); }
      pane('glaze', a, b, H - .32, H - .32, H - .27, H - .27, d + Math.sign(d) * .03, YL); pane('glaze', a, b, H - .27, H - .27, H - .09, H - .09, d + Math.sign(d) * .022, G); pane('glaze', a, b, H - .09, H - .09, H, H, d + Math.sign(d) * .05, YL); }
    if (dr) { const p = [pt(a, lo(a), -T), pt(a, lo(a), T), pt(b, lo(b), T), pt(b, lo(b), -T)], q = [pt(a, hi(a), T), pt(a, hi(a), -T), pt(b, hi(b), -T), pt(b, hi(b), T)]; B.quad('marble', p[1], p[2], p[3], p[0], [0, 0, b - a, .5], C(MB), .8); B.quad('marble', q[1], q[2], q[3], q[0], [0, 0, b - a, .5], C(MB), .5); } }
  for (const s of [-1, 1]) { const a = pt(s * A, yb + K, T), b = pt(s * A, yb + K, -T), c = pt(s * A, yt - K, -T), e = pt(s * A, yt - K, T); s > 0 ? B.quad('marble', a, b, c, e, [0, 0, .5, 1], C(MB), .7) : B.quad('marble', b, a, e, c, [0, 0, .5, 1], C(MB), .7); }
  // 八角石門框
  { const f = .17, oc = (a, k) => [[-a + k, yb - (a - A)], [a - k, yb - (a - A)], [a, yb - (a - A) + k], [a, yt + (a - A) - k], [a - k, yt + (a - A)], [-a + k, yt + (a - A)], [-a, yt + (a - A) - k], [-a, yb - (a - A) + k]], I = oc(A, K), O = oc(A + f, K + f * .414); for (const d of [T + .035, -T - .035]) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, q = [I[i], I[j], O[j], O[i]].map(p => pt(p[0], p[1], d)); d > 0 ? B.quad('marble', q[3], q[2], q[1], q[0], [0, 0, 1, .2], C(0xe4dfd3)) : B.quad('marble', q[0], q[1], q[2], q[3], [0, 0, 1, .2], C(0xe4dfd3)); const r = [pt(O[i][0], O[i][1], d), pt(O[j][0], O[j][1], d), pt(O[j][0], O[j][1], d > 0 ? T : -T), pt(O[i][0], O[i][1], d > 0 ? T : -T)]; d > 0 ? B.quad('marble', r[3], r[2], r[1], r[0], [0, 0, 1, .1], C(0xd8d2c5)) : B.quad('marble', r[0], r[1], r[2], r[3], [0, 0, 1, .1], C(0xd8d2c5)); }
    pane('marble', -.46, .46, yt + .22, yt + .22, yt + .56, yt + .56, T + .06, C(0xddd7ca)); }
  // 漏窗：琉璃框，圓環花格
  for (const w of WN) for (const s of [-1, 1]) { const a = s * w[0] - w[1] / 2, b = s * w[0] + w[1] / 2, m = (a + b) / 2, f = .085, fr = (p, q, u, v, e) => { pane('glaze', p, (p + q) / 2, u, u, v, v, e, G); pane('glaze', (p + q) / 2, q, u, u, v, v, e, G); };
    for (const e of [1, -1]) { pane('paint', a, m, wy0, wy0, wy1, wy1, e * (T - .10), C(0x262a28), .5); pane('paint', m, b, wy0, wy0, wy1, wy1, e * (T - .10), C(0x262a28), .5); const d = e * (T + .045); fr(a - f, b + f, wy0 - f, wy0, d); fr(a - f, b + f, wy1, wy1 + f, d); pane('glaze', a - f, a, wy0, wy0, wy1, wy1, d, G); pane('glaze', b, b + f, wy0, wy0, wy1, wy1, d, G); }
    const lz = (e, g, t) => { const nx = Math.max(2, Math.round((b - a) / g)), ny = Math.round((wy1 - wy0) / g), cw = (b - a) / nx, ch = (wy1 - wy0) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const cx = a + (i + .5) * cw, cy = wy0 + (j + .5) * ch, R = Math.min(cw, ch) * .56, q = 8; for (let k = 0; k < q; k++) { const u = k / q * 2 * PI, v = (k + 1) / q * 2 * PI, pp = (r, h) => pt(Math.max(a, Math.min(b, cx + r * Math.cos(h))), Math.max(wy0, Math.min(wy1, cy + r * Math.sin(h))), e * (T - .03)); const Q = [pp(R, u), pp(R, v), pp(R - t, v), pp(R - t, u)]; e > 0 ? B.quad('glaze', Q[3], Q[0], Q[1], Q[2], [0, 0, 1, 1], w[2]) : B.quad('glaze', Q[2], Q[1], Q[0], Q[3], [0, 0, 1, 1], w[2]); } } };
    lz(1, .17, .045); near(B, () => lz(-1, .17, .045)); }
  // 虎皮石下肩
  near(B, () => { const r = GG.rng(o.seed || 7), cl = [0xa86a5c, 0x8f9a86, 0xb9a58a, 0x9a8f86, 0xc4b49c, 0x7f8f8a, 0xa88a78, 0xb0776a].map(v => C(v)), NR = 3, n = Math.round(Lt / .46), w = Lt / n / 2, J = {}, V = (i, j) => J[i + ',' + j] || (J[i + ',' + j] = [-Lt / 2 + i * w + (r() - .5) * w * .8, Math.max(.01, Math.min(LO - .01, j * LO / NR + (j && j < NR ? (r() - .5) * .16 : 0)))]);
    for (let j = 0; j < NR; j++) for (let i = 0; i < n; i++) { const q = 2 * i + (j & 1), Q = [V(q, j), V(q + 1, j), V(q + 2, j), V(q + 2, j + 1), V(q + 1, j + 1), V(q, j + 1)], cx = Q.reduce((a, p) => a + p[0], 0) / 6, cy = Q.reduce((a, p) => a + p[1], 0) / 6; if (cx > Lt / 2 - .2 || Math.abs(cx) < A + .34 && cy > lo(Math.min(A, Math.abs(cx))) - .30) continue; const col = cl[Math.floor(r() * cl.length)], K1 = Q.map(p => { const x = lerp(cx, p[0], .90), y = lerp(cy, p[1], .88); return pt(x, y, T + .012); }); B.quad('paint', K1[0], K1[1], K1[4], K1[5], [0, 0, 1, 1], col); B.quad('paint', K1[1], K1[2], K1[3], K1[4], [0, 0, 1, 1], col); } });
  // 綠琉璃牆帽
  { const pf = [[-.36, .0], [-.33, .07], [-.10, .24], [0, .30], [.10, .24], [.33, .07], [.36, .0], [-.36, 0]], M = 34; for (let k = 0; k < 2; k++) { const path = []; for (let i = 0; i <= M / 2; i++) { const s = -Lt / 2 + Lt * (k * .5 + i / M); path.push(pt(s, H, 0)); } B.sweep('glaze', path, pf, G); } near(B, () => { const n = Math.round(Lt / .19); for (let i = 0; i < n; i++) { const s = -Lt / 2 + (i + .5) * Lt / n; for (const d of [1, -1]) { const a = at(s), u = [a[3], -a[2]], e = .035, q = (dd, y, w) => [a[0] + a[2] * dd * d + u[0] * w, H + y, a[1] + a[3] * dd * d + u[1] * w]; const Q = [q(.37, .06, -e), q(.37, .06, e), q(.08, .285, e), q(.08, .285, -e)]; d > 0 ? B.quad('glaze', Q[1], Q[0], Q[3], Q[2], [0, 0, 1, 1], C(0x237048)) : B.quad('glaze', Q[0], Q[1], Q[2], Q[3], [0, 0, 1, 1], C(0x237048)); } } }); }
  // 碰撞：門洞留空
  { const n = 26; for (let i = 0; i < n; i++) { const a = -Lt / 2 + Lt * i / n, b = -Lt / 2 + Lt * (i + 1) / n; if (Math.abs((a + b) / 2) < A - .15) continue; const p = at(a), q = at(b), u = B.world(p[0], 0, p[1]), v = B.world(q[0], 0, q[1]); GG.PH.segs.push([u[0], u[2], v[0], v[2], .3, 0, H + .4]); } }
  GG.floor(B, -A, dp - .6, A, dp + .4, yb); B.box('slab', -A, 0, dp + T, A, .16, dp + 1.1, C(MB), { f: 'sewt' }); GG.floor(B, -A, dp + T, A, dp + 1.1, .16);
  // 門前石座或石燈
  for (const s of [-1, 1]) { const px = s * 1.75, pz = dp + 1.0; if (o.lamp === 1) E.stoneLamp(B, px, pz); else { B.box('carve', px - .26, 0, pz - .26, px + .26, .2, pz + .26, C(MB), { f: 'nsewt' }); B.box('marble', px - .19, .2, pz - .19, px + .19, .86, pz + .19, C(0xddd6c8), { f: 'nsew' }); B.box('carve', px - .27, .86, pz - .27, px + .27, 1.12, pz + .27, C(MB), { f: 'nsewtb' }); GG.solid(B, px - .25, pz - .25, px + .25, pz + .25, 0, 1.1); } }
  B.pop();
  // 弧牆內疊石
  E.rockery(B, x + 3.0, z - 2.0, 1.0, 1.5, 1.7, (o.seed || 7) + 40); E.rockery(B, x + 3.2, z + 2.1, 1.0, 1.4, 1.5, (o.seed || 7) + 41);
};
/* 石燈：六角石座，灰瓦小頂 */
E.stoneLamp = function (B, x, z) {
  const m = C(0xe6e1d6), k = C(0x565c60); B.cyl('marble', x, 0, .18, z, .24, 6, m, { cap: 1 }); B.cyl('marble', x, .18, .52, z, .15, 6, m); B.cyl('marble', x, .52, .64, z, .24, 6, m, { cap: 1 }); B.cyl('paint', x, .64, 1.0, z, .16, 6, k, { cap: 1 }); B.lathe('paint', x, 1.0, z, [[.31, 0], [.24, .06], [.12, .16], [.05, .25], [.05, .3], [.03, .38], [0, .4]], 6, k); GG.solid(B, x - .2, z - .2, x + .2, z + .2, 0, 1.2);
};

/* ---------- 三券門：紅牆石券，單檐歇山 ---------- */
E.triGate = function (B, o) {
  const X = o.w / 2, Z = o.d / 2, ph = o.ph, y0 = o.y || 0, bh = .42, dg = .42, RED = C(0xa3382a), A = o.arches; B.begin(o.x, o.z); B.push().move(o.x, y0, o.z).rotY(o.rot || 0);
  const pcs = []; let c = -X; for (const a of A) { pcs.push([c, a[0] - a[1] / 2]); c = a[0] + a[1] / 2; } pcs.push([c, X]);
  for (const [a, b] of pcs) { B.box('marble', a - (a === -X ? .1 : 0), 0, -Z - .1, b + (b === X ? .1 : 0), .7, Z + .1, C(MB), { f: 'nsewt' }); GG.solid(B, a, -Z, b, Z, 0, ph); }
  for (const s of [0, 1]) { B.push().rotY(s * PI); const h = A.map(a => [s ? -a[0] : a[0], a[1], a[2]]); GG.faceN(B, 'plaster', -X, X, ph, h, Z, RED);
    for (const a of h) { const p = GG.archPts(a[0], a[1], a[2]), q = GG.archPts(a[0], a[1] + .62, a[2]); for (let i = 0; i < p.length - 1; i++) { B.quad('carve', [q[i][0], q[i][1], Z + .07], [p[i][0], p[i][1], Z + .07], [p[i + 1][0], p[i + 1][1], Z + .07], [q[i + 1][0], q[i + 1][1], Z + .07], [0, i * .2, .3, i * .2 + .2], C(MB)); B.quad('marble', [q[i][0], q[i][1], Z], [q[i][0], q[i][1], Z + .07], [q[i + 1][0], q[i + 1][1], Z + .07], [q[i + 1][0], q[i + 1][1], Z], [0, 0, .1, .3], C(MB), .9); } }
    B.pop(); }
  B.box('plaster', -X, .7, -Z, X, ph, Z, RED, { f: 'ew' }); for (const a of A) { GG.vault(B, a[0], a[1], a[2], -Z, Z); GG.floor(B, a[0] - a[1] / 2, -Z, a[0] + a[1] / 2, Z, .02); GG.gateLeaves(B, a[0], a[1], a[2] + a[1] * .22, -Z * .1); }
  GG.sides(B, X * 2 + .08, Z * 2 + .08, (i, L, h) => { B.box('glaze', -L / 2, ph, h - .1, L / 2, ph + bh, h, C(0x2f8a68), { f: 'sbew' }); B.quad('atlas', [-L / 2, ph + bh, h], [L / 2, ph + bh, h], [L / 2 + .3, ph + bh + dg, h + .3], [-L / 2 - .3, ph + bh + dg, h + .3], uvOf('DOUGONG'), W3, .7); });
  GG.roof(B, { type: 'xieshan', ov: 1.0, A: X + 1.05, Z: Z + 1.05, H: o.H || 2.3, y: ph + bh + dg - .06, tile: 'Y', chi: .95, lift: .34, nu: 10, nv: 5, hw: .22, hh: .26, rh: .34, rw: .26, th: .22, soffit: .8, beasts: 3, sp: .24, bs: .26 }); if (o.plaque) GG.plaque(B, o.plaque, 0, ph + .1, Z + .42, .95, .2); B.pop(); GG.occupy(o.x, o.z, o.w + 3, o.d + 4);
};

/* ---------- 六角井亭：盝頂中空 ---------- */
E.hexwell = function (B, x, z) {
  B.begin(x, z); B.push().move(x, 0, z); const n = 6, R = 2.45, tn = Math.tan(PI / n), hc = 3.2, rr = R / Math.cos(PI / n); B.cyl('marble', 0, 0, .45, 0, (R + 1.0) / Math.cos(PI / n), 6, C(MB), { cap: 1 }); GG.floor(B, -R * .95, -R * .95, R * .95, R * .95, .45); GG.stairs(B, 0, R + 1.0, 1.7, .45, {}); B.push().move(0, .45, 0);
  for (let k = 0; k < n; k++) { const a = k * PI / 3; B.push().rotY(a); GG.column(B, R * tn, R, 0, hc, .14, { bh: .34 }); GG.solid(B, R * tn - .14, R - .14, R * tn + .14, R + .14, 0, 3); const w = R * tn; for (const [b, t, d, u] of [[hc - .36, hc, .02, k & 1 ? 'SU_A' : 'SU_B']]) { B.quad('atlas', [-w, b, R + d], [w, b, R + d], [w, t, R + d], [-w, t, R + d], uvOf(u), W3, .7); B.quad('atlas', [w, b, R - .1], [-w, b, R - .1], [-w, t, R - .1], [w, t, R - .1], uvOf(u), W3, .5); } B.quad('atlas', [-w, hc, R + .02], [w, hc, R + .02], [w * 1.1, hc + .3, R + .24], [-w * 1.1, hc + .3, R + .24], uvOf('DOUGONG'), W3, .5);
    if (k) GG.rail(B, [[-w + .1, R + .55], [w - .1, R + .55]], 0, { side: 1, sp: 1.2, h: .8 }); B.pop(); }
  GG.roof(B, { type: 'cuanjian', ov: 1.0, sides: n, Z: R + 1.0, H: 2.0, y: hc + .24, tile: 'Y', fin: .01, lift: .34, Lc: 1.0, soffit: .9, hw: .18, hh: .2, nv: 5, cut: .62 });
  B.cyl('marble', 0, 0, .62, 0, .7, 6, C(0xe2ddd0), { cap: 1 }); B.cyl('paint', 0, .621, .625, 0, .42, 12, C(0x0c0c0c), { cap: 1 }); GG.solid(B, -.6, -.6, .6, .6, 0, .7); B.pop(); B.pop(); GG.occupy(x, z, 8, 8);
};

/* ---------- 宮院井亭（照景陽宮、景仁宮井亭）：方形四柱，柱間石欄板，盝頂中空，四角走獸 ---------- */
E.wellsq = function (B, x, z, k) {
  k = k || 1; const c = 1.02 * k, h = 2.35 * (.7 + .3 * k), R = 1.86 * k, st = C(0xb9b4a8); B.begin(x, z); B.push().move(x, 0, z); B.box('marble', -c - .52, 0, -c - .52, c + .52, .12, c + .52, C(0xc9c4b8), { f: 'nsewt' }); B.box('marble', -c - .3, .12, -c - .3, c + .3, .2, c + .3, C(0xd4cfc3), { f: 'nsewt' }); B.push().move(0, .2, 0);
  for (let i = 0; i < 4; i++) { B.push().rotY(i * PI / 2); GG.column(B, c, c, 0, h, .12, { bh: .28, sky: .9 }); B.box('marble', -c + .10, 0, c - .11, c - .10, .74, c + .07, st, { f: 'nsew', sky: .85 }); B.box('marble', -c + .06, .74, c - .15, c - .06, .90, c + .11, C(0xc6c1b5), { f: 'nsewtb' }); B.pop(); }
  GG.solid(B, -c - .14, -c - .14, c + .14, c + .14, -.2, 1.05); for (const i of [-1, 1]) for (const j of [-1, 1]) GG.solid(B, i * c - .13, j * c - .13, i * c + .13, j * c + .13, 0, h);
  GG.entablature(B, c * 2, c * 2, h, { bh: .28, dg: .20, beam: 'SU', xs: [-c, c], zs: [-c, c], major: 0, r: .12, two: 1 });
  GG.roof(B, { type: 'cuanjian', ov: R - c, sides: 4, Z: R, H: .92 * k, y: h + .17, tile: 'Y', fin: .01, lift: .24, Lc: .7, soffit: .75, hw: .13, hh: .17, nv: 4, cut: .52 * k, beasts: 3, sp: .17, bs: .21 });
  B.cyl('marble', 0, 0, .5, 0, .5, 8, C(0xd8d3c6), { cap: 1 }); B.cyl('paint', 0, .501, .505, 0, .34, 12, C(0x0c0c0c), { cap: 1 }); B.pop(); B.pop(); GG.occupy(x, z, 5.4 * k, 5.4 * k);
};
E.wells = B => { for (const [x, z, k] of [[73.2, -332.2], [82.6, -394.4], [-82.0, -395.6], [138.4, -443.6], [-143, -395], [-91, -146.4, 1.34], [89.8, -146.5, 1.34]]) E.wellsq(B, x, z, k); }; // 景仁、承乾、體和殿、景陽、長春、乾清門外兩側

/* ---------- 盝頂長庫：四面黃瓦坡，中央平臺 ---------- */
E.luding = function (B, x, z, W, D, n) {
  E.H(B, { x, z, face: 'e', W, D, n, m: 3, h: 5.2, base: .45, be: .7, dg: .3, r: .2, ov: 1.1, bh: .4, major: 0, d3: 0, porch: 0, roof: 'skirt', rise: 2.1, ro: { d: 3.9, H: 2.1, lu: 2, luCol: 0x86857f }, front: 'w', back: 'w', side: 'b', tile: 'Y', beasts: 3, sp: .26, lite: 1, stairs: [['s', 0, 5, {}]], lanterns: false });
};

/* ---------- 金水河西段：低石帶、板橋 ---------- */
GG.CROSS = [[-335, -462, -327.6, -455, 'x'], [-335.2, -305, -327.4, -298.2, 'x'], [-330.8, 15.4, -322.2, 23.6, 'z'], [-302.8, 49.6, -295.6, 53.8, 'x'], [-278.2, 191, -270.4, 198.8, 'x']];
E.curb = function (B, a, b, nx, nz) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 1.5)), hit = t => { const x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); return GG.CROSS.some(c => x > c[0] && x < c[2] && z > c[1] && z < c[3]); }; let run = null;
  const flush = t => { if (run !== null && t - run > .001) { const l = (t - run) * L, k = Math.max(1, Math.ceil(l / 40)); for (let i = 0; i < k; i++) { const u = lerp(run, t, i / k), v = lerp(run, t, (i + 1) / k), p = [lerp(a[0], b[0], u) + nx * .7, lerp(a[1], b[1], u) + nz * .7], q = [lerp(a[0], b[0], v) + nx * .7, lerp(a[1], b[1], v) + nz * .7], w = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2; B.begin((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); B.push().move((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2).rotY(Math.atan2(-(q[1] - p[1]), q[0] - p[0])); B.box('brick', -w - .05, -.05, -.17, w + .05, .40, .17, C(0xcfcac0), { f: 'ns' }); B.box('marble', -w - .06, .40, -.22, w + .06, .52, .22, C(0xe2ddd2), { f: 'nsewt' }); B.pop(); GG.PH.segs.push([p[0], p[1], q[0], q[1], .25, 0, .6]); } } run = null; };
  for (let i = 0; i < n; i++) { if (hit((i + .5) / n)) flush(i / n); else if (run === null) run = i / n; } flush(1);
};
E.slabBridge = function (B, c) {
  const [x0, z0, x1, z1, ax] = c, m = C(0xe6e1d6); B.begin((x0 + x1) / 2, (z0 + z1) / 2); B.box('slab', x0, -.55, z0, x1, .05, z1, m, { f: 'nsewtb' }); GG.PH.floors.push([x0, z0, x1, z1, .05]);
  for (const s of [0, 1]) { const q = ax === 'x' ? [x0, s ? z1 - .3 : z0, x1, s ? z1 : z0 + .3] : [s ? x1 - .3 : x0, z0, s ? x1 : x0 + .3, z1]; B.box('marble', q[0], .05, q[1], q[2], .62, q[3], m, { f: 'nsewt' }); GG.solid(B, q[0], q[1], q[2], q[3], 0, .7); }
};

/* ---------- 料場：木料垛、石料 ---------- */
E.timber = function (B, x, z, rot, L, seed) {
  const r = GG.rng(seed || 3); B.begin(x, z); B.push().move(x, 0, z).rotY(rot); const R = .23; for (const k of [-1, 1]) B.box('paint', k * L * .32 - .12, 0, -1.6, k * L * .32 + .12, .16, 1.6, C(0x6b5340), { f: 'nsewt' });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) { const zc = (i - (5 - j) / 2) * R * 2.06, y = .16 + R + j * R * 1.76, l = L * (.88 + r() * .12), g = .82 + r() * .3, c = GG.mul(C(0xb08b62), g), n = 7; for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, b = (k + 1) / n * 2 * PI, p = (u, t) => [u, y + R * Math.sin(t), zc + R * Math.cos(t)]; B.quad('paint', p(-l / 2, a), p(l / 2, a), p(l / 2, b), p(-l / 2, b), [0, 0, 1, 1], c, j === 3 ? 1 : .75); } for (const s of [-1, 1]) { const e = s * l / 2; for (let k = 0; k < 3; k++) { const t = [k * 2, k * 2 + 1, k * 2 + 2].map(v => v / 6 * 2 * PI), p = v => [e, y + R * Math.sin(v), zc + R * Math.cos(v)]; const q = [[e, y, zc], p(t[0]), p(t[1]), p(t[2])]; s > 0 ? B.quad('paint', q[0], q[3], q[2], q[1], [0, 0, 1, 1], C(0xd8bd92)) : B.quad('paint', q[0], q[1], q[2], q[3], [0, 0, 1, 1], C(0xd8bd92)); } } }
  GG.solid(B, -L / 2, -1.5, L / 2, 1.5, 0, 1.7); B.pop(); GG.occupy(x, z, 5, 5);
};

/* 一併建造 */
/* 景祺閣：兩層七間，下層四面出廊，二層平座迴廊；東側緊貼疊石假山，漢白玉小橋通二層 */
E.jingqi = function (B) {
  const x = 294.5, z = -499.35, F2 = 8.3, W2 = 25.4, D2 = 7.9, X = W2 / 2 + .55, Z = D2 / 2 + .55, xr = 315.2, zr = -499.4;
  E.tower(B, { x, z, face: 's', major: 1, d3: 0, sp: .28, tile: 'Y', beasts: 5 }, [
    { W: 28.2, D: 10.7, n: 7, m: 3, y: 0, base: .7, be: 1.1, around: 1.35, h: 4.0, dg: .38, ov: 1.4, r: .18, roof: 'skirt', rise: 1.95, ro: { d: 3.16, H: 1.95 }, front: 'wwd', back: 'b', side: 'b', stairs: [['s', -8, 3, {}], ['s', 8, 3, {}]], plaque: '景祺閣', ps: 1 },
    { W: W2, D: D2, n: 7, m: 3, y: F2, around: 1.5, h: 2.75, dg: .34, ov: 1.4, r: .15, roof: 'xieshan', rise: 3.5, chiS: 1.15, front: 'wwd', back: 'w', side: 'd', rail: .001, railH: .82, gap: [2, .95] }]);
  E.pingzuo(B, x, z, F2, W2 + 1.1, D2 + 1.1, { h: .72, m: [W2 - 1, D2 - 1, 6.2], wood: 0x5d6d72 });
  // 二層可走：樓面、欄杆與石橋
  GG.floor(B, x - X, z - Z, x + X, z + Z, F2); const sg = (a, b, c, d) => GG.PH.segs.push([a, b, c, d, .12, F2 - .1, F2 + 1]), hx = W2 / 2, hz = D2 / 2; sg(x - hx, z - hz, x + hx, z - hz); sg(x - hx, z + hz, x + hx, z + hz); sg(x - hx, z - hz, x - hx, z + hz); sg(x + hx, z - hz, x + hx, z - .95); sg(x + hx, z + .95, x + hx, z + hz);
  const b0 = x + X, b1 = xr - 1.75, m = C(MB); B.begin(b0 + 2, z); B.box('slab', b0 - .05, F2 - .42, z - 1.12, b1 + .3, F2, z + 1.12, m, { f: 'nsewtb' }); near(B, () => { for (const s of [-1, 1]) B.box('carve', b0, F2 - .36, z + s * 1.12 - .02, b1, F2 - .08, z + s * 1.12 + .02, m, { f: s > 0 ? 's' : 'n' }); }); GG.floor(B, b0 - .1, z - 1.1, b1 + .4, z + 1.1, F2);
  for (const s of [-1, 1]) { GG.rail(B, [[b0 + .16, z + s * .95], [b1 + .1, z + s * .95]], F2, { chi: false }); sg(b0, z + s * .95, b1 + .3, z + s * .95); }
  E.rockery(B, xr, zr, 3.7, 4.2, F2 + .1, 91, 1, [[b1 - .4, z - 1.5, xr + 1.2, z + 1.5, F2 - .3], [xr - 1.4, zr - 1, xr + 1.4, zr + 9, F2 - .3]]); GG.occupy(xr, zr + 9, 5, 12);
  for (const [dx, dz, h, sd] of [[-3.1, -4.6, 5.2, 5], [2.6, -4.4, 6.0, 6], [-3.4, 4.9, 4.6, 7], [3.3, 4.6, 5.0, 8]]) E.rockery(B, xr + dx, zr + dz, 1.3, 1.2, h * .9, 120 + sd);
};
/* 香雲亭：十字平面，四面抱廈披檐相交，上覆方攢尖與鎏金大寶頂 */
E.xiangyun = function (B) {
  const x = -211.7, z = -411.3, c = 2.9, p = 1.9, a = 4.8, h = 3.7, b = 1.0, o = a + 1.25, w = p + 1.45, y2 = 5.75;
  GG.terrace(B, [[x - o, z - w, x + o, z + w], [x - w, z + w, x + w, z + o], [x - w, z - o, x + w, z - w]], 0, b, { chi: false, gaps: [[x - 12, z - 12, x + 12, z + 12]] });
  for (let k = 0; k < 4; k++) { B.begin(x, z); B.push().move(x, 0, z).rotY(k * PI / 2); GG.stairs(B, 0, o + .1, 2.2, b, {}); B.pop(); }
  B.begin(x, z); B.push().move(x, b, z);
  for (const [i, j] of [[c, c], [-c, c], [c, -c], [-c, -c]]) GG.column(B, i, j, 0, h, .17, { bh: .42, major: 0 });
  for (let k = 0; k < 4; k++) { B.push().rotY(k * PI / 2); for (const q of [-p, p]) { GG.column(B, q, a, 0, h, .16, { bh: .42 }); GG.solid(B, q - .2, a - .2, q + .2, a + .2, 0, 3); } GG.solid(B, c - .2, c - .2, c + .2, c + .2, 0, 3); B.push().move(0, 0, a / 2);
    GG.entablature(B, 2 * p, a, h, { bh: .42, dg: .4, beam: 'XUAN', xs: [-p, p], zs: [-a / 2, a / 2], major: 0, r: .16, faces: [0, 2, 3], two: 1, gap: GG.eaveGap({ type: 'skirt', ov: 1.15, A: p + 1.15, Z: a / 2 + 1.15, d: 1.8, H: 1.25, y: h + .25, tile: 'Y', lift: .4, hw: .18, hh: .22, beasts: 3, sp: .2, bs: .24, soffit: 1.05, nu: 8, nv: 4, collar: false }, h + .4, 1.15) }); GG.roof(B, { type: 'skirt', ov: 1.15, A: p + 1.15, Z: a / 2 + 1.15, d: 1.8, H: 1.25, y: h + .25, tile: 'Y', lift: .4, hw: .18, hh: .22, beasts: 3, sp: .2, bs: .24, soffit: 1.05, nu: 8, nv: 4, collar: false }); B.pop();
    GG.infill(B, k % 2 ? 'w' : 'd', -1.5, 1.5, c, 0, h - .42, { two: 1 }); for (const q of [-1, 1]) { GG.infill(B, 'w', q > 0 ? 1.5 : -c + .1, q > 0 ? c - .1 : -1.5, c, 0, h - .42, { two: 1 }); GG.column(B, q * 1.5, c, 0, h, .12, { bh: .42, major: 0 }); } E.pceil(B, p, c, a, h + .02); B.pop(); }
  B.box('paint', -c + .1, h, -c + .1, c - .1, y2, c - .1, C(0x7a2118), { f: 'nsew', sky: .5 }); GG.entablature(B, 2 * c, 2 * c, y2, { bh: .4, dg: .42, beam: 'XUAN', xs: [-c, 0, c], zs: [-c, 0, c], major: 0, r: .16, gap: GG.eaveGap({ type: 'cuanjian', ov: 1.15, sides: 4, Z: c + 1.15, H: 3.5, y: y2 + .26, tile: 'Y', fin: 2.7, beasts: 3, sp: .22, bs: .26, lift: .5, soffit: 1.1, hw: .2, hh: .24, nv: 6 }, y2 + .42, 1.15) });
  GG.roof(B, { type: 'cuanjian', ov: 1.15, sides: 4, Z: c + 1.15, H: 3.5, y: y2 + .26, tile: 'Y', fin: 2.7, beasts: 3, sp: .22, bs: .26, lift: .5, soffit: 1.1, hw: .2, hh: .24, nv: 6 }); GG.plaque(B, '香雲亭', 0, h - .45, a + .4, .9, .2); B.pop(); GG.occupy(x, z, 14, 14);
};
/* 筒子河內岸守衛圍房：西北、東北兩隅為曲尺形敞廊，灰瓦歇山，立於城磚高臺（照角樓照片） */
E.guardCorner = function (B, e) {
  const D = 7, X = e * 392.4, Z = -588.4, y = .9, st = { y, h: 3.35, base: .12, be: .12, dg: 0, r: .13, ov: 1.15, rise: 3.0, tile: 'X', beam: 'SU', open: 1, front: 'none', back: 'none', side: 'none', bare: 1, lite: 1, lanterns: false, stairs: [], beasts: 3, sp: .22, chi: undefined, chiS: .8, sideCols: 1, m: 2, gov: 0, inner: [[0, 0]], gz: 'X' };
  E.H(B, Object.assign({}, st, { x: X, z: Z, face: e < 0 ? 'n' : 'e', W: D, D, n: 2, roof: 'corner', eL: 1 }));
  const w1 = 15.2, w2 = 14.4, dz = Z + D / 2 + w1 / 2, dx = X - e * (D / 2 + w2 / 2); // 南北向、東西向兩翼
  E.H(B, Object.assign({}, st, { x: X, z: dz, face: e < 0 ? 'w' : 'e', W: w1, D, n: 5, roof: 'xieshan', [e < 0 ? 'eL' : 'eR']: 1 })); E.H(B, Object.assign({}, st, { x: dx, z: Z, face: 'n', W: w2, D, n: 5, roof: 'xieshan', [e < 0 ? 'eR' : 'eL']: 1 }));
  // 城磚臺座、坐凳與倒掛楣子
  B.begin(X, Z); const o = D / 2 + 1.0, P = [[X - o, Z - o, X + o, dz + w1 / 2 + 1.0], e < 0 ? [X + o, Z - o, dx + w2 / 2 + 1.0, Z + o] : [dx - w2 / 2 - 1.0, Z - o, X - o, Z + o]]; for (const q of P) { B.box('brick', q[0], 0, q[1], q[2], y - .14, q[3], C(0xffffff), { f: 'nsew' }); B.box('slab', q[0] - .05, y - .14, q[1] - .05, q[2] + .05, y, q[3] + .05, C(0xd8d3c8), { f: 'nsewt' }); GG.PH.floors.push([q[0], q[1], q[2], q[3], y]); }
  const seat = (x, z, rot, L, n) => { B.push().move(x, y + .12, z).rotY(rot); for (let i = 0; i < n; i++) { const a = -L / 2 + L * i / n + .13, b = -L / 2 + L * (i + 1) / n - .13; B.box('paint', a, .44, -.14, b, .50, .14, C(0xa23223)); E.meizi(B, a, b, .44, 0, .34); E.meizi(B, a, b, 2.95, 0, .36); } B.pop(); };
  const hd = D / 2; for (const s of [-1, 1]) { seat(X + s * hd, dz, PI / 2, w1, 5); seat(dx, Z + s * hd, 0, w2, 5); } seat(X, dz + w1 / 2, 0, D, 2); seat(dx - e * w2 / 2, Z, PI / 2, D, 2); seat(X + e * hd, Z, PI / 2, D, 2); seat(X, Z - hd, 0, D, 2);
  B.begin(X, Z); B.push().move(X - e * hd, 0, dz + w1 * .2).rotY(-e * PI / 2); GG.stairs(B, 0, 1.0, 2.2, y, {}); B.pop();
};
/* 禊賞亭：坐西面東，主亭四角攢尖，前出歇山抱廈；抱廈地面鑿流杯渠，盤曲左右對稱，三面白石欄板（照官方照片，亭心取自衛星影像） */
E.xishang = function (B) {
  const X = 240.9, Z = -373, green = 0x24523c, s = { x: X, z: Z, face: 'e', W: 6.6, D: 6.6, n: 3, m: 3, h: 3.3, base: .5, be: .65, dg: 0, ov: 1.0, r: .14, col: green, roof: 'cuanjian', rise: 3.5, open: 1, front: 'none', back: 'b', side: 'none', beam: 'SU', tile: 'Y', trim: 'G', beasts: 3, sp: .2, stairs: [], lanterns: false, plaque: '', ro: { fin: 1.5 } }; GG.hall(B, s);
  const pw = 4.8, pd = 4.4; E.porch(B, s, { n: 1, W: pw, D: pd, ov: .95, steps: [['s', 0, 1.8, {}]], o: { base: .36, be: .7, roof: 'juanxie', rise: 2.3, plaque: '禊賞亭', ps: .85, tile: 'Y', trim: 'G', col: green, chiS: .7 } });
  const cx = X + 3.3 + pd / 2, y0 = .36, y1 = .5, hw = pw / 2 + .7, hd = pd / 2; B.begin(cx, Z); B.push().move(cx, 0, Z).rotY(PI / 2); // 局部 +z 朝東
  const P = [[0, 1.75], [.36, 1.36], [.8, 1.26], [1.14, 1.52], [1.0, 1.98], [.5, 2.2], [.36, 2.7], [.6, 3.25], [1.2, 3.52], [1.74, 3.22], [1.72, 2.66], [1.45, 2.28], [1.62, 1.82], [1.74, 1.3], [1.5, .88], [.95, .7], [.4, .76]], full = P.slice(1).reverse().map(q => [-q[0], q[1]]).concat(P).map(q => new THREE.Vector3(q[0] * 1.12, 0, hd + .15 - q[1] * 1.06));
  const cv = new THREE.CatmullRomCurve3(full, false, 'centripetal'), N = 150, L = [], R = [], wd = t => .1 + .035 * Math.sin(t * PI * 9) ** 2; for (let i = 0; i <= N; i++) { const t = i / N, c = cv.getPoint(t), d = cv.getTangent(t), l = Math.hypot(d.x, d.z) || 1, w = wd(t); L.push([c.x - d.z / l * w, c.z + d.x / l * w]); R.push([c.x + d.z / l * w, c.z - d.x / l * w]); }
  const hole = L.concat(R.reverse()), m = C(0xe9e5da), zf = hd + .62, zb = -hd - .3; B.box('marble', -hw + .02, y0, zb, hw - .02, y1 - .002, zf, m, { f: 'nsew' }); B.poly('slab', [[-hw + .02, zb], [hw - .02, zb], [hw - .02, zf], [-hw + .02, zf]], [hole], y1, C(0xf2eee2), .45, .82); GG.floor(B, -hw, zb, hw, zf, y1);
  B.quad('glaze', [-2.2, y0 + .055, 2.0], [2.2, y0 + .055, 2.0], [2.2, y0 + .055, -2.0], [-2.2, y0 + .055, -2.0], [0, 0, .1, .1], C(0x1c3034)); { const q = hole, n = q.length, dk = C(0xa49f92); for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; B.quad('marble', [a[0], y0 + .04, a[1]], [b[0], y0 + .04, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [0, 0, .1, .1], dk); B.quad('marble', [b[0], y0 + .04, b[1]], [a[0], y0 + .04, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [0, 0, .1, .1], dk); } }
  const o = { chi: false, sp: 1.55, h: .7 }, e = hw - .22, f = zf - .2; GG.rail(B, [[-1.05, f], [-e, f], [-e, -hd - .3]], y1, o); GG.rail(B, [[e, -hd - .3], [e, f], [1.05, f]], y1, o); B.pop();
  B.push().move(X, 0, Z).rotY(PI / 2); { const w = 3.3 + .45, fz = 3.3 + .45; for (const k of [-1, 1]) GG.rail(B, k < 0 ? [[-w, -fz], [-w, fz], [-e - .1, fz]] : [[e + .1, fz], [w, fz], [w, -fz]], y1, o); for (const k of [-1, 1]) { B.push().rotY(k * PI / 2); for (const [a, b] of [[-3.1, -1.2], [-1.0, 1.0], [1.2, 3.1]]) E.meizi(B, a, b, y1 + 2.95, 3.3, .42); B.pop(); } } B.pop();
  B.push().move(cx, 0, Z).rotY(PI / 2); E.meizi(B, -pw / 2 + .2, pw / 2 - .2, y1 + 2.8, hd, .42); for (const k of [-1, 1]) { B.push().rotY(k * PI / 2); E.meizi(B, -hd + .2, hd - .2, y1 + 2.8, pw / 2, .42); B.pop(); } B.pop();
};
E.annex = function (B) {
  E.jingqi(B); E.xiangyun(B); for (const e of [-1, 1]) E.guardCorner(B, e);
  E.lodge(B, { x: -237.5, z: -502.9, tile: 'G', trim: 'Y', name: '碧琳館', seed: 11, lamp: 1 }); E.lodge(B, { x: 237.5, z: -500.2, tile: 'Y', trim: 'G', name: '竹香館', seed: 23, lamp: 2 });
  E.triGate(B, { x: -276.2, z: -434.4, w: 11.6, d: 5.0, ph: 4.3, H: 2.5, arches: [[-3.9, 1.8, 1.55], [0, 2.7, 1.9], [3.9, 1.8, 1.55]] });
  E.archGate(B, { x: -275.9, z: -459.1, w: 6.6, d: 3.2, ph: 4.4, ow: 2.4, hs: 2.0, plaque: '' }); for (const s of [-1, 1]) GG.glazeScreen(B, { x: -275.9 + s * 6.4, z: -458.8, L: 4.6, T: 1, h: 3.9, m: 'c', two: 1 });
  E.wells(B); E.hexwell(B, 216.05, -165.95); E.luding(B, -354.4, 38.5, 71.2, 14.3, 19); E.luding(B, -356.4, 187.6, 71.2, 11.7, 19); E.luding(B, -357.2, 322.5, 73.8, 11.1, 19);
  for (const c of GG.CROSS) E.slabBridge(B, c);
  const r = GG.rng(77); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) E.timber(B, -262 + i * 9.5, 58 + j * 7.2, (r() - .5) * .16, 6.6, 5 + i * 3 + j);
  B.begin(-220, 66); for (let i = 0; i < 16; i++) { const x = -222 + (i % 4) * 3.4 + r() * .6, z = 60 + (i >> 2) * 3.2 + r() * .5, w = .9 + r() * .5, d = .6 + r() * .4, h = .5 + r() * .5; B.box('marble', x - w, 0, z - d, x + w, h, z + d, C(r() < .5 ? 0xe6e2d8 : 0xd3cdbf), { f: 'nsewt' }); GG.solid(B, x - w, z - d, x + w, z + d, 0, h); } GG.occupy(-217, 65, 16, 15);
};
})();
