/* 紫禁城 · regalia：御座陳設。金漆高臺、踏跺欄杆、屏風、盤龍寶座，兩側寶象、甪端、仙鶴、香筒 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, PI = Math.PI, W3 = [255, 255, 255], lerp = GG.lerp, clamp = GG.clamp, uvOf = n => GG.AT[n].uv, G = C(0xeeb64a), GD = C(0xc98d2e), GL = C(0xffd27a);

/* 圓管：沿點列掃出，法線平滑；r 為數值或 t→半徑 */
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], n: a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); } };
function spline(P, S) { const n = P.length, g = i => P[clamp(i, 0, n - 1)], O = []; for (let i = 0; i < n - 1; i++) for (let s = 0; s < S; s++) { const t = s / S, A = g(i - 1), a = g(i), b = g(i + 1), D = g(i + 2); O.push([0, 1, 2].map(k => .5 * (2 * a[k] + (b[k] - A[k]) * t + (2 * A[k] - 5 * a[k] + 4 * b[k] - D[k]) * t * t + (3 * a[k] - A[k] - 3 * b[k] + D[k]) * t * t * t))); } O.push(P[n - 1]); return O; }
function pipe(B, mat, P, r, seg, col, sky) {
  const n = P.length, F = []; let ref = null; for (let i = 0; i < n; i++) { const t = V.n(V.sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)])); if (!ref) ref = Math.abs(t[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; const s = V.n(V.cr(t, ref)), b = V.cr(s, t); ref = b; F.push([s, b]); }
  B.grid(mat, seg, n - 1, (u, v, p) => { const i = Math.round(v * (n - 1)), a = u * 2 * PI, R = typeof r === 'function' ? r(v) : r, c = Math.cos(a) * R, s = Math.sin(a) * R, [S, U] = F[i], q = P[i]; p[0] = q[0] + S[0] * c + U[0] * s; p[1] = q[1] + S[1] * c + U[1] * s; p[2] = q[2] + S[2] * c + U[2] * s; p[3] = u; p[4] = v * n * .3; p[5] = sky === undefined ? .8 : sky; }, col, false);
}
GG.pipe = pipe;
/* 帶紋金面：矩形四角（逆時針由左下），紋樣橫向整數重複 */
const band = (B, a, b, c, d, sky) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), H = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), m = GG.M.gband ? 'gband' : 'gold', k = Math.max(1, Math.round(L / H / 2)) / 4; B.quad(m, a, b, c, d, [0, 0, k, 1], W3, sky === undefined ? .8 : sky); };
const orn = (B, m, x0, x1, y0, y1, z, uv, sky) => B.quad(GG.M[m] ? m : 'gold', [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], uv || [0, 0, 1, 1], GG.M[m] ? W3 : G, sky === undefined ? .82 : sky);
const cast = (B, n, x, y, z, s, ry, col) => { const S = GG.SC[n]; if (!S) return; B.push().move(x, y, z).rotY(ry || 0).scale(s, s, s); const c = col || W3; S.add(B.matrix4(), new THREE.Color(c[0] / 255, c[1] / 255, c[2] / 255), B.layer); B.pop(); };
const finial = (B, x, y, z, k) => B.lathe('gold', x, y, z, [[.052 * k, 0], [.060 * k, .02 * k], [.036 * k, .045 * k], [.056 * k, .075 * k], [.062 * k, .115 * k], [.046 * k, .155 * k], [.014 * k, .185 * k], [0, .20 * k]], 10, GL);

