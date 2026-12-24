/* 紫禁城 · surface：載入 CC0 實拍材質（data/surfaces.js），開場時合成地磚、城磚、石板、金磚等貼圖。
   載入失敗或「流暢」畫質時略過，改用 textures.js 的手繪版本。 */
(function () {
'use strict';
const GG = window.GG, clamp = GG.clamp, lerp = GG.lerp;
let SRC = null;

const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
const image = async b64 => { const i = new Image(); i.src = 'data:image/webp;base64,' + b64; await i.decode(); return i; };
GG.b64Image = image;
/* 逐一解碼，避免記憶體尖峰 */
GG.loadSurfaces = async function (q, step) {
  if (q.key === 'low') return false;
  try {
    await script('data/surfaces.js'); const P = window.GG_SURF, S = {}, cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }), ks = Object.keys(P); let n = 0;
    await Promise.all(ks.map(async k => { const [c, h] = await Promise.all([image(P[k].c), image(P[k].h)]), get = im => { cv.width = im.naturalWidth; cv.height = im.naturalHeight; x.drawImage(im, 0, 0); return x.getImageData(0, 0, cv.width, cv.height).data; }, w = c.naturalWidth, ht = c.naturalHeight, C = get(c), D = get(h), H = new Uint8Array(w * ht), F = new Uint8Array(w * ht * 4); // 轉為 v 向上
      for (let j = 0; j < ht; j++) { const s = (ht - 1 - j) * w, d = j * w; F.set(C.subarray(s * 4, (s + w) * 4), d * 4); for (let i = 0; i < w; i++) H[d + i] = D[(s + i) * 4]; } S[k] = { w, h: ht, C: F, H, m: [] }; if (step) step(++n / ks.length); }));
    window.GG_SURF = null; SRC = S; return true;
  } catch (e) { console.warn('實拍材質未載入，改用手繪貼圖', e); SRC = null; return false; }
};
GG.hasSurf = () => !!SRC;
/* 逐級減半，取樣時挑最接近的一級，避免閃爍雜點 */
function mip(S, l) { if (!l) return S; if (S.m[l]) return S.m[l]; const a = mip(S, l - 1), w = a.w >> 1, h = a.h >> 1, C = new Uint8Array(w * h * 4), H = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (j * 2 * a.w + i * 2), q = p + a.w, d = j * w + i; for (let k = 0; k < 3; k++) C[d * 4 + k] = (a.C[p * 4 + k] + a.C[p * 4 + 4 + k] + a.C[q * 4 + k] + a.C[q * 4 + 4 + k]) >> 2; C[d * 4 + 3] = 255; H[d] = (a.H[p] + a.H[p + 1] + a.H[q] + a.H[q + 1]) >> 2; } return S.m[l] = { w, h, C, H, m: [] }; }

