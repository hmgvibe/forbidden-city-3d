/* 紫禁城 · roof：廡殿（推山）、歇山（收山）、硬山／懸山、捲棚、勾連搭、攢尖、盝頂、窩角屋面；
   正脊、垂脊、戧脊、排山勾滴、當溝、角梁套獸、鴟吻、走獸 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, clamp = GG.clamp, lerp = GG.lerp, PI = Math.PI;
/* Y 黃 G 綠 B 藍 N 寶藍 K 黑 P 紫 C 孔雀藍 E 翡翠 X 灰 GD 鎏金 */
const TILE = { Y: 0xd79243, G: 0x42684e, B: 0x2a62a8, N: 0x22325f, K: 0x3a3e42, P: 0x553c66, C: 0x3a97a2, E: 0x2f9478, T: 0x4c9896, V: 0x716878, X: 0x8d9094, GD: 0xe4b75a, R: 0x9c2c22 };
GG.TILE = TILE;
const prof = (v, c) => v * (1 - c) + c * v * v;
GG.roofProf = prof;
/* 捲棚頂：近脊一段改成圓弧 */
const jpf = (v, k, c) => v < k ? prof(v, c) : prof(k, c) + (1 - prof(k, c)) * .61 * (1 - Math.pow(1 - (v - k) / (1 - k), 2));
GG.roofProfT = (t, v, c) => t === 'juanpeng' || t === 'rolls' ? jpf(v, .84, c) : t === 'juanxie' ? jpf(v, .86, c) : prof(v, c);
/* 翼角：官式起翹平緩，只動檐角一小段。斗栱頂的填板（hall.js）用同一組公式 */
GG.eaveLift = major => major ? .74 : .40;
GG.eaveLc = (A, Z, ov) => ov ? Math.min(Math.min(A, Z) * .92, ov * 2.1 + .8) : Math.min(A, Z) * .62 + 1;
GG.eaveVL = (run, Lc) => clamp(Lc * 1.1 / run, .3, .95);
GG.eaveCor = (q, v, Lc, vL) => (q >= Lc || v >= vL) ? 0 : Math.pow(1 - Math.max(0, q) / Lc, 2.1) * Math.pow(1 - v / vL, 1.6);
/* 斗栱頂到簷底的淨高：r 為屋面參數，top 為斗栱頂高，e 為牆面到檐口的水平距離。直接呼叫 entablature 的亭閣用它，免得填板穿出瓦面 */
GG.eaveGap = (r, top, e) => { const run = r.d || r.Z, v = Math.min(1, e / run), Lc = r.Lc || GG.eaveLc(r.A || r.Z, r.Z, r.ov), vL = GG.eaveVL(run, Lc), y = r.y + r.H * prof(v, r.c || .36) - (r.th || .32) * .62 - top; return q => Math.max(.03, y + (r.lift === undefined ? .4 : r.lift) * GG.eaveCor(q, v, Lc, vL)); };

/* 單坡：局部座標 +z 為坡向，x 為沿檐。L(v)=半長（或 XL、XR 兩端），D(v)=距中心進深，Y(v)=高。
   bands 每條 [v0, v1, 色, 左界, 右界]，界為 v 的函數 */
/* 壟距取整：一面坡排偶數壟，檐口、當溝都從同一起點數 */
const fit = (L, p) => L < .5 ? p : L / (2 * Math.max(1, Math.round(L / p / 2)));
function slope(B, s) {
  const { D, Y, cor, bands } = s, lo0 = (s.XL || (v => -s.L(v)))(0), hi0 = (s.XR || s.L)(0), pitch = fit(hi0 - lo0, s.pitch), sp = fit(hi0 - lo0, s.pitch * 1.05), u0 = hi0 - lo0 < .5 ? hi0 : lo0, th = s.th, tl = s.pitch * .8, run = s.run, nuBase = s.nu, sym = !s.XL, XR = s.XR || s.L, XL = s.XL || (v => -s.L(v)), KR = s.KR || s.LC || XR, KL = s.KL || (s.LC ? v => -s.LC(v) : XL); // LC：起翹所依的角線，歇山上段仍從山花線起算，上下段才接得平
  const at = (x, v, dy) => { const kb = s.nr ? 0 : cor(KR(v) - x, v), ka = s.nl ? 0 : cor(x - KL(v), v), k = Math.max(ka, kb), sg = kb >= ka ? 1 : -1; return [x + sg * s.out * k * (s.tk || 1), Y(v) + s.lift * k + (dy || 0), D(v) + s.out * k, x]; };
  const fx = t => 1.5 * t - .5 * t * t * t, pt = (t, v, dy) => { const a = XL(v), b = XR(v); return at((a + b) / 2 + (b - a) / 2 * fx(t), v, dy); };
  const U = s.rad ? (x, v) => x / Math.max(1e-4, XR(v)) * s.rad / 2 : x => (x - u0) / pitch;
  /* 翼角飛椽：近檐角一段，椽子由角梁根部呈扇形散開 */
  const l0 = XR(0), W0 = hi0 - lo0, hR = !sym && !s.nr && XR(0) - XR(.2) > .01, hL = !sym && !s.nl && XL(.2) - XL(0) > .01, fan = sym && s.fan ? Math.min(s.fan, l0 * .8) : 0; // 兩端不對稱的坡：收成角線的那一端也要放射，不然椽尾會從鄰坡瓦面穿出
  const fR = sym ? fan : hR && s.fanA ? Math.min(s.fanA, W0 * (hL ? .4 : .8)) : 0, fL = sym ? fan : hL && s.fanA ? Math.min(s.fanA, W0 * (hR ? .4 : .8)) : 0, aR = hi0 - fR, aL = lo0 + fL, wR = v => Math.max(.06, XR(v) - aR), wL = v => Math.max(.06, aL - XL(v));
  const fanU = (x, v) => fR && x > aR ? aR + (x - aR) * fR / wR(v) : fL && x < aL ? aL + (x - aL) * fL / wL(v) : x, fanX = (x, v) => fR && x > aR ? aR + (x - aR) * wR(v) / fR : fL && x < aL ? aL + (x - aL) * wL(v) / fL : x;
  const kb = B.rv && B.bucket(s.mat || 'tile'), kn = kb && kb.n;
  if (s.check) { // 三色方格
    const n = Math.max(1, Math.round(l0 / pitch)), m = Math.max(5, Math.round(run / tl / 1.5)), K = s.check.map(k => C(TILE[k]));
    for (let j = 0; j < m; j++) for (let i = -n; i < n; i++) { const v0 = j / m, v1 = (j + 1) / m, c0 = x => clamp(x, XL(v0), XR(v0)), c1 = x => clamp(x, XL(v1), XR(v1)), xa = i / n * l0, xb = (i + 1) / n * l0; if (c0(xb) - c0(xa) < .002) continue; const a = at(c0(xa), v0), b = at(c0(xb), v0), c = at(c1(xb), v1), d = at(c1(xa), v1); B.quad(s.mat || 'tile', a, b, c, d, [xa / pitch, run * v0 / tl, xb / pitch, run * v1 / tl], K[(((i + j) % 3) + 3) % 3], 1); }
  } else for (const b of bands) {
    const v0 = b[0], v1 = b[1], nv = Math.max(2, Math.round(s.nv * (v1 - v0))); if (v1 - v0 < .002) continue;
    if (b[3]) B.grid(s.mat || 'tile', b[5] || nuBase, nv, (i, j, p) => { const v = lerp(v0, v1, j), xa = b[3](v), xb = b[4](v), q = at(lerp(xa, xb, b[5] ? i : (fx(i * 2 - 1) + 1) / 2), v); p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; p[3] = U(q[3], v); p[4] = run * v / tl; p[5] = 1; }, C(b[2]));
    else B.grid(s.mat || 'tile', nuBase, nv, (i, j, p) => { const v = lerp(v0, v1, j), q = pt(i * 2 - 1, v); p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; p[3] = U(q[3], v); p[4] = run * v / tl; p[5] = 1; }, C(b[2]));
  }
  if (kb) B.rv.push(kb, kn, kb.n);
  const e = (x, v) => at(clamp(x, XL(v), XR(v)), v), E = GG.EAVE, k0 = th / .42;
  { const a = pt(0, 0), b = pt(0, .02); s.v1 = E.DL * k0 / (Math.hypot(a[1] - b[1], a[2] - b[2]) / .02); s.two = s.fascia !== false && s.vs > s.v1 * 1.6; }
  if (s.vs > 0) { // 椽望底面：外段望板承飛椽，內段檐椽
    const rows = s.two ? [[0, s.v1, -E.TB * k0, 1, .74, .62], [s.v1, s.vs, -th, 2, .66, .46]] : [[0, s.vs, -th, 2, .74, .46]];
    for (const [a, b, dy, n0, k1, k2] of rows) { const n = Math.max(n0, Math.ceil((b - a) * s.nv * 1.02)); B.grid('rafter', nuBase, n, (i, j, p) => { const v = lerp(a, b, j), q = pt(i * 2 - 1, v, dy); p[0] = q[0]; p[1] = q[1]; p[2] = q[2] - (a ? 0 : .03 * (1 - j)); p[3] = (fanU(q[3], v) - u0) / sp; p[4] = v * 8; p[5] = lerp(k1, k2, j); }, C(0xffffff), true); }
  }
  s.XL = XL; s.XR = XR; s.fanX = fanX; s.pitch = pitch; s.sp = sp;
  if (s.fascia !== false) GG.eaveRow(B, s, e, bands[0][2]); else if (s.vs > 0) B.grid(s.mat || 'tile', nuBase, 1, (i, j, p) => { const q = pt(i * 2 - 1, 0, (j - 1) * th - (j ? 0 : .01)); p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; p[3] = U(q[3], 0); p[4] = j * .3; p[5] = .8; }, C(bands[0][2])); // 石亭一類：簷口封邊
}

