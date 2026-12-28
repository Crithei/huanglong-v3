/* 蓝马鸡的撕纸拼贴：像揭墙上叠着贴的海报。头一层藏蓝的纸顺着山坡的斜线裂成宽窄不同的三条，中间那条先被抽走；
   底下还有一层红纸，再斜着撕一道才见到雪山。远山、谷地、雪坡沿着斜向错开滑进来，
   蓝马鸡一步一停地走上雪坡，站定，点头，长尾一甩。引擎和字段说明见 features/collage.js。 */
HL.collage.scene('blue-eared-pheasant', K => {
  const { seg, ease, mix, rnd } = K, Z = 440, X = x => 200 + (x - .588) * Z, Y = y => 84 + y * Z * 1.5, pi = Math.PI; // 插画上的比例 → 设计坐标，鸟放在正中
  const foot = [X(.375), Y(.655)];

  /* 封纸：两层，撕口都是同一个坡度的斜线 */
  const S = .6, line = c => x => c + (x - 200) * S; // 坡度；c 是这条线在 x = 200 处的高度
  const L1 = line(300), L2 = line(566), L3 = line(420);
  const navy = { color: '#2b3e60', seed: 6, rim: 6.5, rough: 1.15, print: c => {
    c.strokeStyle = 'rgba(190,212,236,.10)'; c.lineWidth = 1.2; for (let i = -40; i < 70; i++) { c.beginPath(); c.moveTo(-160, line(i * 22)(-160)); c.lineTo(560, line(i * 22)(560)); c.stroke(); }
    c.save(); c.beginPath(); c.arc(200, 433, 86, 0, 6.3); c.fillStyle = '#2b3e60'; c.fill(); c.restore(); K.mark(200, 433, 'rgba(251,246,234,.6)')(c);
  } };
  const red = { color: '#a3403a', seed: 15, rim: 6.5, rough: 1.2, print: c => { // 红纸上印几圈等高线
    c.strokeStyle = 'rgba(255,236,214,.2)'; c.lineWidth = 1.3;
    for (const [cx, cy, n, q] of [[330, 190, 9, 1], [70, 640, 10, 2]]) for (let i = 1; i <= n; i++) { c.beginPath(); for (let k = 0; k <= 72; k++) { const a = k / 72 * pi * 2, r = i * 25 * (1 + .16 * Math.sin(a * 2 + q) + .08 * Math.sin(a * 3 + i * .25 + q)); c.lineTo(cx + Math.cos(a) * r * 1.25, cy + Math.sin(a) * r * .9); } c.stroke(); }
  } };
  const piece = (cover, pts, torn, pivot, at, shadow = .5) => ({ paper: { ...cover, pts, torn, shadow }, d: 0, px: pivot[0], py: pivot[1], at });
  const off = (t0, t1, dx, dy, r, ry = 0) => t => { const k = seg(t, t0, t1), e = k * k * (1.7 - .7 * k), p = ease.out(seg(t, t0 - .06, t0 + .16)); return { x: dx * e, y: dy * e, r: r * (e * .8 + p * .2), ry: ry * p * (1 - k * .5), o: k >= 1 ? 0 : 1 }; };
  /* 整张藏蓝纸，左右各有一道斜口往对面裂 */
  const crack = { paper: { ...navy, pts: [[-140, -90], [540, -90], [540, 960], [-140, 960]], torn: [], shadow: 0 }, d: 0, clip: true, at: t => {
    if (t <= .2) return {}; if (t >= .49) return { o: 0 };
    const a = ease.io(seg(t, .2, .39)), b = ease.io(seg(t, .28, .48)), xa = mix(-60, 460, a), xb = mix(460, -60, b), w = 5 + 8 * a, v = 5 + 8 * b, q = (x, y) => [x + 156, y + 106];
    return { clip: [q(-140, -90), q(540, -90), ...(b ? [q(540, L2(540) - v), q(xb, L2(xb)), q(540, L2(540) + v)] : []), q(540, 960), q(-140, 960), ...(a ? [q(-140, L1(-140) + w), q(xa, L1(xa)), q(-140, L1(-140) - w)] : [])] };
  } };

  /* 山：以脚下那一点为中心放大一点，保证左右铺满；沿坡的方向滑进来 */
  const land = (src, y0, y1, k, d, from, t0, t1) => ({ src, x: foot[0] + (.5 - .375) * Z * k, y: foot[1] + ((y0 + y1) / 2 - .655) * Z * 1.5 * k, w: Z * k * 952 / 900, d, at: t => { const e = 1 - ease.out(seg(t, t0, t1)); return { x: from[0] * e, y: from[1] * e }; } });
  const stick = (src, x, y, w, k, d, from, t0, r) => ({ src, x: foot[0] + (x - .375) * Z * k, y: foot[1] + (y - .655) * Z * 1.5 * k, w: w * Z * k, ox: .5, oy: 1, d, at: t => { const u = seg(t, t0, t0 + .7), e = 1 - ease.back(u); return { x: from[0] * e, y: from[1] * e, r: r * (1 - ease.spring(seg(t, t0 + .1, t0 + 1.1))) + Math.sin(t * 1.2 + t0 * 5) * .4, o: seg(u, 0, .05) }; } });

  /* 鸟：三步，每步停一下；身子先不动、头先探出去，再跟上 */
  const steps = [[1.12, 1.5, .46], [1.62, 1.94, .3], [2.08, 2.4, .24]];
  const gone = t => 1 - steps.reduce((s, [a, b, w]) => s + w * ease.io(seg(t, a, b)), 0), phase = t => steps.reduce((s, [a, b]) => s + ease.io(seg(t, a, b)), 0);
  const hop = t => steps.reduce((s, [a, b]) => s + Math.sin(seg(t, a, b) * pi), 0), lead = t => steps.reduce((s, [a, b]) => s + Math.sin(seg(t, a - .1, b - .06) * pi), 0);
  const calm = t => seg(t, 2.5, 3.1);
  const bird = t => ({ x: 400 * gone(t), y: 400 * S * 1.04 * gone(t) - 9 * hop(t), r: 3.2 * hop(t) + Math.sin(t * 1.7) * .5 * calm(t), o: t > 1.1 ? 1 : 0 });
  const hip = [X(.405), Y(.572)], neck = [X(.34), Y(.345)], root = [X(.60), Y(.425)];
  const part = (src, x, y, w, pivot, own) => ({ src, x: X(x), y: Y(y), w: w * Z, px: pivot[0], py: pivot[1], d: .82, at: K.ride(bird, foot, pivot, own) });
  const stride = t => 27 * Math.sin(phase(t) * pi);
  const nod = t => Math.sin(seg(t, 2.72, 3.02) * pi) + .7 * Math.sin(seg(t, 3.08, 3.34) * pi);
  const head = t => ({ r: -7 * lead(t) - 15 * nod(t) + 2.4 * Math.sin(seg(t, 3.9, 4.7) * pi) + Math.sin(t * 1.5) * .8 * calm(t), x: -7 * lead(t) - 3 * nod(t), y: 5 * nod(t) });
  const tail = (i, n = 3 - i) => t => { // 走路时尾巴收拢拖着；站定后从根到梢一片接一片甩开，后面再轻轻甩一次
    const t0 = 2.36 + n * .07, k = seg(t, t0, t0 + .95), u = seg(t, 3.95 + n * .06, 4.6 + n * .06);
    return { r: (13 + [7, 3, -2, -7][i]) * (1 - ease.spring(k)) + 3 * hop(t - .08) - (7.5 - i * 1.1) * Math.sin(u * pi) * (1 - u * .4) + Math.sin(t * 1.6 - n * .5) * .9 * calm(t) };
  };
  const puff = (t0, back) => ({ draw: { w: 100, h: 44, fn: (c, w, h) => { for (let i = 0; i < 16; i++) { const a = -pi * (.05 + .9 * rnd(i + 5)), q = 10 + rnd(i + 23) * 32; c.fillStyle = i % 3 ? '#fff' : '#c9dbe4'; c.beginPath(); c.arc(w / 2 + Math.cos(a) * q, h - 5 + Math.sin(a) * q * .8, 1.3 + rnd(i + 3) * 2.6, 0, 6.3); c.fill(); } } }, x: foot[0] + 400 * back, y: foot[1] + 400 * S * 1.04 * back - 16, ox: .5, oy: .9, d: .82, at: t => { const u = seg(t, t0, t0 + .5); return { s: mix(.3, 1.35, ease.out(u)), y: 10 * u * u, o: u <= 0 ? 0 : 1 - u * u }; } });
  const snow = { draw: { w: 298, h: 1160, fn: (c, w, h) => { for (let i = 0; i < 34; i++) { c.fillStyle = `rgba(255,255,255,${.5 + rnd(i + 40) * .4})`; c.beginPath(); c.arc(rnd(i * 3.1) * w, 8 + rnd(i * 5.7 + 1) * (h - 16), 1.2 + Math.pow(rnd(i + 2), 3) * 3, 0, 6.3); c.fill(); } } }, x: 200, y: 300, d: 1.15, at: t => ({ x: 20 - t * 14, y: t * 52, o: seg(t, .9, 1.4) }) };

  return {
    end: 5, back: '#dde8ea',
    cam: t => { const k = ease.io(seg(t, .5, 4.8)); return { x: mix(20, -8, k), y: mix(8, -3, k), z: mix(1.07, 1.012, k) }; },
    layers: [
      { src: 'sky', x: 200, y: 142, w: 560, d: .1 },
      land('far', .13, .52, 1.2, .24, [230, 150], .5, 1.1),
      land('valley', .30, .90, 1.2, .4, [-330, 90], .54, 1.04),
      stick('pines-r', .8958, .7217, .2413, 1.16, .56, [150, 100], 1.02, -10),
      stick('pines-l', .0983, .3950, .2242, 1.2, .56, [-130, 90], 1.1, 10),
      land('slope', .42, 1, 1.2, .8, [430, 260], .74, 1.36),
      puff(1.42, .54), puff(1.86, .24), puff(2.32, 0),
      part('leg', .3750, .6100, .1667, hip, t => { const k = seg(t, 2.36, 2.5); return { r: -stride(t) + 10 * k, y: -58 * ease.out(k) - 6 * hop(t), o: k >= 1 ? 0 : 1 }; }), // 另一条腿，站定后收进肚子底下
      part('tail1', .7750, .3706, .4500, root, tail(0)), part('tail2', .7550, .4478, .4042, root, tail(1)), part('tail3', .7317, .4972, .3833, root, tail(2)), part('tail4', .7358, .5811, .3076, root, tail(3)),
      part('leg', .3750, .6100, .1667, hip, t => ({ r: stride(t) })),
      part('body', .4342, .4733, .5283, foot),
      part('head', .3233, .2783, .2500, neck, head),
      stick('bush2', .3583, .8250, .3000, 1.2, .95, [-60, 70], 1.44, -14),
      { paper: { pts: [[-70, 752], [120, 782], [290, 790], [470, 810], [470, 960], [-70, 960]], torn: [0, 1, 2], color: '#2f4750', seed: 14, rim: 6 }, d: 1, at: t => { const e = 1 - ease.out(seg(t, 1.05, 1.62)); return { x: -160 * e, y: 180 * e }; } },
      { src: 'bush1', x: 66, y: 806, w: 214, ox: .1, oy: 1, d: 1.25, at: t => { const k = seg(t, 1.5, 2.3); return { x: -150 * (1 - ease.back(k)), y: 110 * (1 - ease.back(k)), r: -12 * (1 - ease.spring(k)) + Math.sin(t * 1.3) * .8, o: seg(k, 0, .05) }; } },
      snow,
      piece(red, [[-140, L3(-140)], [460, L3(460)], [460, 920], [-140, 920]], [0], [460, L3(460)], off(.96, 1.39, -170, 640, -16)),
      piece(red, [[-140, -60], [460, -60], [460, L3(460)], [-140, L3(-140)]], [2], [460, L3(460)], off(.9, 1.35, 150, -640, 20)),
      K.whole(red, [460, L3(460)], [-140, L3(-140)], .76, .94),
      piece(navy, [[-60, L2(-60)], [540, L2(540)], [540, 940], [-60, 940]], [0], [-60, 900], off(.67, 1.08, -260, 560, 14)),
      piece(navy, [[-140, -60], [460, -60], [460, L1(460)], [-140, L1(-140)]], [2], [460, 40], off(.61, 1.02, 260, -600, 12)),
      piece(navy, [[-130, L1(-130)], [530, L1(530)], [530, L2(530)], [-130, L2(-130)]], [0, 1, 2, 3], [530, 640], off(.55, .98, 720, 330, 13, -16), .6),
      crack,
      K.scraps({ n: 5, x: 200, y: 330, along: [300, 160], t0: .42, colors: ['#2b3e60', '#fbf6ea', '#a3403a'], dir: -60, spread: 170, speed: 230, seed: 5 }),
    ],
    cap: { x: 226, y: 694, r: -2.4, at: 2.55, from: [180, 110] },
    seal: { x: 352, y: 640 },
  };
});
