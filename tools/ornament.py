#!/usr/bin/env python3
"""紋樣浮雕：以管狀筆觸疊出龍、雲、火珠、海水江崖，輸出高度圖（data/ornament.js）。

用法：python3 -I tools/ornament.py [輸出檔] [預覽圖] [只畫哪些，逗號分隔]
每件紋樣 r＝高度、g＝遮罩、b＝部位（供上色）；九龍壁另存彩色圖。
"""
import sys, os, io, base64, json, math
import numpy as np
from PIL import Image
from multiprocessing import Pool

TAU = 2 * math.pi
PART = dict(bg=0, wave=1, cliff=2, cloud=3, fin=4, body=5, belly=6, claw=7, mane=8, horn=9, eye=10, pearl=11, flame=12)

def crom(P, n):
    """向心 Catmull-Rom 取樣；P 可帶額外欄位（半徑）"""
    P = np.asarray(P, 'f8'); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); m = len(P) - 3; out = []
    for i in range(n + 1):
        f = min(i / n * m, m - 1e-9); k = int(f); t = f - k; a, b, c, d = P[k:k + 4]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out)

class Relief:
    def __init__(s, w, h, ss=2, wrap=False):
        s.w, s.h, s.k = w * ss, h * ss, ss; s.H = np.zeros((s.h, s.w), 'f4'); s.M = np.zeros((s.h, s.w), 'f4'); s.P = np.zeros((s.h, s.w), 'u1'); s.wrap = wrap; s.T = np.eye(3); s.pal = {}; s.C = None
    # 局部座標（y 向上）→ 像素
    def at(s, x, y, sc=1., ang=0., flip=1): c, n = math.cos(ang), math.sin(ang); s.T = np.array([[c * sc * flip, -n * sc, x], [-n * sc * flip, -c * sc, y], [0, 0, 1.]]) * np.array([[s.k], [s.k], [1.]]); s.sc = sc * s.k; return s
    def xy(s, p): p = np.asarray(p, 'f8'); return p @ s.T[:2, :2].T + s.T[:2, 2]
    def tube(s, pts, r0, r1=None, part='fin', z=0., k=1., rf=None, n=None, tex=None, gap=.10, flat=0.):
        """沿 pts 掃出圓背筆觸。r0→r1 漸細；rf(t) 自訂；tex(a,s,t,e) 回傳高度調整；gap 為四周刻槽寬"""
        P = s.xy(pts); L = np.sum(np.hypot(*np.diff(P, axis=0).T)); n = n or int(max(4, min(160, L / 7))); Q = crom(P, n); d = np.diff(Q, axis=0); al = np.concatenate([[0], np.cumsum(np.hypot(d[:, 0], d[:, 1]))]); r1 = r0 if r1 is None else r1
        R = np.array([(rf(i / n) if rf else r0 + (r1 - r0) * i / n) for i in range(n + 1)]) * s.sc; mr = R.max() * (1 + gap) + 3
        if s.wrap: shifts = [0, -s.w, s.w]
        else: shifts = [0]
        for sh in shifts:
            q = Q + [sh, 0]; x0, y0 = np.floor(q.min(0) - mr).astype(int); x1, y1 = np.ceil(q.max(0) + mr).astype(int) + 1; X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(s.w, x1), min(s.h, y1)
            if X1 <= X0 or Y1 <= Y0: continue
            W, Hh = X1 - X0, Y1 - Y0; best = np.full((Hh, W), 9., 'f4'); ar = np.zeros((Hh, W), 'f4'); sd = np.zeros((Hh, W), 'f4'); rr = np.ones((Hh, W), 'f4'); tt = np.zeros((Hh, W), 'f4')
            for i in range(n):
                a, b = q[i], q[i + 1]; m = max(R[i], R[i + 1]) * (1 + gap) + 2; u0, v0 = int(max(X0, math.floor(min(a[0], b[0]) - m))), int(max(Y0, math.floor(min(a[1], b[1]) - m))); u1, v1 = int(min(X1, math.ceil(max(a[0], b[0]) + m) + 1)), int(min(Y1, math.ceil(max(a[1], b[1]) + m) + 1))
                if u1 <= u0 or v1 <= v0: continue
                yy, xx = np.mgrid[v0:v1, u0:u1].astype('f4'); e = b - a; l2 = max(1e-9, float(e @ e)); t = np.clip(((xx - a[0]) * e[0] + (yy - a[1]) * e[1]) / l2, 0, 1); dx, dy = xx - a[0] - e[0] * t, yy - a[1] - e[1] * t; dd = np.hypot(dx, dy); rad = np.maximum(.6, R[i] + (R[i + 1] - R[i]) * t); f = dd / rad; S = (slice(v0 - Y0, v1 - Y0), slice(u0 - X0, u1 - X0)); m2 = f < best[S]
                best[S] = np.where(m2, f, best[S]); ar[S] = np.where(m2, al[i] + (al[i + 1] - al[i]) * t, ar[S]); sd[S] = np.where(m2, np.sign(dx * e[1] - dy * e[0]) * np.minimum(f, 1), sd[S]); rr[S] = np.where(m2, rad, rr[S]); tt[S] = np.where(m2, (i + t) / n, tt[S])
            S = (slice(Y0, Y1), slice(X0, X1)); dome = np.sqrt(np.clip(1 - best ** 2, 0, 1)); dome = dome * (1 - flat) + np.clip((1 - best) * 4, 0, 1) * flat; hz = z * s.sc + rr * dome * k
            if tex: hz = hz + tex(ar / s.sc, sd, tt, best) * s.sc * (best < 1)
            aa = np.clip((1 - best) * rr * .9 + .5, 0, 1); gv = np.clip((1 + gap - best) * rr * .9 + .5, 0, 1); s.H[S] = s.H[S] * (1 - gv * .42 * (1 - aa)); s.H[S] = s.H[S] * (1 - aa) + hz * aa; s.M[S] = np.maximum(s.M[S], aa); s.P[S] = np.where(aa > .5, PART[part], s.P[S])
        return s
    def ball(s, x, y, r, part='eye', z=0., k=1., sq=1., ang=0.): dx, dy = math.cos(ang) * r * (sq - 1), math.sin(ang) * r * (sq - 1); return s.tube([(x - dx, y - dy), (x + dx + 1e-4, y + dy)], r, r, part, z, k, n=2)
    def out(s):
        k = s.k; r = lambda a: a.reshape(s.h // k, k, s.w // k, k).mean((1, 3)); return r(s.H), r(s.M), s.P[k // 2::k, k // 2::k]

# ---------- 龍 ----------
def scales(step, amp, belly):
    """魚鱗：交錯圓弧逐排相疊；belly 一側為腹甲橫紋"""
    def f(a, sd, t, e):
        n = 4.0; best = np.zeros_like(a); done = np.zeros(a.shape, bool); u = a / step; v = np.arcsin(np.clip(sd, -.999, .999)) / (math.pi / 2) * n
        for q in range(3, -1, -1):  # 自尾向首疊，前排壓後排
            i = np.floor(u) - 1 + (3 - q); 
            for off in (0,):
                j = np.round(v - .5 * (np.mod(i, 2))) + .5 * np.mod(i, 2); du = (u - i) / 1.35; dv = (v - j) / .62; d = np.hypot(du, dv); m = (d < 1) & (du > -.15) & ~done; best = np.where(m, .35 + .65 * np.clip(1 - d, 0, 1) ** .55 + .10 * np.clip(1 - np.abs(dv) * 5, 0, 1), best); done |= m
        b = sd * belly; pl = .5 + .5 * np.abs(np.sin(u * math.pi * .62)) ** .5; edge = np.clip((np.abs(b - .40)) * 22, 0, 1); return np.where(b > .40, pl * amp * .9, best * amp) * edge - amp * .3
    return f
def flame(R, x, y, ang, l, r, part, curl=.5, z=0., n=None):
    c, s = math.cos(ang), math.sin(ang); p = [(x, y), (x + c * l * .35 - s * l * .10 * curl, y + s * l * .35 + c * l * .10 * curl), (x + c * l * .7 + s * l * .02 * curl, y + s * l * .7 - c * l * .02 * curl), (x + c * l - s * l * .22 * curl, y + s * l + c * l * .22 * curl)]; R.tube(p, r, r * .08, part, z, rf=lambda t: r * (.55 + 1.2 * t) if t < .35 else r * max(.06, 1.02 - (t - .35) * 1.5), n=n)

def paw(R, x, y, ang, s, part='claw'):
    """五爪如輪"""
    c, n = math.cos(ang), math.sin(ang)
    for i, a in enumerate((-1.75, -.80, 0, .80, 1.75)):
        b = ang + a; q = ang + a * .72 ; x1, y1 = x + math.cos(b) * s * .52, y + math.sin(b) * s * .52; tx, ty = x + math.cos(b) * s * 1.02 + math.cos(q + 1.2) * s * .10, y + math.sin(b) * s * 1.02 + math.sin(q + 1.2) * s * .10; ex, ey = tx + math.cos(b - .75) * s * .40, ty + math.sin(b - .75) * s * .40
        R.tube([(x, y), (x1, y1), (tx, ty)], s * .19, s * .15, 'body', .05, tex=lambda a, sd, t, e: .02 * s * np.abs(np.sin(a / s * 22))); R.tube([(tx - (tx - x1) * .25, ty - (ty - y1) * .25), (tx + (ex - tx) * .45, ty + (ey - ty) * .45), (ex, ey)], s * .115, s * .015, part, .10)
    R.ball(x, y, s * .30, 'body', .06)

def head(R, x, y, ang, s, flip=1):
    """側面龍首，朝 +x；s＝首長。flip=-1 時上下鏡像"""
    T0, sc0 = R.T.copy(), R.sc; c, n = math.cos(ang), math.sin(ang); R.T = T0 @ np.array([[c * s, -n * s * flip, x], [n * s, c * s * flip, y], [0, 0, 1.]]); R.sc = sc0 * s; t = R.tube
    # 鬃：由頸後逆飄
    for i, (a, l, cu) in enumerate(((2.45, 1.05, -.7), (2.75, 1.30, .5), (3.02, 1.45, -.6), (3.30, 1.40, .6), (3.58, 1.25, -.5), (3.88, 1.05, .6), (4.15, .85, -.6), (2.18, .80, .6))): flame(R, -.20 + .12 * math.cos(a), .02 + .24 * math.sin(a), a, l, .105, 'mane', cu)
    for a, l, cu in ((2.60, .95, .6), (2.90, 1.15, -.5), (3.16, 1.22, .5), (3.44, 1.15, -.6), (3.74, .98, .5), (4.02, .8, -.5)): flame(R, -.12 + .10 * math.cos(a), .02 + .20 * math.sin(a), a, l, .085, 'mane', cu, .04)
    # 遠角、近角
    for dx, dy, z in ((.10, .05, .0), (-.06, .0, .06)): t([(dx, dy + .30), (dx - .16, dy + .62), (dx - .50, dy + .86), (dx - .92, dy + .92), (dx - 1.20, dy + 1.08)], .082, .022, 'horn', z, tex=lambda a, sd, tt, e: .012 * np.sin(a * 60)); t([(dx - .42, dy + .83), (dx - .48, dy + 1.02), (dx - .66, dy + 1.18)], .050, .012, 'horn', z)
    # 耳
    t([(-.16, .22), (-.36, .40), (-.62, .44)], .10, .02, 'body', .05, rf=lambda q: .05 + .11 * math.sin(math.pi * min(1, q * .85 + .12)))
    # 下顎、舌、上顎
    for a, l in ((-1.75, .62), (-1.45, .58), (-1.15, .50), (-2.05, .60)): flame(R, .52, -.40, a, l, .062, 'mane', .6 if a < -1.5 else -.6)  # 髯
    t([(-.10, -.16), (.22, -.38), (.58, -.44), (.88, -.34), (1.02, -.20)], .15, .07, 'body', .04)
    t([(.10, -.12), (.45, -.24), (.80, -.17), (1.00, -.02), (1.18, -.06)], .070, .018, 'flame', .02)
    for q in (.52, .66, .80, .92): t([(q, -.30 + (q - .5) * .14), (q + .015, -.16 + (q - .5) * .14)], .035, .006, 'claw', .06)
    t([(-.05, .06), (.35, .10), (.72, .10), (1.02, .14)], .28, .17, 'body', .10, rf=lambda q: .30 - .13 * math.sin(math.pi * min(1, q * .8)) - .03 * q)
    t([(.32, -.06), (.62, -.02), (.90, -.01), (1.14, .06), (1.20, .22)], .055, .045, 'belly', .16)                     # 上唇
    for q, h in ((.46, .15), (.60, .10), (.74, .10), (.88, .11), (1.00, .20)): t([(q, -.05 + (q - .5) * .06), (q + .012, -.05 - h + (q - .5) * .06)], .036, .006, 'claw', .17)
    R.ball(1.06, .26, .150, 'body', .14); R.ball(1.12, .30, .055, 'bg', .02); t([(.98, .40), (.86, .44), (.74, .38)], .05, .02, 'belly', .18)   # 鼻
    for q in (.52, .66, .80): t([(q, .30), (q + .04, .20), (q + .02, .08)], .022, .010, 'belly', .30)                        # 鼻皺
    # 頰、腮鬚
    R.ball(.02, -.02, .24, 'body', .12)
    for a, l in ((2.75, .62), (3.10, .70), (3.45, .72), (3.80, .66), (4.15, .52)): flame(R, -.02, -.10, a, l, .072, 'mane', .5 if a < 3.4 else -.5, .12)
    # 眉、眼
    for a, l in ((2.25, .46), (2.60, .52), (1.85, .36)): flame(R, .30, .34, a, l, .066, 'fin', .6, .16)
    t([(.10, .30), (.28, .42), (.48, .38), (.56, .28)], .070, .035, 'belly', .20); R.ball(.33, .25, .115, 'eye', .22); R.ball(.37, .25, .045, 'bg', .20)
    # 長鬚
    t([(1.10, .16), (1.34, .30), (1.42, .62), (1.16, .82), (.92, .74)], .034, .010, 'mane', .18); t([(1.10, .08), (1.40, .02), (1.62, .22), (1.70, .50), (1.52, .66)], .030, .008, 'mane', .16)
    R.T, R.sc = T0, sc0

def dragon(R, spine, r, hs, hang=None, flip=1, legs=((.20, 1), (.30, -1), (.62, 1), (.72, -1)), belly=1, tail=1., n=None):
    """spine 由頸到尾；r 身粗；hs 首長；flip 決定脊側"""
    S = crom(spine, 200); d = np.gradient(S, axis=0); A = np.arctan2(d[:, 1], d[:, 0]); L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(S, axis=0).T))]); w = lambda t: r * (.70 + .30 * min(1, t / .16) if t < .16 else 1. if t < .42 else max(.10, 1 - ((t - .42) / .58) ** 1.5 * .93)); at = lambda t: (S[int(t * 200)], A[int(t * 200)])
    side = -belly  # 脊側
    # 背鰭：火焰狀短棘
    m = int(L[-1] / (r * .62))
    for i in range(1, m):
        t = i / m; q, a = at(t); ww = w(t); nx, ny = -math.sin(a) * side, math.cos(a) * side; flame(R, q[0] + nx * ww * .72, q[1] + ny * ww * .72, math.atan2(ny, nx) + (-side) * .0 + (.85 if side < 0 else -.85), ww * 1.05 + r * .18, ww * .26 + r * .03, 'fin', -.5 * side, n=5)
    def leg(t, sd, front):
        q, a = at(t); ww = w(t); f = 1 if front else -1; nx, ny = -math.sin(a) * sd, math.cos(a) * sd; tx, ty = -math.cos(a), -math.sin(a); p0 = (q[0] + nx * ww * .15, q[1] + ny * ww * .15); kn = (q[0] + nx * r * 1.9 - tx * r * .9 * f, q[1] + ny * r * 1.9 - ty * r * .9 * f); ft = (kn[0] + nx * r * .75 + tx * r * 1.75 * f, kn[1] + ny * r * .75 + ty * r * 1.75 * f)
        for k in range(4): flame(R, kn[0] + (ft[0] - kn[0]) * k * .16, kn[1] + (ft[1] - kn[1]) * k * .16, math.atan2(ny - ty * f * (.9 - .2 * k), nx - tx * f * (.9 - .2 * k)), r * (1.5 - k * .16), r * .20, 'fin', .5 * sd * f, n=6)
        R.tube([p0, ((p0[0] + kn[0]) / 2 + nx * r * .1, (p0[1] + kn[1]) / 2 + ny * r * .1), kn], r * .66, r * .44, 'body', 0, rf=lambda u: r * (.10 + .60 * math.sin(min(1, u * 2.6) * math.pi / 2) - .24 * u), tex=scales(r * .30, r * .10, 0), gap=.06); R.tube([kn, ((kn[0] + ft[0]) / 2, (kn[1] + ft[1]) / 2), ft], r * .44, r * .27, 'body', .02, tex=scales(r * .26, r * .08, 0)); paw(R, ft[0], ft[1], math.atan2(ft[1] - kn[1], ft[0] - kn[0]), r * 1.05)
    B = [(t, sd, i < 2) for i, (t, sd) in enumerate(legs)]
    for t, sd, fr in B:
        if sd != belly: leg(t, sd, fr)
    R.tube(S[::4], r, part='body', rf=w, n=n or 150, tex=scales(r * .40, r * .13, belly)); P = R.P
    q, a = at(.995)
    for k, l in ((-.7, 1.5), (-.35, 2.1), (0, 2.6), (.35, 2.1), (.7, 1.5)): flame(R, q[0], q[1], a + k, r * l * tail, r * .22, 'mane', .6 if k >= 0 else -.6, n=8)
    for t, sd, fr in B:
        if sd == belly: leg(t, sd, fr)
    head(R, S[0][0], S[0][1], (A[0] + math.pi) if hang is None else hang, hs, flip)

