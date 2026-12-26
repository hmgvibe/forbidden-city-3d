/* 紫禁城 · world：種樹布局、水面倒影、全城組裝流程、遠近細節管理 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, clamp = GG.clamp, lerp = GG.lerp, U = GG.U, PI = Math.PI, W3 = [255, 255, 255];
const WY = GG.WATER_Y = -1.7;

/* ---------- 種樹 ---------- */
const ts = new THREE.Vector3();
function inPoly(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
GG.inPoly = inPoly;
function occTest() { const G = new Map(), S = 16; for (const r of GG.occ) for (let i = Math.floor(r[0] / S); i <= Math.floor(r[2] / S); i++) for (let j = Math.floor(r[1] / S); j <= Math.floor(r[3] / S); j++) { const k = i + ',' + j; (G.get(k) || G.set(k, []).get(k)).push(r); } return (x, z, m) => { const l = G.get(Math.floor(x / S) + ',' + Math.floor(z / S)); return !!l && l.some(r => x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m); }; }
function plantAll(D, holes, q) {
  const R = GG.rng(2024), occ = occTest(), wet = holes.concat(GG.MOAT || []), wat = (x, z) => [0, .9, -.9].some(d => wet.some(h => inPoly(h, x + d, z + Math.abs(d)) || d && inPoly(h, x + d, z - .9))), near = new Map(), key = (x, z) => Math.floor(x / 8) + ',' + Math.floor(z / 8), ok = (x, z, d) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = near.get(key(x + i * 8, z + j * 8)); if (l && l.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < d * d)) return false; } return true; };
  const late = (x, z, m) => (GG.occLate || []).some(r => x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m); // 後來增建處：照舊抽樹位，落在上面的不種，別處的樹不受影響
  GG.blockedAt = (x, z) => occ(x, z, .05) || late(x, z, .05) || wat(x, z);
  const wallsNear = (x, z) => GG.PH.boxes.length && WB(x, z), bx = new Map(); for (const b of GG.PH.boxes) { if (b[4] > 1.5) continue; for (let i = Math.floor((b[0] - 1) / 8); i <= Math.floor((b[2] + 1) / 8); i++) for (let j = Math.floor((b[1] - 1) / 8); j <= Math.floor((b[3] + 1) / 8); j++) { const k = i + ',' + j; (bx.get(k) || bx.set(k, []).get(k)).push(b); } } const WB = (x, z) => { const l = bx.get(key(x, z)); return !!l && l.some(b => x > b[0] - .9 && x < b[2] + .9 && z > b[1] - .9 && z < b[3] + .9); };
  /* 臺面：瓊華島的臺地高出山形半公尺，樹腳隨臺面；其餘落在臺基、臺階上的一律不種 */
  const fl = new Map(); for (const f of GG.PH.floors.filter(f => !f.late).concat(GG.PH.ramps.map(r => [r[0], r[1], r[2], r[3], Math.max(r[6], r[9]), r]))) for (let i = Math.floor(f[0] / 16); i <= Math.floor(f[2] / 16); i++) for (let j = Math.floor(f[1] / 16); j <= Math.floor(f[3] / 16); j++) { const k = i + ',' + j; (fl.get(k) || fl.set(k, []).get(k)).push(f); }
  const lift = (x, z, y) => { let h = 0; for (const f of fl.get(Math.floor(x / 16) + ',' + Math.floor(z / 16)) || []) if (x > f[0] - .3 && x < f[2] + .3 && z > f[1] - .3 && z < f[3] + .3) { const r = f[5], H = r ? lerp(r[6], r[9], clamp(((x - r[4]) * (r[7] - r[4]) + (z - r[5]) * (r[8] - r[5])) / ((r[7] - r[4]) ** 2 + (r[8] - r[5]) ** 2 || 1), 0, 1)) : f[4]; if (H > y + .1 && H < y + 7) h = Math.max(h, H - y); } return h; };
  const put = (k, x, z, d, s, m, wd) => { if (Math.abs(x) < 3.2 && z > -745) return false; const y0 = GG.hill(x, z) + (GG.hillLift || 0), up = lift(x, z, y0); if (up && (x > -560 || z > -700 || up > .8)) return false; if (occ(x, z, m === undefined ? 1.2 : m) || wat(x, z) || wallsNear(x, z) || blocks(x, z) || !ok(x, z, d || 3)) return false; const kk = key(x, z); (near.get(kk) || near.set(kk, []).get(kk)).push([x, z]); GG.plantTree(k, x, y0 + up, z, R, s, wd, late(x, z, m === undefined ? 1.2 : m)); return true; };
  const eyes = []; if (GG.PLACES) { for (const v of GG.PLACES.map(p => p.view).concat(...GG.TOUR.map(t => t[2]))) { if (v[1] > GG.hill(v[0], v[2]) + 13) continue; const dx = v[3] - v[0], dz = v[5] - v[2], l = Math.hypot(dx, dz) || 1; eyes.push([v[0], v[2], dx / l, dz / l, Math.min(l - 2, 26)]); } }
  const blocks = (x, z) => eyes.some(e => { const ax = x - e[0], az = z - e[1], t = clamp(ax * e[2] + az * e[3], 0, e[4]); return Math.hypot(ax - e[2] * t, az - e[3] * t) < 2.6 + Math.max(0, 6 - t) * .3; });
  /* 各殿門前正中的甬路不立樹：樹冠取自衛星，樹心略有誤差，移到路旁 */
  const lanes = Object.values(GG.named || {}).concat(GG.fronts || []).filter(h => h.z > -640 && h.z < 470 && h.y < 9).map(h => { const f = h.face || 's', d = f === 's' ? [0, 1] : f === 'n' ? [0, -1] : f === 'e' ? [1, 0] : [-1, 0], m = (f === 's' || f === 'n' ? h.D : h.D) / 2; return [h.x + d[0] * m, h.z + d[1] * m, d[0], d[1], clamp(h.W * .1, 2.1, 3.2), 'porch' in h ? 15 : 13]; });
  const lane = (x, z) => { for (const l of lanes) { const dx = x - l[0], dz = z - l[1], t = dx * l[2] + dz * l[3]; if (t < 0 || t > l[5]) continue; const c = dx * -l[3] + dz * l[2], w = l[4] + .7; if (Math.abs(c) < w) { const k = (c < 0 ? -w : w) - c; return [x - l[3] * k, z + l[2] * k]; } } return null; };
  const pick = (w) => { let t = R() * w.reduce((a, b) => a + b[1], 0); for (const [k, p] of w) if ((t -= p) < 0) return k; return w[0][0]; };
  D.trees.forEach(t => put(pick([['cypress', 5], ['pine', 1.5], ['lace', .8], ['bloom', 1]]), t[0], t[1], 2, .85, .2));
  for (const g of D.grass) { const P = g[2], xs = P.map(p => p[0]), zs = P.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), cz = (z0 + z1) / 2, cx = (x0 + x1) / 2, ar = (x1 - x0) * (z1 - z0), gd = g[1]; const w = gd ? [['cypress', 4], ['pine', 1.4], ['lace', .8], ['bloom', 3], ['ginkgo', 1]] : cz > 120 ? [['locust', 5], ['cypress', 3], ['ginkgo', 1.2], ['bloom', 1]] : [['locust', 4], ['cypress', 3], ['pine', 1], ['ginkgo', 1]], d = gd ? 7.5 : 6.2, N = Math.min(400, ar / (d * d) * 1.6 | 0); if (cz < 120 && cz > -560 && Math.abs(cx) < 372) continue; for (let i = 0; i < N; i++) { const x = lerp(x0, x1, R()), z = lerp(z0, z1, R()); if (inPoly(P, x, z)) put(pick(w), x, z, d); } }
  GG.southTrees(put, R, q); GG.gaoxuanTrees(put, R);
  for (const r of D.rows) { if (Math.abs(r[0][0]) < 60 && r[0][1] > 480) continue; let carry = 3; for (let i = 0; i < r.length - 1; i++) { const a = r[i], b = r[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; carry < l; carry += 7) { const t = carry / l, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); if (z > 470 || z < -1235) continue; put(Math.abs(x) > 380 ? 'willow' : 'locust', x, z, 4, 1, .3); } carry -= l; } }
  for (let z = -640; z < 460; z += 9) for (const s of [-1, 1]) if (z < 226 || z > 288) put('willow', s * 454.5 + (R() - .5), z + R() * 2, 4); for (let x = -440; x < 440; x += 10) { if (Math.abs(x) > 40) put('willow', x + R() * 3, -648.5, 4); if (Math.abs(x) > 110) put('willow', x + R() * 3, 467.5, 4); }
  // 城內樹木：樹冠位置與冠幅取自衛星影像，每株三數 x,z,碼（末位常綠否，其餘為冠半徑的兩倍）
  { const V = D.grove || [], RR = { cypress: 1.6, sabina: 3.4, pine: 2.6, lace: 2.4, locust: 6, ginkgo: 4.4, bloom: 3 }, old = (x, z) => Math.abs(x) < 69 && z < -430 || x > 233 && x < 273 && z < -335 || x < -232 && x > -290 && z > -115 && z < -10, court = (x, z) => z < -200 && Math.abs(x) > 62 && Math.abs(x) < 232 && !(x < -180 && z < -460), gates = D.g.map(g => [g[1], g[2], g[5] === 'x', (g[5] === 'x' ? g[3] : g[4]) / 2 + .6]), door = (x, z) => gates.some(g => Math.abs(g[2] ? x - g[0] : z - g[1]) < g[3] && Math.abs(g[2] ? z - g[1] : x - g[0]) < 7);
    for (let i = 0; i < V.length; i += 3) { const x = V[i], z = V[i + 1], c = V[i + 2], e = c & 1, r = (c >> 1) / 2, yard = court(x, z), o = old(x, z); if (door(x, z)) continue;
      const k = x > 118 && x < 190 && z > -66 && z < 72 ? 'pine' : pick(e || o && R() < .55 ? r > 2.6 ? [['sabina', 7], ['pine', 1.8], ['lace', .8]] : [['cypress', 7], ['pine', 1.2]] : yard ? [['bloom', 4], ['locust', r > 2.8 ? 2 : .4], ['sabina', 1]] : r < 2.4 ? [['bloom', 4], ['cypress', 2]] : [['locust', 3], ['sabina', 1.2], ['ginkgo', 1.2], ['bloom', r < 3 ? 1.5 : .3]]);
      const h = k === 'cypress' ? clamp(.72 + r * .10, .8, 1.2) * (yard ? .8 : 1) : k === 'sabina' ? clamp(.62 + r * .115, .8, 1.2) : clamp(r / RR[k] * 1.12, .55, k === 'locust' ? 1.05 : 1.3), wd = k === 'cypress' ? clamp(r / 1.6 / h, 1, 1.5) : clamp(r * 1.06 / RR[k] / h, .85, 1.35); { let px = x + (R() - .5) * .5, pz = z + (R() - .5) * .5; const q = lane(px, pz); if (q) { px = q[0]; pz = q[1]; } put(k, px, pz, 2.6, h, .25, wd); } } }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) put('locust', -141 + s * 6, 150 + i * 5.4, 4, 1.15, .1);
  // 景山
  const n = 2500 * q.trees, path = (x, z) => Math.abs(x) < 7 && z > -770 || GG.hillPaths.some(p => { for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 3.4) return true; } return false; });
  for (let i = 0; i < n * 2.6; i++) { const x = lerp(-205, 208, R()), z = lerp(-1200, -692, R()); if (GG.shouBare(x, z)) continue; if (path(x, z) || GG.hillPads.some(p => Math.hypot(x - p[0], z - p[1]) < (p === GG.hillPads[0] ? 22 : 13))) continue; const h = GG.hill(x, z), top = h > 30; if (top && R() < .5) continue; put(pick(h > 2 ? [['cypress', 6], ['pine', 2.4], ['lace', .8], ['locust', 1.4]] : [['cypress', 4], ['locust', 3], ['ginkgo', 1.4], ['bloom', 1.6], ['pine', 2]]), x, z, 4.3, h > 22 ? .74 : .95); }
  for (let z = -1196; z < -704; z += 8.4) put('locust', 223.4 + (R() - .5) * .8, z + R() * 1.6, 4, 1, .3); for (let x = -204; x < 212; x += 8.4) put('locust', x + R() * 1.6, -1217.6 + (x + 212) * .0094 + (R() - .5) * .8, 4, 1, .3); // 園牆外的街樹
  if (GG.plantCity) GG.plantCity(put, R);
}
GG.plantAll = plantAll;
GG.hillPaths = [[[1, -684], [1, -724]], [[-12, -745], [-40, -768], [-75, -800], [-75.5, -831], [-40, -840], [4.7, -849]], [[14, -745], [44, -768], [84, -800], [83.8, -829.7], [46, -839], [4.7, -849]], [[83.8, -829.7], [120, -823], [152.7, -816], [186, -800], [206, -790]], [[-75.5, -831], [-112, -826], [-146.4, -818], [-180, -802], [-205, -790]], [[206, -790], [207, -850], [198.6, -884], [198.4, -1000]], [[-205, -790], [-205, -850], [-197, -884], [-197, -1040], [-205, -1062], [-205, -1140], [-198, -1184]], [[-197, -996], [198.4, -996]], [[156.6, -996], [156.6, -1001]], [[-205, -735], [206, -735]], [[-205, -790], [-205, -735]], [[206, -790], [206, -735]], [[6, -860], [10, -900], [4, -940], [2.4, -996], [3, -1019]]];

