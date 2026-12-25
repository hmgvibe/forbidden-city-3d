/* 紫禁城 · folk：人物。官員、侍衛、太監、宮女。
   以泥塑定出頭臉、袍褶、披領、靴帽；補子、海水江崖與五官畫在一張織繡貼圖上，
   由著色器依部位貼合。呼吸、跪拜、掃地都在頂點著色器裡完成。 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, U = GG.U, PI = Math.PI, TAU = PI * 2, clamp = GG.clamp, lerp = GG.lerp, sm = GG.smooth;
U.uBow = { value: 0 };

/* ---------- 織繡貼圖 1024²：補子二方、臉四張、海水江崖、纏枝邊 ---------- */
const RC = { crane: [0, 0, 384, 384], lion: [384, 0, 384, 384], f0: [768, 0, 256, 320], f1: [768, 320, 256, 320], f2: [0, 384, 256, 320], f3: [256, 384, 256, 320], hem: [0, 704, 1024, 224], bor: [0, 928, 1024, 96] };
function folkTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const x = cv.getContext('2d'), R = GG.rng(71);
  const cell = (k, f) => { const [X, Y, W, H] = RC[k]; x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.translate(X, Y); f(W, H); x.restore(); };
  const dot = (a, b, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }, oval = (a, b, r, s, f, t) => { x.fillStyle = f; x.beginPath(); x.ellipse(a, b, r, s, t || 0, 0, TAU); x.fill(); };
  const line = (P, w, f) => { x.strokeStyle = f; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); P.forEach((p, i) => i ? p.length > 2 ? x.quadraticCurveTo(p[0], p[1], p[2], p[3]) : x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); };
  /* 平水：層層同心弧 */
  const waves = (x0, y0, x1, y1, r, pal) => { for (let y = y0, k = 0; y < y1 + r; y += r * .52, k++) for (let X = x0 - r * 2 + (k & 1 ? r : 0); X < x1 + r * 2; X += r * 2) pal.forEach((f, i) => { x.fillStyle = f; x.beginPath(); x.arc(X, y + r, r * (1 - i / pal.length) * (i ? 1 : 1.06), PI, TAU); x.fill(); }); };
  const cloud = (a, b, s, f) => { const L = [[0, -7, 9], [-12, 0, 7.5], [12, 0, 7.5], [0, 2, 8], [-22, 5, 4.5], [22, 5, 4.5]]; x.save(); x.translate(a, b); x.scale(s, s); for (const q of L) dot(q[0], q[1], q[2] + 1.5, '#dcb455'); for (const q of L) dot(q[0], q[1], q[2], f); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.5; for (const q of L) { x.beginPath(); x.arc(q[0], q[1], q[2] * .55, .5, 5.0); x.stroke(); } x.restore(); };
  const peak = (a, b, w, h) => ['#e0b850', '#17493f', '#1f6a5c', '#dcb455', '#2f9a86', '#7fc8b0', '#f0f2dc'].forEach((f, i) => { const k = 1 - i * .135; x.fillStyle = f; x.beginPath(); x.moveTo(a - w * k, b); x.quadraticCurveTo(a - w * .42 * k, b - h * .30 * k, a - w * .15 * k, b - h * .9 * k); x.quadraticCurveTo(a, b - h * 1.1 * k, a + w * .15 * k, b - h * .9 * k); x.quadraticCurveTo(a + w * .42 * k, b - h * .30 * k, a + w * k, b); x.fill(); });
  const PAL = ['#e0b850', '#17305e', '#2c5b9c', '#6fa3d2', '#eef3f4', '#2c5b9c'], CL = ['#e9e4da', '#c25a50', '#3f8f86', '#7f9fd0', '#d79a5a'];
  const ground = (W, H) => { x.fillStyle = '#13233f'; x.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(90,130,180,${.05 + R() * .08})`; x.fillRect(R() * W, R() * H, 14 + R() * 30, 1.5); } };
  const frame = W => { x.strokeStyle = '#d9ae4c'; x.lineWidth = 20; x.strokeRect(10, 10, W - 20, W - 20); x.strokeStyle = '#6c1f1a'; x.lineWidth = 9; x.strokeRect(11, 11, W - 22, W - 22); x.strokeStyle = '#f1d27c'; x.lineWidth = 2; x.strokeRect(20, 20, W - 40, W - 40); for (let i = 0; i < 26; i++) for (const [a, b] of [[i / 26, 0], [i / 26, 1], [0, i / 26], [1, i / 26]]) dot(11 + a * (W - 22), 11 + b * (W - 22), 3.2, '#e9c364'); };
  const scene = W => { ground(W, W); dot(300, 78, 27, '#e0b850'); dot(300, 78, 23, '#c22a20'); for (const [a, b, s, k] of [[70, 74, 1.35, 0], [150, 50, .95, 1], [230, 62, .85, 2], [60, 150, .9, 3], [330, 148, 1.15, 0], [326, 214, .85, 4], [52, 226, .95, 2]]) cloud(a, b, s, CL[k]); };
  const sea = W => { waves(0, 292, W, W, 26, PAL); peak(192, 322, 62, 96); peak(112, 330, 36, 52); peak(272, 330, 36, 52); waves(0, 326, W, W, 26, PAL); };
  /* 文官：仙鶴 */
  cell('crane', W => { scene(W); sea(W); x.save(); x.translate(192, 176);
    for (const s of [-1, 1]) { x.save(); x.scale(s, 1); for (const [n, a0, da, L0, w] of [[10, -1.34, .155, 122, 9], [8, -1.16, .165, 84, 9]]) for (let i = 0; i < n; i++) { const L = L0 * (1 - Math.abs(i - n * .35) * .055), a = a0 + i * da; x.save(); x.translate(14, -8); x.rotate(a); oval(L * .56, 0, L * .50 + 2, w + 2, '#caa24a'); oval(L * .56, 0, L * .50, w, '#f4f1e8'); if (L0 > 100) oval(L * .93, 0, L * .15, w * .86, '#1d1c26'); line([[L * .12, 0], [L * 1.0, 0]], 1.4, 'rgba(95,115,150,.75)'); x.restore(); } x.restore(); }
    for (let i = -2; i <= 2; i++) { x.save(); x.translate(0, 40); x.rotate(PI / 2 + i * .2); oval(30, 0, 26, 6.5, '#caa24a'); oval(30, 0, 25, 5.2, '#1d1c26'); x.restore(); }
    oval(0, 14, 25, 41, '#caa24a'); oval(0, 14, 22, 38, '#f7f4ec'); line([[-7, 48], [-12, 84]], 4, '#26232a'); line([[7, 48], [14, 80]], 4, '#26232a'); line([[0, -14], [-30, -44, -10, -74], [2, -90, 16, -92]], 17, '#caa24a'); line([[0, -14], [-30, -44, -10, -74], [2, -90, 16, -92]], 13, '#f7f4ec'); line([[4, -20], [-19, -46, -3, -70]], 5, '#23222c'); dot(17, -92, 9.5, '#f7f4ec'); oval(15, -99, 7, 4.5, '#cc2a1e'); line([[24, -92], [56, -84]], 4.5, '#c79a44'); dot(19, -93, 2, '#111'); for (let i = 0; i < 9; i++) line([[-10 + (i % 3) * 10, -2 + i * 5], [-6 + (i % 3) * 10, 4 + i * 5]], 1.3, 'rgba(110,130,160,.7)'); x.restore(); frame(W); });
  /* 武官：獅 */
  cell('lion', W => { scene(W); sea(W); x.save(); x.translate(186, 196); const G = '#caa24a', Y = '#e9c06a', Yd = '#c98d3a', M = ['#2f8f7a', '#3a66b0', '#e6ecdf'];
    for (let i = 0; i < 6; i++) { x.save(); x.translate(-70, -6); x.rotate(-2.5 + i * .26); oval(34, 0, 32, 9, G); oval(34, 0, 30, 7, M[i % 3]); x.restore(); }
    oval(-16, 28, 73, 44, G); oval(-16, 28, 70, 41, Y); oval(-58, 44, 36, 38, G); oval(-58, 44, 33, 35, Y); oval(34, 34, 34, 42, G); oval(34, 34, 31, 39, Y); for (const [a, b] of [[-78, 84], [-40, 88], [18, 86], [54, 82]]) { oval(a, b, 21, 11, G); oval(a, b, 18, 8.5, Y); for (let i = -1; i < 2; i++) line([[a + i * 7, b + 2], [a + i * 7, b + 8]], 2, Yd); }
    for (let i = 0; i < 22; i++) dot(-50 + R() * 76, 8 + R() * 44, 3.4, Yd); line([[-60, 20], [-30, 40, -44, 66]], 3, Yd);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + r * .2, q = 45 - r * 11, X = 50 + Math.cos(a) * q, Z = -28 + Math.sin(a) * q; dot(X, Z, 12, G); dot(X, Z, 10, M[(i + r) % 3]); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.6; x.beginPath(); x.arc(X, Z, 5, 0, 4.6); x.stroke(); }
    dot(52, -26, 31, G); dot(52, -26, 28.5, Y); oval(60, -10, 19, 13, '#f6e6c2'); for (const s of [-1, 1]) { oval(53 + s * 12, -33, 7.5, 6.5, '#fff'); dot(54 + s * 12, -32, 3.6, '#141414'); line([[53 + s * 5, -43], [53 + s * 20, -45]], 4.5, '#2f8f7a'); } oval(57, -17, 8, 5, '#a83a28'); line([[42, -6], [58, 2, 74, -7]], 3.5, '#6c1f1a'); x.restore(); frame(W); });
  /* 臉：眉目口鼻，正面投影到頭模上（寬 .16、高 .20 公尺） */
  const face = (k, o) => cell(k, (W, H) => { const u = v => W / 2 + v * W / .16, w = v => H - (v - 1.45) * H / .20, m = W / .16, hr = o.hair || '26,20,16', REF = '#d6a27e', RG = (a, b, r, f, e) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, f); g.addColorStop(1, e); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); }; x.fillStyle = REF; x.fillRect(0, 0, W, H);
    for (const s of [-1, 1]) {
      RG(u(s * .043), w(1.535), m * .026, o.blush || 'rgba(190,84,60,.26)', 'rgba(190,84,60,0)'); RG(u(s * .0315), w(1.568), m * .024, 'rgba(110,62,44,.34)', 'rgba(110,62,44,0)');
      x.save(); x.translate(u(s * .0315), w(1.5660)); x.scale(s, 1); const a = m * .0158, h = m * (o.eye || .0062); // 眼：外角略揚
      x.beginPath(); x.moveTo(-a, h * .30); x.quadraticCurveTo(-a * .2, -h * 1.35, a, -h * .30); x.quadraticCurveTo(a * .1, h * 1.15, -a, h * .30); x.closePath(); x.fillStyle = '#ded2c4'; x.fill(); x.save(); x.clip(); dot(0, -h * .05, m * .0061, '#2a1810'); dot(0, -h * .05, m * .0032, '#0a0706'); dot(-m * .002, -h * .42, m * .0013, 'rgba(255,255,255,.9)'); x.fillStyle = 'rgba(40,20,14,.35)'; x.fillRect(-a, -h * 1.4, a * 2, h * .75); x.restore();
      x.strokeStyle = 'rgba(34,20,16,.95)'; x.lineWidth = m * (o.fem ? .0022 : .0017); x.beginPath(); x.moveTo(-a, h * .30); x.quadraticCurveTo(-a * .2, -h * 1.40, a * 1.10, -h * .42); x.stroke(); x.strokeStyle = 'rgba(80,46,36,.55)'; x.lineWidth = m * .0010; x.beginPath(); x.moveTo(-a, h * .34); x.quadraticCurveTo(a * .1, h * 1.2, a, -h * .28); x.stroke(); x.beginPath(); x.moveTo(-a * .95, -h * .75); x.quadraticCurveTo(-a * .1, -h * 2.2, a * 1.02, -h * 1.05); x.stroke(); if (o.old) for (let i = 0; i < 3; i++) { x.strokeStyle = 'rgba(96,56,42,.35)'; x.beginPath(); x.moveTo(a * 1.2, h * (-.4 + i * .5)); x.lineTo(a * 1.62, h * (-.9 + i * .95)); x.stroke(); } if (o.old) { x.strokeStyle = 'rgba(96,56,42,.42)'; x.lineWidth = m * .0015; x.beginPath(); x.moveTo(-a * .7, h * 1.9); x.quadraticCurveTo(a * .1, h * 2.9, a * .95, h * 1.6); x.stroke(); }
      x.restore(); // 眉
      const by = o.brow || 1.5895; for (let i = 0; i < 46; i++) { const t = i / 45, X = lerp(.0125, .0520, t), Y = by + (o.fem ? .0052 : .0042) * Math.sin(Math.min(1, t * 1.35) * PI * .62) - (t > .72 ? (t - .72) * .017 : 0), l = (o.fem ? .0026 : .0046) * (1 - t * .55); line([[u(s * X), w(Y - l * .55)], [u(s * (X + .0032)), w(Y + l * .6)]], m * (o.fem ? .0012 : .0017), `rgba(${hr},${o.fem ? .62 : .72})`); }
      oval(u(s * .0092), w(1.5290), m * .0040, m * .0021, 'rgba(52,22,16,.62)', s * -.3); line([[u(s * .0135), w(1.5375)], [u(s * .0165), w(1.5305), u(s * .0125), w(1.5262)]], m * .0011, 'rgba(110,60,44,.42)'); line([[u(s * .0185), w(1.5255)], [u(s * .0300), w(1.5130), u(s * .0300), w(1.4950)]], m * (o.old ? .0020 : .0013), `rgba(120,66,48,${o.old ? .42 : .2})`);
    }
    const lip = o.lip || '158,74,62'; x.fillStyle = `rgba(${lip},.62)`; x.beginPath(); x.moveTo(u(-.0235), w(1.4972)); x.quadraticCurveTo(u(-.009), w(1.5078), u(0), w(1.5035)); x.quadraticCurveTo(u(.009), w(1.5078), u(.0235), w(1.4972)); x.quadraticCurveTo(u(0), w(1.4960), u(-.0235), w(1.4972)); x.fill(); x.fillStyle = `rgba(${lip},.50)`; x.beginPath(); x.moveTo(u(-.0225), w(1.4968)); x.quadraticCurveTo(u(0), w(1.4790), u(.0225), w(1.4968)); x.fill(); line([[u(-.0245), w(1.4980)], [u(-.008), w(1.4955), u(0), w(1.4968)], [u(.008), w(1.4955), u(.0245), w(1.4980)]], m * .0015, 'rgba(74,26,22,.85)'); RG(u(0), w(1.4840), m * .013, 'rgba(110,60,44,.26)', 'rgba(110,60,44,0)');
    const q = o.mus || 0; if (q) for (const s of [-1, 1]) for (let i = 0; i < 90; i++) { const t = Math.pow(i / 89, .8), X = lerp(.0025, .0335, t), Y = 1.5145 - .0045 * t - .022 * t * t, l = .0085 * q * (1 - t * .5); line([[u(s * X), w(Y + .0015)], [u(s * (X + .0045 + t * .004)), w(Y - l)]], m * .0011, `rgba(${hr},.60)`); }
    if (o.stub) for (let i = 0; i < 700; i++) { const a = (R() - .5) * .10, b = 1.452 + R() * .058; if (Math.hypot(a / .024, (b - 1.497) / .012) < 1) continue; x.fillStyle = `rgba(${hr},.10)`; x.fillRect(u(a), w(b), 1.6, 1.6); }
  });
  face('f0', { mus: 1, stub: 1 }); face('f1', { eye: .0066 }); face('f2', { mus: 1.25, old: 1, hair: '120,112,104', eye: .0054, stub: 1 }); face('f3', { fem: 1, eye: .0070, lip: '196,52,44', blush: 'rgba(220,96,80,.42)', brow: 1.5915 });
  /* 袍腳：立水、平水、壽山，上緣為袍色，由著色器漸接 */
  cell('hem', (W, H) => { x.fillStyle = '#2a4f9a'; x.fillRect(0, 0, W, H); const S5 = ['#17305e', '#3f74b4', '#8fbbe0', '#f0f2ee', '#dcb455', '#2f8f7a', '#a8d8c4', '#c25a50', '#efb0a0', '#dcb455']; for (let X = -160, i = 0; X < W + 160; X += 10.24, i++) { x.strokeStyle = S5[i % 10]; x.lineWidth = 10.8; x.beginPath(); for (let t = 0; t <= 16; t++) { const b = 118 + t * 7, a = X + t * 7 + Math.sin(t * .8) * 5; t ? x.lineTo(a, b) : x.moveTo(a, b); } x.stroke(); }
    const top = PAL; waves(0, 84, W, 122, 32, top); for (const a of [128, 384, 640, 896]) { peak(a, 142, 52, 118); peak(a - 46, 142, 30, 62); peak(a + 46, 142, 30, 62); } waves(0, 112, W, 128, 32, top); for (let i = 0; i < 16; i++) cloud(32 + i * 64, 34 + (i % 2) * 22, .66, CL[i % 5]); });
  /* 纏枝邊 */
  cell('bor', (W, H) => { x.fillStyle = '#14233f'; x.fillRect(0, 0, W, H); x.fillStyle = '#d9ae4c'; x.fillRect(0, 0, W, 7); x.fillRect(0, H - 7, W, 7); for (let i = 0; i < 16; i++) { const a = i * 64 + 32, s = i & 1 ? 1 : -1; line([[a - 32, H / 2], [a - 16, H / 2 + s * 34, a, H / 2], [a + 16, H / 2 - s * 34, a + 32, H / 2]], 4.5, '#d9ae4c'); for (let k = 0; k < 5; k++) { const g = k / 5 * TAU; dot(a + Math.cos(g) * 9, H / 2 + Math.sin(g) * 9, 6.5, i & 1 ? '#c25a50' : '#e9e4da'); } dot(a, H / 2, 5, '#e9c364'); oval(a - 20, H / 2 + s * 24, 9, 4, '#3f8f86', s * .6); oval(a + 20, H / 2 - s * 24, 9, 4, '#3f8f86', s * .6); } });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

/* ---------- 塑形 ---------- */
/* 袍身：剖面 [高, 左右半徑, 前後半徑]；褶自腰往下漸深 */
function robe(c, prof, o) {
  const n = prof.length, y0 = prof[0][0], y1 = prof[n - 1][0], mx = Math.max(...prof.map(p => p[1])) * 1.1, mz = Math.max(...prof.map(p => p[2])) * 1.1, fd = o.fold || 0, ph = o.ph || 0, fy = o.fy || 1.05;
  return c.put(() => ({ b: [-mx, y0, -mz, mx, y1, mz], f: (X, Y, Z) => { let i = 0; const y = clamp(Y, y0, y1); while (i < n - 2 && y > prof[i + 1][0]) i++; const a = prof[i], b = prof[i + 1], t = (y - a[0]) / (b[0] - a[0]); let A = lerp(a[1], b[1], t), E = lerp(a[2], b[2], t);
    if (fd) { const th = Math.atan2(X / A, Z / E), w = sm(fy, y0, y), k = 1 + fd * w * (Math.sin(th * 7 + 1.9 * Math.sin(th * 2 + ph) + ph + y * 1.3) * .62 + Math.sin(th * 15 + ph * 3 - y * 2.1 + Math.sin(th * 4)) * .34); A *= k; E *= k; } return Math.max((Math.hypot(X / A, Z / E) - 1) * Math.min(A, E), y0 - Y, Y - y1); } }), o);
}
const NAVY = 0x181d2e, BLUE = 0x2b4676, BLK = 0x17141b, GOLD = 0xd8a83c;
const queue = (c, H, back) => c.tube([[0, 1.508, -.104], [0, 1.425, -.122 - back * .4], [0, 1.330, -.158 - back], [0, 1.17, -.176 - back * .4], [0, .95, -.184], [0, .72, -.206]], [.018, .018, .016, .015, .013, .008], { c: H, id: 12, k: .006, n: 4 });
function trunk(kind, L, o) {
  const c = new GG.Clay(), navy = C(NAVY), blue = C(BLUE), blk = C(BLK), wht = C(0xe4ddce), gold = C(GOLD), skin = C(o.skin || 0xd6a27e), red = C(0x8c2a20), th = L < 2, boot = (w, z) => c.sym(s => c.ell(s * w, .074, z, .050, .062, .140, { c: blk, id: 10, k: .004 }).box(s * w, .020, z + .001, .052, .020, .143, { c: wht, id: 10, k: .003 }));
  const hand = (x, y, z, rx, ry, rz) => c.ell(x, y, z, rx, ry, rz, { c: skin, id: 16, k: .012 });
  if (kind === 'official') { // 補褂罩朝袍，拱手，披領、朝珠
    robe(c, [[.085, .272, .208], [.30, .248, .188], [.52, .228, .172], [.82, .200, .150]], { c: blue, id: 3, fold: .075, ph: .4, fy: .95, k: .004 }); robe(c, [[.405, .276, .210], [.62, .250, .190], [.86, .216, .164], [1.03, .198, .152], [1.17, .202, .148], [1.29, .200, .134], [1.355, .162, .108], [1.402, .082, .078]], { c: navy, id: 2, fold: .066, ph: 2.1, fy: 1.08, k: .005 });
    c.sym(s => { c.ell(s * .140, 1.336, -.006, .066, .046, .066, { c: navy, id: 2, k: .05 }).tube([[s * .164, 1.316, -.008], [s * .222, 1.190, -.006], [s * .240, 1.066, .036], [s * .182, 1.030, .138]], [.054, .057, .062, .072], { c: navy, id: 2, k: .032, n: 4 }).ell(s * .214, .990, .084, .036, .054, .056, { c: navy, id: 2, k: .045 }); c.tube([[s * .190, 1.034, .120], [s * .116, 1.036, .200], [s * .050, 1.040, .242]], [.046, .041, .042], { c: blue, id: 3, k: .006, n: 3 }).ell(s * .034, 1.034, .262, .038, .056, .027, { c: blue, id: 11, k: .010 }); }); c.cone([0, 1.385, -.010], .062, [0, 1.440, -.010], .056, { c: blk, id: 2, k: .006 });
    c.put(h => { const t = Math.max(.010, h * .62); return { b: [-.30, 1.22, -.185, .30, 1.44, .185], f: (X, Y, Z) => { const u = Math.abs(X), v = Math.abs(Z), e = Math.pow(u / .292, 2.4) + Math.pow(v / .174, 2.4), y0 = 1.415 - 1.30 * Math.pow(Math.max(0, v - .055), 1.25) - .21 * Math.max(0, u - .10) + .46 * Math.max(0, u - .215); return Math.max(Math.abs(Y - y0) * .82 - t, (e - 1) * .11); } }; }, { c: navy, id: 4, k: .004 });
    if (th) c.tube([[-.074, 1.424, .052], [-.108, 1.360, .160], [-.090, 1.225, .172], [0, 1.128, .168], [.090, 1.225, .172], [.108, 1.360, .160], [.074, 1.424, .052]], [.0085, .0085, .0085, .0095, .0085, .0085, .0085], { c: C(0xb0382a), id: 8, k: .003, n: 5 }); boot(.090, .088);
  } else if (kind === 'guard') { // 黃馬褂，執豹尾槍、佩刀
    robe(c, [[.085, .262, .204], [.30, .240, .184], [.55, .222, .166], [.86, .200, .150], [.98, .190, .144]], { c: C(0x24365e), id: 3, fold: .080, ph: 1.2, fy: .98, k: .004 }); robe(c, [[.800, .232, .178], [.94, .216, .164], [1.05, .206, .156], [1.18, .208, .150], [1.29, .204, .136], [1.355, .164, .108], [1.402, .080, .076]], { c: C(0xd99c1a), id: 13, fold: .045, ph: .3, fy: 1.16, k: .005 });
    c.sym(s => c.ell(s * .144, 1.336, -.006, .070, .048, .070, { c: C(0xd99c1a), id: 13, k: .05 })); const J = { c: C(0xd99c1a), id: 13, k: .035, n: 4 }, B = { c: C(0x24365e), id: 3, k: .006, n: 3 };
    c.tube([[-.170, 1.318, -.008], [-.236, 1.210, .004], [-.274, 1.110, .036]], [.056, .057, .062], J).tube([[-.273, 1.112, .030], [-.296, 1.150, .130], [-.302, 1.205, .205]], [.045, .040, .037], B).ell(-.302, 1.214, .222, .046, .046, .024, { c: C(BLUE), id: 11, k: .006 }); hand(-.300, 1.232, .252, .030, .040, .030);
    c.tube([[.170, 1.318, -.008], [.242, 1.210, -.024], [.282, 1.100, -.030]], [.056, .057, .062], J).tube([[.281, 1.100, -.032], [.274, 1.050, .050], [.246, 1.020, .125]], [.045, .040, .037], B).ell(.242, 1.018, .138, .046, .046, .026, { c: C(BLUE), id: 11, k: .006 }); hand(.226, 1.012, .162, .032, .034, .034); c.cone([0, 1.385, -.010], .062, [0, 1.440, -.010], .056, { c: C(0x24365e), id: 3, k: .006 });
    if (th) { const W = { c: red, id: 14, k: .003 }, S = { c: C(0xc4c8cc), id: 14, k: .003 }, Z = .268; c.cone([-.302, .01, Z], .0140, [-.302, 2.30, Z], .0125, W).cone([-.302, 2.285, Z], .021, [-.302, 2.345, Z], .017, { c: gold, id: 14, k: .003 }).cone([-.302, 2.35, Z], .012, [-.302, 2.44, Z], .023, S).cone([-.302, 2.44, Z], .023, [-.302, 2.64, Z], .005, S).tube([[-.302, 2.27, Z + .012], [-.312, 2.10, Z + .046], [-.300, 1.90, Z + .040], [-.306, 1.74, Z + .030]], [.017, .030, .028, .008], { c: C(0xdba046), id: 14, k: .004, n: 4 });
      c.tube([[.214, 1.004, .176], [.250, .955, .070], [.300, .845, -.150], [.330, .760, -.345]], [.0135, .021, .020, .016], { c: C(0x1f4a3c), id: 14, k: .003, n: 4 }).ell(.222, .994, .150, .034, .034, .010, { c: gold, id: 14, k: .003 }).ell(.208, 1.014, .200, .017, .017, .020, { c: gold, id: 14, k: .003 }).ell(.262, .930, .020, .025, .025, .014, { c: gold, id: 14, k: .003 }).ell(.332, .754, -.352, .018, .019, .026, { c: gold, id: 14, k: .003 }); } boot(.092, .086);
  } else if (kind === 'eunuch') { // 灰藍袍、束帶，雙手執帚
    const G = C(0x54688a); robe(c, [[.110, .258, .200], [.34, .234, .180], [.62, .210, .160], [.90, .190, .146], [1.03, .182, .140], [1.17, .196, .144], [1.29, .196, .132], [1.355, .158, .106], [1.402, .080, .076]], { c: G, id: 15, fold: .082, ph: 3.3, fy: 1.02, k: .004 }); robe(c, [[1.000, .193, .150], [1.052, .193, .150]], { c: C(0x26222c), id: 10, k: .004 });
    c.sym(s => c.ell(s * .146, 1.336, -.004, .070, .050, .072, { c: G, id: 15, k: .05 })); const A = { c: G, id: 15, k: .035, n: 4 }; if (o.idle) c.sym(s => { c.tube([[s * .166, 1.318, -.004], [s * .226, 1.180, .002], [s * .234, 1.070, .046], [s * .160, 1.020, .146]], [.055, .057, .058, .062], A); hand(s * .044, 1.010, .212, .050, .030, .024); c.tube([[s * .160, 1.022, .146], [s * .086, 1.014, .196]], [.036, .030], { c: skin, id: 16, k: .006 }); }); else { c.tube([[-.172, 1.318, -.004], [-.250, 1.190, .030], [-.226, 1.100, .150], [-.110, 1.108, .262]], [.062, .064, .062, .056], A).tube([[.172, 1.318, -.004], [.254, 1.170, .034], [.226, 1.020, .150], [.090, .880, .306]], [.062, .064, .060, .054], A); hand(-.074, 1.108, .298, .032, .038, .032); hand(.052, .846, .350, .032, .038, .032); } c.cone([0, 1.385, -.010], .060, [0, 1.436, -.010], .055, { c: G, id: 15, k: .006 });
    if (th && !o.idle) { c.cone([-.186, 1.352, .243], .0130, [.300, .298, .486], .0130, { c: C(0x9a7440), id: 14, k: .003 }).cone([.262, .380, .467], .022, [.318, .260, .495], .036, { c: C(0xb08a4a), id: 17, k: .006 }).cone([.318, .260, .495], .036, [.386, .062, .530], .084, { c: C(0xb08a4a), id: 17, k: .006 }); } boot(.088, .080);
  } else { // 宮女：旗裝，交手而立
    const G = C(o.gown || 0xc98a7c), T = C(o.trim || 0x2a2438); robe(c, [[.055, .236, .182], [.30, .212, .162], [.60, .186, .142], [.90, .162, .124], [1.04, .152, .118], [1.17, .166, .134], [1.27, .168, .118], [1.335, .128, .092], [1.385, .066, .064]], { c: G, id: 15, fold: .070, ph: 5.2, fy: 1.0, k: .004 });
    c.sym(s => { c.ell(s * .122, 1.318, -.006, .058, .042, .060, { c: G, id: 15, k: .045 }).tube([[s * .144, 1.302, -.006], [s * .206, 1.180, .000], [s * .214, 1.080, .050], [s * .150, 1.036, .140]], [.052, .054, .058, .066], { c: G, id: 15, k: .030, n: 4 }).ell(s * .142, 1.034, .150, .058, .060, .030, { c: T, id: 11, k: .008 }).tube([[s * .150, 1.038, .140], [s * .084, 1.024, .196]], [.028, .024], { c: skin, id: 16, k: .006 }); hand(s * .040, 1.018, .214, .048, .026, .020); }); c.cone([0, 1.370, -.010], .052, [0, 1.428, -.010], .047, { c: T, id: 11, k: .006 }); c.sym(s => c.ell(s * .070, .046, .110, .036, .034, .086, { c: C(0xb03a4a), id: 10, k: .004 }));
  }
  return c.mesh([.0145, .030, .060][L], { ao: .14, tone: .50, ids: 1 });
}
function skull(kind, L, o) {
  const c = new GG.Clay(), S = C(o.skin || 0xd6a27e), H = C(o.hair || 0x1a1512), blk = C(BLK), red = C(0xb5281c), gold = C(GOLD), P = (k, id, col) => ({ c: col || S, id: id || 1, k }), fem = kind === 'maid', big = kind === 'official';
  c.cone([0, 1.375, -.014], fem ? .043 : .053, [0, 1.50, -.012], fem ? .039 : .047, P(.010)).ell(0, 1.598, -.008, .0775, .098, .096, P(.014)).ell(0, 1.530, .024, fem ? .056 : .060, .070, .068, P(.03)).ell(0, 1.479, .042, fem ? .027 : .034, .026, .037, P(.03));
  if (L < 2) { c.sym(s => { c.ell(s * .042, 1.544, .053, .026, .021, .024, P(.02)).ell(s * .043, 1.500, .020, fem ? .014 : .020, .032, .040, P(.025)).ell(s * .030, 1.591, .072, .029, .0090, .016, P(.012)).ell(s * .0315, 1.5665, .0945, .0170, .0095, .0125, { sub: 1, k: .010 }).ell(s * .0310, 1.5660, .0740, .0150, .0105, .0140, P(.004)).ell(s * .0800, 1.555, -.006, .0105, .030, .019, P(.006)).ell(s * .0112, 1.5305, .0985, .0083, .0068, .0100, P(.005)); }); c.cone([0, 1.584, .083], .0066, [0, 1.5380, .1065], fem ? .0092 : .0110, P(.012)).ell(0, 1.5030, .0905, .0235, .0060, .0118, P(.006)).ell(0, 1.4915, .0880, .0185, .0066, .0118, P(.006)); }
  if (o.beard) c.cone([0, 1.474, .070], .020, [0, 1.330, .128], .004, P(.012, 12, H));
  if (fem) { c.ell(0, 1.626, -.021, .0880, .0960, .1010, P(.004, 12, H)).ell(0, 1.566, -.054, .0850, .086, .068, P(.02, 12, H)).ell(0, 1.690, -.052, .046, .036, .046, P(.016, 12, H)).ell(.070, 1.676, .012, .017, .017, .012, P(.004, 7, C(0xd8586c))).ell(.056, 1.690, .022, .011, .011, .009, P(.004, 7, C(0xf0d8c8))).ell(-.066, 1.680, .006, .012, .012, .010, P(.004, 7, gold)); if (L < 2) c.tube([[0, 1.505, -.108], [0, 1.40, -.120], [0, 1.24, -.146], [0, 1.02, -.144], [0, .86, -.150]], [.024, .021, .019, .016, .010], P(.006, 12, H)).ell(0, .885, -.150, .017, .016, .017, P(.003, 7, C(0xc22a24))); }
  else {
    c.ell(0, 1.578, -.042, .0815, .092, .0750, P(.005, 12, H)); if (L < 2) queue(c, H, big ? .034 : .004);
    c.put(h => { const t = Math.max(.0125, h * .62); return { b: [-.134, 1.625, -.160, .134, 1.712, .150], f: (X, Y, Z) => { const v = Y - 1.668, a = Math.hypot(X, (Z + .004) / 1.16) - .1055 - v * .30 - v * v * 1.6, b = Math.max(0, Math.abs(v) - .021); return Math.hypot(a, b) - t; } }; }, P(.004, 5, blk));
    if (kind === 'eunuch') c.ell(0, 1.672, -.004, .102, .058, .116, P(.005, 5, C(0x231f28))).ell(0, 1.735, -.004, .016, .014, .016, P(.004, 7, C(0xc22a24)));
    else { c.ell(0, 1.655, -.004, .1010, .020, .1150, P(.004, 5, blk)).ell(0, 1.678, -.004, .0990, .092, .1130, P(.004, 6, red)).cone([0, 1.750, -.004], .040, [0, 1.782, -.004], .017, P(.012, 6, red)).cone([0, 1.780, -.004], .0180, [0, 1.798, -.004], .0125, P(.002, 7, gold)).ell(0, 1.815, -.004, .0140, .0165, .0140, P(.002, 7, C(o.gem || 0xb8323a))); if (big) c.cone([0, 1.828, -.004], .0085, [0, 1.866, -.004], .0045, P(.002, 7, C(o.gem || 0xb8323a))); if (L < 2) c.tube([[0, 1.790, -.014], [0, 1.788, -.072]], [.0065, .0065], P(.002, 7, C(0x7fb8a0))); }
  }
  return c.mesh([.0078, .0165, .036][L], { ao: .05, tone: .46, ids: 1 });
}
/* 花翎：自頂珠後方垂下的一片孔雀羽，末端留眼 */
function plume() {
  const A = [[1.788, -.066], [1.782, -.120], [1.752, -.190], [1.690, -.252], [1.606, -.290], [1.560, -.300]], n = 14, p = [], nr = [], u = [], c = [], id = [], ix = []; const at = t => { const s = t * (A.length - 1), i = Math.min(A.length - 2, s | 0), f = s - i; return [lerp(A[i][0], A[i + 1][0], f), lerp(A[i][1], A[i + 1][1], f)]; };
  for (let i = 0; i <= n; i++) { const t = i / n, q = at(t), w = .009 + .020 * sm(.05, .5, t) + .006 * sm(.6, .85, t) - .032 * sm(.88, 1.0, t); for (const [s, h] of [[-1, 0], [0, .006], [1, 0]]) { p.push(s * w, q[0] + h, q[1] - h); nr.push(s * 40, 100, -62); u.push(s * .5 + .5, t); c.push(255, 255, 255, 230); id.push(9); } if (i) for (const k of [0, 1]) { const a = (i - 1) * 3 + k; ix.push(a, a + 1, a + 4, a, a + 4, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Int8BufferAttribute(nr, 3, true)); g.setAttribute('color', new THREE.Uint8BufferAttribute(c, 4, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aId', new THREE.Float32BufferAttribute(id, 1)); g.setIndex(ix); return g;
}
function join(L) {
  let n = 0, m = 0; for (const g of L) { n += g.attributes.position.count; m += g.index.count; } const o = new THREE.BufferGeometry(), P = new Float32Array(n * 3), N = new Int8Array(n * 3), K = new Uint8Array(n * 4), T = new Float32Array(n * 2), D = new Float32Array(n), I = new (n > 65535 ? Uint32Array : Uint16Array)(m); let a = 0, b = 0;
  for (const g of L) { const q = g.attributes, c = q.position.count; P.set(q.position.array, a * 3); N.set(q.normal.array, a * 3); K.set(q.color.array, a * 4); T.set(q.uv.array, a * 2); D.set(q.aId.array, a); const ix = g.index.array; for (let i = 0; i < ix.length; i++) I[b + i] = ix[i] + a; a += c; b += ix.length; }
  o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); o.setAttribute('color', new THREE.BufferAttribute(K, 4, true)); o.setAttribute('uv', new THREE.BufferAttribute(T, 2)); o.setAttribute('aId', new THREE.BufferAttribute(D, 1)); o.setIndex(new THREE.BufferAttribute(I, 1)); o.computeBoundingSphere(); o.computeBoundingBox(); return o;
}
/* aPose：動作（0 靜立／跪拜、1 掃地）、臉、補子、保留 */
const FACES = [{}, {}, { skin: 0xcf9a78, hair: 0x8e867c, beard: 1 }, { skin: 0xecc3a8 }];
const trunks = new Map(); GG.folkGeo = function (kind, L, o) {
  o = Object.assign({}, FACES[o && o.face || 0], o); const tk = kind + L + (o.idle ? 'i' : '') + (o.gown || '') + (kind === 'official' ? '' : o.skin || ''); let t = trunks.get(tk); if (!t) trunks.set(tk, t = trunk(kind, L, o)); const g = join([t, skull(kind, L, o)].concat(o.plume && L < 2 ? [plume()] : []));
  const a = new THREE.InstancedBufferAttribute(new Float32Array([o.mode || 0, o.face || 0, o.badge || 0, 0]), 4, false, 1e6); g.setAttribute('aPose', a); return g;
};
GG.folkFree = () => trunks.clear();
/* 一組人物：若干變體 × 近中遠三級，隨距離換模 */
GG.folkSet = function (name, kind, V, q) {
  const M = GG.folkM || (GG.folkM = GG.folkMat(q)), low = q.key === 'low', near = low ? 0 : 4.2 * q.lod, mid = low ? 12 : 22 * q.lod;
  const sets = V.map((o, i) => { const g = L => GG.folkGeo(kind, L, o), c = { cell: 8, colored: true }, a = near ? new GG.Scatter(name + i, g(0), null, M, Object.assign({ dist: near, max: near }, c)) : null, b = new GG.Scatter(name + i + 'm', g(1), g(2), M, Object.assign({ dist: mid }, c)); b.min = near; return a ? [a, b] : [b]; }); GG.folkFree();
  return { sets, add(m, v, R) { const g = .88 + R() * .2, k = new THREE.Color(g, g, g); for (const s of sets[v]) s.add(m, k); }, build() { const G = new THREE.Group(); G.name = name; for (const p of sets) for (const s of p) if (s.count) G.add(s.build()); else s.sets = []; G.traverse(o => { if (o.isMesh) o.userData.folk = true; }); GG.folkOn = true; return G; }, update(p, k) { for (const a of sets) for (const s of a) s.update(p, k); } };
};

/* ---------- 姿勢（主材質與投影共用） ---------- */
const POSE = `attribute float aId; attribute vec4 aPose; uniform float uBow;
void gPose(inout vec3 p, inout vec3 n){
  #ifdef USE_INSTANCING
  vec3 o=instanceMatrix[3].xyz;
  #else
  vec3 o=vec3(0.);
  #endif
  float h=fract(sin(dot(o.xz,vec2(12.9898,78.233)))*43758.5453), y=p.y, br=sin(uTime*1.25+h*6.2831);
  if(aPose.x<.5&&uBow>0.){ float k=clamp(uBow-o.z*.008,0.,1.), kn=smoothstep(0.,.5,k), bw=smoothstep(.42,1.,k); const float H=.80; float P=H*(1.-.60*kn), lo=clamp(1.-y/H,0.,1.);
    if(y<H){ p.y*=mix(1.,.40,kn); p.x*=mix(1.,1.14,kn); p.z=p.z*mix(1.,1.22,kn)-.20*kn*lo; } else p.y-=H*.60*kn;
    float a=bw*1.80*smoothstep(H-.10,H+.16,y), c=cos(a), s=sin(a), u=p.y-P, w=p.z-.03; p.y=P+u*c-w*s; p.z=.03+u*s+w*c; n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c); p.y=max(p.y,.012); }
  else { p.z+=br*.0032*smoothstep(.5,1.4,y); p.x+=sin(uTime*.43+h*9.)*.005*smoothstep(.1,1.6,y);
    if(aPose.x>.5){ float w=max(smoothstep(.30,1.15,y),step(13.5,aId)*step(abs(aId-15.5),1.6)*step(1.4,abs(aId-15.5))), a=sin(uTime*1.7+h*6.2831)*.26*w, ln=.20*smoothstep(.85,1.7,y), c=cos(a), s=sin(a); p.z+=ln; p.xz=vec2(p.x*c+p.z*s,-p.x*s+p.z*c); n.xz=vec2(n.x*c+n.z*s,-n.x*s+n.z*c); } }
}`;
const rect = k => { const [X, Y, W, H] = RC[k]; return `vec4(${(X / 1024).toFixed(6)},${(1 - (Y + H) / 1024).toFixed(6)},${(W / 1024).toFixed(6)},${(H / 1024).toFixed(6)})`; };
const PARS = `uniform sampler2D tFk; flat varying float vId; flat varying vec4 vVr; varying vec3 vOP,vON; varying vec2 vPu; float gMt=0., gRo=.62;
vec4 gTx(vec4 r, vec2 u, float pxm, float px){ vec2 e=.6/(r.zw*1024.); u=clamp(u,e,1.-e); return textureLod(tFk,r.xy+u*r.zw,clamp(log2(px*pxm),0.,6.)); }
/* 團花暗紋 */
float gDam(vec2 p){ p/=.092; p.x+=mod(floor(p.y),2.)*.5; vec2 q=fract(p)-.5; float r=length(q), a=atan(q.y,q.x), w=fwidth(p.y)*1.2+.012; return clamp((1.-smoothstep(.012,.012+w,abs(r-.38)))+(1.-smoothstep(.016,.016+w,abs(r-.225-.055*cos(a*6.))))+(1.-smoothstep(.02,.02+w,abs(r-.09))),0.,1.)*(1.-smoothstep(.25,.9,w)); }
void gFolk(inout vec3 K, float ao){
  float id=floor(vId+.5), px=length(fwidth(vOP))*.62; vec3 p=vOP, n=normalize(vON); float th=atan(p.x,p.z), dm=gDam(vec2(th*.206,p.y)); ao=mix(.42,1.,ao);
  if(id<1.5){ gRo=.50; vec2 u=vec2(p.x/.16+.5,(p.y-1.45)/.20); if(n.z>0.&&u.y>0.&&u.y<1.&&abs(p.x)<.08){ vec4 d=gTx(vVr.y<.5?${rect('f0')}:vVr.y<1.5?${rect('f1')}:vVr.y<2.5?${rect('f2')}:${rect('f3')},u,1600.,px); K*=mix(vec3(1.),d.rgb/vec3(.672,.362,.209),smoothstep(0.,.22,n.z)); } K*=.94+.12*gN(p.xy*260.); return; }
  if(id<2.5){ K*=1.+dm*.20; gRo=mix(.70,.46,dm); if(abs(p.x)<.135&&abs(p.y-1.215)<.135&&abs(n.z)>.22&&abs(p.z)<.172){ vec2 u=vec2(p.x*sign(p.z)/.27+.5,(p.y-1.08)/.27); K=gTx(vVr.z<.5?${rect('crane')}:${rect('lion')},u,1422.,px).rgb*ao; gRo=.58; }
    if(p.z>0.&&n.z>.1&&p.y<1.40){ K*=mix(.30,1.,smoothstep(.0012,.0012+max(.003,px),abs(p.x))); float b=length(vec2(p.x-.013,(fract((p.y-.445)/.172)-.5)*.172)); if(b<.0088&&p.y>.45){ K=vec3(.80,.52,.14)*ao; gMt=.95; gRo=.30; } } return; }
  if(id<3.5){ K*=1.+dm*.22; gRo=mix(.68,.46,dm); if(p.y<.41&&p.y>.06){ vec4 r=${rect('hem')}; vec2 u=vec2(th*.2387,clamp((p.y-.085)/.31,.01,.99)); vec4 d=textureLod(tFk,vec2(u.x,r.y+u.y*r.w),clamp(log2(px*620.),0.,5.)); K=mix(K,d.rgb*ao,smoothstep(1.,.86,u.y)); gRo=.55; } return; }
  if(id<4.5){ float e=pow(abs(p.x)/.292,2.4)+pow(abs(p.z)/.174,2.4); vec4 r=${rect('bor')}; float v=(e-.60)/.36, a=atan(p.x,p.z*1.55); if(v>0.&&v<1.){ K=textureLod(tFk,vec2(a*.477,r.y+v*r.w),clamp(log2(px*900.),0.,5.)).rgb*ao; } else if(e>.96) K=vec3(.62,.40,.10)*ao; else K*=1.+.8*gDam(p.xz*1.4); gRo=.55; return; }
  if(id<5.5){ float f=gN(vec2(th*46.,p.y*70.)); K*=.55+1.1*f; gRo=.96; return; }
  if(id<6.5){ float f=gN(vec2(th*30.,p.y*12.))*.6+gN(vec2(th*74.,p.y*20.))*.4; K*=.34+1.25*f; gRo=.60; return; }
  if(id<7.5){ if(K.r>K.b*2.4&&K.g>K.b*1.5){ gMt=.95; gRo=.28; } else gRo=.12; return; }
  if(id<8.5){ float s=(p.y*1.10+abs(p.x)*.95)/.0178, f=fract(s), b=mod(floor(s),18.); K=(b<1.?vec3(.10,.30,.24):K)*mix(.28,1.30,smoothstep(0.,.42,f)*smoothstep(1.,.58,f)); gRo=.20; return; }
  if(id<9.5){ float u=abs(vPu.x*2.-1.), v=vPu.y, br=.5+.5*sin((v*3.2-u*.55)*62.); vec2 q=vec2(u*.62,(v-.80)*3.6); float r=length(q); K=mix(vec3(.035,.105,.030),vec3(.10,.22,.05),br)*(1.-.35*u); K=mix(K,vec3(.20,.12,.03),smoothstep(.62,.50,r)); K=mix(K,vec3(.02,.24,.26),smoothstep(.44,.36,r)); K=mix(K,vec3(.012,.018,.09),smoothstep(.24,.17,r)); K*=ao*1.5; gRo=.34; gMt=.45; return; }
  if(id<10.5){ gRo=.52; return; }
  if(id<11.5){ vec4 r=${rect('bor')}; K=textureLod(tFk,vec2(p.x*3.1+p.z*2.2,r.y+fract(p.y*8.2)*r.w),clamp(log2(px*900.),0.,5.)).rgb*ao*mix(vec3(1.),K/max(max(K.r,K.g),max(K.b,.02)),.25); gRo=.58; return; }
  if(id<12.5){ float bk=step(p.z,-.098)*step(p.y,1.50), s=p.y*44.+(abs(p.x)*70.), f=abs(fract(s)-.5)*2.; K*=mix(.55+.9*gN(vec2(th*60.,p.y*14.)),.40+1.0*smoothstep(.10,.75,f),bk); gRo=.42; return; }
  if(id<13.5){ K*=.86+dm*.34; gRo=mix(.62,.36,dm); if(p.y<.832||(p.z>0.&&n.z>.1&&abs(p.x)<.0165&&p.y<1.40)){ K=vec3(.018,.016,.024)*ao; if(abs(p.y-.829)<.0035||abs(abs(p.x)-.0150)<.0018) K=vec3(.80,.52,.14)*ao; } if(p.z>0.&&length(vec2(p.x,(fract((p.y-.86)/.13)-.5)*.13))<.0095&&p.y>.86&&p.y<1.38){ K=vec3(.80,.52,.14)*ao; gMt=.95; gRo=.28; } return; }
  if(id<14.5){ float mx=max(K.r,max(K.g,K.b)), mn=min(K.r,min(K.g,K.b)); if(mn>.30*ao&&mx-mn<.10){ gMt=.95; gRo=.24; } else if(p.y>1.70&&K.r>.35*ao&&K.b<.14&&p.z>.27){ float s=gN(p.xy*vec2(120.,74.)); K*=mix(1.,.10,smoothstep(.60,.70,s))*(.8+.4*gN(p.yx*vec2(30.,240.))); gRo=.92; } else if(K.r>K.b*3.&&K.g>K.b*2.){ gMt=.95; gRo=.28; } else gRo=.34; return; }
  if(id<15.5){ vec2 q=vec2(th*.19,p.y)/.085; q.x+=mod(floor(q.y),2.)*.5; vec2 c=fract(q)-.5; float r=length(c), a=atan(c.y,c.x), f=smoothstep(.035,.0,r-.155-.055*cos(a*5.)), g=vVr.y>2.5?1.:0.; K=mix(K*(1.+dm*.07*(1.-g)),mix(K*1.5,vec3(.86,.80,.70)*ao,.5),f*g*.75); K=mix(K,vec3(.72,.45,.12)*ao,smoothstep(.05,.03,r)*g*.8); if(g>.5){ if(p.y<.150||(p.z>0.&&abs(p.x-.10*smoothstep(1.36,1.16,p.y))<.011&&p.y>1.14)){ K=vec3(.030,.024,.050)*ao; if(p.y<.150){ vec4 rr=${rect('bor')}; K=textureLod(tFk,vec2(th*.42,rr.y+clamp((p.y-.055)/.095,.02,.98)*rr.w),clamp(log2(px*900.),0.,5.)).rgb*ao; } } } gRo=.66; return; }
  if(id<16.5){ gRo=.52; return; }
  { float s=gN(vec2(atan(p.x-.35,p.z-.51)*26.,p.y*18.)); K*=.35+1.2*s; gRo=.95; }
}`;
GG.folkMat = function (q) {
  const T = GG.T.folk || (GG.T.folk = folkTex()); const m = GG.patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: THREE.DoubleSide }), 'nosnow', { key: 'folk', n3: 1, uniforms: { tFk: { value: T } }, vpars: POSE + ' flat varying float vId; flat varying vec4 vVr; varying vec3 vOP,vON; varying vec2 vPu;', vert: 'transformed=gP0; vOP=position; vON=normal; vId=aId; vVr=aPose; vPu=uv;', pars: PARS, color: '{ vec3 k=diffuseColor.rgb; gFolk(k,vColor.a); diffuseColor.rgb=k; }', surf: `roughnessFactor=gRo; metalnessFactor=gMt; { float id=floor(vId+.5), fd=1.-smoothstep(6.,26.,length(vViewPosition)); if(fd>0.&&(abs(id-2.5)<.6||id==13.||id==15.)){ vec3 p=vOP; float th=atan(p.x,p.z), arm=smoothstep(.15,.20,abs(p.x)+max(0.,p.z-.15))*smoothstep(.92,1.0,p.y); float w=gN(vec2(th*7.+gN(vec2(th*2.5,p.y*1.7))*3.,p.y*1.5))*1.1+gN(vec2(th*17.+p.y*2.,p.y*3.))*.5; w*=.10+.90*smoothstep(1.20,.82,p.y); w=mix(w,gN3(vec3(p.x*8.,p.y*21.+p.z*17.,p.z*8.))*1.2+gN3(vec3(p.x*17.,p.y*39.-p.x*20.,p.z*30.))*.4,arm); normal=normalize(mix(normal,gBmp(normal,w*.015),fd)); } }` });
  const f = m.onBeforeCompile; m.onBeforeCompile = function (s) { f.call(m, s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vec3 gP0=position; gPose(gP0,objectNormal);'); }; return m;
};
/* 投影用深度材質：姿勢與主材質一致，跪拜時影子也跟著伏下 */
GG.folkDepth = function (base) {
  const m = base.clone(); m.onBeforeCompile = s => { s.uniforms.uBow = U.uBow; s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\n' + POSE).replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec3 nn=vec3(0.,1.,0.); gPose(transformed,nn); }'); }; m.customProgramCacheKey = () => 'gg-folk-depth'; return m;
};

/* ---------- 平日的宮人 ----------
   [種類, 變體, x, z, 朝向（0 朝南、π 朝北）, 起始高度] */
const N = PI, E = PI / 2, W = -PI / 2, CAST = {
  guard: [{ face: 1, plume: 1, gem: 0x2f58b0 }, { face: 0, plume: 1, gem: 0x7fb0d8 }], sweep: [{ face: 1, mode: 1 }, { face: 0, mode: 1 }], eunuch: [{ face: 1, idle: 1 }, { face: 2, idle: 1, beard: 0 }],
  maid: [{ face: 3, gown: 0xb8766c, trim: 0x2a2438 }, { face: 3, gown: 0x6f8f7c, trim: 0x33202c }], offic: [{ face: 0, plume: 1 }, { face: 2, plume: 1, badge: 1, gem: 0x2f58b0 }]
};
const POST = [
  // 侍衛：各門與丹陛
  ['guard', 0, -5.6, 399.4, 0], ['guard', 1, 5.6, 399.4, 0], ['guard', 1, -5.6, 357.0, N], ['guard', 0, 5.6, 357.0, N], ['guard', 0, -4.1, 227.0, 0, 3.6], ['guard', 1, 4.1, 227.0, 0, 3.6], ['guard', 1, -10.3, 240.4, 0], ['guard', 0, 10.3, 240.4, 0],
  ['guard', 0, -7.4, 24.4, 0, 8.7], ['guard', 1, 7.4, 24.4, 0, 8.7], ['guard', 0, -13.4, 24.4, 0, 8.7], ['guard', 1, 13.4, 24.4, 0, 8.7], ['guard', 1, -3.8, -209.4, 0, 2.2], ['guard', 0, 3.8, -209.4, 0, 2.2], ['guard', 0, -5.6, -590.5, N], ['guard', 1, 5.6, -590.5, N],
  ['guard', 1, 350, 251.8, W], ['guard', 0, 350, 262.2, W], ['guard', 0, -346, 254.8, E], ['guard', 1, -346, 265.2, E], ['guard', 0, 286.6, -219, 0, .6], ['guard', 1, 299.4, -219, 0, .6],
  ['guard', 0, -5.2, 785.4, 0], ['guard', 1, 5.2, 785.4, 0], ['guard', 1, -5.2, 743.2, N], ['guard', 0, 5.2, 743.2, N], ['guard', 0, -5.2, 970.6, 0], ['guard', 1, 5.2, 970.6, 0], ['guard', 1, 208.4, 733, N], ['guard', 0, 222, 733, N],
  // 灑掃
  ['sweep', 0, -12.8, 530, .5], ['sweep', 1, 14.6, 487, -1.2], ['sweep', 1, -19, -467, .9], ['sweep', 0, 170, 222, 2.2], ['sweep', 0, -243, -33, -.7], ['sweep', 1, 27, -712, 1.5], ['sweep', 0, 296, -492, .4], ['sweep', 1, -92, 262, 1.1],
  // 內廷執事
  ['eunuch', 0, -12.6, -299.6, 0, 3], ['eunuch', 1, 12.6, -299.6, 0, 3], ['eunuch', 0, -101.8, -263.85, -.3], ['eunuch', 1, -112.9, -263.85, .4], ['eunuch', 1, 88.4, -368, .6], ['eunuch', 0, -229, -187, .2, 1.4], ['eunuch', 0, 329.4, -384.5, 1.2], ['eunuch', 1, 9.6, -346, -1.2, 3],
  ['maid', 0, -91.2, -421.6, .6], ['maid', 1, -90.4, -420.7, -2.5], ['maid', 1, 98.7, -374.2, -1.0], ['maid', 0, 99.5, -374.9, 2.1], ['maid', 0, 141.2, -309.6, .4], ['maid', 1, 61.95, -473.96, -.6], ['maid', 0, 61.42, -473.07, 2.1], ['maid', 1, -41, -455.4, .9], ['maid', 0, -211.0, -172.5, -.9], ['maid', 1, 262.4, -497.4, .8],
  // 候值的官員
  ['offic', 0, -82.0, -193.0, 1.0], ['offic', 1, -80.8, -193.9, -2.1], ['offic', 0, -21.0, 336.0, .8], ['offic', 1, -19.9, 337.1, -2.5], ['offic', 0, -18.8, 335.7, -1.3], ['offic', 1, 200.6, 226.0, -.6], ['offic', 0, 199.7, 227.2, 2.6], ['offic', 0, 36.0, 282.0, 1.9], ['offic', 1, 37.2, 282.4, -1.5], ['offic', 0, 41, 606, 1.4], ['offic', 1, 42.3, 606.6, -1.9], ['offic', 1, -38, 838, 1.0]
];
GG.Folk = class {
  constructor(scene, q, phys) {
    const m = new THREE.Matrix4(), R = GG.rng(19), D = q.lod; this.g = new THREE.Group(); this.g.name = 'folk'; this.sets = {}; this.log = []; this.on = true; this.box = [];
    for (const k in CAST) { const s = this.sets[k] = GG.folkSet(k, k === 'offic' ? 'official' : k === 'sweep' ? 'eunuch' : k, CAST[k], q); for (const a of s.sets) for (const e of a) if (e.far) e.max = 150 * D; }
    for (const [k, v, x, z, rot, f] of POST) { const p = { x, z }, y = phys.ground(x, z, f || 0); if (y < -50) { this.log.push(k + ' ' + x + ',' + z + ' 水中'); continue; } phys.push(p, y); const d = Math.hypot(p.x - x, p.z - z); if (d > .05) this.log.push(`${k} ${x},${z} 移 ${d.toFixed(2)}`); if (d > 1.5) continue; const y1 = phys.ground(p.x, p.z, f || 0), s = (k === 'maid' ? .955 : 1) * (.97 + R() * .05); m.makeRotationY(rot + (R() - .5) * .06).scale(new THREE.Vector3(s, s, s)).setPosition(p.x, y1, p.z); this.sets[k].add(m.clone(), v, R); this.box.push([p.x - .26, p.z - .26, p.x + .26, p.z + .26, y1, y1 + 1.8]); }
    for (const k in this.sets) { const g = this.sets[k].build(); this.sets[k].g = g; this.g.add(g); } for (const b of this.box) phys.put('b', b, b[0] - .5, b[1] - .5, b[2] + .5, b[3] + .5); scene.add(this.g);
  }
  /* 雨雪與入夜後，灑掃的人和宮女先回屋 */
  update(p, idle) { this.g.visible = this.on; if (!this.on) return; for (const k in this.sets) { const s = this.sets[k]; s.g.visible = k === 'guard' || !idle; if (s.g.visible) s.update(p, 1); } }
};
})();
