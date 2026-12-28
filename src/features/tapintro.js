/* 碰一碰 / 扫一扫的开场动画：「一滴水，长成一池」。从芯片或二维码打开时先播约 4.6 秒，再露出那一页。

   画面照着黄龙的彩池来：手机碰上去，像一滴水落进暗静的池面 → 涟漪一圈圈荡开 → 钙华池沿跟着水波往外长，
   围出一片层层叠叠的彩池 → 正中那一池里，鸟从晃动的水影里慢慢浮清 → 名字和印章落下 → 又一圈涟漪荡开，露出下面的页面。

   整个画面是一块全屏的 WebGL2 画布（一个片元着色器，下面的 FRAG），文字和印章是 HTML（styles/tapintro.css）。
   三种来源共用：栈道展牌（博物画）、声景采集点（景点照片）、周边芯片（插画，features/atlas.js）。
   画布里的时间线（秒）：0.15 水滴落下 → 0.55 碰到水面 → 0.7–2.4 池沿往外长 → 1.3–2.8 画面浮清 → 2.3 名字 → 2.9 盖章 → 4.6 退场。
   没有 WebGL2，或者系统开了「减少动态效果」：换成一张静止的池子（CSS 画的），只淡入淡出。

   传了 collage（鸟的 id）是「撕纸拼贴」版：书签套五只鸟各有一套分镜，见 features/collage.js；图层没载下来就退回彩池版。
   传了 points（鸟的 id）是另一种「点云」版（芯片网址带 fx=points 时，另一批芯片用）：深色底上，光点排成声波涟漪，旋转着收拢成鸟
   （点云数据和渲染器见 features/flock.js）；点云加载不了时退回彩池版。
   轻点任意处跳过。

   HL.tapIntro({ via, book, title, place, no, total, seal, latin, art, focus, points, collage }) 返回 Promise，动画开始退场时 resolve：
     art    正中那一池里的画：不透明的插画 / 照片，或透明底的抠图（会垫一层钙华色的池底）
     focus  插画的取景 [中心 x, 中心 y, 放大]（0–1）。给了就铺满池子；不给就整张放进池子
     seal   印章上的字，默认「已到」；no / total 是第几个、共几个（周边芯片是集到几张）
   HL.tapIntro.still(选项, 秒) 只画某一刻，停住不动，调画面和截图用。 */
