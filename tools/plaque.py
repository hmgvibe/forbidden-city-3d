#!/usr/bin/env python3
"""匾額用字：漢字與滿文對音的筆畫外框，輸出 data/plaque.js。

漢字取自 Yuji Boku，缺字取自 LXGW WenKai TC；滿文以 Noto Sans Mongolian 排字（皆為 SIL OFL 1.1）。
用法：python3 tools/plaque.py 字型目錄 用字檔 [輸出檔]
字型目錄內為解開的 @fontsource 套件：yuji-boku、lxgw-wenkai-tc、noto-sans-mongolian；用字檔為一行純文字。
需要 fonttools、brotli、uharfbuzz。
"""
import sys, glob, json, os, tempfile
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

ROOT, CHARS = sys.argv[1], open(sys.argv[2], encoding='utf8').read().strip()
OUT = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(__file__), '..', 'data', 'plaque.js')

# 漢字 → 滿文對音（依《欽定清漢對音字式》的慣例）
SYL = {}
for part in """kiyan乾 gao高 gio九 lei雷 tan壇 ao奧 can闡 gu鼓 ming明 cing清 men門 gung宮 diyan殿 giyoo交 tai泰太 kun坤 ning寧凝 hūng弘 de德 si西錫 nuwan暖 yuwei月閱 hūwa華花 lung隆 fu福符撫敷 dzung宗
joo昭 žin仁 dung東 ži日 jing精靜 ging景敬 ho和 yūn雲運 tiyan天 i一意翊頤怡益宜義乙 kin欽勤 an安 ciyan千前 cio秋 ting亭 wan萬 cun春 ceng澄承成誠 žui瑞 feo浮 bi碧
ioi御玉育毓雨宇 sy四斯 šen神 ts'y祠慈 yang養陽 sing性星 jai齋 giyang絳 siowei雪 hiowan軒萱玄 šun順純 jen貞震 guwang光廣 fung奉風 siyan先 hūwang皇 gi極繼吉 šeo壽
ki祺啟 cang昌長暢 dze澤 da大 fo佛 tang堂 hūi徽暉慧惠 in音蔭 io右祐友 dzo左 sin心信 yan延燕衍演 g'o閣 wang望 lin臨琳麟 miyan綿 hi溪禊禧戲熙 lo螺樂 šang賞 hiyang香 guwan館
ju竹 kang康 teo頭 so所 el二 jung中鍾螽鐘 san三 su肅 dun惇 ben本 ti體 ing英嬰迎應 bei碑 pei配 leo樓 jeng正 šeng勝生 giyan建 cen辰 king慶 ban扮 ši是 fan梵 ts'ui粹翠萃
sui遂綏 cu初儲 gu古 cioi趣 tung同 šu書漱 fang房芳 hing興 doo道蹈 jy志祉趾之 yung永湧 sio秀 li麗 hiyan咸 žu如 wei位 cy摛 dzoo藻 yoo曜耀 giowan倦 dzun遵 nei內
siyang祥相 ts'ang蒼 liyan斂 boo保寶 lioi履 kiong瓊穹 yuwan苑元 giya嘉 be百 dzy子 gin近 cung崇重 nan南 hioi旭 žo若 han含 miyoo廟
jy陟 hao濠 pu濮 giyan間 hūwa畫 fang舫 tang塘 cin親 ts'an蠶 sio岫 cang廠 dziyoo椒 ši室""".split():
    k = next(i for i, c in enumerate(part) if ord(c) > 0x2E80)
    for c in part[k:]: SYL[c] = part[:k]

M = {'a':'ᠠ','e':'ᡝ','i':'ᡳ','o':'ᠣ','u':'ᡠ','ū':'ᡡ','n':'ᠨ','k':'ᡴ','g':'ᡤ','h':'ᡥ','b':'ᠪ','p':'ᡦ','s':'ᠰ','š':'ᡧ','t':'ᡨ','d':'ᡩ','l':'ᠯ','m':'ᠮ','c':'ᠴ','j':'ᠵ','y':'ᠶ','r':'ᡵ','f':'ᡶ','w':'ᠸ','ž':'ᡰ'}
def manchu(s):
    for a, b in (("ts'y", 'ᡮᡟ'), ('dzy', 'ᡯᡟ')):
        if s == a: return b
    if s == 'sy': return 'ᠰᡟ'
    if s == 'cy': return 'ᡱᡳ'
    if s == 'jy': return 'ᡷᡳ'
    r, i = '', 0
    while i < len(s):
        for a, b in (("ts'", 'ᡮ'), ("g'", 'ᡬ'), ('dz', 'ᡯ'), ('ng', 'ᠩ')):
            if s.startswith(a, i) and not (a == 'ng' and i + 2 < len(s)): r += b; i += len(a); break
        else: r += M[s[i]]; i += 1
    return r