/* ---------- 水 ---------- */
class Water {
  constructor(R, scene, T, q, polys) {
    this.R = R; this.scene = scene; this.q = q; this.on = q.reflect; this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = true; this.m = new THREE.Matrix4(); const b = new GG.Builder(); b.begin(0, 0); const V = [], I = []; let n = 0;
    for (const P of polys) { const v = P.map(p => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.isClockWise(v)) v.reverse(); for (const t of THREE.ShapeUtils.triangulateShape(v, [])) I.push(n + t[0], n + t[2], n + t[1]); for (const p of v) V.push(p.x, WY, p.y); n += v.length; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); this.cells = polys.flatMap(P => GG.gridPoly(P, 22)); const LK = GG.LAKES || [], big = q.taa && LK.length ? [LK[0].o] : [], pond = LK.filter(l => l.sq).map(l => l.o); for (const P of big) for (const c of GG.gridPoly(P, 44)) { c.lk = 1; this.cells.push(c); } for (const P of pond) this.cells.push(...GG.gridPoly(P, 22)); // 園中小池一律照出倒影；高畫質時太液池也照
    this.lakes = [l => l.sq || q.taa && l === LK[0], l => !(l.sq || q.taa && l === LK[0])].map(f => LK.some(f) ? GG.lakeMesh(null, WY, f) : null); // 照倒影的與只映天色的分成兩片，免得倒影範圍在湖面上切出一條線
    polys = polys.concat(big, pond); this.sc = -1; this.rect = new THREE.Vector4(0, 0, 1, 1); this.polys = polys.map(P => { const xs = P.map(p => p[0]), zs = P.map(p => p[1]); return new THREE.Box3(new THREE.Vector3(Math.min(...xs), WY - .1, Math.min(...zs)), new THREE.Vector3(Math.max(...xs), WY + .1, Math.max(...zs))); });
    this.mat = new THREE.ShaderMaterial({ uniforms: { tR: { value: null }, tN: { value: T.waterN }, uM: { value: this.m }, uRc: { value: this.rect }, uT: U.uTime, uSky: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uRe: { value: 0 }, uSunC: { value: new THREE.Color() }, uSunDir: U.uSunDir, uFogD: U.uFogD, uFogH: U.uFogH, uFogC: U.uFogC, uFogS: U.uFogS, uIce: U.uSnow, uRain: U.uWet, uAmb: { value: 1 } },
      vertexShader: 'varying vec3 vP; varying vec4 vR; uniform mat4 uM; void main(){ vP=position; vR=uM*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 vP; varying vec4 vR; uniform vec4 uRc; uniform sampler2D tR,tN; uniform float uT,uRe,uIce,uAmb,uRain; uniform vec3 uSky,uHor,uSunC; ${GG.GLSL.NOISE} ${GG.GLSL.FOGP}
      void main(){ vec3 v=cameraPosition-vP; float d=length(v); v/=d; vec2 p=vP.xz; vec3 n1=texture2D(tN,p*.11+vec2(uT*.012,uT*.008)).xyz*2.-1., n2=texture2D(tN,p*.31-vec2(uT*.02,uT*.013)).xyz*2.-1.; float a=(.045+.11*uRain)/(1.+d*.012); vec2 dn=(n1.xy+n2.xy*.6)*a*(1.-uIce*.85); vec3 n=normalize(vec3(dn.x,1.,dn.y));
        float c=max(dot(n,v),0.); float F=.03+.97*pow(max(1.-c,0.),5.); F=mix(F,1.,.10); vec3 r=reflect(-v,n); vec3 sky=mix(uHor,uSky,clamp(pow(max(r.y,0.),.6)*1.1,0.,1.)); vec3 rf=sky; if(uRe>.5){ vec2 q=vR.xy/vR.w, e=min(q-uRc.xy,uRc.zw-q); float in1=smoothstep(-.004,0.,min(e.x,e.y)); q+=dn*vec2(.9,1.6)*min(1.,14./d+.25); rf=mix(sky,texture2D(tR,clamp(q,uRc.xy+.002,uRc.zw-.002)).rgb,in1); }
        float mu=gF(p*.13); vec3 deep=mix(vec3(.052,.082,.058),vec3(.085,.115,.075),mu)*uAmb; vec3 col=mix(deep,rf,F); float wl=gF(p*.013+vec2(uT*.004,0.)); col*=mix(1.06,.88,smoothstep(.40,.68,wl));
        { vec3 hv=normalize(v+uSunDir); if(uSunDir.y>.01&&hv.y>.05){ float sg=mix(.044,.118,smoothstep(12.,300.,d))*(.72+.7*wl)*(1.+1.4*uRain); vec2 sl=(-hv.xz/hv.y+dn*.55)/sg; float D=exp(-.5*dot(sl,sl))/(6.283*sg*sg), Fs=.02+.98*pow(1.-max(dot(hv,v),0.),5.), lv=max(log2(d/20.),0.), lk=exp2(-floor(lv)); vec2 w1=vec2(uT*.03,-uT*.02), w2=vec2(uT*.025,uT*.035); float g1=texture2D(tN,p*.29*lk+w1*lk).x*texture2D(tN,p*.53*lk-w2*lk).y, g2=texture2D(tN,p*.145*lk+w1*lk*.5).x*texture2D(tN,p*.265*lk-w2*lk*.5).y, gl=mix(g1,g2,smoothstep(0.,1.,fract(lv))), sk=.16+1.25*smoothstep(.215,.42,gl)*(.55+.9*smoothstep(.30,.62,gF(p*.043*sqrt(lk)+2.))); col+=uSunC*min(D*Fs/(4.*max(c,.14))*.5,mix(.32,.17,smoothstep(30.,330.,d)))*sk*(1.-uIce)*(1.-uRain*.7); } } // 日光碎影：依遠近換疊兩個尺度，遠看仍有波紋，不糊成一片白
        if(uIce>0.){ float k=gF(p*.22+3.), cr=smoothstep(.49,.5,gF(p*.7))*smoothstep(.52,.51,gF(p*.7)); vec3 ice=mix(vec3(.50,.58,.62),vec3(.82,.86,.9),smoothstep(.42,.62,k))*uAmb*1.9; ice=mix(ice,ice*.8,cr); col=mix(col,mix(ice,rf,F*.55),uIce); }
        gl_FragColor=vec4(gFog(col,vP,cameraPosition),1.); }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.name = 'water'; this.mesh.frustumCulled = false; scene.add(this.mesh); const mf = new THREE.ShaderMaterial({ vertexShader: this.mat.vertexShader, fragmentShader: this.mat.fragmentShader }); mf.uniforms = Object.assign({}, this.mat.uniforms, { uRe: { value: 0 } }); this.lakes.forEach((m, i) => { if (!m) return; m.material = i ? mf : this.mat; m.geometry.computeBoundingSphere(); scene.add(m); }); this.lakes = this.lakes.filter(Boolean); this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.rt = null;
  }
  /* 倒影不必畫的東西：朝上的地面一律略過，簷下與小件超過一定距離才略過。用圖層 3 標記 */
  tag() {
    const L = { slab: 0, flag: 0, ground: 0, carve: 0, floor: 0, litter: 0, turf: 0, bark2: 0, splash: 0, coffer: 40, gpan: 40, relief: 60, metal: 150, rafter: 150, atlas: 240, paint: 260, gold: 200, bronze: 200, marble: 420 }, big = /^(leaf|bark|glass|water|lakes|sky|city|lot|yard)/; this.tl = [];
    this.scene.traverse(o => { o.userData.r3 = 1; GG.l3(o); if (!o.isMesh || !o.geometry) return; const k = o.name.split(/[\/~@]/)[0]; let d = L[k]; if (d === undefined) { if (!o.isInstancedMesh || big.test(k) || !o.boundingSphere) return; d = Math.max(70, Math.min(260, 60 + (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)).radius * 45)); } if (!d) { o.userData.r3 = 0; GG.l3(o); return; } const s = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere; if (s) this.tl.push([o, s.center, d + s.radius * .7]); }); this.cam.layers.set(3); this.tp = new THREE.Vector3(1e9, 0, 0);
  }
  near(p) { if (this.tp.distanceToSquared(p) < 36) return; this.tp.copy(p); for (const [o, c, d] of this.tl) { o.userData.r3 = c.distanceTo(p) < d ? 1 : 0; GG.l3(o); } }
  /* 哪些水面真的看得見：被牆擋住的、二百六十米外的都不算 */
  sight(p) { const K = GG.app && GG.app.cull, on = K && !K.all; if (on ? K.sc === this.sc : this.sc === -2 && this.tq && this.tq.distanceToSquared(p) < 9) return this.any; this.sc = on ? K.sc : -2; (this.tq = this.tq || new THREE.Vector3()).copy(p); this.any = false; for (const c of this.cells) { const r = c.r, x = Math.max(r[0] - p.x, 0, p.x - r[2]), z = Math.max(r[1] - p.z, 0, p.z - r[3]); const q = x * x + z * z; c.v = q < (c.lk ? 640000 : 67600) && (p.y - WY) * (c.lk ? 3e4 : 1e4) > q && (!on || K.seen(r[0], r[1], r[2], r[3], WY + .05)); if (c.v) this.any = true; } return this.any; }
  /* 倒影只畫水面在畫面上佔的範圍：投影矩陣裁到該矩形，範圍外的建築隨之剔除 */
  crop(V) {
    const e = this.pm.multiplyMatrices(V.projectionMatrix, V.matrixWorldInverse).elements, W = this.rt.width, H = this.rt.height, f = 1 / 16; let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
    const at = p => [e[0] * p[0] + e[4] * WY + e[8] * p[1] + e[12], e[1] * p[0] + e[5] * WY + e[9] * p[1] + e[13], e[3] * p[0] + e[7] * WY + e[11] * p[1] + e[15]], put = (x, y, w) => { x = clamp(x / w, -1.5, 1.5); y = clamp(y / w, -1.5, 1.5); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
    this.cells.forEach(c => { if (!c.v) return; const P = c.Q; for (let j = 0, a = at(P[P.length - 1]); j < P.length; j++) { const b = at(P[j]); if ((a[2] > f) !== (b[2] > f)) { const t = (f - a[2]) / (b[2] - a[2]); put(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, f); } if (b[2] > f) put(...b); a = b; } });
    x0 = Math.max(0, Math.floor((x0 * .5 + .5 - .04) * W)); x1 = Math.min(W, Math.ceil((x1 * .5 + .5 + .04) * W)); y0 = Math.max(0, Math.floor((y0 * .5 + .5 - .06) * H)); y1 = Math.min(H, Math.ceil((y1 * .5 + .5 + .06) * H)); if (x1 - x0 < 2 || y1 - y0 < 2) return false;
    this.rect.set(x0 / W, y0 / H, x1 / W, y1 / H); this.rt.viewport.set(x0, y0, x1 - x0, y1 - y0); this.rt.scissor.copy(this.rt.viewport); this.rt.scissorTest = true;
    const sx = W / (x1 - x0), sy = H / (y1 - y0), cx = (x0 + x1) / W - 1, cy = (y0 + y1) / H - 1, m = V.projectionMatrix.elements; for (let c = 0; c < 4; c++) { m[c * 4] = sx * (m[c * 4] - cx * m[c * 4 + 3]); m[c * 4 + 1] = sy * (m[c * 4 + 1] - cy * m[c * 4 + 3]); } V.projectionMatrixInverse.copy(V.projectionMatrix).invert(); return true;
  }
  resize(w, h) { if (this.rt) this.rt.dispose(); this.rt = new THREE.WebGLRenderTarget(Math.max(2, w * .5 | 0), Math.max(2, h * .5 | 0), { type: THREE.HalfFloatType }); this.mat.uniforms.tR.value = this.rt.texture; }
  sync(sky) { const u = this.mat.uniforms, s = sky.dome.material.uniforms; this.disc = s.uDisc; u.uSky.value.copy(s.uZen.value); u.uHor.value.copy(s.uHor.value); u.uSunC.value.copy(s.uSunC.value).multiplyScalar(sky.keyI); u.uAmb.value = clamp(.18 + sky.keyI * .2 + (1 - sky.night) * .35, .1, 1.4); }
  update(cam, hide) {
    this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm); let vis = false; for (const b of this.polys) if (this.fr.intersectsBox(b) && b.distanceToPoint(cam.position) < 260) { vis = true; break; }
    this.mesh.visible = true; const u = this.mat.uniforms; if (!this.on || !vis || cam.position.y < WY + .3 || !this.sight(cam.position)) { u.uRe.value = 0; return; }
    const V = this.cam, p = cam.position; V.fov = cam.fov; V.aspect = cam.aspect; V.near = cam.near; V.far = 1600; const d = new THREE.Vector3(); cam.getWorldDirection(d); V.position.set(p.x, 2 * WY - p.y, p.z); V.up.set(0, 1, 0).applyQuaternion(cam.quaternion); V.up.y *= -1; const t = new THREE.Vector3(p.x + d.x, 2 * WY - p.y - d.y, p.z + d.z); V.up.negate(); V.lookAt(t); V.updateMatrixWorld(); V.projectionMatrix.copy(cam.projectionMatrix); V.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    this.m.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(V.projectionMatrix).multiply(V.matrixWorldInverse);
    if (!this.crop(V)) { u.uRe.value = 0; return; } if (!this.tl) this.tag(); this.near(p);
    const r = this.R.r; this.mesh.visible = false; const vv = hide.map(o => o.visible), lk = this.lakes; hide.forEach(o => o.visible = false); for (const m of lk) m.visible = false; U.uClipY.value = WY + .02; if (this.disc) this.disc.value = 0; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, V); r.setRenderTarget(null); if (this.disc) this.disc.value = 1; U.uClipY.value = -1e5; hide.forEach((o, i) => o.visible = vv[i]); for (const m of lk) m.visible = true; this.mesh.visible = true; u.uRe.value = 1;
  }
}

