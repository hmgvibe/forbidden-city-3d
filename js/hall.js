/* 紫禁城 · hall：台基、踏跺、欄杆、柱額、斗栱、裝修，組成一座殿宇 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, lerp = GG.lerp, clamp = GG.clamp;
const WHITE = [255, 255, 255];
const AT = GG.AT;
GG.SC = {};            // 實例散佈集合
GG.dynPlaques = []; GG.ROOMS = [];

/* ---------- 物理登錄（局部 → 世界軸對齊） ---------- */
const PH = GG.PH = { boxes: [], floors: [], ramps: [], segs: [] };
function wbox(B, x0, z0, x1, z1) { const a = B.world(x0, 0, z0), b = B.world(x1, 0, z1); return [Math.min(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[2], b[2]), a[1]]; }
GG.solid = function (B, x0, z0, x1, z1, y0, y1, oc) { const w = wbox(B, x0, z0, x1, z1); PH.boxes.push([w[0], w[1], w[2], w[3], w[4] + y0, w[4] + y1]); if (oc) GG.occl.push([w[0], w[1], w[2], w[3], w[4] + y0, w[4] + (oc === 1 || oc === true ? y1 : oc)]); };
GG.occlude = function (B, x0, z0, x1, z1, y0, y1) { const w = wbox(B, x0, z0, x1, z1); GG.occl.push([w[0], w[1], w[2], w[3], w[4] + y0, w[4] + y1]); };
GG.floor = function (B, x0, z0, x1, z1, y) { const w = wbox(B, x0, z0, x1, z1); PH.floors.push([w[0], w[1], w[2], w[3], w[4] + y]); };
/* z0 端高 ya、z1 端高 yb（局部沿 z） */
GG.ramp = function (B, x0, z0, x1, z1, ya, yb) { const w = wbox(B, x0, z0, x1, z1), p = B.world((x0 + x1) / 2, ya, z0), q = B.world((x0 + x1) / 2, yb, z1); PH.ramps.push([w[0], w[1], w[2], w[3], p[0], p[2], p[1], q[0], q[2], q[1]]); };

/* ---------- 實例幾何 ---------- */
GG.buildInstances = function () {
  const mk = (mat, fn) => { const b = new GG.Builder(); fn(b); return b.geometry(mat); }, M = GG.M, m = C(0xf4f1ea), md = C(0xe4dfd4), q = GG.Q;
  // 望柱（高 1.42）
  const post = mk('marble', b => { b.box('marble', -.12, 0, -.12, .12, .92, .12, m, { f: 'nsew' }); b.box('marble', -.14, .90, -.14, .14, .95, .14, m, { f: 'tnsew' }); b.lathe('marble', 0, .95, 0, [[.09, 0], [.12, .03], [.12, .08], [.10, .1], [.115, .13], [.115, .38], [.10, .43], [.05, .48], [0, .49]], 10, m); });
  const postF = mk('marble', b => { b.box('marble', -.12, 0, -.12, .12, .94, .12, m, { f: 'nsew' }); b.box('marble', -.1, .94, -.1, .1, 1.4, .1, m, { f: 'tnsew' }); });
  const panel = mk('marble', b => { b.box('marble', -.5, 0, -.09, .5, .12, .09, md, { f: 'nst' }); b.box('marble', -.5, .12, -.055, .5, .52, .055, m, { f: 'ns' }); b.box('marble', -.42, .18, -.065, .42, .46, .065, GG.mul(m, 1.03), { f: 'nstb' }); b.box('marble', -.5, .52, -.075, .5, .58, .075, m, { f: 'nstb' }); b.box('marble', -.5, .74, -.085, .5, .86, .085, m, { f: 'nstb' }); for (const x of [-.5, 0, .5]) b.lathe('marble', x, .58, 0, [[.055, 0], [.085, .05], [.05, .1], [.09, .15]], 6, m, { sx: .6 }); });
  const panelF = mk('marble', b => { b.box('marble', -.5, 0, -.07, .5, .55, .07, m, { f: 'nst' }); b.box('marble', -.5, .72, -.08, .5, .86, .08, m, { f: 'nstb' }); });
  // 螭首：朝 +z
  const chi = mk('marble', b => { b.box('marble', -.16, -.14, -.1, .16, .16, .5, md, { f: 'tbew' }); b.ball('marble', 0, .06, .58, .2, .2, .26, m, 8, 6); b.ball('marble', 0, -.02, .8, .13, .09, .13, m, 6, 5); b.ball('marble', 0, .1, .8, .11, .07, .14, m, 6, 5); for (const s of [-1, 1]) { b.ball('marble', s * .13, .2, .6, .05, .05, .05, md, 5, 4); b.ball('marble', s * .16, .2, .44, .05, .1, .1, md, 5, 4); } });
  const chiF = mk('marble', b => { b.box('marble', -.15, -.12, -.1, .15, .2, .85, md, { f: 'tbews' }); });
  const D = q.lod; 
  const S = GG.SC;
  S.post = new GG.Scatter('post', post, postF, M.marble, { dist: 45 * D, cell: 90 }); S.panel = new GG.Scatter('panel', panel, panelF, M.marble, { dist: 45 * D, cell: 90 });
  /* 抱鼓石：踏跺欄杆的收尾。原點在末柱中心的地面高，朝 +z 長 0.8 米 */
  const drum = far => mk('marble', b => { const O = [[0, 0], [.80, 0], [.80, .07], [.735, .12], [.70, .20]]; const n = far ? 5 : 12; for (let i = 0; i <= n; i++) { const t = lerp(-.75, 1.95, i / n); O.push([.42 + .265 * Math.cos(t), .42 + .265 * Math.sin(t)]); } O.push([.255, .74], [.225, .82], [.215, .92], [.165, 1.00], [.09, 1.05], [0, 1.06]);
    b.push().rotY(-Math.PI / 2); b.extrude('marble', O, .17, m, far ? {} : { bevel: .014 }); b.pop(); if (far) return; for (const e of [-1, 1]) { b.push().move(e * .085, .42, .42).rotZ(-e * Math.PI / 2); b.lathe('marble', 0, 0, 0, [[.222, -.01], [.220, .014], [.205, .022], [.190, .014], [.180, .004], [.115, .004], [.105, .016], [.060, .030], [.012, .034], [0, .034]], 22, m); b.pop(); } });
  S.drum = new GG.Scatter('drum', drum(false), drum(true), M.marble, { dist: 26 * D, cell: 60 });
  S.chi = new GG.Scatter('chi', chi, chiF, M.marble, { dist: 45 * D, cell: 90 });
  S.chi.keep = true;
  // 斗栱：寬 1、高 1、外挑 z；tier 3
  const dg = (n, v) => mk('atlas', b => {
    const A = AT[v ? 'SW_G' : 'SW_B'].uv, G = AT[v ? 'SW_B' : 'SW_G'].uv, bx = (x, y, z, w, h, d, uv, f) => b.box('atlas', x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, WHITE, { full: uv, f: f || 'tbsew', sky: .5 + y * -.1 });
    bx(0, 0, 0, .27, .15, .27, G); const st = .84 / n;
    for (let i = 0; i < n; i++) {
      const y = .15 + i * st, z = .16 + i * .24, h = st * .56;
      { const uv = A, z1 = z + .22, x = .05; b.quad('atlas', [-x, y, z1 - .04], [x, y, z1 - .04], [x, y + h * .55, z1 + .1], [-x, y + h * .55, z1 + .1], uv, WHITE, .5); b.quad('atlas', [-x, y + h * .55, z1 + .1], [x, y + h * .55, z1 + .1], [x, y + h, z1 - .06], [-x, y + h, z1 - .06], uv, WHITE, .6); b.box('atlas', -x, y, -.1, x, y + h, z1 - .05, WHITE, { full: uv, f: 'ewb', sky: .45 }); }
      for (let k = 0; k <= i; k++) { const zz = k * .24, w = k === i ? .5 : .78; bx(0, y, zz, w, h * .9, .085, k & 1 ? G : A, 'bsew'); for (const s of [-1, 0, 1]) bx(s * (w / 2 - .05), y + h * .9, zz, .13, st * .42, .13, k & 1 ? A : G, 'sewb'); }
      bx(0, y + h * .95, z + .1, .14, st * .4, .14, G, 'sewb');
    }
    bx(0, .93, n * .24 - .02, 1.02, .07, .09, AT.SW_G.uv, 'sb');
  });
  S.dg3a = new GG.Scatter('dg3a', dg(3, 0), null, M.atlas, { dist: 62 * D, cell: 90, cast: false }); S.dg3b = new GG.Scatter('dg3b', dg(3, 1), null, M.atlas, { dist: 62 * D, cell: 90, cast: false });
  S.dg2a = new GG.Scatter('dg2a', dg(2, 0), null, M.atlas, { dist: 48 * D, cell: 90, cast: false }); S.dg2b = new GG.Scatter('dg2b', dg(2, 1), null, M.atlas, { dist: 48 * D, cell: 90, cast: false });
  GG.joinery(mk, q); GG.roofInstances(mk, D); GG.eaveInstances(q);
  // 宮燈
  const lan = mk('atlas', b => { const u = AT.LANTERN.uv, g = AT.SW_Y.uv, r = AT.SW_R.uv; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, c = (i + 1) / 6 * Math.PI * 2, R = .26; b.quad('atlas', [R * Math.cos(a), -.62, -R * Math.sin(a)], [R * Math.cos(c), -.62, -R * Math.sin(c)], [R * Math.cos(c), 0, -R * Math.sin(c)], [R * Math.cos(a), 0, -R * Math.sin(a)], u, WHITE, .8); const Q = .33; b.quad('atlas', [Q * Math.cos(a), .0, -Q * Math.sin(a)], [Q * Math.cos(c), .0, -Q * Math.sin(c)], [.08 * Math.cos(c), .14, -.08 * Math.sin(c)], [.08 * Math.cos(a), .14, -.08 * Math.sin(a)], g, WHITE, .8); } b.box('atlas', -.03, -.95, -.03, .03, -.62, .03, WHITE, { full: r }); b.box('atlas', -.012, .1, -.012, .012, .7, .012, WHITE, { full: g }); });
  S.lantern = new GG.Scatter('lantern', lan, null, M.atlas, { dist: 200, cell: 60, cast: false });
};
const tmpM = new THREE.Matrix4();
/* 於局部座標放置實例；X/Y/Z 為局部基底向量 */
function inst(B, set, x, y, z, bx, by, bz, col) {
  const m = B.matrix4(); tmpM.set(bx[0], by[0], bz[0], x, bx[1], by[1], bz[1], y, bx[2], by[2], bz[2], z, 0, 0, 0, 1); m.multiply(tmpM); GG.SC[set].add(m, col, B.layer);
}
GG.inst = inst;

/* ---------- 欄杆：折線 pts=[[x,z] 或 [x,y,z]] ----------
   先登記世界座標，全城蓋完才由 settleRails 統一接合：踏跺欄杆與臺基欄杆共用一根望柱、
   轉角與踏跺旁的螭首讓位，避免重複與穿插 */