# ---------- 雲、珠、水 ----------
def cloud(R, x, y, s, ang=0., flip=1, part='cloud', z=0.):
    """如意雲頭：三捲相連，後曳雲尾"""
    c, n = math.cos(ang), math.sin(ang); f = lambda u, v: (x + (u * c * flip - v * n) * s, y + (u * n * flip + v * c) * s)
    for l, v, r in ((2.6, -.10, .15), (2.0, .18, .13), (1.7, -.36, .12)): R.tube([f(0, v), f(-l * .4, v + .10), f(-l * .75, v - .04), f(-l, v + .10)], r * s, r * s * .10, part, z)
    def curl(cx, cy, r0, a0, tn, d, w): p = [f(cx + r0 * (1 - .72 * i / 14) * math.cos(a0 + d * tn * TAU * i / 14), cy + r0 * (1 - .72 * i / 14) * math.sin(a0 + d * tn * TAU * i / 14)) for i in range(15)]; R.tube(p, w * s, w * s * .72, part, z + .02)
    curl(-.30, .34, .36, 3.4, 1.15, -1, .155); curl(-.30, -.38, .34, 2.9, 1.15, 1, .150); curl(.26, -.02, .46, 3.3, 1.25, -1, .185)
def pearl(R, x, y, s, up=1.57):
    for a, l in ((-.9, 1.5), (-.45, 2.1), (0, 2.7), (.45, 2.1), (.9, 1.5)): flame(R, x + math.cos(up + a) * s * .5, y + math.sin(up + a) * s * .5, up + a * .8, s * l, s * .34, 'flame', .6 if a >= 0 else -.6)
    R.ball(x, y, s, 'pearl', .02); R.tube([(x + s * .5 * math.cos(q / 8 * TAU * .8), y + s * .5 * math.sin(q / 8 * TAU * .8)) for q in range(9)], s * .10, s * .04, 'belly', s * .72)
