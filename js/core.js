/* 紫禁城 · core：命名空間、數學、噪聲、幾何批次建造器、實例散佈
   單位：公尺。x 向東、y 向上、z 向南；原點＝太和殿中心地面。 */
(function () {
'use strict';
const GG = window.GG = window.GG || {};

/* ---------- 數學 ---------- */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
GG.clamp = clamp; GG.lerp = lerp; GG.smooth = smooth;

GG.rng = function (seed) {           // mulberry32
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
GG.hash2 = function (x, y) {
  let h = Math.imul((x | 0) ^ 0x27d4eb2d, 0x85ebca6b) ^ Math.imul((y | 0) + 0x165667b1, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
  return (h >>> 0) / 4294967296;
};

/* 可平鋪的 fbm，回傳 Float32Array(w*h)，值域約 0..1 */
GG.tileNoise = function (w, h, cells, oct, seed, gain) {
  gain = gain || 0.5;
  const out = new Float32Array(w * h);
  let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++) {
    const cx = cells << o, cy = Math.max(1, Math.round(cells * h / w)) << o;
    const r = GG.rng(seed * 977 + o * 131 + 7), g = new Float32Array(cx * cy);
    for (let i = 0; i < g.length; i++) g[i] = r();
    for (let y = 0; y < h; y++) {
      const fy = y / h * cy, y0 = Math.floor(fy); let ty = fy - y0; ty = ty * ty * (3 - 2 * ty);
      const ya = (y0 % cy) * cx, yb = ((y0 + 1) % cy) * cx;
      for (let x = 0; x < w; x++) {
        const fx = x / w * cx, x0 = Math.floor(fx); let tx = fx - x0; tx = tx * tx * (3 - 2 * tx);
        const xa = x0 % cx, xb = (x0 + 1) % cx;
        const a = g[ya + xa] + (g[ya + xb] - g[ya + xa]) * tx, b = g[yb + xa] + (g[yb + xb] - g[yb + xa]) * tx;
        out[y * w + x] += (a + (b - a) * ty) * amp;
      }
    }
    sum += amp; amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
};

/* ---------- 顏色（sRGB hex → 線性 0..255） ---------- */
const s2l = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const colCache = new Map();
const C = GG.C = function (hex) {
  let c = colCache.get(hex);
  if (!c) { c = [s2l(hex >> 16 & 255) * 255, s2l(hex >> 8 & 255) * 255, s2l(hex & 255) * 255]; colCache.set(hex, c); }
  return c;
};
GG.mul = (c, k) => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];
GG.mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* 宮殿基本色 */
GG.COL = {
  tileY: 0xe39a26, tileYr: 0xd98a1e, tileG: 0x2f7d4a, tileB: 0x2a5f9e, tileK: 0x34383c, tileGray: 0x82858a, tileGrayR: 0x74777b,
  wall: 0xa84535, wallDk: 0x8a2c20, column: 0x9c231d, wood: 0x8e2a20, woodDk: 0x5c1c16,
  marble: 0xe4ded0, marbleDk: 0xc9c1b0, stone: 0xb7b2a6, brick: 0x8c8b87, brickDk: 0x6f6e6b,
  gold: 0xf0c260, goldDk: 0xc28f35, bronze: 0x5f7a66, bronzeDk: 0x35453d, iron: 0x3a3c3b,
  green: 0x1f6b50, blue: 0x234a8c, plaster: 0xd9cdb8
};

/* ---------- 批次建造器 ---------- */
class Bucket {
  constructor() {
    this.cap = 1024; this.icap = 2048; this.n = 0; this.ni = 0;
    this.pos = new Float32Array(this.cap * 3); this.nor = new Int8Array(this.cap * 4);
    this.uv = new Float32Array(this.cap * 2); this.col = new Uint8Array(this.cap * 4);
    this.idx = new Uint32Array(this.icap);
  }
  need(v, i) {
    if (this.n + v > this.cap) {
      while (this.n + v > this.cap) this.cap = Math.ceil(this.cap * 1.7);
      const g = (T, a, k) => { const b = new T(this.cap * k); b.set(a); return b; };
      this.pos = g(Float32Array, this.pos, 3); this.nor = g(Int8Array, this.nor, 4);
      this.uv = g(Float32Array, this.uv, 2); this.col = g(Uint8Array, this.col, 4);
    }
    if (this.ni + i > this.icap) {
      while (this.ni + i > this.icap) this.icap = Math.ceil(this.icap * 1.7);
      const b = new Uint32Array(this.icap); b.set(this.idx); this.idx = b;
    }
  }
}

/* 銅器、鎏金：以鄰點法線估計凸凹，寫入 uv（x 凸度、y 凹度），供著色器決定磨亮與積鏽 */
function curvUV(b) {
  const n = b.n, K = new Map(), id = new Int32Array(n), P = b.pos, N = b.nor; let m = 0; for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] * 400) + ',' + Math.round(P[i * 3 + 1] * 400) + ',' + Math.round(P[i * 3 + 2] * 400); let q = K.get(k); if (q === undefined) K.set(k, q = m++); id[i] = q; }
  const M = new Float32Array(m * 3), S = new Float32Array(m), W = new Float32Array(m); for (let i = 0; i < n; i++) { const q = id[i] * 3; M[q] += N[i * 4]; M[q + 1] += N[i * 4 + 1]; M[q + 2] += N[i * 4 + 2]; } for (let i = 0; i < m; i++) { const l = Math.hypot(M[i * 3], M[i * 3 + 1], M[i * 3 + 2]) || 1; M[i * 3] /= l; M[i * 3 + 1] /= l; M[i * 3 + 2] /= l; }
  for (let i = 0; i < b.ni; i += 3) for (let e = 0; e < 3; e++) { const a = b.idx[i + e], c = b.idx[i + (e + 1) % 3], dx = P[c * 3] - P[a * 3], dy = P[c * 3 + 1] - P[a * 3 + 1], dz = P[c * 3 + 2] - P[a * 3 + 2], l = Math.hypot(dx, dy, dz); if (l < 1e-4) continue; const A = id[a], B = id[c], w = 1 / Math.max(l, .01); S[A] -= (M[A * 3] * dx + M[A * 3 + 1] * dy + M[A * 3 + 2] * dz) / l * w; W[A] += w; S[B] += (M[B * 3] * dx + M[B * 3 + 1] * dy + M[B * 3 + 2] * dz) / l * w; W[B] += w; }
  for (let i = 0; i < n; i++) { const q = id[i], k = W[q] ? S[q] / W[q] : 0; b.uv[i * 2] = clamp(k * 2.2, 0, 1); b.uv[i * 2 + 1] = clamp(-k * 2.6, 0, 1); }
}
const CAV = { bronze: 1, metal: 1 };