const RAILS = [], STEPS = [];
GG.rail = function (B, pts, y, o) { o = o || {}; const p = pts.map(q => q.length === 3 ? B.world(q[0], q[1], q[2]) : B.world(q[0], y, q[1])); RAILS.push({ p, o, layer: B.layer, skip0: !!o.skip0, skip1: !!o.skip1 }); };
const unit = (a, b) => { const x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
GG.settleRails = function () {
  const SC = GG.SC, flat = RAILS.filter(r => !r.o.stair), m4 = new THREE.Matrix4(), used = new Map(), chis = [];
  const put = (n, p, X, Y, Z, layer) => { m4.set(X[0], Y[0], Z[0], p[0], X[1], Y[1], Z[1], p[1], X[2], Y[2], Z[2], p[2], 0, 0, 0, 1); SC[n].add(m4.clone(), undefined, layer); };
  /* 踏跺欄杆的起點接到臺基欄杆的端柱：取兩線交點 */
  for (const r of RAILS) { if (!r.o.stair) continue; const S = r.p[0], d = unit(S, r.p[r.p.length - 1]); let best = null;
    for (const t of flat) for (const e of [0, 1]) { const n = t.p.length - 1, E = t.p[e ? n : 0]; if (t.hit && t.hit[e] || Math.abs(E[1] - S[1]) > .45 || Math.abs(E[0] - S[0]) > 1.1 || Math.abs(E[2] - S[2]) > 1.1) continue; const u = unit(E, t.p[e ? n - 1 : 1]), c = u[1] * d[0] - u[0] * d[1]; if (Math.abs(c) < .7) continue; const k = ((S[2] - E[2]) * d[0] - (S[0] - E[0]) * d[1]) / c, J = [E[0] + u[0] * k, E[1], E[2] + u[1] * k], q = Math.hypot(J[0] - S[0], J[2] - S[2]); if (Math.abs(k) < .95 && q < 1 && (!best || q + Math.abs(k) < best.q)) best = { t, e, J, q: q + Math.abs(k) }; }
    if (best) { const { t, e, J } = best; t.p[e ? t.p.length - 1 : 0] = J; (t.hit = t.hit || [])[e] = true; t[e ? 'skip1' : 'skip0'] = false; r.p[0] = J.slice(); r.skip0 = true; } }
  /* 埋在別座房屋或牆身裡的一段不放 */
  const SO = new Map(); for (const b of PH.boxes) if (b[5] - b[4] > 2) for (let i = Math.floor(b[0] / 16); i <= Math.floor(b[2] / 16); i++) for (let j = Math.floor(b[1] / 16); j <= Math.floor(b[3] / 16); j++) { const k = i + ',' + j; (SO.get(k) || SO.set(k, []).get(k)).push(b); }
  const inside = p => (SO.get(Math.floor(p[0] / 16) + ',' + Math.floor(p[2] / 16)) || []).some(b => p[0] > b[0] + .14 && p[0] < b[2] - .14 && p[2] > b[1] + .14 && p[2] < b[3] - .14 && p[1] + .6 > b[4] && p[1] + .6 < b[5]);
  const free = p => { const a = Math.floor(p[0]), b = Math.floor(p[2]); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of used.get((a + i) + ',' + (b + j)) || []) if (Math.hypot(p[0] - q[0], p[2] - q[2]) < .42 && Math.abs(p[1] - q[1]) < .6) return false; const k = a + ',' + b; (used.get(k) || used.set(k, []).get(k)).push(p); return true; };
  for (const r of flat.concat(RAILS.filter(t => t.o.stair))) {
    const o = r.o, P = r.p, n = P.length, sp = o.sp || 1.55, H = o.h || 1, side = o.side || 1; let pk = 0;
    const post = (p, N) => { if (inside(p) || !free(p)) return; if (o.lion && SC.plion0) { const S = SC.postS ? 'postS' : 'post', y = SC.postS ? 1.068 : 1.43; put(S, p, [1, 0, 0], [0, H, 0], [0, 0, 1], r.layer); put('plion' + (pk++ & 1), [p[0], p[1] + y * H, p[2]], [-N[1], 0, N[0]], [0, 1, 0], [-N[0], 0, -N[1]], r.layer); return; }
      put('post', p, [N[1], 0, -N[0]], [0, H, 0], [N[0], 0, N[1]], r.layer); if (H > .9 && SC.postc) put('postc', p, [1, 0, 0], [0, H, 0], [0, 0, 1], r.layer); if (o.chi) chis.push({ p, n: N, layer: r.layer }); };
    for (let i = 0; i < n - 1; i++) {
      const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dz), N = [dz / (L || 1) * side, -dx / (L || 1) * side]; if (L < .3) { if (r.hit) post(a, N); continue; }
      const k = Math.max(1, Math.round(L / sp));
      for (let j = 0; j < k; j++) { const t = j / k, p = [a[0] + dx * t, a[1] + dy * t, a[2] + dz * t]; if (!(i === 0 && j === 0 && r.skip0)) post(p, N); const s = 1 - .22 * k / L, c = [p[0] + dx * .5 / k, p[1] + dy * .5 / k, p[2] + dz * .5 / k]; if (inside(c)) continue; const f = -side * s / k; /* 右手系：鏡像矩陣會把欄板翻成裡朝外 */ put('panel', c, [dx * f, dy * f, dz * f], [0, H, 0], [N[0], 0, N[1]], r.layer); }
      if (i === n - 2 && !r.skip1) post(b, N);
      if (o.solid !== false) PH.segs.push([a[0], a[2], b[0], b[2], .16, Math.min(a[1], b[1]) - .1, Math.max(a[1], b[1]) + 1.2]);
    }
    if (o.drum) { const e = P[n - 1], d = unit(P[0], e), z = o.drum; put('drum', [e[0], o.foot, e[2]], [d[1], 0, -d[0]], [0, 1, 0], [d[0] * z / .8, 0, d[1] * z / .8], r.layer); PH.segs.push([e[0], e[2], e[0] + d[0] * z, e[2] + d[1] * z, .16, o.foot - .1, o.foot + 1.2]); }
  }
  /* 螭首：身長 1 米。凸角改朝斜角；離踏跺太近、頂到牆、或與別的螭首相碰的都不放 */
  const ends = []; for (const r of flat) if (r.o.chi) for (const e of [0, 1]) { const n = r.p.length - 1; ends.push([r.p[e ? n : 0], unit(r.p[e ? n : 0], r.p[e ? n - 1 : 1])]); }
  const kept = []; let drop = 0;
  for (const c of chis) { const { p, n } = c; let big = 1;
    for (const [q, u] of ends) { if (Math.abs(q[0] - p[0]) > .1 || Math.abs(q[2] - p[2]) > .1 || Math.abs(q[1] - p[1]) > .3) continue; const k = u[0] * n[0] + u[1] * n[1]; if (k < -.7) { c.n = [(n[0] - u[0]) * .7071, (n[1] - u[1]) * .7071]; big = 1.25; } else if (k > .7) big = 0; }
    const N = c.n, y = p[1] - .22, bad = !big || STEPS.some(s => { if (y + .3 < s.y || y - .2 > s.y + s.h + 1 || Math.hypot(p[0] - s.x, p[2] - s.z) > s.r) return false; for (const t of [.2, .6, 1]) { const X = p[0] + N[0] * t - s.x, Z = p[2] + N[1] * t - s.z, a = X * s.d[0] + Z * s.d[1], l = Math.abs(X * s.d[1] - Z * s.d[0]); if (a > -.05 && a < s.run + .15 && l < s.w / 2 + .42) return true; } return false; })
      || PH.boxes.some(b => { if (b[4] > y - .1 || b[5] < y) return false; for (const t of [.42, .95]) { const X = p[0] + N[0] * t, Z = p[2] + N[1] * t; if (X > b[0] - .05 && X < b[2] + .05 && Z > b[1] - .05 && Z < b[3] + .05) return true; } return false; })
      || kept.some(k => { if (Math.abs(k.p[1] - p[1]) > .5 || Math.abs(k.p[0] - p[0]) > 2.2 || Math.abs(k.p[2] - p[2]) > 2.2) return false; for (const t of [.3, .65, 1]) for (const v of [.3, .65, 1]) if (Math.hypot(p[0] + N[0] * t - k.p[0] - k.n[0] * v, p[2] + N[1] * t - k.p[2] - k.n[1] * v) < .52) return true; return false; });
    if (bad) { drop++; continue; } kept.push(c); for (const s of ['chi', 'chiM', 'chiF']) if (SC[s]) put(s, [p[0] + N[0] * .12, y, p[2] + N[1] * .12], [N[1] * big, 0, -N[0] * big], [0, big, 0], [N[0] * big, 0, N[1] * big], c.layer); }
  GG.railStat = { rails: RAILS.length, chi: kept.length, drop }; RAILS.length = STEPS.length = 0;
};

/* ---------- 台基 ---------- */
/* 須彌座分層：[下緣, 上緣, 下緣外伸, 上緣外伸, 雕刻列] */
const XU = GG.XUMI = { L: [[0, .13, .16, .16], [.13, .25, .14, -.05, 'dn'], [.25, .31, -.06, -.06], [.31, .66, -.15, -.15, 'ws'], [.66, .73, -.06, -.06], [.73, .87, -.05, .11, 'up'], [.87, 1, .13, .13]], up: [346 / 512, 510 / 512], dn: [194 / 512, 350 / 512], ws: [2 / 512, 190 / 512] };
XU.up = [354 / 512, 1 - 2 / 512]; XU.dn = [194 / 512, 350 / 512]; XU.ws = [2 / 512, 190 / 512];
/* 沿牆長 len 的橫向 uv：花紋取整、居中 */
GG.carveU = (kind, len, hh) => { if (kind === 'ws') { const U = hh * 5.33, n = len / U; if (len > U * 3) { const k = Math.max(1, Math.round(n)); return [0, k]; } return [.5 - n / 2, .5 + n / 2]; } return [0, Math.max(1, Math.round(len / (hh * .86))) / 8]; };
/* 矩形須彌座四面；k 為外伸縮放 */
GG.xumi = function (B, x, z, h, k, o) {
  o = o || {}; const m = C(o.col || 0xefece4), md = C(o.dk || 0xdcd7cb), L = o.L || XU.L, mc = o.mc && GG.M[o.mc] ? o.mc : o.mm || 'carve', mm = o.mm || 'marble'; k = k === undefined ? 1 : k;
  L.forEach((l, i) => { const ya = l[0] * h, yb = l[1] * h, a = l[2] * k, b = l[3] * k, s = l[2] < -.1 ? .74 : l[4] === 'dn' ? .86 : 1; for (const [f, X, Z] of [[0, x, z], [1, z, x], [2, x, z], [3, z, x]]) { B.push().rotY(f * Math.PI / 2); const P = [[-X - a, ya, Z + a], [X + a, ya, Z + a], [X + b, yb, Z + b], [-X - b, yb, Z + b]]; if (l[4]) { const u = GG.carveU(l[4], 2 * X, yb - ya), v = XU[l[4]]; B.quad(mc, P[0], P[1], P[2], P[3], [u[0], v[0], u[1], v[1]], m, s); } else B.quad(mm, P[0], P[1], P[2], P[3], [-X, ya, X, yb], l[2] < 0 ? md : m, s); B.pop(); }
    const nx = L[i + 1], e = nx ? nx[2] * k : -.4 * k, y = yb; if (!nx && b > .005 && o.open) { for (const [x0, z0, x1, z1] of [[-x - b, z, x + b, z + b], [-x - b, -z - b, x + b, -z], [-x - b, -z, -x, z], [x, -z, x + b, z]]) B.quad(mm, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [x0, -z1, x1, -z0], m, 1); } /* 頂面只留一圈石邊：中間由臺面鋪石接手，不疊兩層 */
    else if (e < b - .001) B.quad(mm, [-x - b, y, z + b], [x + b, y, z + b], [x + b, y, -z - b], [-x - b, y, -z - b], [0, 0, 2 * x, 2 * z], m, 1); if (i && L[i - 1][3] * k < a - .001) B.quad(mm, [-x - a, ya, -z - a], [x + a, ya, -z - a], [x + a, ya, z + a], [-x - a, ya, z + a], [0, 0, 2 * x, 2 * z], md, .5); });
};
/* 相疊而同高的臺面各錯開幾公釐，免得兩張石面同在一個平面上閃爍 */
const LIDS = []; GG.lidStep = function (B, x0, z0, x1, z1, y, from) {
  const P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(q => B.world(q[0], y, q[1])), X = P.map(q => q[0]), Z = P.map(q => q[2]), r = [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)], Y = P[0][1], N = LIDS.filter(q => Math.abs(q[4] - Y) < .05 && q[0] < r[2] + .1 && q[2] > r[0] - .1 && q[1] < r[3] + .1 && q[3] > r[1] - .1);
  let e = 0; for (let k = 0; k < 8; k++) { e = (from || .004) + k * .006; if (!N.some(q => Math.abs(q[4] - Y - e) < .0045)) break; } LIDS.push([...r, Y + e]); return e;
};
GG.platform = function (B, w, d, h, o) {
  o = o || {}; const m = C(o.col || 0xefece4), top = o.top || 'slab', e0 = GG.lidStep(B, -w / 2, -d / 2, w / 2, d / 2, h), x = w / 2 + e0 - .004, z = d / 2 + e0 - .004, H = h + e0;
  if (h > .85 && o.plain !== true) GG.xumi(B, x, z, H, .72, { col: o.col, open: 1 }); // 須彌座
  else if (h > .3) { const e = Math.min(.16, h * .4); B.box('brick', -x + .03, 0, -z + .03, x - .03, H - e, z - .03, C(0xd9d5cc), { f: 'nsew' }); B.box('marble', -x, H - e, -z, x, H, z, m, { f: 'nsewb' }); }
  else B.box('marble', -x, 0, -z, x, H, z, m, { f: 'nsew' });
  B.quad(top, [-x, H, z], [x, H, z], [x, H, -z], [-x, H, -z], [0, 0, w, d], C(o.topCol || 0xffffff), o.topSky === undefined ? 1 : o.topSky);
  if (o.phys !== false) { GG.floor(B, -x, -z, x, z, h); if (h > .62) GG.solid(B, -x, -z, x, z, 0, h - .05, 1); } return e0;
};

