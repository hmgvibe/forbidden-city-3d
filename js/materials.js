/* 紫禁城 · materials：共用材質與著色器補丁
   頂點色 rgb＝染色、a＝天空可見度（同時控制環境光遮蔽與積雪）。 */
(function () {
'use strict';
const GG = window.GG;
const NL = GG.NLAMP = 10;
const U = GG.U = {
  uSnow: { value: 0 }, uWet: { value: 0 }, uTime: { value: 0 }, uNight: { value: 0 }, uWind: { value: 1 },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uFogD: { value: .00045 }, uFogC: { value: new THREE.Color(.6, .7, .8) }, uFogS: { value: new THREE.Color(1, .9, .7) }, uFogH: { value: .012 },
  uLamp: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -999, 0, 0)) }, uLampC: { value: new THREE.Color(1, .55, .22) }, uLampOn: { value: 0 },
  uBounce: { value: new THREE.Color(.3, .25, .2) }, uAuto: { value: 0 }, uBare: { value: 0 }, uBloomT: { value: 0 }, uClipY: { value: -1e5 }
};

/* ---- 全域：兩級靜態陰影（燈 0＝近、燈 1＝全城；只有燈 0 真正發光） ---- */
(function () {
  const S = THREE.ShaderChunk, k = 'lights_fragment_begin', a = S[k].indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = S[k].indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  S[k] = S[k].slice(0, a) + `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  DirectionalLight directionalLight = directionalLights[ 0 ];
  getDirectionalLightInfo( directionalLight, directLight );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
  if ( receiveShadow ) {
    vec3 sc0 = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w;
    float sEdge = max( abs( sc0.x - .5 ), abs( sc0.y - .5 ) ) * 2.;
    float sK = smoothstep( .78, .96, sEdge ), sN = 1., sF = 1.;
    if ( sK < 1. ) sN = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, 1., directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
    if ( sK > 0. ) sF = getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, 1., directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] );
    directLight.color *= mix( sN, sF, sK );
  }
  #endif
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
` + S[k].slice(b);
})();

const NOISE = `
float gHash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float gN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gHash(i),gHash(i+vec2(1,0)),f.x),mix(gHash(i+vec2(0,1)),gHash(i+vec2(1,1)),f.x),f.y); }
float gF(vec2 p){ return gN(p)*.55+gN(p*2.13+7.1)*.3+gN(p*4.31+3.7)*.15; }`;
const FOGP = `
uniform vec3 uFogC,uFogS,uSunDir; uniform float uFogD,uFogH;
vec3 gFog(vec3 c, vec3 wp, vec3 cam){ vec3 v=wp-cam; float d=length(v); vec3 r=v/max(d,.001);
  float ya=max(cam.y,0.), yb=max(wp.y,0.), dy=yb-ya, hk=abs(dy)>.5? (exp(-uFogH*ya)-exp(-uFogH*yb))/(uFogH*dy) : exp(-uFogH*ya);
  float f=1.-exp(-d*uFogD*hk); float s=pow(max(dot(r,uSunDir),0.),6.); return mix(c, mix(uFogC,uFogS,s*.85), clamp(f,0.,1.)); }`;
GG.GLSL = { NOISE, FOGP };