/* 砌體：o.w 邊長、o.m 一循環公尺數、nx×ny 塊、off 每列錯縫、src 石面、sm 石面一循環公尺數 */
function masonry(o) {
  const w = o.w, m = o.m, nx = o.nx, ny = o.ny, S0 = SRC[o.src], l = Math.max(0, Math.min(3, Math.round(Math.log2(S0.w / o.sm * m / w)))), S = mip(S0, l), rt = S.w / o.sm * m / w, mk = S.w - 1, C = new Uint8Array(w * w * 4), H = new Float32Array(w * w), R = new Float32Array(w * w), r = GG.rng(o.seed || 3), n = nx * ny, bw = m / nx, bh = m / ny, OX = [], OY = [], SX = [], SY = [], T = [], TX = [], TY = [], HB = [];
  for (let i = 0; i < n; i++) { OX.push(r() * S.w | 0); OY.push(r() * S.h | 0); SX.push(r() < .5 ? rt : -rt); SY.push(r() < .5 ? rt : -rt); T.push(1 + (r() - .5) * o.jit); TX.push((r() - .5) * o.tilt / bw); TY.push((r() - .5) * o.tilt / bh); HB.push((r() - .5) * o.tilt); }
  const G = SRC.grit, gm = G.w - 1, [br, bg, bb] = o.base, [jr, jg, jb] = o.jc, jw = o.joint / 2, bv = o.bevel, cn = o.con || 1, off = o.off || [0, .5];
  for (let j = 0; j < w; j++) { const fy = j / w * ny, row = fy | 0, v0 = fy - row, of = off[row % off.length], ey = Math.min(v0, 1 - v0) * bh; for (let i = 0; i < w; i++) {
    const fx = i / w * nx + of, col = fx | 0, u0 = fx - col, id = row * nx + col % nx, q = j * w + i, p = (((j * SY[id] + OY[id]) & mk) * S.w + ((i * SX[id] + OX[id]) & mk)), g = S.H[p] / 255, gr = G.H[((j * 3) & gm) * G.w + ((i * 3) & gm)] / 255, ex = Math.min(u0, 1 - u0) * bw;
    let e = Math.min(ex, ey), d = Math.hypot(Math.max(0, bv * 2 - ex), Math.max(0, bv * 2 - ey)); if (ex < bv * 2 && ey < bv * 2) e = Math.min(e, bv * 2 - d); e += (g * .55 + gr * .45 - .5) * o.chip; let t = clamp((e - jw) / bv, 0, 1); t = t * t * (3 - 2 * t);
    const k = T[id], cr = 1 + (S.C[p * 4] / 204 - 1) * cn, cg = 1 + (S.C[p * 4 + 1] / 204 - 1) * cn, cb = 1 + (S.C[p * 4 + 2] / 204 - 1) * cn, ed = lerp(o.edge || .9, 1, clamp((e - jw) / (bv * 5), 0, 1)) * k, jn = .72 + gr * .5, z = q * 4;
    C[z] = clamp(lerp(jr * jn, br * cr * ed, t), 0, 255); C[z + 1] = clamp(lerp(jg * jn, bg * cg * ed, t), 0, 255); C[z + 2] = clamp(lerp(jb * jn, bb * cb * ed, t), 0, 255); C[z + 3] = 255;
    H[q] = lerp(-o.depth + gr * .0015, (g - .5) * o.grain + (gr - .5) * o.grain * .4 + HB[id] + TX[id] * (u0 - .5) * bw + TY[id] * (v0 - .5) * bh, t); R[q] = lerp(.62, clamp(.5 + (g - .5) * .45 + (.8 - cr * .8) * .9 + (o.ro || 0), .05, .95), t);
  } }
  return [GG.dataTex(C, w, w, { aniso: 16 }), GG.normalFromHeight(H, w, w, w / (2 * m), { up: 1, aniso: 16, rough: R, cav: o.cav || 60 })];
}
/* 整面材質：直接取實拍，另疊細砂粒 */
function sheet(k, o) {
  const S = SRC[k], w = S.w, h = S.h, C = S.C.slice(), H = new Float32Array(w * h), R = new Float32Array(w * h), G = SRC.grit, gm = G.w - 1, b = o.base, gr = o.grit || 0, f = o.con || 1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = j * w + i, z = q * 4, p = ((j * 2) & gm) * G.w + ((i * 2) & gm), g = G.H[p] / 255 - .5, gc = 1 + (G.C[p * 4] / 204 - 1) * gr; for (let c = 0; c < 3; c++) C[z + c] = clamp((b ? (1 + (C[z + c] / 204 - 1) * f) * b[c] : C[z + c]) * gc, 0, 255); H[q] = (S.H[q] / 255 - .5) * o.depth + g * (o.gd || 0); R[q] = clamp(.5 + (S.H[q] / 255 - .5) * .3 + (o.ro || 0) + (.5 - C[z + 1] / 408) * (o.rc || 0), .05, .95); }
  return [GG.dataTex(C, w, h, { aniso: 16 }), GG.normalFromHeight(H, w, h, w / (2 * o.m), { up: 1, aniso: 16, rough: R, cav: o.cav || 40 })];
}
GG.bakeSurfaces = function (T, q) {
  const N = q.tex; T.photo = true;
  // 墁地城磚 4.8m：10×20 塊、十字縫；縫裡是塵土
  [T.pave, T.paveN] = masonry({ w: N, m: 4.8, nx: 10, ny: 20, src: 'grit', sm: 2, seed: 41, base: [158, 156, 151], jc: [112, 104, 92], jit: .14, tilt: .003, joint: .005, bevel: .006, chip: .010, depth: .007, grain: .0030, edge: .86, cav: 70 });
  // 城磚 3.84m：8×32 塊，白灰細縫
  [T.cityBrick, T.cityBrickN] = masonry({ w: N, m: 3.84, nx: 8, ny: 32, src: 'grit', sm: 2, seed: 51, base: [146, 144, 139], jc: [150, 145, 134], jit: .20, tilt: .004, joint: .0055, bevel: .005, chip: .010, depth: .006, grain: .0036, edge: .88, cav: 70 });
  // 條石板 4m：4 行、每行兩塊
  [T.slab, T.slabN] = masonry({ w: N, m: 4, nx: 2, ny: 4, off: [0, .37, .74, .11], src: 'stone', sm: 3, seed: 31, con: .40, base: [186, 184, 177], jc: [120, 114, 102], jit: .09, tilt: .003, joint: .005, bevel: .007, chip: .008, depth: .007, grain: .0028, edge: .93, cav: 60 });
  // 金磚 2.56m：4×4，磨光、細縫
  [T.goldBrick, T.goldBrickN] = masonry({ w: 1024, m: 2.56, nx: 4, ny: 4, off: [0], src: 'stone', sm: 3, seed: 61, con: .32, base: [68, 63, 56], jc: [26, 23, 20], jit: .16, tilt: .0010, joint: .0022, bevel: .0022, chip: .0012, depth: .0014, grain: .0003, edge: .95, cav: 160 });
  [T.flag, T.flagN] = sheet('stone', { m: 3, con: .6, base: [194, 193, 188], depth: .0040, grit: .5, gd: .0020, rc: .5 });
  [T.marble, T.marbleN] = sheet('marble', { m: 2.4, base: [226, 221, 209], con: 1.0, depth: .0036, grit: .42, gd: .0016, rc: .3 });
  [T.plaster, T.plasterN] = sheet('plaster', { m: 2.4, base: [204, 204, 204], depth: .0045, gd: .0008, ro: .1 });
  [T.rock, T.rockN] = sheet('rock', { m: 1.8, depth: .040, gd: .004, cav: 14 });
  [T.grass, T.grassN] = sheet('grass', { m: 2, depth: .030, cav: 18, ro: .25 }); [T.dry, T.dryN] = sheet('dry', { m: 2, depth: .02, cav: 20, ro: .25 }); [T.litter, T.litterN] = sheet('litter', { m: 2, depth: .016, cav: 30, ro: .1 });
  T.bark = {}; for (const [k, m, d] of [['cypress', 1.7, .030], ['pine', 1.5, .045], ['lace', .9, .010], ['locust', 1.7, .050], ['cherry', .9, .010]]) T.bark[k] = sheet(k, { m, depth: d, cav: 16, ro: .2 });
};
GG.freeSurfaces = () => { SRC = null; };