/* ---------- 踏跺：從 z=0（高 h）向 +z 下行至 y=0 ---------- */
/* 先登記，全城蓋完才由 settleSteps 落位：此時知道前方有沒有別的房屋、宮牆、水缸 */
const TREADS = [];
GG.stairs = function (B, cx, z, w, h, o) {
  o = o || {}; const n = Math.max(1, Math.round(h / (o.riser || .155))), tr = o.tread || .33;
  TREADS.push({ M: B.M.slice(), ck: B.ck, layer: B.layer, lod: B.lod, cx, z, w, h, o, n, tr }); return n * tr;
};
GG.settleSteps = function (B) {
  const G = new Map(), S = 16, cell = (a, b) => a + ',' + b; for (const b of PH.boxes) { if (b[5] - b[4] < .9 || Math.min(b[2] - b[0], b[3] - b[1]) < .19) continue; for (let i = Math.floor(b[0] / S); i <= Math.floor(b[2] / S); i++) for (let j = Math.floor(b[1] / S); j <= Math.floor(b[3] / S); j++) { const k = cell(i, j); (G.get(k) || G.set(k, []).get(k)).push(b); } }
  const F = new Map(); for (const f of PH.floors) { if (f[2] - f[0] > 160 || f[3] - f[1] > 160) continue; for (let i = Math.floor(f[0] / S); i <= Math.floor(f[2] / S); i++) for (let j = Math.floor(f[1] / S); j <= Math.floor(f[3] / S); j++) { const k = cell(i, j); (F.get(k) || F.set(k, []).get(k)).push(f); } }
  const stat = GG.stepStat = { n: 0, short: 0, shift: 0, none: 0, forced: [], list: [] };
  for (const q of TREADS) {
    const o = q.o, y0 = o.y0 || 0, low = q.h < .5, room = low ? .3 : .02, W = q.w, need = q.n * q.tr; B.M = q.M.slice(); B.ck = q.ck; B.layer = q.layer; B.lod = q.lod; B.lastKey = ''; stat.n++;
    /* 每隔 .1 公尺量一次：往前走多遠會碰到實體 */
    const gap = (x, far) => { for (let d = .06; d < far; d += .06) { const t = Math.min(1, d / need), p = B.world(q.cx + x, y0 + q.h * (1 - t), q.z + d), k = cell(Math.floor(p[0] / S), Math.floor(p[2] / S)), y1 = p[1] - q.h * (1 - t);
      if (d < need && (F.get(k) || []).some(f => p[0] > f[0] && p[0] < f[2] && p[2] > f[1] && p[2] < f[3] && f[4] > y1 + .12 && f[4] < y1 + 2.5)) return d - .06 + room; // 鄰房臺基
      if ((G.get(k) || []).some(b => p[0] > b[0] - .03 && p[0] < b[2] + .03 && p[2] > b[1] - .03 && p[2] < b[3] + .03 && p[1] + 1.5 > b[4] && p[1] + .25 < b[5])) return d - .06; } return far; };
    const far = need + (low ? .36 : .06), at = {}, g = i => at[i] === undefined ? at[i] = gap(i / 10, far) : at[i], hw = Math.round(W * 5); let min = 1e9; for (let i = -hw; i <= hw; i++) min = Math.min(min, g(i));
    let w = W, cx = q.cx, tr = q.tr, ok = min >= need + room;
    if (!ok) { const m = (min - room) / q.n; if (m >= (low ? .25 : .21)) { tr = Math.min(q.tr, Math.floor(m * 200) / 200); ok = true; stat.short++; } }
    if (!ok) { // 讓到旁邊或收窄
      const L = o.span || [-W / 2, W / 2], E = o.span ? W * .4 + .9 : 0, a = Math.ceil(Math.max(L[0] - q.cx, -W / 2 - E) * 10), b = Math.floor(Math.min(L[1] - q.cx, W / 2 + E) * 10); let best = null;
      for (const f of [1, .85]) { for (let i = a; i <= b; i++) { if (g(i) < need * f + room) continue; let k = i; while (k < b && g(k + 1) >= need * f + room) k++; const len = (k - i) / 10 - .08, v = Math.min(W, len); if (v >= Math.max(1, Math.min(1.8, W * .45))) { const lo = i / 10 + .04 + v / 2, hi = k / 10 - .04 - v / 2, c = Math.max(lo, Math.min(hi, 0)), sc = v - Math.abs(c) * .6; if (!best || sc > best.sc) best = { sc, v, c, f }; } i = k; } if (best) break; }
      if (best) { w = best.v; cx = q.cx + best.c; tr = q.tr * best.f; ok = true; stat.shift++; }
    }
    if (!ok) { if (low) { stat.none++; continue; } stat.forced.push(B.world(q.cx, 0, q.z).map(v => +v.toFixed(1)).join()); } // 台基不及一步高，跨得上去
    const A = B.world(cx, y0, q.z), C1 = B.world(cx, y0, q.z + 1); stat.list.push([A[0], A[1], A[2], C1[0] - A[0], C1[2] - A[2], w, q.h, q.n * tr]);
    lay1(B, cx, q.z, w, q.h, Object.assign({}, o, { tread: tr }));
  }
  B.M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; B.layer = ''; B.lod = 0; B.lastKey = ''; TREADS.length = 0;
};
const lay1 = function (B, cx, z, w, h, o) {
  const st = o.riser || .155, n = Math.max(1, Math.round(h / st)), tr = o.tread || .33, run = n * tr, y0 = o.y0 || 0, m = C(0xe2ded4), s = C(0xeeebe2), cd = o.cheek === undefined ? .32 : o.cheek;
  B.push().move(cx, y0, z);
  const seg = (x0, x1) => { for (let i = 0; i < n; i++) { const y = h - (i + 1) * h / n, end = i === n - 1, yt = y + (end ? .018 : .002), z0 = i ? i * tr : -.012, z1 = (i + 1) * tr; B.quad('marble', [x0, y, z0], [x1, y, z0], [x1, y + h / n, z0], [x0, y + h / n, z0], [x0, 0, x1, .15], m, .9); B.quad('slab', [x0, yt, z1], [x1, yt, z1], [x1, yt, z0], [x0, yt, z0], [x0, 0, x1, tr], C(0xf0ece2)); if (end) B.quad('marble', [x0, y, z1], [x1, y, z1], [x1, yt, z1], [x0, yt, z1], [x0, 0, x1, .02], m, .9); } };
  const slope = (x0, x1, mat, col, t) => { t = t || .06; const rr = Math.hypot(run, h) / (x1 - x0) / 3, uv = mat === 'relief' ? [0, 0, 1, GG.T.photo || GG.T.gcol ? (rr > 1 && rr < 1.6 ? 1 : rr) : o.relRep || 1] : [0, 0, x1 - x0, run]; B.quad(mat, [x0, t, run], [x1, t, run], [x1, h + t, 0], [x0, h + t, 0], uv, col); B.quad('marble', [x0, 0, run], [x1, 0, run], [x1, t, run], [x0, t, run], [0, 0, 1, .1], s); for (const e of [[x0, -1], [x1, 1]]) { const a = [e[0], 0, run], b = [e[0], 0, 0], c = [e[0], h + t, 0], d = [e[0], t, run]; e[1] > 0 ? B.quad('marble', a, b, c, d, [0, 0, run, h], s) : B.quad('marble', b, a, d, c, [0, 0, run, h], s); } };
  const hw = w / 2;
  if (o.dragon) { const dw = o.dragon / 2; seg(-hw + cd, -dw - .12); seg(dw + .12, hw - cd); slope(-dw, dw, 'relief', C(0xffffff), .1); B.box('marble', -dw - .12, h - .4, -.45, dw + .12, h + .022, .02, s, { f: 'st' }); B.quad('marble', [dw, h, 0], [-dw, h, 0], [-dw, h + .1, 0], [dw, h + .1, 0], [0, 0, dw * 2, .1], s); }
  else if (o.ramp) slope(-hw + cd, hw - cd, 'slab', C(0xd0ccc2), .01);
  else seg(-hw + cd, hw - cd);
  if (cd > 0) for (const e of [-1, 1]) { const a = e * hw, b = e * (hw - cd); slope(Math.min(a, b), Math.max(a, b), 'marble', s, .05); }
  { const a = B.world(0, 0, 0), b = B.world(0, 0, 1); STEPS.push({ x: a[0], y: a[1], z: a[2], d: unit(a, b), w, h, run, r: Math.hypot(w / 2, run) + 1.8 }); }
  if (o.rail) for (const e of [-1, 1]) { const X = e * (hw - cd / 2), q = Math.min(.8, run * .42), f = B.world(X, 0, run); GG.rail(B, [[X, h + .05, 0], [X, .05 + h * q / run, run - q]], 0, { sp: 1.45, side: e, stair: true, drum: q, foot: f[1] }); }
  if (o.phys !== false) { GG.ramp(B, -hw, -.1, hw, run + .1, h, 0); if (h > .7) { } }
  B.pop(); return run;
};

/* 開間位置：明間最寬、梢盡間遞減 */
GG.bays = function (W, n, k) {
  if (n <= 1) return [-W / 2, W / 2]; const c = (n - 1) / 2, w = []; k = k === undefined ? 1 : k; for (let i = 0; i < n; i++) { const d = Math.abs(i - c) / Math.max(1, c); w.push(1 + k * (d < .01 ? .32 : .16 * (1 - d) - .10 * (d > .99 ? 1.6 : 0))); }
  const s = w.reduce((a, b) => a + b), r = [-W / 2]; for (const q of w) r.push(r[r.length - 1] + q / s * W); return r;
};

