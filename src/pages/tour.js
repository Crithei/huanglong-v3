/* 游览页下半部分：「本站攻略 / 沿途设施 / 我的路线」三个面板，以及跳转到游览页的公共入口。
   彩池生长游戏和彩池实验室在底栏「互动」页（pages/play.js），这里只在本站攻略里给提示条。
   地图在 tour-map.js。面板切换时地图跟着切换显示景点或设施。 */
(() => {
  'use strict';
  const { $, esc, icon, S, idx, data: D } = HL;
  const ST = D.stations, FAC = D.facilities;

  const PANELS = [['station', '本站攻略'], ['fac', '沿途设施'], ['route', '我的路线']];

  function renderPanelTabs() {
    $('#panel-tabs').innerHTML = `<div class="seg" role="tablist" aria-label="游览内容">${PANELS.map(([k, t]) =>
      `<button type="button" role="tab" id="tab-${k}" aria-controls="panel-body" aria-selected="${S.panel === k}" tabindex="${S.panel === k ? 0 : -1}" data-act="panel" data-panel="${k}">${t}</button>`).join('')}</div>`;
    $('#panel-body').setAttribute('aria-labelledby', 'tab-' + S.panel);
  }

  function stationPanel() {
    const i = HL.indexOf(S.current), s = ST[i];
    const visited = S.visited.includes(s.id), wished = S.wish.includes(s.id), off = S.off.includes(s.id);
    return `
      <div class="station-head">
        <div class="t"><small>第 ${i + 1} 站，${esc(s.area)}</small><h2>${esc(s.name)}</h2><p>${esc(s.tagline)}</p></div>
        <div class="stepper">
          <button class="icon-btn" type="button" data-act="step" data-dir="-1" aria-label="上一站" ${i === 0 ? 'disabled' : ''}>${icon('prev')}</button>
          <button class="icon-btn" type="button" data-act="step" data-dir="1" aria-label="下一站" ${i === ST.length - 1 ? 'disabled' : ''}>${icon('chev')}</button>
        </div>
      </div>
      <div class="facts">
        <div><b>${s.minutes} 分钟</b>建议停留</div>
        <div><b>${HL.effortDots(s.effort)}</b>体力</div>
        <div><b>${esc(s.category)}</b>类型</div>
      </div>
      ${HL.factChips(s)}
      ${HL.waterHint(s)}
      ${HL.labHint(s)}
      ${HL.soundHint(s)}
      ${off ? `<div class="empty" style="margin-top:14px">按你的路线，这一站只路过看一眼。<br><button class="btn btn-ghost" type="button" data-act="toggle-stop" data-id="${s.id}">改成停下细看</button></div>` : ''}
      <div class="guide-block"><h3>看什么</h3><p>${esc(s.viewing)}</p></div>
      ${s.highlights.length ? `<ul class="highlights">${s.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
      ${s.tradeoff ? `<div class="guide-block"><h3>怎么取舍</h3><p>${esc(s.tradeoff)}</p></div>` : ''}
      <div class="guide-block"><h3>怎么拍</h3><p>${esc(s.photoTip)}</p></div>
      <div class="guide-block"><h3>留意</h3><p>${esc(s.tip)}${s.expectation ? ' ' + esc(s.expectation) : ''}</p></div>
      ${HL.media(s, 'station-photo')}
      ${HL.photoCredit(s)}
      ${HL.storyBlock(s)}
      ${HL.speciesBlock(s)}
      ${HL.locLine ? HL.locLine(s) : ''}
      <div class="station-actions">
        <button class="btn ${visited ? 'is-on' : 'btn-primary'}" type="button" data-act="visit" data-id="${s.id}" aria-pressed="${visited}">${icon(visited ? 'check' : 'stamp')}${visited ? '已收下印章' : '到站打卡'}</button>
        <button class="icon-btn" type="button" data-act="wish" data-id="${s.id}" aria-pressed="${wished}" aria-label="收藏到想去的景点">${icon('heart')}</button>
        <button class="icon-btn" type="button" data-act="ask" data-q="这里看什么" aria-label="问问导游这一站">${icon('chat')}</button>
      </div>`;
  }

  function facPanel() {
    const s = idx.station[S.current];
    const list = FAC.filter(f => S.fac === 'all' || f.type === S.fac)
      .map(f => ({ f, d: HL.dist(f.loc, s.loc) })).sort((a, b) => a.d - b.d).slice(0, S.fac === 'all' ? 12 : 30);
    return `
      <p class="concept-note fac-note">${icon('info')}<span>设施信息整理自公开资料，<b>可能不全或有变动</b>，位置和开放情况以现场标识、工作人员指引为准。</span></p>
      <div class="chips" role="group" aria-label="设施类型">
        ${HL.FAC_TYPES.map(([k, t]) => `<button class="chip" type="button" data-act="fac-filter" data-id="${k}" aria-pressed="${S.fac === k}">${t}</button>`).join('')}
      </div>
      <p class="note" style="margin:12px 0 2px">离<b style="color:var(--ink)">${esc(s.name)}</b>由近到远</p>
      <ul class="rows">
        ${list.map(({ f, d }) => HL.row({ act: 'fac', id: f.id, icon: HL.FAC_ICON[f.type], icoCls: `fac fac-${f.type}`,
          title: f.name, sub: HL.FAC_LABEL[f.type], end: `直线${HL.fmtDist(d)}`, chev: false, focus: f.id === S.facFocus })).join('')}
      </ul>
      <p class="note">${esc(D.meta.source.facilities)}。距离为直线估算，实际走法以栈道和现场指引为准。</p>`;
  }

  /* 「按条件排」：选时间、节奏、偏好、索道，算出建议，和当前路线不同时才出现「按建议调整」。 */
  function planner() {
    const p = S.plan, r = HL.plan(p, S.visited);
    const same = r.deferred.length === S.off.length && r.deferred.every(s => S.off.includes(s.id));
    const seg = (k, opts) => `<div class="seg plan-seg" role="radiogroup">${opts.map(([v, t]) =>
      `<button type="button" role="radio" aria-checked="${p[k] === v}" data-act="plan-pref" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`;
    return `
      <section class="plan" aria-label="按条件排路线">
        <div class="plan-row"><span>可用时间</span>${seg('hours', HL.PLAN.hours)}</div>
        <div class="plan-row"><span>节奏</span>${seg('pace', HL.PLAN.pace)}</div>
        <div class="chips" role="radiogroup" aria-label="偏好">${HL.PLAN.mode.map(([v, t]) =>
          `<button class="chip" type="button" role="radio" aria-checked="${p.mode === v}" aria-pressed="${p.mode === v}" data-act="plan-pref" data-k="mode" data-v="${v}">${t}</button>`).join('')}
          <button class="chip" type="button" role="switch" aria-checked="${p.cable}" aria-pressed="${p.cable}" data-act="plan-pref" data-k="cable" data-v="${!p.cable}">${icon('cable')}坐索道上行</button></div>
        <div class="plan-result">
          <b>细看 ${r.kept.length} 站，路过 ${r.deferred.length} 站</b>
          <span>估算约 ${HL.fmtMin(r.minutes)}（含步行约 ${r.km} 公里），留出缓冲 ${r.buffer} 分钟</span>
          <p>${esc(r.reason)}</p>
          ${same ? '<p class="plan-same">当前路线就是这个安排。</p>'
            : `<button class="btn btn-primary" type="button" data-act="plan-apply">${icon('check')}按这个安排调整路线</button>`}
        </div>
      </section>`;
  }

  /* 下一站：路线上最后一个打过卡的站之后，第一个还没打卡、要停下细看的站 */
  function nextStop() {
    const last = Math.max(-1, ...S.visited.map(id => ST.findIndex(s => s.id === id)));
    return ST.find((s, i) => i > last && !S.visited.includes(s.id) && !S.off.includes(s.id)) || ST.find(s => !S.visited.includes(s.id) && !S.off.includes(s.id));
  }

  /* 游览小结：按此刻的记录现写，打一次卡、点亮一枚就跟着变 */
  const alt = s => { const f = (s.facts || []).find(x => /海拔/.test(x[0] || x.label || '')); const v = f && (f[1] || f.value); return v ? `，海拔 ${esc(String(v))}` : ''; };
  function summary() {
    const done = ST.filter(s => S.visited.includes(s.id));
    if (!done.length) return '<p>还没有打卡。走到第一站「' + esc(ST[0].name) + '」附近，点「到站打卡」，这里就会开始记下你的黄龙一日。</p>';
    const names = done.map(s => `「${esc(s.name)}」`), first = done[0], lastS = done[done.length - 1];
    const sp = (HL.data.badges.species || []).filter(x => S.seen.includes(x.id)).map(x => x.name);
    const water = HL.waterDone ? HL.waterDone() : 0, birds = Object.keys((S.sound && S.sound.got) || {}).length;
    const fx = Object.keys((S.discover && S.discover.seen) || {}).length;
    const left = HL.active().filter(s => !S.visited.includes(s.id)), est = HL.routeEstimate(left, S.plan);
    const parts = [];
    parts.push(`你从${names[0]}出发，${done.length > 1 ? `一路走过${names.slice(1, 5).join('、')}${done.length > 5 ? ` 等` : ''}，` : ''}已经收下 <b>${done.length}</b> 枚印章，此刻走到了「${esc(lastS.name)}」${alt(lastS)}。`);
    const play = [];
    if (sp.length) play.push(`点亮了 ${sp.length} 枚生灵徽章（${sp.slice(0, 3).join('、')}${sp.length > 3 ? ' 等' : ''}）`);
    if (water) play.push(`完成了彩池生长游戏 ${water} 章`);
    if (birds) play.push(`在声纹栈道贴上了 ${birds} 只鸟`);
    if (fx) play.push(`在发现手记里看过 ${fx} 处`);
    if (play.length) parts.push(`路上你还${play.join('，')}。`);
    const share = Math.max(20, Math.round(est.minutes * left.length / Math.max(1, HL.active().length))); // 按剩下的站数占比粗估
    parts.push(left.length ? `按现在的路线，还剩 ${left.length} 站要停下细看，大约还要 ${HL.fmtMin(share)}，一直到「${esc(left[left.length - 1].name)}」。高原上慢慢走。` : '计划里的站都打过卡了，今天的黄龙走完了。');
    return parts.map(p => `<p>${p}</p>`).join('');
  }

  function routePanel() {
    const act = HL.active(), est = HL.routeEstimate(act, S.plan), done = ST.filter(s => S.visited.includes(s.id)).length;
    const pct = Math.round(done / ST.length * 100), nx = nextStop();
    return `
      <div class="rt-progress">
        <div class="rt-ring" style="--p:${pct}"><b>${done}</b><small>/ ${ST.length} 站</small></div>
        <div class="rt-pt"><b>${done ? (done === ST.length ? '整条线都走完了' : `已走完 ${pct}%`) : '还没出发'}</b>
          <span>${nx ? `下一站「${esc(nx.name)}」${HL.loc && HL.loc.distTo(nx.id) != null ? `，离你${HL.fmtDist(HL.loc.distTo(nx.id))}` : `，${esc(nx.area)}`}` : '没有还要停的站了'}</span>
          ${nx ? `<button class="btn btn-primary btn-sm" type="button" data-act="select" data-id="${nx.id}">${icon('map')}去下一站</button>` : ''}</div>
      </div>
      <div class="rt-track" aria-hidden="true">${ST.map(s => `<i class="${S.visited.includes(s.id) ? 'is-done' : S.off.includes(s.id) ? 'is-off' : ''}${nx && nx.id === s.id ? ' is-next' : ''}" style="--c:${s.tint}"></i>`).join('')}</div>

      <div class="guide-block rt-summary"><h3>游览小结 <small>随你打卡实时更新</small></h3>${summary()}
        <button class="btn btn-ghost btn-sm" type="button" data-act="route-story">${icon('chat')}请导游把今天写成一段游记</button></div>

      <h3 class="rt-h">路线 · 细看 ${act.length} 站，约 ${HL.fmtMin(est.minutes)}</h3>
      <ol class="rt-list">
        ${ST.map((s, i) => {
          const on = !S.off.includes(s.id), v = S.visited.includes(s.id), isNext = nx && nx.id === s.id;
          return `<li class="rt-stop${v ? ' is-done' : ''}${on ? '' : ' is-off'}${isNext ? ' is-next' : ''}" style="--c:${s.tint}">
            <span class="rt-dot">${v ? icon('check') : i + 1}</span>
            <button class="rt-card" type="button" data-act="select" data-id="${s.id}">
              ${s.photo ? `<img src="${esc(s.photo.src)}" alt="" loading="lazy">` : `<span class="rt-ph"></span>`}
              <span class="t"><b>${esc(s.name)}${v ? '<em class="visited-tag">已打卡</em>' : isNext ? '<em class="next-tag">下一站</em>' : ''}</b>
              <small>${esc(s.tagline || '')}</small>
              <span class="meta">${on ? `停留 ${s.minutes} 分钟` : '路过看一眼'} · ${esc(s.area)}</span></span></button>
            <button class="toggle" type="button" role="checkbox" aria-checked="${on}" data-act="toggle-stop" data-id="${s.id}" aria-label="${esc(s.name)}：${on ? '改成只路过' : '改成停下细看'}"><span>${on ? icon('check') : ''}</span></button>
          </li>`;
        }).join('')}
      </ol>
      <details class="rt-plan"><summary>${icon('grid')}按时间和体力调整路线</summary>${planner()}
        <div class="station-actions">
          <button class="btn btn-ghost" type="button" data-act="ask" data-q="走不动了，少走一点">${icon('chat')}请导游帮我减站</button>
          ${S.off.length ? `<button class="btn btn-ghost" type="button" data-act="restore-route">全部细看</button>` : ''}
        </div></details>
      <p class="note">停留时间来自${esc(D.meta.source.pois)}，只作安排参考。右边的开关可以把某一站改成只路过。</p>
      ${HL.fbCta('tour', '路线和打卡用起来顺手吗？')}`;
  }
  /* 请导游写游记：把此刻的记录交给数字人，用它的口吻写一段 */
  HL.act('route-story', () => {
    const done = ST.filter(s => S.visited.includes(s.id)).map(s => s.name);
    if (!done.length) { HL.toast('先打一站卡，再请导游写游记'); return; }
    const sp = (HL.data.badges.species || []).filter(x => S.seen.includes(x.id)).map(x => x.name);
    HL.askGuide(`请用一两段话，把我今天的黄龙行程写成一小段游记：我按顺序走过了${done.join('、')}${sp.length ? `，点亮了${sp.join('、')}的生灵徽章` : ''}。不要编造我没去的地方。`, 'huaxi');
  });

  const PANEL_RENDER = { station: stationPanel, fac: facPanel, route: routePanel };

  /* 地图需要容器尺寸，所以只在游览页可见时绘制。 */
  function render() {
    if (S.page !== 'tour') return;
    HL.renderMap(); renderPanelTabs();
    $('#panel-body').innerHTML = PANEL_RENDER[S.panel]() + HL.ipNote();
    if (HL.speciesPeek) HL.speciesPeek(); // 本站有没点亮的生灵：底栏上方浮一颗跳转
  }

  HL.pages.tour = { render, onShow: render };

  /* ---------- 供其他页面调用的入口 ---------- */
  HL.goTour = panel => {
    if (panel === 'water') { HL.closeSheet(); HL.setPage('play'); return; } // 彩池生长游戏和实验室搬到了底栏「互动」页
    S.panel = panel || 'station';
    if (S.panel !== 'fac') S.facFocus = null;
    HL.store.save(); HL.setPage('tour');
  };

  HL.selectStation = (id, toPanel = 'station') => {
    S.current = id; S.panel = toPanel; S.facFocus = null; HL.store.save();
    if (S.page !== 'tour') HL.setPage('tour'); else render();
    $('#panel-body').scrollTop = 0;
    HL.ping(idx.station[id].loc);
  };

  HL.focusFacility = id => {
    const f = idx.facility[id];
    S.panel = 'fac'; S.facFocus = id;
    if (S.fac !== 'all' && S.fac !== f.type) S.fac = f.type;
    HL.store.save();
    if (S.page !== 'tour') HL.setPage('tour'); else render();
    const row = $('#panel-body .row.is-focus');
    if (row) row.scrollIntoView({ block: 'nearest' });
    HL.ping(f.loc);
  };

  /* ---------- 动作 ---------- */
  HL.act('go-tour', el => { HL.closeSheet(); HL.goTour(el.dataset.panel); });
  HL.act('select', el => { HL.closeSheet(); HL.selectStation(el.dataset.id); });
  HL.act('step', el => { const s = ST[HL.indexOf(S.current) + Number(el.dataset.dir)]; if (s) HL.selectStation(s.id); });
  HL.act('panel', el => {
    S.panel = el.dataset.panel; HL.store.save(); render();
    $('#panel-body').scrollTop = 0; $('#tab-' + S.panel).focus();
  });
  HL.act('fac-filter', el => { S.fac = el.dataset.id; S.facFocus = null; HL.store.save(); render(); });
  HL.act('fac', el => HL.focusFacility(el.dataset.id));

  HL.act('toggle-stop', el => {
    const id = el.dataset.id, before = HL.store.snapshot(), on = S.off.includes(id);
    S.off = on ? S.off.filter(x => x !== id) : [...S.off, id];
    HL.store.save(); HL.renderAll();
    HL.toast(`「${idx.station[id].name}」${on ? '改成停下细看' : '改成只路过'}`, { label: '撤销', fn: () => HL.store.restore(before) });
  });
  HL.act('plan-pref', el => {
    const k = el.dataset.k, raw = el.dataset.v;
    S.plan[k] = k === 'hours' ? Number(raw) : k === 'cable' ? raw === 'true' : raw;
    HL.store.save(); render();
  });
  /* 应用规划建议：只改「哪些站路过」，已打卡的站不动；可撤销。数字人以后也走这里。 */
  HL.applyPlan = () => {
    const r = HL.plan(S.plan, S.visited), before = HL.store.snapshot();
    S.off = r.deferred.map(s => s.id);
    HL.store.save(); HL.renderAll();
    HL.toast(`已调整：细看 ${r.kept.length} 站，路过 ${r.deferred.length} 站`, { label: '撤销', fn: () => HL.store.restore(before) });
  };
  HL.act('plan-apply', () => HL.applyPlan());
  HL.act('restore-route', () => {
    const before = HL.store.snapshot();
    S.off = []; HL.store.save(); HL.renderAll();
    HL.toast('全部改回停下细看', { label: '撤销', fn: () => HL.store.restore(before) });
  });
  /* 到站打卡要核对定位（features/locate.js）；撤回不用 */
  HL.act('visit', el => {
    const id = el.dataset.id;
    if (S.visited.includes(id) || !HL.loc) visit(id); else HL.loc.want(id, () => visit(id));
  });
  /* 定位有变化：只换掉面板里那一行定位状态，不重画整块面板 */
  HL.locChanged = () => {
    const line = $('#panel-body .loc-line');
    if (line && S.page === 'tour' && S.panel === 'station') line.outerHTML = HL.locLine(idx.station[S.current]);
  };
  function visit(id) {
    const before = HL.store.snapshot(), had = S.visited.includes(id);
    S.visited = had ? S.visited.filter(x => x !== id) : [...S.visited, id];
    if (had) HL.pruneSeen();
    HL.store.save(); HL.renderAll();
    const fresh = had ? [] : HL.newChapters(before.visited);
    const spLeft = had ? [] : HL.speciesAt(id).filter(x => !S.seen.includes(x.id));
    const spNote = spLeft.length ? `；这一段还有生灵线索「${spLeft.map(x => x.clue.label).join('、')}」，往下看` : '';
    if (had) HL.toast(`已撤回「${idx.station[id].name}」的印章`, { label: '撤销', fn: () => HL.store.restore(before) });
    else if (fresh.length) HL.toast(`收下印章，解锁彩池生长游戏「${fresh[0].label}」${spNote}`, { label: '去看看', fn: () => HL.openWater(fresh[0].id) });
    else if (HL.isLabStation(id) && !S.lab.stickerAt && !before.visited.some(HL.isLabStation)) {
      HL.toast(`收下印章，可以在彩池实验室收集「池群观察者」贴纸了${spNote}`, { label: '去实验室', fn: () => HL.openLab() });
    }
    else if (HL.speciesAt(id).some(sp => !S.seen.includes(sp.id))) {
      const sp = HL.speciesAt(id).filter(x => !S.seen.includes(x.id));
      HL.toast(`收下印章，这一段有生灵线索：${sp.map(x => x.clue.label).join('、')}`, { label: '去找找', fn: () => { const b = document.getElementById('species-block'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
    }
    else HL.toast(`收下「${idx.station[id].name}」印章`, { label: '去护照', fn: () => HL.setPage('play') });
  }

  /* 面板分段：左右方向键切换。 */
  document.addEventListener('keydown', e => {
    const tab = e.target.closest && e.target.closest('[role="tab"]');
    if (!tab || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    const i = PANELS.findIndex(p => p[0] === S.panel) + (e.key === 'ArrowRight' ? 1 : -1);
    HL.actions.panel({ dataset: { panel: PANELS[(i + PANELS.length) % PANELS.length][0] } });
  });
})();
