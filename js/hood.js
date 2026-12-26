/* 紫禁城 · hood：隨牆琉璃門。門樓貼在連續的高牆外皮，牆頂在門上不斷：
   蒼震門、錫慶門、順貞門、皇極門與東西長街諸門。形制依故宮博物院官網照片，位置依衛星影像 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, PI = Math.PI, TY = GG.TILE.Y, W3 = [255, 255, 255];
const RED = C(0xa84535), YL = C(TY), YD = GG.mul(YL, .86), GR = C(0x2c6450), GD = C(0x1c4537), WD = C(0x86241b), DK = C(0x5e1a14);
const fine = (B, fn) => { const l = B.lod; B.lod = 1; B.lastKey = ''; fn(); B.lod = l; B.lastKey = ''; };

/* 盒子與四個岔角：面寬 x0..x1、y0..y1，釉面在 z */
function panel(B, x0, x1, y0, y1, z, boss) {
  const w = x1 - x0, h = y1 - y0, cw = Math.min(w * .46, .62), ch = Math.min(cw * .92, h * .24);
  for (const [x, y, ux, uy, vx, vy] of [[x0, y0, cw, 0, 0, ch], [x1, y0, 0, ch, -cw, 0], [x1, y1, -cw, 0, 0, -ch], [x0, y1, 0, -ch, cw, 0]]) {
    const p = [x, y, z + .02], a = [x + ux, y + uy, z + .02], b = [x + vx, y + vy, z + .02]; B.quad('glaze', p, a, b, b, [0, 0, 1, 1], GR, .95);
    fine(B, () => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l * .035, -(b[0] - a[0]) / l * .035], c = q => [q[0] + n[0], q[1] + n[1], z + .045]; B.quad('glaze', [a[0], a[1], z + .045], c(a), c(b), [b[0], b[1], z + .045], [0, 0, 1, 1], YL, 1); B.quad('glaze', c(a), [a[0] + n[0], a[1] + n[1], z], [b[0] + n[0], b[1] + n[1], z], c(b), [0, 0, 1, 1], YD, .8); });
    if (GG.SC.cha) GG.inst(B, 'cha', x, y, z + .02, [ux, uy, 0], [vx, vy, 0], [0, 0, cw * .8]);
  }
  if (boss) { const r = Math.min(w * .40, h * .21); GG.inst(B, 'bosso', (x0 + x1) / 2, (y0 + y1) / 2, z, [r, 0, 0], [0, r, 0], [0, 0, r * .9]); }
}

/* 琉璃額枋：綠釉枋身，黃釉線腳，近看有箍頭、枋心 */
function beams(B, W, y, e, L) {
  for (const [t, c, d, dec] of L) {
    B.box('glaze', -W - d, y, -.05, W + d, y + t, e + d, c, { f: 'sewb', sky: .9 });
    if (dec) fine(B, () => { const z = e + d, bar = (x0, x1, y0, y1) => B.box('glaze', x0, y0, z - .01, x1, y1, z + .014, YL, { f: 'nsewtb' }), a = y + t * .16, b = y + t * .84, m = (a + b) / 2; for (const s of [-1, 1]) { for (const q of [.10, .34]) bar(s * (W - q) - .018, s * (W - q) + .018, y + .01, y + t - .01); const cx = s * (W - .22), r = t * .24; B.quad('glaze', [cx - r, m, z + .012], [cx, m - r, z + .012], [cx + r, m, z + .012], [cx, m + r, z + .012], [0, 0, 1, 1], YL); const F = W * .42, k = t * .42; B.quad('glaze', [s * F, a, z + .012], [s * F, a + .022, z + .012], [s * (F + k), m, z + .012], [s * (F + k), m - .022, z + .012], [0, 0, 1, 1], YL); B.quad('glaze', [s * (F + k), m, z + .012], [s * (F + k), m + .022, z + .012], [s * F, b, z + .012], [s * F, b - .022, z + .012], [0, 0, 1, 1], YL); } bar(-W * .42, W * .42, a, a + .022); bar(-W * .42, W * .42, b - .022, b); });
    y += t;
  }
  return y;
}
/* 琉璃斗栱一列，含兩端轉角 */
function brackets(B, W, y, e, h, big) {
  const st0 = big ? .46 : .40, n = Math.max(2, Math.round(2 * W / st0)), st = 2 * W / n, k = h / .30;
  B.box('glaze', -W, y, -.05, W, y + h + .02, e - .015, GD, { f: 'sew', sky: .5 });
  const one = (x, z, ry) => { B.push().move(x, y, z).rotY(ry); const b = (x0, y0, z0, x1, y1, z1, c) => B.box('glaze', x0 * k, y0 * k, z0 * k, x1 * k, y1 * k, z1 * k, c, { f: 'sewb', sky: .74 }); b(-.075, 0, -.02, .075, .075, .10, YL); b(-.17, .085, -.02, .17, .145, .055, GR); b(-.04, .085, 0, .04, .165, .235, YL); b(-.145, .175, .135, .145, .235, .215, GR); for (const s of [-1, 1]) { b(s * .15 - .032, .145, -.02, s * .15 + .032, .185, .065, YL); b(s * .125 - .03, .235, .13, s * .125 + .03, .27, .225, YL); } b(-.035, .235, .10, .035, .30, .30, YL); B.pop(); };
  fine(B, () => { for (let i = 1; i < n; i++) one(-W + i * st, e, 0); for (const s of [-1, 1]) { one(s * W, e, s * PI / 4); const m = Math.max(0, Math.floor(e / st0)); for (let i = 1; i <= m; i++) one(s * W, e - i * st0, s * PI / 2); } });
  B.box('glaze', -W - .20 * k, y + h - .07, -.05, W + .20 * k, y + h + .01, e + .24 * k, GR, { f: 'sewb', sky: .6 });
  return y + h;
}