/* 欄杆：兩點之間立柱、嵌花板、尋杖 */
function balus(B, a, b, y0, y1, H, o) {
  o = o || {}; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < .2) return; const n = Math.max(1, Math.round(L / (o.sp || .72))), ry = Math.atan2(-dz, dx), sl = (y1 - y0) / L;
  B.push().move(a[0], y0, a[1]).rotY(ry); const P = i => i * L / n, Y = x => sl * x;
  for (let i = 0; i <= n; i++) { if (o.skip && o.skip(i, n)) continue; const x = P(i), y = Y(x); B.box('gold', x - .036, y, -.036, x + .036, y + H, .036, G); B.box('gold', x - .044, y + H - .05, -.044, x + .044, y + H - .02, .044, GL); finial(B, x, y + H, 0, 1); }
  for (let i = 0; i < n; i++) { const x0 = P(i) + .036, x1 = P(i + 1) - .036, a0 = Y(x0), a1 = Y(x1); for (const s of [1, -1]) { const q = [[x0, a0 + .10, s * .012], [x1, a1 + .10, s * .012], [x1, a1 + H * .60, s * .012], [x0, a0 + H * .60, s * .012]]; s > 0 ? band(B, q[0], q[1], q[2], q[3], .8) : band(B, q[1], q[0], q[3], q[2], .7); } for (const [h, t] of [[.07, .016], [H * .61, .016], [H * .80, .024]]) pipe(B, 'gold', [[x0, a0 + h, 0], [x1, a1 + h, 0]], t, 8, h > H * .7 ? GL : G); const m = (x0 + x1) / 2; B.lathe('gold', m, Y(m) + H * .62, 0, [[.03, 0], [.045, .02], [.02, .05], [.04, H * .17]], 8, G); }
  B.pop();
}

/* 盤龍：繞柱螺旋，末端龍首 */
function coil(B, x, z, y0, y1, r, turns, ph, dir, hs) { const N = Math.max(14, Math.round(turns * 12)), P = []; for (let i = 0; i <= N; i++) { const t = i / N, a = ph + dir * t * turns * 2 * PI; P.push([x + Math.cos(a) * r, lerp(y0, y1, t), z + Math.sin(a) * r]); } pipe(B, 'gold', P, v => r * .56 * (.35 + .65 * Math.sin(Math.min(1, v * 1.6 + .08) * PI / 2)), 7, GL); const a = ph + dir * turns * 2 * PI; if (hs) cast(B, 'dhead', x + Math.cos(a) * r, y1 + hs * .02, z + Math.sin(a) * r, hs, Math.atan2(Math.cos(a), Math.sin(a)) * .35, GL); }

/* 寶座：須彌座式椅座，圈背由龍身盤成。座面朝 +z，寬約 1.6 */
function chair(B) {
  for (const [y0, y1, w, d, m] of [[0, .07, .88, .48], [.07, .11, .83, .44], [.40, .44, .83, .44], [.44, .52, .90, .49]]) B.box('gold', -w, y0, -d, w, y1, d, y1 > .45 ? GL : G); B.box('gold', -.76, .11, -.38, .76, .40, .38, GD);
  for (const [X, Z, r] of [[.76, .38, 0], [.38, .76, PI / 2], [.76, .38, PI], [.38, .76, -PI / 2]]) { B.push().rotY(r); band(B, [-X, .13, Z + .006], [X, .13, Z + .006], [X, .38, Z + .006], [-X, .38, Z + .006]); B.pop(); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cast(B, 'dhead', sx * .74, .24, sz * .36, .30, sx * PI / 4 * (sz > 0 ? 1 : 3), GL); }
  B.box('cloth', -.80, .52, -.42, .80, .585, .43, C(0xe6b01c)); B.box('cloth', -.80, .585, -.42, .80, .60, .43, C(0xf0c23a)); orn(B, 'grnd', -.26, .26, 0, .01, 0, null); B.push().move(0, .604, .0).rotX(-PI / 2); orn(B, 'grnd', -.34, .34, -.34, .34, 0, null, .7); B.pop();
  // 圈背：由前扶手一路升到背頂
  const H = [[-.84, .86, .42], [-.85, .90, .18], [-.83, 1.02, -.10], [-.72, 1.26, -.32], [-.46, 1.50, -.43], [-.20, 1.63, -.46], [0, 1.67, -.47], [.20, 1.63, -.46], [.46, 1.50, -.43], [.72, 1.26, -.32], [.83, 1.02, -.10], [.85, .90, .18], [.84, .86, .42]], S = spline(H, 5); pipe(B, 'gold', S, .046, 9, GL); for (let i = 3; i < S.length - 3; i += 2) { const p = S[i]; B.ball('gold', p[0] * 1.03, p[1] + .050, p[2] - .012, .012, .024, .020, G, 5, 4); }
  for (const s of [-1, 1]) cast(B, 'dhead', s * .84, .87, .44, .52, s * .12, GL); cast(B, 'dhead', 0, 1.70, -.42, .62, 0, GL);
  // 立柱與盤龍
  for (const [x, z, y, t] of [[.82, .34, .86, 1.6], [.82, -.04, .97, 1.8], [.66, -.34, 1.28, 2.4], [.36, -.42, 1.52, 2.8]]) for (const s of [-1, 1]) { B.cyl('gold', s * x, .52, y, z, .026, 8, G); coil(B, s * x, z, .56, y - .10, .050, t, s > 0 ? .5 : PI - .5, s, .22); }
  // 靠背三攔
  B.box('gold', -.30, .60, -.450, .30, 1.56, -.425, GD); orn(B, 'grnd', -.29, .29, .94, 1.52, -.420, null); { band(B, [-.29, .64, -.420], [.29, .64, -.420], [.29, .90, -.420], [-.29, .90, -.420]); } orn(B, 'grnd', .29, -.29, .94, 1.52, -.455, null, .5);
  for (const s of [-1, 1]) { B.box('gold', s * .31 - .015, .58, -.46, s * .31 + .015, 1.57, -.41, GL); pipe(B, 'gold', spline([[s * .33, 1.42, -.43], [s * .42, 1.36, -.42], [s * .50, 1.20, -.40], [s * .46, 1.06, -.41], [s * .54, .92, -.38], [s * .62, .76, -.36]], 4), v => .020 * (1.1 - v * .5), 6, G); pipe(B, 'gold', spline([[s * .80, .70, .30], [s * .80, .80, .14], [s * .80, .68, .02], [s * .79, .82, -.10], [s * .74, .74, -.22]], 4), .016, 6, G); }
  // 腳踏
  B.box('gold', -.42, 0, .66, .42, .05, .98, G); B.box('gold', -.38, .05, .69, .38, .15, .95, GD); band(B, [-.38, .055, .956], [.38, .055, .956], [.38, .145, .956], [-.38, .145, .956]); B.box('gold', -.43, .15, .65, .43, .19, .99, GL); B.box('cloth', -.38, .19, .68, .38, .215, .96, C(0xe6b01c));
}

