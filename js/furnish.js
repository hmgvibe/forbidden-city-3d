/* 紫禁城 · furnish：陳設。銅獅、龜鶴、鼎爐、日晷、嘉量、銅缸、寶座屏風、殿內柱與匾聯 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, PI = Math.PI, W3 = [255, 255, 255], uvOf = n => GG.AT[n].uv, lerp = GG.lerp;
const at = (B, x, y, z, rot, s, f) => { B.begin(x, z); B.push().move(x, y, z).rotY(rot || 0); if (s && s !== 1) B.scale(s, s, s); f(); B.pop(); };
const BR = 0x7d7a5e, GD = 0xeab23e, MB = 0xefece4, md = 0xdcd7cb;

/* 須彌座小石臺 */
const PL = [[0, .15, .5, .5], [.15, .30, .44, -.16, 'dn'], [.30, .69, -.34, -.34, 'ws'], [.69, .85, -.16, .38, 'up'], [.85, 1, .5, .5]];
function pedestal(B, w, d, h) { GG.xumi(B, w / 2, d / 2, h, .16, { L: PL, col: MB }); }
/* 泥塑實例：n 名稱、col 銅色 */
const cast = (B, n, x, y, z, s, col) => { B.push().move(x, y, z).scale(s, s, s); const c = C(col); GG.SC[n].add(B.matrix4(), new THREE.Color(c[0] / 255, c[1] / 255, c[2] / 255), B.layer); B.pop(); };
GG.cast = cast;
/* 蹲坐瑞獸：n 為 qiling 麒麟、xiezhig 獬豸 */
function sitter(B, n, x, y, z, s) { at(B, x, y, z, 0, 1, () => { pedestal(B, 1.7 * s, 2.3 * s, 1.2 * s); const t = 1.2 * s; B.box('metal', -.66 * s, t, -1.02 * s, .66 * s, t + .10 * s, 1.0 * s, C(0xc98f28)); cast(B, n, 0, t + .08 * s, -.02 * s, s, GD); }); GG.solidAt(x, y, z, .95 * s, 1.25 * s, 3.4 * s); }
/* 獅：蹲坐，面向 +z；male 踏繡球、female 撫幼獅 */
function lion(B, x, y, z, rot, s, gilt, female) {
  at(B, x, y, z, rot, 1, () => { pedestal(B, 1.9 * s, 2.8 * s, 1.35 * s); const mat = gilt ? 'metal' : 'bronze', k = C(gilt ? 0xc98f28 : 0x5c5842), t = 1.35 * s; B.box(mat, -.76 * s, t, -1.2 * s, .76 * s, t + .10 * s, 1.24 * s, k); B.box(mat, -.70 * s, t + .10 * s, -1.14 * s, .70 * s, t + .15 * s, 1.18 * s, C(gilt ? GD : BR));
    cast(B, (female ? 'lionF' : 'lionM') + (gilt ? 'g' : 'b'), 0, t + .13 * s, -.02 * s, s, gilt ? GD : 0x8a8768); });
  GG.solidAt(x, y, z, 1.1 * s, 1.5 * s, 4 * s);
}
GG.solidAt = (x, y, z, hx, hz, h) => GG.PH.boxes.push([x - hx, z - hz, x + hx, z + hz, y, y + h]);
/* 金缸外的漢白玉八角欄 */
function vatRail(B, x, z, r) { at(B, x, 0, z, 0, 1, () => { const c = C(md), w = 2 * r * Math.tan(PI / 8); for (let i = 0; i < 8; i++) { B.push().rotY(i * PI / 4); B.box('marble', -w / 2, 0, r - .09, w / 2, .14, r + .09, c, { f: 'snt' }); B.box('marble', -w / 2, .20, r - .05, w / 2, .46, r + .05, c, { f: 'sntb' }); B.box('marble', -w / 2, .58, r - .06, w / 2, .68, r + .06, c, { f: 'sntb' }); for (const q of [-.25, .25]) B.box('marble', q * w - .06, .46, r - .04, q * w + .06, .58, r + .04, c, { f: 'snew' }); B.push().rotY(PI / 8); const R = r / Math.cos(PI / 8); B.box('marble', -.085, 0, R - .085, .085, .84, R + .085, c, { f: 'snewt' }); B.lathe('marble', 0, .84, R, [[.05, 0], [.085, .05], [.09, .12], [.05, .19], [0, .22]], 8, c); B.pop(); B.pop(); } }); GG.solidAt(x, 0, z, r + .1, r + .1, 1); }
function vat(B, x, y, z, gilt, s) { s = s || 1; const c = C(gilt ? GD : 0x55564b), m = gilt ? 'metal' : 'bronze'; at(B, x, y, z, 0, s, () => { B.box('marble', -.56, 0, -.56, .56, .20, .56, C(md), { f: 'nsewt' }); B.box('marble', -.50, .20, -.50, .50, .26, .50, C(0xcfcabc), { f: 'nsewt' });
  B.lathe(m, 0, .26, 0, [[.50, 0], [.60, .07], [.71, .20], [.805, .40], [.855, .60], [.865, .74], [.845, .88], [.815, .97], [.812, 1.00], [.835, 1.03], [.905, 1.06], [.925, 1.10], [.915, 1.145], [.880, 1.165], [.815, 1.150], [.775, 1.08], [.790, .90], [.78, .60], [.58, .28], [0, .24]].filter((_, i) => GG.Q.taa || !/^(1|3|7|9|12|14)$/.test(i)), GG.Q.taa ? 40 : 20, c); for (const [r, q] of [[.868, .70], [.838, .90]]) B.lathe(m, 0, .26, 0, [[r - .012, q], [r + .012, q + .012], [r - .012, q + .024]], GG.Q.taa ? 40 : 20, c);
  for (const e of [-1, 1]) { B.push().rotY(e * PI / 2).move(0, .985, .835); if (GG.SC.vmask) cast(B, 'vmask' + (gilt ? 'g' : ''), 0, 0, 0, 1, gilt ? 0xeab23e : 0x86877a); B.pop(); } }); GG.solidAt(x, y, z, .8 * s, .8 * s, 1.45 * s); }