/* 脊剖面。脊腳往下埋進瓦面：瓦面向兩側下斜，脊底若只到脊線，斜看會露出一線天 */
const foot = (w, P, k) => { const d = w * (k || .62), n = P.length - 1; return [[-w * .5, -d]].concat(P.map((p, i) => i === 0 || i === n ? [p[0], -d] : p)); };
const mir2 = R => R.concat(R.slice(0, -1).reverse().map(q => [-q[0], q[1]]));
/* 當溝、群色條、通脊、扣脊筒瓦 */
const ridgeProf = (w, h, k) => foot(w, mir2([[w * .5, 0], [w * .5, h * .15], [w * .37, h * .20], [w * .34, h * .30], [w * .34, h * .60], [w * .37, h * .66], [w * .49, h * .70], [w * .49, h * .79], [w * .30, h * .84], [w * .23, h * .94], [0, h]]), k);
const ridgeProfM = (w, h, k) => foot(w, mir2([[w * .5, 0], [w * .47, h * .21], [w * .34, h * .26], [w * .34, h * .64], [w * .48, h * .70], [w * .26, h * .90], [0, h]]), k);
const ridgeProfQ = (w, h, k) => foot(w, mir2([[w * .5, 0], [w * .39, h * .25], [w * .39, h * .64], [w * .45, h * .74], [0, h]]), k); // 手機檔
const ridgeProfS = (w, h, k) => foot(w, [[w * .5, 0], [w * .4, h * .7], [0, h], [-w * .4, h * .7], [-w * .5, 0]], k);
const RV = { vk: 100 }; // 脊的 v 座標加 100，著色器據此畫分件接縫
/* 挑出山面的瓦底：瓦面是單面，從下往上看要有底板。x0..x1 為挑出範圍，zf(v)、yf(v) 為坡面，dr 為外緣隨排山下沉 */
function verge(B, x0, x1, zf, yf, v0, v1, n, dr, only, zc, szs) {
  const c = C(0x6e241b); dr = dr || 0; zc = zc || 0;
  for (const sx of only || [-1, 1]) for (const sz of szs || [-1, 1]) for (let i = 0; i < n; i++) { const a = lerp(v0, v1, i / n), b = lerp(v0, v1, (i + 1) / n), ya = yf(a) - .05, yb = yf(b) - .05, za = zc + zf(a) * sz, zb = zc + zf(b) * sz, P = [[x0 * sx, ya, za], [x1 * sx, ya - dr, za], [x1 * sx, yb - dr, zb], [x0 * sx, yb, zb]]; sx * sz > 0 ? B.quad('paint', P[3], P[2], P[1], P[0], [0, 0, 1, 1], c, .5) : B.quad('paint', P[0], P[1], P[2], P[3], [0, 0, 1, 1], c, .5); }
}
GG.ridgeProf = ridgeProf;

/* 排山：垂脊外側順山面外瀉的短瓦，勾頭滴水沿博縫排成弧線。q：xh 垂脊線、xe 外緣、dr 外緣下沉、Z 半跨、v0 下端、zc 卷心 */
function pai(B, q) {
  const { xh, xe, dr, Yj, Z } = q, N = q.lite ? 6 : 12, tl = q.pitch * .8, W = Math.hypot(xe - xh, dr), c = C(q.col), zc = q.zc || 0, v0s = q.v0s || [q.v0, q.v0]; // v0s：前（+z）後兩坡下端可不同
  const mk = v0 => { const P = []; let S = 0; for (let i = 0; i <= N; i++) { const v = lerp(v0, 1, i / N), z = Z * (1 - v), y = Yj(v); if (i) S += Math.hypot(z - P[i - 1][0], y - P[i - 1][1]); P.push([z, y, S]); } return { P, S }; }, A = mk(v0s[0]), E = v0s[1] === v0s[0] ? A : mk(v0s[1]);
  const pitch = fit(A.S + E.S, q.pitch);
  for (const sx of q.only || [-1, 1]) {
    for (const sz of [-1, 1]) { const { P, S } = sz < 0 ? A : E; for (let i = 0; i < N; i++) { let a = P[i], b = P[i + 1]; if (sx * sz < 0) { const t = a; a = b; b = t; } B.quad(q.mat || 'tile', [xe * sx, a[1] - dr, zc + a[0] * sz], [xe * sx, b[1] - dr, zc + b[0] * sz], [xh * sx, b[1] + .012, zc + b[0] * sz], [xh * sx, a[1] + .012, zc + a[0] * sz], [(S - a[2]) / pitch, 0, (S - b[2]) / pitch, W / tl], c, .98); } }
    const lo = sx > 0 ? E : A, hi = sx > 0 ? A : E, pos = t => { const { P, S } = t < 0 ? lo : hi, d = clamp(S - Math.abs(t), 0, S); let i = 1; while (i < N && P[i][2] < d) i++; const u = (d - P[i - 1][2]) / (P[i][2] - P[i - 1][2] || 1); return [(t < 0 ? -1 : 1) * lerp(P[i - 1][0], P[i][0], u) - zc * sx, lerp(P[i - 1][1], P[i][1], u) - dr, xe]; };
    B.push().rotY(sx * PI / 2); GG.eaveRow(B, { pitch, th: .32, L: () => hi.S, XL: () => -lo.S, XR: () => hi.S, lite: q.lite, only: 1, vs: 0 }, pos, q.col); B.pop();
  }
}

/* 鴟吻：口朝 +x，高 s。遠景用剪影，近景由 sculpt.js 塑 */
const CHI = [[-.33, 0], [.24, 0], [.28, .06], [.16, .13], [.17, .20], [.34, .24], [.45, .30], [.44, .40], [.36, .46], [.34, .56], [.41, .68], [.43, .82], [.38, .95], [.26, 1.01], [.14, .97], [.09, .87], [.14, .80], [.10, .72], [0, .70], [-.10, .72], [-.13, .80], [-.12, .92], [-.15, 1.0], [-.29, 1.0], [-.30, .92], [-.28, .80], [-.33, .74], [-.34, .56], [-.43, .54], [-.44, .45], [-.34, .42]];
const tint3 = c => new THREE.Color(c[0] / 255, c[1] / 255, c[2] / 255);
const put = (B, set, col) => GG.SC[set].add(B.matrix4(), tint3(col), B.layer);
function chiwen(B, x, y, z, s, dir, col, full) {
  if (s < .05) return;
  if (GG.SC.chiw) { B.push().move(x, y, z); if (dir < 0) B.rotY(PI); B.scale(s, s, s); put(B, s > 1.6 && GG.SC.chiwL ? 'chiwL' : 'chiw', col); B.pop(); return; }
  B.push().move(x, y, z); if (dir < 0) B.rotY(PI); B.scale(s, s, s); B.extrude('glaze', CHI, .22, col, { bevel: full ? .03 : 0 }); B.pop();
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
function headBeast(B, s, col) { // 垂獸／戧獸／套獸
  if (GG.SC.headb) { B.push().scale(s, s, s); put(B, s > .8 && GG.SC.headbL ? 'headbL' : 'headb', col); B.pop(); return; }
  B.extrude('glaze', [[-.32, 0], [.2, 0], [.42, .2], [.36, .42], [.2, .5], [.12, .7], [.02, .96], [-.06, .7], [-.2, .92], [-.24, .6], [-.38, .4]].map(p => [p[0] * s, p[1] * s]), .3 * s, col, { bevel: .04 * s });
}

/* 天溝：兩坡在陰角相交處一道淺槽，兩邊各一壟溝筒瓦。r 自檐口到脊，為瓦面交線；m 為各點坡度；兩側瓦面隨離線距離升高，槽底與槽邊也跟著墊高 */
const GOU = [[.25, -.03], [.225, .045], [.15, .05], [.095, .012]];
function gouRow(B, r, m, col) {
  const n = r.length, Q = [], K = GOU.concat(GOU.slice().reverse().map(q => [-q[0], q[1]])), c0 = GG.mul(col, .97), c1 = GG.mul(col, .72);
  for (let i = 0; i < n; i++) { const a = r[Math.max(0, i - 1)], b = r[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, sx = -(b[2] - a[2]) / l, sz = (b[0] - a[0]) / l, k = m[i] * .7071; Q.push(K.map(q => [r[i][0] + sx * q[0], r[i][1] + Math.abs(q[0]) * k + q[1], r[i][2] + sz * q[0]])); }
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < K.length; j++) B.quad('glaze', Q[i][j + 1], Q[i][j], Q[i + 1][j], Q[i + 1][j + 1], [0, 0, .1, .6], j === 3 || j === 2 || j === 4 ? c1 : c0, .85);
  // 檐口一端封口
  { const f = K.map((q, j) => [Q[0][j][0], r[0][1] + Math.abs(q[0]) * m[0] * .7071 - .09, Q[0][j][2]]); for (let j = 0; j + 1 < K.length; j++) B.quad('glaze', f[j + 1], f[j], Q[0][j], Q[0][j + 1], [0, 0, .1, .1], c0, .7); }
}
/* 當溝：脊腳與筒瓦之間的一塊塊舌片，只在近處畫。path 為脊線，w 為脊寬 */
function dgou(B, path, w, step, col, o) {
  if (!GG.SC.dgou || B.noGou) return; o = o || {}; const n = path.length, L = [0], ky = o.plan ? 0 : 1; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], (path[i][1] - path[i - 1][1]) * ky, path[i][2] - path[i - 1][2]));
  const tot = L[n - 1], c = tint3(GG.mul(col, .92)), sc = o.sc || step, ph = o.ph || 0, dp = o.dp, sides = o.side ? [o.side] : [-1, 1]; let i = 1;
  for (let m = Math.ceil((-ph + step * .2) / step); ; m++) { const d = ph + m * step; if (d > tot - step * .2) break; while (i < n - 1 && L[i] < d) i++; const a = path[i - 1], b = path[i], u = clamp((d - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, T = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], h = Math.hypot(T[0], T[2]) || 1, N = [-T[2] / h, 0, T[0] / h], Up = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]], g = Up[1] < 0 ? -1 : 1, p = [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
    const dy = dp === undefined ? w * .5 * Math.abs(T[1]) / h : dp, kx = step * (o.plan ? 1 / h : 1); /* dy：兩側瓦面低於脊線多少 */
    for (const s of sides) { const q = w * .5 - .015; GG.inst(B, 'dgou', p[0] + N[0] * q * s, p[1] - dy, p[2] + N[2] * q * s, [T[0] * kx * s, T[1] * kx * s, T[2] * kx * s], [Up[0] * sc * g, Up[1] * sc * g, Up[2] * sc * g], [N[0] * sc * s, N[1] * sc * s, N[2] * sc * s], c); } }
}

