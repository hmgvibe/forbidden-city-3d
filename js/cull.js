/* 遮擋剔除：以觀者為心的「天際線圖」
   城牆、宮牆、城臺、臺基與殿身都是落地的實體。從眼睛往外看，每個方位上它們把天際抬到某個仰角；
   躲在後面、又不及此角的院落與樹木整塊不畫。只關掉主鏡頭的圖層，影子與水中倒影另有圖層，不受影響。 */
(function () {
'use strict';
const GG = window.GG, NA = 1440, NR = 88, D0 = 2.2, D1 = 2600, TAU = Math.PI * 2, DA = TAU / NA, LK = NR / Math.log(D1 / D0), LOW = -1e9;
const CO = new Float64Array(NA), SI = new Float64Array(NA); for (let i = 0; i < NA; i++) { CO[i] = Math.cos((i + .5) * DA + 1e-5); SI[i] = Math.sin((i + .5) * DA + 1e-5); }
const ring = d => d <= D0 ? 0 : Math.log(d / D0) * LK;
GG.occl = []; // [x0, z0, x1, z1, y0, y1]
/* 直視看不到的，倒影裡必然也看不到（遮擋物落地，倒影的視線只會更低），所以圖層 3 跟著關 */
GG.l3 = o => { const u = o.userData; if (u.r3 && (!u.ce || u.ce.v)) o.layers.enable(3); else o.layers.disable(3); };
/* 多邊形切成方格，回傳各格的角點與外框 */
GG.gridPoly = function (P, S) {
  const out = [], xs = P.map(p => p[0]), zs = P.map(p => p[1]), cut = (Q, a, v, s) => { const r = []; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length], u = (p[a] - v) * s, w = (q[a] - v) * s; if (u >= 0) r.push(p); if (u >= 0 !== w >= 0) { const t = u / (u - w); r.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return r; };
  for (let x = Math.min(...xs); x < Math.max(...xs); x += S) for (let z = Math.min(...zs); z < Math.max(...zs); z += S) { let Q = P; for (const [a, v, s] of [[0, x, 1], [0, x + S, -1], [1, z, 1], [1, z + S, -1]]) if (Q.length) Q = cut(Q, a, v, s); if (Q.length > 2) { const a = Q.map(p => p[0]), b = Q.map(p => p[1]); out.push({ Q, r: [Math.min(...a), Math.min(...b), Math.max(...a), Math.max(...b)], v: true }); } }
  return out;
};

/* 全城頂高圖：12 m 一格，記住格內最高的東西。高飛時據此把近平面推遠，遠處的薄層才不會因深度不足而閃爍 */
const TS = 12, TX = 340, TZ = 440, TOP = new Float32Array(TX * TZ).fill(-20), TQ = (v, o, n) => { const i = Math.floor((v + o) / TS); return i < 0 ? 0 : i >= n ? n - 1 : i; };
GG.fillTop = function (x0, z0, x1, z1, y) { const i1 = TQ(x1, 2040, TX), j1 = TQ(z1, 3200, TZ); for (let j = TQ(z0, 3200, TZ); j <= j1; j++) for (let i = TQ(x0, 2040, TX); i <= i1; i++) if (y > TOP[j * TX + i]) TOP[j * TX + i] = y; };
GG.topNear = function (x, z) { let y = GG.hill(x, z); const i1 = TQ(x + 9, 2040, TX), j1 = TQ(z + 9, 3200, TZ); for (let j = TQ(z - 9, 3200, TZ); j <= j1; j++) for (let i = TQ(x - 9, 2040, TX); i <= i1; i++) if (TOP[j * TX + i] > y) y = TOP[j * TX + i]; return y; };
/* 把一個網格切成小格，各記最高點：[x0, z0, x1, z1, 頂高] × n */
GG.cellsOf = function (pos, idx, ni, S) {
  S = S || 20; const M = new Map(), hit = (i, j, x0, z0, x1, z1, y) => { const k = i * 65536 + j; let c = M.get(k); if (!c) M.set(k, c = [1e9, 1e9, -1e9, -1e9, -1e9]); if (x0 < c[0]) c[0] = x0; if (z0 < c[1]) c[1] = z0; if (x1 > c[2]) c[2] = x1; if (z1 > c[3]) c[3] = z1; if (y > c[4]) c[4] = y; };
  for (let t = 0; t < ni; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ax = pos[a], bx = pos[b], cx = pos[c], az = pos[a + 2], bz = pos[b + 2], cz = pos[c + 2];
    const x0 = ax < bx ? (ax < cx ? ax : cx) : bx < cx ? bx : cx, x1 = ax > bx ? (ax > cx ? ax : cx) : bx > cx ? bx : cx, z0 = az < bz ? (az < cz ? az : cz) : bz < cz ? bz : cz, z1 = az > bz ? (az > cz ? az : cz) : bz > cz ? bz : cz, y = Math.max(pos[a + 1], pos[b + 1], pos[c + 1]);
    const i0 = Math.floor(x0 / S) + 32768, i1 = Math.floor(x1 / S) + 32768, j0 = Math.floor(z0 / S) + 32768, j1 = Math.floor(z1 / S) + 32768;
    if (i0 === i1 && j0 === j1) { hit(i0, j0, x0, z0, x1, z1, y); continue; }
    if ((i1 - i0 + 1) * (j1 - j0 + 1) > 900) { // 太大的地面，永遠畫
      for (let u = 0; u < ni; u += 3) { const p = idx[u] * 3, q = idx[u + 1] * 3, r = idx[u + 2] * 3, lx = Math.min(pos[p], pos[q], pos[r]), hx = Math.max(pos[p], pos[q], pos[r]), lz = Math.min(pos[p + 2], pos[q + 2], pos[r + 2]), hz = Math.max(pos[p + 2], pos[q + 2], pos[r + 2]); if (hx - lx < 90 && hz - lz < 90) GG.fillTop(lx, lz, hx, hz, Math.max(pos[p + 1], pos[q + 1], pos[r + 1])); } return null; }
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) hit(i, j, Math.max(x0, (i - 32768) * S), Math.max(z0, (j - 32768) * S), Math.min(x1, (i - 32767) * S), Math.min(z1, (j - 32767) * S), y);
  }
  const o = new Float32Array(M.size * 5); let n = 0; for (const c of M.values()) { o.set(c, n); n += 5; GG.fillTop(...c); } return o;
};
/* 散佈物：逐個實例歸格 */
GG.cellsOfSet = function (m, n, geos, S) {
  S = S || 14; let r = 0, h = 0; for (const g of geos) if (g) { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; r = Math.max(r, Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.z, b.max.z))); h = Math.max(h, b.max.y, Math.max(-b.min.x, b.max.x) * .2); }
  const M = new Map(); for (let i = 0; i < n; i++) { const e = i * 16, s = Math.max(Math.hypot(m[e], m[e + 1], m[e + 2]), Math.hypot(m[e + 8], m[e + 9], m[e + 10])), sy = Math.hypot(m[e + 4], m[e + 5], m[e + 6]), up = m[e + 5] / (sy || 1), x = m[e + 12], y = m[e + 13], z = m[e + 14], tilt = up < .985, R = r * s + (tilt ? h * sy : 0), T = y + (tilt ? Math.max(h * sy, r * s) : h * sy); const k = Math.floor(x / S) + ',' + Math.floor(z / S); let c = M.get(k); if (!c) M.set(k, c = [1e9, 1e9, -1e9, -1e9, -1e9]); c[0] = Math.min(c[0], x - R); c[1] = Math.min(c[1], z - R); c[2] = Math.max(c[2], x + R); c[3] = Math.max(c[3], z + R); c[4] = Math.max(c[4], T); }
  const o = new Float32Array(M.size * 5); let j = 0; for (const c of M.values()) { o.set(c, j); j += 5; GG.fillTop(...c); } return o;
};