def flat(rec, tol):
    """曲線展平後以 Douglas–Peucker 化簡，回傳輪廓清單"""
    C, cur = [], []
    def q(p0, p1, p2):
        n = max(2, min(10, int((abs(p0[0]-2*p1[0]+p2[0]) + abs(p0[1]-2*p1[1]+p2[1])) ** .5 / 3) + 1))
        for k in range(1, n + 1): t = k / n; cur.append(tuple((1-t)**2*a + 2*t*(1-t)*b + t*t*c for a, b, c in zip(p0, p1, p2)))
    def cb(p0, p1, p2, p3):
        n = 8
        for k in range(1, n + 1): t = k / n; cur.append(tuple((1-t)**3*a + 3*t*(1-t)**2*b + 3*t*t*(1-t)*c + t**3*d for a, b, c, d in zip(p0, p1, p2, p3)))
    for op, a in rec:
        if op == 'moveTo': cur = [a[0]]
        elif op == 'lineTo': cur.append(a[0])
        elif op == 'qCurveTo':
            P = list(a)
            if P[-1] is None: P = P[:-1]; st = tuple((x + y) / 2 for x, y in zip(P[-1], P[0])); cur = [st]; P.append(st)
            for k in range(len(P) - 1):
                e = P[-1] if k == len(P) - 2 else tuple((x + y) / 2 for x, y in zip(P[k], P[k+1])); q(cur[-1], P[k], e)
        elif op == 'curveTo': cb(cur[-1], *a)
        elif op in ('closePath', 'endPath'):
            if len(cur) > 2: C.append(cur)
            cur = []
    def rdp(P):
        if len(P) < 3: return P
        (ax, ay), (bx, by) = P[0], P[-1]; L = ((bx-ax)**2 + (by-ay)**2) ** .5; bi, bd = 0, -1
        for i in range(1, len(P) - 1):
            x, y = P[i]; d = abs((bx-ax)*(ay-y) - (ax-x)*(by-ay)) / L if L > 1e-6 else ((x-ax)**2 + (y-ay)**2) ** .5
            if d > bd: bi, bd = i, d
        return [P[0], P[-1]] if bd <= tol else rdp(P[:bi+1])[:-1] + rdp(P[bi:])
    R = []
    for P in C:
        h = len(P) // 2; Q = rdp(P[:h+1])[:-1] + rdp(P[h:] + [P[0]])[:-1]
        if len(Q) > 2: R.append(Q)
    return R

def enc(C, fx):
    """差分編碼：每輪廓一段，首點為絕對座標"""
    out = []
    for P in C:
        px = py = 0; s = []
        for p in P: x, y = fx(*p); x, y = round(x), round(y); s += [x - px, y - py]; px, py = x, y
        out.append(' '.join(map(str, s)))
    return '|'.join(out)

def cjk(pkg, weight, chars):
    want, out = set(map(ord, chars)), {}
    for f in sorted(glob.glob(f'{ROOT}/{pkg}/package/files/*-{weight}-normal.woff2')):
        if not want: break
        t = TTFont(f, lazy=True); cm = t.getBestCmap(); hit = want & set(cm)
        if not hit: continue
        gs, u = t.getGlyphSet(), t['head'].unitsPerEm
        for c in hit:
            pen = DecomposingRecordingPen(gs); g = gs[cm[c]]; g.draw(pen); k = 500 / u; out[chr(c)] = enc(flat(pen.value, u * .0036), lambda x, y: (x * k, (.88 * u - y) * k))
        want -= hit
    return out, ''.join(map(chr, want))

Z, miss = cjk('yuji-boku', '400', CHARS)
Z2, miss2 = cjk('lxgw-wenkai-tc', '700', miss) if miss else ({}, '')
Z.update(Z2)

src = [f for f in glob.glob(f'{ROOT}/noto-sans-mongolian/package/files/*.woff2') if 'mongolian-mongolian' in f][0]
t = TTFont(src); t.flavor = None; tmp = tempfile.NamedTemporaryFile(suffix='.ttf', delete=False).name; t.save(tmp)
font = hb.Font(hb.Face(hb.Blob.from_file_path(tmp))); gs, order = t.getGlyphSet(), t.getGlyphOrder(); W = {}
for s in sorted(set(SYL[c] for c in CHARS if c in SYL)):
    b = hb.Buffer(); b.add_str(manchu(s)); b.guess_segment_properties(); b.direction = 'ltr'; hb.shape(font, b, {}); x = 0; C = []
    for i, p in zip(b.glyph_infos, b.glyph_positions):
        pen = DecomposingRecordingPen(gs); gs[order[i.codepoint]].draw(pen); C += [[(X + x + p.x_offset, Y + p.y_offset) for X, Y in q] for q in flat(pen.value, 5)]; x += p.x_advance
    if '.notdef' in [order[i.codepoint] for i in b.glyph_infos]: print('缺字', s)
    W[s] = [round(x / 2), enc(C, lambda X, Y: (Y / 2, X / 2))]  # 順時針轉九十度：直書
os.unlink(tmp)
used = {c: SYL[c] for c in CHARS if c in SYL}
js = '/* 匾額用字外框，由 tools/plaque.py 產生。字型：Yuji Boku、LXGW WenKai TC、Noto Sans Mongolian（SIL OFL 1.1） */\nwindow.GG_PLQ=' + json.dumps({'z': Z, 'm': W, 's': used}, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(OUT, 'w', encoding='utf8').write(js)
print('漢字', len(Z), '補字', ''.join(Z2), '缺', miss2, '滿文', len(W), 'bytes', len(js.encode()))
