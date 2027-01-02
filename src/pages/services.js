/* 服务（底栏第四页）：顶部醒目入口（featured: true 的卡片）+ 三组服务列表 + 我的记录。
   组和卡片都来自 src/data/cards.js 的 services；新增入口只改数据，不用改这里。
   我的记录：路线进度、想去的景点、想要的文创、旅行记录（cards.js 的 mine）、清空记录，由本机状态即时生成。 */
(() => {
  'use strict';
  const { $, esc, icon, tidy, S, idx, data: D } = HL;

  /* 没有内部去向（go）也没有外部链接（url）的入口，就是还没做好的功能：置灰、写「待开放」 */
  const soon = c => !c.go && !HL.safeUrl(c.url || '');

  function render() {
    const groups = D.cards.services;
    const act = HL.active();
    const got = act.filter(s => S.visited.includes(s.id)).length;
    const pct = act.length ? got / act.length : 0;
    const C = 2 * Math.PI * 28;
    const next = act.find(s => !S.visited.includes(s.id));

    const featured = groups.flatMap(g => g.items).filter(c => c.featured);
    $('#p-services').innerHTML = `
      <header class="page-head"><h1>景区服务</h1><p>需要的服务，放在手边</p></header>
      ${featured.map(c => `<div style="padding:0 20px">
        <button class="alert-band" type="button" data-act="card" data-id="${c.id}">
          <span class="ico">${icon(c.icon)}</span>
          <span><b>${esc(c.title)}</b><span>${esc(c.lead || tidy(c.subtitle))}</span></span>
          ${icon('chev')}
        </button>
      </div>`).join('')}
      ${groups.map(g => `
        <section class="sec" aria-label="${esc(g.title)}">
          <div class="sec-h"><h2>${esc(g.title)}</h2></div>
          <ul class="rows">
            ${g.items.filter(c => !c.featured).map(c => HL.row({ act: 'card', id: c.id, icon: c.icon, title: c.title, sub: tidy(c.subtitle), soon: soon(c) })).join('')}
          </ul>
        </section>`).join('')}

      <header class="mine-head records-head" id="records"><div><h2>我的记录</h2><p>路线进度和收藏存在这台手机上；只匿名统计次数，见页面最下方</p></div>
        <svg class="progress-ring" viewBox="0 0 68 68" role="img" aria-label="路线打卡 ${got} / ${act.length}">
          <circle cx="34" cy="34" r="28" stroke="rgba(23,51,45,.1)"/>
          <circle cx="34" cy="34" r="28" stroke="var(--gold)" stroke-linecap="round" stroke-dasharray="${(C * pct).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 34 34)"/>
          <text x="34" y="40" text-anchor="middle">${got}/${act.length}</text>
        </svg></header>

      <section class="sec" aria-labelledby="h-plan">
        <div class="sec-h"><h2 id="h-plan">本次路线</h2></div>
        <div class="plan-card">
          <div class="t"><b>${act.length} 站，停留约 ${HL.fmtMin(HL.sumMin(act))}</b>
            <span>${next ? `下一站：${esc(next.name)}` : act.length ? '路线里的站都打卡了' : '还没有选择站点'}</span>
            <div class="mini-strata">${HL.strata(false)}</div></div>
          <button class="btn btn-primary" type="button" data-act="${next ? 'select' : 'go-tour'}" data-id="${next ? next.id : ''}" data-panel="route">${next ? '继续游览' : '查看路线'}</button>
        </div>
      </section>

      <section class="sec" aria-labelledby="h-wish">
        <div class="sec-h"><h2 id="h-wish">想去的景点</h2></div>
        ${S.wish.length ? `<ul class="rows">${S.wish.map(id => idx.station[id]).map(s => HL.row({
          act: 'station', id: s.id, icon: 'pool', icoStyle: `background:${s.tint};color:var(--ink)`, title: s.name, sub: s.tagline })).join('')}</ul>`
          : `<div class="empty">在景点详情里点心形，就会收进这里。<br><button class="btn btn-ghost" type="button" data-act="tab" data-page="home">去看精选景观</button></div>`}
      </section>

      <section class="sec" aria-labelledby="h-want">
        <div class="sec-h"><h2 id="h-want">想要的文创</h2></div>
        ${S.want.length ? `<ul class="rows">${S.want.map(id => idx.product[id]).map(p => HL.row({
          act: 'product', id: p.id, ico: HL.productArt(p.id), icoStyle: 'overflow:hidden;padding:0', title: p.title, sub: p.subtitle })).join('')}</ul>`
          : `<div class="empty">在文创商店里点「想要」，会记在这里。</div>`}
      </section>

      <section class="sec" aria-labelledby="h-more">
        <div class="sec-h"><h2 id="h-more">旅行记录</h2></div>
        <ul class="rows">
          ${D.cards.mine.map(c => HL.row({ act: 'card', id: c.id, icon: c.icon, title: c.title, sub: tidy(c.subtitle), soon: soon(c) })).join('')}
        </ul>
      </section>

      <p class="note privacy-note">关于本站：本站由项目团队制作，<b>不是黄龙景区官方平台</b>。门票、开放时间、交通和管制信息请以景区官方发布和现场公告为准；高原上身体不适请及时就医或联系景区工作人员。</p>
      <p class="note privacy-note">关于数据：打卡、收藏、录音和你写的内容都只存在这台手机上；只有你在「意见反馈」里主动提交的内容会发给项目团队。为了改进景区服务，我们会<b>匿名</b>统计一些次数，比如每个景点有多少人打卡、哪些互动有人玩、哪些文创有人想要；不记录你的位置轨迹、录音、手写内容，也不记录手机号、设备号等能认出你的信息。定位只在这台手机上使用（在地图上显示你的位置），不会上传。浏览器开启「请勿跟踪」时不统计。</p>
      <button class="danger-link" type="button" data-act="reset">清空本机记录</button>
      ${HL.ipNote()}`;
  }

  HL.pages.services = { render };

  HL.act('reset', () => {
    const before = HL.store.snapshot();
    HL.store.reset({ page: 'services' }); HL.renderAll(); HL.setPage('services');
    HL.toast('已清空本机记录', { label: '撤销', fn: () => { HL.store.restore(before); HL.setPage('services'); } });
  });

})();
