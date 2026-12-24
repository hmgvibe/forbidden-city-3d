/* 紫禁城 · sculpt：泥塑引擎。以平滑融合的體積塑形，再以 surface nets 取面；
   獅、鶴、龜、螭首、湖石皆由此而來，各做一次、實例化重複使用。 */
(function () {
'use strict';
const GG = window.GG, PI = Math.PI, clamp = GG.clamp, lerp = GG.lerp;
const W = [255, 255, 255], K = [176, 172, 160], D = [120, 116, 104];

const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 91138233); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
function n3(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = x - i, b = y - j, c = z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); const L = (o, p) => lerp(lerp(h3(i, j + o, k + p), h3(i + 1, j + o, k + p), a), 0, 0); return lerp(lerp(L(0, 0), L(1, 0), b), lerp(L(0, 1), L(1, 1), b), c); }

class Clay {
  constructor() { this.P = []; }
  put(mk, o) { o = o || {}; this.P.push([mk, o.k === undefined ? .04 : o.k, o.c || W, !!o.sub]); return this; }
  /* 橢球；rot 依 X、Y、Z 順序轉動 */
  ell(x, y, z, rx, ry, rz, o) {
    const r = o && o.rot; let R = null; if (r) { const [a, b, c] = r, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c); R = [cc * cb, sc * cb, -sb, cc * sb * sa - sc * ca, sc * sb * sa + cc * ca, cb * sa, cc * sb * ca + sc * sa, sc * sb * ca - cc * sa, cb * ca]; } // 逆旋轉（轉置）
    return this.put(h => { const m = h * .62, a = Math.max(rx, m), b = Math.max(ry, m), c = Math.max(rz, m), M = R ? Math.max(a, b, c) : 0; return { b: R ? [x - M, y - M, z - M, x + M, y + M, z + M] : [x - a, y - b, z - c, x + a, y + b, z + c], f: (X, Y, Z) => { let u = X - x, v = Y - y, w = Z - z; if (R) { const p = R[0] * u + R[1] * v + R[2] * w, q = R[3] * u + R[4] * v + R[5] * w; w = R[6] * u + R[7] * v + R[8] * w; u = p; v = q; } u /= a; v /= b; w /= c; const k0 = Math.sqrt(u * u + v * v + w * w); if (k0 < 1e-4) return -Math.min(a, b, c); u /= a; v /= b; w /= c; return k0 * (k0 - 1) / Math.sqrt(u * u + v * v + w * w); } }; }, o);
  }
  cone(A, ra, B, rb, o) {
    return this.put(h => { const m = h * .62, r0 = Math.max(ra, m), r1 = Math.max(rb, m), dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L = dx * dx + dy * dy + dz * dz || 1e-9; return { b: [Math.min(A[0] - r0, B[0] - r1), Math.min(A[1] - r0, B[1] - r1), Math.min(A[2] - r0, B[2] - r1), Math.max(A[0] + r0, B[0] + r1), Math.max(A[1] + r0, B[1] + r1), Math.max(A[2] + r0, B[2] + r1)], f: (X, Y, Z) => { const u = X - A[0], v = Y - A[1], w = Z - A[2], t = clamp((u * dx + v * dy + w * dz) / L, 0, 1), p = u - dx * t, q = v - dy * t, s = w - dz * t; return Math.sqrt(p * p + q * q + s * s) - (r0 + (r1 - r0) * t); } }; }, o);
  }
  box(x, y, z, a, b, c, o) { return this.put(h => { const m = h * .62, A = Math.max(a, m), B = Math.max(b, m), E = Math.max(c, m), q = Math.min(A, B, E) * .35; return { b: [x - A, y - B, z - E, x + A, y + B, z + E], f: (X, Y, Z) => { const u = Math.abs(X - x) - A + q, v = Math.abs(Y - y) - B + q, w = Math.abs(Z - z) - E + q; return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0) - q; } }; }, o); }
  /* 平滑曲線管；r 為各控制點半徑 */
  tube(pts, r, o) {
    const n = pts.length, at = i => pts[clamp(i, 0, n - 1)], S = (o && o.n) || 3; let pv = pts[0], rv = r[0] === undefined ? r : r[0]; const R = i => r[0] === undefined ? r : r[i];
    for (let i = 0; i < n - 1; i++) for (let s = 1; s <= S; s++) { const t = s / S, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), q = [0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)), w = lerp(R(i), R(i + 1), t); this.cone(pv, rv, q, w, i || s > 1 ? Object.assign({}, o, { k: Math.max(.004, Math.min((o && o.k) || .02, w * .5)) }) : o); pv = q; rv = w; }
    return this;
  }
  /* 對場做起伏：f(x,y,z)→位移（負＝鼓起） */
  disp(box, f) { return this.put(() => ({ b: box, d: f }), {}); }
  sym(f) { f(1); f(-1); return this; }
  /* 螺髻 */
  curl(x, y, z, r, d, o) { o = Object.assign({ k: .012 }, o); this.ell(x, y, z, r, r, r, o); this.ell(x + d[0] * r * .74, y + d[1] * r * .74, z + d[2] * r * .74, r * .5, r * .5, r * .5, Object.assign({}, o, { c: K, k: .006 })); return this; }

  mesh(h, o) {
    o = o || {}; const L = this.P.map(p => { const g = p[0](h); return { f: g.f, d: g.d, b: g.b, k: p[1], c: p[2], sub: p[3] }; }), B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (const p of L) if (!p.sub && p.f) for (let i = 0; i < 3; i++) { B[i] = Math.min(B[i], p.b[i]); B[i + 3] = Math.max(B[i + 3], p.b[i + 3]); }
    const x0 = B[0] - h * 2.5, y0 = B[1] - h * 2.5, z0 = B[2] - h * 2.5, nx = Math.ceil((B[3] - x0) / h) + 3, ny = Math.ceil((B[4] - y0) / h) + 3, nz = Math.ceil((B[5] - z0) / h) + 3, N = nx * ny * nz, F = new Float32Array(N).fill(1), C = new Uint8Array(N * 3), sx = 1, sy = nx, sz = nx * ny;
    for (const p of L) {
      const m = p.k + h * 3.2, i0 = Math.max(0, Math.floor((p.b[0] - m - x0) / h)), i1 = Math.min(nx - 1, Math.ceil((p.b[3] + m - x0) / h)), j0 = Math.max(0, Math.floor((p.b[1] - m - y0) / h)), j1 = Math.min(ny - 1, Math.ceil((p.b[4] + m - y0) / h)), k0 = Math.max(0, Math.floor((p.b[2] - m - z0) / h)), k1 = Math.min(nz - 1, Math.ceil((p.b[5] + m - z0) / h)), k = Math.max(p.k, 1e-4), c = p.c;
      for (let q = k0; q <= k1; q++) for (let j = j0; j <= j1; j++) for (let i = i0, n = i0 + j * sy + q * sz; i <= i1; i++, n++) {
        const X = x0 + i * h, Y = y0 + j * h, Z = z0 + q * h, a = F[n]; if (p.d) { if (a < h * 4) F[n] = a + p.d(X, Y, Z); continue; }
        const d = p.f(X, Y, Z); if (p.sub) { const e = -d, t = clamp(.5 + .5 * (e - a) / k, 0, 1); F[n] = a + (e - a) * t + k * t * (1 - t); continue; }
        const t = clamp(.5 + .5 * (a - d) / k, 0, 1); if (t <= 0) continue; F[n] = a + (d - a) * t - k * t * (1 - t); const g = n * 3; C[g] += (c[0] - C[g]) * t; C[g + 1] += (c[1] - C[g + 1]) * t; C[g + 2] += (c[2] - C[g + 2]) * t;
      }
    }
    if (o.floor !== undefined) for (let q = 0; q < nz; q++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const n = i + j * sy + q * sz; F[n] = Math.max(F[n], o.floor - (y0 + j * h)); }
    const id = new Int32Array(N).fill(-1), P = [], G = [], CO = [], I = [], fs = (x, y, z) => { const a = clamp((x - x0) / h, 0, nx - 1.001), b = clamp((y - y0) / h, 0, ny - 1.001), c = clamp((z - z0) / h, 0, nz - 1.001), i = a | 0, j = b | 0, k = c | 0, u = a - i, v = b - j, w = c - k, n = i + j * sy + k * sz; return ((F[n] * (1 - u) + F[n + 1] * u) * (1 - v) + (F[n + sy] * (1 - u) + F[n + sy + 1] * u) * v) * (1 - w) + ((F[n + sz] * (1 - u) + F[n + sz + 1] * u) * (1 - v) + (F[n + sz + sy] * (1 - u) + F[n + sz + sy + 1] * u) * v) * w; };
    const co = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], ed = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], pr = o.ao || .3, ce = o.cv || pr * .16, UV = [];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const n = i + j * sy + k * sz; let m = 0; for (let e = 0; e < 8; e++) if (F[n + co[e]] < 0) m |= 1 << e; if (m === 0 || m === 255) continue;
      let X = 0, Y = 0, Z = 0, q = 0; for (const e of ed) { const a = m >> e[0] & 1, b = m >> e[1] & 1; if (a === b) continue; const fa = F[n + co[e[0]]], fb = F[n + co[e[1]]], t = fa / (fa - fb), A = e[0], S = e[1]; X += lerp(A & 1, S & 1, t); Y += lerp(A >> 1 & 1, S >> 1 & 1, t); Z += lerp(A >> 2, S >> 2, t); q++; }
      X = x0 + (i + X / q) * h; Y = y0 + (j + Y / q) * h; Z = z0 + (k + Z / q) * h; id[n] = P.length / 3; P.push(X, Y, Z);
      const e = h * .9; let a = fs(X + e, Y, Z) - fs(X - e, Y, Z), b = fs(X, Y + e, Z) - fs(X, Y - e, Z), c = fs(X, Y, Z + e) - fs(X, Y, Z - e); const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l; G.push(a, b, c); if (o.cav) UV.push(clamp((fs(X - a * ce, Y - b * ce, Z - c * ce) + ce) / ce * 1.5, 0, 1), clamp((ce - fs(X + a * ce, Y + b * ce, Z + c * ce)) / ce * 1.5, 0, 1));
      let oc = 0; for (const s of [.22, .5, 1]) { const g = pr * s; oc += clamp((g - fs(X + a * g, Y + b * g, Z + c * g)) / g, 0, 1.4) * .42; }
      const ao = clamp(1 - oc, .12, 1), sk = clamp(ao * (.66 + .4 * b), .1, 1), w = (o.tone || .5) + (1 - (o.tone || .5)) * ao; let g = n; for (const s of co) if (F[n + s] < F[g]) g = n + s; g *= 3; CO.push(C[g] / 255 * w, C[g + 1] / 255 * w, C[g + 2] / 255 * w, sk);
    }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const n = i + j * sy + k * sz, a = F[n] < 0; for (const [s, u, v] of [[sx, sy, sz], [sy, sz, sx], [sz, sx, sy]]) { if (a === F[n + s] < 0) continue; const p = id[n - u - v], q = id[n - v], r = id[n], t = id[n - u]; if (p < 0 || q < 0 || r < 0 || t < 0) continue; a ? I.push(p, q, r, p, r, t) : I.push(p, r, q, p, t, r); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Int8BufferAttribute(G.map(v => Math.round(v * 127)), 3, true)); g.setAttribute('color', new THREE.Uint8BufferAttribute(CO.map(v => Math.round(clamp(v, 0, 1) * 255)), 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.cav ? UV : new Float32Array(P.length / 3 * 2).map((_, i) => i & 1 ? P[(i >> 1) * 3 + 1] : P[(i >> 1) * 3] + P[(i >> 1) * 3 + 2]), 2)); g.setIndex(I); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