const uvOf = n => AT[n].uv;
/* 一間裝修：局部面向 +z，x0..x1，於 z，自 y0 到 y1；兩面可見 */
function infill(B, code, x0, x1, z, y0, y1, o) {
  o = o || {}; const w = x1 - x0, H = y1 - y0, two = o.two, sk = o.sky || .72, wood = C(0x86241b);
  const face = (n, a, b, ya, yb, col) => { const u = uvOf(n); B.quad('atlas', [a, ya, z], [b, ya, z], [b, yb, z], [a, yb, z], u, col || WHITE, [sk, sk, sk * .82, sk * .82]); if (two) B.quad('atlas', [b, ya, z - .1], [a, ya, z - .1], [a, yb, z - .1], [b, yb, z - .1], u, GG.mul(WHITE, .8), .34); const lf = { DOOR4: ['leafD', 4], WIN4: ['leafW', 4], TRANS: ['leafT', 3] }[n]; if (lf) GG.leaves(B, lf[0], lf[1], a, b, ya, yb, z, two); };
  const fr = (a, b, ya, yb, t, k, c) => B.box('paint', a, ya, z - (k || .14), b, yb, z + (t || .07), c || wood, { sky: sk * .92 });
  /* 四抹隔扇：大殿用龍紋裙板；其餘用如意雲頭，園林軒館格心作燈籠框 */
  const K0 = 42 / 640, K1 = 236 / 640, doors = (a, b, ya, yb, nl) => { if (o.major) return face('DOOR4', a, b, ya, yb); const u = uvOf('DOOR4'), hh = yb - ya, H0 = ya + hh * K0, H1 = ya + hh * K1, V = t => lerp(u[1], u[3], t), sd = (p, q, c, d, uv, s) => { B.quad('atlas', [p, c, z], [q, c, z], [q, d, z], [p, d, z], uv, WHITE, [s, s, s * .82, s * .82]); if (two) B.quad('atlas', [q, c, z - .1], [p, c, z - .1], [p, d, z - .1], [q, d, z - .1], uv, GG.mul(WHITE, .8), .34); };
    sd(a, b, ya, H0, [u[0], V(0), u[2], V(K0)], sk); const L = o.lat, r = uvOf('RUYI'), g = uvOf('DENG'), K2 = 282 / 640, H2 = ya + hh * K2; for (let i = 0; i < 4; i++) { const p = lerp(a, b, i / 4), q = lerp(a, b, (i + 1) / 4); sd(p, q, H0, H1, r, sk); if (L) sd(p, q, H2, yb, g, sk); } sd(a, b, H1, L ? H2 : yb, [u[0], V(K1), u[2], L ? V(K2) : u[3]], sk);
    if (!L) GG.leaves(B, 'leafD', 4, a, b, ya, yb, z, two); else GG.leaves(B, 'leafL', 4, a, b, H2, yb, z, two); };
  if (code === 'o') return;
  if (code === 'q' || code === 'Q') { // 牆上開小窗：庫房、後檐；Q 為上下兩排
    infill(B, 'b', x0, x1, z, y0, y1, o); if (x1 - x0 < 1.8) return; const wl = o.wm || o.wf, c = (x0 + x1) / 2, w = Math.min(code === 'Q' ? 1.25 : 1.5, (x1 - x0) * .42) / 2, k = wl ? C(0xdedad0) : C(0xa8362a), f = z + .05, e = z + .13, H = y1 - y0, m = wl ? 'marble' : 'paint';
    for (const [a, b] of code === 'Q' ? [[y0 + H * .14, y0 + H * .42], [y0 + H * .58, y0 + H * .88]] : [[y0 + H * .42, Math.min(y1 - .3, y0 + H * .42 + 1.25)]]) { B.box(m, c - w - .12, a - .12, f - .1, c + w + .12, a, e + .03, k, { f: 'nstbew' }); B.box(m, c - w - .12, b, f - .1, c + w + .12, b + .12, e, k, { f: 'nstbew' }); for (const s of [-1, 1]) B.box(m, c + s * (w + .06) - .06, a, f - .1, c + s * (w + .06) + .06, b, e, k, { f: 'sew' });
      B.quad('atlas', [c - w, a, f], [c + w, a, f], [c + w, b, f], [c - w, b, f], uvOf('TRANS'), wl ? C(0x5a5650) : WHITE, .7); }
    return; }
  if (code === 'b' || code === 's' || code === 'r') { // 磚牆／紅牆
    const lo = code === 'r' ? 0 : o.lo || Math.min(1.15, H * .3), t = o.wt || .34;
    if (lo) B.box('brick', x0, y0, z - t, x1, y0 + lo, z + .06, C(0xffffff), { f: two ? 'nstew' : o.cap ? 'stew' : 'st', sky: .85 });
    B.box(o.wm || 'plaster', x0, y0 + lo, z - t, x1, y1, z, o.wm ? C(0xe6e4e0) : C(GG.COL.wall), { f: two ? 'nsew' : o.cap ? 'sew' : 's', sky: .78 }); return;
  }
  const thr = .16;
  if (code === 'd' || code === 'D' || code === 'x') {
    const top = Math.min(y1, y0 + thr + Math.max(2.4, Math.min(H * .84, w * .92))), hasT = y1 - top > .45, yb = hasT ? top : y1 - .08;
    fr(x0, x1, y0, y0 + thr, .12); fr(x0, x1, yb, yb + .14); fr(x0, x0 + .12, y0, y1); fr(x1 - .12, x1, y0, y1);
    if (code === 'x') { // 開啟：四扇內折
      const lw = (w - .24) / 4, u = uvOf('DOOR4'), du = (u[2] - u[0]) / 4; for (const [px, sg, k] of [[x0 + .14, 1, 0], [x0 + .14 + .07, 1, 1], [x1 - .14, -1, 3], [x1 - .14 - .07, -1, 2]]) { const a = [px, y0 + .02, z - .15], b = [px, y0 + .02, z - .15 - lw], uv = [u[0] + du * k, u[1], u[0] + du * (k + 1), u[3]]; const pr = (c, d, uw) => { const P = [a[0], c, a[2]], Q = [b[0], c, b[2]], S = [b[0], d, b[2]], T = [a[0], d, a[2]]; B.quad('atlas', P, Q, S, T, uw, WHITE, .4); B.quad('atlas', Q, P, T, S, uw, WHITE, .4); };
        if (o.major) pr(a[1], yb, uv); else { const h2 = yb - a[1], V = t => lerp(uv[1], uv[3], t); pr(a[1], a[1] + h2 * K0, [uv[0], uv[1], uv[2], V(K0)]); pr(a[1] + h2 * K0, a[1] + h2 * K1, uvOf('RUYI')); pr(a[1] + h2 * K1, yb, [uv[0], V(K1), uv[2], uv[3]]); } if (GG.SC.leafD) { const hh = yb - a[1]; inst(B, 'leafD', a[0], a[1], a[2], [0, 0, -lw], [0, hh, 0], [1, 0, 0]); inst(B, 'leafD', b[0], b[1], b[2], [0, 0, lw], [0, hh, 0], [-1, 0, 0]); } }
    } else doors(x0 + .12, x1 - .12, y0 + thr, yb);
    if (hasT) face('TRANS', x0 + .12, x1 - .12, yb + .14, y1);
  } else if (o.rev && (code === 'g' || code === 'G')) { // 後檐的門：正面仍朝前
    B.push().move((x0 + x1) / 2, 0, z).rotY(Math.PI); infill(B, code, -w / 2, w / 2, 0, y0, y1, Object.assign({}, o, { rev: false })); B.pop();
  } else if (code === 'g' || code === 'G') { // 實榻大門
    const top = Math.min(y1, y0 + Math.max(3, H * .82)), m = (x0 + x1) / 2, jw = Math.max(.25, (w - Math.min(w, (top - y0) * 1.15)) / 2);
    const a = x0 + jw, b = x1 - jw, pw = Math.min(.15, jw * .3), hh = Math.min(.2, (y1 - top) * .4);
    /* 餘塞板與走馬板：外抱框、內門框、腰枋，板心內凹 */
    const pan = C(0x701c14), bead = (a, b, c, d) => { if (d - c < .1 || b - a < .1) return; const e = .035, w = .014; for (const f of [[a + e, c + e, b - e, c + e + w], [a + e, d - e - w, b - e, d - e], [a + e, c + e, a + e + w, d - e], [b - e - w, c + e, b - e, d - e]]) B.box('gold', f[0], f[1], z - .05 - w, f[2], f[3], z + .01 + w, C(0xd9a040), { f: 'nsewtb', sky: sk * .8 }); };
    if (jw < .5) { fr(x0, a, y0, y1, .1); fr(b, x1, y0, y1, .1); } else for (const [p, q] of [[x0, a], [b, x1]]) { fr(p, p + pw, y0, y1, .1); fr(q - pw, q, y0, y1, .1); const Y = [0, .40, .47, 1].map(t => lerp(y0, top - .12, t)).concat(y1), u = p + pw, v = q - pw; fr(u, v, y0, y1, .01, .05, pan); for (let i = 0; i < 4; i++) { fr(u, v, Y[i], Y[i] + .12, .08, .12); bead(u, v, Y[i] + .12, Y[i + 1]); } }
    if (y1 - top < .5) fr(a, b, top, y1, .1); else { fr(a, b, top, top + hh, .1); fr(a, b, y1 - .1, y1, .1); fr(a, b, top + hh, y1 - .1, .01, .05, pan); bead(a, b, top + hh, y1 - .1); }
    if (code === 'g') { fr(a, b, y0, y0 + .2, .14); GG.gateLeaf(B, [a, y0 + .2, z - .01], 1, 0, m - a - .004, top - y0 - .2, 1); GG.gateLeaf(B, [m + .004, y0 + .2, z - .01], 1, 0, b - m - .004, top - y0 - .2, -1); }
    else { const lw = m - a; for (const s of [-1, 1]) GG.gateLeaf(B, [(s < 0 ? a - .004 : b + .004) - s * GG.GATE.T * lw, y0 + .05, s < 0 ? z - .1 : z - .1 - lw], 0, s, lw, top - y0 - .07, -s);
      GG.solid(B, x0, z - .14, a, z + .1, y0, y1); GG.solid(B, b, z - .14, x1, z + .1, y0, y1); GG.solid(B, a, z - .1 - lw, a + .16, z, y0, y1); GG.solid(B, b - .16, z - .1 - lw, b, z, y0, y1); }
    if (y1 - top > .34 && b - a > 1.8) GG.gatePegs(B, m, top + (y1 - top < .5 ? (y1 - top) / 2 : hh / 2), z + .10, b - a, Math.min(.13, (y1 - top) * .30), 1);
  } else if (code === 'j') { // 一碼三箭直欞窗：直條通高，上中下三組橫串
    if (o.sl) { fr(x0, x1, y1 - .1, y1, .1); face('TRANS', x0 + .1, x1 - .1, y1 - .72, y1 - .1); fr(x0, x0 + .16, y1 - .72, y1, .09); fr(x1 - .16, x1, y1 - .72, y1, .09); y1 -= .72; }
    const ys = y0 + (o.sl || Math.min(1.25, H * .28)), yb = y1 - .12, nL = Math.max(2, Math.round(w / 2.4)), u = (w - .36) / nL, R1 = C(0x94301f), bk = C(0x4d1a13);
    B.box('brick', x0, y0, z - .2, x1, ys - .12, z + .04, C(0xffffff), { f: 's', sky: sk }); fr(x0, x1, ys - .12, ys, .13); fr(x0, x1, yb, y1, .09); fr(x0, x0 + .16, ys, y1, .09); fr(x1 - .16, x1, ys, y1, .09);
    B.quad('paint', [x0 + .16, ys, z - .07], [x1 - .16, ys, z - .07], [x1 - .16, yb, z - .07], [x0 + .16, yb, z - .07], [0, 0, 1, 1], bk, sk * .8);
    for (let i = 0; i < nL; i++) { const a = x0 + .18 + i * u + .02, b = a + u - .04, hh = yb - ys; for (const [p, q, c, d] of [[a, a + .09, ys, yb], [b - .09, b, ys, yb], [a + .09, b - .09, ys, ys + .1], [a + .09, b - .09, yb - .1, yb]]) fr(p, q, c, d, .03, .08, R1);
      for (const t of [.09, .125, .16, .47, .505, .54, .84, .875, .91]) B.box('paint', a + .09, ys + hh * t - .014, z - .05, b - .09, ys + hh * t + .014, z - .012, R1, { f: 'stb', sky: sk }); const ld = B.lod; B.lod = 1; B.lastKey = ''; const m = Math.round((b - a - .18) / .115); for (let k = 1; k < m; k++) { const x = a + .09 + (b - a - .18) * k / m; B.box('paint', x - .018, ys + .1, z - .06, x + .018, yb - .1, z - .02, R1, { f: 'sew', sky: sk }); } B.lod = ld; B.lastKey = ''; }
  } else if (code === 'J') { // 滿洲式正門：直欞窗間偏開一扇窄板門
    const m = (x0 + x1) / 2, dw = Math.min(.92, w * .2), top = Math.min(y1 - .5, y0 + 2.55), lf = C(0x9c2a1c), kb = C(0xdba33c); const c = o.jw || 'Z'; infill(B, c, x0, m - dw - .02, z, y0, y1, o); infill(B, c, m + dw + .02, x1, z, y0, y1, o);
    fr(m - dw - .10, m - dw + .06, y0, y1, .12); fr(m + dw - .06, m + dw + .10, y0, y1, .12); fr(m - dw, m + dw, top, top + .14, .12); fr(m - dw, m + dw, y0, y0 + .16, .12); fr(m - dw, m + dw, y1 - .1, y1, .1); face('TRANS', m - dw + .06, m + dw - .06, top + .14, y1 - .1);
    for (const s of [-1, 1]) { const p = s < 0 ? m - dw + .06 : m + .006, q = s < 0 ? m - .006 : m + dw - .06; B.box('paint', p, y0 + .16, z - .12, q, top, z - .01, lf, { f: 's', sky: sk }); const ld = B.lod; B.lod = 1; B.lastKey = ''; for (const f of [[p + .05, y0 + .24, p + .075, top - .08], [q - .075, y0 + .24, q - .05, top - .08], [p + .05, y0 + .24, q - .05, y0 + .265], [p + .05, top - .105, q - .05, top - .08]]) B.box('gold', f[0], f[1], z - .012, f[2], f[3], z + .004, kb, { f: 'sewtb', sky: sk }); B.lod = ld; B.lastKey = ''; B.push().move(m + s * .13, y0 + 1.32, z).rotX(Math.PI / 2); B.lathe('gold', 0, 0, 0, [[.075, 0], [.075, .012], [.05, .03], [.02, .036], [0, .036]], 14, kb); B.pop(); }
  } else if (code === 'p') { // 素板門：兩側餘塞板、上走馬板，門扇無釘
    const top = y1 - Math.min(.75, H * .17), m = (x0 + x1) / 2, dw = Math.min(w * .29, 1.75), a = m - dw, b = m + dw, pan = C(0x7a2018), lf = C(0x8f2a1d);
    fr(x0, x1, y0, y1, -.05, .2, pan); fr(x0, x1, y0, y0 + .2, .12); fr(x0, x1, top, top + .22, .1); fr(x0, x1, y1 - .12, y1, .08);
    for (const [p, q] of [[x0, a], [b, x1]]) { fr(p, p + .18, y0 + .2, y1, .1); fr(q - .18, q, y0 + .2, y1, .1); for (const t of [.34, .42]) fr(p + .18, q - .18, y0 + (top - y0) * t, y0 + (top - y0) * t + .12, .06); }
    for (const g of [-1, 1]) { const p = g < 0 ? a : m + .006, q = g < 0 ? m - .006 : b; B.box('paint', p, y0 + .2, z - .12, q, top, z - .01, lf, { f: 's', sky: sk }); const ld = B.lod; B.lod = 1; B.lastKey = ''; for (let k = 1; k < 6; k++) { const x = lerp(p, q, k / 6); B.box('paint', x - .006, y0 + .24, z - .02, x + .006, top - .04, z - .004, C(0x4a140e), { f: 's', sky: sk }); } for (const t of [.12, .37, .63, .88]) B.box('paint', p + .05, lerp(y0 + .2, top, t) - .05, z - .02, q - .05, lerp(y0 + .2, top, t) + .05, z + .03, C(0x82261a), { f: 'sewtb', sky: sk }); B.lod = ld; B.lastKey = ''; }
    if (b - a > 1.8) GG.gatePegs(B, m, top + .11, z + .10, b - a, .12, 1);
  } else { // 窗：檻牆＋檻窗／支摘／直櫺
    const sh = o.sl || Math.min(1.05, H * .3), ys = y0 + sh, top = Math.min(y1, ys + Math.max(1.5, H * (o.sl ? .68 : .52))), hasT = code !== 'z' && (code !== 'Z' || o.sl) && code !== 'h' && y1 - top > .45, yb = hasT ? top : y1 - .06;
    if (o.major && !o.sl) face('SILL', x0, x1, y0, ys - .08); else { B.box('brick', x0, y0, z - .2, x1, ys - .08, z + .03, C(0xffffff), { f: 's', sky: sk }); if (two) B.box('brick', x0, y0, z - .24, x1, ys - .08, z - .1, C(0xffffff), { f: 'n', sky: .3 }); }
    fr(x0, x1, ys - .1, ys, .1); fr(x0, x1, yb, yb + .12); fr(x0, x0 + .1, ys, y1); fr(x1 - .1, x1, ys, y1);
    if (code === 'L') { const g = uvOf('DENG'), a = x0 + .1, c = x1 - .1, n = Math.max(2, Math.round((c - a) / .85)), yt = y1 - .06; for (let i = 0; i < n; i++) { const p = lerp(a, c, i / n), q = lerp(a, c, (i + 1) / n); B.quad('atlas', [p, ys, z], [q, ys, z], [q, yb, z], [p, yb, z], g, WHITE, [sk, sk, sk * .82, sk * .82]); if (two) B.quad('atlas', [q, ys, z - .1], [p, ys, z - .1], [p, yb, z - .1], [q, yb, z - .1], g, GG.mul(WHITE, .8), .34); } GG.leaves(B, 'leafL', n, a, c, ys, yb, z, two); }
    else face(code === 'z' ? 'WINZ' : code === 'Z' ? 'ZHI' : code === 'h' ? 'GRID' : code === 'k' ? 'BUNKER' : 'WIN4', x0 + .1, x1 - .1, ys, yb);
    if (code === 'Z' || code === 'h') { const ld = B.lod; B.lod = 1; B.lastKey = ''; const W0 = x1 - x0 - .2, hh = yb - ys, fr2 = (a, b, c, d, t) => B.box('paint', a, c, z - .02, b, d, z + t, C(0x8a2519), { f: 'sewtb', sky: sk }); for (let k = 0; k <= 3; k++) { const x = x0 + .1 + W0 * k / 3, e = .055; fr2(x - e, x + e, ys, yb, .055); } if (code === 'Z') fr2(x0 + .1, x1 - .1, ys + hh * .47, ys + hh * .53, .05); fr2(x0 + .1, x1 - .1, ys, ys + .07, .05); fr2(x0 + .1, x1 - .1, yb - .07, yb, .05); B.lod = ld; B.lastKey = ''; } if (hasT) face('TRANS', x0 + .1, x1 - .1, yb + .12, y1);
  }
}
GG.infill = infill;

/* 柱 */
const tmpK = new THREE.Color();
function column(B, x, z, y0, y1, r, o) {
  o = o || {}; const hd = GG.Q && GG.Q.taa, seg = o.major ? (hd ? 30 : 14) : r < .2 ? (hd ? 10 : 6) : hd ? 16 : 8, bh = o.bh || 0, sk = o.sky || .8;
  B.cyl('paint', x, y0, y1 - bh, z, r, seg, C(o.col || GG.COL.column), { sky: sk, sky1: sk * .72 });
  if (bh) { const ld = B.lod; if (o.lite) { B.lod = 1; B.lastKey = ''; } const u = uvOf('COLHEAD'); B.cyl('atlas', x, y1 - bh, y1, z, r * 1.01, seg, WHITE, { u0: u[0], u1: u[2], v0: u[1], v1: u[3], sky: .55 }); if (o.lite) { B.lod = ld; B.lastKey = ''; } }
  if (o.nb) return; if (GG.SC.colb) inst(B, 'colb', x, y0, z, [r, 0, 0], [0, Math.max(r, .34), 0], [0, 0, r], tmpK.setScalar(clamp(.44 + (sk - .4) * 1.25, .44, 1))); // 古鏡柱礎，殿內較暗
  else if (o.major) B.lathe('marble', x, y0, z, [[r * 1.5, 0], [r * 1.46, .05], [r * 1.12, .12]], seg, C(0xd8d2c4), { sky: .85 });
}
GG.column = column;

/* 四面排布：對每面 fn(面序, 長, 半深) */
function sides(B, W, D, fn) { [[0, W, D / 2], [Math.PI, W, D / 2], [Math.PI / 2, D, W / 2], [-Math.PI / 2, D, W / 2]].forEach((q, i) => { B.push().rotY(q[0]); fn(i, q[1], q[2]); B.pop(); }); }
GG.sides = sides;

