/* 紫禁城 · player：碰撞、步行、飛覽、導覽鏡頭、輸入 */
(function () {
'use strict';
const GG = window.GG, clamp = GG.clamp, lerp = GG.lerp, PH = GG.PH, S = 8;
/* ---------- 物理查詢 ---------- */
class Phys {
  constructor(holes) {
    this.g = new Map(); const put = (k, o, a, b, c, d) => { for (let i = Math.floor(a / S); i <= Math.floor(c / S); i++) for (let j = Math.floor(b / S); j <= Math.floor(d / S); j++) { const q = i * 4096 + j; let e = this.g.get(q); if (!e) this.g.set(q, e = { b: [], f: [], r: [], s: [], a: [] }); e[k].push(o); } }; this.put = put;
    for (const b of PH.boxes) put('b', b, b[0] - .5, b[1] - .5, b[2] + .5, b[3] + .5); for (const f of PH.floors) put('f', f, f[0], f[1], f[2], f[3]); for (const r of PH.ramps) put('r', r, r[0], r[1], r[2], r[3]);
    for (const s of PH.segs) put('s', s, Math.min(s[0], s[2]) - .8, Math.min(s[1], s[3]) - .8, Math.max(s[0], s[2]) + .8, Math.max(s[1], s[3]) + .8);
    /* 空中實體：牆、臺基、城臺、殿身（柱子、樹幹這類細物不算），加上屋頂與民宅 */
    for (const b of PH.boxes) if ((b[2] - b[0] > 1.1 || b[3] - b[1] > 1.1) && b[5] - b[4] > 1.4) put('a', b, b[0] - .5, b[1] - .5, b[2] + .5, b[3] + .5);
    for (const s of PH.segs) if (s[6] - s[5] > 1.8) { const v = [Math.min(s[0], s[2]), Math.min(s[1], s[3]), Math.max(s[0], s[2]), Math.max(s[1], s[3]), s[5], s[6]]; v.s = s; put('a', v, v[0] - 1, v[1] - 1, v[2] + 1, v[3] + 1); }
    for (const v of GG.AIR) put('a', v, v[0] - .5, v[1] - .5, v[2] + .5, v[3] + .5);
    this.holes = holes.map(P => { const xs = P.map(p => p[0]), zs = P.map(p => p[1]); return [P, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; }); this.R = .32;
  }
  cell(x, z) { return this.g.get(Math.floor(x / S) * 4096 + Math.floor(z / S)); }
  water(x, z) { for (const h of this.holes) if (x > h[1] && x < h[3] && z > h[2] && z < h[4] && GG.inPoly(h[0], x, z)) return true; return false; }
  ground(x, z, feet, step) {
    let g = GG.hill(x, z); const lim = feet + (step || .55), c = this.cell(x, z); let on = 0; if (c) {
      for (const f of c.f) if (f[4] > g && f[4] <= lim && x >= f[0] && x <= f[2] && z >= f[1] && z <= f[3]) { g = f[4]; on = 1; }
      for (const r of c.r) if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) { const dx = r[7] - r[4], dz = r[8] - r[5], t = clamp(((x - r[4]) * dx + (z - r[5]) * dz) / (dx * dx + dz * dz), 0, 1), h = lerp(r[6], r[9], t); if (h > g && h <= lim + .1) { g = h; on = 1; } } }
    if (!on && g < .01 && this.water(x, z)) return -99; return g;
  }
  /* 推出碰撞體；p={x,z} */
  push(p, feet) {
    const R = this.R; let hit = false; for (let k = 0; k < 4; k++) { const c = this.cell(p.x, p.z); if (!c) return hit; let any = false;
      for (const b of c.b) { if (b[4] > feet + 1.65 || b[5] < feet + .5) continue; const qx = clamp(p.x, b[0], b[2]), qz = clamp(p.z, b[1], b[3]), dx = p.x - qx, dz = p.z - qz, d = dx * dx + dz * dz; if (d >= R * R) continue; any = hit = true; if (d > 1e-9) { const l = Math.sqrt(d); p.x = qx + dx / l * R * 1.001; p.z = qz + dz / l * R * 1.001; } else { const e = [p.x - b[0], b[2] - p.x, p.z - b[1], b[3] - p.z], m = Math.min(...e), i = e.indexOf(m); if (i === 0) p.x = b[0] - R; else if (i === 1) p.x = b[2] + R; else if (i === 2) p.z = b[1] - R; else p.z = b[3] + R; } }
      for (const s of c.s) { if (s[5] > feet + 1.4 || s[6] < feet + .5) continue; const dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((p.x - s[0]) * dx + (p.z - s[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), qx = s[0] + dx * t, qz = s[1] + dz * t, ex = p.x - qx, ez = p.z - qz, r = R + s[4], d = ex * ex + ez * ez; if (d >= r * r) continue; any = hit = true; const l = Math.sqrt(d) || 1e-4; if (d > 1e-9) { p.x = qx + ex / l * r * 1.001; p.z = qz + ez / l * r * 1.001; } else { p.x += r; } }
      if (!any) break; } return hit;
  }
  /* 實體 v 在 (x,z) 的頂高；不在範圍內為 -1 */
  vtop(v, x, z) {
    if (x < v[0] - .45 || x > v[2] + .45 || z < v[1] - .45 || z > v[3] + .45) return -1; const T = v[6]; if (T) { const i = Math.round((x - v[9]) / 1.5), j = Math.round((z - v[10]) / 1.5); if (i < 0 || j < 0 || i >= v[7] || j >= v[8]) return -1; const h = T[j * v[7] + i]; return h < 0 ? -1 : h + v[11]; }
    if (v.s) { const s = v.s, dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) > s[4] + .45) return -1; } return v[5];
  }
  /* 含高度 y 的實體一路往上疊到多高（殿身、斗栱、屋頂相接）；沒有則 -1 */
  stack(x, z, y) { const c = this.cell(x, z); if (!c || !c.a.length) return -1; let t = -1; for (let k = 0; k < 8; k++) { let m = t; for (const v of c.a) { if (t < 0 ? y < v[4] - .35 : v[4] > t + 3) continue; const h = this.vtop(v, x, z); if (h > (t < 0 ? y - .9 : t) && h > m) m = h; } if (m === t) break; t = m; } return t; }
  /* 腳下最高的頂面；頭上最低的底面（屋簷、門洞） */
  below(x, z, y) { const c = this.cell(x, z); let m = -1; if (c) for (const v of c.a) { const h = this.vtop(v, x, z); if (h > m && h <= y + .2) m = h; } return m; }
  above(x, z, y) { const c = this.cell(x, z); let m = 1e9; if (c) for (const v of c.a) if (v[4] > y + .3 && v[4] < m && this.vtop(v, x, z) >= 0) m = v[4]; return m; }
  /* 眼睛四周最近的實體有多遠（至多 1.2 公尺）；近平面據此推遠，遠處的薄層才穩得住 */
  clear(x, z, eye) {
    let m = 1.2; const C = new Set(); for (const i of [-1.2, 1.2]) for (const j of [-1.2, 1.2]) { const c = this.cell(x + i, z + j); if (c) C.add(c); }
    for (const c of C) { for (const b of c.b) if (b[4] < eye + 1 && b[5] > eye - 1) m = Math.min(m, Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3])));
      for (const s of c.s) if (s[5] < eye + 1 && s[6] > eye - 1) { const dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); m = Math.min(m, Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) - s[4]); } } return Math.max(0, m);
  }
  /* 前進一步：回傳新腳高；失敗回傳 null */
  step(p, dx, dz, feet) { const x = p.x, z = p.z; p.x += dx; p.z += dz; this.push(p, feet); let g = this.ground(p.x, p.z, feet); if (g < -50 || g < feet - 30) { p.x = x; p.z = z; return null; } return g; }
  sight(x, y, z) { const c = this.cell(x, z); if (y < GG.hill(x, z) + .3) return false; if (c) for (const b of c.b) if (x > b[0] - .2 && x < b[2] + .2 && z > b[1] - .2 && z < b[3] + .2 && y > b[4] && y < b[5] + .2) return false; return true; }
}
GG.Phys = Phys;