GG.Clay = Clay;

/* ================= 銅獅：蹲坐，面向 +z，高 2.55 ================= */
function lion(female) {
  const c = new Clay(), act = female ? 1 : -1; // 雄獅右爪踏繡球，雌獅左爪撫幼獅
  c.ell(0, .72, -.44, .47, .54, .58, { k: .1 }).cone([0, .8, -.4], .44, [0, 1.42, .06], .40, { k: .16 }).ell(0, 1.2, .28, .40, .50, .30, { k: .12 }).cone([0, 1.42, .1], .38, [0, 1.9, .26], .36, { k: .1 });
  c.sym(s => {
    const up = s === act ? 1 : 0;
    c.ell(s * .35, 1.14, .22, .19, .40, .25, { k: .09 }).ell(s * .45, .48, -.34, .22, .42, .50, { k: .05, rot: [-.25, 0, 0] });
    c.tube(up ? [[s * .37, 1.02, .34], [s * .40, .78, .52], [s * .38, .62, .62]] : [[s * .37, 1.02, .34], [s * .39, .62, .45], [s * .38, .28, .50]], [.21, .17, .165], { k: .08 });
    c.ell(s * .39, up ? .8 : .60, up ? .56 : .50, .15, .11, .13, { k: .05 });
    const py = up ? .40 : 0, pz = up ? .14 : 0; c.ell(s * .38, .19 + py, .64 + pz, .19, .13, .26, { k: .06 }); for (let i = -1.5; i < 2; i++) { const tx = s * .38 + i * .098, tz = .83 + pz - Math.abs(i) * .03; c.ell(tx, .16 + py, tz, .055, .085, .11, { k: .015 }).cone([tx, .16 + py, tz + .08], .032, [tx, .08 + py, tz + .13], .012, { k: .008, c: K }); }
    c.ell(s * .50, .15, .14, .15, .11, .34, { k: .05 }); for (let i = -1.5; i < 2; i++) { const tx = s * .50 + i * .078; c.ell(tx, .12, .47 - Math.abs(i) * .03, .045, .075, .09, { k: .012 }); }
    // 腿側火焰紋與肘後鬃卷
    c.tube([[s * .55, .95, .0], [s * .60, 1.12, -.12], [s * .55, 1.3, -.14], [s * .50, 1.36, -.04]], [.05, .06, .05, .035], { k: .015, c: K }); c.tube([[s * .60, .5, -.55], [s * .66, .72, -.62], [s * .60, .92, -.58], [s * .55, .94, -.46]], [.04, .055, .05, .03], { k: .015, c: K });
    // 耳
    c.ell(s * .42, 2.17, .36, .07, .16, .12, { k: .02, rot: [0, 0, s * .45] }).ell(s * .47, 2.18, .43, .035, .10, .07, { k: .02, rot: [0, 0, s * .45], sub: 1 });
  });
  // 頭：額、鼻梁、闊吻、下頷
  c.ell(0, 2.02, .36, .40, .39, .40, { k: .08 }).ell(0, 1.88, .74, .30, .16, .25, { k: .07 }).ell(0, 1.60, .66, .25, .11, .25, { k: .05 }).ell(0, 1.56, .84, .15, .08, .09, { k: .05 });
  c.sym(s => c.ell(s * .16, 1.86, .87, .15, .12, .14, { k: .04 }).ell(s * .31, 1.84, .60, .13, .17, .18, { k: .06 }));
  c.cone([0, 2.04, .90], .10, [0, 2.24, .68], .09, { k: .05 }).ell(0, 2.0, .97, .14, .085, .09, { k: .03 });
  c.ell(0, 1.715, .93, .25, .05, .27, { k: .02, sub: 1 }).ell(0, 1.67, .82, .13, .028, .17, { k: .01, c: K });
  c.sym(s => { c.ell(s * .09, 1.985, 1.01, .065, .06, .06, { k: .02 }).ell(s * .085, 1.965, 1.065, .03, .024, .035, { k: .01, sub: 1 });
    c.cone([s * .17, 1.80, .92], .034, [s * .17, 1.67, .95], .014, { k: .006, c: K }).cone([s * .15, 1.63, .90], .028, [s * .15, 1.73, .93], .012, { k: .006, c: K });
    c.ell(s * .185, 2.09, .80, .115, .085, .06, { k: .03, sub: 1 }).ell(s * .185, 2.085, .775, .082, .080, .080, { k: .004 }).ell(s * .180, 2.085, .862, .028, .030, .022, { k: .004, sub: 1 });
    c.tube([[s * .08, 2.05, .87], [s * .18, 1.985, .87], [s * .29, 2.05, .78]], [.018, .026, .018], { k: .01 });
    c.tube([[s * .07, 2.17, .86], [s * .17, 2.215, .85], [s * .29, 2.20, .76]], [.036, .045, .040], { k: .016 }); [[.08, 2.235, .83, .050], [.165, 2.275, .81, .056], [.25, 2.27, .75, .056], [.325, 2.225, .68, .052]].forEach(q => c.curl(s * q[0], q[1], q[2], q[3], [s * .3, .5, .8])); });
  for (let i = -2; i <= 2; i++) c.ell(i * .055, 1.775, 1.0 - Math.abs(i) * .012, .024, .032, .02, { k: .004, c: K });
  c.ell(0, 2.36, .62, .07, .06, .06, { k: .02 });
  // 螺髻：頭部六環、頸後三環
  const el = [[0, 2.02, .26], [.45, .43, .45]]; [64, 85, 106, 127, 148, 170].forEach((T, r) => { const t = T * PI / 180, n = Math.max(3, Math.round(2 * PI * Math.sin(t) * .45 / .155)); for (let i = 0; i < n; i++) { const a = (i + (r & 1) * .5) / n * PI * 2 + PI / 2, d = [Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a), Math.cos(t)]; if (T < 100 && d[1] < -.30 || d[1] < -.85) continue; c.curl(el[0][0] + d[0] * el[1][0], el[0][1] + d[1] * el[1][1], el[0][2] + d[2] * el[1][2], .083, d); } });
  [[1.64, .43, .40, .16], [1.50, .43, .40, .10], [1.36, .41, .38, .04]].forEach(([y, rx, rz, z], r) => { const n = 18; for (let i = 0; i < n; i++) { const a = (i + (r & 1) * .5) / n * PI * 2, d = [Math.cos(a), 0, Math.sin(a)]; if (d[2] > (r ? .45 : .75)) continue; c.curl(d[0] * rx, y, z + d[2] * rz, .078, d); } });
  for (const [x, y, z, r] of [[0, 1.46, .76, .07], [.13, 1.49, .76, .07], [.25, 1.55, .70, .075], [.34, 1.66, .62, .075], [.07, 1.37, .70, .062], [.20, 1.40, .68, .066]]) for (const s of x ? [1, -1] : [1]) c.curl(s * x, y, z, r, [s * x, -.3, .8]);
  // 項圈、鈴、纓
  { const P = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI * 2; P.push([Math.cos(a) * .43, 1.27 - Math.sin(a) * .05, .16 + Math.sin(a) * .42]); } c.tube(P, .04, { k: .008, c: K, n: 2 }); }
  c.ell(0, 1.09, .62, .10, .11, .10, { k: .008, c: K }).ell(0, 1.03, .72, .06, .014, .05, { k: .006, sub: 1 }); c.sym(s => c.cone([s * .21, 1.2, .57], .035, [s * .23, .96, .58], .07, { k: .01, c: K }).ell(s * .21, 1.2, .58, .05, .045, .05, { k: .006, c: K }));
  // 背脊、尾
  for (let i = 0; i < 6; i++) { const t = i / 5; c.ell(0, lerp(1.28, .62, t), lerp(-.42, -1.0, Math.pow(t, .7)), .06, .075, .06, { k: .015, c: K }); }
  c.tube([[0, .3, -.95], [0, .7, -1.10], [0, 1.08, -1.04], [0, 1.36, -.84]], [.10, .12, .13, .07], { k: .03 }); c.sym(s => c.tube([[s * .06, .85, -1.1], [s * .17, 1.0, -1.08], [s * .16, 1.18, -1.0]], [.05, .06, .035], { k: .012, c: K }));
  if (!female) { const x = act * .38; c.ell(x, .27, .80, .255, .255, .255, { k: .006, c: K }); c.disp([x - .3, 0, .5, x + .3, .56, 1.1], (X, Y, Z) => { const u = X - x, v = Y - .27, w = Z - .8, r = Math.hypot(u, v, w); if (r > .33 || Y > .5) return 0; const g = Math.min(Math.abs(u), Math.abs(v), Math.abs(w), Math.abs(u + v) * .7, Math.abs(v - w) * .7); return g < .022 ? .014 : 0; }); c.tube([[x + act * .22, .3, .8], [x + act * .34, .22, .9], [x + act * .30, .08, 1.0]], [.03, .04, .03], { k: .01, c: K }); }
  else { const x = act * .38; c.ell(x, .22, .84, .15, .13, .27, { k: .01, c: K }).ell(x, .31, 1.10, .12, .115, .12, { k: .02, c: K }).ell(x, .29, 1.21, .07, .05, .06, { k: .02, c: K }); for (const s of [1, -1]) { c.ell(x + s * .09, .40, 1.07, .035, .05, .03, { k: .01, c: K }).cone([x + s * .11, .28, .95], .05, [x + s * .15, .36, .84], .04, { k: .02, c: K }).cone([x + s * .11, .26, .70], .055, [x + s * .15, .10, .62], .045, { k: .02, c: K }).ell(x + s * .045, .345, 1.205, .02, .02, .02, { k: .004, c: K }); } }
  return c;
}
/* 銅鶴：引頸昂首，高 2.2 */
function crane() {
  const c = new Clay(); c.sym(s => { c.tube([[s * .07, 1.02, -.04], [s * .078, .58, .05], [s * .076, .05, -.03]], [.055, .03, .032], { k: .02, c: K }).ell(s * .078, .56, .05, .04, .05, .042, { k: .01, c: K }); for (const a of [-.5, 0, .5]) c.cone([s * .076, .035, -.03], .026, [s * .076 + Math.sin(a) * .15, .02, -.03 + Math.cos(a) * .17], .016, { k: .01, c: K }); c.cone([s * .076, .035, -.03], .024, [s * .076, .02, -.13], .014, { k: .01, c: K }); });
  c.ell(0, 1.16, -.08, .165, .185, .36, { k: .05, rot: [-.22, 0, 0] }).ell(0, 1.24, .15, .13, .16, .17, { k: .06 }).ell(0, 1.10, -.46, .09, .045, .19, { k: .04, c: K });
  c.sym(s => { c.ell(s * .13, 1.21, -.13, .062, .15, .34, { k: .012, rot: [-.2, 0, s * -.12] }); for (let i = 0; i < 4; i++) c.tube([[s * (.13 - i * .025), 1.20 - i * .035, -.32], [s * (.12 - i * .025), 1.10 - i * .03, -.50 - i * .02], [s * (.08 - i * .015), .93 - i * .02, -.60 - i * .025]], [.045, .036, .016], { k: .008, c: i & 1 ? K : W }); });
  c.disp([-.3, .95, -.5, .3, 1.45, .25], (x, y, z) => { if (Math.abs(x) < .1) return 0; const r = Math.hypot(y - 1.42, z - .25); return .011 * Math.max(0, Math.sin(r * 74)) * GG.smooth(.12, .2, r); });
  c.tube([[0, 1.26, .20], [0, 1.44, .38], [0, 1.64, .40], [0, 1.84, .30], [0, 2.02, .32]], [.115, .075, .055, .047, .05], { k: .05, n: 4 }); c.ell(0, 2.08, .37, .052, .056, .085, { k: .03 }).ell(0, 2.13, .35, .034, .025, .05, { k: .01, c: K }).cone([0, 2.09, .43], .032, [0, 2.15, .70], .009, { k: .015, c: K }).cone([0, 2.065, .43], .022, [0, 2.10, .66], .008, { k: .008, c: K }); c.sym(s => c.ell(s * .045, 2.095, .395, .014, .014, .014, { k: .004, c: K }));
  return c;
}
/* 銅龜：龍首龜身 */
function tortoise() {
  const c = new Clay(); c.ell(0, .40, -.06, .40, .30, .55, { k: .03 }); const g = .175, hex = (x, z) => { let m = 9, n = 9; const j0 = Math.round(z / (g * .866)); for (let j = j0 - 1; j <= j0 + 1; j++) { const o = (j & 1) * .5, i0 = Math.round(x / g - o); for (let i = i0 - 1; i <= i0 + 1; i++) { const d = Math.hypot(x - (i + o) * g, z - j * g * .866); if (d < m) { n = m; m = d; } else if (d < n) n = d; } } return [n - m, m]; };
  c.disp([-.5, .40, -.7, .5, .8, .6], (x, y, z) => { const [e, m] = hex(x, z + .06), k = GG.smooth(.40, .47, y); return k * (.022 * (1 - GG.smooth(.0, .035, e)) - .012 * (1 - GG.smooth(0, .08, m)) + .004 * Math.sin(m * 150)); });
  c.ell(0, .335, -.06, .465, .065, .62, { k: .015, c: K }).ell(0, .29, -.06, .36, .11, .5, { k: .04, c: K }); c.disp([-.6, .24, -.8, .6, .42, .7], (x, y, z) => .008 * Math.max(0, Math.sin(Math.atan2(z + .06, x * 1.3) * 26)) * (Math.hypot(x / .465, (z + .06) / .62) > .86 ? 1 : 0));
  for (const s of [1, -1]) for (const f of [1, -1]) { c.tube([[s * .27, .32, f * .34 - .06], [s * .36, .20, f * .42 - .05], [s * .37, .07, f * .43 - .03]], [.12, .095, .095], { k: .03 }).ell(s * .37, .045, f * .43 + .03, .10, .05, .13, { k: .03 }); for (let i = -1; i <= 1; i++) c.cone([s * .37 + i * .06, .045, f * .43 + .11], .034, [s * .37 + i * .075, .02, f * .43 + .19], .014, { k: .01, c: K }); }
  c.tube([[0, .40, .40], [0, .47, .60], [0, .64, .74], [0, .84, .80]], [.15, .125, .105, .105], { k: .05, n: 4 }); c.disp([-.2, .38, .5, .2, .85, .8], (x, y, z) => z > .62 + (y - .6) * .5 ? .010 * Math.max(0, Math.sin((y + z * .5) * 95)) : 0);
  c.ell(0, .94, .86, .12, .11, .15, { k: .05 }).ell(0, .95, 1.03, .10, .06, .13, { k: .04 }).ell(0, .85, .99, .08, .035, .14, { k: .025 }).ell(0, .895, 1.08, .085, .02, .13, { k: .01, sub: 1 }).ell(0, 1.0, 1.13, .055, .035, .035, { k: .015, c: K });
  c.sym(s => { c.ell(s * .035, 1.0, 1.165, .012, .012, .015, { k: .004, sub: 1 }).ell(s * .085, 1.0, .95, .032, .032, .035, { k: .006 }).tube([[s * .05, 1.05, 1.0], [s * .10, 1.065, .95], [s * .13, 1.03, .87]], [.02, .028, .015], { k: .008, c: K }).tube([[s * .06, 1.04, .84], [s * .09, 1.13, .72], [s * .08, 1.16, .58]], [.035, .026, .012], { k: .012, c: K }).tube([[s * .11, .92, .82], [s * .18, .93, .70], [s * .17, 1.0, .62]], [.04, .035, .014], { k: .012, c: K }).cone([s * .06, .91, 1.12], .014, [s * .06, .865, 1.13], .006, { k: .003, c: K }).tube([[s * .03, .82, 1.02], [s * .04, .74, 1.0], [s * .03, .69, .96]], [.03, .022, .01], { k: .01, c: K }); });
  c.tube([[0, .32, -.62], [.05, .24, -.74], [.10, .14, -.78]], [.07, .05, .022], { k: .02 }); return c;
}
/* 螭首：長 .62，口向 +z，頸在 z=0 */
function chi() {
  const c = new Clay(), E = [226, 224, 214]; c.tube([[0, .0, -.08], [0, .02, .10], [0, .05, .26]], [.15, .15, .145], { k: .03 }).ell(0, .07, .34, .145, .14, .16, { k: .04 }).ell(0, .06, .50, .115, .07, .13, { k: .04 }).ell(0, .13, .585, .075, .05, .05, { k: .03 }).ell(0, -.075, .46, .095, .045, .13, { k: .03 });
  c.ell(0, -.015, .56, .085, .026, .15, { k: .012, sub: 1 }).ell(0, -.03, .50, .045, .014, .09, { k: .006, c: E });
  c.sym(s => { c.ell(s * .035, .125, .635, .015, .015, .02, { k: .005, sub: 1 }).ell(s * .10, .135, .44, .042, .042, .045, { k: .008 }).tube([[s * .05, .19, .50], [s * .12, .205, .44], [s * .16, .15, .34]], [.022, .036, .02], { k: .01, c: E }).tube([[s * .07, .19, .34], [s * .10, .255, .18], [s * .09, .25, .02]], [.045, .036, .02], { k: .015, c: E });
    for (const [y, z] of [[.06, .27], [-.05, .25], [.0, .13], [-.10, .13]]) c.curl(s * .135, y, z, .05, [s, 0, -.2], { c: E, k: .01 }); c.cone([s * .075, .02, .555], .017, [s * .072, -.045, .565], .008, { k: .004, c: E }).tube([[s * .10, .02, .56], [s * .155, .04, .50], [s * .15, .09, .44]], [.018, .02, .012], { k: .008, c: E }); });
  c.ell(0, .21, .36, .035, .03, .10, { k: .02, c: E }); return c;
}
/* 望柱頭：雲紋浮雕圓柱、蓮座、寶頂（置於望柱 .95 高處） */
function posthead() {
  const c = new Clay(); c.cone([0, 1.10, 0], .110, [0, 1.36, 0], .110, { k: .01 }).ell(0, 1.045, 0, .132, .030, .132, { k: .012 }).ell(0, .985, 0, .118, .030, .118, { k: .012 }).ell(0, 1.435, 0, .070, .035, .070, { k: .02 });
  c.disp([-.16, 1.07, -.16, .16, 1.40, .16], (x, y, z) => { const a = Math.atan2(z, x), t = (y - 1.07) / .33; let h = 0; for (let i = 0; i < 6; i++) { const A = i * 1.047 + (i & 1 ? .0 : .0), Y = i & 1 ? .32 : .72; let d = a - A; d = Math.atan2(Math.sin(d), Math.cos(d)); const u = d * 1.05, v = (t - Y) * 1.5, q = Math.hypot(u, v); if (q < .55) h = Math.max(h, (.5 + .5 * Math.cos(q * 15 - Math.atan2(v, u))) * (1 - q / .55)); } return -.024 * h + .006; });
  return c;
}
/* 太湖石：瘦皺漏透。約 1.5 寬、2 高 */
function rock(seed, tall) {
  const c = new Clay(), r = GG.rng(seed * 77 + 5), H = tall ? 2.6 : 1.5, n = tall ? 7 : 6; let x = 0, z = 0; const A = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1), w = lerp(tall ? .58 : .70, tall ? .40 : .44, t) * (.85 + r() * .4); A.push([x, t * (H - .3) + .05, z, w]); c.ell(x, t * (H - .3) + .05, z, w * (1 + r() * .35), H / n * (.95 + r() * .5), w * (.7 + r() * .4), { k: .12, rot: [(r() - .5) * .8, r() * 3, (r() - .5) * .8] }); x += (r() - .5) * .34; z += (r() - .5) * .30; }
  for (let i = 0; i < (tall ? 15 : 11); i++) { const q = A[Math.floor(r() * (n - 1)) + 1], a = r() * PI * 2, d = q[3] * (.25 + r() * .8), s = .04 + r() * r() * .17; c.ell(q[0] + Math.cos(a) * d, q[1] + (r() - .5) * .3, q[2] + Math.sin(a) * d, s * (1 + r()), s, s * (1 + r() * 1.6), { k: .07, sub: 1, rot: [(r() - .5), a, 0] }); }
  const o = seed * 13.7; c.disp([-3, -1, -3, 3, 5, 3], (X, Y, Z) => { const a = n3(X * 2.1 + o, Y * 1.5, Z * 2.1), b = 1 - Math.abs(n3(X * 4.6 + o, Y * 3.1 + a * 2, Z * 4.6) * 2 - 1); return (a - .5) * .20 + (b * b - .4) * .11; }); return c;
}