def sea(R, x0, x1, y0, s, rows=3, peaks=()):
    """海水江崖：重疊弧浪，中起寶山"""
    for px, ph in peaks:
        for i, (dx, h) in enumerate(((-.95, .55), (.95, .55), (-.5, .8), (.5, .8), (0, 1.12))):
            X = px + dx * ph * .42; hh = h * ph
            for q in range(-3, 4): R.tube([(X + q * ph * .062, y0 - s), (X + q * ph * .050, y0 + hh * .5), (X + q * ph * .012, y0 + hh * (1 - abs(q) * .07))], ph * .036, ph * .020, 'cliff', .02 + i * .004)
    for j in range(rows):
        y = y0 + (rows - 1 - j) * s * .52; n = int(math.ceil((x1 - x0) / s)) + 1
        for i in range(-1, n + 1):
            X = x0 + (i + .5 * (j % 2)) * s
            for q in (1., .74, .48, .24): R.tube([(X + s * .56 * q * math.cos(math.pi * (1 - u / 8)), y + s * .60 * q * math.sin(math.pi * u / 8)) for u in range(9)], s * .060, s * .060, 'wave', .02 + j * .01, n=14)
    y = y0 + rows * s * .52
    for i in range(int((x1 - x0) / s) + 1): X = x0 + i * s + s * .2 * math.sin(i * 2.3); flame(R, X, y - s * .1, 1.9 + .5 * math.sin(i * 1.7), s * (.9 + .4 * math.sin(i * 3.1)), s * .13, 'wave', .9 if i % 2 else -.9); R.ball(X + s * .3, y + s * (.5 + .3 * math.sin(i * 1.3)), s * .055, 'wave')

