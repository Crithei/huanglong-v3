/* 碰一碰动画的「撕纸拼贴」版：手机碰上去，盖着的一层纸被撕开，里面的雪山、草木、水面像立体书一样一层层展开，鸟最后落位。
   书签套五只鸟各有一套分镜，每只一个文件 features/collage-<鸟>.js，用 HL.collage.scene(id, 工厂函数) 登记；图层由 tools/collage-layers.py 从周边插画里剪出来，在 assets/atlas/collage/。
   这个文件只管共用的事：舞台、撕纸、视差、文字纸条、印章、退场。由 tapintro.js 调用（选项里带 collage: 鸟的 id）。

   坐标：设计稿 400 × 866，原点在左上角，按「铺满」缩放后居中。屏幕比例不同时上下会被裁掉一些，要紧的东西放在 y 82–784 之间。
   画面完全由时间 t（秒）决定，没有 CSS 动画、没有随机数，所以能停在任意一刻（HL.tapIntro.still），重放也一样。

   分镜文件写法：
     HL.collage.scene('black-necked-crane', K => ({
       end: 4.9,                      // 几秒后退场
       back: '#a9bfc8',               // 最底下的颜色
       cam: t => ({ x, y, z }),       // 镜头：x y 是设计单位的平移，z 是放大（默认 1）；每层按自己的 d 跟着动，d 越大越近、动得越多
       layers: [ … ],                 // 从远到近。每层是下面三种之一
       cap: { x, y, r, at, from },    // 名字纸条的中心、角度、几秒出现、从哪边来 [dx, dy]
       seal: { x, y, at },            // 印章
     }));
   一层：
     { src: 'sky', … }                图片，assets/atlas/collage/<鸟>-sky.webp
     { paper: { … }, … }              现场画的一片撕纸，见 paper()
     { draw: { w, h, fn(ctx, w, h) }, … }  自己画的一块小画布（只画一次）
     共用字段：x y 中心位置，w 宽（paper 不用写，按形状来），d 视差深度（0 不动，1 跟镜头一样快，可以大于 1），
     ox oy 旋转和缩放的支点（0–1，默认 .5 .5），图片和 paper 也可以用 px py 直接写支点的设计坐标，clip: true 表示要用到 clip
     （clip 是 CSS clip-path 字符串，或一组顶点 [[x, y], …]，单位是设计单位，从这一层自己的左上角算起），
     at: t => ({ x, y, r, s, sx, sy, rx, ry, o, clip })  在原位上的偏移、转角（度）、缩放、立体翻转（度）、透明度、clip-path（少用，会逐帧重画）
   性能：每帧只改 transform 和 opacity。一套分镜控制在 30 层以内，大图层（宽过 300）不超过 12 层。 */
