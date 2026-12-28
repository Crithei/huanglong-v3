/* 黑颈鹤的撕纸拼贴：封纸沿着水平线撕成上下两半，若尔盖的湿地像立体书一样从远到近一层层立起来，
   鹤从右边踱进来，落脚处荡开水圈，把收着的翅膀抬起来。引擎和字段说明见 features/collage.js。 */
HL.collage.scene('black-necked-crane', K => {
  const { seg, ease, mix } = K, Z = 448, X = x => 200 + (x - .5) * Z, Y = y => 60 + y * Z * 1.5; // 插画上的比例 → 设计坐标，各层照原来的位置对齐
  const stand = t0 => t => { const k = seg(t, t0, t0 + .85); return { rx: -88 * (1 - ease.spring(k)), o: seg(t, t0, t0 + .08) }; }; // 从倒伏到立起，合页在下边
  const tear = t => ease.out(seg(t, .32, .8)), fly = t => ease.in(seg(t, .74, 1.3));
  const foot = [X(.578), Y(.785)], joint = [X(.52), Y(.335)];
  const walk = t => { const k = seg(t, 1.45, 2.4), e = ease.out(k), step = Math.sin(k * Math.PI * 4) * (1 - k); return { x: 300 * (1 - e), y: -Math.abs(step) * 9, r: step * 3 + Math.sin(t * 1.5) * .5 * seg(t, 2.4, 3), o: seg(t, 1.45, 1.5) }; };
  const wing = t => ({ r: 58 * (1 - ease.back(seg(t, 2.15, 2.95))) - 7 * Math.sin(seg(t, 3, 3.9) * Math.PI) + Math.sin(t * 1.7) * 2.2 * seg(t, 3.2, 3.8) });
  const ring = (t0, big) => ({ draw: { w: 240, h: 60, fn: (c, w, h) => { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.4; for (const s of [1, .68]) { c.beginPath(); c.ellipse(w / 2, h / 2, (w / 2 - 4) * s, (h / 2 - 4) * s, 0, 0, 6.3); c.stroke(); } } }, x: foot[0] - 6, y: foot[1] - 4, d: .8, at: t => { const k = seg(t, t0, t0 + 1.3); return { s: mix(.1, big, ease.out(k)), o: k <= 0 ? 0 : (1 - k) * .9 }; } });
  const cover = { color: '#33606e', seed: 4, rim: 7, rough: 1.25, print: K.mark(200, 430) };
  return {
    end: 4.9, back: '#e3e4da',
    cam: t => { const k = ease.io(seg(t, .5, 4.6)); return { x: mix(-22, 12, k), y: mix(-14, 4, k), z: mix(1.1, 1.02, k) }; },
    layers: [
      { src: 'sky', x: 200, y: 178, w: 640, d: .12 },
      { src: 'hills', x: 200, y: Y(.415), w: 492, d: .28, oy: 1, at: stand(.42) },
      { src: 'marsh', x: 200, y: Y(.578), w: 500, d: .45, oy: 1, at: stand(.54) },
      { src: 'water', x: 200, y: Y(.75), w: 508, d: .64, oy: 1, at: stand(.66) },
      ring(2.0, 1), ring(2.35, .8), ring(3.9, .9),
      { src: 'body', x: X(.525), y: Y(.4572), w: .7558 * Z, px: foot[0], py: foot[1], d: .82, at: walk },
      { src: 'wing', x: X(.7367), y: Y(.3061), w: .5167 * Z, px: joint[0], py: joint[1], d: .82, at: K.ride(walk, foot, joint, wing) },
      { paper: { pts: [[-40, 664], [150, 676], [300, 660], [440, 672], [440, 930], [-40, 930]], torn: [0, 1, 2], color: '#86a5b2', seed: 12, rim: 6 }, d: .95, oy: 1, at: t => ({ y: 300 * (1 - ease.out(seg(t, .55, 1.05))) }) },
      { src: 'shore', x: 206, y: 800, w: 520, d: 1.25, oy: 1, at: t => ({ y: 260 * (1 - ease.back(seg(t, .85, 1.5))) }) },
      { paper: { ...cover, pts: [[-140, 469], [540, 393], [540, 960], [-140, 960]], torn: [0] }, d: 0, px: 440, py: 404, at: t => ({ r: -8 * tear(t) - 14 * fly(t), y: 620 * fly(t), o: t > 1.32 ? 0 : 1 }) },
      { paper: { ...cover, pts: [[-140, -90], [540, -90], [540, 393], [-140, 469]], torn: [2] }, d: 0, px: 440, py: 404, at: t => ({ r: 8 * tear(t) + 12 * fly(t), y: -620 * fly(t), o: t > 1.32 ? 0 : 1 }) },
      K.whole(cover, [-30, 457], [440, 404], .22, .56),
      K.scraps({ n: 12, x: 150, y: 436, along: [320, 20], t0: .42, colors: ['#33606e', '#fbf6ea', '#5d8794'], speed: 210, seed: 3 }),
    ],
    cap: { x: 200, y: 694, at: 2.6, from: [-60, 190] },
  };
});
