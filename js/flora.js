/* 紫禁城 · flora：枝葉圖集、分枝成樹、三級細節樹叢、隨鏡頭鋪開的草皮與落葉 */
(function () {
'use strict';
const GG = window.GG, clamp = GG.clamp, lerp = GG.lerp, U = GG.U, PI = Math.PI, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
U.uEye = { value: new THREE.Vector3(1e5, 0, 0) };

/* ---------- 圖集 ---------- */
let RAW = null; const N0 = 4; // 4×4 格
const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
GG.loadLeaves = async function (q) {
  try {
    await script('data/leaves.js'); const P = window.GG_LEAF, [c, m] = await Promise.all([GG.b64Image(P.c), GG.b64Image(P.m)]), w = q.key === 'low' ? 1024 : c.naturalWidth, cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }); cv.width = cv.height = w;
    const get = im => { x.drawImage(im, 0, 0, w, w); return x.getImageData(0, 0, w, w).data; }, A = get(c), B = get(m), F = new Uint8Array(w * w * 4), N = new Uint8Array(w * w * 4);
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const s = ((w - 1 - j) * w + i) * 4, d = (j * w + i) * 4; F[d] = A[s]; F[d + 1] = A[s + 1]; F[d + 2] = A[s + 2]; F[d + 3] = B[s]; N[d] = B[s + 1]; N[d + 1] = B[s + 2]; N[d + 2] = 128; N[d + 3] = 255; }
    window.GG_LEAF = null; RAW = { w, F, N }; return true;
  } catch (e) { console.warn('枝葉圖集未載入，改用手繪', e); RAW = null; return false; }
};
GG.hasLeaf = () => !!RAW;
/* 逐級縮小時維持每格的葉片覆蓋率，遠樹才不會變稀 */
function mips(F, w, keep) {
  const L = [{ data: F, width: w, height: w }], cov = []; const count = (D, n, c, s) => { const g = n / N0, x0 = (c % N0) * g, y0 = (c / N0 | 0) * g; let k = 0; for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) if (D[((y0 + j) * n + x0 + i) * 4 + 3] * s >= 107) k++; return k / (g * g); };
  if (keep) for (let c = 0; c < N0 * N0; c++) cov.push(count(F, w, c, 1));
  for (let n = w >> 1, P = F; n >= 1; n >>= 1) { const D = new Uint8Array(n * n * 4), m = n * 2; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (j * 2 * m + i * 2) * 4, b = a + m * 4, d = (j * n + i) * 4; for (let k = 0; k < 4; k++) D[d + k] = (P[a + k] + P[a + 4 + k] + P[b + k] + P[b + 4 + k] + 2) >> 2; }
    if (keep && n >= N0 * 4) for (let c = 0; c < N0 * N0; c++) { let lo = .5, hi = 6; for (let t = 0; t < 9; t++) { const s = (lo + hi) / 2; if (count(D, n, c, s) < cov[c]) lo = s; else hi = s; } const g = n / N0, x0 = (c % N0) * g, y0 = (c / N0 | 0) * g; D.sc = D.sc || []; D.sc[c] = hi; void x0; void y0; }
    L.push({ data: D, width: n, height: n }); P = D; }
  if (keep) for (const l of L) if (l.data.sc) { const n = l.width, g = n / N0, D = l.data; for (let c = 0; c < N0 * N0; c++) { const s = lerp(1, D.sc[c], g > 90 ? .72 : g > 40 ? .9 : 1.05), x0 = (c % N0) * g, y0 = (c / N0 | 0) * g; for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) { const p = ((y0 + j) * n + x0 + i) * 4 + 3; D[p] = Math.min(255, D[p] * s); } } }
  return L;
}
GG.buildLeafAtlas = function (T) {
  const tex = (D, w, srgb, keep) => { const t = new THREE.DataTexture(D, w, w, THREE.RGBAFormat); t.mipmaps = mips(D, w, keep); t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  if (!RAW) { // 後備：把手繪葉片填入各格
    const w = 1024, g = w / 4, cv = GG.canvas(w, w), x = cv.getContext('2d'); [T.leaf, T.leaf, T.leaf, T.needle, T.needle, T.needle, T.needle, T.needle, T.willow, T.willow, T.leaf, T.leaf, T.needle, T.needle, T.leaf, T.leaf].forEach((t, i) => t && x.drawImage(t.image, (i % 4) * g + 4, (i / 4 | 0) * g + 4, g - 8, g - 8));
    const s = x.getImageData(0, 0, w, w).data, F = new Uint8Array(w * w * 4); for (let j = 0; j < w; j++) F.set(s.subarray((w - 1 - j) * w * 4, (w - j) * w * 4), j * w * 4); for (let i = 0; i < w * w * 4; i += 4) if (F[i + 3] < 8) F[i] = F[i + 1] = F[i + 2] = 150; RAW = { w, F, N: null };
  }
  T.leaves = tex(RAW.F, RAW.w, true, true); T.leavesN = RAW.N ? tex(RAW.N, RAW.w, false, false) : GG.dataTex(new Uint8Array([128, 128, 128, 255]), 1, 1, { linear: true }); RAW = null;
};

/* ---------- 著色器片段 ---------- */
/* aLod：淡入起迄、淡出起迄（公尺）；aCell：圖集格號二選一；aLeaf：擺幅、明暗、亂數、葉梢程度 */
const LODV = `vec2 gLodF(vec3 ip){ float d=distance(ip,uEye); return vec2(smoothstep(aLod.x,aLod.y,d),smoothstep(aLod.z,aLod.w,d)); }`;
GG.FLORA = {
  vpars: `attribute vec4 aLod,aLeaf; attribute vec2 aCell; uniform vec3 uEye; varying vec2 vFd; varying vec3 vLf; ${LODV}`,
  uv: `{ float ce=aLeaf.z<.5?aCell.x:aCell.y; vMapUv=(vec2(mod(ce,4.),3.-floor(ce/4.))+uv*.984+.008)*.25; }`,
  wind: `vec3 ip=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz; vFd=gLodF(ip); { float ph=ip.x*.13+ip.z*.17, g=.6+.4*sin(uTime*.31+ip.x*.021+ip.z*.013), w=(sin(uTime*1.1+ph+position.y*.35)+.5*sin(uTime*2.7+ph*2.+position.x*1.3))*aLeaf.x*uWind*g; transformed.x+=w*.13; transformed.z+=w*.09*cos(uTime*.8+ph); transformed.y+=(sin(uTime*5.1+position.x*3.1+position.z*4.3)*.012-abs(w)*.02)*aLeaf.x*uWind; }`,
  bvpars: `attribute vec4 aLod; uniform vec3 uEye; varying vec2 vFd; ${LODV}`,
  bvert: `vFd=gLodF((modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz); if(vFd.x<=0.||vFd.y>=1.) transformed=vec3(0.);`,
  fade: `if(vFd.x<1.||vFd.y>0.){ float n=gIgn(gl_FragCoord.xy+5.588238*mod(uFrame,64.)); if(n>=vFd.x||n<vFd.y) discard; }`
};
/* 葉片專用的陰影深度材質：同樣擺動、同樣選級 */
GG.leafDepth = function (map) {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, map, alphaTest: .4 }), F = GG.FLORA; m.colorWrite = false;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uEye: U.uEye, uTime: U.uTime, uWind: U.uWind }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uWind;' + F.vpars).replace('#include <uv_vertex>', '#include <uv_vertex>\n' + F.uv).replace('#include <begin_vertex>', '#include <begin_vertex>\nvLf=vec3(0.);' + F.wind + 'if(vFd.x<.5||vFd.y>=.5) transformed=vec3(0.);'); };
  m.customProgramCacheKey = () => 'gg-leafdepth'; return m;
};

