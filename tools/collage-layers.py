"""碰一碰「撕纸拼贴」动画的图层：从周边插画里剪出鸟（可以拆成几块，像纸偶一样能动）和一条条撕纸风景。
每只鸟一份配方 tools/collage/<鸟>.py，里面写 def make(T): …，用 T 里的函数剪图，最后 T.save('图层名', 图)。
输出 assets/atlas/collage/<鸟>-<图层名>.webp。动画在 src/features/collage-<鸟>.js，引擎是 src/features/collage.js。
用法：PYTHONPATH=D:/hl-tools/py python tools/collage-layers.py [鸟 …]

T 的函数（图都是 PIL RGBA 或 RGB，坐标都是占原图的比例）：
  T.art                      原插画（RGB）
  T.mask(box)                IS-Net 抠出来的鸟，整张原图大小的 0–1 数组；box 是先裁到哪一块再抠
  T.poly(points)             多边形蒙版，0–1 数组，和原图一样大
  T.empty(mask, grow, mode)  把鸟挖掉再补上的背景。默认用 LaMa 模型补；mode 'rows' 按行从左右两边接过来（天空、水面、雪坡），'cv' 用 OpenCV 修补（碎一点的画面）
  T.scissors(mask, rim)      按蒙版剪下来，留一圈剪纸白边，返回 (图, 裁切框)；裁切框是占原图的比例，用来在动画里对位置
  T.strip(img, box, line)    从 img（原图大小）上撕下一条：box 裁哪一块，line 是上缘的走向 [(x, y) …]（占这一块的比例），省略就四边都是撕的
  T.shade(img, blur, dy, op) 给剪下来的图垫一圈淡影子
  T.save(name, img, long)    存成 webp，长边不超过 long（默认 1000）
"""
import importlib.util, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, 'assets', 'atlas', 'collage')
LAMA = os.environ.get('LAMA_MODEL', 'D:/hl-tools/models/big-lama.pt')


def module(path, name):
    s = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m


C = module(os.path.join(HERE, 'atlas-cover.py'), 'atlas_cover')  # 抠图、撕纸的毛边和封面用同一套
ART = {'blue-eared-pheasant': 'ill-blue-eared-pheasant', 'chinese-monal': 'ill-chinese-monal-v2', 'golden-pheasant': 'ill-golden-pheasant', 'golden-eagle': 'ill-golden-eagle', 'black-necked-crane': 'ill-black-necked-crane'}


def shade(im, blur=5, dy=4, op=.34, pad=0, tint=(20, 34, 48)):
    """给剪纸垫一圈淡影子，叠在一起时分得出前后；影子只分几档浓淡，文件小一半"""
    if pad: q = Image.new('RGBA', (im.width + pad * 2, im.height + pad * 2), (0, 0, 0, 0)); q.paste(im, (pad, pad)); im = q
    a = np.asarray(im).astype(float); k = a[..., 3:] / 255; s = ndi.gaussian_filter(np.roll(a[..., 3], dy, 0) / 255, blur)[..., None] * op; s = np.round(s * 20) / 20; o = k + s * (1 - k)
    return Image.fromarray(np.dstack([(a[..., :3] * k + np.array(tint) * s * (1 - k)) / np.maximum(o, 1e-3), o * 255]).astype('u1'), 'RGBA')


