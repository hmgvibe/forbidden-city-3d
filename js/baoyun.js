/* 紫禁城 · baoyun：寶蘊樓（1915 年，咸安宮舊址）。
   正樓與東、西配樓各為四坡石片頂，內角以兩層敞廊相連；磚牆抹灰刷紅、劃作石塊，白窗套、黑鐵窗扇，下有半截地下室；
   正中白門廊，上為陽臺，臺角立石獅，再上山牆嵌石匾（照現場照片，尺寸由照片透視與衛星圖推得） */
(function () {
'use strict';
const GG = window.GG, C = GG.C, lerp = GG.lerp, E = GG.build = GG.build || {}, PI = Math.PI;
const WH = 0xe9e6de, RD = 0x86302b, BK = 0x1d1f21, GN = 0x1f5c46, BL = 0x2c5570, GY = 0x55585a, ST = 0xcfcabd;
const F1 = 1.79, BELT = [5.40, 6.00], EAVE = 8.92;            // 一層地面、腰線、簷口
const near = (B, f) => { const l = B.lod; B.lod = 1; B.lastKey = ''; f(); B.lod = l; B.lastKey = ''; };

/* 平面凸多邊形；uv 由位置推得 */
function fan(B, mat, P, uv, col, sky) {
  const a = P[0], b = P[1], c = P[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const k = B.bucket(mat), i0 = k.n; k.need(P.length, (P.length - 2) * 3); for (const p of P) { const t = uv ? uv(p) : [p[0] - p[2], p[1]]; B.vert(k, p[0], p[1], p[2], n[0], n[1], n[2], t[0], t[1], col, sky === undefined ? 1 : sky); } for (let i = 1; i < P.length - 1; i++) B.tri(k, i0, i0 + i, i0 + i + 1);
}
/* 牆面多邊形（朝 +z），可開洞 */
function face(B, mat, outer, holes, z, col, sky) {
  const V = a => a.map(p => new THREE.Vector2(p[0], p[1])), O = V(outer), H = (holes || []).map(V); if (THREE.ShapeUtils.isClockWise(O)) O.reverse(); H.forEach(h => { if (!THREE.ShapeUtils.isClockWise(h)) h.reverse(); });
  const f = THREE.ShapeUtils.triangulateShape(O, H), all = O.concat(...H), k = B.bucket(mat), i0 = k.n; k.need(all.length, f.length * 3); for (const p of all) B.vert(k, p.x, p.y, z, 0, 0, 1, p.x, p.y, col, sky === undefined ? .9 : sky); for (const t of f) B.tri(k, i0 + t[0], i0 + t[1], i0 + t[2]);
}
const rect = (x, w, y0, y1) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], [x - w / 2, y1]];
const arch = (x, w, y0, y1) => { const h = w * .28, P = [[x - w / 2, y0], [x + w / 2, y0]]; for (let i = 0; i <= 8; i++) { const a = PI * i / 8; P.push([x + w / 2 * Math.cos(a), y1 - h + h * Math.sin(a)]); } return P; };
const octa = (x, w, y0, y1) => { const c = Math.min(.24, w * .16); return [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1 - c], [x + w / 2 - c, y1], [x - w / 2 + c, y1], [x - w / 2, y1 - c]]; };
/* 逆時針輪廓向外推 t */
const grow = (P, t) => P.map((p, i) => { const n = P.length, a = P[(i + n - 1) % n], c = P[(i + 1) % n]; let x1 = p[0] - a[0], y1 = p[1] - a[1], x2 = c[0] - p[0], y2 = c[1] - p[1]; const l1 = Math.hypot(x1, y1) || 1, l2 = Math.hypot(x2, y2) || 1; x1 /= l1; y1 /= l1; x2 /= l2; y2 /= l2; const k = t / Math.max(.35, 1 + x1 * x2 + y1 * y2); return [p[0] + (y1 + y2) * k, p[1] - (x1 + x2) * k]; });
/* 洞口：側壁與洞底 */
function pit(B, P, z, d, jamb, mat, col) {
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < .01) continue; B.quad('lime', [a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z - d], [a[0], a[1], z - d], [0, 0, 1, 1], C(jamb), .55); }
  face(B, mat, P, null, z - d, C(col), .6);
}
/* 洞口外的白框：寬 t、凸出 e */
function frame(B, P, t, z, e, col) {
  const Q = grow(P, t), c = C(col), n = P.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; B.quad('lime', [P[i][0], P[i][1], z + e], [Q[i][0], Q[i][1], z + e], [Q[j][0], Q[j][1], z + e], [P[j][0], P[j][1], z + e], [0, 0, 1, 1], c, .95); B.quad('lime', [Q[i][0], Q[i][1], z], [Q[j][0], Q[j][1], z], [Q[j][0], Q[j][1], z + e], [Q[i][0], Q[i][1], z + e], [0, 0, 1, 1], c, .8); B.quad('lime', [P[j][0], P[j][1], z], [P[i][0], P[i][1], z], [P[i][0], P[i][1], z + e], [P[j][0], P[j][1], z + e], [0, 0, 1, 1], c, .6); }
}
const wb = (B, x0, y0, x1, y1, z, e, col, f) => B.box('lime', x0, y0, z, x1, y1, z + e, C(col || WH), { f: f || 'sewtb', sky: .95 });

