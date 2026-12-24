/* 紫禁城 · render：畫質分級、HDR 後期（環境遮蔽、輝光、霞光、調色） */
(function () {
'use strict';
const GG = window.GG;
GG.QUALITY = {
  low: { name: '流暢', atlas: 1, tex: 512, shadow: 1024, shadowFar: 2048, lod: .62, pr: 1, msaa: 0, ao: false, bloom: true, reflect: false, trees: .55, rain: 2600, snow: 2600, rays: false },
  mid: { name: '均衡', atlas: 1, tex: 1024, shadow: 2048, shadowFar: 4096, lod: 1, pr: 1.5, msaa: 4, ao: true, bloom: true, reflect: true, trees: 1, rain: 5200, snow: 6000, rays: true },
  high: { name: '精細', atlas: 2, tex: 1024, shadow: 4096, shadowFar: 4096, lod: 1.45, pr: 2, msaa: 4, ao: true, bloom: true, reflect: true, trees: 1, rain: 8000, snow: 9000, rays: true }
};
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const sm = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false });
const v = x => ({ value: x });

GG.Render = class {
  constructor(canvas, q) {
    this.q = q; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    GG.ANISO = Math.min(q.atlas > 1 ? 16 : 8, r.capabilities.getMaxAnisotropy());
    this.scale = 1; this.fsq = new THREE.FullScreenQuad(null); this.exposure = 1; this.fade = 1; this.vig = 1;
    this.ao = sm({ tD: v(null), uP: v(new THREE.Matrix4()), uPI: v(new THREE.Matrix4()), uR: v(new THREE.Vector2()), uRad: v(1.5) }, `
      varying vec2 vUv; uniform sampler2D tD; uniform mat4 uP,uPI; uniform vec2 uR; uniform float uRad;
      vec3 vp(vec2 u){ float z=texture2D(tD,u).r; vec4 p=uPI*vec4(u*2.-1.,z*2.-1.,1.); return p.xyz/p.w; }
      void main(){ float z=texture2D(tD,vUv).r; if(z>=.99999){ gl_FragColor=vec4(1.); return; } vec3 p=vp(vUv); vec2 e=1./uR;
        vec3 l=p-vp(vUv-vec2(e.x,0.)), r=vp(vUv+vec2(e.x,0.))-p, d=p-vp(vUv-vec2(0.,e.y)), u=vp(vUv+vec2(0.,e.y))-p; vec3 dx=abs(l.z)<abs(r.z)?l:r, dy=abs(d.z)<abs(u.z)?d:u; vec3 n=normalize(cross(dx,dy));
        float dist=-p.z; float rad=uRad*uP[1][1]*.5/dist; rad=clamp(rad,.004,.16); float phi=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832; float o=0.;
        for(int i=0;i<12;i++){ float f=(float(i)+.5)/12.; float a=phi+float(i)*2.39996; vec2 q=vUv+vec2(cos(a),sin(a)*uR.x/uR.y)*rad*f*vec2(uR.y/uR.x,uR.y/uR.x); vec3 s=vp(q)-p; float dd=dot(s,s); float k=dot(s,n)/sqrt(dd+1e-4); o+=max(0.,k-.10-.0006*dist)*smoothstep(uRad*uRad*2.6,0.,dd); }
        o=1.-o/12.*2.6; o=mix(o,1.,smoothstep(120.,420.,dist)); gl_FragColor=vec4(clamp(o,0.,1.),dist/2000.,0.,1.); }`);
    this.aoB = sm({ tA: v(null), uE: v(new THREE.Vector2()) }, `varying vec2 vUv; uniform sampler2D tA; uniform vec2 uE; void main(){ vec4 c=texture2D(tA,vUv); float s=c.r,w=1.; for(int i=-2;i<=2;i++){ if(i==0) continue; vec4 t=texture2D(tA,vUv+uE*float(i)*1.4); float k=exp(-abs(t.g-c.g)*4000./(1.+c.g*400.)); s+=t.r*k; w+=k; } gl_FragColor=vec4(s/w,c.g,0.,1.); }`);
    this.brt = sm({ t: v(null), uT: v(1.0) }, `varying vec2 vUv; uniform sampler2D t; uniform float uT; void main(){ vec3 c=min(texture2D(t,vUv).rgb,vec3(24.)); float l=max(c.r,max(c.g,c.b)); float k=max(0.,l-uT); k=k*k/(k+.6); gl_FragColor=vec4(c*k/max(l,1e-3),1.); }`);
    this.dn = sm({ t: v(null), e: v(new THREE.Vector2()) }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 e; void main(){ vec3 c=texture2D(t,vUv).rgb*4.; c+=texture2D(t,vUv+e).rgb+texture2D(t,vUv-e).rgb+texture2D(t,vUv+vec2(e.x,-e.y)).rgb+texture2D(t,vUv+vec2(-e.x,e.y)).rgb; gl_FragColor=vec4(c/8.,1.); }`);
    this.up = sm({ t: v(null), t2: v(null), e: v(new THREE.Vector2()), k: v(1) }, `varying vec2 vUv; uniform sampler2D t,t2; uniform vec2 e; uniform float k; void main(){ vec3 c=vec3(0.); c+=texture2D(t,vUv+vec2(-e.x*2.,0.)).rgb+texture2D(t,vUv+vec2(e.x*2.,0.)).rgb+texture2D(t,vUv+vec2(0.,e.y*2.)).rgb+texture2D(t,vUv+vec2(0.,-e.y*2.)).rgb; c+=2.*(texture2D(t,vUv+e).rgb+texture2D(t,vUv-e).rgb+texture2D(t,vUv+vec2(e.x,-e.y)).rgb+texture2D(t,vUv+vec2(-e.x,e.y)).rgb); gl_FragColor=vec4(c/12.*k+texture2D(t2,vUv).rgb,1.); }`);
    this.ray = sm({ t: v(null), tD: v(null), uS: v(new THREE.Vector2()), uK: v(0) }, `varying vec2 vUv; uniform sampler2D t,tD; uniform vec2 uS; uniform float uK; void main(){ vec2 d=(uS-vUv)/28.; vec2 p=vUv; float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058)))); p+=d*j; vec3 s=vec3(0.); float w=1.; for(int i=0;i<28;i++){ if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){ float z=texture2D(tD,p).r; if(z>.99999) s+=min(texture2D(t,p).rgb,vec3(3.))*w; } w*=.955; p+=d; } gl_FragColor=vec4(s/28.*uK,1.); }`);
    this.fin = sm({ t: v(null), tB: v(null), tA: v(null), tR: v(null), uEx: v(1), uAO: v(1), uB: v(.10), uV: v(1), uFade: v(1), uT: v(0), uR: v(new THREE.Vector2()), uSat: v(1.08), uTint: v(new THREE.Color(1, 1, 1)) }, `
      varying vec2 vUv; uniform sampler2D t,tB,tA,tR; uniform float uEx,uAO,uB,uV,uFade,uT,uSat; uniform vec2 uR; uniform vec3 uTint;
      vec3 rrt(vec3 v){ vec3 a=v*(v+.0245786)-.000090537; vec3 b=v*(.983729*v+.4329510)+.238081; return a/b; }
      vec3 aces(vec3 c){ const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); return clamp(O*rrt(I*c),0.,1.); }
      void main(){ vec3 c=texture2D(t,vUv).rgb; float ao=mix(1.,texture2D(tA,vUv).r,uAO); c*=mix(vec3(1.),vec3(ao)*vec3(1.,.985,.97)+(1.-ao)*vec3(.03,.02,.015),1.); c+=texture2D(tB,vUv).rgb*uB+texture2D(tR,vUv).rgb; c*=uEx*uTint;
        float l=dot(c,vec3(.2126,.7152,.0722)); c=max(vec3(0.),mix(vec3(l),c,uSat)); c=aces(c*1.02);
        vec2 q=vUv-.5; q.x*=min(uR.x/uR.y,1.6)*.72; c*=1.-dot(q,q)*.62*uV; c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.011; gl_FragColor=vec4(c*uFade,1.); }`);
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.black.needsUpdate = this.white.needsUpdate = true;
  }
  resize(w, h) {
    const q = this.q, pr = Math.min(window.devicePixelRatio || 1, q.pr) * this.scale; this.r.setPixelRatio(1); const W = Math.max(2, Math.round(w * pr)), H = Math.max(2, Math.round(h * pr)); this.r.setSize(W, H, false); this.W = W; this.H = H;
    [this.main, this.a1, this.a2, this.rt4].concat(this.mips || []).forEach(t => t && t.dispose()); if (this.main && this.main.depthTexture) this.main.depthTexture.dispose();
    const rt = (a, b, o) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), Object.assign({ type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false }, o));
    const dt = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); this.main = rt(W, H, { depthBuffer: true, samples: q.msaa, depthTexture: dt });
    if (q.ao) { this.a1 = rt(W / 2, H / 2, { type: THREE.HalfFloatType }); this.a2 = rt(W / 2, H / 2, { type: THREE.HalfFloatType }); }
    this.mips = []; let a = W / 2, b = H / 2; for (let i = 0; i < 6 && b > 6; i++) { this.mips.push(rt(a, b), rt(a, b)); a /= 2; b /= 2; } if (q.rays) this.rt4 = rt(W / 4, H / 4);
  }
  pass(m, rt) { this.fsq.material = m; this.r.setRenderTarget(rt); this.fsq.render(this.r); }
  render(scene, cam, dt) {
    const r = this.r, q = this.q, F = this.fin.uniforms; r.info.reset(); r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); const D = this.main.depthTexture, C = this.main.texture;
    if (q.ao) { const u = this.ao.uniforms; u.tD.value = D; u.uP.value.copy(cam.projectionMatrix); u.uPI.value.copy(cam.projectionMatrixInverse); u.uR.value.set(this.a1.width, this.a1.height); this.pass(this.ao, this.a1); const b = this.aoB.uniforms; b.tA.value = this.a1.texture; b.uE.value.set(1 / this.a1.width, 0); this.pass(this.aoB, this.a2); b.tA.value = this.a2.texture; b.uE.value.set(0, 1 / this.a1.height); this.pass(this.aoB, this.a1); }
    const M = this.mips, n = M.length / 2; this.brt.uniforms.t.value = C; this.brt.uniforms.uT.value = this.bloomT || 1.15; this.pass(this.brt, M[0]);
    for (let i = 1; i < n; i++) { this.dn.uniforms.t.value = M[(i - 1) * 2].texture; this.dn.uniforms.e.value.set(.5 / M[i * 2].width, .5 / M[i * 2].height); this.pass(this.dn, M[i * 2]); }
    let last = M[(n - 1) * 2]; for (let i = n - 2; i >= 0; i--) { const u = this.up.uniforms; u.t.value = last.texture; u.t2.value = M[i * 2].texture; u.e.value.set(.5 / last.width, .5 / last.height); u.k.value = .92; this.pass(this.up, M[i * 2 + 1]); last = M[i * 2 + 1]; }
    let ray = this.black; if (q.rays && this.sunK > 0) { const p = this.sunP; this.ray.uniforms.t.value = C; this.ray.uniforms.tD.value = D; this.ray.uniforms.uS.value.set(p.x, p.y); this.ray.uniforms.uK.value = this.sunK; this.pass(this.ray, this.rt4); ray = this.rt4.texture; }
    F.t.value = C; F.tB.value = last.texture; F.tA.value = q.ao ? this.a1.texture : this.white; F.tR.value = ray; F.uAO.value = q.ao ? .92 : 0; F.uEx.value = this.exposure; F.uFade.value = this.fade; F.uV.value = this.vig; F.uT.value += dt; F.uR.value.set(this.W, this.H); this.pass(this.fin, null);
  }
  /* 計算太陽在螢幕的位置，供霞光使用 */
  setSun(dir, cam, k) { const p = this._p || (this._p = new THREE.Vector3()); p.copy(cam.position).addScaledVector(dir, 1000).project(cam); const f = new THREE.Vector3(); cam.getWorldDirection(f); const d = f.dot(dir); this.sunK = d > .1 ? k * GG.smooth(.1, .5, d) : 0; this.sunP = { x: p.x * .5 + .5, y: p.y * .5 + .5 }; }
};
})();
