/* 紫禁城 · cards：遠樹面片。開場與換季時把每種樹從五個仰角拍成圖集（底色、覆蓋、法線、見天程度），
   遠處的樹各畫一張朝向鏡頭的面片，全城合成一次繪製；日光、影子、雨雪仍即時計算。 */
(function () {
'use strict';
const GG = window.GG, U = GG.U, PI = Math.PI, EL = [0, 18, 38, 60, 82].map(a => a * PI / 180), NE = EL.length, NA = 2, COLS = 16, PAD = 4, f = x => x.toFixed(4);
const SIZE = { low: [64, 96], mid: [96, 144], high: [128, 192], ultra: [128, 192] };
Object.assign(U, { uKD: { value: [] }, uKC: { value: [] }, uCLod: { value: new THREE.Vector2(200, 240) }, uCSz: { value: new THREE.Vector4(1, 1, 1, 1) }, tCN: { value: null }, tCA: { value: null } });

/* 著色器共用：由朝鏡頭方向定出面片座標架與圖集格位 */
GG.cardGLSL = n => `attribute vec4 iPos,iSc; attribute vec3 iCol; uniform vec4 uKD[${n}],uCSz; uniform vec3 uKC[${n}]; uniform vec2 uCLod; varying vec2 vFd; varying vec4 vCu; varying float vCw,vCr; varying vec3 vCc,vBx,vBy,vBz;
vec2 cUv(float c, vec2 q){ return (vec2(mod(c,${COLS}.),floor(c/${COLS}.))*uCSz.zw+${PAD}.+(q*.5+.5)*(uCSz.zw-${2 * PAD}.))/uCSz.xy; }
vec3 gCard(vec2 q, vec3 eye, vec3 to){ int kd=int(iPos.w+.5); vec4 D=uKD[kd]; float Rw=D.x*iSc.x, H=D.y*iSc.y; vec3 ct=iPos.xyz+vec3(0.,H*.5,0.), t=dot(to,to)>0.?to:normalize(cameraPosition-ct); vec2 hz=normalize(t.xz+vec2(1e-5,0.));
  float d=distance(iPos.xyz,eye), el=clamp(asin(clamp(t.y,-1.,1.)),0.,${f(EL[NE - 1])}), c=cos(el), s=sin(el), e=el<${f(EL[1])}?el/${f(EL[1])}:el<${f(EL[2])}?1.+(el-${f(EL[1])})/${f(EL[2] - EL[1])}:el<${f(EL[3])}?2.+(el-${f(EL[2])})/${f(EL[3] - EL[2])}:3.+(el-${f(EL[3])})/${f(EL[4] - EL[3])}, i0=min(floor(e),${NE - 2}.), fl=sign(iSc.z), b=(iPos.w*${NA}.+abs(iSc.z)-1.)*${NE}.+i0;
  vFd=vec2(smoothstep(uCLod.x,uCLod.y,d),0.); vBz=vec3(hz.x*c,s,hz.y*c); vec3 rt=vec3(hz.y,0.,-hz.x); vBy=cross(vBz,rt); vBx=rt*fl; vec2 u=vec2(q.x*fl,q.y); vCu=vec4(cUv(b,u),cUv(b+1.,u)); vCw=e-i0; vCr=Rw; vCc=iCol*mix(vec3(1.),uKC[kd],iSc.w);
  return vFd.x<=0.?vec3(0.):ct+rt*q.x*Rw+vBy*q.y*(H*.5*c+Rw*s+.15); }`;
GG.cardFS = `varying vec2 vFd; varying vec4 vCu; varying float vCw,vCr; varying vec3 vCc,vBx,vBy,vBz; uniform vec4 uCSz; uniform sampler2D tCN; vec4 gCN;
float cLod(){ vec2 a=vCu.xy*uCSz.xy, x=dFdx(a), y=dFdy(a); return clamp(.5*log2(max(dot(x,x),dot(y,y)))-.75,0.,3.4); }
vec4 cTex(sampler2D t, float l){ return mix(textureLod(t,vCu.xy,l),textureLod(t,vCu.zw,l),vCw); }`;

/* ---------- 烘焙 ---------- */
function mats() {
  const o = { glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { map: { value: null }, uCol: { value: new THREE.Color() }, uCell: { value: new THREE.Vector2() }, uHas: { value: 1 }, uR: { value: 5 } } }, FS = l => `uniform sampler2D map; uniform vec3 uCol; uniform float uHas; in vec2 vU; in vec3 vN; in vec2 vS; in float vD; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
    void main(){ ${l ? 'vec4 t=texture(map,vU,-.5); if(t.a<.42) discard;' : 'vec4 t=uHas>.5?texture(map,vU):vec4(.34);'} o0=vec4(sqrt(clamp(t.rgb*uCol*vS.y,0.,1.)),.3+.7*clamp(vD,0.,1.)); o1=vec4(normalize(vN)*.5+.5,vS.x); }`;
  const mk = l => new THREE.ShaderMaterial(Object.assign({}, o, { uniforms: THREE.UniformsUtils.clone(o.uniforms), vertexShader: `in vec4 color; ${l ? 'in vec4 aLeaf; uniform vec2 uCell;' : ''} uniform float uR; out vec2 vU; out vec3 vN; out vec2 vS; out float vD;
    void main(){ ${l ? 'float c=aLeaf.z<.5?uCell.x:uCell.y; vU=(vec2(mod(c,4.),3.-floor(c/4.))+uv*.984+.008)*.25; vS=vec2(color.a,aLeaf.y);' : 'vU=uv; vS=vec2(color.a,.98);'} vN=normalMatrix*normal; vec4 p=modelViewMatrix*vec4(position,1.); vD=(p.z+90.)/(2.*uR)+.5; gl_Position=projectionMatrix*p; }`, fragmentShader: FS(l) }));
  return [mk(true), mk(false)];
}
/* 空白像素填入最近的枝葉顏色，縮小時邊緣才不會發黑 */
const FILL = `uniform sampler2D tA,tB; uniform ivec2 uC; uniform float uRk; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
  void main(){ ivec2 p=ivec2(gl_FragCoord.xy), c0=(p/uC)*uC, c1=c0+uC-1; vec4 a=texelFetch(tA,p,0), n=texelFetch(tB,p,0);
    if(a.a>.2){ float o=0., w=0.; for(int i=0;i<24;i++){ float r=1.5+float(i)*.62*uRk, g=float(i)*2.39996; ivec2 q=p+ivec2(round(vec2(cos(g),sin(g))*r)); if(any(lessThan(q,c0))||any(greaterThan(q,c1))) continue; float b=texelFetch(tA,q,0).a; w+=1.; if(b>.2) o+=clamp((b-a.a)*4.2,0.,1.); } o=1.-.80*smoothstep(.02,.52,o/max(w,1.)); a.rgb*=sqrt(o); n.a*=.35+.65*o; a.a=1.; }
    else { vec3 s=vec3(0.); vec4 m=vec4(0.); float w=0.; for(int r=1;r<=64;r*=2){ for(int i=0;i<8;i++){ float g=float(i)*.785398+float(r)*.3; ivec2 q=p+ivec2(round(vec2(cos(g),sin(g))*float(r))); if(any(lessThan(q,c0))||any(greaterThan(q,c1))) continue; vec4 b=texelFetch(tA,q,0); if(b.a>.2){ s+=b.rgb; m+=texelFetch(tB,q,0); w+=1.; } } if(w>.5) break; }
      a=w>.5?vec4(s/w,0.):vec4(.42,.44,.30,0.); n=w>.5?m/w:vec4(.5,.6,.9,.8); } o0=a; o1=n; }`;

class Cards {
  constructor(q, L) {
    this.q = q; this.L = L; const n = this.n = L.length, [cw, ch] = this.c = SIZE[q.key] || SIZE.mid, W = this.W = cw * COLS, H = this.H = ch * Math.ceil(n * NA * NE / COLS); U.uCSz.value.set(W, H, cw, ch);
    for (let i = 0; i < n; i++) { const g = L[i]; U.uKD.value[i] = new THREE.Vector4(g.R / .92, g.H, 0, 0); U.uKC.value[i] = new THREE.Vector3(1, 1, 1); }
    this.rt = new THREE.WebGLRenderTarget(W, H, { count: 2, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); U.tCA.value = this.rt.textures[0]; U.tCN.value = this.rt.textures[1];
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    let N = 0; for (const G of L) N += G.items.length; const P = new Float32Array(N * 4), S = new Float32Array(N * 4), C = new Float32Array(N * 3), h = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); }; let i = 0;
    /* 色彩混比取葉面平均：與近樹逐葉 smoothstep(.25,.95,樹*.75+葉*.45) 的期望值一致 */
    const mixW = a => { let s = 0; for (let k = 0; k < 12; k++) s += GG.smooth(.25, .95, a * .75 + (k + .5) / 12 * .45); return s / 12; };
    L.forEach((G, k) => { for (const t of G.items) { const e = t.m.elements, sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]), r = h(t.x, t.z); P.set([t.x, t.y, t.z, k], i * 4); S.set([(sx + sz) / 2, sy, (r < .5 ? 1 : -1) * (1 + (r * 7 % 1 < .5 ? 0 : 1)), mixW(h(t.z, t.x + 3.7))], i * 4); C.set([t.c.r, t.c.g, t.c.b], i * 3); i++; } });
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iSc', new THREE.InstancedBufferAttribute(S, 4)); g.setAttribute('iCol', new THREE.InstancedBufferAttribute(C, 3)); g.instanceCount = N; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); this.N = N;
    const m = new THREE.MeshStandardMaterial({ map: this.rt.textures[0], alphaTest: .40, roughness: .62, side: THREE.DoubleSide, alphaToCoverage: q.msaa > 0 }); GG.patch(m, 'card', { key: 'card' + n, vpars: GG.cardGLSL(n) + ' uniform vec3 uEye;', vert: 'transformed=gCard(position.xy,uEye,vec3(0.));' });
    const o = this.mesh = new THREE.Mesh(g, m); o.name = 'cards'; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; o.renderOrder = 2; o.userData.card = true;
    this.depth = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: U.tCA, uKD: U.uKD, uKC: U.uKC, uCSz: U.uCSz, uCLod: U.uCLod, uEye: U.uEye, uSunDir: U.uSunDir }, vertexShader: GG.cardGLSL(n) + ' uniform vec3 uEye,uSunDir; void main(){ vec3 p=gCard(position.xy,uEye,uSunDir); if(vFd.x<.5) p=vec3(0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'uniform sampler2D map; varying vec4 vCu; varying float vCw; void main(){ if(mix(texture2D(map,vCu.xy).a,texture2D(map,vCu.zw).a,vCw)<.40) discard; gl_FragColor=vec4(1.); }' }); this.depth.colorWrite = false;
  }
  range(a, b) { U.uCLod.value.set(a, b); }
  bake(r) {
    const [cw, ch] = this.c, t0 = performance.now(), A = new THREE.WebGLRenderTarget(this.W, this.H, { count: 2, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), [ml, mb] = mats(), sc = new THREE.Scene(), ml0 = new THREE.Mesh(this.L[0].G[0].leaf, ml), mb0 = new THREE.Mesh(this.L[0].G[0].bark, mb), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 200), rt = r.getRenderTarget(), ac = r.autoClear, cc = new THREE.Color(), ca = r.getClearAlpha(); r.getClearColor(cc); sc.add(ml0, mb0); ml0.frustumCulled = mb0.frustumCulled = false;
    r.autoClear = false; r.setClearColor(0, 0); A.viewport.set(0, 0, this.W, this.H); A.scissorTest = false; r.setRenderTarget(A); r.clear(); A.scissorTest = true;
    this.L.forEach((g, k) => {
      const R = g.R / .92, H = g.H; U.uKC.value[k].set(g.uC2.value.r, g.uC2.value.g, g.uC2.value.b); ml0.geometry = g.G[0].leaf; mb0.geometry = g.G[0].bark; ml.uniforms.uR.value = mb.uniforms.uR.value = R; ml.uniforms.map.value = g.lm.map; ml.uniforms.uCol.value.copy(g.lm.color); ml.uniforms.uCell.value.set(g.cv[0], g.cv[1]); mb.uniforms.map.value = g.bm.map; mb.uniforms.uHas.value = g.bm.map ? 1 : 0; mb.uniforms.uCol.value.copy(g.bm.color);
      for (let a = 0; a < NA; a++) for (let e = 0; e < NE; e++) {
        const c = (k * NA + a) * NE + e, x = (c % COLS) * cw, y = (c / COLS | 0) * ch, hh = H / 2 * Math.cos(EL[e]) + R * Math.sin(EL[e]) + .15; ml0.rotation.y = mb0.rotation.y = a * 1.9 + .4; cam.left = -R; cam.right = R; cam.top = hh; cam.bottom = -hh; cam.position.set(0, H / 2 + Math.sin(EL[e]) * 90, Math.cos(EL[e]) * 90); cam.lookAt(0, H / 2, 0); cam.updateProjectionMatrix();
        A.viewport.set(x + PAD, y + PAD, cw - 2 * PAD, ch - 2 * PAD); A.scissor.set(x, y, cw, ch); r.setRenderTarget(A); r.render(sc, cam);
      }
    });
    const fm = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { tA: { value: A.textures[0] }, tB: { value: A.textures[1] }, uC: { value: new THREE.Vector2(cw, ch) }, uRk: { value: cw / 96 } }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FILL }), fs = new THREE.Scene(), pl = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fm); pl.frustumCulled = false; fs.add(pl); r.setRenderTarget(this.rt); r.clear(); r.render(fs, cam);
    r.setRenderTarget(rt); r.autoClear = ac; r.setClearColor(cc, ca); A.dispose(); ml.dispose(); mb.dispose(); fm.dispose(); pl.geometry.dispose(); this.ms = performance.now() - t0;
  }
}
GG.buildCards = function (q) { const L = Object.keys(GG.SC).filter(k => k.startsWith('F_')).map(k => GG.SC[k]).filter(g => g.G && g.items && g.items.length); if (!L.length) return null; GG.CARDS = new Cards(q, L); return GG.CARDS.mesh; };
})();