/* 靠牆小披檐：門間矮牆與次樓用 */
function pent(B, x0, x1, ze, y, H, o) {
  o = o || {}; const zw = o.zw || 0, l = x1 - x0, p = l / (2 * Math.max(1, Math.round(l / .56))), run = Math.hypot(ze - zw, H), M = [(zw + ze) / 2, y + H * .42];
  B.quad('tile', [x0, y, ze], [x1, y, ze], [x1, M[1], M[0]], [x0, M[1], M[0]], [0, 0, l / p, run / 2 / (p * .8)], YL); B.quad('tile', [x0, M[1], M[0]], [x1, M[1], M[0]], [x1, y + H, zw], [x0, y + H, zw], [0, run / 2 / (p * .8), l / p, run / (p * .8)], YL);
  B.quad('glaze', [x0, y - .09, zw], [x1, y - .09, zw], [x1, y - .09, ze - .02], [x0, y - .09, ze - .02], [0, 0, 1, 1], YD, .5); B.quad('glaze', [x0, y - .09, ze - .02], [x1, y - .09, ze - .02], [x1, y, ze - .01], [x0, y, ze - .01], [0, 0, 1, 1], YD, .85);
  for (const [x, s] of [[x0, -1], [x1, 1]]) { const P = [[x, y - .09, zw], [x, y - .09, ze - .02], [x, y, ze], [x, M[1], M[0]], [x, y + H, zw]]; for (let i = 1; i < 4; i++) s < 0 ? B.quad('glaze', P[0], P[i], P[i + 1], P[i + 1], [0, 0, 1, 1], YD, .8) : B.quad('glaze', P[0], P[i + 1], P[i], P[i], [0, 0, 1, 1], YD, .8); }
  GG.eaveRow(B, { pitch: p, th: .3, XL: () => x0, XR: () => x1, only: 1, vs: 0, lite: 1 }, x => [Math.min(x1, Math.max(x0, x)), y, ze], TY);
  B.sweep('glaze', [[x0, y + H - .03, zw + .09], [x1, y + H - .03, zw + .09]], GG.ridgeProf(.17, .22), YL, { vk: 100 });
  for (const [x, s] of [[x0, -1], [x1, 1]]) B.sweep('glaze', [[x - s * .06, y + .02, ze - .02], [x - s * .06, M[1] + .02, M[0]], [x - s * .06, y + H, zw + .06]], GG.ridgeProf(.13, .16), YL, { vk: 100 });
}

/* 門罩屋頂：半個廡殿 */
function roof(B, W, e, y, g) { const ov = g.ov || .62, Z = e + ov, d = Z - .10, s = g.rs || 1; GG.roof(B, { type: 'hood', A: W + ov, Z, zw: -.03, d, H: g.rh || .56, y, ov, tile: 'Y', pitch: .28, lift: .16, th: .14, hw: .14, hh: .19, rh: .26, rw: .19, soffit: .5, beasts: g.beasts === undefined ? 2 : g.beasts, sp: .17, bs: .21, chi: .46 * s, nu: 8, nv: 6 }); }

/* 一面方門樓。原點在門洞中心、牆皮；+z 朝外 */
function front(B, g) {
  const w = g.w, h = g.h, p = g.p, e = g.e || .36, bh = g.bh || .92, X = w / 2 + p, yb = h + .04, q = Math.min(.17, p * .15);
  for (const s of [-1, 1]) {
    const a = s < 0 ? -X : w / 2, b = a + p, m = (a + b) / 2;
    B.push().move(m, 0, e / 2 - .12); GG.xumi(B, p / 2 - .03, e / 2 + .09, bh, .50); B.pop(); GG.solid(B, a - .04, -.1, b + .04, e + .06, 0, yb + 1);
    B.box('plaster', a + .01, bh - .02, -.05, b - .01, yb, e, RED, { f: 'sew' });
    for (const u of [a, b - q]) B.box('glaze', u - .015, bh - .01, e - .16, u + q + .015, yb, e + .045, YL, { f: 'sewt' });
    B.box('glaze', a + q, bh - .01, e - .01, b - q, bh + .05, e + .035, YL, { f: 'st' }); B.box('glaze', a + q, yb - .06, e - .01, b - q, yb, e + .035, YL, { f: 'sb' });
    panel(B, a + q + .015, b - q - .015, bh + .05, yb - .06, e, g.boss !== false);
  }
  const W = X + .02, f = g.w > 2.6 ? 1 : .86, yd = beams(B, W, yb, e, [[.25 * f, GR, .02, 1], [.045, YL, .045], [.33 * f, GR, .03, 1], [.045, YL, .06]]), ye = brackets(B, W, yd, e + .02, .28 * f, g.w > 2.6);
  roof(B, W, e, ye + .05, g);
  if (g.plaque) GG.plaque(B, g.plaque, 0, yb + .02, e + .038 + .054 * f, .80 * f, .16);
  return ye;
}

