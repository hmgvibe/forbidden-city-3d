/* 紫禁城 · lang：介面繁簡切換。原文一律以繁體寫，顯示時逐字轉換；場景裡的匾額是文物樣式，不轉
   字表只收本作品用到的字，新增文字若出現新的繁體字，需補進 A、Z（兩串逐字對應） */
(function () {
'use strict';
const GG = window.GG = window.GG || {}, A = '時間帶邊進宮圓壇橋過牆環廣場塊頭綠僅這個樣門說與靈關長條軒兩層戲臺漢舉離須彌樓並廟攢圍讓覺壓聲為書額駟稱襯證內無誤續測繪據對沒來確認啟體復軸線寬給萬黃東側築樑義兒盡腳應貼隻貓齊龍騰雲裝發熱裡閱視聽處籠經權審資閣嬰單製標準擷舊毀廡還棗鑿紋徵寶璽採納國師議備設鳳後澤學騎車鋸檻儲儀欽寧養佈齋會現見風險擔禱屬開圖園鑾約噸繕實參觀華傳蟈遊覽賞複鸞執壽節從蠶緒災貞燒責務銀庫磚疊細種動頂廁規劃餘冊詔讀遠銜暉涼換蓋謹別錢諭寢連親館禮匯鍵擊協羣勢順眾紛紜幾專藍歲樹請紮紙輿張員飛適攏莊監將噴獨釘慶蔣篤滿魚島變選團彎獅曬陽釣軍機當鐘轉鋪壺藥結數電腦賣訪煙鶴鏡諦氣畫極醫綏麗聖們欄溝甕網統決饗質載錄蘊尋葉導問級潑補虛卻鳴緊閉聯試孫勳彈鑑頒壞鴻詞積貢屢勝輕難駕錶於緩則興恆悅敘諸蔭薩鈕撈寵愛縮調廠攬狀護捲題撫簡筆霧繚繞斂紹隊淵斷廈銅龜攝鑄臨獻樂曆勸課農習慣瓏遷運點韻針暢暫態異頁構簾夾較繡齡達橫檔敗懸歷臥雙階馬輪蘭溫鑰辦擴蓮諱減湧滌靄滾奧鐵瀾燁煥營爛記燈瓊瀆鎖盤搖桿講闕暈繼領嬪賀豐練麼廚祿穀獸紅擬純絳綢綺綿緞聳論飾蒼萊晉螢衛語渾綾鍋誠肅術闊豎贊闈隨躍趕輯顯瀏鰲爐顏陳錫鍾範陰闡隱靜預編譯頤顆轅廢魯', Z = '时间带边进宫圆坛桥过墙环广场块头绿仅这个样门说与灵关长条轩两层戏台汉举离须弥楼并庙攒围让觉压声为书额驷称衬证内无误续测绘据对没来确认启体复轴线宽给万黄东侧筑梁义儿尽脚应贴只猫齐龙腾云装发热里阅视听处笼经权审资阁婴单制标准撷旧毁庑还枣凿纹征宝玺采纳国师议备设凤后泽学骑车锯槛储仪钦宁养布斋会现见风险担祷属开图园銮约吨缮实参观华传蝈游览赏复鸾执寿节从蚕绪灾贞烧责务银库砖叠细种动顶厕规划余册诏读远衔晖凉换盖谨别钱谕寝连亲馆礼汇键击协群势顺众纷纭几专蓝岁树请扎纸舆张员飞适拢庄监将喷独钉庆蒋笃满鱼岛变选团弯狮晒阳钓军机当钟转铺壶药结数电脑卖访烟鹤镜谛气画极医绥丽圣们栏沟瓮网统决飨质载录蕴寻叶导问级泼补虚却鸣紧闭联试孙勋弹鉴颁坏鸿词积贡屡胜轻难驾表于缓则兴恒悦叙诸荫萨钮捞宠爱缩调厂揽状护卷题抚简笔雾缭绕敛绍队渊断厦铜龟摄铸临献乐历劝课农习惯珑迁运点韵针畅暂态异页构帘夹较绣龄达横档败悬历卧双阶马轮兰温钥办扩莲讳减涌涤霭滚奥铁澜烨焕营烂记灯琼渎锁盘摇杆讲阙晕继领嫔贺丰练么厨禄谷兽红拟纯绛绸绮绵缎耸论饰苍莱晋萤卫语浑绫锅诚肃术阔竖赞闱随跃赶辑显浏鳌炉颜陈锡钟范阴阐隐静预编译颐颗辕废鲁', M = new Map(), root = document.documentElement;
{ const z = [...Z]; [...A].forEach((c, i) => M.set(c, z[i])); }
/* 兩地用詞不同的，先換詞再換字 */
const W = [['螢幕', '屏幕'], ['滑鼠', '鼠标'], ['設定', '设置'], ['程式', '程序'], ['解析度', '分辨率'], ['顯示卡', '显卡'], ['空白鍵', '空格键'], ['介面', '界面'], ['預設', '默认'], ['裝置', '设备'], ['載入', '加载'], ['重新整理頁面', '刷新页面'], ['拖曳', '拖动'], ['硬體', '硬件'], ['瀏覽器', '浏览器'], ['支援', '支持']];
const memo = new Map(), KEEP = '名稱作述錄', PRE = '顯名土原編';
function conv(s) {
  let r = memo.get(s); if (r !== undefined) return r; let t = s; for (const [a, b] of W) if (t.includes(a)) t = t.split(a).join(b);
  const c = [...t]; r = c.map((x, i) => x === '著' ? (KEEP.includes(c[i + 1] || '。') || PRE.includes(c[i - 1] || '。') ? x : '着') : M.get(x) || x).join(''); if (memo.size > 4000) memo.clear(); memo.set(s, r); return r;
}
let hans = false; { let v = null; try { v = JSON.parse(localStorage.getItem('gugong.lang')); } catch (e) { /* 讀不到就看瀏覽器語言 */ } if (v !== 'hans' && v !== 'hant') v = /^zh($|-(cn|sg|my|hans))/i.test(navigator.language || '') ? 'hans' : 'hant'; hans = v === 'hans'; }
GG.tr = s => hans ? conv(s) : s; GG.isHans = () => hans;
/* 頁面文字：記住原文，之後新增或改動的也跟著轉 */
const src = new WeakMap(), ATTR = ['aria-label', 'title'], skip = e => !e || e.closest('script,style,[data-raw]');
function text(n) { if (skip(n.parentElement)) return; let o = src.get(n); if (!o || n.data !== o[1]) src.set(n, o = [n.data, n.data]); const v = GG.tr(o[0]); if (v !== n.data) { o[1] = v; n.data = v; } }
function attr(e, k) { if (!e.hasAttribute(k) || skip(e)) return; let m = src.get(e); if (!m) src.set(e, m = {}); const c = e.getAttribute(k); let o = m[k]; if (!o || c !== o[1]) o = m[k] = [c, c]; const v = GG.tr(o[0]); if (v !== c) { o[1] = v; e.setAttribute(k, v); } }
function walk(n) { if (n.nodeType === 3) return text(n); if (n.nodeType !== 1) return; for (const k of ATTR) attr(n, k); for (let c = n.firstChild; c; c = c.nextSibling) walk(c); }
new MutationObserver(L => { for (const m of L) { if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'characterData') text(m.target); else attr(m.target, m.attributeName); } }).observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
function mark() { root.lang = hans ? 'zh-Hans' : 'zh-Hant'; document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.lang === 'hans') === hans)); }
GG.setLang = h => { if (h === hans) return; hans = h; try { localStorage.setItem('gugong.lang', JSON.stringify(h ? 'hans' : 'hant')); } catch (e) { /* 無法保存時略過 */ } walk(root); mark(); if (GG.app && GG.app.map) GG.app.map.draw(); };
addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-lang]'); if (b) GG.setLang(b.dataset.lang === 'hans'); });
walk(root); mark(); document.addEventListener('DOMContentLoaded', mark);
})();
