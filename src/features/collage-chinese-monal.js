/* 绿尾虹雉的撕纸拼贴：封纸从中心裂开，六瓣像花一样依次向外翻走；雪坡推上来，树从上面插下来，
   虹雉从雪堆后面冒出来，两翅一掀，十片尾羽绕着尾根一片片转开成扇，最后低头啄两下雪。引擎和字段说明见 features/collage.js。 */
HL.collage.scene('chinese-monal', K => {
  const { seg, ease, mix, rnd } = K, Z = 486, X = x => 197 + (x - .552) * Z, Y = y => -4 + y * Z * 2, D = Math.PI / 180; // 插画上的比例 → 设计坐标，鸟放在正中
  const C = [200, 433];

  /* 六瓣封纸：每瓣是中心到纸边的一个扇形，绕屏幕外缘的一条轴翻起来 */
  const rays = [-104, -38, 14, 72, 139, 196], color = '#137069';
  const print = c => {
    const g = c.createRadialGradient(C[0], C[1], 60, C[0], C[1], 560); g.addColorStop(0, 'rgba(26,140,122,.55)'); g.addColorStop(.45, 'rgba(18,100,120,.35)'); g.addColorStop(1, 'rgba(44,46,122,.75)');
    c.fillStyle = g; c.fillRect(-160, -110, 720, 1090);
    c.strokeStyle = 'rgba(190,236,214,.13)'; c.lineWidth = 1.1;
    for (let r = 150, i = 0; r < 640; r += 46, i++) for (let n = Math.round(r / 11), k = 0; k < n; k++) { const a = (k + i % 2 / 2) / n * Math.PI * 2, w = Math.PI * r / n; c.beginPath(); c.arc(C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, w, a - 1.75, a + 1.75); c.stroke(); } // 一圈圈羽鳞
    K.mark(C[0], C[1], 'rgba(251,246,234,.62)')(c);
  };
  const edge = a => { const x = Math.cos(a * D), y = Math.sin(a * D), k = Math.min(240 / Math.abs(x), 480 / Math.abs(y)); return [C[0] + x * k, C[1] + y * k]; };
  const petal = (a, i) => {
    const b = rays[(i + 1) % 6] + (i === 5 ? 360 : 0), mid = (a + b) / 2 * D, n = [Math.cos(mid), Math.sin(mid)], h = Math.abs(n[0]) * 205 + Math.abs(n[1]) * 440, hinge = [C[0] + n[0] * h, C[1] + n[1] * h];
    const own = { '-104': [[440, -47]], '14': [[440, 913]], '72': [[-40, 913]], '196': [[-40, -47]] }[a] || [], pts = [C, edge(a), ...own, edge(b)];
    const ax = -n[1], ay = n[0], t0 = .46 + i * .075;
    const turn = d => { const c = Math.cos(d * D), s = Math.sin(d * D); return { rx: Math.atan2(ax * s, c) / D, ry: Math.asin(ay * s) / D, r: Math.atan2(-(1 - c) * ax * ay, c + (1 - c) * ax * ax) / D }; }; // 绕斜着的轴翻 d 度，拆成引擎认的三个转角
    return { paper: { pts, torn: [0, pts.length - 1], color, print, seed: 5, rim: 6.5, rough: 1.1, shadow: .5 }, d: 0, px: hinge[0], py: hinge[1],
      at: t => { const k = seg(t, t0, t0 + .56), d = 7 * ease.out(seg(t, .28, .5)) + 98 * (k * k * (1.6 - .6 * k)); return k >= 1 ? { o: 0 } : { ...turn(d), x: n[0] * 60 * k * k, y: n[1] * 60 * k * k }; } };
  };
  /* 整张封纸，中间先裂出一颗六角星，裂口跑到纸边就换成分开的六瓣 */
  const crack = { paper: { pts: [[-140, -90], [540, -90], [540, 960], [-140, 960]], torn: [], color, print, shadow: 0 }, d: 0, clip: true, at: t => {
    const k = seg(t, .2, .52); if (k <= 0) return {}; if (k >= 1) return { o: 0 };
    const at = (r, a) => [C[0] + r * Math.cos(a * D) + 156, C[1] + r * Math.sin(a * D) + 106], star = [], e = ease.io(k) * .6 + k * .4;
    rays.forEach((a, i) => { const b = rays[(i + 1) % 6] + (i === 5 ? 360 : 0), L = 700 * e * (.82 + rnd(i + 3) * .36), v = 330 * e * e; star.push(at(L * .55, a - 3.4), at(L, a), at(L * .55, a + 3.4), at(v, (a + b) / 2)); });
    return { clip: [[0, 0], [720, 0], [720, 1090], [0, 1090], [0, 0], star[0], ...star.slice(1).reverse(), star[0]] };
  } };

  /* 鸟：整只从雪堆后面冒出来，零件都挂在身子上 */
  const foot = [X(.5), Y(.585)], root = [X(460 / 750), Y(588 / 1500)], neck = [X(.462), Y(.522)], shoulderL = [X(.43), Y(.475)], shoulderR = [X(.585), Y(.47)];
  const bird = t => { const k = seg(t, 1.14, 1.98); return { y: 500 * (1 - ease.back(k)) + Math.sin(t * 2.1) * 1.1 * seg(t, 2.6, 3), r: 7 * (1 - ease.out(seg(t, 1.3, 2.15))) + Math.sin(t * 1.3) * .45 * seg(t, 2.6, 3.2), o: k > 0 ? 1 : 0 }; };
  const part = (src, x, y, w, pivot, own) => ({ src, x: X(x), y: Y(y), w: w * Z, px: pivot[0], py: pivot[1], d: .82, at: K.ride(bird, foot, pivot, own) });
  const fan = [[.4193, .3310, .2333, -156], [.4307, .2973, .2533, -137], [.4653, .2733, .2330, -122], [.5160, .2573, .1893, -107], [.6087, .2537, .1638, -91], [.6913, .2613, .1602, -76], [.7320, .2747, .1868, -64], [.7660, .2950, .2093, -51], [.7907, .3260, .2107, -33], [.7880, .3720, .2187, -10]]
    .map(([x, y, w, a], i) => { const c = i - 4.5, shut = -88 + c * 1.6 - a, t0 = 1.86 + (4.5 - Math.abs(c)) * .055; // 最外面两片先走，里面的跟着，扇面越撑越宽
      return part('fan' + i, x, y, w, root, t => ({ r: shut * (1 - ease.back(seg(t, t0, t0 + .62))) + c * (Math.sin(t * 1.9 + i * .25) * .32 * seg(t, 2.8, 3.4) - .9 * Math.sin(seg(t, 3.7, 4.15) * Math.PI)), s: mix(.84, 1, ease.out(seg(t, t0, t0 + .5))) })); });
  const wing = (side, t0) => t => ({ r: side * (32 * (1 - ease.back(seg(t, t0, t0 + .7))) + 1 * Math.sin(t * 1.7) * seg(t, 2.8, 3.3)) });
  const peck = t => { const a = seg(t, 2.95, 3.3), b = seg(t, 3.42, 3.72); return Math.sin(a * Math.PI) + Math.sin(b * Math.PI) * .8; };
  const head = t => ({ r: 24 * (1 - ease.io(seg(t, 2.3, 2.8))) - 13 * peck(t) + 1.2 * Math.sin(t * 1.6) * seg(t, 3.8, 4.2), y: 7 * peck(t) });

  /* 雪：一大张雪花慢慢往下落，啄雪时嘴边再溅起一小撮 */
  const snow = { draw: { w: 460, h: 1240, fn: (c, w, h) => { for (let i = 0; i < 74; i++) { const r = 1.4 + Math.pow(rnd(i + 2), 3) * 5; c.fillStyle = `rgba(255,255,255,${.55 + rnd(i + 40) * .4})`; c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.047 + rnd(i) * 3, q = r * (.75 + rnd(i * 9 + k) * .4); c.lineTo(rnd(i * 3.1) * w + Math.cos(a) * q, rnd(i * 5.7 + 1) * (h - 20) + 10 + Math.sin(a) * q); } c.fill(); } } }, x: 200, y: 260, d: 1.15, at: t => ({ y: t * 72, x: Math.sin(t * .9) * 9, o: seg(t, .5, 1) }) };
  const beak = [X(.351), Y(.576)];
  const puff = { draw: { w: 90, h: 60, fn: (c, w, h) => { for (let i = 0; i < 15; i++) { const a = -Math.PI * (.06 + .88 * rnd(i + 7)), q = 12 + rnd(i + 21) * 28, r = 1.4 + rnd(i + 3) * 2.8; c.fillStyle = i % 3 ? '#fff' : '#c4d8f2'; c.beginPath(); c.arc(w / 2 + Math.cos(a) * q, h - 6 + Math.sin(a) * q, r, 0, 6.3); c.fill(); } } }, x: beak[0], y: beak[1] - 22, ox: .5, oy: .9, d: .82, at: t => { const u = t < 3.5 ? seg(t, 3.11, 3.5) : seg(t, 3.56, 3.98); return { s: mix(.3, 1.5, ease.out(u)), y: -10 * Math.sin(u * Math.PI) + 14 * u * u, o: u <= 0 ? 0 : 1 - u * u }; } };
  const sprout = (t0, r) => t => { const k = seg(t, t0, t0 + .8); return { s: mix(.2, 1, ease.spring(k)), r: r * (1 - ease.spring(k)) + Math.sin(t * 1.4 + t0) * .9, o: seg(k, 0, .06) }; };

  return {
    end: 5, back: '#c3d8ee',
    cam: t => { const k = ease.io(seg(t, .4, 5)); return { x: mix(9, -7, k), y: mix(-12, 5, k), z: mix(1.08, 1.012, k) }; },
    layers: [
      { src: 'sky', x: 200, y: 124, w: 580, d: .1 },
      { src: 'peaks', x: 196, y: 212, w: 570, d: .26, at: t => ({ y: 70 * (1 - ease.out(seg(t, .4, 1.2))) }) },
      { src: 'trees', x: X(.83), y: Y(.2383), w: .4482 * Z, ox: .6, oy: 0, d: .36, at: t => ({ y: -470 * (1 - ease.out(seg(t, .85, 1.35))), r: 7 * (1 - ease.spring(seg(t, 1.1, 2.1))) + Math.sin(t * 1.1) * .25 }) },
      { src: 'mid', x: 200, y: 474, w: 566, d: .45, at: t => ({ y: 330 * (1 - ease.out(seg(t, .46, 1.12))), r: -5 * (1 - ease.out(seg(t, .46, 1.2))) }) },
      fan[0], fan[9], fan[1], fan[8], fan[2], fan[7], fan[3], fan[6], fan[4], fan[5],
      part('rump', .6013, .3630, .3716, foot),
      part('wing-l', .3287, .4447, .3035, shoulderL, wing(-1, 1.5)),
      part('wing-r', .7373, .5047, .3831, shoulderR, wing(1, 1.58)),
      part('front', .4947, .5010, .3263, foot),
      part('head', .4140, .5307, .1966, neck, head),
      puff,
      { src: 'near', x: 200, y: 716, w: 560, d: .96, at: t => ({ y: 330 * (1 - ease.out(seg(t, .62, 1.22))), r: 4 * (1 - ease.out(seg(t, .62, 1.3))) }) },
      { src: 'shrub1', x: 352, y: 628, w: 116, ox: .5, oy: .95, d: 1.02, at: sprout(1.5, 16) },
      { src: 'shore', x: 200, y: 802, w: 580, d: 1.2, at: t => ({ y: 220 * (1 - ease.back(seg(t, .85, 1.5))) }) },
      { paper: { pts: [[-60, 812], [120, 798], [290, 808], [460, 792], [460, 950], [-60, 950]], torn: [0, 1, 2], color: '#46699a', seed: 12, rim: 6 }, d: 1, at: t => ({ y: 180 * (1 - ease.out(seg(t, 1, 1.6))) }) },
      { src: 'shrub2', x: 34, y: 772, w: 158, ox: .4, oy: .95, d: 1.3, at: sprout(1.66, -14) },
      snow,
      rays.map(petal).reverse(), crack,
      K.scraps({ n: 3, x: 200, y: 433, along: [60, 60], t0: .3, colors: ['#137069', '#fbf6ea', '#3a4a92'], dir: -90, spread: 300, speed: 260, seed: 8 }),
    ],
    cap: { x: 212, y: 702, r: 1.6, at: 2.6, from: [90, 180] },
    seal: { x: 92, y: 652 },
  };
});