/* 門洞、門框與內開門扇；z 自 0（牆皮）往內到 -T */
function passage(B, g, T, e, back) {
  const w = g.w, h = g.h, hd = Math.min(.42, h * .125), z0 = -.10, z1 = -.32, jw = .15, lh = h - hd - .06, lw = g.lw || Math.min(w / 2 - jw, T - .22), ez = back ? -T - e : -T - .02;
  B.box('plaster', -w / 2, h, ez, w / 2, h + .1, e, DK, { f: 'b', sky: .5 });
  for (const s of [-1, 1]) { const x = s * (w / 2 - jw / 2); B.box('paint', x - jw / 2, .05, z1, x + jw / 2, h, z0, WD, { f: 'nsew', sky: .75 }); B.box('marble', x - .13, 0, z1 - .22, x + .13, .26, z0 + .12, C(0xe6e1d6), { f: 'nsewt' }); const lx = s * (w / 2 - jw - .02); GG.gateLeaf(B, [lx, .06, s < 0 ? z1 : z1 - lw], 0, s, lw, lh, -s); GG.solid(B, lx - .06, z1 - lw, lx + .06, z0, 0, h); }
  B.box('paint', -w / 2 + jw, h - hd, z1, w / 2 - jw, h, z0, WD, { f: 'nsb', sky: .7 }); fine(B, () => { B.box('metal', -w / 2 + jw, h - hd + .02, z0, w / 2 - jw, h - hd + .05, z0 + .012, C(0xd9a441), { f: 's' }); GG.gatePegs(B, 0, h - hd * .48, z0, w * .82, .085, 1); });
  B.box('marble', -w / 2, 0, -T - .12, w / 2, .05, e + .12, C(0xd9d3c6), { f: 'nst' });
  if (!back) { B.box('paint', -w / 2 - .22, h, -T - .05, w / 2 + .22, h + .24, -T + .02, WD, { f: 'nsewtb' }); }
}

/* 門間矮牆：須彌座、紅心黃邊、綠枋小檐 */
function between(B, x0, x1, h, e) {
  const m = (x0 + x1) / 2, p = x1 - x0, bh = .92, q = .13; if (p < .5) return; e -= .10;
  B.push().move(m, 0, e / 2 - .12); GG.xumi(B, p / 2, e / 2 + .09, bh, .40); B.pop(); B.box('plaster', x0, bh - .02, -.05, x1, h, e, RED, { f: 's' }); for (const u of [x0, x1 - q]) B.box('glaze', u, bh, e - .1, u + q, h, e + .035, YL, { f: 'sew' }); panel(B, x0 + q, x1 - q, bh, h, e, false);
  B.box('glaze', x0, h, -.05, x1, h + .22, e + .03, GR, { f: 'sb' }); B.box('glaze', x0, h + .22, -.05, x1, h + .27, e + .06, YL, { f: 'sb' }); pent(B, x0, x1, e + .34, h + .33, .34); GG.solid(B, x0, -.1, x1, e + .06, 0, h + .5);
}

/* 券門門樓（皇極門）：牆面不外凸，上貼琉璃枋、斗栱、廡殿檐，兩側懸垂蓮柱 */
function archFront(B, g) {
  const e = .20, X = g.X, ap = g.hs + g.w / 2, yb = ap + .30; GG.faceN(B, 'plaster', -g.w / 2 - .3, g.w / 2 + .3, ap + .26, [[0, g.w, g.hs]], .03, RED);
  const yd = beams(B, X, yb, e, [[.24, GR, .02, 1], [.05, YL, .045], [.36, GR, .03, 1], [.05, YL, .06]]), ye = brackets(B, X, yd, e + .02, .34, 1); roof(B, X, e, ye + .05, Object.assign({ ov: .78, rh: .74, beasts: 3, rs: 1.25 }, g)); if (g.plaque) GG.plaque(B, g.plaque, 0, yb + .02, e + .16, .95, .16); return ye;
}
function hangPost(B, x, y0, y1, e) { B.box('glaze', x - .10, y0, -.03, x + .10, y1, e + .06, YL, { f: 'sewb' }); fine(B, () => { B.box('glaze', x - .06, y0 + .5, e + .05, x + .06, y1 - .1, e + .075, GR, { f: 'sewtb' }); B.lathe('glaze', x, y0 - .30, e - .02, [[0, -.02], [.05, 0], [.11, .08], [.125, .16], [.09, .24], [.12, .28], [.12, .32]], 12, GR); }); }

/* 主函式。局部 x 沿牆，+z 為正面，牆身中線 z=0。
   T 牆厚、h 牆高、a..b 牆段起訖、g 各門 [{x,w,h,p,plaque}]、back 背面也作門樓、mid 門間矮牆；
   arch：{base:[x0,x1], minor:[[x0,x1],…]} 皇極門式 */
