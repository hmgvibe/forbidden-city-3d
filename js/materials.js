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
  uBounce: v(new THREE.Color(.3, .25, .2)), uClipY: v(-1e5),
  /* 反射探針：在視點處拍下四周，供銅器、金磚、琉璃反射真實景物 */
  tPrb: v(null), uPrbP: v(new THREE.Vector3(0, -1e4, 0)), uPrbK: v(0), uPrbG: v(0), uPrbA: v(new THREE.Vector3()), uPrbB: v(new THREE.Vector3()), uPrbI: v(0)
};

/* ---- 全域：只有一盞主光（日或月），日影由 shadow.js 的 gShadow 計算 ---- */
(function () {
  const S = THREE.ShaderChunk, k = 'lights_fragment_begin', a = S[k].indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = S[k].indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  S[k] = S[k].slice(0, a) + `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[ 0 ], directLight );
  #ifdef GG_LIT
  float gSh = receiveShadow ? gShadow( vWP, GG_SN ) : 1.;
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
  float f=1.-exp(-d*uFogD*hk); float s=pow(max(dot(r,uSunDir),0.),6.); return mix(c, mix(uFogC,uFogS,s*.85), clamp(f,0.,1.)); }`;
GG.GLSL = { NOISE, NOISE3, FOGP };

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
      if(abs(e.w-z)<.12+.02*e.w+(t-pt)*.12){ vec2 g=smoothstep(vec2(0.),vec2(.07),h)*(1.-smoothstep(vec2(.93),vec2(1.),h)); return vec4(min(textureLod(tHist,h,clamp(log2(1.+ro*hi*uSSR.y/max(e.w,1.)*.55),0.,6.)).rgb,vec3(12.)),g.x*g.y); } }
    pt=t; }
  return vec4(0.); }`;
const PRB = `
uniform samplerCube tPrb; uniform vec3 uPrbP,uPrbA,uPrbB; uniform float uPrbK,uPrbG,uPrbI;
/* 視差修正：室內以房間方盒、戶外以地面求交，使倒影落在正確位置 */
vec3 gPar(vec3 wp, vec3 r){ if(uPrbI>.5){ vec3 k=1./(r+vec3(equal(r,vec3(0.)))*1e-5), t=max((uPrbA-wp)*k,(uPrbB-wp)*k); return wp+r*max(min(min(t.x,t.y),t.z),.1)-uPrbP; } float t=r.y<-.015?min((uPrbG-wp.y)/r.y,48.):48.; return wp+r*max(t,.2)-uPrbP; }`;
const PK = '{ vec4 nt=texture2D(normalMap,vNormalMapUv); vec3 mn=vec3(nt.xy*2.-1.,0.); mn.z=sqrt(max(.02,1.-dot(mn.xy,mn.xy))); mn.xy*=normalScale; normal=normalize(tbn*mn); gRg=nt.z; gCv=nt.a; }';

/* kind：plaster roof stone ground paint leaf metal …
   o.color 改底色、o.normal 改法線、o.surf 改粗糙與金屬度；o.ssr 反射螢幕景物、o.n3 立體噪聲、o.cav 頂點附凸凹值 */
function patch(mat, kind, o) {
  o = o || {}; const leaf = kind === 'leaf', gr = kind === 'ground';
  mat.onBeforeCompile = function (s) {
    const q = GG.Q, hd = !!q.taa, prb = !!q.probe; Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; varying vec3 vWN; uniform float uTime,uWind; ${leaf ? 'attribute float aSway; varying float vLeafV;' : ''} ${o.cav ? 'varying vec2 vCav;' : ''} ${o.vpars || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${o.cav ? 'vCav=uv;' : ''} ${o.vert || ''}
      ${leaf ? `{ vec3 ip=vec3(0.);
        #ifdef USE_INSTANCING
        ip=instanceMatrix[3].xyz;
        #endif
        float ph=ip.x*.13+ip.z*.17; float w=(sin(uTime*1.1+ph+position.y*.35)+.5*sin(uTime*2.7+ph*2.+position.x))*aSway*uWind; transformed.x+=w*.12; transformed.z+=w*.08*cos(uTime*.8+ph); transformed.y-=abs(w)*.02; vLeafV=ph; }` : ''}`)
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
      varying vec3 vWP; varying vec3 vWN; uniform float uSnow,uWet,uNight,uLampOn,uTime,uClipY; uniform vec4 uLamp[${NL}]; uniform vec3 uLampC,uBounce; ${leaf ? 'varying float vLeafV;' : ''} ${o.cav ? 'varying vec2 vCav;' : ''}
      ${NOISE} ${o.n3 ? NOISE3 : ''} ${FOGP} ${GG.shadowGLSL(q)} ${hd ? HDP(q) : ''} ${prb ? PRB : ''} ${o.pars || ''}`);
    f = f.replace('#include <clipping_planes_fragment>', 'if(vWP.y<uClipY) discard;');
    f = f.replace('#include <color_fragment>', `float gSky=1., gCv=1., gRg=-1.;
      #ifdef USE_COLOR_ALPHA
      gSky=vColor.a;
      #endif
      #if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)
      diffuseColor.rgb*=vColor.rgb;
      #endif
      ${o.color || ''}`);
    if (leaf) f = f.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
    f = f.replace('#include <normal_fragment_maps>', o.normal || (mat.normalMap ? PK : ''));
    if (o.emissive) f = f.replace('#include <emissivemap_fragment>', o.emissive);
    // 濕潤與積雪
    f = f.replace('#include <lights_physical_fragment>', `
      if(gRg>=0.) roughnessFactor=clamp(roughnessFactor*(.62+gRg*.76),.04,1.);
      ${o.surf || ''}
      vec3 gWN=normalize((vec4(normal,0.)*viewMatrix).xyz); vec3 gN0=normalize(vWN); ${leaf ? '' : 'if(!gl_FrontFacing) gN0=-gN0;'}
      ${kind === 'nosnow' ? '' : `
      if(uWet>0.){ float ex=smoothstep(.55,.95,gSky); float pd=${gr ? 'smoothstep(.52,.66,gF(vWP.xz*.16)+(1.-gCv)*.25)*ex*smoothstep(.9,.99,gN0.y)' : '0.'}; float k=uWet*mix(.35,1.,ex*step(.3,gN0.y)); diffuseColor.rgb*=1.-.42*k; roughnessFactor=mix(roughnessFactor,mix(.32,.05,pd),k*.85); normal=normalize(mix(normal,nonPerturbedNormal,pd*.94*uWet)); gCv=mix(gCv,1.,pd);
        ${gr ? `if(pd>.01){ vec2 q=vWP.xz*3.1, ci=floor(q), rn=vec2(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ vec2 c=ci+vec2(i,j); float h=gHash(c), t=fract(uTime*1.3+h*7.); vec2 d=q-c-vec2(gHash(c+7.3),gHash(c+3.1)); float l=length(d); rn+=d/max(l,.01)*sin((l-t*1.1)*26.)*(1.-smoothstep(0.,.22,abs(l-t*1.1)))*(1.-t); } normal=normalize(normal+(viewMatrix*vec4(rn.x,0.,rn.y,0.)).xyz*.10*pd*uWet); }` : ''} }
      if(uSnow>0.){ float up=${leaf ? 'gN0.y*.55+.42' : 'gWN.y*.6+gN0.y*.4'}; float n=gF(vWP.xz*${gr ? '.35' : '1.1'}+vWP.y*.7);
        float ex=smoothstep(.62,.93,gSky); float lim=mix(1.25,${kind === 'roof' ? '.44' : gr ? '.52' : '.5'},uSnow); float c=smoothstep(lim,lim+.2,up+(n-.5)*${kind === 'roof' ? '.34' : '.22'})*ex;
        ${gr ? 'c*=mix(1.,smoothstep(.30,.62,n+uSnow*.3),.75);' : ''}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.94),c*.96); roughnessFactor=mix(roughnessFactor,.88,c); metalnessFactor*=1.-c; gCv=mix(gCv,1.,c); normal=normalize(mix(normal,nonPerturbedNormal,c*.6)); }`}
      #include <lights_physical_fragment>`);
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
      ${leaf ? '' : `if(uNight>.01&&abs(vWP.x)<396.&&vWP.z>-600.&&vWP.z<412.){ float pool=smoothstep(.34,.72,gN(vWP.xz*.055)); float vert=1.-abs(gWN.y); reflectedLight.indirectDiffuse+=material.diffuseContribution*vec3(1.,.50,.20)*uNight*(.035+.34*vert*(.35+.65*pool)*exp(-max(vWP.y-8.,0.)*.045)); }`}
      ${leaf ? `{ vec3 vd=normalize(vWP-cameraPosition); float bk=pow(max(dot(vd,uSunDir),0.),3.); reflectedLight.directDiffuse+=directionalLights[0].color*gSh*diffuseColor.rgb*vec3(1.08,1.12,.58)*(.07+.30*bk); }` : ''}
      if(uLampOn>0.){ vec3 L=vec3(0.); float Ls=0.; for(int i=0;i<${NL};i++){ vec3 d=uLamp[i].xyz-vWP; float r2=dot(d,d); if(r2>900.) continue; d=normalize(d); float a=uLamp[i].w/(1.+r2*.22)*(1.-r2/900.); L+=a*(max(dot(gWN,d),0.)*.85+.15); vec3 h=normalize(d+normalize(cameraPosition-vWP)); Ls+=a*D_GGX(max(pow2(material.roughness),.02),max(dot(gWN,h),0.))*max(dot(gWN,d),0.); } reflectedLight.directDiffuse+=L*uLampC*uLampOn*material.diffuseContribution; reflectedLight.directSpecular+=min(Ls,8.)*uLampC*uLampOn*material.specularColorBlended*.6; }`);
    f = f.replace('#include <aomap_fragment>', hd ? `{ vec4 gL=gSSL(vWP); float gV=gL.a<0.?1.:gL.a; reflectedLight.indirectDiffuse*=gOcc*mix(1.,gV,.92); if(gL.a>=0.) reflectedLight.indirectDiffuse+=gL.rgb*material.diffuseContribution*${leaf ? '.8' : 'mix(1.,gCv,.5)'}; reflectedLight.indirectSpecular*=mix(1.,gV,min(material.roughness*1.4,1.))*mix(1.,gCv,.7); }`
      : 'reflectedLight.indirectDiffuse*=gOcc; reflectedLight.indirectSpecular*=mix(1.,gCv,.7);');
    if (o.post) f = f.replace('#include <opaque_fragment>', o.post + '\n#include <opaque_fragment>');
    f = f.replace('#include <fog_fragment>', 'gl_FragColor.rgb=min(gFog(gl_FragColor.rgb,vWP,cameraPosition),vec3(200.));');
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
  M.tile = S({ map: rep(T.tile, .25), normalMap: rep(T.tileN, .25), normalScale: nm(1.15), roughness: .36 }, 'roof', { key: 'tile',
    color: `{ float n=gF(vWP.xz*.23+vWP.y*.31), m=gF(vWP.xz*1.7+vWP.y); diffuseColor.rgb*=.98+n*.5; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.92,.76,.6),smoothstep(.52,.8,n)*.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4)))*vec3(1.05,1.,.92),smoothstep(.62,.86,m)*.28); }` });
  M.glaze = S({ roughness: .34 }, 'roof', { key: 'glaze', color: `diffuseColor.rgb*=.78+gF(vWP.xz*2.1+vWP.yy*1.7)*.42;` });
  M.plaster = S({ map: rep(T.plaster, 1 / 6), roughness: .93 }, 'wall', { key: 'plaster',
    color: `{ vec2 p=vec2(vWP.x+vWP.z,vWP.y); float n=gF(p*vec2(.35,.5)), st=gN(vec2(p.x*2.3,p.y*.16)), big=gF(p*.07+4.); diffuseColor.rgb*=.82+n*.36; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.58,.60),smoothstep(.5,.9,st)*.32); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,1.16,1.10)+.015,smoothstep(.55,.8,big)*.38); }` });
  M.paint = S({ roughness: .46 }, 'wall', { key: 'paint', color: `diffuseColor.rgb*=.88+gF(vWP.xz*1.3+vWP.y*.9)*.24;` });
  const marb = `{ float n=gF(vWP.xz*.4+vWP.yy*.6), st=gN(vec2((vWP.x+vWP.z)*3.1,vWP.y*.5)); diffuseColor.rgb*=.94+n*.2; diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.82,.75),smoothstep(.5,.95,st)*.5*(1.-abs(normalize(vWN).y))); diffuseColor.rgb*=mix(.74,1.,smoothstep(0.,.55,vWP.y+gN(vWP.xz*2.)*.2)); }`;
  M.marble = S({ map: rep(T.marble, 1 / 5), roughness: .74 }, 'stone', { key: 'marble', color: marb });
  M.slab = S({ map: rep(T.slab, 1 / 4), normalMap: rep(T.slabN, 1 / 4), normalScale: nm(.7), roughness: .78 }, 'ground', { key: 'slab', ssr: 1, color: `diffuseColor.rgb*=.84+gF(vWP.xz*.12)*.32;` });
  /* 御道石：每塊自成幾何，貼圖座標各自錯開，石縫由倒角形成 */
  M.flag = S({ map: rep(T.flag, 1 / 3), normalMap: rep(T.flagN, 1 / 3), normalScale: nm(.8), roughness: .74 }, 'ground', { key: 'flag', ssr: 1, color: `diffuseColor.rgb*=.86+gF(vWP.xz*.21)*.28;` });
  M.brick = S({ map: rep(T.cityBrick, 1 / 3.84), normalMap: rep(T.cityBrickN, 1 / 3.84), normalScale: nm(.9), roughness: .92 }, 'wall', { key: 'brick', color: `{ vec2 p=vec2(vWP.x+vWP.z,vWP.y); float n=gF(p*.13), st=gN(vec2(p.x*.9,p.y*.09)); diffuseColor.rgb*=.74+n*.5; diffuseColor.rgb*=mix(1.,.7,smoothstep(.55,.95,st)*.6); }` });
  M.atlas = S({ map: T.atlas, roughness: .6, alphaTest: .5, emissive: 0xffffff, emissiveMap: T.atlasE, emissiveIntensity: 1 }, 'wall', { key: 'atlas',
    emissive: `{ vec4 e=texture2D(emissiveMap,vEmissiveMapUv); float rnd=gHash(floor(vWP.xz*.09)+3.); totalEmissiveRadiance=e.rgb*e.rgb*uNight*(rnd>.36?1.15:.1); }` });
  /* 鎏金：高處磨亮、凹處積垢，局部露出銅胎 */
  M.metal = S({ roughness: .36, metalness: 1 }, 'stone', { key: 'metal', ssr: 1, n3: 1, cav: 1,
    surf: `{ float far=1.-smoothstep(6.,26.,length(vWP-cameraPosition)), cx=clamp(vCav.x,0.,1.), ca=clamp(vCav.y,0.,1.), n=gF3(vWP*2.3), m=gF3(vWP*11.), g=gN3(vWP*43.); float w=smoothstep(.52,.84,n*.45+m*.45+ca*.55-cx*.35); diffuseColor.rgb*=.84+m*.30+cx*.10; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.40,.29,.20),w*.70); roughnessFactor=clamp(.26-cx*.08+m*.16+w*.34,.12,.9); metalnessFactor=mix(1.,.45,w); gCv*=mix(1.,.5,ca); if(far>0.) normal=gBmp(normal,(m*.0022+g*.0005)*far); }` });
  /* 古銅：褐色銅骨、凹處結灰綠鏽、迎手處磨出金褐光澤。uv.x＝凸度、uv.y＝凹度 */
  M.bronze = S({ roughness: .5, metalness: .8 }, 'stone', { key: 'bronze', ssr: 1, n3: 1, cav: 1,
    surf: `{ vec3 P=vWP; float ds=length(P-cameraPosition), far=1.-smoothstep(7.,34.,ds), cx=clamp(vCav.x,0.,1.), ca=clamp(vCav.y,0.,1.); float n=gF3(P*1.5), m=gF3(P*7.5+4.), g=gF3(P*29.), run=gN3(vec3(P.x*7.,P.y*.55,P.z*7.));
        float up=clamp((vec4(normal,0.)*viewMatrix).y,0.,1.); float pat=smoothstep(.40,.92,n*.40+m*.40+ca*.60-cx*.60+up*.16+run*.16);
        vec3 bz=mix(vec3(.060,.043,.029),vec3(.150,.108,.064),m*.55+n*.45); bz=mix(bz,vec3(.34,.245,.135),smoothstep(.35,.95,cx)*(.35+.65*g)); vec3 rust=mix(vec3(.060,.076,.062),vec3(.150,.196,.158),smoothstep(.35,.75,m)); rust=mix(rust,vec3(.040,.037,.031),smoothstep(.40,1.,ca)*.75);
        vec3 tint=diffuseColor.rgb/max(1e-3,dot(diffuseColor.rgb,vec3(.3333))); diffuseColor.rgb=mix(bz,rust,pat)*mix(vec3(1.),tint,.25)*(.80+g*.40);
        roughnessFactor=clamp(mix(.50-.20*smoothstep(.3,.9,cx)+(m-.5)*.22+(g-.5)*.14,.88,pat),.22,1.); metalnessFactor=mix(.92,.12,pat); if(far>0.) normal=gBmp(normal,(m*.0034+g*.0013+pat*.0010)*far); gCv*=mix(1.,.42,ca); }` });
  M.rafter = S({ map: rep(T.rafter, .25, 1), roughness: .7 }, 'nosnow', { key: 'rafter' });
  M.coffer = S({ map: T.coffer, roughness: .62 }, 'nosnow', { key: 'coffer' });
  M.floor = S({ map: rep(T.goldBrick, 1 / 2.56), roughness: .16, color: new THREE.Color(1.7, 1.66, 1.6) }, 'nosnow', { key: 'floor', ssr: 1 });
  M.relief = S({ map: T.relief, normalMap: T.reliefN, normalScale: nm(1.2), roughness: .72 }, 'stone', { key: 'relief' });
  M.carve = S({ map: T.carve, normalMap: T.carveN, normalScale: nm(1.25), roughness: .74 }, 'stone', { key: 'carve', color: marb });
  M.pebble = S({ map: T.pebble, normalMap: T.pebbleN, normalScale: nm(.9), roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 'ground', { key: 'pebble', color: `diffuseColor.rgb*=.8+gF(vWP.xz*.4)*.4;` });
  M.nine = S({ map: T.nine, normalMap: T.nineN, normalScale: nm(1), roughness: .3 }, 'wall', { key: 'nine' });
  M.gray = S({ map: rep(T.tile, .25), normalMap: rep(T.tileN, .25), normalScale: nm(.9), roughness: .85 }, 'roof', { key: 'gray', color: `diffuseColor.rgb*=.8+gF(vWP.xz*.6)*.4;` });
  M.rock = S({ map: rep(T.rock, 1 / 2.2), normalMap: rep(T.rockN, 1 / 2.2), normalScale: nm(1.1), roughness: .93 }, 'stone', { key: 'rock', color: `{ float n=gF(vWP.xz*1.6+vWP.yy*1.3); diffuseColor.rgb*=.86+n*.75; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.86,.74),smoothstep(.55,.8,gF(vWP.xz*.7+4.))*.5*(1.-smoothstep(.2,1.6,vWP.y))); }` });
  M.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  // 地面：以全區 splat 圖混合 磚/草/石/土；顏色與法線同步混合，磚縫不會錯位
  M.ground = S({ map: rep(T.pave, 1 / 4.8), normalMap: rep(T.paveN, 1 / 4.8), normalScale: nm(.85), roughness: .9 }, 'ground', { key: 'ground', ssr: 1, uniforms: { tSplat: GG.splat, tGrass: v(T.grass), tSlab: v(T.slab), tSlabN: v(T.slabN), uGrassC: GG.U.uGrassC = v(new THREE.Color(.8, 1, .7)) },
    pars: 'uniform sampler2D tSplat,tGrass,tSlab,tSlabN; uniform vec3 uGrassC;',
    normal: `{ vec4 nt=texture2D(normalMap,vNormalMapUv), ns=texture2D(tSlabN,vWP.xz*vec2(.25,-.25)); nt=mix(nt,ns,gS); vec3 mn=vec3(nt.xy*2.-1.,0.); mn.xy*=normalScale*(1.-max(gG,gD)*.85); mn.z=sqrt(max(.02,1.-dot(mn.xy,mn.xy))); normal=normalize(tbn*mn); gRg=mix(nt.z,.9,max(gG,gD)); gCv=mix(nt.a,1.,max(gG,gD)*.8); }`,
    color: `vec2 sp=(vWP.xz-vec2(-460.,-1240.))/vec2(920.,2040.); vec4 sw=(sp.x>0.&&sp.x<1.&&sp.y>0.&&sp.y<1.)?texture2D(tSplat,vec2(sp.x,1.-sp.y)):vec4(0.,0.,1.,1.);
      float gn=gF(vWP.xz*.8); float gG=smoothstep(.35,.6,sw.r+(gn-.5)*.35), gS=smoothstep(.4,.6,sw.g), gD=smoothstep(.35,.65,sw.b+(gn-.5)*.3);
      { vec3 b=diffuseColor.rgb; float mac=gF(vWP.xz*.05), mid=gF(vWP.xz*.31); b*=.86+mac*.34+(mid-.5)*.16; b=mix(b,b*vec3(.95,1.,.90),smoothstep(.6,.8,mid)*.35);
        vec3 g=texture2D(tGrass,vWP.xz*.16).rgb*uGrassC*(.7+gF(vWP.xz*.09)*.7); vec3 st=texture2D(tSlab,vWP.xz*vec2(.25,-.25)).rgb*vec3(.95,.93,.88)*(.8+mid*.3); vec3 dt=vec3(.40,.385,.35)*(.7+gn*.5);
        b=mix(b,dt,gD); b=mix(b,st,gS); b=mix(b,g,gG); diffuseColor.rgb=b; }` });
  M.lantern = M.atlas;
  // 樹葉
  const L = (t, k) => S({ map: t, alphaTest: .42, side: THREE.DoubleSide, roughness: .78, alphaToCoverage: q.msaa > 0 }, 'leaf', { key: 'leaf' + k });
  M.leaf = L(T.leaf, 1); M.needle = L(T.needle, 1); M.willow = L(T.willow, 1);
  M.bark = S({ roughness: .95 }, 'wall', { key: 'bark', color: `diffuseColor.rgb*=.6+gN(vec2((vWP.x+vWP.z)*9.,vWP.y*1.4))*.7;` });
  M.cloth = S({ roughness: .85, side: THREE.DoubleSide }, 'nosnow', { key: 'cloth' });
  M.fur = S({ roughness: .95 }, 'nosnow', { key: 'fur' });
  Object.assign(GG.SHADOW, { pebble: { cast: false }, ground: { cast: false }, flag: { cast: false }, slab: { castDetail: true }, floor: { cast: false }, rafter: { cast: false }, coffer: { cast: false }, relief: { cast: false }, glow: { cast: false, receive: false }, marble: {}, metal: { castDetail: true }, bronze: { castDetail: true } });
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
    const vv = hide.map(o => o.visible), rt = r.getRenderTarget(); for (const o of hide) o.visible = false; this.cc.position.copy(this.want); this.cc.updateMatrixWorld(true);
    for (let i = this.all ? 6 : 1; i > 0 && this.f < 6; i--) { r.setRenderTarget(this.rt, this.f); r.clear(); r.render(this.scene, this.cc.children[this.f]); this.f++; } hide.forEach((o, i) => { o.visible = vv[i]; });
    if (this.f === 6) { this.f = 0; this.all = false; this.out = this.pm.fromCubemap(this.rt.texture, this.out); U.tPrb.value = this.out.texture; this.P.copy(this.want); U.uPrbP.value.copy(this.want); U.uPrbK.value = 1; U.uPrbG.value = gy; U.uPrbI.value = room ? 1 : 0; if (room) { U.uPrbA.value.set(room[0], room[4], room[1]); U.uPrbB.value.set(room[2], room[5], room[3]); } } r.setRenderTarget(rt);
  }
};
})();
