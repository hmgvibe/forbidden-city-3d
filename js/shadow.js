/* 紫禁城 · shadow：多級日影。各級畫進同一張深度圖集，只佔一個取樣器；
   近級只管腳邊、末級覆蓋全城（出了宮城就跟著移過去），視點移動或日頭改變時才重繪。
   高畫質以「先找遮擋物、再依距離放寬」的方式讓影子近清遠柔。 */
(function () {
'use strict';
const GG = window.GG, clamp = GG.clamp, U = GG.U, V3 = THREE.Vector3;
const N = 4;
Object.assign(U, {
  tSh: { value: null }, uShM: { value: Array.from({ length: N }, () => new THREE.Matrix4()) }, uShS: { value: Array.from({ length: N }, () => new THREE.Vector4()) },
  uShP: { value: Array.from({ length: N }, () => new THREE.Vector4(1, 1, 1, 1)) }, uShK: { value: .0085 }, uFrame: { value: 0 }
});

/* 著色器：gShadow(世界座標, 幾何法線) → 0 影 … 1 光 */
GG.shadowGLSL = function (q) {
  const n = q.csm.length, soft = q.pcss;
  return `
#define GG_NC ${n}
uniform highp ${soft ? 'sampler2D' : 'sampler2DShadow'} tSh; uniform mat4 uShM[4]; uniform vec4 uShS[4], uShP[4]; uniform float uShK, uFrame;
float gIgn(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
vec2 gVog(int i, float n, float a){ float r=sqrt((float(i)+.5)/n), t=float(i)*2.39996323+a; return vec2(cos(t),sin(t))*r; }
/* uShP：x 紋素寬(m)、y/w 每公尺對應的圖集寬高、z 深度範圍(m)；gz 為受光面在光空間的深度斜率 */
float gShTap(vec3 p, vec4 P, vec4 S, vec2 gz, float ph){ vec2 pm=P.yw;
${soft ? `
  float bz=(P.x*1.1+.006)/P.z, zb=0., nb=0.; vec2 rs=clamp(uShK*42.,P.x*2.,1.3)*pm;
  for(int i=0;i<${soft[0]};i++){ vec2 o=i==0?vec2(0.):gVog(i,${soft[0]}.,ph)*rs; float d=textureLod(tSh,clamp(p.xy+o,S.xy,S.zw),0.).r; if(d<p.z+dot(gz,o)-bz*1.6){ zb+=d; nb+=1.; } }
  if(nb<.5) return 1.;
  float w=clamp((p.z-zb/nb)*P.z*uShK,P.x*.8,1.3), s=0.; vec2 rr=w*pm; bz+=w*.10/P.z;
  for(int i=0;i<${soft[1]};i++){ vec2 o=gVog(i,${soft[1]}.,ph+1.7)*rr; s+=step(p.z+dot(gz,o)-bz,textureLod(tSh,clamp(p.xy+o,S.xy,S.zw),0.).r); }
  return s/${soft[1]}.;` : `
  float bz=(P.x*1.3+.01)/P.z, s=0.; for(int i=0;i<5;i++){ vec2 o=gVog(i,5.,ph)*P.x*1.5*pm; s+=texture(tSh,vec3(clamp(p.xy+o,S.xy,S.zw),p.z+dot(gz,o)-bz)); } return s*.2;`}
}
float gShadow(vec3 wp, vec3 gn){
  float dn=gIgn(gl_FragCoord.xy+5.588238*mod(uFrame,64.)), ph=dn*6.2831853, nl=clamp(dot(gn,uSunDir),0.,1.), off=sqrt(1.-nl*nl)*1.5+.3, a=0., res=1.; bool blend=false; if(nl<=0.) return 0.;
  for(int i=0;i<GG_NC;i++){
    vec4 S=uShS[i], P=uShP[i]; vec3 p=(uShM[i]*vec4(wp+gn*P.x*off,1.)).xyz; vec2 m=min(p.xy-S.xy,S.zw-p.xy)/(S.zw-S.xy); float e=min(m.x,m.y);
    if(e<=.004||p.z>=1.) continue;
    vec2 gz=clamp((mat3(uShM[i])*gn).xy/P.yw/max(nl,.05),-3.,3.)/(P.yw*P.z);
    ${q.taa ? `if(i<GG_NC-1&&e<.05&&dn>e*20.) continue; return gShTap(p,P,S,gz,ph);` : `float s=gShTap(p,P,S,gz,ph); if(blend) return mix(s,res,a); if(i<GG_NC-1&&e<.05){ blend=true; a=smoothstep(.004,.05,e); res=s; continue; } return s;`}
  }
  return blend?res:1.;
}`;
};

GG.CSM = class {
  constructor(r, scene, q) {
    this.r = r; this.scene = scene; this.q = q; const sz = q.sh, n = this.n = q.csm.length, mx = Math.max(...sz), cols = n > 1 ? 2 : 1; let x = 0, y = 0, h = 0, W = 0; this.rect = [];
    for (let i = 0; i < n; i++) { if (x + sz[i] > mx * cols) { x = 0; y += h; h = 0; } this.rect.push([x, y, sz[i]]); x += sz[i]; h = Math.max(h, sz[i]); W = Math.max(W, x); } const H = y + h; this.W = W; this.H = H;
    const dt = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); dt.format = THREE.DepthFormat; if (!q.pcss) { dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter; } else dt.minFilter = dt.magFilter = THREE.NearestFilter;
    this.rt = new THREE.WebGLRenderTarget(W, H, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthTexture: dt, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.rt.scissorTest = true; U.tSh.value = dt;
    this.cam = []; this.c = []; for (let i = 0; i < n; i++) { const c = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 700); c.matrixAutoUpdate = false; c.matrixWorldAutoUpdate = false; this.cam.push(c); this.c.push({ f: new V3(1e9, 0, 0), R: 0, due: true }); }
    this.mat = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); this.mat.colorWrite = false; this.mat.polygonOffset = true; this.mat.polygonOffsetFactor = 1.1; this.mat.polygonOffsetUnits = 2; this.leaf = null; this.folk = GG.folkDepth ? GG.folkDepth(this.mat) : null; this.want = this.c.map(() => [new V3(), 0]); this.t = 0;
  }
  /* 投影者以圖層標記：1 不透明、2 葉片、4 人物（帶姿勢）。須在場景變動後呼叫 */
  /* 圖層：1 各級都畫；5 瓦當門釘等小件，只進最近兩級；6 望柱脊獸等中件，不進最遠一級；2 樹葉；3 遠樹面片；4 人物 */
  tag() { this.scene.traverse(o => { if (!o.isMesh) return; for (const l of [1, 2, 3, 4, 5, 6]) o.layers.disable(l); if (!o.castShadow) return; let l = 1; if (o.userData.folk && this.folk) l = 4; else if (o.userData.leaf) l = 2; else if (o.userData.card) l = 3; else if (o.isInstancedMesh) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere.radius; l = r < .36 ? 5 : r < 1.3 ? 6 : 1; } o.layers.enable(l); }); }
  allDue() { for (const c of this.c) c.due = true; }
  place(i, focus, R, K) {
    const c = this.cam[i], [rx, ry, s] = this.rect[i], last = i === this.n - 1 && this.n > 1, far = last ? 2600 : 700, tx = 2 * R / s; c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = 1; c.far = far; c.updateProjectionMatrix();
    const m = new THREE.Matrix4().lookAt(K, new V3(), new V3(0, 1, 0)), inv = m.clone().invert(), p = focus.clone().applyMatrix4(inv); p.x = Math.round(p.x / tx) * tx; p.y = Math.round(p.y / tx) * tx; p.applyMatrix4(m);
    m.setPosition(p.addScaledVector(K, far / 2)); c.matrixWorld.copy(m); c.matrix.copy(m); c.matrixWorldInverse.copy(m).invert();
    const A = new THREE.Matrix4().set(.5 * s / this.W, 0, 0, (rx + .5 * s) / this.W, 0, .5 * s / this.H, 0, (ry + .5 * s) / this.H, 0, 0, .5, .5, 0, 0, 0, 1); U.uShM.value[i].copy(A).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const bx = 2.5 / this.W, by = 2.5 / this.H; U.uShS.value[i].set(rx / this.W + bx, ry / this.H + by, (rx + s) / this.W - bx, (ry + s) / this.H - by); U.uShP.value[i].set(tx, .5 * s / this.W / R, far - 1, .5 * s / this.H / R);
  }
  draw(i) {
    const r = this.r, sc = this.scene, [x, y, s] = this.rect[i], c = this.cam[i], ov = sc.overrideMaterial, ac = r.autoClear, rt = r.getRenderTarget(); this.rt.viewport.set(x, y, s, s); this.rt.scissor.set(x, y, s, s); r.setRenderTarget(this.rt); r.autoClear = false; r.clear(); sc.overrideMaterial = this.mat; c.layers.set(1); if (i < this.n - 1) { c.layers.enable(6); if (i < 2) c.layers.enable(5); } r.render(sc, c);
    if (this.leaf) { sc.overrideMaterial = this.leaf; c.layers.set(2); r.render(sc, c); } if (GG.CARDS) { sc.overrideMaterial = GG.CARDS.depth; c.layers.set(3); r.render(sc, c); } if (this.folk && GG.folkOn) { sc.overrideMaterial = this.folk; c.layers.set(4); r.render(sc, c); } sc.overrideMaterial = ov; r.autoClear = ac; r.setRenderTarget(rt); this.c[i].due = false;
  }
  /* 每幀：決定各級中心與半徑；一幀最多重繪一級，除非全部過期 */
  update(cam, dir, hy, K, live) {
    const p = cam.position, q = this.q, n = this.n, gd = dir.y < -.04 ? hy / -dir.y : 1e9; let best = -1, bs = 0, all = this.c.every(c => c.due); this.t++;
    for (let i = 0; i < n; i++) {
      const c = this.c[i], w = this.want[i]; if (i === n - 1 && n > 1) { const f = this.fz || (this.fz = [0, -90]), X = p.x > 330 ? p.x - 330 : p.x < -330 ? p.x + 330 : 0, Z = -90 + (p.z > 330 ? p.z - 330 : p.z < -510 ? p.z + 510 : 0); if (Math.abs(X - f[0]) > 190 || Math.abs(Z - f[1]) > 190 || !X && f[0] && Math.abs(p.x) < 200 || Z === -90 && f[1] !== -90 && p.z < 200 && p.z > -380) { f[0] = X; f[1] = Z; } w[0].set(f[0], 0, f[1]); w[1] = 590; }
      else { const R = w[1] = Math.min(330, Math.max(q.csm[i], hy > 6 ? (hy - 6) * [.42, 1.25, 2.9][Math.min(2, i + (n > 3 ? 0 : n > 2 ? 1 : 2))] : 0)), t = Math.min(R * .72, gd); w[0].copy(p).addScaledVector(dir, t); if (gd > 1e8) w[0].y = Math.min(w[0].y, p.y + R * .2); }
      const mv = c.f.distanceTo(w[0]) / Math.max(1, w[1]) / .15 + Math.abs(w[1] - c.R) / Math.max(1, c.R) / .15, sc = c.due ? 50 - i : mv > 1 ? mv : live && i === 0 && this.t % 2 === 0 ? .5 : 0; if (sc > bs) { bs = sc; best = i; }
    }
    const go = i => { const w = this.want[i], c = this.c[i]; c.f.copy(w[0]); c.R = w[1]; this.place(i, w[0], w[1], K); this.draw(i); }; if (all) for (let i = 0; i < n; i++) go(i); else if (best >= 0) go(best);
  }
};
})();