(() => {
  'use strict';
  const { esc } = HL;
  const W0 = 400, H0 = 866, OUT = .95, DIR = 'assets/atlas/collage/';
  const scenes = {};

  /* ---------- 给分镜用的小工具 ---------- */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));                              // 从 a 秒走到 b 秒，0 → 1
  const ease = {
    out: k => 1 - Math.pow(1 - k, 3), in: k => k * k * k, io: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
    back: k => k <= 0 ? 0 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2),        // 冲过一点再回来
    spring: k => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(k * 11) * (1 - k * k * k), // 弹两下停住
  };
  const mix = (a, b, k) => a + (b - a) * k;
  const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }; // 固定的「随机」
  const wave = (x, seed) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(rnd(i + seed * 57), rnd(i + 1 + seed * 57), u) * 2 - 1; };

  /* 纸的颗粒：只做一次，盖在每片纸上 */
  let grainTile = null;
  function grain(ctx) {
    if (!grainTile) {
      grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 160;
      const g = grainTile.getContext('2d'), im = g.createImageData(160, 160);
      for (let i = 0; i < 25600; i++) { const v = rnd(i * 1.37), dark = v < .5; im.data.set([dark ? 40 : 255, dark ? 30 : 250, dark ? 15 : 235, Math.pow(Math.abs(v - .5) * 2, 3) * 34], i * 4); }
      g.putImageData(im, 0, 0);
      g.strokeStyle = 'rgba(255,250,235,.13)'; g.lineWidth = .7;
      for (let i = 0; i < 26; i++) { const x = rnd(i + 5) * 160, y = rnd(i + 91) * 160, a = rnd(i + 33) * 6.3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a + .7) * 17, y + Math.sin(a + .7) * 17); g.stroke(); }
    }
    return ctx.createPattern(grainTile, 'repeat');
  }

  /* 一片撕纸：pts 是多边形顶点（设计坐标，顺时针）；torn 是撕开的边的编号（第 i 条边从 pts[i] 到 pts[i+1]），省略表示每条边都是撕的，[] 表示都是裁齐的。
     color 纸色，rim 毛边露白的宽度，rough 起伏大小，seed 换一种撕法，shadow 影子浓淡，print(ctx) 印在纸上的东西（设计坐标）。
     两片纸共用一条撕口时，给同样的端点和 seed、方向相反，毛边就能对上。
     撕口的形状只由端点和 seed 决定，与绘制方向无关。 */
  function jag(a, b, seed, rough) {
    const flip = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]), p = flip ? b : a, q = flip ? a : b;
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(2, Math.round(L / 3)), nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L, out = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n, s = k * L, e = Math.min(1, k * 14, (1 - k) * 14);
      const o = (wave(s / 46, seed) * 6 + wave(s / 15, seed + 1) * 2.8 + wave(s / 5, seed + 2) * 1.3) * rough * e;
      out.push([mix(p[0], q[0], k) + nx * o, mix(p[1], q[1], k) + ny * o, wave(s / 12, seed + 3) * .5 + wave(s / 4, seed + 4) * .3]);
    }
    return flip ? out.reverse() : out;
  }
  function paper(o, scale) {
    const P = o.pts, n = P.length, rim = o.rim ?? 5, rough = o.rough ?? 1, seed = o.seed ?? 1, outer = [], inner = [];
    let area = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const sgn = area > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], torn = !o.torn || o.torn.includes(i), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const ix = -(b[1] - a[1]) / L * sgn, iy = (b[0] - a[0]) / L * sgn; // 指向纸里面
      const pts = torn ? jag(a, b, seed + (o.torn ? 0 : i * 9), rough) : [[a[0], a[1], 0], [b[0], b[1], 0]];
      for (const [x, y, w] of pts) { outer.push([x, y]); const r = torn ? Math.max(.8, rim * (1 + w)) : 0; inner.push([x + ix * r, y + iy * r]); }
    }
    const pad = 16, xs = outer.map(p => p[0]), ys = outer.map(p => p[1]), x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, w = Math.max(...xs) + pad - x0, h = Math.max(...ys) + pad - y0;
    const cv = document.createElement('canvas'); cv.width = Math.ceil(w * scale); cv.height = Math.ceil(h * scale);
    const c = cv.getContext('2d'); c.scale(scale, scale); c.translate(-x0, -y0);
    const trace = q => { c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); };
    const sh = o.shadow ?? .38;
    c.save(); if (sh) { c.shadowColor = `rgba(10,20,26,${sh})`; c.shadowBlur = 9 * scale; c.shadowOffsetY = 4 * scale; } trace(outer); c.fillStyle = o.rimColor || '#fbf6ea'; c.fill(); c.restore();
    c.save(); trace(outer); c.clip(); trace(inner); c.fillStyle = o.color || '#e9dcc0'; c.fill();
    if (o.print) { c.save(); trace(inner); c.clip(); o.print(c); c.restore(); }
    c.fillStyle = grain(c); c.fillRect(x0, y0, w, h); c.restore();
    return { cv, x: x0 + w / 2, y: y0 + h / 2, w, h, x0, y0 };
  }

  /* 撕开时飞出来的纸屑：返回一组图层，直接展开放进 layers。x y 起点，t0 几秒开始，colors 纸色，dir 主要往哪边飞（度，0 朝右，-90 朝上），spread 散开的角度 */
  const scraps = ({ n = 10, x = 200, y = 433, t0 = .4, life = 1.5, colors = ['#fbf6ea'], dir = -90, spread = 150, speed = 230, size = 9, seed = 1, along = [0, 0] }) => Array.from({ length: n }, (_, i) => {
    const q = k => rnd(i * 7.3 + k + seed * 31), a = (dir + (q(1) - .5) * spread) * Math.PI / 180, v = speed * (.5 + q(2) * .8), s = size * (.6 + q(3) * .9), k0 = q(4) * .22, px = x + (q(9) - .5) * along[0], py = y + (q(9) - .5) * along[1];
    return { paper: { pts: [[px - s, py - s * .5], [px + s * .7, py - s * .7], [px + s, py + s * .5], [px - s * .5, py + s * .7]], color: colors[i % colors.length], rim: 1.2, rough: .25, seed: i + seed, shadow: .2 }, d: 1.2,
      at: t => { const u = t - t0 - k0; if (u <= 0 || u > life) return { o: 0 }; return { x: Math.cos(a) * v * u * (1 - u * .22), y: Math.sin(a) * v * u * (1 - u * .22) + 210 * u * u, r: (q(5) - .5) * 720 * u, rx: q(6) * 500 * u, o: seg(u, 0, .05) * (1 - seg(u, life * .6, life)) }; } };
  });

  /* 封纸上印的水波圆标：手机碰的就是这里，几片纸各印一遍，撕开前拼成完整的一个 */
  const mark = (x = 200, y = 433, color = 'rgba(251,246,234,.5)') => c => {
    c.strokeStyle = c.fillStyle = color; c.lineWidth = 1.4;
    for (const r of [26, 40, 56, 74]) { c.beginPath(); c.arc(x, y, r, 0, 6.3); c.stroke(); }
    c.beginPath(); c.moveTo(x, y - 14); c.bezierCurveTo(x + 13, y + 1, x + 9, y + 13, x, y + 13); c.bezierCurveTo(x - 9, y + 13, x - 13, y + 1, x, y - 14); c.fill();
    c.font = '600 11px Georgia, serif'; c.textAlign = 'center'; c.letterSpacing = '4px'; c.fillText('BIRDS OF HUANGLONG', x + 2, y + 104); c.letterSpacing = '0px';
  };
  /* 纸偶关节：子件（翅膀、尾巴）跟着身子一起平移、绕身子的支点转，再加上自己的动作。
     parent 是身子的 at，pp 身子的支点，cp 子件的支点（都是设计坐标；这两层都要把 px py 设成各自的支点），own 是子件自己的 at */
  const ride = (parent, pp, cp, own = () => ({})) => t => {
    const p = parent(t), a = own(t), r = (p.r || 0) * Math.PI / 180, s = p.s ?? 1, vx = cp[0] - pp[0], vy = cp[1] - pp[1];
    return { ...a, x: (p.x || 0) + (vx * Math.cos(r) - vy * Math.sin(r)) * s - vx + (a.x || 0), y: (p.y || 0) + (vx * Math.sin(r) + vy * Math.cos(r)) * s - vy + (a.y || 0), r: (p.r || 0) + (a.r || 0), s: s * (a.s ?? 1), o: Math.min(p.o ?? 1, a.o ?? 1) };
  };
  /* 还没撕开的整张封纸，盖在已经分成几片的纸上面。撕口从 from 跑到 to（设计坐标），t0 到 t1 秒跑完；跑过的地方露出下面分开的几片。
     放在那几片纸的后面（更靠近眼睛），用同样的 color、print */
  const whole = (cover, from, to, t0, t1) => ({
    paper: { ...cover, pts: [[-140, -90], [540, -90], [540, 960], [-140, 960]], torn: [], shadow: 0 }, d: 0, clip: true,
    at: t => {
      const k = seg(t, t0, t1); if (k >= 1) return { o: 0 }; if (k <= 0) return {};
      const dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy), nx = dx / L, ny = dy / L, p = [from[0] + dx * k, from[1] + dy * k], F = 1600, q = (a, b) => `${(p[0] + nx * a - ny * b + 156).toFixed(1)}`, r = (a, b) => `${(p[1] + ny * a + nx * b + 106).toFixed(1)}`;
      const v = [[0, -F], [F, -F], [F, F], [0, F], [18, 30], [34, 0], [18, -30]]; // 撕到的地方是个尖口
      return { clip: v.map(([a, b]) => [q(a, b), r(a, b)]) };
    },
  });
  const K = { W: W0, H: H0, clamp, seg, ease, mix, rnd, wave, scraps, mark, ride, whole };
  const picture = src => new Promise((ok, no) => { const i = new Image(); i.fetchPriority = 'high'; i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = no; i.src = src; });

  /* ---------- 舞台 ---------- */
  function build(id, o, verb) {
    const S = scenes[id](K), el = document.createElement('div');
    el.className = 'tap is-collage';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-label', `${verb}：${o.book}，${o.title}${o.place ? '，' + o.place : ''}${o.total ? `，第 ${o.no} 个，共 ${o.total} 个` : ''}`);
    el.innerHTML = `<i class="tc-dim" aria-hidden="true"></i><div class="tc-sheet" aria-hidden="true"><div class="tc-stage"></div></div>`;
    document.body.append(el);
    let vw, vh, W, H, u, ox, oy, last = [0, 0];
    const measure = () => { vw = el.clientWidth; vh = el.clientHeight; W = Math.min(vw, vh * .56); H = vh; u = Math.max(W / W0, H / H0); ox = (W - W0 * u) / 2; oy = (H - H0 * u) / 2; };
    measure();
    const scale = u * Math.min(2, window.devicePixelRatio || 1), sheet = el.querySelector('.tc-sheet'), stage = el.querySelector('.tc-stage');
    /* 整张画是一页纸：下边缘是毛边，平时在屏幕外面，退场往上揭的时候才看见 */
    const ed = (inset, seed) => { let p = '0 0,100% 0'; for (let i = 0; i <= 60; i++) p += `,${100 - i / 60 * 100}% ${(H + 17 - inset + wave(i / 4, seed) * 5 + wave(i * 1.3, seed + 1) * 2).toFixed(1)}px`; return `polygon(${p})`; };
    const frame = () => {
      sheet.style.cssText = `width:${W}px;height:${H + 26}px;margin-left:${-W / 2}px;clip-path:${ed(0, 3)}`;
      stage.style.cssText = `background:${S.back || '#cfd8d6'};clip-path:${ed(5, 5)};perspective:${900 * u}px;perspective-origin:50% ${H * .45}px`;
    };
    frame();
    const size = l => { l.node.style.width = l.w * u + 'px'; l.node.style.height = l.h * u + 'px'; l.node.style.transformOrigin = `${l.ox * 100}% ${l.oy * 100}%`; if (l.text) l.node.style.fontSize = u * 10 + 'px'; };

    const L = [], jobs = [];
    const place = (def, node, w, h, x, y) => {
      const l = { def, node, w, h, x, y, ox: def.ox ?? .5, oy: def.oy ?? .5, o: -1 };
      node.className = 'tc-l'; size(l); stage.append(node); L.push(l); return l;
    };
    const add = def => {
      if (def.paper) { const p = paper(def.paper, scale); if (def.px != null) { def = { ...def, ox: (def.px - p.x0) / p.w, oy: (def.py - p.y0) / p.h }; } place(def, p.cv, p.w, p.h, p.x, p.y); return; } // px py：支点直接写设计坐标
      if (def.draw) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.ceil(def.draw.w * scale); c.height = Math.ceil(def.draw.h * scale); g.scale(scale, scale); def.draw.fn(g, def.draw.w, def.draw.h); place(def, c, def.draw.w, def.draw.h, def.x, def.y); return; }
      const box = document.createElement('div'); const me = place(def, box, def.w, def.w, def.x, def.y);
      jobs.push(picture(`${DIR}${id}-${def.src}.webp`).then(img => { me.h = def.w * img.naturalHeight / img.naturalWidth; if (def.px != null) { me.ox = (def.px - def.x) / def.w + .5; me.oy = (def.py - def.y) / me.h + .5; } size(me); img.alt = ''; box.append(img); }));
    };
    S.layers.flat().forEach(add);

    /* 抬头、名字纸条、印章：也是贴上去的纸 */
    const cap = { x: 200, y: 690, r: -1.5, at: 2.5, from: [0, 170], color: '#f7efdc', ...S.cap }, seal = { x: cap.x + 118, y: cap.y - 46, at: cap.at + .75, ...S.seal };
    const html = (cls, body, w, h, x, y, def) => { const d = document.createElement('div'); d.innerHTML = body; const l = place(def, d, w, h, x, y); d.className = 'tc-l ' + cls; l.text = true; size(l); };
    const headK = t => ease.out(seg(t, cap.at - .5, cap.at)), capK = t => ease.back(seg(t, cap.at, cap.at + .6)), capAt = t => { const k = capK(t); return { x: cap.from[0] * (1 - k), y: cap.from[1] * (1 - k), r: cap.r + (1 - k) * 7, o: seg(t, cap.at, cap.at + .08) }; };
    const slip = paper({ pts: [[cap.x - 156, cap.y - 50], [cap.x + 154, cap.y - 54], [cap.x + 158, cap.y + 50], [cap.x - 152, cap.y + 53]], color: cap.color, rim: 4, rough: .6, seed: 21 }, scale);
    place({ d: 0, at: capAt }, slip.cv, slip.w, slip.h, slip.x, slip.y);
    html('tc-cap', `<b class="${[...o.title].length > 4 ? 'is-long' : ''}">${esc(o.title)}</b>${o.latin ? `<em>${esc(o.latin)}</em>` : ''}${o.place ? `<small>${esc(o.place)}</small>` : ''}`, 300, 100, cap.x, cap.y, { d: 0, at: capAt });
    html('tc-head', `<span>${esc(verb)}</span><i></i><span>${esc(o.book)}</span>`, 190, 26, 200, 108, { d: 0, at: t => ({ y: -40 * (1 - headK(t)), r: -1, o: headK(t) }) });
    html('tc-seal', `<b>${esc(o.seal || '已到')}</b>${o.total ? `<small>${o.no} / ${o.total}</small>` : ''}`, 40, 62, seal.x, seal.y, { d: 0, at: t => { const k = seg(t, seal.at, seal.at + .3); return { s: mix(1.9, 1, ease.back(k)), r: mix(-18, 6, ease.out(k)), o: seg(k, 0, .35) }; } });
    const skip = document.createElement('p'); skip.className = 'tap-skip'; skip.textContent = '轻点继续'; stage.append(skip);

    let tx = 0, ty = 0, gx = 0, gy = 0; // 手机倾斜、鼠标移动时，前后几层再错开一点
    const tilt = e => { if (e.gamma != null) { gx = clamp(e.gamma / 28, -1, 1); gy = clamp((e.beta - 45) / 28, -1, 1); } };
    const hover = e => { if (e.pointerType === 'mouse') { gx = (e.clientX / vw - .5) * 2; gy = (e.clientY / vh - .5) * 2; } };
    /* 转屏、浏览器工具栏收起：重新量一遍，已经画好的纸片跟着拉伸，不重画 */
    const resize = () => { const a = vw, b = vh; measure(); if (a === vw && b === vh) return; frame(); L.forEach(size); api.draw(...last); };
    window.addEventListener('resize', resize);
    const api = {
      el, ready: Promise.all(jobs), end: S.end || 4.9,
      live: () => { window.addEventListener('deviceorientation', tilt); el.addEventListener('pointermove', hover); },
      draw(t, out = 0) {
        last = [t, out];
        tx += (gx - tx) * .08; ty += (gy - ty) * .08;
        const c = { x: 0, y: 0, z: 1, ...(S.cam ? S.cam(t) : {}) };
        for (const l of L) {
          const a = l.def.at ? l.def.at(t) : {}, op = clamp(a.o ?? 1), d = l.def.d ?? .5;
          if (op !== l.o) { l.node.style.opacity = op; l.node.style.visibility = op <= 0 ? 'hidden' : ''; l.o = op; }
          if (op <= 0) continue;
          const z = 1 + (c.z - 1) * d, dx = (-c.x - tx * 7) * d, dy = (-c.y - ty * 5) * d;
          const qx = (l.ox - .5) * l.w, qy = (l.oy - .5) * l.h; // 缩放绕着支点走，所以镜头推近时挪的是支点，几块纸偶才不会错开
          const cx = W0 / 2 + (l.x + qx + (a.x || 0) - W0 / 2) * z - qx + dx, cy = H0 / 2 + (l.y + qy + (a.y || 0) - H0 / 2) * z - qy + dy, s = (a.s ?? 1) * z;
          l.node.style.transform = `translate3d(${((cx - l.w / 2) * u + ox).toFixed(2)}px,${((cy - l.h / 2) * u + oy).toFixed(2)}px,0)${a.rx ? ` rotateX(${a.rx.toFixed(2)}deg)` : ''}${a.ry ? ` rotateY(${a.ry.toFixed(2)}deg)` : ''} rotate(${(a.r || 0).toFixed(2)}deg) scale(${(s * (a.sx ?? 1)).toFixed(4)},${(s * (a.sy ?? 1)).toFixed(4)})`;
          if (l.def.clip) l.node.style.clipPath = Array.isArray(a.clip) ? `polygon(${a.clip.map(([x, y]) => `${(x * u).toFixed(1)}px ${(y * u).toFixed(1)}px`).join(',')})` : a.clip || '';
        }
        skip.style.opacity = seg(t, 1.4, 1.9) * .8;
        /* 退场：像撕日历，整页从下边揭起来，往上带走 */
        const k = clamp(out), lift = ease.out(seg(k, 0, .22)) * .035 + ease.in(seg(k, .16, 1)) * 1.12;
        sheet.style.transform = k > 0 ? `translate3d(0,${(-lift * (H + 40)).toFixed(1)}px,0) rotate(${(-ease.in(k) * 7 - seg(k, 0, .2) * .8).toFixed(2)}deg)` : '';
        el.style.setProperty('--dim', (1 - seg(k, .25, .9)).toFixed(3));
      },
      free: () => { window.removeEventListener('deviceorientation', tilt); window.removeEventListener('resize', resize); },
    };
    return api;
  }

  HL.collage = { scene: (id, fn) => { scenes[id] = fn; }, has: id => !!scenes[id], ids: () => Object.keys(scenes), build, OUT };
})();