GG.hoodGate = function (B, o) {
  const T = o.T, h = o.h, G = o.g.slice().sort((p, q) => p.x - q.x), t = T / 2, ar = o.arch, lo = o.lo;
  B.begin(o.x, o.z); B.push().move(o.x, o.y || 0, o.z).rotY(o.rot || 0); let x = o.a;
  G.forEach((g, i) => { const l = g.x - g.w / 2, r = g.x + g.w / 2; GG.wall(B, x, 0, l, 0, h, T, { fix: i ? 3 : 2, lo }); GG.wall(B, l, 0, r, 0, h, T, { from: ar ? g.hs + g.w / 2 + .02 : g.h, fix: 3 }); x = r; }); GG.wall(B, x, 0, o.b, 0, h, T, { fix: 1, lo });
  for (const g of G) {
    B.push().move(g.x, 0, t);
    if (ar) {
      archFront(B, g); B.push().move(0, 0, -T).rotY(PI); if (o.back) archFront(B, Object.assign({}, g, { plaque: '' })); else GG.faceN(B, 'plaster', -g.w / 2 - .3, g.w / 2 + .3, g.hs + g.w / 2 + .5, [[0, g.w, g.hs]], .03, RED); B.pop(); GG.vault(B, 0, g.w, g.hs, -T - .03, .03); GG.gateLeaves(B, 0, g.w, g.hs + g.w * .22, -.35); GG.floor(B, -g.w / 2, -T, g.w / 2, .5, .02); B.box('marble', -g.w / 2, 0, -T - .1, g.w / 2, .04, .55, C(0xd9d3c6), { f: 'nst' });
    } else { const e = g.e || .36; front(B, g); if (o.back) { B.push().move(0, 0, -T).rotY(PI); front(B, Object.assign({}, g, { plaque: '' })); B.pop(); } passage(B, g, T, e, o.back); }
    B.pop();
  }
  if (o.mid) for (const [s, on] of [[1, 1], [-1, o.back]]) if (on) { B.push(); if (s < 0) B.rotY(PI); B.move(0, 0, t); for (let i = 0; i + 1 < G.length; i++) { const p = G[i].x + G[i].w / 2 + G[i].p, q = G[i + 1].x - G[i + 1].w / 2 - G[i + 1].p, y = Math.min(G[i].h, G[i + 1].h); s > 0 ? between(B, p, q, y, .36) : between(B, -q, -p, y, .36); } B.pop(); }
  if (ar) { // 通長須彌座、次樓
    const seg = []; let u = ar.base[0]; for (const g of G) { seg.push([u, g.x - g.w / 2 - .02]); u = g.x + g.w / 2 + .02; } seg.push([u, ar.base[1]]);
    for (const f of o.back ? [0, 1] : [0]) { B.push().rotY(f * PI).move(0, 0, t); for (const [p0, q0] of seg) { const p = f ? -q0 : p0, q = f ? -p0 : q0; B.push().move((p + q) / 2, 0, -.05); GG.xumi(B, (q - p) / 2 - .10, .22, ar.bh || 1.3, .62); B.pop(); GG.solid(B, p, -.1, q, .30, 0, 2); }
    for (const [p, q, y] of ar.minor) { B.box('glaze', p, y, -.03, q, y + .26, .16, GR, { f: 'sewb' }); B.box('glaze', p, y + .26, -.03, q, y + .31, .19, YL, { f: 'sewb' }); pent(B, p - .05, q + .05, .62, y + .38, .40); hangPost(B, p + .02, y - .95, y + .30, .16); hangPost(B, q - .02, y - .95, y + .30, .16); } B.pop(); }
  }
  B.pop(); const r = Math.abs(Math.sin(o.rot || 0)) > .5; for (const g of G) { const s = Math.cos(o.rot || 0) < -.5 ? -1 : 1, X = g.w / 2 + (g.p || 2), k = r ? [o.x, o.z - Math.sign(Math.sin(o.rot)) * g.x] : [o.x + s * g.x, o.z], R = [r ? t + 2 : X + .3, r ? X + .3 : t + 2]; GG.occ.push([k[0] - R[0], k[1] - R[1], k[0] + R[0], k[1] + R[1]]); }
};

/* 琉璃影壁：須彌座、邊柱、岔角、盒子、枋、斗栱、檐頂全用黃綠琉璃（乾清門、慈寧門八字影壁）；
   m：盒子樣式 y 纏枝蓮橫幅、t 直幅、r 圓、c 雲鶴；stone 石座；two 兩面 */
/* 門樓、影壁的簷口範圍：院牆高過它時，牆帽在簷邊收頭（見 GG.settleWalls） */
const eave = (o, A, Z, X, t, yb, ye) => { const s = Math.abs(Math.sin(o.rot || 0)); if (s > .02 && s < .999) return; const r = s > .5, y = o.y || 0, m = .27, [a, b, c, d] = r ? [Z, A, t, X] : [A, Z, X, t]; (GG.EAVES || (GG.EAVES = [])).push({ x0: o.x - a - m, x1: o.x + a + m, z0: o.z - b - m, z1: o.z + b + m, bx0: o.x - c, bx1: o.x + c, bz0: o.z - d, bz1: o.z + d, hb: y + yb + .42, ye: y + ye - .12, gate: 1 }); };
GG.glazeScreen = function (B, o) {
  const L = o.L, T = o.T || 1.3, h = o.h || 5.6, X = L / 2, t = T / 2, f = Math.min(1, h / 5.2), bh = o.bh || h * .26, yb = h - .86 * f, q = .12 * f, S = GG.SC, m = o.m || 'y', w0 = X - q * 2.1, hp = yb - bh;
  B.begin(o.x, o.z); B.push().move(o.x, o.y || 0, o.z).rotY(o.rot || 0);
  GG.xumi(B, X - .08, t - .02, bh, .50, o.stone ? {} : { col: 0xd9983a, dk: 0xa5642a }); B.box('plaster', -X + .06, bh - .02, -t, X - .06, yb, t, RED, { f: 'nsew' });
  if (!o.stone) { const n = Math.max(1, Math.round(L / 1.9)), V = GG.XUMI.ws, y0 = bh * .325, y1 = bh * .645, z = t - .02 - .060; for (const s of o.two ? [1, -1] : [1]) for (let i = 0; i < n; i++) { const x = -X + .3 + (L - .6) * (i + .5) / n, w = Math.min(.62, (L - .6) / n * .30); B.quad('carve', [x - w * s, y0, z * s], [x + w * s, y0, z * s], [x + w * s, y1, z * s], [x - w * s, y1, z * s], [.5 - w * .55, V[0], .5 + w * .55, V[1]], C(0x3f7d58), .8); } } // 束腰間綠釉花板
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = a * (X - q * .8), z = b * (t - q * .35); B.cyl('glaze', x, bh, yb, z, q, 10, YL); fine(B, () => { for (let y = bh + .02; y < yb; y += .46) B.cyl('glaze', x, y, y + .05, z, q * 1.16, 10, YD); }); }
  for (const s of [1, -1]) {
    B.push(); if (s < 0) B.rotY(PI); B.box('glaze', -w0 - q, bh - .01, t - .02, w0 + q, bh + .09, t + .05, YL, { f: 'st' }); B.box('glaze', -w0 - q, yb - .08, t - .02, w0 + q, yb, t + .05, YL, { f: 'sb' });
    if (s > 0 || o.two) {
      const tall = m === 't' || m === 'r', cw = Math.min(w0 * (tall ? .62 : .46), hp * .34), ch = Math.min(cw * 1.35, hp * .36), y0 = bh + .09, y1 = yb - .08, crane = m === 'c', z = t + .015, k = crane && S.chac ? 'chac' : 'chab';
      if (S[k]) for (const [x, y, ux, uy, vx, vy] of [[-w0, y0, cw, 0, 0, ch], [w0, y0, 0, ch, -cw, 0], [w0, y1, -cw, 0, 0, -ch], [-w0, y1, 0, -ch, cw, 0]]) GG.inst(B, k, x, y, z, [ux, uy, 0], [vx, vy, 0], [0, 0, cw * .75]);
      const yc = (y0 + y1) / 2, put = (n, r, R, rot) => { if (S[n]) GG.inst(B, n, 0, yc, z - .01, rot ? [0, R, 0] : [r, 0, 0], rot ? [-r, 0, 0] : [0, R, 0], [0, 0, Math.min(r, R)]); };
      if (m === 'n') { /* 只塑岔角 */ } else if (m === 'c') { const r = Math.min(hp * .30, w0 * .36); put('medc', r, r); } else if (m === 'r') { const r = Math.min(hp * .24, w0 * .34); put('medr', r, r); } else if (m === 't') { const r = Math.min(hp * .20, w0 * .44); put('medy', r, r, 1); } else { const r = Math.min(hp * .30, w0 * .33); put('medy', r, r); }
    }
    const yd = beams(B, X, yb, t, [[.05, YL, .05], [.32 * f, GR, .03, 1], [.05, YL, .07]]), ye = brackets(B, X, yd, t + .02, .34 * f, f > .85); B.pop(); if (s > 0) o.ye = ye;
  }
  const y = o.ye + .04, ov = .56 * f + .06, A = X + ov, Z = t + ov;
  GG.roof(B, o.flat ? { type: 'gable', A: X + .02, Z, H: .62 * f, y, tile: 'Y', chi: 0, hw: .18, hh: .2, rh: .26, rw: .2, th: .16, nv: 4, pitch: .28, headB: false, soffit: .5 } : { type: 'wudian', ov, A, Z, R: Math.max(.35, A - Z * .92), H: .82 * f, y, tile: 'Y', chi: .55 * f, hw: .17, hh: .21, rh: .3, rw: .22, th: .17, lift: .2, pitch: .28, nu: 8, nv: 5, soffit: .5, beasts: L > 3.4 ? 3 : 2, sp: .19, bs: .23 });
  if (!o.flat) eave(o, A, Z, X, t, yb, y);
  const n = Math.max(1, Math.ceil(L / 1.5)); for (let i = 0; i < n; i++) { const p = B.world(-X + L * i / n, 0, 0), r = B.world(-X + L * (i + 1) / n, 0, 0); GG.PH.segs.push([p[0], p[2], r[0], r[2], t + .12, 0, h]); } B.pop();
};
/* 獨立琉璃門：四面出檐，單檐歇山頂。局部 x 為面闊，+z 為正面。
   宮門：漢白玉須彌座、黃琉璃角柱、綠琉璃枋與斗栱，side 為兩側琉璃影壁的長；
   lane 街巷門（螽斯門、麟趾門式）：素紅牆垛、石角柱、素綠琉璃枋；fill 為街寬，兩側以矮牆補足 */