# ---------- 各件 ----------
def m_walk():
    """行龍：首右尾左，前逐火珠"""
    R = Relief(1024, 512); R.at(0, 512); sp = [(742, 292), (668, 352), (582, 330), (536, 236), (470, 158), (384, 176), (344, 268), (276, 336), (196, 300), (150, 214), (92, 196)]
    r = GRND(4)
    for i in range(26): cloud(R, 30 + (i % 9) * 120 + r() * 40, 60 + (i // 9) * 180 + r() * 60, 24 + r() * 6, 0, 1 if r() < .5 else -1)
    for x, y, s, f in ((600, 440, 40, 1), (420, 370, 38, -1), (250, 180, 34, 1), (640, 90, 40, -1), (470, 56, 34, 1), (90, 400, 36, 1), (890, 440, 38, -1), (300, 440, 34, 1), (930, 96, 36, -1), (120, 80, 34, 1)): cloud(R, x, y, s, 0, f)
    dragon(R, sp, 40, 116, hang=-.10, legs=((.13, -1), (.25, 1), (.60, -1), (.70, 1)), belly=1); pearl(R, 952, 262, 25, 1.9); return R
def m_round():
    """團龍：環身抱珠"""
    R = Relief(768, 768); R.at(384, 384); a0 = 2.0; rad = lambda i: 268 if i < 9.5 else 268 - (i - 9.5) * 34; sp = [(math.cos(a0 - i * .47) * rad(i), math.sin(a0 - i * .47) * rad(i)) for i in range(17)]; sp = [(-64, 92), (-150, 160)] + sp[1:]
    for a, r, s in ((.55, 118, 30), (1.6, 150, 28), (4.3, 60, 30), (5.4, 150, 30), (3.4, 160, 30), (.0, 60, 26)): cloud(R, math.cos(a) * r + 20, math.sin(a) * r, s, a + 1.57)
    for i in range(12): a = i / 12 * TAU + .1; cloud(R, math.cos(a) * 344, math.sin(a) * 344, 27, a + 1.57)
    dragon(R, sp, 35, 138, hang=-.42, legs=((.20, -1), (.30, 1), (.54, -1), (.64, 1)), belly=-1); pearl(R, 92, -78, 27, .4); return R
def m_column():
    """蟠龍金柱：繞柱一周半，下承海水江崖。寬＝柱周"""
    R = Relief(512, 2048, wrap=True); R.at(0, 2048); n = 26; sp = []
    for i in range(n): t = i / (n - 1); sp.append((330 - t * 1120, 1600 - t * 1230 + 46 * math.sin(t * 13 + .6)))
    R1 = R; r = GRND(5)
    for i in range(74): x, y = r() * 512, 250 + r() * 1760; cloud(R1, x, y, 21 + r() * 7, 0, 1 if r() < .5 else -1)
    dragon(R, sp, 44, 150, hang=.45, legs=((.12, 1), (.22, -1), (.60, 1), (.70, -1)), belly=-1, n=160); pearl(R, 470, 1790, 30, 1.6); sea(R, 0, 512, 0, 64, 4, ((128, 210), (384, 210))); return R
def GRND(s): g = np.random.default_rng(s); return lambda: float(g.random())
def m_panel():
    """升龍立軸：屏心、御路、殿內壁板"""
    R = Relief(512, 1024); R.at(0, 1024); r = GRND(8)
    for x, y, s, f in ((80, 930, 32, 1), (420, 960, 32, -1), (440, 700, 30, -1), (70, 640, 30, 1), (430, 420, 30, 1), (90, 330, 30, -1), (260, 250, 28, 1), (250, 560, 26, -1), (60, 480, 26, 1), (300, 800, 26, 1)): cloud(R, x, y, s, 0, f)
    dragon(R, [(250, 776), (168, 800), (112, 716), (176, 622), (304, 596), (392, 520), (358, 420), (238, 392), (140, 330), (178, 250), (276, 236)], 39, 118, hang=.12, legs=((.14, 1), (.26, -1), (.56, 1), (.68, -1)), belly=-1); pearl(R, 420, 846, 25, 1.5); sea(R, 0, 512, -4, 54, 3, ((256, 170),)); return R
def m_ramp():
    """御路雲龍石：九龍升降，下海水江崖，滿地流雲"""
    R = Relief(768, 2304, ss=2); R.at(0, 2304); r = GRND(12)
    for j in range(24):
        for i in range(8): cloud(R, i * 104 + (j % 2) * 52 + r() * 24 - 12, 250 + j * 88 + r() * 24, 27 + r() * 7, (r() - .5) * .3, 1 if r() < .5 else -1)
    S = [[(250, 776), (168, 800), (112, 716), (176, 622), (304, 596), (392, 520), (358, 420), (238, 392), (140, 330)]]
    def d(x, y, sc, f, up): T = R.T.copy(); s0 = R.sc; R.T = T @ np.array([[sc * f, 0, x], [0, sc * up, y], [0, 0, 1.]]); R.sc = s0 * sc; dragon(R, [(p[0] - 256, p[1] - 560) for p in S[0]], 37, 116, hang=.12, legs=((.16, 1), (.30, -1), (.62, 1), (.74, -1)), belly=-1); R.T = T; R.sc = s0
    d(384, 1900, 1.28, 1, 1); d(220, 1420, .84, 1, 1); d(556, 1420, .84, -1, 1); d(384, 1010, 1.0, -1, 1); d(214, 640, .80, 1, 1); d(560, 640, .80, -1, 1)
    for x, y in ((650, 1960), (384, 1500), (110, 1060), (384, 700)): pearl(R, x, y, 24, 1.57)
    sea(R, 0, 768, -4, 76, 4, ((384, 250), (130, 170), (640, 170))); return R
NINE = [('#e8a81e', '#fff0c0'), ('#3d68b4', '#dbe6ff'), ('#e9e4d2', '#ffffff'), ('#7a4a9a', '#ecdcff'), ('#e8a81e', '#fff0c0'), ('#8c4a9e', '#ecdcff'), ('#e9e4d2', '#ffffff'), ('#3a62b0', '#dbe6ff'), ('#c89418', '#fff0c0')]
def m_nine():
    """九龍壁：正中黃龍，左右各四，海水流雲為地"""
    W, H = 4096, 512; R = Relief(W, H, ss=1); R.at(0, H); r = GRND(21); ow = np.zeros((H, W), 'u1')
    for i in range(120): cloud(R, r() * W, 170 + r() * 330, 22 + r() * 9, 0, 1 if r() < .5 else -1)
    sea(R, 0, W, -4, 58, 3, tuple((x, 190) for x in (455, 910, 1365, 1820, 2275, 2730, 3185, 3640)))
    A = [(300, 330), (222, 392), (120, 372), (92, 272), (170, 196), (288, 190), (360, 122), (300, 66), (196, 78)]; Bp = [(300, 250), (240, 330), (300, 420), (404, 380), (396, 262), (300, 170), (176, 182), (98, 266), (140, 366)]
    for k in range(9):
        m = R.M.copy(); f = 1 if k < 4 else -1; x0 = (k + .5) * W / 9 - f * 228; T = R.T.copy(); R.T = T @ np.array([[f, 0, x0], [0, 1., 0], [0, 0, 1.]]); h0 = R.H.copy(); p0 = R.P.copy(); dragon(R, Bp if k % 2 else A, 31, 98, hang=[.05, -.2][k % 2], legs=((.14, -1), (.26, 1), (.58, -1), (.70, 1)), belly=1); R.T = T; ow[(R.H != h0) & (R.P >= 4)] = k + 1
        pearl(R, x0 + f * 446, 250 + (k % 3) * 40, 19, 1.7)
    h, m, p = R.out(); hx = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], 'f4') / 255; C = np.zeros((H, W, 3), 'f4') + hx('#2f7f8e'); yy = np.linspace(0, 1, H)[:, None, None]; C = C * (1.12 - .25 * yy)
    for q, c in ((1, '#3f9a78'), (2, '#2b6a86'), (3, '#e8e6d6'), (11, '#f2e6c0'), (12, '#e0692e')): C[p == PART_I(q)] = hx(c)
    for k, (b, l) in enumerate(NINE): o = ow == k + 1; bc, lc = hx(b), hx(l); C[o & (p == 5)] = bc; C[o & (p == 6)] = lc * .92; C[o & (p == 4)] = hx('#3f9a62') if k % 2 else hx('#d98a24'); C[o & (p == 8)] = hx('#2f8a5c') if k != 2 else hx('#7aa04a'); C[o & (p == 9)] = lc; C[o & (p == 7)] = hx('#f6f2e4'); C[o & (p == 10)] = hx('#fffdf0'); C[o & (p == 12)] = hx('#e0503a')
    return h, m, p, C
