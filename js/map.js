/* 紫禁城 · map：輿圖（底圖一次繪成；小地圖與全圖共用） */
(function () {
'use strict';
const GG = window.GG, clamp = GG.clamp, PI = Math.PI;
const X0 = -1330, Z0 = -1760, X1 = 620, Z1 = 1700, TAU = PI * 2;
const COL = { pave: '#c9c2b3', city: '#a9a498', grass: '#8a9b63', water: '#5f8b95', stone: '#efeadf', roof: '#dba52e', green: '#4f8a5a', dark: '#4a4f52', gray: '#83807a', wall: '#a5382a', brick: '#7d7567' };
function base(D, k) {
  const c = document.createElement('canvas'); c.width = (X1 - X0) * k; c.height = (Z1 - Z0) * k; const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, -X0 * k, -Z0 * k);
  const box = (a, b, c2, d, f) => { x.fillStyle = f; x.fillRect(a, b, c2 - a, d - b); }, poly = (P, f) => { x.fillStyle = f; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); };
  box(X0, Z0, X1, Z1, COL.city);
  // 城外：胡同四合院、三海與瓊華島
  for (const [a, b, w] of GG.cityLots || []) { const l = a - w / 2 + .8, W = w - 1.6, r = l + W; box(l, b - 32.6, r, b + 32.6, '#b9b3a6'); for (const [p, q, u, v] of [[l + 1, b + 27, r - 1, b + 32], [l + 5, b - 6, r - 5, b + 1.4], [l + 1, b + 6, l + 5.6, b + 16], [r - 5.6, b + 6, r - 1, b + 16], [l + 1, b - 21, l + 5.4, b - 12], [r - 5.4, b - 21, r - 1, b - 12], [l + 1, b - 31.5, r - 1, b - 25.4]]) { box(p, q, u, v, '#8d8a83'); x.fillStyle = 'rgba(40,36,30,.22)'; if (u - p > v - q) x.fillRect(p, (q + v) / 2, u - p, (v - q) / 2); else x.fillRect((p + u) / 2, q, (u - p) / 2, v - q); } }
  for (const P of GG.PARK || []) poly(P, COL.grass); for (const l of GG.LAKES || []) { poly(l.o, COL.water); for (const h of l.h) poly(h, COL.grass); }
  box(-394, -590, 394, 407, COL.pave); GG.mapSouth(box, poly, COL); poly([[-212, -1210], [215.4, -1206], [215, -685.8], [-211, -685.8]], COL.grass); box(-20, -735, 24, -685.8, COL.pave); for (const r of GG.PARKPAVE) box(r[0], r[1], r[2], r[3], COL.pave);
  { x.lineCap = 'butt'; x.lineJoin = 'round'; const S = GG.MAPL || [], ln = (P, w, f) => { x.strokeStyle = f; x.lineWidth = w; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); }, disc = (a, b, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }; if (S.length) { disc(-653.5, -646, 40.5, COL.brick); disc(-653.5, -646, 38, COL.pave); box(-652.5, -986, -613.5, -947, COL.wall); box(-649, -982, -617, -951, COL.stone); }
    for (const [P, w, k, br] of S) { if (br) ln(P, w + 1.6, 'rgba(60,44,24,.45)'); ln(P, w, k === 'wall' ? COL.wall : k === 'pave' ? COL.pave : COL.stone); } if (S.length) { disc(-633, -966.6, 9, '#fffdf6'); disc(-633, -966.6, 3.2, '#d9d2c2'); disc(-671, -279, 8, COL.roof); } }
  for (const b of D.city) if (b[6] && !(b[1] > -1216 && b[1] < -655 && b[0] > -216 && b[0] < 218)) { x.save(); x.translate(b[0], b[1]); x.rotate((b[4] || 0) * PI / 180); x.fillStyle = COL.roof; x.fillRect(-b[2] / 2, -b[3] / 2, b[2], b[3]); x.restore(); }
  for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(66,88,48,${.09})`; x.beginPath(); x.ellipse(2, -850, 200 - i * 17, 95 - i * 9, 0, 0, TAU); x.fill(); }
  x.lineCap = 'round'; x.lineJoin = 'round'; for (const p of GG.hillPaths) { x.strokeStyle = COL.stone; x.lineWidth = 4; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke(); }
  for (const g of D.grass) if (g[2].every(p => p[1] > -684)) poly(g[2], COL.grass); for (const P of D.water.concat(GG.MOAT, GG.SOUTHW)) poly(P, COL.water);
  // 中軸御路與三臺
  box(-1.7, 280, 1.7, 744, COL.stone); for (const r of GG.MAPBOX || []) box(r[1], r[2], r[3], r[4], COL[r[0]] || r[0]); box(-1.7, -204, 1.7, 230, COL.stone); box(-1.7, -684, 1.7, -400, COL.stone); for (const [a, b, c2, d] of [[-64, -34, 64, 40], [-43, -160, 43, 80], [-60, -152, 60, -98], [-30, -402, 30, -206], [-34, 200, 34, 232]]) box(a, b, c2, d, COL.stone);
  // 牆
  for (const [a, b, w, d] of D.w) { const p = Math.max(w, 1.7) / 2, q = Math.max(d, 1.7) / 2; box(a - p, b - q, a + p, b + q, COL.wall); }
  x.lineCap = 'butt'; x.strokeStyle = COL.wall; D.s.forEach((s, i) => { if (GG.NOWALL && GG.NOWALL.has(i)) return; x.lineWidth = Math.max(1.7, s[5] || 0); x.beginPath(); x.moveTo(s[0], s[1]); x.lineTo(s[2], s[3]); x.stroke(); });
  { const { W, E } = GG.WALL, zn = q => GG.wallZ('N', q), zs = q => GG.wallZ('S', q), ring = (e, w, f) => { x.strokeStyle = f; x.lineWidth = w; x.beginPath(); x.moveTo(W - e, zn(W) - e); x.lineTo(E + e, zn(E) - e); x.lineTo(E + e, zs(E) + e); x.lineTo(W - e, zs(W) + e); x.closePath(); x.stroke(); };
    ring(0, 8.6, COL.brick); box(-26, GG.WALL.N - 5.5, 26, GG.WALL.N + 23, COL.brick); box(E - 23, 230.2, E + 5.5, 282.2, COL.brick); box(W - 5.5, 230.2, W + 23.5, 282.2, COL.brick); for (const [a, b, q, r] of GG.TOWERS) { const X = a > 0 ? E : W, Z = b > 0 ? zs(X) : zn(X); box(Math.min(X + a * 4.8, X - a * 20), Math.min(Z + b * 4.8, Z - b * 20), Math.max(X + a * 4.8, X - a * 20), Math.max(Z + b * 4.8, Z - b * 20), COL.brick); }
    ring(3.9, 1, '#e9e1cf'); }
  // 屋頂：依實際建成的位置、大小與瓦色
  const TC = { Y: COL.roof, G: COL.green, X: COL.gray, K: COL.dark, N: '#2f468c', B: '#3a6aa6', T: '#4c9896', E: '#3d8f72', C: '#4793a0', V: '#7a7182', P: '#6a5090', GD: '#e8bf62' };
  for (const [bx, bz, w, d, v, t, r, k] of GG.PLAN || []) { const a = bx - w / 2, b = bz - d / 2, e = r ? Math.min(1.3, Math.min(w, d) * .14) : 0; x.fillStyle = TC[r || t] || COL.roof; x.fillRect(a, b, w, d); if (e) { x.fillStyle = TC[t] || COL.roof; x.fillRect(a + e, b + e, w - 2 * e, d - 2 * e); }
    x.fillStyle = 'rgba(50,24,0,.24)'; if (k === 'cuanjian') { poly([[a, b + d], [bx, bz], [a + w, b + d]], 'rgba(50,24,0,.24)'); poly([[a + w, b], [bx, bz], [a + w, b + d]], 'rgba(50,24,0,.14)'); } else if (v) x.fillRect(bx, b, w / 2, d); else x.fillRect(a, bz, w, d / 2); x.strokeStyle = 'rgba(60,30,5,.55)'; x.lineWidth = .4; x.strokeRect(a, b, w, d); }
  for (const [, , a, b] of GG.TOWERS) { x.fillStyle = COL.roof; x.fillRect(a - 9, b - 4, 18, 8); x.fillRect(a - 4, b - 9, 8, 18); }
  return c;
}
GG.Map = class {
  constructor(D) { this.k = 1.5; this.b = base(D, this.k); this.L = GG.PLACES; this.cv = document.getElementById('mapc'); this.x = this.cv.getContext('2d'); this.m = document.querySelector('#mini canvas'); this.mx = this.m.getContext('2d'); this.open = false; this.bind(); }
  blit(x, w, h, cx, cz, s) { const k = this.k; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = COL.city; x.fillRect(0, 0, w, h); const sx = (cx - X0) * k - w / 2 / s * k, sy = (cz - Z0) * k - h / 2 / s * k; x.imageSmoothingQuality = 'high'; x.drawImage(this.b, sx, sy, w / s * k, h / s * k, 0, 0, w, h); }
  arrow(x, px, py, yaw, r) { x.save(); x.translate(px, py); x.rotate(-yaw); const g = x.createRadialGradient(0, 0, 0, 0, 0, r * 4.4); g.addColorStop(0, 'rgba(255,250,235,.75)'); g.addColorStop(1, 'rgba(255,250,235,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r * 4.4, -PI / 2 - .55, -PI / 2 + .55); x.fill(); x.fillStyle = '#b3271e'; x.strokeStyle = '#fff'; x.lineWidth = r * .28; x.beginPath(); x.moveTo(0, -r * 1.25); x.lineTo(r * .85, r); x.lineTo(0, r * .5); x.lineTo(-r * .85, r); x.closePath(); x.stroke(); x.fill(); x.restore(); }
  mini(p, yaw, fly) { const w = this.m.width, s = fly ? .56 : 1.05; this.blit(this.mx, w, w, p.x, p.z, s); this.arrow(this.mx, w / 2, w / 2, yaw, 13); this.mx.fillStyle = '#5f150e'; this.mx.font = '700 24px sans-serif'; this.mx.textAlign = 'center'; this.mx.strokeStyle = 'rgba(255,255,255,.8)'; this.mx.lineWidth = 5; this.mx.strokeText('北', w / 2, 28); this.mx.fillText('北', w / 2, 28); }
  area() { const n = innerWidth <= 820; return { l: 0, t: 62, r: n ? innerWidth : innerWidth - 264, b: n ? innerHeight - 66 : innerHeight }; }
  show(p, yaw) { this.p = p; this.yaw = yaw; this.open = true; const d = Math.min(2, devicePixelRatio || 1); this.d = d; this.cv.width = innerWidth * d; this.cv.height = innerHeight * d; const a = this.area(); if (!this.s || this.w !== innerWidth) { this.w = innerWidth; this.s = Math.max(.42, Math.min((a.r - a.l) / 800, (a.b - a.t) / 1010)); this.cx = 0; this.cz = -90; if (this.s < .55) { this.s = .8; this.cx = p.x; this.cz = p.z; } } this.draw(); }
  to(x, z) { const a = this.area(); return [(a.l + a.r) / 2 + (x - this.cx) * this.s, (a.t + a.b) / 2 + (z - this.cz) * this.s]; }
  from(px, py) { const a = this.area(); return [this.cx + (px - (a.l + a.r) / 2) / this.s, this.cz + (py - (a.t + a.b) / 2) / this.s]; }
  draw() {
    if (!this.open) return; const x = this.x, d = this.d, w = innerWidth, h = innerHeight, a = this.area(), s = this.s; const mx = this.cx + (w / 2 - (a.l + a.r) / 2) / s, mz = this.cz + (h / 2 - (a.t + a.b) / 2) / s; this.blit(x, w * d, h * d, mx, mz, s * d); x.setTransform(d, 0, 0, d, 0, 0); const used = [];
    const fs = clamp(12 + s * 3, 14, 19); x.textAlign = 'center'; x.textBaseline = 'middle'; const put = (n, px, py, f, col, bg) => { x.font = f; const tw = x.measureText(n).width + 14, th = fs + 9, r = [px - tw / 2, py - th / 2, px + tw / 2, py + th / 2]; if (px < -60 || py < 40 || px > w + 60 || py > h + 20) return null; if (used.some(u => r[0] < u[2] + 2 && r[2] > u[0] - 2 && r[1] < u[3] + 1 && r[3] > u[1] - 1)) return null; used.push(r); if (bg) { x.fillStyle = bg; x.fillRect(r[0], r[1], tw, th); } x.fillStyle = col; if (!bg) { x.lineWidth = 3; x.strokeStyle = 'rgba(255,250,238,.85)'; x.strokeText(n, px, py + 1); } x.fillText(n, px, py + 1); return r; };
    this.hit = []; const pr = ['太和殿', '午門', '乾清宮', '御花園', '景山萬春亭', '神武門', '太和門', '角樓', '皇極殿', '養心殿', '天安門', '太廟', '社稷壇', '文華殿', '武英殿', '東華門', '西華門', '保和殿', '中和殿', '慈寧宮', '南三所', '東六宮', '西六宮'];
    const L = this.L.slice().sort((p, q) => (pr.indexOf(p.name) + 99 * (pr.indexOf(p.name) < 0)) - (pr.indexOf(q.name) + 99 * (pr.indexOf(q.name) < 0))); for (const p of L) { const [px, py] = this.to(p.x, p.z), r = put(p.name, px, py, `700 ${fs}px "LXGW WenKai TC",serif`, p === this.sel ? '#3d1206' : '#f7d77c', p === this.sel ? '#f3b92b' : '#16356a'); if (r) this.hit.push([r, p]); else if (px > 0 && py > 0 && px < w && py < h) { x.fillStyle = '#16356a'; x.beginPath(); x.arc(px, py, 5, 0, TAU); x.fill(); x.strokeStyle = '#f7d77c'; x.lineWidth = 1.5; x.stroke(); this.hit.push([[px - 14, py - 14, px + 14, py + 14], p]); } }
    if (s > 1.7) for (const l of this.sm || (this.sm = GG.buildLabels().filter(l => !l.p).sort((p, q) => q.a - p.a))) { const [px, py] = this.to(l.x, l.z); put(l.n, px, py, `400 14px "PingFang TC","Noto Sans TC",sans-serif`, '#3a1c10'); }
    if (this.marks) for (const m of this.marks()) { const [px, py] = this.to(m[0], m[1]); x.fillStyle = '#b3271e'; x.beginPath(); x.arc(px, py, 6, 0, TAU); x.fill(); }
    const [ax, ay] = this.to(this.p.x, this.p.z); this.arrow(x, clamp(ax, 14, a.r - 14), clamp(ay, 76, a.b - 14), this.yaw, 10);
  }
  zoom(f, px, py) { const [x, z] = this.from(px, py); this.s = clamp(this.s * f, .35, 7); const [q, r] = this.from(px, py); this.cx += x - q; this.cz += z - r; this.lim(); this.draw(); }
  lim() { this.cx = clamp(this.cx, -1230, 520); this.cz = clamp(this.cz, -1690, 1640); }
  bind() {
    const c = this.cv, P = new Map(); let mv = 0, pd = 0; c.addEventListener('pointerdown', e => { try { c.setPointerCapture(e.pointerId); } catch (q) { /* 無 */ } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) mv = 0; pd = 0; c.style.cursor = 'grabbing'; });
    c.addEventListener('pointermove', e => { const o = P.get(e.pointerId); if (!o) { const h = this.at(e.clientX, e.clientY); c.style.cursor = h ? 'pointer' : 'grab'; return; } const dx = e.clientX - o[0], dy = e.clientY - o[1]; P.set(e.pointerId, [e.clientX, e.clientY]); mv += Math.abs(dx) + Math.abs(dy); if (P.size === 1) { if (mv > 6) { this.cx -= dx / this.s; this.cz -= dy / this.s; this.lim(); this.draw(); } } else { const v = [...P.values()], l = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); if (pd) this.zoom(l / pd, (v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2); pd = l; mv = 99; } });
    const up = e => { if (!P.delete(e.pointerId)) return; pd = 0; c.style.cursor = 'grab'; if (e.type === 'pointerup' && !P.size && mv <= 6) { const h = this.at(e.clientX, e.clientY); if (h) this.onPlace && this.onPlace(h); else { const q = this.from(e.clientX, e.clientY); this.onPoint && this.onPoint(q[0], q[1]); } } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); }, { passive: false });
  }
  at(x, y) { const h = (this.hit || []).find(q => x > q[0][0] && x < q[0][2] && y > q[0][1] && y < q[0][3]); return h && h[1]; }
};
})();