/* 樓上、樓下的長窗：洞口寬 .95，白窗套帶耳、簷線、窗臺與通風孔 */
function sash(B, x, y0, y1, z, up) {
  const w = .475; for (const s of [-1, 1]) wb(B, x + (s < 0 ? -w - .27 : w), y0, x + (s < 0 ? -w : w + .27), y1 + .05, z, .07);
  for (const s of [-1, 1]) wb(B, x + (s < 0 ? -w - .36 : w), y1 - .14, x + (s < 0 ? -w : w + .36), y1 + .24, z, .072); // 上耳
  wb(B, x - w, y1, x + w, y1 + .24, z, .07); wb(B, x - w - .46, y1 + .24, x + w + .46, y1 + .32, z, .13); wb(B, x - w - .52, y1 + .32, x + w + .52, y1 + .39, z, .20);
  wb(B, x - w - .46, y0 - .15, x + w + .46, y0, z, .19); wb(B, x - w - .34, y0 - .22, x + w + .34, y0 - .15, z, .12);
  const yb = up ? BELT[1] : F1 + .12; wb(B, x - w - .26, yb, x + w + .26, y0 - .22, z, .07, WH, 'sewb'); if (y0 - .30 - yb > .28) B.box('paint', x - .34, y0 - .52, z + .02, x + .34, y0 - .34, z + .075, C(GY), { f: 's', sky: .6 });
  if (up) near(B, () => { // 包鐵窗扇：中縫、鉚釘框
    B.box('paint', x - .012, y0, z - .15, x + .012, y1, z - .105, C(0x0c0d0e), { f: 'sew' }); for (const s of [-1, 1]) for (const [a, b, c, d] of [[.05, .08, .43, .115], [.05, y1 - y0 - .115, .43, y1 - y0 - .08], [.05, (y1 - y0) / 2 - .02, .43, (y1 - y0) / 2 + .02]]) B.box('paint', Math.min(x + s * a, x + s * c), y0 + b, z - .13, Math.max(x + s * a, x + s * c), y0 + d, z - .108, C(0x2b2e31), { f: 'stb' }); });
  else { // 樓下：外鐵柵、內白窗欞
    for (const s of [-1, 0, 1]) B.box('lime', x + s * .235 - .018, y0 + .02, z - .15, x + s * .235 + .018, y1 - .02, z - .11, C(0xd9d7d0), { f: 'sew', sky: .6 }); near(B, () => { for (let i = 1; i < 5; i++) { const y = lerp(y0, y1, i / 5); B.box('lime', x - w, y - .014, z - .15, x + w, y + .014, z - .112, C(0xd9d7d0), { f: 'stb', sky: .6 }); } for (let i = 1; i < 8; i++) { const X = x - w + i * .95 / 8; B.box('paint', X - .010, y0, z - .06, X + .010, y1, z - .04, C(BK), { f: 'sew', sky: .7 }); } for (const t of [.2, .8]) B.box('paint', x - w, lerp(y0, y1, t) - .012, z - .064, x + w, lerp(y0, y1, t) + .012, z - .036, C(BK), { f: 'stb', sky: .7 }); }); }
}
/* 一面牆：朝 +z，寬 L。xs 窗位；o.door 門位；o.base 地下室窗；o.cut 不畫牆套的範圍 */
function facade(B, L, z, xs, o) {
  o = o || {}; const H = L / 2, holes = [], c = C(RD), up = o.up || xs, U = [6.74, 8.24], D = [2.68, 4.30], bs = [];
  const add = (P, d, j, m, k) => { holes.push(P); pit(B, P, z, d, j, m, k); };
  for (const x of up) { add(rect(x, .95, U[0], U[1]), .13, WH, 'paint', BK); sash(B, x, U[0], U[1], z, 1); }
  for (const x of xs) if (o.door === undefined || Math.abs(x - o.door) > .5) { add(rect(x, .95, D[0], D[1]), .15, WH, 'paint', 0x15181b); sash(B, x, D[0], D[1], z, 0); }
  for (const x of xs) if (!(o.nob && o.nob(x))) bs.push([x, 0]); const q = xs.slice().sort((a, b) => a - b); for (let i = 0; i < q.length - 1; i++) { const m = (q[i] + q[i + 1]) / 2; if (q[i + 1] - q[i] > 3 && q[i + 1] - q[i] < 4.4 && !(o.nob && o.nob(m))) bs.push([m, 1]); } if (o.bx) bs.push(...o.bx);
  for (const [x, k] of bs) { const P = k ? octa(x, 1.5, .52, 1.30) : arch(x, .84, .26, 1.30); add(P, .12, WH, 'paint', GY); frame(B, P, .15, z, .06, WH); }
  if (o.door !== undefined) { const x = o.door, P = rect(x, 1.5, F1 + .02, F1 + 3.0); add(P, .30, WH, 'paint', 0x17191b); doorSet(B, x, z); }
  face(B, 'stucco', [[-H, 0], [H, 0], [H, EAVE], [-H, EAVE]], holes, z, c, .9);
  // 腰線與簷下白帶；o.cut：門廊處斷開
  const seg = o.cut ? [[-H, o.cut[0]], [o.cut[1], H]] : [[-H, H]]; for (const [a, b] of seg) { const ea = a === -H ? .1 : 0, eb = b === H ? .1 : 0; wb(B, a - ea, BELT[0], b + eb, BELT[1] - .12, z, .10); wb(B, a - ea - (ea ? .1 : 0), BELT[1] - .12, b + eb + (eb ? .1 : 0), BELT[1], z, .20); }
  wb(B, -H - .05, EAVE - .34, H + .05, EAVE - .12, z, .05, WH, 'sb'); B.box('stucco', -H - .06, 0, z, H + .06, .20, z + .06, c, { f: 'sewt', sky: .9 });
}
/* 門：白門扇、亮子，兩側黑鐵護扇敞開 */
function doorSet(B, x, z) {
  const y0 = F1 + .02, y1 = F1 + 3.0, w = .75, t = y0 + 2.25; wb(B, x - w - .30, y0, x - w, y1 + .02, z, .08); wb(B, x + w, y0, x + w + .30, y1 + .02, z, .08); wb(B, x - w - .30, y1, x + w + .30, y1 + .28, z, .08); wb(B, x - w - .44, y1 + .28, x + w + .44, y1 + .40, z, .20);
  for (const s of [-1, 1]) { const a = s < 0 ? x - w : x + .02, b = s < 0 ? x - .02 : x + w; B.box('lime', a, y0, z - .28, b, t, z - .22, C(0xe3e1da), { f: 's', sky: .7 }); B.box('paint', a + .16, y0 + 1.05, z - .23, b - .16, t - .16, z - .214, C(0x23292c), { f: 's', sky: .5 }); near(B, () => { B.box('lime', a + .14, y0 + .18, z - .22, b - .14, y0 + .86, z - .205, C(0xd3d0c8), { f: 'sewtb', sky: .7 }); }); }
  wb(B, x - w, t, x + w, t + .09, z - .28, .10); for (const k of [-1, 0, 1]) wb(B, x + k * .37 - .02, t + .09, x + k * .37 + .02, y1, z - .28, .07);
  for (const s of [-1, 1]) { const X = x + s * (w + .02), Z = z + .10; B.box('paint', Math.min(X, X + s * .62), y0 + .04, Z, Math.max(X, X + s * .62), y1 - .06, Z + .05, C(BK), { f: 'sewtb', sky: .8 }); near(B, () => { for (const [a, b] of [[.3, 1.4], [1.62, 2.68]]) for (const q of [[.06, a, .56, a + .03], [.06, b, .56, b + .03], [.06, a, .09, b], [.53, a, .56, b]]) B.box('paint', Math.min(X + s * q[0], X + s * q[2]), y0 + q[1], Z + .05, Math.max(X + s * q[0], X + s * q[2]), y0 + q[3], Z + .065, C(0x33373b), { f: 'sewtb', sky: .8 }); }); }
}

