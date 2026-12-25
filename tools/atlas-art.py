"""把「九种小鸟」插画拆成单只，给山鸟图鉴和周边芯片的碰一碰动画用（features/atlas.js、features/tapintro.js）。
原图 assets-src/birds/nine-birds.png（项目组素材包 11-5.zip 里的「鸟类九种_习作.png」，771×1024，不提交），
输出 assets/atlas/<id>.webp：米黄底、鸟居中、放大三倍。原图里每只只有 250 像素左右，屏幕上够用，印刷不够。
做法：按框裁出一只，和纸色差得多的像素里只留连成片的大块（鸟和它站的树枝），隔壁露进来的零碎换回纸色。
用法：python tools/atlas-art.py
"""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(ROOT, 'assets-src', 'birds', 'nine-birds.png'), os.path.join(ROOT, 'assets', 'atlas')
# 框按 1200 宽量：左, 上, 右, 下。第一行左那只暂时当戴菊用，以后重画再换
BOX = {'s1': (805, 70, 1180, 560), 's3': (25, 50, 390, 555), 's4': (825, 525, 1135, 1000), 's5': (12, 570, 415, 975),
       'thrush': (320, 1025, 790, 1465), 'tit': (780, 1005, 1198, 1485)}
PAPER = np.array([238, 227, 202], float)   # 比原图的纸深一档，白冠、白脸颊才看得出来
SIZE = 840


def main():
    im = Image.open(SRC).convert('RGB'); k = im.width / 1200
    os.makedirs(OUT, exist_ok=True)
    for name, b in BOX.items():
        c = im.crop(tuple(round(v * k) for v in b)); a = np.asarray(c).astype(float)
        edge = np.concatenate([a[:3].reshape(-1, 3), a[-3:].reshape(-1, 3)]); ref = np.median(edge, 0)
        d = np.sqrt(((a - ref) ** 2).sum(-1))
        white = np.clip((a[..., 2] - ref[2] - 5) / 7, 0, 1)          # 纸偏黄，纯白的羽毛蓝通道更高，单独认
        solid = ndi.binary_closing((d > 26) | (white > .5), iterations=2)
        lab, n = ndi.label(solid); size = ndi.sum(solid, lab, range(1, n + 1)); big = size.max()
        h, w = solid.shape; keep = np.zeros_like(solid)
        for i in range(n):
            part = lab == i + 1; ys, xs = np.where(part)
            touch = (xs.min() < 2) + (xs.max() > w - 3) + (ys.min() < 2) + (ys.max() > h - 3)
            if size[i] == big or (size[i] > big * .012 and not touch): keep |= part
        alpha = np.maximum(np.clip((d - 8) / 18, 0, 1), white) * ndi.binary_dilation(keep, iterations=3)
        # 围起来的纸色：上半身的是白羽毛（黑冠山雀的脸颊），留着；下面的是腿和树枝之间的空当，换成纸
        full = keep.copy(); hl, hn = ndi.label(ndi.binary_fill_holes(keep) & ~keep)
        for i in range(hn):
            part = hl == i + 1
            if np.where(part)[0].mean() < h * .6 or part.sum() < 60: full |= part
            else: alpha[ndi.binary_dilation(part, iterations=1) & (white > 0) & (d < 26)] = 0
        alpha = np.maximum(alpha, ndi.gaussian_filter(ndi.binary_erosion(full, iterations=2).astype(float), .7))[..., None]
        a = a * alpha + PAPER * (1 - alpha)
        ys, xs = np.where(keep); x0, x1, y0, y1 = max(0, xs.min() - 3), min(w, xs.max() + 4), max(0, ys.min() - 3), min(h, ys.max() + 4)
        bird = Image.fromarray(np.clip(a[y0:y1, x0:x1], 0, 255).astype('uint8'))
        s = SIZE * .84 / max(bird.size); bird = bird.resize((round(bird.width * s), round(bird.height * s)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2.4, 70, 2))
        o = Image.new('RGB', (SIZE, SIZE), tuple(int(v) for v in PAPER)); o.paste(bird, ((SIZE - bird.width) // 2, (SIZE - bird.height) // 2))
        p = os.path.join(OUT, name + '.webp'); o.save(p, 'WEBP', quality=84, method=6); print(name, bird.size, os.path.getsize(p) // 1024, 'KB')


if __name__ == '__main__':
    main()
