/* 生灵徽章（规则和数据见 data/badges.js 的 species）：
   到对应站打卡 → 互动页显出剪影、站点面板出现观察线索；在那一站点「找到了」→ 点亮，记在 S.seen。
   线索是游客自己勾选的（不核验）；到站打卡会核对定位，见 features/locate.js。数字人导游只负责「了解更多」，不参与解锁。 */
(() => {
  'use strict';
  const { esc, icon, S, idx, data: D } = HL;
  const SP = (D.badges && D.badges.species) || [];
  const byId = id => SP.find(x => x.id === id);

  /* locked 还没到站 / near 已到站、待找线索 / got 已点亮 */
  HL.speciesState = sp => S.seen.includes(sp.id) ? 'got' : sp.stations.some(id => S.visited.includes(id)) ? 'near' : 'locked';
  /* 金属描边蒙版和徽章图同名，放在 assets/species/metal/（tools/metal-mask.py 生成） */
  HL.speciesMetal = sp => sp.img.replace('assets/species/', 'assets/species/metal/');
  HL.speciesAt = stationId => SP.filter(sp => sp.stations.includes(stationId));

  /* 撤回打卡时，靠这一站点亮的徽章一起收回（另一站也打过卡的不收回） */
  HL.pruneSeen = () => { S.seen = S.seen.filter(id => { const sp = byId(id); return sp && sp.stations.some(s => S.visited.includes(s)); });
    Object.keys(S.seenAt).forEach(id => { if (!S.seen.includes(id)) delete S.seenAt[id]; }); };

  /* 站点面板里的「这一段的生灵」 */
  HL.speciesBlock = s => {
    const list = HL.speciesAt(s.id);
    if (!list.length) return '';
    const here = S.visited.includes(s.id), left = list.filter(sp => !S.seen.includes(sp.id)).length;
    /* 标题旁的状态：没到站 / 还有几个可点亮 / 都点亮了 */
    const chip = !here ? `<span class="sp-state is-locked">${icon('lock')}到站打卡后解锁</span>`
      : left ? `<span class="sp-state is-near">${left} 个可点亮</span>` : `<span class="sp-state is-got">${icon('check')}都点亮了</span>`;
    return `<div class="guide-block species-block${here && left ? ' is-hunting' : ''}" id="species-block"><h3>这一段的生灵${chip}</h3>
      ${list.map(sp => {
        const got = S.seen.includes(sp.id), st = got ? 'got' : here ? 'near' : 'locked';
        const act = !here ? `<button class="btn btn-ghost btn-sm" type="button" data-act="visit" data-id="${s.id}">${icon('stamp')}先在这一站打卡</button>`
          : `<button class="btn ${got ? 'is-on' : 'btn-primary'} btn-sm" type="button" data-act="species-seen" data-id="${sp.id}" aria-pressed="${got}">${icon(got ? 'check' : 'leaf')}${got ? '已点亮' : '找到了，点亮徽章'}</button>`;
        return `<div class="sp-clue is-${st}">
          <button class="sp-badge" type="button" data-act="species" data-id="${sp.id}" aria-label="查看${esc(sp.name)}徽章"><img src="${esc(sp.img)}" alt="">${st === 'locked' ? `<i class="sp-lock">${icon('lock')}</i>` : ''}</button>
          <div class="t"><b>${esc(sp.name)} · 找「${esc(sp.clue.label)}」</b><p>${esc(sp.clue.hint)}</p>${act}</div>
        </div>`;
      }).join('')}</div>`;
  };

  HL.act('species-seen', el => {
    const sp = byId(el.dataset.id);
    if (!sp || !sp.stations.some(id => S.visited.includes(id))) return;
    const before = HL.store.snapshot(), had = S.seen.includes(sp.id);
    S.seen = had ? S.seen.filter(x => x !== sp.id) : [...S.seen, sp.id];
    if (had) delete S.seenAt[sp.id]; else S.seenAt[sp.id] = new Date().toISOString();
    HL.store.save(); HL.renderAll();
    if (el.closest('#layer')) HL.actions.species({ dataset: { id: sp.id } }); // 在徽章详情里点的，刷新详情
    HL.toast(had ? `已取消点亮「${sp.name}」` : `点亮生灵徽章「${sp.name}」`,
      had ? { label: '撤销', fn: () => HL.store.restore(before) } : { label: '去看看', fn: () => { HL.closeSheet(); HL.setPage('play'); } });
  });

  /* 徽章详情：三种状态各给一个主按钮；「问问导游」始终在，作为了解更多 */
  HL.act('species', el => {
    const sp = byId(el.dataset.id);
    if (!sp) return;
    const st = HL.speciesState(sp), who = D.guide && D.guide.personas.qiyu;
    const where = sp.stations.map(id => idx.station[id].name).join('或');
    const lead = st === 'got' ? '已点亮' : st === 'near' ? `已到站，还差一条线索：${sp.clue.label}` : `到${where}打卡后显出剪影`;
    const main = st === 'near' && sp.stations.find(id => S.visited.includes(id));
    const at = st === 'got' && S.seenAt[sp.id] ? new Date(S.seenAt[sp.id]) : null;
    HL.openSheet({
      title: sp.name,
      body: `${HL.badge3d.html({ src: sp.img, metal: HL.speciesMetal(sp), state: st, name: sp.name, latin: sp.latin, en: sp.en, place: where,
          date: at ? fmt(at, '.') : '', no: SP.indexOf(sp) + 1, total: SP.length, stamp: at ? stamp(at) : '' })}
        <p class="lead">${esc(lead)}</p>
        <p class="latin"><i>${esc(sp.latin)}</i> · ${esc(sp.en)}</p>
        ${st === 'locked' ? '' : `<p>${esc(sp.description)}</p>`}
        <p class="kv"><b>观察线索</b>　${esc(where)}：${esc(sp.clue.hint)}</p>
        <p class="note">线索看的是它生活的环境，在栈道上就能找到，不用离开步道去寻找动物。野外遇见野生动物请保持距离，不追赶、不投喂。徽章只作纪念，不能兑换实物。</p>`,
      foot: `<div class="sheet-foot">
        <button class="btn btn-ghost" type="button" data-act="species-ask" data-id="${sp.id}">${icon('chat')}${who ? `问问${esc(who.name)}` : '问问导游'}</button>
        ${main ? `<button class="btn btn-primary" type="button" data-act="species-seen" data-id="${sp.id}">${icon('leaf')}找到了</button>`
          : `<button class="btn ${st === 'got' ? 'btn-ghost' : 'btn-primary'}" type="button" data-act="species-go" data-id="${sp.id}">${icon('map')}去${esc(idx.station[sp.stations[0]].name)}</button>`}</div>`,
    });
    HL.badge3d.mount(document.querySelector('#layer .bv')); // 启动金属检视器
  });

  const fmt = (d, sep) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join(sep);
  /* 邮戳：圆章 + 右侧波浪线，写点亮的日期 */
  const stamp = d => `<div class="bv-stamp" aria-label="${fmt(d, '年').replace(/年(\d+)$/, '月$1日')}点亮"><svg viewBox="0 0 120 84" fill="none" stroke="currentColor">
      <circle cx="42" cy="42" r="36" stroke-width="3"/><circle cx="42" cy="42" r="29" stroke-width="1.2"/>
      ${[30, 38, 46, 54].map(y => `<path d="M78 ${y} q7 -6 14 0 t14 0 t14 0" stroke-width="2"/>`).join('')}
      <text x="42" y="30" text-anchor="middle" font-size="10" fill="currentColor" stroke="none" letter-spacing="1">已点亮</text>
      <text x="42" y="51" text-anchor="middle" font-size="19" font-weight="700" fill="currentColor" stroke="none">${d.getMonth() + 1}·${d.getDate()}</text>
      <text x="42" y="64" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor" stroke="none">${d.getFullYear()}</text></svg></div>`;

  /* 底栏上方的悬浮跳转（停在左侧，数字人入口在右边）：
     互动页：「手册」跳到听见黄龙和发现手记，「黄龙生灵」跳到页面最底下的生灵收集；
     游览页本站攻略：这一站有还没点亮的生灵时，「这一段的生灵」跳到面板里的生灵卡。
     目标那一节露出来就收起这一颗；都收起了整条隐藏。 */
  const bar = document.createElement('div');
  bar.className = 'sp-jump'; bar.hidden = true;
  const app = document.querySelector('.app');
  if (app) app.appendChild(bar);
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* 目标的顶边是否已经进到滚动容器的八成五以内 */
  const reached = (el, box) => { const b = box.getBoundingClientRect(); return el.getBoundingClientRect().top < b.top + (b.bottom - b.top) * .85; };
  const secOf = id => { const h = document.getElementById(id); return h && h.closest('section'); };
  function speciesPill(list, title, sub, near) {
    const face = list.find(sp => HL.speciesState(sp) === 'near') || list.find(sp => S.seen.includes(sp.id)) || list[0];
    return `${HL.badge3d.mini(face.img, HL.speciesState(face), HL.speciesMetal(face))}<span class="t"><b>${esc(title)}</b><small>${esc(sub)}</small></span>
      ${near ? `<i class="sp-peek-n">${near} 个可点亮</i>` : ''}<span class="sp-peek-go">${icon('chev')}</span>`;
  }
  let targets = [];
  function barUpdate() {
    if (!app) return;
    targets = [];
    const btns = [];
    if (S.page === 'play') {
      const page = document.getElementById('p-play'), book = secOf('h-sound'), sp = secOf('h-species');
      if (page && !page.hidden) {
        if (book && !reached(book, page)) {
          targets.push(book);
          btns.push(`<button type="button" class="sp-peek is-book" data-i="${targets.length - 1}" aria-label="手册：栈道手册、声景手册和发现手记，点一下滚过去">
            <span class="jump-ico">${icon('book')}</span><b class="jump-t">手册</b><span class="sp-peek-go">${icon('chev')}</span></button>`);
        }
        if (sp && !reached(sp, page)) {
          const got = SP.filter(x => S.seen.includes(x.id)).length, near = SP.filter(x => HL.speciesState(x) === 'near').length;
          targets.push(sp);
          btns.push(`<button type="button" class="sp-peek${near ? ' has-near' : ''}" data-i="${targets.length - 1}" aria-label="黄龙生灵，点亮 ${got} / ${SP.length}${near ? `，${near} 个可点亮` : ''}，点一下滚到页面下方的生灵收集">
            ${speciesPill(SP, '黄龙生灵', `点亮 ${got} / ${SP.length}`, near)}</button>`);
        }
      }
    } else if (S.page === 'tour' && S.panel === 'station') {
      const box = document.getElementById('panel-body'), block = document.getElementById('species-block');
      const list = HL.speciesAt(S.current), left = list.filter(x => !S.seen.includes(x.id));
      if (box && block && left.length && !reached(block, box)) {
        const here = S.visited.includes(S.current);
        targets.push(block);
        btns.push(`<button type="button" class="sp-peek${here ? ' has-near' : ''}" data-i="0" aria-label="这一段的生灵，${here ? `${left.length} 个可点亮` : '到站打卡后解锁'}，点一下滚过去">
          ${speciesPill(list, '这一段的生灵', here ? '找到线索就能点亮' : '到站打卡后解锁', here ? left.length : 0)}</button>`);
      }
    }
    bar.hidden = !btns.length;
    const html = btns.join('');
    if (bar.dataset.html !== html) { bar.dataset.html = html; bar.innerHTML = html; } // 内容没变就不重画，免得滚动时出场动画反复重播
  }
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-i]'), el = b && targets[+b.dataset.i];
    if (el) el.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
  });
  let raf = 0;
  const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; barUpdate(); }); };
  document.addEventListener('scroll', later, true); // 页面和游览面板都是各自滚动的容器，用捕获阶段统一听
  if (app) new MutationObserver(later).observe(app, { attributes: true, attributeFilter: ['data-page'] });
  HL.speciesPeek = later;

  HL.act('species-go', el => { const sp = byId(el.dataset.id); if (sp) { HL.closeSheet(); HL.selectStation(sp.stations[0]); } });
  HL.act('species-ask', el => { const sp = byId(el.dataset.id); if (sp) HL.askGuide(`给我讲讲${sp.name}`, 'qiyu'); });
})();