/* 石片四坡頂：簷口半長 X、半寬 Z，脊半長 r；簷溝墨綠 */
const SU = .27, SV = .18;
function capRidge(B, pts, k) { B.sweep('lime', pts, [[.13 * k, -.05], [.10 * k, .05], [0, .10], [-.10 * k, .05], [-.13 * k, -.05]], C(0x8d978e), { sky: 1 }); }
function hipRoof(B, X, Z, r, y, H, o) {
  o = o || {}; const c = C(0xffffff), Ls = Math.hypot(Z, H), Le = Math.hypot(X - r, H), S = p => [p[0] / SU, (Z - Math.abs(p[2])) / Z * Ls / SV], T = p => [p[2] / SU, (X - Math.abs(p[0])) / (X - r) * Le / SV];
  fan(B, 'slate', [[-X, y, Z], [X, y, Z], [r, y + H, 0], [-r, y + H, 0]], S, c); fan(B, 'slate', [[X, y, -Z], [-X, y, -Z], [-r, y + H, 0], [r, y + H, 0]], S, c); fan(B, 'slate', [[X, y, Z], [X, y, -Z], [r, y + H, 0]], T, c); fan(B, 'slate', [[-X, y, -Z], [-X, y, Z], [-r, y + H, 0]], T, c);
  capRidge(B, [[-r, y + H, 0], [r, y + H, 0]], 1); for (const a of [-1, 1]) for (const b of [-1, 1]) capRidge(B, [[a * r, y + H, 0], [a * (X - .02), y + .03, b * (Z - .02)]], .85);
  // 簷溝、底板
  const g = C(GN); for (const [a, l, d] of [[0, X, Z], [PI, X, Z], [PI / 2, Z, X], [-PI / 2, Z, X]]) { B.push().rotY(a); B.box('paint', -l - .06, y - .20, d - .14, l + .06, y + .02, d + .06, g, { f: 'stb', sky: .85 }); B.box('paint', -l - .10, y - .02, d + .02, l + .10, y + .045, d + .10, g, { f: 'stb', sky: .95 }); B.quad('lime', [-l, y - .16, d - .9], [l, y - .16, d - .9], [l, y - .16, d - .1], [-l, y - .16, d - .1], [0, 0, 1, 1], C(0xa9a8a2), .45); if (!(o.nobr && o.nobr(a))) { const n = Math.max(1, Math.round(l * 2 / 3.7)); for (let i = 0; i < n; i++) { const x = -l + (i + .5) * 2 * l / n; if (o.skip && o.skip(a, x)) continue; B.push().move(x, y - .18, d - .62).rotY(-PI / 2); B.extrude('paint', [[0, 0], [0, -.62], [.10, -.62], [.13, -.30], [.44, -.12], [.56, -.12], [.56, 0]], .11, C(BL), { sky: .7 }); B.pop(); } } B.pop(); }
}
const pipe = (B, x, z, y0, y1) => { B.cyl('paint', x, y0, y1, z, .055, 7, C(GN), { sky: .85 }); for (const t of [.12, .5, .86]) B.cyl('paint', x, lerp(y0, y1, t), lerp(y0, y1, t) + .07, z, .075, 7, C(GN), { sky: .85 }); };