(() => {
  'use strict';
  const { esc } = HL;
  const VIA = { nfc: '碰一碰', qr: '扫一扫' };
  const END = 4.6, OUT = 1.05; // 退场开始的时间、退场用多久（秒）
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 着色器：俯看一片彩池 ----------
     长度单位 uU 是画布宽度（电脑上是高度的 0.62），原点在正中那一池的中心。s 是「第几圈池沿」：正中的池子 s<1，往外每一级台地长一圈，
     每圈再按角度分成几个小池，池子边界到像素的距离 d 决定哪里是池沿、哪里是水。 */
  const FRAG = `#version 300 es
  precision highp float;
  uniform vec2 uRes; uniform float uT, uOut, uSeed, uU; uniform vec2 uPool; uniform float uCy;
  uniform sampler2D uTex; uniform float uAsp, uHas, uFit; uniform vec3 uFocus;
  out vec4 o;
  float h1(float n){ return fract(sin(n * 127.1 + uSeed) * 43758.5453); }
  float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ return vn(p) * .66 + vn(p * 2.3 + 7.7) * .34; }
  float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }

  /* 涟漪：碰到水面后往外走的一串同心波；返回沿半径的坡度 */
  float ring(float r, float t, float v, float amp){
    if (t < 0.) return 0.; float x = r - t * v, w = .05 + t * .07;
    return sin(x * 62.) * exp(-x * x / (w * w)) * amp * exp(-t * .85) * smoothstep(0., .12, t);
  }
  /* 水底的光网 */
  float caustic(vec2 p, float t){
    vec2 q = p * 11.; float c = 0.;
    for (int i = 0; i < 3; i++) { float f = float(i); q += vec2(sin(q.y * 1.3 + t * (.6 + f * .2) + f * 2.1), cos(q.x * 1.2 - t * (.5 + f * .17) + f)) * .62; c += pow(1. - abs(sin(q.x + q.y * .6)), 6.); }
    return c / 3.;
  }
  /* 一个点所在的池子：x 圈数 y 编号 z 到池沿的距离（宽度单位） w 连续圈数 */
  vec4 pools(vec2 p, vec3 w){
    vec2 q = p + w.xy;
    vec2 e = abs(q) / uPool; float s = pow(pow(e.x, 2.35) + pow(e.y, 2.35), 1. / 2.35);
    float g = 1.34, u = log(max(s, .001)) / log(g), unit = min(uPool.x, uPool.y) * .92;
    if (s < 1.) return vec4(0., 0., (1. - s) * unit, s);
    float k = floor(u), f = fract(u), wid = unit * pow(g, k) * (g - 1.);
    float dr = min(f, 1. - f) * wid;
    float n = 5. + floor(k * 1.5 + h1(k + 3.) * 2.), a = (atan(q.y / uPool.y, q.x / uPool.x) / 6.28318 + .5 + h1(k) + w.z) * n;
    float c = floor(a), fa = fract(a), jog = .24 * (h1(c + k * 17.) - .5);
    fa = clamp(fa + jog * fa * (1. - fa) * 2., 0., 1.);
    float da = min(fa, 1. - fa) * 6.28318 / n * length(q);
    return vec4(k + 1., mod(c, n), max(smin(dr, da, .038), 0.), s);
  }
  /* 池沿的弯曲：每个像素算一次，求法线的两个邻点共用，省一大半计算 */
  vec3 bend(vec2 p){ return vec3((vec2(fbm(p * 2.6 + uSeed), fbm(p * 2.6 + 19. + uSeed)) - .5) * (.05 + .16 * smoothstep(.2, 1.1, length(p))), (vn(p * 5. + 9.) - .5) * .05); }
  vec3 water(float k, float id){
    float h = h1(id * 3.7 + k * 11.3), e = h1(id * 1.9 + k * 5.1 + 2.);
    vec3 a = vec3(.10, .52, .56), b = vec3(.30, .74, .70), c = vec3(.58, .80, .62), d = vec3(.12, .40, .56);
    vec3 m = h < .4 ? mix(a, b, h / .4) : h < .72 ? mix(b, c, (h - .4) / .32) : mix(d, a, (h - .72) / .28);
    return mix(m, vec3(.78, .84, .66), smoothstep(.86, 1., e) * .6);
  }

  void main(){
    vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), p = (px - vec2(.5, uCy) * uRes) / uU;
    float t = uT, r = length(p), tt = t - .55; vec2 dir = p / max(r, .0001);
    float slope = ring(r, tt, .52, 1.) + ring(r, tt - .34, .46, .6) + ring(r, tt - .72, .4, .35) + ring(r, uOut * ${OUT.toFixed(2)}, 1.5, 1.1);
    vec2 wob = dir * slope;
    vec2 pr = p + wob * .012;

    /* 还没长出池子的水面：深、静，中间略亮 */
    float n0 = fbm(p * 3.1 + vec2(t * .05, -t * .04));
    vec3 still = mix(vec3(.03, .115, .13), vec3(.055, .235, .25), smoothstep(1.05, .0, r) * .85 + n0 * .3 - .12);
    still += vec3(.42, .75, .70) * max(slope, 0.) * .34;

    /* 彩池 */
    vec3 bw = bend(pr); vec4 P = pools(pr, bw); float e = .0035;
    float front = tt < .12 ? 0. : pow(clamp((tt - .12) / 1.75, 0., 1.), 1.25) * 5.4 + .15;          // 池沿长到第几圈
    float edge = front - P.w * (1. + (vn(p * 3.2 + 4.) - .5) * .34), lead = smoothstep(0., .10, edge), grown = max(lead * (1. - smoothstep(.010, .020, P.z)), smoothstep(.10, .62, edge)); // 池沿先长出来，水随后漫满
    float rimW = P.x < .5 ? .0125 : .0085 + .0035 * fbm(p * 14.);
    float d = P.z, rim = 1. - smoothstep(rimW * .55, rimW, d);
    /* 池沿的高低：用邻近三个点的距离求法线，左上来光 */
    vec4 Px = pools(pr + vec2(e, 0.), bw), Py = pools(pr + vec2(0., e), bw);
    float dx = Px.x == P.x && Px.y == P.y ? Px.z - d : -(Px.z + d) * .5, dy = Py.x == P.x && Py.y == P.y ? Py.z - d : -(Py.z + d) * .5; // 跨到隔壁池子时，坡面照样连着
    vec2 gr = clamp(vec2(dx, dy) / e, -1., 1.); float lit = dot(normalize(vec3(gr * .9, .75)), normalize(vec3(-.55, -.7, .62)));
    vec3 stone = mix(vec3(.72, .60, .40), vec3(.985, .95, .86), clamp(lit * .72 + .38 + (fbm(p * 42.) - .5) * .32, 0., 1.));
    float deep = smoothstep(rimW, rimW + .085, d);
    vec3 wa = water(P.x, P.y), pool = mix(mix(wa, vec3(.90, .93, .80), .52), wa * .86, deep);
    float ca = caustic(pr + wob * .03, t); pool += vec3(.95, 1., .86) * ca * (.12 + .10 * (1. - deep)); pool += vec3(.8, 1., .95) * max(slope, 0.) * .30;
    float side = smoothstep(-.9, .7, gr.x + gr.y); pool *= 1. - .30 * (1. - smoothstep(rimW, rimW + .02, d)) * side;      // 池沿在水里的影子

    /* 正中那一池：画 */
    float inside = P.x < .5 ? 1. : 0.;
    float clear = smoothstep(.75, 2.25, tt), show = smoothstep(.28, 1.25, tt - P.w * .42 - (fbm(p * 6. + 2.) - .5) * .35);
    vec2 fl = (vec2(fbm(p * 7. + t * .5), fbm(p * 7. + 31. - t * .45)) - .5) * .11 * (1. - clear);
    vec2 v = p + wob * mix(.030, .010, clear) + fl;
    vec3 paper = mix(vec3(.933, .890, .792), vec3(.965, .935, .860), fbm(p * 5.) ) - (1. - smoothstep(.0, .13, d)) * vec3(.10, .085, .07);
    vec3 pic = paper;
    if (uHas > .5) {
      vec2 uv;
      if (uFit > .5) { float sc = max(uPool.x * 2.1 / uAsp, uPool.y * 2.1); sc *= uFocus.z; uv = v / vec2(sc * uAsp, sc) + uFocus.xy; }
      else { float sc = min(uPool.x * 1.72 / uAsp, uPool.y * 1.5); uv = v / vec2(sc * uAsp, sc) + .5; }
      vec4 c = texture(uTex, clamp(uv, .002, .998)); float inb = uFit > .5 ? 1. : step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
      if (uFit < .5) { vec2 us = uv + vec2(-.012, -.022); float sh = texture(uTex, clamp(us, .002, .998)).a * step(0., us.x) * step(us.x, 1.) * step(0., us.y) * step(us.y, 1.); pic = mix(pic, pic * vec3(.74, .73, .68), sh * .55); }
      pic = mix(pic, c.a > .001 ? c.rgb / (uFit > .5 ? 1. : max(c.a, .001)) : c.rgb, c.a * inb);
    }
    vec3 wet = mix(pool, pic * vec3(.62, .93, .90) + vec3(.02, .10, .10), .62);
    vec3 heart = mix(mix(pool, wet, show), pic, show * clear) + vec3(.9, 1., .95) * (max(slope, 0.) * .16 + ca * .10 * (1. - clear) * show);
    heart *= 1. - .34 * (1. - smoothstep(rimW, rimW + .035, d)) * (.45 + .55 * side);
    pool = mix(pool, heart, inside);

    vec3 col = mix(pool, stone, rim);
    col = mix(still, col, grown);
    col += vec3(1., .84, .54) * smoothstep(.0, .06, edge) * smoothstep(.75, .06, edge) * smoothstep(5.4, 4.0, front) * step(.16, front) * rim * .62;  // 正在长的那道边，泛金光

    /* 落下来的那滴水 */
    float fall = clamp((t - .15) / .4, 0., 1.), rad = mix(.075, .012, fall * fall);
    if (t < .6) { float b = smoothstep(rad, rad * .55, r), hl = smoothstep(rad * .5, 0., length(p + vec2(rad * .3, rad * .35))); col = mix(col, mix(vec3(.45, .80, .78), vec3(1.), hl), b * smoothstep(.02, .2, t) * (1. - smoothstep(.55, .6, t)) * .85); }
    col += vec3(.95, 1., .95) * exp(-r * r / (.0006 + max(tt, 0.) * .02)) * smoothstep(-.02, .02, tt) * exp(-max(tt, 0.) * 7.) * .8;

    /* 上下压暗一点，字才看得清 */
    float y = px.y / uRes.y; col = mix(col, vec3(.02, .115, .125), smoothstep(.60, .92, y) * .80 * smoothstep(1.2, 2.2, t) + smoothstep(.17, .0, y) * .55);
    col *= 1. - .26 * smoothstep(.45, 1.15, r);
    col += (h2(px + fract(t)) - .5) / 160.;

    /* 退场：从中心荡开一个口子，露出下面的页面 */
    float hole = uOut * uOut * 1.25 * length(uRes) / uU, er = r + slope * .02 + (fbm(p * 5. + 8.) - .5) * .10 * smoothstep(0., .3, uOut);
    float al = uOut <= 0. ? 1. : smoothstep(hole - .05, hole + .015, er);
    col += vec3(1., .96, .84) * smoothstep(.06, 0., abs(er - hole - .03)) * step(.001, uOut) * .5;
    al *= 1. - smoothstep(.8, 1., uOut); o = vec4(clamp(col, 0., 1.) * al, al);
  }`;

  /* 画布：失败（没有 WebGL2、着色器编译不过）返回 null */
  function stage(cv, o) {
    const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(v * 2. - 1., 0, 1); }'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { const f = gl.getAttachedShaders(pr).map(s => gl.getShaderInfoLog(s)).join(''); console.warn('[HL] 碰一碰动画的着色器没编译过', f || gl.getProgramInfoLog(pr)); return null; }
    gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
    const U = Object.fromEntries(['uRes', 'uT', 'uOut', 'uSeed', 'uU', 'uPool', 'uCy', 'uTex', 'uAsp', 'uHas', 'uFit', 'uFocus'].map(n => [n, gl.getUniformLocation(pr, n)]));
    let asp = 1, has = 0, scale = Math.min(1.5, window.devicePixelRatio || 1, Math.sqrt(1.1e6 / Math.max(1, cv.clientWidth * cv.clientHeight))), slow = 0, last = 0;
    gl.uniform1f(U.uSeed, ((o.no || 1) * 7.31 + (o.title || '').length * 2.17) % 13);
    const size = () => { cv.width = Math.round(cv.clientWidth * scale); cv.height = Math.round(cv.clientHeight * scale); };
    size();
    return {
      load: img => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !o.focus); // 抠图用预乘，边缘才没有黑边
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
        asp = img.naturalWidth / img.naturalHeight; has = 1;
      },
      draw: (t, out, now) => {
        /* 手机吃力就降分辨率：连着几帧超过 34 毫秒，降一档 */
        if (now && last) { slow = now - last > 34 ? slow + 1 : Math.max(0, slow - 1); if (slow > 4 && scale > .5) { scale *= .75; slow = 0; size(); } }
        last = now || 0;
        const W = cv.width, H = cv.height, un = Math.min(W, H * .62), ar = H / un, hx = Math.min(.395, ar * .30), hy = Math.min(hx * 1.42, ar * .285);
        gl.viewport(0, 0, W, H); gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uU, un); gl.uniform1f(U.uT, t); gl.uniform1f(U.uOut, out); gl.uniform2f(U.uPool, hx, hy); gl.uniform1f(U.uCy, .425);
        gl.uniform1f(U.uAsp, asp); gl.uniform1f(U.uHas, has); gl.uniform1f(U.uFit, o.focus ? 1 : 0); const f = o.focus || [.5, .5, 1]; gl.uniform3f(U.uFocus, f[0], f[1], f[2]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      free: () => { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
    };
  }

  const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

  function shell(o, verb) {
    const el = document.createElement('div');
    el.className = 'tap is-pool';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-label', `${verb}：${o.book}，${o.title}${o.place ? '，' + o.place : ''}${o.total ? `，第 ${o.no} 个，共 ${o.total} 个` : ''}`);
    el.innerHTML = `<canvas class="tw-canvas" aria-hidden="true"></canvas>
      <div class="tw-still" aria-hidden="true"><i></i><i></i><i></i><div class="tw-heart"><img alt=""></div></div>
      <p class="tw-head" aria-hidden="true"><span>${esc(verb)}</span><i></i><span>${esc(o.book)}</span></p>
      <div class="tw-cap" aria-hidden="true">
        <b>${[...o.title].map((c, i) => `<span style="--i:${i}">${esc(c)}</span>`).join('')}</b>
        ${o.latin ? `<em>${esc(o.latin)}</em>` : ''}${o.place ? `<small>${esc(o.place)}</small>` : ''}</div>
      <div class="tw-seal" aria-hidden="true"><b>${esc(o.seal || '已到')}</b>${o.total ? `<small>${o.no} / ${o.total}</small>` : ''}</div>
      <p class="tap-skip" aria-hidden="true">轻点继续</p>`;
    return el;
  }

  const poolIntro = async o => {
    const verb = VIA[o.via] || '到站', calm = reduced(), el = shell(o, verb), src = o.art || o.img;
    document.body.append(el);
    const cv = el.querySelector('.tw-canvas'), img = src ? await Promise.race([picture(src).catch(() => null), new Promise(r => setTimeout(r, 1600, null))]) : null;
    let st = null;
    if (!calm) { try { st = stage(cv, o); if (st && img) st.load(img); } catch (e) { console.warn(e); st = null; } }
    if (!st) { el.classList.add('is-still'); const h = el.querySelector('.tw-heart'); if (img) h.firstElementChild.src = src; h.classList.toggle('is-fill', !!o.focus); }
    el.classList.add('is-go');
    return new Promise(done => {
      let over = false, t0 = performance.now(), tOut = 0;
      const timers = [];
      const finish = () => {
        if (over) return; over = true; timers.forEach(clearTimeout); tOut = performance.now();
        el.classList.add('is-out'); done();
        setTimeout(() => { el.remove(); if (st) st.free(); }, st ? OUT * 1000 + 60 : 420);
      };
      el.addEventListener('click', finish);
      /* 盖章那一下轻震：只有安卓支持，而且 Chrome 要求用户先点过页面，碰芯片刚打开时不会震 */
      const ua = navigator.userActivation;
      if (!calm && navigator.vibrate && ua && ua.hasBeenActive) timers.push(setTimeout(() => { try { navigator.vibrate([14, 50, 22]); } catch (e) { /* 不支持就算了 */ } }, 2950));
      timers.push(setTimeout(finish, calm ? 1600 : st ? END * 1000 : 2600));
      if (!st) return;
      const frame = now => {
        if (!el.isConnected) return;
        st.draw((now - t0) / 1000, over ? Math.min(1, (now - tOut) / 1000 / OUT) : 0, now);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  };

  /* ---------- 撕纸拼贴版：先盖着一层纸等图层载好，再开始走时间；减少动态效果时直接停在最后的样子，淡入淡出 ---------- */
  async function collageIntro(o) {
    const calm = reduced(), C = HL.collage, st = C.build(o.collage, o, VIA[o.via] || '到站'), el = st.el, root = document.documentElement;
    if (calm) el.style.opacity = 0; // 图没载齐之前鸟是散的，载齐了再淡入
    else { st.draw(0); root.classList.add('is-tapping'); } // 盖住的页面先不画，省一半的帧时间；退场前放回来
    const show = () => root.classList.remove('is-tapping');
    let over = false, early = null; // 图还没载好就被点了：直接结束
    const hint = setTimeout(() => el.classList.add('is-wait'), 900); // 网慢时先把「轻点继续」亮出来
    const key = e => { if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); early(); } };
    document.addEventListener('keydown', key);
    const drop = () => { show(); document.removeEventListener('keydown', key); st.free(); el.remove(); };
    const tapped = new Promise(ok => { early = () => { over = true; ok('skip'); }; el.addEventListener('click', () => early()); });
    const got = await Promise.race([st.ready.then(() => 'ok'), tapped, new Promise(r => setTimeout(r, 7000, 'slow'))]).catch(() => 'fail');
    clearTimeout(hint);
    if (got === 'skip') { drop(); return; }
    if (got !== 'ok') { drop(); throw new Error('collage ' + got); }
    el.classList.remove('is-wait');
    if (calm) { st.draw(st.end - .05); el.style.opacity = ''; el.classList.add('is-calm'); } else st.live();
    return new Promise(done => {
      let clock = 0, last = 0, warm = 0, tOut = 0; const timers = []; // clock 是动画走到第几秒：一帧一帧累加，卡一下就慢一下，不会跳过撕纸
      const finish = () => {
        if (over) return; over = true; timers.forEach(clearTimeout); tOut = performance.now();
        show(); el.classList.add('is-out'); done();
        setTimeout(drop, calm ? 420 : C.OUT * 1000 + 60); // 这一秒里纸还挡着点击，连点两下不会点到下面的页面
      };
      early = finish;
      const ua = navigator.userActivation;
      if (!calm && navigator.vibrate && ua && ua.hasBeenActive) timers.push(setTimeout(() => { try { navigator.vibrate([18, 40, 10]); } catch (e) { /* 不支持就算了 */ } }, 450));
      timers.push(setTimeout(finish, calm ? 1800 : st.end * 1000 + 4000)); // 正常由下面的 clock 结束，这里兜底
      if (calm) return;
      const frame = now => {
        if (!el.isConnected) return;
        if (warm++ > 2) clock += Math.min(now - last, 50) / 1000; // 头几帧是图片第一次上屏，不算时间
        last = now;
        st.draw(clock, over ? Math.min(1, Math.max(0, now - tOut) / 1000 / C.OUT) : 0);
        if (!over && clock >= st.end) finish();
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  }

  /* 只画某一刻：先等图，再停在第 sec 秒；out 是退场进度 0–1 */
  const still = async (o, sec, out = 0) => {
    if (o.collage && HL.collage && HL.collage.has(o.collage)) { const st = HL.collage.build(o.collage, o, VIA[o.via] || '到站'); await st.ready; st.draw(sec, out); st.el.stage = st; return st.el; } // el.stage.draw(秒, 退场) 可以接着画别的时刻
    const el = shell(o, VIA[o.via] || '到站'); el.classList.add('is-go', 'is-frozen'); el.style.setProperty('--at', `-${sec}s`);
    document.body.append(el);
    const st = stage(el.querySelector('.tw-canvas'), o), img = await picture(o.art || o.img).catch(() => null);
    if (st) { if (img) st.load(img); st.draw(sec, out); }
    return el;
  };

  /* ---------- 点云版：约 3.6 秒。0–0.4 秒涟漪轻轻闪动 → 0.4–1.9 秒旋转着收拢成鸟 → 1.7 秒浮出文字 → 2.2 秒盖章 → 3.6 秒淡出 ---------- */
  function pointsIntro(o, verb) {
    return new Promise(async (done, fail) => {
      const PC = HL.pointCloud;
      const el = document.createElement('div');
      el.className = 'tap is-points';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-label', `${verb}：${o.book}，${o.place}，${o.title}，第 ${o.no} 个，共 ${o.total} 个`);
      el.innerHTML = `
        <canvas class="tq-canvas" aria-hidden="true"></canvas>
        <p class="tq-head" aria-hidden="true">${esc(verb)} · ${esc(o.book)} · No.${o.no}</p>
        <div class="tq-cap" aria-hidden="true"><b>${esc(o.title)}</b><i>${esc(o.latin || '')}</i><small>${esc(o.place)}</small></div>
        <div class="tap-stamp tq-stamp" aria-hidden="true"><small>已到达</small><b>${o.no}<em>/ ${o.total}</em></b></div>
        <p class="tap-skip" aria-hidden="true">轻点继续</p>`;
      document.body.append(el);
      const R = PC.renderer(el.querySelector('.tq-canvas'), [.07, .09, .075]);
      let bird;
      try {
        if (!R) throw new Error('webgl');
        bird = await Promise.race([PC.loadBird(o.points), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 2500))]);
      } catch (e) { el.remove(); fail(e); return; }
      R.pair(R.buffer(PC.ripple(bird)), R.buffer(bird));
      el.classList.add('is-go');
      let over = false;
      const timers = [];
      const finish = () => {
        if (over) return; over = true;
        timers.forEach(clearTimeout);
        el.classList.add('is-out');
        setTimeout(() => el.remove(), 560);
        done();
      };
      el.addEventListener('click', finish);
      const ua = navigator.userActivation;
      if (navigator.vibrate && ua && ua.hasBeenActive) timers.push(setTimeout(() => { try { navigator.vibrate([14, 50, 22]); } catch (e) { /* 不支持 */ } }, 2200));
      timers.push(setTimeout(finish, 3600));
      const t0 = performance.now();
      const frame = now => {
        if (!el.isConnected) return;
        const T = (now - t0) / 1000, tt = PC.ease(PC.clamp((T - .4) / 1.5));
        R.draw({
          t: tt, time: T,
          scat: tt < .001 ? .035 + .03 * Math.sin(T * 9) : Math.sin(tt * Math.PI) * .45,  // 涟漪先轻轻闪，收拢途中散一下
          yaw: (1 - tt) * T * 1.6 + Math.sin(T * .5) * .28 * tt,                          // 涟漪在转，越收拢转得越慢
          pitch: .1 + (1 - tt) * .35, glow: .25 + (1 - tt) * .5, zoom: .92 + tt * .08, size: 2.2,
        });
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  }

  HL.tapIntro = async o => {
    if (o.points && !reduced() && HL.pointCloud) {
      try { return await pointsIntro(o, VIA[o.via] || '到站'); } catch (e) { /* 点云不行，退回彩池版 */ }
    }
    if (o.collage && HL.collage && HL.collage.has(o.collage)) {
      try { return await collageIntro(o); } catch (e) { console.warn('[HL] 拼贴动画没载下来，改播彩池版', e); }
    }
    return poolIntro(o);
  };
  HL.tapIntro.still = still;
})();
