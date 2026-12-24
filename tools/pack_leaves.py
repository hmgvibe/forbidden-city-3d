#!/usr/bin/env python3
"""把 CC0 單葉掃描（ambientCG）排成枝葉圖集 data/leaves.js。

用法：python3 -I tools/pack_leaves.py <下載資料夾> [輸出檔]
2048² 分 4×4 格，由左上起：槐 槐 銀杏 枯枝／柏 柏 松 松／柳 枯柳 花 海棠葉／草 草 雜草 落葉。
第一張是顏色（除以平均色調，方便隨季節染色），第二張 r＝透明度、g b＝葉面法線。
"""
import sys, os, io, base64, json, math
from multiprocessing import Pool
import numpy as np
from PIL import Image

S = 1024          # 每格先畫 1024，再縮成 512
rnd = np.random.default_rng(7)
D = sys.argv[1]

def load(name):
    p = os.path.join(D, 'ac_' + name, name + '_1K-JPG_'); g = lambda k, m: np.asarray(Image.open(p + k + '.jpg').convert(m)).astype('f4') / 255
    return g('Color', 'RGB'), g('Opacity', 'L'), g('NormalGL', 'RGB')

def comps(a, mn):
    """在縮小的遮罩上找連通塊，回傳原尺寸邊框"""
    k = 4; h, w = a.shape[0] // k, a.shape[1] // k; m = a[:h * k, :w * k].reshape(h, k, w, k).max((1, 3)) > .3; lab = np.zeros((h, w), int); out = []; n = 0
    for y in range(h):
        for x in range(w):
            if m[y, x] and not lab[y, x]:
                n += 1; st = [(y, x)]; lab[y, x] = n; x0 = x1 = x; y0 = y1 = y; c = 0
                while st:
                    i, j = st.pop(); c += 1; x0 = min(x0, j); x1 = max(x1, j); y0 = min(y0, i); y1 = max(y1, i)
                    for di in (-1, 0, 1):
                        for dj in (-1, 0, 1):
                            q, r = i + di, j + dj
                            if 0 <= q < h and 0 <= r < w and m[q, r] and not lab[q, r]: lab[q, r] = n; st.append((q, r))
                if c > mn: out.append((max(0, x0 * k - 3), max(0, y0 * k - 3), min(a.shape[1], x1 * k + 7), min(a.shape[0], y1 * k + 7), n, k, lab))
    return out

def sprites(name, mn=60, sat=1.0, con=1.0):
    c, a, n = load(name); r = []
    for x0, y0, x1, y1, i, k, lab in comps(a, mn):
        L = np.kron((lab == i), np.ones((k, k), bool)); M = np.zeros(a.shape, bool); M[:L.shape[0], :L.shape[1]] = L; M |= np.roll(M, 2, 0) | np.roll(M, -2, 0) | np.roll(M, 2, 1) | np.roll(M, -2, 1)
        A = (a * M)[y0:y1, x0:x1]; C = c[y0:y1, x0:x1]; N = n[y0:y1, x0:x1] * 2 - 1; w = A > .6; mean = C[w].mean(0); q = C / mean; l = q.mean(-1, keepdims=True); q = l + (q - l) * sat; r.append((np.clip(.78 * (1 + (q - 1) * con), 0, 1), A, N[..., :2]))
    return r

def tf(sp, ang, sx, sy):
    """旋轉縮放一片葉：ang 逆時針弧度，原圖葉尖朝上；回傳新圖"""
    c, a, n = sp; h, w = a.shape; ca, sa = math.cos(ang), math.sin(ang); W = int(abs(w * sx * ca) + abs(h * sy * sa)) + 4; H = int(abs(w * sx * sa) + abs(h * sy * ca)) + 4
    # 輸出像素 → 來源像素
    M = (ca / sx, -sa / sx, w / 2 - (ca * W / 2 - sa * H / 2) / sx, sa / sy, ca / sy, h / 2 - (sa * W / 2 + ca * H / 2) / sy)
    f = lambda q: np.asarray(Image.fromarray(q.astype('f4'), 'F').transform((W, H), Image.AFFINE, M, Image.BICUBIC))
    pa = [f(c[..., i] * 1.) for i in range(3)]; al = np.clip(f(a), 0, 1); nx, ny = f(n[..., 0]), f(n[..., 1])
    return np.stack(pa, -1), al, np.stack([nx * ca - ny * sa, nx * sa + ny * ca], -1)