PART_I = lambda q: q
def m_border():
    """卷草纏枝：須彌座束腰、寶座踏板、裙板邊"""
    R = Relief(1024, 128, wrap=True); R.at(0, 64)
    for i in range(4):
        x = i * 256
        for f in (1, -1): o = 0 if f > 0 else 128; X = x + o; R.tube([(X - 128, 0), (X - 70, f * 34), (X, f * 40), (X + 60, f * 10), (X + 128, 0)], 7, 7, 'fin'); R.tube([(X + 30 * (1 - u / 13) * math.cos(-u * .75 + 1.4), f * (8 + 30 * (1 - u / 13) * math.sin(-u * .75 + 1.4))) for u in range(12)], 7, 4, 'fin', .02); [flame(R, X + math.cos(a) * 16, f * (6 + math.sin(a) * 16), f * a, 30, 7, 'fin', .6) for a in (.4, 1.3, 2.3, 3.4)]
        for a in range(8): flame(R, x + 128 + math.cos(a / 8 * TAU) * 8, math.sin(a / 8 * TAU) * 8, a / 8 * TAU, 26, 10, 'cloud', .1, .04)
        R.ball(x + 128, 0, 10, 'pearl', .1)
    return R

JOBS = dict(walk=m_walk, round=m_round, column=m_column, panel=m_panel, ramp=m_ramp, border=m_border, nine=m_nine)
def run(k):
    v = JOBS[k](); C = None
    if isinstance(v, tuple): h, m, p, C = v
    else: h, m, p = v.out()
    h = np.clip(h / np.percentile(h[m > .5], 99.7), 0, 1); return k, h, m, p, C