/* 香筒：蓮座、盤龍筒、重簷亭頂 */
function censerTower(B, x, z, H) { B.push().move(x, 0, z).scale(H / 2, H / 2, H / 2); const e = GG.M.enamel ? 'enamel' : 'gold', b = C(0x1d5f96), t = C(0x2a8f8a); B.lathe('gold', 0, 0, 0, [[.25, 0], [.25, .05], [.20, .08], [.22, .12], [.14, .18], [.10, .22]], 6, G); B.lathe(e, 0, .20, 0, [[.12, 0], [.16, .05], [.15, .13], [.10, .18]], 16, b); B.lathe('gold', 0, .38, 0, [[.13, 0], [.13, .03], [.11, .04]], 16, GL); if (GG.M.gcol) B.cyl('gcol', 0, .42, 1.40, 0, .095, 20, W3, { u0: 0, u1: 1, v0: 0, v1: 1, sky: .8 }); B.lathe('gold', 0, 1.40, 0, [[.10, 0], [.15, .03], [.15, .06], [.11, .08]], 16, GL); for (const [y, r] of [[1.62, .19], [1.80, .13]]) { for (let i = 0; i < 6; i++) { const a = i * PI / 3; B.cyl('gold', Math.cos(a) * r * .62, y - .14, y, Math.sin(a) * r * .62, .009, 6, G); } B.lathe(e, 0, y, 0, [[r, 0], [r * .92, .02], [r * .55, .06], [r * .34, .11]], 6, y > 1.7 ? b : t); B.lathe('gold', 0, y - .012, 0, [[r * 1.03, 0], [r * 1.05, .012], [r * .99, .022]], 6, GL); } finial(B, 0, 1.90, 0, .75); B.pop(); }
/* 香几 */
function stand(B, x, z, r, h, col) { B.lathe('gold', x, 0, z, [[r * 1.02, 0], [r * 1.02, .03], [r * .80, .05]], 24, G); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + .3, c = Math.cos(a), s = Math.sin(a); pipe(B, 'gold', spline([[x + c * r * .72, .04, z + s * r * .72], [x + c * r * .92, h * .3, z + s * r * .92], [x + c * r * .70, h * .65, z + s * r * .70], [x + c * r * .92, h - .07, z + s * r * .92]], 4), .022, 6, col || GD); } B.lathe('gold', x, h - .08, z, [[r * .86, 0], [r * 1.0, .02], [r * .98, .06], [r * .94, .08], [0, .081]], 24, G); }

