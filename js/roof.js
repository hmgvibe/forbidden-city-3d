/* 紫禁城 · roof：廡殿、歇山、懸山／硬山、捲棚、攢尖、盝頂屋面；正脊、垂脊、鴟吻、走獸 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, clamp = GG.clamp, lerp = GG.lerp;
const TILE = { Y: 0xe3a838, G: 0x2c7f4c, B: 0x2a62a8, K: 0x3a3e42, P: 0x5a3f86, C: 0x2f8f9a, X: 0x8d9094, GD: 0xf0c050 };
GG.TILE = TILE;
const prof = (v, c) => v * (1 - c) + c * v * v;
GG.roofProf = prof;

/* 單坡：局部座標 +z 為坡向，x 為沿檐。L(v)=半長，D(v)=距中心進深，Y(v)=高 */
function slope(B, s) {
  const { L, D, Y, cor, bands, pitch } = s, th = s.th, tl = pitch * .8, run = s.run, nuBase = s.nu;
  const pt = (t, v, dy) => { const l = L(v), x = l * (1.5 * t - .5 * t * t * t), q = l - Math.abs(x), k = cor(q, v), sg = x < 0 ? -1 : 1; return [x + sg * s.out * k * (s.tk || 1), Y(v) + s.lift * k + (dy || 0), D(v) + s.out * k, x]; };
  for (const b of bands) {
    const v0 = b[0], v1 = b[1], nv = Math.max(2, Math.round(s.nv * (v1 - v0)));
    B.grid(s.mat || 'tile', nuBase, nv, (i, j, p) => { const v = lerp(v0, v1, j), q = pt(i * 2 - 1, v); p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; p[3] = q[3] / pitch; p[4] = run * v / tl; p[5] = 1; }, C(b[2]));
  }
  const e = (x, v) => { const l = L(v), q = Math.max(0, l - Math.abs(x)), k = cor(q, v), sg = x < 0 ? -1 : 1; return [x + sg * s.out * k * (s.tk || 1), Y(v) + s.lift * k, D(v) + s.out * k]; }, E = GG.EAVE, k0 = th / .42;
  { const a = pt(0, 0), b = pt(0, .02); s.v1 = E.DL * k0 / (Math.hypot(a[1] - b[1], a[2] - b[2]) / .02); s.two = s.fascia !== false && s.vs > s.v1 * 1.6; }
  if (s.vs > 0) { // 椽望底面：外段望板承飛椽，內段檐椽
    const rows = s.two ? [[0, s.v1, -E.TB * k0, 1, .74, .62], [s.v1, s.vs, -th, 2, .66, .46]] : [[0, s.vs, -th, 2, .74, .46]];
    for (const [a, b, dy, n0, k1, k2] of rows) { const n = Math.max(n0, Math.ceil((b - a) * s.nv * 1.02)); B.grid('rafter', nuBase, n, (i, j, p) => { const v = lerp(a, b, j), q = pt(i * 2 - 1, v, dy); p[0] = q[0]; p[1] = q[1]; p[2] = q[2] - (a ? 0 : .03 * (1 - j)); p[3] = q[3] / (pitch * 1.05) + .5; p[4] = v * 8; p[5] = lerp(k1, k2, j); }, C(0xffffff), true); }
  }
  if (s.fascia !== false) GG.eaveRow(B, s, e, bands[0][2]);
}