/* ---------- 遊客 ---------- */
const EYE = 1.62;
/* 步行可到的範圍：宮城內外、景山、太廟與社稷壇、天安門前，再沿千步廊到大清門 */
GG.walkX = z => z < 479 ? [-457, 457] : z < 745 ? [-436.6, 384.8] : z < 966 ? [-436.6, 375.8] : z < 1018 ? [-436.6, 176.4] : z < 1092 ? [-176.4, 176.4] : z < 1656 ? [-39.8, 39.8] : [-42.4, 42.4];
GG.inWalk = (x, z, m) => { m = m || 0; if (z < -1207 + m || z > 1712 - m) return false; const w = GG.walkX(z); return x > w[0] + m && x < w[1] - m; };
GG.Player = class {
  constructor(cam, phys, dom) {
    this.cam = cam; this.ph = phys; this.dom = dom; this.pos = new THREE.Vector3(0, 0, 470); this.yaw = 0; this.pitch = .04; this.vel = new THREE.Vector3(); this.vy = 0; this.mode = 'walk'; this.keys = {}; this.joy = { x: 0, y: 0 }; this.lift = 0; this.alt = null; this.through = false; this.run = false; this.air = false; this.eye = EYE; this.bob = 0; this.fov = 62; this.sens = 1; this.enabled = false; this.level = true; this.stepCb = null; this.tween = null; this.vy = 0; this.sy = 0; this.lookV = { x: 0, y: 0 }; this.bind();
  }
  bind() {
    const d = this.dom, k = this.keys, typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    addEventListener('keydown', e => { if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; k[e.code] = 1; if (!e.repeat && /^(KeyW|ArrowUp)$/.test(e.code)) { const t = performance.now(); this.dash = t - (this.tapW || -1e9) < 300; this.tapW = t; } if (this.enabled && /^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (this.onKey && !e.repeat) this.onKey(e.code, e); }); addEventListener('keyup', e => { k[e.code] = 0; if (/^(KeyW|ArrowUp)$/.test(e.code)) this.dash = false; }); addEventListener('blur', () => { for (const q in k) k[q] = 0; this.dash = false; });
    let drag = null, moved = 0; const look = (dx, dy, s) => { if (!this.enabled) return; this.yaw -= dx * s * this.sens; this.pitch = clamp(this.pitch - dy * s * this.sens, -1.5, 1.5); if (this.onLook) this.onLook(); };
    d.addEventListener('mousedown', e => { if (e.button) return; drag = [e.clientX, e.clientY]; moved = 0; }); addEventListener('mousemove', e => { if (document.pointerLockElement === d) look(e.movementX, e.movementY, .0021); else if (drag) { const a = e.clientX - drag[0], b = e.clientY - drag[1]; drag = [e.clientX, e.clientY]; moved += Math.abs(a) + Math.abs(b); look(-a, -b, .0032); } });
    addEventListener('mouseup', e => { if (drag && moved < 5 && this.enabled && e.target === d && document.pointerLockElement !== d) { let used = false; if (this.onClick) used = this.onClick(e.clientX, e.clientY); if (!used) this.lock(); } else if (document.pointerLockElement === d && this.onClick) this.onClick(innerWidth / 2, innerHeight / 2); drag = null; });
    d.addEventListener('wheel', e => { e.preventDefault(); if (this.mode === 'fly') this.flyK = clamp((this.flyK || 1) * (e.deltaY < 0 ? 1.15 : .87), .2, 5); else this.fov = clamp(this.fov + Math.sign(e.deltaY) * 3, 28, 78); }, { passive: false }); d.addEventListener('contextmenu', e => e.preventDefault());
    // 觸控：左半搖桿、右半環視
    const T = {}; const joy = (id, x, y) => { const t = T[id], dx = x - t.x, dy = y - t.y, l = Math.hypot(dx, dy), m = 56, q = Math.min(1, l / m); this.joy.x = l ? dx / l * q : 0; this.joy.y = l ? dy / l * q : 0; if (this.onJoy) this.onJoy(t.x, t.y, this.joy.x * m, this.joy.y * m); };
    d.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) { const left = t.clientX < innerWidth * .42 && t.clientY > innerHeight * .35 && !Object.values(T).some(q => q.j); T[t.identifier] = { j: left, x: t.clientX, y: t.clientY, px: t.clientX, py: t.clientY, m: 0, t: performance.now() }; if (left) joy(t.identifier, t.clientX, t.clientY); } }, { passive: false });
    d.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { const q = T[t.identifier]; if (!q) continue; q.m += Math.abs(t.clientX - q.px) + Math.abs(t.clientY - q.py); if (q.j) joy(t.identifier, t.clientX, t.clientY); else look(t.clientX - q.px, t.clientY - q.py, .0046);   /* 與鎖定滑鼠一致：往哪滑就看哪 */ q.px = t.clientX; q.py = t.clientY; } }, { passive: false });
    const end = e => { for (const t of e.changedTouches) { const q = T[t.identifier]; if (!q) continue; if (q.j) { this.joy.x = this.joy.y = 0; if (this.onJoy) this.onJoy(null); } if (q.m < 9 && performance.now() - q.t < 320 && this.onClick) this.onClick(t.clientX, t.clientY); delete T[t.identifier]; } }; d.addEventListener('touchend', end); d.addEventListener('touchcancel', end);
  }
  lock() { if (this.noLock || !this.dom.requestPointerLock || matchMedia('(pointer:coarse)').matches) return; try { const p = this.dom.requestPointerLock(); if (p && p.catch) p.catch(() => { this.noLock = true; }); } catch (e) { this.noLock = true; } }
  unlock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* 無 */ } }
  place(x, z, yaw, y, pitch) { this.alt = null; this.out = this.bk = 0; this.pos.set(x, y === undefined ? this.settle(x, z) : y, z); if (yaw !== undefined) this.yaw = yaw; this.pitch = pitch === undefined ? .03 : pitch; this.vel.set(0, 0, 0); this.vy = 0; this.tween = null; }
  settle(x, z) { return Math.max(0, this.ph.ground(x, z, 60, 0)); }
  /* 平滑飛往 */
  glide(to, yaw, pitch, dur, done) { const p = this.cam.position.clone(); let dy = yaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const d = p.distanceTo(to); this.tween = { a: p, b: to.clone(), y0: this.yaw, dy, p0: this.pitch, p1: pitch, t: 0, d: dur || clamp(d / 60, 1.6, 6), arc: clamp(d * .22, 0, 90), done }; }
  /* 飛覽一步。alt 是使用者要的高度：前方有屋頂、高牆就先升上去越過，過了再緩緩落回；
     從簷下或門洞進去時頭上有頂，改為貼著牆走，不穿牆也不穿頂 */
  fly(dt) {
    const p = this.pos, v = this.vel, ph = this.ph, base = (x, z) => Math.max(1.2, GG.hill(x, z) + 1.5), lim = () => { p.x = clamp(p.x, -1500, 1500); p.z = clamp(p.z, -2700, 1750); }; if (this.alt == null) this.alt = p.y;
    const held = Math.abs(p.y - this.alt) > .02; { if (v.y > .5 && this.alt < p.y) this.alt = p.y; const w = this.alt + v.y * dt; this.alt = clamp(held && v.y < 0 ? Math.max(w, Math.min(this.alt, p.y - 8)) : w, 1.2, 620); } const dx = v.x * dt, dz = v.z * dt, hs = Math.hypot(v.x, v.z);
    if (this.through || this.free) { p.x += dx; p.z += dz; lim(); this.alt = Math.max(this.alt, base(p.x, p.z)); p.y = this.alt; return; }
    const n = Math.max(1, Math.ceil(hs * dt / .3)), roof = ph.above(p.x, p.z, p.y);
    if (this.out) { p.y += Math.min(46, 8 + (this.out - p.y) * 5) * dt; this.alt = p.y; if (p.y >= this.out - .1) this.out = 0; return; } // 正穿出屋頂
    if (roof < 1e8) {
      const px = p.x, pz = p.z; for (let i = 0; i < n; i++) { p.x += dx / n; p.z += dz / n; ph.push(p, p.y - 1.2); } lim();
      const r2 = Math.min(roof, ph.above(p.x, p.z, p.y)) - .5; let g = Math.max(base(p.x, p.z), ph.below(p.x, p.z, p.y) + 1.3); if (hs > .5 && Math.hypot(p.x - px, p.z - pz) < hs * dt * .4) { const t = ph.stack(p.x + v.x / hs * .7, p.z + v.z / hs * .7, p.y - .9) + 1.35; if (t <= r2) g = Math.max(g, t); } // 擋路的是欄杆、矮牆就抬高跨過
      const y = g > r2 ? (g + r2) / 2 : clamp(this.alt, g, r2); p.y += clamp(y - p.y, -9 * dt, 9 * dt); if (this.alt > r2) { this.alt = r2; this.upT = v.y > .5 ? (this.upT || 0) + dt : 0; if (this.upT > .55) { this.upT = 0; const t = ph.stack(p.x, p.z, roof + .5); if (t >= 0) this.out = t + 1.6; } } else this.upT = 0; return; } // 貼著天花仍按住上升：從屋頂穿出去
    /* 沿行進方向每公尺探一步，看到 1.6 秒之後。前方頭上有頂就一直探到穿出為止：兩頭相通的門洞照飛，裡面是死路的殿堂就從屋頂越過 */
    let need = this.bk || -1; this.bk = 0; const up = t => { if (t >= 0 && t + 1.3 > need) need = t + 1.3; };
    if (hs > .3) { const D = clamp(hs * 1.6, 3, 48), ux = v.x / hs, uz = v.z / hs, low = this.alt < p.y - .5; for (let l = 0; l < 80; l++) { const x = p.x + ux * l, z = p.z + uz * l, t = ph.stack(x, z, p.y); if (l > D) { if (t >= 0) { up(t); break; } if (ph.above(x, z, p.y) > 1e8) break; continue; } up(t); if (low) { const q = ph.stack(x, z, this.alt); if (q >= 0 && q + 1.3 <= p.y + .3) up(q); } if (l < hs * .5 + 1) up(ph.below(x, z, p.y)); } }
    else { const t = ph.stack(p.x, p.z, p.y); up(t < 0 ? ph.below(p.x, p.z, p.y) : t); }
    const goal = Math.max(this.alt, need, base(p.x, p.z)); if (!held && goal <= this.alt + .001) p.y = this.alt; else if (goal > p.y) p.y = Math.min(goal, p.y + Math.min(3 + (goal - p.y) * 4, Math.max(15, hs * 1.5)) * dt); else p.y = Math.max(goal, p.y - Math.min(1.6 + (p.y - goal) * .55, 9) * dt);
    if (this.alt < p.y - 40) this.alt = p.y - 40; const inside = ph.stack(p.x, p.z, p.y) >= 0; for (let i = 0; i < n; i++) { const a = dx / n, b = dz / n, ok = (x, z) => inside || ph.stack(x, z, p.y) < 0; if (ok(p.x + a, p.z + b)) { p.x += a; p.z += b; } else if (Math.abs(a) > Math.abs(b) * .35 && ok(p.x + a, p.z)) p.x += a; else if (Math.abs(b) > Math.abs(a) * .35 && ok(p.x, p.z + b)) p.z += b; else { this.bk = ph.stack(p.x + a, p.z + b, p.y) + 1.3; break; } } // 擦過牆角時前面沒探到的，下一步補升
    lim();
  }
  update(dt) {
    const c = this.cam, k = this.keys; if (this.tween) { const w = this.tween; w.t += dt / w.d; const t = clamp(w.t, 0, 1), e = t * t * t * (t * (t * 6 - 15) + 10); c.position.lerpVectors(w.a, w.b, e); c.position.y += Math.sin(Math.PI * e) * w.arc; this.yaw = w.y0 + w.dy * e; this.pitch = lerp(w.p0, w.p1, e) - Math.sin(Math.PI * e) * Math.min(.5, w.arc / 140); c.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); if (t >= 1) { this.tween = null; this.alt = null; this.pos.set(w.b.x, w.b.y - EYE, w.b.z); if (this.mode === 'fly') this.pos.y = w.b.y; else { this.pos.y = this.ph.ground(w.b.x, w.b.z, w.b.y - EYE + .8, .8); if (this.pos.y < -50) this.pos.y = w.b.y - EYE; } this.sy = this.pos.y; this.vel.set(0, 0, 0); if (w.done) w.done(); } return; }
    let fx = 0, fz = 0; if (this.enabled) { fx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + this.joy.x; fz = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0) + this.joy.y; const tq = (k.KeyQ ? 1 : 0) - (k.KeyE && this.mode === 'fly' ? 1 : 0); if (tq) this.yaw += tq * dt * 1.6; } const l = Math.hypot(fx, fz); if (l > 1) { fx /= l; fz /= l; }
    /* 飛覽：左右方向跟著視線走；level 為真時抬頭低頭不影響高度，升降只由按鍵控制 */
    const shift = k.ShiftLeft || k.ShiftRight, run = this.run || (this.mode === 'fly' ? this.dash : shift), /* 飛覽時 Shift 是下降，加速改為連按兩下 W */ sn = Math.sin(this.yaw), cs = Math.cos(this.yaw);
    if (this.mode === 'fly') { const sp = (run ? 62 : 24) * (this.flyK || 1) * clamp((this.alt == null ? this.pos.y : this.alt) / 40, .35, 2), cp = this.level ? 1 : Math.cos(this.pitch), sp2 = this.level ? 0 : Math.sin(this.pitch), up = (k.Space || k.KeyR ? 1 : 0) - (shift ? 1 : 0) + this.lift; const vx = (fx * cs + fz * sn * cp) * sp, vz = (-fx * sn + fz * cs * cp) * sp, vy = (-fz * sp2 + up * .8) * sp; const q = 1 - Math.exp(-dt * 3.2); this.vel.x += (vx - this.vel.x) * q; this.vel.y += (vy - this.vel.y) * q; this.vel.z += (vz - this.vel.z) * q; this.fly(dt); const p = this.pos; c.position.copy(p); c.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); return; }
    // 步行
    const sp = run ? 7.2 : 3.1, tx = (fx * cs + fz * sn) * sp, tz = (-fx * sn + fz * cs) * sp, q = 1 - Math.exp(-dt * 11); this.vel.x += (tx - this.vel.x) * q; this.vel.z += (tz - this.vel.z) * q; const p = this.pos, mv = Math.hypot(this.vel.x, this.vel.z) * dt, n = Math.max(1, Math.ceil(mv / .16)); let g = this.ph.ground(p.x, p.z, p.y); if (g < -50) g = 0;
    if (k.Space && !this.air && this.enabled) { this.vy = 4.4; this.air = true; }
    const ox = p.x, oz = p.z; for (let i = 0; i < n; i++) { const r = this.ph.step(p, this.vel.x * dt / n, this.vel.z * dt / n, p.y); if (r !== null) { g = r; if (g > p.y && g <= p.y + .62) { p.y = g; } } } if (!GG.inWalk(p.x, p.z)) { if (GG.inWalk(p.x, oz)) p.z = oz; else if (GG.inWalk(ox, p.z)) p.x = ox; else if (GG.inWalk(ox, oz)) { p.x = ox; p.z = oz; } else { p.z = clamp(p.z, -1207, 1712); const w = GG.walkX(p.z); p.x = clamp(p.x, w[0], w[1]); } }
    if (this.air || g < p.y - .02) { if (!this.air && p.y - g < .5 && this.vy <= 0) { p.y = g; this.vy = 0; } else { this.air = true; this.vy -= 12 * dt; p.y += this.vy * dt; if (p.y <= g) { p.y = g; this.vy = 0; this.air = false; if (this.stepCb) this.stepCb(1.2); } } }
    const dist = Math.hypot(p.x - ox, p.z - oz); if (dist > 1e-4 && !this.air) { this.bob += dist; const st = run ? 1.25 : .72; if (this.bob - (this.lastStep || 0) > st) { this.lastStep = this.bob; if (this.stepCb) this.stepCb(run ? 1 : .6); } }
    this.sy += (p.y - this.sy) * (1 - Math.exp(-dt * 14)); if (Math.abs(this.sy - p.y) > 1.5) this.sy = p.y; const ph = this.bob / (run ? 1.25 : .72) * Math.PI, amp = this.still ? 0 : clamp(Math.hypot(this.vel.x, this.vel.z) / 3, 0, 1) * (run ? .035 : .018); c.position.set(p.x, this.sy + EYE + Math.sin(ph) * amp, p.z); c.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
};
})();
