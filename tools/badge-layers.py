"""把 Nano Banana 3 出的徽章图层整理成网页用的素材，并重写 src/data/badges3d.js。

原始图放在 D:/forclaude/nanobanana/hl-badges/<id>/：
  full.jpg              完整徽章（法线图和缩略图都以它为准）
  layer_0.png … layer_N.png   图层分解结果（可选），0 是补全后的背景，最后一层是金边或贴纸白边；没有就只用 full.jpg 一层
  normal.png            表面法线图（可选，没有就只用 CSS 扫光）
  meta.json             {"kind": "metal|sticker", "z": [0, .35, ...]}（可选，z 不写就按层数均分）

用法：python tools/badge-layers.py [id ...]   不写 id 就处理全部。
输出到 assets/badges3d/<id>/：l0.webp…（1024px）、flat.webp 和 normal.webp（512px，给 WebGL 打光）、thumb.webp（240px，格子里用）。
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = Path('D:/forclaude/nanobanana/hl-badges')
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'badges3d'
SIZE, LIGHT, THUMB = 1024, 512, 240


def circle_of(img_rgb, layers):
    """找徽章外圈，返回 (cx, cy, r)。有分层时用最后一层（金边）的不透明区域；
    只有原图时沿外缘拟合圆：投影是渐变的，梯度弱，只取锐利边缘就不会把投影算进来（否则圆心偏、左上被裁）。"""
    if layers and layers[-1].mode == 'RGBA':
        a = np.asarray(layers[-1].getchannel('A')) > 40
        if a.sum() > 1000:
            ys, xs = np.nonzero(a)
            return (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, max(xs.max() - xs.min(), ys.max() - ys.min()) / 2
    g = np.asarray(img_rgb.convert('L').filter(ImageFilter.GaussianBlur(1.5))).astype(float)
    m = np.zeros_like(g)
    m[:-1, :-1] = np.hypot(np.abs(np.diff(g, axis=1))[:-1], np.abs(np.diff(g, axis=0))[:, :-1])
    H, W = g.shape
    a = m > 6
    cols, rows = np.nonzero(a.sum(0) > 8)[0], np.nonzero(a.sum(1) > 8)[0]
    cx, cy = (cols.min() + cols.max()) / 2, (rows.min() + rows.max()) / 2
    R = max(cols.max() - cols.min(), rows.max() - rows.min()) / 2
    for _ in range(3):
        pts = []
        for t in np.linspace(0, 2 * np.pi, 720, endpoint=False):
            rs = np.arange(R * .85, R * 1.15)
            xs, ys = (cx + rs * np.cos(t)).astype(int), (cy + rs * np.sin(t)).astype(int)
            ok = (xs >= 0) & (xs < W) & (ys >= 0) & (ys < H)
            hit = np.nonzero(m[ys[ok], xs[ok]] > 12)[0]
            if len(hit):
                pts.append((xs[ok][hit[-1]], ys[ok][hit[-1]]))
        P = np.array(pts, float)
        for _ in range(4):   # 最小二乘拟合圆，逐轮剔除离群点
            A = np.c_[2 * P[:, 0], 2 * P[:, 1], np.ones(len(P))]
            c = np.linalg.lstsq(A, (P ** 2).sum(1), rcond=None)[0]
            cx, cy = c[0], c[1]
            R = np.sqrt(c[2] + cx * cx + cy * cy)
            d = np.abs(np.hypot(P[:, 0] - cx, P[:, 1] - cy) - R)
            P = P[d < max(3, np.median(d) * 2.5)]
    return cx, cy, R + 4   # 外缘滚花留一点余量


def disc(size, cx, cy, r, feather=1.5):
    yy, xx = np.mgrid[0:size[1], 0:size[0]]
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    return Image.fromarray((np.clip((r - d) / feather + .5, 0, 1) * 255).astype(np.uint8))


def crop_box(cx, cy, r, pad=1.03):
    h = r * pad
    return (round(cx - h), round(cy - h), round(cx + h), round(cy + h))


def do(id_):
    d = SRC / id_
    full = Image.open(d / 'full.jpg').convert('RGB')
    layers = [Image.open(p) for p in sorted(d.glob('layer_*.png'), key=lambda p: int(p.stem.split('_')[1]))]
    layers = [l.convert('RGBA') if l.size == full.size else l.convert('RGBA').resize(full.size, Image.LANCZOS) for l in layers]
    meta = json.loads((d / 'meta.json').read_text('utf8')) if (d / 'meta.json').exists() else {}
    kind = meta.get('kind', 'metal')
    single = not layers   # 没有分层就只用原图一层，立体感全靠法线打光和整枚倾斜
    cx, cy, r = circle_of(full, layers)
    box = crop_box(cx, cy, r)
    if single and kind == 'sticker':
        # 单张贴纸：灰底上找白边外形。阈值取高一点，避开淡淡的投影；再从角落灌水，把里面的空洞补实
        px = np.asarray(full).astype(int)
        bg = np.median(np.concatenate([px[:8, :8].reshape(-1, 3), px[-8:, -8:].reshape(-1, 3)]), axis=0)
        m = Image.fromarray(((np.abs(px - bg).sum(-1) > 120) * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))
        ImageDraw.floodfill(m, (0, 0), 128)
        mask = Image.fromarray(((np.asarray(m) != 128) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
        ys, xs = np.nonzero(np.asarray(mask) > 128)
        cx, cy, r = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, max(xs.max() - xs.min(), ys.max() - ys.min()) / 2
        box = crop_box(cx, cy, r, 1.06)
    elif kind == 'sticker':
        # 分层贴纸：用合成后所有图层的不透明区域做外形
        mask = Image.new('L', full.size, 0)
        for l in layers[1:]:
            mask = Image.fromarray(np.maximum(np.asarray(mask), np.asarray(l.getchannel('A'))))
        mask = mask.filter(ImageFilter.MaxFilter(5))
    else:
        mask = disc(full.size, cx, cy, r)
    out = OUT / id_
    out.mkdir(parents=True, exist_ok=True)
    for f in out.glob('*.webp'):
        f.unlink()

    def save(im, name, size, q=86):
        im.crop(box).resize((size, size), Image.LANCZOS).save(out / name, 'WEBP', quality=q, method=6)

    n = len(layers)
    z = meta.get('z') or [round(i / max(1, n - 1), 2) for i in range(n)]
    srcs = []
    if single:
        layers, n = [], 1
        one = full.convert('RGBA'); one.putalpha(mask)
        save(one, 'l0.webp', SIZE)
        srcs.append({'src': f'assets/badges3d/{id_}/l0.webp', 'z': .5})
    for i, l in enumerate(layers):
        if i == 0:  # 背景层：外圈以外的底色去掉
            if kind != 'sticker':
                # 背景在最后面，倾斜时位移最大；以徽章中心放大一点，免得边缘从金边里侧露缝
                s = 1.1
                big = l.resize((round(l.width * s), round(l.height * s)), Image.LANCZOS)
                l = big.crop((round(cx * s - cx), round(cy * s - cy), round(cx * s - cx) + l.width, round(cy * s - cy) + l.height))
            a = np.minimum(np.asarray(l.getchannel('A')), np.asarray(mask))
            l = l.copy(); l.putalpha(Image.fromarray(a))
        save(l, f'l{i}.webp', SIZE)
        srcs.append({'src': f'assets/badges3d/{id_}/l{i}.webp', 'z': z[i]})
    flat = full.convert('RGBA'); flat.putalpha(mask)
    save(flat, 'thumb.webp', THUMB, 88)
    if single:   # 单张时 WebGL 直接拿 l0 着色，不另存 flat
        flat_src = srcs[0]['src']
    else:
        save(flat, 'flat.webp', LIGHT, 90)
        flat_src = f'assets/badges3d/{id_}/flat.webp'
    entry = {'kind': kind, 'thumb': f'assets/badges3d/{id_}/thumb.webp', 'flat': flat_src, 'layers': srcs}
    if (d / 'normal.png').exists() or (d / 'normal.jpg').exists():
        nm = Image.open(next(p for p in (d / 'normal.png', d / 'normal.jpg') if p.exists())).convert('RGB').resize(full.size, Image.LANCZOS)
        nm = nm.convert('RGBA'); nm.putalpha(mask)
        save(nm, 'normal.webp', SIZE if single else LIGHT, 92)
        entry['normal'] = f'assets/badges3d/{id_}/normal.webp'
    (out / 'entry.json').write_text(json.dumps(entry, ensure_ascii=False), 'utf8')
    kb = sum(f.stat().st_size for f in out.glob('*.webp')) // 1024
    print(f'{id_}: {n} 层, {kind}, {kb} KB')


def manifest():
    items = {p.parent.name: json.loads(p.read_text('utf8')) for p in sorted(OUT.glob('*/entry.json'))}
    body = json.dumps(items, ensure_ascii=False, indent=2)
    (ROOT / 'src' / 'data' / 'badges3d.js').write_text(
        '/* 立体徽章素材清单：由 tools/badge-layers.py 生成，不要手改。\n'
        '   图层来自 Nano Banana 3 的图层分解（layer 0 背景，后面每层透明底），z 越大越靠前；flat/normal 给 WebGL 打光用，thumb 给格子用。 */\n'
        f'HL.data.badges3d = {body};\n', 'utf8')
    print('清单：', ', '.join(items))


if __name__ == '__main__':
    ids = sys.argv[1:] or [p.name for p in SRC.iterdir() if (p / 'full.jpg').exists()]
    for i in ids:
        do(i)
    manifest()