class Tools:
    shade = staticmethod(shade)
    sess = lama = None

    def __init__(self, bird):
        self.bird = bird; self.art = Image.open(os.path.join(ROOT, 'assets', 'shop', ART[bird] + '.webp')).convert('RGB'); self.W, self.H = self.art.size; self.total = 0

    def mask(self, box=(0, 0, 1, 1), thr=.3):
        if Tools.sess is None:
            import onnxruntime as ort
            Tools.sess = ort.InferenceSession(C.MODEL, providers=['CPUExecutionProvider'])
        b = [round(v * s) for v, s in zip(box, (self.W, self.H, self.W, self.H))]; m = C.isnet(Tools.sess, self.art.crop(b)) > thr
        lab, n = ndi.label(m); size = ndi.sum(m, lab, range(1, n + 1)); m = np.isin(lab, [i + 1 for i in range(n) if size[i] > size.max() * .01])
        m = ndi.binary_fill_holes(ndi.binary_closing(np.pad(m, 30), iterations=5))[30:-30, 30:-30]
        out = np.zeros((self.H, self.W)); out[b[1]:b[3], b[0]:b[2]] = m; return out

    def poly(self, pts):
        M = Image.new('L', self.art.size); ImageDraw.Draw(M).polygon([(x * self.W, y * self.H) for x, y in pts], fill=255); return np.asarray(M) / 255.

    def empty(self, mask, grow=9, mode='lama', img=None):
        a = np.asarray(img or self.art).astype(float); m = ndi.binary_dilation(mask > .5, iterations=grow)
        if mode == 'lama':
            import torch
            if Tools.lama is None: Tools.lama = torch.jit.load(LAMA, map_location='cpu').eval()
            w, h = -(-self.W // 8) * 8, -(-self.H // 8) * 8; pad = lambda x: np.pad(x, ((0, h - self.H), (0, w - self.W)) + ((0, 0),) * (x.ndim - 2), mode='edge')
            with torch.no_grad(): r = Tools.lama(torch.from_numpy(pad(a).transpose(2, 0, 1)[None] / 255).float(), torch.from_numpy(pad(m.astype('f4'))[None, None]).float())[0].numpy().transpose(1, 2, 0)[:self.H, :self.W] * 255
            f = ndi.gaussian_filter(m.astype(float), 1.5)[..., None]; return Image.fromarray(np.clip(r * f + a * (1 - f), 0, 255).astype('u1'))
        if mode == 'cv':
            import cv2
            return Image.fromarray(cv2.inpaint(a.astype('u1'), (m * 255).astype('u1'), 7, cv2.INPAINT_TELEA))
        base = np.dstack([ndi.gaussian_filter1d(np.where(m, 0, a[..., i]), 5, axis=1) for i in range(3)]) / np.maximum(ndi.gaussian_filter1d((~m).astype(float), 5, axis=1), 1e-3)[..., None]; o = a.copy(); xs = np.arange(self.W)
        for y in range(self.H):
            r = m[y]
            if not r.any() or r.all(): continue
            lab, n = ndi.label(r)
            for i in range(1, n + 1):
                k = np.where(lab == i)[0]; l, q = k[0] - 1, k[-1] + 1; cl = base[y, l] if l >= 0 else None; cr = base[y, q] if q < self.W else None
                cl = cr if cl is None else cl; cr = cl if cr is None else cr; f = ((xs[k] - l) / (q - l))[:, None]; f = f * f * (3 - 2 * f); o[y, k] = cl * (1 - f) + cr * f
        s = np.dstack([ndi.gaussian_filter1d(o[..., i], 1.6, axis=0) for i in range(3)]); o = np.where(m[..., None], s + np.random.default_rng(1).normal(0, 2.2, a.shape[:2])[..., None], a)
        return Image.fromarray(np.clip(o, 0, 255).astype('u1'))

    def scissors(self, mask, rim=5):
        k = 2; p = rim * k + 6; ys, xs = np.where(mask > .5); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); size = ((b[2] - b[0]) * k, (b[3] - b[1]) * k)
        a = np.pad(np.asarray(Image.fromarray((mask * 255).astype('u1')).crop(b).resize(size, Image.LANCZOS)) / 255., p); c = np.pad(np.asarray(self.art.crop(b).resize(size, Image.LANCZOS)).astype(float), ((p, p), (p, p), (0, 0)), mode='edge')
        d = ndi.gaussian_filter(ndi.distance_transform_edt(a < .5), 2); e = np.clip(rim * k - d + .5, 0, 1); a = ndi.gaussian_filter(a, .8)[..., None]
        im = Image.fromarray(np.dstack([c * a + np.array([255, 252, 243]) * (1 - a), np.maximum(e, a[..., 0]) * 255]).astype('u1'), 'RGBA')
        q = p / k; return im, ((b[0] - q) / self.W, (b[1] - q) / self.H, (b[2] + q) / self.W, (b[3] + q) / self.H)

    def strip(self, img, box, line=None, width=1100, rim=9):
        c = img.crop((int(box[0] * self.W), int(box[1] * self.H), int(box[2] * self.W), int(box[3] * self.H))); c = c.resize((width, round(c.height * width / c.width)), Image.LANCZOS); return C.torn(c, line, rim=rim)

    def save(self, name, im, long=1000, quality=80):
        im = im.copy(); im.thumbnail((long, long), Image.LANCZOS); os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, f'{self.bird}-{name}.webp'); im.save(p, 'WEBP', quality=quality, alpha_quality=88, method=6)
        kb = os.path.getsize(p) / 1024; self.total += kb; print(f'  {name} {im.size} {kb:.0f} KB')


if __name__ == '__main__':
    for b in sys.argv[1:] or [k for k in ART if os.path.exists(os.path.join(HERE, 'collage', k + '.py'))]:
        print(b); T = Tools(b); module(os.path.join(HERE, 'collage', b + '.py'), 'recipe_' + b.replace('-', '_')).make(T); print(f'  共 {T.total:.0f} KB')
