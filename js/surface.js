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
  const G = SRC.grit, gm = G.w - 1, [br, bg, bb] = o.base, [jr, jg, jb] = o.jc, jw = o.joint / 2, bv = o.bevel, off = o.off || [0, .5];
  for (let j = 0; j < w; j++) { const fy = j / w * ny, row = fy | 0, v0 = fy - row, of = off[row % off.length], ey = Math.min(v0, 1 - v0) * bh; for (let i = 0; i < w; i++) {
    const fx = i / w * nx + of, col = fx | 0, u0 = fx - col, id = row * nx + col % nx, q = j * w + i, p = (((j * SY[id] + OY[id]) & mk) * S.w + ((i * SX[id] + OX[id]) & mk)), g = S.H[p] / 255, gr = G.H[((j * 3) & gm) * G.w + ((i * 3) & gm)] / 255, ex = Math.min(u0, 1 - u0) * bw;
    let e = Math.min(ex, ey), d = Math.hypot(Math.max(0, bv * 2 - ex), Math.max(0, bv * 2 - ey)); if (ex < bv * 2 && ey < bv * 2) e = Math.min(e, bv * 2 - d); e += (g * .55 + gr * .45 - .5) * o.chip; let t = clamp((e - jw) / bv, 0, 1); t = t * t * (3 - 2 * t);
    const k = T[id], cr = S.C[p * 4] / 204, cg = S.C[p * 4 + 1] / 204, cb = S.C[p * 4 + 2] / 204, ed = lerp(o.edge || .9, 1, clamp((e - jw) / (bv * 5), 0, 1)) * k, jn = .72 + gr * .5, z = q * 4;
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
  [T.slab, T.slabN] = masonry({ w: N, m: 4, nx: 2, ny: 4, off: [0, .37, .74, .11], src: 'stone', sm: 3, seed: 31, base: [192, 190, 183], jc: [120, 114, 102], jit: .09, tilt: .003, joint: .005, bevel: .007, chip: .008, depth: .007, grain: .0028, edge: .93, cav: 60 });
  // 金磚 2.56m：4×4，磨光、細縫
  [T.goldBrick, T.goldBrickN] = masonry({ w: 1024, m: 2.56, nx: 4, ny: 4, off: [0], src: 'stone', sm: 3, seed: 61, base: [70, 65, 58], jc: [26, 23, 20], jit: .16, tilt: .0010, joint: .0022, bevel: .0022, chip: .0012, depth: .0014, grain: .0003, edge: .95, cav: 160 });
  [T.flag, T.flagN] = sheet('stone', { m: 3, base: [198, 197, 192], depth: .0040, grit: .5, gd: .0020, rc: .5 });
  [T.marble, T.marbleN] = sheet('marble', { m: 2.4, base: [226, 221, 209], con: 1.0, depth: .0036, grit: .42, gd: .0016, rc: .3 });
  [T.plaster, T.plasterN] = sheet('plaster', { m: 2.4, base: [204, 204, 204], depth: .0045, gd: .0008, ro: .1 });
  [T.rock, T.rockN] = sheet('rock', { m: 1.8, depth: .040, gd: .004, cav: 14 });
  [T.grass, T.grassN] = sheet('grass', { m: 2, depth: .030, cav: 18, ro: .25 }); [T.dry, T.dryN] = sheet('dry', { m: 2, depth: .02, cav: 20, ro: .25 }); [T.litter, T.litterN] = sheet('litter', { m: 2, depth: .016, cav: 30, ro: .1 });
  T.bark = {}; for (const [k, m, d] of [['cypress', 1.7, .030], ['pine', 1.5, .045], ['lace', .9, .010], ['locust', 1.7, .050], ['cherry', .9, .010]]) T.bark[k] = sheet(k, { m, depth: d, cav: 16, ro: .2 });
};
GG.freeSurfaces = () => { SRC = null; };
})();
