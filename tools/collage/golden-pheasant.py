"""红腹锦鸡：天和雪峰、湖谷、左边的树干、鸟站的雪石、最前面的雪坡五片撕纸，松枝单独剪下来；鸟拆成身子、头颈、上下两束尾羽。
各块只在整只鸟的外轮廓上留白边，接缝处不留，落定以后和原画一样完整"""
import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage as ndi


def part(T, whole, m, rim=5):
    """剪一块；落在整只鸟里面的白边去掉，接缝上用原画的颜色"""
    im, b = T.scissors(m, rim); a = np.asarray(im).astype(float); h, w = a.shape[:2]
    x0, y0 = round(b[0] * T.W), round(b[1] * T.H); yy, xx = np.mgrid[0:h, 0:w]; y = np.clip(yy // 2 + y0, 0, T.H - 1); x = np.clip(xx // 2 + x0, 0, T.W - 1)
    inside = ndi.gaussian_filter((whole > .5).astype(float)[y, x], 1); own = ndi.gaussian_filter((m > .5).astype(float)[y, x], 1.2); a[..., 3] *= np.clip(1 - inside + own, 0, 1)
    src = np.asarray(T.art.resize((T.W * 2, T.H * 2), Image.LANCZOS)).astype(float); k = np.clip(inside * 2 - 1, 0, 1)[..., None]
    a[..., :3] = a[..., :3] * (1 - k) + src[np.clip(yy + y0 * 2, 0, T.H * 2 - 1), np.clip(xx + x0 * 2, 0, T.W * 2 - 1)] * k; return Image.fromarray(a.astype('u1'), 'RGBA'), b


def make(T):
    m = T.mask((0, .15, .95, 1)); full = m
    # 两腿之间、尾羽分叉里的背景剪掉；画边上截断的尾羽收成尖
    holes = T.poly([(.639, .507), (.652, .498), (.671, .498), (.661, .514), (.664, .523), (.676, .541), (.691, .563), (.688, .577), (.676, .579), (.663, .567), (.654, .552), (.648, .53)]) + T.poly([(.385, .60), (.41, .575), (.44, .545), (.445, .55), (.402, .612)]) + T.poly([(.43, .56), (.47, .525), (.492, .527), (.462, .565), (.445, .60), (.437, .60)]) \
        + T.poly([(.14, .735), (.155, .712), (.162, .712), (.135, .75), (.118, .775), (.10, .80), (.088, .828), (.066, .818), (.085, .79), (.112, .757)]) + T.poly([(.235, .765), (.262, .735), (.268, .727), (.262, .765)]) + T.poly([(.122, .90), (.120, .96), (.123, 1.002), (.09, 1.002), (.107, .95), (.118, .915)])
    ends = T.poly([(0, 1.01), (.024, .965), (.034, .984), (.049, 1.004)]) + T.poly([(.114, .925), (.102, .955), (.082, .982), (.049, 1.004), (.119, 1.004)])
    m = m * (1 - np.clip(holes + ends, 0, 1)); lab, n = ndi.label(m > .5); size = ndi.sum(m > .5, lab, range(1, n + 1)); m = (lab == 1 + int(np.argmax(size))).astype(float)
    bg = T.empty(full, 10); a = np.asarray(bg).astype(float); lum = a.mean(2)
    # 松枝：颜色比天和雪都深
    pine = (ndi.gaussian_filter(lum, .7) < 112) * T.poly([(.36, .09), (.40, .02), (.42, .013), (.44, .002), (.475, .001), (.485, .007), (.51, .0), (.55, .002), (.565, .012), (.60, .012), (.73, .05), (.73, .085), (.52, .085), (.47, .06), (.42, .07), (.38, .098)])
    lab, n = ndi.label(pine); size = ndi.sum(pine, lab, range(1, n + 1)); pine = np.isin(lab, [i + 1 for i in range(n) if size[i] > 260]).astype(float); pine = ndi.binary_closing(np.pad(pine, 9), iterations=2)[9:-9, 9:-9].astype(float)
    im, b = T.scissors(pine, 4); T.save('pine', ImageOps.mirror(im), 640); print('    pine', [round(float(v), 4) for v in b])
    # 天：把松树抹掉
    trees = np.maximum((ndi.gaussian_filter(lum, .7) < 128) * T.poly([(.3, 0), (.75, 0), (.75, .29), (.3, .29)]), T.poly([(.34, 0), (.42, 0), (.40, .09), (.47, .16), (.54, .215), (.53, .245), (.34, .2)])); sky = T.empty(trees, 5, img=bg)
    T.save('sky', sky.crop((int(T.W * .36), 0, T.W, int(T.H * .47))).resize((860, 947), Image.LANCZOS), 900, 72)
    T.save('lake', T.strip(sky, (.40, .33, 1, .66), [(0, .10), (.16, .02), (.35, .14), (.55, .06), (.78, .02), (1, .10)]), 860, 74)
    side = lambda im, box, line: T.strip(im.rotate(90, expand=True), box, line)
    # 树干那片的毛边在右侧：转过来撕，再转回去
    c = bg.crop((0, 0, int(T.W * .45), int(T.H * .66))); W, H = T.W, T.H; r = c.rotate(90, expand=True); T.W, T.H = r.size
    t = T.strip(r, (0, 0, 1, 1), [(0, .06), (.18, .16), (.4, .22), (.6, .10), (.8, .16), (1, .04)]).rotate(-90, expand=True); T.W, T.H = W, H; T.save('trunk', t, 900, 76)
    T.save('rock', T.strip(bg, (0, .55, 1, 1), [(x, (y - .55) / .45) for x, y in [(0, .60), (.10, .575), (.25, .61), (.36, .60), (.49, .632), (.56, .60), (.66, .578), (.78, .578), (.87, .598), (.925, .64), (.945, .695), (1, .705)]]), 1100, 74)
    T.save('snow', T.strip(ImageOps.mirror(bg), (0, .795, 1, 1), [(0, .10), (.2, .03), (.45, .12), (.7, .02), (1, .08)]), 1000, 72)
    # 鸟
    disc = lambda x, y, q: T.poly([(x + np.cos(t) * q, y + np.sin(t) * q * T.W / T.H) for t in np.linspace(0, 6.3, 40)])
    head = T.poly([(.60, .1), (.60, .30), (.672, .318), (.70, .331), (.75, .340), (.79, .338), (.812, .328), (.822, .31), (.812, .285), (.80, .262), (.835, .266), (.86, .254), (.95, .26), (.95, .1)])
    tail = T.poly([(.505, .415), (.53, .44), (.55, .47), (.50, .56), (.40, .66), (.30, .82), (.20, 1.01), (0, 1.01), (-.01, .7), (.2, .5), (.44, .425)])
    lower = T.poly([(.505, .43), (.53, .45), (.55, .48), (.50, .56), (.40, .66), (.30, .82), (.20, 1.01), (.0, 1.01), (.03, .90), (.10, .795), (.17, .70), (.25, .615), (.35, .54), (.45, .465)])
    upper = T.poly([(.505, .415), (.53, .44), (.50, .49), (.40, .56), (.30, .625), (.20, .72), (.135, .77), (.08, .84), (-.01, .92), (-.01, .7), (.2, .5), (.44, .425)])
    cover = T.poly([(.56, .38), (.50, .425), (.485, .45), (.47, .475), (.44, .53), (.38, .63), (.42, .63), (.47, .59), (.55, .50), (.62, .47), (.62, .40)])  # 腰上盖着尾羽根部的橙色长羽归身子
    body = m * np.maximum((1 - head) * (1 - tail * (1 - cover)), disc(.755, .315, .05))
    # 头颈转动时下面会露出一条，身子这一层在颈前补上胸口的红色
    fill = m * head * T.poly([(.745, .285), (.785, .238), (.80, .238), (.828, .262), (.86, .31), (.82, .345), (.765, .345)]) * T.poly([(.745, .238), (.845, .238), (.90, .30), (.90, .36), (.7, .36)]); body = np.maximum(body, fill)
    old = T.art; b0 = np.asarray(old).astype(float); red = b0[int(.315 * T.H):int(.335 * T.H), int(.835 * T.W):int(.855 * T.W)].reshape(-1, 3).mean(0); f = ndi.gaussian_filter(ndi.binary_dilation(fill > .5, iterations=2).astype(float) * head, .6)[..., None]
    im, bb = (setattr(T, 'art', Image.fromarray((b0 * (1 - f) + red * f).astype('u1'))), part(T, m, body))[1]; T.art = old; T.save('body', im, 900, 82); print('    body', [round(float(v), 4) for v in bb])
    for n, k, z in (('head', m * head, 460), ('tail', m * lower, 900), ('plume', m * upper, 900)):
        im, bb = part(T, m, k); T.save(n, im, z, 82); print('   ', n, [round(float(v), 4) for v in bb])
