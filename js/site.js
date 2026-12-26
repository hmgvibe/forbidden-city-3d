/* 紫禁城 · site：場地。宮牆、隨牆門、城牆、城門墩台、多層臺基、河渠、地面、景山、外城 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, lerp = GG.lerp, clamp = GG.clamp, PH = GG.PH, AT = GG.AT, W3 = [255, 255, 255];
const uvOf = n => AT[n].uv;
const RED = 0xa84535, PI2 = Math.PI / 2;
GG.occ = [];                       // 建物佔地 [x0,z0,x1,z1]，供植樹避讓
const occ = (x, z, w, d) => GG.occ.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
GG.occupy = occ;

/* ---------- 矩形聯集輪廓（外法線＝(dz,-dx)） ---------- */
GG.outline = function (R) {
  const uq = a => [...new Set(a.map(v => Math.round(v * 100) / 100))].sort((p, q) => p - q), X = uq(R.flatMap(r => [r[0], r[2]])), Z = uq(R.flatMap(r => [r[1], r[3]]));
  const inn = (i, j) => { if (i < 0 || j < 0 || i >= X.length - 1 || j >= Z.length - 1) return false; const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; return R.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3]); };
  const E = new Map(), add = (a, b) => { const k = a.join(); (E.get(k) || E.set(k, []).get(k)).push([a, b]); };
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) if (inn(i, j)) {
    const x0 = X[i], x1 = X[i + 1], z0 = Z[j], z1 = Z[j + 1];
    if (!inn(i, j + 1)) add([x1, z1], [x0, z1]); if (!inn(i - 1, j)) add([x0, z1], [x0, z0]); if (!inn(i, j - 1)) add([x0, z0], [x1, z0]); if (!inn(i + 1, j)) add([x1, z0], [x1, z1]);
  }
  const loops = [];
  for (const list of E.values()) while (list.length) {
    let [a, b] = list.pop(); const L = [a]; while (b.join() !== L[0].join()) { L.push(b); const n = E.get(b.join()); b = n.pop()[1]; }
    loops.push(L.filter((p, i) => { const q = L[(i + L.length - 1) % L.length], r = L[(i + 1) % L.length]; return Math.abs((p[0] - q[0]) * (r[1] - p[1]) - (p[1] - q[1]) * (r[0] - p[0])) > 1e-6; }));
  }
  return loops;
};

/* 矩形聯集 A 減去聯集 H，切成互不重疊的矩形 */
GG.rectsMinus = function (A, H) {
  const uq = a => [...new Set(a.map(v => Math.round(v * 1e3) / 1e3))].sort((p, q) => p - q), T = A.concat(H), X = uq(T.flatMap(r => [r[0], r[2]])), Z = uq(T.flatMap(r => [r[1], r[3]])), has = (L, x, z) => L.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3]), out = [];
  for (let j = 0; j < Z.length - 1; j++) { const z = (Z[j] + Z[j + 1]) / 2; let s = -1; for (let i = 0; i < X.length; i++) { const x = (X[i] + X[i + 1]) / 2, ok = i < X.length - 1 && has(A, x, z) && !has(H, x, z); if (ok && s < 0) s = i; if (!ok && s >= 0) { const l = out.find(r => r[0] === X[s] && r[2] === X[i] && r[3] === Z[j]); if (l) l[3] = Z[j + 1]; else out.push([X[s], Z[j], X[i], Z[j + 1]]); s = -1; } } }
  return out;
};
/* 多邊形須彌座臺基：rects 不重疊；gaps 為欄杆缺口 [x0,z0,x1,z1] */
GG.terrace = function (B, rects, y0, h, o) {
  o = o || {}; const ye = y0 + h + GG.lidStep(B, Math.min(...rects.map(r => r[0])), Math.min(...rects.map(r => r[1])), Math.max(...rects.map(r => r[2])), Math.max(...rects.map(r => r[3])), y0 + h), m = C(0xefece4), md = C(0xdcd7cb), loops = GG.outline(rects), XU = GG.XUMI, br = o.skin === 'brick', L = br ? [[0, .16 / h, .07, .07], [.16 / h, 1 - .2 / h, 0, 0, 'br'], [1 - .2 / h, 1, .09, .09]] : h > .9 ? XU.L : [[0, .8, 0, 0], [.8, 1, .06, .06]];
  for (const P of loops) {
    const n = P.length, nor = P.map((p, i) => { const q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
    const off = e => P.map((p, i) => { const a = nor[(i + n - 1) % n], b = nor[i]; return [p[0] + e * (a[0] + b[0]), p[1] + e * (a[1] + b[1])]; });
    L.forEach((l, k) => { const Q = off(l[2]), R = off(l[3]), ya = lerp(y0, ye, l[0]), yb = lerp(y0, ye, l[1]), N = k < L.length - 1 ? L[k + 1][2] : 0, T = N < l[3] - .001 ? off(N) : null, pe = k ? L[k - 1][3] : 0, Pv = k && pe < l[2] - .001 ? off(pe) : null, cv = l[4] && XU[l[4]];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, p = Q[i], q = Q[j], p2 = R[i], q2 = R[j], len = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]), U = cv && GG.carveU(l[4], len, yb - ya);
        for (let s = 0, c = Math.max(1, Math.ceil(len / 48)); s < c; s++) { const f = (A, C0, t) => [lerp(A[0], C0[0], t), lerp(A[1], C0[1], t)], a = f(p, q, s / c), b = f(p, q, (s + 1) / c), a2 = f(p2, q2, s / c), b2 = f(p2, q2, (s + 1) / c); B.begin((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
          B.quad(l[4] === 'br' ? 'brick' : cv ? 'carve' : 'marble', [b[0], ya, b[1]], [a[0], ya, a[1]], [a2[0], yb, a2[1]], [b2[0], yb, b2[1]], cv ? [lerp(U[0], U[1], s / c), cv[0], lerp(U[0], U[1], (s + 1) / c), cv[1]] : [len * s / c, ya, len * (s + 1) / c, yb], l[4] === 'br' ? C(0xdedad1) : l[2] < 0 && !cv ? md : m, l[4] === 'ws' ? .76 : l[4] === 'dn' ? .88 : l[2] < 0 && l[3] < 0 ? .8 : 1); }
        if (T) { const t0 = T[i], t1 = T[j]; B.quad('marble', [q2[0], yb, q2[1]], [p2[0], yb, p2[1]], [t0[0], yb, t0[1]], [t1[0], yb, t1[1]], [0, 0, len, .2], m, 1); }
        if (Pv) { const t0 = Pv[i], t1 = Pv[j]; B.quad('marble', [t1[0], ya, t1[1]], [t0[0], ya, t0[1]], [p[0], ya, p[1]], [q[0], ya, q[1]], [0, 0, len, .2], md, .55); } } });
    if (o.rail !== false) { const Q = off(-.12), gaps = o.gaps || [];
      for (let i = 0; i < n; i++) { const p = Q[i], q = Q[(i + 1) % n], ax = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) ? 0 : 1, a = p[ax], b = q[ax], dir = b > a ? 1 : -1, c = p[1 - ax]; let seg = [[Math.min(a, b), Math.max(a, b)]];
        for (const g of gaps) { const g0 = g[ax], g1 = g[ax + 2], c0 = g[1 - ax], c1 = g[3 - ax]; if (c < c0 || c > c1) continue; seg = seg.flatMap(s => g1 <= s[0] || g0 >= s[1] ? [s] : [[s[0], g0], [g1, s[1]]].filter(t => t[1] - t[0] > .5)); }
        for (const s of seg) { const s0 = dir > 0 ? s[0] : s[1], s1 = dir > 0 ? s[1] : s[0], mk = v => ax ? [c, v] : [v, c]; B.begin(ax ? c : (s0 + s1) / 2, ax ? (s0 + s1) / 2 : c); GG.rail(B, [mk(s0), mk(s1)], y0 + h, { chi: o.chi !== false, skip1: Math.abs(s1 - b) < .01 }); } } }
  }
  // 臺面：四周留石邊，中間海墁城磚；石與磚各鋪各的，不疊在一起
  const BR = [], y1 = y0 + h; if (o.brick) { const e = o.brick, q = (x0, z0, x1, z1) => { if (x1 - x0 >= .3 && z1 - z0 >= .3) BR.push([x0, z0, x1, z1]); };
    for (const r of rects) q(r[0] + e, r[1] + e, r[2] - e, r[3] - e); for (const r of rects) for (const t of rects) { if (Math.abs(r[3] - t[1]) < .01) q(Math.max(r[0], t[0]) + e, r[3] - e, Math.min(r[2], t[2]) - e, r[3] + e); if (Math.abs(r[2] - t[0]) < .01) q(r[2] - e, Math.max(r[1], t[1]) + e, r[2] + e, Math.min(r[3], t[3]) - e); } }
  const lay = (mat, r, col) => { const n = Math.max(1, Math.ceil((r[2] - r[0]) / 70)); for (let i = 0; i < n; i++) { const a = lerp(r[0], r[2], i / n), b = lerp(r[0], r[2], (i + 1) / n); B.begin((a + b) / 2, (r[1] + r[3]) / 2); B.quad(mat, [a, ye, r[3]], [b, ye, r[3]], [b, ye, r[1]], [a, ye, r[1]], [a, -r[3], b, -r[1]], col, 1); } };
  for (const r of GG.rectsMinus(BR, [])) lay('ground', r, W3);
  for (const r of rects) { if (BR.length) for (const c of GG.rectsMinus([r], BR)) lay(o.top || 'slab', c, C(o.topCol || 0xf2efe6)); else lay(o.top || 'slab', r, C(o.topCol || 0xf2efe6)); if (o.phys !== false) { GG.floor(B, r[0], r[1], r[2], r[3], y1); GG.solid(B, r[0], r[1], r[2], r[3], 0, y1 - .06, 1); } }
};