/* 兩層敞廊：正樓與配樓的內角。局部朝 +z 為院落一側，長 L、深 d */
function loggia(B, L, d) {
  const H = L / 2, w = C(WH), col = (y0, y1) => { B.lathe('lime', 0, y0, -.18, [[.20, 0], [.20, .10], [.155, .14], [.150, .5], [.135, y1 - y0 - .26], [.17, y1 - y0 - .22], [.17, y1 - y0 - .16], [.21, y1 - y0 - .12], [.21, y1 - y0]], 12, w, { sky: .9 }); };
  B.box('stucco', -H, 0, -d, H, F1 - .1, 0, C(RD), { f: 's', sky: .9 }); for (const s of [-1, 1]) { const P = octa(s * H * .5, 1.15, .52, 1.30); face(B, 'paint', P, null, .012, C(GY), .6); frame(B, P, .14, 0, .06, WH); }
  for (const [y, top, h] of [[F1, BELT[0], .84], [BELT[1], EAVE - .26, .84]]) {
    wb(B, -H, y - .10, H, y + .02, -.42, .52, WH, 'st'); wb(B, -H, y + .02, H, y + h - .14, -.30, .22); wb(B, -H, y + h - .14, H, y + h, -.36, .36, WH, 'nstb'); B.box('lime', -H, y + .02, -.30, H, y + h - .14, -.08, w, { f: 'n', sky: .6 }); for (const s of [-1, 1]) B.box('lime', s * H * .5 - H * .32, y + .16, -.08, s * H * .5 + H * .32, y + h - .28, -.066, C(0xcfccc3), { f: 's', sky: .8 });
    col(y + h, top); for (const s of [-1, 1]) wb(B, s < 0 ? -H : H - .22, y + h, s < 0 ? -H + .22 : H, top, -.34, .30, WH, 'nsew');
    B.quad('slab', [-H, y + .03, 0], [H, y + .03, 0], [H, y + .03, -d], [-H, y + .03, -d], [0, 0, L, d], C(0xb9b4a8), .7); B.quad('lime', [-H, top + .02, -d], [H, top + .02, -d], [H, top + .02, 0], [-H, top + .02, 0], [0, 0, L, d], C(0xd8d6cf), .4);
  }
  wb(B, -H, BELT[0], H, BELT[1] - .12, -.34, .44, WH, 'snb'); wb(B, -H, BELT[1] - .12, H, BELT[1], -.34, .54, WH, 'stb'); wb(B, -H, EAVE - .26, H, EAVE, -.34, .39, WH, 'snb');
  // 後牆與白格玻璃窗
  B.box('stucco', -H, F1, -d - .3, H, EAVE, -d, C(RD), { f: 's', sky: .5 }); for (const [y0, y1] of [[F1 + .7, F1 + 2.6], [BELT[1] + .7, BELT[1] + 2.2]]) { face(B, 'paint', rect(0, 1.5, y0, y1), null, -d + .012, C(0x14181b), .4); wb(B, -.95, y0 - .14, .95, y0, -d, .10); wb(B, -.95, y1, .95, y1 + .16, -d, .08); for (const s of [-1, 1]) wb(B, s < 0 ? -.95 : .75, y0, s < 0 ? -.75 : .95, y1, -d, .07); for (const k of [-.375, 0, .375]) wb(B, k - .02, y0, k + .02, y1, -d + .01, .03, 0xdedcd4, 'sew'); for (const k of [1 / 3, 2 / 3]) wb(B, -.75, lerp(y0, y1, k) - .02, .75, lerp(y0, y1, k) + .02, -d + .01, .03, 0xdedcd4, 'stb'); }
}