/* 一圈額枋＋斗栱（柱中心線 W×D，柱頂高 y） */
function entablature(B, W, D, y, o) {
  const bh = o.bh, dg = o.dg, nm = o.beam || 'XUAN', t0 = o.major ? .24 : o.r ? clamp(o.r * .8, .09, .15) : .15, t = Math.abs(t0 - .12) < .012 ? .135 : t0, faces = o.faces || [0, 1, 2, 3];
  sides(B, W, D, (i, L, hd) => {
    if (faces.indexOf(i) < 0) return; const ti = t - (o.major ? .008 : i < 2 ? .016 : .03), xs = i < 2 ? o.xs : o.zs, n = xs.length - 1; if (bh > 0) for (let k = 0; k < n; k++) {
      const u = uvOf(nm + ((k + Math.floor(n / 2) + (n & 1 ? 0 : 0)) & 1 ? '_B' : '_A')), a = xs[k], b = xs[k + 1], w = b - a; let uu = u; const asp = w / bh, full = 5.33; if (asp < full * .75) { const cut = (u[2] - u[0]) * .5 * Math.max(0, 1 - Math.max(.45, asp / full)); }
      const A = k ? a : a - t, E = k === n - 1 ? b + t : b; B.quad('atlas', [A, y - bh, hd + t], [E, y - bh, hd + t], [E, y, hd + t], [A, y, hd + t], uu, WHITE, [.7, .7, .5, .5]); if (o.two) B.quad('atlas', [b, y - bh, hd - ti], [a, y - bh, hd - ti], [a, y, hd - ti], [b, y, hd - ti], uu, GG.mul(WHITE, .8), .3);
      B.quad('atlas', [a, y - bh, hd - ti], [b, y - bh, hd - ti], [E, y - bh, hd + t], [A, y - bh, hd + t], uvOf('SW_G'), WHITE, .35);
      if (o.queti && (o.quetiF ? o.quetiF.indexOf(i) >= 0 : true)) { const q = uvOf('QUETI'), qw = Math.min(w * .27, 1.5), qh = qw * .42; for (const s of [0, 1]) { const X0 = s ? b - o.r : a + o.r, X1 = s ? X0 - qw : X0 + qw, lo = Math.min(X0, X1), hi = Math.max(X0, X1), uv = s ? [q[2], q[1], q[0], q[3]] : q; B.quad('atlas', [lo, y - bh - qh, hd + .05], [hi, y - bh - qh, hd + .05], [hi, y - bh, hd + .05], [lo, y - bh, hd + .05], uv, WHITE, .65); B.quad('atlas', [hi, y - bh - qh, hd - .05], [lo, y - bh - qh, hd - .05], [lo, y - bh, hd - .05], [hi, y - bh, hd - .05], [uv[2], uv[1], uv[0], uv[3]], WHITE, .4); } }
    }
    if (!(dg > 0) && o.gap && (i < 2 || !o.flat)) { const z = hd + (bh > 0 ? t : .02) - .012, X = L / 2 + (z - hd), ns = o.flat ? 1 : 8; for (let k = 0; k < ns; k++) { const e = v => X * (v < .5 ? -1 + Math.pow(v * 2, 1.6) : 1 - Math.pow(2 - v * 2, 1.6)), p = e(k / ns), q = e((k + 1) / ns); B.quad('atlas', [p, y - .02, z], [q, y - .02, z], [q, y + o.gap(L / 2 - Math.abs(q)), z], [p, y + o.gap(L / 2 - Math.abs(p)), z], uvOf('SW_G'), GG.mul(WHITE, .5), [.42, .42, .26, .26]); } }
    if (dg > 0 && o.inn) { const u = uvOf('DOUGONG'), n = Math.max(1, Math.round(L / (dg * 6.5))), X = L / 2 - t; for (let k = 0; k < n; k++) { const a = -X + 2 * X * k / n, b = -X + 2 * X * (k + 1) / n; B.quad('atlas', [b, y, hd - t], [a, y, hd - t], [a, y + dg, hd - t], [b, y + dg, hd - t], u, GG.mul(WHITE, .8), .34); B.quad('atlas', [b, y + dg, hd - t], [a, y + dg, hd - t], [a, y + dg + .3, hd - t], [b, y + dg + .3, hd - t], uvOf('SW_G'), GG.mul(WHITE, .5), .3); } } // 無天花的亭子，斗栱裡側也看得到
    if (dg > 0) { // 斗栱帶：遠景貼圖＋近景立體
      const u = uvOf(o.dgt || 'DOUGONG'), sp = o.dsp || dg * .82, cnt = Math.max(2, Math.round(L / sp)), s = L / cnt, nq = o.dgt ? Math.max(2, Math.round(L / (dg * 2.1))) : Math.max(1, Math.round(cnt / 8)), ow = o.d3 || o.dgt ? .04 : dg * .55, gp = x => o.gap ? o.gap(L / 2 - Math.abs(x)) : .12;
      for (let k = 0; k < nq; k++) { const a = -L / 2 + L * k / nq - (k ? 0 : .06), b = -L / 2 + L * (k + 1) / nq + (k === nq - 1 ? .06 : 0); const ea = k === 0 ? ow : 0, eb = k === nq - 1 ? ow : 0; B.quad('atlas', [a, y, hd + .06], [b, y, hd + .06], [b + eb, y + dg, hd + .06 + ow], [a - ea, y + dg, hd + .06 + ow], u, o.d3 ? GG.mul(WHITE, .55) : WHITE, [.5, .5, .36, .36]); { const A = a - ea, E = b + eb, ns = o.gap && nq < 9 ? 4 : o.gap && (k < 2 || k > nq - 3) ? 3 : 1; for (let i = 0; i < ns; i++) { const p = lerp(A, E, i / ns), q = lerp(A, E, (i + 1) / ns), p1 = lerp(a, b, i / ns), q1 = lerp(a, b, (i + 1) / ns); B.quad('atlas', [p, y + dg, hd + .06 + ow], [q, y + dg, hd + .06 + ow], [q1, y + dg + gp(q1), hd + .06], [p1, y + dg + gp(p1), hd + .06], uvOf('SW_G'), GG.mul(WHITE, .5), .3); } } }
      if (o.d3) for (let k = 0; k <= cnt; k++) { if (k === cnt && i > 1) continue; if (k === 0 && i > 1) continue; const x = -L / 2 + k * s; if (o.skipDg && o.skipDg(i, x)) continue; GG.inst(B, (dg >= 1.0 ? 'dg3' : 'dg2') + ((k + i) & 1 ? 'a' : 'b'), x, y, hd + .04, [s * .98, 0, 0], [0, dg, 0], [0, 0, dg * .95]); }
    }
  });
}
GG.entablature = entablature;

/* 徹上明造：四架梁、瓜柱、月梁、檁條，懸山露紅漆博縫板（永和宮、絳雪軒等抱廈） */
function truss(B, t) {
  const { xs, W, D, Z, H, yE, h, dg, r, cc } = t, q = D * .20, und = z => yE + H * GG.roofProfT(t.roof, 1 - Math.abs(z) / Z, cc) - .34, w = Math.max(.13, r * .85), b0 = Math.min(.46, D * .085 + .06), y0 = Math.min(h + dg * .30, und(D / 2 + .12) + .20 - b0), yq = und(q) - .22, G = uvOf('SW_G'), pr = .11, yd = Math.max(y0 + .1, und(D / 2) - .20), hang = t.gov ? t.gov - .1 : 0, cnr = t.roof === 'corner', hipE = t.roof === 'xieshan' || t.roof === 'juanxie' || t.roof === 'cuanjian' || t.roof === 'wudian', A = W / 2 + hang, up = GG.mul(WHITE, .92);
  const bz = (x, y, hh, z, k) => B.box('atlas', x - w * k, y, -z, x + w * k, y + hh, z, up, { full: uvOf(t.bt + (k < 1 ? '_B' : '_A')), f: 'ew', sky: .5 }), cap = (x, y, hh, z, k) => B.box('atlas', x - w * k, y, -z, x + w * k, y + hh, z, WHITE, { full: G, f: 'nsbt', sky: .42 }); // 梁側彩畫、底與端頭刷綠
  for (const x of xs) { bz(x, y0, b0, D / 2 + .12, 1); cap(x, y0, b0, D / 2 + .12, 1); if (cnr || hipE && Math.abs(x) > W / 2 - .05) continue; const y1 = yq - b0 * .78 + .04; if (y1 > y0 + b0) { bz(x, y1, b0 * .78, q + .16, .8); cap(x, y1, b0 * .78, q + .16, .8); for (const s of [-1, 1]) B.box('paint', x - w * .7, y0 + b0, s * q - w * .7, x + w * .7, y1 + .02, s * q + w * .7, C(0x2b5c4a), { f: 'nsew', sky: .45 }); } }
  for (const [z, y] of [[-q, yq + pr], [q, yq + pr], [D / 2, yd], [-D / 2, yd]]) if (!cnr) B.box('atlas', Math.abs(z) < D / 2 - .1 && hipE ? .7 - A : -A, y - pr, z - pr, Math.abs(z) < D / 2 - .1 && hipE ? A - .7 : A, y + pr, z + pr, WHITE, { full: G, f: 'nsbew', sky: .45 });
  if (!cnr) for (const [z, y] of [[-q, yq - .04], [q, yq - .04]]) B.box('atlas', hipE ? .7 - W / 2 : -W / 2, y - .24, z - .045, hipE ? W / 2 - .7 : W / 2, y, z + .045, up, { full: uvOf(t.bt + '_A'), f: 'ns', sky: .45 }); // 檁下隨枋
  if (!t.gov) return; const K = 14, R = C(0x9c2c20), Zg = Z - .06, f = z => yE + H * GG.roofProfT(t.roof, 1 - Math.abs(z) / Z, cc) - .10, bw = Math.min(.50, H * .26);
  for (const s of [-1, 1]) for (let i = 0; i < K; i++) { const za = lerp(-Zg, Zg, i / K), zb = lerp(-Zg, Zg, (i + 1) / K), e = z => bw * (Zg - Math.abs(z) < .3 ? .55 + .45 * (Zg - Math.abs(z)) / .3 : 1), x0 = s * (W / 2 + t.gov - .13), x1 = s * (W / 2 + t.gov - .05), fa = f(za), fb = f(zb), ga = fa - e(za), gb = fb - e(zb), wq = (x, flip) => flip ? B.quad('paint', [x, ga, za], [x, gb, zb], [x, fb, zb], [x, fa, za], [0, 0, 1, 1], R, .8) : B.quad('paint', [x, gb, zb], [x, ga, za], [x, fa, za], [x, fb, zb], [0, 0, 1, 1], R, .8); wq(x1, s < 0); wq(x0, s > 0); s > 0 ? B.quad('paint', [x0, ga, za], [x1, ga, za], [x1, gb, zb], [x0, gb, zb], [0, 0, 1, 1], R, .5) : B.quad('paint', [x1, ga, za], [x0, ga, za], [x0, gb, zb], [x1, gb, zb], [0, 0, 1, 1], R, .5); }
}