/* ---------- 組裝 ---------- */
const MOAT = [[[-450, -644], [-24, -644], [-24, -594], [-398, -594], [-398, 235], [-450, 235]], [[450, -644], [450, 235], [398, 235], [398, -594], [24, -594], [24, -644]], [[-450, 279], [-398, 279], [-398, 411], [-95, 411], [-95, 463], [-450, 463]], [[450, 279], [450, 463], [95, 463], [95, 411], [398, 411], [398, 279]]];
GG.MOAT = MOAT;
GG.World = class {
  constructor(R, scene, q) { this.R = R; this.scene = scene; this.q = q; this.lod = []; this.layers = {}; this.B = new GG.Builder(); this.B.main = 1; }
  steps() {
    const D = window.GG_DATA, B = this.B, q = this.q, E = GG.build, S = [], add = (n, w, f) => S.push([n, w, f]); const holes = this.holes = D.water.concat([[[-267, -53.3], [-267, -46.5], [-250.4, -46.5], [-250.4, -53.3]]], MOAT, GG.SOUTHW);
    add('燒製琉璃、繪製彩畫', 14, () => { GG.T = GG.buildTextures(q); });
    add('備料開工', 3, () => { GG.buildSplat(D, s => this.splat(s)); GG.buildMaterials(GG.T, q); GG.buildInstances(); GG.buildSculpts(q); GG.buildGates(q); GG.buildCurios(q); GG.buildRegalia(q); GG.buildFlora(q); });
    add('平整地基，疏濬護城河', 2, () => { GG.groundPlane(B, holes, WY); GG.buildWay(B, holes); GG.buildHill(B); this.moatEdge(B); });
    add('砌築三臺，豎立太和、中和、保和三殿', 8, () => { E.outer(B); });
    add('築城牆、午門與角樓', 8, () => { E.wumen(B); E.walls(B); });
    add('營建乾清宮、交泰殿、坤寧宮', 6, () => { E.inner(B); });
    add('疊石御花園', 4, () => { E.garden(B); });
    add('修造文華、武英、寧壽、慈寧諸宮', 8, () => { E.wings(B); E.river(B, D); });
    add('堆築景山', 3, () => { E.jingshan(B); });
    const n = D.b.length, k = 6; for (let i = 0; i < k; i++) add('蓋造九千間房（' + '一二三四五六'[i] + '／六）', 5, () => E.auto(B, D, Math.floor(n * i / k), Math.floor(n * (i + 1) / k)));
    add('隔牆開門', 4, () => { E.minorWalls(B, D); });
    if (GG.furnish) add('陳設寶座、銅獅、日晷', 5, () => GG.furnish(B, this));
    add('鋪陳城外胡同、三海與壇廟', 5, () => { GG.buildCity(B, D); GG.settleWalls(B); GG.settleSteps(B); GG.settleRails(); });
    add('植柏種柳', 5, () => { GG.readSplat(); plantAll(D, holes, q); GG.finishSplat(); });
    add('匯入場景', 8, () => this.commit());
    return S;
  }
  splat(s) {
    const { rect, line, G, ST } = s; GG.southSplat(s);
    rect(-212, -1210, 215, -686, G); for (const p of GG.hillPaths) line(p, 4.2, ST); rect(-10.5, -864, 20, -834, ST); rect(-20, -735, 24, -686, '#000'); for (const r of GG.PARKPAVE) rect(r[0], r[1], r[2], r[3], '#000'); for (const k of [-1, 1]) rect(k * 390, 235.5, k * 462, 278.5, '#000'); // 東、西華門外橋面
  }
  moatEdge(B) { for (const P of MOAT) { const n = P.length; let ar = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; } const o = ar > 0 ? 1 : -1; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l * o * .3, nz = -(b[0] - a[0]) / l * o * .3; GG.parapet(B, a[0] + nx, a[1] + nz, b[0] + nx, b[1] + nz, 0, { h: .95 }); } } }
  commit() {
    GG.plaqueFrames(this.q); const G = this.B.flush(GG.M, { lod: this.lod }); this.tris = this.B.tris; for (const k in G) { this.scene.add(G[k]); this.layers[k] = G[k]; } this.B = null;
    for (const k in GG.SC) { const s = GG.SC[k]; if (s.count) { (s.layer && this.layers[s.layer] || this.scene).add(s.build()); } else { s.sets = []; s.group = new THREE.Group(); } } { const c = GG.buildCards(this.q); if (c) this.scene.add(c); }
    GG.hangPlaques(this); const FAR = { coffer: 170, floor: 190, bronze: 300, rafter: 400, relief: 420, pebble: 200, cloth: 200 }; this.mid = []; this.scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.name && !o.userData.lod) { const f = FAR[o.name.split('/')[0]]; if (f) { o.userData.far = f; this.mid.push(o); } } if (o.isMesh && o.name && /^(gray|plaster|glaze|ground)\//.test(o.name)) { const c = o.geometry.boundingSphere.center; if ((Math.abs(c.x) > 470 || c.z > 1120 || c.z < -1240) && !(c.x > -1300 && c.x < -400 && c.z > -1800 && c.z < 1030)) o.castShadow = false; } });
  }
  update(cam, k) { // 遠近細節
    const p = cam.position, d = 125 * this.q.lod * (k || 1); U.uEye.value.copy(p); { const v = GG.view; cam.getWorldDirection(v.d); v.h = Math.atan(Math.tan(cam.fov * PI / 360) * Math.hypot(1, cam.aspect)); if (GG.CARDS) { const D = GG.CARDS.L[0].D[2] * GG.Grove.fit(k || 1); GG.CARDS.range(D * .88, D); } } if (GG.turf) GG.turf.update(p); for (const m of this.mid) { const s = m.geometry.boundingSphere; m.visible = s.center.distanceTo(p) - s.radius < m.userData.far * (k || 1); } for (const m of this.lod) { const s = m.geometry.boundingSphere; m.visible = s.center.distanceTo(p) - s.radius < d; } for (const n in GG.SC) if (GG.SC[n].sets.length) GG.SC[n].update(p, k || 1); GG.plaqueUpdate(this, p);
  }
};
/* 筒子河荷葉與荷花 */
GG.buildLotus = function (scene, q) {
  const R = GG.rng(77), n = q.key === 'low' ? 700 : 1900, m = new THREE.Matrix4(), g = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), mat = GG.lotusMat = new THREE.MeshStandardMaterial({ map: GG.T.lotus, alphaTest: .4, roughness: .7, side: THREE.DoubleSide }); GG.patch(mat, 'nosnow', { key: 'lotus' });
  const pads = new THREE.InstancedMesh(g, mat, n), fb = new GG.Builder(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? .10 : .13; fb.ball('cloth', Math.cos(a) * r, .10 + (i % 2) * .05, Math.sin(a) * r, .075, .14, .075, C(0xf3b4c4), 6, 5); } fb.ball('cloth', 0, .1, 0, .06, .07, .06, C(0xe8c048), 6, 4); fb.box('cloth', -.012, -.5, -.012, .012, .02, .012, C(0x5a7a3a)); const F = new THREE.InstancedMesh(fb.geometry('cloth'), GG.M.cloth, n / 9 | 0), cl = []; for (let i = 0; i < 46; i++) { const s = R() < .5 ? -1 : 1, sou = R() < .32; cl.push(sou ? [s * lerp(105, 390, R()), R() < .5 ? 417 : 457, 24] : [s * (R() < .5 ? 404 : 444), lerp(-580, 225, R()), 30]); }
  let f = 0; const qn = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); for (let i = 0; i < n; i++) { const c = cl[i % cl.length], sou = c[2] === 24, u = (R() + R() - 1), x = sou ? c[0] + u * 26 : c[0] + (R() - .5) * 9, z = sou ? c[1] + (R() - .5) * 9 : c[1] + u * 30, h = R() < .4 ? R() * .5 : .03, s = .7 + R() * .8; qn.setFromAxisAngle(Y, R() * 6.28); m.compose(ts.set(x, WY + h, z).clone(), qn, new THREE.Vector3(s, s, s)); pads.setMatrixAt(i, m); pads.setColorAt(i, new THREE.Color().setHSL(.27 + (R() - .5) * .06, .5, .55 + R() * .25)); if (i % 9 === 0 && f < F.count) { m.compose(new THREE.Vector3(x + .4, WY + .55 + R() * .3, z), qn, new THREE.Vector3(1.3, 1.3, 1.3)); F.setMatrixAt(f++, m); } }
  pads.receiveShadow = true; GG.lotus = new THREE.Group(); GG.lotus.add(pads, F); GG.lotusF = F; for (const o of [pads, F]) { o.computeBoundingSphere(); o.frustumCulled = false; } scene.add(GG.lotus);
};
GG.Water = Water;
})();