/* kind：plaster roof stone ground paint leaf metal … */
function patch(mat, kind, o) {
  o = o || {}; const leaf = kind === 'leaf';
  mat.onBeforeCompile = function (s) {
    for (const k of ['uSnow', 'uWet', 'uTime', 'uNight', 'uWind', 'uSunDir', 'uFogD', 'uFogC', 'uFogS', 'uFogH', 'uLamp', 'uLampC', 'uLampOn', 'uBounce', 'uClipY']) s.uniforms[k] = U[k];
    if (o.uniforms) for (const k in o.uniforms) s.uniforms[k] = o.uniforms[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; varying vec3 vWN; uniform float uTime,uWind; ${leaf ? 'attribute float aSway; varying float vLeafV;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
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
      varying vec3 vWP; varying vec3 vWN; uniform float uSnow,uWet,uNight,uLampOn,uTime,uClipY; uniform vec4 uLamp[${NL}]; uniform vec3 uLampC,uBounce; ${leaf ? 'varying float vLeafV;' : ''}
      ${NOISE} ${FOGP} ${o.pars || ''}`);
    f = f.replace('#include <clipping_planes_fragment>', 'if(vWP.y<uClipY) discard;');
    f = f.replace('#include <color_fragment>', `float gSky=1.;
      #ifdef USE_COLOR_ALPHA
      gSky=vColor.a;
      #endif
      #if defined(USE_COLOR)||defined(USE_COLOR_ALPHA)
      diffuseColor.rgb*=vColor.rgb;
      #endif
      ${o.color || ''}`);
    if (leaf) f = f.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
    if (o.triplanarN) f = f.replace('#include <normal_fragment_maps>', o.triplanarN);
    if (o.emissive) f = f.replace('#include <emissivemap_fragment>', o.emissive);
    // 濕潤與積雪
    f = f.replace('#include <lights_physical_fragment>', `
      vec3 gWN=normalize((vec4(normal,0.)*viewMatrix).xyz); vec3 gN0=normalize(vWN);
      ${kind === 'nosnow' ? '' : `
      if(uWet>0.){ float ex=smoothstep(.55,.95,gSky); float pd=${kind === 'ground' ? 'smoothstep(.52,.66,gF(vWP.xz*.16))*ex' : '0.'}; float k=uWet*mix(.35,1.,ex*step(.3,gN0.y)); diffuseColor.rgb*=1.-.42*k; roughnessFactor=mix(roughnessFactor,mix(.32,.05,pd),k*.85); normal=normalize(mix(normal,nonPerturbedNormal,pd*.92*uWet)); }
      if(uSnow>0.){ float up=${leaf ? 'gN0.y*.55+.42' : 'gWN.y*.6+gN0.y*.4'}; float n=gF(vWP.xz*${kind === 'ground' ? '.35' : '1.1'}+vWP.y*.7);
        float ex=smoothstep(.62,.93,gSky); float lim=mix(1.25,${kind === 'roof' ? '.44' : kind === 'ground' ? '.52' : '.5'},uSnow); float c=smoothstep(lim,lim+.2,up+(n-.5)*${kind === 'roof' ? '.34' : '.22'})*ex;
        ${kind === 'ground' ? 'c*=mix(1.,smoothstep(.30,.62,n+uSnow*.3),.75);' : ''}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.94),c*.96); roughnessFactor=mix(roughnessFactor,.88,c); metalnessFactor*=1.-c; normal=normalize(mix(normal,nonPerturbedNormal,c*.6)); }`}
      #include <lights_physical_fragment>`);
    // 地面反彈光＋燈籠
    f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      float gOcc=mix(.26,1.,pow(gSky,1.5));
      reflectedLight.indirectDiffuse+=uBounce*(.62-.38*gWN.y)*smoothstep(.0,.55,gSky)*BRDF_Lambert(material.diffuseColor);
      ${leaf ? '' : `if(uNight>.01&&abs(vWP.x)<396.&&vWP.z>-600.&&vWP.z<412.){ float pool=smoothstep(.34,.72,gN(vWP.xz*.055)); float vert=1.-abs(gWN.y); reflectedLight.indirectDiffuse+=material.diffuseColor*vec3(1.,.50,.20)*uNight*(.035+.34*vert*(.35+.65*pool)*exp(-max(vWP.y-8.,0.)*.045)); }`}
      ${leaf ? `{ float bk=pow(max(dot(normalize(vWP-cameraPosition),uSunDir),0.),2.); reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*(.05+.16*bk); }` : ''}
      if(uLampOn>0.){ vec3 L=vec3(0.); for(int i=0;i<${NL};i++){ vec3 d=uLamp[i].xyz-vWP; float r2=dot(d,d); float a=uLamp[i].w/(1.+r2*.22)*max(0.,1.-r2/900.); L+=a*(max(dot(gWN,normalize(d)),0.)*.85+.15); } reflectedLight.directDiffuse+=L*uLampC*uLampOn*material.diffuseColor; }`);
    f = f.replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gOcc; reflectedLight.indirectSpecular*=mix(.06,1.,gSky*gSky);');
    if (o.post) f = f.replace('#include <opaque_fragment>', o.post + '\n#include <opaque_fragment>');
    f = f.replace('#include <fog_fragment>', 'gl_FragColor.rgb=gFog(gl_FragColor.rgb,vWP,cameraPosition);');
    s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'gg-' + kind + '-' + (o.key || '');
  return mat;
}
GG.patch = patch;

GG.buildMaterials = function (T, q) {
  const S = (p, kind, o) => patch(new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .8, metalness: 0 }, p)), kind, o);
  const rep = (t, a, b) => { t = t.clone(); t.repeat.set(a, b === undefined ? a : b); t.needsUpdate = true; return t; };
  const nm = v => new THREE.Vector2(v, v), M = {};
  // 琉璃瓦：uv 單位＝瓦隴 / 瓦片數
  M.tile = S({ map: rep(T.tile, .25), normalMap: rep(T.tileN, .25), normalScale: nm(1.15), roughness: .36, envMapIntensity: .9 }, 'roof', { key: 'tile',
    color: `{ float n=gF(vWP.xz*.23+vWP.y*.31), m=gF(vWP.xz*1.7+vWP.y); diffuseColor.rgb*=.98+n*.5; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.92,.76,.6),smoothstep(.52,.8,n)*.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4)))*vec3(1.05,1.,.92),smoothstep(.62,.86,m)*.28); }` });
  M.glaze = S({ roughness: .34, envMapIntensity: .9 }, 'roof', { key: 'glaze', color: `diffuseColor.rgb*=.78+gF(vWP.xz*2.1+vWP.yy*1.7)*.42;` });
  M.plaster = S({ map: rep(T.plaster, 1 / 6), roughness: .93 }, 'wall', { key: 'plaster',
    color: `{ vec2 p=vec2(vWP.x+vWP.z,vWP.y); float n=gF(p*vec2(.35,.5)), st=gN(vec2(p.x*2.3,p.y*.16)), big=gF(p*.07+4.); diffuseColor.rgb*=.82+n*.36; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.58,.60),smoothstep(.5,.9,st)*.32); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,1.16,1.10)+.015,smoothstep(.55,.8,big)*.38); }` });
  M.paint = S({ roughness: .46, envMapIntensity: .75 }, 'wall', { key: 'paint', color: `diffuseColor.rgb*=.88+gF(vWP.xz*1.3+vWP.y*.9)*.24;` });
  M.marble = S({ map: rep(T.marble, 1 / 5), roughness: .74 }, 'stone', { key: 'marble',
    color: `{ float n=gF(vWP.xz*.4+vWP.yy*.6), st=gN(vec2((vWP.x+vWP.z)*3.1,vWP.y*.5)); diffuseColor.rgb*=.94+n*.2; diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.82,.75),smoothstep(.5,.95,st)*.5*(1.-abs(normalize(vWN).y))); diffuseColor.rgb*=mix(.74,1.,smoothstep(0.,.55,vWP.y+gN(vWP.xz*2.)*.2)); }` });
  M.slab = S({ map: rep(T.slab, 1 / 4), normalMap: rep(T.slabN, 1 / 4), normalScale: nm(.7), roughness: .78 }, 'ground', { key: 'slab', color: `diffuseColor.rgb*=.84+gF(vWP.xz*.12)*.32;` });
  M.brick = S({ map: rep(T.cityBrick, 1 / 3.84), normalMap: rep(T.cityBrickN, 1 / 3.84), normalScale: nm(.9), roughness: .92 }, 'wall', { key: 'brick', color: `{ vec2 p=vec2(vWP.x+vWP.z,vWP.y); float n=gF(p*.13), st=gN(vec2(p.x*.9,p.y*.09)); diffuseColor.rgb*=.74+n*.5; diffuseColor.rgb*=mix(1.,.7,smoothstep(.55,.95,st)*.6); }` });
  M.atlas = S({ map: T.atlas, roughness: .6, alphaTest: .5, emissive: 0xffffff, emissiveMap: T.atlasE, emissiveIntensity: 1 }, 'wall', { key: 'atlas',
    emissive: `{ vec4 e=texture2D(emissiveMap,vEmissiveMapUv); float rnd=gHash(floor(vWP.xz*.09)+3.); totalEmissiveRadiance=e.rgb*e.rgb*uNight*(rnd>.36?1.15:.1); }` });
  M.metal = S({ roughness: .4, metalness: .88, envMapIntensity: 1.15 }, 'stone', { key: 'metal', color: `diffuseColor.rgb*=.8+gF(vWP.xz*3.+vWP.y*2.)*.4;` });
  M.bronze = S({ roughness: .55, metalness: .55 }, 'stone', { key: 'bronze', color: `{ float n=gF(vWP.xz*2.6+vWP.yy*2.1); diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.62,.52,.42),diffuseColor.rgb*vec3(.92,1.06,.98),smoothstep(.36,.74,n)); }` });
  M.rafter = S({ map: rep(T.rafter, .25, 1), roughness: .7 }, 'nosnow', { key: 'rafter' });
  M.coffer = S({ map: T.coffer, roughness: .62 }, 'nosnow', { key: 'coffer' });
  M.floor = S({ map: rep(T.goldBrick, 1 / 2.56), roughness: .16, envMapIntensity: 1.0, color: new THREE.Color(1.7, 1.66, 1.6) }, 'nosnow', { key: 'floor' });
  M.relief = S({ map: T.relief, normalMap: T.reliefN, normalScale: nm(1.2), roughness: .72 }, 'stone', { key: 'relief' });
  M.carve = S({ map: T.carve, normalMap: T.carveN, normalScale: nm(1.25), roughness: .74 }, 'stone', { key: 'carve',
    color: `{ float n=gF(vWP.xz*.4+vWP.yy*.6), st=gN(vec2((vWP.x+vWP.z)*3.1,vWP.y*.5)); diffuseColor.rgb*=.94+n*.2; diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.82,.75),smoothstep(.5,.95,st)*.5); diffuseColor.rgb*=mix(.74,1.,smoothstep(0.,.55,vWP.y+gN(vWP.xz*2.)*.2)); }` });
  M.pebble = S({ map: T.pebble, normalMap: T.pebbleN, normalScale: nm(.9), roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 'ground', { key: 'pebble', color: `diffuseColor.rgb*=.8+gF(vWP.xz*.4)*.4;` });
  M.nine = S({ map: T.nine, normalMap: T.nineN, normalScale: nm(1), roughness: .3 }, 'wall', { key: 'nine' });
  M.gray = S({ map: rep(T.tile, .25), normalMap: rep(T.tileN, .25), normalScale: nm(.9), roughness: .85 }, 'roof', { key: 'gray', color: `diffuseColor.rgb*=.8+gF(vWP.xz*.6)*.4;` });
  M.rock = S({ map: rep(T.rock, 1 / 2.2), normalMap: rep(T.rockN, 1 / 2.2), normalScale: nm(1.1), roughness: .93 }, 'stone', { key: 'rock', color: `{ float n=gF(vWP.xz*1.6+vWP.yy*1.3); diffuseColor.rgb*=.86+n*.75; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.86,.74),smoothstep(.55,.8,gF(vWP.xz*.7+4.))*.5*smoothstep(1.6,.2,vWP.y)); }` });
  M.glow = patch(new THREE.MeshBasicMaterial({ vertexColors: true }), 'basic', { key: 'glow' });
  M.glow.onBeforeCompile = null; M.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  // 地面：以全區 splat 圖混合 磚/草/石/土
  M.ground = S({ map: rep(T.pave, 1 / 4.8), normalMap: rep(T.paveN, 1 / 4.8), normalScale: nm(.85), roughness: .9 }, 'ground', { key: 'ground', uniforms: { tSplat: GG.splat, tGrass: { value: T.grass }, tSlab: { value: T.slab }, uGrassC: GG.U.uGrassC = { value: new THREE.Color(.8, 1, .7) } },
    pars: 'uniform sampler2D tSplat,tGrass,tSlab; uniform vec3 uGrassC;',
    triplanarN: `{ vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.; mapN.xy*=normalScale*(1.-max(gG,gD)*.9); normal=normalize(tbn*mapN); }`,
    color: `vec2 sp=(vWP.xz-vec2(-460.,-1240.))/vec2(920.,2040.); vec4 sw=(sp.x>0.&&sp.x<1.&&sp.y>0.&&sp.y<1.)?texture2D(tSplat,vec2(sp.x,1.-sp.y)):vec4(0.,0.,1.,1.);
      float gn=gF(vWP.xz*.8); float gG=smoothstep(.35,.6,sw.r+(gn-.5)*.35), gS=smoothstep(.4,.6,sw.g), gD=smoothstep(.35,.65,sw.b+(gn-.5)*.3);
      { vec3 b=diffuseColor.rgb; float mac=gF(vWP.xz*.05), mid=gF(vWP.xz*.31); b*=.86+mac*.34+(mid-.5)*.16; b=mix(b,b*vec3(.92,1.,.86),smoothstep(.6,.8,mid)*.35);
        vec3 g=texture2D(tGrass,vWP.xz*.16).rgb*uGrassC*(.7+gF(vWP.xz*.09)*.7); vec3 st=texture2D(tSlab,vWP.xz*.25).rgb*vec3(.95,.93,.88)*(.8+mid*.3); vec3 dt=vec3(.40,.385,.35)*(.7+gn*.5);
        b=mix(b,dt,gD); b=mix(b,st,gS); b=mix(b,g,gG); diffuseColor.rgb=b; }` });
  M.lantern = M.atlas;
  // 樹葉
  const L = (t, k) => S({ map: t, alphaTest: .42, side: THREE.DoubleSide, roughness: .92, envMapIntensity: .6 }, 'leaf', { key: 'leaf' + k });
  M.leaf = L(T.leaf, 1); M.needle = L(T.needle, 1); M.willow = L(T.willow, 1);
  M.bark = S({ roughness: .95 }, 'wall', { key: 'bark', color: `diffuseColor.rgb*=.6+gN(vec2((vWP.x+vWP.z)*9.,vWP.y*1.4))*.7;` });
  M.cloth = S({ roughness: .85, side: THREE.DoubleSide }, 'nosnow', { key: 'cloth' });
  M.fur = S({ roughness: .95 }, 'nosnow', { key: 'fur' });
  Object.assign(GG.SHADOW, { pebble: { cast: false }, ground: { cast: false }, slab: { castDetail: true }, floor: { cast: false }, rafter: { cast: false }, coffer: { cast: false }, relief: { cast: false }, glow: { cast: false, receive: false }, marble: {}, metal: { castDetail: true }, bronze: { castDetail: true } });
  for (const k in M) M[k].shadowSide = THREE.DoubleSide;
  GG.M = M; return M;
};
GG.splat = { value: null };
})();