/* ---------- 宮牆：下肩城磚、紅牆、琉璃牆帽 ---------- */
const WALLS = [];
/* 先登記，全城蓋完由 settleWalls 接合端頭再砌：牆與牆、牆與門墩、牆與山牆之間不留縫 */
GG.wall = (B, x0, z0, x1, z1, h, t, o) => { if (Math.hypot(x1 - x0, z1 - z0) < .4) return; const p = B.world(x0, 0, z0), q = B.world(x1, 0, z1); WALLS.push({ e: [[p[0], p[2]], [q[0], q[2]]], y: p[1], h, t, o, layer: B.layer }); };
GG.settleWalls = function (B) {
  // 補縫的短牆併進同一直線上的長牆，後面收頭、接角才算得準
  for (let i = WALLS.length - 1; i >= 0; i--) { const v = WALLS[i], [a, b] = v.e, l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 1.7 || v.o && (v.o.fix || v.o.from)) continue; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    for (const w of WALLS) { if (w === v || Math.abs(w.y - v.y) > .1 || Math.abs(w.h - v.h) > 1.2 || w.o && w.o.from) continue; const [p, q] = w.e, L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1.7 || Math.abs((q[0] - p[0]) * u[0] + (q[1] - p[1]) * u[1]) < L * .999) continue; let k = -1, far = null; for (const [j, e, o] of [[0, p, q], [1, q, p]]) for (const [m, f] of [[a, b], [b, a]]) if (Math.hypot(m[0] - e[0], m[1] - e[1]) < .3 && (f[0] - e[0]) * (e[0] - o[0]) + (f[1] - e[1]) * (e[1] - o[1]) > 0) { k = j; far = f; }
      if (k < 0 || w.o && w.o.fix & (1 << k)) continue; const e = w.e[k], ax = Math.abs(u[0]) > .5; e[ax ? 0 : 1] = far[ax ? 0 : 1]; WALLS.splice(i, 1); break; } }
  const n = WALLS.length, ends = [], solid = GG.PH.boxes.filter(b => b[4] < 1.6 && b[5] - b[4] > 2.4); let joined = 0;
  WALLS.forEach((w, i) => { const [a, b] = w.e, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; ends.push({ w, i, k: 0, p: a.slice(), u: [-u[0], -u[1]], ext: 0 }, { w, i, k: 1, p: b.slice(), u, ext: 0 }); });
  for (const e of ends) { const { p, u, w } = e; let ext = 0; if (w.o && w.o.fix & (1 << e.k)) continue; // 門洞兩側的牆端不外伸
    // 與別的牆端相會：轉角補到對方外皮，同向則對接
    for (const f of ends) { if (f.i === e.i || Math.abs(f.p[0] - p[0]) > 1.6 || Math.abs(f.p[1] - p[1]) > 1.6 || Math.abs(f.w.y - w.y) > .5) continue; const c = u[0] * f.u[0] + u[1] * f.u[1], dx = f.p[0] - p[0], dz = f.p[1] - p[1], al = dx * u[0] + dz * u[1], la = Math.abs(dx * u[1] - dz * u[0]);
      if (Math.abs(c) < .3 && la < f.w.t + 1) { const k = al + f.w.t / 2 - .015; if (k > ext && k < 1.5) ext = k; } else if (c < -.95 && la < Math.max(w.t, f.w.t) * .6 && al > 0 && al < 1.5) ext = Math.max(ext, al / 2 + .03); }
    // 端頭正對的牆身、門墩、山牆
    let hit = 1.05; for (const lat of [-.3, 0, .3]) { const x = p[0] - u[1] * lat * w.t, z = p[1] + u[0] * lat * w.t, test = (x0, z0, x1, z1) => { if (x > x0 && x < x1 && z > z0 && z < z1) { hit = 0; return; } const d = Math.abs(u[0]) > .7 ? (u[0] > 0 ? x0 - x : x - x1) : (u[1] > 0 ? z0 - z : z - z1), X = x + u[0] * d, Z = z + u[1] * d; if (d > 0 && d < hit && X > x0 - .02 && X < x1 + .02 && Z > z0 - .02 && Z < z1 + .02) hit = d; };
      for (const b of solid) if (Math.abs(b[0] + b[2] - 2 * x) < b[2] - b[0] + 2.4 && Math.abs(b[1] + b[3] - 2 * z) < b[3] - b[1] + 2.4) test(b[0], b[1], b[2], b[3]);
      for (const v of WALLS) { if (v === w) continue; const [a, b] = v.e, h = v.t / 2, X0 = Math.min(a[0], b[0]), X1 = Math.max(a[0], b[0]), Z0 = Math.min(a[1], b[1]), Z1 = Math.max(a[1], b[1]); if (X1 - X0 > .1 && Z1 - Z0 > .1) continue; test(X0 - (X1 - X0 > .1 ? 0 : h), Z0 - (Z1 - Z0 > .1 ? 0 : h), X1 + (X1 - X0 > .1 ? 0 : h), Z1 + (Z1 - Z0 > .1 ? 0 : h)); } }
    if (hit > 0 && hit < 1.05) ext = Math.max(ext, hit + .12);
    // 離城牆內皮只差幾步的院牆，直接砌到城牆根
    { const c = GG.WALL, f = 4.31, g = u[0] < -.95 ? p[0] - c.W - f : u[0] > .95 ? c.E - f - p[0] : u[1] < -.95 ? p[1] - GG.wallZ('N', p[0]) - f : u[1] > .95 ? GG.wallZ('S', p[0]) - f - p[1] : 0; if (g > 0 && g < 4.5 && p[0] > c.W && p[0] < c.E && p[1] > c.N - 4 && p[1] < c.S + 4) { const q = [p[0] + u[0] * (g - .2), p[1] + u[1] * (g - .2)], X0 = Math.min(p[0] + u[0] * .3, q[0]) - .3, X1 = Math.max(p[0] + u[0] * .3, q[0]) + .3, Z0 = Math.min(p[1] + u[1] * .3, q[1]) - .3, Z1 = Math.max(p[1] + u[1] * .3, q[1]) + .3; if (!solid.some(b => b[0] < X1 && b[2] > X0 && b[1] < Z1 && b[3] > Z0)) ext = Math.max(ext, g + .5); } }
    e.ext = ext; if (ext > .02) joined++; }
  for (const e of ends) if (e.ext > .02) { const q = e.w.e[e.k]; q[0] += e.u[0] * e.ext; q[1] += e.u[1] * e.ext; }
  // 垂直相接的牆若穿過對方、從另一面冒出頭來，收回到對方牆身裡
  const over = []; for (const w of WALLS) for (const k of [0, 1]) { const q = w.e[k], p = w.e[1 - k], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1 || w.o && w.o.fix & (1 << k)) continue; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    for (const v of WALLS) { if (v === w || Math.abs(v.y - w.y) > .5 || v.o && v.o.from) continue; const [a, b] = v.e, L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2) continue; const m = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; if (Math.abs(m[0] * u[0] + m[1] * u[1]) > .1) continue; const s = (q[0] - a[0]) * u[0] + (q[1] - a[1]) * u[1], t = (q[0] - a[0]) * m[0] + (q[1] - a[1]) * m[1]; if (s < v.t / 2 - .16 || s > Math.min(6.5, l - .8) || t < w.t * .5 || t > L - w.t * .5) continue;
      if (ends.some(f => f.w !== w && f.w !== v && Math.hypot(f.w.e[f.k][0] - q[0], f.w.e[f.k][1] - q[1]) < 1.4) || WALLS.some(g => { if (g === w || g === v) return false; const [c, d] = g.e, G = Math.hypot(d[0] - c[0], d[1] - c[1]); if (G < .4) return false; const n = [(d[0] - c[0]) / G, (d[1] - c[1]) / G], r = clamp((q[0] - c[0]) * n[0] + (q[1] - c[1]) * n[1], 0, G); return Math.hypot(c[0] + n[0] * r - q[0], c[1] + n[1] * r - q[1]) < g.t / 2 + .5; }) || solid.some(g => q[0] > g[0] - .5 && q[0] < g[2] + .5 && q[1] > g[1] - .5 && q[1] < g[3] + .5)) continue;
      const c = w.h > v.h + .3 ? s - v.t / 2 + .02 : s; over.push([q[0], q[1], c, w.h, v.h]); q[0] -= u[0] * c; q[1] -= u[1] * c; break; } }
  // 院牆高過鄰屋檐口時，牆帽到檐邊就收頭，檐下改砌一段矮牆接到屋身，不讓牆頭從瓦面冒出來
  let low = 0; if (GG.EAVES) for (const w of WALLS) for (const k of [0, 1]) { const q = w.e[k], p = w.e[1 - k], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .4) continue; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; if (Math.min(Math.abs(u[0]), Math.abs(u[1])) > .05) continue;
    for (const e of GG.EAVES) { const m = e.m || 0, E = m ? { x0: e.x0 - m, z0: e.z0 - m, x1: e.x1 + m, z1: e.z1 + m, bx0: e.bx0, bz0: e.bz0, bx1: e.bx1, bz1: e.bz1, hb: e.hb, ye: e.ye } : e; /* 廡殿、歇山的瓦當滴水比簷口線再外伸 m */ if (q[0] <= E.x0 || q[0] >= E.x1 || q[1] <= E.z0 || q[1] >= E.z1 || w.y + w.h < E.ye + .1 || w.y + 1 > E.ye) continue; const ax = Math.abs(u[0]) > .5, d = ax ? (u[0] > 0 ? q[0] - E.x0 : E.x1 - q[0]) : u[1] > 0 ? q[1] - E.z0 : E.z1 - q[1], lat = ax ? Math.min(q[1] - E.z0, E.z1 - q[1]) : Math.min(q[0] - E.x0, E.x1 - q[0]); const thru = ax ? q[1] > E.bz0 + .5 && q[1] < E.bz1 - .5 : q[0] > E.bx0 + .5 && q[0] < E.bx1 - .5; if (d < .12 || lat < .3 || d > 3.4 && !thru) continue; /* 牆線正對屋身：不論伸進多深都收在檐邊 */
      const inB = (x, z) => x > E.bx0 && x < E.bx1 && z > E.bz0 && z < E.bz1; // 牆頭另接一道外露的牆（轉角）就不動
      if (WALLS.some(v => { if (v === w || Math.abs(v.y - w.y) > .5) return false; const [a, b] = v.e, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < .4) return false; const s = clamp(((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / L, 0, L), g = t => [a[0] + dx / L * t, a[1] + dz / L * t], n = g(s); if (Math.hypot(n[0] - q[0], n[1] - q[1]) > v.t / 2 + .6) return false; return [Math.max(0, s - .9), Math.min(L, s + .9)].some(t => !inB(...g(t))); })) continue;
      const c = [q[0] - u[0] * d, q[1] - u[1] * d]; w.e[k] = c; low++; if (d > 3.4) { q[0] = c[0] + u[0] * 3.4; q[1] = c[1] + u[1] * 3.4; } const H = Math.min(w.h, E.hb - .42 - w.y), o = w.o || {}, lo = Math.min(H - .3, (o.lo === undefined ? clamp(w.h * .16, .5, 1.3) : o.lo) + .007), T = w.t / 2, x0 = Math.min(c[0], q[0]) - (ax ? .1 : T), x1 = Math.max(c[0], q[0]) + (ax ? .1 : T), z0 = Math.min(c[1], q[1]) - (ax ? T : .1), z1 = Math.max(c[1], q[1]) + (ax ? T : .1), f = 'nsewt', g = ax ? [0, .06] : [.06, 0];
      const Ly = B.layer; B.layer = w.layer; B.push(); B.M = [1, 0, 0, 0, 0, 1, 0, w.y, 0, 0, 1, 0]; B.begin((x0 + x1) / 2, (z0 + z1) / 2); B.box('brick', x0 - g[0], 0, z0 - g[1], x1 + g[0], lo, z1 + g[1], W3, { f, sky: .8 }); B.box('plaster', x0, lo, z0, x1, H, z1, C(o.col || RED), { f, sky: .8 }); if (o.phys !== false) GG.solid(B, x0, z0, x1, z1, 0, H); B.pop(); B.layer = Ly; break; } }
  for (const w of WALLS) { const L = B.layer; B.layer = w.layer; B.push(); B.M = [1, 0, 0, 0, 0, 1, 0, w.y, 0, 0, 1, 0]; build(B, w.e[0][0], w.e[0][1], w.e[1][0], w.e[1][1], w.h, w.t, w.o); B.pop(); B.layer = L; }
  GG.wallStat = { walls: n, joined, low, over, list: WALLS.slice() }; WALLS.length = 0;
};
/* 牆帽檐口：遠看一條瓦當滴水帶，近看逐個塑 */
function capEave(B, l, y, w, pitch, tc) {
  const a = AT.TILEEND.uv, S = GG.SC, near = !!S.eaveT, h1 = Math.min(.24, pitch * .62), n = Math.max(1, Math.round(l / pitch / 4)), d = l / n, ld = B.lod, col = near ? new THREE.Color(tc[0] / 255, tc[1] / 255, tc[2] / 255) : null;
  for (const s of [1, -1]) {
    B.lod = 1; B.lastKey = ''; for (let i = 0; i < n; i++) { const p = (-l / 2 + i * d) * s, q = (-l / 2 + (i + 1) * d) * s, z = (w + (near ? 0 : .02)) * s; B.quad('atlas', [p, y - h1 * .8, z], [q, y - h1 * .8, z], [q, y + (near ? .03 : h1 * .28), z], [p, y + (near ? .03 : h1 * .28), z], a, tc, .95); }
    B.lod = ld; B.lastKey = '';
    if (near) for (let i = 0, m = Math.round(l / pitch / 2); i < m; i++) GG.inst(B, 'eaveT', (-l / 2 + (2 * i + 1) * pitch) * s, y, w * s, [pitch * s, 0, 0], [0, pitch, 0], [0, 0, pitch * s], col);
  }
}
const build = function (B, x0, z0, x1, z1, h, t, o) {
  o = o || {}; const L = Math.hypot(x1 - x0, z1 - z0); if (L < .4) return; const a = Math.atan2(-(z1 - z0), x1 - x0), tile = GG.TILE[o.tile || 'Y'], gray = o.tile === 'X', ch = clamp(h * .11, .34, .8), wh = h - ch, fy = o.from || 0, lo = fy ? fy : (o.lo === undefined ? clamp(h * .16, .5, 1.3) : o.lo) + .007, k = Math.max(1, Math.ceil(L / 64));
  for (let i = 0; i < k; i++) {
    const l = L / k, cx = lerp(x0, x1, (i + .5) / k), cz = lerp(z0, z1, (i + .5) / k), u0 = i * l; B.begin(cx, cz); B.push().move(cx, 0, cz).rotY(a); const X = l / 2 + (fy ? 0 : .02), T = t / 2, e = T + .06;
    const ff = 'ns' + (i === 0 ? 'w' : '') + (i === k - 1 ? 'e' : '');
    if (lo && !fy) B.box('brick', -X, 0, -e, X, lo, e, W3, { f: ff + 't', ox: u0, sky: .95 });
    B.box('plaster', -X, lo, -T, X, wh, T, C(o.col || RED), { f: ff + (fy ? 'b' : ''), ox: u0 });
    /* 牆帽：黃線、綠琉璃磚檐、黃線，逐層外挑，上覆筒瓦、勾頭滴水，頂上扣脊 */
    const w = T + (gray ? .28 : .36), y = wh, tc = C(GG.tileAge(tile, 7 * Math.round((Math.abs(x1 - x0) > Math.abs(z1 - z0) ? z0 : x0) / 9), 900, .6)), gc = C(gray ? 0x6f7276 : 0x2b6550), band = (ya, yb, d, c, sk) => B.box('glaze', -X - (i ? 0 : .015), ya, -T - d, X + (i === k - 1 ? .015 : 0), yb, T + d, c, { f: ff + 'b', ox: u0, sky: sk }); /* 牆頭端面略出，免得與牆身同面閃爍 */
    if (gray) band(y - .2, y, .1, gc, .8); else { const b = clamp(h * .058, .17, .42), q = clamp(h * .010, .035, .065), y1 = y - .04; band(y1 - b - q, y1 - b, .055, tc, .92); band(y1 - b, y1 - b * .48, .08, gc, .86); band(y1 - b * .48, y1 - q, .135, gc, .76); band(y1 - q, y1 + .03, .20, tc, .68); }
    const sl = Math.hypot(w, ch), p = l / (2 * Math.max(1, Math.round(l / .68))); for (const s of [1, -1]) { const A = [-X * s, y - .02, w * s], D = [X * s, y - .02, w * s], E = [X * s, y + ch * .86, .09 * s], F = [-X * s, y + ch * .86, .09 * s]; B.quad('tile', A, D, E, F, [(l / 2 - X) / p, 0, (l / 2 + X) / p, sl / (p * .8)], tc); B.quad('glaze', [A[0], y - .1, A[2]], [D[0], y - .1, D[2]], D, A, [0, 0, 1, 1], GG.mul(tc, .85), .9); B.quad('glaze', [A[0], y - .1, (T + .08) * s], [D[0], y - .1, (T + .08) * s], [D[0], y - .1, D[2]], [A[0], y - .1, A[2]], [0, 0, 1, 1], GG.mul(tc, .7), .5); }
    capEave(B, l, y - .01, w + .015, p, tc);
    { const r = clamp(ch * .24, .1, .17), yr = y + ch * .80, R = [[r, -r * 1.4], [r * .98, r * .25], [r * .62, r * .42], [r * .60, r * .82], [r * .42, r * 1.18], [0, r * 1.34], [-r * .42, r * 1.18], [-r * .60, r * .82], [-r * .62, r * .42], [-r * .98, r * .25], [-r, -r * 1.4]]; B.sweep('glaze', [[-X, yr, 0], [X, yr, 0]], R, tc, { vk: 100 }); }
    if (i === 0) B.quad('glaze', [-X - .02, y - .05, -w], [-X - .02, y - .05, w], [-X - .02, y + ch * .86, .09], [-X - .02, y + ch * .86, -.09], [0, 0, 1, 1], tc); if (i === k - 1) B.quad('glaze', [X + .02, y - .05, w], [X + .02, y - .05, -w], [X + .02, y + ch * .86, -.09], [X + .02, y + ch * .86, .09], [0, 0, 1, 1], tc);
    if (o.phys !== false) { if (Math.abs(Math.sin(2 * a)) < .02) GG.solid(B, -l / 2, -T, l / 2, T, fy, h, wh); else { const p = B.world(-l / 2, 0, 0), q = B.world(l / 2, 0, 0); PH.segs.push([p[0], p[2], q[0], q[2], T, fy, h]); } }
    B.pop();
  }
};