/* 鴟吻：龍首張口吞脊（口朝 +x），身尾上捲，背插劍把。高 1，最後壓扁 z */
function chiwen() {
  const c = new Clay(); c.tube([[-.10, .02, 0], [-.15, .30, 0], [-.10, .60, 0], [.06, .80, 0], [.25, .84, 0], [.36, .73, 0], [.30, .61, 0], [.20, .65, 0]], [.21, .20, .165, .125, .10, .085, .07, .05], { k: .05, n: 5 });
  c.disp([-.42, .02, -.4, .42, 1, .4], (x, y, z) => { if (x > .02 && y < .55) return 0; const a = Math.atan2(y - .55, x - .12) * 5.2, r = Math.hypot(x - .12, y - .55) * 16; return .011 * Math.sin(a * 2) * Math.sin(r + (Math.floor(a) & 1) * 1.6); });
  c.ell(.08, .30, 0, .20, .20, .20, { k: .05 }).cone([.10, .35, 0], .135, [.38, .37, 0], .085, { k: .04 }).cone([.06, .09, 0], .11, [.36, .09, 0], .07, { k: .04 }).ell(.34, .225, 0, .22, .062, .3, { k: .02, sub: 1 }).tube([[.10, .17, 0], [.24, .185, 0], [.34, .22, 0]], [.05, .045, .02], { k: .01, c: D });
  c.tube([[.36, .40, 0], [.45, .44, 0], [.47, .52, 0], [.40, .55, 0], [.37, .50, 0]], [.075, .062, .05, .04, .028], { k: .02, n: 4 });
  c.sym(s => { c.ell(s * 0 + .38, .43, s * .06, .05, .045, .045, { k: .02 }).ell(.17, .44, s * .155, .05, .05, .045, { k: .008 }).ell(.18, .44, s * .20, .018, .018, .015, { k: .004, sub: 1 }).tube([[.27, .46, s * .12], [.19, .515, s * .15], [.08, .50, s * .16], [.03, .43, s * .17]], [.025, .04, .036, .02], { k: .012, c: K }).tube([[.06, .52, s * .10], [-.03, .60, s * .17], [-.02, .70, s * .20], [.05, .72, s * .20]], [.045, .038, .028, .016], { k: .012, c: K });
    c.cone([.34, .32, s * .055], .024, [.335, .22, s * .05], .009, { k: .005, c: W }).cone([.24, .30, s * .09], .018, [.24, .235, s * .085], .008, { k: .005, c: W }).cone([.32, .14, s * .05], .020, [.325, .21, s * .05], .008, { k: .005, c: W });
    for (const [x, y, r] of [[-.02, .38, .055], [-.09, .28, .06], [-.08, .16, .06], [0, .07, .055], [-.19, .22, .05], [-.18, .10, .05]]) c.curl(x, y, s * .20, r, [-.3, .1, s], { k: .012 }); c.tube([[-.14, .42, s * .16], [-.24, .48, s * .17], [-.27, .58, s * .13]], [.04, .035, .014], { k: .012, c: K }); });
  c.cone([-.19, .55, 0], .05, [-.22, .88, 0], .042, { k: .02 }).ell(-.22, .92, 0, .075, .045, .075, { k: .015, c: K }).ell(-.225, .985, 0, .045, .055, .045, { k: .012 }); for (const a of [-1, 1]) c.tube([[-.22, .93, 0], [-.22 + a * .07, .98, 0], [-.22 + a * .08, 1.05, 0]], [.03, .028, .012], { k: .01 });
  c.ell(-.34, .33, 0, .075, .085, .10, { k: .03 }).cone([-.36, .34, 0], .055, [-.46, .37, 0], .035, { k: .02 }); c.sym(s => c.tube([[-.34, .39, s * .05], [-.31, .46, s * .07], [-.33, .52, s * .07]], [.024, .02, .01], { k: .008, c: K }));
  for (let i = 0; i < 6; i++) { const t = i / 5; c.ell(lerp(-.32, -.02, t * t), lerp(.46, .93, t), 0, .045, .05, .035, { k: .012, c: K }); } return c;
}
/* 垂獸：伏地龍首 */
function drape() {
  const c = new Clay(); c.ell(-.10, .28, 0, .26, .27, .19, { k: .05 }).cone([0, .36, 0], .19, [.30, .36, 0], .11, { k: .05 }).cone([0, .14, 0], .13, [.26, .12, 0], .08, { k: .04 }).ell(.28, .235, 0, .16, .045, .25, { k: .02, sub: 1 }).ell(.37, .43, 0, .06, .055, .09, { k: .03 });
  c.sym(s => { c.ell(.12, .47, s * .12, .055, .055, .05, { k: .008 }).tube([[.22, .50, s * .10], [.13, .56, s * .13], [.02, .53, s * .14]], [.03, .045, .025], { k: .012, c: K }).tube([[.0, .54, s * .09], [-.12, .72, s * .13], [-.10, .90, s * .15], [-.02, .96, s * .15]], [.055, .045, .035, .016], { k: .015 }); for (const [x, y, r] of [[-.12, .42, .07], [-.18, .28, .07], [-.10, .14, .07], [-.28, .36, .06], [-.28, .18, .06]]) c.curl(x, y, s * .17, r, [-.3, 0, s]); c.cone([.30, .30, s * .05], .022, [.30, .20, s * .05], .008, { k: .006 }); }); return c;
}
/* 走獸：面向 +x，高 1。1 龍 2 鳳 3 獅／狻猊 4 天馬／海馬 5 狎魚 6 獬豸／斗牛 7 行什；0 騎鳳仙人 */
function beast(t) {
  const c = new Clay(), bird = (y, L) => { c.ell(-.02, y, 0, .24 * L, .17, .15, { k: .04 }); c.tube([[.12 * L, y + .05, 0], [.26 * L, y + .20, 0], [.24 * L, y + .38, 0], [.30 * L, y + .46, 0]], [.11, .07, .055, .06], { k: .04 }); c.cone([.30 * L, y + .46, 0], .05, [.44 * L, y + .43, 0], .014, { k: .015 }).tube([[.27 * L, y + .50, 0], [.22 * L, y + .58, 0], [.14 * L, y + .59, 0]], [.03, .025, .01], { k: .01 }); for (const a of [-1, 0, 1]) c.tube([[-.18 * L, y + .02, a * .05], [-.36 * L, y + .16 + Math.abs(a) * -.03, a * .10], [-.44 * L, y + .40, a * .13], [-.36 * L, y + .52, a * .14]], [.065, .055, .05, .025], { k: .015, c: K }); c.sym(s => c.ell(-.05, y + .03, s * .13, .20, .12, .05, { k: .012, c: K, rot: [0, 0, .2] })); };
  if (t === 0) { bird(.30, 1.15); c.sym(s => c.cone([.02, .22, s * .07], .04, [.05, .03, s * .08], .035, { k: .02 })); c.cone([-.02, .42, 0], .17, [-.01, .72, 0], .10, { k: .03 }).ell(0, .86, 0, .085, .10, .085, { k: .015 }).ell(0, .965, 0, .07, .05, .07, { k: .01, c: K }).ell(0, 1.02, 0, .035, .04, .035, { k: .01, c: K }); c.sym(s => c.tube([[-.01, .70, s * .10], [.06, .60, s * .15], [.15, .60, s * .05]], [.055, .05, .04], { k: .02 })); return c; }
  if (t === 2) { bird(.36, 1); c.sym(s => c.cone([.0, .28, s * .06], .04, [.03, .05, s * .07], .03, { k: .02 }).ell(.06, .035, s * .07, .08, .035, .045, { k: .01 })); return c; }
  if (t === 7) { c.cone([0, .30, 0], .13, [0, .62, 0], .12, { k: .04 }).ell(.03, .82, 0, .12, .12, .11, { k: .03 }).cone([.10, .79, 0], .05, [.21, .75, 0], .025, { k: .02 }); c.sym(s => { c.tube([[0, .30, s * .07], [.05, .18, s * .09], [-.01, .04, s * .09]], [.075, .06, .05], { k: .02 }).ell(.05, .03, s * .09, .09, .035, .05, { k: .01 }).tube([[0, .60, s * .12], [.08, .48, s * .17], [.15, .50, s * .04]], [.05, .045, .04], { k: .015 }).ell(-.10, .58, s * .17, .06, .24, .05, { k: .012, c: K, rot: [s * .35, 0, .25] }).ell(.0, .90, s * .10, .03, .05, .03, { k: .01 }).ell(.12, .86, s * .05, .02, .02, .02, { k: .004 }); }); c.cone([.16, .10, 0], .028, [.16, .66, 0], .032, { k: .008, c: K }); return c; }
  c.ell(-.10, .22, 0, .20, .20, .17, { k: .04 }).cone([-.08, .26, 0], .16, [.05, .58, 0], .125, { k: .08 }); c.sym(s => c.cone([.09, .48, s * .08], .062, [.15, .07, s * .09], .048, { k: .03 }).ell(.18, .04, s * .09, .075, .04, .052, { k: .015 }).ell(-.06, .16, s * .15, .15, .14, .07, { k: .02 }).ell(.03, .04, s * .16, .11, .04, .05, { k: .015 }));
  if (t !== 5) c.tube([[-.27, .12, 0], [-.35, .30, 0], [-.28, .48, 0], [-.18, .52, 0]], [.05, .055, .05, .03], { k: .015, c: K }); else { c.ell(-.31, .30, .0, .05, .15, .10, { k: .02, c: K, rot: [0, 0, .5] }).ell(-.39, .46, .06, .04, .11, .05, { k: .015, c: K }).ell(-.39, .46, -.06, .04, .11, .05, { k: .015, c: K }); c.disp([-.4, .1, -.3, .2, .6, .3], (x, y) => .010 * Math.sin(x * 55) * Math.sin(y * 55)); }
  if (t === 4) { c.cone([.05, .58, 0], .11, [.12, .82, 0], .08, { k: .04 }).cone([.10, .84, 0], .085, [.29, .70, 0], .052, { k: .03 }); for (let i = 0; i < 6; i++) c.ell(.06 - i * .022, .93 - i * .075, 0, .045, .045, .03, { k: .01, c: K }); c.sym(s => c.cone([.08, .90, s * .05], .032, [.07, 1.0, s * .055], .012, { k: .01 }).ell(.18, .82, s * .065, .018, .018, .015, { k: .004 }).ell(-.08, .46, s * .16, .13, .13, .035, { k: .01, c: K, rot: [0, 0, .5] }).ell(-.16, .55, s * .17, .09, .11, .03, { k: .01, c: K, rot: [0, 0, .7] })); return c; }
  c.ell(.09, .76, 0, .145, .14, .135, { k: .04 }).cone([.14, .75, 0], .095, [.29, .73, 0], .07, { k: .03 }).cone([.12, .66, 0], .07, [.26, .635, 0], .045, { k: .02 }).ell(.26, .685, 0, .10, .020, .12, { k: .01, sub: 1 }).ell(.32, .775, 0, .04, .035, .055, { k: .015 });
  c.sym(s => { c.ell(.17, .83, s * .085, .028, .028, .025, { k: .005 }).tube([[.22, .86, s * .07], [.15, .885, s * .09], [.08, .86, s * .10]], [.018, .026, .015], { k: .008, c: K }); if (t === 1 || t === 5) c.tube([[.06, .87, s * .06], [-.05, .96, s * .09], [-.10, 1.05, s * .09]], [.036, .028, .012], { k: .01, c: K }); if (t === 6) c.tube([[.07, .87, s * .08], [.04, .97, s * .14], [.09, 1.05, s * .12]], [.04, .032, .012], { k: .01, c: K }); if (t !== 3) c.ell(.03, .84, s * .13, .05, .035, .03, { k: .01 }); });
  if (t === 3) for (const [T, n] of [[95, 9], [130, 7], [165, 3]]) for (let i = 0; i < n; i++) { const a = i / n * PI * 2, q = T * PI / 180, d = [Math.cos(q), Math.sin(q) * Math.sin(a), Math.sin(q) * Math.cos(a)]; c.curl(.08 + d[0] * .15, .76 + d[1] * .15, d[2] * .14, .048, d, { k: .01 }); } else for (let i = 0; i < 5; i++) c.ell(-.02 - i * .028, .84 - i * .10, 0, .045, .05, .03, { k: .012, c: K }); return c;
}
/* 宮貓：坐姿或揣手；a 主色 b 淺色 d 斑紋 */
function cat(o) {
  const c = new Clay(), { a, b, d, sit, head, stripe } = o, A = { c: a, k: .03 }, Bc = { c: b, k: .02 };
  if (head) {
    c.ell(0, .052, .005, .088, .070, .076, A).ell(0, .028, .062, .040, .028, .030, Bc).ell(0, .012, .058, .025, .018, .022, Bc); c.sym(s => c.ell(s * .045, .032, .045, .032, .030, .030, { c: a, k: .015 }).ell(s * .017, .030, .082, .018, .015, .014, { c: b, k: .008 }).cone([s * .050, .092, .0], .030, [s * .066, .138, -.004], .007, { c: a, k: .012 }).ell(s * .056, .108, .022, .013, .019, .010, { c: [200, 120, 104], k: .004, sub: 0 }).ell(s * .035, .060, .068, .0185, .0165, .012, { c: [150, 176, 60], k: .002 }).ell(s * .0345, .060, .0795, .0062, .0120, .004, { c: [4, 4, 3], k: .001 })); c.ell(0, .044, .094, .0085, .006, .006, { c: [190, 96, 88], k: .002 });
    if (stripe) for (const x of [-.024, 0, .024]) c.cone([x, .112, .024], .008, [x * .8, .094, .054], .007, { c: d, k: .004 }); return c;
  }
  if (sit) { c.ell(0, .11, -.07, .098, .11, .115, A).cone([0, .13, -.05], .092, [0, .30, .035], .062, { c: a, k: .05 }).ell(0, .235, .060, .050, .085, .040, Bc); c.sym(s => c.ell(s * .078, .075, -.04, .045, .072, .085, { c: a, k: .02 }).cone([s * .038, .20, .062], .034, [s * .036, .045, .088], .023, { c: a, k: .02 }).ell(s * .036, .020, .103, .026, .020, .038, { c: b, k: .012 }).ell(s * .085, .020, .045, .027, .020, .050, { c: b, k: .012 }));
    if (stripe) for (let i = 0; i < 5; i++) c.tube([[-.064, .13 + i * .032, -.085 + i * .028], [0, .195 + i * .030, -.146 + i * .032], [.064, .13 + i * .032, -.085 + i * .028]], [.010, .013, .010], { c: d, k: .008 }); }
  else { c.ell(0, .095, -.05, .112, .092, .185, A).ell(0, .10, .10, .085, .078, .085, { c: a, k: .04 }).ell(0, .070, .155, .055, .050, .045, Bc); c.sym(s => c.ell(s * .045, .025, .170, .034, .024, .050, { c: b, k: .015 }).ell(s * .085, .065, -.13, .050, .060, .080, { c: a, k: .025 })); if (stripe) for (let i = 0; i < 5; i++) { const z = -.18 + i * .062; c.tube([[-.090, .11, z], [0, .178 - Math.abs(i - 2) * .006, z], [.090, .11, z]], [.010, .013, .010], { c: d, k: .008 }); } }
  return c;
}
/* 朝臣：石青補服、披領、朝珠、暖帽花翎。面向 +z，高約 1.9 */
GG.manGeo = function () {
  const c = new Clay(), C = GG.C, navy = C(0x1e2840), blue = C(0x2f5290), gold = C(0xd9a93c), skin = C(0xdcae8e), red = C(0xb52c20), blk = C(0x16120f), cor = C(0xa83a28), jade = C(0x6a9ab0), g = C(0x24503c);
  c.cone([0, -.20, 0], .275, [0, .80, 0], .19, { c: navy }).cone([0, -.20, 0], .280, [0, .02, 0], .262, { c: blue, k: .01 }).ell(0, .30, 0, .245, .016, .245, { c: gold, k: .006 }).cone([0, .80, 0], .19, [0, 1.24, 0], .185, { c: navy, k: .06 }).ell(0, 1.32, 0, .235, .10, .16, { c: navy, k: .05 }).ell(0, 1.395, .005, .25, .035, .22, { c: blue, k: .012 }).cone([0, 1.40, 0], .06, [0, 1.50, .01], .055, { c: skin, k: .01 });
  c.ell(0, 1.585, .015, .092, .122, .125, { c: skin, k: .02 }).ell(0, 1.575, .145, .018, .032, .022, { c: skin, k: .012 }).ell(0, 1.625, .10, .085, .012, .045, { c: skin, k: .012 }); c.sym(e => { c.ell(e * .092, 1.58, .01, .016, .034, .026, { c: skin, k: .006 }).ell(e * .034, 1.598, .132, .016, .008, .012, { c: blk, k: .002 }); c.tube([[e * .21, 1.32, 0], [e * .31, 1.12, .06], [e * .22, 1.0, .24], [e * .07, 1.02, .33]], [.085, .095, .088, .08], { c: navy, k: .03 }).ell(e * .055, 1.03, .36, .05, .062, .05, { c: blue, k: .008 }).ell(e * .10, .05, .07, .07, .055, .16, { c: blk, k: .02 }); });
  c.box(0, 1.17, .175, .115, .115, .045, { c: gold, k: .006 }).box(0, 1.17, .195, .075, .075, .045, { c: jade, k: .006 }).box(0, 1.14, -.160, .105, .105, .045, { c: gold, k: .006 }).ell(0, 1.505, .11, .035, .035, .025, { c: blk, k: .01 });
  c.tube([[-.10, 1.41, .16], [-.13, 1.20, .235], [0, .92, .24], [.13, 1.20, .235], [.10, 1.41, .16]], [.014, .015, .02, .015, .014], { c: cor, k: .004 });
  c.ell(0, 1.685, .005, .165, .034, .19, { c: blk, k: .008 }).cone([0, 1.72, 0], .115, [0, 1.80, 0], .045, { c: red, k: .01 }).ell(0, 1.865, 0, .024, .034, .028, { c: gold, k: .006 }).tube([[0, 1.80, -.04], [0, 1.74, -.24], [0, 1.58, -.34]], [.02, .024, .03], { c: g, k: .006 }).tube([[0, 1.52, -.12], [0, 1.30, -.24], [0, .85, -.22]], [.026, .024, .018], { c: blk, k: .006 });
  return c.mesh(.031, { ao: .10, tone: .55, floor: .02 }).scale(1.06, 1, .80);
};
GG.catGeo = (o) => cat(o).mesh(o.head ? .0062 : .0095, { ao: .03, tone: .6 });

