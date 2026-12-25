/* 紫禁城 · render：畫質分級、HDR 後期
   流暢／均衡：環境遮蔽＋輝光。精細／極致：另加時間性抗鋸齒、螢幕空間間接光與反射、體積光，並依顯示卡負載調節內部解析度。 */
(function () {
'use strict';
const GG = window.GG, U = GG.U;
/* csm 各級陰影半徑(m)、sh 各級解析度、pcss [找遮擋物取樣, 柔化取樣]、gi [切片, 步數]、ssr 步數、probe 反射探針邊長、px 內部像素上限 */
GG.QUALITY = {
  low: { turf: 0, city: .5, name: '流暢', atlas: 1, tex: 512, csm: [48, 590], sh: [1024, 2048], lod: .62, pr: 1, msaa: 0, ao: false, reflect: false, trees: .55, rain: 2600, snow: 2600, rays: false },
  mid: { leaf: 13, turf: 16, city: .7, eave: 16, name: '均衡', atlas: 1, tex: 1024, csm: [48, 590], sh: [2048, 4096], lod: 1, pr: 1.5, msaa: 4, ao: true, reflect: true, trees: 1, rain: 5200, snow: 6000, rays: true },
  high: { turf: 32, eave: 44, join: 52, name: '精細', atlas: 2, tex: 1024, csm: [18, 72, 590], sh: [2048, 2048, 4096], pcss: [6, 10], lod: 1.7, pr: 1.5, px: 3.2e6, msaa: 4, taa: true, gi: [1, 6], ssr: 16, probe: 128, reflect: true, trees: 1, rain: 8000, snow: 9000, rays: true },
  ultra: { turf: 52, eave: 84, join: 92, name: '極致', atlas: 2, tex: 2048, csm: [14, 52, 190, 590], sh: [4096, 4096, 4096, 4096], pcss: [10, 18], lod: 2.9, pr: 2, px: 4.2e6, msaa: 4, taa: true, gi: [2, 8], ssr: 28, probe: 256, vol: 20, reflect: true, trees: 1, rain: 12000, snow: 14000, rays: true }
};
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const sm = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false });
const v = x => ({ value: x }), v2 = () => v(new THREE.Vector2()), m4 = () => v(new THREE.Matrix4());
Object.assign(U, { tSSL: v(null), tHZ: v(null), tHist: v(null), uPVP: m4(), uSS: v(0), uSSR: v2() });
const NOISE = 'float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }';