GG.glazeGate = function (B, o) {
  const w = o.w, h = o.h, p = o.p, lane = o.lane, t = o.t || (lane ? .80 : .95), X = w / 2 + p, bh = o.bh || (lane ? h * .32 : h * .29), yb = h + .04, q = Math.min(.17, p * .15), W = X + .02, L = o.fill ? Math.max(o.fill / 2, X) : X + (o.side || 0);
  B.begin(o.x, o.z); B.push().move(o.x, o.y || 0, o.z).rotY(o.rot || 0);
  for (const s of [-1, 1]) {
    const a = s < 0 ? -X : w / 2, b = a + p, m = (a + b) / 2;
    if (lane) {
      const c = C(0xddd6c8); B.box('plaster', a, bh - .02, -t, b, yb, t, RED, { f: 'nsew' }); B.box('marble', a - .05, 0, -t - .05, b + .05, bh, t + .05, c, { f: 'nsewt' });
      B.box('marble', a - .12, 0, -t - .12, b + .12, .16, t + .12, c, { f: 'nsewt' });
      const k = Math.min(p * .26, .30); for (const u of [1, -1]) { const z = u * (t + .055), x0 = a + k, x1 = b - k; if (x1 - x0 > .2) { const A = [x0, .30, z], D = [x1, .30, z], E = [x1, bh - .16, z], F = [x0, bh - .16, z]; u > 0 ? B.quad('brick', A, D, E, F, [0, 0, x1 - x0, bh - .46], C(0xd8d0c6), .8) : B.quad('brick', D, A, F, E, [0, 0, x1 - x0, bh - .46], C(0xd8d0c6), .8); } }
    } else {
      B.push().move(m, 0, 0); GG.xumi(B, p / 2 - .02, t + .02, bh, .50); B.pop(); B.box('plaster', a + .01, bh - .02, -t, b - .01, yb, t, RED, { f: 'nsew' });
      for (const u of [1, -1]) { for (const v of [a, b - q]) B.box('glaze', v - .015, bh - .01, u > 0 ? t - .16 : -t - .045, v + q + .015, yb, u > 0 ? t + .045 : -t + .16, YL, { f: 'nsewt' });
        B.push(); if (u < 0) B.rotY(PI); const c = u > 0 ? a : -b, d = c + p; B.box('glaze', c + q, bh - .01, t - .01, d - q, bh + .05, t + .035, YL, { f: 'st' }); B.box('glaze', c + q, yb - .06, t - .01, d - q, yb, t + .035, YL, { f: 'sb' }); panel(B, c + q + .015, d - q - .015, bh + .05, yb - .06, t, o.boss); B.pop(); }
    }
    GG.solid(B, a - .04, -t - .06, b + .04, t + .06, 0, yb + 1);
  }
  const f = Math.min(1, w / 2.8), LY = lane ? [[.42 * f, C(0x2c7a4e), .03], [.045, YL, .05], [.20 * f, C(0x2c7a4e), .03], [.045, YL, .07]] : [[.25 * f, GR, .02, 1], [.045, YL, .045], [.33 * f, GR, .03, 1], [.045, YL, .06]]; let ye = 0;
  for (const u of [1, -1]) { B.push(); if (u < 0) B.rotY(PI); const yd = beams(B, W, yb, t, LY); ye = lane ? yd : brackets(B, W, yd, t + .02, .30 * f, f > .9);
    if (lane) for (const [d, y, c] of [[.10, 0, GR], [.20, .09, YL], [.30, .18, GR]]) B.box('glaze', -W - d, yd + y - .01, -.05, W + d, yd + y + .10, t + d, c, { f: 'sewb', sky: .7 }); B.pop(); }
  if (lane) ye += .27;
  const ov = (lane ? .56 : .66) * f, A = W + ov, Z = t + ov, H = Z * (o.rk || .58);
  GG.roof(B, { type: 'xieshan', ov, A, Z, H, y: ye + .05, tile: o.tile || 'Y', chi: .50 * f, hw: .15, hh: .20, rh: .28, rw: .20, th: .15, lift: .17, pitch: .28, nu: 8, nv: 5, soffit: .5, beasts: lane ? 2 : 3, sp: .18, bs: .22 });
  eave(o, A, Z, W, t, yb, ye + .05); passage(B.push().move(0, 0, .10), { w, h, lw: w / 2 - .15 }, .20, t - .10, 1); B.pop();
  if (o.plaque) GG.plaque(B, o.plaque, 0, yb + .02, t + .036 + .054 * f, .80 * f, .16);
  B.pop();
  const R = o.rot || 0, cs = Math.cos(R), sn = Math.sin(R), at = x => [o.x + cs * x, o.z - sn * x];
  if (o.side) for (const s of [-1, 1]) { const [x, z] = at(s * (X + o.side / 2 - .06)); GG.glazeScreen(B, { x, y: o.y, z, rot: R, L: o.side + .12, T: Math.min(.72, t * .8), h: o.sh || h * .96, bh: (o.sh || h * .96) * .29, m: 'n', two: 1 }); }
  if (o.fill && o.fill / 2 - X > .3) for (const s of [-1, 1]) { const a = at(s * (X - .05)), b = at(s * o.fill / 2); GG.wall(B, a[0], a[1], b[0], b[1], o.fh || h * 1.08, .8, { fix: 1 }); }
  const r = Math.abs(sn) > .5; GG.occ.push(r ? [o.x - t - 1.8, o.z - L, o.x + t + 1.8, o.z + L] : [o.x - L, o.z - t - 1.8, o.x + L, o.z + t + 1.8]);
};
/* 八字影壁一側：斜面、端頭。s 左右，x z 為斜面中心，a 斜角，外端接正面短壁 */
GG.wingScreen = function (B, x, z, s, a, L, o) { GG.glazeScreen(B, Object.assign({ x, z, rot: -s * a, L, m: 'y' }, o)); const T = o.T || 1.3, e = 2.5, ex = x + s * (Math.cos(a) * L / 2 + e / 2 - .55), ez = z + Math.sin(a) * L / 2 + .05; GG.glazeScreen(B, Object.assign({ x: ex, z: ez, rot: 0, L: e, m: 't' }, o)); return [ex + s * e / 2, ez - T / 2]; };