/* ---------- 隨牆門／琉璃門：沿局部 x 橫跨，門洞開敞 ---------- */
GG.gate = function (B, o) {
  const ow = o.ow || clamp(o.w * .46, 1.8, 4.2), L = Math.max(o.w, ow + .9), T = Math.max(1.5, o.d), h = o.h || 6, big = o.big === undefined ? T >= 2.6 && L > 4.6 : o.big, ph = big ? h * .60 : h * .66, oh = Math.min(ph - .25, ow * 1.18 + .4), tile = o.tile || 'Y', X = L / 2 - (big ? .35 : .1), Z = big ? Math.min(T / 2 - .3, 1.5) : Math.min(T / 2, .9);
  B.begin(o.x, o.z); B.push().move(o.x, o.y || 0, o.z).rotY(o.rot || 0);
  for (const s of [-1, 1]) { const a = s < 0 ? -X : ow / 2, b = s < 0 ? -ow / 2 : X; B.box('marble', a - .05, 0, -Z - .08, b + .05, .8, Z + .08, C(0xefece4), { f: 'nsewt' }); B.box('plaster', a, .8, -Z, b, ph, Z, C(RED), { f: 'nsew' }); GG.solid(B, a, -Z, b, Z, 0, h, ph);
    if (big) for (const q of [1, -1]) { const m = (a + b) / 2, r = Math.min((b - a) * .33, .7), y = ph * .55; GG.inst(B, 'boss', m, y, q * Z, [r * q * .69, r * .9, 0], [-r * q * .69, r * .9, 0], [0, 0, q * r]); } }
  B.box('plaster', -ow / 2, oh, -Z, ow / 2, ph, Z, C(RED), { f: 'nsb', sky: .6 });
  // 門扇內開
  if (o.leaf !== false) for (const s of [-1, 1]) { const x = s * (ow / 2 - .08), lw = Math.min(ow / 2, 1.9), z1 = -Z * .4, z2 = z1 - lw; GG.gateLeaf(B, [x - s * .05, .10, s < 0 ? z1 : z2], 0, s, lw, oh - .12, -s); GG.solid(B, x - .08, z2, x + .08, z1, 0, oh); }
  B.box('marble', -ow / 2, 0, -.14, ow / 2, .09, .14, C(0xcfc8b8), { f: 'nst' });
  const dg = big ? .42 : .0, U = uvOf('XUAN_A'), bh = big ? .5 : .34;
  for (const s of [1, -1]) { const z = Z + .05, q = (x0, x1, y0, y1, uv, zz) => s > 0 ? B.quad('atlas', [x0, y0, z], [x1, y0, z], [x1, y1, z + zz], [x0, y1, z + zz], uv, W3, .7) : B.quad('atlas', [x1, y0, -z], [x0, y0, -z], [x0, y1, -z - zz], [x1, y1, -z - zz], uv, W3, .7); q(-X - .04, X + .04, ph, ph + bh, U, 0); if (dg) q(-X - .04, X + .04, ph + bh, ph + bh + dg, uvOf('DOUGONG'), .25); }
  { const x = X + .04, z = Z + .05, g = uvOf('SW_G'); for (const s of [1, -1]) { B.quad('atlas', [s * x, ph, s * z], [s * x, ph, -s * z], [s * x, ph + bh, -s * z], [s * x, ph + bh, s * z], g, W3, .6); if (dg) B.quad('atlas', [s * x, ph + bh, s * z], [s * x, ph + bh, -s * z], [s * x, ph + bh + dg, -s * (z + .25)], [s * x, ph + bh + dg, s * (z + .25)], g, W3, .5); }
    B.quad('atlas', [-x, ph, -z], [x, ph, -z], [x, ph, z], [-x, ph, z], g, W3, .4); }
  const y = ph + bh + dg, rz = Z + (big ? .75 : .45), rh = Math.max(.6, h - y); 
  GG.roof(B, big ? { type: 'xieshan', ov: .7, A: X + .7, Z: rz, H: rh * .82, y: y - .08, tile, trim: o.trim, chi: .62, lift: .22, nu: 6, nv: 4, hw: .2, hh: .24, rh: .3, rw: .22, th: .2, soffit: .6 } : { type: 'gable', A: X + .18, Z: rz, H: rh * .8, y: y - .05, tile, chi: .42, hw: .18, hh: .2, rh: .24, rw: .2, th: .16, nv: 3, headB: false, soffit: .4 });
  if (o.plaque) for (const s of [1, -1]) { B.push(); if (s < 0) B.rotY(Math.PI); if (s > 0) GG.plaqueOn(B, o.plaque, .82, ph - .1, { yb: ph, yt: ph + bh, zf: Z + .05, zw: Z, dg }); B.pop(); }
  { const A = big ? X + .98 : X + .3, R = big ? rz + .28 : rz, r = Math.abs(Math.sin(o.rot || 0)) > .7, [a, b, c, d] = r ? [R, A, Z, X] : [A, R, X, Z], y0 = o.y || 0; (GG.EAVES || (GG.EAVES = [])).push({ x0: o.x - a, x1: o.x + a, z0: o.z - b, z1: o.z + b, bx0: o.x - c, bx1: o.x + c, bz0: o.z - d, bz1: o.z + d, hb: y0 + ph + .42, ye: y0 + y - .12, gate: 1 }); } // 牆帽到門樓簷邊收頭
  B.pop(); occ(o.x, o.z, o.rot ? T + 2 : L, o.rot ? L : T + 2);
};

