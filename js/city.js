/* 紫禁城 · city：城外。胡同四合院、三海、太廟、社稷壇、鐘鼓樓、正陽門與內城牆 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, PI = Math.PI, W3 = [255, 255, 255], lerp = GG.lerp, clamp = GG.clamp, m = 'city';
const FREE = [[-484, -676, 484, 486], [-226, -1220.5, 234, -676], [-460, 486, 390, 1008], [-48, 1000, 48, 1990], [-170, -3010, -30, -2690], [-3000, 1884, 3000, 1956], [-1600, 1008, 1600, 1058], [-192, 1000, 192, 1097], [-331, -924, -226, -640], [-338, -955, -226, -928], [-478, -980, -329, -950], [-2450, -640, -838, -598], [-708, -648, -562, -556], [-564, -690, -484, -616], [-660, 248, -484, 268], [484, 248, 805, 266], [-453, -695, -333, -668], [242, -695, 479, -668], [-386, -1842, -357, -1784]]; // 後十一項：大高玄殿與景山西街、陟山門街兩段、金鰲玉蝀橋東西大街、西華門與東華門大街、景山前街的兩段鋪面、北海後門外
const wood = [C(0x6b2a20), C(0x5a3326), C(0x36503f), C(0x7a3226)], brick = [C(0x8b8883), C(0x9a968f), C(0x7f7c78)], tile = C(0x73777b), stone = C(0xb4afa3), mul = GG.mul;
/* 材質以貼圖座標分類：F1 磚牆、FP 素面（木、石、灰）；格窗橫向記 0–1、縱向記離地公尺 */
const F1 = [-1, -1, -1, -1], FP = [-.3, -.3, -.3, -.3], win = (y0, y1) => [-2.45, y0, -1.55, y1];

