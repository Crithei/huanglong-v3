"""蓝马鸡：天、远山、谷地、雪坡四条，撕口都顺着山坡斜着走；松树、灌木单独剪。
鸟拆成纸偶：长尾四片（绕尾根甩）、腿（走路时用两条）、身子、头颈"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi


def make(T):
    shade = T.shade
    a = np.asarray(T.art).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; lum = a.mean(2)
    Y, X = np.mgrid[0:T.H, 0:T.W]; fx, fy = X / T.W, Y / T.H; P = lambda p: T.poly(p) > .5
    raw = T.mask((.12, .12, 1, .80)) > .5; m = raw & ~((lum > 178) & (fx > .58) & (fy < .66))

    def cut(name, k, rim, long, soft=1.):
        k = ndi.gaussian_filter(k.astype(float), soft) > .5; lab, n = ndi.label(k); size = ndi.sum(k, lab, range(1, n + 1)); k = np.isin(lab, [i + 1 for i in range(n) if size[i] > max(40, size.max() * .012)])
        im, bx = T.scissors(k.astype(float), rim); w = im.width; im.thumbnail((long, long), Image.LANCZOS); f = w / im.width / 2 * 10; im = shade(im, pad=10)
        bx = (bx[0] - f / T.W, bx[1] - f / T.H, bx[2] + f / T.W, bx[3] + f / T.H); T.save(name, im, 1200, 76); print('   ', f"['{name}', {(bx[0] + bx[2]) / 2:.4f}, {(bx[1] + bx[3]) / 2:.4f}, {bx[2] - bx[0]:.4f}],")

    # 长尾按羽毛的弧线分四片，每片往下一片底下多留一点，甩起来不露缝
    t1 = P([(.578, .43), (.595, .415), (.612, .405), (.64, .386), (.70, .360), (.76, .348), (.82, .354), (.87, .380), (.92, .425), (.955, .47), (1, .48), (1, .25), (.58, .25)])
    t2 = P([(.578, .43), (.60, .421), (.65, .397), (.69, .393), (.73, .401), (.757, .425), (.768, .440), (.80, .447), (.84, .470), (.875, .502), (.90, .54), (1, .55), (1, .25), (.58, .25)]) & ~t1
    t3 = P([(.56, .428), (.60, .432), (.66, .446), (.72, .476), (.776, .508), (.80, .512), (.826, .518), (.86, .555), (.885, .61), (1, .62), (1, .25), (.56, .25)]) & ~t1 & ~t2 & (fx > .568)
    body_edge = P([(.60, .25), (.585, .405), (.578, .425), (.60, .433), (.64, .459), (.668, .497), (.677, .535), (.667, .572), (.648, .598), (.645, .66), (0, .66), (0, .25)])
    t4 = m & ~t1 & ~t2 & ~t3 & (~body_edge | (fx > .60) & (fy > .455) & (fy < .60)) & (fx > .56) & ~((fx < .648) & (fy > .60))
    grow = lambda k, n: ndi.binary_dilation(k, iterations=n) & m
    leg = m & P([(.29, .64), (.36, .625), (.375, .582), (.43, .582), (.42, .63), (.425, .667), (.29, .667)]) & (lum < 175)
    leg |= m & P([(.385, .56), (.44, .56), (.43, .588), (.38, .588)])
    neck = m & P([(.15, .10), (.5, .10), (.5, .30), (.435, .345), (.41, .330), (.38, .3175), (.345, .3135), (.31, .3175), (.27, .333), (.225, .359), (.15, .36)])
    body = m & body_edge & ~P([(.29, .60), (.44, .592), (.44, .67), (.29, .67)]) & (fy > .29) & ~((fy < .34) & (fx > .362 + (fy - .29) * 1.05))  # 后颈收窄一点，低头时不从头颈后面露出来
    cut('tail1', grow(m & t1, 5), 3, 520); cut('tail2', grow(m & t2, 6) & ~t1, 3, 440); cut('tail3', grow(m & t3, 6) & ~t1 & ~t2, 3, 440); cut('tail4', t4, 3, 480)
    cut('leg', leg, 2, 200, .7); cut('body', body, 4, 720); cut('head', neck, 4, 460, .7)

    # 松树、灌木：按颜色剪
    bush = (g - b > 5) & ((lum < 168) | (r - b > 16) & (lum < 246)); near = lambda k, p, n=2: ndi.binary_opening(ndi.binary_closing(k & P(p), iterations=n), iterations=1)
    s1 = near(bush, [(0, .81), (.12, .80), (.32, .87), (.43, .95), (.43, 1), (0, 1)], 4); s2 = near(bush, [(.19, .80), (.30, .75), (.44, .80), (.505, .87), (.47, .895), (.36, .875), (.2, .82)], 3)
    s1 |= (fx < .10) & (fy > .93); cut('bush1', s1, 3, 520); cut('bush2', s2, 3, 380)
    pine = (lum < 128) & (b - g < 16) & (g - r > 3) & (g - b < 12)
    pr = near(pine, [(.845, .66), (.87, .585), (.925, .50), (1, .50), (1, .74), (.955, .82), (.99, .88), (.99, .915), (.94, .895), (.80, .83), (.78, .72)], 3); pl = near(pine, [(0, .26), (.04, .26), (.2, .45), (.2, .52), (.13, .475), (.05, .452), (0, .435)], 3)
    cut('pines-r', pr, 3, 520); cut('pines-l', pl, 3, 420)

    bg = T.empty(raw.astype(float), 8); empty = Image.fromarray(np.where((ndi.binary_dilation(pr | pl, iterations=5))[..., None], np.asarray(T.empty((raw | ndi.binary_dilation(pr | pl, iterations=2)).astype(float), 7)), np.asarray(bg)).astype('u1'))
    strip = lambda n, im, box, line, long=960: T.save(n, shade(T.strip(im, box, line, 900, 8), 5, -1), long, 74)
    T.save('sky', bg.crop((0, 0, T.W, int(T.H * .36))), 900, 76)
    strip('far', empty, (0, .13, 1, .52), [(0, .32), (.22, .36), (.42, .29), (.52, .24), (.60, .23), (.685, .15), (.80, .20), (.86, .08), (1, 0)])
    v = T.strip(empty, (0, .30, 1, .90), [(0, .02), (.3, .12), (.55, .10), (.8, .19), (1, .17)], 900, 8)  # 谷地左下角撕掉，免得底下又露出一条同样的山坡
    M = Image.new('L', v.size, 0); ImageDraw.Draw(M).polygon([(26 + x * 900, 26 + (y - .30) / .60 * (v.height - 52)) for x, y in [(-.1, .2), (1.1, .2), (1.1, 1), (.62, .90), (.50, .80), (.40, .72), (.20, .64), (.10, .54), (-.1, .48)]], fill=255)
    A = np.asarray(v).astype(float); d = ndi.distance_transform_edt(np.asarray(M) > 127); k = np.clip((d - 7) / 2, 0, 1)[..., None]
    T.save('valley', shade(Image.fromarray(np.dstack([A[..., :3] * k + np.array([252, 248, 238]) * (1 - k), np.minimum(A[..., 3], np.clip(d, 0, 1) * 255)]).astype('u1'), 'RGBA'), 5, -1), 960, 74)
    strip('slope', bg, (0, .42, 1, 1), [(0, 0), (.06, .035), (.13, .075), (.19, .15), (.235, .34), (.30, .37), (.42, .398), (.5, .42), (.555, .487), (.635, .535), (.68, .595), (.80, .69), (.90, .765), (1, .845)], 1000)
