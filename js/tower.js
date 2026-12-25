/* 紫禁城 · tower：角樓。方亭四面出抱廈，三重檐：下檐一圈腰檐、中層四座歇山山面朝外、頂上十字脊鎏金寶頂。
   位置由衛星圖量得，檐口、山花、屋脊各高由官網角樓照片反算 */
(function () {
'use strict';
const GG = window.GG, E = GG.build = GG.build || {}, C = GG.C, PI = Math.PI, lerp = GG.lerp, W3 = [255, 255, 255], uvOf = n => GG.AT[n].uv;
const near = (B, f) => { const l = B.lod; B.lod = 1; B.lastKey = ''; f(); B.lod = l; B.lastKey = ''; };

/* 檻窗：紅漆檻板、n 扇菱花窗，框邊描金 */
function windows(B, x0, x1, z, H, n) {
  const red = C(0x8a2519), dk = C(0x742017), y0 = .98, y1 = H - .24, sk = .74, box = (a, b, c, d, t, col) => B.box('paint', a, b, z - .12, c, d, z + t, col || red, { f: 'sewtb', sky: sk });
  box(x0, 0, x1, y0 - .1, .02, dk); box(x0, y0 - .1, x1, y0 + .02, .09); box(x0, y1, x1, H, .06); box(x0, y0, x0 + .11, y1, .08); box(x1 - .11, y0, x1, y1, .08); box(x0, 0, x1, .14, .08);
  const u = uvOf('WIN4'), a = x0 + .11, b = x1 - .11, uv = [u[0], u[1], lerp(u[0], u[2], Math.min(1, n / 4)), u[3]];
  B.quad('atlas', [a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], uv, W3, [sk, sk, sk * .82, sk * .82]); GG.leaves(B, 'leafW', n, a, b, y0, y1, z);
  near(B, () => { const g = C(0xd9a040), q = (p, r, s, t, e) => B.box('gold', p, r, z + e, s, t, z + e + .014, g, { f: 'sewtb', sky: sk }), m = Math.max(1, Math.round((x1 - x0) / 1.4)); for (const [p, r, s, t, e] of [[a - .02, y0 + .03, b + .02, y1 - .02, .078], [x0 + .16, .24, x1 - .16, y0 - .2, .016]]) { const k = e < .05 ? m : 1; for (let i = 0; i < k; i++) { const A = lerp(p, s, i / k) + (i ? .07 : 0), D = lerp(p, s, (i + 1) / k) - (i < k - 1 ? .07 : 0); q(A, r, A + .022, t, e); q(D - .022, r, D, t, e); q(A, r, D, r + .022, e); q(A, t - .022, D, t, e); } } });
}

/* (x,z) 樓心；(sx,sz) 外角方位；(ox,oz) 兩面城牆中線交點。T 為墩臺自牆中線向內的深度 */
E.jiaolou = function (B, x, z, sx, sz, ox, oz, T) {
  const Y = 9.9, b0 = 1.4, R = [ox + sx * 4.31, oz + sz * 4.31, ox - sx * (T || 24.7), oz - sz * (T || 24.7)], q = [Math.min(R[0], R[2]), Math.min(R[1], R[3]), Math.max(R[0], R[2]), Math.max(R[1], R[3])], ins = { x: [ox - 3.05, ox + 3.05], z: [oz - 3.05, oz + 3.05] };
  GG.fort(B, [q], Y, { bt: .98, mat: 'brick', col: 0xe2ded6, foot: 0, par: f => (f === (sx > 0 ? 'e' : 'w') || f === (sz > 0 ? 's' : 'n')) ? { merlon: 1, h: .82 } : { h: .85, gaps: [f === 'e' || f === 'w' ? ins.z : ins.x] } });
  B.begin(x, z); B.push().move(x, Y, z);
  // 須彌座：內側兩面設階
  { const e = 1.19, L = 8.4, r = L - .2; B.push().move(-sx * e, 0, -sz * e); GG.platform(B, 2 * L, 2 * L, b0, {});
    for (const [k, inn] of [[0, sz < 0], [1, sx > 0], [2, sz > 0], [3, sx < 0]]) { B.push().rotY(-k * PI / 2); if (inn) { const g = k === 0 ? sx * e : k === 2 ? -sx * e : k === 1 ? sz * e : -sz * e; GG.rail(B, [[-r, r], [g - 1.2, r]], b0, { sp: 1.35 }); GG.rail(B, [[g + 1.2, r], [r, r]], b0, { sp: 1.35, skip1: true }); GG.stairs(B, g, L, 2.4, b0, { cheek: .22, tread: .3 }); } else GG.rail(B, [[-r, r], [r, r]], b0, { sp: 1.35, skip1: true }); B.pop(); } B.pop(); }
  B.push().move(0, b0, 0);
  const p = 2.83, c = 4.365, ao = 5.965, ai = 8.345, a = [sz > 0 ? ao : ai, sx > 0 ? ao : ai, sz > 0 ? ai : ao, sx > 0 ? ai : ao], red = C(0x7a2118), inn = a.map(v => v === ai), tk = { hw: .22, hh: .28, pitch: .29 };
  // 下檐
  E.foldLow(B, { p, c, a, h: 4.35, bh: .65, dg: .8, r: .23, ov: 1.9, d: 2.27, H: 1.2, y: 5.02, major: 1, beam: 'HEXI', hw: tk.hw, hh: tk.hh, pitch: tk.pitch, front: inn.map(v => v ? 'd' : ''), win: windows });
  // 中層：退進一步，平座上直接承斗栱，四面歇山
  const s2 = .35, p2 = p - s2, c2 = c - s2, a2 = a.map(v => v - s2), ov2 = 1.22, h2 = 6.55, dg2 = .78, R2 = Object.assign({ type: 'cross', P0: p2, C0: c2, as: a2, w: p, tg: 1.615, ov: ov2, Z: p2 + ov2, H: 2.5, y: 7.34, tile: 'Y', lift: .26, out: .14, rh: .38, rw: .25, chi: 1.08, beasts: 3, sp: .2, bs: .25, soffit: ov2, th: .3, nu: 11, nv: 7 }, tk);
  E.foldBand(B, { p: p2, c: c2, a: a2, h: h2, bh: .3, dg: dg2, r: .2, beam: 'HEXI', gap: GG.eaveGap(Object.assign({}, R2, { d: 0, A: R2.Z }), h2 + dg2, ov2) });
  B.box('paint', -c2 + .1, 5.9, -c2 + .1, c2 - .1, 7.86, c2 - .1, red, { f: 'nsew', sky: .5 }); a2.forEach((v, k) => { B.push().rotY(k * PI / 2); B.box('paint', -p2 + .1, 5.9, 0, p2 - .1, 7.86, v - .1, red, { f: 'sew', sky: .5 }); B.pop(); });
  GG.roof(B, R2);
  // 上層：四柱方身、兩道額枋，十字脊
  const h3 = 10.05, dg3 = .92, W = 2 * p, R3 = Object.assign({ type: 'cross', P0: p, C0: p, as: [p, p, p, p], w: 0, tg: 1.73, ov: 1.87, Z: p + 1.87, H: 3.45, y: 10.88, tile: 'Y', lift: .3, out: .18, rh: .46, rw: .3, chi: 1.5, beasts: 5, sp: .24, bs: .28, soffit: 1.6, th: .32, nu: 13, nv: 8 }, tk, { hw: .24, hh: .32 });
  B.box('paint', -p + .1, 7.4, -p + .1, p - .1, 11.86, p - .1, red, { f: 'nsew', sky: .5 }); for (const u of [-p, p]) for (const v of [-p, p]) GG.column(B, u, v, 7.6, h3, .2, { bh: .56, sky: .6 });
  GG.sides(B, W, W, (i, L, hd) => { const g = uvOf(i & 1 ? 'HEXI_B' : 'HEXI_A'), n = uvOf('SW_G'); B.quad('atlas', [-L / 2, h3 - 1.12, hd + .1], [L / 2, h3 - 1.12, hd + .1], [L / 2, h3 - .66, hd + .1], [-L / 2, h3 - .66, hd + .1], g, W3, .58); B.quad('atlas', [-L / 2, h3 - .66, hd + .06], [L / 2, h3 - .66, hd + .06], [L / 2, h3 - .54, hd + .06], [-L / 2, h3 - .54, hd + .06], n, GG.mul(W3, .7), .5); B.quad('atlas', [-L / 2, h3 - 1.12, hd - .1], [L / 2, h3 - 1.12, hd - .1], [L / 2, h3 - 1.12, hd + .1], [-L / 2, h3 - 1.12, hd + .1], n, W3, .4); });
  GG.entablature(B, W, W, h3, { bh: .56, dg: dg3, d3: 1, beam: 'HEXI', xs: [-p, p], zs: [-p, p], major: 0, r: .2, gap: GG.eaveGap(Object.assign({}, R3, { A: R3.Z }), h3 + dg3, 1.87) });
  GG.roof(B, R3);
  // 寶頂：覆蓮座、扁瓶、相輪兩重、寶珠
  { const y = R3.y + R3.H; B.lathe('metal', 0, y, 0, [[.62, -.1], [.66, .12], [.60, .26], [.46, .36], [.35, .42], [.34, .52], [.40, .62], [.50, .78], [.53, .92], [.49, 1.06], [.36, 1.18], [.26, 1.22], [.25, 1.26], [.34, 1.31], [.34, 1.36], [.22, 1.41], [.16, 1.47], [.18, 1.53], [.27, 1.58], [.26, 1.63], [.15, 1.68], [.11, 1.74], [.13, 1.80], [.18, 1.90], [.17, 2.00], [.10, 2.12], [.03, 2.24], [0, 2.27]], GG.Q && GG.Q.taa ? 28 : 16, C(0xe0a838), { sky: 1 }); }
  a.forEach((v, k) => { B.push().rotY(k * PI / 2); GG.solid(B, -p - .2, 0, p + .2, v + .2, 0, 9); B.pop(); }); GG.solid(B, -c - .15, -c - .15, c + .15, c + .15, 0, 9);
  B.pop(); B.pop(); GG.occupy(ox - sx * 10.2, oz - sz * 10.2, 30, 30);
};
})();
