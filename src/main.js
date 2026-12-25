/* 启动：统一的点击 / 键盘分发，然后画出全部页面。必须最后加载。 */
(() => {
  'use strict';

  /* 带 data-act 的元素被点击时，调用 HL.act() 登记的同名函数。 */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const fn = HL.actions[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el); }
    else console.warn(`[HL] 没有登记的动作「${el.dataset.act}」`);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { HL.closeSheet(); return; }
    /* 地图上的 SVG 点位用 role="button"，补上回车 / 空格触发。 */
    const g = e.target.closest && e.target.closest('svg [role="button"]');
    if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });

  HL.renderAll();
  HL.setPage(HL.S.page);
  HL.parallax.init(); // 首页滑动视差，见 ui/parallax.js
  HL.bankFromUrl(); // ?rec=w-fall 直接打开那个采集点的录音页，见 features/soundbank.js
  HL.soundFromUrl(); // 网址带 ?tag=s1 时直接打开那个声音驿站（NFC、二维码用），见 features/sound.js
  HL.cardFromUrl(); // ?card=tit 周边卡片背后的芯片，见 features/atlas.js
  HL.nfcFromUrl(); // ?nfc=write 打开写芯片工具（安卓 Chrome），见 features/nfcwrite.js
  HL.splatFromUrl(); // ?splat=test 打开高斯泼溅测试页（场景文件只在本地），见 features/splattest.js
  HL.flockFromUrl(); // ?flock=1 打开点云滚动页（测试），见 features/flock.js
})();
