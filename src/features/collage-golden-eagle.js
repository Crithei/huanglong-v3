/* 金雕的撕纸拼贴：三道爪痕从右上角斜着抓下来，封纸被扯成四条，顺着爪子的方向飞散；
   底下是原画的米黄纸和水墨山脊。雕从右上方很远的地方俯冲过来，张开翅膀往后扇一下刹住，爪子前探，抓地的一刻蓝色笔触横着刷出来。
   引擎和字段说明见 features/collage.js。 */
HL.collage.scene('golden-eagle', K => {
  const { seg, ease, mix, clamp } = K, Z = 368, X = x => 196 + (x - .5) * Z, Y = y => 86 + y * Z / .6; // 插画上的比例 → 设计坐标
  const box = (x0, y0, x1, y1) => ({ x: X((x0 + x1) / 2), y: Y((y0 + y1) / 2), w: (x1 - x0) * Z }); // 剪图工具打印的裁切框
  /* 关键帧：[[秒, 值] …]，中间走平滑曲线，经过每一个值 */
  const keys = p => t => {
    if (t <= p[0][0]) return p[0][1]; const n = p.length - 1; if (t >= p[n][0]) return p[n][1];
    let i = 0; while (t > p[i + 1][0]) i++;
    const m = j => j <= 0 || j >= n || (p[j][1] - p[j - 1][1]) * (p[j + 1][1] - p[j][1]) <= 0 ? 0 : (p[j + 1][1] - p[j - 1][1]) / (p[j + 1][0] - p[j - 1][0]);
    const h = p[i + 1][0] - p[i][0], k = (t - p[i][0]) / h, a = p[i][1], b = p[i + 1][1];
    return a + (b - a) * k * k * (3 - 2 * k) + h * k * (1 - k) * (m(i) * (1 - k) - m(i + 1) * k);
  };

  /* ---- 三道爪痕：每道是一条从右上到左下的线，封纸沿着它们分成四条 ---- */
  const cuts = [[[425, -90], [-140, 800]], [[540, -72], [-128, 960]], [[540, 100], [-18, 960]]], S = [11, 47, 83];
  const front = i => t => { const k = ease.io(seg(t, [.16, .08, .22][i], [.56, .46, .64][i])), [a, b] = cuts[i]; return [mix(a[0], b[0], k), mix(a[1], b[1], k)]; };
  const fronts = cuts.map((_, i) => front(i)), open = (i, t) => [3.3, 2.7, 3.6][i] * ease.out(seg(t, [.16, .08, .22][i], .92)); // 每道口子张开几度，合页就在撕到的那一点上
  const turn = (M, p, deg) => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), q = [M.x + p[0] * M.c - p[1] * M.s, M.y + p[0] * M.s + p[1] * M.c], vx = M.x - q[0], vy = M.y - q[1], a = M.a + deg, ar = a * Math.PI / 180; return { a, c: Math.cos(ar), s: Math.sin(ar), x: q[0] + vx * c - vy * s, y: q[1] + vx * s + vy * c }; }; // 绕纸上的 p 点再转一下
  const pose = (n, t) => { let M = { a: 0, c: 1, s: 0, x: 0, y: 0 }; const f = i => fronts[i](t);
    if (n < 2) M = turn(M, f(1), -open(1, t) / 2); else M = turn(M, f(1), open(1, t) / 2);
    if (n === 0) M = turn(M, f(0), -open(0, t)); if (n === 3) M = turn(M, f(2), open(2, t)); return M; };
  const mark = K.mark(200, 433, 'rgba(226,178,96,.78)'), cover = { color: '#2f2721', rim: 6, rough: 1.25, print: mark };
  const strip = (n, pts, torn, seed, piv, off) => ({ paper: { ...cover, pts, torn, seed }, d: 0, px: piv[0], py: piv[1], at: t => {
    if (t > off.t1 + .02) return { o: 0 };
    const M = pose(n, t), k = ease.in(seg(t, off.t0, off.t1)), e = seg(t, off.t0 - .14, off.t1);
    return { x: M.x + piv[0] * M.c - piv[1] * M.s - piv[0] + off.x * k, y: M.y + piv[0] * M.s + piv[1] * M.c - piv[1] + off.y * k, r: M.a + off.r * k, rx: off.rx * e * e, ry: off.ry * e * e };
  } });
  const slash = { paper: { ...cover, pts: [[-140, -90], [540, -90], [540, 960], [-140, 960]], torn: [], shadow: 0 }, d: 0, clip: true, at: t => {
    if (t >= .64) return { o: 0 }; if (t <= .08) return {};
    const o = [156, 106], u = [-.543, .84], n = [.84, .543], v = [], put = (p, a, b) => v.push([p[0] + u[0] * a + n[0] * b + o[0], p[1] + u[1] * a + n[1] * b + o[1]]); // 三个尖口往左下跑，跑过的地方露出分开的纸条
    const p = fronts.map(f => f(t)); put(p[0], 0, -1500); p.forEach(q => { put(q, 0, -16); put(q, 26, 0); put(q, 0, 16); }); put(p[2], 0, 1500); put(p[2], 2400, 1500); put(p[0], 2400, -1500); return { clip: v };
  } };

  /* ---- 雕：身子是主件，翅膀、尾扇、爪子跟着它 ---- */
  const hub = [X(.40), Y(.665)], shoulder = [X(.37), Y(.56)], rump = [X(.505), Y(.70)], hip = [X(.36), Y(.735)];
  const near = keys([[1.12, .05], [1.45, .13], [1.75, .36], [2.02, .86], [2.2, 1.02], [2.5, .985], [2.8, 1]]), px = keys([[1.12, 172], [1.45, 158], [1.75, 96], [2.02, 26], [2.2, 17], [2.55, 3], [2.9, 0]]), py = keys([[1.12, -372], [1.45, -318], [1.75, -176], [2.02, -8], [2.2, 26], [2.5, -8], [2.85, 0]]), tilt = keys([[1.12, -30], [1.6, -27], [1.92, -17], [2.2, 7], [2.55, -2], [2.9, 0]]);
  const idle = t => seg(t, 2.8, 3.6);
  const glide = t => ({ x: px(t) + Math.sin(t * 1.1) * 1.5 * idle(t), y: py(t) + Math.sin(t * 1.9) * 4.5 * idle(t), r: tilt(t) + Math.sin(t * 1.9 + .7) * .7 * idle(t), s: near(t), o: seg(t, 1.12, 1.2) });
  const wr = keys([[1.12, 52], [1.7, 46], [2.0, -10], [2.12, -13], [2.4, 21], [2.72, -4], [3, 0]]), wy = keys([[1.12, .62], [1.7, .7], [2.0, 1.04], [2.4, .93], [2.72, 1.01], [3, 1]]);
  const wing = t => ({ r: wr(t) + Math.sin(t * 1.9 - .5) * 1.5 * idle(t), sy: wy(t) }), fan = keys([[1.12, -20], [1.8, -18], [2.16, 9], [2.45, -4], [2.75, 0]]), fold = keys([[1.12, .55], [1.8, .6], [2.16, 1.05], [2.5, 1]]);
  const tail = t => ({ r: fan(t) + Math.sin(t * 1.9 - 1.1) * 1.1 * idle(t), sy: fold(t) }), grab = keys([[1.12, -62], [1.9, -56], [2.2, 13], [2.42, -4], [2.65, 0]]), claw = t => ({ r: grab(t) + Math.sin(t * 1.9 + 1.6) * 1.2 * idle(t) });
  const cam = t => { const k = ease.io(seg(t, .6, 4.9)), h = seg(t, 2.2, 2.55), j = h > 0 && h < 1 ? Math.sin(h * 19) * (1 - h) * 7 : 0; return { x: mix(20, -10, k), y: mix(-8, 5, k) + j, z: mix(1.12, 1.02, k) }; }; // 抓地的一下，纸面跟着震
  const limb = (src, b, piv, at) => { const c = box(...b); return { src, x: c.x, y: c.y, w: c.w, px: piv[0], py: piv[1], d: .9, at }; };
  const rise = (t0, dy) => t => ({ y: dy * (1 - ease.back(seg(t, t0, t0 + .75))) });
  const sun = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2; return [112 + Math.cos(a) * 88, 300 + Math.sin(a) * 88]; });
  const dry = c => { for (let i = 0; i < 46; i++) { const y = 208 + i * 4 + K.wave(i * .7, 3) * 3, x = 24 + K.rnd(i) * 150, w = 20 + K.rnd(i + 60) * 90; c.fillStyle = i % 3 ? `rgba(180,92,38,${.1 + K.rnd(i + 9) * .16})` : 'rgba(255,226,160,.3)'; c.beginPath(); c.ellipse(x + w / 2, y, w / 2, .8 + K.rnd(i + 20) * 1.8, -.06, 0, 6.3); c.fill(); } }; // 太阳上的干笔
  return {
    end: 5, back: '#efe0c4',
    cam,
    layers: [
      { src: 'paper', x: 200, y: 400, w: 860, d: .05 },
      { paper: { pts: sun, color: '#d99f4c', seed: 5, rim: 5, rough: .55, shadow: .22, print: dry }, d: .16, at: t => { const k = ease.back(seg(t, .95, 1.6)); return { s: mix(.5, 1, k), r: mix(-40, 0, k), o: seg(t, .95, 1) }; } },
      { src: 'far', x: 200, y: 640, w: 600, d: .3, oy: 1, at: rise(.8, 330) },
      { src: 'mid', x: 200, y: 742, w: 600, d: .5, oy: 1, at: rise(.95, 330) },
      { src: 'ground', x: 200, y: 800, w: 580, d: .78, oy: 1, at: rise(1.1, 300) },
      { src: 'stroke', x: 206, y: 698, w: 486, d: .82, clip: true, at: t => { const k = ease.out(seg(t, 2.14, 2.6)); if (k <= 0) return { o: 0 }; if (k >= 1) return { clip: 'none' }; const e = 486 * 1.08 * k; return { clip: [[-10, -10], [e - 30, -10], [e, 24], [e - 22, 44], [e + 12, 70], [e - 14, 96], [e + 4, 118], [e - 40, 150], [-10, 150]] }; } },
      limb('tail', [.4352, .5789, .9852, .9444], rump, K.ride(glide, hub, rump, tail)),
      limb('legs', [.0204, .6811, .4556, .8478], hip, K.ride(glide, hub, hip, claw)),
      limb('body', [.0574, .4944, .6241, .7833], hub, glide),
      limb('wing', [.2352, .0333, .9815, .66], shoulder, K.ride(glide, hub, shoulder, wing)),
      K.scraps({ n: 8, x: 150, y: 682, along: [240, 16], t0: 2.2, life: 1.3, colors: ['#2c5593', '#fbf6ea', '#3f6cab'], dir: -80, spread: 130, speed: 230, size: 6, seed: 8 }),
      { paper: { pts: [[-60, 794], [90, 786], [240, 800], [460, 784], [460, 940], [-60, 940]], torn: [0, 1, 2], color: '#3a3029', seed: 17, rim: 6 }, d: 1.2, oy: 1, at: rise(1.25, 200) },
      strip(3, [[540, 100], [540, 960], [-18, 960]], [2], S[2], [430, 760], { t0: .8, t1: 1.28, x: 330, y: 620, r: 26, rx: 20, ry: -30 }),
      strip(0, [[-140, -90], [425, -90], [-140, 800]], [1], S[0] , [20, 150], { t0: .86, t1: 1.34, x: -480, y: -420, r: -30, rx: -20, ry: 30 }),
      strip(2, [[540, -72], [540, 100], [-18, 960], [-128, 960]], [0, 1, 3], S[1], [250, 420], { t0: .72, t1: 1.24, x: -330, y: 960, r: 34, rx: 40, ry: 46 }),
      strip(1, [[425, -90], [540, -90], [540, -72], [-128, 960], [-140, 960], [-140, 800]], [0, 1, 2, 5], S[1], [150, 420], { t0: .64, t1: 1.18, x: -520, y: 860, r: -28, rx: 46, ry: -40 }),
      slash,
      K.scraps({ n: 10, x: 230, y: 380, along: [230, 420], t0: .26, colors: ['#6b5646', '#fbf6ea', '#d9a955'], dir: 125, spread: 110, speed: 250, seed: 6 }),
    ],
    cap: { x: 228, y: 716, r: 1.4, at: 2.72, from: [240, 60], color: '#faf3e2' },
    seal: { x: 76, y: 724 },
  };
});