/* 鼎式香爐 */
function ding(B, x, y, z, s, gilt) { s = s || 1; at(B, x, y, z, 0, s, () => { pedestal(B, 1.1, 1.1, .85); dingBody(B, gilt); }); GG.solidAt(x, y, z, .7 * s, .7 * s, 3); }
const ding0 = B => { B.push().move(0, -.85, 0); dingBody(B, 2); B.pop(); };
function dingBody(B, gilt) { const m = gilt === 2 ? 'gold' : gilt ? 'metal' : 'bronze', c = C(gilt ? GD : BR); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .52; B.lathe(m, Math.cos(a) * .36, .85, Math.sin(a) * .36, [[.1, 0], [.07, .2], [.1, .42], [.16, .6]], 8, c); } B.lathe(m, 0, 1.35, 0, [[.05, 0], [.38, .06], [.54, .25], [.55, .45], [.48, .6], [.56, .66], [.56, .74], [.44, .74]], 24, c); const kk = C(gilt ? 0xb98426 : 0x55523c), l0 = B.lod; if (gilt !== 2) { B.lod = 1; B.lastKey = ''; } for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; B.ball(m, Math.cos(a) * .55, 1.70, Math.sin(a) * .55, .034, .034, .034, c, 6, 4); B.ball(m, Math.cos(a) * .52, 1.88, Math.sin(a) * .52, .020, .020, .020, c, 5, 3); if (!(i & 1)) { B.push().move(Math.cos(a) * .40, 2.27, Math.sin(a) * .40).rotY(-a); B.ball(m, 0, 0, 0, .02, .055, .055, C(0x14120c), 6, 5); B.pop(); } } B.lod = l0; B.lastKey = ''; B.lathe(m, 0, 1.76, 0, [[.555, 0], [.575, .02], [.575, .05], [.545, .07]], 24, kk); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .52, X = Math.cos(a), Z = Math.sin(a); B.ball(m, X * .45, 1.38, Z * .45, .095, .12, .095, kk, 10, 8); for (const e of [-1, 1]) B.ball(m, X * .525 - Z * e * .045, 1.43, Z * .525 + X * e * .045, .020, .020, .020, c, 6, 4); B.ball(m, X * .54, 1.37, Z * .54, .028, .024, .028, c, 6, 4); B.ball(m, X * .40, .87, Z * .40, .13, .05, .13, kk, 8, 5); } for (const e of [-1, 1]) { B.box(m, e * .5 - .05, 2.0, -.14, e * .5 + .05, 2.42, -.06, c); B.box(m, e * .5 - .05, 2.0, .06, e * .5 + .05, 2.42, .14, c); B.box(m, e * .5 - .05, 2.36, -.14, e * .5 + .05, 2.46, .14, c); } B.lathe(m, 0, 2.08, 0, [[.46, 0], [.46, .1], [.34, .26], [.36, .32], [.2, .5], [.22, .56], [.08, .68], [.1, .78], [0, .86]], 16, c); }
function crane(B, x, y, z, rot, s) { at(B, x, y, z, rot, s, () => { pedestal(B, .8, 1.0, .5); B.ball('bronze', 0, .5, -.02, .24, .07, .27, C(0x5c5842), 12, 5); cast(B, 'crane', 0, .54, 0, 1, 0x8a8768); }); GG.solidAt(x, y, z, .45 * s, .5 * s, 2.5); }
function tortoise(B, x, y, z, rot, s) { at(B, x, y, z, rot, s, () => { pedestal(B, 1.1, 1.6, .55); B.box('bronze', -.52, .55, -.80, .52, .60, .72, C(0x5c5842)); cast(B, 'tortoise', 0, .59, -.04, 1, 0x8a8768); }); GG.solidAt(x, y, z, .6 * s, .8 * s, 1.6); }
function sundial(B, x, y, z) { at(B, x, y, z, 0, 1, () => { const m = C(MB); B.box('marble', -.85, 0, -.85, .85, .35, .85, m); B.box('marble', -.6, .35, -.6, .6, .7, .6, C(md)); for (const a of [-1, 1]) for (const b of [-1, 1]) B.cyl('marble', a * .3, .7, 1.95, b * .3, .13, 8, m); B.box('marble', -.62, 1.95, -.62, .62, 2.2, .62, m); B.push().move(0, 2.65, 0).rotX(-(90 - 39.9) * PI / 180 * -1); B.cyl('marble', 0, -.05, .05, 0, .5, 32, C(0xf4f1ea), { cap: 1 }); B.push().rotX(PI); B.disc('marble', 0, .05, 0, .5, 32, C(0xf4f1ea)); B.pop(); for (let i = 0; i < 24; i++) { B.push().rotY(i * PI / 12); B.box('marble', -.004, .05, .3, .004, .054, .48, C(0x8a867c)); B.pop(); } B.cyl('metal', 0, -.5, .5, 0, .014, 6, C(0x9a8a60)); B.pop(); }); GG.solidAt(x, y, z, .85, .85, 3); }
function jialiang(B, x, y, z) { at(B, x, y, z, 0, 1, () => { const m = C(MB); B.box('marble', -.9, 0, -.9, .9, .35, .9, m); B.box('marble', -.65, .35, -.65, .65, 1.0, .65, C(md)); B.box('marble', -.75, 1, -.75, .75, 1.15, .75, m); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('marble', a * .55 - .1, 1.15, b * .55 - .1, a * .55 + .1, 2.3, b * .55 + .1, m); B.box('metal', -.28, 1.25, -.28, .28, 1.75, .28, C(0xb08a40)); for (const a of [-1, 1]) B.cyl('metal', a * .36, 1.4, 1.65, 0, .09, 10, C(0xb08a40), { cap: 1 }); GG.roof(B, { lite: 1, type: 'wudian', A: .95, Z: .95, H: .55, y: 2.36, tile: 'X', mat: 'marble', chi: .01, hw: .1, hh: .1, rh: .14, rw: .1, lift: .1, nu: 5, nv: 4, th: .1, soffit: 0, R: .3, fascia: false }); B.box('marble', -.8, 2.3, -.8, .8, 2.42, .8, m); }); GG.solidAt(x, y, z, .9, .9, 3); }
/* 太和門前石亭、石匱 */
function shiting(B, x, y, z) { at(B, x, y, z, 0, 1, () => { const m = C(MB); B.box('marble', -1.05, 0, -1.05, 1.05, .30, 1.05, m); B.box('marble', -.82, .30, -.82, .82, .52, .82, C(md)); B.box('marble', -.52, .52, -.52, .52, 1.86, .52, m); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('marble', a * .46 - .1, .52, b * .46 - .1, a * .46 + .1, 1.86, b * .46 + .1, C(md)); B.box('marble', -.74, 1.86, -.74, .74, 2.06, .74, C(md)); GG.roof(B, { lite: 1, type: 'cuanjian', sides: 4, Z: .98, H: .72, y: 2.10, tile: 'X', mat: 'marble', chi: 0, fin: .3, lift: .12, hw: .09, hh: .09, th: .1, soffit: 0, fascia: false, nu: 5, nv: 4 }); }); GG.solidAt(x, y, z, 1.05, 1.05, 3); }
function shigui(B, x, y, z) { at(B, x, y, z, 0, 1, () => { const m = C(MB); B.box('marble', -.86, 0, -.72, .86, .24, .72, C(md)); B.box('marble', -.62, .24, -.50, .62, 1.02, .50, m); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('marble', a * .57 - .07, .24, b * .45 - .07, a * .57 + .07, 1.02, b * .45 + .07, C(md)); B.box('marble', -.74, 1.02, -.60, .74, 1.18, .60, m); B.extrude('marble', [[-.72, 1.18], [.72, 1.18], [.42, 1.46], [-.42, 1.46]], 1.12, m, -.56); }); GG.solidAt(x, y, z, .85, .72, 1.5); }
/* 江山社稷金殿 */
function jindian(B, x, y, z) { at(B, x, y, z, 0, 1, () => { B.box('marble', -2.7, 0, -2.7, 2.7, .34, 2.7, C(md)); B.push().move(0, .34, 0); pedestal(B, 4.0, 4.0, .92); B.pop(); GG.PH.floors.push([x - 2.7, z - 2.7, x + 2.7, z + 2.7, y + .34]); });
  GG.solidAt(x, y, z, 2.05, 2.05, 1.3); y += 1.26; at(B, x, y, z, 0, 1, () => { pedestal(B, 2.4, 2.4, 1.6); B.push().move(0, 1.6, 0); if (GG.goldHall) { GG.goldHall(B); B.pop(); return; } const c = C(GD), q = .42; B.box('metal', -q - .16, 0, -q - .16, q + .16, .12, q + .16, c); for (const a of [-1, 1]) for (const b of [-1, 1]) B.cyl('metal', a * q, .1, .8, b * q, .04, 6, c); B.box('metal', -q + .04, .1, -q + .04, q - .04, .78, q - .04, C(0xc08a28)); for (const [r, y0, h] of [[.72, .76, .24], [.56, 1.08, .4]]) GG.roof(B, { lite: 1, type: 'cuanjian', sides: r > .6 ? 4 : 24, Z: r, H: h, y: y0, tile: 'GD', mat: 'metal', fin: r > .6 ? .01 : .32, lift: .08, hw: .05, hh: .05, th: .05, soffit: 0, fascia: false, nu: 6, nv: 4, chi: 0 }); B.cyl('metal', 0, .9, 1.1, 0, .4, 16, C(0xc08a28)); B.pop(); }); GG.solidAt(x, y, z, 1.3, 1.3, 4); }