/* ---------- 帶券洞的牆面：局部面向 +z ---------- */
const archPts = (cx, w, hs, sq, m) => sq ? [[cx - w / 2, 0], [cx - w / 2, hs], [cx + w / 2, hs], [cx + w / 2, 0]] : [[cx - w / 2, 0]].concat(Array.from({ length: (m || (w > 4 ? 18 : w > 2.6 ? 14 : 10)) + 1 }, (_, i, n = m || (w > 4 ? 18 : w > 2.6 ? 14 : 10)) => { const a = Math.PI - Math.PI * i / n; return [cx + w / 2 * Math.cos(a), hs + w / 2 * Math.sin(a)]; }), [[cx + w / 2, 0]]);
function faceN(B, mat, x0, x1, y1, holes, z, col, o) {
  o = o || {}; const P = [[x0, 0]]; holes.slice().sort((a, b) => a[0] - b[0]).forEach(h => P.push(...archPts(h[0], h[1], h[2], h[3]))); P.push([x1, 0], [o.top ? o.top[1] : x1, y1], [o.top ? o.top[0] : x0, y1]);
  const V = P.map(p => new THREE.Vector2(p[0], p[1])), f = THREE.ShapeUtils.triangulateShape(V, []), b = B.bucket(mat); b.need(P.length, f.length * 3); const i0 = b.n; for (const p of P) B.vert(b, p[0], p[1], z, 0, 0, 1, p[0] * (o.k || 1), p[1] * (o.k || 1), col, o.sky || 1); for (const t of f) { const A = P[t[0]], q = P[t[1]], r = P[t[2]]; ((q[0] - A[0]) * (r[1] - A[1]) - (q[1] - A[1]) * (r[0] - A[0])) > 0 ? B.tri(b, i0 + t[0], i0 + t[1], i0 + t[2]) : B.tri(b, i0 + t[0], i0 + t[2], i0 + t[1]); }
}
function vault(B, cx, w, hs, z0, z1, sq, col) { const P = archPts(cx, w, hs, sq); let L = 0; for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let k = 0; k < 4; k++) { const a = lerp(z1, z0, k / 4), b = lerp(z1, z0, (k + 1) / 4), s = t => .34 + .5 * Math.pow(Math.abs(t - .5) * 2, 2); B.quad('brick', [p[0], p[1], a], [p[0], p[1], b], [q[0], q[1], b], [q[0], q[1], a], [-a, L, -b, L + l], C(col || 0xd8d4cc), [s(k / 4), s((k + 1) / 4), s((k + 1) / 4), s(k / 4)]); } L += l; } }
/* 城門：兩扇內開貼壁，門釘朝門洞；扇高依券腳弧線收住，不戳進券頂 */
function leaves(B, cx, w, h, z, o) { const lw = w / 2 - .02, T = GG.GATE.T * lw, f = .07 + T; h = Math.min(h, h - w * .22 + Math.sqrt(f * (w - f)) - .05); for (const s of [-1, 1]) GG.gateLeaf(B, [cx + s * (w / 2 - f), .05, s < 0 ? z : z - lw], 0, s, lw, h - .05, -s, o); }
GG.faceN = faceN; GG.vault = vault; GG.archPts = archPts; GG.gateLeaves = leaves;

