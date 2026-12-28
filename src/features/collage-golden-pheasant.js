/* 红腹锦鸡的撕纸拼贴：像拆快递一样，一条拉条顺着长尾的弧线从左下一路拉到右上，封纸从拉口往两边松开；
   里面的竹叶、松枝像帘子一样左右让开，锦鸡从上面落到雪石上，长尾随后垂下来，晃两下停住。引擎和字段说明见 features/collage.js。 */
HL.collage.scene('golden-pheasant', K => {
  const { seg, ease, mix, rnd } = K, Z = 446, X = x => 197 + (x - .5) * Z, Y = y => 74 + y * Z * 1.5; // 插画上的比例 → 设计坐标
  /* 关键帧：[[秒, 值] …]，中间走平滑曲线，经过每一个值 */
  const keys = p => t => {
    if (t <= p[0][0]) return p[0][1]; const n = p.length - 1; if (t >= p[n][0]) return p[n][1];
    let i = 0; while (t > p[i + 1][0]) i++;
    const m = j => j <= 0 || j >= n || (p[j][1] - p[j - 1][1]) * (p[j + 1][1] - p[j][1]) <= 0 ? 0 : (p[j + 1][1] - p[j - 1][1]) / (p[j + 1][0] - p[j - 1][0]);
    const h = p[i + 1][0] - p[i][0], k = (t - p[i][0]) / h, a = p[i][1], b = p[i + 1][1];
    return a + (b - a) * k * k * (3 - 2 * k) + h * k * (1 - k) * (m(i) * (1 - k) - m(i + 1) * k);
  };
  const cam = t => { const k = ease.io(seg(t, .6, 4.9)); return { x: mix(12, -5, k), y: mix(-6, 5, k), z: mix(1.1, 1.02, k) }; };

  /* ---- 拉条：沿一条弧线走，两边各留一片封纸 ---- */
  const A = [-120, 960], B = [70, 430], C = [560, 150], at = k => [0, 1].map(i => (1 - k) * (1 - k) * A[i] + 2 * k * (1 - k) * B[i] + k * k * C[i]);
  const dir = k => { const x = (1 - k) * (B[0] - A[0]) + k * (C[0] - B[0]), y = (1 - k) * (B[1] - A[1]) + k * (C[1] - B[1]), L = Math.hypot(x, y); return [x / L, y / L]; };
  const HALF = 21, stops = [0, .14, .3, .45, .62, .8, 1], edge = side => stops.map(k => { const p = at(k), d = dir(k); return [p[0] - d[1] * HALF * side, p[1] + d[0] * HALF * side]; }); // side 1 是右下那条边，-1 是左上那条边
  const run = t => { const k = seg(t, .02, .74); return k < .5 ? 2 * k * k * .82 + k * .18 : 1 - (2 * (1 - k) * (1 - k) * .82 + (1 - k) * .18); }; // 起手慢，中段快
  const cover = { color: '#a9402c', rim: 5, rough: .9, print: K.mark(200, 433, 'rgba(255,226,170,.72)') };
  const loose = t => ease.io(seg(t, .3, .92)), gone = (t, a) => ease.in(seg(t, a, a + .5));
  const pull = { paper: { ...cover, pts: [[-140, -90], [540, -90], [540, 960], [-140, 960]], torn: [], shadow: 0 }, d: 0, clip: true, at: t => {
    const k = run(t); if (k >= 1) return { o: 0 }; if (k <= 0) return {};
    const p = at(k), d = dir(k), F = 1700, q = (a, b) => [p[0] + d[0] * a - d[1] * b + 156, p[1] + d[1] * a + d[0] * b + 106]; return { clip: [q(0, -F), q(F, -F), q(F, F), q(0, F), q(0, 21), q(9, 12), q(5, 2), q(12, -9), q(0, -21)] };
  } };
  /* 拉起来的那一段翻过来，背面朝上，折在撕口前面；越拉越长，拉到头往右上甩出去 */
  const TL = 470, tape = { draw: { w: TL, h: 62, fn: (c, w, h) => {
    const y0 = 10, y1 = h - 10, path = g => { c.beginPath(); c.moveTo(0, y0 + g); for (let x = 0; x <= w - 12; x += 5) c.lineTo(x, y0 + g + K.wave(x / 13, 4) * 2.4); c.lineTo(w - 8 - g, y0 + 12); c.lineTo(w - 15 - g, y0 + 22); c.lineTo(w - 5 - g, y1 - 8); for (let x = w - 12; x >= 0; x -= 5) c.lineTo(x, y1 - g + K.wave(x / 11, 9) * 2.4); c.closePath(); };
    c.save(); c.shadowColor = 'rgba(30,8,4,.42)'; c.shadowBlur = 16; c.shadowOffsetY = 9; path(0); c.fillStyle = '#fbf4e4'; c.fill(); c.restore(); path(3.2); c.fillStyle = '#e9d8bd'; c.fill(); c.save(); c.clip();
    for (let i = 0; i < 150; i++) { c.fillStyle = i % 2 ? 'rgba(255,252,240,.35)' : 'rgba(150,96,66,.16)'; c.fillRect(rnd(i) * w, rnd(i + 300) * h, 5 + rnd(i + 80) * 16, .8); }
    const g = c.createLinearGradient(0, 0, 46, 0); g.addColorStop(0, 'rgba(84,30,18,.6)'); g.addColorStop(.35, 'rgba(255,250,236,.5)'); g.addColorStop(1, 'rgba(255,250,236,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore(); // 折起来的地方：先暗后亮
  } }, x: 200, y: 433, d: 0, ox: 0, oy: .5, at: t => {
    if (t < .04 || t > 1.2) return { o: 0 };
    const k = run(t), p = at(k), d = dir(k), f = ease.in(seg(t, .68, 1.16)), a = Math.atan2(d[1], d[0]) * 180 / Math.PI;
    return { x: p[0] - d[0] * 7 - (200 - TL / 2) + f * 420, y: p[1] - d[1] * 7 - 433 - f * 300, r: a - 5 * Math.sin(k * Math.PI) - f * 46, sx: mix(.05, 1, ease.out(seg(k, 0, .8))), ry: -14 * Math.sin(k * 9) * k };
  } };

  /* ---- 竹枝：剪纸竹叶，叶子一半深一半浅，上面压着雪 ---- */
  const TONE = [['#5f7d74', '#4c6a64'], ['#8d9654', '#737d45'], ['#3f5d5b', '#334d4d'], ['#7a9186', '#647d74']];
  const leaf = (c, [x, y, L, a, tone, snow], pass) => {
    c.save(); c.translate(x, y); c.rotate(a * Math.PI / 180); const w = L * .115, body = () => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(L * .2, -w * 1.25, L * .6, -w, L, 0); c.bezierCurveTo(L * .6, w, L * .2, w * 1.25, 0, 0); };
    if (!pass) { body(); c.lineWidth = 8; c.lineJoin = 'round'; c.strokeStyle = '#fbf6ea'; c.fillStyle = '#fbf6ea'; c.stroke(); c.fill(); }
    else {
      const [p, q] = TONE[tone]; body(); c.fillStyle = p; c.fill(); c.save(); c.clip(); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * .5, w * .16, L, 0); c.lineTo(L, w * 2); c.lineTo(0, w * 2); c.fillStyle = q; c.fill();
      for (let i = 0; i < L * .5; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,240,.2)' : 'rgba(20,40,40,.2)'; c.fillRect(rnd(i + L) * L, (rnd(i + L + 50) - .5) * w * 2.2, 1, 1); } c.restore();
      if (snow) { const u = Math.cos(a * Math.PI / 180) < 0 ? 1 : -1; c.beginPath(); c.moveTo(L * .04, 0); c.bezierCurveTo(L * .16, u * w * 2, L * .52, u * w * 1.9, L * .8, u * w * .3); c.bezierCurveTo(L * .62, u * w * .5, L * .5, -u * w * .1, L * .36, u * w * .25); c.bezierCurveTo(L * .24, u * w * .4, L * .14, -u * w * .1, L * .04, 0); c.fillStyle = '#fbf9f2'; c.fill(); }
    } c.restore();
  };
  /* 一枝：stem 是竹梗的折线，nodes 是 [沿梗的第几个点, 叶长, 主方向]，每个节上长一把叶子 */
  const sprig = (w, h, stem, nodes, seed) => ({ w, h, fn: c => {
    const L = []; nodes.forEach(([i, len, a, n = 5], k) => { for (let j = 0; j < n; j++) { const q = rnd(seed * 17 + k * 7 + j); L.push([stem[i][0], stem[i][1], len * (.72 + q * .42), a + (j - (n - 1) / 2) * 29 + (q - .5) * 14, (j + k + seed) % 4, (j + k) % 3 === 0]); } });
    const line = (lw, col) => { c.beginPath(); stem.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.stroke(); };
    const s = document.createElement('canvas'); s.width = c.canvas.width; s.height = c.canvas.height; const g = s.getContext('2d'), z = c.canvas.width / w; g.scale(z, z); // 先铺一层白边，整枝一起投影
    g.lineCap = g.lineJoin = 'round'; g.beginPath(); stem.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.lineWidth = 11; g.strokeStyle = '#fbf6ea'; g.stroke(); L.forEach(l => leaf(g, l, 0));
    c.save(); c.shadowColor = 'rgba(12,26,32,.4)'; c.shadowBlur = 9 * z; c.shadowOffsetY = 5 * z; c.drawImage(s, 0, 0, w, h); c.restore(); line(4.5, '#5c7046'); L.forEach(l => leaf(c, l, 1));
  } });
  const sway = (t, a, p) => Math.sin(t * 1.5 + p) * a * seg(t, 1.6, 2.4), hit = t => { const k = seg(t, 2.02, 3.1); return k > 0 && k < 1 ? Math.sin(k * 21) * (1 - k) * (1 - k) : 0; }; // 鸟落下来，枝叶跟着一颤
  const curtain = (t0, x, y, r, p) => t => { const k = ease.back(seg(t, t0, t0 + .95)); return { x: x * (1 - k), y: y * (1 - k), r: r * (1 - k) + sway(t, 1.3, p) + hit(t) * 2.4 }; };

  /* ---- 鸟：身子是主件，头颈、两束尾羽跟着它 ---- */
  const feet = [X(.685), Y(.60)], neck = [X(.755), Y(.325)], rump = [X(.515), Y(.445)], calm = t => seg(t, 3.1, 3.8);
  const by = keys([[1.26, -640], [1.54, -400], [1.84, -118], [2.06, 9], [2.2, -5], [2.36, 0]]), bx = keys([[1.26, -34], [1.7, -20], [2.06, 0]]), br = keys([[1.26, -9], [1.75, -6], [2.06, 2], [2.28, -2], [2.55, .8], [2.8, 0]]), squash = keys([[1.95, 1], [2.08, .965], [2.24, 1.012], [2.42, 1]]);
  const drop = t => ({ x: bx(t), y: by(t), r: br(t) + Math.sin(t * 1.6) * .45 * calm(t), sy: squash(t), o: t < 1.26 ? 0 : 1 });
  const tail = (lag, amp) => { const f = keys([[1.36, 44 * amp], [1.8, 50 * amp], [2.06, 38 * amp], [2.34, -11 * amp], [2.64, 6.5 * amp], [2.94, -3.2 * amp], [3.24, 1.2 * amp], [3.6, 0]]); return t => ({ r: f(t - lag) + Math.sin(t * 1.6 - .9 - lag * 5) * 1.1 * calm(t) }); };
  const nod = keys([[1.36, 7], [1.95, 6], [2.14, 0], [2.4, 2], [2.6, 0], [3.35, 0], [3.5, 7], [3.66, 1], [3.82, 6], [4.05, 0]]), look = t => ({ r: nod(t) });
  const limb = (src, b, piv, a) => { return { src, x: X((b[0] + b[2]) / 2), y: Y((b[1] + b[3]) / 2), w: (b[2] - b[0]) * Z, px: piv[0], py: piv[1], d: .85, at: a }; };
  const slide = (t0, x, y, r = 0, f = ease.out) => t => { const k = f(seg(t, t0, t0 + .8)); return { x: x * (1 - k), y: y * (1 - k), r: r * (1 - k) }; };
  return {
    end: 5, back: '#8398a0', cam,
    layers: [
      { src: 'sky', x: 218, y: 205, w: 560, d: .1 },
      { src: 'lake', x: 262, y: 452, w: 470, d: .28, at: slide(.8, 0, 150) },
      { src: 'pine', x: 322, y: 118, w: 250, d: .5, ox: 1, oy: .6, at: curtain(.95, -190, 40, -24, 2) },
      { src: 'trunk', x: 34, y: 262, w: 262, d: .5, oy: 1, at: slide(.85, 170, 0, 5) },
      { src: 'rock', x: 200, y: Y(.7746), w: 486, d: .8, oy: 1, at: slide(.6, 0, 420) },
      { draw: sprig(300, 300, [[0, 40], [74, 56], [136, 92], [178, 136]], [[1, 92, 78], [2, 100, 70], [3, 104, 50, 6]], 1), x: 52, y: 320, d: .8, ox: 0, oy: .16, at: curtain(.98, 190, 60, -30, 0) },
      limb('tail', [.0083, .4211, .565, 1.0089], rump, K.ride(drop, feet, rump, tail(.07, 1.08))),
      limb('plume', [-.0133, .41, .545, .9133], rump, K.ride(drop, feet, rump, tail(0, .92))),
      limb('body', [.4067, .2533, .9, .64], feet, drop),
      limb('head', [.6633, .1833, .9017, .35], neck, K.ride(drop, feet, neck, look)),
      K.scraps({ n: 7, x: feet[0], y: feet[1] + 4, along: [110, 8], t0: 2.03, life: 1.1, colors: ['#ffffff', '#eef3f5'], dir: -90, spread: 170, speed: 190, size: 7, seed: 5 }),
      { src: 'snow', x: 200, y: 792, w: 540, d: 1.05, oy: 1, at: slide(.68, 0, 260) },
      { draw: sprig(330, 340, [[330, 40], [246, 66], [168, 116], [118, 176]], [[1, 112, 108], [2, 122, 116], [3, 124, 132, 6]], 2), x: 398, y: 640, d: 1.15, ox: 1, oy: .12, at: curtain(1.0, -200, -250, 36, 1.4) },
      { paper: { pts: [[-60, 800], [110, 808], [260, 794], [460, 804], [460, 940], [-60, 940]], torn: [0, 1, 2], color: '#2f4b4b', seed: 9, rim: 6 }, d: 1.25, oy: 1, at: slide(.86, 0, 200) },
      { paper: { ...cover, pts: [[-140, 980], ...edge(-1), [560, -90], [-140, -90]], seed: 31 }, d: 0, px: -60, py: 60, at: t => { const g = gone(t, .74); return { x: -24 * loose(t) - 470 * g, y: -20 * loose(t) - 330 * g, r: -2.6 * loose(t) - 20 * g, ry: 24 * g, o: t > 1.25 ? 0 : 1 }; } },
      { paper: { ...cover, pts: [...edge(1), [560, 980], [-120, 980]], seed: 57 }, d: 0, px: 470, py: 830, at: t => { const g = gone(t, .82); return { x: 22 * loose(t) + 360 * g, y: 24 * loose(t) + 560 * g, r: -2.2 * loose(t) + 24 * g, ry: -24 * g, o: t > 1.33 ? 0 : 1 }; } },
      pull, tape,
    ],
    cap: { x: 234, y: 700, r: -1.8, at: 2.66, from: [200, 120] },
    seal: { x: 356, y: 646 },
  };
});
