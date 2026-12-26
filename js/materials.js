/* 紫禁城 · materials：共用材質與著色器補丁
   頂點色 rgb＝染色、a＝天空可見度（同時控制環境光遮蔽與積雪）。
   法線貼圖採緊湊格式：rg＝法線、b＝粗糙度、a＝凹處遮蔽。 */
(function () {
'use strict';
const GG = window.GG;
const NL = GG.NLAMP = 10;
const v = x => ({ value: x });
const U = GG.U = {
  uSnow: v(0), uWet: v(0), uTime: v(0), uNight: v(0), uWind: v(1),
  uSunDir: v(new THREE.Vector3(0, 1, 0)), uFogD: v(.00045), uFogC: v(new THREE.Color(.6, .7, .8)), uFogS: v(new THREE.Color(1, .9, .7)), uFogH: v(.012),
  uLamp: v(Array.from({ length: NL }, () => new THREE.Vector4(0, -999, 0, 0))), uLampC: v(new THREE.Color(1, .55, .22)), uLampOn: v(0),
  uBounce: v(new THREE.Color(.3, .25, .2)), uClipY: v(-1e5), uCan: v(new THREE.Color(.1, .2, .05)), uCan2: v(new THREE.Color(.1, .2, .05)), uBare: v(0),
  /* 反射探針：在視點處拍下四周，供銅器、金磚、琉璃反射真實景物 */
  tPrb: v(null), uPrbP: v(new THREE.Vector3(0, -1e4, 0)), uPrbK: v(0), uPrbG: v(0), uPrbA: v(new THREE.Vector3()), uPrbB: v(new THREE.Vector3()), uPrbI: v(0)
};

/* ---- 全域：只有一盞主光（日或月），日影由 shadow.js 的 gShadow 計算 ---- */
(function () {
  /* 硬體抗鋸齒會在三角形外的像素中心取值，極細的面（石板倒角、瓦緣）會外插出負值：頂點色與法線一律改在覆蓋範圍內取樣 */
  for (const c of ['color_pars_vertex', 'color_pars_fragment', 'normal_pars_vertex', 'normal_pars_fragment']) THREE.ShaderChunk[c] = THREE.ShaderChunk[c].replace(/varying vec/g, 'centroid varying vec');
  const S = THREE.ShaderChunk, k = 'lights_fragment_begin', a = S[k].indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = S[k].indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  S[k] = S[k].slice(0, a) + `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[ 0 ], directLight );
  #ifdef GG_LIT
  float gSh = ( receiveShadow ? gShadow( GG_SP, GG_SN ) : 1. ) * GG_SX;
  #ifdef GG_RS
  gSh *= GG_RS;
  #endif
  directLight.color *= gSh;
  #endif
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
` + S[k].slice(b);
})();

const NOISE = `
float gHash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float gN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gHash(i),gHash(i+vec2(1,0)),f.x),mix(gHash(i+vec2(0,1)),gHash(i+vec2(1,1)),f.x),f.y); }
float gF(vec2 p){ return gN(p)*.55+gN(p*2.13+7.1)*.3+gN(p*4.31+3.7)*.15; }`;
/* 立體噪聲與凹凸：雕塑、樹幹等沒有平面貼圖座標的物件使用 */
const NOISE3 = `
float gH3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float gN3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(gH3(i),gH3(i+vec3(1,0,0)),f.x),mix(gH3(i+vec3(0,1,0)),gH3(i+vec3(1,1,0)),f.x),f.y),mix(mix(gH3(i+vec3(0,0,1)),gH3(i+vec3(1,0,1)),f.x),mix(gH3(i+vec3(0,1,1)),gH3(i+vec3(1,1,1)),f.x),f.y),f.z); }
const mat3 gR3=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
float gF3(vec3 p){ p=gR3*p; float a=gN3(p)*.55; p=gR3*p*2.07+3.1; a+=gN3(p)*.3; return a+gN3(gR3*p*2.03+7.7)*.15; }
vec3 gBmp(vec3 N, float h){ vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition), a=cross(dy,N), b=cross(N,dx); float d=dot(dx,a); return normalize(abs(d)*N-sign(d)*(dFdx(h)*a+dFdy(h)*b)); }`;
const FOGP = `
uniform vec3 uFogC,uFogS,uSunDir; uniform float uFogD,uFogH;
vec3 gFog(vec3 c, vec3 wp, vec3 cam){ vec3 v=wp-cam; float d=length(v); vec3 r=v/max(d,.001);
  float ya=max(cam.y,0.), yb=max(wp.y,0.), dy=yb-ya, hk=abs(dy)>.5? (exp(-uFogH*ya)-exp(-uFogH*yb))/(uFogH*dy) : exp(-uFogH*ya);
  float f=1.-exp(-d*uFogD*hk-max(0.,d-2300.)*.00095); float s=pow(max(dot(r,uSunDir),0.),6.); return mix(c, mix(uFogC,uFogS,s*.62), clamp(f,0.,1.)); }`;
GG.GLSL = { NOISE, NOISE3, FOGP };
/* 每塊磚石以世界座標編號取隨機值，鋪得再大也不重複 */
const BRK = 'vec2 gId(vec2 u, vec2 n, vec4 f){ float r=floor(u.y*n.y), k=mod(r,4.); return vec2(floor(u.x*n.x+(k<.5?f.x:k<1.5?f.y:k<2.5?f.z:f.w)),r); }\nvec3 gTint(vec2 id, float a, float w){ float p=gHash(id), q=gHash(id+17.3); vec3 c=vec3(1.+(p-.5)*a); c*=mix(vec3(1.),vec3(1.06,1.,.90),step(1.-w,q)); c*=mix(vec3(1.),vec3(.92,.98,1.05),step(q,w*.8)); return c*(1.+step(.975,p)*.16-step(p,.03)*.14); }';

/* 高畫質：取用上一幀的間接光、深度與畫面 */
const HDP = q => `
uniform sampler2D tSSL,tHist; uniform highp sampler2D tHZ; uniform mat4 uPVP; uniform float uSS; uniform vec2 uSSR;
vec4 gSSL(vec3 wp){ vec4 no=vec4(0.,0.,0.,-1.); if(uSS<.5) return no; vec4 c=uPVP*vec4(wp,1.); if(c.w<=.01) return no; vec2 u=c.xy/c.w*.5+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return no;
  vec2 p=u*uSSR-.5; ivec2 i=ivec2(floor(p)), mx=ivec2(uSSR)-1; vec2 f=fract(p); vec4 s=vec4(0.); float w=0.;
  for(int k=0;k<4;k++){ ivec2 o=ivec2(k&1,k>>1), q=clamp(i+o,ivec2(0),mx); float z=texelFetch(tHZ,q,0).r, g=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y)+.02; g*=exp(-abs(z-c.w)/(c.w*.012+.03)); s+=texelFetch(tSSL,q,0)*g; w+=g; }
  return w>.004?s/w:no; }
vec4 gSSR(vec3 wp, vec3 r, float ro){ if(uSS<.5) return vec4(0.); vec4 a=uPVP*vec4(wp,1.), d=uPVP*vec4(r,0.); float j=gIgn(gl_FragCoord.xy+5.588238*mod(uFrame,64.)+31.7), T=9.+a.w*1.6, pt=0.; ivec2 mx=ivec2(uSSR)-1;
  for(int i=0;i<${q.ssr};i++){ float s=(float(i)+j)/${q.ssr}., t=.012*a.w+T*s*s; vec4 c=a+d*t; if(c.w<=.05) break; vec2 u=c.xy/c.w*.5+.5; if(u.x<=0.||u.y<=0.||u.x>=1.||u.y>=1.) break;
    if(c.w>texelFetch(tHZ,min(ivec2(u*uSSR),mx),0).r){ float lo=pt, hi=t; vec4 e=c; vec2 h=u; float z=0.; for(int k=0;k<5;k++){ float m=(lo+hi)*.5; e=a+d*m; h=e.xy/e.w*.5+.5; z=texelFetch(tHZ,min(ivec2(h*uSSR),mx),0).r; if(e.w>z) hi=m; else lo=m; }
      if(abs(e.w-z)<.12+.02*e.w+(t-pt)*.12){ vec2 g=smoothstep(vec2(0.),vec2(.07),h)*(1.-smoothstep(vec2(.93),vec2(1.),h)); return vec4(min(textureLod(tHist,h,clamp(log2(1.+ro*hi*uSSR.y/max(e.w,1.)*.55),0.,6.)).rgb,vec3(12.)),g.x*g.y*(1.-smoothstep(.45,1.,abs(e.w-z)/(.12+.02*e.w+(t-pt)*.12)))); } }
    pt=t; }
  return vec4(0.); }`;
const PRB = `
uniform samplerCube tPrb; uniform vec3 uPrbP,uPrbA,uPrbB; uniform float uPrbK,uPrbG,uPrbI;
/* 視差修正：室內以房間方盒、戶外以地面求交，使倒影落在正確位置 */
vec3 gPar(vec3 wp, vec3 r){ if(uPrbI>.5){ vec3 k=1./(r+vec3(equal(r,vec3(0.)))*1e-5), t=max((uPrbA-wp)*k,(uPrbB-wp)*k); return wp+r*max(min(min(t.x,t.y),t.z),.1)-uPrbP; } float t=r.y<-.015?min((uPrbG-wp.y)/r.y,48.):48.; return wp+r*max(t,.2)-uPrbP; }`;
const PK = '{ vec4 nt=texture2D(normalMap,vNormalMapUv); vec3 mn=vec3(nt.xy*2.-1.,0.); mn.z=sqrt(max(.02,1.-dot(mn.xy,mn.xy))); mn.xy*=normalScale; normal=normalize(tbn*mn); gRg=nt.z; gCv=nt.a; }';

/* 立體瓦面與椽子：以解析剖面沿視線步進求交，附自身投影。cell＝每貼圖單位的格數，D＝深度（以一格寬為 1） */
const RELIEF = {
  tile: { cell: 'vec2(4.,4.)', D: '.25', n: 14, fn: 'float gHt(vec2 U){ float t=fract(U.x)-.5, s=fract(U.y), a=t/.235; if(abs(a)<1.) return min(1.,sqrt(1.-a*a)*.90+(1.-s)*.10); float b=.5-abs(t); return .02+b*b*1.2+(1.-s)*.09; }', nor: 'texture' },
  rafter: { cell: 'vec2(4.,1.)', D: '.46', n: 10, fn: 'float gHt(vec2 U){ float a=(fract(U.x)-.5)/.25; return abs(a)<1.?.45+.55*sqrt(1.-a*a):0.; }', nor: 'round' }
};
const RLF = k => { const r = RELIEF[k]; return { pars: `float gRS=1.,gRk=0.,gHh=1.; vec2 gUv,gDx,gDy; vec3 gTv; ${r.fn}`, map: `
  gUv=vMapUv; gDx=dFdx(vMapUv); gDy=dFdy(vMapUv);
  { const vec2 CE=${r.cell}; vec3 p=-vViewPosition, q0=dFdx(p), q1=dFdy(p); float fw=max(length(gDx),length(gDy))*CE.x, det=gDx.x*gDy.y-gDy.x*gDx.y; gRk=1.-smoothstep(.09,.26,fw);
    if(gRk>0.&&abs(det)>1e-14){ vec3 T=(q0*gDy.y-q1*gDx.y)/det, B=(q1*gDx.x-q0*gDy.x)/det, N=normalize(vNormal)*(gl_FrontFacing?1.:-1.), V=normalize(vViewPosition); gTv=normalize(T); float D=${r.D}*length(T)/CE.x*gRk, c=max(dot(V,N),.13); vec2 iT=vec2(dot(T,T),dot(B,B)); vec2 a=-vec2(dot(V,T),dot(V,B))/iT/c*D*CE, U=vMapUv*CE; float t=0., pt=0., ph=1., h=0., j=gIgn(gl_FragCoord.xy+5.588238*mod(uFrame,64.));
      for(int i=0;i<=${r.n};i++){ t=min(1.,(float(i)+j*.9)/${r.n}.); h=gHt(U+a*t); if(h>=1.-t) break; pt=t; ph=h; }
      { float e0=1.-pt-ph, e1=h-(1.-t); t=mix(pt,t,clamp(e0/max(e0+e1,1e-4),0.,1.)); }
      U+=a*t; gUv=U/CE; gHh=1.-t; vec3 S=(viewMatrix*vec4(uSunDir,0.)).xyz; float sc=dot(S,N); if(sc>.02){ vec2 b=vec2(dot(S,T),dot(S,B))/iT/max(sc,.10)*D*CE; float o=0.; for(int k=1;k<=6;k++){ float f=(float(k)-.5+j*.5)/6.*t; o=max(o,(gHt(U+b*f)-gHh-f)*7.); } gRS=1.-clamp(o,0.,1.)*gRk; } } }
  diffuseColor*=textureGrad(map,gUv,gDx,gDy);`, normal: r.nor === 'round' ? 'if(gRk>0.){ float a=(fract(gUv.x*4.)-.5)/.25; vec3 n=abs(a)<1.?normalize(normal*sqrt(max(0.,1.-a*a))+gTv*a):normal; normal=normalize(mix(normal,n,gRk)); gCv=mix(1.,mix(.40,1.,smoothstep(0.,.9,gHh)),gRk); }' : PK.replace('texture2D(normalMap,vNormalMapUv)', 'textureGrad(normalMap,gUv,gDx,gDy)') }; };

/* kind：plaster roof stone ground paint leaf metal …
   o.color 改底色、o.normal 改法線、o.surf 改粗糙與金屬度；o.ssr 反射螢幕景物、o.n3 立體噪聲、o.cav 頂點附凸凹值 */
function patch(mat, kind, o) {
  o = o || {}; const card = kind === 'card', leaf = kind === 'leaf' || card, gr = kind === 'ground', rl = o.relief && RLF(o.relief);
  mat.onBeforeCompile = function (s) {
    const q = GG.Q, hd = !!q.taa, prb = !!q.probe; Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; centroid varying vec3 vWN; uniform float uTime,uWind; ${leaf && !card ? GG.FLORA.vpars + NOISE : ''} ${o.cav ? 'centroid varying vec2 vCav;' : ''} ${o.vpars || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${o.cav ? 'vCav=uv;' : ''} ${o.vert || ''}
      ${leaf && !card ? GG.FLORA.wind+' vLf=vec3(aLeaf.y,aLeaf.z,gHash(ip.xz*.37)); if(vFd.x<=0.||vFd.y>=1.) transformed=vec3(0.);' : ''}`)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n' + (leaf && !card ? GG.FLORA.uv : ''))
      .replace('#include <fog_vertex>', `{ vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        q=instanceMatrix*q;
        #endif
        vWP=(modelMatrix*q).xyz; vec3 n0=objectNormal;
        #ifdef USE_INSTANCING
        n0=mat3(instanceMatrix)*n0;
        #endif
        vWN=normalize(mat3(modelMatrix)*n0); }`);
    let f = s.fragmentShader;
    f = f.replace('#include <common>', `#include <common>
      #define GG_LIT
      #define GG_SN ${leaf ? 'uSunDir' : 'gN0'}
      #define GG_SP ${card ? '(vWP+uSunDir*vCr*.9)' : 'vWP'}
      #define GG_SX ${card ? 'smoothstep(-.32,.52,dot(gCW,uSunDir))' : '1.'}
      varying vec3 vWP; centroid varying vec3 vWN; uniform float uSnow,uWet,uNight,uLampOn,uTime,uClipY; uniform vec4 uLamp[${NL}]; uniform vec3 uLampC,uBounce; ${card ? GG.cardFS : leaf ? 'varying vec2 vFd; varying vec3 vLf; uniform sampler2D tLN; uniform vec3 uC2;' : ''} ${o.cav ? 'centroid varying vec2 vCav;' : ''}
      ${NOISE} ${BRK} ${o.n3 ? NOISE3 : ''} ${FOGP} ${GG.shadowGLSL(q)} ${rl ? rl.pars : ''} ${hd ? HDP(q) : ''} ${prb ? PRB : ''} ${o.pars || ''}`);
    f = f.replace('#include <clipping_planes_fragment>', 'if(vWP.y<uClipY) discard;');
    f = f.replace('#include <color_fragment>', `float gSky=1., gCv=1., gRg=-1., gSpk=0.;
      #ifdef USE_COLOR_ALPHA
      gSky=clamp(vColor.a,0.,1.);
      #endif
      #if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)
      diffuseColor.rgb*=max(vColor.rgb,vec3(0.));
      #endif
      ${card ? GG.FLORA.fade + 'gSky=gCN.a; diffuseColor.rgb*=vCc;' : leaf ? GG.FLORA.fade + 'diffuseColor.rgb*=vLf.x*mix(vec3(1.),uC2,smoothstep(.25,.95,vLf.z*.75+vLf.y*.45));' : ''}
      ${o.color || ''}`);
    if (rl) f = f.replace('#include <map_fragment>', rl.map).replace('#define GG_LIT', '#define GG_LIT\n#define GG_RS gRS').replace('#include <color_fragment>', '#include <color_fragment>');
    if (leaf) f = f.replace('#include <alphatest_fragment>', `
      #ifdef ALPHA_TO_COVERAGE
      { float af=diffuseColor.a; diffuseColor.a=clamp((af-alphaTest)/max(fwidth(af),.0001)+.55,0.,1.); if(diffuseColor.a<=.01) discard; }
      #else
      if(diffuseColor.a<alphaTest) discard;
      #endif`);
    if (leaf) f = f.replace('#include <map_fragment>', card ? '{ float l=cLod(); vec4 c=cTex(map,l); gCN=cTex(tCN,l); diffuseColor*=vec4(c.rgb*c.rgb,c.a); }' : 'diffuseColor*=texture2D(map,vMapUv,GG_LB);').replace('#define GG_LIT', '#define GG_LIT\n#define GG_LB ' + (hd ? '-1.2' : '-.5'));
    if (card) f = f.replace('#include <normal_fragment_begin>', 'vec3 gCW=normalize(vBx*(gCN.x*2.-1.)+vBy*(gCN.y*2.-1.)+vBz*(gCN.z*2.-1.)), normal=normalize((viewMatrix*vec4(gCW,0.)).xyz), nonPerturbedNormal=normal;'); else if (leaf) f = f.replace('#include <normal_fragment_begin>', `vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;
      { vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(vMapUv), s1=dFdy(vMapUv); vec3 cr=cross(q0,q1); float cl=length(cr), w=length(q0)*length(q1); if(cl>w*.02&&w>0.){ vec3 fn=cr/cl, a=cross(q1,fn), b=cross(fn,q0), Tg=a*s0.x+b*s1.x, Bg=a*s0.y+b*s1.y; float k=1./sqrt(max(max(dot(Tg,Tg),dot(Bg,Bg)),1e-20)); vec2 d=texture2D(tLN,vMapUv,GG_LB).xy*2.-1.; normal=normalize(normal+(Tg*d.x+Bg*d.y)*k*.85); } }`);
    f = f.replace('#include <normal_fragment_maps>', rl ? rl.normal : o.normal || (mat.normalMap ? PK : ''));
    if (o.emissive) f = f.replace('#include <emissivemap_fragment>', o.emissive);
    // 濕潤與積雪
    f = f.replace('#include <lights_physical_fragment>', `
      if(gRg>=0.) roughnessFactor=clamp(roughnessFactor*(.62+gRg*.76),.04,1.);
      ${o.surf || ''}
      vec3 gWN=normalize((vec4(normal,0.)*viewMatrix).xyz); vec3 gN0=${card ? 'gCW' : 'normalize(vWN)'}; ${leaf ? '' : 'if(!gl_FrontFacing) gN0=-gN0;'}
      ${kind === 'nosnow' ? '' : `
      if(uWet>0.){ float ex=smoothstep(.55,.95,gSky); float pd=${gr ? 'smoothstep(.52,.66,gF(vWP.xz*.16)+(1.-gCv)*.25)*ex*smoothstep(.9,.99,gN0.y)' : '0.'}; float k=uWet*mix(.35,1.,ex*step(.3,gN0.y)); diffuseColor.rgb*=1.-.58*k; roughnessFactor=mix(roughnessFactor,mix(.25,.045,pd),k*.9); normal=normalize(mix(normal,nonPerturbedNormal,pd*.94*uWet)); gCv=mix(gCv,1.,pd);
        ${gr ? `if(pd>.01){ vec2 q=vWP.xz*3.1, ci=floor(q), rn=vec2(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ vec2 c=ci+vec2(i,j); float h=gHash(c), t=fract(uTime*1.3+h*7.); vec2 d=q-c-vec2(gHash(c+7.3),gHash(c+3.1)); float l=length(d); rn+=d/max(l,.01)*sin((l-t*1.1)*26.)*(1.-smoothstep(0.,.22,abs(l-t*1.1)))*(1.-t); } normal=normalize(normal+(viewMatrix*vec4(rn.x,0.,rn.y,0.)).xyz*.10*pd*uWet); }` : ''} }
      if(uSnow>0.){ float up=${leaf ? 'gN0.y*.55+.42' : 'gWN.y*.6+gN0.y*.4'}; float n=gF(vWP.xz*${gr ? '.35' : '1.1'}+vWP.y*.7);
        float ex=smoothstep(.62,.93,gSky); float lim=mix(1.25,${kind === 'roof' ? '.44' : gr ? '.52' : '.5'},uSnow); float c=smoothstep(lim,lim+.2,up+(n-.5)*${kind === 'roof' ? '.34' : '.22'})*ex;
        ${gr ? 'c*=mix(1.,smoothstep(.30,.62,n+uSnow*.3),.75);' : ''}
        ${gr || kind === 'stone' ? `{ float ax=abs(vWP.x)+(gF(vWP.xz*1.3)-.5)*1.5, sw=(1.-smoothstep(2.4,3.3,ax))*step(-745.,vWP.z)*step(vWP.z,560.); c*=1.-sw*(.62+.38*smoothstep(.30,.55,gF(vWP.xz*2.7+4.))); }
        if(c>.02){ vec2 q=vWP.xz*.85; float h0=gF(q)*.7+gF(q*5.)*.12, hx=gF(q+vec2(.05,0.))*.7+gF(q*5.+vec2(.25,0.))*.12, hz=gF(q+vec2(0.,.05))*.7+gF(q*5.+vec2(0.,.25))*.12; vec3 dn=vec3(h0-hx,0.,h0-hz)*3.2*c*(1.-smoothstep(20.,120.,length(vViewPosition))); normal=normalize(normal+(viewMatrix*vec4(dn,0.)).xyz);
          vec3 vd=normalize(cameraPosition-vWP); gSpk=c*step(.9972,gHash(floor(vWP.xz*70.)+floor(vd.xz*31.)*17.))*(1.-smoothstep(5.,26.,length(vViewPosition))); }` : ''}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.90,.92,.96)*(.95+.08*n),c*.97); roughnessFactor=mix(roughnessFactor,.88,c); metalnessFactor*=1.-c; gCv=mix(gCv,1.,c); normal=normalize(mix(normal,nonPerturbedNormal,c*.6)); }`}
      #include <lights_physical_fragment>${leaf ? '\n material.specularF90=.2;' : ''}`);
    // 環境反射：天穹打底，近處改用探針，再以螢幕反射補足
    f = f.replace('#include <lights_fragment_maps>', `
      #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
      { iblIrradiance+=getIBLIrradiance(geometryNormal);
        vec3 gR=reflect(-geometryViewDir,geometryNormal); gR=normalize(mix(gR,geometryNormal,pow4(material.roughness))); gR=normalize((vec4(gR,0.)*viewMatrix).xyz); float ml=roughnessToMip(material.roughness);
        vec3 ib=textureLod(envMap,envMapRotation*gR,ml).rgb*envMapIntensity*mix(.06,1.,gSky*gSky);
        ${prb ? 'float pw=uPrbK*(1.-smoothstep(20.,64.,length(vWP-uPrbP))); if(pw>0.) ib=mix(ib,textureLod(tPrb,gPar(vWP,gR),ml).rgb,pw);' : ''}
        ${hd && o.ssr ? 'if(material.roughness<.62&&dot(gR,normalize(vWP-cameraPosition))>-.55){ vec4 sr=gSSR(vWP+gN0*.012,gR,material.roughness*material.roughness); ib=mix(ib,sr.rgb,sr.a*(1.-smoothstep(.40,.62,material.roughness))); }' : ''}
        radiance+=ib; }
      #endif`);
    // 地面反彈光＋燈籠
    f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      float gOcc=mix(.26,1.,pow(gSky,1.5))*gCv;
      reflectedLight.indirectDiffuse+=uBounce*(.62-.38*gWN.y)*smoothstep(.0,.55,gSky)*BRDF_Lambert(material.diffuseContribution)${hd ? '*.7' : ''};
      if(gSpk>0.) reflectedLight.directSpecular+=directionalLights[0].color*gSh*gSpk*1.6;
      ${leaf ? '' : `if(uNight>.01&&abs(vWP.x)<396.&&vWP.z>-600.&&vWP.z<412.){ float pool=smoothstep(.34,.72,gN(vWP.xz*.055)); float vert=1.-abs(gWN.y); reflectedLight.indirectDiffuse+=material.diffuseContribution*vec3(1.,.50,.20)*uNight*(.035+.34*vert*(.35+.65*pool)*exp(-max(vWP.y-8.,0.)*.045)); }`}
      ${leaf ? `{ vec3 vd=normalize(vWP-cameraPosition); float bk=pow(max(dot(vd,uSunDir),0.),3.); reflectedLight.directDiffuse+=directionalLights[0].color*gSh*diffuseColor.rgb*vec3(1.10,1.10,.52)*(.10+.46*bk+.26*max(-dot(gWN,uSunDir),0.)); reflectedLight.directSpecular*=.3; reflectedLight.indirectSpecular*=.3; }` : ''}
      if(uLampOn>0.){ vec3 L=vec3(0.); float Ls=0.; for(int i=0;i<${NL};i++){ vec3 d=uLamp[i].xyz-vWP; float r2=dot(d,d); if(r2>900.) continue; d=normalize(d); float a=uLamp[i].w/(1.+r2*.22)*(1.-r2/900.); L+=a*(max(dot(gWN,d),0.)*.85+.15); vec3 h=normalize(d+normalize(cameraPosition-vWP)); Ls+=a*D_GGX(max(pow2(material.roughness),.02),max(dot(gWN,h),0.))*max(dot(gWN,d),0.); } reflectedLight.directDiffuse+=L*uLampC*uLampOn*material.diffuseContribution; reflectedLight.directSpecular+=min(Ls,8.)*uLampC*uLampOn*material.specularColorBlended*.6; }`);
    f = f.replace('#include <aomap_fragment>', hd ? `{ vec4 gL=gSSL(vWP); float gV=gL.a<0.?1.:gL.a; reflectedLight.indirectDiffuse*=gOcc*mix(1.,gV,.92); if(gL.a>=0.) reflectedLight.indirectDiffuse+=gL.rgb*material.diffuseContribution*${leaf ? '.8' : 'mix(1.,gCv,.5)'}; reflectedLight.indirectSpecular*=mix(1.,gV,min(material.roughness*1.4,1.))*mix(1.,gCv,.7); }`
      : 'reflectedLight.indirectDiffuse*=gOcc; reflectedLight.indirectSpecular*=mix(1.,gCv,.7);');
    if (o.post) f = f.replace('#include <opaque_fragment>', o.post + '\n#include <opaque_fragment>');
    f = f.replace('#include <fog_fragment>', `gl_FragColor.rgb=min(gFog(gl_FragColor.rgb,vWP,cameraPosition),vec3(${hd ? '200.' : '40.'}));`);
    s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'gg-' + kind + '-' + (o.key || '') + (GG.ver || '');
  return mat;
}
GG.patch = patch;

GG.buildMaterials = function (T, q) {
  const S = (p, kind, o) => patch(new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .8, metalness: 0 }, p)), kind, o);
  const rep = (t, a, b) => { t = t.clone(); t.repeat.set(a, b === undefined ? a : b); t.needsUpdate = true; return t; };
  const nm = x => new THREE.Vector2(x, x), M = {};
  // 琉璃瓦：uv 單位＝瓦隴 / 瓦片數
  M.tile = S({ map: rep(T.tile, .25), normalMap: rep(T.tileN, .25), normalScale: nm(1.15), roughness: .36 }, 'roof', { key: 'tile', relief: q.taa ? 'tile' : '', surf: `{ float fw=fwidth(vMapUv.x)*4., ls=fract(${q.taa ? 'gUv' : 'vMapUv'}.y*4.); roughnessFactor=mix(roughnessFactor,.74,smoothstep(.16,.9,fw)); roughnessFactor=mix(.86,roughnessFactor,smoothstep(.02,.075,min(ls,1.-ls))); }`, // 瓦唇的高光只有一兩個紋素寬，近看會碎成虛線，改為啞光
   
    color: `{ float n=gF(vWP.xz*.23+vWP.y*.31), m=gF(vWP.xz*1.7+vWP.y), cg=smoothstep(.0,.06,max(diffuseColor.g,diffuseColor.b)-diffuseColor.r); diffuseColor.rgb*=.98+n*.5; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(.92,.76,.6),vec3(.72,.78,.74),cg),smoothstep(.52,.8,n)*.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4)))*vec3(1.05,1.,.92),smoothstep(.62,.86,m)*mix(.20,.42,cg));
      /* 片片深淺不同，偶有剝釉露胎的；遠處淡出，不閃 */
      vec2 tu=vMapUv*4.; float rl=step(abs(fract(tu.x)-.5),.25), fd=1.-smoothstep(.10,.42,max(fwidth(tu.x),fwidth(tu.y))); vec2 id=vec2(floor(tu.x+(1.-rl)*.5)*2.+rl,floor(tu.y)); float h=gHash(id), h2=gHash(id*1.31+7.3); diffuseColor.rgb*=mix(1.,.76+.48*h,fd*.85);
      /* 歷次補瓦：成片的新舊色差，加上順坡而下的水漬；尺度夠大，遠看也在 */
      { vec2 pt=floor(vec2(tu.x*.5+.25,tu.y*.6))*vec2(.31,.19); float g1=gF(pt+vWP.xz*.01+floor(vWP.y*.02)), g2=gN(vec2(tu.x*.42,tu.y*.045)+31.), h3=gHash(id*.77+2.9); diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.90,.80,.70),vec3(1.05,1.08,1.14),smoothstep(.30,.68,g1)),mix(.62,.35,cg)); diffuseColor.rgb*=1.-smoothstep(.56,.86,g2)*.16; diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.),vec3(.97,.80,.62),step(.80,h3)),fd*.75*(1.-cg)); }
      float wn=(smoothstep(mix(.93,.80,cg),1.,h2)*(.35+.65*gF(vWP.xz*9.+vWP.y*7.)))*fd; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.42)))*mix(vec3(1.22,1.06,.90),vec3(1.45,1.42,1.22),cg),wn*.62); }` });
  if (T.eave) M.eave = S({ map: T.eave, normalMap: T.eaveN, normalScale: nm(1.1), roughness: .40 }, 'roof', { key: 'eave', color: `diffuseColor.rgb*=.80+gF(vWP.xz*2.1+vWP.yy*1.7)*.40;`, surf: 'diffuseColor.rgb*=mix(.58,1.,gCv);' });
  /* 琉璃脊件：v≥100 的是脊，沿長度每件一縫、件件深淺不同；近處再加釉色流淌與剝落 */
  M.glaze = S({ roughness: .34 }, 'roof', { key: 'glaze', vpars: 'centroid varying vec2 vGU;', vert: 'vGU=uv;', pars: 'centroid varying vec2 vGU;',
    color: `{ float n=gF(vWP.xz*2.1+vWP.yy*1.7); diffuseColor.rgb*=.78+n*.42;
      if(vGU.y>99.){ float j=vGU.y-100., row=floor(j*.5+.01), L=vGU.x/.62+row*.37, id=floor(L), f=fract(L), w=fwidth(L)+1e-4, fa=1.-smoothstep(.10,.45,w);
        float jt=min(f,1.-f)/max(w,.022); diffuseColor.rgb*=1.-fa*.46*(1.-smoothstep(.4,1.3,jt)); float h=gHash(vec2(id*1.7+floor(vWP.y*.6)*3.1,row*5.3+floor(vWP.x*.09)+floor(vWP.z*.09)*7.)); diffuseColor.rgb*=mix(1.,.80+h*.34,fa*.9);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.42)))*vec3(1.16,1.05,.92),fa*step(.93,h)*.16); } }` });
  const ph = T.photo, two = (k, z) => ph ? `diffuseColor.rgb*=texture2D(map,vMapUv*${k}+${z}).rgb/.604;` : '';
  M.plaster = S(Object.assign({ map: rep(T.plaster, ph ? 1 / 2.4 : 1 / 6), roughness: .93 }, ph ? { normalMap: rep(T.plasterN, 1 / 2.4), normalScale: nm(.8) } : {}), 'wall', { key: 'plaster',
    color: `{ ${two('.23', '.37')} vec2 p=vec2(vWP.x+vWP.z,vWP.y); float n=gF(p*vec2(.35,.5)), st=gN(vec2(p.x*2.3,p.y*.16)), big=gF(p*.07+4.); diffuseColor.rgb*=.86+n*.28; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.58,.60),smoothstep(.5,.9,st)*.32); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,1.16,1.10)+.015,smoothstep(.55,.8,big)*.38); float ft=1.-smoothstep(0.,.9,vWP.y-1.+gN(p*1.7)*.5); diffuseColor.rgb*=1.-ft*.14; }` });
  M.paint = S({ roughness: .46 }, 'wall', { key: 'paint', color: `diffuseColor.rgb*=.88+gF(vWP.xz*1.3+vWP.y*.9)*.24;` });
  /* 大門朱漆：直木紋、細裂、釘腳陰影與流痕、門腳磨損 */
  M.lacquer = S({ roughness: .44 }, 'wall', { key: 'lacq', n3: 1, vpars: 'attribute vec4 aG; flat varying vec4 vG; centroid varying vec2 vGU;', vert: 'vG=aG; vGU=uv;', pars: 'flat varying vec4 vG; centroid varying vec2 vGU; float gGr=0.,gWr=0.;',
    color: `{ vec2 p=vGU; float hz=vWP.x+vWP.z, n=gF(vec2(hz*1.7,vWP.y*.55)), gr=gN(vec2(hz*62.,vWP.y*1.9))*.6+gN(vec2(hz*151.,vWP.y*4.3))*.4; gGr=gr; diffuseColor.rgb*=vec3(.80,.74,.70)*(.80+n*.36)*(.90+gr*.18);
      if(vG.z>0.){ vec2 q=(p-clamp(floor(p+.5),vec2(0.),vG.xy-1.))*vec2(1.,vG.w)*vG.z; float l=length(q-vec2(0.,-.42)), ct=smoothstep(.75,1.95,l), st=(1.-smoothstep(.25,.95,abs(q.x+(gr-.5)*.5)))*smoothstep(0.,-1.2,q.y)*(1.-smoothstep(1.4,2.6*vG.w,-q.y)); diffuseColor.rgb*=mix(vec3(.40,.34,.32),vec3(1.),ct); diffuseColor.rgb*=1.-st*.22*(.4+n); }
      float ft=1.-smoothstep(-.9,1.3,p.y); gWr=smoothstep(.58,.80,gr*.55+n*.35+ft*.22); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.50,.44)+vec3(.012,.009,.006),gWr*.75); diffuseColor.rgb*=1.-ft*.20; }`,
    surf: '{ float fd=1.-smoothstep(5.,22.,length(vViewPosition)); roughnessFactor=clamp(.40+gGr*.12+gWr*.30,.3,.9); if(fd>0.) normal=gBmp(normal,(gGr*.0016-gWr*.0010)*fd); }' });
  const marb = `{ ${two('.31', '.21')} float n=gF(vWP.xz*.4+vWP.yy*.6), st=gN(vec2((vWP.x+vWP.z)*3.1,vWP.y*.5)); diffuseColor.rgb*=.92+n*.2; diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.77,.71),smoothstep(.45,.95,st)*.55*(1.-abs(normalize(vWN).y))); diffuseColor.rgb*=mix(.72,1.,smoothstep(0.,.55,vWP.y+gN(vWP.xz*2.)*.2)); diffuseColor.rgb*=mix(vec3(.70,.67,.61),vec3(1.),smoothstep(.45,.95,gSky)); }`;
  M.marble = S(Object.assign({ map: rep(T.marble, ph ? 1 / 2.4 : 1 / 5), roughness: .70 }, ph ? { normalMap: rep(T.marbleN, 1 / 2.4), normalScale: nm(.8) } : {}), 'stone', { key: 'marble', color: marb });
  M.slab = S({ map: rep(T.slab, 1 / 4), normalMap: rep(T.slabN, 1 / 4), normalScale: nm(ph ? 1 : .7), roughness: .76 }, 'ground', { key: 'slab', ssr: 1, color: `{ float mac=gF(vWP.xz*.12); diffuseColor.rgb*=gTint(gId(vMapUv,vec2(2.,4.),vec4(0.,.37,.74,.11)),.20,.10)*(.86+mac*.28); }` });
  /* 御道石：每塊自成幾何，貼圖座標各自錯開，石縫由倒角形成 */
  M.flag = S({ map: rep(T.flag, 1 / 3), normalMap: rep(T.flagN, 1 / 3), normalScale: nm(ph ? 1 : .8), roughness: .70 }, 'ground', { key: 'flag', ssr: 1, color: `{ float mac=gF(vWP.xz*.21); diffuseColor.rgb*=.86+mac*.28; }` });
  M.brick = S({ map: rep(T.cityBrick, 1 / 3.84), normalMap: rep(T.cityBrickN, 1 / 3.84), normalScale: nm(ph ? 1 : .9), roughness: .92 }, 'wall', { key: 'brick', color: `{ vec2 p=vec2(vWP.x+vWP.z,vWP.y); float n=gF(p*.13), st=gN(vec2(p.x*.9,p.y*.09)); diffuseColor.rgb*=gTint(gId(vMapUv,vec2(8.,32.),vec4(0.,.5,0.,.5)),.22,.10)*(.84+n*.34); diffuseColor.rgb*=mix(1.,.74,smoothstep(.55,.95,st)*.6); }` });
  /* 盤龍金柱、金漆屏心 */
  for (const [k, a, b] of [['gcol', T.gcol, T.gcolN], ['gpan', T.gpan, T.gpanN]]) if (a) M[k] = S({ map: a, normalMap: b, normalScale: nm(1.5), roughness: .50, metalness: .88 }, 'nosnow', { key: 'gcol', color: 'diffuseColor.rgb*=.90+gF(vWP.xz*3.+vWP.y*2.3)*.22;', surf: 'diffuseColor.rgb*=mix(.55,1.,gCv);' });
  M.gold = S({ roughness: .36, metalness: .92 }, 'nosnow', { key: 'gold', color: 'diffuseColor.rgb*=.86+gF(vWP.xz*5.+vWP.y*4.1)*.28;', surf: '{ float p=gF(vWP.zx*2.3+vWP.y*1.7); roughnessFactor+=smoothstep(.45,.75,p)*.20; }' });
  /* 掐絲琺瑯：以立體噪聲的等值線作銅絲，絲間填彩 */
  M.enamel = S({ roughness: .26, metalness: .0 }, 'nosnow', { key: 'enamel', n3: 1, surf: '{ vec3 q=vWP*17.; float n=gN3(q)*.62+gN3(q*2.03+5.)*.38, k=n*7., f=abs(fract(k)-.5), aw=fwidth(k), wr=(1.-smoothstep(.07,.10+aw*1.2,f))*(1.-smoothstep(.35,.9,aw)); float id=mod(floor(k+.5),3.); vec3 c=diffuseColor.rgb; float bl=smoothstep(.02,.12,c.b-c.r); c=mix(c,id<.5?c*.62:id<1.5?c*vec3(.75,1.25,1.05):c*1.18,bl*(1.-smoothstep(.35,.9,aw))); diffuseColor.rgb=mix(c,vec3(.90,.60,.22),wr*bl); float au=max(wr*bl,step(.30,c.r-c.b)*step(.25,c.g)); metalnessFactor=mix(metalnessFactor,.92,au); roughnessFactor=mix(roughnessFactor,.36,au); }' });
  if (T.rug) M.rug = S({ map: T.rug, roughness: .97 }, 'nosnow', { key: 'rug', color: '{ float n=gN(vWP.xz*420.+vWP.y*300.); diffuseColor.rgb*=.86+.24*n; }' });
  M.gcarve = S({ map: T.carve, normalMap: T.carveN, normalScale: nm(1.3), roughness: .50, metalness: .88, color: new THREE.Color(1.25, 1.25, 1.25) }, 'nosnow', { key: 'gcarve', surf: 'diffuseColor.rgb*=mix(.45,1.,gCv);' });
  if (T.gbor) for (const [k, a, b] of [['gband', T.gbor, T.gborN], ['grnd', T.grnd, T.grndN]]) M[k] = S({ map: a, normalMap: b, normalScale: nm(1.2), roughness: .50, metalness: .88 }, 'nosnow', { key: 'gcol', color: 'diffuseColor.rgb*=.90+gF(vWP.xz*3.+vWP.y*2.3)*.22;', surf: 'diffuseColor.rgb*=mix(.55,1.,gCv);' });
  /* 彩畫金線：依顏色認出貼金處，給金屬光澤並微微隆起（瀝粉貼金） */
  const au = '{ vec3 c=diffuseColor.rgb/max(vColor.rgb,.05); float gr=c.g/max(c.r,.02), br=c.b/max(c.r,.02); gAu=smoothstep(.34,.46,gr)*(1.-smoothstep(.95,1.05,gr))*(1.-smoothstep(.34,.50,br))*smoothstep(.10,.30,c.r); }';
  M.atlas = S({ map: T.atlas, roughness: .6, alphaTest: .5, emissive: 0xffffff, emissiveMap: T.atlasE, emissiveIntensity: 1 }, 'wall', { key: 'atlas', n3: 1, pars: 'float gAu=0.;', color: au,
    surf: '{ float fd=1.-smoothstep(10.,34.,length(vViewPosition)); normal=mix(normal,gBmp(normal,gAu*.0035),fd); roughnessFactor=mix(roughnessFactor,.36,gAu); metalnessFactor=mix(metalnessFactor,.72,gAu); diffuseColor.rgb*=1.+gAu*.25; }',
    emissive: `{ vec4 e=texture2D(emissiveMap,vEmissiveMapUv); float rnd=gHash(floor(vWP.xz*.09)+3.); totalEmissiveRadiance=e.rgb*e.rgb*vec3(1.16,.76,.40)*uNight*(rnd>.30?1.9+1.3*fract(rnd*37.):.14); }` });
  /* 銅作刻紋：依泥塑留下的記號逐像素刻劃，回傳（高度 m、凹槽量） */
  const DECO = { vpars: 'attribute vec4 aCur,aCud; attribute vec3 aFl; flat varying vec4 vCr,vCd; varying vec3 vFl,vOP;', vert: 'vCr=aCur; vCd=aCud; vFl=aFl; vOP=position;', pars: `flat varying vec4 vCr,vCd; varying vec3 vFl,vOP;
