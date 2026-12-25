/* 紫禁城 · plaque：斗匾（雲頭外框、滿漢合璧）、殿內橫匾、楹聯 */
(function () {
'use strict';
const GG = window.GG, THREE = window.THREE, C = GG.C, PI = Math.PI, F = window.GG_PLQ || { z: {}, m: {}, s: {} };

/* ---------- 字 ---------- */
const paths = new Map();
function path(s) { let p = paths.get(s); if (p) return p; p = new Path2D(); for (const c of s.split('|')) { const v = c.split(' '); let x = 0, y = 0; for (let i = 0; i < v.length; i += 2) { x += +v[i]; y += +v[i + 1]; i ? p.lineTo(x, y) : p.moveTo(x, y); } p.closePath(); } paths.set(s, p); return p; }
/* 以 (cx,cy) 為中心寫一個漢字，字身 s 像素 */
function han(x, ch, cx, cy, s) { const g = F.z[ch]; if (g) { x.save(); x.translate(cx - s / 2, cy - s / 2); x.scale(s / 500, s / 500); x.fill(path(g)); x.restore(); } else { x.font = `700 ${s * .92}px ${GG.PLAQUE_FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, cx, cy); } }
/* 滿文一詞，直書；字幹在 cx、上下以 cy 為中心，k 為每單位像素 */
function man(x, w, cx, cy, k) { x.save(); x.translate(cx, cy - w[0] * k / 2); x.scale(k, k); x.fill(path(w[1])); x.restore(); }

/* ---------- 樣式 ---------- */
const GOLD = new Set(['皇極殿', '樂壽堂', '養性殿', '頤和軒']), WOOD = new Set(['翊坤宮', '儲秀宮', '太極殿', '長春宮', '體元殿', '體和殿']);
/* 殿內橫匾：底、字、邊、襯邊 */
const HALL = { 建極綏猷: ['#d99a22', '#17120c', '#6e2a18', '#c08a30'], 允執厥中: ['#d99a22', '#17120c', '#6e2a18', '#c08a30'], 皇建有極: ['#d99a22', '#17120c', '#6e2a18', '#c08a30'], 正大光明: ['#14171e', '#e9e2d2', '#d8c9a6', '#b89a62'], 無為: ['#cfae6c', '#1b150e', '#8a6a3c', '#d9cda6'], 中正仁和: ['#cfae6c', '#1b150e', '#8a6a3c', '#d9cda6'], 仁德大隆: ['#ddcfc0', '#1b1a1c', '#a8453a', '#d8a79a'], 敬天: ['#cfae6c', '#1b150e', '#8a6a3c', '#d9cda6'] };
const LACQ = ['#1a1512', '#d9ac52', '#7a5a2a', '#3a2c1c'];
/* 內廷的匾滿漢並書；外朝民國初年已撤去滿文 */
const inner = (x, z) => z < -168 && z > -580 && Math.abs(x) < 380 || x < -150 && z < -125 && z > -580 || x > 230 && z < -125 && z > -580;

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
const relief = (x, fn, dark, col, d) => { x.fillStyle = dark; x.save(); x.translate(d, d * 1.3); fn(); x.restore(); x.fillStyle = col; fn(); };
GG.plaqueTexture = function (text, st, H) {
  const n = text.length; let c, x, w, h = H;
  if (st.k === 'd') { // 斗匾心
    w = h * st.r; c = mk(w, h); x = c.getContext('2d'); w = c.width; const g = x.createLinearGradient(0, 0, w * .3, h); g.addColorStop(0, st.wood ? '#3d5a86' : '#1f49a6'); g.addColorStop(1, st.wood ? '#2c4468' : '#163a8c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalAlpha = .06; for (let i = 0; i < 26; i++) { x.fillStyle = i & 1 ? '#fff' : '#000'; x.fillRect((i * 37 % 97) / 97 * w, 0, w * .012, h); } x.globalAlpha = 1; x.strokeStyle = '#d9a640'; x.lineWidth = h * .012; x.strokeRect(h * .010, h * .010, w - h * .02, h - h * .02);
    const row = h * .88 / n, y = i => h * .06 + row * (i + .5), col = '#f3cd76', dk = 'rgba(8,16,48,.62)', d = h * .006; let ws = null; if (st.man) { ws = [...text].map(q => F.m[F.s[q]]); if (ws.some(q => !q)) ws = null; }
    const s = Math.min(row * .92, w * (ws ? .40 : .46)); relief(x, () => { for (let i = 0; i < n; i++) han(x, text[i], ws ? w * .30 : w / 2, y(i), s); }, dk, col, d);
    if (ws) { const k = Math.min(row * .90 / Math.max(...ws.map(q => q[0])), w * .36 / 430); relief(x, () => { ws.forEach((q, i) => man(x, q, w * .675, y(i), k)); }, dk, col, d); }
  } else if (st.k === 'dh') { // 橫式斗匾心：漢字自右而左，滿文直書三行並列
    w = h * st.r; c = mk(w, h); x = c.getContext('2d'); w = c.width; const q = st.c, g = x.createLinearGradient(0, 0, w * .2, h); g.addColorStop(0, q.b[0]); g.addColorStop(1, q.b[1]); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9a640'; x.lineWidth = h * .02; x.strokeRect(h * .016, h * .016, w - h * .032, h - h * .032);
    let ws = [...text].map(z => F.m[F.s[z]]); if (ws.some(z => !z)) ws = null; const u = (w - h * .24) / (ws ? n * 1.86 : n), s = Math.min(u * .92, h * .56), dk = 'rgba(8,16,48,.6)', d = h * .010, hx = i => (ws && q.l ? w - h * .12 - u * (i + .5) : h * .12 + u * (n - 1 - i + .5));
    relief(x, () => { for (let i = 0; i < n; i++) han(x, text[i], hx(i), h * .5, s); }, dk, q.t, d); if (ws) { const v = u * .86, x0 = q.l ? h * .10 : h * .12 + u * n + v * .1, k = Math.min(h * .78 / Math.max(...ws.map(z => z[0])), v * .86 / 430); relief(x, () => { ws.forEach((z, i) => man(x, z, x0 + v * (i + .5), h * .5, k)); }, dk, q.t, d); }
  } else if (st.k === 'h') { // 橫匾
    const q = st.c, b = h * .10, r = st.r; w = h * r; c = mk(w, h); x = c.getContext('2d'); w = c.width; x.fillStyle = q[2]; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(.12, 'rgba(255,255,255,0)'); g.addColorStop(.9, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = q[3]; x.fillRect(b * .8, b * .8, w - b * 1.6, h - b * 1.6); x.fillStyle = q[0]; x.fillRect(b * 1.25, b * 1.25, w - b * 2.5, h - b * 2.5); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1.5; x.strokeRect(b * 1.25, b * 1.25, w - b * 2.5, h - b * 2.5);
    const s = Math.min(h * .60, (w - b * 3) / (n + .3)), p = (w - b * 3) / n; x.fillStyle = q[1]; for (let i = 0; i < n; i++) han(x, text[n - 1 - i], b * 1.5 + p * (i + .5), h * .53, s); if (n === 4 && !st.nz) { x.fillStyle = '#b3261c'; x.fillRect(w / 2 - h * .045, b * 1.45, h * .09, h * .09); }
  } else { // 楹聯
    const q = st.c, b = h * .012; w = h * st.r; c = mk(w, h); x = c.getContext('2d'); w = c.width; x.fillStyle = q[2]; x.fillRect(0, 0, w, h); x.fillStyle = q[3]; x.fillRect(b, b, w - 2 * b, h - 2 * b); x.fillStyle = q[0]; x.fillRect(b * 1.8, b * 1.8, w - 3.6 * b, h - 3.6 * b); const row = (h - 7 * b) / n; x.fillStyle = q[1]; for (let i = 0; i < n; i++) han(x, text[i], w / 2, 3.5 * b + row * (i + .5), Math.min(row * .86, w * .68)); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { w: c.width, h: c.height }; return t;
};

/* ---------- 斗匾外框：匾心高 1、寬 r；四板外張，上板兩翼、側板垂腳 ---------- */
function boards(r) {
  const a = r / 2, R = p => p.map(q => [-q[0], q[1]]).reverse(), T = [[a + .25, .667], [a + .19, .676], [a + .135, .694], [a + .08, .690], [a + .04, .662], [a - .02, .664], [a - .06, .690], [a - .12, .697], [a - .165, .690], [a * .42, .712], [a * .20, .730]];
  const side = [[a, -.5], [a + .155, -.635], [a + .11, -.69], [a + .075, -.76], [a + .06, -.84], [a + .065, -.93], [a + .09, -1.0], [a + .125, -1.02], [a + .16, -.99], [a + .20, -.90], [a + .235, -.75], [a + .25, -.62], [a + .235, -.52], [a + .21, -.46], [a + .235, -.40], [a + .24, -.30], [a + .225, -.22], [a + .20, -.18], [a + .222, -.12], [a + .228, 0], [a + .222, .12], [a + .20, .18], [a + .225, .22], [a + .24, .30], [a + .235, .40], [a + .215, .46], [a + .235, .50], [a + .255, .56], [a + .25, .667], [a, .5]];
  const ear = [[a + .25, .667], [a + .262, .535], [a + .33, .516], [a + .42, .527], [a + .50, .556], [a + .545, .60], [a + .53, .64], [a + .46, .662], [a + .35, .672]], B = [[a + .155, -.635], [a + .10, -.69], [a + .03, -.715], [a - .04, -.70], [a - .09, -.735], [a * .5, -.775]];
  const zs = p => (Math.abs(p[0]) - a) * .75, zt = p => (p[1] - .5) * 1.12, zb = p => (-.5 - p[1]) * .86, l = Math.hypot(1, .75), lt = Math.hypot(1, 1.12), lb = Math.hypot(1, .86);
  return { a, L: [
    { p: [[-a, .5], [a, .5]].concat(T, [[0, .734]], R(T)), z: zt, n: [0, -1.12 / lt, 1 / lt] }, { p: ear, z: zt, n: [0, -1.12 / lt, 1 / lt] }, { p: R(ear), z: zt, n: [0, -1.12 / lt, 1 / lt] },
    { p: side, z: zs, n: [-.75 / l, 0, 1 / l] }, { p: R(side), z: zs, n: [.75 / l, 0, 1 / l] }, { p: [[a, -.5], [-a, -.5]].concat(R(B), [[0, -.80]], B), z: zb, n: [0, .86 / lb, 1 / lb] }] };
}
function frameGeo(r, near) {
  const b = new GG.Builder(), K = b.bucket('paint'), { a, L } = boards(r), W = [236, 236, 236], E = [150, 150, 150], th = .042;
  for (const q of L) {
    const P = q.p, V = P.map(p => new THREE.Vector2(p[0], p[1])), f = THREE.ShapeUtils.triangulateShape(V, []), n = q.n, i0 = K.n; K.need(P.length * 2 + P.length * 4, f.length * 6 + P.length * 6);
    for (const p of P) b.vert(K, p[0], p[1], q.z(p), n[0], n[1], n[2], p[0], p[1], W, 1); for (const t of f) b.tri(K, i0 + t[0], i0 + t[1], i0 + t[2]); if (!near) continue;
    const i1 = K.n; for (const p of P) b.vert(K, p[0] - n[0] * th, p[1] - n[1] * th, q.z(p) - n[2] * th, -n[0], -n[1], -n[2], p[0], p[1], E, .8); for (const t of f) b.tri(K, i1 + t[0], i1 + t[2], i1 + t[1]);
    for (let i = 0; i < P.length; i++) { const p = P[i], u = P[(i + 1) % P.length], dx = u[0] - p[0], dy = u[1] - p[1], d = Math.hypot(dx, dy) || 1, nx = dy / d, ny = -dx / d, j = K.n, zp = q.z(p), zu = q.z(u); for (const [v, z, k] of [[p, zp, 0], [u, zu, 0], [u, zu, 1], [p, zp, 1]]) b.vert(K, v[0] - n[0] * th * k, v[1] - n[1] * th * k, z - n[2] * th * k, nx, ny, 0, 0, 0, [206, 206, 206], .9); b.tri(K, j, j + 2, j + 1); b.tri(K, j, j + 3, j + 2); }
  }
  { const j = K.n; K.need(4, 6); for (const [x, y] of [[a, -.5], [-a, -.5], [-a, .5], [a, .5]]) b.vert(K, x, y, -.02, 0, 0, -1, 0, 0, E, .6); b.tri(K, j, j + 1, j + 2); b.tri(K, j, j + 2, j + 3); }
  return b.geometry('paint');
}
/* 瀝粉貼金：沿邊金線、匾心框、卷草 */
function goldGeo(r) {
  const b = new GG.Builder(), K = b.bucket('gold'), { a, L } = boards(r), col = C(0xe0ab44);
  const rib = (P, w, z, n, closed) => { const N = P.length, s = []; for (let i = 0; i < N; i++) { const p = P[closed ? (i + N - 1) % N : Math.max(0, i - 1)], q = P[closed ? (i + 1) % N : Math.min(N - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1; s.push([-dy / d, dx / d]); } const j = K.n; K.need(N * 2, N * 6); for (let i = 0; i < N; i++) for (const k of w) { const p = [P[i][0] + s[i][0] * k, P[i][1] + s[i][1] * k]; b.vert(K, p[0] + n[0] * .006, p[1] + n[1] * .006, z(p) + n[2] * .006, n[0], n[1], n[2], 0, 0, col, 1); } for (let i = 0; i < (closed ? N : N - 1); i++) { const p = j + i * 2, q = j + (i + 1) % N * 2; b.tri(K, p, q, q + 1); b.tri(K, p, q + 1, p + 1); } };
  for (const q of L) rib(q.p, [.006, .020], q.z, q.n, true); // 逆時針輪廓，向內為正
  const curl = (cx, cy, r0, a0, dir, tail, q) => { const P = []; for (let i = 0; i <= 15; i++) { const t = i / 15, g = a0 + dir * t * PI * 2.5, k = r0 * (1 - .78 * t); P.unshift([cx + Math.cos(g) * k, cy + Math.sin(g) * k]); } for (const t of tail) P.push(t); rib(P, [-.0065, .0065], q.z, q.n, false); };
  for (const [s, k] of [[1, 3], [-1, 4]]) { const q = L[k], X = v => s * (a + v); curl(X(.115), .355, .052, s > 0 ? PI * .1 : PI * .9, -s, [[X(.185), .43], [X(.17), .50], [X(.205), .59]], q); curl(X(.115), -.355, .052, s > 0 ? -PI * .1 : PI * 1.1, s, [[X(.185), -.43], [X(.165), -.51], [X(.20), -.62], [X(.17), -.78], [X(.135), -.90]], q);
    curl(X(-.045), .592, .034, s > 0 ? PI * .4 : PI * .6, -s, [[X(.03), .628], [X(.12), .645], [X(.20), .652]], L[0]); curl(X(-.05), -.598, .036, s > 0 ? -PI * .4 : PI * 1.4, s, [[X(.02), -.635], [X(.09), -.645]], L[5]); }
  { const j = [[[-a, .5], [a, .5]], [[-a, -.5], [a, -.5]], [[-a, -.5], [-a, .5]], [[a, -.5], [a, .5]]]; for (const [p, q] of j) { const v = Math.abs(p[0] - q[0]) < .01; b.box('gold', Math.min(p[0], q[0]) - (v ? .010 : .010), Math.min(p[1], q[1]) - .010, -.004, Math.max(p[0], q[0]) + .010, Math.max(p[1], q[1]) + .010, .014, col, { f: 'nsewtb' }); } }
  return b.geometry('gold');
}
const RS = { 73: .73, 62: .62, 250: 2.5 }, tmp = new THREE.Matrix4(), RED = new THREE.Color(0x8f1f16), GLD = new THREE.Color(0xb98a34), WDC = new THREE.Color(0x7b5b40), FAD = new THREE.Color(0xa5483a), FADE = new Set(['保和殿', '中和殿', '交泰殿', '坤寧宮', '乾清宮']);

/* 橫式斗匾：框色、匾心、字色；l 為滿文在左 */
const DH = { 養性齋: { f: 0x7d4a3a, b: ['#5b6f96', '#465a82'], t: '#d8b36a' }, 位育齋: { f: 0xb98a34, b: ['#2f66b4', '#1f4d98'], t: '#ecc974' }, 吉雲樓: { f: 0xc8ab78, b: ['#5670cc', '#4258b0'], t: '#d6b56a', l: 1 } };
/* 入場：先把外框排進散布群，再逐面掛匾心；字到走近時才寫 */
GG.plaqueFrames = function (q) {
  const S = GG.SC, M = GG.M, D = q.lod; for (const k in RS) { S['pf' + k] = new GG.Scatter('pf' + k, frameGeo(RS[k], 1), frameGeo(RS[k], 0), M.paint, { dist: 34 * D, max: 165, cell: 44, colored: true, cast: true, castFar: false }); S['pg' + k] = new GG.Scatter('pg' + k, goldGeo(RS[k]), null, M.gold, { dist: 30 * D, max: 30 * D, cell: 44, cast: false }); }
  for (const p of GG.dynPlaques) { if (p.st) continue; const e = p.m.elements, n = p.text.length; if (p.horiz === 'k' || p.horiz === 'w') { p.st = { k: 'h', c: p.horiz === 'k' ? ['#17130f', '#e2b552', '#6a4420', '#3a2a1a'] : ['#d9d3c4', '#1c1a18', '#6f5a40', '#a8977a'], r: n > 3 ? 2.9 : 2.45, nz: 1 }; continue; }
    if (p.horiz === 'd') { const H = p.h * .64, q = DH[p.text] || DH.位育齋; p.st = { k: 'dh', r: RS[250], man: 1, c: q }; p.mt = tmp.clone().copy(p.m).multiply(new THREE.Matrix4().makeTranslation(0, p.h * .04, 0)).multiply(new THREE.Matrix4().makeScale(H, H, H)); S.pf250.add(p.mt, new THREE.Color(q.f), p.layer); S.pg250.add(p.mt, null, p.layer); continue; }
    if (p.horiz || n > 5) { p.st = p.horiz === 1 ? { k: 'h', c: HALL[p.text] || LACQ, r: n === 2 ? 1.75 : 2.55, nz: !HALL[p.text] } : p.horiz ? { k: 'h', c: ['#22333f', '#f0cd7c', '#8a1f16', '#d9a640'], r: (n * 1.02 + .7) / 1.75, nz: 1 } : { k: 'v', c: ['#c9a765', '#211a12', '#5a3a1c', '#d8c79a'], r: .165 }; continue; }
    const k = n > 3 ? 62 : 73, H = p.h * .64, mt = tmp.clone().copy(p.m).multiply(new THREE.Matrix4().makeTranslation(0, p.h * .04, 0)).multiply(new THREE.Matrix4().makeScale(H, H, H)); p.st = { k: 'd', r: RS[k], man: p.man === undefined ? inner(e[12], e[14]) || p.text === '太廟' : p.man, wood: WOOD.has(p.text) }; p.mt = mt; const col = GOLD.has(p.text) ? GLD : WOOD.has(p.text) ? WDC : FADE.has(p.text) ? FAD : RED; S['pf' + k].add(mt, col, p.layer); S['pg' + k].add(mt, null, p.layer); }
};
GG.hangPlaques = function (W) {
  const g = W.plq = new THREE.Group(); g.name = 'plaques'; const q = W.q, HP = q.key === 'low' ? 200 : q.key === 'mid' ? 288 : q.key === 'high' ? 400 : 512, plane = {}, cache = {}, back = GG.patch(new THREE.MeshStandardMaterial({ color: 0x6a4420, roughness: .6 }), 'nosnow', { key: 'pq' }), blank = GG.patch(new THREE.MeshStandardMaterial({ color: 0x1b439a, roughness: .55 }), 'nosnow', { key: 'pq' }); W.plaqueMats = []; W.plqs = []; W.plqE = 0;
  const board = r => { const G = new THREE.BoxGeometry(r, 1, .07), I = G.index.array, a = [], b = []; for (let i = 0; i < 36; i++) (i >= 24 && i < 30 ? b : a).push(I[i]); G.setIndex(a.concat(b)); G.clearGroups(); G.addGroup(0, a.length, 0); G.addGroup(a.length, b.length, 1); return G; };
  for (const p of GG.dynPlaques) { const st = p.st, d = st.k[0] === 'd', m = new THREE.Mesh(plane[st.k + st.r] || (plane[st.k + st.r] = d ? new THREE.PlaneGeometry(st.r, 1) : board(st.r)), d ? blank : [back, blank]); if (d) m.applyMatrix4(p.mt); else { m.applyMatrix4(p.m); m.scale.multiplyScalar(p.h); m.updateMatrix(); } m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = true; m.userData.text = p.text; (p.layer && W.layers[p.layer] || g).add(m); const e = m.matrix.elements;
    W.plqs.push({ m, d, x: e[12], z: e[14], free: m.parent === g, make: () => { const k = p.text + JSON.stringify(st); let t = cache[k]; if (!t) { const x = GG.plaqueTexture(p.text, st, st.k === 'v' ? HP * 2.4 : HP); t = cache[k] = GG.patch(new THREE.MeshStandardMaterial({ map: x, roughness: st.k === 'd' ? .5 : .6, emissive: 0xffffff, emissiveMap: x, emissiveIntensity: W.plqE }), 'nosnow', { key: 'plq' }); W.plaqueMats.push(t); } if (d) m.material = t; else m.material = [back, t]; } }); }
  W.scene.add(g);
};
GG.plaqueUpdate = function (W, p) { for (const e of W.plqs) { const dx = e.x - p.x, dz = e.z - p.z, D = dx * dx + dz * dz, v = D < 26000; if (e.free) e.m.visible = v; if (e.make && D < 9000) { e.make(); e.make = null; } } };
})();