/* 註冊實例 */
GG.buildSculpts = function (q) {
  const S = GG.SC, M = GG.M, hi = q.key === 'low' ? 1.5 : 1, far = 34 * q.lod;
  const add = (n, near, fr, mat, o) => { S[n] = new GG.Scatter(n, near, fr, M[mat], Object.assign({ dist: far, max: 320, cell: 40, colored: true }, o)); };
  for (const [n, f] of [['lionM', false], ['lionF', true]]) { const c = lion(f), a = c.mesh(.038 * hi, { cav: 1 }), b = c.mesh(.095, { cav: 1 }); add(n + 'b', a, b, 'bronze', { dist: far * 1.2 }); add(n + 'g', a, b, 'metal', { dist: far * 1.2 }); }
  { const c = crane(); add('crane', c.mesh(.022 * hi, { cav: 1, cv: .03 }), c.mesh(.055, { cav: 1, cv: .05 }), 'bronze'); } { const c = tortoise(); add('tortoise', c.mesh(.024 * hi, { cav: 1, cv: .035 }), c.mesh(.06, { cav: 1, cv: .06 }), 'bronze'); }
  { const c = chi(), a = c.mesh(.027 * hi, { tone: .72, ao: .10 }).scale(1.3, 1.25, 1.42), b = c.mesh(.15, { tone: .8, ao: .10 }).scale(1.3, 1.25, 1.42); const f = S.chi.far; S.chi = new GG.Scatter('chi', a, b, M.marble, { dist: 14 * q.lod, max: 85 * q.lod, cell: 48, castFar: false }); S.chi.keep = true; S.chiF = new GG.Scatter('chiF', null, f, M.marble, { dist: 85 * q.lod, max: 430, cell: 48, castFar: false }); GG.SC.chiF.beyond = true; }
  // 屋脊：近景泥塑、遠景簡形；大殿的鴟吻與垂獸另用細模，可看得更遠
  { const A = { ao: .16, tone: .62 }, D = q.lod, G = M.glaze, sc = (n, a, b, d, m, cell, cf) => { S[n] = new GG.Scatter(n, a, b, G, { dist: d * D, max: m * D, cell, colored: true, castFar: !!cf }); }, cw = chiwen(), dr = drape(), z = g => g.scale(1, 1, .66);
    const cf = S.chiw.far, hf = S.headb.far, bf = S.beast.far, xf = S.xian.far; sc('chiwL', z(cw.mesh(.030 * hi, A)), z(cw.mesh(.060, A)), 95, 1200, 160, 1); sc('chiw', z(cw.mesh(.052 * hi, A)), cf, 22, 520, 60, 1); sc('headbL', dr.mesh(.040 * hi, A), hf, 60, 420, 90); sc('headb', dr.mesh(.075 * hi, A), hf, 16, 240, 60);
    sc('xian', beast(0).mesh(.052 * hi, A), xf, 24, 180, 60); sc('beast', null, bf, 24, 180, 60); S.beast.beyond = true; for (let i = 1; i < 8; i++) sc('bt' + i, beast(i).mesh(.052 * hi, A), null, 24, 1e4, 60); }
  S.postc = new GG.Scatter('postc', posthead().mesh(.017 * hi, { ao: .04, tone: .5 }), null, M.marble, { dist: 9 * q.lod, cell: 36, cast: false });
  for (let i = 0; i < 6; i++) { const c = rock(i + 1, i > 2); add('rock' + i, c.mesh(.105 * hi, { ao: .5, tone: .36 }), c.mesh(.27, { ao: .5, tone: .30 }), 'rock', { dist: 26 * q.lod, cell: 60, max: 210 }); }
};
GG.sculptures = { lion, crane, tortoise, chi, rock, chiwen, drape, beast, cat, posthead };
})();