/* ---------- 浮雕紋樣（data/ornament.js）：r 高度、g 遮罩、b 部位 ---------- */
let ORN = null; const STY = { gold: [[74, 44, 10], [222, 164, 62], [255, 240, 186]], blue: [[14, 34, 86], [40, 98, 178], [170, 206, 246]], rug: [[60, 22, 12], [168, 92, 44], [250, 214, 150]], jade: [[10, 52, 40], [46, 138, 104], [190, 236, 206]], silver: [[60, 60, 58], [176, 174, 166], [250, 250, 244]] }, stampC = {};
GG.loadOrnament = async function () {
  try {
    await script('data/ornament.js'); const P = window.GG_ORN, S = {}, cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true });
    for (const k in P) { const im = await image(P[k].h), w = cv.width = im.naturalWidth, h = cv.height = im.naturalHeight; x.drawImage(im, 0, 0); S[k] = { w, h, D: x.getImageData(0, 0, w, h).data }; if (P[k].c) { const c = await image(P[k].c); cv.width = w; cv.height = h; x.drawImage(c, 0, 0, w, h); S[k].C = x.getImageData(0, 0, w, h).data; } }
    window.GG_ORN = null; ORN = S; return true;
  } catch (e) { console.warn('紋樣未載入，改用簡筆', e); ORN = null; return false; }
};
GG.hasOrn = () => !!ORN;
/* 描金印章：依高度圖打光著色，供 canvas 彩畫重複蓋用。st 為樣式名或三色階 */
GG.stamp = function (x, key, cx, cy, w, h, st, flip, rot) {
  if (!ORN) return false; const id = key + (typeof st === 'string' ? st : JSON.stringify(st || 'gold')); let c = stampC[id];
  if (!c) { const { w: W, h: H, D } = ORN[key], [lo, mi, hi] = STY[st] || (Array.isArray(st) ? st : STY.gold); c = stampC[id] = GG.canvas(W, H); const g = c.getContext('2d'), im = g.createImageData(W, H), O = im.data, at = (i, j) => D[(clamp(j, 0, H - 1) * W + clamp(i, 0, W - 1)) * 4]; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = (j * W + i) * 4; if (D[q + 1] < 8) continue; const l = clamp(.46 + (at(i + 2, j) - at(i - 2, j)) * .0075 + (at(i, j + 2) - at(i, j - 2)) * .0105 + (D[q] / 255 - .45) * .22, 0, 1), a = l < .5 ? lo : mi, b = l < .5 ? mi : hi, t = l < .5 ? l * 2 : l * 2 - 1; for (let k = 0; k < 3; k++) O[q + k] = a[k] + (b[k] - a[k]) * t; O[q + 3] = D[q + 1]; } g.putImageData(im, 0, 0); }
  x.save(); x.translate(cx, cy); if (rot) x.rotate(rot); if (flip) x.scale(-1, 1); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(c, -w / 2, -h / 2, w, h); x.restore(); return true;
};
/* 高度圖轉成顏色＋法線貼圖。o.bg 地色、o.fg 紋色、o.k 凹凸、o.m 每循環公尺數、o.ro [地, 紋] 粗糙度 */
GG.ornTex = function (key, o) {
  const { w, h, D, C: K } = ORN[key], C = new Uint8Array(w * h * 4), H = new Float32Array(w * h), R = new Float32Array(w * h), { bg, fg, ro } = o, n = GG.tileNoise(256, 256, 6, 4, 31);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = ((h - 1 - j) * w + i) * 4, q = j * w + i, m = D[s + 1] / 255, v = D[s] / 255, g = n[(j & 255) * 256 + (i & 255)], sh = .72 + .36 * v + (g - .5) * .16; for (let k = 0; k < 3; k++) C[q * 4 + k] = clamp(K ? K[s + k] * (.86 + .22 * v) : lerp(bg[k] * (.90 + g * .2), fg[k] * sh, m), 0, 255); C[q * 4 + 3] = 255; H[q] = v * m + (g - .5) * .012; R[q] = clamp(lerp(ro[0], ro[1], m) + (g - .5) * .2, .02, .98); }
  return [GG.dataTex(C, w, h, { aniso: 16 }), GG.normalFromHeight(H, w, h, o.k, { up: 1, aniso: 16, rough: R, cav: o.cav || 1.6 })];
};
/* 拼版浮雕：put(紋樣, x, y, w, h) 依序疊入一張灰階高度，o.base 為底形函式 */
GG.ornSheet = function (w, h, list, o) {
  const H = new Float32Array(w * h), Mk = new Float32Array(w * h), C = new Uint8Array(w * h * 4), R = new Float32Array(w * h); if (o.base) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) H[j * w + i] = o.base(i, j);
  for (const [key, x, y, W, Q, amp] of list) { const { w: a, h: b, D } = ORN[key], f = (u, v, c) => { u = clamp(u, 0, a - 1.01); v = clamp(v, 0, b - 1.01); const i = u | 0, j = v | 0, p = u - i, q = v - j, n = (j * a + i) * 4 + c; return (D[n] * (1 - p) + D[n + 4] * p) * (1 - q) + (D[n + a * 4] * (1 - p) + D[n + a * 4 + 4] * p) * q; };
    for (let j = Math.max(0, y | 0); j < Math.min(h, y + Q); j++) for (let i = Math.max(0, x | 0); i < Math.min(w, x + W); i++) { const u = (i - x + .5) / W * a, v = b - 1 - (j - y + .5) / Q * b, m = f(u, v, 1) / 255, k = j * w + i; if (m <= 0) continue; H[k] += f(u, v, 0) / 255 * m * amp; Mk[k] = Math.max(Mk[k], m); } }
  for (let q = 0; q < w * h; q++) { const v = clamp(o.lo + (o.hi - o.lo) * clamp(H[q], 0, 1), 0, 255); C[q * 4] = C[q * 4 + 1] = C[q * 4 + 2] = v; C[q * 4 + 3] = 255; R[q] = .5; }
  return [GG.dataTex(C, w, h, { aniso: 16 }), GG.normalFromHeight(H, w, h, o.k, { up: 1, aniso: 16, rough: R, cav: o.cav || 1.6 })];
};
GG.freeOrnament = () => { ORN = null; for (const k in stampC) delete stampC[k]; };
})();