GG.Cull = class {
  constructor(scene) {
    this.on = true; this.T = new Float32Array(NA * NR); this.L = []; this.p = new THREE.Vector3(1e9, 0, 0); this.q = new THREE.Vector3(1e9, 0, 0); this.i = 0; this.left = 0; this.n = 0; this.all = true; this.m = .5; this.ex = false; this.fi = 0; this.sc = 0; this.F = Object.values(GG.SC).filter(s => s.cull && s.items.length);
    // 架空的盒子（臺上的殿）腳下必須全是實體才能算落地；城門洞上方的城樓不算
    const G = new Map(), S = 16, base = GG.occl.filter(b => b[4] <= .6), key = (i, j) => i * 4096 + j, file = b => { for (let i = Math.floor(b[0] / S); i <= Math.floor(b[2] / S); i++) for (let j = Math.floor(b[1] / S); j <= Math.floor(b[3] / S); j++) { const k = key(i, j); if (!G.has(k)) G.set(k, []); G.get(k).push(b); } }; base.forEach(file);
    const held = b => { const nx = Math.max(2, Math.ceil((b[2] - b[0]) / 1.6)), nz = Math.max(2, Math.ceil((b[3] - b[1]) / 1.6)); for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = b[0] + (b[2] - b[0]) * (i + .001) / (nx + .002), z = b[1] + (b[3] - b[1]) * (j + .001) / (nz + .002), L = G.get(key(Math.floor(x / S), Math.floor(z / S))); if (!L || !L.some(q => x >= q[0] - .05 && x <= q[2] + .05 && z >= q[1] - .05 && z <= q[3] + .05 && q[5] >= b[4] - .75)) return false; } return true; };
    const hi = GG.occl.filter(b => b[4] > .6).sort((a, b) => a[4] - b[4]).filter(b => { const h = held(b); if (h) file(b); return h; }); // 由下往上逐層認定
    this.O = base.concat(hi).filter(b => b[5] > 1.6 && Math.max(b[2] - b[0], b[3] - b[1]) > 1.2).map(b => [b[0] - .02, b[1] - .02, b[2] + .02, b[3] + .02, b[5], b[4] > 8.2 && b[0] > -34 && b[2] < 34 && b[1] > -20 && b[3] < 20]); this.hi = hi.length; // 末項：太和殿自身的牆，拆解時會升空
    scene.traverse(o => { const c = o.userData.oc; if (!c || !o.isMesh) return; const b = [1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < c.length; i += 5) { b[0] = Math.min(b[0], c[i]); b[1] = Math.min(b[1], c[i + 1]); b[2] = Math.max(b[2], c[i + 2]); b[3] = Math.max(b[3], c[i + 3]); b[4] = Math.max(b[4], c[i + 4]); } const e = { o, c, b, k: 0, v: true, x: /taihe:/.test(o.name) }; o.userData.ce = e; this.L.push(e); });
  }
  /* 天際線：每條視線、每個距離圈內，實體頂端的最大仰角 */
  scan(p) {
    const T = this.T, ex = p.x, ey = p.y, ez = p.z; T.fill(LOW);
    for (const b of this.O) {
      if (b[5] && this.ex) continue;
      const x0 = b[0] - ex, z0 = b[1] - ez, x1 = b[2] - ex, z1 = b[3] - ez, top = b[4] - .12 - ey, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, cd = Math.hypot(cx, cz), sz = Math.max(x1 - x0, z1 - z0);
      if (x0 < .24 && x1 > -.24 && z0 < .24 && z1 > -.24) { if (top > .4) { T.fill(LOW); return false; } continue; } if (cd > 900 || sz < cd * DA * .7) continue; // 人在實體裡（貼牆、穿模）就不剔除
      const ac = Math.atan2(cz, cx); let a0 = 9, a1 = -9; for (let k = 0; k < 4; k++) { let d = Math.atan2(k & 2 ? z1 : z0, k & 1 ? x1 : x0) - ac; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; if (d < a0) a0 = d; if (d > a1) a1 = d; }
      const i0 = Math.ceil((ac + a0) / DA - .5), i1 = Math.floor((ac + a1) / DA - .5);
      for (let i = i0; i <= i1; i++) {
        const j = ((i % NA) + NA) % NA, ic = 1 / CO[j], is = 1 / SI[j]; let u = x0 * ic, v = x1 * ic, s = z0 * is, t = z1 * is; if (u > v) { const w = u; u = v; v = w; } if (s > t) { const w = s; s = t; t = w; }
        const en = u > s ? u : s, ou = v < t ? v : t; if (en > ou || en <= .05) continue;
        let r = Math.ceil(ring(en)), g = top / en; if (r < NR && T[j * NR + r] < g) T[j * NR + r] = g;
        if (top < 0) { r = Math.ceil(ring(ou)); g = top / ou; if (r < NR && T[j * NR + r] < g) T[j * NR + r] = g; }
      }
    }
    for (let j = 0; j < NA; j++) { let m = LOW; for (let r = j * NR, e = r + NR; r < e; r++) if (T[r] > m) m = T[r]; else T[r] = m; }
    return true;
  }
  /* 這個方框（頂高 y）是否有任何一條視線看得見 */
  seen(x0, z0, x1, z1, y) {
    const p = this.q, M = this.m; x0 -= p.x + M; z0 -= p.z + M; x1 -= p.x - M; z1 -= p.z - M; y += .2 + M * .3 - p.y;
    const nx = x0 > 0 ? x0 : x1 < 0 ? -x1 : 0, nz = z0 > 0 ? z0 : z1 < 0 ? -z1 : 0, dn = Math.sqrt(nx * nx + nz * nz); if (dn < D0 + .3) return true;
    let r = Math.floor(ring(dn)); if (r >= NR) r = NR - 1; const fx = Math.max(-x0, x1), fz = Math.max(-z0, z1), g = y > 0 ? y / dn : y / Math.sqrt(fx * fx + fz * fz), T = this.T, ac = Math.atan2(z0 + z1, x0 + x1); let a0 = 9, a1 = -9;
    for (let k = 0; k < 4; k++) { let d = Math.atan2(k & 2 ? z1 : z0, k & 1 ? x1 : x0) - ac; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; if (d < a0) a0 = d; if (d > a1) a1 = d; }
    for (let i = Math.floor((ac + a0) / DA - .5), e = Math.ceil((ac + a1) / DA - .5); i <= e; i++) if (T[(((i % NA) + NA) % NA) * NR + r] < g) return true;
    return false;
  }
  test(e) {
    const b = e.b, c = e.c; let v = true; if (e.x && this.ex) v = true; else if (!this.seen(b[0], b[1], b[2], b[3], b[4])) v = false; else if (c.length > 5) { let k = e.k; v = this.seen(c[k], c[k + 1], c[k + 2], c[k + 3], c[k + 4]); if (!v) for (k = 0; k < c.length; k += 5) if (this.seen(c[k], c[k + 1], c[k + 2], c[k + 3], c[k + 4])) { v = true; e.k = k; break; } }
    if (v !== e.v) { e.v = v; if (v) { e.o.layers.enable(0); this.n--; } else { e.o.layers.disable(0); this.n++; } GG.l3(e.o); }
  }
  show() { if (this.all) return; for (const e of this.L) if (!e.v) { e.v = true; e.o.layers.enable(0); GG.l3(e.o); } this.n = 0; this.all = true; this.p.x = 1e9; this.left = 0; for (const g of this.F) g.cull(null); }
  /* 走動時分幀更新；瞬移則一次做完 */
  update(p, ex) {
    if (!this.on || p.y > 70) { this.show(); return; } if (ex !== this.ex) { this.ex = ex; this.p.x = 1e9; }
    const N = this.L.length, d = this.p.distanceTo(p), far = d > 6 || this.all; this.v = Math.max(d < 20 ? d : 0, (this.v || 0) * .9);
    if (this.left <= 0 && d > .12 || far) { this.p.copy(p); this.q.copy(p); this.m = Math.min(4, .35 + this.v * 7); this.scan(p); this.sc++; this.left = N; this.all = false; this.fi = 0; }
    let k = far ? N : Math.min(this.left, Math.ceil(N / 6)); this.left -= k; while (k-- > 0) { this.test(this.L[this.i]); this.i = (this.i + 1) % N; }
    for (let j = far ? 99 : 1; j-- > 0 && this.fi < this.F.length;) this.F[this.fi++].cull(this);
  }
};
})();