/* 配樓門前：雙跑石階、小四坡雨罩 */
function perron(B, z) { // 局部朝 +z，門在 x=0
  const p = 1.65, W = 1.45, n = 10, tr = .31, c = C(RD), run = n * tr, sl = F1 / run; B.box('stucco', -W, 0, z, W, F1 - .08, z + p, c, { f: 's', sky: .9 }); B.box('slab', -W, F1 - .02, z, W, F1, z + p, C(0xe2dfd6), { f: 't' });
  { const P = octa(0, 1.9, .40, 1.28); B.push().move(0, 0, z + p); face(B, 'paint', P, null, .012, C(GY), .7); frame(B, P, .13, 0, .05, WH); B.pop(); }
  for (const s of [-1, 1]) { const X = t => s * (W + t); // 踏步
    for (let i = 0; i < n; i++) { const y = F1 - (i + 1) * F1 / n, a = X(i * tr), b = X((i + 1) * tr), x0 = Math.min(a, b), x1 = Math.max(a, b); B.box('slab', x0, y - .02, z, x1, y + .001, z + p - .22, C(0xdad6cc), { f: 't' }); B.quad('marble', s > 0 ? [a, y, z + p - .22] : [a, y, z], s > 0 ? [a, y, z] : [a, y, z + p - .22], s > 0 ? [a, y + F1 / n, z] : [a, y + F1 / n, z + p - .22], s > 0 ? [a, y + F1 / n, z + p - .22] : [a, y + F1 / n, z], [0, 0, p, .18], C(ST), .85); }
    // 欄牆：紅灰牆身、白壓頂，三角嵌板
    const T = [[X(0), 0], [X(run), 0], [X(run), .16], [X(0), F1 + .16]], P = s > 0 ? T : T.slice().reverse(); B.push().move(0, 0, z + p); face(B, 'stucco', P, null, 0, c, .9); const K = [[X(.35), .38], [X(run * .72), .38], [X(.35), F1 - .42]], KP = s > 0 ? K : [K[0], K[2], K[1]]; face(B, 'paint', KP, null, .012, C(GY), .7); frame(B, KP, .11, 0, .05, WH); B.pop();
    for (const [f, zz] of [[1, z + p - .22]]) B.quad('stucco', s > 0 ? [X(run), 0, zz] : [X(0), 0, zz], s > 0 ? [X(0), 0, zz] : [X(run), 0, zz], s > 0 ? [X(0), F1 + .16, zz] : [X(run), .16, zz], s > 0 ? [X(run), .16, zz] : [X(0), F1 + .16, zz], s > 0 ? [0, 0, run, 1, 0, 0, F1, .16] : [0, 0, run, 1, 0, 0, .16, F1], c, .7);
    B.push().move(X(0), F1 + .20, z + p - .11).rotZ(-s * Math.atan(sl)); { const l = Math.hypot(run, F1) + .06; B.box('lime', Math.min(0, s * l), -.05, -.17, Math.max(0, s * l), .08, .17, C(WH), { f: 'nsewtb', sky: .95 }); } B.pop();
    wb(B, Math.min(X(run - .05), X(run + .42)), 0, Math.max(X(run - .05), X(run + .42)), .46, z + p - .34, .46, WH, 'nsewt'); B.lathe('lime', X(run + .185), .46, z + p - .11, [[.16, 0], [.17, .05], [.10, .12], [.13, .20], [.10, .29], [0, .33]], 10, C(WH));
  }
  wb(B, -W - .05, F1 - .1, W + .05, F1 + .06, z + p - .04, .12); wb(B, -W + .12, F1 + .06, W - .12, F1 + .30, z + p - .20, .20, WH, 'nsewt');
  // 雨罩
  const y = F1 + 3.42, X0 = 1.55, q = 1.5, r = C(0xffffff), t = .75, Lh = Math.hypot(t, .62), U = p => [p[0] / SU, (z + q - p[2]) / t * Lh / SV], V2 = p => [p[2] / SU, (X0 - Math.abs(p[0])) / t * Lh / SV];
  fan(B, 'slate', [[-X0, y + .22, z + q], [X0, y + .22, z + q], [X0 - t, y + .84, z + q - t], [-X0 + t, y + .84, z + q - t]], U, r); fan(B, 'slate', [[X0, y + .22, z + q], [X0, y + .22, z], [X0 - t, y + .84, z], [X0 - t, y + .84, z + q - t]], V2, r); fan(B, 'slate', [[-X0, y + .22, z], [-X0, y + .22, z + q], [-X0 + t, y + .84, z + q - t], [-X0 + t, y + .84, z]], V2, r); fan(B, 'slate', [[-X0 + t, y + .84, z + q - t], [X0 - t, y + .84, z + q - t], [X0 - t, y + .86, z], [-X0 + t, y + .86, z]], p => [p[0] / SU, p[2] / SV], r);
  B.box('lime', -X0 - .02, y - .06, z, X0 + .02, y + .14, z + q + .02, C(WH), { f: 'sewb', sky: .8 }); B.box('paint', -X0 - .08, y + .12, z, X0 + .08, y + .24, z + q + .08, C(GN), { f: 'sewtb', sky: .9 });
  for (const s of [-1, 1]) { B.push().move(s * 1.28, y - .06, z).rotY(-PI / 2); B.extrude('lime', [[0, 0], [0, -.72], [.10, -.74], [.20, -.62], [.28, -.40], [.62, -.24], [1.02, -.20], [1.14, -.12], [1.14, 0]], .20, C(WH), { sky: .8 }); B.pop(); }
}