/* ---------- 殿內 ---------- */
const AQ = (B, x0, x1, y0, y1, z, uv, c, sky) => B.quad('atlas', [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], uv, c || W3, sky === undefined ? .8 : sky);
const throne = (...a) => GG.throne(...a);
/* 殿內柱：gold 為瀝粉貼金蟠龍柱 */
function pillar(B, x, y, z, r, h, gold) { at(B, x, y, z, 0, 1, () => { if (gold && GG.M.gcol) { const f = x < 0; B.cyl('gcol', 0, 0, h, 0, r, 28, W3, { u0: f ? 1 : 0, u1: f ? 0 : 1, v0: 0, v1: 1, sky: .62 }); B.lathe('metal', 0, 0, 0, [[r * 1.22, 0], [r * 1.22, .22], [r * 1.12, .30], [r * 1.14, .36], [r * 1.01, .46]], 28, C(0xc89430)); } else if (gold) { const u = uvOf('DRAGONGOLD'), n = 4; for (let i = 0; i < n; i++) B.cyl('atlas', 0, h * i / n, h * (i + 1) / n, 0, r, 18, W3, { u0: u[0], u1: u[2], v0: u[1], v1: u[3], sky: .62 }); B.lathe('metal', 0, 0, 0, [[r * 1.25, 0], [r * 1.25, .3], [r * 1.02, .5]], 18, C(0xc89430)); } else B.cyl('paint', 0, 0, h, 0, r, GG.Q.taa ? 32 : 14, C(GG.COL.column), { sky: .5, sky1: .3 }); if (GG.SC.colb) GG.inst(B, 'colb', 0, 0, 0, [r, 0, 0], [0, r, 0], [0, 0, r], new THREE.Color(.46, .45, .43)); else B.lathe('marble', 0, 0, 0, [[r * 1.5, 0], [r * 1.45, .06], [r * 1.1, .12]], 14, C(0xd8d2c4), { sky: .6 }); }); GG.solidAt(x, y, z, r, r, 3); }
/* 楹聯 */
function couplet(B, x, y, z, text) { GG.dynPlaques.push({ text, m: new THREE.Matrix4().makeTranslation(x, y, z), h: 3.6, horiz: 0, layer: '' }); }
/* 石座銅路燈：方座、四面站牙石柱、扇貝邊銅托盤、四面玻璃，兩重攢尖頂 */
function streetLamp(B, x, y, z, rot) {
  at(B, x, y, z, rot, 1, () => {
    const m = C(0xe9e5da), k = C(0x3b3a38), g = C(0x6d6a60), L = GG.AT.LANTERN.uv, u = [GG.lerp(L[0], L[2], .2), GG.lerp(L[1], L[3], .70), GG.lerp(L[0], L[2], .8), GG.lerp(L[1], L[3], .81)];
    const fr = (mt, a, y0, b, y1, col, sk) => { for (let i = 0; i < 4; i++) { B.push().rotY(i * Math.PI / 2); B.quad(mt, [-a, y0, a], [a, y0, a], [b, y1, b], [-b, y1, b], [0, 0, a * 2, y1 - y0 + Math.abs(a - b)], col, sk || .9); B.pop(); } };
    B.box('marble', -.33, 0, -.33, .33, .07, .33, m, { f: 'nsewt' }); fr('marble', .31, .07, .24, .19, m, .8); B.box('marble', -.24, .19, -.24, .24, .25, .24, m, { f: 'nsew' }); B.box('marble', -.28, .25, -.28, .28, .34, .28, m, { f: 'nsewtb' }); B.box('marble', -.085, .34, -.085, .085, 1.02, .085, m, { f: 'nsew', sky: .85 });
    B.box('bronze', -.30, 1.02, -.30, .30, 1.07, .30, k, { f: 'nsewtb' }); B.box('atlas', -.205, 1.07, -.205, .205, 1.52, .205, W3, { full: u, f: 'nsew' }); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('bronze', a * .215 - .022, 1.07, b * .215 - .022, a * .215 + .022, 1.52, b * .215 + .022, k, { f: 'nsew' }); B.box('bronze', -.235, 1.50, -.235, .235, 1.56, .235, k, { f: 'nsewb' });
    const eave = (a, y0, b, y1) => { for (let i = 0; i < 4; i++) { B.push().rotY(i * Math.PI / 2); const c = a * 1.05, l = .035, ym = y0 + (y1 - y0) * .32, w = GG.lerp(a, b, .55), A = [-c, y0 + l, c], E = [c, y0 + l, c], M0 = [-a * .6, y0, a], M1 = [a * .6, y0, a], P = [-w, ym, w], Q = [w, ym, w], R = [-b, y1, b], S = [b, y1, b], uv = [0, 0, 1, 1]; B.quad('bronze', M0, M1, Q, P, uv, g, .95); B.quad('bronze', A, M0, P, P, uv, g, .95); B.quad('bronze', M1, E, Q, Q, uv, g, .95); B.quad('bronze', P, Q, S, R, uv, g, .95); B.quad('bronze', M1, M0, [-b, y0 + .01, b], [b, y0 + .01, b], uv, k, .35); B.quad('bronze', M0, A, [-b, y0 + .01, b], [-b, y0 + .01, b], uv, k, .35); B.quad('bronze', E, M1, [b, y0 + .01, b], [b, y0 + .01, b], uv, k, .35); B.pop(); } };
    eave(.44, 1.55, .20, 1.70); B.box('bronze', -.15, 1.68, -.15, .15, 1.75, .15, k, { f: 'nsew' }); eave(.29, 1.74, .05, 1.92); B.lathe('bronze', 0, 1.90, 0, [[.05, 0], [.035, .03], [.055, .07], [.052, .11], [.02, .15], [0, .16]], 8, k);
    const ld = B.lod; B.lod = 1; B.lastKey = '';
    for (let i = 0; i < 4; i++) { B.push().rotY(i * Math.PI / 2); // 站牙與托牙
      B.extrude('marble', [[.07, .34], [.245, .34], [.25, .40], [.215, .46], [.20, .53], [.165, .55], [.16, .62], [.125, .66], [.115, .74], [.07, .78]], .075, m, { bevel: .014, sky: .8 }); B.extrude('marble', [[.07, .72], [.10, .74], [.125, .80], [.165, .82], [.17, .88], [.215, .90], [.225, .96], [.265, .98], [.265, 1.02], [.07, 1.02]], .075, m, { bevel: .014, sky: .7 });
      for (let j = 0; j < 8; j++) { const a = -.30 + j * .075; B.poly ? B.quad('bronze', [a + .01, .985, .301], [a + .065, .985, .301], [a + .075, 1.022, .301], [a, 1.022, .301], [0, 0, 1, 1], k, .8) : 0; } B.box('bronze', -.012, 1.07, .200, .012, 1.52, .214, k, { f: 'sew' }); B.pop(); }
    B.lod = ld; B.lastKey = ''; GG.solid(B, -.3, -.3, .3, .3, 0, 2); const p = B.world(0, 1.3, 0); GG.lampPos.push([p[0], p[1], p[2], 1]);
  });
}
const hplaque = (B, x, y, z, text, h, tilt) => { B.begin(x, z); B.push().move(x, y, z); GG.plaque(B, text, 0, 0, 0, h, tilt || .2, 1); B.pop(); };
GG.furn = { throne, lion, vat, ding, ding0, crane, tortoise };

