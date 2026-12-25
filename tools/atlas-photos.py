"""给山鸟图鉴（features/atlas.js）抠实拍照：在鸟附近裁小再跑 IS-Net，边缘去掉背景串色，输出透明底 webp。
原图放 assets-src/birds/atlas-<id>.jpg（不提交；作者、许可、拍摄地和下载链接在 assets-src/birds/CREDITS.md，页面上的署名在 data/atlas.js 的 photo）。
输出 assets/atlas/photo-<id>.webp。有手修版 assets-src/birds/atlas-<id>-edit.png 就直接用手修版。
用法：PYTHONPATH=D:/hl-tools/py python tools/atlas-photos.py [id …]
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(ROOT, 'assets-src', 'birds'), os.path.join(ROOT, 'assets', 'atlas')
MODEL = os.environ.get('ISNET_MODEL', 'D:/hl-tools/models/isnet-general-use.onnx')
# 裁切框：左, 上, 右, 下（占原图的比例）；长边输出像素；drop 裁掉的多边形（树枝、草），add 描着原片补回的多边形（抓着树枝的脚），
# band 尾巴的左右边界 (y, 左, 右)，ungreen 把羽毛缝里透出的草绿去掉。坐标都是占原图的比例
BIRDS = {
    'tit': {'box': (.37, .17, .77, 1), 'drop': [[(.40, .56), (.4685, .56), (.4685, .68), (.40, .68)], [(.50, .852), (.512, .840), (.524, .842), (.5355, .852), (.5505, .866), (.549, .92), (.50, .92)]],
            'add': [[(0.5545, 0.8561), (0.5571, 0.8617), (0.5300, 0.8862), (0.5113, 0.9055), (0.4997, 0.9156), (0.4908, 0.9240), (0.4908, 0.9317), (0.4717, 0.9335), (0.4565, 0.9440), (0.4460, 0.9562), (0.4418, 0.9576), (0.4460, 0.9457), (0.4525, 0.9370), (0.4320, 0.9405), (0.4168, 0.9464), (0.4152, 0.9443), (0.4250, 0.9363), (0.4460, 0.9275), (0.4479, 0.9240), (0.4343, 0.9237), (0.4320, 0.9205), (0.4460, 0.9163), (0.4577, 0.9065), (0.4717, 0.8985), (0.4845, 0.8957), (0.4950, 0.9016), (0.5067, 0.9006), (0.5207, 0.8883), (0.5393, 0.8708)]]},
    'thrush': {'box': (.15, .22, .71, .80)},
    'blue-eared-pheasant': {'box': (.14, .18, .76, .93), 'ungreen': True},
    'chinese-monal': {'box': (.40, .27, .76, .71), 'drop': [[(.5245, .601), (.548, .614), (.562, .622), (.567, .64), (.567, .655), (.553, .657), (.553, .74), (.46, .74), (.46, .631), (.517, .631), (.5235, .614)], [(.55, .667), (.62, .667), (.62, .74), (.55, .74)]]},
    'golden-pheasant': {'box': (.27, .19, 1, 1), 'band': [(.70, .735, .790), (.72, .743, .800), (.80, .788, .828), (.88, .828, .861), (.92, .846, .876), (1, .879, .905)]},
    'golden-eagle': {'box': (.09, .02, .95, .89)},
    'black-necked-crane': {'box': (.36, .16, .69, .86)},
}
LONG = 900


def isnet(sess, im):
    side = max(im.size); sq = Image.new('RGB', (side, side), tuple(int(v) for v in np.asarray(im).reshape(-1, 3).mean(0)))
    o = ((side - im.width) // 2, (side - im.height) // 2); sq.paste(im, o)
    x = (np.asarray(sq.resize((1024, 1024), Image.LANCZOS)).astype(np.float32) / 255 - .5).transpose(2, 0, 1)[None]
    y = sess.run(None, {sess.get_inputs()[0].name: x})[0][0, 0]; y = (y - y.min()) / (np.ptp(y) + 1e-6)
    m = Image.fromarray((y * 255).astype('uint8')).resize((side, side), Image.LANCZOS)
    return np.asarray(m.crop((o[0], o[1], o[0] + im.width, o[1] + im.height))).astype(float) / 255


def clean(rgb, a):
    """半透明边缘的颜色换成最近的内部像素，去掉背景串色"""
    core = ndi.binary_erosion(a > .96, iterations=2)
    i = ndi.distance_transform_edt(~core, return_distances=False, return_indices=True)
    w = np.clip((1 - ndi.gaussian_filter(core.astype(float), .8)) * 1.5, 0, 1)[..., None] * (ndi.distance_transform_edt(~core) < 9)[..., None]
    return rgb * (1 - w) + rgb[i[0], i[1]] * w


def main(ids):
    import onnxruntime as ort
    sess = ort.InferenceSession(MODEL, providers=['CPUExecutionProvider']); os.makedirs(OUT, exist_ok=True)
    for k in ids:
        hand = os.path.join(SRC, f'atlas-{k}-edit.png')
        if os.path.exists(hand): o = Image.open(hand).convert('RGBA')
        else:
            im = Image.open(os.path.join(SRC, f'atlas-{k}.jpg')).convert('RGB'); W, H = im.size; b = BIRDS[k]['box']
            c = im.crop((int(b[0] * W), int(b[1] * H), int(b[2] * W), int(b[3] * H))); z = min(2, 1800 / max(c.size)); c = c.resize((round(c.width * z), round(c.height * z)), Image.LANCZOS)
            m = isnet(sess, c); a = np.clip((m - .22) / .56, 0, 1)
            yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; fx, fy = xx / a.shape[1] * (b[2] - b[0]) + b[0], yy / a.shape[0] * (b[3] - b[1]) + b[1]
            B, poly = BIRDS[k], lambda pts: (lambda M: (ImageDraw.Draw(M).polygon([((x - b[0]) / (b[2] - b[0]) * c.width, (y - b[1]) / (b[3] - b[1]) * c.height) for x, y in pts], fill=255), ndi.gaussian_filter(np.asarray(M) / 255., 1.2))[1])(Image.new('L', c.size, 0))
            rgb0 = np.asarray(c).astype(float)
            for q in B.get('drop', []): a = a * (1 - poly(q))
            if 'band' in B:
                ys, le, ri = zip(*B['band']); a = np.where((fy > ys[0]) & ((fx < np.interp(fy, ys, le)) | (fx > np.interp(fy, ys, ri))), 0, a)
            if B.get('ungreen'): a = a * (1 - np.clip((rgb0[..., 1] - np.maximum(rgb0[..., 0], rgb0[..., 2]) * .55 - np.minimum(rgb0[..., 0], rgb0[..., 2]) * .45 - 3) / 16, 0, 1))
            for q in B.get('add', []): a = np.maximum(a, poly(q))
            l, n = ndi.label(a > .35); z_ = ndi.sum(a > .35, l, range(1, n + 1)); keep = np.isin(l, [i + 1 for i in range(n) if z_[i] > z_.max() * .02])
            a = ndi.gaussian_filter(a * ndi.binary_dilation(keep, iterations=3), .7)
            rgb = clean(rgb0, a); o = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a * 255]).astype('uint8'), 'RGBA')
        bb = o.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox(); o = o.crop(bb); o.thumbnail((LONG, LONG), Image.LANCZOS)
        p = os.path.join(OUT, f'photo-{k}.webp'); o.save(p, 'WEBP', quality=86, alpha_quality=93, method=6); print(k, o.size, os.path.getsize(p) // 1024, 'KB')


if __name__ == '__main__':
    main([a for a in sys.argv[1:] if a in BIRDS] or list(BIRDS))