/* 脊剖面。脊腳往下埋進瓦面：瓦面向兩側下斜，脊底若只到脊線，斜看會露出一線天 */
const foot = (w, P) => { const d = w * .62, n = P.length - 1; return [[-w * .5, -d]].concat(P.map((p, i) => i === 0 || i === n ? [p[0], -d] : p)); };
const ridgeProf = (w, h) => foot(w, [[w * .5, 0], [w * .5, h * .16], [w * .36, h * .22], [w * .36, h * .62], [w * .48, h * .68], [w * .48, h * .78], [w * .26, h * .92], [0, h], [-w * .26, h * .92], [-w * .48, h * .78], [-w * .48, h * .68], [-w * .36, h * .62], [-w * .36, h * .22], [-w * .5, h * .16], [-w * .5, 0]]);
const ridgeProfS = (w, h) => foot(w, [[w * .5, 0], [w * .4, h * .7], [0, h], [-w * .4, h * .7], [-w * .5, 0]]);
/* 挑出山面的瓦底：瓦面是單面，從下往上看要有底板。x0..x1 為挑出範圍，zf(v)、yf(v) 為坡面 */
function verge(B, x0, x1, zf, yf, v0, v1, n) {
  const c = C(0x6e241b); for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < n; i++) { const a = lerp(v0, v1, i / n), b = lerp(v0, v1, (i + 1) / n), ya = yf(a) - .05, yb = yf(b) - .05, za = zf(a) * sz, zb = zf(b) * sz, P = [[x0 * sx, ya, za], [x1 * sx, ya, za], [x1 * sx, yb, zb], [x0 * sx, yb, zb]]; sx * sz > 0 ? B.quad('paint', P[3], P[2], P[1], P[0], [0, 0, 1, 1], c, .5) : B.quad('paint', P[0], P[1], P[2], P[3], [0, 0, 1, 1], c, .5); }
}
GG.ridgeProf = ridgeProf;

/* 鴟吻：口朝 +x，高 s */
const CHI = [[-.34, 0], [.30, 0], [.31, .1], [.14, .15], [.11, .25], [.30, .31], [.47, .33], [.46, .44], [.32, .50], [.22, .57], [.10, .63], [.05, .73], [.09, .85], [.20, .91], [.31, .87], [.33, .77], [.27, .72], [.21, .76], [.24, .81], [.18, .83], [.15, .76], [.21, .66], [.34, .65], [.43, .76], [.40, .92], [.25, 1.01], [.05, .99], [-.09, .87], [-.13, .70], [-.26, .58], [-.35, .38]];
const tint = c => { const t = v => Math.pow(v / 255, 1); return new THREE.Color(t(c[0]), t(c[1]), t(c[2])); };
const put = (B, set, col) => GG.SC[set].add(B.matrix4(), tint(col), B.layer);
function chiwen(B, x, y, z, s, dir, col, full) {
  if (s < .05) return;
  if (GG.SC.chiw) { B.push().move(x, y, z); if (dir < 0) B.rotY(Math.PI); B.scale(s, s, s); put(B, s > 1.6 && GG.SC.chiwL ? 'chiwL' : 'chiw', col); B.pop(); return; }
  B.push().move(x, y, z); if (dir < 0) B.rotY(Math.PI); B.scale(s, s, s);
  B.extrude('glaze', CHI, .27, col, { bevel: full ? .035 : 0 });
  B.push().move(-.17, .6, 0).rotZ(.12); B.extrude('glaze', [[-.06, 0], [.06, 0], [.05, .16], [.11, .3], [.07, .4], [0, .36], [-.07, .4], [-.11, .3], [-.05, .16]], .17, GG.mul(col, 1.08)); B.pop();
  if (full) {
    for (const m of [-1, 1]) { B.ball('glaze', .17, .45, m * .13, .055, .055, .035, C(0xf4ead0), 6, 4); B.ball('glaze', .30, .37, m * .1, .10, .045, .05, GG.mul(col, .85), 6, 4); B.ball('glaze', -.12, .32, m * .125, .15, .17, .03, GG.mul(col, .9), 7, 5); B.ball('glaze', .2, .06, m * .1, .12, .05, .04, GG.mul(col, .9), 6, 4); }
    B.ball('glaze', -.38, .3, 0, .08, .09, .08, GG.mul(col, .92), 6, 4); B.box('glaze', .12, .22, -.08, .3, .25, .08, C(0x8a2f1c));
  }
  B.pop();
}
/* 走獸：面向 +x，高 s */
function beast(B, k, s, col) {
  if (GG.SC.beast && s !== 1) { B.push().scale(s, s, s); put(B, k ? 'beast' : 'xian', col); if (k && GG.SC.bt1) put(B, 'bt' + [0, 1, 2, 3, 4, 4, 3, 5, 6, 6, 7][Math.min(k, 10)], col); B.pop(); return; }
  const b = (x, y, z, rx, ry, rz, c) => B.ball('glaze', x * s, y * s, z * s, rx * s, ry * s, rz * s, c || col, 5, 4);
  if (k === 0) { // 騎鳳仙人
    b(0, .3, 0, .34, .2, .16); b(.32, .46, 0, .1, .16, .09); b(.42, .56, 0, .1, .07, .06); b(-.36, .48, 0, .16, .22, .05); b(-.02, .62, 0, .13, .24, .13, GG.mul(col, .85)); b(0, .94, 0, .1, .12, .1); return;
  }
  b(-.08, .34, 0, .2, .34, .17); b(.12, .30, .08, .07, .3, .06); b(.12, .30, -.08, .07, .3, .06); b(-.2, .1, 0, .2, .11, .2); b(.08, .74, 0, .16, .17, .14); b(.24, .7, 0, .1, .08, .09);
  if (k === 2 || k === 9) b(-.05, .72, 0, .1, .28, .06); else for (const m of [-1, 1]) b(.0, .96, m * .08, .04, .12, .04); b(-.3, .42, 0, .07, .26, .05);
}
function headBeast(B, s, col) { // 垂獸／戧獸
  if (GG.SC.headb) { B.push().scale(s, s, s); put(B, s > .8 && GG.SC.headbL ? 'headbL' : 'headb', col); B.pop(); return; }
  B.extrude('glaze', [[-.32, 0], [.2, 0], [.42, .2], [.36, .42], [.2, .5], [.12, .7], [.02, .96], [-.06, .7], [-.2, .92], [-.24, .6], [-.38, .4]].map(p => [p[0] * s, p[1] * s]), .3 * s, col, { bevel: .04 * s });
}

