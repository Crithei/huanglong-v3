"""金雕：原画的米黄纸做底，三道水墨山脊、一条长着枯草的地面，蓝色笔触单独揭下来；雕拆成身子、翅膀、尾扇、爪子四块。
各块只在整只鸟的外轮廓上留白边，接缝处不留，落定以后和原画一样完整"""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

rng = np.random.default_rng(11)


def noise(h, w, sy, sx):
    g = rng.standard_normal((int(h / sy) + 3, int(w / sx) + 3)).astype('f4'); return np.asarray(Image.fromarray(g).resize((w, h), Image.BICUBIC))


def part(T, whole, m, rim=5):
    """剪一块；落在整只鸟里面的白边去掉"""
    im, b = T.scissors(m, rim); a = np.asarray(im).astype(float); h, w = a.shape[:2]
    x0, y0 = round(b[0] * T.W), round(b[1] * T.H); y, x = np.mgrid[0:h, 0:w]; y = np.clip(y // 2 + y0, 0, T.H - 1); x = np.clip(x // 2 + x0, 0, T.W - 1)
    inside = ndi.gaussian_filter((whole > .5).astype(float)[y, x], 1); own = ndi.gaussian_filter((m > .5).astype(float)[y, x], 1.2); a[..., 3] *= np.clip(1 - inside + own, 0, 1)
    src = np.asarray(T.art.resize((T.W * 2, T.H * 2), Image.LANCZOS)).astype(float); yy, xx = np.mgrid[0:h, 0:w]; k = np.clip(inside * 2 - 1, 0, 1)[..., None]  # 接缝上用原画的颜色，不掺白
    a[..., :3] = a[..., :3] * (1 - k) + src[np.clip(yy + y0 * 2, 0, T.H * 2 - 1), np.clip(xx + x0 * 2, 0, T.W * 2 - 1)] * k; return Image.fromarray(a.astype('u1'), 'RGBA'), b


def ridge(T, base, line, ink, dark, reach):
    """一道水墨山：墨在山脊上最浓，往下化进纸里，干笔的地方露出纸纹"""
    a = np.asarray(base).astype(float); h, w = a.shape[:2]; top = np.interp(np.arange(w) / w, [p[0] for p in line], [p[1] for p in line]) * h
    d = (np.arange(h)[:, None] - top[None] + noise(h, w, 60, 46) * 12) / h; n = noise(h, w, 34, 13) * .5 + noise(h, w, 11, 5) * .32 + noise(h, w, 3, 2) * .2
    k = np.clip(np.exp(-np.maximum(d, 0) / reach) * (1 + n * .55), 0, 1.25) * dark; dry = noise(h, w, 4, 3) + noise(h, w, 30, 9) * .8; k *= 1 - .55 * np.clip((dry - .8) * 1.6, 0, 1)
    return Image.fromarray(np.clip(a * (1 - k[..., None]) + np.array(ink) * k[..., None], 0, 255).astype('u1'))


def make(T):
    m = T.mask(); m = m * (1 - T.poly([(0, .77), (.034, .77), (.034, .819), (.065, .821), (.065, .87), (0, .87)])); art = np.asarray(T.art).astype(float)
    text = T.poly([(.05, .115), (.32, .115), (.32, .15), (.05, .15)]); blank = T.empty(np.maximum(m, text), 9)
    b = np.asarray(blank).astype(float); blue = ndi.gaussian_filter(np.clip((b[..., 2] - b[..., 0] - 2) / 46, 0, 1), .5) * T.poly([(0, .8), (1, .8), (1, 1), (0, 1)])
    blue = np.maximum(blue, np.clip((b[..., 2] - b[..., 0] - 2) / 46, 0, 1) * T.poly([(0, .81), (0, .5), (1, .5), (1, .81)]))
    bare = T.empty(blue > .12, 5, img=blank)  # 没有鸟、没有蓝的地面
    # 纸：上半幅的空白纸面
    T.save('paper', bare.crop((0, 0, T.W, int(T.H * .70))).resize((760, 887), Image.LANCZOS), 900, 66)
    clean = bare.crop((0, 0, T.W, int(T.H * .62))).resize(T.art.size, Image.LANCZOS)
    for n, line, ink, dark, reach, cut in (
        ('far', [(0, .16), (.13, .11), (.24, .15), (.38, .04), (.47, .09), (.58, .12), (.72, .02), (.84, .10), (1, .06)], (122, 104, 84), .54, .13, .36),
        ('mid', [(0, .05), (.10, .02), (.22, .10), (.36, .14), (.52, .20), (.66, .13), (.80, .06), (.9, .09), (1, .02)], (88, 70, 52), .66, .11, .36)):
        im = ridge(T, clean, line, ink, dark, reach); T.save(n, T.strip(im, (0, 0, 1, cut), [(x, y / cut) for x, y in line]), 860, 70)
    T.save('ground', T.strip(bare, (0, .80, 1, 1), [(0, .06), (.2, .13), (.42, .05), (.63, .14), (.82, .03), (1, .09)]), 1100, 74)
    # 蓝色笔触：去掉纸色只留颜料
    a = blue[..., None]; c = np.where(a > .04, (b - np.array([236, 218, 188]) * (1 - a)) / np.maximum(a, .04), b); ys, xs = np.where(blue > .3); y0, y1 = ys.min() - 4, min(T.H, ys.max() + 5)
    im = Image.fromarray(np.dstack([np.clip(c, 0, 255), blue * 255]).astype('u1'), 'RGBA').crop((0, y0, T.W, y1)); T.save('stroke', im.resize((im.width * 2, im.height * 2), Image.LANCZOS), 1000, 84); print('    stroke', round(y0 / T.H, 4), round(y1 / T.H, 4))
    # 雕
    disc = lambda x, y, r: T.poly([(x + np.cos(t) * r, y + np.sin(t) * r * T.W / T.H) for t in np.linspace(0, 6.3, 40)])
    wing = T.poly([(.23, .525), (.29, .548), (.36, .552), (.42, .575), (.48, .605), (.53, .632), (.575, .65), (.61, .640), (.66, .620), (.71, .603), (.765, .588), (.83, .56), (1, .45), (1, 0), (.3, 0), (.2, .45)])
    tail = T.poly([(.46, .75), (.45, .69), (.50, .655), (.575, .645), (.61, .640), (.66, .620), (.71, .603), (.765, .584), (1, .56), (1, 1), (.4, 1), (.45, .80)])
    legs = T.poly([(0, .73), (.20, .735), (.25, .70), (.34, .69), (.44, .75), (.44, .86), (0, .86)])
    keep = np.maximum(np.maximum(disc(.36, .555, .075), disc(.50, .72, .05)), T.poly([(.30, .55), (.34, .515), (.38, .53), (.42, .52), (.45, .55), (.49, .55), (.515, .585), (.55, .59), (.575, .625), (.58, .655), (.52, .64), (.44, .60)])); body = m * np.maximum((1 - wing) * (1 - T.poly([(.462, .755), (.53, .75), (.60, .72), (.60, .67), (.61, .640), (.66, .620), (.71, .603), (.765, .584), (1, .56), (1, 1), (.4, 1), (.45, .80)])) * (1 - T.poly([(0, .73), (.20, .745), (.27, .748), (.36, .775), (.44, .768), (.44, .9), (0, .9)])), keep * (1 - T.poly([(0, .76), (1, .76), (1, 1), (0, 1)])))
    for n, k in (('body', body), ('wing', m * wing), ('tail', m * tail), ('legs', m * legs)):
        im, bb = part(T, m, k); T.save(n, im, 1000 if n == 'wing' else 800, 80); print('   ', n, [round(v, 4) for v in bb])
