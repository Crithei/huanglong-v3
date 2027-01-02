/* 声音纪念图：把声景手册里的一张声纹圆盘排成一张竖版卡片，带上地点、时间、这一站的徽章和网站二维码，存到手机相册。
   全程在本机画，不上传。圆盘按数据重新画成大图（features/sounddisc.js），不是把小图放大。
   入口：标本旁的「纪念图」按钮、贴进手册后的提示条，都走 soundbank.js 的 bank-card。
   API：HL.keepsake.render(d) → canvas；HL.keepsake.open(d) 打开预览弹层。
     d = { title, place, at, kind: { id, label, color }, spec, seed, ring, badge, no, total }
   二维码的矩阵在 data/qr.js（tools/keepsake-qr.py 生成），这里画成圆点；三个定位角、中心标志都避开数据区，纠错等级 H。
   保存方式按环境分：微信里只能长按图片保存；iPhone 走系统分享面板（里面有「存储图像」）；其他浏览器直接下载。 */
(() => {
  'use strict';
  const { $, esc, icon } = HL;
  const W = 1080, H = 1700, M = 88, DISC = 880;
  const SERIF = '"Noto Serif SC","Source Han Serif SC","Songti SC",STSong,SimSun,serif';
  const SANS = '"PingFang SC","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif';
  const INK = '#2a2418', SOFT = '#6a5c40', PALE = '#9a8558';

  const two = n => String(n).padStart(2, '0');
  const longDate = iso => { const d = new Date(iso); return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日 ${two(d.getHours())}:${two(d.getMinutes())}`; };

  const load = src => new Promise(ok => {
    if (!src) { ok(null); return; }
    const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src;
  });
  const rr = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };

  /* 圆点二维码：数据模块是圆点，定位角是圆角框 + 圆角方块，中心挖空放一枚小唱片 */
  function qrCode(g, x0, y0, size, accent) {
    const R = HL.data.qr.rows, N = R.length, u = size / N, dark = '#1f2a24';
    const finder = (i, j) => (i < 7 && j < 7) || (i < 7 && j >= N - 7) || (i >= N - 7 && j < 7);
    const c0 = Math.floor(N / 2) - 4, c1 = c0 + 8; // 中心留 9×9 格
    const hole = (i, j) => i >= c0 && i <= c1 && j >= c0 && j <= c1;
    g.fillStyle = dark;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      if (R[i][j] !== '1' || finder(i, j) || hole(i, j)) continue;
      g.beginPath(); g.arc(x0 + (j + .5) * u, y0 + (i + .5) * u, u * .44, 0, 7); g.fill();
    }
    for (const [i, j] of [[0, 0], [0, N - 7], [N - 7, 0]]) {
      const x = x0 + j * u, y = y0 + i * u;
      g.strokeStyle = dark; g.lineWidth = u; rr(g, x + u / 2, y + u / 2, 6 * u, 6 * u, 2 * u); g.stroke();
      g.fillStyle = dark; rr(g, x + 2 * u, y + 2 * u, 3 * u, 3 * u, u); g.fill();
    }
    const cx = x0 + size / 2, cy = y0 + size / 2;
    g.fillStyle = '#f6eedc'; g.beginPath(); g.arc(cx, cy, 4.3 * u, 0, 7); g.fill();
    g.fillStyle = dark; g.beginPath(); g.arc(cx, cy, 3.5 * u, 0, 7); g.fill();
    g.strokeStyle = accent; g.lineWidth = u * .5; g.beginPath(); g.arc(cx, cy, 2.5 * u, 0, 7); g.stroke();
    g.fillStyle = '#f4ecd8'; g.beginPath(); g.arc(cx, cy, 1.3 * u, 0, 7); g.fill();
    g.fillStyle = dark; g.beginPath(); g.arc(cx, cy, .35 * u, 0, 7); g.fill();
  }

  function paper(g) {
    g.fillStyle = '#f6eedc'; g.fillRect(0, 0, W, H);
    let a = 20261218; const r = () => { a = Math.imul(a ^ (a >>> 15), 2246822519) + 1 | 0; return (a >>> 0) / 4294967296; };
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() > .5 ? 'rgba(120,92,48,.07)' : 'rgba(255,255,255,.35)'; g.fillRect(r() * W, r() * H, 1 + r() * 2.4, 1 + r() * 2.4); }
    g.strokeStyle = 'rgba(106,92,64,.38)'; g.lineWidth = 2; g.strokeRect(40, 40, W - 80, H - 80);
  }

  async function render(d) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), badge = await load(d.badge);
    const text = (s, x, y, font, color, align = 'left', gap = 0) => {
      g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
      if ('letterSpacing' in g) g.letterSpacing = gap + 'px';
      g.fillText(s, x, y);
      if ('letterSpacing' in g) g.letterSpacing = '0px';
    };
    paper(g);
    text('黄龙 · 声音标本', M, 126, `600 34px ${SERIF}`, SOFT, 'left', 4);
    text(`${d.no} / ${d.total}`, W - M, 126, `500 32px ${SERIF}`, PALE, 'right');

    /* 圆盘 */
    const disc = HL.soundDisc.draw(document.createElement('canvas'), d.spec, { kind: d.kind.id, seed: d.seed, text: d.ring, size: DISC });
    const x = (W - DISC) / 2, y = 172;
    g.save(); g.shadowColor = 'rgba(40,28,8,.42)'; g.shadowBlur = 44; g.shadowOffsetY = 18;
    g.fillStyle = '#10161a'; g.beginPath(); g.arc(W / 2, y + DISC / 2, DISC / 2 - 3, 0, 7); g.fill(); g.restore();
    g.drawImage(disc, x, y);

    /* 左边：类别、标题、地点、时间；右边：这一站的徽章（Nano Banana 生成的那套） */
    const BS = 280, bx = W - M - BS, by = 1100;
    g.font = `600 30px ${SERIF}`;
    const tw0 = g.measureText(d.kind.label).width + 44;
    g.fillStyle = d.kind.color; rr(g, M, 1102, tw0, 54, 27); g.fill();
    text(d.kind.label, M + tw0 / 2, 1140, `600 30px ${SERIF}`, '#fff', 'center', 2);
    let size = 80; g.font = `700 ${size}px ${SERIF}`;
    const room = bx - M - 36, tw = g.measureText(d.title).width;
    if (tw > room) size = Math.floor(size * room / tw);
    text(d.title, M, 1252, `700 ${size}px ${SERIF}`, INK);
    text(d.place, M, 1318, `600 38px ${SERIF}`, SOFT);
    text(longDate(d.at), M, 1370, `400 32px ${SANS}`, PALE);
    if (badge) {
      g.save(); g.shadowColor = 'rgba(40,28,8,.35)'; g.shadowBlur = 26; g.shadowOffsetY = 10;
      g.drawImage(badge, bx, by, BS, BS * badge.height / badge.width); g.restore();
    }
    g.strokeStyle = 'rgba(106,92,64,.45)'; g.lineWidth = 2; g.setLineDash([8, 8]);
    g.beginPath(); g.moveTo(M, 1420); g.lineTo(W - M, 1420); g.stroke(); g.setLineDash([]);

    /* 落款和二维码 */
    const QS = 176, qx = W - M - QS, qy = 1448;
    qrCode(g, qx, qy, QS, d.kind.color);
    text('黄龙伴游 · 声景手册', M, 1510, `600 36px ${SERIF}`, INK, 'left', 2);
    text('扫码，去录下你听到的黄龙', M, 1562, `400 28px ${SANS}`, SOFT);
    text(HL.data.qr.url.replace(/^https?:\/\//, '').replace(/[/?].*$/, ''), M, 1604, `400 26px ${SANS}`, PALE);
    await HL.brand.stamp(g, W / 2, y + DISC * .7, 420, .7);
    text(HL.brand.IP, W / 2, 1648, `400 22px ${SANS}`, PALE, 'center', 1);
    return cv;
  }

  /* ---------- 预览和保存 ---------- */
  const ua = navigator.userAgent, wechat = /MicroMessenger/i.test(ua);
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  let cur = null; // { file, url }

  async function open(d) {
    const cv = await render(d);
    const blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .93));
    const day = new Date(d.at), name = `黄龙声音标本-${d.title}-${day.getFullYear()}${two(day.getMonth() + 1)}${two(day.getDate())}.jpg`;
    const file = new File([blob], name, { type: 'image/jpeg' });
    const share = ios && !wechat && navigator.canShare && navigator.canShare({ files: [file] });
    /* 图片用 data: 地址：微信和 iPhone 长按保存认这个，blob: 地址不一定行 */
    const url = cv.toDataURL('image/jpeg', .93);
    cur = { file, share };
    const press = wechat || (ios && !share); // 只能长按保存
    HL.openSheet({
      title: '声音纪念图', cls: 'ks-sheet',
      body: `<img class="ks-img" src="${url}" width="${W}" height="${H}" alt="${esc(`${d.title}的声音纪念图：${d.place}，${longDate(d.at)}，${d.kind.label}`)}">
        <p class="note ks-note">${press ? '长按图片，选「保存图片」，就存进相册了。' : '也可以长按图片保存。图在这台手机上生成，不上传。'}</p>`,
      foot: press ? '' : `<div class="sheet-foot"><button class="btn btn-primary" type="button" data-act="keepsake-save">${icon('save')}保存图片</button></div>`,
    });
  }

  HL.act('keepsake-save', async () => {
    if (!cur) return;
    if (cur.share) {
      try { await navigator.share({ files: [cur.file] }); } catch (e) { if (e.name !== 'AbortError') HL.toast('没能打开保存面板，长按图片也能保存'); }
      return;
    }
    const a = document.createElement('a'), u = URL.createObjectURL(cur.file);
    a.href = u; a.download = cur.file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 30000);
    HL.toast('已开始保存，在相册或下载里找');
  });

  HL.keepsake = { render, open };
})();