/* 沿檐角上行的脊：path 自檐角（低）至高處 */
function hip(B, path, w, h, col, o) {
  // 前段低脊承走獸
  const L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]));
  const at = d => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const t = clamp((d - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1), a = path[i - 1], b = path[i]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
  const n = o.beasts || 0, sp = o.sp || .5, fl = n ? (n + 1.6) * sp : 0, tot = L[L.length - 1], cut = Math.min(fl, tot * .7), P = o.full ? ridgeProf : ridgeProfS;
  const sub = (a, b, k) => { const r = []; for (let i = 0; i <= k; i++) r.push(at(lerp(a, b, i / k))); return r; };
  if (cut > .2) { B.sweep('glaze', sub(0, cut, 5), P(w * .8, h * .55), col); }
  B.sweep('glaze', sub(cut, tot, Math.max(4, path.length - 2)), P(w, h), col);
  if (n) {
    const dir = (d) => { const a = at(Math.max(0, d - .1)), b = at(d + .1); return [Math.atan2(-(a[2] - b[2]), a[0] - b[0]), Math.atan2(a[1] - b[1], Math.hypot(a[0] - b[0], a[2] - b[2]))]; };
    const s = o.bs || sp * 1.05, step = (cut - sp * .9) / (n + .4);
    for (let i = 0; i <= n; i++) { const d = sp * .25 + i * step, p = at(d), q = dir(d); B.push().move(p[0], p[1] + h * .5, p[2]).rotY(q[0]).rotZ(q[1] * .4); beast(B, i, s * (i ? .999 : 1.05), col); B.pop(); }
    const p = at(cut), q = dir(cut); B.push().move(p[0], p[1] + h * .3, p[2]).rotY(q[0]); headBeast(B, h * 1.7, col); B.pop();
  }
}

