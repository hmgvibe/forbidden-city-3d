/* 紫禁城 · textures：全部貼圖皆以 canvas 程序繪製（琉璃瓦、和璽彩畫、菱花隔扇、金磚、雲龍石雕…） */
(function () {
'use strict';
const GG = window.GG, clamp = GG.clamp, lerp = GG.lerp, TAU = Math.PI * 2;

function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
GG.canvas = cv;
function tex(c, o) {
  o = o || {}; const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (o.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (o.rep) t.repeat.set(o.rep[0], o.rep[1]);
  t.anisotropy = o.aniso || GG.ANISO || 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  return t;
}
/* 高度場 → 緊湊法線貼圖（可平鋪）：rg 法線、b 粗糙度、a 凹處遮蔽。o.rough 可給粗糙度場，o.cav 為遮蔽強度，o.up 表示列序由下而上 */
function normalMap(H, w, h, k, o) {
  o = o || {}; const d = new Uint8Array(w * h * 4), R = o.rough, cav = o.cav === undefined ? 1.6 : o.cav, up = o.up ? 1 : 0, r = Math.max(2, Math.round(w / 170)), L1 = blurWrap(H, w, h, r);
  for (let j = 0; j < h; j++) { const ju = (j + h - 1) % h * w, jd = (j + 1) % h * w, j0 = j * w; let q = (up ? j : h - 1 - j) * w * 4; for (let i = 0; i < w; i++, q += 4) {
    const nx = (H[j0 + (i ? i - 1 : w - 1)] - H[j0 + (i + 1 < w ? i + 1 : 0)]) * k, ny = (up ? H[ju + i] - H[jd + i] : H[jd + i] - H[ju + i]) * k, L = 1 / Math.sqrt(nx * nx + ny * ny + 1);
    d[q] = (nx * L * .5 + .5) * 255; d[q + 1] = (ny * L * .5 + .5) * 255; d[q + 2] = R ? clamp(R[j0 + i], 0, 1) * 255 : 128; d[q + 3] = clamp(1 - (L1[j0 + i] - H[j0 + i]) * cav, .2, 1) * 255; } }
  return dataTex(d, w, h, Object.assign({ linear: true }, o));
}
function blurWrap(H, w, h, r) { const A = new Float32Array(w * h), B = new Float32Array(w * h), n = 1 / (2 * r + 1);
  for (let j = 0; j < h; j++) { let s = 0; const q = j * w; for (let i = -r; i <= r; i++) s += H[q + (i + w) % w]; for (let i = 0; i < w; i++) { A[q + i] = s * n; s += H[q + (i + r + 1) % w] - H[q + (i - r + w) % w]; } }
  for (let i = 0; i < w; i++) { let s = 0; for (let j = -r; j <= r; j++) s += A[(j + h) % h * w + i]; for (let j = 0; j < h; j++) { B[j * w + i] = s * n; s += A[(j + r + 1) % h * w + i] - A[(j - r + h) % h * w + i]; } } return B; }
function dataTex(d, w, h, o) { o = o || {}; const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.UnsignedByteType); t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; if (o.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = o.aniso || GG.ANISO || 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
GG.dataTex = dataTex; GG.blurWrap = blurWrap;
function canvasHeight(c) {
  const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, H = new Float32Array(w * h);
  for (let i = 0; i < H.length; i++) H[i] = d[i * 4] / 255;
  return H;
}
function pixels(w, h, fn) { // fn(i,j,out[3])
  const c = cv(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data, o = [0, 0, 0];
  for (let j = 0, q = 0; j < h; j++) for (let i = 0; i < w; i++, q += 4) { fn(i, j, o); d[q] = clamp(o[0], 0, 255); d[q + 1] = clamp(o[1], 0, 255); d[q + 2] = clamp(o[2], 0, 255); d[q + 3] = 255; }
  x.putImageData(im, 0, 0); return c;
}

/* ================= 龍 ================= */
/* pts：脊線控制點；o:{r 粗細, body, scale, belly, fin, head, eye, relief} */
GG.drawDragon = function (x, pts, o) {
  const N = o.n || 90, r0 = o.r, P = [], cr = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal');
  for (let i = 0; i <= N; i++) { const t = i / N, p = cr.getPoint(t), q = cr.getTangent(t); P.push([p.x, p.y, q.x, q.y]); }
  const w = t => r0 * (t < .12 ? .62 + t / .12 * .2 : t < .4 ? .82 + (t - .12) / .28 * .18 : Math.max(.1, 1 - Math.pow((t - .4) / .6, 1.6) * .92));
  const relief = o.relief;
  const seg = (t0, t1, fn) => { for (let i = Math.floor(t0 * N); i <= t1 * N; i++) fn(P[i], i / N, i); };
  x.save(); x.lineCap = x.lineJoin = 'round';
  const leg = (t, side, flipK) => {
    const p = P[Math.floor(t * N)], ww = w(t), nx = -p[3] * side, ny = p[2] * side, tx = p[2] * flipK, ty = p[3] * flipK;
    const a = [p[0] + nx * ww * .5, p[1] + ny * ww * .5], b = [a[0] + nx * r0 * 1.7 - tx * r0 * .9, a[1] + ny * r0 * 1.7 - ty * r0 * .9], c = [b[0] + nx * r0 * .5 + tx * r0 * 1.6, b[1] + ny * r0 * .5 + ty * r0 * 1.6];
    x.strokeStyle = o.body; x.lineWidth = r0 * .75; x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo(b[0], b[1], c[0], c[1]); x.stroke();
    if (o.edge) { x.strokeStyle = o.scale; x.lineWidth = r0 * .1; x.stroke(); }
    x.strokeStyle = o.claw || o.fin; x.lineWidth = r0 * .2; const A = Math.atan2(c[1] - b[1], c[0] - b[0]);
    for (let k = 0; k < 5; k++) { const g = A + (k - 2) * .62; x.beginPath(); x.moveTo(c[0], c[1]); x.quadraticCurveTo(c[0] + Math.cos(g) * r0 * .7, c[1] + Math.sin(g) * r0 * .7, c[0] + Math.cos(g + .35) * r0 * 1.05, c[1] + Math.sin(g + .35) * r0 * 1.05); x.stroke(); }
  };
  leg(.27, 1, 1); leg(.62, -1, 1);
  // 背鰭
  x.fillStyle = o.fin;
  seg(.05, .97, (p, t, i) => { if (i % 2) return; const ww = w(t), nx = p[3], ny = -p[2]; x.beginPath(); x.moveTo(p[0] + nx * ww * .8 - p[2] * r0 * .3, p[1] + ny * ww * .8 - p[3] * r0 * .3); x.lineTo(p[0] + nx * ww * 1.55 + p[2] * r0 * .25, p[1] + ny * ww * 1.55 + p[3] * r0 * .25); x.lineTo(p[0] + nx * ww * .8 + p[2] * r0 * .3, p[1] + ny * ww * .8 + p[3] * r0 * .3); x.fill(); });
  // 身
  seg(0, 1, (p, t) => { const ww = w(t); if (relief) { const g = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], ww); g.addColorStop(0, o.body); g.addColorStop(1, o.bodyDk); x.fillStyle = g; } else x.fillStyle = o.body; x.beginPath(); x.arc(p[0], p[1], ww, 0, TAU); x.fill(); });
  if (o.belly) seg(.03, .95, (p, t) => { const ww = w(t), nx = -p[3], ny = p[2]; x.fillStyle = o.belly; x.beginPath(); x.arc(p[0] + nx * ww * .55, p[1] + ny * ww * .55, ww * .42, 0, TAU); x.fill(); });
  // 鱗
  x.strokeStyle = o.scale; x.lineWidth = Math.max(.7, r0 * .09);
  seg(.05, .96, (p, t, i) => { const ww = w(t), a = Math.atan2(p[3], p[2]); for (let k = -1; k <= 1; k++) { const nx = -p[3] * k * ww * .52, ny = p[2] * k * ww * .52, s = (i + k) & 1; if (s) continue; x.beginPath(); x.arc(p[0] + nx, p[1] + ny, ww * .36, a - 1.2, a + 1.2); x.stroke(); } });
  leg(.33, -1, 1); leg(.7, 1, 1);
  // 尾鬃
  { const p = P[N]; x.strokeStyle = o.fin; x.lineWidth = r0 * .2; for (let k = -2; k <= 2; k++) { const a = Math.atan2(p[3], p[2]) + k * .42; x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo(p[0] + Math.cos(a) * r0 * 1.1, p[1] + Math.sin(a) * r0 * 1.1, p[0] + Math.cos(a + .4) * r0 * 1.9, p[1] + Math.sin(a + .4) * r0 * 1.9); x.stroke(); } }
  // 首
  { const p = P[0]; x.translate(p[0], p[1]); x.rotate(Math.atan2(-p[3], -p[2]) + (o.headTilt || 0)); const s = r0 * (o.headScale || 1.15); if (o.headFlip) x.scale(1, -1);
    x.strokeStyle = o.fin; x.lineWidth = s * .22; for (let k = 0; k < 7; k++) { const a = Math.PI + (k - 3) * .38; x.beginPath(); x.moveTo(-s * .2, 0); x.quadraticCurveTo(Math.cos(a) * s * 1.4, Math.sin(a) * s * 1.4, Math.cos(a + .25) * s * 2.4, Math.sin(a + .25) * s * 2.4); x.stroke(); }
    x.fillStyle = o.head || o.body; x.beginPath(); x.moveTo(-s * .9, -s * .75); x.quadraticCurveTo(s * .2, -s * 1.15, s * .8, -s * .55); x.lineTo(s * 1.75, -s * .6); x.quadraticCurveTo(s * 2.15, -s * .3, s * 1.75, -s * .05); x.lineTo(s * .75, 0); x.lineTo(s * 1.5, s * .42); x.quadraticCurveTo(s * 1.3, s * .75, s * .7, s * .6); x.quadraticCurveTo(-s * .5, s * .95, -s * .9, s * .5); x.fill();
    x.strokeStyle = o.scale; x.lineWidth = Math.max(.7, s * .1); x.stroke();
    x.strokeStyle = o.horn || o.fin; x.lineWidth = s * .24; for (const q of [-.55, -.2]) { x.beginPath(); x.moveTo(0, s * q - s * .2); x.quadraticCurveTo(-s * .9, s * q - s * 1.0, -s * 1.9, s * q - s * .75); x.stroke(); }
    x.lineWidth = s * .12; x.beginPath(); x.moveTo(s * 1.7, -s * .4); x.bezierCurveTo(s * 2.6, -s * 1.2, s * 2.2, -s * 2, s * 3, -s * 2.2); x.stroke(); x.beginPath(); x.moveTo(s * 1.6, -s * .1); x.bezierCurveTo(s * 2.5, s * .5, s * 2.2, s * 1.3, s * 3, s * 1.5); x.stroke();
    x.fillStyle = o.eye || '#fff'; x.beginPath(); x.arc(s * .35, -s * .5, s * .22, 0, TAU); x.fill(); x.fillStyle = o.pupil || '#111'; x.beginPath(); x.arc(s * .4, -s * .5, s * .1, 0, TAU); x.fill();
  }
  x.restore();
};
/* 如意雲 */
function cloud(x, cx, cy, s, fill, line, lw) {
  x.save(); x.translate(cx, cy); x.scale(s, s); x.beginPath();
  x.arc(-.55, .1, .34, Math.PI * .6, Math.PI * 1.75); x.arc(0, -.2, .42, Math.PI * 1.1, Math.PI * 1.95); x.arc(.55, .1, .34, Math.PI * 1.25, Math.PI * .4); x.quadraticCurveTo(0, .62, -.65, .42); x.closePath();
  if (fill) { x.fillStyle = fill; x.fill(); }
  if (line) { x.strokeStyle = line; x.lineWidth = lw / s; x.stroke(); x.beginPath(); x.arc(-.5, .14, .16, 0, TAU * .7); x.stroke(); x.beginPath(); x.arc(.5, .14, .16, Math.PI, Math.PI + TAU * .7); x.stroke(); }
  x.restore();
}
GG.drawCloud = cloud;
/* 御毯：雙龍戲珠、纏枝邊、海水江崖角花 */
function rug(w, h) {
  const c = GG.canvas(w, h), x = c.getContext('2d'), R = GG.rng(812), st = [[92, 34, 14], [176, 74, 34], [246, 196, 116]], bl = [[14, 40, 74], [40, 92, 138], [168, 204, 222]], b = 150;
  x.fillStyle = '#8c2416'; x.fillRect(0, 0, w, h); const n = Math.round((w - 2 * b) / 420), m = Math.round((h - 2 * b) / 420), bw = (w - 2 * b) / n, bh = (h - 2 * b) / m, S = [[120, 74, 22], [214, 158, 66], [255, 226, 150]];
  for (let i = 0; i < n; i++) for (const y of [b / 2, h - b / 2]) GG.stamp(x, 'border', b + (i + .5) * bw, y, bw, b * .62, S); for (let i = 0; i < m; i++) for (const X of [b / 2, w - b / 2]) GG.stamp(x, 'border', X, b + (i + .5) * bh, bh, b * .62, S, false, Math.PI / 2);
  for (const X of [b / 2, w - b / 2]) for (const y of [b / 2, h - b / 2]) GG.stamp(x, 'round', X, y, b * .86, b * .86, S);
  for (const [d, t, k] of [[6, 7, '#d9a94c'], [b - 16, 10, '#1f4a78'], [b - 4, 5, '#ecc871']]) { x.strokeStyle = k; x.lineWidth = t; x.strokeRect(d, d, w - 2 * d, h - 2 * d); }
  x.fillStyle = '#d6a23c'; x.fillRect(b, b, w - 2 * b, h - 2 * b); x.save(); x.beginPath(); x.rect(b, b, w - 2 * b, h - 2 * b); x.clip();
  x.strokeStyle = 'rgba(170,112,30,.5)'; x.lineWidth = 2; for (let i = -h; i < w; i += 46) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke(); }
  const P = [], D = Math.min(w, h) * .40; for (let k = 0; k < 900 && P.length < 46; k++) { const X = b + 40 + R() * (w - 2 * b - 80), Y = b + 36 + R() * (h - 2 * b - 72); if (Math.hypot(X - w / 2, Y - h / 2) < D * .60 || P.some(p => Math.hypot(p[0] - X, (p[1] - Y) * 1.5) < 118)) continue; if (Math.abs(Y - h / 2) < h * .15 && Math.abs(X - w / 2) > w * .17 && Math.abs(X - w / 2) < w * .40) continue; P.push([X, Y]); cloud(x, X, Y, 24 + R() * 12, ['#a8432a', '#2c5f86', '#e9c984', '#5d8a78'][P.length & 3], '#fbe6b4', 3); }
  GG.stamp(x, 'round', w / 2, h / 2, D, D, st); for (const f of [-1, 1]) GG.stamp(x, 'walk', w / 2 + f * w * .285, h / 2, w * .25, h * .235, bl, f > 0); x.restore();
  const g = x.getImageData(0, 0, w, h), d = g.data; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = (j * w + i) * 4, v = .90 + R() * .14 - ((i + (j >> 1)) % 3 === 0 ? .05 : 0); d[q] *= v; d[q + 1] *= v; d[q + 2] *= v; } x.putImageData(g, 0, 0); return c;
}
function flame(x, cx, cy, r, c1, c2) { x.fillStyle = c1; for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * .5; x.beginPath(); x.moveTo(cx - r * .6, cy); x.quadraticCurveTo(cx + Math.cos(a) * r * 1.4, cy + Math.sin(a) * r * 1.2, cx + Math.cos(a) * r * 2.3, cy + Math.sin(a) * r * 2.3); x.quadraticCurveTo(cx + Math.cos(a + .3) * r, cy + Math.sin(a + .3) * r, cx + r * .6, cy); x.fill(); } x.fillStyle = c2; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }

/* ================= 立面圖集 ================= */
const AT = GG.AT = {}, AW = 2048, AH = 2048;
function reg(name, x, y, w, h) { AT[name] = { x, y, w, h, uv: [(x + 1.5) / AW, 1 - (y + h - 1.5) / AH, (x + w - 1.5) / AW, 1 - (y + 1.5) / AH] }; }
reg('DOOR4', 0, 0, 640, 640); reg('WIN4', 640, 0, 640, 448); reg('TRANS', 640, 448, 640, 128); reg('SILL', 640, 576, 640, 64);
reg('GATE', 1280, 0, 384, 640); reg('WINZ', 1664, 0, 384, 384); reg('GABLE', 1664, 384, 384, 256);
reg('HEXI_A', 0, 640, 1024, 192); reg('HEXI_B', 1024, 640, 1024, 192); reg('XUAN_A', 0, 832, 1024, 128); reg('XUAN_B', 1024, 832, 1024, 128);
reg('SU_A', 0, 960, 1024, 128); reg('SU_B', 1024, 960, 1024, 128); reg('DOUGONG', 0, 1088, 1024, 128); reg('RAFTEND', 1024, 1088, 1024, 96); reg('GOLDBAND', 1024, 1184, 1024, 32);
reg('COFFER', 0, 1216, 256, 256); reg('SW_B', 256, 1216, 64, 64); reg('SW_G', 320, 1216, 64, 64); reg('SW_R', 256, 1280, 64, 64); reg('SW_Y', 320, 1280, 64, 64); reg('SW_B2', 384, 1216, 128, 64); reg('SW_G2', 384, 1280, 128, 64);
reg('COLHEAD', 512, 1216, 256, 256); reg('QUETI', 768, 1216, 256, 128); reg('GLAZE', 1024, 1216, 512, 512); reg('GRID', 1536, 1216, 256, 256); reg('LANTERN', 1792, 1216, 128, 256); reg('BOARD', 1920, 1216, 128, 256);
reg('TILEEND', 0, 1728, 1024, 64); reg('SCREEN', 256, 1344, 256, 384); reg('RAIL', 768, 1344, 256, 128); reg('BRICKW', 0, 1472, 256, 256); reg('BUNKER', 512, 1472, 512, 256); reg('ZHI', 1536, 1472, 512, 256);
reg('BOOKS', 0, 1792, 512, 256); reg('DRAGONGOLD', 512, 1792, 512, 256); reg('BANNER', 1024, 1728, 256, 320); reg('CARPET', 1280, 1728, 768, 320);