/* 沿檐角上行的脊：path 自檐角（低）至高處 */
function hip(B, path, w, h, col, o) {
  const L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]));
  const at = d => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const t = clamp((d - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1), a = path[i - 1], b = path[i]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
  const n = o.beasts || 0, tot = L[L.length - 1], st = Math.min(.16, tot * .05), sp = o.sp || .5, fl = n ? (n + 1.6) * sp + st : 0, cut = Math.min(fl, tot * .74), hq = GG.Q.taa, P = o.lite ? ridgeProfS : o.full ? (hq ? ridgeProf : ridgeProfM) : hq ? ridgeProfM : ridgeProfQ;
  const sub = (a, b, k) => { const r = []; for (let i = 0; i <= k; i++) r.push(at(lerp(a, b, i / k))); return r; }, tip = { vk: 100, scale: t => t < .02 ? .80 : 1 };
  if (cut > .3) B.sweep('glaze', sub(st, cut, o.full ? 5 : 3), P(w * .78, h * .5, .34), col, tip); // 獸前段低
  B.sweep('glaze', sub(cut > .3 ? cut : st, tot, o.full ? Math.max(4, path.length - 2) : cut > .3 ? 4 : 5), P(w, h), col, cut > .3 ? RV : tip);
  if (!o.lite && !o.verge) dgou(B, sub(st + .1, tot, 14), w * .8, (o.pitch || .34) * 1.414, col, { plan: 1, sc: o.pitch || .34 });
  const dir = d => { const a = at(Math.max(0, d - .1)), b = at(d + .1); return [Math.atan2(-(a[2] - b[2]), a[0] - b[0]), Math.atan2(a[1] - b[1], Math.hypot(a[0] - b[0], a[2] - b[2]))]; };
  if (!o.lite && GG.SC.eaveG) { const a = at(0), b = at(.3), l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || 1, T = [(a[0] - b[0]) / l, (a[1] - b[1]) / l, (a[2] - b[2]) / l], h2 = Math.hypot(T[0], T[2]) || 1, X = [T[2] / h2, 0, -T[0] / h2], Y = [T[1] * X[2] - T[2] * X[1], T[2] * X[0] - T[0] * X[2], T[0] * X[1] - T[1] * X[0]], k = (o.pitch || .34) * 1.15; GG.inst(B, 'eaveG', a[0], a[1] + .05, a[2], X.map(v => v * k), Y.map(v => v * k), T.map(v => v * k), tint3(col)); }
  if (n) {
    const step = (cut - st - sp * .9) / (n + .4), s = Math.min(o.bs || sp * 1.05, step * 1.12);
    for (let i = 0; i <= n; i++) { const d = st + s * .30 + i * step, p = at(d), q = dir(d); B.push().move(p[0], p[1] + h * .46, p[2]).rotY(q[0]).rotZ(q[1] * .4); beast(B, i, s * (i ? .999 : 1.05), col); B.pop(); }
    const p = at(cut), q = dir(cut); B.push().move(p[0], p[1] + h * .3, p[2]).rotY(q[0]); headBeast(B, h * 1.7, col); B.pop();
  }
}
/* 仔角梁、老角梁與梁頭套獸。P 為瓦面上的角線，自檐角往內 */
function cbeam(B, P, th, major, col) {
  if (P.length < 3) return; const w = major ? .30 : .15, h = major ? .40 : .20, a = P[0], b = P[1], l = Math.hypot(a[0] - b[0], a[2] - b[2]) || 1, ux = (a[0] - b[0]) / l, uz = (a[2] - b[2]) / l, R = (w, h) => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h], [-w / 2, 0]], g = C(0x1d6650), bl = C(0x23518c), ld = B.lod, y = -th - h * .5, e = major ? .10 : .05;
  B.lod = 1; B.lastKey = '';
  B.sweep('paint', [[a[0] + ux * e, a[1] + y, a[2] + uz * e]].concat(P.map(p => [p[0], p[1] + y, p[2]])), R(w, h), g, { sky: .6 });
  { const n = P.length - 1, m = Math.max(1, Math.round(n * .4)), Q = P.slice(m).map(p => [p[0], p[1] + y - h * .8, p[2]]); if (Q.length > 1) B.sweep('paint', Q, R(w * 1.1, h * .85), bl, { sky: .5 }); }
  B.lod = ld; B.lastKey = '';
  B.push().move(a[0] + ux * (e + .02), a[1] + y - h * .15, a[2] + uz * (e + .02)).rotY(Math.atan2(-uz, ux)); headBeast(B, major ? .74 : .38, GG.mul(col, .96)); B.pop();
}

/* 瓦色新舊：各殿歷次修葺年代不同，琉璃有的明黃、有的沉為橙褐。同一座（同 tone 座標）一致 */
const hs2 = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
/* a：0 舊瓦土黃 … 1 新瓦橙褐；p：釉色褪淡。有名的殿由官方照片量得，其餘依位置取值 */
GG.AGE = {太和殿:[0.7,0],中和殿:[0.5,0.95],保和殿:[0.5,0.69],太和門:[0.5,0],乾清宮:[0.1,0.63],交泰殿:[0,0.16],坤寧宮:[0.6,0],體仁閣:[0.8,0.26],弘義閣:[0.9,0.37],皇極殿:[0.7,0.48],皇極門:[0.8,0.37],寧壽宮:[0.9,0.48],寧壽門:[0.9,0.53],午門:[0.6,0.42],乾清門:[0.3,0.42],文華殿:[0.6,0.95],武英殿:[0.9,0.05],慈寧宮:[0,0.79],慈寧門:[0.5,0.21],養心殿:[0.5,0.42],奉先殿:[0.5,0.05],東華門:[0.8,0],西華門:[0.7,0.11],神武門:[0.9,0.74],協和門:[0.2,0],熙和門:[0.1,0],永壽宮:[0.2,0.42],翊坤宮:[0.6,0.69],儲秀宮:[0.1,0.79],太極殿:[0.2,0.26],長春宮:[0,1],咸福宮:[0.9,1],景仁宮:[0.3,0.16],承乾宮:[0,0.53],鍾粹宮:[0.2,0.58],永和宮:[0.1,0.32],景陽宮:[0.7,0.53],延禧宮:[0.4,0.48],體元殿:[0.8,0.79],體和殿:[0.3,0.37],齋宮:[0,0.26],毓慶宮:[0.1,0.48],壽康宮:[0.5,0.58],壽安宮:[0,0.58],英華殿:[0.6,0.74],養性殿:[0.1,0.42],樂壽堂:[0.4,0.53],頤和軒:[0.1,1],重華宮:[0,0],漱芳齋:[0.9,0.79],欽安殿:[0,0.42],咸若館:[0.2,0],箭亭:[0,0.9],天穹寶殿:[1,0.42],隆宗門:[0.7,0.48],景運門:[0.8,0.9],城隍廟:[0.4,0],傳心殿:[0.7,0.16],南薰殿:[1,0.63],寶華殿:[0.4,1],延暉閣:[0.5,0.69]};
const hsv = (h, s, v) => { const f = n => { const k = (n + h / 60) % 6; return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))); }; return f(5) << 16 | f(3) << 8 | f(1); };
GG.tileAge = (hex, x, z, k, v) => {
  const i = Math.round(x / 2), j = Math.round(z / 2), a = v ? v[0] : .44 + (hs2(i, j) - .5) * .8 * k, w = v ? v[1] : Math.max(0, hs2(j + 9, i - 4) * 1.2 - .4) * k, q = (hs2(j + 3, i + 5) - .5) * .06 * k, r = hex >> 16, g = hex >> 8 & 255, b = hex & 255;
  if (hex === TILE.Y) return hsv(37 - 10 * a, .76 - .25 * w, .865 - .045 * a + q); const d = 1 - (a - .5) * .12 + q, f = c => Math.max(0, Math.min(255, Math.round(c * d))); return f(r) << 16 | f(g) << 8 | f(b); };