/* 主函式。所有尺寸為半寬（含出檐）；y＝檐口高、H＝檐口至脊高 */
GG.roof = function (B, o) {
  const Z = o.Z, A = o.A || Z, H = o.H, y0 = o.y, c = o.c === undefined ? .36 : o.c, pitch = o.pitch || .34, t = o.type, tint = TILE[o.tile || 'Y'], trim = o.trim ? TILE[o.trim] : null, major = o.major;
  const col = C(trim && o.ridgeTrim !== false ? trim : tint), rcol = GG.mul(col, .96), th = o.th || (major ? .42 : .32), lift = o.lift === undefined ? (major ? 1.15 : .5) : o.lift, out = o.out === undefined ? lift * .55 : o.out, Lc = o.Lc || Math.min(A, Z) * .62 + 1, vL = o.vL || .55;
  const bands = trim ? [[0, o.trimW || .17, trim], [o.trimW || .17, 1, tint]] : [[0, 1, tint]];
  const Y = v => y0 + H * prof(v, c), cor = (q, v) => (q >= Lc || v >= vL) ? 0 : Math.pow(1 - q / Lc, 2.1) * Math.pow(1 - v / vL, 1.6);
  const run = Math.hypot(Z, H), hw = o.hw || (major ? .42 : .28), hh = o.hh || (major ? .62 : .36), nu = o.nu || (major ? 28 : 12), nv = o.nv || (major ? 10 : 6);
  const full = o.full === undefined ? major : o.full, base = { lite: o.lite, Y, cor, bands, pitch, th, run, nu, nv, lift, out, fascia: o.fascia, mat: o.mat };
  const N = full ? 9 : 6, hipPath = (hx, hz, v1) => { const r = []; for (let i = 0; i <= N; i++) { const v = v1 * i / N, k = cor(0, v); r.push([hx(v) + out * k + (i ? 0 : .02), Y(v) + lift * k - .02, hz(v) + out * k]); } return r; };
  const four = fn => { for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) fn(sx, sz); };
  const mir = (p, sx, sz) => p.map(q => [q[0] * sx, q[1], q[2] * sz]);
  const mainRidge = (R, y, cs) => {
    const h = o.rh || (major ? .95 : .5), w = o.rw || (major ? .5 : .32);
    B.sweep('glaze', [[-R, y - .08, 0], [0, y - .08, 0], [R, y - .08, 0]], full ? ridgeProf(w, h) : ridgeProfS(w, h), rcol);
    const s = o.chi || cs || (major ? 2.4 : 1.0); if (s > 0) { chiwen(B, -R + s * .18, y - .12, 0, s, 1, rcol, major); chiwen(B, R - s * .18, y - .12, 0, s, -1, rcol, major); }
  };
  const vs = d => clamp(((o.soffit === undefined ? .95 : o.soffit) + 1.4) / d, 0, .8);

  if (t === 'wudian') {
    const R = o.R === undefined ? Math.max(.6, A - Z * .88) : o.R, X = v => A - (A - R) * v, Zz = v => Z * (1 - v);
    for (const a of [0, Math.PI]) { B.push().rotY(a); slope(B, Object.assign({}, base, { L: X, D: Zz, vs: vs(Z) })); B.pop(); }
    for (const a of [Math.PI / 2, -Math.PI / 2]) { B.push().rotY(a); slope(B, Object.assign({}, base, { L: Zz, D: X, vs: vs(A - R), nu: Math.max(10, nu * .7 | 0) })); B.pop(); }
    four((sx, sz) => hip(B, mir(hipPath(X, Zz, 1), sx, sz), hw, hh, rcol, { beasts: o.beasts, sp: o.sp, full }));
    mainRidge(R, y0 + H);
  } else if (t === 'xieshan' || t === 'juanxie') {
    const Gx = o.Gx || Math.max(A * .5, A - Z * .52), g0 = Gx - (major ? .5 : .32), vg = (A - Gx) / Z, X = v => v < vg ? A - Z * v : Gx, Zz = v => Z * (1 - v), ve = (A - g0) / Z, jp = t === 'juanxie';
    const Yj = jp ? v => y0 + H * (v < .86 ? prof(v, c) : prof(.86, c) + (1 - prof(.86, c)) * .62 * (1 - Math.pow(1 - (v - .86) / .14, 2))) : Y;
    // 前後坡（分兩段以保留山面折線）
    for (const a of [0, Math.PI]) { B.push().rotY(a);
      const cut = []; for (const b of bands) { if (b[0] < vg && b[1] > vg) cut.push([b[0], vg, b[2]], [vg, b[1], b[2]]); else cut.push(b); }
      slope(B, Object.assign({}, base, { L: X, D: Zz, Y: Yj, bands: cut, vs: vs(Z), nv: nv + (jp ? 4 : 0) })); B.pop(); }
    const yb = Y(ve);
    for (const a of [Math.PI / 2, -Math.PI / 2]) { B.push().rotY(a);
      const sb = []; for (const b of bands) if (b[0] < ve) sb.push([b[0], Math.min(b[1], ve), b[2]]);
      slope(B, Object.assign({}, base, { L: Zz, D: v => A - Z * v, bands: sb, vs: vs(Z), nv: Math.max(4, nv), nu: Math.max(8, nu * .6 | 0) }));
      // 山花 + 博風
      const n = 8, uv = GG.AT.GABLE.uv, wz = Z * (1 - ve), g = [];
      for (let i = -n; i <= n; i++) { const z = wz * i / n; g.push([z, Yj(1 - Math.abs(z) / Z) - .04]); }
      for (let i = 0; i < g.length - 1; i++) { const u0 = lerp(uv[0], uv[2], i / (g.length - 1)), u1 = lerp(uv[0], uv[2], (i + 1) / (g.length - 1)), top = Yj(1), f = y => lerp(uv[1], uv[3], clamp((y - yb) / (top - yb), 0, 1)); const k = B.bucket('atlas'); k.need(4, 6); const q = B.vert(k, g[i][0], yb - .1, g0, 0, 0, 1, u0, uv[1], C(0xffffff), .85); B.vert(k, g[i + 1][0], yb - .1, g0, 0, 0, 1, u1, uv[1], C(0xffffff), .85); B.vert(k, g[i + 1][0], g[i + 1][1], g0, 0, 0, 1, u1, f(g[i + 1][1]), C(0xffffff), .7); B.vert(k, g[i][0], g[i][1], g0, 0, 0, 1, u0, f(g[i][1]), C(0xffffff), .7); B.tri(k, q, q + 1, q + 2); B.tri(k, q, q + 2, q + 3); }
      const bh = major ? .75 : .42, wood = C(0x8e2a1e);
      for (const m of [-1, 1]) { const M = 6; for (let i = 0; i < M; i++) { const v0 = lerp(vg * .98, 1, i / M), v1 = lerp(vg * .98, 1, (i + 1) / M), p = [Z * (1 - v0) * m, Yj(v0)], q = [Z * (1 - v1) * m, Yj(v1)], x = Gx - .02; const a0 = [p[0], p[1] - bh, x], a1 = [q[0], q[1] - bh, x], b1 = [q[0], q[1] - .05, x], b0 = [p[0], p[1] - .05, x]; m > 0 ? B.quad('paint', a1, a0, b0, b1, [0, 0, 1, 1], wood, .85) : B.quad('paint', a0, a1, b1, b0, [0, 0, 1, 1], wood, .85); if (full) for (const t of [.25, .75]) { const zz = lerp(p[0], q[0], t), yy = lerp(p[1], q[1], t) - bh * .5; B.ball('metal', zz, yy, x, .07, .07, .03, C(0xf0c050), 5, 3); } } }
      // 博脊
      B.sweep('glaze', [[-wz * .98, yb + .02, g0 + .22], [0, yb + .02, g0 + .22], [wz * .98, yb + .02, g0 + .22]], ridgeProfS(hw * .8, hh * .7), rcol);
      B.pop(); }
    verge(B, g0 - .06, Gx - .01, Zz, Yj, vg * .9, 1, jp ? 8 : 6);
    four((sx, sz) => {
      hip(B, mir(hipPath(v => A - Z * v, Zz, vg * 1.0), sx, sz), hw, hh * .9, rcol, { beasts: o.beasts, sp: o.sp, full });
      const r = []; for (let i = 0; i <= 7; i++) { const v = lerp(vg * .92, jp ? .93 : .995, i / 7); r.push([(Gx - hw * .5) * sx, Yj(v) - .03, Z * (1 - v) * sz]); }
      B.sweep('glaze', r, full ? ridgeProf(hw, hh) : ridgeProfS(hw, hh), rcol);
      if (major || o.chi !== 0) { const p = r[0]; B.push().move(p[0], p[1] + hh * .2, p[2]).rotY(sz > 0 ? -Math.PI / 2 : Math.PI / 2); headBeast(B, hh * (major ? 1.6 : 1.4), rcol); B.pop(); }
    });
    if (jp) { for (const s of [-1, 1]) B.sweep('glaze', [[(Gx - hw * .5) * s, Yj(1) - .06, Z * .09], [(Gx - hw * .5) * s, Yj(1) - .02, 0], [(Gx - hw * .5) * s, Yj(1) - .06, -Z * .09]], ridgeProfS(hw, hh), rcol); }
    else mainRidge(Gx + .02, y0 + H);
  } else if (t === 'gable' || t === 'juanpeng') { // 硬山／懸山／捲棚
    const jp = t === 'juanpeng', Yj = jp ? v => y0 + H * (v < .84 ? prof(v, c) : prof(.84, c) + (1 - prof(.84, c)) * .6 * (1 - Math.pow(1 - (v - .84) / .16, 2))) : Y;
    for (const a of [0, Math.PI]) { B.push().rotY(a); slope(B, Object.assign({}, base, { L: () => A, D: v => Z * (1 - v), Y: Yj, cor: () => 0, vs: vs(Z), nu: o.nu || 2, nv: jp ? nv + 3 : nv })); B.pop(); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const r = []; for (let i = 0; i <= 5; i++) { const v = lerp(0, jp ? .94 : 1, i / 5); r.push([(A - hw * .45) * sx, Yj(v) - .02, Z * (1 - v) * sz]); } B.sweep('glaze', r, ridgeProfS(hw, hh), rcol, { caps: true }); if (o.headB !== false) { const p = r[1]; B.push().move(p[0], p[1] + hh * .3, p[2]).rotY(sz > 0 ? -Math.PI / 2 : Math.PI / 2); headBeast(B, hh * 1.25, rcol); B.pop(); } }
    verge(B, A - Math.min(1.3, A * .4), A, v => Z * (1 - v), Yj, 0, 1, jp ? 8 : 6);
    if (jp) for (const s of [-1, 1]) B.sweep('glaze', [[(A - hw * .45) * s, Yj(1) - .04, Z * .08], [(A - hw * .45) * s, Yj(1), 0], [(A - hw * .45) * s, Yj(1) - .04, -Z * .08]], ridgeProfS(hw, hh), rcol);
    else mainRidge(A, y0 + H, o.chi === undefined ? .8 : o.chi);
  } else if (t === 'cuanjian') { // 多角攢尖；sides=4/6/8；圓＝24
    const n = o.sides || 4, tn = Math.tan(Math.PI / n), round = n > 12, cr = round ? () => 0 : cor;
    for (let k = 0; k < n; k++) { B.push().rotY(k * Math.PI * 2 / n + (o.a0 || 0)); slope(B, Object.assign({}, base, { L: v => Z * tn * (1 - v) + .001, D: v => Z * (1 - v), cor: cr, tk: tn, vs: vs(Z), nu: round ? 2 : Math.max(8, nu * (n > 4 ? .5 : .8) | 0) })); B.pop(); }
    if (!round) for (let k = 0; k < n; k++) { B.push().rotY(k * Math.PI * 2 / n + (o.a0 || 0)); const r = []; for (let i = 0; i <= N; i++) { const v = i / N * .97, q = cor(0, v); r.push([Z * tn * (1 - v) + out * q * tn, Y(v) + lift * q - .02, Z * (1 - v) + out * q]); } hip(B, r, hw, hh, rcol, { beasts: o.beasts, sp: o.sp, full }); B.pop(); }
    GG.finial(B, 0, y0 + H - .1, 0, o.fin || (major ? 2.6 : 1.4), o.finMat, o.finCol);
  } else if (t === 'skirt') { // 重檐下層／盝頂：外矩形 A×Z，內矩形 A-d × Z-d2
    const d = o.d, R1 = A - d, R2 = Z - d, X = v => A - d * v, Zz = v => Z - d * v, rn = Math.hypot(d, H);
    for (const [a, L, D] of [[0, X, Zz], [Math.PI, X, Zz], [Math.PI / 2, Zz, X], [-Math.PI / 2, Zz, X]]) { B.push().rotY(a); slope(B, Object.assign({}, base, { L, D, run: rn, vs: clamp((o.soffit === undefined ? .95 : o.soffit) / d, 0, .85), nv: Math.max(4, nv * .6 | 0) })); B.pop(); }
    four((sx, sz) => hip(B, mir(hipPath(X, Zz, 1), sx, sz), hw * .9, hh * .85, rcol, { beasts: o.beasts, sp: o.sp, full }));
    if (o.collar !== false) { const y = y0 + H - .05, p = full ? ridgeProf(hw * 1.1, hh * .95) : ridgeProfS(hw, hh); for (const s of [-1, 1]) { B.sweep('glaze', [[-R1 - .1, y, R2 * s], [0, y, R2 * s], [R1 + .1, y, R2 * s]], p, rcol); B.sweep('glaze', [[R1 * s, y, -R2 - .1], [R1 * s, y, 0], [R1 * s, y, R2 + .1]], p, rcol); }
      if (o.cornerChi) four((sx, sz) => { chiwen(B, R1 * sx, y - .05, (R2) * sz, o.cornerChi, -sx, rcol, false); }); }
    if (o.lu) { B.box('tile', -R1, y0 + H - .1, -R2, R1, y0 + H + .05, R2, C(tint), { f: 't', uv: 1 / pitch }); GG.finial(B, 0, y0 + H, 0, o.fin || 3, 'metal'); }
  }
};
/* 寶頂 */
GG.finial = function (B, x, y, z, s, mat, colr) {
  const c = C(colr || 0xf2c04a), p = [[.24, -.4], [.28, -.14], [.35, -.1], [.35, .06], [.24, .1], [.2, .16], [.3, .2], [.3, .25], [.2, .29], [.17, .36], [.28, .44], [.34, .56], [.33, .68], [.24, .8], [.12, .88], [.09, .92], [.06, 1], [0, 1.04]].map(q => [q[0] * s, q[1] * s]);
  B.lathe(mat || 'metal', x, y, z, p, 16, c, { sky: 1 });
};
GG.roofInstances = function (mk, D) {
  const w = [255, 255, 255], M = GG.M.glaze, S = GG.SC, N = {};
  N.chiw = [mk('glaze', b => chiwen(b, 0, 0, 0, 1, 1, w, true)), mk('glaze', b => b.extrude('glaze', [[-.34, 0], [.3, 0], [.14, .22], [.46, .36], [.1, .62], [.34, .68], [.38, .92], [.05, 1.2], [-.2, .7], [-.35, .38]], .27, w))];
  N.headb = [mk('glaze', b => headBeast(b, 1, w)), mk('glaze', b => b.extrude('glaze', [[-.32, 0], [.25, 0], [.4, .3], [.02, .95], [-.38, .4]], .3, w))];
  N.beast = [mk('glaze', b => beast(b, 1, 1, w)), mk('glaze', b => { b.box('glaze', -.24, 0, -.14, .18, .6, .14, w, { f: 'nsew' }); b.box('glaze', -.08, .6, -.1, .26, 1, .1, w, { f: 'nsewt' }); })];
  N.xian = [mk('glaze', b => beast(b, 0, 1, w)), mk('glaze', b => { b.box('glaze', -.4, .15, -.12, .4, .5, .12, w, { f: 'nsew' }); b.box('glaze', -.12, .5, -.1, .12, 1.05, .1, w, { f: 'nsewt' }); })];
  const o = { chiw: [60, 900, 1], headb: [45, 260, 1], beast: [42, 190, 1], xian: [42, 190, 1] }; for (const k in o) S[k] = new GG.Scatter(k, N[k][0], N[k][1], M, { dist: o[k][0] * D, max: o[k][1] * D, cell: 110, colored: true, castFar: k === 'chiw' });
};
GG.chiwen = chiwen; GG.headBeast = headBeast; GG.hipRidge = hip;
})();
