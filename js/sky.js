/* 紫禁城 · sky：天穹、日月、四季光色、雲、雨雪 */
(function () {
'use strict';
const GG = window.GG, U = GG.U, clamp = GG.clamp, lerp = GG.lerp, smooth = GG.smooth;
const LAT = 39.916 * Math.PI / 180;
/* 季節 → 赤緯 */
const SEASON = GG.SEASON = {
  spring: { decl: 4, name: '春', day: '清明前後' }, summer: { decl: 22.5, name: '夏', day: '夏至前後' }, autumn: { decl: -9, name: '秋', day: '霜降前後' }, winter: { decl: -21.5, name: '冬', day: '大雪時節' }
};
GG.env = { hour: 9.5, season: 'autumn', weather: 'clear', cloud: .42 };

GG.sunAt = function (hour, decl, out) {
  const d = decl * Math.PI / 180, H = (hour - 12) * 15 * Math.PI / 180;
  const sa = Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(H), alt = Math.asin(sa);
  const east = -Math.cos(d) * Math.sin(H), north = Math.cos(LAT) * Math.sin(d) - Math.sin(LAT) * Math.cos(d) * Math.cos(H);
  out.set(east, sa, -north).normalize(); return alt * 180 / Math.PI;
};
/* 以太陽高度角為鍵的光色表：[alt, 天頂, 地平, 日色, 日強, 霧(背光), 霧(向日), 環境強, 曝光] */
const hex = h => new THREE.Color(h);
const K = [
  [-16, hex(0x070d1e), hex(0x1a2740), hex(0x9db8e8), .42, hex(0x141d30), hex(0x1c2740), .62, 1.62],
  [-8, hex(0x0f1c3c), hex(0x3c4766), hex(0x9db8e8), .30, hex(0x262f48), hex(0x4a4658), .62, 1.42],
  [-3, hex(0x23407a), hex(0xd98a64), hex(0xffa070), .22, hex(0x57586e), hex(0xd98a60), .70, 1.2],
  [1, hex(0x3b67a6), hex(0xffb478), hex(0xff9a52), 1.5, hex(0x8f8c98), hex(0xffb074), .74, 1.0],
  [7, hex(0x3a78c6), hex(0xf6cfa2), hex(0xffbe80), 3.6, hex(0xb0b2b8), hex(0xffd09a), .95, 1.12],
  [16, hex(0x2a6cc6), hex(0xc6dcea), hex(0xffe2b8), 4.9, hex(0xb4c6d6), hex(0xffe6c4), 1.05, 1.16],
  [34, hex(0x1f60bd), hex(0xaed0ea), hex(0xfff0d8), 5.6, hex(0xa9c4da), hex(0xf0ead8), 1.12, 1.14],
  [75, hex(0x1a58b4), hex(0xa4caea), hex(0xfff7ea), 6.0, hex(0xa6c4dd), hex(0xe4e8e4), 1.15, 1.12]
];
function sample(alt) {
  let i = 0; while (i < K.length - 2 && alt > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = clamp((alt - a[0]) / (b[0] - a[0]), 0, 1), o = [alt];
  for (let k = 1; k < a.length; k++) o.push(a[k].isColor ? a[k].clone().lerp(b[k], t) : lerp(a[k], b[k], t)); return o;
}

const SKY_FS = `
varying vec3 vD; uniform vec3 uZen,uHor,uSunC,uSunD,uMoonD,uGround,uFogC; uniform float uNt,uT,uCloud,uStar,uSunVis,uDisc,uEnv,uOver,uMtn; uniform sampler2D tCl; uniform vec3 uFogS;
${GG.GLSL.NOISE}
float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*gN(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }
void main(){
  vec3 d=normalize(vD); float h=max(d.y,0.); float sd=max(dot(d,uSunD),0.);
  vec3 c=mix(uHor,uZen,pow(smoothstep(0.,1.,h),.52)); c=mix(c,uHor*vec3(.98,.99,1.02),exp(-h*9.)*.55);
  float low=exp(-h*5.5); c+=uSunC*(pow(sd,5.)*.10*low+pow(sd,24.)*.16+pow(sd,180.)*.35)*uSunVis;
  if(uEnv<.5){
    // 星與月
    if(uStar>0.){ vec3 q=d*170.; vec3 ip=floor(q); vec3 fp=fract(q)-.5; float r=gHash(ip.xy+ip.z*37.1); float s=smoothstep(.985,1.,r)*smoothstep(.30,.02,length(fp)); c+=vec3(.9,.95,1.1)*s*uStar*(1.+.6*sin(uT*2.+r*400.))*smoothstep(.02,.25,h)*1.4; }
    float md=dot(d,uMoonD); if(uStar>0.&&md>.9){ float disc=smoothstep(.99986,.99992,md); vec2 mp=(d-uMoonD).xy*160.; float tx=.78+.3*fb(mp*1.2+3.); c+=vec3(1.,.97,.88)*disc*3.2*tx*uStar; c+=vec3(.5,.62,.85)*(pow(max(md,0.),900.)*.35+pow(max(md,0.),60.)*.08)*uStar; }
    c+=uSunC*smoothstep(.99985,.99994,sd)*22.*uSunVis*uDisc;
  }
  // 雲：高檔畫質以 2.5 維切片步進，有底有頂；其餘用單層
  #ifdef HDC
  if(uEnv<.5&&d.y>.004){ float y=d.y+.085; vec2 b=d.xz/y, wd=vec2(uT*.0011,uT*.0005), sl=uSunD.xz/(abs(uSunD.y)+.30); float cov=mix(.730,.330,uCloud), T=1., j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*mod(floor(uT*60.),64.),vec2(.06711056,.00583715)))); vec3 C=vec3(0.);
    float mg=pow(max(dot(d,uMoonD),0.),7.); vec3 lit=mix(uHor,vec3(1.),.35*(1.-uNt))*mix(.70,.9,uNt)+uSunC*mix(.20*(.7+1.5*pow(sd,4.)),.028+.16*mg,uNt); vec3 shd=mix(uZen,uHor,.74)*mix(.86,.76,uOver);
    for(int i=0;i<HDC;i++){ float hh=(float(i)+j)/float(HDC); vec2 p=b*(1.+hh*.075)*.27+wd, o=hh*vec2(.050,.034); float n0=texture2D(tCl,p,2.6).r*.62+texture2D(tCl,p).r*.38, g1=texture2D(tCl,p*3.1+o).g-.5, n=n0+g1*.26+(texture2D(tCl,p*8.3-o*2.).g-.5)*.12; n=mix(n,max(n,n0),smoothstep(cov+.05,cov+.16,n0)); float nb=texture2D(tCl,p,4.4).r; n=max(n,mix(0.,nb+.15,smoothstep(cov,cov+.05,nb))); float th=cov+.17*hh*hh; float de=smoothstep(th,th+.10,n); if(de>.003){ vec2 q=p+sl*.022*(1.25-hh); float n2=texture2D(tCl,q,1.).r+(texture2D(tCl,q*3.1+o).g-.5)*.30; float li=exp(-smoothstep(th-.03,th+.20,n2)*1.9)*(.66+.46*hh)+.10; float tk=clamp((n0*.5+nb*.5-cov)/.26,0.,1.); li*=1.35-.55*tk; li+=g1*.55*(1.-.4*hh); vec3 cc=mix(shd*(1.-.16*tk),lit,clamp(li,0.,1.2)); cc=mix(cc,vec3(dot(cc,vec3(.33)))*vec3(.94,.97,1.03),uOver*.8); float a=1.-exp(-de*(17./float(HDC))); C+=T*a*cc; T*=1.-a; if(T<.015) break; } }
    float k=(1.-T)*smoothstep(.004,.11,d.y)*mix(.94,1.,uOver); c=mix(c,C/max(1.-T,1e-3),k);
    float ci=smoothstep(.44,.80,texture2D(tCl,b*vec2(.035,.15)+wd*.6+.3).r)*.30*(1.-uOver)*smoothstep(.02,.25,d.y)*T; c=mix(c,lit,ci); }
  else
  #endif
  if(d.y>.005){ vec2 p=d.xz/(d.y+.16)*1.35+vec2(uT*.0035,uT*.0016); float w=fb(p*.55+4.); float n=fb(p+w*1.25); float cov=mix(.72,.26,uCloud); float de=smoothstep(cov,cov+.30,n); float n2=fb(p+w*1.25+uSunD.xz*.16/(abs(uSunD.y)+.35)); float li=clamp((n-n2)*3.2+.55,0.,1.);
    float ci=smoothstep(.5,.95,fb(vec2(p.x*.35+w*.5,p.y*1.5)))*.35*(1.-uOver);
    vec3 lit=mix(uHor,vec3(1.),.35*(1.-uNt))*mix(.62,.9,uNt)+uSunC*mix(.115*(.6+1.7*pow(sd,3.)),.022+.12*pow(max(dot(d,uMoonD),0.),7.),uNt); vec3 shd=mix(uZen,uHor,.62)*.80; vec3 cc=mix(shd,lit,li); cc=mix(cc,vec3(dot(cc,vec3(.33)))*vec3(.94,.97,1.03),uOver*.8); float a=max(de,ci)*smoothstep(.0,.16,d.y); c=mix(c,cc,a*mix(.9,1.,uOver)); }
  // 雨天雲層厚實，明暗收斂
  if(uOver>.9&&uEnv<.5&&d.y>0.){ vec3 fl=mix(uHor*.80,uZen*1.02,smoothstep(0.,.8,d.y)); c=mix(c,fl,.50*smoothstep(.9,1.,uOver)); }
  // 西山與東郊天際線
  if(uEnv<.5){ float az=atan(d.z,-d.x); float west=smoothstep(.15,.95,-d.x)*.9+smoothstep(.45,1.,-d.z)*.45; float r1=fb(vec2(az*4.2,1.7))*.115*west, r2=fb(vec2(az*8.7,5.1))*.07*west;
    vec3 mf=mix(uFogC,uZen,.32); c=mix(c,mix(mf,c,.45),smoothstep(r1+.002,r1-.002,d.y)*uMtn*smoothstep(.002,.012,r1)); c=mix(c,mix(mf,c,.16)*.94,smoothstep(r2+.0015,r2-.0015,d.y)*uMtn*smoothstep(.002,.010,r2)); vec3 fg=mix(uFogC,uFogS,pow(sd,6.)*.62); c=mix(c,fg,exp(-max(d.y,0.)*55.)*.92);
  }
  if(d.y<0.){ vec3 g=uEnv>.5?uGround:mix(uFogC,uFogS,pow(sd,6.)*.62); c=mix(c,g,smoothstep(0.,uEnv>.5?-.12:-.002,d.y)); }
  if(uEnv>.5){ float l=dot(c,vec3(.25,.6,.15)); c=mix(vec3(l)*vec3(.98,1.,1.04),c,.34); }
  gl_FragColor=vec4(c,1.);
}`;
const SKY_VS = 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }';

GG.Sky = class {
  constructor(renderer, scene, q) {
    this.r = renderer; this.scene = scene; this.q = q;
    const u = () => ({ uDisc: { value: 1 }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uSunD: { value: new THREE.Vector3(0, 1, 0) }, uMoonD: { value: new THREE.Vector3(0, .5, -.8) }, uGround: { value: new THREE.Color() }, uFogC: { value: new THREE.Color() }, uNt: { value: 0 }, uT: { value: 0 }, uCloud: { value: .4 }, uStar: { value: 0 }, uSunVis: { value: 1 }, uEnv: { value: 0 }, uOver: { value: 0 }, uMtn: { value: 1 }, tCl: { value: GG.T && GG.T.cloud || null }, uFogS: { value: new THREE.Color() } });
    const mk = env => { const m = new THREE.ShaderMaterial({ uniforms: u(), vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, defines: !env && q.taa && GG.T.cloud ? { HDC: q.key === 'ultra' ? 18 : 11 } : {} }); m.uniforms.uEnv.value = env; return m; };
    const g = new THREE.SphereGeometry(1, 48, 32);
    this.dome = new THREE.Mesh(g, mk(0)); this.dome.frustumCulled = false; this.dome.renderOrder = 1000; this.dome.name = 'sky'; scene.add(this.dome);
    this.envScene = new THREE.Scene(); this.envDome = new THREE.Mesh(g, mk(1)); this.envDome.frustumCulled = false; this.envScene.add(this.envDome);
    this.pm = new THREE.PMREMGenerator(renderer); this.sun = new THREE.Vector3(); this.key = new THREE.Vector3();
    this.light = new THREE.DirectionalLight(0xffffff, 4); scene.add(this.light, this.light.target); this.csm = new GG.CSM(renderer, scene, q); this.csm.leaf = GG.leafDepth(GG.T.leaves); if (q.probe) this.probe = new GG.Probe(renderer, scene, q, this.pm);
    this.live = false; this.precip = null; this.state = {};
  }
  /* 依時辰、季節、天氣更新 */
  apply(e) {
    const S = SEASON[e.season], alt = GG.sunAt(e.hour, S.decl, this.sun), o = sample(alt); this.alt = alt;
    const over = { clear: 0, cloudy: .72, rain: 1, snow: .82, mist: .35 }[e.weather] || 0;
    const zen = o[1], hor = o[2], sunC = o[3], fogC = o[5], fogS = o[6]; let sunI = o[4], envI = o[7], ex = o[8];
    const night = smooth(2, -7, alt);
    if (over) { const lum = c => c.r * .3 + c.g * .5 + c.b * .2, gz = new THREE.Color(.94, .98, 1.05).multiplyScalar(lum(zen) * .8 + lum(hor) * .28), gh = new THREE.Color(.99, 1, 1.02).multiplyScalar(lum(hor) * .92); zen.lerp(gz, over); hor.lerp(gh, over); fogC.lerp(gh, over); fogS.lerp(gh, over * .9); sunI *= 1 - over * .82; envI *= 1 + over * .28; ex *= 1 + over * (e.weather === 'snow' ? .3 : .16); }
    if (e.season === 'winter') { hor.lerp(new THREE.Color(.86, .90, .96).multiplyScalar(lerp(.12, 1, 1 - night)), .22 * (1 - night)); }
    const moonUp = alt < -4; // 夜間主光改為月
    if (moonUp) this.key.set(-.42, .62, .52).normalize(); else { this.key.copy(this.sun); if (this.key.y < .07) { this.key.y = .07; this.key.normalize(); } }
    this.keyI = moonUp ? .95 * (1 - over * .7) : sunI * smooth(-2.5, 3, alt); this.night = night;
    const snow = e.season === 'winter' ? 1 : 0;
    for (const m of [this.dome.material, this.envDome.material]) { const u = m.uniforms; u.uZen.value.copy(zen); u.uHor.value.copy(hor); u.uSunC.value.copy(sunC); u.uSunD.value.copy(this.sun); u.uMoonD.value.set(-.42, .62, .52).normalize(); u.uFogC.value.copy(fogC); u.uFogS.value.copy(fogS).lerp(fogC, moonUp ? .85 : 0); u.uCloud.value = e.weather === 'clear' ? e.cloud : e.weather === 'mist' ? .5 : .95; u.uOver.value = over; u.uStar.value = night * (1 - over); u.uNt.value = night; u.uSunVis.value = (1 - over * .95) * smooth(-6, 1, alt); u.uMtn.value = e.weather === 'clear' ? .9 : .15; }
    const g = new THREE.Color(.30, .285, .265).lerp(new THREE.Color(.62, .65, .70), snow * .85).multiply(new THREE.Color().copy(hor).multiplyScalar(.55).add(new THREE.Color().copy(sunC).multiplyScalar(this.keyI * .16 * Math.max(.1, this.key.y)))); this.envDome.material.uniforms.uGround.value.copy(g);
    U.uSunDir.value.copy(this.key); U.uFogC.value.copy(fogC); U.uFogS.value.copy(fogS).lerp(fogC, moonUp ? .85 : 0);
    U.uFogD.value = { clear: .00019, cloudy: .0005, rain: .00055, snow: .0006, mist: .0062 }[e.weather] * (alt < 9 && alt > -5 ? 1.5 : 1) * (e.season === 'autumn' ? .85 : 1); U.uFogH.value = e.weather === 'mist' ? .034 : .010;
    U.uSnow.value = snow; U.uWet.value = e.weather === 'rain' ? 1 : 0; U.uNight.value = smooth(5, -4, alt) * 1.0; GG.lampNight = smooth(4, -5, alt); U.uWind.value = e.weather === 'rain' ? 2.1 : 1;
    U.uBounce.value.copy(sunC).multiply(new THREE.Color(.62, .56, .48)).multiplyScalar(this.keyI * Math.max(.12, this.key.y) * .62 * (snow ? 1.5 : 1));
    this.light.color.copy(moonUp ? new THREE.Color(.62, .76, 1) : sunC); this.light.intensity = this.keyI; this.exposure = ex * 1.1; this.grade = night > .5 ? [.08, 1] : ({ clear: [.24, 1.03], cloudy: [.34, 1.08], rain: [.58, 1.16], snow: [.46, 1.10], mist: [.26, 1.05] }[e.weather]); this.volK = moonUp ? .0006 * (1 - over) : ({ clear: .00055, cloudy: .0003, rain: .0002, snow: .0004, mist: .0030 }[e.weather]) * lerp(3.4, 1, smooth(4, 34, alt)); this.scene.environmentIntensity = envI * lerp(.74, .95, night);
    this.light.position.copy(this.key).multiplyScalar(100); this.light.target.position.set(0, 0, 0); this.light.updateMatrixWorld(); this.light.target.updateMatrixWorld(); this.refreshEnv(); this.csm.allDue(); if (this.probe) this.probe.all = true; this.buildPrecip(e.weather);
  }
  refreshEnv() { const old = this.rt; this.envDome.material.uniforms.uT.value = this.dome.material.uniforms.uT.value; this.rt = this.pm.fromScene(this.envScene, .02, .1, 10); this.scene.environment = this.rt.texture; if (old) old.dispose(); }
  update(dt, cam, dir, hy) {
    this.dome.material.uniforms.uT.value += dt; this.csm.update(cam, dir, hy, this.key, this.live);
    if (this.precip) { const u = this.precip.material.uniforms; u.uT.value += dt; u.uCam.value.copy(cam.position); }
  }
  buildPrecip(w) {
    const want = w === 'rain' || w === 'snow' ? w : null; if (this.pw === want) return; this.pw = want; if (this.precip) { this.scene.remove(this.precip); this.precip.geometry.dispose(); this.precip.material.dispose(); this.precip = null; } if (!want) return;
    const n = want === 'rain' ? this.q.rain : this.q.snow, r = GG.rng(5), g = new THREE.InstancedBufferGeometry(), rain = want === 'rain', a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = r();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aR', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...GG.REACT, uniforms: { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uC: U.uFogC, uK: { value: new THREE.Color(rain ? .75 : 1, rain ? .8 : 1, rain ? .9 : 1.03) } },
      vertexShader: `attribute vec4 aR; uniform float uT; uniform vec3 uCam; varying vec2 vU; varying float vA; void main(){ float R=${rain ? '16.' : '22.'}; vec3 v=vec3(aR.x,aR.y,aR.z)*R*2.; float sp=${rain ? '17.+aR.w*5.' : '1.1+aR.w*.9'}; v.y-=uT*sp; ${rain ? 'v.x+=uT*1.6;' : 'v.x+=sin(uT*.7+aR.w*40.)*.9+uT*.7; v.z+=cos(uT*.6+aR.x*40.)*.8;'} vec3 q=mod(v-uCam,R*2.)-R; vec4 mv=viewMatrix*vec4(uCam+q,1.); ${rain ? 'mv.xy+=vec2(position.x*.006+position.y*.02,position.y*.34);' : 'mv.xy+=position.xy*(.014+aR.w*.022);'} vU=position.xy; vA=smoothstep(R,R*.5,length(q))*smoothstep(.6,2.2,length(q)); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec2 vU; varying float vA; uniform vec3 uC,uK; void main(){ float a=${rain ? '(1.-abs(vU.x))*(1.-vU.y*vU.y)*.30' : 'smoothstep(1.,.15,length(vU))*.92'}; gl_FragColor=vec4(mix(uC,uK,.6)*uK*(.35+.65*length(uC)),a*vA); }` });
    this.precip = new THREE.Mesh(g, m); this.precip.frustumCulled = false; this.precip.renderOrder = 2000; this.scene.add(this.precip);
  }
};
})();
