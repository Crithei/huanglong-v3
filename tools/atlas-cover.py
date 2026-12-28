"""山鸟图鉴的封面拼贴：从七张周边插画里剪出鸟（留一圈剪纸白边），把插画里的雪山、林石、湿地撕成纸条，叠成一整张。
标题、张数和「翻开」的提示是网页文字，压在中间那张撕纸和底边上，不画进图里（样式见 styles/sound.css 的 .is-atlas .at-cover）。
输出 assets/atlas/cover.webp（800 × 1290，和手册一页的比例接近，页面上用 object-fit: cover）。
用法：PYTHONPATH=D:/hl-tools/py python tools/atlas-cover.py
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, 'assets')
MODEL = os.environ.get('ISNET_MODEL', 'D:/hl-tools/models/isnet-general-use.onnx')
W, H = 800, 1290
rng = np.random.default_rng(7)

# 插画、裁切框（左, 上, 右, 下，占原图比例）、要剪掉的多边形（占裁切框比例）
BIRDS = {
    'bep': ('shop/ill-blue-eared-pheasant', (.12, .14, 1, .76), []),
    'monal': ('shop/ill-chinese-monal-v2', (.12, .13, .98, .66), [[(.50, 0), (1, 0), (1, .16), (.80, .125), (.66, .07), (.50, .045)]]),
    'pheasant': ('shop/ill-golden-pheasant', (0, .15, .95, 1), []),
    'eagle': ('shop/ill-golden-eagle', (0, 0, 1, 1), []),
    'crane': ('shop/ill-black-necked-crane', (.1, .08, 1, .82), []),
    'tit': ('atlas/tit', (0, 0, 1, 1), []),
    'thrush': ('atlas/thrush', (0, 0, 1, 1), []),
}


def load(name, box):
    im = Image.open(os.path.join(A, name + '.webp')).convert('RGB'); w, h = im.size
    return im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))


def isnet(sess, im):
    s = max(im.size); sq = Image.new('RGB', (s, s), tuple(int(v) for v in np.asarray(im).reshape(-1, 3).mean(0))); o = ((s - im.width) // 2, (s - im.height) // 2); sq.paste(im, o)
    x = (np.asarray(sq.resize((1024, 1024), Image.LANCZOS)).astype('f4') / 255 - .5).transpose(2, 0, 1)[None]
    y = sess.run(None, {sess.get_inputs()[0].name: x})[0][0, 0]; y = (y - y.min()) / (np.ptp(y) + 1e-6)
    return np.asarray(Image.fromarray((y * 255).astype('u1')).resize((s, s), Image.LANCZOS).crop((o[0], o[1], o[0] + im.width, o[1] + im.height))) / 255.


def scissors(sess, key, height, rim=6):
    """剪下一只鸟：缩到成品大小再剪，白边是整圈往外留的纸，缝隙和羽毛里的浅色都连着原画一起留下"""
    name, box, drop = BIRDS[key]; im = load(name, box); m = isnet(sess, im); w, h = im.size
    for q in drop:
        M = Image.new('L', im.size); ImageDraw.Draw(M).polygon([(x * w, y * h) for x, y in q], fill=255); m = m * (1 - np.asarray(M) / 255.)
    solid = m > .3; lab, n = ndi.label(solid); size = ndi.sum(solid, lab, range(1, n + 1)); solid = np.isin(lab, [i + 1 for i in range(n) if size[i] > size.max() * .01])
    r = max(3, int(h * .008)); solid = ndi.binary_fill_holes(ndi.binary_closing(np.pad(solid, 40), ndi.generate_binary_structure(2, 1), iterations=r))[40:-40, 40:-40]
    ys, xs = np.where(solid); bb = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); k = height / (bb[3] - bb[1]); size2 = (round((bb[2] - bb[0]) * k), height); p = rim + 4
    a = np.pad(np.asarray(Image.fromarray((solid * 255).astype('u1')).crop(bb).resize(size2, Image.LANCZOS)) / 255., p)
    c = np.pad(np.asarray(im.crop(bb).resize(size2, Image.LANCZOS)).astype(float), ((p, p), (p, p), (0, 0)), mode='edge')
    d = ndi.gaussian_filter(ndi.distance_transform_edt(a < .5), 1.6); edge = np.clip(rim - d + .5, 0, 1); a = ndi.gaussian_filter(a, .6)[..., None]
    return Image.fromarray(np.dstack([c * a + np.array([255, 252, 243]) * (1 - a), np.maximum(edge, a[..., 0]) * 255]).astype('u1'), 'RGBA')


def noise(shape, scales):
    out = np.zeros(shape)
    for s, amp in scales:
        g = rng.standard_normal((int(shape[0] / s) + 3, int(shape[1] / s) + 3))
        out += amp * np.asarray(Image.fromarray(g.astype('f4')).resize((shape[1], shape[0]), Image.BICUBIC))
    return out


def torn(im, line=None, pad=26, rim=9):
    """撕纸：边缘按噪声起伏，露出一圈宽窄不一的白色纸芯。line 是上缘的高低走向 [(x, y), …]（占比例），省略就是一整张"""
    w, h = im.size; M = Image.new('L', (w + pad * 2, h + pad * 2)); pts = [(x * w + pad, y * h + pad) for x, y in line] + [(w + pad, h + pad), (pad, h + pad)] if line else [(pad, pad), (w + pad, pad), (w + pad, h + pad), (pad, h + pad)]
    ImageDraw.Draw(M).polygon(pts, fill=255); m = np.asarray(M) > 127
    d = ndi.distance_transform_edt(m) - ndi.distance_transform_edt(~m); d = d + noise(d.shape, [(70, 5), (22, 2.6), (6, 1.3), (2, .5)])
    core = np.clip(d - rim - noise(d.shape, [(40, 3.4), (9, 1.6)]) + .5, 0, 1)[..., None]; a = np.clip(d + .5, 0, 1)
    c = np.pad(np.asarray(im.convert('RGB')).astype(float), ((pad, pad), (pad, pad), (0, 0)), mode='edge'); paper = np.array([252, 248, 238]) + noise(d.shape, [(3, 3), (1.5, 2)])[..., None]
    return Image.fromarray(np.dstack([np.clip(c * core + paper * (1 - core), 0, 255), a * 255]).astype('u1'), 'RGBA')


def put(base, im, x, y, rot=0, shadow=(3, 6, 7, .42)):
    if rot: im = im.rotate(rot, Image.BICUBIC, expand=True)
    dx, dy, blur, op = shadow; s = Image.new('RGBA', base.size); k = Image.new('RGBA', im.size, (8, 22, 30, 255)); k.putalpha(im.getchannel('A').point(lambda v: int(v * op))); s.paste(k, (x + dx, y + dy)); base.alpha_composite(s.filter(ImageFilter.GaussianBlur(blur)))
    t = Image.new('RGBA', base.size); t.paste(im, (x, y)); base.alpha_composite(t)


def tape(w, h, color):
    t = Image.new('RGBA', (w, h), color); a = np.asarray(t).copy(); e = 3 + 3 * (np.arange(h) % 8 > 3)
    for y in range(h): a[y, :e[y], 3] = 0; a[y, w - e[y]:, 3] = 0
    return Image.fromarray(a, 'RGBA')


def scene(name, box, width):
    im = load(name, box); return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


def main():
    import onnxruntime as ort
    sess = ort.InferenceSession(MODEL, providers=['CPUExecutionProvider'])
    cut = lambda k, h, **o: scissors(sess, k, h, **o)
    base = Image.new('RGBA', (W, H), (31, 74, 99, 255))
    sky = scene('shop/ill-black-necked-crane', (0, 0, 1, .13), 1000).resize((900, 640), Image.LANCZOS)
    put(base, torn(sky), -70, -60)
    peak = scene('shop/ill-chinese-monal-v2', (0, .085, .47, .185), 900)
    put(base, torn(peak, [(0, .42), (.16, .2), (.3, .34), (.46, .06), (.62, .3), (.8, .12), (1, .34)]), -70, 300)
    put(base, torn(scene('shop/ill-golden-pheasant', (0, 0, .66, .17), 560)), -120, -50, 4)
    put(base, torn(scene('shop/ill-blue-eared-pheasant', (0, .64, 1, 1), 900), [(0, .12), (.2, 0), (.45, .12), (.7, .04), (1, .16)]), -50, 545)
    put(base, cut('eagle', 480), 398, -14, -4)
    put(base, cut('pheasant', 600), -4, 318, 4) # 尾巴末端压在下面那条雪坡里
    put(base, cut('bep', 300), 440, 470)
    put(base, torn(scene('shop/ill-chinese-monal-v2', (0, .62, 1, .93), 900), [(0, 0), (.2, .02), (.6, .12), (1, .02)]), -50, 860)
    put(base, torn(scene('shop/ill-black-necked-crane', (0, .8, 1, 1), 900), [(0, .22), (.3, .1), (.55, .2), (1, 0)]), -50, 1060)
    slip = Image.new('RGB', (590, 268), (245, 237, 216)); n = noise((268, 590), [(3, 3), (1.4, 3), (60, 3)])[..., None]
    put(base, torn(Image.fromarray(np.clip(np.asarray(slip) + n, 0, 255).astype('u1')), rim=6), 78, 716, 1.2)
    put(base, cut('monal', 300), 24, 966, 4)
    put(base, cut('crane', 318), 510, 962)
    put(base, cut('tit', 176, rim=5), 196, 142)
    put(base, cut('thrush', 146, rim=5), 312, 1008, 3)
    put(base, tape(110, 34, (226, 178, 84, 205)), 92, 722, 32, (1, 2, 2, .25)); put(base, tape(100, 32, (196, 85, 58, 205)), 610, 716, -28, (1, 2, 2, .25))
    p = os.path.join(A, 'atlas', 'cover.webp'); base.convert('RGB').save(p, 'WEBP', quality=84, method=6); print(base.size, os.path.getsize(p) // 1024, 'KB')


if __name__ == '__main__':
    main()