/* 主函式。所有尺寸為半寬（含出檐 ov）；y＝檐口高、H＝檐口至脊高 */
const roof = function (B, o) {
  const Z = o.Z, A = o.A || Z, H = o.H, y0 = o.y, c = o.c === undefined ? .36 : o.c, pitch0 = o.pitch || .34, t = o.type, lite = !!o.lite, major = o.major, tp = o.tone || (w => [w[0], w[2]])(B.world(0, 0, 0)), age = h => GG.tileAge(h, tp[0], tp[1], 1, o.age), tint = age(TILE[o.tile || 'Y']), trim = o.trim ? age(TILE[o.trim]) : null, ov = o.ov || 0;
  const col = C(trim && o.ridgeTrim !== false ? trim : tint), rcol = GG.mul(col, .96), th = o.th || (major ? .42 : .32), lift = o.lift === undefined ? GG.eaveLift(major) : o.lift, out = o.out === undefined ? lift * .66 : o.out, Lc = o.Lc || GG.eaveLc(A, Z, ov), rn0 = t === 'skirt' ? o.d : t === 'rolls' ? (Z - ov) / (o.n || 3) + ov : Z, vL = o.vL || (ov ? GG.eaveVL(rn0, Lc) : .55);
  const round = t === 'cuanjian' && (o.sides || 4) > 12, pitch = round ? fit(2 * Z * Math.tan(PI / o.sides), pitch0) : pitch0, pm = fit(2 * A, pitch);
  const Y = v => y0 + H * prof(v, c), Ym = v => { const a = Math.max(0, v - .02), b = Math.min(1, v + .02); return H * (prof(b, c) - prof(a, c)) / (b - a); }, cor = (q, v) => GG.eaveCor(q, v, Lc, vL);
  const run = Math.hypot(rn0, H), tw = trim ? o.trimW || clamp((major ? 1.25 : .82) / run, .05, .32) : 0, hw = o.hw || (major ? .42 : .28), hh = o.hh || (major ? .62 : .36), nu = o.nu || (major ? 28 : 13), nv = o.nv || (major ? 10 : 6);
  const full = o.full === undefined ? major : o.full, base = { lite, Y, cor, pitch, th, run, nu, nv, lift, out, fascia: o.fascia, mat: o.mat, fan: ov ? ov * 2.2 : 0, fanA: ov ? ov * 2.2 : 0 };
  /* 剪邊：只在檐口幾排瓦，坡面的瓦直接鋪到各條脊下（據延春閣、敬勝齋一帶照片） */
  const edge = trim ? [[0, tw, trim], [tw, 1, tint]] : [[0, 1, tint]];
  const hipB = () => edge;
  const N = full ? 9 : 6, hipAt = (hx, hz, v) => { const k = cor(0, v); return [hx(v) + out * k, Y(v) + lift * k - .02, hz(v) + out * k]; }, hipPath = (hx, hz, v1) => { const r = []; for (let i = 0; i <= N; i++) r.push(hipAt(hx, hz, v1 * i / N)); return r; };
  const four = fn => { for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) fn(sx, sz); }, hopt = { beasts: o.beasts, sp: o.sp, bs: o.bs, full, lite, pitch };
  const mir = (p, sx, sz) => p.map(q => [q[0] * sx, q[1], q[2] * sz]);
  const hq = GG.Q.taa, RP = lite ? ridgeProfS : full ? (hq ? ridgeProf : ridgeProfM) : hq ? ridgeProfM : ridgeProfQ, MP = lite ? ridgeProfS : hq ? ridgeProf : ridgeProfM;
  const beams = (hx, hz, vb) => { if (lite || o.fascia === false) return; const P = []; for (let i = 0; i <= 4; i++) P.push(hipAt(hx, hz, vb * i / 4)); four((sx, sz) => cbeam(B, mir(P, sx, sz), th, major, rcol)); };
  const dR = w => w * .5 * H / rn0 * (1 + c * .9), mainRidge = (R, y, cs, e0, e1, z, ph0) => { // e0、e1：兩端接鄰房，不安吻
    const h = o.rh || (major ? .95 : .5), w = o.rw || (major ? .5 : .32), zz = z || 0, a = e0 === undefined ? -R : e0, b = e1 === undefined ? R : e1;
    B.sweep('glaze', [[a, y - .08, zz], [(a + b) / 2, y - .08, zz], [b, y - .08, zz]], MP(w, h), rcol, RV); if (!lite) dgou(B, [[a + .1, y - .02, zz], [b - .1, y - .02, zz]], w, ph0 === undefined ? pm : ph0[0], rcol, { dp: dR(w), ph: (ph0 === undefined ? 0 : ph0[1]) - a - .1 });
    const s = o.chi === undefined ? cs || (major ? 2.4 : 1.0) : o.chi; if (s > 0) { if (e0 === undefined) chiwen(B, -R + s * .30, y - .12, zz, s, 1, rcol, major); if (e1 === undefined) chiwen(B, R - s * .30, y - .12, zz, s, -1, rcol, major); }
  };
  const vs = d => o.bare ? 1 : clamp(((o.soffit === undefined ? .95 : o.soffit) + 1.4) / d, 0, .8), vov = d => clamp(((o.soffit === undefined ? .95 : o.soffit) + .1) / d, 0, .9);
  /* 山花與博縫：於 B.rotY 後的局部座標，z 向外。zc 卷心、b 半跨、yb 下緣、Yj 坡面、g0 山花板、Gx 博縫板 */
  const gableFace = (zc, b, Zr, yb, Yj, g0, Gx, vA, dr) => {
    const n = lite ? 6 : 10, uv = GG.AT.GABLE.uv, g = [], glz = o.gz, W = C(0xffffff), gc = glz ? C(TILE[glz]) : C(0x8e2a1e); for (let i = -n; i <= n; i++) { const z = b * i / n; g.push([zc + z, Math.max(yb, Yj(1 - Math.abs(z) / Zr) - dr * .5 - .05)]); }
    const top = Yj(1), f = y => lerp(uv[1], uv[3], clamp((y - yb) / (top - yb), 0, 1));
    for (let i = 0; i < g.length - 1; i++) { const p = g[i], q = g[i + 1]; if (glz) { B.quad('glaze', [p[0], yb - .1, g0], [q[0], yb - .1, g0], [q[0], q[1], g0], [p[0], p[1], g0], [0, 0, 1, 1], GG.mul(gc, .97), .85); continue; } const u0 = lerp(uv[0], uv[2], i / (g.length - 1)), u1 = lerp(uv[0], uv[2], (i + 1) / (g.length - 1)), k = B.bucket('atlas'); k.need(4, 6); const r = B.vert(k, p[0], yb - .1, g0, 0, 0, 1, u0, uv[1], W, .85); B.vert(k, q[0], yb - .1, g0, 0, 0, 1, u1, uv[1], W, .85); B.vert(k, q[0], q[1], g0, 0, 0, 1, u1, f(q[1]), W, .7); B.vert(k, p[0], p[1], g0, 0, 0, 1, u0, f(p[1]), W, .7); B.tri(k, r, r + 1, r + 2); B.tri(k, r, r + 2, r + 3); }
    const bh = major ? .82 : lite ? .36 : .46, M = lite ? 4 : 8, off = dr * .85 + .03, bm = glz ? 'glaze' : 'paint';
    for (const m of [-1, 1]) for (let i = 0; i < M; i++) { // 博縫板與底緣
      const v0 = lerp(vA, 1, i / M), v1 = lerp(vA, 1, (i + 1) / M), p = [zc + Zr * (1 - v0) * m, Yj(v0) - off], q = [zc + Zr * (1 - v1) * m, Yj(v1) - off], a0 = [p[0], p[1] - bh, Gx], a1 = [q[0], q[1] - bh, Gx], b1 = [q[0], q[1], Gx], b0 = [p[0], p[1], Gx], c0 = [p[0], p[1] - bh, g0], c1 = [q[0], q[1] - bh, g0];
      if (m > 0) { B.quad(bm, a1, a0, b0, b1, [0, 0, 1, 1], gc, .85); B.quad(bm, c1, c0, a0, a1, [0, 0, 1, 1], gc, .5); } else { B.quad(bm, a0, a1, b1, b0, [0, 0, 1, 1], gc, .85); B.quad(bm, c0, c1, a1, a0, [0, 0, 1, 1], gc, .5); }
      if (!lite && !glz && (major || i & 1) && GG.SC.mhd) { const zz = (p[0] + q[0]) / 2, yy = (p[1] + q[1]) / 2 - bh * (major ? .58 : .62), r = major ? .044 : .024; GG.inst(B, 'mhd', zz, yy, Gx + .005, [r, 0, 0], [0, r, 0], [0, 0, r]); } // 梅花釘
    }
  };
  /* 垂脊外 wP 為垂脊線到山面外緣的距離 */
  const wP = lite ? hw * .45 : major ? .74 : .42, dr = lite ? 0 : major ? .17 : .10, ex = lite ? 0 : major ? .15 : .09;
  /* 垂脊外側當溝：r 自檐口到脊，Sx 為自端點到脊尖的弧長；只向山面 */
  const vgou = (r, sx, S) => { if (lite) return; let l = 0; for (let i = 1; i < r.length; i++) l += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1], r[i][2] - r[i - 1][2]); const st = fit(2 * S, pitch), a = r[0], b = r[r.length - 1], h = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / h; dgou(B, r, hw, st, rcol, { dp: .07, sc: st * .82, side: nx * sx > 0 ? 1 : -1, ph: l - Math.ceil(l / st) * st }); };
  const arc = (Zr, Yj, v0) => { let S = 0; for (let i = 0; i < 12; i++) { const a = lerp(v0, 1, i / 12), b = lerp(v0, 1, (i + 1) / 12); S += Math.hypot(Zr * (b - a), Yj(b) - Yj(a)); } return S; };
  const jpY = (Zr, k) => v => y0 + H * jpf(v, k, c);

  /* 戧脊與垂脊相交處的墊瓦：填住兩脊、排山與撒頭之間的小三角 */
  const under = (sx, sz, xh, xe, Zr, Yj, vg, zc) => { const a = Math.max(0, vg - .55 / Zr), b = Math.min(1, vg + 1.0 / Zr), q = (x, v, d) => [x * sx, Yj(v) - .10 - d, (zc || 0) + Zr * (1 - v) * sz], P = [q(xh - .12, a, 0), q(xe + .04, a, dr), q(xe + .04, b, dr), q(xh - .12, b, 0)]; sx * sz > 0 ? B.quad('glaze', P[0], P[1], P[2], P[3], [0, 0, 1, 1], GG.mul(col, .72), .5) : B.quad('glaze', P[1], P[0], P[3], P[2], [0, 0, 1, 1], GG.mul(col, .72), .5); };

  if (t === 'wudian') { // 推山：角線在平面上內彎，正脊因而加長
    const kT = o.tui === undefined ? .14 : o.tui, R = o.R === undefined ? Math.max(.6, A - Z * (1 - kT)) : Math.min(o.R, A - .4), k = clamp(1 - (A - R) / Z, -.5, .45), X = v => A - Z * v * (1 - k * v) - (v > 0 ? 0 : 0), Zz = v => Z * (1 - v);
    for (const a of [0, PI]) { B.push().rotY(a); slope(B, Object.assign({}, base, { L: X, D: Zz, bands: hipB(X), vs: vs(Z) })); B.pop(); }
    for (const a of [PI / 2, -PI / 2]) { B.push().rotY(a); slope(B, Object.assign({}, base, { L: Zz, D: X, run: Math.hypot(A - R, H), bands: hipB(Zz), vs: vs(Z), nu: Math.max(10, nu * .7 | 0) })); B.pop(); }
    four((sx, sz) => hip(B, mir(hipPath(X, Zz, 1), sx, sz), hw, hh, rcol, hopt)); beams(X, Zz, vov(Z));
    mainRidge(X(1), y0 + H);
  } else if (t === 'xieshan' || t === 'juanxie') { // 收山：山花只比檐柱退進一檁
    const sg = o.sg === undefined ? (major ? .42 : .26) : o.sg, Gx = o.Gx || (ov ? Math.max(A * .42, A - ov - sg) : Math.max(A * .5, A - Z * .52)), g0 = Gx - (major ? .42 : .24), vg = (A - Gx) / Z, jp = t === 'juanxie', Yj = jp ? jpY(Z, .86) : Y, xh = Gx + ex - wP, X = v => v < vg ? A - Z * v : Gx, Zz = v => Z * (1 - v), ve = (A - g0) / Z;
    /* eL、eR：該端接轉角廡房，不起翹、不做山花 */
    const J = { '-1': !!o.eL, 1: !!o.eR }, one = o.eL || o.eR, fr = fn => four((sx, sz) => { if (!J[sx]) fn(sx, sz); }), sidesX = [PI / 2, -PI / 2].filter(a => !J[a > 0 ? 1 : -1]), only = one ? [-1, 1].filter(e => !J[e]) : undefined;
    /* 前後坡：vg 以下收成角線，以上止於垂脊 */
    const Xt = v => v < vg ? A - Z * v : xh, cut = L => { const r = []; for (const b of L) { if (b[0] < vg && b[1] > vg) { const lo = b.slice(), hi = b.slice(); lo[1] = vg - 1e-7; hi[0] = vg; r.push(lo, hi); } else r.push(b); } return r; };
    for (const a of [0, PI]) { B.push().rotY(a); slope(B, Object.assign({}, base, { L: Xt, LC: X, D: Zz, Y: Yj, bands: cut(edge), vs: vs(Z), nv: nv + (jp ? 4 : 0) }, one ? { XL: J[a ? 1 : -1] ? () => -A : v => -Xt(v), XR: J[a ? -1 : 1] ? () => A : Xt, nl: J[a ? 1 : -1], nr: J[a ? -1 : 1], LC: null, fan: 0 } : {})); B.pop(); }
    const yb = Y(ve);
    for (const a of sidesX) { B.push().rotY(a);
      slope(B, Object.assign({}, base, { L: Zz, D: v => A - Z * v, bands: (trim ? [[0, Math.min(tw, ve), trim], [Math.min(tw, ve), ve, tint]] : [[0, ve, tint]]), vs: Math.min(vs(Z), ve * .98), nv: Math.max(8, nv), nu: Math.max(8, nu * .6 | 0) }));
      gableFace(0, Z * (1 - ve), Z, yb, Yj, g0, Gx, vg * .92, dr);
      const wz = Z * (1 - ve); B.sweep('glaze', [[-wz * .99, yb + .02, g0 + hw * .62], [0, yb + .02, g0 + hw * .62], [wz * .99, yb + .02, g0 + hw * .62]], MP(hw * .85, hh * .72), rcol, RV); // 博脊
      B.pop(); }
    if (!lite) pai(B, { xh, xe: Gx + ex, dr, Yj, Z, v0: vg * .84, pitch, col: trim || tint, mat: o.mat, only }); verge(B, g0 - .06, Gx + ex - .02, Zz, Yj, vg * .9, 1, jp ? 8 : 6, dr, only);
    fr((sx, sz) => {
      under(sx, sz, xh, Gx + ex, Z, Yj, vg); hip(B, mir(hipPath(v => A - Z * v, Zz, Math.min(.98, (A - xh) / Z)), sx, sz), hw, hh * .9, rcol, hopt); // 戧脊上端頂住垂脊
      const r = [], a = Math.max(vg * .55, Math.min(vg, .10)); for (let i = 0; i <= (full ? 8 : 5); i++) { const v = lerp(a, jp ? .93 : .995, i / (full ? 8 : 5)); r.push([xh * sx, Yj(v) - .03, Z * (1 - v) * sz]); }
      B.sweep('glaze', r, RP(hw, hh), rcol, RV); vgou(r, sx, arc(Z, Yj, vg * .84));
      if (major || o.chi !== 0) { const p = r[0]; B.push().move(p[0], p[1] + hh * .2, p[2]).rotY(sz > 0 ? -PI / 2 : PI / 2); headBeast(B, hh * (major ? 1.6 : 1.4), rcol); B.pop(); }
    }); if (!one) beams(v => A - Z * v, Zz, Math.min(vov(Z), vg)); else if (!lite && o.fascia !== false) { const P = [], vb = Math.min(vov(Z), vg); for (let i = 0; i <= 4; i++) P.push(hipAt(v => A - Z * v, Zz, vb * i / 4)); fr((sx, sz) => cbeam(B, mir(P, sx, sz), th, major, rcol)); }
    if (jp) for (const s of only || [-1, 1]) B.sweep('glaze', [[xh * s, Yj(.93) - .03, Z * .07], [xh * s, Yj(.975) - .03, Z * .025], [xh * s, Yj(1) - .03, 0], [xh * s, Yj(.975) - .03, -Z * .025], [xh * s, Yj(.93) - .03, -Z * .07]], RP(hw, hh), rcol, RV);
    else mainRidge(Gx + ex * .5, y0 + H, undefined, o.eL ? -A : undefined, o.eR ? A : undefined);
  } else if (t === 'gable' || t === 'juanpeng') { // 硬山／懸山／捲棚。eL、eR：該端接鄰房，不做山面
    const jp = t === 'juanpeng', Yj = jp ? jpY(Z, .84) : Y, gv = o.gov || 0, ends = [o.eL ? 0 : -1, o.eR ? 0 : 1].filter(Boolean), sp0 = lite ? A : A + ex - wP, xL = o.eL ? A - gv : sp0, xR = o.eR ? A - gv : sp0, xh = lite ? A - hw * .45 : sp0;
    for (const a of [0, PI]) { const l = a ? xR : xL, r = a ? xL : xR;
      B.push().rotY(a); slope(B, Object.assign({}, base, { XL: () => -l, XR: () => r, D: v => Z * (1 - v), Y: Yj, cor: () => 0, bands: edge, vs: vs(Z), nu: o.nu || 2, nv: jp ? nv + 3 : nv, fan: 0 })); B.pop(); }
    if (ends.length) { if (!lite) pai(B, { xh, xe: A + ex, dr, Yj, Z, v0: 0, pitch, col: trim || tint, only: ends, mat: o.mat }); verge(B, A - Math.min(1.3, A * .4), A + ex - .02, v => Z * (1 - v), Yj, 0, 1, jp ? 8 : 6, dr, ends); }
    for (const sx of ends) for (const sz of [-1, 1]) { const r = [], nb = lite ? 0 : o.beasts || 0; for (let i = 0; i <= 5; i++) { const v = lerp(0, jp ? .94 : 1, i / 5); r.push([xh * sx, Yj(v) - .02, Z * (1 - v) * sz]); }
      vgou(r, sx, arc(Z, Yj, 0)); if (nb) hip(B, r, hw, hh, rcol, Object.assign({}, hopt, { verge: 1, beasts: nb, sp: Math.min(o.sp || .3, Z * .5 / (nb + 1.6)) }));
      else { B.sweep('glaze', r, RP(hw, hh), rcol, RV); if (o.headB !== false && o.chi !== 0) { const p = r[1]; B.push().move(p[0], p[1] + hh * .3, p[2]).rotY(sz > 0 ? -PI / 2 : PI / 2); headBeast(B, hh * 1.25, rcol); B.pop(); } } }
    if (jp) for (const s of ends) B.sweep('glaze', [[xh * s, Yj(.94) - .02, Z * .06], [xh * s, Yj(.98) - .02, Z * .02], [xh * s, Yj(1) - .02, 0], [xh * s, Yj(.98) - .02, -Z * .02], [xh * s, Yj(.94) - .02, -Z * .06]], RP(hw, hh), rcol, RV);
    else mainRidge(A + ex * .5, y0 + H, .8, o.eL ? -(A - gv) : undefined, o.eR ? A - gv : undefined, 0, [fit(xL + xR, pitch), -xL]);
  } else if (t === 'corner') { // 窩角：外角在（+x,+z），兩道正脊各往 −x、−z 接廡房，內角成溝
    const d = Z - ov, vi = ov / Z, Zz = v => Z * (1 - v), jp = o.jp, Yc = jp ? jpY(Z, .84) : Y, F = (a, XL, XR, nl, nr, v0) => { B.push().rotY(a); slope(B, Object.assign({}, base, { XL, XR, nl, nr, D: Zz, Y: Yc, bands: trim && v0 < tw ? [[v0, tw, trim], [tw, 1, tint]] : [[v0, 1, tint]], vs: v0 ? 0 : vs(Z), fascia: v0 ? false : o.fascia, fan: 0, nu: Math.max(8, nu * .6 | 0) })); B.pop(); };
    F(0, () => -d, Zz, 1, 0, 0); F(PI / 2, v => -Zz(v), () => d, 0, 1, 0); F(PI, v => Math.min(d, Zz(v)), () => d, 1, 1, vi); F(-PI / 2, () => -d, v => -Math.min(d, Zz(v)), 1, 1, vi);
    hip(B, hipPath(Zz, Zz, 1).map((q, i) => [q[0], q[1] + Yc(i / N) - Y(i / N), q[2]]), hw, hh, rcol, hopt); if (!lite) { const P = []; for (let i = 0; i <= 4; i++) P.push(hipAt(Zz, Zz, vov(Z) * i / 4)); cbeam(B, P, th, major, rcol); } { const r = [], m = []; for (let i = 0; i <= 6; i++) { const v = .96 * i / 6; r.push([-Zz(v), Yc(v), -Zz(v)]); m.push(Ym(v) / Z); } gouRow(B, r, m, rcol); }
    if (!jp) { const h = o.rh || .5, w = o.rw || .32, y = y0 + H - .08; B.sweep('glaze', [[-d, y, 0], [-d / 2, y, 0], [w * .3, y, 0]], MP(w, h), rcol, RV); B.sweep('glaze', [[0, y, -d], [0, y, -d / 2], [0, y, w * .3]], MP(w, h), rcol, RV); if (!lite) { const pc = fit(d + Z, pitch); dgou(B, [[-d, y + .06, 0], [-.2, y + .06, 0]], w, pc, rcol, { dp: dR(w) }); dgou(B, [[0, y + .06, -d], [0, y + .06, -.2]], w, pc, rcol, { dp: dR(w) }); } }
  } else if (t === 'path') { // 轉角廡殿：正脊為直角折線 P，兩端收成廡殿，陽角出戧、陰角成溝
    const P = o.P, n = P.length, Zz = v => Z * (1 - v), S = [], fr = (x, z, dx, dz, f) => { B.push().move(x, 0, z).rotY(Math.atan2(dx, dz)); f(); B.pop(); }; for (let i = 0; i < n - 1; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); S.push({ a, b, l, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }); }
    const turn = i => i <= 0 || i >= n - 1 ? 0 : Math.sign(S[i - 1].u[0] * S[i].u[1] - S[i - 1].u[1] * S[i].u[0]), cb = sx => { if (lite || o.fascia === false) return; const Q = []; for (let i = 0; i <= 4; i++) Q.push(hipAt(Zz, Zz, vov(Z) * i / 4)); cbeam(B, mir(Q, sx, 1), th, major, rcol); };
    S.forEach((s, i) => { for (const k of [1, -1]) { const ta = turn(i) * k, tb = turn(i + 1) * k, h = s.l / 2, ea = v => h - ta * Zz(v) + (ta ? 0 : Zz(v)), eb = v => h - tb * Zz(v) + (tb ? 0 : Zz(v)), R = k > 0 ? eb : ea, L = k > 0 ? ea : eb, nr = (k > 0 ? tb : ta) > 0, nl = (k > 0 ? ta : tb) > 0;
      fr((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, -k * s.u[1], k * s.u[0], () => slope(B, Object.assign({}, base, { XL: v => -L(v), XR: R, nl, nr, D: Zz, bands: edge, vs: vs(Z), fan: 0 }))); }
      fr((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2, -s.u[1], s.u[0], () => { const w = o.rw || .32, h = o.rh || .5, y = y0 + H, xa = -s.l / 2 - (turn(i) ? w * .34 : 0), xb = s.l / 2 + (turn(i + 1) ? w * .34 : 0), cs = o.chi === undefined ? 1 : o.chi; B.sweep('glaze', [[xa, y - .08, 0], [0, y - .08, 0], [xb, y - .08, 0]], MP(w, h), rcol, RV); if (!lite) dgou(B, [[xa + .2, y - .02, 0], [xb - .2, y - .02, 0]], w, fit(s.l, pitch), rcol, { dp: dR(w) }); if (cs > 0) { if (!i) chiwen(B, xa + cs * .30, y - .12, 0, cs, 1, rcol, major); if (i === n - 2) chiwen(B, xb - cs * .30, y - .12, 0, cs, -1, rcol, major); } }); });
    for (const [K, u] of [[P[0], [-S[0].u[0], -S[0].u[1]]], [P[n - 1], S[n - 2].u]]) fr(K[0], K[1], u[0], u[1], () => { slope(B, Object.assign({}, base, { L: Zz, D: Zz, bands: hipB(Zz), vs: vs(Z), nu: Math.max(8, nu * .7 | 0) })); for (const sx of [1, -1]) { hip(B, mir(hipPath(Zz, Zz, 1), sx, 1), hw, hh, rcol, hopt); cb(sx); } });
    for (let i = 1; i < n - 1; i++) { const u = S[i - 1].u, w = S[i].u, sx = Math.sign(-w[0] * u[1] + w[1] * u[0]); fr(P[i][0], P[i][1], u[0], u[1], () => { hip(B, mir(hipPath(Zz, Zz, 1), sx, 1), hw, hh, rcol, hopt); cb(sx); if (!lite) { const r = [], m = []; for (let j = 0; j <= 6; j++) { const v = .96 * j / 6; r.push([-Zz(v) * sx, Y(v), -Zz(v)]); m.push(Ym(v) / Z); } gouRow(B, r, m, rcol); } }); }
  } else if (t === 'rolls') { // 勾連搭：n 卷並排，卷間成溝；xie 則四周出檐、兩山各露 n 個山花；two 為前後兩卷各跨 two、內側只留 bi（中間升起樓身）
    const two = o.two, n = two ? 2 : o.n || 3, b = two ? o.bi : (Z - ov) / n, Zo = two || b + ov, jp = o.jp !== false, Yj = jp ? jpY(Zo, .84) : Y, xie = !!o.xie, Gx = o.Gx || (xie ? A - ov - (o.sg || .26) : A), g0 = Gx - .24, vg = (A - Gx) / Zo, ve = (A - g0) / Zo, vv = 1 - b / Zo, xh = Gx + ex - wP, zc = two ? i => (i ? 1 : -1) * (Z - Zo) : i => -Z + Zo + 2 * b * i, X = v => xie && v < vg ? A - Zo * v : xh, twi = trim ? clamp(tw * .7, .04, .2) : 0;
    const bd = v0 => { const e = !v0 ? edge : trim ? [[v0, v0 + twi, trim], [v0 + twi, 1, tint]] : [[v0, 1, tint]], r = []; for (const q of e) { if (xie && q[0] < vg && q[1] > vg) { const lo = q.slice(), hi = q.slice(); lo[1] = vg - 1e-7; hi[0] = vg; r.push(lo, hi); } else r.push(q); } return r; }; /* 卷間溝邊也有剪邊 */
    for (let i = 0; i < n; i++) for (const s of [1, -1]) { const oz = s > 0 ? i === n - 1 : i === 0, z0 = zc(i) * s; B.push().rotY(s > 0 ? 0 : PI); slope(B, Object.assign({}, base, { L: X, LC: xie ? v => v < vg ? A - Zo * v : Gx : null, D: v => z0 + Zo * (1 - v), Y: Yj, cor: xie ? cor : () => 0, bands: bd(oz ? 0 : vv), vs: oz ? vs(Zo) : 0, fascia: oz ? o.fascia : false, nv: nv + 3, fan: xie ? base.fan : 0 })); B.pop(); }
    if (xie) for (const a of [PI / 2, -PI / 2]) { B.push().rotY(a); slope(B, Object.assign({}, base, { L: v => Z - Zo * v, D: v => A - Zo * v, bands: trim ? [[0, Math.min(tw, ve), trim], [Math.min(tw, ve), ve, tint]] : [[0, ve, tint]], vs: Math.min(vs(Zo), ve * .98), nv: 9 })); for (let i = 0; i < n; i++) gableFace(-zc(i) * Math.sign(a), b * .985, Zo, Math.min(Y(ve), Yj(vv) + .02), Yj, g0, Gx, i === 0 || i === n - 1 ? Math.max(vg * .92, vv) : vv, dr); const wz = Z - Zo * ve; B.sweep('glaze', [[-wz, Y(ve) + .02, g0 + hw * .62], [0, Y(ve) + .02, g0 + hw * .62], [wz, Y(ve) + .02, g0 + hw * .62]], MP(hw * .8, hh * .6), rcol, RV); B.pop(); }
    for (let i = 0; i < n; i++) { const z0 = zc(i); const vz = s => xie ? Math.max(vv, vg * .84) : (s > 0 ? i === n - 1 : i === 0) ? 0 : vv; if (!lite) pai(B, { xh, xe: Gx + ex, dr, Yj, Z: Zo, v0s: [vz(-1), vz(1)], pitch, col: trim || tint, zc: z0 }); verge(B, g0 - .06, Gx + ex - .02, v => Zo * (1 - v), Yj, xie ? Math.max(vv, vg * .9) : vv, 1, 8, dr, null, z0); if (!xie) for (const s of [-1, 1]) if (s > 0 ? i === n - 1 : i === 0) verge(B, g0 - .06, Gx + ex - .02, v => Zo * (1 - v), Yj, 0, vv, 4, dr, null, z0, [s]);
      for (const sx of [-1, 1]) { const r = []; for (let k = 0; k <= 14; k++) { const u = k / 7 - 1, q0 = vz(u < 0 ? -1 : 1), a = xie || q0 ? vv + .02 : 0, v = 1 - Math.abs(u) * (1 - a); r.push([xh * sx, Yj(v) - .03, z0 + Math.sign(u) * Zo * (1 - v)]); } B.sweep('glaze', r, RP(hw, hh * .9), rcol, RV); }
      if (!jp) mainRidge(Gx + ex * .5, y0 + H, undefined, undefined, undefined, z0); }
    if (xie) { four((sx, sz) => under(sx, sz, xh, Gx + ex, Zo, Yj, Math.max(vg, vv), (Z - Zo) * sz)); four((sx, sz) => hip(B, mir(hipPath(v => A - Zo * v, v => Z - Zo * v, Math.min(.98, (A - xh) / Zo)), sx, sz), hw, hh * .9, rcol, hopt)); beams(v => A - Zo * v, v => Z - Zo * v, Math.min(vov(Zo), vg)); }
  } else if (t === 'cuanjian') { // 多角攢尖；sides=4/6/8；圓＝24，用上窄下寬的竹節瓦
    const n = o.sides || 4, tn = Math.tan(PI / n), cr = round ? () => 0 : cor, rc = o.cut || 0, Dz = v => Z - (Z - rc) * v, L = v => Dz(v) * tn + .001, cnt = round ? Math.round(2 * Z * tn / pitch) : 0;
    for (let k = 0; k < n; k++) { B.push().rotY(k * PI * 2 / n + (o.a0 || 0)); slope(B, Object.assign({}, base, { L, D: Dz, cor: cr, tk: tn, vs: vs(Z - rc), bands: round ? (trim ? [[0, tw, trim], [tw, 1, tint]] : [[0, 1, tint]]) : hipB(L), rad: cnt, check: o.check, fan: round ? 0 : Math.min(base.fan * tn, Z * tn * .8), nu: round ? 2 : Math.max(8, nu * (n > 4 ? .5 : .8) | 0) })); B.pop(); }
    if (!round) for (let k = 0; k < n; k++) { B.push().rotY(k * PI * 2 / n + (o.a0 || 0)); const q = v => { const u = cor(0, v); return [Dz(v) * tn + out * u * tn, Y(v) + lift * u - .02, Dz(v) + out * u]; }, r = []; for (let i = 0; i <= N; i++) r.push(q(i / N * .97)); hip(B, r, hw, hh, rcol, hopt); if (!lite && o.fascia !== false) { const P = []; for (let i = 0; i <= 4; i++) P.push(q(vov(Z - rc) * i / 4)); cbeam(B, P, th, major, rcol); } B.pop(); }
    if (rc) { for (let k = 0; k < n; k++) { const w = rc * tn + .06; B.push().rotY(k * PI * 2 / n + (o.a0 || 0)); B.box('glaze', -w, y0 + H - th - .06, rc - .16, w, y0 + H + .2, rc + .06, rcol, { f: 'nstb' }); if (o.ring) { const y = y0 + H + .02, s = rc * tn, cc = o.ring; B.sweep('glaze', [[-s - .08, y, rc], [0, y, rc], [s + .08, y, rc]], MP(hw * 1.1, hh * 1.15), rcol, RV); for (const e of [-1, 1]) chiwen(B, (s - cc * .16) * e, y, rc, cc, -e, rcol, false); } B.pop(); } } else GG.finial(B, 0, y0 + H - .1, 0, o.fin || (major ? 2.6 : 1.4), o.finMat, o.finCol);
    if (!rc) { // 頂心：椽尾交於雷公柱，井口封板，抬頭不見天
      const v1 = vs(Z), r1 = Dz(v1) + Math.min(.34, th * .72 * (Dz(v1 - .04) - Dz(v1)) / Math.max(.01, Y(v1) - Y(v1 - .04))), yb = Y(v1) - th * .92, m = round ? 24 : n, c1 = r1 / Math.cos(PI / m), a0 = PI / m + (o.a0 || 0), U = Math.max(.5, r1 / Math.max(1, Math.round(r1 / .55)));
      B.grid('coffer', m, 1, (i, j, p) => { const a = i * PI * 2 + a0, r = c1 * (1 - j), x = r * Math.sin(a), z = r * Math.cos(a); p[0] = x; p[1] = yb; p[2] = z; p[3] = x / U / 2 + .5; p[4] = z / U / 2 + .5; p[5] = .36; }, [255, 255, 255], true);
      if (!lite) B.lathe('paint', 0, yb - .34, 0, [[0, 0], [.09, .04], [.13, .12], [.09, .20], [.08, .24], [.10, .30], [.10, .46]], 10, C(0x9a2c1f), { sky: .45 }); }
  } else if (t === 'skirt') { // 重檐下層／盝頂：外矩形 A×Z，內矩形 A-d × Z-d
    const d = o.d, R1 = A - d, R2 = Z - d, X = v => A - d * v, Zz = v => Z - d * v;
    for (const [a, L, D] of [[0, X, Zz], [PI, X, Zz], [PI / 2, Zz, X], [-PI / 2, Zz, X]]) { B.push().rotY(a); slope(B, Object.assign({}, base, { L, D, bands: hipB(L), vs: clamp((o.soffit === undefined ? .95 : o.soffit) / d, 0, .85), nv: Math.max(4, nv * .6 | 0) })); B.pop(); }
    four((sx, sz) => hip(B, mir(hipPath(X, Zz, 1), sx, sz), hw * .9, hh * .85, rcol, hopt)); beams(X, Zz, clamp((o.soffit === undefined ? .95 : o.soffit) / d, 0, .85));
    if (o.collar !== false) { // 圍脊與合角吻
      const y = y0 + H - .05, p = MP(hw * 1.1, hh * .95), cc = o.cornerChi === undefined ? (lite ? 0 : hh * 1.45) : o.cornerChi; for (const s of [-1, 1]) { const P = [[-R1 - .1, y, R2 * s], [0, y, R2 * s], [R1 + .1, y, R2 * s]], Q = [[R1 * s, y, -R2 - .1], [R1 * s, y, 0], [R1 * s, y, R2 + .1]]; B.sweep('glaze', P, p, rcol, RV); B.sweep('glaze', Q, p, rcol, RV); if (!lite) { const dk = hw * .5 * H / d, pz = fit(2 * Z, pitch); dgou(B, [P[0], P[2]], hw * 1.1, pm, rcol, { dp: dk, ph: R1 + .1, side: s }); dgou(B, [Q[0], Q[2]], hw * 1.1, pz, rcol, { dp: dk, ph: R2 + .1, side: -s }); } }
      if (cc > 0) four((sx, sz) => { chiwen(B, (R1 - cc * .16) * sx, y - .05, R2 * sz, cc, -sx, rcol, false); B.push().rotY(PI / 2); chiwen(B, (R2 - cc * .16) * -sz, y - .05, R1 * sx, cc, sz, rcol, false); B.pop(); }); }
    if (o.lu === 2) B.box('slab', -R1, y0 + H - .1, -R2, R1, y0 + H + .02, R2, C(o.luCol || 0x8b8a84), { f: 't' }); else if (o.lu) { B.box('tile', -R1, y0 + H - .1, -R2, R1, y0 + H + .05, R2, C(tint), { f: 't', uv: 1 / pitch }); GG.finial(B, 0, y0 + H, 0, o.fin || 3, 'metal'); }
  } else if (t === 'fold') { // 折角重檐：P 為柱網折線（外法線＝(-uz,ux)），凸角出戧、凹角成溝，上口一圈圍脊隨之折轉
    const P = o.P, n = P.length, d = o.d, e = v => ov - d * v, sv = clamp((o.soffit === undefined ? .95 : o.soffit) / d, 0, .85), E = P.map((a, i) => { const b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { a, b, l, u, m: [-u[1], u[0]] }; }), cv = i => { const p = E[(i + n - 1) % n].u, q = E[i].u; return p[0] * q[1] - p[1] * q[0] < 0 ? 1 : -1; };
    E.forEach((g, i) => { const sl = cv(i), sr = cv((i + 1) % n), xa = g.a[0] * g.u[0] + g.a[1] * g.u[1], xb = g.b[0] * g.u[0] + g.b[1] * g.u[1], dn = g.a[0] * g.m[0] + g.a[1] * g.m[1]; B.push().rotY(Math.atan2(g.m[0], g.m[1])); slope(B, Object.assign({}, base, { XL: v => xa - sl * e(v), XR: v => xb + sr * e(v), nl: sl < 0, nr: sr < 0, D: v => dn + e(v), bands: [[0, 1, tint]], vs: sv, nv: Math.max(4, nv * .6 | 0), nu: Math.max(6, Math.round(nu * clamp((g.l + 2 * ov) / 7, .5, 1))), fan: 0 }));
      if (o.collar !== false) { const y = y0 + H - .05, z = dn + e(1), k = .1, x0 = xa - sl * e(1) - (sl > 0 ? k : 0), x1 = xb + sr * e(1) + (sr > 0 ? k : 0); B.sweep('glaze', [[x0, y, z], [(x0 + x1) / 2, y, z], [x1, y, z]], MP(hw * 1.1, hh * .95), rcol, RV); if (!lite) dgou(B, [[x0, y, z], [x1, y, z]], hw * 1.1, fit(x1 - x0, pitch), rcol, { dp: hw * .5 * H / d, side: 1 }); const cc = o.cornerChi === undefined ? hh * 1.45 : o.cornerChi; if (cc > 0) { if (sl > 0) chiwen(B, x0 + k + cc * .16, y - .05, z, cc, 1, rcol, false); if (sr > 0) chiwen(B, x1 - k - cc * .16, y - .05, z, cc, -1, rcol, false); } } B.pop(); });
    for (let i = 0; i < n; i++) { const p = P[i], g = E[(i + n - 1) % n].m, q = E[i].m, mx = g[0] + q[0], mz = g[1] + q[1], X = v => { const k = cv(i) > 0 ? cor(0, v) : 0; return [p[0] + mx * (e(v) + out * k), Y(v) + lift * k - .02, p[1] + mz * (e(v) + out * k)]; }, r = []; for (let j = 0; j <= N; j++) r.push(X(j / N));
      if (cv(i) > 0) { hip(B, r, hw * .9, hh * .85, rcol, hopt); if (!lite && o.fascia !== false) { const q = []; for (let j = 0; j <= 4; j++) q.push(X(sv * j / 4)); cbeam(B, q, th, major, rcol); } }
      else gouRow(B, r.map(q => [q[0], q[1] + .02, q[2]]), r.map((q, j) => Ym(j / N) / d), rcol); } // 天溝
    if (o.lid !== false) B.poly('lime', P.map((p, i) => { const g = E[(i + n - 1) % n].m, q = E[i].m; return [p[0] + (g[0] + q[0]) * e(1), p[1] + (g[1] + q[1]) * e(1)]; }), null, y0 + H - .06, C(o.luCol || 0x98948a), 1, .8);
  } else if (t === 'cross') { // 十字折角歇山：四臂山面朝外；臂側檐口到凹角成溝，接方亭角上的短坡。角樓中層用之；C0＝P0、w＝0 即十字脊
    /* P0 臂半寬、C0 方亭半寬、as 四臂前沿 [南,東,北,西]、w 上層牆半寬、tg 檐口到山花的水平距；Z＝P0＋ov 為臂的檐口半寬 */
    const { P0, C0, as, w: wi, tg } = o, ce = C0 + ov, vg = tg / Z, vw = (ce - wi) / Z, ring = C0 > P0 + .01, g0d = major ? .42 : .24, ve = (tg + g0d) / Z, xh0 = ex - wP, eps = 1e-6, Lf = Lc, Ls = l => Math.min(Lc, l * .92), ck = l => (q, v) => GG.eaveCor(q, v, l, vL), sfv = o.soffit === undefined ? .95 : o.soffit;
    const band = (v0, v1, cuts) => { const k = [v0].concat(cuts.filter(v => v > v0 + .004 && v < v1 - .004).sort((p, q) => p - q), [v1]), r = []; for (let i = 0; i + 1 < k.length; i++) r.push([k[i] + (i ? eps : 0), k[i + 1] - eps, tint]); return r; }, zi = v => Math.max(wi, ce - Z * v), wx = Z * (1 - ve), yb = Y(ve);
    for (let k = 0; k < 4; k++) { const A1 = as[k] + ov, Gx = A1 - tg, g0 = Gx - g0d, xh = Gx + xh0, hl = v => A1 - Z * v, zo = v => v < vg ? hl(v) : xh, Kh = v => v < vg ? hl(v) : Gx, Zz = v => Z * (1 - v), jl = as[k] - C0;
      B.push().rotY(k * PI / 2);
      slope(B, Object.assign({}, base, { L: Zz, D: hl, cor: ck(Lf), bands: [[0, ve, tint]], vs: Math.min(vs(Z), ve * .98), nv: Math.max(7, nv), nu: Math.max(9, nu * .7 | 0) })); // 撒頭
      for (const s of [1, -1]) { B.push().rotY(s * PI / 2); // 臂的兩坡
        slope(B, Object.assign({}, base, { XL: s > 0 ? v => -zo(v) : zi, XR: s > 0 ? v => -zi(v) : zo, KL: s > 0 ? v => -Kh(v) : zi, KR: s > 0 ? v => -zi(v) : Kh, nl: s < 0, nr: s > 0, cor: ck(Ls(jl)), D: Zz, bands: ring ? band(0, 1, [vg, vw]) : band(vg, 1, []), fan: 0, nu: Math.max(4, nu * .45 | 0) }, ring ? { vs: Math.min(vs(Z), .8) } : { fascia: false, vs: 0 })); B.pop(); }
      if (ring) for (const s of [1, -1]) { const lo = v => P0 + ov - Z * v, hi = v => ce - Z * v; slope(B, Object.assign({}, base, { XL: s > 0 ? lo : v => -hi(v), XR: s > 0 ? hi : v => -lo(v), nl: s > 0, nr: s < 0, cor: ck(Ls(C0 - P0)), D: hi, bands: [[0, vw, tint]], vs: Math.min(vs(Z), vw * .98), fan: 0, nu: 4, nv: Math.max(6, nv) })); }
      gableFace(0, wx, Z, yb, Y, g0, Gx, vg * .92, dr); B.sweep('glaze', [[-wx * .99, yb + .02, g0 + hw * .62], [0, yb + .02, g0 + hw * .62], [wx * .99, yb + .02, g0 + hw * .62]], MP(hw * .85, hh * .72), rcol, RV);
      for (const s of [1, -1]) { const H1 = []; for (let i = 0; i <= N; i++) { const v = (A1 - xh) / Z * i / N, q = GG.eaveCor(0, v, Lf, vL); H1.push([(Zz(v) + out * q) * s, Y(v) + lift * q - .02, hl(v) + out * q]); } hip(B, H1, hw, hh * .9, rcol, hopt); // 戧脊
        if (!lite && o.fascia !== false) { const Q = []; for (let i = 0; i <= 4; i++) { const v = Math.min(vov(Z), vg) * i / 4, q = GG.eaveCor(0, v, Lf, vL); Q.push([(Zz(v) + out * q) * s, Y(v) + lift * q - .02, hl(v) + out * q]); } cbeam(B, Q, th, major, rcol); } }
      B.push().rotY(-PI / 2); // 以下 +x 朝臂外
      if (!lite) pai(B, { xh, xe: Gx + ex, dr, Yj: Y, Z, v0: vg * .84, pitch, col: tint, mat: o.mat, only: [1] }); verge(B, g0 - .06, Gx + ex - .02, Zz, Y, vg * .9, 1, 6, dr, [1]);
      for (const sz of [1, -1]) { under(1, sz, xh, Gx + ex, Z, Y, vg); const r = [], a = Math.max(vg * .55, Math.min(vg, .10)); for (let i = 0; i <= 5; i++) { const v = lerp(a, .995, i / 5); r.push([xh, Y(v) - .03, Z * (1 - v) * sz]); } B.sweep('glaze', r, RP(hw, hh), rcol, RV); vgou(r, 1, arc(Z, Y, vg * .84)); B.push().move(r[0][0], r[0][1] + hh * .2, r[0][2]).rotY(sz > 0 ? -PI / 2 : PI / 2); headBeast(B, hh * 1.4, rcol); B.pop(); }
      mainRidge(Gx + ex * .5, y0 + H, undefined, wi, undefined); B.pop();
      { // 對角線上：凹角或十字脊的天溝、方亭角的戧脊與圍脊
        const line = (fx, fz, v0, v1, n, l) => { const r = []; for (let i = 0; i <= n; i++) { const v = lerp(v0, v1, i / n), q = l ? GG.eaveCor(0, v, l, vL) : 0; r.push([fx(v) + out * q, Y(v) + lift * q - .02, fz(v) + out * q]); } return r; }, gut = (v0, v1, r) => gouRow(B, r.map(q => [q[0], q[1] + .02, q[2]]), r.map((q, j) => Ym(lerp(v0, v1, j / (r.length - 1))) / Z), rcol);
        if (!ring) gut(vg * .96, .97, line(Zz, Zz, vg * .96, .97, 5)); else { const lo = v => P0 + ov - Z * v, hi = v => ce - Z * v; gut(0, vw, line(lo, hi, 0, vw, 5)); gut(0, vw, line(v => -lo(v), hi, 0, vw, 5)); hip(B, line(hi, hi, 0, vw, N, Ls(C0 - P0)), hw * .9, hh * .85, rcol, Object.assign({}, hopt, { beasts: Math.min(1, o.beasts || 0) })); if (!lite && o.fascia !== false) cbeam(B, line(hi, hi, 0, Math.min(vov(Z), vw), 4, Ls(C0 - P0)), th, major, rcol);
          const y = Y(vw) - .05, x0 = wi - (C0 - P0) - .12, q = hh * 1.45; for (const s of [1, -1]) { B.sweep('glaze', [[x0 * s, y, wi], [(x0 + wi) / 2 * s, y, wi], [(wi + .1) * s, y, wi]], MP(hw * 1.1, hh * .95), rcol, RV); chiwen(B, (wi - q * .16) * s, y - .05, wi, q, -s, rcol, false); } }
      }
      B.pop(); }
  } else if (t === 'hood') { // 隨牆門罩：半個廡殿，背面靠牆直切。Z 為檐口、d 為坡深、zw 為牆皮
    const d = o.d, zw = o.zw || 0, X = v => A - d * v, Zz = v => Z - d * v, sv = clamp((o.soffit === undefined ? .95 : o.soffit) / d, 0, .85), q = { nv: Math.max(4, nv * .6 | 0), vs: sv, bands: [[0, 1, tint]] };
    slope(B, Object.assign({}, base, q, { L: X, D: Zz }));
    for (const s of [1, -1]) { B.push().rotY(s * PI / 2); slope(B, Object.assign({}, base, q, { fan: 0, XL: s > 0 ? v => -Zz(v) : () => zw, XR: s > 0 ? () => -zw : Zz, nr: s > 0, nl: s < 0, D: X, nu: Math.max(3, nu * .5 | 0) })); B.pop(); }
    const P = []; if (!lite && o.fascia !== false) for (let i = 0; i <= 4; i++) P.push(hipAt(X, Zz, sv * i / 4));
    for (const sx of [1, -1]) { hip(B, mir(hipPath(X, Zz, 1), sx, 1), hw * .9, hh * .85, rcol, hopt); if (P.length) cbeam(B, mir(P, sx, 1), th, major, rcol); }
    mainRidge(A - d, y0 + H, undefined, undefined, undefined, Z - d);
  }
};
/* 空中實體：飛覽時繞開用。每項 [x0,z0,x1,z1,底,頂, 高度網格,列,行,x 起,z 起,加高]；沒有網格的是方盒 */
GG.AIR = []; const AG = 1.5;
function airRoof(r, o, B) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, lo = 1e9, hi = -1e9; for (let i = 0; i < r.length; i += 3) { const P = r[i].pos; for (let k = r[i + 1] * 3, e = r[i + 2] * 3; k < e; k += 3) { const x = P[k], y = P[k + 1], z = P[k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; if (y < lo) lo = y; if (y > hi) hi = y; } }
  if (!(x1 - x0 > 1.6 && z1 - z0 > 1.6)) return; const nx = Math.ceil((x1 - x0) / AG) + 1, nz = Math.ceil((z1 - z0) / AG) + 1, T = new Float32Array(nx * nz).fill(-1), up = o.major ? .8 : .35;
  for (let i = 0; i < r.length; i += 3) { const P = r[i].pos; for (let k = r[i + 1] * 3, e = r[i + 2] * 3; k < e; k += 3) { const q = Math.round((P[k + 2] - z0) / AG) * nx + Math.round((P[k] - x0) / AG); if (P[k + 1] > T[q]) T[q] = P[k + 1]; } }
  for (let pass = 0; pass < 2; pass++) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * nx + i; if (T[q] >= 0) continue; const f = (d, n, s) => { let a = -1, b = -1; for (let k = 1; k <= 2 && a < 0; k++) if (n - k >= 0) a = T[q - k * d]; for (let k = 1; k <= 2 && b < 0; k++) if (n + k < s) b = T[q + k * d]; return a >= 0 && b >= 0 ? (a + b) / 2 : -1; }; T[q] = Math.max(f(1, i, nx), f(nx, j, nz)); } // 補上格點間的空洞
  GG.AIR.push([x0 - .3, z0 - .3, x1 + .3, z1 + .3, lo - .4, hi + up, T, nx, nz, x0, z0, up]);
  if (o.type === 'skirt' && o.d) { const a = (o.A || o.Z) - o.d, b = o.Z - o.d, W = (p, q, u, v) => { const g = B.world(p, 0, q), h = B.world(u, 0, v); GG.AIR.push([Math.min(g[0], h[0]) - .3, Math.min(g[2], h[2]) - .3, Math.max(g[0], h[0]) + .3, Math.max(g[2], h[2]) + .3, lo, g[1] + o.y + o.H + 2.6]); }; W(-a, b, a, b); W(-a, -b, a, -b); W(-a, -b, -a, b); W(a, -b, a, b); } // 上層樓身的四面
}
GG.roof = function (B, o) { if (!B.main || B.rv) return roof(B, o); B.rv = []; roof(B, o); const r = B.rv; B.rv = null; airRoof(r, o, B); };
/* 寶頂 */
GG.finial = function (B, x, y, z, s, mat, colr) {
  const c = C(colr || 0xf2c04a), p = [[.24, -.4], [.28, -.14], [.35, -.1], [.35, .06], [.24, .1], [.2, .16], [.3, .2], [.3, .25], [.2, .29], [.17, .36], [.28, .44], [.34, .56], [.33, .68], [.24, .8], [.12, .88], [.09, .92], [.06, 1], [0, 1.04]].map(q => [q[0] * s, q[1] * s]);
  B.lathe(mat || 'metal', x, y, z, p, 16, c, { sky: 1 });
};
GG.roofInstances = function (mk, D) {
  const w = [255, 255, 255], M = GG.M.glaze, S = GG.SC, N = {};
  /* 遠景簡形只有幾個平面，釉面又亮，正對太陽時整面反白；法線改為由中心向外，亮處就只剩一小點 */
  const soft = g => { const p = g.attributes.position, n = g.attributes.normal, c = [0, 1, 2].map(k => { let a = 1e9, b = -1e9; for (let i = 0; i < p.count; i++) { const v = p.getComponent(i, k); a = Math.min(a, v); b = Math.max(b, v); } return [(a + b) / 2, (b - a) / 2 || 1]; }); for (let i = 0; i < p.count; i++) { const q = [0, 1, 2].map(k => (p.getComponent(i, k) - c[k][0]) / c[k][1]), l = Math.hypot(...q) || 1, r = [0, 1, 2].map(k => n.getComponent(i, k) * .3 + q[k] / l), m = Math.hypot(...r) || 1; for (let k = 0; k < 3; k++) n.setComponent(i, k, r[k] / m); } n.needsUpdate = true; return g; };
  N.chiw = [mk('glaze', b => chiwen(b, 0, 0, 0, 1, 1, w, true)), soft(mk('glaze', b => b.extrude('glaze', CHI, .22, w)))];
  N.headb = [mk('glaze', b => headBeast(b, 1, w)), soft(mk('glaze', b => b.extrude('glaze', [[-.32, 0], [.25, 0], [.4, .3], [.02, .95], [-.38, .4]], .3, w)))];
  N.beast = [mk('glaze', b => beast(b, 1, 1, w)), soft(mk('glaze', b => { b.box('glaze', -.24, 0, -.14, .18, .6, .14, w, { f: 'nsew' }); b.box('glaze', -.08, .6, -.1, .26, 1, .1, w, { f: 'nsewt' }); }))];
  N.xian = [mk('glaze', b => beast(b, 0, 1, w)), soft(mk('glaze', b => { b.box('glaze', -.4, .15, -.12, .4, .5, .12, w, { f: 'nsew' }); b.box('glaze', -.12, .5, -.1, .12, 1.05, .1, w, { f: 'nsewt' }); }))];
  S.mhd = new GG.Scatter('mhd', mk('metal', b => { for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [.5, .87], [-.5, .87], [.5, -.87], [-.5, -.87]]) { b.push().move(x * 2.1, y * 2.1, 0).rotX(PI / 2); b.lathe('metal', 0, 0, 0, [[1, 0], [.95, .28], [.72, .55], [.38, .70], [0, .76]], 10, C(0xe2b048)); b.pop(); } }), null, GG.M.metal, { dist: 34 * D, cell: 60, cast: false });
  const o = { chiw: [60, 900, 1], headb: [45, 260, 1], beast: [42, 190, 1], xian: [42, 190, 1] }; for (const k in o) S[k] = new GG.Scatter(k, N[k][0], N[k][1], M, { dist: o[k][0] * D, max: o[k][1] * D, cell: 110, colored: true, castFar: k === 'chiw' });
};
GG.chiwen = chiwen; GG.headBeast = headBeast; GG.hipRidge = hip;
})();
