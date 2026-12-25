"""白顶溪鸲（s5）的两张图单独抠：碰一碰用的水彩 assets/sound/plate-s5.webp，栈道手册鸟页的照片 assets/sound/bird-s5.webp。
通用的 plate-cutout.py / bird-cutout.py 抠不好它：水彩的白冠颜料泛黄，和纸一个色；照片里的后爪压在白石头上。
这里先在鸟附近裁小再跑 IS-Net，描轮廓补回白冠和后爪，去掉边缘串进来的背景色和紫边。
用法：PYTHONPATH=D:/hl-tools/py python tools/redstart-cutout.py
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
import onnxruntime as ort
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; OUT = R + 'assets/sound/'
sess = ort.InferenceSession('D:/hl-tools/models/isnet-general-use.onnx', providers=['CPUExecutionProvider'])
def isnet(im):
    side = max(im.size); sq = Image.new('RGB', (side, side), tuple(int(v) for v in np.asarray(im).reshape(-1, 3).mean(0))); o = ((side - im.width) // 2, (side - im.height) // 2); sq.paste(im, o)
    x = (np.asarray(sq.resize((1024, 1024), Image.LANCZOS)).astype(np.float32) / 255 - .5).transpose(2, 0, 1)[None]
    y = sess.run(None, {sess.get_inputs()[0].name: x})[0][0, 0]; y = (y - y.min()) / (np.ptp(y) + 1e-6)
    m = Image.fromarray((y * 255).astype('uint8')).resize((side, side), Image.LANCZOS).crop((o[0], o[1], o[0] + im.width, o[1] + im.height))
    return np.asarray(m).astype(float) / 255
def biggest(a, grow=3):
    l, n = ndi.label(a > .4); z = ndi.sum(a > .4, l, range(1, n + 1)); return a * ndi.binary_dilation(l == 1 + int(np.argmax(z)), iterations=grow)
def clean(rgb, a, inner=.97):
    """边缘颜色用最近的内部像素替掉，去掉背景串色"""
    core = a > inner; core = ndi.binary_erosion(core, iterations=2)
    i = ndi.distance_transform_edt(~core, return_distances=False, return_indices=True)
    near = rgb[i[0], i[1]]; w = np.clip((1 - ndi.gaussian_filter(core.astype(float), .8)) * 1.6, 0, 1)[..., None]
    return rgb * (1 - w) + near * w
def save(rgb, a, path, long):
    o = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a * 255]).astype('uint8'), 'RGBA')
    b = o.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox(); p = 6; o = o.crop((max(0, b[0] - p), max(0, b[1] - p), b[2] + p, b[3] + p)); o.thumbnail((long, long), Image.LANCZOS)
    o.save(path, 'WEBP', quality=88, alpha_quality=95, method=6); print(path, o.size, os.path.getsize(path) // 1024, 'KB'); return o

# ---- 照片 ----
im = Image.open(R + 'assets-src/birds/s5-photo-c.jpg').convert('RGB'); k = im.width / 1300
c = im.crop(tuple(int(v * k) for v in (450, 205, 1190, 745))); c = c.resize((c.width * 2, c.height * 2), Image.LANCZOS); q = 2 * k
rgb = np.asarray(c).astype(float); m = isnet(c)
hl = c.crop((0, 0, int(330 * q), int(330 * q))); m2 = isnet(hl); m[:m2.shape[0], :m2.shape[1]] = np.maximum(m[:m2.shape[0], :m2.shape[1]] * 1, 0)   # 头部细看一遍
P = lambda pts, off: [((x - off[0]) * q, (y - off[1]) * q) for x, y in pts]
a = np.clip((m - .3) / .5, 0, 1)
yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; X, Y = xx / q + 450, yy / q + 205
lum = rgb.mean(-1)
# 后趾和后爪压在亮石头上，模型认不出来：照原片描轮廓补回；前趾下沿多带的石头裁掉
toe = [(743, 684), (750, 676), (760, 676), (768, 671.5), (776, 668), (784, 664), (792, 662.6), (800, 664), (806, 668.6), (810, 675.5), (811.2, 682), (808, 676.5), (803, 671.5), (797, 669), (790, 669.6), (784, 672), (781, 675.5), (783.5, 680), (782.5, 684), (762, 685.4), (743, 686)]
M = Image.new('L', c.size, 0); ImageDraw.Draw(M).polygon(P(toe, (450, 205)), fill=255); a = np.maximum(a, ndi.gaussian_filter(np.asarray(M) / 255., 1.3))
low = np.interp(X, [626, 640, 644, 653, 657, 672, 684, 700, 715, 735, 760, 784], [740, 740, 713.5, 713.5, 707.5, 705.5, 702.5, 695.5, 688.8, 685, 685.6, 684.5]); a = np.where((X > 641) & (X < 784) & (Y > low), 0, a)
edge = ndi.distance_transform_edt(a > .5); fr = np.clip(1 - edge / 9, 0, 1) * ((rgb[..., 2] - rgb[..., 1] > 10) & (lum < 175)); g_ = lum[..., None] * .8 + np.array([3, 2, 0]); rgb = rgb * (1 - fr[..., None]) + g_ * fr[..., None]
a = biggest(ndi.gaussian_filter(a, .8))
save(clean(rgb, a), a, OUT + 'bird-s5.webp', 900)

# ---- 水彩 ----
im = Image.open(R + 'assets-src/birds/s45-plate-watercolour.jpg').convert('RGB'); W, H = im.size
bx = (int(.035 * W), int(.03 * H), int(.6 * W), int(.6 * H)); c = im.crop(bx); f = c.width / 1300
rgb = np.asarray(c).astype(float); lum = rgb.mean(-1); sat = np.ptp(rgb, axis=-1)
red = rgb[..., 0] - (rgb[..., 1] + rgb[..., 2]) / 2
a = np.maximum(np.clip((150 - lum) / 40, 0, 1), np.clip((red - 62) / 26, 0, 1))
# 白冠：沿原画边缘描的轮廓（1300 宽坐标），下缘压进黑色头羽里，不会留缝
cap = [(906, 122), (916, 103), (930, 88), (946, 71), (964, 58), (984, 48), (1006, 41), (1030, 38), (1054, 37), (1078, 38), (1102, 43), (1126, 50), (1148, 60), (1168, 74), (1184, 88), (1196, 101), (1180, 104), (1150, 84), (1110, 74), (1060, 72), (1015, 84), (985, 104), (960, 122), (930, 126)]
M = Image.new('L', c.size, 0); ImageDraw.Draw(M).polygon([(x * f, y * f) for x, y in cap], fill=255); mm = ndi.gaussian_filter(np.asarray(M) / 255., 2.2)
a = np.maximum(a, mm); a = biggest(a, 2); fill = ndi.binary_fill_holes(a > .5); hole = fill & (a <= .5); l, n = ndi.label(hole)
if n: z = ndi.sum(hole, l, range(1, n + 1)); a = np.maximum(a, ndi.gaussian_filter(np.isin(l, [i + 1 for i in range(n) if z[i] < 4000 * f * f]).astype(float), 1))
rgb2 = clean(rgb, a, .9)
# 颜料泛黄：把白冠提回暖白，保留原来的笔触明暗；外沿给一点灰，放在浅底上也看得出轮廓
lite = mm * np.clip((lum - 120) / 40, 0, 1); tone = np.clip(lum / np.percentile(lum[mm > .9], 80), .8, 1.04)
white = np.stack([252 * tone, 250 * tone, 243 * tone], -1); d = ndi.distance_transform_edt(a > .5); rim = np.clip(1 - d / (7 * f), 0, 1) * lite
rgb2 = rgb2 * (1 - lite[..., None]) + white * lite[..., None]; rgb2 = rgb2 * (1 - rim[..., None] * .55) + np.array([146, 142, 130]) * rim[..., None] * .55
save(rgb2, ndi.gaussian_filter(a, .7), OUT + 'plate-s5.webp', 1100)