const CHUNK = GG.CHUNK = 120;

class Builder {
  constructor() {
    this.map = new Map();
    this.M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];   // 3x4 列主：m00 m01 m02 tx ...
    this.stack = [];
    this.layer = ''; this.lod = 0; this.sky = 1; this.ck = '0,0';
    this.last = null; this.lastKey = '';
    this.tris = 0;
  }
  /* 以世界座標決定區塊 */
  begin(x, z) { this.ck = Math.floor(x / CHUNK) + ',' + Math.floor(z / CHUNK); this.lastKey = ''; return this; }
  bucket(mat) {
    const key = mat + '|' + this.lod + '|' + this.layer + '|' + this.ck;
    if (key === this.lastKey) return this.last;
    let b = this.map.get(key);
    if (!b) { b = new Bucket(); b.mat = mat; b.lod = this.lod; b.layer = this.layer; b.ck = this.ck; this.map.set(key, b); }
    this.last = b; this.lastKey = key; return b;
  }
  push() { this.stack.push(this.M.slice()); return this; }
  pop() { this.M = this.stack.pop(); return this; }
  move(x, y, z) {
    const m = this.M;
    m[3] += m[0] * x + m[1] * y + m[2] * z; m[7] += m[4] * x + m[5] * y + m[6] * z; m[11] += m[8] * x + m[9] * y + m[10] * z;
    return this;
  }
  mulR(r) { // 右乘 3x3
    const m = this.M, o = m.slice();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
      m[i * 4 + j] = o[i * 4] * r[j] + o[i * 4 + 1] * r[3 + j] + o[i * 4 + 2] * r[6 + j];
    return this;
  }
  rotY(a) { const c = Math.cos(a), s = Math.sin(a); return this.mulR([c, 0, s, 0, 1, 0, -s, 0, c]); }
  rotX(a) { const c = Math.cos(a), s = Math.sin(a); return this.mulR([1, 0, 0, 0, c, -s, 0, s, c]); }
  rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return this.mulR([c, -s, 0, s, c, 0, 0, 0, 1]); }
  scale(x, y, z) { if (y === undefined) y = z = x; return this.mulR([x, 0, 0, 0, y, 0, 0, 0, z]); }
  world(x, y, z) { const m = this.M; return [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]]; }
  matrix4() { const m = this.M; return new THREE.Matrix4().set(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], m[9], m[10], m[11], 0, 0, 0, 1); }
  det() { const m = this.M; return m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]); }

  vert(b, x, y, z, nx, ny, nz, u, v, c, a) {
    const m = this.M, n = b.n++, p = n * 3, q = n * 4;
    b.pos[p] = m[0] * x + m[1] * y + m[2] * z + m[3];
    b.pos[p + 1] = m[4] * x + m[5] * y + m[6] * z + m[7];
    b.pos[p + 2] = m[8] * x + m[9] * y + m[10] * z + m[11];
    let X = m[0] * nx + m[1] * ny + m[2] * nz, Y = m[4] * nx + m[5] * ny + m[6] * nz, Z = m[8] * nx + m[9] * ny + m[10] * nz;
    const l = 127 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1);
    b.nor[q] = X * l; b.nor[q + 1] = Y * l; b.nor[q + 2] = Z * l;
    b.uv[n * 2] = u; b.uv[n * 2 + 1] = v;
    b.col[q] = c[0]; b.col[q + 1] = c[1]; b.col[q + 2] = c[2]; b.col[q + 3] = a * 255;
    return n;
  }
  tri(b, i, j, k) {
    if (this.flip) { const t = j; j = k; k = t; }
    b.idx[b.ni++] = i; b.idx[b.ni++] = j; b.idx[b.ni++] = k; this.tris++;
  }
  /* 四邊形 a b c d 逆時針（正面看） ；uv=[u0,v0,u1,v1]（a=左下 b=右下 c=右上 d=左上） */
  quad(mat, a, b, c, d, uv, col, sky) {
    const k = this.bucket(mat); k.need(4, 6);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-12) { const wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]; nx = uy * wz - uz * wy; ny = uz * wx - ux * wz; nz = ux * wy - uy * wx; }
    const s = sky === undefined ? this.sky : sky, S = Array.isArray(s) ? s : [s, s, s, s], q = uv.length > 4; // uv 後四數：各角自帶的 v，梯形牆面用
    const i = this.vert(k, a[0], a[1], a[2], nx, ny, nz, uv[0], q ? uv[4] : uv[1], col, S[0]);
    this.vert(k, b[0], b[1], b[2], nx, ny, nz, uv[2], q ? uv[5] : uv[1], col, S[1]);
    this.vert(k, c[0], c[1], c[2], nx, ny, nz, uv[2], q ? uv[6] : uv[3], col, S[2]);
    this.vert(k, d[0], d[1], d[2], nx, ny, nz, uv[0], q ? uv[7] : uv[3], col, S[3]);
    this.tri(k, i, i + 1, i + 2); this.tri(k, i, i + 2, i + 3);
  }
  /* 立方體，faces：字串含 t b n s e w（s=+z 前） */
  box(mat, x0, y0, z0, x1, y1, z1, col, o) {
    o = o || {}; const f = o.f || 'tbnsew', u = o.uv || 1, sk = o.sky === undefined ? this.sky : o.sky;
    const w = (x1 - x0) * u, h = (y1 - y0) * u, d = (z1 - z0) * u, ox = (o.ox || 0), full = o.full;
    const R = full ? (a, b) => full : (a, b) => [ox, 0, ox + a, b];
    const V = full ? () => full : (a, b) => [ox, y0 * u, ox + a, y0 * u + b];
    if (f.indexOf('s') >= 0) this.quad(mat, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], V(w, h), col, sk);
    if (f.indexOf('n') >= 0) this.quad(mat, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], V(w, h), col, sk);
    if (f.indexOf('e') >= 0) this.quad(mat, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], V(d, h), col, sk);
    if (f.indexOf('w') >= 0) this.quad(mat, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], V(d, h), col, sk);
    if (f.indexOf('t') >= 0) this.quad(mat, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], R(w, d), col, sk);
    if (f.indexOf('b') >= 0) this.quad(mat, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], R(w, d), col, sk);
  }
  /* 參數曲面網格；fn(i/nu, j/nv, p) 寫入 p=[x,y,z,u,v,sky]；法線以差分求得 */
  grid(mat, nu, nv, fn, col, rev) {
    const W = nu + 1, H = nv + 1, P = new Float32Array(W * H * 6), p = [0, 0, 0, 0, 0, this.sky];
    for (let j = 0, q = 0; j < H; j++) for (let i = 0; i < W; i++, q += 6) {
      p[5] = this.sky; fn(i / nu, j / nv, p);
      P[q] = p[0]; P[q + 1] = p[1]; P[q + 2] = p[2]; P[q + 3] = p[3]; P[q + 4] = p[4]; P[q + 5] = p[5];
    }
    const b = this.bucket(mat); b.need(W * H, nu * nv * 6);
    const base = b.n, sg = rev ? -1 : 1;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const il = Math.max(0, i - 1), ir = Math.min(nu, i + 1), jl = Math.max(0, j - 1), jr = Math.min(nv, j + 1);
      let a = (j * W + ir) * 6, c = (j * W + il) * 6, d = (jr * W + i) * 6, e = (jl * W + i) * 6;
      let ux = P[a] - P[c], uy = P[a + 1] - P[c + 1], uz = P[a + 2] - P[c + 2], vx = P[d] - P[e], vy = P[d + 1] - P[e + 1], vz = P[d + 2] - P[e + 2];
      if (ux * ux + uy * uy + uz * uz < 1e-10) { // 收斂成一點的邊：改用下一列
        const jj = j > 0 ? j - 1 : j + 1; a = (jj * W + ir) * 6; c = (jj * W + il) * 6; ux = P[a] - P[c]; uy = P[a + 1] - P[c + 1]; uz = P[a + 2] - P[c + 2];
      }
      const q = (j * W + i) * 6;
      this.vert(b, P[q], P[q + 1], P[q + 2], sg * (uy * vz - uz * vy), sg * (uz * vx - ux * vz), sg * (ux * vy - uy * vx), P[q + 3], P[q + 4], typeof col === 'function' ? col(i / nu, j / nv) : col, P[q + 5]);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * W + i;
      if (rev) { this.tri(b, a, a + W, a + 1); this.tri(b, a + 1, a + W, a + W + 1); }
      else { this.tri(b, a, a + 1, a + W); this.tri(b, a + 1, a + W + 1, a + W); }
    }
  }
  /* 旋轉體：prof=[[r,y],...] 自下而上 */
  lathe(mat, x, y, z, prof, seg, col, o) {
    o = o || {}; const us = o.us || 1, vs = o.vs || 1, sk = o.sky === undefined ? this.sky : o.sky, sx = o.sx || 1, sz = o.sz || 1, a0 = o.a0 || 0;
    const b = this.bucket(mat), n = prof.length; b.need((seg + 1) * n, seg * (n - 1) * 6);
    const base = b.n; let L = 0;
    for (let j = 0; j < n; j++) {
      const r = prof[j][0], yy = prof[j][1], A = prof[Math.max(0, j - 1)], B = prof[Math.min(n - 1, j + 1)];
      const dr = B[0] - A[0], dy = B[1] - A[1], c = prof[j][2] || col;
      if (j) L += Math.hypot(r - prof[j - 1][0], yy - prof[j - 1][1]);
      for (let i = 0; i <= seg; i++) {
        const t = a0 + i / seg * Math.PI * 2, ca = Math.cos(t), sa = Math.sin(t);
        this.vert(b, x + r * ca * sx, y + yy, z - r * sa * sz, dy * ca, -dr, -dy * sa, i / seg * us, L * vs, c, sk);
      }
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) {
      const a = base + j * (seg + 1) + i;
      this.tri(b, a, a + 1, a + seg + 1); this.tri(b, a + 1, a + seg + 2, a + seg + 1);
    }
  }
  cyl(mat, x, y0, y1, z, r, seg, col, o) {
    o = o || {}; const r1 = o.r1 === undefined ? r : o.r1;
    const b = this.bucket(mat), sk = o.sky === undefined ? this.sky : o.sky, u0 = o.u0 || 0, u1 = o.u1 === undefined ? 1 : o.u1, v0 = o.v0 || 0, v1 = o.v1 === undefined ? (y1 - y0) : o.v1;
    b.need((seg + 1) * 2, seg * 6); const i0 = b.n, s1 = o.sky1 === undefined ? sk : o.sky1;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      this.vert(b, x + r * c, y0, z - r * s, c, 0, -s, lerp(u0, u1, i / seg), v0, col, sk);
      this.vert(b, x + r1 * c, y1, z - r1 * s, c, 0, -s, lerp(u0, u1, i / seg), v1, col, s1);
    }
    for (let i = 0; i < seg; i++) { const a = i0 + i * 2; this.tri(b, a, a + 2, a + 1); this.tri(b, a + 2, a + 3, a + 1); }
    if (o.cap) this.disc(mat, x, y1, z, r1, seg, col, sk);
  }
  disc(mat, x, y, z, r, seg, col, sky) {
    const b = this.bucket(mat); b.need(seg + 2, seg * 3); const sk = sky === undefined ? this.sky : sky;
    const c = this.vert(b, x, y, z, 0, 1, 0, .5, .5, col, sk);
    for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2; this.vert(b, x + r * Math.cos(t), y, z - r * Math.sin(t), 0, 1, 0, .5 + .5 * Math.cos(t), .5 + .5 * Math.sin(t), col, sk); }
    for (let i = 0; i < seg; i++) this.tri(b, c, c + 1 + i, c + 2 + i);
  }
  /* 沿路徑掃掠剖面。path:[[x,y,z],...]；prof:[[橫向,高度],...]（由右至左繞上去，開口向下） */
  sweep(mat, path, prof, col, o) {
    o = o || {}; const b = this.bucket(mat), n = path.length, m = prof.length, sk = o.sky === undefined ? this.sky : o.sky;
    b.need(n * m * 2 + 2 * m, (n - 1) * (m - 1) * 6 + 6 * m);
    let L = 0; const rows = [];
    for (let i = 0; i < n; i++) {
      const A = path[Math.max(0, i - 1)], B = path[Math.min(n - 1, i + 1)], p = path[i];
      let tx = B[0] - A[0], ty = B[1] - A[1], tz = B[2] - A[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      let sx = -tz, sz = tx; let h = Math.hypot(sx, sz) || 1; sx /= h; sz /= h;              // 右側水平向量
      const ux = -ty * tx / h * 1, uy = h, uz = -ty * tz / h * 1;                               // 與切線垂直的上向量
      const up = o.vertical ? [0, 1, 0] : [ux * 1, uy, uz * 1]; let sy = 0;
      if (o.fix) { const d = tx; sx = 1 - d * tx; sy = -d * ty; sz = -d * tz; const q = Math.hypot(sx, sy, sz); sx /= q; sy /= q; sz /= q; up[0] = sy * tz - sz * ty; up[1] = sz * tx - sx * tz; up[2] = sx * ty - sy * tx; }
      if (i) L += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1], p[2] - path[i - 1][2]);
      const sc = o.scale ? o.scale(i / (n - 1)) : 1;
      rows.push({ p, s: [sx, sy, sz], u: up, L, sc });
    }
    for (let j = 0; j < m - 1; j++) {
      const a = prof[j], c = prof[j + 1], dx = c[0] - a[0], dy = c[1] - a[1], base = b.n, cc = c[2] || col;
      for (const r of rows) for (const q of [a, c]) {
        const X = q[0] * r.sc, Y = q[1] * r.sc;
        this.vert(b, r.p[0] + r.s[0] * X + r.u[0] * Y, r.p[1] + r.s[1] * X + r.u[1] * Y, r.p[2] + r.s[2] * X + r.u[2] * Y,
          r.s[0] * dy - r.u[0] * dx, r.s[1] * dy - r.u[1] * dx, r.s[2] * dy - r.u[2] * dx, r.L, (q === a ? j : j + 1) + (o.vk || 0), cc, sk);
      }
      for (let i = 0; i < n - 1; i++) { const q = base + i * 2; this.tri(b, q, q + 2, q + 1); this.tri(b, q + 1, q + 2, q + 3); }
    }
    if (o.caps !== false) for (const e of [0, n - 1]) {   // 端面扇形
      const r = rows[e], A = path[e === 0 ? 1 : n - 2], d = [r.p[0] - A[0], r.p[1] - A[1], r.p[2] - A[2]], i0 = b.n;
      for (const q of prof) { const X = q[0] * r.sc, Y = q[1] * r.sc; this.vert(b, r.p[0] + r.s[0] * X + r.u[0] * Y, r.p[1] + r.s[1] * X + r.u[1] * Y, r.p[2] + r.s[2] * X + r.u[2] * Y, d[0], d[1], d[2], q[0], q[1], col, sk); }
      for (let j = 1; j < m - 1; j++) e === 0 ? this.tri(b, i0, i0 + j, i0 + j + 1) : this.tri(b, i0, i0 + j + 1, i0 + j);
    }
  }
  /* 平面輪廓擠出：pts 逆時針 [[x,y],...]，沿 z 置中厚 t；bevel 為倒角 */
  extrude(mat, pts, t, col, o) {
    o = o || {}; const sk = o.sky === undefined ? this.sky : o.sky, bev = o.bevel || 0, n = pts.length;
    const V = pts.map(p => new THREE.Vector2(p[0], p[1])); let ar = 0;
    for (let i = 0; i < n; i++) { const a = pts[i], c = pts[(i + 1) % n]; ar += a[0] * c[1] - c[0] * a[1]; }
    if (ar < 0) { V.reverse(); pts = pts.slice().reverse(); }
    const tri = THREE.ShapeUtils.triangulateShape(V, []);
    const ins = bev ? pts.map((p, i) => {
      const a = pts[(i + n - 1) % n], c = pts[(i + 1) % n]; let x1 = p[0] - a[0], y1 = p[1] - a[1], x2 = c[0] - p[0], y2 = c[1] - p[1];
      const l1 = Math.hypot(x1, y1) || 1, l2 = Math.hypot(x2, y2) || 1; let nx = -(y1 / l1 + y2 / l2), ny = x1 / l1 + x2 / l2; const l = Math.hypot(nx, ny) || 1;
      return [p[0] + nx / l * bev, p[1] + ny / l * bev];
    }) : pts;
    const b = this.bucket(mat), h = t / 2; b.need(n * 2 + n * 4 + (bev ? n * 8 : 0), tri.length * 6 + n * 6 * (bev ? 3 : 1));
    let i0 = b.n; for (const p of ins) this.vert(b, p[0], p[1], h, 0, 0, 1, p[0], p[1], col, sk);
    for (const f of tri) this.tri(b, i0 + f[0], i0 + f[1], i0 + f[2]);
    i0 = b.n; for (const p of ins) this.vert(b, p[0], p[1], -h, 0, 0, -1, p[0], p[1], col, sk);
    for (const f of tri) this.tri(b, i0 + f[0], i0 + f[2], i0 + f[1]);
    const side = (P, zp, Q, zq, nz) => {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ex = P[j][0] - P[i][0], ey = P[j][1] - P[i][1], q = b.n;
        this.vert(b, P[i][0], P[i][1], zp, ey, -ex, nz, 0, 0, col, sk); this.vert(b, P[j][0], P[j][1], zp, ey, -ex, nz, 1, 0, col, sk);
        this.vert(b, Q[j][0], Q[j][1], zq, ey, -ex, nz, 1, 1, col, sk); this.vert(b, Q[i][0], Q[i][1], zq, ey, -ex, nz, 0, 1, col, sk);
        this.tri(b, q, q + 1, q + 2); this.tri(b, q, q + 2, q + 3);
      }
    };
    if (bev) { side(pts, h - bev, ins, h, 1 * bev); side(pts, -h + bev, pts, h - bev, 0); side(ins, -h, pts, -h + bev, -1 * bev); }
    else side(pts, -h, pts, h, 0);
  }
  ball(mat, x, y, z, rx, ry, rz, col, su, sv, o) {
    su = su || 8; sv = sv || 6; o = o || {}; const sk = o.sky === undefined ? this.sky : o.sky;
    const b = this.bucket(mat); b.need((su + 1) * (sv + 1), su * sv * 6); const i0 = b.n;
    for (let j = 0; j <= sv; j++) { const f = j / sv * Math.PI - Math.PI / 2, cy = Math.cos(f), sy = Math.sin(f);
      for (let i = 0; i <= su; i++) { const t = i / su * Math.PI * 2, c = Math.cos(t) * cy, s = -Math.sin(t) * cy; this.vert(b, x + rx * c, y + ry * sy, z + rz * s, c / rx, sy / ry, s / rz, i / su, j / sv, col, sk); } }
    for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) { const a = i0 + j * (su + 1) + i; this.tri(b, a, a + 1, a + su + 1); this.tri(b, a + 1, a + su + 2, a + su + 1); }
  }
  /* 任意平面多邊形（頂面，y 固定），可帶洞 */
  poly(mat, outer, holes, y, col, uvs, sky) {
    const V = a => a.map(p => new THREE.Vector2(p[0], p[1]));
    let O = V(outer), H = (holes || []).map(V);
    if (THREE.ShapeUtils.isClockWise(O)) O.reverse();
    H.forEach(h => { if (!THREE.ShapeUtils.isClockWise(h)) h.reverse(); });
    const f = THREE.ShapeUtils.triangulateShape(O, H), all = O.concat(...H), b = this.bucket(mat), i0 = b.n, k = uvs || 1;
    b.need(all.length, f.length * 3);
    for (const p of all) this.vert(b, p.x, y, p.y, 0, 1, 0, p.x * k, -p.y * k, col, sky === undefined ? this.sky : sky);
    for (const t of f) this.tri(b, i0 + t[0], i0 + t[2], i0 + t[1]);   // x,z 平面朝上需反轉
  }
  /* 輸出 Mesh。group 依 layer 分類；回傳 {layer:Group} */
  flush(mats, opts) {
    opts = opts || {}; const out = {};
    for (const b of this.map.values()) {
      if (!b.ni) continue; if (CAV[b.mat]) curvUV(b);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(b.pos.slice(0, b.n * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(b.nor.slice(0, b.n * 4), 4, true));
      g.setAttribute('uv', new THREE.BufferAttribute(b.uv.slice(0, b.n * 2), 2));
      g.setAttribute('color', new THREE.BufferAttribute(b.col.slice(0, b.n * 4), 4, true));
      g.setIndex(new THREE.BufferAttribute(b.n < 65536 ? new Uint16Array(b.idx.subarray(0, b.ni)) : b.idx.slice(0, b.ni), 1));
      g.computeBoundingSphere(); g.computeBoundingBox();
      if (!mats[b.mat]) { console.warn('缺少材質', b.mat); continue; }
      const m = new THREE.Mesh(g, mats[b.mat]);
      const sh = GG.SHADOW[b.mat] || {};
      m.castShadow = sh.cast !== false && !(b.lod && sh.castDetail !== true); m.receiveShadow = sh.receive !== false;
      m.matrixAutoUpdate = false; m.userData.lod = b.lod; m.userData.layer = b.layer; m.name = b.mat + '/' + b.ck + '/' + b.layer; if (GG.cellsOf) m.userData.oc = GG.cellsOf(b.pos, b.idx, b.ni);
      const G = out[b.layer] || (out[b.layer] = new THREE.Group()); G.add(m);
      if (b.lod && opts.lod) opts.lod.push(m);
      b.pos = b.nor = b.uv = b.col = b.idx = null;
    }
    this.map.clear(); this.lastKey = '';
    return out;
  }
  /* 單一材質幾何（供實例化使用） */
  geometry(mat) {
    let r = null;
    for (const b of this.map.values()) if (b.mat === mat) { if (CAV[mat]) curvUV(b);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(b.pos.slice(0, b.n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(b.nor.slice(0, b.n * 4), 4, true));
      g.setAttribute('uv', new THREE.BufferAttribute(b.uv.slice(0, b.n * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(b.col.slice(0, b.n * 4), 4, true));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.idx.subarray(0, b.ni)), 1)); r = g; break;
    }
    return r;
  }
}
GG.Builder = Builder;
GG.SHADOW = {};