GG.Render = class {
  constructor(canvas, q) {
    this.q = q; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.shadowMap.enabled = false; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    GG.ANISO = Math.min(q.atlas > 1 ? 16 : 8, r.capabilities.getMaxAnisotropy());
    this.scale = 1; this.detail = 1; this.volK = 0; this.fsq = new THREE.FullScreenQuad(null); this.exposure = 1; this.fade = 1; this.vig = 1; this.frame = 0; this.reset = true; this.hz = 0; this.hi = 0; this.vp0 = new THREE.Matrix4(); this.p0 = new THREE.Vector3(1e9, 0, 0); this.q0 = new THREE.Quaternion(); this.P = new THREE.Matrix4(); this.VP = new THREE.Matrix4(); this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.zero = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); this.black.needsUpdate = this.white.needsUpdate = this.zero.needsUpdate = true;
    if (q.taa) this.buildHD(q); else this.buildSD();
    this.brt = sm({ t: v(null), uT: v(1.0) }, 'varying vec2 vUv; uniform sampler2D t; uniform float uT; vec4 k(vec2 o){ vec3 c=min(max(textureLod(t,vUv+o/vec2(textureSize(t,0)),0.).rgb,vec3(0.)),vec3(24.)); float w=1./(1.+max(c.r,max(c.g,c.b))); return vec4(c*w,w); } void main(){ vec4 q=k(vec2(-1.,-1.))+k(vec2(1.,-1.))+k(vec2(-1.,1.))+k(vec2(1.,1.)); vec3 c=q.rgb/q.a; float l=max(c.r,max(c.g,c.b)); float k=max(0.,l-uT); k=k*k/(k+.6); gl_FragColor=vec4(c*k/max(l,1e-3),1.); }');
    this.dn = sm({ t: v(null), e: v2() }, 'varying vec2 vUv; uniform sampler2D t; uniform vec2 e; void main(){ vec3 c=texture2D(t,vUv).rgb*4.; c+=texture2D(t,vUv+e).rgb+texture2D(t,vUv-e).rgb+texture2D(t,vUv+vec2(e.x,-e.y)).rgb+texture2D(t,vUv+vec2(-e.x,e.y)).rgb; gl_FragColor=vec4(c/8.,1.); }');
    this.up = sm({ t: v(null), t2: v(null), e: v2(), k: v(1) }, 'varying vec2 vUv; uniform sampler2D t,t2; uniform vec2 e; uniform float k; void main(){ vec3 c=vec3(0.); c+=texture2D(t,vUv+vec2(-e.x*2.,0.)).rgb+texture2D(t,vUv+vec2(e.x*2.,0.)).rgb+texture2D(t,vUv+vec2(0.,e.y*2.)).rgb+texture2D(t,vUv+vec2(0.,-e.y*2.)).rgb; c+=2.*(texture2D(t,vUv+e).rgb+texture2D(t,vUv-e).rgb+texture2D(t,vUv+vec2(e.x,-e.y)).rgb+texture2D(t,vUv+vec2(-e.x,e.y)).rgb); gl_FragColor=vec4(c/12.*k+texture2D(t2,vUv).rgb,1.); }');
    /* 光束：只取日輪附近的天光沿徑向累積，再抹平抖動，避免整片發白 */
    this.ray = sm({ t: v(null), tD: v(null), uS: v2(), uK: v(0), uAs: v(1.78) }, 'varying vec2 vUv; uniform sampler2D t,tD; uniform vec2 uS; uniform float uK,uAs; void main(){ vec2 d=(uS-vUv)/30.; vec2 p=vUv; float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); p+=d*j; vec3 s=vec3(0.); float w=1.; for(int i=0;i<30;i++){ if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){ float z=textureLod(tD,p,0.).r; if(z>.99999){ vec2 q=(p-uS)*vec2(uAs,1.); s+=max(min(textureLod(t,p,0.).rgb,vec3(3.))-.35,vec3(0.))*w*exp(-dot(q,q)*9.); } } w*=.955; p+=d; } vec2 e=(vUv-uS)*vec2(uAs,1.); gl_FragColor=vec4(s/30.*uK*1.5*exp(-dot(e,e)*1.6),1.); }');
    this.rayB = sm({ t: v(null), e: v2() }, 'varying vec2 vUv; uniform sampler2D t; uniform vec2 e; void main(){ vec3 c=vec3(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) c+=texture2D(t,vUv+vec2(i,j)*e*1.34).rgb; gl_FragColor=vec4(c/9.,1.); }');
    this.fin = sm({ t: v(null), tB: v(null), tA: v(null), tR: v(null), uEx: v(1), uAO: v(1), uB: v(.10), uV: v(1), uFade: v(1), uT: v(0), uR: v2(), uSat: v(1.0), uCon: v(.1), uSh: v(q.taa ? .55 : 0), uTint: v(new THREE.Color(1, 1, 1)), uNi: v(0) }, `
      varying vec2 vUv; uniform sampler2D t,tB,tA,tR; uniform float uNi,uEx,uAO,uB,uV,uFade,uT,uSat,uSh,uCon; uniform vec2 uR; uniform vec3 uTint;
      /* AgX：高光保色、暗部不死黑，朱紅不會發螢光 */
      vec3 agx(vec3 c){
        const mat3 I=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
        const mat3 S=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956), S2=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
        const mat3 O=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
        c=I*(S*c); c=clamp((log2(max(c,vec3(1e-10)))+12.47393)/(4.026069+12.47393),0.,1.); vec3 x2=c*c, x4=x2*x2;
        c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
        float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(max(c,vec3(0.)),vec3(1.16)); c=l+(c-l)*1.22; c=O*c; c=pow(max(vec3(0.),c),vec3(2.2)); return clamp(S2*c,0.,1.); }
      vec3 rh(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); }
      void main(){ vec3 c=textureLod(t,vUv,0.).rgb;
        if(uSh>0.){ vec2 e=1./uR; vec3 a=rh(c*uEx), n=rh(textureLod(t,vUv+vec2(0.,e.y),0.).rgb*uEx), s=rh(textureLod(t,vUv-vec2(0.,e.y),0.).rgb*uEx), w=rh(textureLod(t,vUv-vec2(e.x,0.),0.).rgb*uEx), o=rh(textureLod(t,vUv+vec2(e.x,0.),0.).rgb*uEx); vec3 lo=min(a,min(min(n,s),min(w,o))), hi=max(a,max(max(n,s),max(w,o))); a=clamp(a+(a*4.-n-s-w-o)*.25*uSh,lo*.92,min(hi*1.06,vec3(.995))); c=a/max(vec3(1e-3),1.-max(a.r,max(a.g,a.b)))/uEx; }
        float ao=mix(1.,texture2D(tA,vUv).r,uAO); c*=vec3(ao)*mix(vec3(1.),vec3(1.,.985,.97),1.-ao); c+=texture2D(tB,vUv).rgb*uB+texture2D(tR,vUv).rgb; c*=uEx*uTint;
        float l=dot(c,vec3(.2126,.7152,.0722)); if(uNi>0.){ /* 夜視：暗處褪色偏青，燈火照亮處才有顏色 */ float wm=smoothstep(.02,.12,c.r-c.b*1.05)*smoothstep(.05,.24,l); c=mix(c,(l*.86+c*.14)*vec3(.74,.92,1.24),uNi*.66*(1.-wm)*(1.-smoothstep(.45,1.6,l))); l=dot(c,vec3(.2126,.7152,.0722)); } c=max(vec3(0.),mix(vec3(l),c,uSat)); c=agx(c*1.15); { float d=max(0.,.078*c.r-max(c.g,c.b)); c.g+=d; c.b+=d*.52; } /* 朱漆在暗處留一點底色，不壓成純紅 */
        vec2 q=vUv-.5; q.x*=min(uR.x/uR.y,1.6)*.72; c*=1.-dot(q,q)*.5*uV; c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); c=mix(c,c*c*(3.-2.*c),uCon); c+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.009; gl_FragColor=vec4(c*uFade,1.); }`);
    const gl = r.getContext(); this.tq = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.tqL = []; this.gpu = 0;
  }
  buildSD() {
    this.ao = sm({ tD: v(null), uP: m4(), uPI: m4(), uR: v2(), uRad: v(1.5) }, `
      varying vec2 vUv; uniform sampler2D tD; uniform mat4 uP,uPI; uniform vec2 uR; uniform float uRad;
      /* 半解析度的取樣點落在四個像素的交點上，進位方向不定會在平面上生出橫紋：改為指定像素，並以該像素中心還原位置 */
      ivec2 px(vec2 u){ ivec2 s=textureSize(tD,0); return clamp(ivec2(floor(u*vec2(s)+.01)),ivec2(0),s-1); }
      vec3 vp(vec2 u){ ivec2 i=px(u); vec2 c=(vec2(i)+.5)/vec2(textureSize(tD,0)); vec4 p=uPI*vec4(c*2.-1.,texelFetch(tD,i,0).r*2.-1.,1.); return p.xyz/p.w; }
      void main(){ float z=texelFetch(tD,px(vUv),0).r; if(z>=.99999){ gl_FragColor=vec4(1.); return; } vec3 p=vp(vUv); vec2 e=1./uR;
        vec3 l=p-vp(vUv-vec2(e.x,0.)), r=vp(vUv+vec2(e.x,0.))-p, d=p-vp(vUv-vec2(0.,e.y)), u=vp(vUv+vec2(0.,e.y))-p; vec3 dx=vUv.x+e.x>=1.||(vUv.x>e.x&&abs(l.z)<abs(r.z))?l:r, dy=vUv.y+e.y>=1.||(vUv.y>e.y&&abs(d.z)<abs(u.z))?d:u; vec3 n=normalize(cross(dx,dy)); /* 畫面邊緣只有單側鄰點 */
        float dist=-p.z; float rad=uRad*uP[1][1]*.5/dist; rad=clamp(rad,.004,.16); float phi=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832; float o=0.;
        for(int i=0;i<12;i++){ float f=(float(i)+.5)/12.; float a=phi+float(i)*2.39996; vec2 q=vUv+vec2(cos(a),sin(a)*uR.x/uR.y)*rad*f*vec2(uR.y/uR.x,uR.y/uR.x); vec3 s=vp(q)-p; float dd=dot(s,s); float k=dot(s,n)/sqrt(dd+1e-4); o+=max(0.,k-.10-.0006*dist)*smoothstep(uRad*uRad*2.6,0.,dd); }
        o=1.-o/12.*2.6; o=mix(o,1.,smoothstep(120.,420.,dist)); gl_FragColor=vec4(clamp(o,0.,1.),dist/2000.,0.,1.); }`);
    this.aoB = sm({ tA: v(null), uE: v2() }, 'varying vec2 vUv; uniform sampler2D tA; uniform vec2 uE; void main(){ vec4 c=texture2D(tA,vUv); float s=c.r,w=1.; for(int i=-2;i<=2;i++){ if(i==0) continue; vec4 t=texture2D(tA,vUv+uE*float(i)*1.4); float k=exp(-abs(t.g-c.g)*4000./(1.+c.g*400.)); s+=t.r*k; w+=k; } gl_FragColor=vec4(s/w,c.g,0.,1.); }');
  }
  buildHD(q) {
    /* 線性深度（半解析度） */
    this.lz = sm({ tD: v(null), uNF: v2() }, 'uniform highp sampler2D tD; uniform vec2 uNF; void main(){ float z=texelFetch(tD,ivec2(gl_FragCoord.xy)*2,0).r; gl_FragColor=vec4(z>=1.?1e5:uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)),0.,0.,1.); }');
    /* 半解析度場景色，供間接光取樣；壓抑過亮孤點 */
    this.hcM = sm({ t: v(null), e: v2() }, 'varying vec2 vUv; uniform sampler2D t; uniform vec2 e; vec4 k(vec2 o){ vec3 c=min(textureLod(t,vUv+o*e,0.).rgb,vec3(30.)); float w=1./(1.+max(c.r,max(c.g,c.b))); return vec4(c*w,w); } void main(){ vec4 s=k(vec2(-.5,-.5))+k(vec2(.5,-.5))+k(vec2(-.5,.5))+k(vec2(.5,.5)); gl_FragColor=vec4(s.rgb/s.a,1.); }');
    /* 間接光與遮蔽：每像素數個切面，以 32 格可見度位元遮罩累計近處幾何的遮擋與反光 */
    this.giM = sm({ tZ: v(null), tC: v(null), uPj: v(new THREE.Vector4()), uR: v2(), uFr: v(0), uRad: v(3.2), uGi: v(1) }, `
      precision highp int; varying vec2 vUv; uniform highp sampler2D tZ; uniform sampler2D tC; uniform vec4 uPj; uniform vec2 uR; uniform float uFr,uRad,uGi; ${NOISE}
      const float HP=1.5707963;
      vec3 vp(vec2 uv,float z){ return vec3((uv*2.-1.+uPj.zw)/uPj.xy*z,-z); }
      float pop(uint x){ x=x-((x>>1u)&0x55555555u); x=(x&0x33333333u)+((x>>2u)&0x33333333u); x=(x+(x>>4u))&0x0F0F0F0Fu; return float((x*0x01010101u)>>24u); }
      void main(){ ivec2 ip=ivec2(gl_FragCoord.xy), mx=ivec2(uR)-1; float z=texelFetch(tZ,ip,0).r; if(z>2500.){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
        vec2 e=1./uR; vec3 P=vp(vUv,z); float zl=texelFetch(tZ,max(ip-ivec2(1,0),ivec2(0)),0).r, zr=texelFetch(tZ,min(ip+ivec2(1,0),mx),0).r, zd=texelFetch(tZ,max(ip-ivec2(0,1),ivec2(0)),0).r, zu=texelFetch(tZ,min(ip+ivec2(0,1),mx),0).r;
        vec3 dx=abs(zl-z)<abs(zr-z)?P-vp(vUv-vec2(e.x,0.),zl):vp(vUv+vec2(e.x,0.),zr)-P, dy=abs(zd-z)<abs(zu-z)?P-vp(vUv-vec2(0.,e.y),zd):vp(vUv+vec2(0.,e.y),zu)-P; vec3 Nn=normalize(cross(dx,dy)), V=normalize(-P);
        vec2 fc=gl_FragCoord.xy+5.588238*mod(uFr,64.); float n1=ign(fc), n2=fract(n1*7.31+ign(fc.yx+17.3)); float rp=clamp(uRad*uPj.y*.5/z*uR.y,5.,uR.y*.28), wr=rp/(uPj.y*.5/z*uR.y), thk=.35+z*.012; vec3 gi=vec3(0.); float vis=0., ws=0.;
        for(int s=0;s<${q.gi[0]};s++){ float ph=(float(s)+n1)*3.14159265/${q.gi[0]}.; vec2 om=vec2(cos(ph),sin(ph)); vec3 D=vec3(om,0.), oD=D-dot(D,V)*V, ax=normalize(cross(D,V)), pN=Nn-ax*dot(Nn,ax); float pl=max(length(pN),1e-4), n=sign(dot(oD,pN))*acos(clamp(dot(pN,V)/pl,-1.,1.)); uint oc=0u;
          for(int d=0;d<2;d++){ float sg=d==0?1.:-1.;
            for(int i=0;i<${q.gi[1]};i++){ float t=(float(i)+n2)/${q.gi[1]}.; t*=t; ivec2 pq=ip+ivec2(round(om*sg*(1.+t*rp))); if(pq.x<0||pq.y<0||pq.x>mx.x||pq.y>mx.y) break; float sz=texelFetch(tZ,pq,0).r; vec2 su=(vec2(pq)+.5)*e; vec3 S=vp(su,sz)-P; float L=length(S); if(L<1e-4||L>wr*1.6) continue;
              vec2 h=sg*acos(clamp(vec2(dot(S/L,V),dot(normalize(S-V*thk),V)),-1.,1.))-n; h=.5+.5*sin(clamp(h,-HP,HP)); float a=min(h.x,h.y), b=max(h.x,h.y); uint i0=uint(clamp(floor(a*32.+.5),0.,31.)); float ct=floor((b-a)*32.+n2); if(ct<1.) continue; uint m=ct>=32.?0xFFFFFFFFu:(((1u<<uint(ct))-1u)<<i0); uint nw=m&~oc; oc|=m; if(nw!=0u) gi+=pl*pop(nw)/32.*textureLod(tC,su,0.).rgb*smoothstep(wr*1.6,wr*.8,L); } }
          vis+=pl*(1.-pop(oc)/32.); ws+=pl; }
        gl_FragColor=vec4(min(gi/ws*uGi,vec3(20.)),vis/ws); }`);
    /* 時間累積 */
    this.giT = sm({ tG: v(null), tH: v(null), tZ: v(null), tZ0: v(null), uM: m4(), uNF: v2(), uR: v2(), uRs: v(1) }, `
      varying vec2 vUv; uniform sampler2D tG,tH; uniform highp sampler2D tZ,tZ0; uniform mat4 uM; uniform vec2 uNF,uR; uniform float uRs;
      void main(){ ivec2 ip=ivec2(gl_FragCoord.xy), mx=ivec2(uR)-1; vec4 c=texelFetch(tG,ip,0), a=vec4(0.), b=vec4(0.); for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec4 s=texelFetch(tG,clamp(ip+ivec2(i,j)*2,ivec2(0),mx),0); a+=s; b+=s*s; } a/=9.; b=sqrt(max(b/9.-a*a,vec4(0.)));
        float z=texelFetch(tZ,ip,0).r, d=(uNF.y-uNF.x*uNF.y/min(z,uNF.y*.999))/(uNF.y-uNF.x); vec4 p=uM*vec4(vUv*2.-1.,d*2.-1.,1.); vec2 u=p.xy/p.w*.5+.5; float z0=textureLod(tZ0,u,0.).r; bool ok=uRs<.5&&u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.&&abs(z0-p.w)<.06*p.w+.05; vec4 h=ok?clamp(textureLod(tH,u,0.),a-b*2.2,a+b*2.2):a; gl_FragColor=ok?mix(h,c,.09):mix(a,c,.3); }`);
    this.giB = sm({ t: v(null), tZ: v(null), uD: v2(), uR: v2() }, `varying vec2 vUv; uniform sampler2D t; uniform highp sampler2D tZ; uniform vec2 uD,uR; void main(){ ivec2 ip=ivec2(gl_FragCoord.xy), mx=ivec2(uR)-1; float z=texelFetch(tZ,ip,0).r; vec4 s=texelFetch(t,ip,0); float w=1.; for(int i=-3;i<=3;i++){ if(i==0) continue; ivec2 q=clamp(ip+ivec2(uD*float(i)),ivec2(0),mx); float d=texelFetch(tZ,q,0).r; float k=exp(-abs(d-z)/(z*.02+.02))*exp(-float(i*i)*.11); s+=texelFetch(t,q,0)*k; w+=k; } gl_FragColor=s/w; }`);
    /* 時間性抗鋸齒／放大：以深度回推上一幀位置，歷史色夾在鄰域變異範圍內 */
    this.taaM = sm({ tC: v(null), tH: v(null), tD: v(null), tV: v(null), uM: m4(), uI: v2(), uO: v2(), uJ: v2(), uRs: v(1) }, `
      varying vec2 vUv; uniform sampler2D tC,tH,tV; uniform highp sampler2D tD; uniform mat4 uM; uniform vec2 uI,uO,uJ; uniform float uRs;
      vec3 yc(vec3 c){ return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); } vec3 rg(vec3 c){ float t=c.x-c.z; return vec3(t+c.y,c.x+c.z,t-c.y); }
      vec3 tm(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); } vec3 im(vec3 c){ return c/max(4e-4,1.-max(c.r,max(c.g,c.b))); }
      vec3 cub(vec2 u){ vec2 s=u*uO, c=floor(s-.5)+.5, f=s-c, w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w12=w1+w2; vec2 t0=(c-1.)/uO, t3=(c+2.)/uO, t12=(c+w2/w12)/uO;
        vec4 r=vec4(textureLod(tH,vec2(t12.x,t0.y),0.).rgb,1.)*w12.x*w0.y+vec4(textureLod(tH,vec2(t0.x,t12.y),0.).rgb,1.)*w0.x*w12.y+vec4(textureLod(tH,t12,0.).rgb,1.)*w12.x*w12.y+vec4(textureLod(tH,vec2(t3.x,t12.y),0.).rgb,1.)*w3.x*w12.y+vec4(textureLod(tH,vec2(t12.x,t3.y),0.).rgb,1.)*w12.x*w3.y; return max(r.rgb/r.a,vec3(0.)); }
      void main(){ vec2 p=vUv*uI; ivec2 k=ivec2(floor(p+uJ)), mx=ivec2(uI)-1; vec3 sm=vec3(0.), a=vec3(0.), b=vec3(0.); float w=0., z=1., wm=0., re=1.; ivec2 bk=k;
        for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ ivec2 q=clamp(k+ivec2(i,j),ivec2(0),mx); vec4 t=texelFetch(tC,q,0); vec3 c=yc(tm(t.rgb)); vec2 d=vec2(q)+.5-uJ-p; float g=exp(-2.4*dot(d,d)); sm+=c*g; w+=g; wm=max(wm,g); a+=c; b+=c*c; re=max(re,t.a); float dz=texelFetch(tD,q,0).r; if(dz<z){ z=dz; bk=q; } }
        vec3 cur=sm/w; a/=9.; b=sqrt(max(b/9.-a*a,vec3(0.))); vec3 vol=textureLod(tV,vUv,0.).rgb;
        vec4 h=uM*vec4(vUv*2.-1.,z*2.-1.,1.); vec2 u=h.xy/h.w*.5+.5; float sp=length((u-vUv)*uO); vec3 o;
        if(uRs>.5||u.x<0.||u.y<0.||u.x>1.||u.y>1.) o=cur; else { vec3 hs=yc(tm(cub(u))); float g=mix(1.6,1.05,clamp(sp*.5,0.,1.)); vec3 c0=mix(a,cur,.35), e=b*g+1e-4, d=hs-c0, r=abs(d)/e; float m=max(r.x,max(r.y,r.z)); if(m>1.) hs=c0+d/m; float al=mix(.055,.14,clamp(sp*.06,0.,1.))*clamp(wm*1.25,.35,1.); al=max(al,clamp((re-1.)*2.5,0.,.85)); o=mix(hs,cur,al); }
        vec3 res=im(clamp(rg(o),0.,.9996)); gl_FragColor=vec4(res,1.); }`);
    this.addV = sm({ t: v(null) }, 'varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor=vec4(textureLod(t,vUv,0.).rgb,1.); }');
    /* 體積光：沿視線取樣日影 */
    if (q.vol) this.volM = sm({ tZ: v(null), uI: m4(), uCam: v(new THREE.Vector3()), uSunC: v(new THREE.Color()), uSunDir: U.uSunDir, uVk: v(.0), uVh: v(.03), tSh: U.tSh, uShM: U.uShM, uShS: U.uShS, uFr: v(0), uR: v2() }, `
      varying vec2 vUv; uniform highp sampler2D tZ,tSh; uniform mat4 uI,uShM[4]; uniform vec4 uShS[4]; uniform vec3 uCam,uSunC,uSunDir; uniform float uVk,uVh,uFr; uniform vec2 uR; ${NOISE}
      float lit(vec3 w){ for(int i=0;i<${q.csm.length};i++){ vec4 S=uShS[i]; vec3 p=(uShM[i]*vec4(w,1.)).xyz; if(p.x>S.x&&p.y>S.y&&p.x<S.z&&p.y<S.w&&p.z<1.) return step(p.z-.0006,textureLod(tSh,p.xy,0.).r); } return 1.; }
      void main(){ float z=min(textureLod(tZ,vUv,0.).r,160.); vec4 f=uI*vec4(vUv*2.-1.,1.,1.); vec3 rd=f.xyz/f.w-uCam; float rl=length(rd); rd/=rl; vec4 fc=uI*vec4(0.,0.,1.,1.); vec3 fw=normalize(fc.xyz/fc.w-uCam); float T=z/max(dot(rd,fw),.2), n=ign(gl_FragCoord.xy+5.588238*mod(uFr,64.)), s=0.;
        for(int i=0;i<${q.vol};i++){ float t=(float(i)+n)/${q.vol}.; float d=T*t*t; vec3 w=uCam+rd*d; s+=lit(w)*2.*t*T/${q.vol}.*exp(-max(w.y,0.)*uVh)*exp(-d*.012); }
        float c=dot(rd,uSunDir), ph=.35+.95*pow(max(c,0.),4.)+.5*pow(max(c,0.),24.); gl_FragColor=vec4(uSunC*s*uVk*ph,1.); }`);
  }
  resize(w, h) {
    const q = this.q; let pr = Math.min(window.devicePixelRatio || 1, q.pr); const OW = Math.max(2, Math.round(w * pr)), OH = Math.max(2, Math.round(h * pr)); let s = this.scale; if (q.px) s *= Math.min(1, Math.sqrt(q.px / (OW * OH))); if (!q.taa) { pr *= s; s = 1; } this.out = [Math.max(2, Math.round(w * pr)), Math.max(2, Math.round(h * pr))]; this.r.setPixelRatio(1); if (this.cw !== this.out[0] || this.ch !== this.out[1]) this.r.setSize(this.cw = this.out[0], this.ch = this.out[1], false);
    const W = Math.max(2, Math.round(this.out[0] * s)), H = Math.max(2, Math.round(this.out[1] * s)), [X, Y] = this.out; const same = this.main && this.W === W && this.H === H && this.oX === X && this.oY === Y; if (same) return; const outSame = this.oX === X && this.oY === Y && this.hist; this.W = W; this.H = H; this.oX = X; this.oY = Y;
    [this.main, this.a1, this.a2, this.rt4, this.rt5, this.hc, this.g0, this.g1, this.g2, this.g3, this.vl].concat(this.z || [], outSame ? [] : (this.mips || []).concat(this.hist || [])).forEach(t => t && t.dispose()); if (this.main && this.main.depthTexture) this.main.depthTexture.dispose();
    const rt = (a, b, o) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), Object.assign({ type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false }, o));
    const dt = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); this.main = rt(W, H, { depthBuffer: true, samples: q.msaa, depthTexture: dt });
    if (!q.taa) { if (q.ao) { this.a1 = rt(W / 2, H / 2); this.a2 = rt(W / 2, H / 2); } }
    else { const a = W / 2 | 0, b = H / 2 | 0, nf = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }; this.z = [0, 1].map(() => rt(a, b, Object.assign({ type: THREE.FloatType, format: THREE.RedFormat }, nf))); this.hc = rt(a, b); this.g0 = rt(a, b, nf); this.g1 = rt(a, b); this.g2 = rt(a, b); this.g3 = rt(a, b, nf); if (q.vol) this.vl = rt(W / 3, H / 3); if (!outSame) { this.hist = [0, 1].map(() => rt(X, Y, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })); this.reset = true; } else this.softReset = true; }
    if (!outSame) { this.mips = []; let a = X / 2, b = Y / 2; for (let i = 0; i < 6 && b > 6; i++) { this.mips.push(rt(a, b), rt(a, b)); a /= 2; b /= 2; } } if (q.rays) { this.rt4 = rt(W / 4, H / 4); this.rt5 = rt(W / 4, H / 4); }
  }
  pass(m, rt) { this.fsq.material = m; this.r.setRenderTarget(rt); this.fsq.render(this.r); }
  /* 顯示卡實際耗時（支援計時查詢時），供自動調節 */
  timeBegin() { if (!this.tq || this.tqOn || this.tqL.length > 3 || this.frame % 7) return; const gl = this.r.getContext(), Q = gl.createQuery(); gl.beginQuery(this.tq.TIME_ELAPSED_EXT, Q); this.tqOn = Q; }
  timeEnd() { const gl = this.r.getContext(); if (this.tqOn) { gl.endQuery(this.tq.TIME_ELAPSED_EXT); this.tqL.push(this.tqOn); this.tqOn = null; } if (this.tqL.length) { const Q = this.tqL[0]; if (gl.getQueryParameter(Q, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(this.tq.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(Q, gl.QUERY_RESULT) / 1e6; this.gpu = this.gpu ? this.gpu * .8 + ms * .2 : ms; } gl.deleteQuery(Q); this.tqL.shift(); } } }
  /* 自動調節：有顯示卡計時就看顯示卡，否則看幀時間；解析度為主，繪製距離為輔 */
  tune(ms) {
    const g = this.gpu, T = this.tu || (this.tu = { bad: 0, good: 0, hold: 0, top: 1 }), s0 = this.scale, d0 = this.detail; if (T.hold > 0) { T.hold--; return false; }
    if (g > 0) { if (g > 17.5) { T.good = 0; if (T.lg && s0 < T.ls && d0 > .6 && T.lg - g < .35 * T.lg * (1 - s0 * s0 / T.ls / T.ls)) { this.detail = Math.max(.6, d0 * .84); this.scale = T.ls; T.lg = 0; } /* 降解析度沒用，表示卡在頂點：改收細節距離 */ else { T.lg = g; T.ls = s0; this.scale = clamp(s0 * clamp(Math.sqrt(14.5 / g), .72, .97), .5, 1); } } else if (g < 11.5 && s0 < 1) { if (++T.good > 1) this.scale = Math.min(1, s0 * Math.min(1.12, Math.sqrt(13.5 / g))); } if (ms > 24 && g < 15) this.detail = Math.max(.6, d0 * .92); else if (ms < 18.5 && g < 14 && d0 < 1) this.detail = Math.min(1, d0 * 1.04); if (g > 22 && this.scale <= .5) this.detail = Math.max(.6, d0 * .92); }
    else { if (ms > 24) { T.good = 0; if (++T.bad > 1 || ms > 40) { T.bad = 0; T.top = Math.max(.55, s0 * .97); if (s0 > .5) this.scale = Math.max(.5, s0 * (ms > 45 ? .78 : .88)); else this.detail = Math.max(.6, d0 * .9); } } else { T.bad = 0; if (ms < 17.6 && ++T.good > 5) { T.good = 3; if (d0 < 1) this.detail = Math.min(1, d0 * 1.06); else if (s0 < T.top) this.scale = Math.min(T.top, s0 * 1.05); } } }
    if (this.scale !== s0) { T.hold = 1; this.gpu = 0; return true; } return false;
  }
  render(scene, cam, dt) {
    const r = this.r, q = this.q, F = this.fin.uniforms; this.frame++; let src; if (q.taa) src = this.renderHD(scene, cam, dt); else { r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); src = this.main.texture; } const D = this.main.depthTexture;
    if (q.ao && !q.taa) { const u = this.ao.uniforms; u.tD.value = D; u.uP.value.copy(cam.projectionMatrix); u.uPI.value.copy(cam.projectionMatrixInverse); u.uR.value.set(this.a1.width, this.a1.height); this.pass(this.ao, this.a1); const b = this.aoB.uniforms; b.tA.value = this.a1.texture; b.uE.value.set(1 / this.a1.width, 0); this.pass(this.aoB, this.a2); b.tA.value = this.a2.texture; b.uE.value.set(0, 1 / this.a1.height); this.pass(this.aoB, this.a1); }
    const M = this.mips, n = M.length / 2; this.brt.uniforms.t.value = src; this.brt.uniforms.uT.value = this.bloomT || 1.15; this.pass(this.brt, M[0]);
    for (let i = 1; i < n; i++) { this.dn.uniforms.t.value = M[(i - 1) * 2].texture; this.dn.uniforms.e.value.set(.5 / M[i * 2].width, .5 / M[i * 2].height); this.pass(this.dn, M[i * 2]); }
    let last = M[(n - 1) * 2]; for (let i = n - 2; i >= 0; i--) { const u = this.up.uniforms; u.t.value = last.texture; u.t2.value = M[i * 2].texture; u.e.value.set(.5 / last.width, .5 / last.height); u.k.value = .92; this.pass(this.up, M[i * 2 + 1]); last = M[i * 2 + 1]; }
    let ray = this.black; if (q.rays && this.sunK > 0) { const p = this.sunP; this.ray.uniforms.t.value = this.main.texture; this.ray.uniforms.tD.value = D; this.ray.uniforms.uS.value.set(p.x, p.y); this.ray.uniforms.uK.value = this.sunK; this.ray.uniforms.uAs.value = this.W / this.H; this.pass(this.ray, this.rt4); const b = this.rayB.uniforms; b.t.value = this.rt4.texture; b.e.value.set(1 / this.rt4.width, 1 / this.rt4.height); this.pass(this.rayB, this.rt5); ray = this.rt5.texture; }
    F.t.value = src; F.tB.value = last.texture; F.tA.value = q.ao && !q.taa ? this.a1.texture : this.white; F.tR.value = ray; F.uAO.value = q.ao && !q.taa ? .92 : 0; F.uEx.value = this.exposure; F.uFade.value = this.fade; F.uNi.value = this.night || 0; if (this.grade) { const k = Math.min(1, dt * 3); F.uCon.value += (this.grade[0] - F.uCon.value) * k; F.uSat.value += (this.grade[1] - F.uSat.value) * k; } F.uV.value = this.vig; F.uT.value += dt; F.uR.value.set(this.oX, this.oY); this.pass(this.fin, null); if (this.tq) this.timeEnd();
  }
  renderHD(scene, cam, dt) {
    const r = this.r, q = this.q, W = this.W, H = this.H, f = this.frame, hal = (i, b) => { let s = 0, k = 1 / b; for (; i > 0; i = i / b | 0, k /= b) s += (i % b) * k; return s; };
    // 大幅移動或轉向時捨棄歷史
    const mv = this.p0.distanceTo(cam.position), dq = Math.abs(this.q0.dot(cam.quaternion)); if (mv > 9 || dq < .90) this.reset = true;
    const j = (f % 16) + 1, jx = hal(j, 2) - .5, jy = hal(j, 3) - .5; this.P.copy(cam.projectionMatrix); const Pi = cam.projectionMatrixInverse.clone();
    // 現幀 NDC → 前幀裁切座標（以相機為原點，避免大座標誤差）
    const vr = cam.matrixWorldInverse.clone(); vr.elements[12] = vr.elements[13] = vr.elements[14] = 0; const cv = this.P.clone().multiply(vr), M = this.M || (this.M = new THREE.Matrix4()); M.copy(this.vp0).multiply(new THREE.Matrix4().makeTranslation(cam.position.x - this.p0.x, cam.position.y - this.p0.y, cam.position.z - this.p0.z)).multiply(cv.clone().invert());
    U.uPVP.value.copy(this.vp0).multiply(new THREE.Matrix4().makeTranslation(-this.p0.x, -this.p0.y, -this.p0.z)); U.uSS.value = this.reset ? 0 : 1; U.uFrame.value = f; const z1 = this.z[this.hz], z0 = this.z[this.hz ^ 1]; U.tHZ.value = z1.texture; U.tSSL.value = this.g2.texture; U.tHist.value = this.hist[this.hi].texture; U.uSSR.value.set(this.g2.width, this.g2.height);
    const e = cam.projectionMatrix.elements; e[8] -= 2 * jx / W; e[9] -= 2 * jy / H; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); U.uSS.value = 0;
    const D = this.main.depthTexture, C = this.main.texture, a = this.g0.width, b = this.g0.height, pj = [e[0], e[5], e[8], e[9]]; let u = this.lz.uniforms; u.tD.value = D; u.uNF.value.set(cam.near, cam.far); this.pass(this.lz, z0); u = this.hcM.uniforms; u.t.value = C; u.e.value.set(1 / W, 1 / H); this.pass(this.hcM, this.hc);
    u = this.giM.uniforms; u.tZ.value = z0.texture; u.tC.value = this.hc.texture; u.uPj.value.set(...pj); u.uR.value.set(a, b); u.uFr.value = f; this.pass(this.giM, this.g0);
    u = this.giT.uniforms; u.tG.value = this.g0.texture; u.tH.value = this.g1.texture; u.tZ.value = z0.texture; u.tZ0.value = z1.texture; u.uM.value.copy(M); u.uNF.value.set(cam.near, cam.far); u.uR.value.set(a, b); u.uRs.value = this.reset || this.softReset ? 1 : 0; this.pass(this.giT, this.g3); { const t = this.g1; this.g1 = this.g3; this.g3 = t; }
    u = this.giB.uniforms; u.tZ.value = z0.texture; u.uR.value.set(a, b); u.t.value = this.g1.texture; u.uD.value.set(1, 0); this.pass(this.giB, this.g0); u.t.value = this.g0.texture; u.uD.value.set(0, 1); this.pass(this.giB, this.hc); u.t.value = this.hc.texture; u.uD.value.set(2, 0); this.pass(this.giB, this.g0); u.t.value = this.g0.texture; u.uD.value.set(0, 2); this.pass(this.giB, this.g2);
    let V = this.black; if (this.volM && this.volK > 0) { u = this.volM.uniforms; u.tZ.value = z0.texture; u.uI.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse); u.uCam.value.copy(cam.position); u.uVk.value = this.volK; u.uFr.value = f; u.uR.value.set(this.vl.width, this.vl.height); this.pass(this.volM, this.vl); V = this.vl.texture; }
    u = this.taaM.uniforms; u.tC.value = C; u.tH.value = this.hist[this.hi].texture; u.tD.value = D; u.tV.value = V; u.uM.value.copy(M); u.uI.value.set(W, H); u.uO.value.set(this.oX, this.oY); u.uJ.value.set(-jx, -jy); u.uRs.value = this.reset ? 1 : 0; this.hi ^= 1; this.pass(this.taaM, this.hist[this.hi]);
    this.hz ^= 1; cam.projectionMatrix.copy(this.P); cam.projectionMatrixInverse.copy(Pi); this.vp0.copy(cv); this.p0.copy(cam.position); this.q0.copy(cam.quaternion); this.reset = false; this.softReset = false; return this.hist[this.hi].texture;
  }
  /* 計算太陽在螢幕的位置，供霞光使用 */
  setSun(dir, cam, k) { const p = this._p || (this._p = new THREE.Vector3()); p.copy(cam.position).addScaledVector(dir, 1000).project(cam); const f = new THREE.Vector3(); cam.getWorldDirection(f); const d = f.dot(dir); this.sunK = d > .1 ? k * GG.smooth(.1, .5, d) : 0; this.sunP = { x: p.x * .5 + .5, y: p.y * .5 + .5 }; }
};
})();