/* ================= 殿 ================= */
const ROT = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };
GG.ROT = ROT;
GG.hall = function (B, s) {
  if (s.open && s.front === 'none' && s.n >= 5 && !s.openEnds && /G/.test(s.back || '')) s = Object.assign({}, s, { front: 'wo', ends: 1 }); // 五間以上的宮門：梢間砌檻牆安窗，中間各間敞開
  const n = s.n || 3, W = s.W, D = s.D, ar0 = s.around || s.ring || 0, h = s.h, major = !!s.major, base = s.base || 0, ov = s.ov || 1.2, r = s.r || clamp(h * .046, .11, .5), bh = s.bh === undefined ? h * (major ? .2 : .13) : s.bh, dg = s.dg || 0, ringed = (L, k, kk) => ar0 ? [-L / 2].concat(GG.bays(L - 2 * ar0, Math.max(1, k - 2), kk), [L / 2]) : GG.bays(L, k, kk), xs = s.xs || ringed(W, n, 1), m = s.m || Math.max(ar0 ? 3 : 1, Math.round(D / Math.max(3, W / n))), zs = s.zs || ringed(D, m, .3), around = s.around || 0, porch = s.porch || around, porchB = s.porchB || around, y0 = base;
  const be = s.be === undefined ? ov * .72 : s.be;
  B.begin(s.x, s.z); B.push().move(s.x, s.y || 0, s.z).rotY(ROT[s.face || 's'] || 0);
  { const nm = s.plaque || s.name0, w = B.world(0, base, 0), N = GG.named || (GG.named = {}); if (nm && !(nm in N)) N[nm] = { x: w[0], z: w[2], y: w[1], W, D, porch, face: s.face || 's' }; if (!nm && W > 9 && s.front !== 'none' && !s.eL && !s.eR && w[1] < 9) (GG.fronts || (GG.fronts = [])).push({ x: w[0], z: w[2], y: w[1], W, D, face: s.face || 's' }); } // 名殿座標：陳設依此擺放
  { const w = B.world(0, 0, 0), v = s.face === 'e' || s.face === 'w', X = W + 2 * (s.roof === 'gable' || s.roof === 'juanpeng' ? .4 : ov), Z = D + 2 * ov; (GG.PLAN || (GG.PLAN = [])).push([w[0], w[2], v ? Z : X, v ? X : Z, v ? 1 : 0, s.tile || 'Y', s.trim || '', s.roof || '']);
    if (s.roof !== 'none') { const p = v ? Z : X, q = v ? X : Z, f = v ? D : W, g = v ? W : D, t = w[1] + base + h; (GG.EAVES || (GG.EAVES = [])).push({ x0: w[0] - p / 2, z0: w[2] - q / 2, x1: w[0] + p / 2, z1: w[2] + q / 2, bx0: w[0] - f / 2, bz0: w[2] - g / 2, bx1: w[0] + f / 2, bz1: w[2] + g / 2, hb: t, ye: t + dg - ov * .3, m: /gable|juanpeng|corner|rolls/.test(s.roof) ? 0 : s.major ? .5 : .27 }); } } // 輿圖用：屋頂平面；檐口範圍給院牆收頭用
  const L = B.layer, lay = x => { if (s.parts) { B.layer = s.parts + ':' + x; B.lastKey = ''; } };
  lay('base');
  // 台基與踏跺
  let fl = .012; if (base > 0 && s.platform !== false) { const e = GG.platform(B, W + be * 2, D + be * 2, base, { plain: s.plainBase }); if (s.inside || s.open) fl = GG.lidStep(B, -W / 2, -D / 2, W / 2, D / 2, base, e + .008); }
  const st = s.stairs === undefined ? (base > .2 ? [['s', 0, Math.min(W * .36, xs[Math.ceil(n / 2)] - xs[Math.floor(n / 2) - (n & 1 ? 0 : 1)] + 1)]] : []) : s.stairs;
  if (base > 0) for (const q of st) { const side = q[0] === 'n' ? 1 : q[0] === 'e' ? 2 : q[0] === 'w' ? 3 : 0; B.push().rotY([0, Math.PI, Math.PI / 2, -Math.PI / 2][side]); GG.stairs(B, q[1], (side < 2 ? D : W) / 2 + be, q[2], base, Object.assign({ span: [-(side < 2 ? W : D) / 2, (side < 2 ? W : D) / 2] }, q[3])); B.pop(); }
  if (s.rail && base > .5) { const X = W / 2 + be - .2, Z = D / 2 + be - .2, gaps = { s: [], n: [], e: [], w: [] }; st.forEach(q => gaps[q[0]].push([q[1] - q[2] / 2, q[1] + q[2] / 2])); if (s.gaps) for (const k in s.gaps) gaps[k].push(...s.gaps[k]);
    for (const [k, a, len, dd] of [['s', 0, X, Z], ['n', Math.PI, X, Z], ['e', Math.PI / 2, Z, X], ['w', -Math.PI / 2, Z, X]]) { if (s.railF && s.railF.indexOf(k) < 0) continue; B.push().rotY(a); let c = -len; const g = gaps[k].sort((p, q) => p[0] - q[0]); for (const q of g.concat([[len, len]])) { if (q[0] - c > .6) GG.rail(B, [[c, dd], [q[0], dd]], base, { chi: s.chi, side: -1, skip1: q[0] === len, sp: 1.5 }); c = q[1]; } B.pop(); } }
  B.move(0, y0, 0);
  // 地面
  if (s.inside || s.open) { lay('base'); B.quad(s.open && !s.inside && GG.M.dfloor ? 'dfloor' : 'floor', [-W / 2, fl, D / 2], [W / 2, fl, D / 2], [W / 2, fl, -D / 2], [-W / 2, fl, -D / 2], [0, 0, W, D], WHITE, s.open ? [.6, .6, .6, .6] : [.62, .62, .42, .42]); }
  const gab = s.roof === 'gable' || s.roof === 'juanpeng' || s.roof === 'rolls' && !(s.ro && s.ro.xie), front = s.front || (major ? 'wwd' : 'wd'), back = s.back || 'b', side = s.side || 'b', shan = gab && !s.dbl && !around && !s.xuan && /^[bsr]$/.test(side), gov = s.gov === undefined ? (shan ? Math.max(.34, r + .22) : .34) : s.gov, sw = shan ? Math.max(.12, Math.min(r + .07, gov - .06)) : .12, hx = (around ? W / 2 - around : W / 2);
  // 柱
  lay('cols'); const zP = D / 2 - porch, zB = -D / 2 + porchB, cu = new Set(), put = (x, z, hh, sky, bb) => { const k = x.toFixed(1) + ',' + z.toFixed(1); if (cu.has(k)) return; cu.add(k); if (shan && Math.abs(Math.abs(x) - W / 2) < .02) x -= Math.sign(x) * Math.max(0, r * 1.04 + .015 - sw); /* 山牆內的柱不外露 */ column(B, x, z, 0, hh, r, { major, bh: bb, sky, lite: s.lite, col: s.col, nb: s.nb }); if (s.inside || s.open || Math.abs(z) > D / 2 - .1 && (z > 0 ? porch : porchB)) GG.solid(B, x - r, z - r, x + r, z + r, 0, 3); };
  if (s.columns !== false) {
    for (const x of xs) { put(x, D / 2, h, .85, bh); put(x, -D / 2, h, .85, bh); }
    if (around || s.open || s.sideCols) for (const z of zs) { put(-W / 2, z, h, .85, bh); put(W / 2, z, h, .85, bh); }
    if (porch && !around) for (const x of xs) put(x, zP, h, .6, bh); if (porchB && !around && s.back !== 'none') for (const x of xs) put(x, zB, h, .6, bh);
    if (s.inner) for (const q of s.inner) for (const x of xs) if (Math.abs(x) < W / 2 - .1 && !(q[2] && q[2](x))) put(x, q[0], q[1] || h, .4, bh);
    if (around) { const ax = W / 2 - around, az = D / 2 - around; for (const x of xs) if (Math.abs(x) <= ax + .3) { put(x, az, h, .55, 0); put(x, -az, h, .55, 0); } for (const z of zs) if (Math.abs(z) <= az + .3) { put(ax, z, h, .55, 0); put(-ax, z, h, .55, 0); } }
  }
  // 裝修
  const lite = s.lite && !s.inside, lod = v => { if (lite) { B.lod = v; B.lastKey = ''; } };
  lay('doors'); const codeAt = (str, i, k) => !str ? 'w' : str.length === 1 ? str : str.length === k ? str[i] : str[Math.min(i, k - 1 - i, str.length - 1)];
  const y1 = h - bh, xa = around ? xs.filter(x => Math.abs(x) <= W / 2 - around + .3) : xs, two = !!(s.inside || s.open || s.two), wm = s.wall || null, lat = /L/.test(front + back + side), of = { two, major, wm, wf: s.wf, lat, sl: s.sl, jw: s.jw }, ofB = { two, major, wm, wf: s.wf, lat, rev: true };
  const run = (str, z, flip) => { const k = xa.length - 1; for (let i = 0; i < k; i++) { let a = xa[i], b = xa[i + 1]; const c = codeAt(str, i, k); if (c === 'o') continue; if (flip) { const t = -a; a = -b; b = t; } infill(B, c, a + r * .8, b - r * .8, z, 0, y1, flip ? ofB : of); if (two && c !== 'x' && c !== 'G') GG.solid(B, a, z - .25, b, z + .1, 0, h, 1); } };
  lod(1);
  if (s.front !== 'none') run(front, zP);
  if (s.flush && porch) { // 中間數間退作前廊，梢間門窗推到檐柱
    const k = xa.length - 1, c0 = (k - s.flush) / 2; for (let i = 0; i < k; i++) { if (i >= c0 && i < k - c0) continue; const a = xa[i], b = xa[i + 1]; infill(B, s.flushC || 'w', a + r * .8, b - r * .8, D / 2, 0, y1, of); GG.solid(B, a, zP, b, D / 2 + .1, 0, h, 1); }
    for (const e of [-1, 1]) { const x = e < 0 ? xa[c0] : xa[k - c0]; B.push().rotY(-e * Math.PI / 2); infill(B, 'w', e < 0 ? -D / 2 + r * .8 : zP + r * .8, e < 0 ? -zP - r * .8 : D / 2 - r * .8, e < 0 ? x : -x, 0, y1, of); B.pop(); const X = hx; B.push().rotY(e * Math.PI / 2); infill(B, 'w', e > 0 ? -D / 2 + r * .8 : zP + r * .8, e > 0 ? -zP - r * .8 : D / 2 - r * .8, X, 0, y1, of); B.pop(); }
  }
  if (s.back !== 'none') { B.push().rotY(Math.PI); run(back, -zB, true); B.pop(); }
  if (s.side !== 'none') for (const a of [1, -1]) { if (a > 0 ? s.eR : s.eL) continue; B.push().rotY(a * Math.PI / 2); const za = shan ? [-D / 2, D / 2] : around ? zs.filter(z => Math.abs(z) <= D / 2 - around + .3) : side === 'b' || side === 's' || side === 'r' ? [zB, zP].map(z => z) : [zB, ...zs.filter(z => z < zP - 1.3 && z > zB + 1.3), zP]; const k = za.length - 1, zl = Math.min(...za.map(z => -z * a)), zh = Math.max(...za.map(z => -z * a)); for (let i = 0; i < k; i++) { const p = -za[i] * a, q = -za[i + 1] * a, lo = Math.min(p, q), hi = Math.max(p, q), c = codeAt(side, i, k); if (c === 'o') continue; const wl = 'bsr'.indexOf(c) >= 0, e0 = wl && lo < zl + .01 ? .08 : 0, e1 = wl && hi > zh - .01 ? .08 : 0; infill(B, c, lo - e0, hi + e1, hx + (side === 'b' || shan ? sw : 0), 0, side.length === 1 && 'bsr'.indexOf(side) >= 0 && !around ? h : y1, wl ? Object.assign({ cap: 1, lo: Math.min(1.15, y1 * .3), wt: shan ? sw + .22 : .34 }, of) : of); if (two && c !== 'x' || shan) GG.solid(B, lo, hx - .25, hi, hx + sw + .02, 0, h, 1); } B.pop(); }
  /* 廊心牆：前後廊兩端的山牆內面，下鹼青磚、上身抹灰；殿宇用黃心綠邊，值房刷紅 */
  if (shan && !two && s.side !== 'none') for (const e of [1, -1]) { if (e > 0 ? s.eR : s.eL) continue; const X = hx - .22, lo = Math.min(1.15, y1 * .3), fine = s.tile !== 'X' && s.tile !== undefined || major; for (const [p, q] of [[zP + .08, D / 2 + .08], [-D / 2 - .08, zB - .08]]) { if (q - p < .3) continue; const w = (mt, c, d, m, n, col, k) => { const x = e * (X - k); e > 0 ? B.quad(mt, [x, m, c], [x, m, d], [x, n, d], [x, n, c], [0, m, d - c, n], col, .62) : B.quad(mt, [x, m, d], [x, m, c], [x, n, c], [x, n, d], [0, m, d - c, n], col, .62); };
    w('brick', p, q, 0, lo, C(0xffffff), 0); w(s.wall || 'plaster', p, q, lo, h, s.wall ? C(0xe6e4e0) : C(GG.COL.wall), 0); if (fine && !s.wall && q - p > .9 && h - lo > 1.4) { const m = .16, a = p + m + r, b = q - m - r; if (b - a > .4) { w('plaster', a, b, lo + .14, y1 - .10, C(0x41705a), .006); w('plaster', a + .07, b - .07, lo + .21, y1 - .17, C(0xd6bf86), .012); } } } }
  if (s.ends) for (const e of [-1, 1]) { // 次、梢間之間的隔牆：下鹼青磚，上身抹黃、綠邊
    const x = e < 0 ? xs[1] : xs[xs.length - 2], t = .13, a = zB + r * .7, b = zP - r * .7, d = Math.min(1.2, y1 * .3); B.box('brick', x - t - .03, 0, a, x + t + .03, d, b, C(0xd4cfc4), { f: 'ewt', sky: .6 }); B.box('plaster', x - t, d, a, x + t, y1, b, C(0x4b7a62), { f: 'ew', sky: .55 }); const k = Math.max(1, Math.round((b - a) / 3)); for (let i = 0; i < k; i++) { const p = lerp(a, b, i / k) + .16, q = lerp(a, b, (i + 1) / k) - .16; B.box('plaster', x - t - .02, d + .16, p, x + t + .02, y1 - .2, q, C(0xd9c691), { f: 'ew', sky: .6 }); }
    GG.solid(B, x - t, zB, x + t, zP, 0, h, 1); }
  if (!two && s.cp > .4 && s.roof === 'corner') { GG.solid(B, -W / 2 + s.cp, -D / 2, hx + .15, zP + .1, 0, h, 1); GG.solid(B, -W / 2, -D / 2 + s.cp, hx + .15, zP + .1, 0, h, 1); }
  else if (!two && !s.nosolid) GG.solid(B, -hx - .15, zB - .1, hx + .15, zP + .1, 0, h, s.front !== 'none' && s.back !== 'none' && s.side !== 'none' && !/[xGo]/.test('' + front + back + side));
  if (lite && !s.open && s.front !== 'none') { const q = C(0x6a2219), t = .16, z1 = zP - t, z2 = zB + t, x1 = hx - t; B.box('paint', -x1, 0, z2, x1, y1, z1, q, { f: 'nsew', sky: .5 }); }
  lod(0);
  // 檐下
  lay('beams');
  const bType = s.beam || (major ? 'HEXI' : 'XUAN');
  /* 斗栱頂到望板底的填板：高度隨屋面曲線與翼角起翹而變，既不漏天也不穿瓦 */
  const liftS = s.lift === undefined ? GG.eaveLift(major) : s.lift;
  const gapFn = (v, H, off, A, Z, flat, run) => { const c = s.c || .36, th = (s.ro && s.ro.th) || (major ? .42 : .32), li = flat ? 0 : liftS, y = off + H * GG.roofProf(v, c) - th * .55, Lc = GG.eaveLc(A, Z, ov), vL = GG.eaveVL(run, Lc); return q => Math.max(.03, y + li * GG.eaveCor(q, v, Lc, vL)); };
  const rollZ = Z => s.roof === 'rolls' ? (Z - ov) / ((s.ro && s.ro.n) || 3) + ov : Z;
  const gapMain = (w, d) => { if (s.roof === 'none') return () => .05; const Z = d / 2 + ov, Zr = rollZ(Z), H = s.rise, v = Math.min(ov / Zr, 1); const off = .28 + (s.ey || 0) - v * H * (1 - (s.c || .36)) * .92, sk = s.roof === 'skirt' && s.ro; if (sk && sk.d) return gapFn(Math.min(1, ov / sk.d), sk.H || H, off, w / 2 + ov, Z, false, sk.d); return gapFn(v, H, off, w / 2 + ov, Z, gab, Zr); };
  const dblRun = s.dbl ? s.dbl.d + ov - .1 - (s.dbl.bal ? 0 : r * .9) : 0, gapLow = () => { const ins = s.dbl.d, run = dblRun, sH = s.dbl.sH || (ins + ov) * .5; return gapFn(ov / run, sH, .28 - ov * (sH / run) * .72, W / 2 + ov, D / 2 + ov, false, run); };
  entablature(B, W, D, h, { gap: s.dbl ? gapLow() : gapMain(W, D), bh, dg, beam: bType, xs, zs, major, two: porch > 0 || s.open || s.inside, queti: major && (porch || s.open) && s.queti !== false, quetiF: around || s.open ? null : [0], r, d3: s.d3 === undefined ? major || (dg >= .32 && !s.lite && !!GG.Q.join) : s.d3, dsp: s.dsp, dgt: s.dgt, flat: !s.dbl && gab, faces: shan ? [0, 1] : undefined });
  // 廊內金枋：門窗頂到廊頂之間的彩畫枋；少了它會從門頭望穿屋內
  const sill = (P, z, rot) => { B.push().rotY(rot); for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], u = uvOf(bType + ((i + (P.length >> 1)) & 1 ? '_A' : '_B')); B.quad('atlas', [a, y1, z + .13], [b, y1, z + .13], [b, h, z + .13], [a, h, z + .13], u, WHITE, [.42, .42, .30, .30]); if (two) B.quad('atlas', [b, y1, z - .13], [a, y1, z - .13], [a, h, z - .13], [b, h, z - .13], u, WHITE, .3); B.quad('atlas', [a, y1, z - .13], [b, y1, z - .13], [b, y1, z + .13], [a, y1, z + .13], uvOf('SW_G'), WHITE, .3); } B.pop(); };
  if (bh > .05) { if (!s.open && porch && s.front !== 'none') sill(xa, zP, 0); if (porchB && s.back !== 'none') sill(xa.map(x => -x).reverse(), -zB, Math.PI); if (!s.open && around && s.side !== 'none') for (const a of [1, -1]) sill(zs.filter(z => Math.abs(z) <= D / 2 - around + .3).map(z => -z * a).sort((p, q) => p - q), hx, a * Math.PI / 2); }
  const hiC = s.inside && s.ceil && ar0; if (s.inside) { const w = wbox(B, -hx, zB, hx, zP); GG.ROOMS.push([w[0], w[1], w[2], w[3], w[4] - .5, w[4] + (s.ceil || h) + .5]); }
  if (s.bare); else if (porch && !around && !hiC) { // 廊內天花
    B.quad('coffer', [-W / 2, h - .02, zP], [W / 2, h - .02, zP], [W / 2, h - .02, D / 2], [-W / 2, h - .02, D / 2], [0, 0, Math.round(W / .9), Math.max(1, Math.round(porch / .9))], WHITE, .28); if (s.inside) { B.quad('coffer', [-W / 2, h - .02, zB], [W / 2, h - .02, zB], [W / 2, h - .02, zP], [-W / 2, h - .02, zP], [0, 0, Math.round(W / .9), Math.round((zP - zB) / .9)], WHITE, .16); } }
  else if (around || s.open || s.inside) { const cy = s.ceil || h - .02; if (cy === h - .02 || !ar0) B.quad('coffer', [-W / 2, cy, -D / 2], [W / 2, cy, -D / 2], [W / 2, cy, D / 2], [-W / 2, cy, D / 2], [0, 0, Math.round(W / .95), Math.round(D / .95)], WHITE, .2); else { // 迴廊天花＋室內高天花
      const ax = W / 2 - ar0, az = D / 2 - ar0, u = .95; for (const [x0, z0, x1, z1] of [[-W / 2, -D / 2, W / 2, -az], [-W / 2, az, W / 2, D / 2], [-W / 2, -az, -ax, az], [ax, -az, W / 2, az]]) B.quad('coffer', [x0, h - .02, z0], [x1, h - .02, z0], [x1, h - .02, z1], [x0, h - .02, z1], [0, 0, Math.max(1, Math.round((x1 - x0) / u)), Math.max(1, Math.round((z1 - z0) / u))], WHITE, .26);
      // 內檐高處：大額枋、龍紋墊板、小額枋、斗栱承天花
      { const y0 = h - .3, HH = cy - y0, b1 = Math.min(1.3, HH * .30), b2 = Math.min(.8, HH * .19), dq = Math.min(1.05, HH * .22); for (const [a, l, d, ps] of [[0, ax, az, xs], [Math.PI, ax, az, xs], [Math.PI / 2, az, ax, zs], [-Math.PI / 2, az, ax, zs]]) { B.push().rotY(a); let P = ps.filter(v => Math.abs(v) <= l + .3); if (P.length < 2) P = [-l, l]; P[0] = -l; P[P.length - 1] = l; const D = d - .12, wq = (p, q, ya, yb, za, zb, uv, col, sk) => B.quad('atlas', [q, ya, za], [p, ya, za], [p, yb, zb], [q, yb, zb], uv, col, sk);
        for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], n = i & 1 ? '_B' : '_A'; wq(p, q, y0, y0 + b1, D - .10, D - .10, uvOf('HEXI' + n), WHITE, .46); wq(p, q, cy - dq - b2, cy - dq, D - .10, D - .10, uvOf('HEXI' + (i & 1 ? '_A' : '_B')), WHITE, .40); wq(p, q, y0 + b1, cy - dq - b2, D, D, uvOf('DRAGONGOLD'), C(0xb8562e), .46); wq(p, q, y0 + b1 - .001, y0 + b1, D - .10, D, uvOf('SW_G'), WHITE, .4); wq(p, q, cy - dq - b2, cy - dq - b2 + .001, D + .02, D - .10, uvOf('SW_G'), WHITE, .3); B.box('atlas', p - .16, y0, D - .22, p + .16, cy - dq, D, WHITE, { full: uvOf('SW_R'), f: 'new', sky: .42 }); }
        { const g = uvOf('SW_G'), e = d + .02; B.quad('atlas', [-l - .2, y0, D - .10], [l + .2, y0, D - .10], [l + .2, y0, e], [-l - .2, y0, e], g, WHITE, .35); B.quad('atlas', [-l - .2, y0, e], [l + .2, y0, e], [l + .2, h + .3, e], [-l - .2, h + .3, e], g, WHITE, .3); } const k = Math.max(1, Math.round(2 * l / (dq * 8))); for (let i = 0; i < k; i++) wq(-l + 2 * l * i / k, -l + 2 * l * (i + 1) / k, cy - dq, cy, D - .02, D - .55, uvOf('DOUGONG'), WHITE, .42); B.pop(); } }
      const hc = s.caisson, cq = (x0, z0, x1, z1) => B.quad('coffer', [x0, cy, z0], [x1, cy, z0], [x1, cy, z1], [x0, cy, z1], [0, 0, Math.max(1, Math.round((x1 - x0) / 1.2)), Math.max(1, Math.round((z1 - z0) / 1.2))], WHITE, .24);
      if (!hc) cq(-ax, -az, ax, az); else { const v = hc[1] / 2, zc = hc[0]; cq(-ax, -az, -v, az); cq(v, -az, ax, az); cq(-v, -az, v, zc - v); cq(-v, zc + v, v, az); B.push().move(0, cy, zc); // 藻井
        for (let i = 0; i < 3; i++) { const a = v * [1, .8, .58][i], b = v * [.8, .58, .4][i], y = i * .62, r = 1 / Math.cos(Math.PI / 8); for (let k = 0; k < 8; k++) { const p = t => { const g = (t / 8 + 1 / 16) * Math.PI * 2, c = Math.cos(g), q = Math.sin(g), m = r; return [a * c * m, a * q * m]; }, P = p(k + 1), Q = p(k); B.quad('atlas', [Q[0], y, Q[1]], [P[0], y, P[1]], [P[0], y + .6, P[1]], [Q[0], y + .6, Q[1]], uvOf('DOUGONG'), C(0xffe0a0), .4); const g = p2 => p2.map(w => w * b / a); const P2 = g(P), Q2 = g(Q); B.quad('metal', [Q[0], y + .6, Q[1]], [P[0], y + .6, P[1]], [P2[0], y + .62, P2[1]], [Q2[0], y + .62, Q2[1]], [0, 0, 1, 1], C(0xd9a83a), .5); } }
        for (const a of [-1, 1]) for (const b of [-1, 1]) { const k = .4142 * v, A = [a * v, .001, b * k], T = [a * v, .001, b * v], D = [a * k, .001, b * v]; a * b > 0 ? B.quad('atlas', A, T, D, A, uvOf('DRAGONGOLD'), C(0xc09050), .4) : B.quad('atlas', D, T, A, D, uvOf('DRAGONGOLD'), C(0xc09050), .4); }
        B.quad('atlas', [-v * .42, 1.88, -v * .42], [v * .42, 1.88, -v * .42], [v * .42, 1.88, v * .42], [-v * .42, 1.88, v * .42], uvOf('DRAGONGOLD'), WHITE, .6); B.cyl('metal', 0, .55, 1.86, 0, .03, 6, C(0xd9a83a)); B.ball('metal', 0, .3, 0, .3, .3, .3, C(0xdfe6ea), 12, 8); for (let k = 0; k < 6; k++) { const g = k / 6 * Math.PI * 2; B.ball('metal', .36 * Math.cos(g), .22, .36 * Math.sin(g), .11, .11, .11, C(0xdfe6ea), 7, 5); } B.pop(); } } }
  // 屋面
  const eaveAt = (ytop, z, H, c) => ytop + .28 - Math.min(ov / rollZ(z), 1) * H * (1 - c) * .92;
  const rp = Object.assign({ tile: s.tile, trim: s.trim, major, beasts: s.beasts, sp: s.sp, pitch: s.pitch, lift: s.lift, c: s.c, soffit: ov * .96, hw: s.hw, hh: s.hh, rh: s.rh, chi: s.roof === 'gable' ? s.chi : s.chiS, bare: s.bare, lite, full: major && s.d3 !== 0, ov, gov, eL: s.eL, eR: s.eR, gz: s.gz, sg: s.sg, tui: s.tui, R: s.R, bs: s.bs, tone: s.tone, age: s.age || GG.AGE[s.plaque || s.name0] }, s.ro || {});
  let topY, dT = 0, dE = 0;
  if (s.roof === 'none') topY = h + dg; // 廊樓下層，上接樓板
  else if (s.dbl) { // 重檐
    const e = s.dbl, ins = e.d, W2 = W - ins * 2, D2 = D - ins * 2, y2 = h + dg, sH = e.sH || (ins + ov) * .5, run = dblRun, ye = y2 + .28 - ov * (sH / run) * .72; dT = ye + sH; dE = ye; lay('roof1');
    GG.roof(B, Object.assign({}, rp, { type: 'skirt', A: W / 2 + ov, Z: D / 2 + ov, d: run, H: sH, y: ye, cornerChi: lite ? 0 : (s.hh || (major ? .62 : .36)) * 1.45, ro: null }));
    const yU = e.h, bh2 = e.bh || bh * .9, dg2 = e.dg || dg * 1.05, y3 = yU + dg2, xi = xs.filter(x => Math.abs(x) < W2 / 2 + .3), xs2 = e.n || xi.length < 3 ? GG.bays(W2, e.n || xs.length - 1) : xi.map(x => clamp(x, -W2 / 2, W2 / 2)); if (Math.abs(xs2[0] + W2 / 2) > .1) xs2[0] = -W2 / 2, xs2[xs2.length - 1] = W2 / 2; const zs2 = GG.bays(D2, Math.max(1, zs.length - 1 - (around ? 2 : 0)), .3);
    lay('body2'); // 上層檐下牆帶
    B.box('paint', -W2 / 2, ye + sH - .6, -D2 / 2, W2 / 2, yU, D2 / 2, C(0x7a2118), { f: 'nsew', sky: .5 }); for (const x of xs2) for (const z of [-D2 / 2, D2 / 2]) column(B, x, z, ye + sH - .05, yU, r * .9, { bh: bh2, sky: .6, nb: 1 });
    if (e.win) sides(B, W2, D2, (i, Ln, hd) => { const q = i < 2 ? xs2 : zs2; for (let k = 0; k < q.length - 1; k++) { const u = uvOf('TRANS'); B.quad('atlas', [q[k] + r, ye + sH + .5, hd + .05], [q[k + 1] - r, ye + sH + .5, hd + .05], [q[k + 1] - r, yU - bh2, hd + .05], [q[k] + r, yU - bh2, hd + .05], u, WHITE, .5); } }); if (e.bal) GG.build.balcony(B, W2, D2, ye + sH + .02, { e: e.bal });
    entablature(B, W2, D2, yU, { gap: gapMain(W2, D2), bh: bh2, dg: dg2, beam: bType, xs: xs2, zs: zs2, major, r, d3: s.d3 === undefined ? major || (dg >= .32 && !s.lite && !!GG.Q.join) : s.d3, dsp: s.dsp });
    lay('roof2'); const Z = D2 / 2 + ov, H = s.rise, yE = eaveAt(y3, Z, H, s.c || .36) + (s.ey || 0); topY = yE + H;
    GG.roof(B, Object.assign({}, rp, { type: s.roof, A: W2 / 2 + ov, Z, H, y: yE }));
  } else {
    lay('roof2'); const Z = D / 2 + ov, H = s.rise, yE = eaveAt(h + dg, Z, H, s.c || .36) + (s.ey || 0); topY = yE + H;
    GG.roof(B, Object.assign({}, rp, { type: s.roof, A: gab ? W / 2 + gov : W / 2 + ov, Z, H, y: yE }));
    if (s.bare) truss(B, { xs, W, D, Z, H, yE, h, dg, r, cc: rp.c || .36, roof: s.roof, gov: gab && gov, lift: gab ? 0 : liftS, bt: bType, back: s.bareB });
    if (gab && !s.bare) for (const sg of [-1, 1]) { if (sg < 0 ? s.eL : s.eR) continue; // 山牆尖、琉璃博縫、墀頭
      const x = (W / 2 + sw) * sg, cc = rp.c || .36, K = lite ? 5 : 8, wc = wm ? C(0xe6e4e0) : C(GG.COL.wall), nr = s.roof === 'rolls' ? (s.ro && s.ro.n) || 3 : 1, Zr = rollZ(Z), half = D / 2 / nr, gc = s.tile === 'X' ? C(0x77797c) : GG.mul(C(GG.TILE[s.trim || s.tile || 'Y']), .90), bw = major ? .46 : .36, wq = (m, a, b, c, d, uv, col, sk) => sg < 0 ? B.quad(m, a, b, c, d, uv, col, sk) : B.quad(m, b, a, d, c, [-uv[2], uv[1], -uv[0], uv[3]], col, sk);
      const prf = u => yE + H * GG.roofProfT(s.roof, 1 - Math.abs(u) / Zr, cc) - .12;
      for (let r = 0; r < nr; r++) { const zc = -D / 2 + half * (2 * r + 1), f = z => prf(z - zc), z0 = -half - (r === 0 ? ov * .15 : 0), z1 = half + (r === nr - 1 ? ov * .15 : 0);
        for (let i = 0; i < 2 * K; i++) { const za = zc + lerp(z0, z1, i / K / 2), zb = zc + lerp(z0, z1, (i + 1) / K / 2), fa = f(za), fb = f(zb); if (Math.max(fa, fb) <= h) continue;
          wq(wm || 'plaster', [x, h - .02, za], [x, h - .02, zb], [x, Math.max(h, fb), zb], [x, Math.max(h, fa), za], [za, h, zb, fb], wc, .85);
          if (fa - bw > h - .7 && fb - bw > h - .7) { const e = x + sg * .05; wq('glaze', [e, fa - bw, za], [e, fb - bw, zb], [e, fb, zb], [e, fa, za], [0, 0, 1, 1], gc, .9); const y = v => v - bw; wq('glaze', [x, y(fa) - .001, za], [x, y(fb) - .001, zb], [e, y(fb), zb], [e, y(fa), za], [0, 0, 1, 1], gc, .6);
            if (s.gov !== undefined && s.gov < .2) { const xi = W / 2 * sg - sg * .06, i2 = [xi, fa, za], j2 = [xi, fb, zb], g2 = [e, fb, zb], e2 = [e, fa, za]; sg > 0 ? B.quad('glaze', i2, j2, g2, e2, [0, 0, 1, 1], gc, .95) : B.quad('glaze', e2, g2, j2, i2, [0, 0, 1, 1], gc, .95); } } } }
      if (shan && ov > .55) for (const sz of [1, -1]) { if (sz < 0 && s.back === undefined && !porchB && lite) continue; const zt = D / 2 + ov * .60, yt = yE + H * GG.roofProfT(s.roof, (Z - zt) / Zr, cc) - .06, lo = Math.min(1.15, h * .3), xo = x + sg * .009, X0 = Math.min(xo, x - sg * (sw + .24)), X1 = Math.max(xo, x - sg * (sw + .24)), pf = Math.min(.62, (yt - h * .5) * .4), bx = (m, a, b, d, col, f) => { const p = D / 2 - .1, q = D / 2 + ov * d; B.box(m, X0, a, sz > 0 ? p : -q, X1, b, sz > 0 ? q : -p, col, { f: f || 'nsew', sky: .82 }); };
        B.box('brick', sg < 0 ? X0 - .06 : X0, 0, sz > 0 ? D / 2 - .1 : -D / 2 - ov * .41, sg < 0 ? X1 : X1 + .06, lo, sz > 0 ? D / 2 + ov * .41 : -D / 2 + .1, C(0xffffff), { f: 'nsewt', sky: .82 }); bx(wm || 'plaster', lo, yt - pf, .38, wc); bx('brick', yt - pf, yt - pf + .08, .44, C(0xe8e4dc), 'nsewb'); bx('glaze', yt - pf + .08, yt - .17, .41, gc, 'nsewb'); bx('brick', yt - .17, yt - .08, .52, C(0xe8e4dc), 'nsewb'); bx('brick', yt - .08, yt, .60, C(0xe8e4dc), 'nsewb');
        { const p = D / 2, q = D / 2 + ov * .4; GG.solid(B, X0, sz > 0 ? p : -q, X1, sz > 0 ? q : -p, 0, h); } } }
  }
  /* 接轉角或闕亭的端頭：室內一段砌牆，梁以上封山到屋面底，免得從廊口、屋頂缺口看穿 */
  if (!s.open && !s.inside && !s.dbl && s.front !== 'none' && s.roof !== 'corner' && s.roof !== 'none') for (const e of [1, -1]) { if (!(e > 0 ? s.eR : s.eL) || (e > 0 ? s.nR : s.nL)) continue;
    const x = e * (W / 2 - .02), Z = D / 2 + ov, yE = topY - s.rise, cc = rp.c || .36, f = z => yE + s.rise * GG.roofProfT(s.roof, 1 - Math.abs(z) / rollZ(Z), cc) - .30, wc = wm ? C(0xe6e4e0) : C(GG.COL.wall), lo = Math.min(1.15, y1 * .3), w = (m, a, b, ya, yb, za, zb, col) => { const uv = [a, ya, b, za], X = e > 0 ? x : x + .05, V = e > 0 ? x - .05 : x; B.quad(m, [X, ya, b], [X, yb, a], [X, zb, a], [X, za, b], uv, col, .55); B.quad(m, [V, yb, a], [V, ya, b], [V, za, b], [V, zb, a], uv, col, .55); };
    w('brick', zB, zP, 0, 0, lo, lo, C(0xffffff)); w(wm || 'plaster', zB, zP, lo, lo, h, h, wc); if (s.roof !== 'rolls') for (let i = 0; i < 8; i++) { const a = lerp(-D / 2 - .1, D / 2 + .1, i / 8), b = lerp(-D / 2 - .1, D / 2 + .1, (i + 1) / 8); w(wm || 'plaster', a, b, h, h, Math.max(h, f(b)), Math.max(h, f(a)), wc); } }
  /* 轉角廊房：兩廊相交的一小塊是廊子，屋內那一角用兩段短牆圍起 */
  if (s.roof === 'corner' && s.cp > .4) { const p = s.cp, X = -W / 2 + p, Z = -D / 2 + p, o1 = { wm, lo: Math.min(1.15, y1 * .3) }; column(B, X, Z, 0, h, r, { major, bh, sky: .6, lite: s.lite }); B.push().rotY(Math.PI); infill(B, 'b', -X, -X + p + .02, -Z, 0, h, o1); B.pop(); B.push().rotY(-Math.PI / 2); infill(B, 'b', Z - p - .02, Z, -X, 0, h, o1); B.pop();
    B.quad('coffer', [-W / 2, h - .02, -D / 2], [X, h - .02, -D / 2], [X, h - .02, Z], [-W / 2, h - .02, Z], [0, 0, Math.max(1, Math.round(p / .9)), Math.max(1, Math.round(p / .9))], WHITE, .28); }
  // 匾
  if (s.plaque && s.open && !s.dbl && /G/.test(back)) { // 宮門的匾掛在門扇上方的走馬板前
    const ph = Math.min(s.ps || 1.2, y1 * .30), top = Math.min(y1, Math.max(3, y1 * .82)); lay('beams'); GG.plaque(B, s.plaque, 0, Math.min(top + .04, y1 - ph * .72), zB + .108 + ph * .0755, ph, .16);
  } else if (s.plaque) { const yt = s.dbl ? s.dbl.h : h, dgt = s.dbl ? s.dbl.dg || dg * 1.05 : dg, zc = s.dbl ? D / 2 - s.dbl.d : D / 2, bT = s.dbl ? s.dbl.bh || bh * .9 : bh; let ph = s.ps || (major ? 2.1 : 1.2), z = zc + (s.pz || ph * .17 + .42), y = Math.min(yt + dgt * .62 - ph, yt - bT + ph * .10);
    if (s.roof !== 'none') { // 匾頂要低過檐口椽頭，不然平視、俯視時被瓦檐遮去上半
      const d2 = !!s.dbl, eb = topY - s.rise - (major ? .42 : .32) * 1.3 - .05 + (d2 ? (zc + ov - z) * .16 : 0), lo = d2 ? dT - .02 : h < 2.9 ? 1.35 : 2.05; if (eb - ph * .9 < lo) ph = Math.max(ph * .77, Math.min(ph, (eb - lo) / .9)); y = Math.min(y, eb - ph * .9); if (d2) y = Math.max(y, dT - .2); if (GG.PLOG) GG.PLOG.push([s.plaque, +ph.toFixed(2), +y.toFixed(2), +eb.toFixed(2), +lo.toFixed(2), +h.toFixed(2)]); }
    if (s.pb) { y = h - bh - .17; z = D / 2 + r * .85 + .06 + ph * .15; } // 小亭無斗栱外挑：匾下沿靠在額枋上，上端前傾
    lay('beams'); if (s.pb) GG.plaque(B, s.plaque, 0, y, z, ph, .30); else { const th = (major ? .42 : .32) * 1.3 + .05, bt = major ? .24 : beamT(r), lo = s.dbl ? dT + (s.hh || (major ? .62 : .36)) * .95 - .05 : s.pl || -99, low = s.dbl && yt - lo < .2; // 重檐：下緣翹腳收在圍脊後，背靠上層額枋；上層太矮的掛下檐
      const g = hangAt(s.plaque, ph, low ? 0 : y, low ? { yb: h - bh, yt: h, dg, zf: D / 2 + bt, zw: -99, eb: dE - th, zo: ov - .35, sl: .25, lo: -99 } : { yb: yt - bT, yt, dg: dgt, zf: zc + bt, zw: porch || s.open || s.dbl ? -99 : zc + .09, eb: s.roof === 'none' ? 99 : topY - s.rise - th, zo: ov - .35, sl: s.dbl ? .24 : h < 2.9 ? .42 : .25, lo }); if (GG.PLOG) GG.PLOG.push(Object.assign({ n: s.plaque, i: GG.dynPlaques.length }, g)); GG.plaque(B, s.plaque, 0, g.cy - g.q / 2, g.z, g.q, g.a, HP[s.plaque] || 0); } }
  if (s.lanterns !== false && major && (porch || s.open)) { const k = xa.length - 1; for (let i = 0; i < k; i++) if (Math.abs(i - (k - 1) / 2) <= (k > 5 ? 2 : 1) && !((s.inside || s.plaque && s.open && !s.dbl && /G/.test(back)) && i === (k - 1) / 2)) GG.lantern(B, (xa[i] + xa[i + 1]) / 2, y1 - .7, D / 2 - (porch ? porch * .5 : .6), 1.15); }
  B.layer = L; B.lastKey = ''; B.pop();
  return { topY: topY + y0 };
};
/* 匾額：直匾懸於檐下，略前傾。園林裡多用橫匾：d 橫式斗匾，k 黑漆金字，w 粉地墨字 */
const HP = {}; for (const [k, l] of [['d', '養性齋 位育齋 吉雲樓'], ['k', '古華軒 遂初堂 萃賞樓 延趣樓 閱是樓 玉粹軒 禊賞亭 竹香館 碧琳館 扮戲樓 靜心齋 快雪堂 澂觀堂 浴蘭軒 漪瀾堂 道寧齋 晴欄花韻 雙虹榭 攬翠軒 慶霄樓 沁泉廊 水雲榭 靜憩軒 慧日亭 滌靄亭 引勝亭 春藕齋 豐澤園 迎薰亭 倚晴樓 分涼閣 雲光樓'], ['w', '三友軒 麗景軒 碧螺亭']]) for (const n of l.split(' ')) HP[n] = k;
/* 掛匾：匾背貼住額枋。下半可垂過枋底，但至少三成二搭在枋上；抬高後匾心仍要讓稍低處的人看得見（不被檐口擋住），兩者不能兼顧才縮小 */
const beamT = r => { const t = clamp(r * .8, .09, .15); return Math.abs(t - .12) < .012 ? .135 : t; };
function hangAt(text, ph, y, o) {
  const hk = HP[text], fr = !hk || hk === 'd', q0 = ph * (hk ? hk === 'd' ? .74 : .60 : 1), up = fr ? .53 : .5, dn = fr ? .61 : .5, tx = fr ? .36 : .42, P = fr ? [[-.61, .022], [-.5, .03], [-.28, -.022], [.36, -.022], [.5, .09]] : [[-.5, -.036], [.5, -.036]];
  let q = q0, cy = hk ? y + ph * .94 - q0 / 2 : y + ph / 2; const need = q => Math.max(o.yb + (.32 * (up + dn) - up) * q, o.lo + (dn - .17) * q * .955);
  if (cy < need(q)) { while (q > q0 * (o.lo > 0 ? .8 : .72) && need(q) + tx * q > o.eb + o.sl * o.zo) q -= q0 * .02; cy = need(q); }
  const w = (cy + up * q - o.yb) / ((up + dn) * q), a = clamp(.10 + .30 * w, .18, .30), c = Math.cos(a), n = Math.sin(a); let z = -99;
  for (let i = 1; i < P.length; i++) for (let k = 0; k <= 12; k++) { const v = lerp(P[i - 1][0], P[i][0], k / 12) * q, b = lerp(P[i - 1][1], P[i][1], k / 12) * q, Y = cy + v * c - b * n, f = Y < o.yb - .004 ? o.zw : o.zf + (Y > o.yt ? (Y - o.yt) * (o.dg > 0 ? .85 : 0) : 0); z = Math.max(z, f + .004 - v * n - b * c); }
  return { q, cy, z, a, w };
}
/* 殿堂以外（亭、磚門）掛匾：給出枋底 yb、枋頂 yt、枋面 zf，其餘同上 */
GG.plaqueOn = (B, text, ph, y, o) => { const g = hangAt(text, ph, y, Object.assign({ dg: 0, zw: -99, eb: 99, zo: 0, sl: 0, lo: -99 }, o)); GG.plaque(B, text, 0, g.cy - g.q / 2, g.z, g.q, g.a, HP[text] || 0); };
GG.plaque = function (B, text, x, y, z, h, tilt, horiz) { const hk = horiz === undefined && HP[text]; if (hk) { const q = h * (hk === 'd' ? .74 : .60); y += h - q - h * .06; h = q; horiz = hk; } const m = B.matrix4().multiply(new THREE.Matrix4().makeTranslation(x, y + h / 2, z)).multiply(new THREE.Matrix4().makeRotationX(tilt || 0)); GG.dynPlaques.push({ text, m, h, horiz, layer: B.layer }); };
GG.lampPos = [];
GG.lantern = function (B, x, y, z, s) { s = s || 1; inst(B, 'lantern', x, y, z, [s, 0, 0], [0, s, 0], [0, 0, s]); const p = B.world(x, y - .3, z); GG.lampPos.push([p[0], p[1], p[2], 1]); };
})();
