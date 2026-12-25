/* 紫禁城 · survey：考證表。逐座對照衛星影像與故宮博物院官網的描述、照片，
   更正瓦色、屋頂、間數、朝向，去掉現代房舍，並提供環廊、抱廈、琉璃花牆等建構器 */
(function () {
'use strict';
const GG = window.GG, C = GG.C, lerp = GG.lerp, PI = Math.PI, AT = GG.AT, W3 = [255, 255, 255], E = GG.build = GG.build || {}, DATA = window.GG_DATA;
const uvOf = n => AT[n].uv, H = (B, s) => { const v = s.face === 'e' || s.face === 'w'; GG.occupy(s.x, s.z, (v ? s.D : s.W) + 5, (v ? s.W : s.D) + 5); return GG.hall(B, s); };
const ROW = {}, ids = s => String(s).split(/[ ,]+/).flatMap(t => { const m = t.match(/^(\d+)-(\d+)$/); if (!m) return t ? [+t] : []; const r = []; for (let i = +m[1]; i <= +m[2]; i++) r.push(i); return r; });
const S = (s, o) => { for (const i of ids(s)) ROW[i] = Object.assign(ROW[i] || {}, o); };
GG.SURVEY = ROW;
/* t：瓦色＋剪邊（Y 黃 G 綠 X 灰 N 藍 E 翠 C 孔雀藍 K 黑）；r：屋頂；n：間數；two：兩層；gal：遊廊；bao：抱廈；o：直接覆寫 */

/* ---- 不存在或屬現代的房舍 ---- */
S('5 67 372 373 682 683 801 804 824-828 840 841 847 859 861-869 910-912 914 934 133-137', { drop: 1 });
/* 另行手工搭建 */
S('27 28 35 122 186-198 213-216 222-234 354 365-370 604 605 788 845 846', { drop: 1 });

/* ---- 外東路與東南 ---- */
S('0-4 6-10 24 26 29-33 858', { t: 'Y' }); S('106 109 85-88 91 830 831 839 123 127 11-13 809 810 829 802 803 156-167', { t: 'X' });
S('0', { r: 'gb', n: 10, o: { wall: 'brick', front: 'q', back: 'q', porch: 0 } }); S('1', { r: 'gb', n: 5, o: { wall: 'brick', front: 'qqd', porch: 0 } });
S('3 4 7', { r: 'gb', n: 11, o: { wall: 'brick', front: 'qqqd', back: 'q', porch: 0, h: 5.4 } }); S('2 6', { r: 'gb', o: { wall: 'brick', front: 'qd', porch: 0 } });
S('10', { r: 'gb', n: 3 }); S('8 9', { r: 'gb', n: 3 }); S('26', { r: 'gb', n: 5 }); S('156-167', { n: 3 }); S('858', { x: 245.3, z: 203.4, w: 6.7, d: 18, f: 'w' }); S('121', { t: 'X' });
S('84', { r: 'xieshan', n: 7, o: { major: 1, d3: 0, around: 2.2, front: 'ddd', back: 'ddd', side: 'd', h: 5, dg: .5, plaque: '箭亭', beasts: 5 } });
/* 南三所：綠琉璃，後院與耳房灰瓦 */
S('102 113 119 719-726 727 728 729-735 736 737 738-742 743-749 752-759 760-766 768 769 771-776 760', { t: 'G' }); S('114 118 153-155 780 111 805 112 105 120 777-779 781 782 751 767 770 750', { t: 'X' }); S('102', { n: 3, gate: 1 });
S('752 768 119', { r: 'gb', n: 3 }); S('754 732 772 113 727 728', { r: 'gb', n: 5, two: 0 });
/* 齋宮、毓慶宮、東六宮 */
S('272 789', { r: 'xieshan', n: 5, noble: 1 }); S('273', { r: 'gb', n: 5 }); S('271', { r: 'xieshan', n: 7, noble: 1 }); S('270', { w: 28, d: 15.4, z: -259, n: 5, r: 'xieshan', noble: 1, bao: { n: 3, W: 18, D: 4.6 } });
S('458', { w: 27, d: 13.4, z: -383, n: 5, bao: { n: 3, W: 17.6, D: 4.4 } }); S('462', { r: 'wudian', n: 3 }); S('470 476 479', { n: 5 }); S('467', { r: 'xieshan', n: 5, noble: 1 }); S('460 478 486 885', { r: 'gb', n: 5 }); S('448', { n: 5 }); S('449 450', { r: 'xieshan' });
/* 寧壽全宮 */
S('199-204 695 705 706 701 702 206 207 208', { t: 'Y' }); S('411', { t: 'YN' }); S('412 418 927 928 947 398', { t: 'YG' }); S('415-417 419 787 791 793 948 397 815 817 400', { t: 'GY' }); S('408 409', { t: 'YG' }); S('404 405 842 843', { t: 'GY' }); S('405', { t: 'YG' }); S('420 413 414', { t: 'Y' }); S('399 401-403 406', { t: 'Y' }); S('407', { t: 'GY' });
S('407', { r: 'rolls', n: 5, noble: 1, o: { m: 5, ro: { n: 3, xie: 1 }, base: .9, rise: 2.5, porch: 0, sideCols: 1, front: 'wd', back: 'wd', side: 'w', plaque: '景福宮' } });
S('408', { r: 'juanxie', n: 7, two: 1 }); S('409', { r: 'juanxie', n: 3, two: 1 }); S('421', { r: 'juanxie', n: 7, two: 1 }); S('795', { w: 9, d: 13, gal: 1, f: 'e' });
S('794', { d: 11, r: 'xieshan', n: 7, noble: 1, bao: { n: 5, W: 24, D: 5 }, bau: { n: 3, W: 14, D: 4.4 } }); S('423', { d: 15.4, z: -390, r: 'xieshan', n: 7, noble: 1, bao: { n: 3, W: 17, D: 5.4 } });
S('418', { r: 'juanxie', n: 5, o: { open: 1, around: 1.5, front: 'o', back: 'o', side: 'o' } }); S('927', { r: 'jp', n: 3 }); S('928', { r: 'jp', n: 3 }); S('417', { r: 'juanxie', n: 5 }); S('419', { r: 'juanxie', n: 5, two: 1 }); S('420', { r: 'juanxie', n: 3 }); S('947', { r: 'juanxie', n: 5, two: 1 }); S('412', { r: 'juanxie', n: 3 }); S('413 414', { r: 'juanxie', two: 1 }); S('948', { r: 'jp', n: 9 }); S('793', { r: 'juanxie', n: 3, two: 1 }); S('792', { drop: 1 }); S('398', { r: 'juanxie', n: 5, two: 1 }); S('397', { r: 'juanxie', n: 7, two: 1 }); S('815 817', { r: 'jp', two: 1 }); S('400 405', { r: 'jp', n: 5 }); S('404', { r: 'jp', n: 5 });
S('816 818 819 922-926 929-931 935 937-944 428-430 716 717', { gal: 1 }); S('945', { drop: 1 });

/* ---- 外西路與西南 ---- */
S('52 53 55 796-800 812-814 281-283', { t: 'Y', two: 0, noble: 1, nm: '', r: 'xieshan', o: { dbl: null, h: 8.2, front: 'w', back: 'w', side: 'w', porch: 0, dg: .4, major: 0 } });
S('248-261 916-918 238-247 235 237 146-148 848 68 70-78 849-852 49 50 138-142 145 128-130 16-21 149-152 872-875 287-300 302-309 606 607 616', { t: 'X' }); S('236 69 79 80 66 15 284 285 40 41 39 54', { t: 'Y' }); S('14', { r: 'xieshan', n: 5, noble: 1 }); S('37', { nm: '煥章殿', r: 'gb', n: 7 }); S('25 603 36', { r: 'gb', n: 7 });
S('374', { r: 'wudian', n: 5 }); S('375 376', { r: 'gb', n: 3 }); S('363 364', { r: 'rolls', n: 5, o: { ro: { n: 2 }, m: 2, rise: 2.3 } }); S('355', { r: 'xieshan', n: 5, noble: 1 }); S('356', { gate: 0, r: 'xieshan', n: 5, noble: 1, plaque: '春禧殿' });
S('56', { d: 13, z: -112.8, r: 'xieshan', n: 5, noble: 1, bao: { n: 3, W: 16, D: 5.4 } }); S('81', { t: 'GY', r: 'juanxie', n: 5, two: 1 }); S('82 83', { t: 'GY', r: 'juanxie', n: 7, two: 1 }); S('151 152', { r: 'rolls', n: 3, o: { ro: { n: 3 }, m: 3, rise: 1.0 } });
S('385 390 625 377 378 630', { t: 'GY' }); S('392 393 833-837', { gal: 1 }); S('219', { r: 'xieshan', n: 5, noble: 1 }); S('220', { nm: '', r: 'xieshan', n: 5, noble: 1 }); S('217 218', { r: 'gb', n: 3, noble: 0 }); S('385', { r: 'jp', n: 9 }); S('390', { r: 'juanxie', n: 7, two: 1 }); S('625', { r: 'rolls', n: 5, o: { ro: { n: 3, xie: 1 }, m: 5, rise: 2.3, front: 'wd', back: 'wd', side: 'w', plaque: '靜怡軒' }, bao: { n: 3, W: 10.6, D: 2.8 } });
S('391', { t: 'YN', nm: '延春閣', w: 18, comp: 0 }); S('388 389', { t: 'YG', r: 'juanxie', n: 3 }); S('387', { t: 'G', pav: 1, o: { dbl: { d: .9, h: 5.0, dg: .3, sH: 1.1 } } }); S('381', { r: 'cuanjian', pav: 1 }); S('382', { r: 'xieshan', n: 3, noble: 1 }); S('630', { r: 'juanxie', n: 3, two: 1 }); S('384', { r: 'xieshan', n: 5, noble: 1 });
S('511 488 521', { r: 'gb', n: 5, noble: 0 }); S('516 505 525 487 497', { n: 5 }); S('531', { r: 'wudian', n: 3 }); S('532 527 498', { r: 'gb', n: 5 }); S('555', { r: 'gb', n: 5, noble: 0, bao: { n: 3, W: 11, D: 3.6 } }); S('554', { r: 'gb', n: 5, noble: 0, bao: { n: 3, W: 11.6, D: 3.8 } }); S('556', { r: 'gb', n: 5 }); S('919', { f: 'n', r: 'jp', n: 3, o: { open: 1, front: 'o', back: 'o', side: 'o', plaque: '' } });
S('353 351', { r: 'gb', n: 5 }); S('560', { nm: '金昭玉粹', comp: 0, r: 'gb', n: 5 }); S('561', { nm: '漱芳齋', comp: 0, f: 's', d: 7, z: -503.6, r: 'xieshan', n: 5, noble: 0, o: { plaque: '漱芳齋' } }); S('562', { f: 'e', w: 6.6, d: 7.4, z: -508.6, r: 'gb', n: 3, o: { eL: 1, eR: 1, side: 'none', front: 'w', back: 'w' } }); S('641 642 643', { gal: 1 });
S('559', { nm: '', comp: 0, gate: 0, pav: 1, f: 'n', w: 11.4, d: 11.4, z: -487.6, o: { n: 3, m: 3, W: 8.6, D: 8.6, h: 3.9, roof: 'juanxie', rise: 2.5, dbl: { d: 1.5, h: 6.8, dg: .3, sH: 1.2 }, ro: {}, ov: 1.3, base: 1.0, rail: 0, col: 0x2f6a4c, beasts: 3, tile: 'Y' } }); S('558', { nm: '', comp: 0, r: 'jp', n: 5, f: 'n', z: -479.4 });

/* ---- 名稱：館舍、編號改回舊稱或不題 ---- */
const RN = { '梚章殿': '煥章殿', '清代年鑑': '國史館', '武備館': '箭亭', '擒藻堂': '摛藻堂', '金銀器館': '', '珍寶館': '', '鐘錶館': '', '廣播室': '', '公共廁所': '', '膳房': '御膳房' };
const fix = n => { const k = n.replace(/\d+$/, ''); return k in RN ? RN[k] : /^(平房|房子|小房|城樓|後殿)$/.test(k) ? '' : n; };
if (DATA) { for (const r of DATA.b) if (r[0] && !r._f) r[0] = fix(r[0]); DATA.named = DATA.named.map(r => { const q = r.slice(); q[0] = fix(q[0]); return q; }).filter(r => r[0]); }

/* 底圖缺漏的房舍 */
const ADD = (r, o) => { if (DATA) { S(DATA.b.length, o || {}); DATA.b.push(r); } };
ADD(['', 150.3, -349, 23, 15.6, 's', 5, 0], { t: 'Y', r: 'gb', n: 5 }); ADD(['大庖井', 236.9, 213, 5.4, 5.4, 'w', 4, 0], { t: 'Y', pav: 1, r: 'cuanjian' });
/* 瓦色：考證表為先，其餘依區域 */
GG.rowTile = i => { const R = ROW[i], r = DATA.b[i], x = r[1], z = r[2], nm = r[0].replace(/\d+$/, ''); if (R && R.t) return [R.t[0], R.t[1]];
  if (x > 236 && x < 330 && z > -125 && z < -15) return ['G']; const far = Math.abs(x) > 322 && !(x > 322 && z < -150 && z > -520 && x < 346) || (z > 40 && Math.abs(x) > 120 && !/殿|門|閣|堂|齋|房$/.test(nm) && !(x > 140 && x < 232 && z < 250) && !(x < -180 && x > -262 && z > 150)) || z < -530; return [far ? 'X' : 'Y']; };
S('600', { d: 9.6, z: -514.6, r: 'gb', n: 5 }); S('602', { d: 9.4, z: -514.2, r: 'gb', n: 5 }); S('601', { d: 10.6, z: -516, r: 'juanxie', n: 3, two: 1, o: { gz: 'Y', h: 3.9, dbl: { d: .8, h: 8.2, dg: .32, sH: 1.1, win: 1, bal: .6 } } }); S('650 651', { pav: 1, r: 'cuanjian', o: { ro: { check: ['Y', 'G', 'B'], fin: 1.0, sides: 4 } } }); S('649 653 654', { drop: 1 }); S('644', { t: 'Y' });
/* ---- 位置複核：模型俯視圖與衛星影像逐棟配準，再以肉眼判讀 ---- */
S(15, { x: -210.5, z: 343.3, w: 158, d: 16.5 }); S(17, { z: 331.1 }); S(18, { x: -227.5, w: 116 }); S(20, { z: 378.3 }); S(21, { z: 378.8 }); S(23, { z: 374.9 }); S(29, { x: 231.1, w: 23.4 }); S(36, { x: -189.3, z: 224.2 }); S(38, { x: -247.3, z: 176.2 }); S(40, { x: -188.8, z: 199.5 }); S(43, { x: -274.3, z: 118.7 }); S(46, { x: -205.8, z: 117.6, w: 42.5, d: 9.6 }); S(48, { x: -163, z: 69, w: 20, d: 6.2 }); S(50, { z: 41.5 }); S(54, { x: -260.6, z: 160.9, w: 8, d: 7.2 }); S(58, { x: -311.8, z: -46.8 }); S(69, { z: -94.9, d: 14.2 }); S(70, { x: -171.6, z: -75.9 }); S(75, { x: -171.7, z: -44 }); S(77, { x: -150.7, z: -1 }); S(90, { z: 118.1 }); S(91, { x: 227, z: 130.6 }); S(92, { x: 242.5, z: 140.6 }); S(119, { z: -41.6 }); S(144, { x: -195.5, z: 130.4, w: 23, d: 14.6 }); S(148, { x: -183.7, w: 18.5 }); S(155, { z: -117.9 }); S(158, { x: 347.7, z: -186.5 }); S(160, { x: 347.7, z: -207.2 }); S(166, { x: 245.6 }); S(169, { x: 336.7, z: -153.2 }); S(182, { z: -256.1 }); S(205, { x: 241.7, z: -224.6 }); S(220, { z: -262.8 }); S(259, { x: -172.6, z: -280.2 }); S(260, { x: -170.6, z: -292.8 }); S(299, { x: -264.1, z: -544.7 }); S(305, { x: -273.4, z: -557.3, w: 14.6 }); S(307, { x: -171.6, z: -558.7 }); S(311, { x: -38.9, z: -544.5 }); S(327, { x: 353.1, w: 18.6 }); S(330, { x: 362.7, z: -438.1 }); S(332, { x: 363.1, z: -458.1 }); S(333, { z: -450.8 }); S(352, { x: -108.9, z: -293.4 }); S(353, { x: -86.2, z: -293 }); S(358, { x: -256.4, z: -325.8 }); S(364, { z: -407.3 }); S(371, { x: -276.1, z: -468 }); S(397, { x: 335.5, z: -355.9 }); S(398, { x: 335.3, z: -392.1, w: 20.2, d: 10 }); S(418, { x: 256.6, z: -386.2 }); S(422, { x: 294.2, z: -437.2 }); S(425, { d: 10.2 }); S(426, { x: 277.2, z: -369.5 }); S(431, { x: 217.3, z: -324.4 }); S(432, { x: 217.8, z: -350.8 }); S(447, { x: 200.4, z: -407.1 }); S(451, { x: 129.7, z: -322.9 }); S(493, { x: -168.5, z: -343.3 }); S(602, { x: 54.1, z: -515.2 }); S(603, { z: 223.7 }); S(607, { x: -311.1, z: -538.6 }); S(617, { x: -65.7, z: -547.2, w: 16 }); S(630, { x: -225.5, z: -358 }); S(685, { x: -197, w: 20 }); S(695, { x: 340.1 }); S(706, { x: 340.6 }); S(708, { z: -328.9 }); S(710, { z: -318.1 }); S(752, { z: -41.7 }); S(768, { z: -41.6 }); S(794, { x: 295.2, z: -471.4 }); S(811, { x: 113, z: -147.7 }); S(849, { x: -197.5, z: -9.6, w: 16, d: 6.5 }); S(850, { x: -200.8, z: -32, w: 21.5, d: 35.5 }); S(851, { x: -165.2, z: -11.6 }); S(860, { z: -45 }); S(872, { z: 367.8, d: 19.5 }); S(895, { x: 113, z: -229.4 }); S(919, { x: -148.8, z: -359 });
S('875 391 411 428 413 414 64 65', { drop: 1 }); S('285 860', { t: 'X' }); S('860 54', { pav: 0, r: 'gb', n: 1 }); S('752 768 119', { r: 'xieshan', n: 3, noble: 1, o: { h: 3.9, dg: .3, beasts: 3 } }); // 南三所前殿為歇山
S('387', { x: -183, z: -461.2, w: 10.4, d: 10.4, t: 'VE', pav: 1, o: { h: 3.4, dbl: { d: 1.15, h: 6.1, dg: .3, sH: 1.35 }, base: .9, dg: .3 } }); // 惠風亭：重檐方亭，灰紫瓦綠剪邊
S('624', { x: -181.1, z: -518, w: 19.3, d: 5.8, t: 'YG', r: 'juanxie', n: 5, two: 1 }); S('386', { x: -197.7, z: -515.2, w: 8.6, d: 7.2, t: 'YG', r: 'juanxie', n: 3, two: 1 }); S('385', { x: -222.1, z: -513.6, w: 33, d: 10.6 }); S('632', { z: -512.5, d: 12, t: 'X' });
S('392', { x: -205.4, z: -503.2, w: 3.0, d: 12.2 }); S('393', { x: -225.2, z: -503.2, w: 3.0, d: 12.2 }); S('392 393', { t: 'YG' });
S('626', { x: -182.5, z: -478.5, w: 5.6, d: 4.4, t: 'GY', gate: 1, pav: 0, r: 'rolls', n: 1, o: { m: 2, ro: { n: 2 }, rise: 1.0, ov: .7, h: 3.1, base: .3, gov: .45, xuan: 1, porchB: 1.2, stairs: [] } }); // 垂花門
S('948', { x: 252.3, z: -513.9, w: 31, d: 10.2, o: { porch: 1.6 } }); S('921', { z: -515.4, d: 5 }); S('421', { z: -499.6, d: 12.4 }); S('622', { x: 255.6, z: -546.6, w: 13.6, d: 4.6 });
for (const [x, z, w, d, f, o] of [[-191.3, -487, 2.7, 16.6, 'e', 1], [-173.4, -487, 2.7, 16.6, 'w', 1], [-189.0, -478.3, 7.2, 2.7, 'n', 1], [-176, -478.3, 7.4, 2.7, 'n', 1], [-198.2, -496.1, 11.4, 2.6, 's', 1], [-230.2, -495.6, 5.4, 2.4, 's', 1]]) ADD(['', x, z, w, d, f, 3, 1], { t: 'YG', gal: o }); // 建福宮花園遊廊
for (const [x, z, w, d, f] of [[-217.8, 130.3, 21.5, 10.5, 's'], [-220.2, 123.3, 16.5, 6, 's'], [-204.3, -119.4, 10.4, 5, 's'], [-161.8, 75.6, 22.4, 6.4, 's'], [-165.4, 83, 15.4, 6.4, 's'], [-181.2, -534, 11.4, 5, 's'], [-225.3, -539.4, 5.2, 12.4, 'w'], [249.4, -539.2, 4.2, 10, 'w'], [255.2, -536.4, 6.6, 8.4, 's'], [268.6, -537.2, 7, 9.6, 's'], [278.8, -537.2, 8.8, 9.6, 's']]) ADD(['', x, z, w, d, f, 4, 0], { t: 'X' });
S('144', { d: 10.4 }); S('145', { z: 140.4, d: 8.8 }); S('685', { x: -195.8, w: 17.6 }); S('43', { x: -275.3, w: 24.6 }); S('795', { z: -488.8, d: 9 });
GG.NOWALL = new Set([98, 99, 100, 101, 216, 217, 218, 29, 30, 31, 49, 50, 51, 52, 66, 303, 304, 305, 332, 333, 442]); // 原為遊廊、重複或現代隔牆，不作牆
/* ---- 分格複核：全城切成 110 公尺一格，衛星與模型並排 ---- */
S('281-283 812-814', { t: 'X', r: 'gb', nm: '', noble: 0, n: 13, o: { dbl: null, wall: 'brick', front: 'q', back: 'q', side: 'b', porch: 0, h: 6.2, base: .3, rise: 3.6, ov: .6, major: 0, m: 4 } }); // 西城牆內的現代地庫：灰頂平緩
S('796 799', { t: 'Y', r: 'gb', nm: '', noble: 0, n: 11, o: { dbl: null, h: 7.2, front: 'w', back: 'w', side: 'none', porch: 0, dg: .4, rise: 6.4 } }); S(796, { z: -35, d: 62 }); S(799, { z: 111.6, d: 58 }); // 「工」字相連
S('52 53', { drop: 1 }); // 盝頂長庫，另建
S(286, { x: -330.8, z: -553.6, w: 22.4, d: 12.4, t: 'Y', n: 5 }); S(606, { x: -339.3, z: -538.4, w: 9.6, d: 5, t: 'X' }); S(304, { f: 's', x: -285.6, z: -557.4, w: 10.6, d: 9.6, t: 'X', comp: 0 }); S(300, { f: 's', x: -238, z: -557.4, w: 17.4, d: 10.6, t: 'X', comp: 0 }); S(288, { x: -356.2, z: -455.4, w: 22.4, d: 7.2 }); S(289, { x: -358.4, w: 19 }); S(665, { x: -307, z: -394, w: 8, d: 7.2 });
S(644, { x: -66, z: -491.7, w: 9, d: 10.6, r: 'gb', n: 3 }); S(34, { x: -304.3, w: 30, n: 7 }); S(131, { x: -339, w: 20, d: 8 }); S(132, { x: -338.5, z: 273.7, w: 21.5, d: 8 }); S(25, { z: 223 }); S(420, { x: 267.1, w: 9.8 }); S(2, { x: 252.6, z: 367.8, w: 32, d: 13 });
S(45, { x: -242, w: 29.6, z: 117.6, d: 9.6 }); S(143, { x: -243, w: 29, d: 10.4 }); S('44 855 783', { drop: 1 });
S('696 697 698', { z: 146.2 }); S('716 717', { t: 'G' });
for (const [x, z, w, d, f, t, n] of [[-303.7, -556.3, 9.4, 11.2, 's', 'X', 3], [-238.4, -545.8, 17.2, 13, 'e', 'X', 3], [-148.2, -558.8, 9.3, 8, 's', 'X', 3], [-311.6, -424.6, 6, 15, 'w', 'X', 4], [-307.5, -292.7, 13, 7, 's', 'X', 4], [-275, -292.7, 23, 7, 'n', 'X', 7], [-256.5, -282.9, 9, 16.4, 'e', 'X', 5], [-186.8, -282.9, 9, 16.4, 'w', 'X', 5], [-134.5, -201, 34, 4.4, 's', 'X', 9], [-311.5, -108.5, 6.5, 6.5, 'e', 'Y', 1], [-180, -103.2, 26, 4.2, 's', 'X', 7],
  [-315.5, 143.4, 20, 7, 's', 'X', 5], [-323.6, 155, 12, 5.6, 's', 'X', 3], [-323.6, 163, 12, 5.6, 's', 'X', 3], [-323.6, 171, 12, 5.6, 's', 'X', 3], [-322.3, 234.8, 5.5, 12, 'e', 'Y', 3], [-339.5, 227.6, 17, 5, 's', 'X', 5], [-356.9, 226.5, 6.9, 5.6, 's', 'Y', 1], [-355.6, 282.8, 9, 5, 's', 'Y', 1], [-233, 2.2, 5.2, 8.2, 's', 'Y', 1], [188.5, -75.6, 8, 34, 'w', 'X', 9], [-188.4, 38, 8.2, 29, 'e', 'X', 7], [-188.6, 65.4, 7, 26, 'e', 'X', 7], [-243.5, 35.4, 13, 10, 's', 'X', 3],
  [284.7, -515.5, 14.2, 4.8, 's', 'G', 4], [300.1, -515.5, 14.2, 4.8, 's', 'G', 4]]) ADD(['', x, z, w, d, f, n, 0], { t, r: t === 'X' && d < 8 || t === 'G' ? 'jp' : 'gb', n });
/* 宮牆：衛星影像上清楚可見而底圖缺漏或偏移的段落 */
if (DATA) {
  const s = DATA.s, mv = (l, f) => { for (const i of ids(l)) if (s[i]) f(s[i], i); }, setZ = (l, z) => mv(l, q => { q[1] = q[3] = z; });
  setZ('8 9 23-26 45 46', 146.2); mv('7', q => { q[3] = 146.2; }); mv('19', q => { q[1] = 146.2; }); mv('363 364', q => { q[1] > q[3] ? q[1] = 146.2 : q[3] = 146.2; }); // 南三所宮門前的橫牆
  setZ('33 34 27 221 222', -434.2); mv('32', q => { q[1] = -519.4; q[3] = -434.2; }); mv('68', q => { q[3] = -434.2; }); mv('28', q => { q[1] = -434.2; }); mv('69', q => { q[1] = -434.2; }); mv('220', q => { q[3] = -434.2; }); // 英華殿一區
  setZ('174', -297.4); setZ('330 331', 111.2); mv('331', q => { q[2] = -290.4; }); mv('55', q => { q[1] = q[3] = -125.4; }); mv('54', q => { q[1] = q[3] = -125.4; }); mv('443', q => { q[1] = -519.1; }); mv('330', q => { q[0] = Math.max(q[0], q[2]) + .2; });
  const HI = 'high'; mv('163-167 171-173 39 174-176 40 41 513 514 8 9 23-26 45 46 32', q => { q[4] = 6.2; q[5] = 1.25; }); mv('526-543', q => { q[4] = 7; q[5] = 1.9; }); mv('515-517 521 523-525 507-512', q => { q[4] = 6.6; q[5] = 1.6; });
  s.push([233.8, -349.8, 233.8, -519.1, 7, 1.9], [233.8, -519.1, 310.2, -519.1, 7, 1.9], [310.2, -519.1, 313.2, -519.1, 6, 1.2], [325.1, -519.1, 326.2, -519.1, 6, 1.2], [353.2, -519.1, 353.2, -157.2, 7.4, 2.3], [271.7, -446.2, 271.7, -396.2, 5, 1.1], [271.7, -387.6, 271.7, -379.2, 5, 1.1]); // 寧壽宮外牆與東筒子
  s.push([-306.4, -519.4, -317, -519.4, 6.2, 1.25], [-177.4, 111.4, -177.4, 149.4, 4.8, .85], [-177.4, 149.4, -185.8, 150.4, 4.8, .85], [-330.6, 149.4, -303.2, 149.4, 4.8, .85], [-327.8, 200, -327.4, 222, 4.8, .85], [-327.4, 222, -325.6, 228.6, 4.8, .85]);
  for (const g of DATA.g) { if (g[0] === '貞順門') g[2] = -519.1; } DATA.g = DATA.g.filter(g => !/英華/.test(g[0])); // 英華殿二門另建
  { const w3 = DATA.w[3]; if (w3 && w3[0] === -248) w3[0] = -247; }
  /* 內金水河西段：自西北城根入，沿西城牆內側南流，折至武英殿西 */
  const C0 = GG.WESTRIVER = [[-296, -560.6, 1.5], [-296, -553.4, 1.9], [-298.4, -548.9, 1.9], [-302.6, -547.3, 1.8], [-306.6, -545.2, 1.8], [-306.4, -541, 1.8], [-305, -537.2, 1.8], [-307.6, -533.9, 1.8], [-313, -532.9, 1.8], [-320, -533.6, 1.8], [-326.4, -531, 1.8], [-330.8, -526.2, 1.8], [-332.9, -520, 1.8], [-333.1, -510, 1.8], [-332.4, -480, 1.8], [-331.3, -448, 1.8], [-331.3, -302, 1.8], [-331.3, -200, 1.8], [-331.5, -100, 1.8], [-332, -60, 1.8], [-332, 4, 1.7], [-331.2, 12.6, 1.6], [-328.4, 18.4, 1.6], [-323.5, 20.7, 1.6], [-306, 20.8, 1.7], [-301.2, 22.3, 1.8], [-299.3, 26.6, 1.9], [-299.2, 60, 2], [-299.1, 126, 2], [-297.2, 131, 1.9], [-291, 134.4, 1.8], [-283, 136.1, 1.8], [-277.6, 139.5, 1.9], [-275.2, 146, 2], [-274.6, 156, 2.1], [-274.3, 190, 2.1], [-274, 226, 2.1], [-272, 234, 2]];
  const nrm = i => { const a = C0[Math.max(0, i - 1)], b = C0[Math.min(C0.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, bank = k => C0.map((p, i) => { const n = nrm(i); return [+(p[0] + n[0] * p[2] * k).toFixed(2), +(p[1] + n[1] * p[2] * k).toFixed(2)]; });
  const W = DATA.water[8], j = W ? W.findIndex(p => p[0] === -264.8 && p[1] === 240.4) : -1; if (j >= 0) { const e = bank(1), w = bank(-1), east = e[10][0] > w[10][0] || e[20][0] > w[20][0] ? e : w, west = east === e ? w : e; W.splice(j + 1, 0, ...east.slice().reverse(), ...west); GG.WESTFROM = [j, j + 1 + 2 * C0.length]; }
  DATA.grass.push([0, 0, [[-337.4, -446], [-333.6, -446], [-333.8, -100], [-334.4, 6], [-337.8, 6]]], [0, 0, [[-329, -446], [-326.8, -446], [-327.4, 6], [-329.8, 6], [-329.2, -100]]], [0, 0, [[-322, 24.4], [-303.4, 24.4], [-303.2, 53], [-322, 53]]], [0, 0, [[-296, 18], [-192.8, 18], [-192.8, 26], [-296, 26]]], [0, 0, [[-296, 100], [-192.8, 100], [-192.8, 107.4], [-296, 107.4]]]);
  DATA.grass.push([0, 1, [[-45, -420], [-22, -420], [-22, -411], [-45, -411]]], [0, 1, [[24, -420], [44, -420], [44, -411], [24, -411]]]); // 坤寧宮後院花圃
  // 中正殿前抱廈、香雲亭、景祺閣另行搭建；其餘依影像補入
  S('384', { bao: { n: 3, W: 7.6, D: 4, o: { roof: 'xieshan', rise: 2.3, chiS: .7 } } }); S('381 421', { drop: 1 }); S('715', { t: 'G' });
  for (const [x, z, w, d, f, n, t] of [[349, -106, 16.5, 8, 's', 5, 'X'], [349, -94.6, 16.5, 7, 's', 5, 'X'], [338.9, -101, 3.9, 17.5, 'e', 5, 'X'], [221, -48.8, 11.5, 6, 's', 3, 'Y'], [243.8, 68.2, 10.5, 8.6, 's', 3, 'X'], [241, 81.6, 8, 6, 's', 3, 'X'], [364, -379.5, 4.8, 23, 'w', 7, 'X'], [321, -420.4, 8, 6.4, 's', 2, 'Y']]) ADD(['', x, z, w, d, f, n, 0], { t, r: 'gb', n });
  DATA.s[506] = [275, 53.9, 292.7, 53.9, 5.2, 1.5, 'G']; // 南三所照壁
  const T = (x, z, r, e) => DATA.grove.push(x, z, Math.round(r * 2) * 2 + (e ? 1 : 0)); for (let i = 0; i < 17; i++) { T(-292 + i * 6.1, 22, 2.6 + (i * 7 % 5) * .25, i % 3 === 0); T(-292 + i * 6.1, 103.6, 2.8 + (i * 5 % 4) * .3, i % 4 === 1); } for (let i = 0; i < 9; i++) T(-294, 32 + i * 8, 2.6 + (i * 3 % 4) * .3, i & 1); for (const [x, z] of [[-318, 30], [-311, 34], [-305.6, 29], [-316, 42], [-308, 45], [-320, 50]]) T(x, z, 3.2, z > 40);
}

/* ---------- 建構器 ---------- */
const OPP = { s: 'n', n: 's', e: 'w', w: 'e' }, ROT = { s: 0, e: PI / 2, n: PI, w: -PI / 2 };
/* 抱廈：接在正殿一側；q＝{side,n,W,D,r,…}；屋面後坡沒入正殿，成一道天溝 */
E.porch = function (B, s, q) {
  const sg = q.side === 'n' ? -1 : 1, a = ROT[s.face || 's'], dz = sg * (s.D / 2 + q.D / 2), x = s.x + (q.dx || 0) * Math.cos(a) + dz * Math.sin(a), z = s.z - (q.dx || 0) * Math.sin(a) + dz * Math.cos(a), ov = q.ov || Math.min(s.ov, 1.5), h = q.h || s.h, face = sg > 0 ? s.face || 's' : OPP[s.face || 's'];
  return H(B, Object.assign({ x, z, y: s.y, face, W: q.W, D: q.D, n: q.n, m: 1, h, base: s.base, be: s.be, ov, r: s.r * .92, dg: s.dg, d3: s.d3, major: s.major, beam: s.beam, roof: 'juanpeng', rise: (q.D / 2 + ov) * .62, tile: s.tile, trim: s.trim, gov: .55, xuan: 1, front: 'none', back: 'none', side: 'none', open: 1, beasts: 3, sp: s.sp, lanterns: false, stairs: q.steps === undefined ? [['s', 0, Math.min(q.W * .42, 6)]] : q.steps, lite: s.lite }, q.o));
};
/* 轉角廊房：corner 'sw|se|ne|nw' 為外角方位 */
E.corner = function (B, x, z, corner, D, s) { return H(B, Object.assign({}, s, { x, z, face: { se: 's', ne: 'e', nw: 'n', sw: 'w' }[corner], W: D, D, n: 2, m: 2, roof: 'corner', front: 'b', back: 'none', side: 'b', eL: 1, porch: 0, porchB: 0, stairs: [], plaque: null })); };
/* 環廊：四面廊房（中線 x0,z0,x1,z1）；o.s/n/e/w 為各邊分段 [[起,迄],…]，省略者整邊；o.corner 'sw se ne nw' */
E.ring = function (B, o) {
  const { x0, z0, x1, z1, D } = o, cs = (o.corner || 'sw se ne nw').split(' '), h = D / 2, st = Object.assign({ ov: 1.2, h: 3.7, base: .8, be: .9, dg: .26, porch: 1.6, rise: (h + (o.ov || 1.2)) * .64, front: 'wdw', beam: 'XUAN' }, o.st), has = c => cs.indexOf(c) >= 0, bay = o.bay || 3.3;
  const side = (face, c, segs, a, b, ca, cb) => { for (const q of segs || [[a, b]]) { const p = Math.max(q[0], a + (has(ca) ? h : -h)), r = Math.min(q[1], b - (has(cb) ? h : -h)); if (r - p < 1.5) continue; E.gallery(B, { face, c, a: p, b: r, D, n: Math.max(1, Math.round((r - p) / bay)), join0: has(ca) && p < a + h + .1, join1: has(cb) && r > b - h - .1, stairs: q[2], s: st }); } };
  side('n', z1, o.s, x0, x1, 'sw', 'se'); side('s', z0, o.n, x0, x1, 'nw', 'ne'); side('e', x0, o.w, z0, z1, 'nw', 'sw'); side('w', x1, o.e, z0, z1, 'ne', 'se');
  for (const c of cs) E.corner(B, c[1] === 'w' ? x0 : x1, c[0] === 'n' ? z0 : z1, c, D, st);
};
/* 琉璃花牆欄板：折線 pts，立於 y；黃綠琉璃相間 */
E.lattice = function (B, pts, y, h) {
  h = h || 1.0; const G = C(0x2c7a50), Y = C(0xdd9a2c), Dk = C(0x1c4a34), m = C(0xe6e1d6);
  for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .3) continue; const c = B.world((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2); B.begin(c[0], c[2]); B.push().move((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2).rotY(Math.atan2(-(q[1] - p[1]), q[0] - p[0])); const X = L / 2, n = Math.max(1, Math.round(L / 1.55)), w = L / n;
    B.box('marble', -X, 0, -.19, X, .14, .19, m, { f: 'nsewt' }); B.box('glaze', -X, .14, -.10, X, h - .2, .10, Dk, { f: 'nsew' }); B.box('glaze', -X - .02, h - .2, -.17, X + .02, h - .06, .17, G, { f: 'nsewtb' }); B.box('glaze', -X - .02, h - .06, -.12, X + .02, h + .06, .12, Y, { f: 'nsewt' });
    for (let k = 0; k <= n; k++) { const x = -X + k * w; B.box('marble', x - .09, .14, -.16, x + .09, h - .2, .16, m, { f: 'nsew' }); }
    const ld = B.lod; B.lod = 1; B.lastKey = ''; for (let k = 0; k < n; k++) for (const s of [1, -1]) { const a = -X + k * w + .11, b = a + w - .22, cw = (b - a) / 5, ch = (h - .36) / 2; for (let u = 0; u < 5; u++) for (let v = 0; v < 2; v++) { const cx = a + (u + .5) * cw, cy = .15 + (v + .5) * ch, e = cw * .42, f = ch * .42, z = s * .125, col = (u + v) & 1 ? Y : G, P = [[cx - e, cy], [cx, cy - f], [cx + e, cy], [cx, cy + f]]; s > 0 ? B.quad('glaze', [P[0][0], P[0][1], z], [P[1][0], P[1][1], z], [P[2][0], P[2][1], z], [P[3][0], P[3][1], z], [0, 0, 1, 1], col) : B.quad('glaze', [P[2][0], P[2][1], z], [P[1][0], P[1][1], z], [P[0][0], P[0][1], z], [P[3][0], P[3][1], z], [0, 0, 1, 1], col); } } B.lod = ld; B.lastKey = '';
    GG.solid(B, -X, -.16, X, .16, 0, h + .1); B.pop(); }
};
/* 遊廊：開敞窄廊，坐凳欄杆 */
E.walkway = function (B, s) { return GG.hall(B, Object.assign({ m: 1, h: 2.7, base: .3, be: .3, dg: 0, r: .1, ov: .7, roof: 'juanpeng', open: 1, front: 'none', back: 'none', side: 'none', stairs: [], beam: 'SU', lite: 1, lanterns: false, gov: .3, xuan: 1 }, s)); };
/* 磨磚對縫拱券門（天一門） */
E.archGate = function (B, o) {
  const X = o.w / 2, Z = o.d / 2, ph = o.ph, ow = o.ow, hs = o.hs, y = o.y || 0, c = C(0xe9e5dc), bh = .42, dg = .4; B.begin(o.x, o.z); B.push().move(o.x, y, o.z).rotY(o.rot || 0);
  for (const s of [-1, 1]) { B.box('marble', s < 0 ? -X - .1 : ow / 2, 0, -Z - .1, s < 0 ? -ow / 2 : X + .1, .95, Z + .1, C(0xefece4), { f: 'nsewt' }); GG.solid(B, s < 0 ? -X : ow / 2, -Z, s < 0 ? -ow / 2 : X, Z, 0, ph); }
  for (const s of [0, 1]) { B.push().rotY(s * PI); GG.faceN(B, 'brick', -X, X, ph, [[0, ow, hs]], Z, c); B.box('marble', -ow / 2 - .32, 0, Z, -ow / 2, hs, Z + .06, C(0xefece4), { f: 'sew' }); B.box('marble', ow / 2, 0, Z, ow / 2 + .32, hs, Z + .06, C(0xefece4), { f: 'sew' }); B.pop(); }
  B.box('brick', -X, .95, -Z, X, ph, Z, c, { f: 'ew' }); GG.vault(B, 0, ow, hs, -Z, Z); GG.floor(B, -ow / 2, -Z, ow / 2, Z, .02); GG.gateLeaves(B, 0, ow, hs + ow * .22, -Z * .1);
  GG.sides(B, X * 2 + .08, Z * 2 + .08, (i, L, h) => { B.box('glaze', -L / 2, ph, h - .1, L / 2, ph + bh, h, C(0x2f8a68), { f: 'sbew' }); B.quad('atlas', [-L / 2, ph + bh, h], [L / 2, ph + bh, h], [L / 2 + .3, ph + bh + dg, h + .3], [-L / 2 - .3, ph + bh + dg, h + .3], uvOf('DOUGONG'), W3, .7); });
  GG.roof(B, { type: 'xieshan', ov: .9, A: X + .95, Z: Z + .95, H: 1.75, y: ph + bh + dg - .06, tile: 'Y', chi: .7, lift: .3, nu: 8, nv: 4, hw: .2, hh: .24, rh: .3, rw: .22, th: .2, soffit: .8, beasts: 3, sp: .2, bs: .22 }); if (o.plaque) GG.plaque(B, o.plaque, 0, ph + .1, Z + .42, .95, .2); B.pop(); GG.occupy(o.x, o.z, o.w + 2, o.d + 3);
};
/* 琉璃焚帛爐 */
E.burner = function (B, x, z, w) {
  w = w || 3.0; const h = w / 2, G = C(0x2f8a55), Y = C(0xe0a030); B.begin(x, z); B.push().move(x, 0, z); B.box('marble', -h - .35, 0, -h - .35, h + .35, .9, h + .35, C(0xefece4), { f: 'nsewt' }); B.box('glaze', -h, .9, -h, h, 3.1, h, C(0xc98a2a), { f: 'nsew' }); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('glaze', a * h - .1, .9, b * h - .1, a * h + .1, 3.1, b * h + .1, G, { f: 'nsew' });
  GG.sides(B, w, w, (i, L, d) => { B.box('glaze', -L / 2, 2.75, d, L / 2, 3.12, d + .06, G, { f: 'sbew' }); B.box('glaze', -.62, .9, d, .62, 2.35, d + .05, G, { f: 'stew' }); B.box('paint', -.44, .92, d + .05, .44, 2.15, d + .06, i ? C(0x8e6a24) : C(0x15110e), { f: 's' }); B.quad('atlas', [-L / 2, 3.1, d + .02], [L / 2, 3.1, d + .02], [L / 2 + .2, 3.42, d + .22], [-L / 2 - .2, 3.42, d + .22], uvOf('DOUGONG'), W3, .7); });
  GG.roof(B, { type: 'xieshan', ov: .6, A: h + .75, Z: h + .75, H: 1.5, y: 3.38, tile: 'Y', chi: .5, lift: .26, nu: 8, nv: 4, hw: .16, hh: .2, rh: .26, rw: .2, th: .16, soffit: .6 }); GG.solid(B, -h - .3, -h - .3, h + .3, h + .3, 0, 5); B.pop(); GG.occupy(x, z, w + 2, w + 2);
};
/* 平座木欄杆：樓閣上層四周 */
E.balcony = function (B, W, D, y, o) {
  o = o || {}; const e = o.e === undefined ? .8 : o.e, h = o.h || .92, R = C(o.col || 0x93301f), X = W / 2 + e, Z = D / 2 + e; if (o.deck !== false) B.box('paint', -X, y - .16, -Z, X, y, Z, C(0x5a2a1c), { f: 'nsewtb', sky: .7 });
  GG.sides(B, 2 * X - .12, 2 * Z - .12, (i, L, hd) => { if (o.f && o.f.indexOf(i) < 0) return; const gp = o.gap && o.gap[0] === i ? o.gap[1] : 0, n = Math.max(2, Math.round(L / 1.9)), w = L / n; for (const [a, b, t] of [[h - .09, h, .05], [h - .32, h - .26, .03], [.1, .17, .035]]) for (const [p, q] of gp ? [[-L / 2, -gp], [gp, L / 2]] : [[-L / 2, L / 2]]) B.box('paint', p, y + a, hd - t, q, y + b, hd + t, R, { f: gp ? 'nstbew' : 'nstb' }); for (let k = i < 2 ? 0 : 1; k <= n - (i < 2 ? 0 : 1); k++) { const x = -L / 2 + k * w; if (Math.abs(x) < gp + .1) continue; B.box('paint', x - .055, y, hd - .055, x + .055, y + h + .1, hd + .055, R, { f: 'nsewt' }); } if (gp) for (const x of [-gp, gp]) B.box('paint', x - .055, y, hd - .055, x + .055, y + h + .1, hd + .055, R, { f: 'nsewt' });
    const ld = B.lod; B.lod = 1; B.lastKey = ''; const m = Math.round(w / .19); for (let k = 0; k < n; k++) for (let j = 1; j < m; j++) { const x = -L / 2 + (k + j / m) * w; if (Math.abs(x) < gp) continue; B.box('paint', x - .014, y + .17, hd - .014, x + .014, y + h - .32, hd + .014, R, { f: 'nsew' }); } B.lod = ld; B.lastKey = ''; });
};
/* 平座：石壓面、琉璃掛檐板；o.m 為其下暗層牆 [寬,深,底高]，o.win 開矮窗 */
E.pingzuo = function (B, x, z, y, W, D, o) {
  o = o || {}; const h = o.h || .7, G = C(o.g || 0x5f8a45), Yc = C(0xe0ac38), X = W / 2, Z = D / 2, wood = C(o.wood || 0x6b4a34); B.begin(x, z); B.push().move(x, y, z);
  B.box('marble', -X - .05, -.13, -Z - .05, X + .05, 0, Z + .05, C(0xcfcabc), { f: 'nsewtb', sky: .9 }); B.box('glaze', -X, -h, -Z, X, -.13, Z, G, { f: 'nsewb', sky: .8 });
  GG.sides(B, W, D, (i, L, d) => { for (const [a, b] of [[-h, -h + .07], [-.20, -.13]]) B.box('glaze', -L / 2, a, d, L / 2, b, d + .02, Yc, { f: 'stb' }); const n = Math.max(2, Math.round(L / .62)), w = L / n, c = (-h + .07 - .20) / 2, e = w * .40, f = (h - .27) * .42; for (let k = 0; k < n; k++) { const q = -L / 2 + (k + .5) * w; B.quad('glaze', [q - e, c, d + .015], [q, c - f, d + .015], [q + e, c, d + .015], [q, c + f, d + .015], [0, 0, 1, 1], Yc); }
    const ld = B.lod; B.lod = 1; B.lastKey = ''; for (let k = 0; k < n; k++) { const q = -L / 2 + (k + .5) * w; B.quad('glaze', [q - e * .55, c, d + .024], [q, c - f * .55, d + .024], [q + e * .55, c, d + .024], [q, c + f * .55, d + .024], [0, 0, 1, 1], G); for (const u of [-1, 1]) B.quad('glaze', [q + w / 2 * u - .05, c + .05, d + .016], [q + w / 2 * u - .05, c - .05, d + .016], [q + w / 2 * u + .05, c - .05, d + .016], [q + w / 2 * u + .05, c + .05, d + .016], [0, 0, 1, 1], Yc); } B.lod = ld; B.lastKey = ''; });
  if (o.m) { const [mw, md, yb] = o.m, a = yb - y, b = -h; B.box('paint', -mw / 2, a, -md / 2, mw / 2, b, md / 2, wood, { f: 'nsew', sky: .7 }); // 暗層
    GG.sides(B, mw, md, (i, L, d) => { const R = GG.mul(wood, .72), n = Math.max(3, Math.round(L / .95)), w = L / n, lo = Math.max(a, o.win === undefined ? b - .4 : o.win - y), hi = b - .12; if (hi - lo < .3) return;
      for (const [u, v, t] of [[lo - .10, lo, .05], [hi, hi + .10, .05]]) B.box('paint', -L / 2, u, d, L / 2, v, d + t, R, { f: 'stb' }); for (let k = 0; k <= n; k++) { const q = -L / 2 + k * w; B.box('paint', q - .05, lo, d, q + .05, hi, d + .04, R, { f: 'sew' }); }
      if (o.win !== undefined) for (let k = 0; k < n; k++) { const q = -L / 2 + (k + .5) * w; B.quad('paint', [q - w * .30, lo + .03, d + .006], [q + w * .30, lo + .03, d + .006], [q + w * .30, hi - .03, d + .006], [q - w * .30, hi - .03, d + .006], [0, 0, 1, 1], C(0x2c2622)); const ld = B.lod; B.lod = 1; B.lastKey = ''; for (let j = -2; j <= 2; j++) B.box('paint', q + j * w * .10 - .012, lo + .03, d + .004, q + j * w * .10 + .012, hi - .03, d + .028, R, { f: 'sew' }); B.lod = ld; B.lastKey = ''; } }); }
  B.pop();
};
/* 樓閣逐層疊起：T＝各層 {y,W,D,…H 參數,rail} */
E.tower = function (B, s, T) { T.forEach((t, i) => { const q = Object.assign({}, s, i ? { base: 0, platform: false, stairs: [], plaque: null, lanterns: false, columns: true } : {}, t); if (i) { GG.hall(B, q); if (t.rail) { B.begin(q.x, q.z); B.push().move(q.x, q.y, q.z).rotY(ROT[q.face || 's']); E.balcony(B, q.W, q.D, .02, { e: t.rail, deck: false, h: t.railH, col: t.railCol || (q.col ? 0x2f5f48 : undefined), gap: t.gap }); B.pop(); } } else H(B, q); }); };
/* 方樓（延春閣、符望閣）：下層周圍廊，上層收進並挑平座，四角攢尖黃瓦藍剪邊 */
E.lou = function (B, x, z, W, name, o) {
  o = o || {}; const b = o.base || .8, F2 = b + 8.7, w2 = W * .69;
  E.tower(B, { x, z, major: 1, d3: 0, sp: .3, tile: 'Y', trim: 'N', beasts: 5 }, [
    { W, D: W, n: 7, m: 7, y: 0, base: b, be: 1.3, around: 1.45, h: 4.25, dg: .42, ov: 1.6, r: .21, roof: 'skirt', rise: 2.6, ro: { d: 4.75, H: 2.6 }, front: 'wwd', back: 'wwd', side: 'w', stairs: [['s', 0, 4, {}], ['n', 0, 4, {}]], plaque: name, ps: 1.1 },
    { W: w2, D: w2, n: 5, m: 5, y: F2, around: 1.7, h: 2.85, dg: .36, ov: 1.55, r: .16, roof: 'cuanjian', rise: 4.9, ro: { fin: 2.4 }, front: 'w', back: 'w', side: 'w', rail: .001, railH: .82 }]);
  E.pingzuo(B, x, z, F2, w2 + 1.1, w2 + 1.1, { h: .78, m: [w2 - 1, w2 - 1, b + 6.4], wood: 0x5d6d72 });
};
E.H = H;
})();
