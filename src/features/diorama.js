/* 立体徽章检视器：山水护照的站点印章、主题徽章和实验贴纸共用。
   图来自 Nano Banana 3 的「图层分解」：一张徽章拆成 3–6 张整幅对齐的 PNG（第 0 层是补全后的背景，后面每层带透明底），
   再加一张同视角的表面法线图。处理脚本 tools/badge-layers.py 把它们压成 webp，清单写在 src/data/badges3d.js。
   呈现：
   - 视差：各层按 z（0 最远，1 最近）随倾斜角错开，整枚徽章同时做小角度 3D 旋转；
   - 光影：WebGL 按法线图实时算漫反射加高光，金色部分高光更锐，珐琅部分只有一层柔光；没有 WebGL 时退回 CSS 扫光；
   - 粒子：后面一层慢慢飘的水雾光斑，前面一层金色、碧色的小星点，轻点徽章会炸开一圈；
   - 交互：拖动或移动鼠标倾斜，安卓跟随手机倾斜，没人碰时轻轻摆动。系统要求减少动态时只保留静态光影。
   html(id, opts) 生成结构，mount(root) 启动，root 从页面移除后循环自动停止。
   thumb(id, got) 给格子用的单张合成图（没收下时是浮雕灰片）。 */
(() => {
  'use strict';
  const { esc } = HL;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const M = () => HL.data.badges3d || {};
  const SHIFT = 16;   // 最近一层在最大倾斜时错开的像素（按 300px 宽的徽章算，实际按尺寸缩放）

  HL.dz = {
    has: id => !!M()[id],

    thumb(id, got, alt = '') {
      const b = M()[id];
      if (!b) return '';
      return `<img class="dz-thumb${got ? '' : ' is-locked'}" src="${esc(b.thumb)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
    },

    /* opts: { name, sub, got, kind: metal|sticker } */
    html(id, o = {}) {
      const b = M()[id];
      if (!b) return '';
      const layers = b.layers.map((l, i) => `<img class="dz-l" style="--z:${l.z}" src="${esc(l.src)}" alt="" draggable="false"${i ? '' : ' fetchpriority="high"'}>`).join('');
      return `<div class="dz is-${o.kind || b.kind || 'metal'}${o.got === false ? ' is-locked' : ''}" data-id="${esc(id)}">
        <canvas class="dz-fx dz-back" aria-hidden="true"></canvas>
        <div class="dz-stage" role="img" aria-label="${esc(o.name || '')}${o.got === false ? '，还没收下' : ''}，可以拖动倾斜查看">
          <div class="dz-obj">${layers}<canvas class="dz-light" aria-hidden="true"></canvas><i class="dz-glare" style="--shape:url('${esc(new URL(b.layers[b.layers.length - 1].src, location.href).href)}')"></i></div>
        </div>
        <canvas class="dz-fx dz-front" aria-hidden="true"></canvas>
        <div class="dz-shadow"></div>
      </div>`;
    },

    mount(root) {
      if (!root || root.dataset.on) return;
      root.dataset.on = '1';
      const b = M()[root.dataset.id];
      const stage = root.querySelector('.dz-stage'), obj = root.querySelector('.dz-obj');
      const imgs = [...root.querySelectorAll('.dz-l')];
      const still = reduce(), locked = root.classList.contains('is-locked');
      let tx = 0, ty = 0, cx = 0, cy = 0, hover = null, tilt = null, lastTouch = 0, t0 = performance.now();

      /* ---------- 输入：拖动 / 悬停 / 手机倾斜 ---------- */
      const setFrom = (x, y) => { const r = stage.getBoundingClientRect(); hover = { x: Math.max(-1, Math.min(1, (x - r.left) / r.width * 2 - 1)), y: Math.max(-1, Math.min(1, (y - r.top) / r.height * 2 - 1)) }; lastTouch = performance.now(); };
      stage.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) setFrom(e.clientX, e.clientY); });
      stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); setFrom(e.clientX, e.clientY); root.dataset.down = `${e.clientX},${e.clientY}`; });
      stage.addEventListener('pointerup', e => {
        const [x, y] = (root.dataset.down || '0,0').split(',').map(Number);
        if (Math.hypot(e.clientX - x, e.clientY - y) < 6) burst();
        hover = null; lastTouch = performance.now();
      });
      stage.addEventListener('pointerleave', () => { hover = null; });
      const onTilt = e => { if (e.beta != null) tilt = { x: Math.max(-1, Math.min(1, e.gamma / 25)), y: Math.max(-1, Math.min(1, (e.beta - 45) / 25)) }; };
      addEventListener('deviceorientation', onTilt);

      /* ---------- 光影：法线图 + 合成色，WebGL ---------- */
      const light = makeLight(root.querySelector('.dz-light'), b);
      if (!light) root.classList.add('no-gl');

      /* ---------- 粒子 ---------- */
      const back = particles(root.querySelector('.dz-back'), 'mist', locked), front = particles(root.querySelector('.dz-front'), 'spark', locked);
      function burst() { if (!still && !locked) front.burst(); }

      const frame = now => {
        if (!root.isConnected) { removeEventListener('deviceorientation', onTilt); light && light.dispose(); return; }
        const t = (now - t0) / 1000, quiet = !hover && now - lastTouch > 1800;
        const src = hover || tilt || (quiet && !still ? { x: Math.sin(t * .55) * .55, y: Math.sin(t * .8 + 1) * .3 } : { x: 0, y: 0 });
        tx = src.x; ty = src.y;
        cx += (tx - cx) * .09; cy += (ty - cy) * .09;
        const w = stage.clientWidth || 300, k = SHIFT * w / 300;
        obj.style.transform = `rotateY(${(cx * 14).toFixed(2)}deg) rotateX(${(-cy * 12).toFixed(2)}deg)`;
        for (const im of imgs) {
          const z = +im.style.getPropertyValue('--z') - .5;   // 以中间层为轴，远的往反方向走
          im.style.transform = `translate3d(${(cx * z * k).toFixed(2)}px, ${(cy * z * k).toFixed(2)}px, 0) scale(${(1.02 - z * .02).toFixed(3)})`;
        }
        root.style.setProperty('--gx', (50 + cx * 38).toFixed(1) + '%');
        root.style.setProperty('--gy', (40 + cy * 30).toFixed(1) + '%');
        if (light) light.draw(cx, cy, t);
        back.step(cx, cy); front.step(cx, cy);
        if (!still || hover || tilt) requestAnimationFrame(frame);
        else setTimeout(() => requestAnimationFrame(frame), 120);
      };
      requestAnimationFrame(frame);
    },
  };

  /* 法线图打光：光源跟着倾斜在左上方画弧。金色（高亮度、偏黄）的像素给锐利高光，其余给柔光。
     输出只是一层「加亮」，用 mix-blend-mode: screen 叠在图层上面。 */
  function makeLight(cv, b) {
    if (!cv || !b || !b.normal || !b.flat) return null;
    const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true });
    if (!gl) return null;
    const vs = `attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;
    /* 单张原图（layers 只有 1 层）时整张重新着色：按法线和光向的夹角压暗背光面、提亮迎光面，再叠高光，
       输出不透明的成品盖在原图上；多层时只输出一层加亮，用 screen 叠上去。 */
    const single = b.layers.length === 1;
    cv.classList.toggle('is-full', single);
    const fs = `precision mediump float; varying vec2 uv; uniform sampler2D N; uniform sampler2D C; uniform vec3 L; uniform float T;
      void main(){
        vec4 c = texture2D(C, uv); if (c.a < .02) { gl_FragColor = vec4(0.); return; }
        vec3 n = normalize(texture2D(N, uv).rgb * 2. - 1.);
        vec3 l = normalize(L), v = vec3(0., 0., 1.), h = normalize(l + v);
        float mx = max(c.r, max(c.g, c.b));
        float mn = min(c.r, min(c.g, c.b));
        float gold = smoothstep(.25, .45, (c.r + c.g) * .5 - c.b) * smoothstep(.35, .6, mx);
        /* 银边：外圈一带亮而不饱和的颜色也算金属（只看外圈，免得雪山白云也发亮） */
        float ring = smoothstep(.76, .82, length(uv - .5) * 2.);
        float silver = (1. - smoothstep(.07, .16, mx - mn)) * smoothstep(.5, .75, mx) * ring;
        float metal = max(gold, silver);
        float spec = pow(max(dot(n, h), 0.), mix(18., 90., metal)) * mix(.35, 1.25, metal);
        float rim = pow(1. - max(n.z, 0.), 2.) * .25 * metal;
        vec3 tint = mix(vec3(1.), vec3(1., .86, .55), gold);
        ${single ? `float shade = clamp(1. + (dot(n, l) - l.z) * mix(1., 1.25, metal), .62, 1.4);
        vec3 col = c.rgb * shade + tint * (spec * .8 + rim);
        gl_FragColor = vec4(min(col, vec3(1.)) * c.a, c.a);` : `float a = clamp(spec + rim, 0., 1.) * c.a;
        gl_FragColor = vec4(tint * a, a);`}
      }`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    let ready = 0;
    const tex = (unit, src, name) => {
      const t = gl.createTexture(), im = new Image();
      im.onload = () => {
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.uniform1i(gl.getUniformLocation(pr, name), unit); ready++;
      };
      im.src = src;
    };
    tex(0, b.normal, 'N'); tex(1, b.flat, 'C');
    const uL = gl.getUniformLocation(pr, 'L'), uT = gl.getUniformLocation(pr, 'T');
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return {
      draw(x, y, t) {
        if (ready < 2) return;
        const s = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * s), h = Math.round(cv.clientHeight * s);
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform3f(uL, -.55 - x * .9, .6 + y * .8, .75); gl.uniform1f(uT, t);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
      dispose() { const e = gl.getExtension('WEBGL_lose_context'); e && e.loseContext(); },
    };
  }

  /* 粒子：mist 是背后慢慢上飘的大光斑，spark 是前面闪烁的四角星和小光点 */
  function particles(cv, kind, locked) {
    const ctx = cv && cv.getContext('2d');
    const P = [], N = locked ? 0 : kind === 'mist' ? 14 : 22;
    const COLORS = kind === 'mist' ? ['rgba(120,214,210,', 'rgba(255,244,214,', 'rgba(170,226,240,'] : ['rgba(255,214,120,', 'rgba(130,232,222,', 'rgba(255,255,255,'];
    let w = 0, h = 0, s = 1;
    const spawn = (p = {}, burst) => {
      const a = Math.random() * Math.PI * 2;
      return Object.assign(p, burst
        ? { x: w / 2, y: h / 2, vx: Math.cos(a) * (1.2 + Math.random() * 2.6), vy: Math.sin(a) * (1.2 + Math.random() * 2.6) - .4, life: 0, max: 50 + Math.random() * 30, r: 1 + Math.random() * 2.2, star: Math.random() < .5 }
        : { x: Math.random() * w, y: kind === 'mist' ? h * (.3 + Math.random() * .8) : Math.random() * h, vx: (Math.random() - .5) * .15, vy: -(kind === 'mist' ? .12 + Math.random() * .2 : .2 + Math.random() * .35),
          life: 0, max: 220 + Math.random() * 260, r: kind === 'mist' ? 10 + Math.random() * 26 : .7 + Math.random() * 1.6, star: kind === 'spark' && Math.random() < .35 },
        { c: COLORS[(Math.random() * COLORS.length) | 0], ph: Math.random() * 6.28, burst: !!burst });
    };
    const size = () => {
      s = Math.min(2, devicePixelRatio || 1);
      const W = Math.round(cv.clientWidth * s), H = Math.round(cv.clientHeight * s);
      if (W && (W !== cv.width || H !== cv.height)) { cv.width = W; cv.height = H; }
      w = cv.width; h = cv.height;
    };
    const star = (x, y, r) => {
      ctx.beginPath(); ctx.moveTo(x, y - r * 3); ctx.quadraticCurveTo(x, y, x + r * 3, y); ctx.quadraticCurveTo(x, y, x, y + r * 3);
      ctx.quadraticCurveTo(x, y, x - r * 3, y); ctx.quadraticCurveTo(x, y, x, y - r * 3); ctx.fill();
    };
    return {
      burst() { size(); for (let i = 0; i < 28; i++) P.push(spawn({}, true)); },
      step(px, py) {
        if (!ctx) return;
        size();
        if (!w) return;
        while (P.filter(p => !p.burst).length < N) { const p = spawn(); p.life = Math.random() * p.max; P.push(p); }
        ctx.clearRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'lighter';
        for (let i = P.length - 1; i >= 0; i--) {
          const p = P[i];
          p.life++; p.x += p.vx * s; p.y += p.vy * s;
          if (p.burst) { p.vx *= .95; p.vy = p.vy * .95 + .03; }
          if (p.life > p.max) { if (p.burst) P.splice(i, 1); else spawn(p); continue; }
          const f = Math.sin(Math.PI * p.life / p.max), tw = kind === 'spark' ? .55 + .45 * Math.sin(p.life * .12 + p.ph) : 1;
          const a = (kind === 'mist' ? .16 : .85) * f * tw, par = kind === 'mist' ? -6 : 10;
          const x = p.x + px * par * s, y = p.y + py * par * s, r = p.r * s;
          if (kind === 'mist') {
            const g = ctx.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, p.c + a + ')'); g.addColorStop(1, p.c + '0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
          } else {
            ctx.fillStyle = p.c + a + ')';
            if (p.star) star(x, y, r * (.8 + .4 * tw)); else { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }
          }
        }
      },
    };
  }
})();