def blur(a, s):
    h, w = a.shape; fy = np.fft.fftfreq(h)[:, None]; fx = np.fft.rfftfreq(w)[None, :]; return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (fx ** 2 + fy ** 2)), s=(h, w))

class Cell:
    def __init__(s): s.c = np.zeros((S, S, 3), 'f4') + .5; s.a = np.zeros((S, S), 'f4'); s.n = np.zeros((S, S, 2), 'f4')
    def put(s, sp, x, y, ang=0., sx=1., sy=1., shade=1., tint=(1, 1, 1), tilt=(0, 0), nk=.7, ao=.5, anchor=(0., 0.)):
        """(x,y) 為葉的錨點（y 向下），anchor 以葉高為單位，(0,.5)＝葉柄"""
        c, a, n = tf(sp, ang, sx, sy); h0, w0 = sp[1].shape; ax, ay = anchor[0] * w0 * sx, anchor[1] * h0 * sy; ca, sa = math.cos(ang), math.sin(ang); x -= ax * ca + ay * sa; y -= -ax * sa + ay * ca
        h, w = a.shape; x0 = int(round(x - w / 2)); y0 = int(round(y - h / 2)); X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(S, x0 + w), min(S, y0 + h)
        if X1 <= X0 or Y1 <= Y0: return
        t = (slice(Y0, Y1), slice(X0, X1)); q = (slice(Y0 - y0, Y1 - y0), slice(X0 - x0, X1 - x0)); m = a[q][..., None]
        if ao:
            p = 14; g = (slice(max(0, Y0 - p), min(S, Y1 + p)), slice(max(0, X0 - p), min(S, X1 + p))); B = np.zeros((Y1 - Y0 + 4 * p, X1 - X0 + 4 * p), 'f4'); B[2 * p:2 * p + Y1 - Y0, 2 * p:2 * p + X1 - X0] = a[q]; B = np.clip(blur(B, 6), 0, 1); oy, ox = 2 * p - (Y0 - g[0].start), 2 * p - (X0 - g[1].start); s.c[g] *= (1 - ao * B[oy:oy + g[0].stop - g[0].start, ox:ox + g[1].stop - g[1].start])[..., None]
        s.c[t] = s.c[t] * (1 - m) + np.clip(c[q] * shade * np.array(tint), 0, 1) * m; s.n[t] = s.n[t] * (1 - m) + (n[q] * nk + np.array(tilt)) * m; s.a[t] = np.maximum(s.a[t], a[q])
    def line(s, pts, w0, w1, col, shade=1.):
        """粗細漸變的枝條，附圓柱法線"""
        P = np.array(pts, 'f4'); yy, xx = np.mgrid[0:S, 0:S].astype('f4'); best = np.full((S, S), 9e9, 'f4'); sd = np.zeros((S, S), 'f4'); nx = np.zeros((S, S), 'f4'); ny = np.zeros((S, S), 'f4'); L = len(P) - 1
        for i in range(L):
            a, b = P[i], P[i + 1]; x0, x1 = int(max(0, min(a[0], b[0]) - w0 - 3)), int(min(S, max(a[0], b[0]) + w0 + 4)); y0, y1 = int(max(0, min(a[1], b[1]) - w0 - 3)), int(min(S, max(a[1], b[1]) + w0 + 4))
            if x1 <= x0 or y1 <= y0: continue
            q = (slice(y0, y1), slice(x0, x1)); d = b - a; l2 = max(1e-6, float(d @ d)); t = np.clip(((xx[q] - a[0]) * d[0] + (yy[q] - a[1]) * d[1]) / l2, 0, 1); ex, ey = xx[q] - a[0] - d[0] * t, yy[q] - a[1] - d[1] * t; r = np.hypot(ex, ey); w = w0 + (w1 - w0) * (i + t) / L; e = r / w; k = e < best[q]; best[q] = np.where(k, e, best[q]); nx[q] = np.where(k, ex / np.maximum(w, .1), nx[q]); ny[q] = np.where(k, -ey / np.maximum(w, .1), ny[q])
        w = max(w0, w1); m = np.clip((1 - best) * w * .8 + .5, 0, 1)[..., None]; s.c = s.c * (1 - m) + np.clip(np.array(col) * shade * (1 - .35 * np.clip(best, 0, 1)[..., None]), 0, 1) * m; s.n = s.n * (1 - m) + np.clip(np.stack([nx, ny], -1), -1, 1) * .8 * m; s.a = np.maximum(s.a, m[..., 0])
    def out(s):
        # 顏色向外溢出，縮小後葉緣不發黑
        c, w = s.c * s.a[..., None], s.a.copy()
        for k in (3, 8, 24):
            b = np.stack([blur(c[..., i], k) for i in range(3)], -1); bw = blur(w, k); f = (w < .5) & (bw > 1e-4); c[f] = b[f] / bw[f][..., None]; w[f] = 1.
        c = np.where(w[..., None] > 0, c / np.maximum(w, 1e-3)[..., None], .5); r = lambda q: q.reshape(S // 2, 2, S // 2, 2, -1).mean((1, 3)); return r(np.clip(c, 0, 1)), r(s.a[..., None])[..., 0], r(np.clip(s.n, -1, 1))

def curve(x0, y0, ang, ln, bend, n=14):
    p = [(x0, y0)]; a = ang
    for i in range(n): a += bend / n; p.append((p[-1][0] + math.sin(a) * ln / n, p[-1][1] - math.cos(a) * ln / n))
    return p, [ang + bend * i / n for i in range(n + 1)]
U = lambda a, b: a + (b - a) * rnd.random()
WOOD = (.40, .33, .26)
hue = lambda k: (1 + U(-k, k) * 1.1, 1 + U(-k, k) * .5, 1 - U(-k, k) * .9)

def locust(sp, seed):
    """槐：羽狀複葉繞小枝"""
    C = Cell(); p, an = curve(500, 1010, U(-.1, .1), 800, U(-.25, .25)); C.line(p, 6, 2.5, WOOD); L = []
    for i in range(17):
        t = i / 16; k = int(1 + t * 13); L.append((U(0, 1), p[k], an[k] + (1 if i % 2 else -1) * U(.65, 1.65) * (1 - t * .6), t))
    for d, q, a, t in sorted(L, key=lambda e: e[0]):
        s = sp[rnd.integers(len(sp))]; k = U(370, 520) * (1 - .22 * t) / s[1].shape[0]; C.put(s, q[0], q[1], -a, k * U(.58, .74) * (1 if rnd.random() < .5 else -1), k, .42 + .64 * d, hue(.05), (U(-.5, .5), U(-.5, .5)), anchor=(0, .5))
    return C

def fan():
    """銀杏葉：扇形、中裂、放射葉脈"""
    n = 220; y, x = np.mgrid[0:n * 1.35, 0:n * 1.3].astype('f4'); cx, cy = n * .65, n * 1.0; dx, dy = x - cx, cy - y; r = np.hypot(dx, dy); a = np.arctan2(dx, dy); w = U(.98, 1.18); R = n * .82 * (1 - .10 * (a / w) ** 2) * (1 + .018 * np.sin(a * 23 + U(0, 6)) + .012 * np.sin(a * 41)); notch = np.exp(-(a / .05) ** 2) * U(.10, .42) * n * .8; ed = np.clip((R - notch - r) * .7, 0, 1) * np.clip((w - np.abs(a)) * r * .7 + (r < 10), 0, 1); st = np.clip(3.4 - np.abs(dx + dy * .04) , 0, 1) * (dy < 4) * (y < n * 1.33); v = .5 + .5 * np.sin(a * 78 + np.sin(r * .05)); l = .80 + .06 * v - .10 * np.exp(-r / 40) + .08 * (r / R) ** 6; c = np.stack([l, l, l * .96], -1); m = np.maximum(ed, st); nn = np.stack([np.cos(a) * np.cos(a * 78) * .22 + np.sin(a) * .3, -np.sin(a) * np.cos(a * 78) * .22 + .18], -1); return c.astype('f4'), m.astype('f4'), nn.astype('f4')

def ginkgo(sp):
    C = Cell(); p, an = curve(500, 1010, U(-.1, .1), 820, U(-.3, .3)); C.line(p, 7, 3, WOOD); L = []
    for i in range(9):
        t = i / 8; k = int(1 + t * 13); sd = 1 if i % 2 else -1
        for j in range(7): L.append((U(0, 1), p[k], an[k] + sd * U(.5, 1.6) * (1 - .5 * t) + U(-.5, .5) + (0 if j < 6 else math.pi * .8 * sd)))
    for d, q, a in sorted(L, key=lambda e: e[0]): s = sp[rnd.integers(len(sp))]; k = U(.50, .80); e = U(6, 210); C.line([q, (q[0] + math.sin(a) * e, q[1] - math.cos(a) * e)], 1.8, 1.6, (.55, .52, .34), .7); C.put(s, q[0] + math.sin(a) * e, q[1] - math.cos(a) * e, -a + U(-.35, .35), k * U(.72, 1), k, .44 + .60 * d, hue(.04), (U(-.55, .55), U(-.55, .55)), anchor=(0, .49))
    return C

def cypress(sp):
    """側柏圓柏：扁平鱗葉小枝，向上攏"""
    C = Cell(); p, an = curve(510, 1010, U(-.1, .1), 700, U(-.3, .3)); C.line(p, 7, 3, WOOD); L = []
    for i in range(15):
        t = i / 14; k = int(t * 13); L.append((U(0, 1), p[k], an[k] + (1 if i % 2 else -1) * U(.40, 1.35) * (1 - .6 * t), t))
    for d, q, a, t in sorted(L, key=lambda e: e[0]): s = sp[rnd.integers(len(sp))]; k = U(400, 580) * (1 - .28 * t) / s[1].shape[0]; C.put(s, q[0], q[1], -a, k * U(.62, .82) * (1 if rnd.random() < .5 else -1), k, .36 + .70 * d, hue(.05), (U(-.4, .4), U(-.3, .3)), anchor=(0, .49))
    return C

def pine(seed):
    """松：兩針一束，枝端七簇各自放射，簇間留空，縮小後仍有針尖的輪廓"""
    br = (.42, .32, .24); C = Cell(); p, an = curve(505, 1010, U(-.08, .08), 640, U(-.3, .3)); C.line(p, 9, 5, br); tips = [(p[-1], an[-1], 1.10)]
    for t, g, l in ((.16, 1.25, 270), (.27, -1.2, 285), (.45, 1.02, 270), (.55, -.98, 275), (.76, .80, 200), (.84, -.85, 195)):
        k = int(t * 14); f, bn = curve(p[k][0], p[k][1], an[k] + g + U(-.12, .12), l * U(.92, 1.08), -math.copysign(.4, g), 6); C.line(f, 5.5, 4, br); tips.append((f[-1], bn[-1], U(.92, 1.04)))
    for q, a, k in tips[::-1]:
        F = sorted((U(0, 1), (j + U(-.35, .35)) / 16.5 - 1) for j in range(34))
        for d, u in F:
            th = a + u * 1.8; ln = U(185, 245) * k * (1 - .20 * abs(u)); bk = U(0, 46); x0, y0 = q[0] - math.sin(a) * bk, q[1] + math.cos(a) * bk; bd = U(-.22, .22)
            for e in (-1, 1): w, _ = curve(x0, y0, th + e * U(.012, .045), ln * U(.92, 1.), bd, 4); needle(C, w, .30 + .66 * d, th)
    return C

def needle(C, b, g, th):
    P = np.array(b, 'f4'); x0, y0 = np.floor(P.min(0) - 5).astype(int); x1, y1 = np.ceil(P.max(0) + 6).astype(int); x0, y0, x1, y1 = max(0, x0), max(0, y0), min(S, x1), min(S, y1)
    if x1 <= x0 or y1 <= y0: return
    yy, xx = np.mgrid[y0:y1, x0:x1].astype('f4'); best = np.full(xx.shape, 9., 'f4'); sd = np.zeros(xx.shape, 'f4'); L = len(P) - 1
    for i in range(L):
        a, d = P[i], P[i + 1] - P[i]; t = np.clip(((xx - a[0]) * d[0] + (yy - a[1]) * d[1]) / float(d @ d), 0, 1); ex, ey = xx - a[0] - d[0] * t, yy - a[1] - d[1] * t; r = np.hypot(ex, ey) / (3.1 - 1.5 * (i + t) / L); k = r < best; best = np.where(k, r, best)
    m = np.clip((1.25 - best) * 1.6, 0, 1)[..., None]; q = (slice(y0, y1), slice(x0, x1)); h = hue(.035); C.c[q] = C.c[q] * (1 - m) + np.array([g * h[0], g * h[1], g * h[2] * .92]) * m; tx, ty = U(-.5, .5), U(-.4, .4); C.n[q] = C.n[q] * (1 - m) + np.array([math.cos(th) * tx, math.sin(th) * tx + ty], 'f4') * m; C.a[q] = np.maximum(C.a[q], m[..., 0])

def willow(sp):
    """柳：垂條，細葉互生，葉尖朝下"""
    C = Cell()
    for x in (95, 260, 430, 595, 765, 930):
        p, an = curve(x + U(-30, 30), 4, math.pi + U(-.05, .05), U(940, 1010), U(-.12, .12), 20); C.line(p, 3.4, 1.4, (.62, .56, .36)); L = []
        for i in range(46): t = i / 46; k = min(19, int(t * 20)); f = t * 20 - k; L.append((U(0, 1), (p[k][0] + (p[k + 1][0] - p[k][0]) * f, p[k][1] + (p[k + 1][1] - p[k][1]) * f), an[k] + (1 if i % 2 else -1) * U(.35, .75), t))
        for d, q, a, t in sorted(L, key=lambda e: e[0]): s = sp[rnd.integers(len(sp))]; k = U(105, 165) * (1 - .3 * t) / s[1].shape[0]; C.put(s, q[0], q[1], -a, k * .58, k, .46 + .60 * d, hue(.05), (U(-.4, .4), U(-.3, .3)), ao=.2, anchor=(0, .47))
    return C

def twigs():
    """冬日枯枝"""
    C = Cell()
    def go(x, y, a, l, w, k):
        p, an = curve(x, y, a, l, U(-.35, .35), 8); C.line(p, w, w * .55, (.62, .55, .47), U(.8, 1.05))
        if k: [go(p[j][0], p[j][1], an[j] + (1 if (j + i) % 2 else -1) * U(.45, .95), l * U(.38, .58), w * .55, k - 1) for i, j in enumerate((2, 3, 4, 5, 6, 7)[:6 if k > 1 else 5])]
    go(500, 1012, U(-.08, .08), 860, 8, 2); return C

def bare_willow():
    C = Cell()
    for i in range(20): x = 40 + i * 49 + U(-16, 16); p, an = curve(x, 3, math.pi + U(-.06, .06), U(760, 1010), U(-.16, .16), 16); C.line(p, 3.2, 1.5, (.80, .70, .42), U(.7, 1.05))
    return C

def flower():
    n = 150; y, x = np.mgrid[0:n, 0:n].astype('f4'); dx, dy = x - n / 2, n / 2 - y; r = np.hypot(dx, dy) / (n * .47); a = np.arctan2(dx, dy); f = np.abs(((a / (2 * math.pi) * 5) % 1) - .5) * 2; R = .62 + .38 * np.sqrt(np.clip(f, 0, 1)); al = np.clip((R - r) * n * .3, 0, 1); l = .80 + .18 * np.clip(r, 0, 1) - .14 * (1 - f) ** 3; c = np.stack([l, l * (.90 + .08 * np.clip(r, 0, 1)), l * (.93 + .05 * np.clip(r, 0, 1))], -1); m = np.clip((.17 - r) * 14, 0, 1)[..., None]; dots = (np.hypot((a * 4 % 1) - .5, (r - .26) * 9) < .30)[..., None] * .9; k = np.maximum(m, dots); c = c * (1 - k) + np.array([.95, .80, .38]) * k; return c.astype('f4'), al.astype('f4'), np.stack([np.sin(a) * r * .55, np.cos(a) * r * .55], -1).astype('f4')

def bloom(fl, lf):
    C = Cell(); p, an = curve(500, 1010, U(-.1, .1), 780, U(-.4, .4)); C.line(p, 8, 4, (.34, .26, .24)); L = []
    for i in range(15):
        t = i / 14; k = int(1 + t * 13)
        for j in range(6): a = an[k] + (1 if i % 2 else -1) * U(.2, 1.7); d = U(35, 260) * (1 - .3 * t); L.append((U(0, 1), (p[k][0] + math.sin(a) * d, p[k][1] - math.cos(a) * d), a, p[k]))
    for d, q, a, b in L: C.line([b, ((b[0] + q[0]) / 2 + U(-8, 8), (b[1] + q[1]) / 2), q], 2, 1.6, (.45, .42, .34))
    for i in range(9): k = rnd.integers(1, 14); s = lf[rnd.integers(len(lf))]; z = U(120, 170) / s[1].shape[0]; C.put(s, p[k][0], p[k][1], -(an[k] + U(-1.4, 1.4)), z * .8, z, .62, (.86, .92, .7), (U(-.3, .3), U(-.3, .3)), anchor=(0, .47))
    for d, q, a, b in sorted(L, key=lambda e: e[0]): k = U(.52, .76); C.put(fl[0], q[0], q[1], U(0, 6), k * U(.7, 1), k, .80 + .22 * d, hue(.03), (math.sin(a) * .35, math.cos(a) * .35), ao=.28)
    return C

def broad(sp):
    C = Cell(); p, an = curve(500, 1010, U(-.1, .1), 760, U(-.35, .35)); C.line(p, 7, 3, WOOD); L = []
    for i in range(44): t = i / 43; k = int(1 + t * 13); L.append((U(0, 1), p[k], an[k] + (1 if i % 2 else -1) * U(.4, 1.5) * (1 - .5 * t)))
    for d, q, a in sorted(L, key=lambda e: e[0]): s = sp[rnd.integers(len(sp))]; k = U(190, 290) / s[1].shape[0]; e = U(8, 190) * (1 - .4 * d); C.put(s, q[0] + math.sin(a) * e, q[1] - math.cos(a) * e, -a, k * U(.7, .95), k, .42 + .64 * d, hue(.05), (U(-.5, .5), U(-.5, .5)), anchor=(0, .47))
    return C

def grass(sp, n, spread, hmin, hmax):
    C = Cell(); L = [(U(0, 1), i) for i in range(n)]
    for d, i in sorted(L): s = sp[rnd.integers(len(sp))]; x = 512 + U(-1, 1) * 150; a = (x - 512) / 150 * spread * U(.4, 1) + U(-.12, .12); h = U(hmin, hmax); k = h / s[1].shape[0]; C.put(s, x, 1016, -a, k * U(1.0, 1.7) * (1 if rnd.random() < .5 else -1), k, .58 + .46 * d, hue(.04), (U(-.4, .4), .15 + U(-.2, .2)), ao=.15, anchor=(0, .5))
    return C

def weed(lf, bl):
    C = Cell()
    for i in range(6): s = bl[rnd.integers(len(bl))]; h = U(420, 760); k = h / s[1].shape[0]; C.put(s, 512 + U(-60, 60), 1016, -U(-.5, .5), k * 1.2, k, U(.55, .85), hue(.04), (U(-.3, .3), .2), ao=.15, anchor=(0, .5))
    for i in range(7):
        a = (i - 3) * .30 + U(-.1, .1); p, an = curve(512 + U(-20, 20), 1014, a * .5, U(380, 760) * (1 - .06 * abs(i - 3)), a * .9, 10); C.line(p, 4, 2, (.55, .58, .38))
        for j in range(2, 11): s = lf[rnd.integers(len(lf))]; k = U(90, 150) * (1.2 - j * .05) / s[1].shape[0]; C.put(s, p[j][0], p[j][1], -(an[j] + (1 if j % 2 else -1) * U(.5, 1.1) * (j < 10)), k * .75, k, U(.68, 1.02), hue(.04), (U(-.4, .4), U(-.3, .4)), ao=.25, anchor=(0, .47))
    return C

def singles(a, b):
    """落葉：四片單葉"""
    C = Cell(); H = S // 4
    for i, s in enumerate((a[0], a[1], b[0], b[1])): k = 430 / max(s[1].shape); C.put(s, H + (i % 2) * 2 * H, H + (i // 2) * 2 * H, U(-.2, .2), k, k, 1., (1, 1, 1), (0, 0), ao=0)
    return C

def prep():
    pin, wil, brd, con, ova, bl1 = sprites('LeafSet002', 200, .35), sprites('LeafSet013', 60, .3, .7), sprites('LeafSet014', 200, .4), sprites('LeafSet019', 300, .45, .9), sprites('LeafSet024', 200, .4), sprites('Foliage001', 60, .4, .8)
    # 柏枝掃描是橫放、枝尖朝左：轉成朝上
    con = [(np.rot90(c, -1).copy(), np.rot90(a, -1).copy(), np.stack([np.rot90(n[..., 1], -1), -np.rot90(n[..., 0], -1)], -1)) for c, a, n in con]
    return dict(pin=pin, wil=wil, brd=brd, con=con, ova=ova, bl=[s for s in bl1 if s[1].shape[0] > s[1].shape[1] * 4] or bl1)

def job(i):
    """單格獨立亂數種子，四核平行"""
    global rnd; P = prep(); rnd = np.random.default_rng(100 + i); f = lambda: [fan() for _ in range(6)]
    c = [lambda: locust(P['pin'], 0), lambda: locust(P['pin'], 1), lambda: ginkgo(f()), twigs, lambda: cypress(P['con']), lambda: cypress(P['con']), lambda: pine(0), lambda: pine(1), lambda: willow(P['wil']), bare_willow, lambda: bloom([flower()], P['brd']), lambda: broad(P['brd']), lambda: grass(P['bl'], 34, .75, 420, 900), lambda: grass(P['bl'], 22, 1.05, 300, 760), lambda: weed(P['brd'], P['bl']), lambda: singles(f(), P['ova'])][i]()
    return c.out()

def main():
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'leaves.js')
    with Pool(4) as pool: cells = pool.map(job, range(16), 1)
    h = S // 2; A = np.zeros((h * 4, h * 4, 3), 'f4'); B = np.zeros((h * 4, h * 4, 3), 'f4')
    for i, (c, a, n) in enumerate(cells): t = (slice((i // 4) * h, (i // 4 + 1) * h), slice((i % 4) * h, (i % 4 + 1) * h)); A[t] = c; B[t] = np.dstack([a, n[..., 0] * .5 + .5, n[..., 1] * .5 + .5])
    P = {}
    for k, m, ql in (('c', A, 82), ('m', B, 84)): b = io.BytesIO(); Image.fromarray((np.clip(m, 0, 1) * 255 + .5).astype('u1')).save(b, 'WEBP', quality=ql, method=6); P[k] = base64.b64encode(b.getvalue()).decode(); print(k, len(b.getvalue()) // 1024, 'KB')
    with open(out, 'w') as f: f.write('/* CC0 枝葉圖集，單葉掃描出自 ambientCG（ambientcg.com）。由 tools/pack_leaves.py 產生 */\nwindow.GG_LEAF=' + json.dumps(P, separators=(',', ':')) + ';\n')
    if len(sys.argv) > 3: G = np.zeros((h * 4, h * 4, 3), 'f4') + np.array([.16, .18, .22]); a = B[..., :1]; Image.fromarray(((G * (1 - a) + A * a) * 255).astype('u1')).resize((1024, 1024), Image.LANCZOS).save(sys.argv[3])
if __name__ == '__main__': main()
