#!/usr/bin/env python3
"""把 CC0 實拍材質（Poly Haven）整理成 data/surfaces.js。

用法：python3 -I tools/pack_surfaces.py <下載資料夾> [輸出檔]
資料夾內每種材質一個子目錄 ph_<slug>/，含 <slug>_diff_1k.jpg 與 16 位元 <slug>_disp_1k.png。
顏色除以平均色調成中性，方便在程式裡再染色；高度去掉大起伏後壓成 8 位元。
"""
import sys, os, io, base64, json
import numpy as np
from PIL import Image

def gauss(a, s):
    """可平鋪的高斯模糊（頻域）"""
    h, w = a.shape[:2]
    fy = np.fft.fftfreq(h)[:, None]; fx = np.fft.rfftfreq(w)[None, :]
    k = np.exp(-2 * (np.pi * s) ** 2 * (fx ** 2 + fy ** 2))
    if a.ndim == 2: return np.fft.irfft2(np.fft.rfft2(a) * k, s=(h, w))
    return np.stack([gauss(a[..., i], s) for i in range(a.shape[2])], -1)

def load(d, slug, size):
    p = os.path.join(d, 'ph_' + slug, slug)
    c = Image.open(p + '_diff_1k.jpg').convert('RGB'); h = Image.open(p + '_disp_1k.png')
    ha = np.asarray(h).astype('f4'); ha = ha if ha.ndim == 2 else ha[..., 0]
    h = Image.fromarray(ha, 'F') if ha.dtype == np.float32 else h
    if c.size != size: c = c.resize(size, Image.LANCZOS)
    if h.size != size: h = h.resize(size, Image.LANCZOS)
    return np.asarray(c).astype('f4') / 255, np.asarray(h).astype('f4')

def color(a, tone, sat, con, flat, macro):
    low = gauss(a, macro); a = a - flat * (low - a.mean((0, 1)))
    r = a / a.mean((0, 1)); l = r.mean(-1, keepdims=True); r = l + (r - l) * sat
    return np.clip(np.array(tone) * (1 + (r - 1) * con), 0, 1)

def height(h, s):
    h = h - gauss(h, s); lo, hi = np.percentile(h, [.6, 99.4]); return np.clip((h - lo) / (hi - lo), 0, 1)

def webp(a, q):
    b = io.BytesIO(); Image.fromarray((a * 255 + .5).astype('u1')).save(b, 'WEBP', quality=q + 8, method=6); return b.getvalue()

G = (.80, .80, .80)
#   名稱      來源                      尺寸          色調   飽和 反差 去大斑 大斑尺度  高度尺度  畫質
SET = {
  'plaster': ('red_plaster_weathered', (1024, 1024), G, .75, 1.05, .55, 90, 60, 74),
  'stone':   ('dirty_concrete',        (1024, 1024), G, .8, .85, .75, 60, 40, 74),
  'grit':    ('concrete_floor_02',     (1024, 1024), G, .55, .62, .6, 70, 9, 74),
  'marble':  ('marble_rock_02',        (1024, 1024), G, .6, .55, .6, 80, 30, 74),
  'rock':    ('rock_boulder_dry',      (1024, 1024), (.66, .64, .60), .8, 1.0, .5, 110, 60, 74),
  'cypress': ('chinese_cedar_bark',    (1024, 1024), (.52, .46, .40), .7, 1.25, .5, 110, 60, 70),
  'pine':    ('pine_bark',             (768, 768),   (.50, .41, .34), .9, 1.1, .4, 90, 50, 70),
  'lace':    ('japanese_sycamore',     (512, 1024),  (.66, .66, .60), 1.0, 1.0, .3, 90, 50, 70),
  'locust':  ('bark_willow_02',        (1024, 1024), (.52, .48, .43), .8, 1.1, .4, 110, 60, 70),
  'cherry':  ('sakura_bark',           (512, 512),   (.44, .39, .35), .8, 1.1, .5, 60, 40, 70),
  'grass':   ('leafy_grass',           (1024, 1024), (.60, .62, .46), 1.0, 1.1, .75, 90, 30, 68),
  'dry':     ('withered_grass',        (768, 768),   (.66, .60, .48), .9, 1.0, .7, 80, 30, 66),
  'litter':  ('dry_decay_leaves',      (1024, 1024), (.62, .50, .34), 1.1, 1.0, .5, 90, 40, 70),
}

def main():
    d = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'surfaces.js'); P = {}; tot = 0
    for n, (slug, size, tone, sat, con, flat, ma, hs, q) in SET.items():
        c, h = load(d, slug, size); c = webp(color(c, tone, sat, con, flat, ma), q); h = webp(height(h, hs), q - 6); tot += len(c) + len(h)
        P[n] = {'c': base64.b64encode(c).decode(), 'h': base64.b64encode(h).decode()}; print(f'{n:9s} {size[0]}x{size[1]}  色 {len(c)//1024:4d} KB  高 {len(h)//1024:4d} KB')
    with open(out, 'w') as f: f.write('/* CC0 實拍材質，出自 Poly Haven（polyhaven.com）。由 tools/pack_surfaces.py 產生 */\nwindow.GG_SURF=' + json.dumps(P, separators=(',', ':')) + ';\n')
    print('合計', tot // 1024, 'KB →', os.path.getsize(out) // 1024, 'KB')
main()