/* 城台女牆：沿局部 (x0,z0)-(x1,z1)，merlon 為垛口 */
GG.parapet = function (B, x0, z0, x1, z1, y, o) {
  o = o || {}; const L = Math.hypot(x1 - x0, z1 - z0); if (L < .2) return; const a = Math.atan2(-(z1 - z0), x1 - x0), k = Math.max(1, Math.ceil(L / 60));
  for (let i = 0; i < k; i++) { const l = L / k, cx = lerp(x0, x1, (i + .5) / k), cz = lerp(z0, z1, (i + .5) / k), W = B.world(cx, 0, cz); B.begin(W[0], W[2]); B.push().move(cx, y, cz).rotY(a); const c = C(o.red ? RED : 0xe6e2da), h = o.h || .8;
    B.box(o.red ? 'plaster' : 'brick', -l / 2, 0, -.22, l / 2, h, .22, c, { f: 'nst' + (i ? '' : 'w') + (i === k - 1 ? 'e' : '') });
    if (o.merlon) { const n = Math.max(1, Math.round(l / 2.15)), s = l / n; for (let j = 0; j < n; j++) { const x = -l / 2 + (j + .5) * s; B.box('brick', x - s * .36, h, -.2, x + s * .36, h + .78, .2, c, { f: 'nsewt' }); if (B.lod !== 1) { const t = h + .78, w = s * .36 + .03, m = C(0xd2cdc3); B.quad('brick', [x - w, t, .25], [x + w, t, .25], [x + w, t + .13, 0], [x - w, t + .13, 0], [0, 0, 2 * w, .3], m); B.quad('brick', [x + w, t, -.25], [x - w, t, -.25], [x - w, t + .13, 0], [x + w, t + .13, 0], [0, 0, 2 * w, .3], m); } } }
    else if (o.red) { const m = C(GG.TILE.Y), e = (i ? '' : 'w') + (i === k - 1 ? 'e' : ''); B.box('glaze', -l / 2, h, -.28, l / 2, h + .07, .28, m, { f: 'nsb' + e }); for (const s of [1, -1]) B.quad('glaze', [-s * l / 2, h + .07, s * .28], [s * l / 2, h + .07, s * .28], [s * l / 2, h + .24, 0], [-s * l / 2, h + .24, 0], [0, 0, l, .3], m); }
    else { const m = C(0xd2cdc3); B.quad('brick', [-l / 2, h, .27], [l / 2, h, .27], [l / 2, h + .14, 0], [-l / 2, h + .14, 0], [0, 0, l, .3], m); B.quad('brick', [l / 2, h, -.27], [-l / 2, h, -.27], [-l / 2, h + .14, 0], [l / 2, h + .14, 0], [0, 0, l, .3], m); }
    B.pop(); }
  const p = B.world(x0, y, z0), q = B.world(x1, y, z1); PH.segs.push([p[0], p[2], q[0], q[2], .24, p[1] - .5, p[1] + 1.6]);
};
/* 收分墩臺：rects 為底面（世界座標）；牆面向內傾 bt；holes 門洞 {f:'n|s|e|w', at:面的座標, c:中心, w, hs, rec:方框深}；par(面,起,迄) 給出女牆做法 */
GG.fort = function (B, rects, H, o) {
  o = o || {}; const bt = o.bt === undefined ? .95 : o.bt, k = bt / H, col = C(o.col || RED), mat = o.mat || 'plaster', holes = o.holes || [];
  for (const P of GG.outline(rects)) { const n = P.length, nor = P.map((p, i) => { const q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; }), off = e => P.map((p, i) => { const a = nor[(i + n - 1) % n], b = nor[i]; return [p[0] + e * (a[0] + b[0]), p[1] + e * (a[1] + b[1])]; }), top = off(-bt), pl = off(-bt - (o.pin || .24));
    { let cx = 0, cz = 0; for (const p of P) { cx += p[0] / n; cz += p[1] / n; } B.begin(cx, cz); B.poly('slab', top, (o.wells || []).map(w => [[w[0], w[1]], [w[2], w[1]], [w[2], w[3]], [w[0], w[3]]]), H + .003, C(0xb9b5ab), 1); }
    for (let i = 0; i < n; i++) { const A = P[(i + 1) % n], E = P[i], L = Math.hypot(E[0] - A[0], E[1] - A[1]), u = [(E[0] - A[0]) / L, (E[1] - A[1]) / L], N = nor[i], a = nor[(i + 1) % n], b = nor[(i + n - 1) % n], t0 = -bt * (a[0] * u[0] + a[1] * u[1]), t1 = -bt * (b[0] * u[0] + b[1] * u[1]), f = Math.abs(N[0]) > .5 ? (N[0] > 0 ? 'e' : 'w') : N[1] > 0 ? 's' : 'n', at = Math.abs(N[0]) > .5 ? A[0] : A[1];
      if (!(o.skip && o.skip(f, at))) {
        const hs = holes.filter(h => h.f === f && Math.abs(h.at - at) < .05).map(h => Object.assign({ s: Math.abs(N[0]) > .5 ? (h.c - A[1]) * u[1] : (h.c - A[0]) * u[0] }, h)).sort((p, q) => p.s - q.s);
        B.begin((A[0] + E[0]) / 2, (A[1] + E[1]) / 2); B.push().move(A[0], 0, A[1]).rotY(Math.atan2(-u[1], u[0])); B.push().mulR([1, 0, 0, 0, 1, 0, 0, -k, 1]);
        const open = hs.map(h => h.rec ? [h.s, h.w + .5, h.hs + h.w / 2 + .35, 1] : [h.s, h.w, h.hs]);
        faceN(B, mat, 0, L, H, open, 0, col, { top: [t0, L + t1] });
        for (const h of hs) if (h.rec) { const w = h.w + .5, y = h.hs + h.w / 2 + .35; vault(B, h.s, w, y, -h.rec, 0, 1, 0xc8c2b6); faceN(B, 'brick', h.s - w / 2, h.s + w / 2, y, [[h.s, h.w, h.hs]], -h.rec, C(0xd8d4cc), { sky: .7 });
          B.box('glaze', h.s - w / 2 - .85, y - .02, -.1, h.s + w / 2 + .85, y + .52, .12, C(GG.TILE.Y), { f: 'nstbew' }); B.box('glaze', h.s - w / 2 - .95, y + .52, -.1, h.s + w / 2 + .95, y + .64, .2, C(GG.TILE.Y), { f: 'nstbew' }); }
        if (o.foot !== 0) { const xs = [-.1].concat(open.flatMap(h => [h[0] - h[1] / 2, h[0] + h[1] / 2]), [L + .1]), fh = o.foot || 1.25, m = C(0xe6e1d6); for (let j = 0; j < xs.length; j += 2) { B.box('marble', xs[j], 0, 0, xs[j + 1], fh, .12, m, { f: 'sew' }); B.quad('marble', [xs[j], fh, .12], [xs[j + 1], fh, .12], [xs[j + 1], fh + .07, 0], [xs[j], fh + .07, 0], [xs[j], 0, xs[j + 1], .15], m); } }
        B.pop(); B.pop(); }
      const pr = o.par && o.par(f, at); if (pr) { const p = pl[(i + 1) % n], q = pl[i], ax = Math.abs(u[0]) > .5 ? 0 : 1, lo = Math.min(p[ax], q[ax]), hi = Math.max(p[ax], q[ax]); let S = [[lo, hi]]; for (const g of pr.gaps || []) S = S.flatMap(v => g[1] <= v[0] || g[0] >= v[1] ? [v] : [[v[0], g[0]], [g[1], v[1]]].filter(t => t[1] - t[0] > .4)); for (const v of S) ax ? GG.parapet(B, p[0], v[0], p[0], v[1], H, pr) : GG.parapet(B, v[0], p[1], v[1], p[1], H, pr); } }
  }
  if (o.phys !== false) for (const r of rects) { let F = [r]; for (const w of o.wells || []) F = F.flatMap(q => w[2] <= q[0] || w[0] >= q[2] || w[3] <= q[1] || w[1] >= q[3] ? [q] : [[q[0], q[1], w[0], q[3]], [w[2], q[1], q[2], q[3]], [w[0], q[1], w[2], w[1]], [w[0], w[3], w[2], q[3]]].filter(v => v[2] - v[0] > .01 && v[3] - v[1] > .01)); for (const q of F) GG.floor(B, q[0], q[1], q[2], q[3], H); if (o.solid !== false) GG.solid(B, r[0], r[1], r[2], r[3], 0, H - .06, 1); }
};
/* 券洞：局部沿 z 自 z0 至 z1，兩端隨牆面收分 */
GG.tunnel = function (B, cx, w, hs, z0, z1, k0, k1, col) { const P = archPts(cx, w, hs); let L = 0; for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), z = (v, t) => lerp(z1 - k1 * v[1], z0 + k0 * v[1], t), s = t => .32 + .5 * Math.pow(Math.abs(t - .5) * 2, 2.4), n = 6; for (let j = 0; j < n; j++) { const a = j / n, b = (j + 1) / n; B.quad('brick', [p[0], p[1], z(p, a)], [p[0], p[1], z(p, b)], [q[0], q[1], z(q, b)], [q[0], q[1], z(q, a)], [-z(p, a), L, -z(p, b), L + l], C(col || 0xd8d4cc), [s(a), s(b), s(b), s(a)]); } L += l; } };
/* 城牆：axis 'x'|'z'，自 a0 至 a1，中線 c，外側方向 out=±1 */
/* 城牆位置（衛星圖量得，已扣拍攝傾角）：南北兩面相對中軸微斜 k，東西兩面近於正 */
GG.TOWERS = [[-1, -1, -366.5, -558], [1, -1, 364.6, -564.4], [-1, 1, -367.7, 385.4], [1, 1, 364.9, 378.4]]; // 角樓：外角方位與樓心
const WL = GG.WALL = { W: -374, E: 371, N: -569.5, S: 386.9, k: -.0097 }; GG.wallZ = (side, x) => WL[side] + WL.k * x;
GG.cityWall = function (B, ax, a0, a1, c, out, o) {
  o = o || {}; const sk = ax === 'x' ? WL.k : 0, e0 = o.e0 || 0, e1 = o.e1 || 0, c0 = c; a0 -= e0; a1 += e1; c = p => c0 + sk * p;
  const H = 9.9, L = a1 - a0, k = Math.ceil(L / 48), br = C(0xe2ded6), tl = Math.atan(sk);
  for (let i = 0; i < k; i++) { const p = lerp(a0, a1, (i + .5) / k), l = L / k, x = ax === 'x' ? p : c0, z = ax === 'x' ? c(p) : p; B.begin(x, z); B.push().move(x, 0, z).rotY(ax === 'x' ? (out > 0 ? 0 : Math.PI) - tl : (out > 0 ? Math.PI / 2 : -Math.PI / 2)); const X = l / 2 / Math.cos(tl), u = i * l;
    B.quad('brick', [-X, 0, 4.31], [X, 0, 4.31], [X, H, 3.33], [-X, H, 3.33], [u, 0, u + l, H], br); B.quad('brick', [X, 0, -4.31], [-X, 0, -4.31], [-X, H, -3.33], [X, H, -3.33], [u, 0, u + l, H], br); B.quad('slab', [-X, H, 3.33], [X, H, 3.33], [X, H, -3.33], [-X, H, -3.33], [u, 0, u + l, 6.66], C(0xb9b5ab));
    if (!i || i === k - 1) { B.quad('brick', [-X, 0, -4.31], [-X, 0, 4.31], [-X, H, 3.33], [-X, H, -3.33], [0, 0, 8.6, H], br); B.quad('brick', [X, 0, 4.31], [X, 0, -4.31], [X, H, -3.33], [X, H, 3.33], [0, 0, 8.6, H], br); } // 牆端與墩臺錯開少許，封口免得露縫
    GG.floor(B, -X, -3.3, X, 3.3, H); GG.solid(B, -X, -4, X, 4, 0, H - .06); GG.occlude(B, -X, -3.33, X, 3.33, 0, H); B.pop(); }
  const s = out, p0 = a0, p1 = a1, A = (o, u, v) => ax === 'x' ? [u, c(u) + o, v, c(v) + o] : [c0 + o, u, c0 + o, v]; GG.parapet(B, ...A(3.1 * s, p0, p1), H, { merlon: 1, h: .82 });
  let cur = p0; for (const g of (o.gaps || []).slice().sort((a, b) => a[0] - b[0]).concat([[p1, p1]])) { if (g[0] - cur > .5) GG.parapet(B, ...A(-3.1 * s, cur, g[0]), H, { h: .85 }); cur = g[1]; if (g[1] > g[0] && !g[2]) { // 馬道頂平臺
      const m = (g[0] + g[1]) / 2, l = (g[1] - g[0]) / 2, q = A(-6.05 * s, m, m); B.begin(q[0], q[1]); B.push().move(q[0], 0, q[1]).rotY(ax === 'x' ? 0 : PI2); B.box('brick', -l, 0, -2.3, l, H, 2.3, C(0xe2ded6), { f: 'nsew' }); B.quad('slab', [-l, H + .003, 3], [l, H + .003, 3], [l, H + .003, -3], [-l, H + .003, -3], [0, 0, 2 * l, 6], C(0xb9b5ab)); GG.floor(B, -l, -3.2, l, 3.2, H); GG.solid(B, -l, -2.3, l, 2.3, 0, H - .06); B.pop(); const e = A(-8.1 * s, g[0], g[1]); GG.parapet(B, ...e, H, { h: .85 }); } }
};
/* 馬道（礓磋坡）：沿局部 +x 由高 h0 上到 h1，長 L、寬 w；par：1＝局部 +z 側砌女牆，2＝−z 側 */
GG.horseRamp = function (B, x, z, rot, L, h0, h1, w, par) {
  const c0 = B.world(x, 0, z); B.begin(c0[0], c0[2]); B.push().move(x, 0, z).rotY(rot); const v = w / 2, br = C(0xe2ded6), sl = Math.hypot(L, h1 - h0), m = C(0xd2cdc3), h = t => lerp(h0, h1, t);
  B.quad('brick', [0, h0 + .012, -v], [0, h0 + .012, v], [L, h1 + .012, v], [L, h1 + .012, -v], [0, 0, w, sl], C(0xc6c1b6));
  B.quad('brick', [0, 0, v], [L, 0, v], [L, h1, v], [0, h0, v], [0, 0, L, 1, 0, 0, h1, h0], br); B.quad('brick', [L, 0, -v], [0, 0, -v], [0, h0, -v], [L, h1, -v], [0, 0, L, 1, 0, 0, h0, h1], br); B.quad('brick', [L, 0, v], [L, 0, -v], [L, h1, -v], [L, h1, v], [0, 0, w, h1], br); if (h0 > .1) B.quad('brick', [0, 0, -v], [0, 0, v], [0, h0, v], [0, h0, -v], [0, 0, w, h0], br);
  for (const s of [1, -1]) { const on = par & (s > 0 ? 1 : 2), Z = s * (v - .22), q = (d, y0, y1) => d > 0 ? B.quad('brick', [0, h0 + y0, Z + .22], [L, h1 + y0, Z + .22], [L, h1 + y1, Z + .22], [0, h0 + y1, Z + .22], [0, y0, L, y1], br) : B.quad('brick', [L, h1 + y0, Z - .22], [0, h0 + y0, Z - .22], [0, h0 + y1, Z - .22], [L, h1 + y1, Z - .22], [0, y0, L, y1], br);
    if (on) { q(1, 0, .85); q(-1, 0, .85); B.quad('brick', [0, h0 + .85, Z + .27], [L, h1 + .85, Z + .27], [L, h1 + 1, Z], [0, h0 + 1, Z], [0, 0, L, .3], m); B.quad('brick', [L, h1 + .85, Z - .27], [0, h0 + .85, Z - .27], [0, h0 + 1, Z], [L, h1 + 1, Z], [0, 0, L, .3], m); B.quad('brick', [0, h0, Z - .22], [0, h0, Z + .22], [0, h0 + .98, Z + .1], [0, h0 + .98, Z - .1], [0, 0, .44, 1], br); }
    for (let i = 0; i < 12; i++) { const a = B.world(L * i / 12, 0, Z), b = B.world(L * (i + 1) / 12, 0, Z), y = on ? h((i + 1) / 12) + 1.1 : h(i / 12) - .5; if (y > .1) PH.segs.push([a[0], a[2], b[0], b[2], .25, -1, y]); } }
  const p = B.world(0, 0, 0), q = B.world(L, 0, 0), c = [B.world(0, 0, -v), B.world(L, 0, v)]; PH.ramps.push([Math.min(c[0][0], c[1][0]), Math.min(c[0][2], c[1][2]), Math.max(c[0][0], c[1][0]), Math.max(c[0][2], c[1][2]), p[0], p[2], h0, q[0], q[2], h1]);
  B.pop();
};
/* 馬道的平臺：局部矩形，高 h；par 為要砌女牆的邊 [x0,z0,x1,z1]… */
GG.deck = function (B, x0, z0, x1, z1, h, par) {
  const c = B.world((x0 + x1) / 2, 0, (z0 + z1) / 2); B.begin(c[0], c[2]); B.box('brick', x0, 0, z0, x1, h, z1, C(0xe2ded6), { f: 'nsew' }); B.quad('slab', [x0, h + .004, z1], [x1, h + .004, z1], [x1, h + .004, z0], [x0, h + .004, z0], [0, 0, x1 - x0, z1 - z0], C(0xb9b5ab));
  B.push(); B.move((x0 + x1) / 2, 0, (z0 + z1) / 2); const X = (x1 - x0) / 2, Z = (z1 - z0) / 2; GG.floor(B, -X, -Z, X, Z, h); GG.solid(B, -X, -Z, X, Z, 0, h - .06); B.pop(); for (const q of par || []) GG.parapet(B, q[0], q[1], q[2], q[3], h, { h: .85 });
};
/* 折返馬道：局部 x 沿牆、+z 朝城外；zi 為城牆頂內緣；s＝±1 哪一側；門臺半寬 hw。下層離城門而上，折回後到城門旁登頂 */
GG.foldRamp = function (B, s, hw, zi, H) {
  const a = hw + 2.8, f = hw + 6.5, m = hw + 24.5, e = hw + 31, hm = 4.4, U = 7.4, D = 6.6, zu = zi - U / 2, zl = zi - U - D / 2, zb = zi - U - D;
  GG.horseRamp(B, s * f, zl, s > 0 ? 0 : Math.PI, m - f, 0, hm, D, s > 0 ? 2 : 1); GG.horseRamp(B, s * m, zu, s > 0 ? Math.PI : 0, m - a, hm, H, U, s > 0 ? 1 : 2);
  GG.deck(B, Math.min(s * m, s * e), zb, Math.max(s * m, s * e), zi, hm, [[s * m, zb + .22, s * e, zb + .22], [s * (e - .22), zb, s * (e - .22), zi]]); GG.deck(B, Math.min(s * hw, s * a), zi - U, Math.max(s * hw, s * a), zi, H, [[s * hw, zi - U + .22, s * a, zi - U + .22]]);
};
/* 城門墩台：局部 +z 朝外；arches=[[dx,w,hs],…]；外口方框、內口券 */
GG.gateBlock = function (B, o) {
  const X = o.w / 2, Z = o.d / 2, h = o.h, A = o.arches || [], c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0), P = (x, z) => [o.x + x * c + z * s, o.z - x * s + z * c], p = P(-X, -Z), q = P(X, Z), R = [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])], bt = o.bt === undefined ? .95 : o.bt, k = bt / h, face = (z, d) => { const g = P(0, z), v = Math.abs(s) > .5; return a => { const t = P(a[0], z); return { f: v ? (g[0] > o.x ? 'e' : 'w') : g[1] > o.z ? 's' : 'n', at: v ? g[0] : g[1], c: v ? t[1] : t[0], w: a[1], hs: a[2], rec: d }; }; };
  const rc = o.round ? 0 : 1.3; GG.fort(B, [R], h, { bt, holes: A.map(face(Z, rc)).concat(A.concat(o.doors || []).map(face(-Z, 0))), par: o.par, pin: o.pin, solid: false, foot: o.xu ? 0 : undefined, wells: (o.wells || []).map(w => [o.x + w[0], o.z + w[1], o.x + w[2], o.z + w[3]]) });
  B.begin(o.x, o.z); B.push().move(o.x, 0, o.z).rotY(o.rot || 0); for (const a of A) { GG.tunnel(B, a[0], a[1], a[2], -Z, Z - rc, k, k); leaves(B, a[0], a[1], a[2] + a[1] * .22, Z - 5, o.leaf); }
  const xs = [-X].concat(A.slice().sort((p, q) => p[0] - q[0]).flatMap(a => [a[0] - a[1] / 2, a[0] + a[1] / 2]), [X]); for (let i = 0; i < xs.length; i += 2) { let S = [[xs[i], -Z, xs[i + 1], Z]]; for (const w of (o.wells || []).concat((o.doors || []).map(a => [a[0] - a[1] / 2, -Z, a[0] + a[1] / 2, -Z + a[3]]))) S = S.flatMap(q => w[2] <= q[0] || w[0] >= q[2] || w[3] <= q[1] || w[1] >= q[3] ? [q] : [[q[0], q[1], w[0], q[3]], [w[2], q[1], q[2], q[3]], [w[0], q[1], w[2], w[1]], [w[0], w[3], w[2], q[3]]].filter(v => v[2] - v[0] > .01 && v[3] - v[1] > .01)); for (const q of S) GG.solid(B, q[0], q[1], q[2], q[3], 0, h - .06, 1); }
  for (const a of o.doors || []) { const [c, w, hs, dp] = a; GG.tunnel(B, c, w, hs, -Z, -Z + dp, k, 0); GG.solid(B, c - w / 2, -Z, c + w / 2, -Z + dp, hs + w * .45, h - .06); GG.floor(B, c - w / 2, -Z, c + w / 2, -Z + dp, .02); leaves(B, c, w, hs + w * .22, -Z + dp - .3, { n: 7 }); }
  for (const a of A) GG.solid(B, a[0] - a[1] / 2, -Z, a[0] + a[1] / 2, Z, a[2] + a[1] * .4, h - .06);
  if (o.xu) { const X2 = X + .02, PI = Math.PI; for (const f of [0, 1]) { B.push().rotY(f * PI).move(0, 0, Z - .12); const xb = f && o.doors ? xs.concat(o.doors.flatMap(a => [a[0] - a[1] / 2, a[0] + a[1] / 2])).sort((a, b) => a - b) : xs; for (let i = 0; i < xb.length; i += 2) { const p = f ? -xb[xb.length - 1 - i] : xb[i], q = f ? -xb[xb.length - 2 - i] : xb[i + 1], e0 = i ? .01 : -.12, e1 = i < xb.length - 2 ? .01 : -.12; B.push().move((p + e0 + q - e1) / 2, 0, 0); GG.xumi(B, (q - e1 - p - e0) / 2, .26, o.xu, .8); B.box('marble', p + e0 - (p + e0 + q - e1) / 2, 0, -.05, q - e1 - (p + e0 + q - e1) / 2, o.xu - .01, .13, C(0xdcd7cb), { f: 'sew' }); B.pop(); } B.pop(); B.push().rotY(PI / 2 + f * PI).move(0, 0, X2 - .14); GG.xumi(B, Z - .5, .26, o.xu, .8); B.pop(); } } // 漢白玉須彌座繞城臺一周，遇門洞而止
  B.pop(); occ(o.x, o.z, R[2] - R[0], R[3] - R[1]);
};