/* ---------- 實例散佈：依格分組、遠近兩級 ---------- */
class Scatter {
  constructor(name, near, far, mat, o) {
    o = o || {}; this.name = name; this.near = near; this.far = far; this.mat = mat; this.cell = o.cell || 72; this.dist = o.dist || 90; this.max = o.max || 1e9;
    this.cast = o.cast !== false; this.castFar = o.castFar !== false; this.receive = o.receive !== false; this.cells = new Map(); this.group = new THREE.Group(); this.group.name = name; this.layer = o.layer || '';
    this.depthMat = o.depthMat; this.colored = !!o.colored; this.count = 0;
  }
  add(m4, color, layer) {
    if (layer) { const k = this.name + '@' + layer; let t = GG.SC[k]; if (!t) { t = GG.SC[k] = new Scatter(k, this.near, this.far, this.mat, { dist: this.dist, max: this.max, cell: 1e6, cast: this.cast, castFar: this.castFar, receive: this.receive, colored: this.colored, layer }); t.beyond = this.beyond; t.keep = this.keep; t.min = this.min; t.farMat = this.farMat; } return t.add(m4, color); }
    const e = m4.elements, k = Math.floor(e[12] / this.cell) + ',' + Math.floor(e[14] / this.cell);
    let c = this.cells.get(k); if (!c) this.cells.set(k, c = { n: 0, m: new Float32Array(128), c: this.colored ? new Float32Array(24) : null });
    if (c.n * 16 === c.m.length) { const a = new Float32Array(c.m.length * 2); a.set(c.m); c.m = a; if (c.c) { const b = new Float32Array(c.c.length * 2); b.set(c.c); c.c = b; } }
    c.m.set(e, c.n * 16); if (c.c) { c.c[c.n * 3] = color.r; c.c[c.n * 3 + 1] = color.g; c.c[c.n * 3 + 2] = color.b; } c.n++; this.count++; if (this.keep) (this.src = this.src || []).push(m4);
  }
  build() {
    this.sets = [];
    for (const c of this.cells.values()) {
      const s = { near: null, far: null, c: new THREE.Vector3() };
      const mk = (g, mat, cast) => {
        const im = new THREE.InstancedMesh(g, mat, 1); im.name = this.name + (g === this.far ? '~' : ''); im.count = c.n; im.instanceMatrix = new THREE.InstancedBufferAttribute(c.M || (c.M = c.m.slice(0, c.n * 16)), 16);
        if (c.c) im.instanceColor = new THREE.InstancedBufferAttribute(c.C || (c.C = c.c.slice(0, c.n * 3)), 3);
        im.castShadow = cast; im.receiveShadow = this.receive; im.computeBoundingSphere(); im.matrixAutoUpdate = false;
        if (this.depthMat) im.customDepthMaterial = this.depthMat;
        this.group.add(im); return im;
      };
      if (this.near) s.near = mk(this.near, this.mat, this.cast);
      if (this.far) s.far = mk(this.far, this.farMat || this.mat, this.castFar);
      if (GG.cellsOfSet && this.cell < 1e5) { const oc = GG.cellsOfSet(c.M, c.n, [this.near, this.far]); for (const m of [s.near, s.far]) if (m) m.userData.oc = oc; } const r = (s.near || s.far).boundingSphere; s.c.copy(r.center); s.r = r.radius; this.sets.push(s);
    }
    if (this.keep && !this.src) this.src = []; this.cells = null; return this.group;
  }
  update(p, k) {
    if (this.gate) { const g = this.gate(p); this.group.visible = g; if (!g) return; }
    for (const s of this.sets) {
      const d = Math.max(0, s.c.distanceTo(p) - s.r * .7);
      const n = d < this.dist * k && !(this.min && d < this.min * k);
      if (s.near) s.near.visible = n && d < this.max * k;
      if (s.far) s.far.visible = (this.beyond ? !n : !s.near || !n) && d < this.max * k && !(this.min && d < this.min * k);
    }
  }
}
GG.Scatter = Scatter;
})();