vec2 gDeco(){ if(vCr.w>.9) return vec2(0.); float t=floor(vCd.w*8.4667+.5), fd=1.-smoothstep(9.,30.,length(vViewPosition)); if(t<.5||t>7.5||fd<=0.) return vec2(0.); vec3 q=(vOP-vCr.xyz)/max(vCr.w,1e-3), d=normalize(vCd.xyz+vec3(0.,1e-4,0.)), e1=normalize(cross(abs(d.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.),d)), e2=cross(d,e1); float l=max(length(q),1e-3);
  if(t<1.5){ float ph=acos(clamp(dot(q,d)/l,-1.,1.)), s=ph*.86+atan(dot(q,e2),dot(q,e1))*.1591549, f=abs(fract(s)-.5)*2., g=smoothstep(.50,.96,f)*smoothstep(.06,.34,ph)*(1.-smoothstep(1.75,2.2,ph)); return vec2(-g*.15*vCr.w,g)*fd; }
  if(t<2.5){ vec3 n=q/l, a=abs(n); float b=min(a.x,min(a.y,a.z)), rb=1.-smoothstep(.150,.178,b), ln=(1.-smoothstep(.010,.024,abs(b-.108)))+(1.-smoothstep(.010,.024,b)); vec3 c=vec3(.57735), u=vec3(.70711,-.70711,0.), v=cross(c,u); float an=acos(clamp(dot(a,c),-1.,1.)), th=atan(dot(a,v),dot(a,u)), p6=cos(6.*th), R=.36+.065*p6, fw=1.-smoothstep(R-.035,R,an), bs=1.-smoothstep(.085,.115,an), vn=smoothstep(.72,1.,-p6)*smoothstep(.09,.14,an)*fw+(1.-smoothstep(.008,.022,abs(an-.105))); float g=clamp((1.-rb)*(1.-fw)*.75+ln*.8+vn*.7,0.,1.); return vec2(rb*.010+fw*.009+bs*.003-(ln+vn)*.004,g)*fd; }
  if(t<3.5){ vec2 p=vFl.xy; float r0=floor(p.x), best=0., hit=0., sh=0.; for(int k=2;k>=0;k--){ float r=r0-float(k), c=floor(p.y-mod(r,2.)*.5)+.5+mod(r,2.)*.5, y=(p.y-c)*2., x=(p.x-r)/1.72; float e=length(vec2(max(0.,x-.35)/.65,y)); if(hit<.5&&e<1.){ hit=1.; best=e; sh=y; } } float g=smoothstep(.74,.99,best), sf=(1.-smoothstep(.03,.10,abs(sh)))*.6; return vec2(-(g*.0042+sf*.0016),max(g,sf*.6))*fd*vFl.z; }
  if(t<4.5){ float s=vFl.y+gN(vFl.xy*vec2(.8,.25))*1.2, f=abs(fract(s)-.5)*2., g=smoothstep(.45,1.,f); return vec2(-g*.0055,g*.8)*fd*vFl.z; }
  if(t<5.5){ vec2 p=vFl.xy+vec2(.5,.8660254); const vec2 S=vec2(1.,1.7320508); vec4 hc=floor(vec4(p,p-vec2(.5,.8660254))/S.xyxy)+.5; vec4 h=vec4(p-hc.xy*S,p-vec2(.5,.8660254)-hc.zw*S); vec2 z=dot(h.xy,h.xy)<dot(h.zw,h.zw)?h.xy:h.zw; z=abs(z); float e=max(dot(z,S*.5),z.x), g=smoothstep(.435,.490,e), r=max(1.-smoothstep(.012,.028,abs(e-.345)),max(1.-smoothstep(.012,.028,abs(e-.250)),1.-smoothstep(.012,.028,abs(e-.155)))); return vec2(-(g*.006+r*.0032),max(g,r*.7))*fd*vFl.z; }
  { vec3 w=q-d*dot(q,d); float r=length(w), s=r*2.35+atan(dot(w,e2),dot(w,e1))*.1591549, f=abs(fract(s)-.5)*2., g=smoothstep(.50,.96,f)*smoothstep(.06,.2,r)*(1.-smoothstep(.93,1.,r))+smoothstep(.90,.96,r)*.8; return vec2(-g*.013,g)*fd; }
}` };
  /* 鎏金：高處磨亮、凹處積垢，局部露出銅胎 */
  M.metal = S({ roughness: .36, metalness: 1 }, 'stone', Object.assign({ key: 'metal', ssr: 1, n3: 1, cav: 1,
    emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.2,.86,.60)*uNight*(.35+.65*clamp(vCav.x,0.,1.))*gSky*.075;',
    surf: `{ vec2 dc=gDeco(); float far=1.-smoothstep(6.,26.,length(vWP-cameraPosition)), cx=clamp(vCav.x,0.,1.)*(1.-dc.y*.8), ca=clamp(max(vCav.y,dc.y*.85),0.,1.), n=gF3(vWP*2.3), m=gF3(vWP*11.), g=gN3(vWP*43.); float w=smoothstep(.52,.84,n*.45+m*.45+ca*.55-cx*.35); diffuseColor.rgb*=.84+m*.30+cx*.10; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.40,.29,.20),w*.70); roughnessFactor=clamp(.26-cx*.08+m*.16+w*.34,.12,.9); metalnessFactor=mix(1.,.45,w); { float du=smoothstep(.88,.99,(vec4(normal,0.)*viewMatrix).y); roughnessFactor=max(roughnessFactor,mix(roughnessFactor,.52,du)); } gCv*=mix(1.,.5,ca); if(far>0.) normal=gBmp(normal,(m*.0022+g*.0005)*far+dc.x); }` }, DECO));
  /* 古銅：褐色銅骨、凹處結灰綠鏽、迎手處磨出金褐光澤。uv.x＝凸度、uv.y＝凹度 */
  M.bronze = S({ roughness: .5, metalness: .8 }, 'stone', Object.assign({ key: 'bronze', ssr: 1, n3: 1, cav: 1,
    surf: `{ vec2 dc=gDeco(); vec3 P=vWP; float ds=length(P-cameraPosition), far=1.-smoothstep(7.,34.,ds), cx=clamp(vCav.x,0.,1.)*(1.-dc.y*.8), ca=clamp(max(vCav.y,dc.y*.85),0.,1.); float n=gF3(P*1.5), m=gF3(P*7.5+4.), g=gF3(P*29.), run=gN3(vec3(P.x*7.,P.y*.55,P.z*7.));
        float up=clamp((vec4(normal,0.)*viewMatrix).y,0.,1.); float pat=smoothstep(.40,.92,n*.40+m*.40+ca*.60-cx*.60+up*.16+run*.16);
        vec3 bz=mix(vec3(.060,.043,.029),vec3(.150,.108,.064),m*.55+n*.45); bz=mix(bz,vec3(.34,.245,.135),smoothstep(.35,.95,cx)*(.35+.65*g)); vec3 rust=mix(vec3(.060,.076,.062),vec3(.150,.196,.158),smoothstep(.35,.75,m)); rust=mix(rust,vec3(.040,.037,.031),smoothstep(.40,1.,ca)*.75);
        vec3 tint=diffuseColor.rgb/max(1e-3,dot(diffuseColor.rgb,vec3(.3333))); diffuseColor.rgb=mix(bz,rust,pat)*mix(vec3(1.),tint,.25)*(.80+g*.40);
        roughnessFactor=clamp(mix(.50-.20*smoothstep(.3,.9,cx)+(m-.5)*.22+(g-.5)*.14,.88,pat),.22,1.); metalnessFactor=mix(.92,.12,pat); { float du=smoothstep(.86,.99,up)*(.55+.45*n); roughnessFactor=max(roughnessFactor,mix(roughnessFactor,.72,du)); metalnessFactor*=1.-du*.35; } if(far>0.) normal=gBmp(normal,(m*.0034+g*.0013+pat*.0010)*far+dc.x); gCv*=mix(1.,.42,ca); }` }, DECO));
  /* 雕石（華表）：漢白玉，凹處積塵、凸處微亮，鱗與卷雲逐像素刻 */
  M.hstone = S({ roughness: .72 }, 'stone', Object.assign({ key: 'hstone', n3: 1, cav: 1, uniforms: { tDet: v(T.marble) },
    surf: `{ vec2 dc=gDeco(); vec3 P=vWP, an=abs(normalize(vWN)); vec2 wu=an.y>.7?P.xz:an.x>an.z?P.zy:P.xy; float far=1.-smoothstep(7.,34.,length(P-cameraPosition)), cx=clamp(vCav.x,0.,1.), ca=clamp(max(vCav.y,dc.y*.80),0.,1.), m=gF3(P*6.5+3.), g=gF3(P*31.), run=gN3(vec3(P.x*8.,P.y*.5,P.z*8.)); diffuseColor.rgb*=mix(vec3(1.),texture2D(tDet,wu*.42).rgb/vec3(.72,.70,.66),.75)*(.92+m*.12+g*.06); diffuseColor.rgb*=mix(vec3(1.),vec3(.92,.89,.83),smoothstep(.35,.75,run)*.5); diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.60,.51),ca*.75); diffuseColor.rgb*=1.+cx*.08; roughnessFactor=clamp(.72+ca*.2-cx*.10,.4,1.); if(far>0.) normal=gBmp(normal,(m*.0010+g*.0006)*far+dc.x*1.25); gCv*=mix(1.,.72,ca); }` }, DECO, { pars: DECO.pars + ' uniform sampler2D tDet;' }));
  M.rafter = S({ map: rep(T.rafter, .25, 1), roughness: .7 }, 'nosnow', { key: 'rafter', relief: q.taa ? 'rafter' : '' });
  M.coffer = S({ map: T.coffer, roughness: .62 }, 'nosnow', { key: 'coffer' });
  M.floor = S(Object.assign({ map: rep(T.goldBrick, 1 / 2.56), roughness: .16, color: new THREE.Color(1.7, 1.66, 1.6) }, ph ? { normalMap: rep(T.goldBrickN, 1 / 2.56), normalScale: nm(.8), roughness: .17, color: new THREE.Color(1.25, 1.22, 1.16) } : {}), 'nosnow', { key: 'floor', ssr: 1, color: `{ vec2 id=gId(vMapUv,vec2(4.),vec4(0.)); diffuseColor.rgb*=gTint(id,.30,.10); }`, surf: `{ vec2 id=gId(vMapUv,vec2(4.),vec4(0.)); roughnessFactor=clamp(roughnessFactor*(.80+gHash(id+5.)*.5)+smoothstep(.45,.8,gF(vWP.xz*1.3))*.12,.05,1.); normal=normalize(normal+(viewMatrix*vec4((gHash(id+2.)-.5)*.006,0.,(gHash(id+9.)-.5)*.006,0.)).xyz); }` });
  // 敞廳、宮門的方磚地：不似殿內金磚光亮
  M.dfloor = S(Object.assign({ map: rep(T.goldBrick, 1 / 2.56), roughness: .40, color: new THREE.Color(1.7, 1.66, 1.6) }, ph ? { normalMap: rep(T.goldBrickN, 1 / 2.56), normalScale: nm(.8), roughness: .42, color: new THREE.Color(1.25, 1.22, 1.16) } : {}), 'nosnow', { key: 'dfloor', color: `{ vec2 id=gId(vMapUv,vec2(4.),vec4(0.)); diffuseColor.rgb*=gTint(id,.30,.10); }`, surf: `{ vec2 id=gId(vMapUv,vec2(4.),vec4(0.)); roughnessFactor=clamp(roughnessFactor*(.80+gHash(id+5.)*.5)+smoothstep(.45,.8,gF(vWP.xz*1.3))*.12,.30,1.); normal=normalize(normal+(viewMatrix*vec4((gHash(id+2.)-.5)*.006,0.,(gHash(id+9.)-.5)*.006,0.)).xyz); }` });
  const det = ph ? { uniforms: { tDet: v(T.marble) }, pars: 'uniform sampler2D tDet;' } : {}, dt = ph ? '{ vec3 an=abs(normalize(vWN)); vec2 wu=an.y>.7?vWP.xz:an.x>an.z?vWP.zy:vWP.xy; diffuseColor.rgb*=texture2D(tDet,wu*.42).rgb/.70; }' : '';
  M.relief = S({ map: T.relief, normalMap: T.reliefN, normalScale: nm(1.2), roughness: .70 }, 'stone', Object.assign({ key: 'relief', color: dt + 'diffuseColor.rgb*=mix(vec3(.66,.63,.57),vec3(1.),smoothstep(.25,.8,texture2D(normalMap,vNormalMapUv).a));' }, det));
  if (T.rail) M.rail = S({ map: T.rail, normalMap: T.railN, normalScale: nm(1), roughness: .72, color: new THREE.Color(.985, .945, .875) }, 'stone', Object.assign({ key: 'rail', color: dt.replace('texture2D(tDet,wu*.42).rgb/.70', 'mix(vec3(1.),texture2D(tDet,wu*.42).rgb/.70,.62)') + 'diffuseColor.rgb*=mix(vec3(.60,.565,.50),vec3(1.),smoothstep(.20,.82,texture2D(normalMap,vNormalMapUv).a));' }, det));
  M.carve = S({ map: T.carve, normalMap: T.carveN, normalScale: nm(1.25), roughness: .72 }, 'stone', Object.assign({ key: 'carve', color: dt + marb.replace(two('.31', '.21'), '') }, det));
  M.pebble = S({ map: T.pebble, normalMap: T.pebbleN, normalScale: nm(.9), roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 'ground', { key: 'pebble', color: `diffuseColor.rgb*=.8+gF(vWP.xz*.4)*.4;` });
  M.nine = S({ map: T.nine, normalMap: T.nineN, normalScale: nm(1), roughness: .3 }, 'wall', { key: 'nine' });
  M.gray = S({ map: rep(T.tile, .25), normalMap: rep(T.tileN, .25), normalScale: nm(.9), roughness: .85 }, 'roof', { key: 'gray', relief: q.taa ? 'tile' : '', color: `diffuseColor.rgb*=.8+gF(vWP.xz*.6)*.4;` });
  const rockC = `{ float n=gF(vWP.xz*1.6+vWP.yy*1.3); diffuseColor.rgb*=.86+n*${ph ? '.40' : '.75'}; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.86,.74),smoothstep(.55,.8,gF(vWP.xz*.7+4.))*.5*(1.-smoothstep(.2,1.6,vWP.y))); diffuseColor.rgb*=mix(.42,1.,smoothstep(.10,.70,gSky)); }`;
  M.rock = S(Object.assign({ roughness: .90 }, ph ? { normalMap: T.rockN } : { map: rep(T.rock, 1 / 2.2), normalMap: rep(T.rockN, 1 / 2.2), normalScale: nm(1.1) }), 'stone', { key: 'rock', uniforms: { tRk: v(T.rock) }, pars: 'uniform sampler2D tRk;', color: ph ? `vec3 tw=pow(abs(normalize(vWN)),vec3(5.)); tw/=tw.x+tw.y+tw.z; vec3 tp=vWP*.62; diffuseColor.rgb*=texture2D(tRk,tp.zy).rgb*tw.x+texture2D(tRk,tp.xz+.31).rgb*tw.y+texture2D(tRk,tp.xy+.57).rgb*tw.z;` + rockC : rockC,
    normal: ph ? `{ vec4 a=texture2D(normalMap,tp.zy), b=texture2D(normalMap,tp.xz+.31), c=texture2D(normalMap,tp.xy+.57); vec3 wn=normalize(vWN), m=vec3(0.); m.zy+=(a.xy*2.-1.)*tw.x; m.xz+=(b.xy*2.-1.)*tw.y; m.xy+=(c.xy*2.-1.)*tw.z; normal=normalize((viewMatrix*vec4(normalize(wn+m*1.1),0.)).xyz); gRg=a.z*tw.x+b.z*tw.y+c.z*tw.z; gCv=a.w*tw.x+b.w*tw.y+c.w*tw.z; }` : '' });
  M.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  // 地面：以全區 splat 圖混合 磚/草/石/土；顏色與法線同步混合，磚縫不會錯位
  const G2 = GG.U.uGrassC = v(new THREE.Color(.8, 1, .7)); GG.U.uDry = v(0); GG.U.uLit = v(0);
  M.ground = S({ map: rep(T.pave, 1 / 4.8), normalMap: rep(T.paveN, 1 / 4.8), normalScale: nm(ph ? 1 : .85), roughness: .88 }, 'ground', { key: 'ground', ssr: 1, uniforms: Object.assign({ tSplat: GG.splat, tGrass: v(T.grass), tSlab: v(T.slab), tSlabN: v(T.slabN), uGrassC: G2 }, ph ? { tDry: v(T.dry), tLit: v(T.litter) } : {}),
    pars: 'uniform sampler2D tSplat,tGrass,tSlab,tSlabN' + (ph ? ',tDry,tLit' : '') + '; uniform vec3 uGrassC; uniform float uDry,uLit; float gLf;',
    normal: `{ vec4 nt=texture2D(normalMap,vNormalMapUv), ns=texture2D(tSlabN,vWP.xz*vec2(.25,-.25)); float so=max(gG,gD); nt=mix(nt,ns,gS); vec2 id=gId(vMapUv,vec2(10.,20.),vec4(0.,.5,0.,.5)); vec3 mn=vec3(nt.xy*2.-1.,0.); mn.xy=(mn.xy*normalScale+(vec2(gHash(id+3.),gHash(id+8.))-.5)*.05*(1.-gS))*(1.-so*.85)*(1.-gLf*.8); mn.z=sqrt(max(.02,1.-dot(mn.xy,mn.xy))); normal=normalize(tbn*mn); gRg=mix(nt.z,.86,max(so,gLf)); gCv=mix(nt.a,1.,max(so,gLf)*.8); }`,
    color: `vec2 sp=(vWP.xz-vec2(${GG.SPLAT.x}.,${GG.SPLAT.z}.))/vec2(${GG.SPLAT.w}.,${GG.SPLAT.h}.); vec4 sw=(sp.x>0.&&sp.x<1.&&sp.y>0.&&sp.y<1.)?texture2D(tSplat,vec2(sp.x,1.-sp.y)):vec4(0.,0.,vWP.z>1100.&&abs(vWP.x)<41.5?0.:1.,0.);
      float gn=gF(vWP.xz*.8), gf=gF(vWP.xz*5.3); float gG=smoothstep(.40,.56,sw.r+(gn-.5)*.30+(gf-.5)*.22), gS=smoothstep(.44,.56,sw.g), gD=smoothstep(.35,.65,sw.b+(gn-.5)*.3+(gf-.5)*.14); gLf=0.;
      { vec3 b=diffuseColor.rgb; float mac=gF(vWP.xz*.05), mid=gF(vWP.xz*.31); b*=gTint(gId(vMapUv,vec2(10.,20.),vec4(0.,.5,0.,.5)),.26,.12); b*=.86+mac*.30+(mid-.5)*.14; b=mix(b,b*vec3(.90,.98,.84),smoothstep(.6,.8,mid)*.35);
        ${ph ? `vec3 g=texture2D(tGrass,vWP.xz*.5).rgb*texture2D(tGrass,vWP.zx*.117+.3).rgb/.33; vec3 dy=texture2D(tDry,vWP.xz*.5).rgb; g=mix(g,dy*1.05,uDry); g*=uGrassC*(.72+gF(vWP.xz*.09)*.55); vec3 dt=dy*vec3(.92,.88,.80)*(.55+gn*.4);`
        : `vec3 g=texture2D(tGrass,vWP.xz*.16).rgb*uGrassC*(.7+gF(vWP.xz*.09)*.7); vec3 dt=vec3(.40,.385,.35)*(.7+gn*.5);`}
        vec3 st=texture2D(tSlab,vWP.xz*vec2(.25,-.25)).rgb*vec3(.95,.93,.88)*(.8+mid*.3)*gTint(gId(vWP.xz*vec2(.25,-.25),vec2(2.,4.),vec4(0.,.37,.74,.11)),.2,.1);
        b=mix(b,dt,gD); b=mix(b,st,gS); b=mix(b,g,gG);
        ${ph ? `if(uLit>0.){ float cl=gN(vWP.xz*2.3)*.6+gN(vWP.xz*9.1)*.4; gLf=uLit*smoothstep(.62,.80,sw.a*.72+cl*.42+gG*.10); vec4 lt=texture2D(tLit,vWP.xz*.62); gLf*=smoothstep(.28,.40,lt.a+dot(lt.rgb,vec3(.4))); b=mix(b,lt.rgb*vec3(1.25,1.10,.72),gLf); }` : ''} diffuseColor.rgb=b; }` });
  /* 城外民居：uv.x≥0 為瓦壟、−1 素面、−2 窗、−3 樹冠 */
  /* 白灰：不靠貼圖座標，雨痕與灰斑由世界座標生成，曲面不拉花 */
  M.lime = S({ roughness: .88 }, 'stone', { key: 'lime', n3: 1, color: `{ float n=gN3(vWP*.55)*.6+gN3(vWP*2.3)*.4, g=gN3(vWP*vec3(9.,9.,9.)), st=gN3(vec3(vWP.x*3.4,vWP.y*.32,vWP.z*3.4)), vt=1.-abs(normalize(vWN).y); diffuseColor.rgb*=.90+n*.14+(g-.5)*.05; diffuseColor.rgb*=mix(vec3(1.),vec3(.82,.79,.72),smoothstep(.56,.88,st)*.42*vt); diffuseColor.rgb*=mix(vec3(.80,.78,.73),vec3(1.),smoothstep(.0,.5,vWP.y+n*.3)); }` });
  /* 石片瓦：uv 單位＝片，片片灰白深淺不一，錯縫 */
  M.slate = S({ roughness: .84 }, 'roof', { key: 'slate', vpars: 'varying vec2 vTu;', vert: 'vTu=uv;', pars: 'varying vec2 vTu;', color: `{ float r=floor(vTu.y), x=vTu.x+mod(r,2.)*.5+gHash(vec2(r,3.))*.3; vec2 id=vec2(floor(x),r), f=vec2(fract(x),fract(vTu.y)); float fw=max(fwidth(vTu.x),fwidth(vTu.y)), k=1.-smoothstep(.30,1.1,fw), h=gHash(id), h2=gHash(id*1.7+3.1); vec3 c=mix(vec3(.150,.185,.165),vec3(.60,.62,.575),h*h*.85+.15*h2); c=mix(c,vec3(.20,.29,.235),step(.80,h2)*.55); float e=min(f.x,1.-f.x)*1.6; float sh=(1.-smoothstep(.0,.16,1.-f.y))*.45+(1.-smoothstep(.02,.09,e))*.38; c*=1.-min(sh,.7); diffuseColor.rgb*=mix(vec3(.262,.288,.262),c,k)*(.86+gF(vWP.xz*.5+vWP.yy*.4)*.30); }` });
  /* 灰面仿石塊：uv 單位＝公尺，塊 1.15×.52，錯縫劃線 */
  M.stucco = S({ roughness: .90 }, 'wall', { key: 'stucco', vpars: 'varying vec2 vTu;', vert: 'vTu=uv;', pars: 'varying vec2 vTu;', color: `{ const vec2 S=vec2(1.15,.52); vec2 u=vTu/S; float r=floor(u.y); u.x+=mod(r,2.)*.5; vec2 f=fract(u), e=min(f,1.-f)*S; float fw=max(fwidth(vTu.x),fwidth(vTu.y)), g=(1.-smoothstep(.007,.007+max(.010,fw*1.2),min(e.x,e.y)))*(1.-smoothstep(.03,.22,fw)); diffuseColor.rgb*=(.90+gHash(vec2(floor(u.x),r))*.13)*(.86+gF(vec2(vWP.x+vWP.z,vWP.y)*.45)*.28)*(1.-g*.42); diffuseColor.rgb*=1.-(1.-smoothstep(0.,.8,vWP.y))*.16; }` });
  M.city = S({ roughness: .86 }, 'roof', { key: 'city', vpars: 'varying vec2 vTu; uniform float uBare;', vert: 'vTu=uv; if(uv.x<-2.5&&uBare>.5) transformed=vec3(0.);', n3: 1, pars: 'varying vec2 vTu; uniform vec3 uCan,uCan2;',
    color: `float cW=0.; if(vTu.x>=0.){ float fw=fwidth(vTu.x), s=abs(fract(vTu.x)-.5)*2., k=1.-smoothstep(.25,.9,fw); float rw=smoothstep(.5,.9,fract(vTu.y*3.2)); diffuseColor.rgb*=mix(.86,mix(1.16,.52,smoothstep(.35,.8,s))*(1.-.16*rw),k)*(.80+gF(vWP.xz*.35)*.42); }
      else if(vTu.x<-2.5){ float dc=length(vViewPosition), nk=1.-smoothstep(160.,420.,dc), n=gN3(vWP*1.1)*.55+gN3(vWP*2.7)*.45, fr=abs(dot(normalize(vWN),normalize(cameraPosition-vWP))); if(nk>0.&&n<(.62-fr)*nk) discard; diffuseColor.rgb*=mix(uCan2,uCan,smoothstep(.25,.75,fract(vTu.y*7.31)))*(.50+1.05*n)*(.8+.4*fract(vTu.y*3.7)); }
      else if(vTu.x<-1.5){ /* 格窗：框、中梃、方格心，離地一公尺以下為裙板 */ float fx=(vTu.x+2.45)/.9, y=vTu.y, s=abs(vWN.x)>abs(vWN.z)?vWP.z:vWP.x, fw=max(fwidth(s),fwidth(y)), k=1.-smoothstep(.018,.075,fw); vec2 q=abs(fract(vec2(s,y)*6.2)-.5)*2.; float lt=mix(.36,max(smoothstep(.70,.84,q.x),smoothstep(.70,.84,q.y)),k), e=min(fx,1.-fx), pn=max(max(lt,1.-smoothstep(.030,.040,e)),max(1.-smoothstep(.014,.022,abs(fx-.5)),1.-smoothstep(.92,.95,y))); cW=1.-pn;
        diffuseColor.rgb=mix(vec3(.40,.36,.275)*(.82+gF(vec2(s,y)*.9)*.36),diffuseColor.rgb*(.82+.26*gN(vec2(s*24.,y*1.2))),pn); }
      else if(vTu.x<-.6){ /* 清水磚牆 */ float s=abs(vWN.x)>abs(vWN.z)?vWP.z:vWP.x, y=vWP.y, fw=max(fwidth(s),fwidth(y)), k=1.-smoothstep(.010,.055,fw); diffuseColor.rgb*=(.80+gF(vec2(s,y)*.55)*.40)*(.80+.20*smoothstep(0.,.9,y+gF(vWP.xz*.6)*.5-.1)); if(k>0.&&abs(vWN.y)<.6){ float r=floor(y/.085); vec2 u=vec2(s/.32+mod(r,2.)*.5,y/.085), f=abs(fract(u)-.5)*2.; diffuseColor.rgb*=1.+k*((gHash(vec2(floor(u.x),r))-.5)*.22-.22*max(smoothstep(.93,.985,f.x),smoothstep(.76,.92,f.y))+.05); } }
      else diffuseColor.rgb*=.84+gF(vWP.xz*.8+vWP.yy*1.1)*.32;`,
    emissive: '{ if(vTu.x<-1.5&&vTu.x>-2.5&&uNight>.01){ float h=gHash(floor(vWP.xz/3.1)); totalEmissiveRadiance+=vec3(1.,.52,.18)*uNight*step(.52,h)*(.35+h*.5)*cW*1.7; } }' });
  /* 城外大地：近看為乾土與車轍，遠看為底色；御苑（pk）長草，隨四季變色 */
  M.cityG = S({ roughness: .97 }, 'ground', { key: 'cityG', uniforms: Object.assign({ tGrass: v(T.grass), uGrassC: G2, tPark: v(GG.parkMask()) }, ph ? { tDry: v(T.dry), tLit: v(T.litter) } : {}), color: `{ vec3 vc=diffuseColor.rgb/vec3(.351,.305,.212); float n=gF(vWP.xz*.021), f=gF(vWP.xz*.37), rd=max(abs(vWP.x)/2560.,abs(vWP.z+200.)/2960.), fl=smoothstep(.985,1.03,rd+(n-.5)*.05); diffuseColor.rgb*=.70+.34*n+.26*f; ${ph ? `{ float dc=length(vViewPosition), gn=gF(vWP.xz*.8), rut=smoothstep(.52,.70,gF(vWP.xz*vec2(.45,.06)+9.))*.5+smoothstep(.55,.72,gF(vWP.xz*vec2(.06,.45)))*.5; vec3 dy=mix(texture2D(tDry,vWP.xz*.5).rgb,texture2D(tDry,vWP.zx*.173+.4).rgb,.35)*vec3(.92,.88,.80)*(.55+gn*.4)*(1.-rut*.16); diffuseColor.rgb=mix(dy*clamp(vc,.35,1.3)*(.86+.30*n),diffuseColor.rgb,smoothstep(40.,520.,dc)); }` : ''}
      vec2 pu=(vWP.xz+vec2(1340.,1830.))/vec2(1100.,2910.); float pk=pu.x>0.&&pu.x<1.&&pu.y>0.&&pu.y<1.?textureLod(tPark,vec2(pu.x,1.-pu.y),0.).r:0.; if(pk>.01){ float pn=gF(vWP.xz*.045+3.), pd=gF(vWP.xz*.62), pg=smoothstep(.34,.60,pn+(pd-.5)*.55); ${ph ? 'vec3 g=texture2D(tGrass,vWP.xz*.5).rgb*texture2D(tGrass,vWP.zx*.117+.3).rgb/.33; g=mix(g,texture2D(tDry,vWP.xz*.5).rgb,uDry); g*=uGrassC*(.62+gF(vWP.xz*.09)*.5); { float cl=gN(vWP.xz*2.3)*.6+gN(vWP.xz*9.1)*.4, lf=uLit*smoothstep(.40,.62,cl)*.75; vec4 lt=texture2D(tLit,vWP.xz*.62); g=mix(g,lt.rgb*vec3(1.05,.92,.60),lf*smoothstep(.28,.40,lt.a+dot(lt.rgb,vec3(.4)))); }' : 'vec3 g=texture2D(tGrass,vWP.xz*.16).rgb*uGrassC*(.6+gF(vWP.xz*.09)*.6);'} diffuseColor.rgb=mix(diffuseColor.rgb,g,pk*(.30+.66*pg)); }
      vec2 c=floor(vWP.xz/vec2(170.,96.)); float h=gHash(c+3.); vec3 fd=mix(vec3(.115,.150,.050),vec3(.27,.235,.125),h)*(.8+.4*f); fd=mix(fd,uCan*1.2,step(.80,gHash(c+9.))*.7); diffuseColor.rgb=mix(diffuseColor.rgb,fd,fl); }`, pars: 'uniform vec3 uCan,uGrassC; uniform sampler2D tGrass,tPark;' + (ph ? ' uniform sampler2D tDry,tLit; uniform float uDry,uLit;' : '') });
  M.lantern = M.atlas;
  M.cloth = S({ roughness: .85, side: THREE.DoubleSide }, 'nosnow', { key: 'cloth' });
  M.fur = S({ roughness: .95 }, 'nosnow', { key: 'fur' });
  Object.assign(GG.SHADOW, { pebble: { cast: false }, ground: { cast: false }, cityG: { cast: false }, flag: { cast: false }, slab: { castDetail: true }, floor: { cast: false }, rafter: { cast: false }, coffer: { cast: false }, relief: { cast: false }, glow: { cast: false, receive: false }, marble: {}, metal: { castDetail: true }, bronze: { castDetail: true } });
  GG.M = M; return M;
};
GG.splat = v(null);
/* 半透明粒子的混色：alpha 累加到 1 以上，供時間抗鋸齒辨識快速變動的像素 */
GG.REACT = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };

/* ---------- 反射探針 ---------- */
GG.Probe = class {
  constructor(r, scene, q, pm) {
    this.r = r; this.scene = scene; this.q = q; this.pm = pm; this.rt = new THREE.WebGLCubeRenderTarget(q.probe, { type: THREE.HalfFloatType, generateMipmaps: false }); const c = this.cc = new THREE.CubeCamera(.25, 420, this.rt); c.coordinateSystem = r.coordinateSystem; c.updateCoordinateSystem(); this.f = 0; this.P = new THREE.Vector3(0, -1e4, 0); this.want = new THREE.Vector3(); this.out = null; this.all = true;
  }
  /* 換景或天色改變時整組重拍；行走時一幀拍一面 */
  update(cam, hide, room, gy, high) {
    if (high) { U.uPrbK.value = 0; this.all = true; this.f = 0; return; }
    const p = cam.position, r = this.r; if (this.room !== room || this.P.distanceTo(p) > 14) { this.all = true; this.f = 0; } if (!this.all && this.f === 0 && this.P.distanceTo(p) < .7) return;
    if (this.f === 0) { this.want.copy(p); this.room = room; }
    const vv = hide.map(o => o.visible), rt = r.getRenderTarget(); for (const o of hide) o.visible = false; this.cc.position.copy(this.want); this.cc.updateMatrixWorld(true); GG.view.all = true;
    for (let i = this.all ? 6 : 1; i > 0 && this.f < 6; i--) { r.setRenderTarget(this.rt, this.f); r.clear(); r.render(this.scene, this.cc.children[this.f]); this.f++; } GG.view.all = false; hide.forEach((o, i) => { o.visible = vv[i]; });
    if (this.f === 6) { this.f = 0; this.all = false; this.out = this.pm.fromCubemap(this.rt.texture, this.out); U.tPrb.value = this.out.texture; this.P.copy(this.want); U.uPrbP.value.copy(this.want); U.uPrbK.value = 1; U.uPrbG.value = gy; U.uPrbI.value = room ? 1 : 0; if (room) { U.uPrbA.value.set(room[0], room[4], room[1]); U.uPrbB.value.set(room[2], room[5], room[3]); } } r.setRenderTarget(rt);
  }
};
})();