/* 橢圓盒子花與岔角花 */
GG.hoodRelief = function (q, hi) {
  const GN = C(0x1c6b42), G2 = C(0x3a9a5c), Y = C(0xdc9428), Y2 = C(0xefb63e), S = GG.SC, A = { tone: .62, ao: .12 }, D = q.lod, add = (n, c) => { S[n] = new GG.Scatter(n, c.mesh(q.taa ? .036 * hi : .066 * hi, A), c.mesh(.16, A), GG.M.glaze, { dist: 13 * D, max: 70, cell: 40, cast: false }); };
  { const c = new GG.Clay(); c.fine = true; c.ell(0, 0, .02, .92, 1.42, .07, { c: GN, k: .01 });
    for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI, x = Math.cos(a) * .84, y = Math.sin(a) * 1.32; c.ell(x, y, .07, .20, .13, .07, { c: i % 2 ? G2 : Y, k: .02, rot: [0, 0, a + .5] }); }
    for (const [x, y, r] of [[0, 0, .34], [-.42, .52, .22], [.42, .52, .22], [-.42, -.52, .22], [.42, -.52, .22], [0, .98, .22], [0, -.98, .22]]) { for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + x; c.ell(x + Math.cos(a) * r * .68, y + Math.sin(a) * r * .68, .13, r * .52, r * .38, .06, { c: Y, k: .008, rot: [0, -.35, a] }); } c.ell(x, y, .19, r * .38, r * .38, .07, { c: Y2, k: .01 }); }
    for (const s of [-1, 1]) { c.tube([[s * .10, .30, .09], [s * .55, .16, .12], [s * .62, -.12, .11], [s * .30, -.24, .09]], [.04, .055, .05, .02], { c: G2, k: .012 }); c.tube([[s * .12, .74, .09], [s * .30, .84, .12], [s * .22, 1.16, .10]], [.03, .05, .02], { c: G2, k: .012 }); c.tube([[s * .12, -.74, .09], [s * .30, -.84, .12], [s * .22, -1.16, .10]], [.03, .05, .02], { c: G2, k: .012 }); } add('bosso', c); }
  { const c = new GG.Clay(); c.fine = true; const f = (x, y, r) => { for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + .3; c.ell(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, .06, r * .5, r * .38, .045, { c: Y, k: .006, rot: [0, -.35, a] }); } c.ell(x, y, .10, r * .36, r * .36, .05, { c: Y2, k: .008 }); }; f(.27, .27, .22); f(.66, .15, .12); f(.15, .66, .12);
    c.tube([[.36, .14, .03], [.52, .30, .06], [.62, .28, .05], [.58, .20, .03]], [.03, .045, .035, .015], { c: G2, k: .01 }); c.tube([[.14, .36, .03], [.30, .52, .06], [.28, .62, .05], [.20, .58, .03]], [.03, .045, .035, .015], { c: G2, k: .01 }); c.tube([[.74, .10, .03], [.86, .07, .04], [.94, .04, .02]], [.03, .03, .01], { c: G2, k: .01 }); c.tube([[.10, .74, .03], [.07, .86, .04], [.04, .94, .02]], [.03, .03, .01], { c: G2, k: .01 }); add('cha', c); }
  /* 影壁盒子：黃釉起邊、綠地。lob 為外形 */
  const addB = (n, c, h, far) => { S[n] = new GG.Scatter(n, c.mesh((q.key === 'low' ? 1.7 : q.taa ? .74 * hi : 1.05) * h, A), c.mesh(far, A), GG.M.glaze, { dist: 38 * D, max: 420, cell: 60, castFar: false }); };
  const bloom = (c, x, y, r, z) => { for (const [n0, R, l, w, dz, col] of [[8, .66, .40, .28, .05, Y], [6, .38, .30, .22, .16, Y2]]) for (let i = 0; i < n0; i++) { const a = i / n0 * 2 * PI + R; c.ell(x + Math.cos(a) * R * r, y + Math.sin(a) * R * r, z + dz * r, l * r, w * r, .16 * r, { c: col, k: .006, rot: [0, -.32, a] }); } c.ell(x, y, z + .30 * r, .20 * r, .20 * r, .14 * r, { c: Y, k: .008 }); };
  const vine = (c, P, k) => c.tube(P.map(p => [p[0], p[1], .06]), P.map((_, i) => .040 * (k || 1) * (1 - .10 * i)), { c: G2, k: .012, n: 4 }), lf = (c, x, y, a, l) => { c.ell(x + Math.cos(a) * l * .5, y + Math.sin(a) * l * .5, .07, l * .55, l * .24, .045, { c: G2, k: .012, rot: [0, 0, a] }); for (const s of [-1, 1]) c.ell(x + Math.cos(a + s * .8) * l * .42, y + Math.sin(a + s * .8) * l * .42, .06, l * .30, l * .15, .04, { c: G2, k: .012, rot: [0, 0, a + s * .7] }); };
  const plate = (c, W, H, fn, pts) => { for (const [x, y, a, b] of pts) c.ell(x, y, -.01, a, b, .055, { c: GN, k: .05 }); const R = []; for (let i = 0; i <= 64; i++) { const t = i / 64 * 2 * PI, k = fn(t); R.push([Math.cos(t) * W * k, Math.sin(t) * H * k, .05]); } c.tube(R, .060, { c: Y, k: .008, n: 1 }); };
  { const c = new GG.Clay(), W = 1.5, H = 1; c.fine = true; plate(c, W, H, t => 1 + .030 * Math.cos(8 * t), [[0, 0, 1.46, .96], [.5, 0, .96, .84], [-.5, 0, .96, .84]]); const F = [[0, 0, .25], [0, .66, .19], [0, -.64, .19], [.62, .36, .20], [-.62, .36, .20], [.62, -.36, .20], [-.62, -.36, .20], [1.12, .06, .20], [-1.12, .06, .20], [1.02, .56, .13], [-1.02, .56, .13], [1.02, -.52, .13], [-1.02, -.52, .13]];
    for (const [x, y, r] of F) { bloom(c, x, y, r, .06); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + x * 2.1 + y; const px = x + Math.cos(a) * r * 1.05, py = y + Math.sin(a) * r * 1.05; if (Math.hypot(px / W, py / H) < .84) lf(c, px, py, a, r * .85); } } for (const s of [-1, 1]) { vine(c, [[0, -.36], [s * .30, -.10], [s * .34, .30], [s * .30, .62]]); vine(c, [[s * .30, -.10], [s * .66, .02], [s * .86, .10]]); vine(c, [[s * .20, -.62], [s * .40, -.62], [s * .80, -.66], [s * .98, -.34]]); vine(c, [[s * .36, .66], [s * .68, .70], [s * .84, .60]]); } addB('medy', c, .024, .075); }
  { const c = new GG.Clay(); c.fine = true; plate(c, 1, 1, t => 1 + .030 * Math.cos(8 * t), [[0, 0, .97, .97]]); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .5, x = Math.cos(a) * .60, y = Math.sin(a) * .60; bloom(c, x, y, .20, .06); lf(c, x * 1.32, y * 1.32, a + .5, .16); lf(c, Math.cos(a + .52) * .52, Math.sin(a + .52) * .52, a + .52, .26); } bloom(c, 0, 0, .27, .07); addB('medr', c, .026, .09); }
  { const c = new GG.Clay(); c.fine = true; const T = .012; for (let i = 0; i < 9; i++) for (let j = 0; j < 9 - i; j++) c.ell(.055 + i * .105, .055 + j * .105, 0, .075, .075, .040, { c: GN, k: .035 }); c.tube([[0, 1, .035], [.10, .86, .035], [.14, .70, .035], [.32, .60, .035], [.38, .44, .035], [.56, .38, .035], [.66, .20, .035], [.84, .13, .035], [1, 0, .035]], .030, { c: Y, k: .006, n: 3 }); for (const [x, y, r] of [[.22, .22, .13], [.20, .52, .10], [.50, .20, .10], [.10, .78, .065], [.78, .09, .065], [.38, .36, .075]]) { bloom(c, x, y, r, .035); lf(c, x + r * .9, y - r * .7, -.7, r * .9); lf(c, x - r * .8, y + r * .8, 2.2, r * .8); } addB('chab', c, .020, .07); void T; }
  /* 萬壽團花（啟祥門內木影壁）：紫地白雲、金圈金壽 */
  { const c = new GG.Clay(), W0 = C(0xe9e6dc), PU = C(0x6a4a52), GO = C(0xc89a3a); c.fine = true; c.ell(0, 0, -.02, 1, 1, .05, { c: PU, k: .01 }); let n = 0; for (const [R, m] of [[.86, 15], [.66, 11], [.48, 8]]) for (let i = 0; i < m; i++, n++) { const a = (i + (R < .8 ? .5 : 0)) / m * 2 * PI, x = Math.cos(a) * R, y = Math.sin(a) * R, u = n % 2 ? .3 : -.25; for (const [d, e, r] of [[0, 0, .070], [.075, .018, .050], [-.075, .010, .054], [.13, -.012, .032]]) c.ell(x + Math.cos(u) * d - Math.sin(u) * e, y + Math.sin(u) * d + Math.cos(u) * e, .035, r, r * .62, .028, { c: W0, k: .012 }); }
    c.ell(0, 0, .03, .33, .33, .04, { c: C(0xa67c2c), k: .006 }); const ring = (r, w) => { const P = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * 2 * PI; P.push([Math.cos(a) * r, Math.sin(a) * r, .07]); } c.tube(P, w, { c: GO, k: .006, n: 2 }); }; ring(.31, .026); for (const y of [-.18, -.09, 0, .09, .18]) c.tube([[-Math.sqrt(.052 - y * y), y, .072], [Math.sqrt(.052 - y * y), y, .072]], .016, { c: GO, k: .005 }); for (const x of [-.11, 0, .11]) c.tube([[x, -.17, .074], [x, .17, .074]], .015, { c: GO, k: .005 }); addB('medw', c, .022, .08); }
  /* 雲鶴：白鶴、黃雲、綠地 */
  const WH = C(0xf0ece0), crane = (c, x, y, a, k) => { const u = Math.cos(a), v = Math.sin(a), P = (s, t, z) => [x + (u * s - v * t) * k, y + (v * s + u * t) * k, z || .10], o = { c: WH, k: .010 }; const e = (s, t, l, w, r, z) => { const p = P(s, t); c.ell(p[0], p[1], z || .10, l * k, w * k, .045, { c: WH, k: .010, rot: [0, 0, a + (r || 0)] }); }; e(0, 0, .17, .085, 0, .12); c.tube([P(.14, .02, .12), P(.27, .06, .12), P(.37, .02, .12), P(.45, .05, .11)], [.050 * k, .032 * k, .028 * k, .030 * k], o); c.tube([P(.46, .05, .11), P(.60, .07, .10)], [.020 * k, .008 * k], { c: Y, k: .004 }); c.ell(...P(.45, .075, .13), .022 * k, .018 * k, .02, { c: C(0xb5402c), k: .004 }); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) e(.02 - i * .035, s * (.12 + i * .058), .15 - i * .010, .024, s * 1.25 + (s > 0 ? .30 : -.30) - s * i * .10); e(.04, s * .10, .12, .05, s * 1.2); c.tube([P(-.14, s * .02), P(-.34, s * .035), P(-.46, s * .03)], [.016 * k, .012 * k, .008 * k], { c: Y, k: .004 }); } for (let i = -1; i < 2; i++) e(-.20, i * .03, .09, .022, i * -.25); };
  const cloud = (c, x, y, r) => { for (const [a, b, k] of [[0, 0, .5], [-.55, -.05, .38], [.55, -.05, .38], [.12, .36, .34]]) c.ell(x + a * r, y + b * r, .05, k * r, k * r * .72, .045, { c: Y, k: .010 }); c.tube([[x - r * .9, y - r * .15, .05], [x - r * 1.5, y - r * .30, .045], [x - r * 1.9, y - r * .12, .03]], [.10 * r, .08 * r, .03 * r], { c: Y, k: .006 }); };
  { const c = new GG.Clay(), qf = t => 1 - .115 * Math.pow(Math.abs(Math.sin(2 * t)), 1.6); c.fine = true; plate(c, 1.36, 1, qf, [[0, 0, 1.10, .84], [.86, 0, .42, .36], [-.86, 0, .42, .36], [0, .60, .46, .32], [0, -.60, .46, .32]]); crane(c, -.42, .30, -2.6, .78); crane(c, .44, -.26, .9, .78); for (const [x, y, r] of [[.38, .56, .13], [.84, .22, .12], [.10, .16, .12], [-.10, -.30, .13], [-.62, -.30, .14], [-.94, .06, .11], [-.22, -.66, .11], [.20, .76, .09], [.86, -.24, .09], [-.70, .56, .09], [.10, -.52, .09]]) cloud(c, x, y, r); addB('medc', c, .020, .07); }
  { const c = new GG.Clay(); c.fine = true; for (let i = 0; i < 9; i++) for (let j = 0; j < 9 - i; j++) c.ell(.055 + i * .105, .055 + j * .105, 0, .075, .075, .040, { c: GN, k: .035 }); c.tube([[0, 1, .035], [.10, .86, .035], [.14, .70, .035], [.32, .60, .035], [.38, .44, .035], [.56, .38, .035], [.66, .20, .035], [.84, .13, .035], [1, 0, .035]], .030, { c: Y, k: .006, n: 3 }); crane(c, .26, .26, .78, .42); for (const [x, y, r] of [[.10, .52, .07], [.52, .10, .07], [.09, .76, .05], [.74, .07, .05], [.40, .10, .05], [.10, .12, .06]]) cloud(c, x, y, r); addB('chac', c, .018, .07); }
};
})();