def shade(h, m, p, k=26.):
    gx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k * .5; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k * .5; n = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1); l = np.clip((gx * -.5 + gy * .62 + .6) * n, 0, 1); return l
def main():
    a = sys.argv[1:]; out = a[0] if a and a[0] != '-' else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'ornament.js'); only = a[2].split(',') if len(a) > 2 else list(JOBS); P = {}; prev = []
    with Pool(4) as pool:
        for k, h, m, p, C in pool.imap_unordered(run, sorted(only, key=lambda q: -['border', 'round', 'walk', 'panel', 'column', 'ramp', 'nine'].index(q)), 1):
            im = np.dstack([h, m, p / 12.]); b = io.BytesIO(); Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype('u1')).save(b, 'WEBP', quality=86, method=6); P[k] = {'h': base64.b64encode(b.getvalue()).decode()}; s = f'{k:7s} {h.shape[1]}x{h.shape[0]} {len(b.getvalue()) // 1024} KB'
            if C is not None: b = io.BytesIO(); Image.fromarray((np.clip(C, 0, 1) * 255 + .5).astype('u1')).save(b, 'WEBP', quality=80, method=6); P[k]['c'] = base64.b64encode(b.getvalue()).decode(); s += f' 色 {len(b.getvalue()) // 1024} KB'
            print(s, flush=True); l = shade(h, m, p)[..., None]; base = C if C is not None else np.where(m[..., None] > .5, np.array([.95, .72, .28]), np.array([.55, .12, .08])); prev.append((k, (np.clip(base * (.25 + 1.0 * l), 0, 1) * 255).astype('u1')))
    if len(only) == len(JOBS):
        with open(out, 'w') as f: f.write('/* 龍紋雲水浮雕高度圖，由 tools/ornament.py 程序繪製 */\nwindow.GG_ORN=' + json.dumps(P, separators=(',', ':')) + ';\n')
        print(os.path.getsize(out) // 1024, 'KB')
    if len(a) > 1 and a[1] != '-':
        for k, im in prev: Image.fromarray(im).save(a[1].replace('.png', '_' + k + '.png'))
if __name__ == '__main__': main()