GG.furnish = function (B) {
  // 殿內補光（窗格透入的天光與燭火）
  for (const [x, y, z] of [[0, 15, 6], [-9, 14, 4], [9, 14, 4], [0, 14, -8], [0, 13, -62], [0, 14, -119], [-9, 13, -121], [9, 13, -121], [0, 8, -315.2], [-8, 8, -317.2], [8, 8, -317.2], [0, 7, -353.7], [-109.2, 4, -275.2], [293.65, 7, -286.6], [286.35, 7, -288.4], [300.95, 7, -288.4]]) GG.lampPos.push([x, y, z, 2]);
  const Y = 8.13 + .42;
  // 太和門前銅獅、石亭石匱
  lion(B, 19.7, 0, 242.4, 0, 1.35, 0, 0); lion(B, -19.7, 0, 242.4, 0, 1.35, 0, 1); shiting(B, 14.2, 0, 238.6); shigui(B, -14.3, 0, 238.8);
  for (const s of [-1, 1]) for (const x of [4.1, 11.4]) ding(B, s * x, 0, 233.2, 1);
  // 外朝各門前鐵缸、銅缸
  for (const s of [-1, 1]) { for (const x of [56, 72]) vat(B, s * x, 0, 232, 0, 1.05); for (const x of [72, 88]) vat(B, s * x, 0, 30.5, 0, 1.05); for (const z of [86, 96, 120, 131]) vat(B, s * 91, 0, z, 0, 1.05); }
  // 太和殿丹陛
  for (const s of [-1, 1]) { crane(B, s * 10.5, 8.13, 54, 0, 1.1); tortoise(B, s * 14.5, 8.13, 54, 0, 1.1); for (const [x, y, z] of [[7.5, 8.13, 57.3], [20, 8.13, 57.3], [7, 5.45, 64.6], [20, 5.45, 64.6], [34, 5.45, 64.6], [7, 2.9, 73.9], [19, 2.9, 73.9], [31, 2.9, 73.9], [41, 2.9, 73.9]]) ding(B, s * x, y, z, 1); for (const x of [38.5, 46.5]) vat(B, s * x, 8.13, 16, 1, 1.05); for (const x of [32.5, 43.2]) vat(B, s * x, 8.13, -115.5, 1); }
  sundial(B, 24.5, 8.13, 54); jialiang(B, -24.5, 8.13, 54);
  // 太和殿內
  for (const x of [4.22, 9.77, 15.32, 20.87]) for (const s of [-1, 1]) for (const z of [-5.585, 5.585]) pillar(B, s * x, Y, z, .5, 13.1, x < 5); 
  for (const s of [-1, 1]) pillar(B, s * 4.22, Y, -11.2, .5, 13.1, 1);
  throne(B, 0, Y, -3.4, { w: 7.2, d: 6.6, h: 1.65, p: 7, big: 1.12 }); hplaque(B, 0, Y + 8.6, -5.2, '建極綏猷', 1.5, .28);
  for (const s of [-1, 1]) for (const x of [12.5, 18]) at(B, s * x, Y, -9.6, 0, 1, () => { B.box('paint', -1.1, 0, -.4, 1.1, 2.6, .4, C(0x5c1a12), { sky: .5 }); for (const e of [-1, 1]) { const X = e * .53; B.quad(GG.M.gpan ? 'gpan' : 'paint', [X - .46, .16, .41], [X + .46, .16, .41], [X + .46, 2.44, .41], [X - .46, 2.44, .41], e < 0 ? [.04, 0, .96, 1] : [.96, 0, .04, 1], GG.M.gpan ? W3 : C(0xc09a60), .55); } B.box('gold', -1.16, 2.6, -.44, 1.16, 2.72, .46, C(0xd8a444)); B.box('gold', -1.16, 0, -.44, 1.16, .10, .46, C(0xd8a444)); GG.solidAt(s * x, Y, -9.6, 1.2, .5, 3); });
  // 中和殿、保和殿
  throne(B, 0, Y, -66.6, { w: 4.6, d: 3.6, h: .55, p: 3, big: .92, steps: [[0, 1.6]] }); hplaque(B, 0, Y + 5.2, -71.0, '允執厥中', 1.15, .25); for (const s of [-1, 1]) for (const z of [-60.4, -68.6]) pillar(B, s * 4.1, Y, z, .3, 8.6);
  throne(B, 0, Y, -126.4, { w: 6.2, d: 5.2, h: 1.2, p: 5, big: 1.02 }); hplaque(B, 0, Y + 7.2, -128.2, '皇建有極', 1.35, .28); for (const x of [3.2, 8.4, 13.4]) for (const s of [-1, 1]) for (const z of [-120.6, -128.6]) if (!(z > -121 && x < 14)) pillar(B, s * x, Y, z, .38, 10.6);
  // 乾清門
  lion(B, 3.72, 0, -204.4, 0, .9, 1, 0); lion(B, -3.72, 0, -204.4, 0, .9, 1, 1); for (const s of [-1, 1]) { vat(B, s * 13.1, 0, -202.4, 1, 1.15); vatRail(B, s * 13.1, -202.4, 1.75); for (const x of [32, 40.4, 48.9, 57.3]) vat(B, s * x, 0, -201.7, 1, 1); for (const x of [98.4, 117.7]) for (const z of [-187.4, -164.5]) vat(B, s * x, 0, z, 0, 1); } for (const x of [289.4, 297.3]) vat(B, x, 0, -151.6, 0, 1);
  // 乾清宮月臺
  const T = 2.86; for (const s of [-1, 1]) { for (const z of [-284.6, -293]) ding(B, s * 5.6, T, z, .95, 1); tortoise(B, s * 12.4, T, -284.8, 0, 1); crane(B, s * 21, T, -298.6, 0, 1); jindian(B, s * 27.2, 0, -299); for (const x of [14.3, 20.5]) vat(B, s * x, 0, -280, 0, 1.05); } sundial(B, 20.4, T, -285); jialiang(B, -20.4, T, -285);
  const Q = T + .4; throne(B, 0, Q, -323.2, { w: 6.4, d: 5.2, h: 1.1, p: 5, big: 1.05 }); hplaque(B, 0, Q + 6.6, -326.6, '正大光明', 1.5, .3); for (const s of [-1, 1]) { for (const x of [3.6, 8.6, 13.4]) for (const z of [-316.6, -325.6]) pillar(B, s * x, Q, z, .38, 10.2, x < 4); couplet(B, s * 3.6, Q + 4.4, -316.1, s > 0 ? '表正萬邦慎厥身修思永' : '弘敷五典無輕民事惟難'); }
  // 交泰殿：寶璽、銅壺滴漏、自鳴鐘
  const J = T + .35; throne(B, 0, J, -357.5, { w: 3.8, d: 3, h: .4, p: 3, big: .9, steps: [[0, 1.4]] }); hplaque(B, 0, J + 4.2, -359.3, '無為', 1.2, .25);
  for (let i = 0; i < 24; i++) { const s = i < 12 ? -1 : 1, k = i % 12, x = s * (2.9 + (k % 3) * .95), z = -352.9 - Math.floor(k / 3) * 1.45; at(B, x, J, z, 0, 1, () => { B.box('paint', -.3, 0, -.3, .3, .72, .3, C(0x6a1d14), { sky: .7 }); B.box('cloth', -.27, .72, -.27, .27, 1.05, .27, C(0xe8b020), { sky: .85 }); B.box('cloth', -.31, .55, -.31, .31, .74, .31, C(0xd89a18), { sky: .8, f: 'nsew' }); B.ball('metal', 0, 1.09, 0, .06, .06, .06, C(GD), 6, 5); }); if (!(k % 3)) GG.solidAt(s * 3.85, J, z, 1.35, .4, 1.2); }
  at(B, 6, J, -360.3, 0, 1, () => { for (let i = 0; i < 3; i++) { B.box('paint', -.6 + i * .12, 0, -1.4 + i * .85, .6 - i * .12, 2.2 - i * .65, -.7 + i * .85, C(0x7a2118), { sky: .7 }); B.lathe('metal', 0, 2.2 - i * .65, -1.05 + i * .85, [[.28, 0], [.34, .4], [.36, .44], [0, .44]], 12, C(0xc09040)); } GG.solidAt(6, J, -360.3, .8, 1.6, 3); });
  at(B, -6, J, -360.3, 0, 1, () => { B.box('paint', -.9, 0, -.9, .9, 1.6, .9, C(0x5c1a12), { sky: .7 }); B.box('paint', -.75, 1.6, -.75, .75, 4.2, .75, C(0x7a2a1a), { sky: .7 }); B.push().move(0, 3.4, .76).rotX(PI / 2); B.cyl('metal', 0, -.02, .05, 0, .55, 24, C(GD)); B.disc('glow', 0, .06, 0, .5, 24, C(0xf4ecd4)); B.pop(); B.box('paint', -.02, 3.4, .84, .02, 3.82, .86, C(0x101010)); B.box('paint', 0, 3.38, .84, .3, 3.42, .86, C(0x101010)); GG.roof(B, { lite: 1, type: 'cuanjian', sides: 4, Z: 1.05, H: .8, y: 4.2, tile: 'Y', mat: 'paint', fin: .5, lift: .1, hw: .06, hh: .06, th: .08, fascia: false, soffit: 0, nu: 4, nv: 3 }); GG.solidAt(-6, J, -360.3, 1, 1, 4); });
  for (const s of [-1, 1]) for (const z of [-352.3, -359.3]) pillar(B, s * 2.3, J, z, .3, 7.4, 0);
  // 養心殿
  throne(B, -109.2, .8, -280.6, { w: 5, d: 3.6, h: .4, p: 3, big: .92, steps: [[0, 1.6]] }); hplaque(B, -109.2, 4.1, -282.4, '中正仁和', 1.0, .22); lion(B, -103.9, 0, -248.4, 0, .75, 1, 0); lion(B, -112.9, 0, -248.4, 0, .75, 1, 1);
  // 皇極殿、寧壽門
  { const x0 = 293.65, y = 2.0; throne(B, x0, y, -294.4, { w: 5.8, d: 4.6, h: 1.0, p: 5, big: 1 }); hplaque(B, x0, y + 5.8, -296.4, '仁德大隆', 1.25, .28); for (const x of [3.4, 8.2, 13]) for (const s of [-1, 1]) for (const z of [-288.4, -296]) pillar(B, x0 + s * x, y, z, .36, 9.2, x < 4); lion(B, x0 + 2.95, 0, -214, 0, .74, 1, 0); lion(B, x0 - 2.95, 0, -214, 0, .74, 1, 1); }
  // 慈寧宮月臺香爐四座；慈寧門前鎏金瑞獸
  for (const s of [-1, 1]) { for (const x of [3.25, 8.8]) ding(B, -222.3 + s * x, 1.55, -188.4, .95, 0); sitter(B, 'qiling', -222.3 + s * 4.5, 0, -149, .8); }
  // 御花園：獬豸、香爐、連理柏旁石座
  for (const s of [-1, 1]) sitter(B, 'xiezhig', s * 5.2, 0, -459.6, .8); ding(B, 0, 0, -455.5, 1.25); for (const s of [-1, 1]) { ding(B, .4 + s * 5, 1.7, -477, .8, 1); GG.build.rockery(B, s * 41, -497, 2.6, 1.8, 2.4, 40 + s); GG.build.rockery(B, s * 33, -432.5, 2.2, 1.3, 1.9, 44 + s); }
  // 六宮陳設
  const six = { '永壽宮': '令儀淑德', '翊坤宮': '有容德大', '儲秀宮': '大圓寶鏡', '長春宮': '德洽六宮', '太極殿': '勤襄內政', '景仁宮': '贊德宮闈', '承乾宮': '德成柔順', '鍾粹宮': '淑慎溫和', '永和宮': '儀昭淑慎', '齋宮': '敬天', '樂壽堂': '座右圖書' }; for (const k in six) { const h = GG.named[k]; if (!h) continue; const p = six[k], D0 = h.D, base = h.y, dir = h.face === 'n' ? -1 : 1, zz = h.z - dir * (D0 / 2 - 2.3), rot = dir < 0 ? PI : 0, zb = h.z - dir * (D0 / 2 - 1.2); throne(B, h.x, base, zz, { w: 3.6, d: 2.8, h: .25, p: 3, big: .82, steps: [], rot }); at(B, h.x, base, zz, rot, 1, () => GG.plaque(B, p, 0, 2.75, -1.15, .75, .2, 1));
    for (const s of [-1, 1]) { const x = h.x + s * h.W * .33; at(B, x, base, zb, rot, 1, () => { B.box('paint', -1.2, 0, -.45, 1.2, .82, .45, C(0x4c1a12), { sky: .5 }); B.lathe('metal', -.6, .82, 0, [[.1, 0], [.2, .2], [.12, .45], [.16, .55]], 12, C(0x3a68a8)); B.lathe('metal', .6, .82, 0, [[.1, 0], [.2, .2], [.12, .45], [.16, .55]], 12, C(0xe8e4dc)); AQ(B, -.5, .5, 1.1, 2.6, -.42, uvOf('BOOKS'), W3, .6); }); GG.solidAt(x, base, zb, 1.2, .5, 1); if (h.z < -300 && Math.abs(h.x) < 160) vat(B, h.x + s * (h.W * .5 - .8), 0, h.z + dir * (D0 / 2 + 3.6), 0, .8); } }
  // 珍妃井
  at(B, 274, 0, -505.4, 0, 1, () => { B.box('marble', -1.05, 0, -1.05, 1.05, .14, 1.05, C(md)); B.lathe('marble', 0, .14, 0, [[.52, 0], [.55, .12], [.5, .46], [.24, .5], [.22, .3], [.22, 0]], 18, C(MB)); B.cyl('paint', 0, .15, .2, 0, .23, 14, C(0x0c0b0a)); GG.solid(B, -.6, -.6, .6, .6, 0, .7); });
  // 石座銅路燈：宮門兩側成對，照永壽門、仁祥門、養心門、文華殿照片
  for (const g of GG.LAMPGATES || []) for (const e of [-1, 1]) { const c = Math.cos(g.rot), q = Math.sin(g.rot), lx = e * g.a, lz = g.d; streetLamp(B, g.x + lx * c + lz * q, 0, g.z - lx * q + lz * c, g.rot); }
  for (const [x, z] of [[-61, -180], [61, -180], [179.4, 222.6], [192.2, 222.6], [-226.2, 223.8], [-213.4, 223.8]]) streetLamp(B, x, 0, z, 0);
};
/* 就近取燈 */
const LS = []; GG.setLamps = function (p) {
  const U = GG.U, n = GG.NLAMP, nt = GG.lampNight || 0; LS.length = 0; for (const l of GG.lampPos) { if (l[3] !== 2 && nt < .02) continue; const d = (l[0] - p.x) ** 2 + (l[2] - p.z) ** 2 + (l[1] - p.y) ** 2; if (d < 4900) LS.push([d, l]); } LS.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < n; i++) { const v = U.uLamp.value[i], e = LS[i]; if (e) { const l = e[1], f = 1 - GG.smooth(1600, 4900, e[0]); v.set(l[0], l[1], l[2], (l[3] === 2 ? 1.5 : nt) * f); } else v.set(0, -999, 0, 0); } U.uLampOn.value = LS.length ? 1 : 0;
};
})();
