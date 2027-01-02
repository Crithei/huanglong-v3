/* 双水印和知识产权标识。
   水印图 assets/brand/watermark.webp：同济大学、黄龙两个标志，加一行「同济大学 2026 景观总体规划课程 知识产权」。
   图片、插画、动画、游戏画面的容器由 styles/brand.css 统一盖上；要画进导出图片时用 HL.brand.stamp(ctx, 中心x, y, 宽)。
   腾讯地图不盖：底图是第三方的，左下角要留出它自己的标识。
   HL.ipNote() 是四个页面底部的完整标识。标志取自 tongji.edu.cn 和 huanglong.com。 */
(() => {
  'use strict';
  const IP = '同济大学 2026 景观总体规划课程 知识产权', SRC = 'assets/brand/watermark.webp';
  const url = new URL(SRC, document.baseURI).href;
  document.documentElement.style.setProperty('--wm', `url("${url}")`); // 样式合并后相对路径会变，所以从这里给绝对地址
  let img = null;
  const load = () => img || (img = new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; }));
  HL.brand = {
    IP,
    async stamp(g, cx, y, w, alpha = .8) { const i = await load(); if (!i) return; g.save(); g.globalAlpha = alpha; g.drawImage(i, cx - w / 2, y, w, w * i.naturalHeight / i.naturalWidth); g.restore(); },
  };
  HL.ipNote = () => `<footer class="ip-note"><div><img src="assets/brand/logo-tongji.svg" alt="同济大学" loading="lazy"><i></i><img src="assets/brand/logo-huanglong.png" alt="黄龙" loading="lazy"></div>
    <b>${IP}</b><small>界面、插画、动画与文创设计未经许可请勿转载。第三方照片的作者与许可写在各图旁边。</small></footer>`;
})();