/* o：w 寬 d 深 h 臺高 p 屏風扇數 big 尺度 steps 踏跺[[中心,寬]] */
GG.throne = function (B, x, y, z, o) {
  o = Object.assign({ w: 6.6, d: 5, h: 1.5, p: 7, big: 1 }, o); const s = o.big, w = o.w / 2, d = o.d / 2, h = o.h, ld = B.lod, high = h > .75;
  B.begin(x, z); B.push().move(x, y, z).rotY(o.rot || 0); B.lod = 1; B.lastKey = '';
  if (high) GG.xumi(B, w - .10, d - .10, h, .42, { mc: 'gcarve', mm: 'gold', col: 0xe8b048, dk: 0xb07c28, open: 1 }); else { B.box('gold', -w, 0, -d, w, h, d, GD, { f: 'nsew', sky: .7 }); for (const [X, Z, r] of [[w, d, 0], [d, w, PI / 2], [w, d, PI], [d, w, -PI / 2]]) { B.push().rotY(r); band(B, [-X, h * .16, Z + .008], [X, h * .16, Z + .008], [X, h * .84, Z + .008], [-X, h * .84, Z + .008]); B.box('gold', -X - .02, h * .86, Z - .02, X + .02, h, Z + .03, GL); B.box('gold', -X - .02, 0, Z - .02, X + .02, h * .14, Z + .03, G); B.pop(); } }
  B.quad('gold', [-w, h + .004, d], [w, h + .004, d], [w, h + .004, -d], [-w, h + .004, -d], [0, 0, 2 * w, 2 * d], GD, .7); B.quad(GG.M.rug ? 'rug' : 'atlas', [-w + .16, h + .014, d - .12], [w - .16, h + .014, d - .12], [w - .16, h + .014, -d + .9], [-w + .16, h + .014, -d + .9], GG.M.rug ? [0, 0, 1, 1] : uvOf('CARPET'), W3, .74);
  // 踏跺
  const ST = o.steps || [[0, 1.9], [-w * .66, 1.1], [w * .66, 1.1]], n = Math.max(1, Math.round(h / .23)), rh = h / n, td = .27, z0 = d + (high ? .03 : 0);
  for (const [cx, sw] of ST) {
    for (let i = 1; i < n; i++) { const Y = h - i * rh, a = z0 + (i - 1) * td, b = z0 + i * td; B.box('gold', cx - sw / 2, 0, a, cx + sw / 2, Y, b, GD, { f: 'tns', sky: .7 }); band(B, [cx - sw / 2, Y - rh, b + .004], [cx + sw / 2, Y - rh, b + .004], [cx + sw / 2, Y - .02, b + .004], [cx - sw / 2, Y - .02, b + .004], .7); B.box('gold', cx - sw / 2, Y - .022, a, cx + sw / 2, Y + .004, b + .022, G); B.box('cloth', cx - sw * .33, Y + .004, a, cx + sw * .33, Y + .016, b + .028, C(0xb98a2c)); B.box('cloth', cx - sw * .33, Y - rh, b + .024, cx + sw * .33, Y + .016, b + .030, C(0xa87a24)); for (const e of [-1, 1]) { B.box('cloth', cx + e * sw * .315 - .012, Y + .016, a, cx + e * sw * .315 + .012, Y + .019, b + .03, C(0x1d4a86)); } }
    band(B, [cx - sw / 2, h - rh, z0 + .012], [cx + sw / 2, h - rh, z0 + .012], [cx + sw / 2, h - .02, z0 + .012], [cx - sw / 2, h - .02, z0 + .012], .7);
    if (n > 2) { const L = (n - 1) * td + .10; for (const e of [-1, 1]) { B.push().move(cx + e * (sw / 2 + .04), 0, z0).rotY(-PI / 2); B.extrude('gold', [[-.02, 0], [L, 0], [L, .14], [-.02, h + .06]], .075, G); B.pop(); balus(B, [cx + e * (sw / 2 + .04), z0 + L - .05], [cx + e * (sw / 2 + .04), z0 + .02], .15, h + .05, .50, { sp: .62 }); } }
  }
  // 臺沿欄杆：三面圍合，前沿讓出踏跺
  if (high) { const X = w - .07, Z = d - .07; balus(B, [-X, Z], [-X, -Z], h, h, .56); balus(B, [X, -Z], [X, Z], h, h, .56); let c = -X; for (const [a, b] of ST.map(q => [q[0] - q[1] / 2 - .04, q[0] + q[1] / 2 + .04]).sort((p, q) => p[0] - q[0]).concat([[X, X]])) { if (a - c > .3) balus(B, [c, Z], [a, Z], h, h, .56); c = b; } }
  B.push().move(0, h, 0);
  // 屏風
  const P = o.p, m = (P - 1) / 2, wt = []; let sum = 0; for (let i = 0; i < P; i++) { const k = Math.abs(i - m); wt.push(k < .5 ? 1.42 : k > m - .5 && P > 3 ? .82 : 1); sum += wt[i]; } const tw = Math.min(o.w - .9, P * 1.02 * s + .4), zs = -d + .62; let cx = -tw / 2;
  for (let i = 0; i < P; i++) {
    const pw = tw * wt[i] / sum, k = Math.abs(i - m), ph = (2.62 - k * .235) * s, px = cx + pw / 2, bs = .50 * s, end = k > m - .5 && P > 3, sd = Math.sign(i - m); cx += pw; B.push().move(end ? px - sd * pw / 2 : px, 0, zs + .02); if (end) B.rotY(-sd * .55).move(sd * pw / 2, 0, 0); const a = pw / 2 - .035, f = i > m;
    for (const [y0, y1, t] of [[0, .06, .15], [.06, .10, .12], [bs - .08, bs - .04, .12], [bs - .04, bs, .14]]) B.box('gold', -pw / 2, y0, -t, pw / 2, y1, t, y1 === bs ? GL : G); B.box('gold', -pw / 2 + .01, .10, -.09, pw / 2 - .01, bs - .08, .09, GD); band(B, [-a, .115, .095], [a, .115, .095], [a, bs - .095, .095], [-a, bs - .095, .095]);
    B.box('gold', -pw / 2, bs, -.045, pw / 2, ph, .045, GD); const u = clamp(.5 * pw / (ph - bs) * 2.05, .30, .5); orn(B, 'gpan', -a + .05, a - .05, bs + .06, ph - .07, .050, f ? [.5 + u, 0, .5 - u, 1] : [.5 - u, 0, .5 + u, 1]); orn(B, 'gpan', a - .05, -a + .05, bs + .06, ph - .07, -.050, [.5 - u, 0, .5 + u, 1], .4);
    for (const e of [-1, 1]) { B.box('gold', e * (a - .02) - .02, bs, .03, e * (a - .02) + .02, ph, .068, GL); B.box('gold', -a, e < 0 ? bs + .02 : ph - .06, .03, a, e < 0 ? bs + .055 : ph - .025, .068, GL); }
    // 毗盧帽：雲頭層疊，正中團龍
    const q = pw / 2, ch = (k < .5 ? .66 : .50) * s; const ol = z => [[-q, 0], [q, 0], [q * 1.03, ch * .13], [q * .90, ch * .26], [q * .72, ch * .27], [q * .70, ch * .44], [q * .52, ch * .54], [q * .36, ch * .53], [q * .30, ch * .72], [q * .15, ch * .84], [0, ch], [-q * .15, ch * .84], [-q * .30, ch * .72], [-q * .36, ch * .53], [-q * .52, ch * .54], [-q * .70, ch * .44], [-q * .72, ch * .27], [-q * .90, ch * .26], [-q * 1.03, ch * .13]].map(v => [v[0] * z, v[1] * z]);
    B.push().move(0, ph, 0); B.box('gold', -q - .02, -.02, -.085, q + .02, .035, .085, GL); B.move(0, .03, 0); B.extrude('gold', ol(1), .07, G, { bevel: .014 }); B.move(0, .02, .03); B.extrude('gold', ol(.84), .05, GL, { bevel: .010 }); const rr = ch * .30; orn(B, 'grnd', -rr, rr, ch * .10, ch * .10 + rr * 2, .028); B.pop(); B.pop();
  }
  cx = -tw / 2; for (let i = 0; i <= P; i++) { const k = Math.min(Math.abs(i - .5 - m), Math.abs(i - 1 - m + .5)), ph = (2.62 - Math.max(0, Math.abs(i - P / 2) - .5) * .235) * s; if (P <= 3 || (i > 0 && i < P)) { B.cyl('gold', cx, 0, ph + .10, zs + .03, .040, 10, G); B.lathe('gold', cx, 0, zs + .03, [[.075, 0], [.075, .08], [.05, .12]], 10, GL); finial(B, cx, ph + .10, zs + .03, 1.25); } if (i < P) cx += tw * wt[i] / sum; void k; }
  // 御座
  const zc = -d + Math.min(1.78, d * .78) * (s > .97 ? 1 : .95); B.push().move(0, 0, zc).scale(s, s, s); chair(B); B.pop();
  // 陳設
  const it = (nm, X, Z, y0, sc, col) => { for (const e of [-1, 1]) cast(B, nm, e * X, y0, Z, sc, e * -.10, col); };
  if (o.w > 4.4) { const X = Math.min(w * .52, 1.95 * s); for (const e of [-1, 1]) stand(B, e * X, zc + .30, .34, .34); it('xiang', X, zc + .30, .34, .92 * s); const X2 = Math.min(w * .46, 1.55 * s); for (const e of [-1, 1]) { stand(B, e * X2, zc + 1.42, .24, .62); cast(B, 'lionMg', e * X2, .62, zc + 1.42, .27 * s, e * -.12, [234, 178, 62]); B.cyl('gold', e * X2, .62 + .60 * s, .62 + .76 * s, zc + 1.46, .012, 6, GL, { r1: .002 }); } }
  if (o.w > 4.4 && d > 2.2) for (const e of [-1, 1]) { cast(B, 'craneG', e * (w * .74), .10, zc + 1.0, .74 * s, e * -.15, [240, 190, 80]); B.lathe('gold', e * (w * .74), 0, zc + 1.0, [[.24, 0], [.24, .05], [.17, .08], [.16, .10], [0, .101]], 16, G); }
  for (const e of [-1, 1]) { const X = w * (o.w > 4.4 ? .84 : .74); censerTower(B, e * X, Math.min(d - .55, zc + 1.95), 1.75 * s); if (d > 2.2) { const Z = d - .48, Q = w * .60; B.lathe('gold', e * Q, 0, Z, [[.17, 0], [.15, .06], [.04, .12], [.028, .9], [.05, .95], [.028, 1.0], [.028, 1.30], [.09, 1.36], [.03, 1.42]], 10, G); B.cyl('atlas', e * Q, 1.42, 1.86, Z, .15, 6, W3, { u0: uvOf('LANTERN')[0], u1: uvOf('LANTERN')[2], v0: uvOf('LANTERN')[1], v1: uvOf('LANTERN')[3], sky: .9 }); B.lathe('gold', e * Q, 1.86, Z, [[.17, 0], [.13, .04], [.05, .08], [0, .14]], 6, GL); } const p = B.world(e * X, 1.9, d - .3); GG.lampPos.push([p[0], p[1], p[2], 2]); }
  B.pop();
  if (h > 1.3) for (const e of [-1, 1]) for (const X of [1.32, w - .22]) { B.push().move(e * X, 0, z0 + (n - 1) * td + .35); stand(B, 0, 0, .34, .52); if (GG.furn && GG.furn.ding0) { B.push().move(0, .52, 0).scale(.52, .52, .52); GG.furn.ding0(B); B.pop(); } B.pop(); }
  B.pop(); B.lod = ld; B.lastKey = '';
  const co = Math.abs(Math.cos(o.rot || 0)) > .5, hx = (co ? o.w : o.d) / 2, hz = (co ? o.d : o.w) / 2; GG.PH.boxes.push([x - hx - .1, z - hz, x + hx + .1, z + hz + (co ? .3 : 0), y, y + 3]);
};