/* 一間房：w 面闊、d 進深、h 檐高；面向 +z。o.det 只出近處才看得見的細作 */
let HV = null; // 正在記錄的宅院各屋 [x0,z0,x1,z1,頂]，飛覽避讓用
function house(b, x, z, w, d, h, rot, o) {
  o = o || {}; b.push().move(x, 0, z).rotY(rot || 0); const X = w / 2, Z = d / 2, rh = d * (o.k || .34), bc = o.wall || brick[o.i % 3 | 0], tc = o.tile || tile, e = .55, L = X + .25, far = o.far, wd = wood[o.i % 4 | 0], Fw = o.wall ? FP : F1, P = far ? [[Z + e, h - .12], [0, h + rh]] : [[Z + e, h - .12], [Z * .48, h + rh * .40], [0, h + rh]];
  const n = Math.max(1, Math.round(w / 3.3)), dr = n > 2 ? n >> 1 : 0, bay = i => [-X + w * (i + .14) / n, -X + w * (i + .86) / n];
  if (HV && !far && !o.det) { const p = b.world(-X - .3, 0, -Z - .5), q = b.world(X + .3, 0, Z + .5); HV.push([Math.min(p[0], q[0]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[2], q[2]), h + rh + .3]); }
  if (o.det) { detail(b, { X, Z, w, h, rh, e, L, P, n, dr, bay, bc, tc, wd, Fw, front: o.front, gate: o.gate }); b.pop(); return; }
  b.quad(m, [-X, 0, Z], [X, 0, Z], [X, h, Z], [-X, h, Z], o.front ? FP : Fw, o.front ? wd : bc, [.7, .7, .45, .45]); b.quad(m, [X, 0, -Z], [-X, 0, -Z], [-X, h, -Z], [X, h, -Z], Fw, bc, [.7, .7, .45, .45]);
  for (const s of [1, -1]) { const k = b.bucket(m), i0 = k.n; k.need(5, 9); for (const [zz, y] of [[Z, 0], [-Z, 0], [-Z, h], [0, h + rh * .97], [Z, h]]) b.vert(k, s * X, y, zz * s, s, 0, 0, Fw[0], -1, bc, y ? .8 : .7); b.tri(k, i0, i0 + 1, i0 + 2); b.tri(k, i0, i0 + 2, i0 + 3); b.tri(k, i0, i0 + 3, i0 + 4); }
  let v = 0; for (let i = 0; i < P.length - 1; i++) { const [z0, y0] = P[i], [z1, y1] = P[i + 1], l = Math.hypot(z0 - z1, y1 - y0); for (const s of [1, -1]) b.quad(m, [-s * L, y0, s * z0], [s * L, y0, s * z0], [s * L, y1, s * z1], [-s * L, y1, s * z1], [0, v, 2 * L / .42, v + l], tc, 1); v += l; }
  if (!far) { b.box(m, -L, h + rh - .1, -.16, L, h + rh + .26, .16, mul(tc, .82), { f: 'tns', full: FP }); for (const s of [1, -1]) b.quad(m, [-s * L, h - .22, s * (Z + e)], [s * L, h - .22, s * (Z + e)], [s * L, h - .10, s * (Z + e)], [-s * L, h - .10, s * (Z + e)], FP, mul(tc, .7), .8);
    if (o.front) for (let i = 0; i < n; i++) { const [a, c] = bay(i), y0 = i === dr ? .1 : 1.0; b.quad(m, [a, y0, Z + .03], [c, y0, Z + .03], [c, h - .5, Z + .03], [a, h - .5, Z + .03], win(y0, h - .5), mul(wd, .92), .6); }
    if (o.gate) b.quad(m, [-X * .62, .16, Z + .03], [X * .62, .16, Z + .03], [X * .62, h - .75, Z + .03], [-X * .62, h - .75, Z + .03], FP, C(0x5e1d15), .6); }
  b.pop();
}
/* 近看的細作：博風與簷底、脊頭、檻牆與榻板、檐柱柱礎、門檻踏石；宅門另有門扇、門簪、抱鼓石 */
function detail(b, q) {
  const { X, Z, h, rh, e, L, P, n, dr, bay, bc, tc, wd, Fw } = q, dk = mul(tc, .66), so = C(0x4b3a2c), bx = (x0, y0, z0, x1, y1, z1, c, f, full, sky) => b.box(m, x0, y0, z0, x1, y1, z1, c, { f, full: full || FP, sky: sky || .75 });
  for (const s of [1, -1]) for (const g of [1, -1]) for (let i = 0; i < P.length - 1; i++) { const [z0, y0] = P[i], [z1, y1] = P[i + 1], a = [s * L, y0 - .26, g * z0], c = [s * L, y1 - .26, g * z1], d = [s * L, y1 + .01, g * z1], f = [s * L, y0 + .01, g * z0], p0 = [s * X, y0 - .03, g * z0], p1 = [s * L, y0 - .03, g * z0], p2 = [s * L, y1 - .03, g * z1], p3 = [s * X, y1 - .03, g * z1], w = s * g > 0; w ? b.quad(m, a, c, d, f, FP, dk, .8) : b.quad(m, c, a, f, d, FP, dk, .8); w ? b.quad(m, p1, p0, p3, p2, FP, so, .3) : b.quad(m, p0, p1, p2, p3, FP, so, .3); w ? b.quad(m, [s * X + s * .02, y1 - .26, g * z1], [s * X + s * .02, y0 - .26, g * z0], [s * L, y0 - .26, g * z0], [s * L, y1 - .26, g * z1], FP, so, .3) : b.quad(m, [s * X + s * .02, y0 - .26, g * z0], [s * X + s * .02, y1 - .26, g * z1], [s * L, y1 - .26, g * z1], [s * L, y0 - .26, g * z0], FP, so, .3); }
  for (const g of [1, -1]) { const q0 = [-L, h - .22, g * (Z + e)], q1 = [L, h - .22, g * (Z + e)], q2 = [L, h - .05, g * Z], q3 = [-L, h - .05, g * Z]; g > 0 ? b.quad(m, q1, q0, q3, q2, FP, so, .35) : b.quad(m, q0, q1, q2, q3, FP, so, .35); }
  { const y = h + rh; bx(-L, y - .1, -.16, L, y + .26, .16, mul(tc, .82), 'ew'); for (const s of [1, -1]) { const u = s * (L - .30), v = s * (L + .10); bx(Math.min(u, v), y + .24, -.10, Math.max(u, v), y + .40, .10, dk, 'nsewtb'); const r = s * (L - .02), t = s * (L + .22); bx(Math.min(r, t), y + .36, -.07, Math.max(r, t), y + .54, .07, dk, 'nsewtb'); } }
  bx(-X - .12, 0, -Z - .12, X + .12, .10, Z + .42, stone, 'nsewt');
  if (q.front) { const N = n; for (let i = 0; i <= N; i++) { const c = clamp(-X + q.w * i / N, -X + .11, X - .11); bx(c - .11, .10, Z, c + .11, h - .2, Z + .11, wd, 'sew'); bx(c - .17, .10, Z, c + .17, .24, Z + .19, stone, 'sewt'); } bx(-X, h - .48, Z, X, h - .22, Z + .09, mul(wd, .84), 'sb');
    for (let i = 0; i < N; i++) { const [a, c] = bay(i); if (i === dr) { bx(a, .10, Z, c, .24, Z + .12, mul(wd, .8), 'ste'); bx(a - .06, 0, Z + .42, c + .06, .10, Z + .86, stone, 'sewt'); continue; } bx(a - .12, .10, Z, c + .12, .94, Z + .09, bc, 'sew', Fw); bx(a - .16, .94, Z, c + .16, 1.02, Z + .14, mul(wd, .9), 'sewtb'); } }
  if (q.gate) { const g = X * .62, t = h - .75, rd = C(0x8c2a1c), k = C(0x2c1a14), gd = C(0xc99a3c); for (const s of [1, -1]) { const a = s * g, c = s * (g + .24); bx(Math.min(a, c), .10, Z, Math.max(a, c), t + .1, Z + .16, k, 'sew'); bx(Math.min(s * .03, s * (g - .04)), .24, Z + .04, Math.max(s * .03, s * (g - .04)), t - .08, Z + .10, rd, 'sewt'); bx(s * .16 - .05, 1.12, Z + .10, s * .16 + .05, 1.24, Z + .16, gd, 'nsewtb'); const d0 = s * (g + .02), d1 = s * (g + .34); bx(Math.min(d0, d1), 0, Z + .16, Math.max(d0, d1), .34, Z + .62, stone, 'nsewt'); bx(Math.min(d0, d1) + .06, .34, Z + .18, Math.max(d0, d1) - .06, .82, Z + .54, stone, 'nsewt'); }
    bx(-g - .24, t - .08, Z, g + .24, t + .22, Z + .15, k, 'sb'); for (const c of g > 1.2 ? [-.72, -.24, .24, .72] : [-.42, .42]) bx(c - .07, t + .02, Z + .15, c + .07, t + .16, Z + .27, gd, 'nsewtb'); bx(-g, .10, Z, g, .26, Z + .16, k, 'st'); bx(-g - .3, 0, Z + .42, g + .3, .10, Z + .95, stone, 'sewt'); bx(-X, h - .4, Z, X, h - .20, Z + .10, C(0x3d5a48), 'sb'); }
}
/* 一宅：東西 26、南北 66 公尺，坐北朝南，前後兩三進，宅門開在東南角；det 為近處細作 */
function lot(seed, far, kind, trees, det) {
  const b = new GG.Builder(), R = GG.rng(700 + seed * 37), j = (a, k) => a + (R() - .5) * k; let i = seed; const H = (x, z, w, d, h, rot, o) => house(b, x, z, w, d, h, rot, Object.assign({ far, det, i: i++, front: 1 }, o)), big = kind === 'mansion', T = big ? C([0x2f5e42, 0x5a6266, 0x2f5e42][seed % 3]) : tile, gx = big ? 0 : 9.7, gw = big ? 4.6 : 3.1;
  if (big) { H(0, 28, 24, 6, 4, 0, { tile: tile }); H(0, 16, 12, 6, 4.4, 0, { tile: T }); for (const s of [-1, 1]) { H(s * 10, 2, 16, 5.5, 3.8, -s * PI / 2, { tile: tile }); H(s * 10, -21, 13, 5.5, 3.6, -s * PI / 2, { tile: tile }); } H(0, -8, 17, 11, 5.6, 0, { tile: T, k: .42, wall: C(0x8c3a2c) }); H(0, -28.5, 23, 7, 4.4, 0, { tile: T }); }
  else {
    const w1 = j(17.4, 1.2), a = j(9, 2); H(j(-2.9, .6), 29.8, w1, 4.8, 3.2, PI, { front: 0 }); for (const s of [-1, 1]) H(s * j(9.3, .6), 11 + j(0, 2), a, 4.8, 3.2, -s * PI / 2); H(0, -2.5 + j(0, 1), j(14.5, 2), 7.4, 4.0, 0, { k: .38 }); if (!far) { for (const s of [-1, 1]) H(s * 10.2, -3.6, 5, 4.6, 3.0, 0); H(0, 20.4, 3.4, 2.6, 3.3, 0, { tile: C(0x5f6a66), front: 0, gate: 1 }); }
    if (seed % 5 !== 3) { for (const s of [-1, 1]) H(s * j(9.3, .6), -16 + j(0, 1.5), j(8, 1.5), 4.6, 3.1, -s * PI / 2); H(0, -28 + j(0, .8), j(21, 3), 6.2, 3.7, 0); } else { H(0, -21, 12, 6.6, 3.8, 0); H(j(0, 6), -30, 18, 4.4, 3.0, 0); }
  }
  if (!far) H(gx, 31.6, gw, 3.4, big ? 4.7 : 3.7, 0, { front: 0, gate: 1, k: .40, tile: big ? T : tile });
  const wl = (x0, z0, x1, z1) => { const c = C(0x86837d), ew = x1 - x0 > z1 - z0, f = (ew ? 'ns' : 'ew') + (far ? '' : 't'); if (!det) { b.box(m, x0, 0, z0, x1, 2.7, z1, c, { full: F1, f, sky: .7 }); return; } const g = .13, k = mul(tile, .74); b.box(m, x0 - (ew ? 0 : g), 2.60, z0 - (ew ? g : 0), x1 + (ew ? 0 : g), 2.76, z1 + (ew ? g : 0), k, { full: FP, f: ew ? 'nstb' : 'ewtb', sky: .85 }); const u = ew ? 0 : .10, v = ew ? .10 : 0; b.box(m, x0 + u, 2.76, z0 + v, x1 - u, 2.92, z1 - v, k, { full: FP, f: ew ? 'nst' : 'ewt', sky: .9 }); };
  if (far) { wl(-13, 32.6, 13, 33); wl(-13, -33, 13, -32.6); } else { wl(-13, 32.6, gx - gw / 2, 33); wl(gx + gw / 2, 32.6, 13, 33); wl(-13, -33, 13, -32.6); wl(-13, -32.6, -12.6, 32.6); wl(12.6, -32.6, 13, 32.6); }
  if (det) { const pv = C(0x8f8b83), y = .05, pa = (x0, z0, x1, z1) => b.quad(m, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], FP, pv, 1); // 甬路、影壁、魚缸
    if (big) { pa(-1.6, 19.2, 1.6, 24.8); pa(-1.6, -1.8, 1.6, 12.8); pa(-1.4, -24.8, 1.4, -13.8); } else { pa(-.9, 2, .9, 18.8); pa(-6.4, 10.2, 6.4, 11.8); pa(-.9, -24.4, .9, -6.6); pa(8.6, 24.6, 10.8, 29.6); b.box(m, 7.9, .1, 24.0, 11.5, 2.5, 24.4, C(0x9b978f), { full: F1, f: 'nsew', sky: .7 }); b.box(m, 7.7, 2.5, 23.86, 11.7, 2.68, 24.54, mul(tile, .74), { full: FP, f: 'nsewtb', sky: .85 }); b.box(m, 7.8, 2.68, 24.02, 11.6, 2.86, 24.38, mul(tile, .74), { full: FP, f: 'nsewt', sky: .9 }); }
    for (const s of [-1, 1]) { const x = s * (big ? 4.4 : 2.6), z = big ? 6 : 7.6; b.box(m, x - .34, .02, z - .34, x + .34, .62, z + .34, C(0x5f6d66), { full: FP, f: 'nsew', sky: .8 }); b.quad(m, [x - .30, .56, z + .30], [x + .30, .56, z + .30], [x + .30, .56, z - .30], [x - .30, .56, z - .30], FP, C(0x1f2d28), .8); } }
  for (const [x, z, r] of [[j(-3.0, 4), j(9.5, 5), j(4.9, 2)], [j(3, 5), j(-17, 6), j(4.6, 2.2)], [j(-10.5, 3), j(-24, 9), j(3.4, 1.4)], [j(11, 2), j(24, 10), j(3.6, 1.6)]]) if (R() < .82) { const y = r * .74 + 3.4 + R(); trees.push([x, z, r]); void y; }
  return b.geometry(m);
}