/* 正中門廊、陽臺、帶匾山牆；z 為正樓南牆 */
function porch(B, z) {
  const zf = z + 3.5, w = C(WH), P1 = 1.63, PT = 4.80, n = 10, tr = .31, bz = [zf - 1.0, zf]; const m = C(ST);
  // 石墩、方柱
  for (const s of [-1, 1]) { const X = s * 1.85; B.box('marble', X - .56, 0, bz[0] - .06, X + .56, .26, bz[1] + .06, m, { f: 'nsewt' }); B.box('marble', X - .50, .26, bz[0], X + .50, P1 - .14, bz[1], m, { f: 'nsew' }); B.box('marble', X - .56, P1 - .14, bz[0] - .06, X + .56, P1, bz[1] + .06, m, { f: 'nsewtb' }); near(B, () => { for (const [a, b, c, d] of [[-.34, .42, .34, .46], [-.34, P1 - .32, .34, P1 - .28], [-.34, .42, -.30, P1 - .28], [.30, .42, .34, P1 - .28]]) B.box('marble', X + a, b, zf, X + c, d, zf + .025, m, { f: 'sewtb' }); });
    B.box('lime', X - .33, P1, zf - .83, X + .33, PT, zf - .17, w, { f: 'nsew', sky: .95 }); B.box('lime', X - .40, P1, zf - .90, X + .40, P1 + .16, zf - .10, w, { f: 'nsewt' }); B.box('lime', X - .40, PT - .18, zf - .90, X + .40, PT, zf - .10, w, { f: 'nsewb' });
    B.box('lime', X - .33, F1, z, X + .33, PT, z + .26, w, { f: 'sew', sky: .7 }); // 附壁柱
    B.box('marble', s > 0 ? X - .22 : X - .33, 0, z, s > 0 ? X + .33 : X + .22, F1 - .12, bz[0], m, { f: 'ewt', sky: .8 }); B.box('marble', s > 0 ? X - .28 : X - .39, F1 - .12, z, s > 0 ? X + .39 : X + .28, F1 + .04, bz[0], m, { f: 'ewtb', sky: .9 }); }
  // 石階
  for (let i = 0; i < n; i++) { const y = F1 - (i + 1) * F1 / n, a = zf - .12 - (n - 1 - i) * tr; B.quad('marble', [-1.40, y, a], [1.40, y, a], [1.40, y + F1 / n, a], [-1.40, y + F1 / n, a], [0, 0, 2.8, .18], C(0xbdb8ac), .8); if (i < n - 1) B.quad('slab', [-1.40, y, a + tr], [1.40, y, a + tr], [1.40, y, a], [-1.40, y, a], [0, 0, 2.8, tr], C(0xc9c5ba), .9); }
  B.quad('slab', [-1.63, F1 + .002, zf - .12 - (n - 1) * tr], [1.63, F1 + .002, zf - .12 - (n - 1) * tr], [1.63, F1 + .002, z], [-1.63, F1 + .002, z], [0, 0, 3.3, .6], C(0xc9c5ba), .6);
  // 樑、簷口、陽臺板
  const X = 2.24; B.box('lime', -X, PT, z, X, 5.27, zf - .11, w, { f: 'sewb', sky: .8 }); B.box('lime', -X - .10, 5.27, z, X + .10, 5.42, zf - .01, w, { f: 'sewb', sky: .9 }); B.box('lime', -X - .24, 5.42, z, X + .24, 5.56, zf + .13, w, { f: 'sewb', sky: .95 }); B.box('lime', -X - .34, 5.56, z, X + .34, 5.70, zf + .23, w, { f: 'sewtb', sky: 1 });
  // 陽臺欄牆：角墩、壓頂，正中暗色花格
  const y0 = 5.70, y1 = 6.44; for (const [a, l, d] of [[0, X, zf - .11], [PI / 2, (zf - .11 - z) / 2, X], [-PI / 2, (zf - .11 - z) / 2, X]]) { B.push(); if (a) B.move(0, 0, (zf - .11 + z) / 2); B.rotY(a); B.box('lime', -l, y0, d - .30, l, y1 - .12, d, w, { f: 'ns', sky: .95 }); B.box('lime', -l - (a ? 0 : .06), y1 - .12, d - .38, l + (a ? 0 : .06), y1, d + .08, w, { f: 'nstbew', sky: 1 }); const g = l - .62; B.box('paint', -g, y0 + .12, d, g, y1 - .22, d + .012, C(0x4a4d4f), { f: 's', sky: .6 }); near(B, () => { const k = Math.max(2, Math.round(g * 2 / .42)); for (let i = 0; i < k; i++) { const x = -g + (i + .5) * 2 * g / k, y = (y0 + y1 - .10) / 2; B.push().move(x, y, d + .012); for (let j = 0; j < 4; j++) { B.push().rotZ(j * PI / 2 + PI / 4); B.box('paint', .03, -.012, 0, .17, .012, .02, C(0x85898b), { f: 'stbe' }); B.pop(); } B.pop(); } }); B.pop(); }
  B.quad('slab', [-X, y0 + .012, zf - .2], [X, y0 + .012, zf - .2], [X, y0 + .012, z], [-X, y0 + .012, z], [0, 0, 4.4, 3.3], C(0x8b928b), .9);
  for (const s of [-1, 1]) { const LX = s * (X - .16), LZ = zf - .27; B.box('marble', LX - .27, y1, LZ - .27, LX + .27, y1 + .16, LZ + .27, m, { f: 'nsewt' }); if (GG.SC && GG.SC.plion0) GG.inst(B, 'plion' + (s < 0 ? 0 : 1), LX, y1 + .15, LZ, [2.1, 0, 0], [0, 2.1, 0], [0, 0, 2.1]); }
  // 山牆
  const G = 2.75, ys = 9.70, yt = 12.35, zg = z + .32, holes = [rect(-1.33, .5, 9.36, 10.30), rect(1.33, .5, 9.36, 10.30), rect(0, 1.3, 5.72, 8.00), rect(-1.35, .5, 6.70, 8.00), rect(1.35, .5, 6.70, 8.00)];
  holes.forEach((h, i) => pit(B, h, zg, i === 2 ? .28 : .16, WH, 'paint', i < 2 ? 0x20282e : BK)); face(B, 'lime', [[-G, BELT[1] - .1], [G, BELT[1] - .1], [G, ys], [0, yt], [-G, ys]], holes, zg, w, .95); for (const s of [-1, 1]) B.quad('lime', s < 0 ? [-G, BELT[1] - .1, z - 2.6] : [G, BELT[1] - .1, zg], s < 0 ? [-G, BELT[1] - .1, zg] : [G, BELT[1] - .1, z - 2.6], s < 0 ? [-G, ys, zg] : [G, ys, z - 2.6], s < 0 ? [-G, ys, z - 2.6] : [G, ys, zg], [0, 0, 2.7, 3.8], w, .85);
  wb(B, -G - .10, 8.72, G + .10, 8.90, zg, .14); wb(B, -G - .04, 8.60, G + .04, 8.72, zg, .07); for (const x of [-1.35, 1.35]) { wb(B, x - .36, 6.56, x + .36, 6.70, zg, .10); } for (const s of [-1, 1]) wb(B, s * .5 - .10, 9.40, s * .5 + .10, 10.24, zg, .035, 0xdedad0);
  for (const s of [-1, 1]) for (const [a, b] of [[.15, 5.72], [.50, 5.72]]) B.box('lime', s > 0 ? .02 : -.63, b, zg - .22, s > 0 ? .63 : -.02, 7.2, zg - .18, C(0xe3e1da), { f: 's', sky: .6 }); for (const s of [-1, 1]) B.box('paint', s > 0 ? .66 : -1.02, 5.76, zg, s > 0 ? 1.02 : -.66, 7.96, zg + .04, C(BK), { f: 'sewt', sky: .7 }); near(B, () => { for (const x of [-.44, -.22, .22, .44]) B.box('lime', x - .014, 7.26, zg - .23, x + .014, 7.98, zg - .19, C(0xe3e1da), { f: 'sew', sky: .6 }); });
  // 山牆壓頂與坡頂（後端沒入正樓屋面）
  const a = Math.atan((yt - ys) / G), l = Math.hypot(G, yt - ys); for (const s of [-1, 1]) { B.push().move(0, yt, 0).rotZ(-s * a); B.box('lime', Math.min(0, s * (l + .22)), -.04, zg - .30, Math.max(0, s * (l + .22)), .16, zg + .14, w, { f: 'nsewtb', sky: 1 }); B.pop(); B.box('lime', s > 0 ? G - .05 : -G - .30, ys - .24, zg - .30, s > 0 ? G + .30 : -G + .05, ys + .02, zg + .14, w, { f: 'nsewtb', sky: .95 });
    const zb = z - 4.2, Q = s > 0 ? [[G, ys + .02, zg - .1], [G, ys + .02, zb], [0, yt + .02, zb], [0, yt + .02, zg - .1]] : [[-G, ys + .02, zb], [-G, ys + .02, zg - .1], [0, yt + .02, zg - .1], [0, yt + .02, zb]]; fan(B, 'slate', Q, p => [p[2] / SU, (G - Math.abs(p[0])) / G * l / SV], C(0xffffff)); }
  capRidge(B, [[0, yt + .05, z - 3.6], [0, yt + .05, zg - .3]], 1);
  for (const f of [[-.30, 9.28, -.215, 11.38], [.215, 9.28, .30, 11.38], [-.215, 9.28, .215, 9.355], [-.215, 11.305, .215, 11.38]]) B.box('paint', f[0] * 1.5, f[1], zg, f[2] * 1.5, f[3], zg + .10, C(GN), { f: 'sewtb', sky: .9 });
  GG.dynPlaques.push({ text: '寶蘊樓', m: B.matrix4().multiply(new THREE.Matrix4().makeTranslation(0, 10.33, zg + .05)), h: 1.95, st: { k: 'v', c: ['#ebe8df', '#2a2723', '#1f5c46', '#2f7a5c'], r: .43 }, layer: '' });
  // 走上臺階到門前
  GG.ramp(B, -1.4, zf - .12 - n * tr, 1.4, zf - .10, F1, 0); GG.floor(B, -1.63, z, 1.63, zf - .1 - n * tr, F1); for (const s of [-1, 1]) { GG.solid(B, s > 0 ? 1.35 : -2.41, zf - 1.06, s > 0 ? 2.41 : -1.35, zf + .06, 0, 7.3); GG.solid(B, s > 0 ? 1.57 : -2.24, z, s > 0 ? 2.24 : -1.57, zf - 1, 0, F1 + .9); }
}