/* 寶象：馱寶瓶，立姿，朝 +z，背高約 .85 */
function elephant(Clay) {
  const c = new Clay(), b = [22, 92, 138], g = [255, 200, 92], w = [236, 232, 216], r = [168, 40, 30]; c.ell(0, .60, -.02, .245, .235, .40, { k: .05, c: b }).ell(0, .66, .30, .19, .20, .16, { k: .08, c: b }).ell(0, .80, .46, .155, .175, .165, { k: .05, c: b }).ell(0, .92, .43, .10, .07, .10, { k: .05, c: b });
  c.tube([[0, .76, .60], [0, .58, .70], [0, .38, .71], [0, .22, .68], [0, .13, .74], [0, .16, .80]], [.080, .062, .048, .040, .034, .026], { k: .03, c: b, n: 4 }); c.disp([-.1, .1, .55, .1, .75, .85], (x, y) => Math.sin(y * 150) * .0035);
  c.sym(s => { c.ell(s * .19, .76, .36, .030, .175, .135, { k: .02, c: b, rot: [0, s * .55, s * .18] }).tube([[s * .075, .66, .585], [s * .095, .57, .70], [s * .085, .58, .82]], [.026, .021, .008], { k: .008, c: w, n: 3 }).ell(s * .105, .835, .575, .016, .016, .014, { k: .003, c: [30, 24, 20] }).ell(s * .10, .86, .575, .035, .012, .02, { k: .008, c: g }); for (const z of [.27, -.27]) { c.cone([s * .135, .50, z], .098, [s * .135, .06, z], .082, { k: .04, c: b }).ell(s * .135, .035, z, .096, .038, .096, { k: .015, c: g }); for (let i = -1; i < 2; i++) c.ell(s * .135 + i * .04, .022, z + .085, .018, .018, .014, { k: .005, c: w }); } });
  c.tube([[0, .72, -.40], [0, .52, -.47], [0, .30, -.45]], [.026, .018, .022], { k: .02, c: b }); c.ell(0, .795, -.03, .215, .060, .235, { k: .008, c: r }); c.sym(s => { c.ell(s * .225, .60, -.03, .035, .20, .215, { k: .01, c: r }); for (let i = 0; i < 6; i++) c.ell(s * .252, .41, -.21 + i * .072, .012, .028, .014, { k: .004, c: g }); c.tube([[s * .16, .97, .34], [s * .20, .82, .27], [s * .235, .60, .22]], .013, { k: .004, c: g }); c.tube([[s * .15, .78, .57], [s * .17, .72, .44]], .011, { k: .004, c: g }); });
  c.ell(0, .98, .52, .05, .035, .03, { k: .008, c: g }).ell(0, .985, .54, .018, .018, .014, { k: .003, c: r }); c.cone([0, .84, -.03], .135, [0, .885, -.03], .115, { k: .008, c: g }).cone([0, .90, -.03], .060, [0, .93, -.03], .085, { k: .01, c: g }).ell(0, 1.02, -.03, .115, .10, .115, { k: .02, c: [16, 74, 132] }).cone([0, 1.10, -.03], .052, [0, 1.17, -.03], .040, { k: .02, c: [16, 74, 132] }).cone([0, 1.185, -.03], .062, [0, 1.20, -.03], .062, { k: .006, c: g });
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; c.tube([[0, 1.19, -.03], [Math.cos(a) * .03, 1.27, -.03 + Math.sin(a) * .03], [Math.cos(a) * .09, 1.33, -.03 + Math.sin(a) * .09]], [.012, .010, .008], { k: .004, c: g }).ell(Math.cos(a) * .10, 1.345, -.03 + Math.sin(a) * .10, .024, .022, .024, { k: .004, c: i & 1 ? r : [120, 190, 170] }); } return c;
}
GG.buildRegalia = function (q) {
  const S = GG.SC, M = GG.M, D = q.lod, hi = q.key === 'low' ? 1.5 : 1, K = GG.sculptures, add = (n, a, b, m, o) => { S[n] = new GG.Scatter(n, a, b, m, Object.assign({ dist: 30 * D, max: 150 * D, cell: 60, colored: true, cast: true }, o)); };
  { const c = K.chi(); add('dhead', c.mesh(.022 * hi, { cav: 1, cv: .02 }), c.mesh(.06, { cav: 1, cv: .04 }), M.gold, { dist: 12 * D, max: 60 * D }); } { const c = K.crane(); add('craneG', c.mesh(.024 * hi, { cav: 1, cv: .03 }), c.mesh(.06, { cav: 1, cv: .05 }), M.gold); }
  { const c = elephant(GG.Clay); add('xiang', c.mesh(.013 * hi, { ao: .10, tone: .6 }), c.mesh(.034, { ao: .12, tone: .6 }), M.enamel); }
};
})();
