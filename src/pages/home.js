/* 首页：主视觉 → 快捷入口 → 精选景观 → 停留示意（沿途色带） → 随行互动（彩池生长游戏、彩池实验室、栈道手册、声景手册） → 文创商店。
   文案和精选景点都在 src/data/（meta.js、cards.js），这里只管排版。 */
(() => {
  'use strict';
  const { $, esc, icon, idx, S, data: D } = HL;
  const ST = D.stations, M = D.meta;

  function render() {
    const hero = M.hero, heroSt = idx.station[hero.station];
    const first = ST[0], last = ST[ST.length - 1];
    $('#p-home').innerHTML = `
      <header class="hero">
        <img src="${esc(hero.src || heroSt.photo.src)}" alt="${esc(hero.alt)}" fetchpriority="high">
        <p class="hero-credit">${esc(hero.credit)}</p>
        <div class="hero-title"><h1>${esc(hero.title)}</h1><span>${esc(hero.tagline)}</span></div>
        <div class="hero-body">
          <p>${esc(hero.lead)}</p>
          <small>沿途 ${ST.length} 处停留，终点${esc(last.name)}海拔${esc(M.finaleAltitude)}</small>
          <div class="hero-actions">
            <button class="btn btn-light" type="button" data-act="go-tour" data-panel="station">${icon('map')}开始游览</button>
            <button class="btn btn-glass" type="button" data-act="go-tour" data-panel="route">看看路线</button>
          </div>
        </div>
        ${HL.rimSvg()}
      </header>

      <nav class="quick" aria-label="快捷入口">
        ${D.cards.quick.map(q => `<button type="button" data-act="tab" data-page="${q.go}">${icon(q.icon)}<b>${esc(q.title)}</b><span>${esc(q.subtitle)}</span></button>`).join('')}
      </nav>

      <section class="sec" aria-labelledby="h-spots">
        <div class="sec-h"><h2 id="h-spots">精选景观</h2><button class="link-btn" type="button" data-act="go-tour" data-panel="route">全部 ${ST.length} 处</button></div>
        <div class="scroller">
          ${M.featured.map(id => idx.station[id]).map(s => `
            <button class="spot" type="button" data-act="station" data-id="${s.id}">
              ${HL.media(s)}${s.photo && s.photo.depth ? `<span class="spot-3d" aria-hidden="true">${icon('layers')}</span>` : ''}
              <span class="tag">${s.photo ? esc(s.category) : '示意图'}</span>
              <b>${esc(s.name)}</b><span>${esc(s.tagline)}</span>
            </button>`).join('')}
        </div>
      </section>

      <section class="sec" aria-labelledby="h-strata">
        <div class="sec-h"><h2 id="h-strata">停留示意</h2><span class="aside">${ST.length} 处 · 色块越宽，建议停留越久</span></div>
        <div class="strata">${HL.strata(true)}</div>
        <div class="strata-ends"><span><b>${esc(first.name)}</b> ${esc(first.area)}</span><span>${esc(last.name)} <b>${esc(M.finaleAltitude)}</b></span></div>
      </section>

      <section class="sec" aria-labelledby="h-play">
        <div class="sec-h"><h2 id="h-play">随行互动</h2><span class="aside">五个互动</span></div>
        <div class="play-grid">
          <button class="play-card" type="button" data-act="tab" data-page="play">
            <span class="shot shot-water"><img src="assets/play/water-final.webp" alt="彩池生长游戏第四章「长成彩池」完成后的三维模型" loading="lazy" decoding="async"></span>
            <div class="t"><b>彩池生长游戏</b></div>
          </button>
          <button class="play-card lab" type="button" data-act="lab-open">
            <span class="shot shot-lab"><img src="assets/play/lab-pools.webp" alt="彩池实验室里相连的池群" loading="lazy" decoding="async"></span>
            <div class="t"><b>彩池实验室</b></div>
          </button>
          <button class="play-card book-guide" type="button" data-act="book-open" data-v="guide">
            <span class="shot shot-guide"><img src="assets/sound/plate-s1.webp" alt="栈道手册：Gould 画的橙翅噪鹛" loading="lazy" decoding="async"></span>
            <div class="t"><b>栈道手册</b></div>
          </button>
          <button class="play-card book-bank" type="button" data-act="book-open" data-v="collect">
            <span class="shot shot-bank"><img src="${esc(HL.soundDisc ? HL.soundDisc.cover() : '')}" alt="声景手册：一张声纹唱片" loading="lazy" decoding="async"></span>
            <div class="t"><b>声景手册</b></div>
          </button>
          <button class="play-card book-fx" type="button" data-act="fx-open">
            <span class="fx-shelf" aria-hidden="true">${(D.discover ? D.discover.books : []).map(b => `<i style="--bk:${esc(b.color)}"><em>${esc(b.no)}</em>${esc(b.name)}</i>`).join('')}</span>
            <div class="t"><b>发现手记</b><small>四本研学手册：水文、生态、保育、色彩</small></div>
          </button>
        </div>
      </section>

      <section class="sec" aria-labelledby="h-shop">
        <div class="sec-h"><h2 id="h-shop">文创商店</h2><span class="aside">概念设计 · 暂未上架</span></div>
        <p class="concept-note">${icon('info')}<span>这里展示的是文创<b>概念设计效果图</b>，暂未生产和销售，不能下单；实物以后续正式上架为准。点「想要」可以记下你感兴趣的款式。</span></p>
        <div class="shop">
          ${D.cards.products.map(p => `
            <button class="product" type="button" data-act="product" data-id="${p.id}">
              <div class="media">${HL.productArt(p.id)}<i class="concept-tag">概念设计</i></div>
              <b>${esc(p.title)}</b><span>${esc(p.subtitle)}</span>
            </button>`).join('')}
        </div>
      </section>
      ${HL.ipNote()}`;
  }

  HL.pages.home = { render };
})();
