/* 匿名使用统计：只上报「哪一站有人打卡、哪枚生灵被点亮、哪个互动有人玩」这类计数，给景区和我们改进用。
   不上报位置、不上报录音和手写内容、不设账号、不记设备号；服务端按天累加计数，不存单条记录（见 worker/index.js 的 /api/e）。
   做法：每次存档（HL.store.save）时和上一次比较，新出现的打卡、点亮、完成就记一条；另外记页面切换、碰一碰进站、问导游、打卡被定位拦下。
   攒一会儿一起发，页面隐藏时用 sendBeacon 发出去。汇报页演示（?demo）、本机文件打开、浏览器开了「请勿跟踪」时都不发。 */
(() => {
  'use strict';
  const { S } = HL;
  const q = new URLSearchParams(location.search);
  const off = q.has('demo') || location.protocol === 'file:' || navigator.doNotTrack === '1' || window.doNotTrack === '1';
  const queue = [];
  HL.track = (ev, k = '') => { if (!off && queue.length < 200) queue.push({ ev, k: String(k).slice(0, 48) }); };
  if (off) return;

  function flush() {
    if (!queue.length) return;
    const body = JSON.stringify(queue.splice(0, 50));
    try {
      if (!(navigator.sendBeacon && navigator.sendBeacon('/api/e', new Blob([body], { type: 'application/json' }))))
        fetch('/api/e', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
    } catch (e) { /* 统计发不出去不影响使用 */ }
  }
  setInterval(flush, 10000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  addEventListener('pagehide', flush);

  /* ---------- 存档前后比较：新出现的就记一条 ---------- */
  /* 动手玩了没有：每个互动第一次有进展就算一次开始，和「完成」对照着看卡在哪 */
  const started = () => {
    const c = (S.water && S.water.chapters) || {}, out = [];
    if (c.flow && c.flow.moves) out.push('flow');
    if (c.dissolution && c.dissolution.charged) out.push('dissolution');
    if (c.emergence && c.emergence.moves) out.push('emergence');
    if (c.deposition && (c.deposition.running || c.deposition.sequence)) out.push('deposition');
    if (S.lab && S.lab.world.elapsed > 0) out.push('lab');
    if (S.sound && S.sound.page) out.push('guide');
    if (S.sound && S.sound.page2) out.push('collect');
    if (S.discover && Object.values(S.discover.page || {}).some(Boolean)) out.push('fx');
    return out;
  };
  const keys = () => ({
    visit: [...S.visited],
    species: [...S.seen],
    want: [...S.want],
    water: S.water && S.water.chapters ? Object.keys(S.water.chapters).filter(id => S.water.chapters[id].earnedAt) : [],
    bird: S.sound ? Object.keys(S.sound.got || {}) : [],
    record: S.sound ? Object.keys(S.sound.bank || {}) : [],
    discover: S.discover ? Object.keys(S.discover.seen || {}) : [],
    lab: S.lab && S.lab.stickerAt ? ['sticker'] : [],
    start: started(),
  });
  let last = keys();
  const save = HL.store.save;
  HL.store.save = (...a) => {
    const r = save(...a), now = keys();
    for (const ev of Object.keys(now)) for (const k of now[ev]) if (!last[ev].includes(k)) HL.track(ev, k);
    last = now;
    return r;
  };

  /* Cloudflare Web Analytics：只在正式域名加载（无 Cookie 的访问量统计，后台看访客数、来源、设备）；本机预览不算 */
  if (location.hostname === 'huanglong.nyxal.site') {
    const s = document.createElement('script');
    s.defer = true; s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.dataset.cfBeacon = JSON.stringify({ token: 'bee610876ce847eaa1cb05bfcef89be7' }); // 公开的统计标识，本来就会出现在网页源码里
    document.head.appendChild(s);
  }

  /* 进站方式：芯片、二维码带 via=nfc / via=qr；首页直接打开算 direct */
  HL.track('open', q.get('via') || (q.has('tag') || q.has('rec') || q.has('card') ? 'link' : 'direct'));
  if (q.has('tag')) HL.track('arrive', 'tag:' + q.get('tag') + (q.get('fx') ? ':' + q.get('fx') : ''));
  if (q.has('rec')) HL.track('arrive', 'rec:' + q.get('rec'));
  if (q.has('card')) HL.track('arrive', 'card:' + q.get('card'));

  /* 其他脚本都加载完再包：页面切换、打开导游 */
  setTimeout(() => {
    const setPage = HL.setPage;
    HL.setPage = p => { const r = setPage(p); HL.track('page', p); return r; };
    const ask = HL.askGuide;
    if (ask) HL.askGuide = (question, persona) => { HL.track('guide', persona || S.persona); return ask(question, persona); };
    const open = HL.openGuide;
    if (open) HL.openGuide = (...a) => { HL.track('guide', S.persona); return open(...a); };
    const book = HL.openBook;
    if (book) HL.openBook = v => { HL.track('book', v); return book(v); };
    const fx = HL.openDiscover;
    if (fx) HL.openDiscover = id => { HL.track('book', 'fx-' + (id || S.discover.book)); return fx(id); };
    const prod = HL.openProduct;
    if (prod) HL.openProduct = id => { HL.track('product', id); return prod(id); };
  }, 0);
})();