/* ---------- 地面、水面 ---------- */
GG.SPLAT = { x: -460, z: -1240, w: 920, h: 2350 };
GG.buildSplat = function (D, extra) {
  const S = GG.SPLAT, W = 1024, H = S.h, cv = GG.canvas(W, H), x = cv.getContext('2d'); x.setTransform(W / S.w, 0, 0, H / S.h, -S.x * W / S.w, -S.z * H / S.h); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(S.x, S.z, S.w, S.h);
  const poly = (p, c) => { x.fillStyle = c; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.fill(); }, rect = (a, b, c, d, f) => { x.fillStyle = f; x.fillRect(a, b, c - a, d - b); }, line = (p, w, c) => { x.strokeStyle = c; x.lineWidth = w; x.lineJoin = 'round'; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke(); };
  const G = '#f00', ST = '#0f0', DT = '#00f';
  rect(-460, -1240, 460, -655, DT); rect(-460, 470, -100, 800, DT); rect(100, 470, 460, 800, DT); rect(-460, -655, -395, 800, DT); rect(395, -655, 460, 800, DT);
  for (const g of D.grass) if (!g[1]) poly(g[2], G);
  extra({ poly, rect, line, G, ST, DT });
  const t = GG.mkTex(cv, { linear: true, repeat: false }); t.generateMipmaps = true; GG.splat.value = t; GG.splatCanvas = cv; return t;
};
/* 植樹後補上樹池泥土與 alpha＝樹冠投影（秋葉分布） */
GG.pits = [];
GG.readSplat = () => { const cv = GG.splatCanvas, w = cv.width, h = cv.height; const d = cv.getContext('2d').getImageData(0, 0, w, h).data, S = GG.SPLAT; GG.splatPx = { w, h, d, a: null };
  for (const f of GG.PH.floors) { if (f[4] < .25 || f[4] > 9 || (f[2] - f[0]) * (f[3] - f[1]) > 12000) continue; // 臺面不長草：底圖的草地只到臺腳
    const i0 = Math.ceil((f[0] - S.x) * w / S.w), i1 = Math.floor((f[2] - S.x) * w / S.w), j0 = Math.ceil((f[1] - S.z) * h / S.h), j1 = Math.floor((f[3] - S.z) * h / S.h); for (let j = Math.max(0, j0); j <= Math.min(h - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(w - 1, i1); i++) d[(j * w + i) * 4] = 0; } };
GG.finishSplat = function () {
  const S = GG.SPLAT, { w: W, h: H, d: src } = GG.splatPx, d = new Uint8Array(W * H * 4), A = new Float32Array(W * H), a8 = GG.splatPx.a = new Uint8Array(W * H), RR = { locust: 6.0, ginkgo: 4.4, cypress: 1.6, sabina: 3, pine: 2.6, lace: 2.4, willow: 4.6, bloom: 3 };
  const disc = (x, z, r, f) => { const cx = (x - S.x) * W / S.w, cy = (z - S.z) * H / S.h, rx = r * W / S.w, ry = r * H / S.h; for (let j = Math.max(0, Math.floor(cy - ry)); j <= Math.min(H - 1, cy + ry); j++) for (let i = Math.max(0, Math.floor(cx - rx)); i <= Math.min(W - 1, cx + rx); i++) { const t = Math.hypot((i + .5 - cx) / rx, (j + .5 - cy) / ry); if (t < 1) f(j * W + i, t); } };
  for (const [x, z, k] of GG.treePos) { const w = /cypress|sabina|pine|lace/.test(k) ? .32 : 1; disc(x, z, RR[k] || 3, (p, t) => { A[p] = Math.min(1, A[p] + (1 - t * t) * w); }); }
  for (const [x, z] of GG.pits) disc(x, z, 1.05, (p, t) => { src[p * 4 + 2] = Math.max(src[p * 4 + 2], 255 * Math.min(1, (1.12 - t) * 2.2)); });
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = (j * W + i) * 4, p = ((H - 1 - j) * W + i) * 4; d[p] = src[q]; d[p + 1] = src[q + 1]; d[p + 2] = src[q + 2]; d[p + 3] = a8[q >> 2] = A[q >> 2] * 255; }
  const old = GG.splat.value; GG.splat.value = GG.dataTex(d, W, H, { linear: true, repeat: false, aniso: 4 }); if (old) old.dispose();
};
/* 帶洞地面 */
/* ---------- 御道與甬路：青白石板逐塊鋪砌，中列大石、兩側牙石，板邊倒角相接成縫 ---------- */
const WAYS = GG.WAYS = [ // [x0,z0,x1,z1,中列板寬(0＝單列),板長範圍]
  [-1.72, 327, 1.72, 357, 2.6], ...[[394, 744.6], [784.2, 930.2], [969.2, 994], [1032, 1104]].flatMap(([a, b]) => [[-1.72, a, 1.72, b, 2.6], ...[-1, 1].flatMap(s => [2.62, 4.4].map(x => [s * x - .88, a, s * x + .88, b]))]), [-1.72, 230, 1.72, 303, 2.6], [-1.72, 92, 1.72, 197, 2.6], [-2.2, -200.6, 2.2, -171, 3], ...[-1, 1].map(k => [k * 4.1 - .4, -200.6, k * 4.1 + .4, -171]), ...[-1, 1].flatMap(k => [0, 1, 2].map(i => [k < 0 ? -60.5 : 30.8, -203.6 + i * 1.3, k < 0 ? -30.8 : 60.5, -202.3 + i * 1.3])), [291.2, -152.4, 295.6, -130, 2.8], [282.2, -153.9, 304.6, -152.4], [-1.72, -594, 1.72, -576, 2.6], [-1.72, -458.6, 1.72, -431, 2.6], [-2.5, -684, 2.5, -594, 3.9],
  ...[-15.5, 15.5].flatMap(x => [[x - .8, 327, x + .8, 357], [x - .8, 96, x + .8, 197]]), ...[160, 125].flatMap(z => [[-97, z - .8, -1.74, z + .8], [1.74, z - .8, 97, z + .8]]), [-98, 302.6 - .9, -34, 302.6 + .9], [34, 302.6 - .9, 98, 302.6 + .9], [-95, -174.8, -1.74, -173], [1.74, -174.8, 95, -173],
  [184.3, 256, 187.3, 276, 2.2], [-221.3, 256, -218.3, 264.5, 2.2], [291.9, -216, 294.9, -161, 2.2], [-223.8, -150, -220.8, -138, 2.2], [180.7, -223.4, 183.7, -206.6, 2.2], [376, 254.4, 456, 258, 2.6], [-456, 254.4, -376, 258, 2.6]
];
GG.flagStone = function (B, x0, z0, x1, z1, y, R, o) {
  o = o || {}; const b = o.bevel || .013, dp = o.drop || .008, t = () => y + (R() - .5) * (o.rough === undefined ? .007 : o.rough), h = [t(), t(), t(), t()], v = .80 + R() * .30, w = R(), c = w < .16 ? C(0xcfc9bc) : w < .5 ? C(0xcfd0cb) : C(0xc2c6c6), col = GG.mul(c, v), dk = GG.mul(c, v * .80), ou = R() * 3, ov = R() * 3, sw = R() < .5, f = R() < .5 ? -1 : 1;
  const uv = (x, z) => sw ? [ou + z * f, ov + x] : [ou + x * f, ov - z], P = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], I = [[x0 + b, z1 - b], [x1 - b, z1 - b], [x1 - b, z0 + b], [x0 + b, z0 + b]], k = B.bucket('flag'); k.need(20, 30);
  const V = (p, yy, nx, ny, nz, cc, s) => { const u = uv(p[0], p[1]); return B.vert(k, p[0], yy, p[1], nx, ny, nz, u[0], u[1], cc, s); }, nx = (h[0] + h[3] - h[1] - h[2]) / 2 / (x1 - x0), nz = (h[2] + h[3] - h[0] - h[1]) / 2 / (z1 - z0) * 1;
  const q = I.map((p, i) => V(p, h[i], nx, 1, nz, col, 1)); B.tri(k, q[0], q[1], q[2]); B.tri(k, q[0], q[2], q[3]);
  [[0, 1, 0, 1], [1, 2, 1, 0], [2, 3, 0, -1], [3, 0, -1, 0]].forEach(([i, j, ax, az]) => { const a = V(P[i], y - dp, ax * .16, 1, az * .16, dk, .74), e = V(P[j], y - dp, ax * .16, 1, az * .16, dk, .74), g = V(I[j], h[j], ax * .30, 1, az * .30, col, .97), m = V(I[i], h[i], ax * .30, 1, az * .30, col, .97); B.tri(k, a, e, g); B.tri(k, a, g, m); });
};
GG.buildWay = function (B, holes) {
  const R = GG.rng(1420), wet = (x, z) => holes.some(h => GG.inPoly(h, x, z)), Y = .034;
  const strip = (x0, z0, x1, z1, l0, l1) => { const ew = x1 - x0 > z1 - z0, a = ew ? x0 : z0, e = ew ? x1 : z1; let p = a; while (p < e - .01) { let l = l0 + R() * (l1 - l0); if (e - p - l < l0 * .6) l = e - p; const X0 = ew ? p : x0, X1 = ew ? p + l : x1, Z0 = ew ? z0 : p, Z1 = ew ? z1 : p + l, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2; p += l; if (wet(cx, cz) || wet(X0, Z0) || wet(X1, Z1) || wet(X0, Z1) || wet(X1, Z0)) continue; B.begin(cx, cz); GG.flagStone(B, X0, Z0, X1, Z1, Y, R); } };
  for (const [x0, z0, x1, z1, m] of WAYS) { const ew = x1 - x0 > z1 - z0, W = ew ? z1 - z0 : x1 - x0; if (!m) { strip(x0, z0, x1, z1, .9, 1.7); continue; } const e = (W - m) / 2; if (ew) { strip(x0, z0 + e, x1, z1 - e, 1.1, 1.6); strip(x0, z0, x1, z0 + e, .9, 1.9); strip(x0, z1 - e, x1, z1, .9, 1.9); } else { strip(x0 + e, z0, x1 - e, z1, 1.1, 1.65); strip(x0, z0, x0 + e, z1, .9, 1.9); strip(x1 - e, z0, x1, z1, .9, 1.9); } }
};
GG.groundPlane = function (B, holes, waterY) {
  B.begin(0, 0); B.poly('ground', GG.GROUND, holes, 0, W3, 1); GG.cityGround(B);
  for (const h of holes) { // 駁岸
    const n = h.length; let ar = 0; for (let i = 0; i < n; i++) { const a = h[i], b = h[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; } const P = ar > 0 ? h : h.slice().reverse(); // 使內側朝水
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(l / 60)); for (let j = 0; j < k; j++) { const p = [lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)], q = [lerp(a[0], b[0], (j + 1) / k), lerp(a[1], b[1], (j + 1) / k)]; B.begin((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); B.quad('brick', [p[0], waterY - 1.2, p[1]], [q[0], waterY - 1.2, q[1]], [q[0], 0, q[1]], [p[0], 0, p[1]], [l * j / k, waterY - 1.2, l * (j + 1) / k, 0], C(0xc9c6bd), .8); } }
  }
};