/* 臨街鋪面一段：東西 26 公尺，兩三間門面相連，後帶小院；近看有匾額、幌子與臺階 */
function shops(seed, far, det) {
  const b = new GG.Builder(), R = GG.rng(1300 + seed * 29); let i = seed, x = -12.6; const H = (x, z, w, d, h, rot, o) => house(b, x, z, w, d, h, rot, Object.assign({ far, det, i: i++, front: 1 }, o)), sg = [0x2a1a12, 0x6e1f14, 0x1f3a30, 0x23304c];
  for (const w of seed & 1 ? [8.6, 11.4, 5.4] : [11.8, 6.4, 7.2]) { const z = (R() - .5) * .5, d = 6.2 + (R() - .5) * .8, h = 3.3 + R() * .5, k = i; H(x + w / 2, z, w - .1, d, h, 0);
    if (det) { const f = z + d / 2, c = x + w / 2, gd = C(0xc99a3c), q = (x0, y0, z0, x1, y1, z1, cl, f) => b.box(m, x0, y0, z0, x1, y1, z1, cl, { full: FP, f, sky: .8 }); q(c - 1.25, h - .62, f + .12, c + 1.25, h - .10, f + .20, gd, 'sewtb'); q(c - 1.18, h - .56, f + .19, c + 1.18, h - .16, f + .215, C(sg[k % 4]), 's'); for (let j = 0; j < 3; j++) q(c - .78 + j * .62, h - .48, f + .21, c - .46 + j * .62, h - .24, f + .23, gd, 's');
      for (const s of [-1, 1]) { const u = c + s * (w / 2 - .7), cl = C(s > 0 ? [0xa8321f, 0xb98a2c, 0x2f5a7a][k % 3] : sg[(k + 1) % 4]); q(u - .03, h - .5, f + .1, u + .03, h - .44, f + 1.0, C(0x3a2a20), 'ewtb'); q(u - .04, h - 1.9, f + .42, u + .04, h - .56, f + .92, cl, 'nsewtb'); q(u - .055, h - 1.76, f + .50, u + .055, h - .70, f + .84, gd, 'ew'); q(u - .065, h - 1.70, f + .54, u + .065, h - .76, f + .80, cl, 'ew'); } } x += w; }
  H(-5.4, -10.4, 11, 4.8, 3.2, 0); if (!far) H(8.4, -7.6, 6.4, 4.4, 2.9, -PI / 2); if (det) return b.geometry(m); const c = C(0x86837d); for (const q of [[-12.8, -13.8, 12.8, -13.4], [-12.8, -13.4, -12.4, -3], [12.4, -13.4, 12.8, -3]]) b.box(m, q[0], 0, q[1], q[2], 2.6, q[3], c, { full: F1, f: 'nsewt', sky: .7 });
  return b.geometry(m);
}
/* 細作不鋪滿全城：只放鏡頭附近的幾十戶，走動時換位 */
class LotDetail {
  constructor(G, dist) { this.G = G; this.dist = dist; this.L = G.map(() => []); this.count = 1; this.sets = [1]; this.group = new THREE.Group(); this.group.name = 'lotDetail'; this.x = this.z = 1e9; this.r = 0; this.N = 72; }
  add(v, m4, c) { this.L[v].push({ m: m4, c, x: m4.elements[12], z: m4.elements[14] }); }
  build() { this.im = this.G.map((g, v) => { const im = new THREE.InstancedMesh(g, GG.M.city, this.N); im.name = 'lotd' + v; im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 3), 3); im.count = 0; im.visible = false; im.castShadow = false; im.receiveShadow = true; im.matrixAutoUpdate = false; this.group.add(im); return im; }); return this.group; }
  update(p, k) {
    const D = this.dist * k, r = p.y < D && this.gate(p) ? Math.sqrt(D * D - p.y * p.y) + 30 : 0; if (!r) { if (this.r) { this.group.visible = false; this.r = 0; } return; }
    if (this.r && Math.abs(p.x - this.x) + Math.abs(p.z - this.z) < 7 && Math.abs(r - this.r) < 7) return; this.x = p.x; this.z = p.z; this.r = r; this.group.visible = true;
    this.im.forEach((im, v) => { let n = 0; for (const o of this.L[v]) { if (n >= this.N) break; const dx = o.x - p.x, dz = o.z - p.z; if (dx * dx + dz * dz > r * r) continue; im.setMatrixAt(n, o.m); im.instanceColor.setXYZ(n, o.c.r, o.c.g, o.c.b); n++; } im.count = n; im.visible = n > 0; if (n) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); } });
  }
}