E.baoyun = function (B) {
  const x0 = -302.4, z0 = 206.4, X = 17.8, Z = 5.35, WX = 17.65, WZ = 17.0, wx = 3.95, wz = 7.65, sp = 3.7;
  /* 正樓 */
  B.begin(x0, z0); B.push().move(x0, 0, z0); const lay = [-3, -2, -1, 1, 2, 3].map(i => i * sp);
  facade(B, X * 2, Z, lay, { cut: [-2.24, 2.24], door: 0, nob: x => Math.abs(x) < 2.6 });
  B.push().rotY(PI); facade(B, X * 2, Z, [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => i * sp), {}); B.pop(); for (const s of [-1, 1]) { B.push().rotY(s * PI / 2); facade(B, Z * 2, X, [-2.55, 2.55], { bx: [[0, 1]] }); B.pop(); }
  hipRoof(B, X + .6, Z + .6, 13.6, EAVE + .1, 6.3, { skip: (a, x) => a === 0 && (Math.abs(x) < 3.2 || Math.abs(x) > 13) });
  for (const s of [-1, 1]) { // 端坡小老虎窗
    B.push().rotY(s * PI / 2); const y = EAVE + .1, k = 6.3 / 4.8, f = 17.2, yf = y + (18.4 - f) * k, w = .8, h = 1.25, yg = yf + h, t = .72; face(B, 'lime', [[-w, yf - .2], [w, yf - .2], [w, yg], [0, yg + t], [-w, yg]], [rect(0, .8, yf + .22, yf + 1.05)], f, C(WH), .9); pit(B, rect(0, .8, yf + .22, yf + 1.05), f, .10, WH, 'paint', 0x20282e);
    const zb = yy => 18.4 - (yy - y) / k; for (const q of [-1, 1]) { fan(B, 'lime', q > 0 ? [[w, yf - .2, f], [w, yg, zb(yg)], [w, yg, f]] : [[-w, yf - .2, f], [-w, yg, f], [-w, yg, zb(yg)]], null, C(WH), .8); const A = [q * (w + .16), yg - .14, f + .16], D = [0, yg + t, f + .16], A2 = [q * (w + .16), yg - .14, zb(yg) - .1], D2 = [0, yg + t, zb(yg + t) - .1]; fan(B, 'slate', q > 0 ? [A, A2, D2, D] : [A2, A, D, D2], p => [p[2] / SU, p[1] / SV], C(0xffffff)); fan(B, 'lime', q > 0 ? [[w + .16, yg - .24, f + .16], [w + .16, yg - .14, f + .16], [0, yg + t, f + .16], [0, yg + t - .12, f + .16]] : [[-w - .16, yg - .24, f + .16], [0, yg + t - .12, f + .16], [0, yg + t, f + .16], [-w - .16, yg - .14, f + .16]], null, C(WH), .9); } capRidge(B, [[0, yg + t, f + .18], [0, yg + t, zb(yg + t)]], .7); B.pop(); }
  porch(B, Z); for (const s of [-1, 1]) { pipe(B, s * 13.35, Z + .12, .1, EAVE - .1); pipe(B, s * (X - .15), -Z - .1, .1, EAVE - .1); }
  GG.solid(B, -X, -Z, X, Z, 0, EAVE + .1); GG.solid(B, -13, -2.6, 13, 2.6, EAVE, 14.6); B.pop();
  /* 配樓與敞廊 */
  for (const s of [-1, 1]) {
    const cx = x0 + s * WX, cz = z0 + WZ; B.begin(cx, cz); B.push().move(cx, 0, cz); // 院落一側：局部 +z 朝院心，x 朝北為 s
    B.push().rotY(-s * PI / 2); /* 局部 x 正向：西樓朝東時指北，東樓朝西時指南；門在中心以北 2 公尺 */
    { const N = s < 0 ? 1 : -1, d = N * 2.0, xs = [d, d + N * 3.5, d - N * 3.5, d - N * 7.0].filter(v => Math.abs(v) < wz - .9); facade(B, wz * 2, wx, xs, { door: d, nob: x => Math.abs(x - d) < 4.9 }); B.push().move(d, 0, 0); perron(B, wx); B.pop(); GG.floor(B, d - 1.45, wx, d + 1.45, wx + 1.65, F1); GG.solid(B, d - 1.45, wx, d + 1.45, wx + 1.62, 0, F1 - .1, 1); for (const e of [-1, 1]) { const a = d + e * 1.45, b = d + e * 4.55; B.push().move(a, 0, wx + .72).rotY(e * PI / 2); GG.ramp(B, -.72, 0, .72, 3.1, F1, 0); B.pop(); GG.solid(B, Math.min(a, b), wx + 1.45, Math.max(a, b), wx + 1.65, 0, 1.1); } }
    B.pop();
    B.push().rotY(s * PI / 2); facade(B, wz * 2, wx, [-5.25, -1.75, 1.75, 5.25], {}); B.pop(); facade(B, wx * 2, wz, [-1.9, 1.9], {}); B.push().rotY(PI); facade(B, wx * 2, wz, [s > 0 ? -1.9 : 1.9], { bx: [] }); B.pop();
    B.push().rotY(PI / 2); hipRoof(B, wz + .6, wx + .6, 4.05, EAVE + .1, 5.0, { skip: (a, x) => Math.abs(a) < .1 && s < 0 && Math.abs(x - 2) < 1 || Math.abs(a - PI) < .1 && s > 0 && Math.abs(x + 2) < 1 }); B.pop();
    for (const e of [-1, 1]) pipe(B, e * (wx + .1), wz - .3, .1, EAVE - .1); GG.solid(B, -wx, -wz, wx, wz, 0, EAVE + .1); GG.solid(B, -1.8, -4, 1.8, 4, EAVE, 13.2); B.pop();
    /* 敞廊：正樓南牆與配樓北牆之間 */
    const L = WZ - wz - Z, lx = x0 + s * (WX - wx), lz = z0 + Z + L / 2, d = 2.6; B.begin(lx, lz); B.push().move(lx, 0, lz).rotY(-s * PI / 2); loggia(B, L, d); B.pop(); B.push().move(lx + s * 1.32, 0, lz); { const y = EAVE + .1, w = 1.95, H = 2.15, zz = L / 2 + 4.2, l = Math.hypot(w, H); for (const q of [-1, 1]) { fan(B, 'slate', q > 0 ? [[w, y, zz], [w, y, -zz], [0, y + H, -zz], [0, y + H, zz]] : [[-w, y, -zz], [-w, y, zz], [0, y + H, zz], [0, y + H, -zz]], p => [p[2] / SU, (w - Math.abs(p[0])) / w * l / SV], C(0xffffff)); B.box('paint', q > 0 ? w - .14 : -w - .06, y - .20, -L / 2, q > 0 ? w + .06 : -w + .14, y + .02, L / 2, C(GN), { f: 'ewtb', sky: .85 }); } capRidge(B, [[0, y + H, -zz], [0, y + H, zz]], 1); B.box('stucco', s > 0 ? 1.28 : -1.58, 0, -L / 2, s > 0 ? 1.58 : -1.28, EAVE, L / 2, C(RD), { f: 'ew', sky: .85 }); }
    B.pop(); B.push().move(lx + s * 1.3, 0, lz); GG.solid(B, -1.35, -L / 2, 1.6, L / 2, 0, EAVE); B.pop();
  }
  GG.occupy(x0, z0, 38, 13); for (const s of [-1, 1]) GG.occupy(x0 + s * WX, z0 + WZ - 2, 11.5, 20); GG.occupy(x0, z0 + 7.5, 8, 6);
  const N = GG.named || (GG.named = {}); N['寶蘊樓'] = { x: x0, z: z0, y: F1, W: X * 2, D: Z * 2, porch: 0, face: 's' };
  const P = GG.PLAN || (GG.PLAN = []); P.push([x0, z0, 36.8, 11.9, 0, 'S', '', 'wudian']); for (const s of [-1, 1]) P.push([x0 + s * WX, z0 + WZ, 9.1, 16.5, 1, 'S', '', 'wudian'], [x0 + s * 15, z0 + 7.4, 3.9, 5, 1, 'S', '', 'gable']);
};
})();