/* ---------- 景山 ---------- */
const PK = [[-212, 0], [-190, 12], [-145, 27], [-112, 25], [-75, 36], [-36, 34], [6, 45.5], [46, 34], [84, 36], [122, 25], [153, 27], [196, 12], [216, 0]];
const zc = x => -849 + Math.pow(Math.abs(x - 5) / 150, 1.6) * (x < 5 ? 31 : 33);
const pads = [[4.7, -849, 45.5, 18], [83.8, -829.7, 36, 9], [-75.5, -831, 36, 9], [152.7, -816, 27, 8], [-146.4, -818, 27, 8]];
GG.hillPads = pads;
GG.hill = function (x, z) {
  if (x < -211 || x > 215 || z > -752 || z < -990) return 0; let i = 0; while (i < PK.length - 2 && x > PK[i + 1][0]) i++; let t = clamp((x - PK[i][0]) / (PK[i + 1][0] - PK[i][0]), 0, 1); t = t * t * (3 - 2 * t); const R = lerp(PK[i][1], PK[i + 1][1], t), d = z - zc(x), w = d > 0 ? 88 : 128, q = clamp(Math.abs(d) / w, 0, 1), P = Math.pow(1 - q * q * (3 - 2 * q), 1.12); let h = R * P + (P > .02 && P < .98 ? (Math.sin(x * .11 + z * .07) + Math.sin(z * .13 - x * .05)) * .5 * Math.min(1, R * P / 6) : 0);
  for (const p of pads) { const r = Math.hypot(x - p[0], z - p[1]); if (r < p[3] * 2) h = lerp(p[2], h, GG.smooth(p[3], p[3] * 2, r)); } return Math.max(0, h * GG.smooth(-752, -770, z));
};
GG.buildHill = function (B) { const x0 = -212, x1 = 216, z0 = -992, z1 = -750, st = 6, nx = 4, nz = 3; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const X0 = lerp(x0, x1, a / nx), X1 = lerp(x0, x1, (a + 1) / nx), Z0 = lerp(z0, z1, b / nz), Z1 = lerp(z0, z1, (b + 1) / nz); B.begin((X0 + X1) / 2, (Z0 + Z1) / 2); B.grid('ground', Math.round((X1 - X0) / st), Math.round((Z1 - Z0) / st), (u, v, p) => { const x = lerp(X0, X1, u), z = lerp(Z1, Z0, v); p[0] = x; p[1] = GG.hill(x, z) + .03; p[2] = z; p[3] = x; p[4] = -z; p[5] = 1; }, W3); } };

})();