GG.buildCity = function (B, D) {
  const q = GG.Q, R = GG.rng(77), S = GG.SC, ext = q.city || 1; GG.temples(D);
  // 景山內的附屬殿房
  for (const c of D.city) { if (!c[6]) continue; const [x, z, w0, d0, rot] = c; if (z > -1216 && z < -655 && x > -216 && x < 218) continue; /* 景山內的房舍另行細建 */ const lng = w0 >= d0, w = lng ? w0 : d0, d = lng ? d0 : w0, h = d < 10 ? 3.4 : 4.6, X = w / 2, Z = d / 2, col = C(0x8e2a1e), rh = d * .27, e = .5, tc = C(GG.TILE.Y); B.begin(Math.floor(x / 380) * 380, Math.floor(z / 380) * 380); B.push().move(x, 0, z).rotY(-(rot + (lng ? 0 : 90)) * PI / 180); B.box('plaster', -X, 0, -Z, X, h, Z, col, { f: 'nsew' }); for (const s of [1, -1]) { B.quad('tile', [-s * (X + .2), h - .1, s * (Z + e)], [s * (X + .2), h - .1, s * (Z + e)], [s * (X + .2), h + rh, 0], [-s * (X + .2), h + rh, 0], [0, 0, w / .4, d / .8], tc); B.quad('plaster', [s * X, h, s * Z], [s * X, h, -s * Z], [s * X, h + rh, 0], [s * X, h + rh, 0], [0, 0, d, rh], col); } B.pop(); }
  // 四合院
  const N = 6, dist = 430 * q.lod, gate = p => p.y > 8.6 || Math.abs(p.x) > 398 || p.z > 474 || p.z < -640, TR = [], yt = GG.yardTrees = [], v3 = new THREE.Vector3();
  const AV = [], av = new THREE.Vector3(), aw = new THREE.Vector3(), air = (v, m) => { for (const h of AV[v] || []) { av.set(h[0], h[4], h[1]).applyMatrix4(m); aw.set(h[2], h[4], h[3]).applyMatrix4(m); GG.AIR.push([Math.min(av.x, aw.x), Math.min(av.z, aw.z), Math.max(av.x, aw.x), Math.max(av.z, aw.z), -1, av.y]); } };
  for (let i = 0; i < N; i++) { const k = i === N - 1 ? 'mansion' : '', t = TR[i] = [], g0 = (HV = AV[i] = [], lot(i, 0, k, t)), s = (HV = null, S['lot' + i] = new GG.Scatter('lot' + i, g0, lot(i, 1, k, []), GG.M.city, { dist, cell: 420, colored: true, castFar: false })); s.gate = gate; }
  const det = S.lotDetail = new LotDetail([0, 1, 2, 3, 4, 5].map(i => lot(i, 0, i === N - 1 ? 'mansion' : '', [], 1)).concat([0, 1].map(i => shops(i, 0, 1))), (q.taa ? 170 : 130) * q.lod); det.gate = gate;
  const X = 2450 * ext, zN = -3050 * ext, zS = Math.max(1880, 2650 * ext), M4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), Yv = new THREE.Vector3(0, 1, 0), wet = (x0, z0, x1, z1) => [x0, (x0 + x1) / 2, x1].some(x => [z0, (z0 + z1) / 2, z1].some(z => GG.inPark(x, z) || [[0, 0], [22, 0], [-22, 0], [0, 22], [0, -22]].some(([a, c]) => GG.inLakeO(x + a, z + c))));
  /* 碰到宮城、街道等空地的宅院收窄到剛好貼齊；剩不到六成就不蓋 */
  const fit = b => { for (const f of FREE) { if (b[2] <= f[0] || b[0] >= f[2] || b[3] <= f[1] || b[1] >= f[3]) continue; const o = [[0, f[2]], [1, f[3]], [2, f[0]], [3, f[1]]].map(([k, v]) => [k, v, k & 1 ? k > 1 ? v - b[1] : b[3] - v : k > 1 ? v - b[0] : b[2] - v]).map(e => [...e, e[2] / (e[0] & 1 ? 66 : 26)]).sort((p, q) => q[3] - p[3])[0]; if (o[3] < (o[0] & 1 ? .62 : .72)) return null; b[o[0]] = o[1] + (o[0] < 2 ? .4 : -.4); } return b; };
  /* 遇西苑園牆：宅院自東西兩側（不成再自南北）收窄，離牆兩公尺；剩太少就不蓋 */
  const PB = GG.PARK.map(P => [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))]), T5 = [0, .25, .5, .75, 1], fitP = b => {
    if (!b || !PB.some(q => b[0] < q[2] + 3 && b[2] > q[0] - 3 && b[1] < q[3] + 3 && b[3] > q[1] - 3)) return b;
    const line = (v, k, c) => T5.some(t => { const u = lerp(c[1 - k], c[3 - k], t); return k ? GG.inPark(u, v) : GG.inPark(v, u); }), clear = c => { for (let v = c[0] - 2; v <= c[2] + 2; v += 2) if (line(v, 0, c)) return false; return true; }; if (clear(b)) return b;
    for (const [k, min] of [[0, 18.6], [1, 40]]) { const c = b.slice(); let a = c[k] - 2, e = c[k + 2] + 2; while (a < e && line(a, k, c)) a++; while (e > a && line(e, k, c)) e--; c[k] = Math.max(c[k], a + 2); c[k + 2] = Math.min(c[k + 2], e - 2); if (c[k + 2] - c[k] >= min && clear(c)) return c; } return null; };
  let row = 0; for (let z = -640 + 73 * Math.ceil((zN + 640) / 73); z < zS; z += 73 + (row % 6 === 0 ? 9 : 0), row++) { if (z > 975 && z < 1110) z = 1110; let k = 0; for (let x = -X; x < X;) { const w = 26 * lerp(.86, 1.18, R()); if (++k % 9 === 0) { x += 13 + (k % 27 === 0 ? 10 : 0); continue; } const cx = x + w / 2, r = [R(), R(), R(), R(), R(), R(), R(), R()]; x += w + .3; const zz = z + (r[0] - .5) * 2.4, b = fitP(fit([cx - w / 2, zz - 33, cx + w / 2, zz + 33])); if (!b || wet(...b)) continue; const mx = (b[0] + b[2]) / 2, mz = (b[1] + b[3]) / 2, wx = b[2] - b[0], wz = b[3] - b[1], v = r[1] < .035 && wz > 60 ? N - 1 : r[2] * (N - 1) | 0, g = .86 + r[3] * .28; M4.compose(new THREE.Vector3(mx, -.02, mz), qt.setFromAxisAngle(Yv, (r[4] - .5) * .02), new THREE.Vector3(wx / 26, .92 + r[5] * .2, wz / 66)); if (mx > -1350 && mx < 640 && mz > -1800 && mz < 1760) (GG.cityLots = GG.cityLots || []).push([mx, mz, wx, wz]); { const c = new THREE.Color(g, g * (.98 + r[6] * .03), g * (.95 + r[7] * .06)), m4 = M4.clone(); S['lot' + v].add(m4, c, ''); det.add(v, m4, c); air(v, m4); } for (const t of TR[v]) { v3.set(t[0], 0, t[1]).applyMatrix4(M4); yt.push([v3.x, v3.z, t[2]]); } } }
  for (const [x, z, w, d, v] of [[-229.4, -709.5, 20, 66, 1], [-229.4, -777, 20, 66, 4], [-229.4, -844.5, 20, 66, 2], [-229.4, -901, 20, 44, 3], [-425.5, -1012.4, 26, 53, 2], [-399, -1014.6, 26, 57, 0], [-373.4, -1016.6, 24.4, 61, 4]]) { M4.compose(new THREE.Vector3(x, -.02, z), qt.identity(), new THREE.Vector3(w / 26, 1, d / 66)); (GG.cityLots = GG.cityLots || []).push([x, z, w, d]); S['lot' + v].add(M4.clone(), new THREE.Color(.98, .97, .96), ''); det.add(v, M4.clone(), new THREE.Color(.98, .97, .96)); air(v, M4); for (const t of TR[v]) { v3.set(t[0], 0, t[1]).applyMatrix4(M4); yt.push([v3.x, v3.z, t[2]]); } } // 景山西牆外與雪池一帶的民宅
  for (let i = 0; i < 2; i++) { HV = AV[6 + i] = []; const g0 = shops(i, 0); HV = null; const s = S['shop' + i] = new GG.Scatter('shop' + i, g0, shops(i, 1), GG.M.city, { dist, cell: 420, colored: true, castFar: false }); s.gate = p => p.y > 8.6 || Math.abs(p.x) > 236 && p.z < -630; }
  for (const [a, b] of [[-452, -334], [243, 478]]) { const n = Math.floor((b - a) / 26.4); for (let i = 0; i < n; i++) { const x = a + (i + .5) * (b - a) / n; if (a > 0 && i === 4) continue; M4.compose(new THREE.Vector3(x, -.02, -680.4), qt.identity(), new THREE.Vector3((b - a) / n / 26, 1, 1)); S['shop' + (i & 1)].add(M4.clone(), new THREE.Color(.97, .95, .92), ''); det.add(6 + (i & 1), M4.clone(), new THREE.Color(.97, .95, .92)); air(6 + (i & 1), M4); (GG.cityLots = GG.cityLots || []).push([x, -684, 26, 20]); } } // 景山前街北側的鋪面
  // 街樹
  for (let i = 0, G = 9500 * ext * ext; i < G; i++) { const x = (R() * 2 - 1) * X, z = lerp(zN, zS, R()); if (FREE.some((f, k) => k !== 6 && x > f[0] - 3 && x < f[2] + 3 && z > f[1] - 3 && z < f[3] + 3) || [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]].some(([a, c]) => GG.inLakeO(x + a, z + c)) || GG.inPark(x, z) && (R() < .35 || GG.shoreD(x, z) < 24)) continue; yt.push([x, z, (.62 + R() * .72) * 4.6, 1]); }
  landmarks(B);
};