/* ---------- 樹形 ---------- */
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mad = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const around = (t, ang, az) => { const u = norm(cross(Math.abs(t[1]) < .9 ? [0, 1, 0] : [1, 0, 0], t)), w = cross(t, u), s = Math.sin(ang), c = Math.cos(ang), a = Math.cos(az) * s, b = Math.sin(az) * s; return norm([t[0] * c + u[0] * a + w[0] * b, t[1] * c + u[1] * a + w[1] * b, t[2] * c + u[2] * a + w[2] * b]); };
/* lv 每級：n 節數 j 曲折 up 向上性 tip 末端粗細比 kids 分枝數 from/to 分枝區段 ang 分枝角 len(t) 子枝長 rr 子枝粗細比 leaf 葉簇數 */
function grow(lv, R, len, r, p0) {
  const wood = [], tips = [], rr = (a) => Array.isArray(a) ? lerp(a[0], a[1], R()) : a;
  (function go(p, d, L, r, k, az0) {
    const s = lv[k], n = s.n, st = L / n, P = [[p[0], p[1], p[2], r]], D = [d]; let v = d;
    for (let i = 1; i <= n; i++) { const up = typeof s.up === 'function' ? s.up(i / n) : s.up || 0; v = norm([v[0] + (R() - .5) * s.j, v[1] + (R() - .5) * s.j * .7 + up / n, v[2] + (R() - .5) * s.j]); p = mad(p, v, st); P.push([p[0], p[1], p[2], r * lerp(1, s.tip, Math.pow(i / n, s.tp || 1))]); D.push(v); }
    if (k < 2 && s.tip > .12) { const e = P[n], c = e[3] * 1.1; P.push([e[0] + v[0] * c, e[1] + v[1] * c, e[2] + v[2] * c, .002]); }   // 斷口封成圓錐
    wood.push({ P, k }); const at = t => { const f = clamp(t, 0, .999) * n, i = f | 0, g = f - i; return [[0, 1, 2, 3].map(q => lerp(P[i][q], P[i + 1][q], g)), D[i + 1]]; };
    if (s.kids && lv[k + 1]) { let az = az0 + R() * 6.28; const K = rr(s.kids) | 0; for (let c = 0; c < K; c++) { const top = s.lead && c === K - 1, t = top ? .999 : lerp(s.from, s.to, K > 1 ? (c + R() * .7) / (K - .3) : .5), [q, dd] = at(t); az += (s.flat ? PI + (R() - .5) * .7 : 2.4 + (R() - .5) * .9); const a = top ? .22 : typeof s.ang === 'function' ? s.ang(t) * (.85 + R() * .3) : rr(s.ang); go(q, around(dd, a, s.flat ? (c % 2 ? 0 : PI) + (R() - .5) * .6 : az), s.len(t) * (.78 + R() * .44) * (top ? s.lead : 1), Math.max(.006, q[3] * (top ? .92 : s.rr)), k + 1, az); } }
    if (s.leaf) for (let i = 0; i < s.leaf; i++) { const t = lerp(s.l0 === undefined ? .25 : s.l0, 1, (i + R() * .9) / s.leaf), [q, dd] = at(t); tips.push({ p: q, d: around(dd, (i === s.leaf - 1 ? .15 : rr(s.la || [.4, 1.1])), R() * 6.28), s: rr(s.ls), up: s.lup || 0, hang: s.hang ? s.hang * (.40 + R() * .95) : 0, sw: .35 + .65 * t }); }
  })(p0 || [0, -.25, 0], [0, 1, 0], len, r, 0, R() * 6.28);
  return { wood, tips };
}
/* 枝幹成形：sides 每級邊數，負值＝略去 */
function bark(wood, sides, o) {
  const p = [], n = [], u = [], ix = [], tw = o.tw || 1.2, th = o.th || 1.7;
  for (const { P, k } of wood) {
    const S = sides[Math.min(k, sides.length - 1)]; if (S <= 0) continue; const step = sides.step && k > 0 ? sides.step : 1, Q = P.filter((_, i) => i % step === 0 || i === P.length - 1), m = Q.length, base = p.length / 3, rep = Math.max(1, Math.round(2 * PI * Q[0][3] / tw)); let ref = null, v = (k * 7.31 + P[0][1] * .37) % 1;
    for (let i = 0; i < m; i++) { const a = Q[Math.max(0, i - 1)], c = Q[Math.min(m - 1, i + 1)], t = norm([c[0] - a[0], c[1] - a[1], c[2] - a[2]]); if (!ref) ref = Math.abs(t[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; let s = cross(t, ref); s = norm(s); const b = cross(s, t); ref = b; if (i) v += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2]) / th;
      for (let j = 0; j <= S; j++) { const A = j / S * 2 * PI; let r = Q[i][3], y = Q[i][1]; if (k === 0) { const fl = Math.exp(-Math.max(0, y + .1) * 3) * (o.flare || .5); r *= 1 + fl * (1 + .4 * Math.sin(A * 4 + 1.3)) + (o.rib || .05) * Math.sin(A * 5 + y * (o.twist || .6)) + (o.rib || .05) * .6 * Math.sin(A * 9 - y * 1.1); } const C = Math.cos(A), Z = Math.sin(A), nx = s[0] * C + b[0] * Z, ny = s[1] * C + b[1] * Z, nz = s[2] * C + b[2] * Z; p.push(Q[i][0] + nx * r, Q[i][1] + ny * r, Q[i][2] + nz * r); n.push(nx, ny, nz); u.push(j / S * rep, v); if (i && j) { const e = base + i * (S + 1) + j; ix.push(e - S - 2, e - 1, e, e - S - 2, e, e - S - 1); } } }
  }
  const g = new THREE.BufferGeometry(), c = new Uint8Array(p.length / 3 * 4).fill(255); for (let i = 0; i < p.length / 3; i++) c[i * 4 + 3] = 205; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setIndex(ix); g.computeVertexNormals(); weld(g); const N = g.attributes.normal.array, I = new Int8Array(N.length); for (let i = 0; i < N.length; i++) I[i] = Math.round(N[i] * 127); g.setAttribute('normal', new THREE.BufferAttribute(I, 3, true)); return g;
}
/* 圓周接縫處法線取平均 */
function weld(g) { const P = g.attributes.position, N = g.attributes.normal, M = new Map(); for (let i = 0; i < P.count; i++) { const k = P.getX(i).toFixed(3) + P.getY(i).toFixed(3) + P.getZ(i).toFixed(3); const e = M.get(k); if (e === undefined) M.set(k, i); else { const x = N.getX(i) + N.getX(e), y = N.getY(i) + N.getY(e), z = N.getZ(i) + N.getZ(e), l = Math.hypot(x, y, z) || 1; for (const j of [i, e]) N.setXYZ(j, x / l, y / l, z / l); } } }
/* 葉簇：frac 保留比例、k 放大倍率 */
function leaves(tips, R, frac, k, o) {
  const Y = tips.map(t => t.p[1]), y0 = Math.min(...Y), y1 = Math.max(...Y), B = 10, rm = new Float32Array(B + 1), bin = y => (y - y0) / (y1 - y0 + 1e-6) * B; for (const t of tips) { const b = bin(t.p[1]) | 0, r = Math.hypot(t.p[0], t.p[2]); for (const q of [b - 1, b, b + 1]) if (q >= 0 && q <= B) rm[q] = Math.max(rm[q], r); }
  const L = tips.map((t, i) => [((i * 7919 + 13) % 1009) / 1009, t]).sort((a, b) => a[0] - b[0]).slice(0, Math.max(8, Math.round(tips.length * frac))).map(a => a[1]), n = L.length, p = new Float32Array(n * 12), nr = new Int8Array(n * 12), u = new Uint8Array(n * 8), c = new Uint8Array(n * 16).fill(255), a = new Uint8Array(n * 16), ix = new (n * 4 > 65535 ? Uint32Array : Uint16Array)(n * 6), ym = lerp(y0, y1, .42), ry = (y1 - y0) * .58;
  L.forEach((t, i) => {
    const s = t.s * k * (.85 + R() * .3), P = t.p, h = (P[1] - y0) / (y1 - y0 + 1e-6), rr = Math.max(.6, rm[clamp(Math.round(bin(P[1])), 0, B)]), rad = Math.hypot(P[0], P[2]) / rr, q = clamp(Math.max(rad, (P[1] - ym) / ry), 0, 1); let d = t.d, f; if (t.hang) d = norm([d[0] * .12, -1, d[2] * .12]); else if (t.up) d = norm([d[0], d[1] + t.up, d[2]]);
    const out = norm([P[0] / rr, Math.max(-.3, (P[1] - ym) / ry) * .9 + .25, P[2] / rr]); f = t.hang ? norm([P[0] + (R() - .5) * 2, 0, P[2] + (R() - .5) * 2]) : norm([(R() - .5) * 2 + out[0] * .7, (R() - .3) * 2 * (o.flatf || 1) + .3, (R() - .5) * 2 + out[2] * .7]); let w = norm(cross(d, f)); f = cross(w, d); if (f[0] * out[0] + f[1] * out[1] + f[2] * out[2] < 0) f = f.map(z => -z); const wd = s * .5 * (o.asp || 1), nn = norm([out[0] + f[0] * .45, out[1] + f[1] * .45 + .1, out[2] + f[2] * .45]), sh = clamp(.40 + .60 * sm(.25, 1, q) * (.78 + .22 * h) + (R() - .5) * .10, .3, 1), sky = clamp(.34 + .66 * sm(.15, .95, Math.max(q * .9, h * .9)), 0, 1), rn = R(), bs = t.hang ? 0 : -.12 * s;
    [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(([x, y], j) => { const e = i * 4 + j, ln = bs + y * s * (t.hang ? t.hang : 1); for (let z = 0; z < 3; z++) { p[e * 3 + z] = P[z] + w[z] * x * wd + d[z] * ln; nr[e * 3 + z] = nn[z] * 127; } u[e * 2] = x > 0 ? 255 : 0; u[e * 2 + 1] = (t.hang ? 1 - y : y) * 255; c[e * 4 + 3] = sky * 255; a[e * 4] = clamp((t.hang ? y : .35 + y * .65) * t.sw, 0, 1) * 255; a[e * 4 + 1] = sh * 255; a[e * 4 + 2] = rn * 255; a[e * 4 + 3] = y * 255; }); ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('aLeaf', new THREE.BufferAttribute(a, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
}
const G35 = PI / 180;
const FORM = {
  // 槐：主幹短，數枝斜上，冠幅圓闊
  locust: { len: 3.4, r: .27, lv: [{ n: 6, j: .10, tip: .78, kids: 5, from: .74, to: 1, ang: [28 * G35, 50 * G35], len: () => 5.0, rr: .62 }, { n: 7, j: .30, up: .22, tip: .30, kids: 8, from: .28, to: .98, ang: [35 * G35, 62 * G35], len: t => 2.7 * (1.15 - t * .5), rr: .58 }, { n: 4, j: .4, up: .12, tip: .35, kids: 4, from: .3, to: 1, ang: [30 * G35, 60 * G35], len: () => 1.05, rr: .6, leaf: 5, ls: [.40, .60] }, { n: 2, j: .5, up: -.1, tip: .4, leaf: 8, l0: .05, ls: [.40, .62] }], bark: { tw: 1.1, th: 1.7, flare: .55, rib: .05 } },
  ginkgo: { len: 12.4, r: .27, lv: [{ n: 12, j: .07, up: .12, tip: .10, kids: 25, from: .22, to: .985, ang: t => (66 - t * 34) * G35, len: t => 3.5 * Math.pow(1.02 - t, .62) + .4, rr: .42 }, { n: 5, j: .22, up: .42, tip: .25, kids: 6, from: .25, to: 1, ang: [30 * G35, 60 * G35], len: t => 1.15 * (1.2 - t * .5), rr: .6, leaf: 9, ls: [.36, .52], l0: .15 }, { n: 2, j: .4, up: .2, tip: .4, leaf: 9, l0: .05, ls: [.36, .54] }], bark: { tw: 1.1, th: 1.7, flare: .45, rib: .04 } },
  // 柏：主幹虬曲有棱，枝短而上攏
  cypress: { len: 10.4, r: .31, lv: [{ n: 13, j: .16, up: .16, tip: .10, kids: 50, from: .19, to: .99, ang: t => (64 - t * 38) * G35, len: t => (1.9 * Math.pow(1.03 - t, .5) + .28) * (.72 + .28 * Math.abs(Math.sin(t * 17))), rr: .30 }, { n: 4, j: .3, up: .75, tip: .3, kids: 3, from: .35, to: .95, ang: [25 * G35, 50 * G35], len: () => .62, rr: .6, leaf: 12, ls: [.40, .62], l0: .22, la: [.3, .9], lup: .55 }, { n: 2, j: .3, up: .5, tip: .4, leaf: 7, l0: .1, ls: [.38, .58], la: [.2, .7], lup: .6 }], bark: { tw: 1.5, th: 2.2, flare: .65, rib: .12, twist: 1.3 } },
  // 檜柏老樹：幹粗枝展，冠幅寬闊（御花園、慈寧宮花園常見）
  sabina: { len: 9.4, r: .34, lv: [{ n: 12, j: .22, up: .14, tip: .14, kids: 40, from: .24, to: .99, ang: t => (74 - t * 44) * G35, len: t => (3.4 * Math.pow(1.04 - t, .55) + .4) * (.70 + .30 * Math.abs(Math.sin(t * 13))), rr: .34 }, { n: 5, j: .34, up: .55, tip: .3, kids: 5, from: .30, to: .98, ang: [28 * G35, 56 * G35], len: () => .95, rr: .6, leaf: 11, ls: [.46, .70], l0: .25, la: [.3, .9], lup: .5 }, { n: 2, j: .3, up: .45, tip: .4, leaf: 7, l0: .1, ls: [.44, .66], la: [.2, .7], lup: .55 }], bark: { tw: 1.5, th: 2.2, flare: .60, rib: .12, twist: 1.3 } },
  // 油松：枝平展成層
  pine: { len: 8.2, r: .27, lv: [{ n: 8, j: .34, up: .30, tip: .15, lead: 1.5, kids: 15, from: .40, to: 1, ang: t => (92 - t * 40) * G35, len: t => 3.1 * Math.pow(1.08 - t, .42), rr: .42 }, { n: 5, j: .36, up: .10, tip: .3, kids: 7, from: .28, to: 1, ang: [35 * G35, 62 * G35], len: t => 1.35 * (1.15 - t * .5), rr: .55, flat: true }, { n: 3, j: .3, up: .45, tip: .4, leaf: 10, l0: .15, ls: [.40, .58], la: [.2, 1.0], lup: .7 }], bark: { tw: 1.2, th: 1.6, flare: .35, rib: .03 } },
  // 白皮松：近地分幹，斑駁如銀
  lace: { len: 1.5, r: .30, lv: [{ n: 3, j: .08, tip: .86, kids: 5, from: .62, to: 1, ang: [10 * G35, 26 * G35], len: () => 8.6, rr: .60 }, { n: 10, j: .16, up: .22, tip: .12, kids: 14, from: .28, to: .99, ang: t => (68 - t * 28) * G35, len: t => 1.9 * Math.pow(1.05 - t, .5) + .3, rr: .36 }, { n: 3, j: .3, up: .35, tip: .4, leaf: 15, l0: .2, ls: [.42, .60], la: [.3, 1.1], lup: .5 }], bark: { tw: .95, th: 1.9, flare: .30, rib: .03 } },
  willow: { len: 3.6, r: .32, lv: [{ n: 6, j: .16, tip: .82, kids: 6, from: .70, to: 1, ang: [24 * G35, 48 * G35], len: () => 4.1, rr: .55 }, { n: 7, j: .24, up: t => .55 - t * .9, tip: .25, kids: 7, from: .35, to: 1, ang: [35 * G35, 65 * G35], len: t => 2.1 * (1.1 - t * .3), rr: .5 }, { n: 4, j: .25, up: t => -.2 - t * .9, tip: .35, leaf: 4, l0: .2, ls: [.80, 1.15], hang: 2.5 }], bark: { tw: 1.1, th: 1.6, flare: .5, rib: .07 } },
  // 海棠、玉蘭：叢幹小樹
  bloom: { len: .5, r: .11, lv: [{ n: 2, j: .1, tip: .9, kids: 5, from: .5, to: 1, ang: [12 * G35, 30 * G35], len: () => 3.3, rr: .62 }, { n: 7, j: .2, up: .3, tip: .22, kids: 9, from: .26, to: 1, ang: [30 * G35, 58 * G35], len: t => 1.2 * (1.2 - t * .6), rr: .5 }, { n: 3, j: .3, up: .3, tip: .4, leaf: 13, l0: .1, ls: [.26, .40], la: [.3, 1.1] }], bark: { tw: .8, th: .9, flare: .3, rib: .03 } }
};
/* c：每季兩個圖集格；col／c2：主色與變色 */
const KINDS = GG.TREES = {
  locust: { b: 'locust', bc: 0x9f9a92, v: 2, col: { spring: 0xa9c85a, summer: 0x6f9a42, autumn: 0xc9a63c, winter: 0x8a7a68 }, c2: { spring: 0xc4d46a, summer: 0x86a84a, autumn: 0x9a9a3c, winter: 0x7a6c5e }, c: { winter: [3, 3], d: [0, 1] } },
  yard: { b: 'locust', bc: 0x9f9a92, v: 1, f: 'locust', far: .36, col: { spring: 0x9cbc56, summer: 0x68923f, autumn: 0xb09a40, winter: 0x8a7a68 }, c2: { spring: 0xb8ca64, summer: 0x7f9f48, autumn: 0x86903c, winter: 0x7a6c5e }, c: { winter: [3, 3], d: [0, 1] } }, // 城區宅院的槐：遠級更省
  ginkgo: { b: 'locust', bc: 0xb4b0a8, v: 1, col: { spring: 0xb2cf66, summer: 0x7ba648, autumn: 0xf2bc22, winter: 0x8f8272 }, c2: { spring: 0xc6d878, summer: 0x8fb452, autumn: 0xe0c040, winter: 0x7f7264 }, c: { winter: [3, 3], d: [2, 2] } },
  cypress: { b: 'cypress', bc: 0xa8a69e, v: 2, col: { spring: 0x6f9a45, summer: 0x608c40, autumn: 0x6a8540, winter: 0x6a7f48 }, c2: { spring: 0x92ac50, summer: 0x7d9c46, autumn: 0x8a8e42, winter: 0x86864a }, c: { d: [4, 5] } },
  sabina: { b: 'cypress', bc: 0xa8a69e, v: 2, col: { spring: 0x6f9a45, summer: 0x608c40, autumn: 0x6a8540, winter: 0x6a7f48 }, c2: { spring: 0x92ac50, summer: 0x7d9c46, autumn: 0x8a8e42, winter: 0x86864a }, c: { d: [4, 5] } },
  pine: { b: 'pine', bc: 0xb0a498, v: 1, col: { spring: 0x4f7f3c, summer: 0x437538, autumn: 0x4b6f39, winter: 0x496a3b }, c2: { spring: 0x739452, summer: 0x638648, autumn: 0x70804a, winter: 0x6a764a }, c: { d: [6, 7] } },
  lace: { b: 'lace', bc: 0xe4e4da, v: 1, col: { spring: 0x5f8c48, summer: 0x528040, autumn: 0x5b7a42, winter: 0x587544 }, c2: { spring: 0x84a05e, summer: 0x729052, autumn: 0x7f8a52, winter: 0x788254 }, c: { d: [6, 7] } },
  willow: { b: 'locust', bc: 0x88827a, v: 1, col: { spring: 0xb6d062, summer: 0x84aa4e, autumn: 0xbfb04c, winter: 0xa8904e }, c2: { spring: 0xc8d870, summer: 0x96b256, autumn: 0x9aa84c, winter: 0x94804a }, c: { winter: [9, 9], d: [8, 8] } },
  bloom: { b: 'cherry', bc: 0xb0a8a4, v: 1, col: { spring: 0xf6c6d2, summer: 0x77a04a, autumn: 0xc07036, winter: 0x7c6a60 }, c2: { spring: 0xffeef0, summer: 0x8cac50, autumn: 0xb8923c, winter: 0x6c5e56 }, c: { winter: [3, 3], spring: [10, 10], d: [11, 11] } }
};
const konst = (a, n) => { const t = new THREE.InstancedBufferAttribute(new Float32Array(a), n, false, 1e6); return t; };

/* ---------- 樹叢：三級都隨鏡頭更新名單，視野外的排在名單後段；再遠交給 cards 的面片 ---------- */
GG.view = { d: new THREE.Vector3(0, 0, -1), h: 1, all: false };
class Grove {
  constructor(kind, G, lm, bm, D) { this.kind = kind; this.G = G; this.lm = lm; this.bm = bm; this.D = D; this.items = []; this.count = 0; this.group = new THREE.Group(); this.group.name = 'F_' + kind; this.layer = ''; this.vd = new THREE.Vector3(); this.vh = 0; this.cv = [0, 0]; }
  add(m, c) { const e = m.elements; this.items.push({ m, c, x: e[12], y: e[13], z: e[14], s: Math.hypot(e[0], e[1], e[2]), v: true }); this.count++; }
  build() {
    const n = this.count, lod = this.ranges(1); this.sc = 1; this.dyn = [];
    const mk = (g, mat, leaf, name) => { const im = new THREE.InstancedMesh(g, mat, n); im.name = name; im.castShadow = im.receiveShadow = true; im.matrixAutoUpdate = false; im.frustumCulled = false; im.count = 0; if (leaf) im.userData.leaf = true; im.userData.nv = im.userData.na = 0; im.onBeforeRender = function (r, s, cam) { this.count = cam.isOrthographicCamera || GG.view.all ? this.userData.na : this.userData.nv; }; this.group.add(im); return im; };
    { const b = [this.G[0].leaf, this.G[0].bark].map(g => { g.computeBoundingBox(); return g.boundingBox; }); this.R = Math.max(...b.flatMap(q => [-q.min.x, q.max.x, -q.min.z, q.max.z])) * .92; this.H = Math.max(b[0].max.y, b[1].max.y); }
    this.G.forEach((g, i) => {
      for (const e of [g.leaf, g.bark]) e.setAttribute('aLod', konst(lod[i], 4)); g.leaf.setAttribute('aCell', konst(this.cv, 2));
      const L = mk(g.leaf, this.lm, true, 'leaf' + i), B = mk(g.bark, this.bm, false, 'bark' + i); L.instanceMatrix.setUsage(THREE.DynamicDrawUsage); L.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); L.instanceColor.setUsage(THREE.DynamicDrawUsage); B.instanceMatrix = L.instanceMatrix; this.dyn.push({ L, B, r2: 0, l2: -1, n: 0, o: [], st: i < 2 ? 2 : 8, p: new THREE.Vector3(1e9, 0, 0) });
    }); this.reach(1); this.sets = [1]; return this.group;
  }
  stale() { for (const d of this.dyn) d.p.x = 1e9; }
  /* 樹以 160 公尺方格歸檔，每走一段才重整「附近」名單；再遠的樹只剩面片，不必逐棵輪巡 */
  local(p) {
    if (!this.box) { const M = new Map(), S = 160; for (const t of this.items) { const k = Math.floor(t.x / S) + ',' + Math.floor(t.z / S); let b = M.get(k); if (!b) M.set(k, b = [Math.floor(t.x / S) * S, Math.floor(t.z / S) * S, []]); b[2].push(t); } this.box = [...M.values()]; this.np = new THREE.Vector3(1e9, 0, 0); this.near = []; this.gen = 0; }
    if (this.np.distanceToSquared(p) < 400) return this.near; this.np.copy(p); const r = this.D[2] + 34, L = this.near = [], g = ++this.gen; for (const b of this.box) { const dx = Math.max(b[0] - p.x, p.x - b[0] - 160, 0), dz = Math.max(b[1] - p.z, p.z - b[1] - 160, 0); if (dx * dx + dz * dz < r * r) for (const t of b[2]) { if (t.g !== g - 1) t.v = true; t.g = g; L.push(t); } } return L;
  }
  /* 被牆擋住的樹排到名單後段：主鏡頭只畫前段，影子與倒影仍畫全部 */
  cull(C) {
    if (!C) { for (const t of this.items) t.v = true; this.stale(); return; } let ch = false; for (const t of this.local(C.q)) { const r = this.R * t.s, v = !C || C.seen(t.x - r, t.z - r, t.x + r, t.z + r, t.y + this.H * t.s); if (v !== t.v) { t.v = v; ch = true; } } if (!ch) return; this.stale();
    if (C && this.k) this.update(C.q, this.k);   // 名單當幀補排，免得瞬移後第一幀缺樹
  }
  ranges(s) { const [d0, d1, d2] = this.D.map(d => d * s), b0 = d0 * .16, b1 = d1 * .14, b2 = d2 * .12; return [[-2, -1, d0 - b0, d0], [d0 - b0, d0, d1 - b1, d1], [d1 - b1, d1, d2 - b2, d2]]; }
  reach(s) { const [d0, d1, d2] = this.D.map(d => d * s); this.dyn.forEach((d, i) => { const m = d.st + 2, r = [d0, d1, d2][i] + m, l = i ? (i > 1 ? d1 * .86 : d0 * .84) - m : -1; d.r2 = r * r; d.l2 = l > 0 ? l * l : -1; }); }
  /* 飛高時三級樹的分界一起收近 */
  scale(s) { if (s === this.sc) return; this.sc = s; const R = this.ranges(s); this.G.forEach((g, i) => { for (const e of [g.leaf, g.bark]) { const a = e.attributes.aLod; a.array.set(R[i]); a.needsUpdate = true; } }); this.reach(s); this.stale(); }
  cell(a, b) { this.cv = [a, b]; for (const g of this.G) { const e = g.leaf.attributes.aCell; e.array[0] = a; e.array[1] = b; e.needsUpdate = true; } }
  static fit(k) { return k < .62 ? .58 : k < .8 ? .76 : 1; }
  update(p, k) {
    this.k = k; this.scale(Grove.fit(k)); const V = GG.view, turn = this.vd.dot(V.d) < .9925 || Math.abs(this.vh - V.h) > .03, due = turn ? this.dyn : this.dyn.filter(d => d.p.distanceToSquared(p) > d.st * d.st); if (!due.length) return; if (turn) { this.vd.copy(V.d); this.vh = V.h; }
    const dx = this.vd.x, dy = this.vd.y, dz = this.vd.z, cm = Math.cos(Math.min(3.1, this.vh + .19)), put = (d, t) => { const n = d.n++; d.L.instanceMatrix.array.set(t.m.elements, n * 16); const K = d.L.instanceColor.array; K[n * 3] = t.c.r; K[n * 3 + 1] = t.c.g; K[n * 3 + 2] = t.c.b; };
    let mx = 0; for (const d of due) { d.p.copy(p); d.n = 0; d.o.length = 0; mx = Math.max(mx, d.r2); }
    for (const t of this.local(p)) {
      const x = t.x - p.x, y = t.y - p.y, z = t.z - p.z, q = x * x + y * y + z * z; if (q > mx) continue; let c = -1;
      for (const d of due) { if (q > d.r2 || q < d.l2) continue; if (c < 0) { const h = this.H * t.s * .5, r = Math.max(h, this.R * t.s) + 2, a = x * dx + z * dz, b = (y + h) * dy; c = t.v && (q < 400 || a + Math.abs(b) > cm * Math.sqrt(q) - r) ? 1 : 0; } if (c) put(d, t); else d.o.push(t); }
    }
    for (const d of due) { const L = d.L, B = d.B; L.userData.nv = B.userData.nv = d.n; for (const t of d.o) put(d, t); d.o.length = 0; const n = d.n; L.count = B.count = L.userData.na = B.userData.na = n; L.visible = B.visible = n > 0; if (n) for (const [a, w] of [[L.instanceMatrix, 16], [L.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; } }
  }
}
GG.Grove = Grove;

GG.buildFlora = function (q) {
  const T = GG.T, M = GG.M, F = GG.FLORA, D = [27 * q.lod, 96 * q.lod, 96 * q.lod + 90 * Math.min(1.6, q.lod)], few = q.key === 'low' ? .5 : q.key === 'mid' ? .75 : 1; GG.FL = {};
  const S = (p, kind, o) => GG.patch(new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, metalness: 0 }, p)), kind, o), rep = (t, a) => { t = t.clone(); t.repeat.set(a, a); t.needsUpdate = true; return t; };
  M.barks = {}; for (const b of ['locust', 'cypress', 'pine', 'lace', 'cherry']) { const t = T.bark && T.bark[b]; M.barks[b] = c => S(Object.assign({ roughness: .93, color: c }, t ? { map: t[0], normalMap: t[1], normalScale: new THREE.Vector2(1, 1) } : {}), 'wall', { key: 'bark' + (t ? 1 : 0), vpars: F.bvpars, vert: F.bvert, pars: 'varying vec2 vFd;', color: F.fade + (t ? '' : 'diffuseColor.rgb*=.34*(.6+gN(vec2((vWP.x+vWP.z)*9.,vWP.y*1.4))*.7);') + 'diffuseColor.rgb*=.80+gF(vWP.xz*.9+vWP.y*.4)*.36;' }); }
  for (const k in KINDS) {
    const K = KINDS[k], f = FORM[K.f || k], uC2 = { value: new THREE.Color(1, 1, 1) }, lm = S({ map: T.leaves, alphaTest: .42, side: THREE.DoubleSide, roughness: .62, alphaToCoverage: q.msaa > 0 }, 'leaf', { key: 'leaf', uniforms: { tLN: { value: T.leavesN }, uC2 } }), bm = M.barks[K.b](K.bc); K.lm = lm; K.uC2 = uC2;
    for (let v = 0; v < K.v; v++) {
      const R = GG.rng(k.length * 131 + 7 + v * 977), t = grow(f.lv, R, f.len * (v ? .9 : 1), f.r * (v ? 1.12 : 1)), nl = t.tips.length, o = { asp: k === 'willow' ? 1.15 : 1, flatf: k === 'pine' ? 1.3 : 1 }, m0 = few, m1 = Math.min(1, 460 * few / nl), m2 = Math.min(1, 120 * Math.sqrt(few) * (K.far || 1) / nl), G = k === 'willow' ? [m0, m1 * .55, m2 * .7] : [m0, m1, m2], gr = a => Math.pow(m0 / a, .42);
      const sd = (a, st) => { a.step = st; return a; }, geo = [{ leaf: leaves(t.tips, GG.rng(5), G[0], few < 1 ? 1.12 : 1, o), bark: bark(t.wood, q.key === 'low' ? [9, 5, 3, 3] : q.taa ? [18, 8, 5, 3] : [14, 6, 4, 3], f.bark) }, { leaf: leaves(t.tips, GG.rng(5), G[1], gr(G[1]) * (few < 1 ? 1.12 : 1), o), bark: bark(t.wood, k === 'cypress' ? sd([7, 3, 0, 0], 3) : sd(k === 'sabina' ? [7, 3, 0, 0] : q.taa ? [9, 5, 3, 0] : [8, 4, 3, 0], q.taa ? 2 : 3), f.bark) }, { leaf: leaves(t.tips, GG.rng(5), G[2], gr(G[2]) * 1.28, o), bark: bark(t.wood, sd(K.far ? [3, 0, 0, 0] : /cypress|sabina|pine/.test(k) ? [4, 0, 0, 0] : [4, 3, 0, 0], 4), f.bark) }];
      const g = GG.SC['F_' + k + v] = new Grove(k, geo, lm, bm, D); g.uC2 = uC2;
    }
  }
  // 樹池石框
  const b = new GG.Builder(), W = .84, w = .13, h = .055; for (const [a, c, d, e] of [[-W, -W, W, -W + w], [-W, W - w, W, W], [-W, -W + w, -W + w, W - w], [W - w, -W + w, W, W - w]]) b.box('flag', a, -.1, c, d, h, e, [196, 194, 188]); GG.SC.pit = new GG.Scatter('pit', b.geometry('flag'), null, M.flag, { dist: 70 * q.lod, max: 70 * q.lod, cell: 60, cast: false });
};
const tm = new THREE.Matrix4(), tq = new THREE.Quaternion(), tv = new THREE.Vector3(), ts = new THREE.Vector3(), Yax = new THREE.Vector3(0, 1, 0);
GG.treePos = [];
GG.plantTree = function (k, x, y, z, R, s, wd, skip) {
  s = (s || 1) * (.80 + R() * .42); wd = s * (wd || 1); tq.setFromAxisAngle(Yax, R() * 6.283); tm.compose(tv.set(x, y, z), tq, ts.set(wd * (.92 + R() * .16), s, wd * (.92 + R() * .16))); const v = .86 + R() * .28, e = GG.splatAt(x, z), id = 'F_' + k + (R() * KINDS[k].v | 0), col = new THREE.Color(v * (1 + (R() - .5) * .12), v, v * (1 + (R() - .5) * .10)); if (skip) return; GG.SC[id].add(tm.clone(), col); if (Math.abs(x) < 520 && z > -1300 && z < 1130) GG.treePos.push([x, z, k, s]);
  if (y < .5 && e && e[0] < 90 && e[2] < 90) { GG.SC.pit.add(new THREE.Matrix4().makeTranslation(x, y, z)); GG.pits.push([x, z]); } if (y < 60 && (!GG.inWalk || GG.inWalk(x, z, -3))) GG.PH.boxes.push([x - .28, z - .28, x + .28, z + .28, y - 1, y + 3]);
};

/* ---------- 四季 ---------- */
GG.setSeason = function (s) {
  for (const k in KINDS) { const K = KINDS[k]; if (!K.lm) continue; const a = new THREE.Color(K.col[s]), b = new THREE.Color(K.c2[s]), c = K.c[s] || K.c.d; K.lm.color.copy(a).multiplyScalar(k === 'bloom' && s === 'spring' ? 1.15 : 1.5); K.uC2.value.setRGB(b.r / a.r, b.g / a.g, b.b / a.b); for (let v = 0; v < K.v; v++) { const g = GG.SC['F_' + k + v]; if (g && g.dyn) g.cell(c[0], c[1]); } } if (GG.CARDS && GG.app) GG.CARDS.bake(GG.app.R.r);
  const ph = GG.T.photo, g = (ph ? { spring: [.76, .86, .50], summer: [.60, .72, .42], autumn: [.94, .90, .58], winter: [1, .96, .86] } : { spring: [.92, 1.05, .62], summer: [.70, .95, .50], autumn: [1.15, .98, .58], winter: [1.05, .94, .72] })[s]; U.uGrassC.value.setRGB(...g); U.uDry.value = { spring: .15, summer: 0, autumn: .42, winter: 1 }[s]; U.uLit.value = { spring: 0, summer: 0, autumn: 1, winter: .22 }[s]; U.uCan.value.setRGB(...{ spring: [.150, .235, .060], summer: [.062, .130, .034], autumn: [.255, .180, .042], winter: [.2, .16, .12] }[s]); U.uCan2.value.setRGB(...{ spring: [.095, .165, .045], summer: [.090, .150, .040], autumn: [.095, .120, .038], winter: [.2, .16, .12] }[s]); U.uBare.value = s === 'winter' ? 1 : 0;
  if (GG.lotus) GG.lotus.visible = s === 'summer' || s === 'autumn'; if (GG.lotusF) GG.lotusF.visible = s === 'summer'; if (GG.lotusMat) GG.lotusMat.color.set(s === 'summer' ? 0x5c9a4a : 0x9a8848); if (GG.turf) GG.turf.season(s);
};

/* ---------- 草皮、磚縫雜草、落葉 ---------- */
GG.splatAt = (x, z) => { const S = GG.SPLAT, d = GG.splatPx; if (!d) return null; const i = Math.floor((x - S.x) * d.w / S.w), j = Math.floor((z - S.z) * d.h / S.h); if (i < 0 || j < 0 || i >= d.w || j >= d.h) return null; const p = (j * d.w + i) * 4; return [d.d[p], d.d[p + 1], d.d[p + 2], d.a ? d.a[p >> 2] : 0]; };
class Turf {
  constructor(scene, q, blocked) {
    this.R = q.turf; this.blocked = blocked; this.cs = 4; this.per = 256; this.lp = 17; this.live = new Map(); this.free = []; this.key = ''; this.se = 'spring'; const T = GG.T, n = Math.ceil(PI * (this.R + this.cs) ** 2 / (this.cs * this.cs)) + 24; this.n = n; for (let i = n - 1; i >= 0; i--) this.free.push(i);
    const quad = (L) => { const p = [], nr = [], u = [], c = [], a = [], ix = []; L.forEach((v, i) => { v.forEach(e => { p.push(e[0], e[1], e[2]); nr.push(e[8] || 0, e[9] === undefined ? 1 : e[9], e[10] || 0); u.push(e[3], e[4]); c.push(1, 1, 1, 1); a.push(e[5], e[6], e[7], 1); }); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(a, 4)); g.setIndex(ix); g.setAttribute('aLod', konst([-2, -1, this.R * .72, this.R], 4)); return g; };
    const R = GG.rng(3), G = quad([0, 1, 2].map(i => { const A = i * PI / 3 + .2, c = Math.cos(A), s = Math.sin(A), o = (i - 1) * .10, r = i / 3 + .1; return [[-1, 0, .42], [1, 0, .42], [1, 1, 1], [-1, 1, 1]].map(([x, y, sh]) => [c * x * .5 - s * o, y - .03, s * x * .5 + c * o, x > 0 ? 1 : 0, y, y * .5, sh, r, -s * .25, 1, c * .25]); }));
    const P = quad(Array.from({ length: 9 }, () => { const a = R() * 6.28, d = Math.sqrt(R()) * .62, x = Math.cos(a) * d, z = Math.sin(a) * d, r = R() * 6.28, s = .034 + R() * .022, sx = R() < .5 ? 0 : .5, sy = R() < .5 ? 0 : .5, t = (R() - .5) * .7, y = .012 + R() * .012; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const X = (i * Math.cos(r) - j * Math.sin(r)) * s, Z = (i * Math.sin(r) + j * Math.cos(r)) * s; return [x + X, y + Math.abs(i * t) * s * .9 + (j > 0 ? s * .15 : 0), z + Z, sx + (i + 1) / 4, sy + (j + 1) / 4, 0, .8 + R() * .3, .2, t, 1, 0]; }); }));
    const S = (key, color) => GG.patch(new THREE.MeshStandardMaterial({ map: T.leaves, alphaTest: .40, side: THREE.DoubleSide, roughness: .7, vertexColors: true, alphaToCoverage: q.msaa > 0 }), 'leaf', { key, uniforms: { tLN: { value: T.leavesN }, uC2: { value: new THREE.Color(1, 1, 1) }, uGrassC: U.uGrassC }, pars: 'uniform vec3 uGrassC; uniform float uDry;', color });
    const mk = (g, mat, per, name) => { const im = new THREE.InstancedMesh(g, mat, n * per); im.name = name; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.matrixAutoUpdate = false; im.instanceMatrix.array.fill(0); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * per * 3).fill(1), 3); im.instanceColor.setUsage(THREE.DynamicDrawUsage); const c = new THREE.InstancedBufferAttribute(new Float32Array(n * per * 2), 2); c.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aCell', c); im.count = n * per; scene.add(im); return im; };
    this.g = mk(G, S('turf', `diffuseColor.rgb*=mix(uGrassC*vec3(.72,.88,.50),vec3(.74,.62,.40),uDry*.85)*(.80+gF(vWP.xz*.09)*.60);`), this.per, 'turf'); this.l = mk(P, S('litter', ''), this.lp, 'litter'); this.l.visible = false;
  }
  season(s) { this.se = s; this.l.visible = s === 'autumn' || s === 'winter'; this.key = ''; for (const c of this.live.values()) this.free.push(c); this.live.clear(); }
  fill(slot, cx, cz) {
    const cs = this.cs, R = GG.rng(((cx * 73856093) ^ (cz * 19349663)) >>> 0), n = 16, g = this.g, M = g.instanceMatrix.array, K = g.instanceColor.array, C = g.geometry.attributes.aCell.array, o = slot * this.per, win = this.se === 'winter', aut = this.se === 'autumn'; let c = 0; M.fill(0, o * 16, (o + this.per) * 16);
    const put = (x, y, z, w, h, cell, r, gr, b) => { const i = o + c++, a = R() * 6.28, m = i * 16, cw = Math.cos(a) * w, sw = Math.sin(a) * w; M[m] = cw; M[m + 2] = -sw; M[m + 5] = h; M[m + 8] = sw; M[m + 10] = cw; M[m + 12] = x; M[m + 13] = y; M[m + 14] = z; M[m + 15] = 1; K[i * 3] = r; K[i * 3 + 1] = gr; K[i * 3 + 2] = b; C[i * 2] = C[i * 2 + 1] = cell; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (cx + (i + R()) / n) * cs, z = (cz + (j + R()) / n) * cs, e = GG.splatAt(x, z), u = R(), v = R(); if (!e) continue;
      if (e[0] > 128 && e[1] < 110) { const k = sm(120, 200, e[0]), y = GG.hill(x, z); if (u > .35 + k * .65) continue; const h = (.09 + v * .11) * (win ? .7 : aut ? .85 : 1) * (.7 + k * .3), t = .62 + v * .26; put(x, y, z, .26 + R() * .16, h, u < .02 && !win ? 14 : R() < .6 ? 12 : 13, t * (aut && v > .6 ? 1.25 : 1), t, t * .95); }
      else if (e[1] < 60 && u < .03 && Math.abs(x) > 14 && !win) { const X = Math.round(x / .48) * .48 + (v < .5 ? 0 : .24), Z = Math.round(z / .24) * .24; if (this.blocked(X, Z)) continue; const s = .05 + R() * .10; put(X, 0, Z, s * 1.5, s, R() < .5 ? 13 : 14, .75, .9, .62); } }
    const L = this.l, m2 = L.instanceMatrix.array, k2 = L.instanceColor.array, c2 = L.geometry.attributes.aCell.array, o2 = slot * this.lp; let d = 0; m2.fill(0, o2 * 16, (o2 + this.lp) * 16);
    if (aut || win) for (let i = 0; i < this.lp; i++) { const x = (cx + R()) * cs, z = (cz + R()) * cs, e = GG.splatAt(x, z), u = R(), a = R() * 6.28, t = R(); if (!e || u > e[3] / 255 * (win ? .3 : 1.1) + (aut ? .04 : 0) || this.blocked(x, z)) continue; const q = o2 + d++, m = q * 16, y = GG.hill(x, z), s = .85 + R() * .4; m2[m] = Math.cos(a) * s; m2[m + 2] = -Math.sin(a) * s; m2[m + 5] = 1; m2[m + 8] = Math.sin(a) * s; m2[m + 10] = Math.cos(a) * s; m2[m + 12] = x; m2[m + 13] = y; m2[m + 14] = z; m2[m + 15] = 1; const p = t < .5 ? [1.05, .72, .16] : t < .8 ? [.86, .50, .15] : [.62, .40, .20]; k2[q * 3] = p[0]; k2[q * 3 + 1] = p[1]; k2[q * 3 + 2] = p[2]; c2[q * 2] = c2[q * 2 + 1] = 15; }
    for (const [a, s, k] of [[g.instanceMatrix, o * 16, this.per * 16], [g.instanceColor, o * 3, this.per * 3], [g.geometry.attributes.aCell, o * 2, this.per * 2], [L.instanceMatrix, o2 * 16, this.lp * 16], [L.instanceColor, o2 * 3, this.lp * 3], [L.geometry.attributes.aCell, o2 * 2, this.lp * 2]]) { a.addUpdateRange(s, k); a.needsUpdate = true; }
  }
  update(p) {
    const far = p.y - GG.hill(p.x, p.z) > Math.min(this.R, 24); this.g.visible = !far; this.l.visible = !far && (this.se === 'autumn' || this.se === 'winter'); if (far) return; const cs = this.cs, cx = Math.floor(p.x / cs), cz = Math.floor(p.z / cs), key = cx + ',' + cz; if (key === this.key) return; this.key = key; const r = Math.ceil(this.R / cs), want = new Set(), add = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if ((Math.max(0, Math.abs(i) - .5) ** 2 + Math.max(0, Math.abs(j) - .5) ** 2) * cs * cs < this.R * this.R) { const k = (cx + i) + ',' + (cz + j); want.add(k); if (!this.live.has(k)) add.push([k, cx + i, cz + j]); }
    for (const [k, s] of this.live) if (!want.has(k)) { this.free.push(s); this.live.delete(k); } for (const [k, i, j] of add) { if (!this.free.length) break; const s = this.free.pop(); this.live.set(k, s); this.fill(s, i, j); }
  }
}
GG.Turf = Turf;
})();
