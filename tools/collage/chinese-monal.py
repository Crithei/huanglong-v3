"""绿尾虹雉：天、雪峰、雪坡、两条近雪；树和灌木单独剪下来。
鸟拆成纸偶：尾扇十片（绕尾根转开）、腰、左翅、右翅、胸背和脚、头"""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = (460, 588)  # 尾根，十片尾羽都绕它转
CUTS = [(-172, -172), (-144.6, -144.6), (-128.7, -128.7), (-114.6, -115), (-99.4, -100), (-82.1, -83.7), (-69.6, -70), (-58.4, -57.5), (-46.5, -41.2), (-24, -18.5), (14, 14)]  # 羽毛之间的缝：外缘、内缘的角度


def biggest(m):
    lab, n = ndi.label(m); return lab == 1 + np.argmax(ndi.sum(m, lab, range(1, n + 1))) if n else m


def make(T):
    shade = lambda im, blur=7, dy=5, op=.34, pad=0: T.shade(im, blur, dy, op, pad, (18, 34, 66))
    art = T.art; a = np.asarray(art).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; lum = a.mean(2)
    Y, X = np.mgrid[0:T.H, 0:T.W]; fx, fy = X / T.W, Y / T.H
    m = T.mask((.12, .13, 1, .68)) > .5
    # 尾扇：只认青绿色，免得把后面的蓝松树带进来
    R = np.hypot(X - ROOT[0], Y - ROOT[1]); A = (np.degrees(np.arctan2(Y - ROOT[1], X - ROOT[0])) + 200) % 360 - 200
    teal = (r < 105) & (b - g < 34) & (g - r > 24) & (R > 60) & (R < 345) & (fy < .40)
    fan = ndi.binary_opening(ndi.binary_fill_holes(ndi.binary_closing(teal, iterations=4)), iterations=4)
    fan = biggest(fan) | ((R < 175) & (A > -160) & (A < -2) & (R > 84) & (fy < .395))
    feet = (fx > .405) & (fx < .59) & (fy > .562) & (fy < .595) & ((lum < 165) | (r - b > 40))
    feet = ndi.binary_dilation(ndi.binary_opening(feet, iterations=1), iterations=1)
    head = T.poly([(.351, .5785), (.342, .570), (.338, .556), (.342, .548), (.334, .535), (.333, .524), (.342, .508), (.356, .500), (.375, .4945), (.395, .494), (.42, .483), (.43, .490), (.45, .486), (.473, .497), (.471, .504), (.486, .514), (.484, .524), (.495, .5405), (.486, .546), (.481, .5535), (.458, .5505), (.43, .5475), (.395, .5525), (.372, .560), (.36, .568)]) > .5
    solid = m & ~fan | feet
    # 头底下补上羽毛，低头抬头不露洞
    filled = T.empty(head, 5); T.art = filled
    rump = T.poly([(.43, .425), (.505, .372), (.485, .345), (.735, .345), (.742, .365), (.735, .385), (.73, .393), (.66, .410), (.60, .4295), (.565, .438), (.55, .455), (.48, .455)]) > .5
    for an, top in ((-156, 125), (-149, 137), (-139, 150), (-126, 165), (-115.6, 173), (-105.6, 180), (-95.6, 183), (-87, 175), (-77, 168), (-66, 152), (-54, 137), (-46, 133), (-33, 126), (-21, 122), (-8, 120)):  # 上缘一圈短羽，一片一片的圆头
        for q in range(0, 80, 8): rump |= np.hypot(X - ROOT[0] - (top - 17 - q) * np.cos(np.radians(an)), Y - ROOT[1] - (top - 17 - q) * np.sin(np.radians(an))) < 17
    front = T.poly([(.44, .420), (.455, .4125), (.48, .409), (.51, .4105), (.54, .4165), (.562, .426), (.565, .4365), (.60, .4395), (.622, .452), (.634, .463), (.636, .476), (.64, .491), (.634, .501), (.614, .511), (.61, .522), (.603, .537), (.606, .552), (.614, .566), (.628, .586), (.60, .584), (.575, .576), (.57, .60), (.40, .60), (.40, .558), (.388, .550), (.38, .53), (.357, .505), (.348, .487), (.350, .470), (.368, .452), (.40, .441), (.42, .433), (.44, .430)]) > .5
    lw = (fx < .47) & (solid | T.poly([(.30, .5), (.40, .5), (.40, .548), (.335, .553), (.30, .54)]).astype(bool)) & (T.poly([(.15, .33), (.40, .33), (.44, .345), (.462, .38), (.462, .40), (.445, .413), (.445, .44), (.40, .47), (.395, .50), (.385, .545), (.335, .553), (.30, .57), (.15, .57)]) > .5)
    lw &= ~((np.asarray(filled).min(2) > 150) & (fy > .5) & (fx > .27))
    rw = solid & (T.poly([(.565, .4365), (.60, .4285), (.70, .4005), (.735, .392), (.79, .384), (.95, .38), (.95, .64), (.68, .64), (.62, .585), (.59, .56), (.57, .50)]) > .5) & ~((r > 215) & (fx > .84))
    parts = [('rump', rump, 3), ('wing-l', biggest(ndi.binary_opening(lw, iterations=2)), 4), ('wing-r', biggest(ndi.binary_opening(rw, iterations=2)), 4), ('front', front & (solid | feet | head) , 4)]
    def cut(name, k, rim, long=900, soft=1.2):
        k = ndi.gaussian_filter(k.astype(float), soft) > .5; im, bx = T.scissors(k.astype(float), rim); w = im.width; im.thumbnail((long, long), Image.LANCZOS); f = w / im.width / 2 * 10; im = shade(im, 5, 4, pad=10); bx = (bx[0] - f / T.W, bx[1] - f / T.H, bx[2] + f / T.W, bx[3] + f / T.H); T.save(name, im, 1200, 72); print('   ', f"['{name}', {(bx[0] + bx[2]) / 2:.4f}, {(bx[1] + bx[3]) / 2:.4f}, {bx[2] - bx[0]:.4f}],")
    for i in range(10):
        f = np.clip((R - 170) / 150, 0, 1); lo = CUTS[i][1] + (CUTS[i][0] - CUTS[i][1]) * f; hi = CUTS[i + 1][1] + (CUTS[i + 1][0] - CUTS[i + 1][1]) * f
        cut(f'fan{i}', biggest(fan & (A >= lo) & (A < hi + .4)), 3, 440)
    for n, k, rim in parts: cut(n, k, rim, 540, 1.2 if n == 'front' else 2)
    T.art = art; cut('head', head, 4, 300)

    # 灌木、树：按颜色剪下来
    twig = (r - b > -4) & ((r < 232) | (r - b > 25)) & ~m
    shrub = lambda bx: ndi.binary_dilation(ndi.binary_closing(twig & (fx >= bx[0]) & (fx <= bx[2]) & (fy >= bx[1]) & (fy <= bx[3]), iterations=1), iterations=1)
    s1, s2 = shrub((.27, .61, .52, .706)), shrub((0, .79, .29, .906))
    cut('shrub1', s1, 3, 420); cut('shrub2', s2, 3, 480)
    P = lambda pts: T.poly(pts) > .5; ys0 = (0, .05, .10, .15, .18)
    la, ra = (.695, .710, .722, .7365, .7455), (.73, .7515, .7745, .796, .810)  # 左边那棵的左右两条边；.18 往下被尾巴挡着，顺着长势接长
    ye = ys0 + (.475,); la += (.826,); ra += (.893,); L, Rr = np.interp(fy, ye, la), np.interp(fy, ye, ra); ta = (fx > L) & (fx < Rr) & (fy < .475)
    v = np.abs((fy - .18) % .12 - .06) + .118; u = np.interp(v, ye, la) + (fx - L) / (Rr - L) * (np.interp(v, ye, ra) - np.interp(v, ye, la)); ext = a.copy()
    more = np.dstack([ndi.map_coordinates(a[..., i], [v * T.H, np.clip(u * T.W, 0, T.W - 1)], order=1) for i in range(3)]); low = ta & (fy > .178); ext[low] = more[low]
    tb = P([(.866, 0), (.886, .05), (.901, .10), (.909, .15), (.914, .17), (.920, .2), (.926, .25), (.937, .303), (.988, .292), (.977, .25), (.966, .2), (.956, .15), (.946, .10), (.929, .05), (.912, 0)])
    tc = P([(.844, 0), (.849, .05), (.856, .1), (.863, .15), (.874, .2), (.886, .25), (.906, .3), (.910, .35), (.908, .435), (.938, .43), (.939, .35), (.929, .3), (.909, .25), (.894, .2), (.879, .15), (.874, .1), (.866, .05), (.861, 0)])
    td = P([(x / T.W, y / T.H) for x, y in [(752, 395), (752, 440), (716, 670), (699, 670), (738, 440)]]) & ndi.binary_closing((r - b > -30) & (lum < 215), iterations=2)
    twigs = (fx > .58) & (fy < .30) & (r - b > -34) & (lum < 212) & (r > 95) & ~m
    trees = ndi.binary_closing(ta | tb | tc | td | ndi.binary_opening(twigs, iterations=1), iterations=2)
    lab, n = ndi.label(trees); size = ndi.sum(trees, lab, range(1, n + 1)); trees = np.isin(lab, [i + 1 for i in range(n) if size[i] > 250])
    T.art = Image.fromarray(ext.astype('u1')); cut('trees', trees & (fy < .475), 4, 800); T.art = art

    bg = T.empty((m | fan | feet | ndi.binary_dilation(trees, iterations=4) | s1 | s2 | (fx > .57) & (fy < .16) & twigs | (fx > .93) & (fy < .115)).astype(float), 8)
    strip = lambda n, box, line: T.save(n, shade(T.strip(bg, box, line, 900, 8), 5, -1), 960, 72)
    T.save('sky', bg.crop((0, 0, T.W, int(T.H * .22))), 900, 74)
    strip('peaks', (0, .09, 1, .34), [(0, .14), (.12, .10), (.24, .05), (.37, .19), (.46, .13), (.6, .24), (.8, .22), (1, .10)])
    strip('mid', (0, .285, 1, .68), [(0, .055), (.2, .05), (.42, .035), (.7, .06), (1, .04)])
    strip('near', (0, .575, 1, .90), [(0, .06), (.12, .05), (.28, .20), (.5, .165), (.72, .19), (1, .14)])
    strip('shore', (0, .855, 1, 1), [(0, .30), (.2, .36), (.45, .5), (.7, .22), (1, .06)])