GG.buildAtlas = function (S) {
  const c = cv(AW * S, AH * S), x = c.getContext('2d'); x.scale(S, S);
  const e = cv(AW / 2, AH / 2), E = e.getContext('2d'); E.scale(.5, .5); E.fillStyle = '#000'; E.fillRect(0, 0, AW, AH);
  const R = GG.rng(42);
  const at = (n, fn, g) => { const r = AT[n], G = g || x; G.save(); G.beginPath(); G.rect(r.x, r.y, r.w, r.h); G.clip(); G.translate(r.x, r.y); fn(r.w, r.h, G); G.restore(); };
  const red = '#8c241a', redD = '#5d1510', redL = '#a8352a', gold = '#e2b04a', goldD = '#a87a28', goldL = '#f7dc93';
  const paper = '#6d6352';
  // --- 三交六椀菱花格心 ---
  const lattice = (G, X, Y, W, H, s, col, lw, back) => {
    if (back) { G.fillStyle = back; G.fillRect(X, Y, W, H); }
    G.save(); G.beginPath(); G.rect(X, Y, W, H); G.clip(); G.strokeStyle = col; G.lineWidth = lw; const h = s * Math.sqrt(3) / 2;
    G.beginPath();
    for (let k = -Math.ceil(H / s) - 4; k < W / s * 1.2 + Math.ceil(H / s); k++) { const X0 = X + k * s; G.moveTo(X0, Y); G.lineTo(X0 + H / Math.sqrt(3), Y + H); G.moveTo(X0 + s * .5 * 0, Y + H); G.lineTo(X0 + H / Math.sqrt(3), Y); }
    for (let j = 0; j <= H / h + 1; j++) { G.moveTo(X, Y + j * h); G.lineTo(X + W, Y + j * h); }
    G.stroke();
    G.fillStyle = col; for (let j = 0; j <= H / h + 1; j++) for (let i = -1; i <= W / s + 1; i++) { const px = X + (i + (j & 1) * .5) * s, py = Y + j * h; G.beginPath(); G.arc(px, py, lw * 1.35, 0, TAU); G.fill(); }
    G.restore();
  };
  const leaf = (X, W, H, skirt) => { // 一扇隔扇
    x.fillStyle = red; x.fillRect(X, 0, W, H); x.fillStyle = redD; x.fillRect(X, 0, 2, H); x.fillRect(X + W - 2, 0, 2, H);
    const m = 12, top = 30, lat = skirt ? H * .56 : H * .8;
    // 絛環板 + 格心 + 絛環板 + 裙板
    lattice(x, X + m, top, W - 2 * m, lat - top, 21, '#8a2418', 4.2, paper); lattice(x, X + m, top, W - 2 * m, lat - top, 21, '#d3a040', 1.2);
    x.strokeStyle = gold; x.lineWidth = 2.6; x.strokeRect(X + m - 1, top - 1, W - 2 * m + 2, lat - top + 2);
    const pan = (y, h, big) => { x.fillStyle = '#7a1d15'; x.fillRect(X + m, y, W - 2 * m, h); x.strokeStyle = gold; x.lineWidth = 2.4; x.strokeRect(X + m, y, W - 2 * m, h); x.strokeStyle = goldL; x.lineWidth = 1.6; const cx = X + W / 2, cy = y + h / 2;
      if (big && GG.hasOrn()) { const d = Math.min(W - 2 * m, h) * .98; GG.stamp(x, 'round', cx, cy, d, d); if (h > d * 1.25) for (const e of [-1, 1]) for (const f of [-1, 1]) cloud(x, cx + f * W * .24, cy + e * (h + d) * .25, 9, goldD, goldL, 1.2); for (const e of [-1, 1]) for (const f of [-1, 1]) { x.beginPath(); x.moveTo(cx + f * (W / 2 - m - 3), cy + e * (h / 2 - 20)); x.quadraticCurveTo(cx + f * (W / 2 - m - 5), cy + e * (h / 2 - 5), cx + f * (W / 2 - m - 22), cy + e * (h / 2 - 3)); x.stroke(); } } else if (big) { GG.drawDragon(x, [[cx - W * .1, y + h * .24], [cx + W * .16, y + h * .3], [cx + W * .12, y + h * .52], [cx - W * .16, y + h * .56], [cx - W * .08, y + h * .8], [cx + W * .18, y + h * .84]], { r: W * .045, body: gold, scale: goldD, fin: goldL, eye: '#7a1d15', n: 40 }); for (let k = 0; k < 4; k++) cloud(x, X + m + 14 + (k & 1) * (W - 2 * m - 28), y + 14 + (k >> 1) * (h - 28), 11, goldD); }
      else { cloud(x, cx - W * .18, cy, h * .42, goldD, goldL, 1.2); cloud(x, cx + W * .18, cy, h * .42, goldD, goldL, 1.2); } };
    if (skirt) { pan(lat + 10, 26, false); pan(lat + 46, H - lat - 46 - 42, true); pan(H - 32, 22, false); } else pan(lat + 10, H - lat - 24, false);
    x.fillStyle = goldL; for (const y of [4, H - 10]) { x.fillRect(X + 3, y, 14, 5); x.fillRect(X + W - 17, y, 14, 5); }
    x.fillStyle = gold; x.fillRect(X + 2, lat - 2, 8, 44); x.fillRect(X + W - 10, lat - 2, 8, 44);
  };
  at('DOOR4', (w, h) => { for (let i = 0; i < 4; i++) leaf(i * w / 4, w / 4, h, true); });
  at('WIN4', (w, h) => { for (let i = 0; i < 4; i++) leaf(i * w / 4, w / 4, h, false); });
  at('TRANS', (w, h) => { x.fillStyle = red; x.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) { const X = i * w / 3 + 10, W = w / 3 - 20; lattice(x, X, 14, W, h - 28, 21, '#8a2418', 4, paper); lattice(x, X, 14, W, h - 28, 21, '#d3a040', 1.1); x.strokeStyle = gold; x.lineWidth = 2.6; x.strokeRect(X, 14, W, h - 28); } });
  const glow = (g, X, Y, W, H) => { const G = g.createLinearGradient(0, Y, 0, Y + H); G.addColorStop(0, '#c9782c'); G.addColorStop(.5, '#ffb45a'); G.addColorStop(1, '#ffc878'); g.fillStyle = G; g.fillRect(X, Y, W, H); };
  at('DOOR4', (w, h, G) => { for (let i = 0; i < 4; i++) { glow(G, i * w / 4 + 12, 30, w / 4 - 24, h * .56 - 30); lattice(G, i * w / 4 + 12, 30, w / 4 - 24, h * .56 - 30, 21, '#1a0502', 5); } }, E);
  at('WIN4', (w, h, G) => { for (let i = 0; i < 4; i++) { glow(G, i * w / 4 + 12, 30, w / 4 - 24, h * .8 - 30); lattice(G, i * w / 4 + 12, 30, w / 4 - 24, h * .8 - 30, 21, '#1a0502', 5); } }, E);
  at('TRANS', (w, h, G) => { for (let i = 0; i < 3; i++) { glow(G, i * w / 3 + 10, 14, w / 3 - 20, h - 28); lattice(G, i * w / 3 + 10, 14, w / 3 - 20, h - 28, 21, '#1a0502', 5); } }, E);
  // --- 支摘窗（步步錦） ---
  const bubu = (G, X, Y, W, H, col, lw) => { G.strokeStyle = col; G.lineWidth = lw; G.strokeRect(X, Y, W, H); for (let k = 1; k < 4; k++) { const d = k * Math.min(W, H) * .11; G.strokeRect(X + d, Y + d, W - 2 * d, H - 2 * d); const n = 5 - k; for (let i = 1; i < n; i++) { const px = X + d + (W - 2 * d) * i / n; G.beginPath(); G.moveTo(px, Y + d); G.lineTo(px, Y + d - Math.min(W, H) * .11); G.moveTo(px, Y + H - d); G.lineTo(px, Y + H - d + Math.min(W, H) * .11); G.stroke(); const py = Y + d + (H - 2 * d) * i / n; G.beginPath(); G.moveTo(X + d, py); G.lineTo(X + d - Math.min(W, H) * .11, py); G.moveTo(X + W - d, py); G.lineTo(X + W - d + Math.min(W, H) * .11, py); G.stroke(); } } };
  at('WINZ', (w, h) => { x.fillStyle = '#7d2219'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) { const X = i * w / 2 + 14, W = w / 2 - 28; x.fillStyle = '#a79c86'; x.fillRect(X, 16, W, h * .52); bubu(x, X + 5, 21, W - 10, h * .52 - 10, '#245c43', 5); x.fillStyle = '#26343c'; x.fillRect(X, h * .6, W, h * .34); const g = x.createLinearGradient(X, h * .6, X + W, h); g.addColorStop(0, 'rgba(190,215,230,.55)'); g.addColorStop(.6, 'rgba(120,140,150,.12)'); x.fillStyle = g; x.fillRect(X, h * .6, W, h * .34); x.strokeStyle = '#245c43'; x.lineWidth = 8; x.strokeRect(X + 2, h * .6 + 2, W - 4, h * .34 - 4); x.strokeRect(X + 2, 18, W - 4, h * .52 - 4); } });
  at('WINZ', (w, h, G) => { for (let i = 0; i < 2; i++) { const X = i * w / 2 + 14, W = w / 2 - 28; glow(G, X, 16, W, h * .52); bubu(G, X + 5, 21, W - 10, h * .52 - 10, '#140603', 6); glow(G, X + 8, h * .6 + 8, W - 16, h * .34 - 16); } }, E);
  // --- 檻牆：綠琉璃龜背錦 ---
  at('SILL', (w, h) => { x.fillStyle = '#3a6b52'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d29a34'; x.lineWidth = 2; const s = 16; for (let j = 0; j < 4; j++) for (let i = 0; i < w / (s * 1.5) + 1; i++) { const cx = i * s * 1.5, cy = j * s * 1.73 + (i & 1) * s * .86; x.beginPath(); for (let k = 0; k < 6; k++) x[k ? 'lineTo' : 'moveTo'](cx + s * Math.cos(k * TAU / 6), cy + s * Math.sin(k * TAU / 6)); x.closePath(); x.stroke(); } x.fillStyle = '#c08a2c'; x.fillRect(0, 0, w, 6); x.fillRect(0, h - 6, w, 6); });
  // --- 實榻大門（九九門釘） ---
  at('GATE', (w, h) => { x.fillStyle = '#8f1f18'; x.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(30,0,0,.25)'; x.fillRect(i * w / 6, 0, 2, h); } const g0 = (cx, cy, r) => { x.fillStyle = 'rgba(30,0,0,.45)'; x.beginPath(); x.arc(cx + r * .3, cy + r * .4, r * 1.08, 0, TAU); x.fill(); const g = x.createRadialGradient(cx - r * .35, cy - r * .4, r * .1, cx, cy, r); g.addColorStop(0, '#fff0b8'); g.addColorStop(.35, '#e8b84c'); g.addColorStop(1, '#8a5c18'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
    /* 遠景用；行列與包葉跟 gates.js 的實體門扇一致 */
    const L = GG.GATE; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) g0(w * (L.x0 + (L.x1 - L.x0) * i / 8), h * (1 - L.y0 - (L.y1 - L.y0) * j / 8), w * L.r);
    for (const [a, b] of [[0, h * L.hi], [h * (1 - L.lo), h * L.lo]]) { x.fillStyle = '#b07f2c'; x.fillRect(0, a, w, b); x.fillStyle = '#dcab48'; x.fillRect(0, a, w, 4); x.fillRect(0, a + b - 4, w, 4); } });
  // --- 支摘窗（清代改裝）：上段步步錦支窗，下段玻璃摘窗；承乾宮為大方格玻璃窗 ---
  const pane = (X, Y, W, H, a, b) => { const g = x.createLinearGradient(X, Y, X + W * .4, Y + H); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(X, Y, W, H); x.fillStyle = 'rgba(235,245,248,.16)'; x.beginPath(); x.moveTo(X + W * .1, Y); x.lineTo(X + W * .42, Y); x.lineTo(X + W * .12, Y + H); x.lineTo(X, Y + H); x.lineTo(X, Y + H * .35); x.fill(); };
  at('ZHI', (w, h) => { x.fillStyle = '#8a2519'; x.fillRect(0, 0, w, h); const u = w / 3; for (let i = 0; i < 3; i++) { const X = i * u + 13, W = u - 26, y1 = 14, h1 = h * .44, y2 = h * .55, h2 = h * .41;
      x.fillStyle = '#3b2a22'; x.fillRect(X, y1, W, h1); x.fillStyle = 'rgba(214,196,160,.34)'; x.fillRect(X, y1, W, h1); x.strokeStyle = '#7c2317'; x.lineWidth = 4; const q = [0, .13, .26, .74, .87, 1]; for (const t of q.slice(1, -1)) { x.beginPath(); x.moveTo(X + W * t, y1); x.lineTo(X + W * t, y1 + h1); x.stroke(); } for (let k = 1; k < 9; k++) { const y = y1 + h1 * k / 9; x.beginPath(); if (k % 3 === 0) { x.moveTo(X, y); x.lineTo(X + W, y); } else { x.moveTo(X, y); x.lineTo(X + W * .26, y); x.moveTo(X + W * .74, y); x.lineTo(X + W, y); } x.stroke(); } x.beginPath(); x.moveTo(X + W * .5, y1); x.lineTo(X + W * .5, y1 + h1 / 3); x.moveTo(X + W * .5, y1 + h1 * 2 / 3); x.lineTo(X + W * .5, y1 + h1); x.stroke(); x.lineWidth = 5; x.strokeRect(X + W * .36, y1 + h1 * .40, W * .28, h1 * .20);
      pane(X, y2, W, h2, '#a9b9bd', '#6f8389'); x.strokeStyle = '#c08f35'; x.lineWidth = 2; x.strokeRect(X - 3, y1 - 3, W + 6, h1 + 6); x.strokeRect(X - 3, y2 - 3, W + 6, h2 + 6); } });
  at('ZHI', (w, h, G) => { const u = w / 3; for (let i = 0; i < 3; i++) { const X = i * u + 13, W = u - 26; glow(G, X, 14, W, h * .44); bubu(G, X + 3, 17, W - 6, h * .44 - 6, '#140603', 5); glow(G, X, h * .55, W, h * .41); } }, E);
  at('GRID', (w, h) => { x.fillStyle = '#7e2217'; x.fillRect(0, 0, w, h); const u = w / 3; for (let i = 0; i < 3; i++) for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) { const X = i * u + 10, W = (u - 20) / 3, H = (h - 18) / 4; pane(X + a * W + 2, 9 + b * H + 2, W - 4, H - 4, '#d3d6cf', '#a8b2b0'); } });
  at('GRID', (w, h, G) => { const u = w / 3; for (let i = 0; i < 3; i++) for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) { const X = i * u + 10, W = (u - 20) / 3, H = (h - 18) / 4; glow(G, X + a * W + 2, 9 + b * H + 2, W - 4, H - 4); } }, E);
  // --- 山花（綬帶） ---
  at('GABLE', (w, h) => { x.fillStyle = '#7d2217'; x.fillRect(0, 0, w, h); x.lineCap = x.lineJoin = 'round'; const cx = w / 2, W = w / 384, TR = (f, lw) => { for (const [c, k, d] of [['#3a0d08', 1.75, 2.2], [goldD, 1.25, 0], [gold, .92, 0], [goldL, .34, -.9]]) { x.strokeStyle = c; x.lineWidth = lw * k * W; x.beginPath(); f(d * W); x.stroke(); } };
    for (let j = 0; j < 9; j++) for (let i = 0; i < 14; i++) { x.strokeStyle = 'rgba(190,120,50,.20)'; x.lineWidth = 1.4 * W; x.beginPath(); x.arc((i + (j & 1) * .5) * w / 13, j * h / 8, w / 34, 0, TAU); x.stroke(); } // 底紋
    /* 兩側綬帶：起伏的帶子由中央錢結垂向兩角 */
    for (const m of [-1, 1]) for (let k = 0; k < 4; k++) TR(d => { for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * (8.4 + k * .8) + k * 1.9, X = cx + m * (12 * W + t * w * (.47 - k * .035)), y = h * (.40 + k * .085 + .50 * Math.pow(t, .9) * (1 - k * .10)) + Math.sin(a) * h * (.050 + .02 * t); x[i ? 'lineTo' : 'moveTo'](X, y + d); } }, 6.2 - k * .5);
    for (const m of [-1, 1]) for (const [X, y, r, a] of [[64, .60, 11, .5], [108, .735, 12, 2.2], [146, .855, 11, 4], [40, .80, 12, 1.2], [84, .915, 11, 3], [128, .955, 9, .3], [26, .30, 9, 2.6]]) TR(d => { for (let i = 0; i <= 26; i++) { const t = i / 26, g = a + t * TAU * 1.35, q = r * W * (1 - t * .72); x[i ? 'lineTo' : 'moveTo'](cx + m * X * W + Math.cos(g) * q * m, h * y + Math.sin(g) * q + d); } }, 4.2); // 帶頭渦卷
    for (const [X, l] of [[0, .40], [-15, .32], [15, .32]]) { TR(d => { x.moveTo(cx + X * W, h * .54 + d); x.bezierCurveTo(cx + X * 1.8 * W, h * (.54 + l * .4), cx + X * .6 * W, h * (.54 + l * .7), cx + X * 1.5 * W, h * (.54 + l) + d); }, 5.2); for (let i = -2; i <= 2; i++) TR(d => { x.moveTo(cx + X * 1.5 * W, h * (.54 + l)); x.lineTo(cx + (X * 1.5 + i * 3.4) * W, h * (.54 + l) + 17 * W + d); }, 2); } // 流蘇
    for (const [y, r] of [[.43, 23], [.22, 14]]) { TR(d => x.arc(cx, h * y + d, r * W, 0, TAU), 6); TR(d => { const q = r * .42 * W; x.moveTo(cx - q, h * y - q + d); x.lineTo(cx + q, h * y - q + d); x.lineTo(cx + q, h * y + q + d); x.lineTo(cx - q, h * y + q + d); x.closePath(); }, 3); } });
  // --- 彩畫 ---
  const B1 = '#21498a', B2 = '#4a83b8', B3 = '#12305e', G1 = '#22705a', G2 = '#58a68a', G3 = '#0d4433', R1 = '#a83a2c', W1 = '#f1ead2';
  const goldDragon = (cx, cy, W, H, dir) => { if (GG.stamp(x, 'walk', cx, cy, Math.min(W * 1.12, H * 2.3), H * 1.08, 'gold', dir < 0)) return; const s = dir; GG.drawDragon(x, [[cx + s * W * .34, cy - H * .16], [cx + s * W * .2, cy + H * .2], [cx, cy - H * .2], [cx - s * W * .2, cy + H * .18], [cx - s * W * .36, cy - H * .12], [cx - s * W * .46, cy + H * .1]], { r: H * .115, body: gold, scale: '#8f6520', fin: goldL, claw: goldL, eye: '#fff', n: 46, headFlip: s < 0 }); };
  const roundDragon = (cx, cy, r) => { x.strokeStyle = gold; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); if (GG.stamp(x, 'round', cx, cy, r * 2.02, r * 2.02)) return; GG.drawDragon(x, [[cx + r * .1, cy - r * .5], [cx + r * .6, cy - r * .1], [cx + r * .2, cy + r * .55], [cx - r * .5, cy + r * .35], [cx - r * .45, cy - r * .35], [cx - r * .1, cy - r * .1]], { r: r * .17, body: gold, scale: '#8f6520', fin: goldL, eye: '#fff', n: 34 }); };
  const hexiBeam = (y, H, w, a, b, n) => { // 大額枋：箍頭｜盒子｜圭線找頭｜枋心
    const aL = a === B1 ? B2 : G2, bL = b === B1 ? B2 : G2; x.fillStyle = a; x.fillRect(0, y, w, H);
    const cx = w / 2, bar = (X, W, col, lt) => { x.fillStyle = col; x.fillRect(X, y, W, H); x.fillStyle = lt; x.fillRect(X + 3, y, 3, H); x.fillStyle = W1; x.fillRect(X, y, 2, H); x.fillStyle = gold; x.fillRect(X + W - 2, y, 2, H); };
    for (const m of [0, 1]) { x.save(); if (m) { x.translate(w, 0); x.scale(-1, 1); }
      bar(0, 26, b, bL); bar(26, 12, a, aL); // 箍頭
      x.fillStyle = a === B1 ? G1 : B1; x.fillRect(38, y, 84, H); roundDragon(80, y + H / 2, H * .4); bar(122, 14, b, bL); bar(136, 12, a, aL);
      // 圭線光子
      const z = 148, zw = 150; x.fillStyle = R1; x.fillRect(z, y, zw, H); const G = x.createLinearGradient(0, y, 0, y + H); x.fillStyle = b; x.beginPath(); x.moveTo(z, y); x.lineTo(z + zw * .62, y); x.lineTo(z + zw * .86, y + H / 2); x.lineTo(z + zw * .62, y + H); x.lineTo(z, y + H); x.fill(); x.strokeStyle = gold; x.lineWidth = 3; x.stroke(); x.strokeStyle = bL; x.lineWidth = 3; x.beginPath(); x.moveTo(z + 5, y + 6); x.lineTo(z + zw * .6, y + 6); x.lineTo(z + zw * .8, y + H / 2); x.lineTo(z + zw * .6, y + H - 6); x.lineTo(z + 5, y + H - 6); x.stroke();
      goldDragon(z + zw * .36, y + H / 2, zw * .66, H * .9, 1); x.restore(); }
    // 枋心
    const fx = 148 + 118, fw = w - 2 * fx; x.beginPath(); x.moveTo(fx + 34, y + 3); x.lineTo(fx + fw - 34, y + 3); x.lineTo(fx + fw, y + H / 2); x.lineTo(fx + fw - 34, y + H - 3); x.lineTo(fx + 34, y + H - 3); x.lineTo(fx, y + H / 2); x.closePath(); x.fillStyle = a; x.fill(); x.strokeStyle = goldL; x.lineWidth = 3.4; x.stroke(); x.strokeStyle = aL; x.lineWidth = 3;
    x.beginPath(); x.moveTo(fx + 38, y + 8); x.lineTo(fx + fw - 38, y + 8); x.lineTo(fx + fw - 10, y + H / 2); x.lineTo(fx + fw - 38, y + H - 8); x.lineTo(fx + 38, y + H - 8); x.lineTo(fx + 10, y + H / 2); x.closePath(); x.stroke();
    goldDragon(cx - fw * .22, y + H / 2, fw * .36, H * .95, 1); goldDragon(cx + fw * .22, y + H / 2, fw * .36, H * .95, -1); flame(x, cx, y + H / 2 + 2, H * .09, '#e8663a', '#fff3c4'); for (const k of [-1, 1]) cloud(x, cx + k * fw * .43, y + H * .5, H * .16, a === B1 ? G2 : B2, goldL, 1.3);
  };
  const hexi = (n, flip) => at(n, (w, h) => { const a = flip ? G1 : B1, b = flip ? B1 : G1; // 平板枋
    x.fillStyle = B3; x.fillRect(0, 0, w, 20); for (let i = 0; i < 24; i++) cloud(x, (i + .5) * w / 24, 10, 8, gold); x.fillStyle = gold; x.fillRect(0, 19, w, 2);
    hexiBeam(22, 88, w, a, b); x.fillStyle = '#8e2a26'; x.fillRect(0, 111, w, 22); for (let i = 0; i < 18; i++) { x.fillStyle = i & 1 ? '#4aa884' : '#3f7fc4'; cloud(x, (i + .5) * w / 18, 122, 10, x.fillStyle, gold, 1.2); } x.fillStyle = gold; x.fillRect(0, 110, w, 1.5); x.fillRect(0, 132, w, 1.5); hexiBeam(134, 56, w, b, a); x.fillStyle = gold; x.fillRect(0, h - 2, w, 2); });
  hexi('HEXI_A', false); hexi('HEXI_B', true);
  const flower = (cx, cy, r, c1, c2) => { for (let k = 0; k < 8; k++) { const a = k * TAU / 8; x.fillStyle = k & 1 ? c1 : c2; x.beginPath(); x.arc(cx + Math.cos(a) * r * .62, cy + Math.sin(a) * r * .62, r * .34, 0, TAU); x.fill(); x.strokeStyle = W1; x.lineWidth = 1.2; x.stroke(); } x.fillStyle = gold; x.beginPath(); x.arc(cx, cy, r * .3, 0, TAU); x.fill(); };
  const xuan = (n, flip) => at(n, (w, h) => { const band = (y, H, a, b) => { x.fillStyle = a; x.fillRect(0, y, w, H); const aL = a === B1 ? B2 : G2, bL = b === B1 ? B2 : G2;
      for (const m of [0, 1]) { x.save(); if (m) { x.translate(w, 0); x.scale(-1, 1); } x.fillStyle = b; x.fillRect(0, y, 24, H); x.fillStyle = bL; x.fillRect(5, y, 4, H); x.fillStyle = a; x.fillRect(26, y, 70, H); x.strokeStyle = W1; x.lineWidth = 2; for (const q of [25, 97, 120]) { x.beginPath(); x.moveTo(q, y); x.lineTo(q, y + H); x.stroke(); } flower(61, y + H / 2, H * .44, b, bL); x.fillStyle = b; x.fillRect(98, y, 21, H);
        x.fillStyle = b; x.fillRect(121, y, 150, H); for (const q of [165, 225]) flower(q, y + H / 2, H * .5, a, aL); x.beginPath(); x.moveTo(262, y); x.lineTo(300, y + H / 2); x.lineTo(262, y + H); x.lineTo(282, y + H); x.lineTo(322, y + H / 2); x.lineTo(282, y); x.fillStyle = aL; x.fill(); x.strokeStyle = '#111b2a'; x.lineWidth = 2.4; x.stroke(); x.restore(); }
      x.beginPath(); x.moveTo(330, y + 4); x.lineTo(w - 330, y + 4); x.lineTo(w - 306, y + H / 2); x.lineTo(w - 330, y + H - 4); x.lineTo(330, y + H - 4); x.lineTo(306, y + H / 2); x.closePath(); x.fillStyle = a; x.fill(); x.strokeStyle = gold; x.lineWidth = 2.6; x.stroke(); x.strokeStyle = aL; x.lineWidth = 3; x.strokeRect(334, y + 9, w - 668, H - 18); if (H > 40) { goldDragon(w * .4, y + H / 2, w * .13, H * .85, 1); goldDragon(w * .6, y + H / 2, w * .13, H * .85, -1); } else { x.fillStyle = gold; for (let i = 0; i < 7; i++) cloud(x, w * .36 + i * w * .046, y + H / 2, H * .22, aL); } };
    band(0, 70, flip ? G1 : B1, flip ? B1 : G1); x.fillStyle = '#8e2a26'; x.fillRect(0, 70, w, 16); x.fillStyle = gold; x.fillRect(0, 70, w, 1.5); x.fillRect(0, 85, w, 1.5); band(87, 41, flip ? B1 : G1, flip ? G1 : B1); });
  xuan('XUAN_A', false); xuan('XUAN_B', true);
  // 蘇式彩畫：箍頭回紋、連珠帶、卡子、找頭花卉，正中煙雲包袱內繪山水樓閣
  const PI = Math.PI, lerpI = (a, b, t) => Math.round(a + (b - a) * t);
  const landscape = (w, h, seed) => { const R = GG.rng(seed), g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9dcc6'); g.addColorStop(.55, '#ece2c4'); g.addColorStop(1, '#c9d0bd'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const ridge = (base, amp, c, a, n) => { const P = []; let y = 0; const s1 = R() * 9, s2 = R() * 9; for (let i = 0; i <= n; i++) { const t = i / n; y = Math.abs(Math.sin(t * 5.3 + s1)) * .62 + Math.abs(Math.sin(t * 11.7 + s2)) * .30 + R() * .10; P.push([t * w, base - y * amp]); } const q = x.createLinearGradient(0, base - amp, 0, base + 6); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},.04)`); x.fillStyle = q; x.beginPath(); x.moveTo(0, base + 8); for (const v of P) x.lineTo(v[0], v[1]); x.lineTo(w, base + 8); x.fill(); x.strokeStyle = `rgba(${c},${Math.min(1, a + .15)})`; x.lineWidth = .9; x.beginPath(); P.forEach((v, i) => i ? x.lineTo(v[0], v[1]) : x.moveTo(v[0], v[1])); x.stroke(); for (let i = 2; i < n - 1; i += 2) { x.lineWidth = .6; x.beginPath(); x.moveTo(P[i][0], P[i][1]); x.quadraticCurveTo(P[i][0] + 5 - R() * 10, P[i][1] + amp * .2, P[i][0] + 9 - R() * 18, P[i][1] + amp * .45); x.stroke(); } };
    ridge(h * .60, h * .46, '96,128,146', .50, 40); ridge(h * .68, h * .40, '62,104,112', .66, 34); ridge(h * .78, h * .26, '58,100,72', .78, 30);
    x.fillStyle = 'rgba(150,182,186,.75)'; x.fillRect(0, h * .76, w, h * .3); x.strokeStyle = 'rgba(70,110,120,.55)'; x.lineWidth = .7; for (let i = 0; i < 34; i++) { const a = R() * w, b = h * (.79 + R() * .2), l = 8 + R() * 22; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + l / 2, b - 1.4, a + l, b); x.stroke(); }
    const tree = (X, Y, s) => { x.strokeStyle = '#4a3324'; x.lineWidth = 1.7 * s; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + 3 * s, Y - 10 * s, X - 1 * s, Y - 19 * s); x.stroke(); for (let i = 0; i < 6; i++) { const a = X + (R() - .5) * 20 * s, b = Y - (12 + R() * 13) * s; x.fillStyle = i & 1 ? '#2c5a3e' : '#3f7a4c'; x.beginPath(); x.ellipse(a, b, 6.5 * s, 2.5 * s, 0, 0, 7); x.fill(); } };
    const house = (X, Y, s, two) => { const bx = (a, b, c, d, f) => { x.fillStyle = f; x.fillRect(X + a * s, Y - b * s, c * s, d * s); }, rf = (y, r, H) => { x.fillStyle = '#5b6d72'; x.beginPath(); x.moveTo(X - r * s, Y - y * s); x.quadraticCurveTo(X - r * .5 * s, Y - (y + H * .3) * s, X, Y - (y + H) * s); x.quadraticCurveTo(X + r * .5 * s, Y - (y + H * .3) * s, X + r * s, Y - y * s); x.fill(); x.strokeStyle = '#d8b25a'; x.lineWidth = .7; x.stroke(); }; bx(-9, 1, 18, 2, '#cfc7b4'); bx(-7, 11, 14, 10, '#e8dcc2'); for (const a of [-7, -2.5, 1.5, 6]) bx(a, 11, 1.4, 10, '#a8372a'); rf(11, 12, 6); if (two) { bx(-4.5, 21, 9, 5, '#a8372a'); rf(21, 8.5, 6); } };
    for (const [X, s] of [[w * (.16 + R() * .06), 1.1], [w * (.80 + R() * .06), 1.25]]) { x.fillStyle = '#6d7a55'; x.beginPath(); x.ellipse(X, h * .93, w * .13, h * .13, 0, 0, 7); x.fill(); x.fillStyle = '#7d8a86'; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(X + (R() - .5) * w * .2, h * .88 + R() * 5, 4 + R() * 5, 3 + R() * 3, 0, 0, 7); x.fill(); } tree(X - 16 * s, h * .87, s); tree(X + 19 * s, h * .88, s * .85); house(X, h * .86, s, X > w / 2); }
    x.fillStyle = '#5a4030'; x.beginPath(); x.moveTo(w * .46, h * .85); x.quadraticCurveTo(w * .49, h * .91, w * .53, h * .85); x.fill(); x.fillStyle = '#f2ead4'; x.fillRect(w * .487, h * .70, 8, h * .13); x.strokeStyle = '#3c4a50'; x.lineWidth = .9; for (let i = 0; i < 5; i++) { const a = w * .4 + i * 11, b = h * .16 + (i % 3) * 5; x.beginPath(); x.moveTo(a - 4, b - 2); x.quadraticCurveTo(a - 1, b - 2, a, b); x.quadraticCurveTo(a + 1, b - 2, a + 4, b - 2); x.stroke(); } };
  const su = (n, flip) => at(n, (w, h) => { const a = flip ? G1 : B1, b = flip ? B1 : G1; x.fillStyle = a; x.fillRect(0, 0, w, h);
    for (const m of [0, 1]) { x.save(); if (m) { x.translate(w, 0); x.scale(-1, 1); }
      x.fillStyle = '#1b1714'; x.fillRect(0, 0, 12, h); for (let i = 0; i < 11; i++) { x.fillStyle = '#f2ead6'; x.beginPath(); x.arc(6, 6 + i * 11.7, 3.6, 0, 7); x.fill(); x.fillStyle = b; x.beginPath(); x.arc(6, 6 + i * 11.7, 2, 0, 7); x.fill(); }
      x.fillStyle = b; x.fillRect(12, 0, 40, h); x.strokeStyle = W1; x.lineWidth = 1.6; x.strokeRect(15, 3, 34, h - 6); x.strokeStyle = gold; x.lineWidth = 2.2; for (let i = 0; i < 4; i++) { const Y = 9 + i * 28.5; x.beginPath(); x.moveTo(44, Y); x.lineTo(20, Y); x.lineTo(20, Y + 23); x.lineTo(44, Y + 23); x.lineTo(44, Y + 7); x.lineTo(27, Y + 7); x.lineTo(27, Y + 16); x.lineTo(37, Y + 16); x.lineTo(37, Y + 13); x.stroke(); }
      x.fillStyle = '#1b1714'; x.fillRect(52, 0, 10, h); for (let i = 0; i < 11; i++) { x.fillStyle = '#f2ead6'; x.beginPath(); x.arc(57, 6 + i * 11.7, 3.1, 0, 7); x.fill(); }
      // 卡子
      x.strokeStyle = gold; for (const [lw, c] of [[7, W1], [4.4, b], [1.4, gold]]) { x.lineWidth = lw; x.strokeStyle = c; x.beginPath(); x.moveTo(66, 14); x.lineTo(100, 14); x.arc(100, 32, 18, -PI / 2, PI * .5); x.arc(96, 41, 9, PI * .5, PI * 1.6); x.moveTo(66, h - 14); x.lineTo(100, h - 14); x.arc(100, h - 32, 18, PI / 2, -PI * .5, true); x.arc(96, h - 41, 9, -PI * .5, -PI * 1.6, true); x.moveTo(74, 36); x.lineTo(74, h - 36); x.stroke(); }
      // 找頭折枝花
      x.strokeStyle = '#2b4a34'; x.lineWidth = 2; x.beginPath(); x.moveTo(132, h - 18); x.quadraticCurveTo(168, h * .62, 226, 30); x.moveTo(166, h * .62); x.quadraticCurveTo(190, h * .72, 214, h - 24); x.stroke(); for (const [X, Y, r, r2] of [[150, 86, 9, .5], [184, 40, 9, -.6], [206, 88, 9, .9], [170, 62, 8, 2.2], [222, 58, 8, -.2], [148, 108, 8, 2.8]]) { x.save(); x.translate(X, Y); x.rotate(r2); x.fillStyle = '#7fae74'; x.beginPath(); x.ellipse(0, 0, r * 1.5, r * .55, 0, 0, 7); x.fill(); x.strokeStyle = '#dfeacb'; x.lineWidth = .8; x.beginPath(); x.moveTo(-r * 1.4, 0); x.lineTo(r * 1.4, 0); x.stroke(); x.restore(); }
      flower(168, 84, 21, '#e58f8a', '#f7e6c8'); flower(212, 36, 16, '#f0b9a6', '#fbf0d8'); flower(208, 108, 12, '#d97a72', '#f7e6c8'); x.restore(); }
    // 煙雲：七層退暈，外輪廓作連弧
    const cx = w / 2, arc = (rx, ry, am) => { x.beginPath(); for (let i = 0; i <= 160; i++) { const t = i / 160 * PI, q = 1 + am * Math.abs(Math.sin(t * 6)); const X = cx + Math.cos(t) * rx * q, Y = Math.sin(t) * ry * q; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.closePath(); };
    const cs = flip ? [[96, 44, 92], [140, 84, 132], [178, 128, 168], [206, 166, 192], [226, 200, 212], [240, 226, 228], [250, 246, 240]] : [[22, 44, 104], [42, 78, 146], [78, 118, 180], [122, 160, 206], [168, 196, 222], [210, 226, 236], [246, 248, 244]];
    x.fillStyle = gold; arc(285, h * .985, .05); x.fill(); cs.forEach((c, k) => { x.fillStyle = `rgb(${c})`; arc(282 - k * 6.4, h * .97 - k * 3.6, .05 - k * .004); x.fill(); });
    x.save(); arc(236, h * .765, .022); x.clip(); x.translate(cx - 242, 0); landscape(484, h * .78, flip ? 77 : 41); x.restore(); x.strokeStyle = gold; x.lineWidth = 1.6; arc(236, h * .765, .022); x.stroke(); x.fillStyle = gold; x.fillRect(0, h - 3, w, 3); x.fillRect(0, 0, w, 2); });
  su('SU_A', false); su('SU_B', true);
  // --- 平面斗栱帶（遠景用），8 攢 ---
  at('DOUGONG', (w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1716'); g.addColorStop(1, '#3a1713'); x.fillStyle = g; x.fillRect(0, 0, w, h); const n = 8, s = w / n; for (let i = 0; i < n; i++) { const cx = (i + .5) * s, a = i & 1 ? '#23639c' : '#1f7a5b', b = i & 1 ? '#1f7a5b' : '#23639c'; const bx = (X, Y, W, H, c1) => { x.fillStyle = c1; x.fillRect(cx + X - W / 2, Y, W, H); x.strokeStyle = '#e9d9a4'; x.lineWidth = 1.8; x.strokeRect(cx + X - W / 2 + 1, Y + 1, W - 2, H - 2); };
      bx(0, h - 26, 34, 24, b); bx(0, h - 48, 62, 20, a); for (const k of [-26, 26]) bx(k, h - 62, 18, 14, b); bx(0, h - 82, 92, 19, a); for (const k of [-42, 0, 42]) bx(k, h - 96, 18, 14, b); bx(0, h - 114, 110, 17, a); for (const k of [-50, -17, 17, 50]) bx(k, 2, 16, 12, b); bx(0, h - 104, 18, 78, b); } x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, w, 14); });
  // --- 飛椽頭 + 檐椽頭，16 椽 ---
  at('RAFTEND', (w, h) => { x.fillStyle = '#5a1712'; x.fillRect(0, 0, w, h); x.fillStyle = '#8c2a1d'; x.fillRect(0, 0, w, 16); const n = 16, s = w / n; for (let i = 0; i < n; i++) { const X = i * s + s * .2, W = s * .6; x.fillStyle = '#17654b'; x.fillRect(X, 18, W, 34); x.strokeStyle = goldL; x.lineWidth = 2.5; x.strokeRect(X + 2, 20, W - 4, 30); x.beginPath(); x.moveTo(X + W * .3, 26); x.lineTo(X + W * .3, 44); x.moveTo(X + W * .5, 26); x.lineTo(X + W * .5, 44); x.moveTo(X + W * .7, 26); x.lineTo(X + W * .7, 44); x.moveTo(X + W * .25, 35); x.lineTo(X + W * .75, 35); x.stroke(); x.fillStyle = '#1c3f86'; x.beginPath(); x.arc(X + W / 2, 74, W * .47, 0, TAU); x.fill(); x.fillStyle = '#e8e3cf'; x.beginPath(); x.arc(X + W / 2, 74, W * .3, 0, TAU); x.fill(); x.fillStyle = '#10264f'; x.beginPath(); x.arc(X + W / 2, 74, W * .16, 0, TAU); x.fill(); x.strokeStyle = gold; x.lineWidth = 2; x.beginPath(); x.arc(X + W / 2, 74, W * .47, 0, TAU); x.stroke(); } });
  at('GOLDBAND', (w, h) => { x.fillStyle = '#15346e'; x.fillRect(0, 0, w, h); if (GG.hasOrn()) for (let i = 0; i < 4; i++) GG.stamp(x, 'border', (i + .5) * w / 4, h / 2, w / 4, h - 4); else for (let i = 0; i < 32; i++) cloud(x, (i + .5) * w / 32, h / 2, 11, gold, goldL, 1); x.fillStyle = gold; x.fillRect(0, 0, w, 3); x.fillRect(0, h - 3, w, 3); });
  // --- 勾頭滴水（灰階，隨瓦色染色），8 隴 ---
  at('TILEEND', (w, h) => { x.fillStyle = '#2a2622'; x.fillRect(0, 0, w, h); const n = 8, s = w / n; for (let i = -1; i < n; i++) { const cx = (i + .5) * s; x.fillStyle = '#cfcfcf'; x.beginPath(); x.moveTo(cx + s * .22, 0); x.lineTo(cx + s * .78, 0); x.lineTo(cx + s * .76, 26); x.quadraticCurveTo(cx + s * .7, 44, cx + s * .5, 58); x.quadraticCurveTo(cx + s * .3, 44, cx + s * .24, 26); x.fill(); x.strokeStyle = '#7a7a7a'; x.lineWidth = 3; x.stroke(); x.beginPath(); x.arc(cx + s * .5, 26, 11, 0, TAU); x.stroke(); }
    for (let i = 0; i < n; i++) { const cx = (i + .5) * s; const g = x.createRadialGradient(cx - 5, 18, 2, cx, 26, 32); g.addColorStop(0, '#ffffff'); g.addColorStop(.7, '#d0d0d0'); g.addColorStop(1, '#8a8a8a'); x.fillStyle = g; x.beginPath(); x.arc(cx, 27, 29, 0, TAU); x.fill(); x.strokeStyle = '#7c7c7c'; x.lineWidth = 3; x.beginPath(); x.arc(cx, 27, 21, 0, TAU); x.stroke(); x.beginPath(); x.arc(cx, 27, 11, .4, TAU * .8); x.stroke(); x.beginPath(); x.moveTo(cx - 14, 34); x.quadraticCurveTo(cx, 16, cx + 14, 33); x.stroke(); } });
  // --- 井口天花 ---
  at('COFFER', (w, h) => { x.fillStyle = '#12503c'; x.fillRect(0, 0, w, h); x.strokeStyle = gold; x.lineWidth = 4; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = '#c79a3a'; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { x.beginPath(); x.arc(a * w, b * h, 26, 0, TAU); x.fill(); } x.fillStyle = '#2b8a68'; x.fillRect(26, 26, w - 52, h - 52); x.strokeStyle = goldL; x.lineWidth = 3; x.strokeRect(28, 28, w - 56, h - 56); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cloud(x, w / 2 + a * 74, h / 2 + b * 74, 24, '#d96b52', goldL, 2); x.fillStyle = '#1d4a93'; x.beginPath(); x.arc(w / 2, h / 2, 78, 0, TAU); x.fill(); x.strokeStyle = gold; x.lineWidth = 5; x.stroke(); if (!GG.stamp(x, 'round', w / 2, h / 2, 158, 158)) GG.drawDragon(x, [[w / 2 + 4, h / 2 - 34], [w / 2 + 46, h / 2 - 10], [w / 2 + 20, h / 2 + 44], [w / 2 - 38, h / 2 + 32], [w / 2 - 42, h / 2 - 26], [w / 2 - 8, h / 2 - 2]], { r: 12, body: gold, scale: '#8f6520', fin: goldL, eye: '#fff', n: 50 }); });
  // --- 斗栱塊面（描金線） ---
  const sw = (n, c1, c2) => at(n, (w, h) => { x.fillStyle = c1; x.fillRect(0, 0, w, h); x.fillStyle = c2; x.fillRect(9, 9, w - 18, h - 18); x.strokeStyle = '#ead9a0'; x.lineWidth = 5; x.strokeRect(2.5, 2.5, w - 5, h - 5); x.fillStyle = c1; x.fillRect(16, 16, w - 32, h - 32); });
  sw('SW_B', '#1d4a92', '#4a86c8'); sw('SW_G', '#186a4d', '#4aa37f'); sw('SW_R', '#8c2418', '#a33a2a'); sw('SW_Y', '#d9a63f', '#f0cd78'); sw('SW_B2', '#1d4a92', '#4a86c8'); sw('SW_G2', '#186a4d', '#4aa37f');
  // --- 柱頭彩畫 ---
  at('COLHEAD', (w, h) => { x.fillStyle = '#17624a'; x.fillRect(0, 0, w, h); x.fillStyle = B1; x.fillRect(0, 0, w, 40); x.fillStyle = gold; for (const y of [0, 38, 74, 186, 222, 252]) x.fillRect(0, y, w, 4); x.fillStyle = B1; x.fillRect(0, 190, w, 32); for (let i = 0; i < 4; i++) { roundDragon((i + .5) * w / 4, 130, 30); cloud(x, (i + .5) * w / 4, 206, 12, gold); cloud(x, (i + .5) * w / 4, 20, 12, gold); cloud(x, (i + .5) * w / 4, 56, 12, G2, goldL, 1.2); } });
  // --- 雀替（透空） ---
  at('QUETI', (w, h) => { x.clearRect(0, 0, w, h); x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, 14); x.quadraticCurveTo(w * .82, 22, w * .76, 44); x.quadraticCurveTo(w * .6, 40, w * .52, 66); x.quadraticCurveTo(w * .34, 62, w * .26, 90); x.quadraticCurveTo(w * .12, 92, w * .1, h); x.lineTo(0, h); x.closePath(); x.fillStyle = '#1a4f8f'; x.fill(); x.strokeStyle = goldL; x.lineWidth = 6; x.stroke(); x.save(); x.clip(); for (let i = 0; i < 7; i++) cloud(x, 26 + i * 32, 22 + (i & 1) * 12 + (6 - i) * 5, 17, i & 1 ? '#b8402f' : '#2b8a68', goldL, 2.4); x.restore(); });
  // --- 琉璃影壁：缽盂牡丹 ---
  const peony = (cx, cy, r, c0) => { for (let k = 3; k > 0; k--) for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + k * .4, q = r * k / 3.4; x.fillStyle = ['#fff3c8', '#f3c95c', c0][k - 1]; x.beginPath(); x.arc(cx + Math.cos(a) * q * .7, cy + Math.sin(a) * q * .7, r * .34, 0, TAU); x.fill(); x.strokeStyle = 'rgba(90,40,10,.5)'; x.lineWidth = 2; x.stroke(); } x.fillStyle = '#d27a1c'; x.beginPath(); x.arc(cx, cy, r * .2, 0, TAU); x.fill(); };
  at('GLAZE', (w, h) => { x.fillStyle = '#e0a437'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(120,60,10,.18)'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) x.fillRect(i * 64, j * 64, 62, 2); x.fillStyle = '#2a7a50'; x.beginPath(); x.moveTo(w / 2, 26); x.quadraticCurveTo(w - 60, 60, w - 26, h / 2); x.quadraticCurveTo(w - 60, h - 60, w / 2, h - 26); x.quadraticCurveTo(60, h - 60, 26, h / 2); x.quadraticCurveTo(60, 60, w / 2, 26); x.fill(); x.strokeStyle = '#f6d98a'; x.lineWidth = 7; x.stroke(); x.strokeStyle = '#8fce9a'; x.lineWidth = 7; for (const m of [-1, 1]) { x.beginPath(); x.moveTo(w / 2, h * .74); x.bezierCurveTo(w / 2 + m * 60, h * .6, w / 2 + m * 170, h * .62, w / 2 + m * 150, h * .4); x.stroke(); x.beginPath(); x.moveTo(w / 2, h * .74); x.bezierCurveTo(w / 2 + m * 20, h * .5, w / 2 + m * 80, h * .3, w / 2 + m * 60, h * .24); x.stroke(); } for (let i = 0; i < 22; i++) { const a = R() * TAU, q = 70 + R() * 110; x.fillStyle = i & 1 ? '#5fb07c' : '#8fce9a'; x.beginPath(); x.ellipse(w / 2 + Math.cos(a) * q, h / 2 + Math.sin(a) * q * .85, 20, 9, a, 0, TAU); x.fill(); } peony(w / 2, h * .45, 66, '#e58a2c'); peony(w * .27, h * .4, 40, '#f0b03a'); peony(w * .73, h * .4, 40, '#f0b03a'); peony(w * .38, h * .22, 30, '#e58a2c'); peony(w * .62, h * .22, 30, '#e58a2c'); x.fillStyle = '#e3a13a'; x.beginPath(); x.moveTo(w * .4, h * .74); x.lineTo(w * .6, h * .74); x.quadraticCurveTo(w * .62, h * .88, w * .5, h * .89); x.quadraticCurveTo(w * .38, h * .88, w * .4, h * .74); x.fill(); x.strokeStyle = '#8c5a18'; x.lineWidth = 4; x.stroke(); });
  // --- 宮燈 ---
  at('LANTERN', (w, h) => { x.fillStyle = '#6d1a12'; x.fillRect(0, 0, w, h); x.fillStyle = '#efcf96'; x.fillRect(14, 40, w - 28, h - 80); x.fillStyle = '#b5412e'; cloud(x, w / 2, h * .5, 30, '#b5412e', '#7a1d15', 3); x.strokeStyle = gold; x.lineWidth = 5; x.strokeRect(12, 38, w - 24, h - 76); for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(20 + i * 30, 20, 9, 0, TAU); x.stroke(); x.beginPath(); x.arc(20 + i * 30, h - 20, 9, 0, TAU); x.stroke(); } });
  at('LANTERN', (w, h, G) => { const g = G.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 100); g.addColorStop(0, '#ffe2a8'); g.addColorStop(1, '#e8893a'); G.fillStyle = g; G.fillRect(14, 40, w - 28, h - 80); cloud(G, w / 2, h * .5, 30, '#d2572a'); }, E);
  at('BOARD', (w, h) => { x.fillStyle = '#7d2016'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 4; i++) x.fillRect(i * w / 4, 0, 2, h); });
  // --- 寶座屏風、欄杆、山牆 ---
  at('SCREEN', (w, h) => { x.fillStyle = '#9a6a1e'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f0c763'); g.addColorStop(.5, '#c8922f'); g.addColorStop(1, '#e8bb55'); x.fillStyle = g; x.fillRect(8, 8, w - 16, h - 16); x.strokeStyle = '#6d4712'; x.lineWidth = 5; x.strokeRect(14, 14, w - 28, h - 28); for (let i = 0; i < 26; i++) cloud(x, 26 + R() * (w - 52), 26 + R() * (h - 52), 15, '#d7a445', '#8a5c18', 1.6); if (!GG.stamp(x, 'panel', w / 2, h / 2, w - 40, h - 40)) GG.drawDragon(x, [[w * .5, h * .2], [w * .76, h * .28], [w * .7, h * .46], [w * .3, h * .5], [w * .26, h * .68], [w * .6, h * .74], [w * .76, h * .88]], { r: 15, body: '#ffe08a', scale: '#8a5c18', fin: '#fff2c0', eye: '#fff', n: 80 }); });
  at('RAIL', (w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#8c241a'; x.fillRect(0, 0, w, 14); x.fillRect(0, h - 16, w, 16); for (let i = 0; i <= 16; i++) x.fillRect(i * w / 16 - 4, 0, 8, h); x.fillStyle = '#c9982f'; x.fillRect(0, 4, w, 3); });
  at('BRICKW', (w, h) => { x.fillStyle = '#8d8b86'; x.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 5; i++) { const v = 128 + R() * 26; x.fillStyle = `rgb(${v},${v - 2},${v - 6})`; x.fillRect(i * 64 + (j & 1) * 32, j * 16, 62.6, 14.8); } });
  at('BUNKER', (w, h) => { x.fillStyle = '#8c241a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const X = i * w / 4 + 10, W = w / 4 - 20; x.fillStyle = '#9b907a'; x.fillRect(X, 12, W, h - 24); x.strokeStyle = '#7a2018'; x.lineWidth = 6; for (let k = 0; k <= 8; k++) { x.beginPath(); x.moveTo(X + k * W / 8, 12); x.lineTo(X + k * W / 8, h - 12); x.stroke(); } for (const q of [.12, .16, .2, .48, .52, .8, .84, .88]) { x.beginPath(); x.moveTo(X, h * q); x.lineTo(X + W, h * q); x.stroke(); } } });
  at('BUNKER', (w, h, G) => { for (let i = 0; i < 4; i++) { const X = i * w / 4 + 10, W = w / 4 - 20; glow(G, X, 12, W, h - 24); G.strokeStyle = '#140603'; G.lineWidth = 7; for (let k = 0; k <= 8; k++) { G.beginPath(); G.moveTo(X + k * W / 8, 12); G.lineTo(X + k * W / 8, h - 12); G.stroke(); } } }, E);
  at('BOOKS', (w, h) => { x.fillStyle = '#4b2c1b'; x.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) { let X = 8; while (X < w - 20) { const W = 18 + R() * 26, n = 2 + (R() * 4 | 0); for (let k = 0; k < n; k++) { x.fillStyle = ['#2f4f7a', '#8a7a52', '#3f6a5a', '#7a4a3a', '#b9a878'][R() * 5 | 0]; x.fillRect(X, j * 64 + 52 - k * 9, W, 8); } X += W + 5; } x.fillStyle = '#2e1a10'; x.fillRect(0, j * 64 + 60, w, 5); } });
  at('DRAGONGOLD', (w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#8a5a1a'); g.addColorStop(.5, '#d7a03c'); g.addColorStop(1, '#8a5a1a'); x.fillStyle = '#b37d28'; x.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) cloud(x, R() * w, R() * h, 15, '#c08a30', '#8a5c18', 1.4); if (GG.hasOrn()) { x.fillStyle = '#8a2118'; x.fillRect(0, 0, w, h); GG.stamp(x, 'walk', w / 2, h / 2, w, h); } else GG.drawDragon(x, [[w * .06, h * .3], [w * .18, h * .75], [w * .32, h * .2], [w * .48, h * .8], [w * .64, h * .22], [w * .8, h * .75], [w * .97, h * .35]], { r: 25, body: '#ffd873', scale: '#8a5c18', fin: '#fff0b4', eye: '#fff', n: 150 }); });
  at('BANNER', (w, h) => { x.fillStyle = '#e0a52c'; x.fillRect(0, 0, w, h); x.fillStyle = '#b5321f'; x.fillRect(0, 0, w, 18); x.fillRect(0, h - 18, w, 18); x.fillRect(0, 0, 18, h); x.fillRect(w - 18, 0, 18, h); if (!GG.stamp(x, 'panel', w / 2, h / 2, w - 52, h - 44, 'blue')) GG.drawDragon(x, [[w * .5, h * .24], [w * .74, h * .34], [w * .5, h * .5], [w * .28, h * .62], [w * .55, h * .76], [w * .76, h * .84]], { r: 14, body: '#1f4f9c', scale: '#0f2f66', fin: '#2b8a68', eye: '#fff', n: 60 }); });
  at('CARPET', (w, h) => { x.fillStyle = '#c9983e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8c2a1c'; x.lineWidth = 16; x.strokeRect(14, 14, w - 28, h - 28); x.strokeStyle = '#1f4f7c'; x.lineWidth = 6; x.strokeRect(32, 32, w - 64, h - 64); for (let i = 0; i < 34; i++) cloud(x, 60 + R() * (w - 120), 56 + R() * (h - 112), 20, ['#b8472f', '#2f6a8a', '#d9b260'][i % 3]); if (GG.stamp(x, 'round', w / 2, h / 2, h * .74, h * .74, 'rug')) { for (const f of [-1, 1]) GG.stamp(x, 'walk', w / 2 + f * w * .315, h / 2, w * .27, h * .44, 'rug', f > 0); } else { GG.drawDragon(x, [[w * .44, h * .4], [w * .3, h * .3], [w * .26, h * .62], [w * .14, h * .66], [w * .1, h * .36]], { r: 16, body: '#7a3a1a', scale: '#e8c26a', fin: '#b8472f', eye: '#fff', n: 60 }); GG.drawDragon(x, [[w * .56, h * .4], [w * .7, h * .3], [w * .74, h * .62], [w * .86, h * .66], [w * .9, h * .36]], { r: 16, body: '#7a3a1a', scale: '#e8c26a', fin: '#b8472f', eye: '#fff', n: 60, headFlip: true }); } });
  // 整體輕微風化
  x.setTransform(1, 0, 0, 1, 0, 0);
  const t = tex(c, { repeat: false }); const te = tex(e, { repeat: false, aniso: 4 }); return { map: t, emissive: te };
};

/* ================= 各式表面 ================= */
GG.buildTextures = function (q) {
  const T = {}, photo = GG.hasSurf && GG.hasSurf(), N = q.tex, noise = GG.tileNoise, A = GG.buildAtlas(q.atlas); T.atlas = A.map; T.atlasE = A.emissive;
  /* 琉璃瓦：4 隴 × 4 壟；u 每 1 = 4 隴，v 每 1 = 4 片瓦 */
  { const w = 512, h = 512, H = new Float32Array(w * h), n1 = noise(w, h, 8, 4, 3), n2 = noise(w, h, 32, 2, 5), r = GG.rng(9), shade = []; for (let i = 0; i < 32; i++) shade.push([.86 + r() * .2, r()]);
    const c = pixels(w, h, (i, j, o) => {
      const col = i / 128, k = Math.floor(col), t = col - k, row = (h - 1 - j) / 128, m = Math.floor(row), s = row - m, roll = Math.abs(t - .5) < .235;
      let hh, L; const id = shade[(k + (roll ? 0 : 4)) * 4 % 32 + m];
      if (roll) { const a = (t - .5) / .235, z = Math.sqrt(Math.max(0, 1 - a * a)); hh = z * 1.0 + (1 - s) * .10; L = .80 + .2 * z; } else { const a = (t < .5 ? t + .5 : t - .5) - .5; hh = a * a * 1.6 + (1 - s) * .16; L = .62 + Math.abs(a) * .5; }
      if (s < .05) L *= .55; else if (s < .12) L *= 1.12;                       // 搭接陰影
      if (Math.abs(Math.abs(t - .5) - .235) < .02) L *= .5;
      H[j * w + i] = hh; const g = n1[j * w + i], f = n2[j * w + i]; L *= id[0] * (.86 + g * .28); const worn = Math.max(0, (g * .6 + f * .4) - .60) * 3.2 * (id[1] > .55 ? 1 : .25);
      const b = 238 * L; o[0] = b * (1 - worn * .06) + worn * 40; o[1] = b * (1 - worn * .02) + worn * 46; o[2] = b * (1) + worn * 62;
    });
    T.tile = tex(c, { aniso: 16 }); T.tileN = normalMap(H, w, h, 13, { aniso: 16 }); }
  /* 椽望：u 每 1 = 4 椽，v 沿坡 */
  { const c = cv(256, 64), x = c.getContext('2d'); x.fillStyle = '#a8402e'; x.fillRect(0, 0, 256, 64); for (let i = 0; i < 4; i++) { const X = i * 64 + 14; const g = x.createLinearGradient(X, 0, X + 36, 0); g.addColorStop(0, '#1c5a45'); g.addColorStop(.35, '#4aa986'); g.addColorStop(.7, '#2f8565'); g.addColorStop(1, '#154434'); x.fillStyle = 'rgba(20,4,2,.6)'; x.fillRect(X - 5, 0, 46, 64); x.fillStyle = g; x.fillRect(X, 0, 36, 64); } T.rafter = tex(c, { aniso: 8 }); }
  /* 宮牆紅漿 */
  if (!photo) { const w = N, n = noise(w, w, 4, 5, 11), n2 = noise(w, w, 24, 3, 12), n3 = noise(w, w, 2, 3, 13); T.plaster = tex(pixels(w, w, (i, j, o) => { const q = j * w + i, a = n[q], b = n2[q], c0 = n3[q]; let v = 200 + (a - .5) * 70 + (b - .5) * 34 + (c0 - .5) * 40; const pk = Math.max(0, b * a - .36) * 300; o[0] = v + pk * .6; o[1] = v * .985 + pk * 1.0; o[2] = v * .97 + pk * 1.1; })); }
  /* 漢白玉 */
  if (!photo) { const w = N, n = noise(w, w, 3, 5, 21), n2 = noise(w, w, 16, 4, 22), n3 = noise(w, w, 64, 2, 23); T.marble = tex(pixels(w, w, (i, j, o) => { const q = j * w + i, a = n[q], b = n2[q]; const v = 214 + (a - .5) * 44 + (b - .5) * 40 + (n3[q] - .5) * 24, st = Math.max(0, a - .55) * 120 * b; o[0] = v - st * .3; o[1] = v - 3 - st * .6; o[2] = v - 11 - st * 1.5; })); }
  /* 條石板（御道、台明、墁地） 4m */
  if (!photo) { const w = N, n = noise(w, w, 4, 5, 31), n2 = noise(w, w, 32, 3, 32), H = new Float32Array(w * w), rows = 4, shade = GG.rng(5), S = []; for (let i = 0; i < 64; i++) S.push(shade());
    const c = pixels(w, w, (i, j, o) => { const fy = j / w * rows, m = Math.floor(fy), v0 = fy - m, fx = i / w * 2 + (m & 1) * .37 + m * .11, k = Math.floor(fx), u0 = fx - k, e = Math.min(u0 * 2, (1 - u0) * 2, v0, 1 - v0), q = j * w + i, jt = e < .012 ? .55 : e < .03 ? .85 : 1, s = S[((k % 2) + m * 2 + 8) % 64]; let v = (182 + s * 34 + (n[q] - .5) * 50 + (n2[q] - .5) * 30) * jt; H[q] = Math.min(1, e / .02) * .6 + n2[q] * .18; o[0] = v; o[1] = v * .985; o[2] = v * .95; }); T.slab = tex(c, { aniso: 16 }); T.slabN = normalMap(H, w, w, 2.2, { aniso: 16 }); }
  /* 青白石面（無縫，3m）：細鏨痕、磨光處與水漬 */
  if (!photo) { const w = N, n = noise(w, w, 4, 5, 33), n2 = noise(w, w, 48, 3, 34), n3 = noise(w, w, 9, 3, 35), H = new Float32Array(w * w), Ro = new Float32Array(w * w), F = Math.PI * 2 * 64 / w; T.flag = tex(pixels(w, w, (i, j, o) => { const q = j * w + i, a = n[q], b = n2[q], c = n3[q], ch = Math.sin((i + j * 2) * F + c * 14) * clamp((c - .42) * 5, 0, 1); H[q] = b * .34 + a * .3 + ch * .05; Ro[q] = .5 + (b - .5) * .5 - clamp((a - .52) * 1.6, 0, .28); const v = 196 + (a - .5) * 46 + (b - .5) * 40 + ch * 5, st = Math.max(0, c - .56) * 90; o[0] = v - st * .4; o[1] = v * .995 - st * .55; o[2] = v * .975 - st * .95; }), { aniso: 16 }); T.flagN = normalMap(H, w, w, 3.2, { aniso: 16, rough: Ro }); }
  /* 墁地城磚 4.8m：十字縫 */
  const bricks = (seed, nx, ny, base, jitter, joint, k, moss) => { const w = N, n = noise(w, w, 5, 5, seed), n2 = noise(w, w, 48, 2, seed + 1), H = new Float32Array(w * w), r = GG.rng(seed), S = []; for (let i = 0; i < nx * ny; i++) S.push(r());
    const jx = joint * nx, jy = joint * ny; const c = pixels(w, w, (i, j, o) => { const fy = j / w * ny, m = Math.floor(fy), v0 = fy - m, fx = i / w * nx + (m & 1) * .5, kk = Math.floor(fx) % nx, u0 = fx - Math.floor(fx), ex = Math.min(u0, 1 - u0) / jx, ey = Math.min(v0, 1 - v0) / jy, e = Math.min(ex, ey), q = j * w + i, s = S[m * nx + kk]; let v = base[0] + (s - .5) * jitter + (n[q] - .5) * 46 + (n2[q] - .5) * 30; const g = clamp(e, 0, 1), wear = (n[q] > .6 ? .2 : 0); H[q] = Math.min(1, e * .7) * (.8 + s * .4) + n2[q] * .25 - wear; const mo = moss && g < 1 ? (1 - g) * Math.max(0, n[q] - .45) * 4 : 0; v *= .62 + .38 * g; o[0] = v * base[1] - mo * 26; o[1] = v * base[2] - mo * 2; o[2] = v * base[3] - mo * 34; }); return [tex(c, { aniso: 16 }), normalMap(H, w, w, k, { aniso: 16 })]; };
  if (!photo) [T.pave, T.paveN] = bricks(41, 10, 20, [166, 1, .99, .96], 24, .0022, 2.6, true);
  if (!photo) [T.cityBrick, T.cityBrickN] = bricks(51, 8, 32, [146, 1, .995, .975], 66, .0022, 2.4, false);
  /* 金磚 */
  if (!photo) { const w = 512, n = noise(w, w, 6, 4, 61); T.goldBrick = tex(pixels(w, w, (i, j, o) => { const fx = i / w * 4, fy = j / w * 4, u = fx % 1, v = fy % 1, e = Math.min(u, 1 - u, v, 1 - v), s = GG.hash2(Math.floor(fx) + 3, Math.floor(fy) + 7); const k = (62 + s * 16 + (n[j * w + i] - .5) * 24) * (e < .012 ? .5 : 1); o[0] = k; o[1] = k * .93; o[2] = k * .84; }), { aniso: 16 }); }
  /* 草地、土 */
  if (!photo) { const w = N, n = noise(w, w, 6, 5, 71), n2 = noise(w, w, 96, 2, 72); T.grass = tex(pixels(w, w, (i, j, o) => { const q = j * w + i, a = n[q], b = n2[q], v = .55 + a * .5 + (b - .5) * .7; o[0] = 104 * v + a * 26; o[1] = 118 * v + a * 20; o[2] = 58 * v; })); }
  /* 水面法線 */
  { const w = 256, a = noise(w, w, 5, 5, 81, .55), b = noise(w, w, 9, 4, 82, .55), H = new Float32Array(w * w); for (let i = 0; i < H.length; i++) H[i] = 1 - Math.abs(a[i] * 2 - 1) * .7 + b[i] * .4; T.waterN = normalMap(H, w, w, 2.4, { aniso: 4 }); }
  /* 井口天花（可平鋪） */
  { const s = q.atlas, c = cv(256, 256); c.getContext('2d').drawImage(A.map.image, AT.COFFER.x * s, AT.COFFER.y * s, 256 * s, 256 * s, 0, 0, 256, 256); T.coffer = tex(c, { aniso: 8 }); }
  /* 雲龍石雕：御路 */
  if (GG.hasOrn()) [T.relief, T.reliefN] = GG.ornTex('ramp', { bg: [176, 172, 161], fg: [226, 221, 209], k: 13, ro: [.72, .5], cav: 1.9 });
  else { const w = 256, h = 1024, c = cv(w, h), x = c.getContext('2d'), R = GG.rng(77); x.fillStyle = '#383838'; x.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) cloud(x, R() * w, R() * h * .92, 13 + R() * 10, '#686868', '#202020', 2.4);
    for (let i = 0; i < 9; i++) { x.fillStyle = i & 1 ? '#5a5a5a' : '#767676'; x.beginPath(); const X = i * 34 - 12; x.moveTo(X - 30, h); x.lineTo(X + 4, h - 90 - (i % 3) * 26); x.lineTo(X + 40, h); x.fill(); }
    const dr = (y, m) => GG.drawDragon(x, [[w * (.5 + m * .1), y], [w * (.5 + m * .3), y + 34], [w * (.5 - m * .1), y + 84], [w * (.5 - m * .32), y + 124], [w * (.5 + m * .1), y + 166], [w * (.5 + m * .34), y + 206]], { r: 19, body: '#e8e8e8', bodyDk: '#9a9a9a', relief: true, scale: '#6a6a6a', fin: '#c8c8c8', eye: '#fff', pupil: '#555', n: 90 }); dr(50, 1); dr(330, -1); dr(610, 1);
    x.strokeStyle = '#d8d8d8'; x.lineWidth = 12; x.strokeRect(6, 6, w - 12, h - 12); T.reliefH = c; T.reliefN = normalMap(canvasHeight(c), w, h, 3.4, { aniso: 8 });
    const c2 = cv(w, h), y = c2.getContext('2d'), n = noise(w, w, 6, 4, 78); y.drawImage(c, 0, 0); const im = y.getImageData(0, 0, w, h); for (let i = 0; i < w * h; i++) { const g = im.data[i * 4] / 255, m = n[i % (w * w)], v = 150 + g * 78 + (m - .5) * 40; im.data[i * 4] = v; im.data[i * 4 + 1] = v * .975; im.data[i * 4 + 2] = v * .925; } y.putImageData(im, 0, 0); T.relief = tex(c2, { aniso: 8 }); }
  /* 須彌座石雕：上列仰蓮、中列覆蓮、下列束腰椀花結帶。每列橫向可接續 */
  { const w = 1024, h = 512, SS = GG.Q && GG.Q.tex >= 1024 ? 2 : 1, c = cv(w * SS, h * SS), x = c.getContext('2d', { willReadFrequently: true }), G = v => `rgb(${v | 0},${v | 0},${v | 0})`; x.scale(SS, SS); x.fillStyle = G(120); x.fillRect(0, 0, w, h);
    /* 巴達馬蓮瓣：瓣緣起稜，瓣心一對捲雲向外翻捲，中間一枚小芽 */
    const petal = (X, W, H, lo, hi) => { const at = u => lerp(lo, hi, u), shape = (k, v) => { const W2 = W * k, y0 = H * (1 - k) * .62 + 6; x.fillStyle = G(v); x.beginPath(); x.moveTo(X - W2 * .42, H); x.bezierCurveTo(X - W2 * .62, H * .55, X - W2 * .46, y0 + H * .20, X - W2 * .13, y0 + H * .10); x.quadraticCurveTo(X - W2 * .04, y0 + H * .05, X, y0); x.quadraticCurveTo(X + W2 * .04, y0 + H * .05, X + W2 * .13, y0 + H * .10); x.bezierCurveTo(X + W2 * .46, y0 + H * .20, X + W2 * .62, H * .55, X + W2 * .42, H); x.fill(); };
      shape(1, at(.10)); shape(.97, at(.55)); shape(.94, at(.84)); shape(.90, at(.80)); shape(.86, at(.46)); shape(.82, at(.24)); shape(.66, at(.30)); shape(.46, at(.36));
      x.lineCap = x.lineJoin = 'round'; for (let s = 0; s < 5; s++) { x.strokeStyle = G(at(.18 + .82 * Math.sqrt(s / 4))); x.lineWidth = W * .108 * (1 - s * .19); for (const e of [-1, 1]) { x.beginPath(); x.moveTo(X + e * W * .035, H * 1.02); x.lineTo(X + e * W * .042, H * .74); for (let t = 0; t <= 40; t++) { const u = t / 40, f = u * 5.3, r = W * lerp(.152, .034, Math.pow(u, .85)); x.lineTo(X + e * (W * .196 - Math.cos(f) * r), H * .60 - Math.sin(f) * r * 1.12); } x.stroke(); } }
      for (let s = 0; s < 4; s++) { const k = 1 - s * .24; x.fillStyle = G(at(.30 + .70 * s / 3)); x.beginPath(); x.moveTo(X, H * (.40 - .17 * k)); x.quadraticCurveTo(X + W * .085 * k, H * .40, X, H * (.40 + .085 * k)); x.quadraticCurveTo(X - W * .085 * k, H * .40, X, H * (.40 - .17 * k)); x.fill(); } };
    const rowL = (y, flip) => { x.save(); x.beginPath(); x.rect(0, y, w, 160); x.clip(); x.translate(0, y); if (flip) { x.translate(0, 160); x.scale(1, -1); } for (let i = -1; i <= 8; i++) petal(i * 128, 118, 160, 60, 150); for (let i = -1; i <= 8; i++) petal(i * 128 + 64, 128, 160, 84, 238); x.restore(); }; rowL(0, false); rowL(160, true);
    x.save(); x.beginPath(); x.rect(0, 320, w, 192); x.clip(); x.translate(0, 320); x.fillStyle = G(96); x.fillRect(0, 0, w, 192); const rope = (pts, W, hi) => { for (let s = 0; s < 6; s++) { x.strokeStyle = G(lerp(118, hi || 236, Math.sqrt(s / 5))); x.lineWidth = W * (1 - s * .16); x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); pts(x); x.stroke(); } }, leafy = (X, Y, a, L) => { for (let s = 0; s < 5; s++) { const k = 1 - s * .17; x.fillStyle = G(lerp(112, 226, s / 4)); x.save(); x.translate(X, Y); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * .3, -L * .42 * k, L * .8 * k, -L * .30 * k, L * k, 0); x.bezierCurveTo(L * .7 * k, L * .16 * k, L * .3, L * .30 * k, 0, 0); x.fill(); x.restore(); } };
    for (const e of [-1, 1]) { const m = v => 512 + e * v; // 結帶
      rope(q => { q.moveTo(m(60), 96); q.bezierCurveTo(m(130), 20, m(180), 30, m(230), 92); q.bezierCurveTo(m(280), 154, m(330), 168, m(400), 96); q.bezierCurveTo(m(430), 64, m(470), 60, m(512), 96); }, 26);
      rope(q => { q.moveTo(m(230), 92); q.bezierCurveTo(m(250), 40, m(300), 26, m(318), 62); q.bezierCurveTo(m(328), 90, m(292), 98, m(286), 74); }, 17); rope(q => { q.moveTo(m(150), 48); q.bezierCurveTo(m(130), 130, m(180), 168, m(204), 138); q.bezierCurveTo(m(214), 116, m(184), 104, m(176), 126); }, 17); rope(q => { q.moveTo(m(400), 96); q.bezierCurveTo(m(420), 150, m(462), 166, m(474), 134); q.bezierCurveTo(m(478), 114, m(450), 108, m(444), 126); }, 15);
      for (const [X, Y, a, L] of [[96, 60, -1.1, 46], [116, 118, 1.2, 56], [250, 116, .5, 50], [214, 60, -1.0, 44], [352, 150, .6, 40], [372, 62, -.9, 52], [340, 116, 2.5, 34], [446, 62, -1.2, 40], [64, 150, .5, 44], [64, 42, -.5, 40]]) leafy(m(X), Y, e > 0 ? a : Math.PI - a, L); }
    const rose = X => { for (const [n, R, W, lo, hi, o] of [[10, 62, 34, 90, 200, 0], [8, 42, 30, 100, 232, .3], [6, 22, 22, 120, 246, 0]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + o, px = X + Math.cos(a) * R * .72, py = 96 + Math.sin(a) * R * .72; for (let s = 0; s < 5; s++) { x.fillStyle = G(lerp(lo, hi, s / 4)); x.save(); x.translate(px, py); x.rotate(a); x.beginPath(); x.ellipse(0, 0, R * .42 * (1 - s * .17), W * .5 * (1 - s * .17), 0, 0, TAU); x.fill(); x.restore(); } } x.fillStyle = G(250); x.beginPath(); x.arc(X, 96, 9, 0, TAU); x.fill(); }; rose(512);
    for (const X of [0, w]) for (let j = 0; j < 5; j++) for (let s = 0; s < 5; s++) { x.fillStyle = G(lerp(110, 235, s / 4)); x.beginPath(); x.ellipse(X, 20 + j * 38, 17 * (1 - s * .16), 21 * (1 - s * .14), 0, 0, TAU); x.fill(); }
    x.fillStyle = G(215); x.fillRect(0, 0, w, 9); x.fillRect(0, 183, w, 9); x.fillStyle = G(60); x.fillRect(0, 9, w, 5); x.fillRect(0, 178, w, 5); x.restore();
    const W2 = w * SS, h2 = h * SS, H = canvasHeight(c); T.carveN = normalMap(H, W2, h2, 3.0 * SS, { aniso: 8 }); const n = noise(W2, h2, 5, 5, 178), im = x.getImageData(0, 0, W2, h2); for (let i = 0; i < W2 * h2; i++) { const g = H[i], v = 158 + Math.pow(g, .7) * 72 + (n[i] - .5) * 40; im.data[i * 4] = v; im.data[i * 4 + 1] = v * .985; im.data[i * 4 + 2] = v * .945; } x.putImageData(im, 0, 0); T.carve = tex(c, { aniso: 8 }); }
  /* 花石子路：一條 2 m 寬、4 m 一循環，兩側立磚收邊，中嵌花紋 */
  { const w = 512, h = 1024, c = cv(w, h), x = c.getContext('2d'), R = GG.rng(311), m = cv(w, h), y = m.getContext('2d'); x.fillStyle = '#57534a'; x.fillRect(0, 0, w, h); y.fillStyle = '#000'; y.fillRect(0, 0, w, h);
    y.strokeStyle = '#f00'; y.fillStyle = '#f00'; y.lineWidth = 15; for (const Y of [256, 768]) { y.beginPath(); y.arc(256, Y, 168, 0, TAU); y.stroke(); y.save(); y.translate(256, Y); if (Y < 500) { for (let k = 0; k < 5; k++) { y.rotate(TAU / 5); y.beginPath(); y.ellipse(0, -72, 40, 54, 0, 0, TAU); y.fill(); } y.fillStyle = '#0f0'; y.beginPath(); y.arc(0, 0, 30, 0, TAU); y.fill(); y.fillStyle = '#f00'; } else { for (const e of [0, 1, 2, 3]) { y.rotate(TAU / 4); y.beginPath(); y.arc(0, -78, 40, 0, TAU); y.fill(); y.beginPath(); y.moveTo(-14, 0); y.lineTo(14, 0); y.lineTo(8, -60); y.lineTo(-8, -60); y.fill(); } y.fillStyle = '#0f0'; y.beginPath(); y.arc(0, 0, 24, 0, TAU); y.fill(); y.fillStyle = '#f00'; } y.restore(); }
    y.lineWidth = 13; for (const Y of [0, 512, 1024]) for (const e of [-1, 1]) { y.beginPath(); y.arc(256 + e * 120, Y, 66, 0, TAU); y.stroke(); } const md = y.getImageData(0, 0, w, h).data, hc = cv(w, h), z = hc.getContext('2d'); z.fillStyle = '#101010'; z.fillRect(0, 0, w, h);
    const st = 11.5; for (let j = -1; j < h / st + 1; j++) for (let i = 0; i < w / st + 1; i++) { const X = (i + (j & 1) * .5) * st + (R() - .5) * 5, Y0 = (j + .5) * st + (R() - .5) * 5, q = (clamp(Y0, 0, h - 1) | 0) * w + clamp(X | 0, 0, w - 1), k = md[q * 4] > 128 ? 1 : md[q * 4 + 1] > 128 ? 2 : 0, v = .78 + R() * .44, b = k === 1 ? [222, 216, 200] : k === 2 ? [168, 82, 58] : R() < .12 ? [142, 112, 86] : [92, 94, 92], rx = 5.2 + R() * 1.6, ry = 3.9 + R() * 1.6, a = R() * 3; for (const Y of Y0 < 10 ? [Y0, Y0 + h] : Y0 > h - 10 ? [Y0, Y0 - h] : [Y0]) { x.fillStyle = `rgb(${b[0] * v | 0},${b[1] * v | 0},${b[2] * v | 0})`; x.beginPath(); x.ellipse(X, Y, rx, ry, a, 0, TAU); x.fill(); z.fillStyle = '#707070'; z.beginPath(); z.ellipse(X, Y, rx, ry, a, 0, TAU); z.fill(); z.fillStyle = '#d0d0d0'; z.beginPath(); z.ellipse(X, Y, rx * .6, ry * .6, a, 0, TAU); z.fill(); } }
    for (const X of [0, w - 34]) for (let j = 0; j < 16; j++) { const v = 118 + R() * 34; x.fillStyle = '#4a4842'; x.fillRect(X, j * 64, 34, 64); x.fillStyle = `rgb(${v | 0},${v * .99 | 0},${v * .95 | 0})`; x.fillRect(X + 2, j * 64 + 2, 30, 60); z.fillStyle = '#202020'; z.fillRect(X, j * 64, 34, 64); z.fillStyle = '#e0e0e0'; z.fillRect(X + 2, j * 64 + 2, 30, 60); }
    T.pebble = tex(c, { aniso: 16 }); T.pebbleN = normalMap(canvasHeight(hc), w, h, 2.2, { aniso: 8 }); }
  /* 湖石皺紋：豎向脊狀噪聲 */
  if (!photo) { const w = 512, a = noise(w, w, 7, 5, 401, .55), b = noise(w, w, 20, 3, 402), H = new Float32Array(w * w); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const q = j * w + i, r = 1 - Math.abs(a[q] * 2 - 1); H[q] = r * r * .62 + b[q] * .5; } T.rockN = normalMap(H, w, w, 3.6, { aniso: 4 }); T.rock = tex(pixels(w, w, (i, j, o) => { const q = j * w + i, h = H[q], v = 92 + h * 118; o[0] = v; o[1] = v * .99; o[2] = v * .955; })); }
  /* 九龍壁 */
  if (q.taa) { const n = 512, a = noise(n, n, 4, 7, 61, .52), b = noise(n, n, 7, 5, 88, .55), D = new Uint8Array(n * n * 4); for (let k = 0; k < n * n; k++) { D[k * 4] = clamp((a[k] - .5) * 1.75 + .5, 0, 1) * 255; D[k * 4 + 1] = clamp(1.12 - Math.abs(b[k] * 2 - 1) * 1.7, 0, 1) * 255; D[k * 4 + 3] = 255; } T.cloud = GG.dataTex(D, n, n, { linear: true }); } // 雲層噪聲
  if (GG.hasOrn()) { [T.nine, T.nineN] = GG.ornTex('nine', { k: 9, ro: [.40, .34], cav: 1.3 }); const g = { bg: [168, 106, 36], fg: [255, 206, 104], ro: [.72, .36], cav: 1.7 }, go = (k, n) => GG.ornTex(k, Object.assign({ k: n }, g)); [T.gcol, T.gcolN] = go('column', 12); [T.gpan, T.gpanN] = go('panel', 12); [T.grnd, T.grndN] = go('round', 12); [T.gbor, T.gborN] = go('border', 9); T.rug = tex(rug(1536, 1280), { aniso: 16 });
    // 勾頭（左）與滴水（右）的龍紋：圓形起沿、舌形起沿
    if (q.taa) GG.stoneTex(T);
    [T.eave, T.eaveN] = GG.ornSheet(512, 256, [['round', 128 - 96, 128 - 96, 192, 192, .62], ['walk', 384 - 92, 128 - 34, 184, 92, .62]], { lo: 158, hi: 262, k: 5, cav: 1.5, base: (i, j) => { if (i < 256) { const r = Math.hypot(i - 127.5, j - 127.5) / 120; return .22 + .55 * GG.smooth(.84, .90, r) * (1 - GG.smooth(.985, 1.0, r)); } const x = Math.abs(i - 383.5) / 116, y = (j - 128) / 128, e = Math.min(1 - x, (y + 1.02 - Math.pow(x, 1.6) * .9) * .9); return .22 + .5 * GG.smooth(.02, .06, e) * (1 - GG.smooth(.12, .17, e)); } }); }
  else { const w = 2048, h = 256, c = cv(w, h), x = c.getContext('2d'), R = GG.rng(99), g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d58a0'); g.addColorStop(.55, '#2b7fae'); g.addColorStop(1, '#1f8a6a'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) cloud(x, R() * w, R() * h * .7, 12 + R() * 12, R() > .5 ? '#3a84c4' : '#4aa6b8', '#cfe6ea', 1.6);
    for (let i = 0; i < 90; i++) { x.strokeStyle = i % 3 ? '#8fd0c0' : '#e8f4ec'; x.lineWidth = 3; x.beginPath(); const X = i * 24; x.arc(X, h - 6 - (i % 3) * 14, 18, Math.PI, 0); x.stroke(); } for (let i = 0; i < 6; i++) { x.fillStyle = ['#2d6b4c', '#8a6a3a', '#3f7f6a'][i % 3]; const X = [w * .115, w * .335, w * .445, w * .555, w * .665, w * .885][i]; x.beginPath(); x.moveTo(X - 34, h); x.lineTo(X - 14, h * .3); x.lineTo(X, h * .12); x.lineTo(X + 16, h * .36); x.lineTo(X + 36, h); x.fill(); }
    const cs = [['#8a4a9a', '#5a2a6a'], ['#e8e2d2', '#9a9484'], ['#f0a030', '#a8641a'], ['#5a6ec0', '#2a3a7a'], ['#f4c430', '#a87a18'], ['#d8602a', '#8a3414'], ['#e8e2d2', '#9a9484'], ['#8a4a9a', '#5a2a6a'], ['#f0a030', '#a8641a']];
    for (let k = 0; k < 9; k++) { const X = (k + .5) * w / 9, m = k < 4 ? 1 : -1, W = w / 9; const p = k === 4 ? [[X, 84], [X + 60, 60], [X + 74, 130], [X, 178], [X - 74, 130], [X - 50, 60], [X - 20, 36]] : [[X + m * W * .28, 92], [X + m * W * .04, 58], [X - m * W * .1, 130], [X + m * W * .16, 178], [X - m * W * .16, 200], [X - m * W * .36, 130], [X - m * W * .3, 66]]; GG.drawDragon(x, p, { r: 17, body: cs[k][0], scale: cs[k][1], fin: '#f6d27a', claw: '#f8f0d8', horn: '#f6d27a', eye: '#fff', n: 120, headFlip: m > 0, headScale: 1.3 }); flame(x, X + m * W * .43, 70, 9, '#e8542a', '#fff3c4'); }
    T.nine = tex(c, { repeat: false }); const gx = cv(w, h), gg = gx.getContext('2d'); gg.filter = 'grayscale(1) blur(1px)'; gg.drawImage(c, 0, 0); T.nineN = normalMap(canvasHeight(gx), w, h, 3, { repeat: false }); }
  /* 樹葉卡片：闊葉、針葉、柳、花、銀杏 */
  const leafTex = fn => { const c = cv(256, 256), x = c.getContext('2d'); fn(x, GG.rng(123)); return tex(c, { repeat: false, aniso: 4 }); };
  const blob = (x, R, n, f, sp) => { for (let i = 0; i < n; i++) { const a = R() * TAU, q = Math.sqrt(R()) * (sp || 108); f(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, a, R()); } };
  if (!GG.hasLeaf()) {
  T.leaf = leafTex((x, R) => blob(x, R, 420, (px, py, a, r) => { const v = 130 + r * 120; x.fillStyle = `rgb(${v},${v},${v * .92})`; x.save(); x.translate(px, py); x.rotate(R() * TAU); x.beginPath(); x.ellipse(0, 0, 9, 4.2, 0, 0, TAU); x.fill(); x.restore(); }));
  T.needle = leafTex((x, R) => blob(x, R, 260, (px, py, a, r) => { const v = 110 + r * 130; x.strokeStyle = `rgb(${v},${v},${v * .95})`; x.lineWidth = 2.6; for (let k = 0; k < 5; k++) { const g = -Math.PI / 2 + (k - 2) * .35 + (px - 128) * .006; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(g) * 15, py + Math.sin(g) * 15); x.stroke(); } }, 104));
  T.willow = leafTex((x, R) => { for (let i = 0; i < 26; i++) { const X = 14 + i * 9 + R() * 6, L = 150 + R() * 100; for (let y = 0; y < L; y += 6) { const v = 140 + R() * 110; x.fillStyle = `rgb(${v},${v},${v * .85})`; x.save(); x.translate(X + Math.sin(y * .02 + i) * 6, y); x.rotate(R() > .5 ? .5 : -.5); x.beginPath(); x.ellipse(3, 4, 2.1, 7.5, 0, 0, TAU); x.fill(); x.restore(); } } });
  }
  GG.buildLeafAtlas(T);
  T.lotus = leafTex((x, R) => { x.fillStyle = '#c8c8c0'; x.beginPath(); x.arc(128, 128, 118, .2, TAU - .2); x.lineTo(128, 128); x.fill(); x.strokeStyle = '#8a8a80'; x.lineWidth = 3; for (let i = 0; i < 14; i++) { const a = i * TAU / 14; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); x.stroke(); } });
  /* 雪花／塵點／光暈 */
  { const c = cv(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); T.dot = tex(c, { repeat: false }); }
  if (photo) GG.bakeSurfaces(T, q);
  if (GG.freeOrnament) GG.freeOrnament();
  return T;
};

GG.PLAQUE_FONT = '"LXGW WenKai TC","BiauKai","Kaiti TC","KaiTi","Noto Serif TC","Songti TC","PMingLiU",serif';
GG.normalFromHeight = normalMap;
GG.mkTex = tex;
})();