function landmarks(B) {
  const H = s => GG.hall(B, s), big = { major: 1, d3: 0 };
  GG.build.sanhai(B);
  // 鼓樓、鐘樓
  const tower = (x, z, w, d, hb, stone) => { B.begin(x, z); B.push().move(x, 0, z); B.box(stone ? 'marble' : 'brick', -w / 2, 0, -d / 2, w / 2, hb, d / 2, C(stone ? 0xb9b6ae : 0xffffff), { f: 'nsewt' }); B.box('paint', -w / 2 + 1, hb, -d / 2 + 1, w / 2 - 1, hb + .5, d / 2 - 1, C(0xb8b4aa), { f: 'nsewt' }); for (const s of [1, -1]) for (const k of [-1, 0, 1]) { const X = k * w * .27; B.quad('paint', [X - s * 2.4, 0, s * (d / 2 + .06)], [X + s * 2.4, 0, s * (d / 2 + .06)], [X + s * 2.4, 6.2, s * (d / 2 + .06)], [X - s * 2.4, 6.2, s * (d / 2 + .06)], [0, 0, 1, 1], C(0x15110e), .4); } B.pop(); };
  tower(-100, -2750, 56, 34, 9, 0); H(Object.assign({}, big, { x: -100, z: -2750, y: 9, W: 46, D: 24, n: 7, m: 5, h: 7.6, base: .8, stairs: [], roof: 'xieshan', rise: 8.4, ov: 3, dg: .8, dbl: { d: 2, h: 13.4, dg: .8, sH: 2.6, win: 1 }, front: 'bwd', back: 'bwd', side: 'b', beasts: 7, sp: .4, chiS: 2.4, tile: 'K', trim: 'G' }));
  tower(-100, -2930, 31, 31, 15, 1); H(Object.assign({}, big, { x: -100, z: -2930, y: 15, W: 19, D: 19, n: 3, m: 3, h: 9, base: .8, stairs: [], roof: 'xieshan', rise: 7.4, ov: 2.8, dg: .7, dbl: { d: 1.4, h: 13, dg: .7, sH: 2.2 }, front: 'bdb', back: 'bdb', side: 'b', beasts: 5, sp: .4, chiS: 2.1, tile: 'K', trim: 'G' }));
  // 內城南牆、正陽門與箭樓
  const wall = (x0, x1, z) => { for (let a = x0; a < x1; a += 300) { const b = Math.min(x1, a + 300); B.begin((a + b) / 2, z); B.box('brick', a, 0, z - 9, b, 11.4, z + 9, C(0xffffff), { f: 'nst' }); for (const s of [-1, 1]) B.box('brick', a, 11.4, z + s * 8.6 - .4, b, 12.9, z + s * 8.6 + .4, C(0xf0f0f0), { f: 'nst' }); for (let c = a + 60; c < b; c += 120) B.box('brick', c - 9, 0, z + 9, c + 9, 11.6, z + 21, C(0xf4f4f4), { f: 'sewt' }); } }; wall(-2990, -46, 1920); wall(46, 2990, 1920);
  GG.gateBlock(B, { x: 0, z: 1920, w: 95, d: 32, h: 14, arches: [[0, 6, 4.6]] }); H(Object.assign({}, big, { x: 0, z: 1920, y: 14, W: 41, D: 21, n: 7, m: 3, h: 7.4, base: .8, around: 3, stairs: [], roof: 'xieshan', rise: 9, ov: 3, dg: .9, dbl: { d: 2.6, h: 14.5, dg: .95, sH: 2.8, win: 1 }, front: 'bwd', back: 'bwd', side: 'b', beasts: 7, sp: .42, chiS: 2.5, tile: 'K', trim: 'G' }));
  B.begin(0, 2030); B.push().move(0, 0, 2030); B.box('brick', -31, 0, -16, 31, 12, 16, C(0xffffff), { f: 'nsewt' }); B.box('brick', -27, 12, -11, 27, 27, 11, C(0xe8e6e2), { f: 'nsew' }); for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) { const X = -24 + i * 4; B.quad('paint', [X - .6, 14 + r * 3.2, 11.05], [X + .6, 14 + r * 3.2, 11.05], [X + .6, 15.6 + r * 3.2, 11.05], [X - .6, 15.6 + r * 3.2, 11.05], [0, 0, 1, 1], C(0x231512), .5); } GG.roof(B, { type: 'xieshan', ov: 3, A: 30, Z: 14, H: 8, y: 27, tile: 'K', trim: 'G', major: true, beasts: 7, sp: .42, chiS: 2.4, soffit: 2.6 }); B.pop();
  GG.build.south(B); // 午門以南：見 south.js
}
/* 壇廟柏林與湖岸垂柳 */
GG.temples = () => {};
GG.plantCity = function (put, R) {
  for (const [x, z, r, st] of GG.yardTrees || []) { const u = R(), k = u < .72 ? 'yard' : u < .80 ? 'ginkgo' : u < .92 && r < 4.6 ? 'bloom' : 'yard'; const sz = clamp(r / (k === 'yard' ? 5.6 : k === 'ginkgo' ? 4.4 : 3.2), .5, 1.25); if (st) put(k, x, z, 3.4, sz, 1.2); else GG.plantTree(k, x, 0, z, R, sz, 1); }
  GG.plantLakes(put, R, GG.Q);
};
})();
