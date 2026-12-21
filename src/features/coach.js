/* 手把手教程：在真实界面上用手指指出「现在点哪里」，游客真的做了这个动作才进下一步。示意图见 features/coach-art.js。

   三种露出：
     1. 教程 HL.coach.run(id)：压暗四周、圈出目标、手指演示点和拖，旁边一张说明卡，随时能跳过；
     2. 空闲提示：停在互动页几秒没动，手指自己出来指下一步（不压暗，碰一下屏幕就收起；连续出现三次没人理就不再打扰）；
     3. 「怎么玩」弹层 HL.howBtn(id)：一张示意图、三步文字，能从这里开始教程。
   id：water（彩池生长游戏当前章）/ flow / dissolution / emergence / deposition / lab / bank / discover / species。

   写一步教程：{ now, done, enter, skip, wait, sheet, ok, go, leave }
     now(c)   每 0.12 秒问一次，返回 { el, to, g, say, key }。el 是要圈出的真实元素，g 是手势 tap / drag，to 是拖动终点；
              at / toAt 是元素内的落点（0–1）；pair 是要一起圈出的另一个元素，area 是保持明亮、说明卡要避开的整块棋盘（卡放上方，low 为真时放下方）；
              dim: false 不压暗四周；end 让目标贴着说明卡停在下方，上面的画面尽量露出来。
              界面会重画，所以每次都现找元素。没有 el 时只显示说明卡。
     done(c)  返回真就进下一步；enter(c) 进入这一步时执行一次；skip(c) 返回真就跳过这一步；wait 是至少停留的毫秒数。
     ok       有按钮的步骤（按钮文字），点了才往下走；go(c) 是点按钮时做的事。leave 是「提前结束、算学会了」的按钮文字。
     sheet    目标在弹层里；没写这一项时，弹层打开期间教程先藏起来。
   覆盖层不拦点击，游客点的就是原来的按钮。走完的教程记在 S.taught，开始 / 走完 / 中途关掉各记一次匿名计数（见 track.js）。 */
(() => {
  'use strict';
  const { $, esc, icon, S, idx } = HL;
  const E = window.HuanglongJournal, app = $('.app');
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const track = k => HL.track && HL.track('coach', k);
  const SEC = HL.data.sounds.recordSeconds;

  /* ================= 玩法文字 ================= */
  const HOW = {
    flow: { name: '彩池生长游戏 · 穿过山林', tile: '换叶子，开水路', short: '三片同形就消掉，给水开路', line: '两片相邻落叶换位置，三片同形就消掉',
      steps: ['点一片落叶，再点旁边一片，两片就换了位置。', '三片同样的叶子排成一线会消掉，露出的地面就能通水。', '从上往下一路打通，水到最底下就过关。岩石绕着走，枝条在旁边消一次就松开。'] },
    dissolution: { name: '彩池生长游戏 · 走进岩层', line: '按住 CO₂ 气团，拖到水滴上松手',
      steps: ['按住画面右边的 CO₂ 气团。', '拖到水滴上再松手。拖不动就点下面的长按钮，效果一样。', '看金色粒子冒出来：水带上 CO₂，就能慢慢溶解石灰岩。'] },
    emergence: { name: '彩池生长游戏 · 遇见天空', line: '点岩块转方向，把裂隙接成一条路',
      steps: ['点一下岩块，它会转 90 度。', '让裂隙的开口和上一块对齐，水就流过去，接通的岩块会变蓝。', '六块都接通，泉水就从山坡冒出来。'] },
    deposition: { name: '彩池生长游戏 · 长成彩池', line: '把水滴拖进下一片池子的光环',
      steps: ['按住水滴，拖进下面的虚线光环。', '等池沿长高、蓄满水、溢出来，一片新彩池就好了。', '重复三次，三片彩池连成一段。'] },
    lab: { name: '彩池实验室', tile: '调水量，看池子变', short: '拖一下来水，池子跟着涨落',
      steps: ['点「开始演化」，水从最高的池子往下漫。', '展开实验室，拖动「来水」，看池水涨落、池沿长高。', '看到喜欢的一刻，点「留下这次观察」。'] },
    bank: { name: '声景手册', tile: '录一段黄龙的声音', short: `点一下，安静听 ${SEC} 秒`,
      steps: ['切到「声景手册」，翻到想录的那一处。', `点「到这里录 ${SEC} 秒」，再按圆按钮。手机会问能不能用麦克风，选允许。`, `安静 ${SEC} 秒，声音会画成一张圆盘，贴进手册。`] },
    discover: { name: '发现手记', tile: '照着线索认风景', short: '左右翻页，每页一个观察点',
      steps: ['从右往左拖书页，翻到下一页；点页边也能翻。', '点照片上的「看线索」，标出该看哪里。', '到了现场，对着风景找到它，点「我在现场看过」盖章。'] },
    species: { name: '黄龙生灵', tile: '点亮一枚生灵徽章', short: '到站打卡，找到线索就点亮',
      steps: ['走到一站，在「游览」里点「到站打卡」。', '照着提示在栈道上找线索，比如一颗球果、一段溪流。', '找到了就点「找到了，点亮徽章」。'] },
  };
  const real = id => id === 'water' ? S.water.active : id;
  HL.howBtn = id => `<button class="how-btn" type="button" data-act="how" data-id="${id}">${icon('help')}怎么玩</button>`;
  /* 彩池生长游戏每章的玩法条：示意图 + 玩法 + 带我玩 */
  HL.howLine = id => `${HL.coachArt(id)}<div class="t"><p>${esc(HOW[id].line)}</p>${S.water.chapters[id].won ? '' : `<button class="btn btn-ghost" type="button" data-act="coach" data-id="${id}">${icon('resume')}带我玩</button>`}</div>`;
  HL.act('how', el => {
    const id = real(el.dataset.id), h = HOW[id];
    HL.openSheet({
      title: `怎么玩 · ${h.name.split(' · ').pop()}`,
      body: `<div class="how-art">${HL.coachArt(id)}</div><ol class="how-steps">${h.steps.map(t => `<li><span>${esc(t)}</span></li>`).join('')}</ol>`,
      foot: `<div class="sheet-foot"><button class="btn btn-primary" type="button" data-act="coach" data-id="${id}">${icon('resume')}带我玩一遍</button></div>`,
    });
  });

  /* 互动页顶部的入口卡片 */
  const TILES = ['flow', 'lab', 'bank', 'discover', 'species'];
  const taught = id => S.taught.includes(id);
  HL.startRow = () => `<div class="start-row" id="startRow">${TILES.map(id => {
    const h = HOW[id], t = taught(id);
    return `<button class="start-card${t ? ' is-taught' : ''}" type="button" data-act="start-card" data-id="${id}">${HL.coachArt(id)}
      <b>${esc(h.tile)}</b><small>${esc(h.short)}</small><span class="go">${t ? `${icon('check')}再去玩` : `${icon('resume')}带我玩`}</span></button>`;
  }).join('')}</div>`;
  const OPEN = {
    flow: () => HL.openWater(),
    lab: () => HL.openLab(),
    bank: () => HL.openBook('collect'),
    discover: () => HL.openDiscover(),
    species: () => {
      if (S.page !== 'play') HL.setPage('play');
      $('#h-species').closest('section').scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
    },
  };
  HL.act('start-card', el => { const id = el.dataset.id; if (taught(id)) OPEN[id](); else coach.run(id); });

  /* ================= 各互动的教程 ================= */
  const ch = id => S.water.chapters[id];
  const cell = i => $(`#waterGame .forest-cell[data-v="${i}"]`);
  /* 水流：提示哪两片能换。算一次要试几十种换法，棋盘没变就沿用 */
  let fKey = '', fPair = null;
  function forestNow(text) {
    const p = ch('flow'), key = p.tiles.join();
    if (key !== fKey) { fKey = key; fPair = E.forestHint(p); }
    if (!fPair) return { say: text };
    const [a, b] = fPair, pick = HL.waterGuide().pick;
    const second = pick === a ? b : pick === b ? a : null;
    const area = $('#waterGame .forest-board');
    return second !== null ? { el: cell(second), area, g: 'tap', key: 'f' + second, say: '再点旁边这片，两片换位置', short: '再点这片' }
      : { el: cell(a), pair: cell(b), area, g: 'tap', key: 'f' + a, say: text, short: '这两片换一换，先点这片' };
  }
  function springNow(text) {
    const h = E.springHint(ch('emergence'));
    return h ? { el: $(`#waterGame .spring-tile[data-v="${h.index}"]`), g: 'tap', key: 's' + h.index, area: $('#waterGame .spring-board'), say: text, short: '点一下，转到水路接上' } : { say: text };
  }
  const gasNow = say => ({ el: $('#co2Token'), to: $('#co2DropTarget'), area: $('#waterScene'), low: true, g: 'drag', key: 'co2', say, short: '把气团拖到水滴上' });
  const dropNow = say => ({ el: $('#waterDropHandle'), to: $('#waterDropNextTarget'), area: $('#waterScene'), low: true, g: 'drag', key: 'drop', say, short: '把水滴拖进光环' });
  /* 看过程的一步：圈出画面。系统开了「减少动态效果」时过程不会自己走，要一下一下点「查看下一状态」 */
  const watch = say => {
    const b = $('#waterStep');
    return reduced() && !b.hidden && !b.disabled ? { el: b, g: 'tap', key: 'step', say } : { el: $('#waterScene'), key: 'scene', dim: false, say };
  };
  const chapterStart = id => { HL.openWater(id); if (ch(id).won) HL.actions['water-action'](); }; // 过关的章节重开一局再教，印记会保留
  const unlock = id => ({
    skip: () => HL.waterGuide().open,
    now: () => ({ el: $('#waterUnlock .unlock-btns .btn'), g: 'tap', key: 'unlock', say: `人到了${E.CHAPTERS.find(c => c.id === id).poiIds.map(p => idx.station[p].name).join('或')}，点这里打卡，这一章就开了` }),
    done: () => HL.waterGuide().open,
  });
  const nextChapter = () => E.CHAPTERS.find(c => !ch(c.id).earnedAt);
  const finish = id => ({
    now: () => {
      const n = nextChapter(), got = `过关，收下「${E.CHAPTERS.find(c => c.id === id).reward}」`;
      return { el: $('#waterScene'), key: 'scene', dim: false, say: n ? `${got}。下一章：${HOW[n.id].name.split(' · ')[1]}` : `${got}，四章都走完了` };
    },
    get ok() { return nextChapter() ? '带我去下一章' : '好'; },
    go: () => { const n = nextChapter(); if (n) coach.run(n.id); },
  });

  const swipe = (sel, say) => { const el = $(sel); return { el, at: [.88, .66], to: el, toAt: [.2, .6], g: 'drag', key: 'swipe', say }; };
  const fx = () => HL.Handbook.books['fx-' + S.discover.book];
  const annoPage = () => fx().find(p => p.html.includes('data-act="fx-anno"'));
  const lastRecord = () => JSON.stringify(S.lab.records[S.lab.records.length - 1] || 0);

  const TOURS = {
    flow: { page: 'play', start: () => chapterStart('flow'), steps: [
      { enter: c => { c.m = ch('flow').moves; }, now: () => forestNow('圈里两片换一换，就有三片同形。先点这片'), done: c => ch('flow').moves > c.m },
      { enter: c => { c.m = ch('flow').moves; }, now: () => forestNow('三片同形就消掉，地面打开了。再来一次，点这片'), done: c => ch('flow').moves > c.m || ch('flow').runoff > 0 },
      { now: () => forestNow('跟着手指换，把蓝色水路引到最底下'), done: () => E.forestInfo(ch('flow')).connected, leave: '会了，我自己玩' },
      { now: () => watch('水路通了，看水渗进地下'), done: () => ch('flow').won },
      finish('flow'),
    ] },
    dissolution: { page: 'play', start: () => chapterStart('dissolution'), steps: [
      unlock('dissolution'),
      { now: () => gasNow('按住 CO₂ 气团，拖到水滴上松手'), done: () => ch('dissolution').charged },
      { now: () => watch('金色粒子是溶进水里的石灰岩，等它慢慢化开'), done: () => ch('dissolution').won },
      finish('dissolution'),
    ] },
    emergence: { page: 'play', start: () => chapterStart('emergence'), steps: [
      unlock('emergence'),
      { enter: c => { c.m = ch('emergence').moves; }, now: () => springNow('点一下这块岩石，它会转 90 度'), done: c => ch('emergence').moves > c.m },
      { now: () => springNow('一直点到裂隙接上水路，再去下一块'), done: () => E.springInfo(ch('emergence')).connected, leave: '会了，我自己玩' },
      { now: () => watch('接通了，看泉水从山坡冒出来'), done: () => ch('emergence').won },
      finish('emergence'),
    ] },
    deposition: { page: 'play', start: () => chapterStart('deposition'), steps: [
      unlock('deposition'),
      { now: () => dropNow('按住水滴，拖进下面的光环'), done: () => ch('deposition').running || ch('deposition').sequence > 0 },
      { now: () => {
          const p = ch('deposition');
          return p.running ? watch(p.travel < 1 ? '水滴出发了' : ['池沿在一点点长高', '水在池子里蓄起来', '水满了，往下一片溢'][p.sequence % 3]) : dropNow('这片长好了，再把水滴送去下一片');
        }, done: () => ch('deposition').won, leave: '会了，我自己玩' },
      finish('deposition'),
    ] },
    lab: { page: 'play', start: () => { HL.labPause(); HL.openLab(); }, steps: [
      { enter: c => { c.t = S.lab.world.elapsed; }, now: () => ({ el: reduced() ? $('#labStep') : $('#labPlay'), g: 'tap', key: 'play', say: '点一下，让水流起来' }), done: c => S.lab.world.elapsed > c.t + .2 },
      { wait: 4200, now: () => ({ el: $('#labStage'), key: 'stage', dim: false, say: '最高的池子先蓄水，满了就往下一片漫' }), done: () => true },
      { enter: c => { c.v = S.lab.world.inputs.flow; },
        now: c => {
          const el = $('#labInput-flow'), up = c.v < 35;
          return { el, at: [.04 + .92 * S.lab.world.inputs.flow / 100, .5], to: el, toAt: [up ? .85 : .08, .5], g: 'drag', key: 'flow', dim: false, end: true, say: up ? '按住圆点往右拖，把来水开大' : '按住圆点往左拖，把来水关小' };
        }, done: c => Math.abs(S.lab.world.inputs.flow - c.v) >= 20 },
      { wait: 4200, now: () => ({ el: $('#labStage'), key: 'stage2', dim: false, say: '看池水跟着变。别的条件也能这样拖' }), done: () => true },
      { enter: c => { c.last = lastRecord(); }, now: () => ({ el: $('#labDetail [data-act="lab-record"]'), g: 'tap', key: 'rec', say: '看到喜欢的一刻，点这里留下来' }), done: c => lastRecord() !== c.last },
      { now: () => ({ el: $('#labCollection'), key: 'col', say: S.visited.some(HL.isLabStation) ? '集齐这三类发现，就能收下「池群观察者」贴纸' : '到彩池边打过卡，三类发现集齐就能收贴纸' }), ok: '知道了' },
    ] },
    bank: { page: 'play', start: () => HL.openBook(S.sound.book), steps: [
      { skip: () => S.sound.book === 'collect', now: () => ({ el: $('[data-act="sound-which"][data-v="collect"]'), g: 'tap', key: 'tab', say: '换到「声景手册」，录音都贴在这本里' }), done: () => S.sound.book === 'collect' },
      { enter: c => { c.p = S.sound.page2; }, skip: () => S.sound.page2 > 2, now: () => swipe('#sound-book .hb-stack', '从右往左拖，翻开手册'), done: c => S.sound.page2 !== c.p },
      { enter: c => { const T = HL.data.sounds.targets; c.id = (T.find(x => !S.sound.bank[x.id]) || T[0]).id; c.at = 0; },
        now: c => {
          const el = $('#sound-book .hb-top [data-act="bank-rec"]');
          if (!el && performance.now() - c.at > 900) { c.at = performance.now(); HL.actions['bank-goto']({ dataset: { id: c.id } }); } // 上一页还没翻完时会被忽略，隔一会儿再试
          return el ? { el, g: 'tap', key: 'rec', say: '先试一次，点这里打开录音' } : { say: '翻到第一处采集点' };
        }, done: () => !!$('#brBtn') },
      { sheet: true, now: () => ({ el: $('#brBtn'), g: 'tap', key: 'br', say: '按一下开始。手机会问能不能用麦克风，选允许' }),
        done: () => { const b = $('#brBtn'), m = $('#brMsg'); return !!(b && (b.classList.contains('is-rec') || m.textContent)); } },
      { sheet: true, now: () => { const b = $('#brBtn'), m = $('#brMsg');
        if (m && m.textContent.includes('断了')) return { el: b, g: 'tap', key: 'again', say: '录音断了，再按一下重新录' }; // 录到一半切去了别的应用
        return { el: $('.br-view'), key: 'view', dim: false, say: b && b.classList.contains('is-rec') ? `先别说话，听 ${SEC} 秒` : '录不了的话，到浏览器设置里允许麦克风再试' }; },
        done: () => { const o = $('#brOut'); return !!(o && !o.hidden); }, get leave() { const b = $('#brBtn'); return b && b.classList.contains('is-rec') ? '' : '知道了'; } },
      { sheet: true, now: () => ({ el: $('#brOut [data-act="bank-save"]'), key: 'save', say: '录好了。人在现场就贴进手册，只是试录就直接关掉' }), ok: '知道了' },
    ] },
    discover: { page: 'play', start: () => HL.openDiscover(), steps: [
      { enter: c => { c.p = fx().o.getPage(); }, skip: () => fx().o.getPage() > 2, now: () => swipe('#fx-book .hb-stack', '从右往左拖，翻开这一本'), done: c => fx().o.getPage() !== c.p },
      { enter: c => { c.at = 0; }, skip: () => annoPage() < 0,
        now: c => {
          const el = $('#fx-book .hb-top [data-act="fx-anno"]');
          if (!el && performance.now() - c.at > 900) { c.at = performance.now(); fx().goTo(annoPage()); }
          return el ? { el, g: 'tap', key: 'anno', say: '点「看线索」，照片上会标出该看哪里' } : { say: '翻到第一处观察点' };
        }, done: () => !!$('#fx-book .hb-top [data-act="fx-anno"][aria-pressed="true"]') },
      { wait: 3200, now: () => ({ el: $('#fx-book .hb-top .fx-annowrap') || $('#fx-book .hb-stack'), key: 'wrap', dim: false, say: '照着标出来的地方，去现场找一样的' }), done: () => true },
      { now: () => ({ el: $('#fx-book .hb-top .fx-seen') || $('#fx-book .hb-stack'), key: 'seen', say: '到了现场、亲眼看到了，再点这里盖章' }), ok: '知道了' },
    ] },
    species: { page: 'tour', start: c => {
      const SP = HL.data.badges.species, near = SP.find(s => HL.speciesState(s) === 'near'), here = HL.speciesAt(S.current).find(s => !S.seen.includes(s.id));
      c.sp = near || here || SP.find(s => !S.seen.includes(s.id)) || SP[0];
      c.st = near ? near.stations.find(i => S.visited.includes(i)) : here ? S.current : c.sp.stations[0];
      HL.selectStation(c.st);
    }, steps: [
      { skip: c => S.visited.includes(c.st), now: c => ({ el: $(`#panel-body [data-act="visit"][data-id="${c.st}"]`), g: 'tap', key: 'visit', say: `人到了「${idx.station[c.st].name}」，点这里打卡` }), done: c => S.visited.includes(c.st) },
      { skip: c => S.seen.includes(c.sp.id), now: c => ({ el: $(`#species-block [data-act="species-seen"][data-id="${c.sp.id}"]`), g: 'tap', key: 'seen', say: `在栈道上找「${c.sp.clue.label}」，找到了就点这里` }), done: c => S.seen.includes(c.sp.id) },
      { now: c => ({ el: $(`#species-block [data-act="species"][data-id="${c.sp.id}"]`), key: 'badge', say: `${c.sp.name}点亮了。徽章都收在互动页最下面` }), ok: '去看看', go: () => OPEN.species() },
    ] },
  };

  /* ================= 覆盖层 ================= */
  const box = document.createElement('div');
  box.className = 'coach'; box.hidden = true;
  box.innerHTML = `<div class="coach-hole"></div><div class="coach-ring"></div><svg class="coach-trail" aria-hidden="true"><path/></svg>
    <div class="coach-hand" aria-hidden="true"><i></i><svg viewBox="0 0 32 37">${HL.coachHand}</svg></div>
    <div class="coach-say" role="group" aria-label="玩法教程"></div>`;
  app.appendChild(box);
  const hole = $('.coach-hole', box), ring = $('.coach-ring', box), trail = $('.coach-trail', box), path = $('path', trail), hand = $('.coach-hand', box), card = $('.coach-say', box);

  let run = null;      // 正在播的教程 { id, tour, i, c, view, … }
  let nudge = null;    // 正在显示的空闲提示 { now, until }
  let raf = 0, cardHtml = '', cardH = 0, lastMove = '';

  const seen = el => !!el && el.getClientRects().length > 0;
  const rel = el => { const r = el.getBoundingClientRect(), a = app.getBoundingClientRect(); return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height }; };
  const pt = (r, at) => [r.x + r.w * (at ? at[0] : .5), r.y + r.h * (at ? at[1] : .5)];
  function setCard(html, cls = '') {
    const name = 'coach-say' + (cls ? ' ' + cls : '');
    if (card.className !== name) card.className = name;
    if (html === cardHtml) return;
    cardHtml = html; card.innerHTML = html; cardH = card.offsetHeight;
  }

  const union = (a, b) => { if (!b) return a; const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };
  const place = (el, r, pad) => { el.style.transform = `translate(${r.x - pad}px,${r.y - pad}px)`; el.style.width = r.w + pad * 2 + 'px'; el.style.height = r.h + pad * 2 + 'px'; };

  const scroller = el => {
    let sc = el && el.parentElement;
    while (sc && sc !== app && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    return sc && sc !== app ? sc : null;
  };

  /* 画一帧：圈、手指、拖动轨迹、说明卡都跟着目标走。返回目标在不在画面里 */
  function draw(v, tag) {
    const W = app.clientWidth, H = app.clientHeight;
    const r = seen(v.el) ? rel(v.el) : null, t = seen(v.to) ? rel(v.to) : null;
    const top = v.sheet ? 0 : $('.pages').offsetTop, bottom = v.sheet ? H : H - $('.tabbar').offsetHeight;
    const view = v.sc ? rel(v.sc) : { y: top, h: bottom - top }; // 目标所在的滚动区：滚出去了就不再指
    const on = !!r && r.y + r.h > view.y + 8 && r.y < view.y + view.h - 8;
    hole.hidden = !on; hand.hidden = !on || !v.g; trail.style.display = on && v.g === 'drag' && t ? '' : 'none';
    box.classList.toggle('no-dim', !!tag || v.dim === false);
    let u = null;
    ring.hidden = !on;
    if (on) {
      u = union(r, t || (seen(v.pair) ? rel(v.pair) : null));
      place(ring, u, u.w > W - 24 ? 0 : 5);
      const ar = !tag && seen(v.area) ? rel(v.area) : null;
      if (ar) u = union(u, ar);
      place(hole, u, ar || u.w > W - 24 ? 0 : 5);
      if (v.g) {
        const a = pt(r, v.at), b = t ? pt(t, v.toAt) : a;
        if (!hand.classList.contains('g-' + v.g)) hand.className = 'coach-hand g-' + v.g;
        hand.style.left = a[0] + 'px'; hand.style.top = a[1] + 'px';
        const mv = `${Math.round(b[0] - a[0])}px ${Math.round(b[1] - a[1])}px`;
        if (mv !== lastMove) { lastMove = mv; const [dx, dy] = mv.split(' '); hand.style.setProperty('--dx', dx); hand.style.setProperty('--dy', dy); }
        if (t) path.setAttribute('d', `M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 - 18} ${b[0]} ${b[1]}`);
      }
    }
    /* 说明卡：先放目标下面（给手指留出地方），放不下就放上面，再不行贴着底部 */
    let y = bottom - cardH - 12;
    const onTour = !tag && !v.sheet && S.page === 'tour'; // 游览页：卡片放在面板上沿的地图里，不挡面板内容
    if (onTour) y = view.y - cardH - 70;
    else if (u) {
      const below = u.y + u.h + (v.g && !v.area ? 46 : 16), above = u.y - cardH - 16;
      if (v.area && !v.low && !tag && above >= top + 6) y = above;
      else if (below + cardH <= bottom - 8) y = Math.max(below, top + 8); else if (above >= top + 6) y = above;
    }
    card.style.left = tag && u ? Math.max(10, Math.min(W - card.offsetWidth - 10, u.x + u.w / 2 - card.offsetWidth / 2)) + 'px' : '';
    card.style.transform = `translateY(${Math.round(y)}px)`;
    return on;
  }

  /* 自己一帧一帧滚：打开某一节时页面也在平滑滚动，直接写 scrollTop 能盖过它，三分之一秒就到位 */
  let glide = null;
  function glideBy(sc, d) {
    const from = sc.scrollTop, to = Math.max(0, Math.min(sc.scrollHeight - sc.clientHeight, from + d));
    if (Math.abs(to - from) < 4) return false;
    glide = { sc, from, to, t0: performance.now() };
    return true;
  }
  function glideFrame(now) {
    const t = reduced() ? 1 : Math.max(0, Math.min(1, (now - glide.t0) / 340));
    glide.sc.scrollTop = glide.from + (glide.to - glide.from) * (1 - Math.pow(1 - t, 3));
    if (t === 1) glide = null;
  }

  /* 目标不在舒服的位置就滚过去：上面留一点，下面给说明卡留出地方。返回真表示刚滚了一次 */
  function reveal(v) {
    if (!seen(v.el)) return false;
    const sc = scroller(v.el);
    if (!sc) return false;
    const b = sc.getBoundingClientRect();
    if (seen(v.area)) { // 棋盘整块露出来，旁边留出说明卡的位置
      const a = v.area.getBoundingClientRect(), need = b.top + (v.low ? 8 : cardH + 26);
      if (a.top >= need - 2 && a.bottom + (v.low ? cardH + 24 : 4) <= b.bottom || Math.abs(a.top - need) < 4) return false;
      return glideBy(sc, a.top - need);
    }
    const r = v.el.getBoundingClientRect(), t = seen(v.to) ? v.to.getBoundingClientRect() : r;
    const y0 = Math.min(r.top, t.top), y1 = Math.max(r.bottom, t.bottom);
    const lo = b.top + 14, hi = S.page === 'tour' && !v.sheet ? b.bottom - 50 : b.bottom - cardH - 64;
    if (!v.end && y0 >= lo && y1 <= hi) return false;
    const d = v.end ? y1 - hi : y1 - y0 > hi - lo ? y0 - lo : (y0 + y1) / 2 - (lo + (hi - lo) * .55);
    return Math.abs(d) >= 4 && glideBy(sc, d);
  }

  /* ================= 播放 ================= */
  const step = () => run.tour.steps[run.i];
  const count = () => `${run.i + 1 - run.skipped} / ${run.tour.steps.length - run.skipped}`; // 跳过的步骤不算数
  function cardOf(v) {
    const st = step(), btns = (run.lost ? '<button class="btn btn-primary" type="button" data-act="coach-back">回到这一步</button>' : '')
      + (st.ok ? `<button class="btn btn-primary" type="button" data-act="coach-ok">${esc(st.ok)}</button>` : '')
      + (st.leave ? `<button class="btn btn-ghost" type="button" data-act="coach-leave">${esc(st.leave)}</button>` : '');
    return `<div class="coach-top"><span>${count()}</span><button type="button" data-act="coach-stop">${st.ok ? '关闭' : '跳过教程'}</button></div>
      <p aria-live="polite">${esc(v.say || '')}</p>${btns ? `<div class="coach-btns">${btns}</div>` : ''}`;
  }
  function enter(i, delay = 120) {
    const t = run.tour;
    while (i < t.steps.length && t.steps[i].skip && t.steps[i].skip(run.c)) { i++; run.skipped++; }
    if (i >= t.steps.length) { end('done'); return; }
    const now = performance.now();
    Object.assign(run, { i, touched: false, tries: 0, t0: now, key: null, view: null, poll: 0, lost: false, lostAt: 0, hold: 0, revealAt: now + delay });
    if (t.steps[i].enter) t.steps[i].enter(run.c);
  }
  /* 一帧教程；返回假表示已经结束 */
  function tourFrame(now) {
    const st = step(), open = !$('#layer').hidden;
    if (S.page !== run.tour.page || (st.sheet && !open)) { end(st.ok ? 'done' : 'away'); return; } // 最后一步直接去点了真按钮，也算走完
    box.classList.toggle('is-off', open && !st.sheet); // 游客自己开了别的弹层：先藏起来，关掉再继续
    if (run.hold) { // 做对了，停一下给个反馈
      if (now > run.hold) enter(run.i + 1); else { hand.hidden = ring.hidden = true; trail.style.display = 'none'; } // 卡片停在原地
      return;
    }
    const gone = run.view && run.view.el && !run.view.el.isConnected; // 棋盘刚重画，马上重新找位置
    if (now - run.poll > 120 || gone) {
      run.poll = now;
      if (!st.ok && now - run.t0 > (st.wait || 0) && st.done(run.c)) {
        if (st.wait) enter(run.i + 1);
        else { run.hold = now + 620; setCard(`<div class="coach-top"><span>${count()}</span></div><p>${icon('check')}对了</p>`, 'is-ok'); }
        return;
      }
      const v = run.view = { ...st.now(run.c), sheet: st.sheet };
      v.sc = scroller(v.el);
      /* 屏幕太矮，棋盘和说明卡放不下：不管整块棋盘，跟着要点的那一格走 */
      if (v.area && v.sc && seen(v.area) && v.area.offsetHeight + cardH + 34 > v.sc.clientHeight) { v.area = null; v.dim = false; }
      if (v.key !== run.key) { if (run.key !== null) { run.revealAt = now + 60; run.tries = 0; } run.key = v.key; run.lost = false; }
      setCard(cardOf(v));
    }
    if (!run.view) return;
    if (glide) glideFrame(now);
    if (run.revealAt && now > run.revealAt) {
      run.revealAt = 0;
      /* 页面可能还在变（别处的滚动、面板重画），滚完再量一次，没到位就补滚；游客动过手就不再抢 */
      const again = reveal(run.view) && !run.touched && run.tries++ < 4;
      if (again) run.revealAt = now + 420; else run.lostAt = now + 900;
    }
    const on = draw(run.view);
    if (!run.revealAt && now > run.lostAt) { // 游客自己滚开了：给一个「回到这一步」
      const lost = !on && seen(run.view.el);
      if (lost && !run.touched && run.tries < 4) run.revealAt = now;
      else if (lost !== run.lost) { run.lost = lost; run.poll = 0; }
    }
  }
  function nudgeFrame(now) {
    const v = now < nudge.until && $('#layer').hidden && S.page === 'play' ? nudge.now() : null;
    if (!v || !seen(v.el)) { clearNudge(); return; }
    setCard(`<p>${esc(v.short || v.say)}</p>`, 'is-tag');
    if (!draw(v, true)) clearNudge();
  }
  function frame(now) {
    raf = 0;
    if (run) tourFrame(now); else if (nudge) nudgeFrame(now);
    if ((run || nudge) && !raf) raf = requestAnimationFrame(frame);
  }
  const show = () => { box.hidden = false; if (!raf) raf = requestAnimationFrame(frame); };
  function hide() { box.hidden = true; box.classList.remove('is-off', 'no-dim'); cardHtml = ''; card.innerHTML = ''; app.classList.remove('is-coaching'); }

  /* why：done 走完 / skip 点了跳过 / away 切走或关掉弹层 */
  function end(why) {
    if (!run) return;
    const id = run.id;
    run = null; glide = null; hide(); idleFrom = performance.now();
    track(`${id}:${why === 'done' ? 'done' : 'skip'}`);
    if (why === 'done' && !S.taught.includes(id)) { S.taught = [...S.taught, id]; HL.store.save(); }
    const row = $('#startRow');
    if (row) row.outerHTML = HL.startRow();
  }
  const coach = HL.coach = {
    run(id) {
      id = real(id);
      const tour = TOURS[id];
      if (!tour) return;
      clearNudge();
      if (run) end('away');
      HL.closeSheet();
      ranOnce = true;
      run = { id, tour, i: 0, skipped: 0, c: {} };
      app.classList.add('is-coaching');
      track(`${id}:start`);
      tour.start(run.c);
      enter(0, 200); // 等这一节画出来再校准位置
      if (run) show();
    },
    stop: () => end('skip'),
    get active() { return run && run.id; },
  };
  HL.act('coach', el => coach.run(el.dataset.id));
  HL.act('coach-stop', () => end(run && step().ok ? 'done' : 'skip'));
  HL.act('coach-leave', () => end('done'));
  HL.act('coach-back', () => { if (run && run.view) { reveal(run.view); run.lost = false; run.lostAt = performance.now() + 1200; run.poll = 0; } });
  HL.act('coach-ok', () => {
    if (!run) return;
    const st = step(), c = run.c;
    if (run.i + 1 < run.tour.steps.length) enter(run.i + 1); else end('done');
    if (st.go) st.go(c);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && run && $('#layer').hidden) end('skip'); });

  /* ================= 空闲提示 ================= */
  const demo = new URLSearchParams(location.search).has('demo'); // 汇报页嵌入的演示不自动冒手指
  const GAPS = [5000, 12000, 25000];
  let idleFrom = performance.now(), shown = 0, ranOnce = false;
  function clearNudge() { if (nudge) { nudge = null; hide(); idleFrom = performance.now(); } }
  const inside = el => { if (!seen(el)) return false; const r = el.getBoundingClientRect(), p = $('#p-play').getBoundingClientRect(); return r.top > p.top + 4 && r.bottom < p.bottom - 4; };
  const firstGo = () => $('#startRow .start-card .go');
  /* 当前章还没走完时，下一步该做什么 */
  function waterNext(id) {
    const p = ch(id);
    if (p.won || !HL.waterGuide().open) return null;
    if (id === 'flow') return E.forestInfo(p).connected ? null : forestNow('');
    if (id === 'emergence') return E.springInfo(p).connected ? null : springNow('');
    if (id === 'dissolution') return p.charged ? null : gasNow('');
    return p.running ? null : dropNow('');
  }
  function nudgeTarget() {
    if (!ranOnce && !S.taught.length && inside(firstGo())) return () => ({ el: firstGo(), g: 'tap', say: '第一次玩，点这里' });
    const id = S.water.active, v = waterNext(id);
    if (v && inside(v.el) && (!v.to || inside(v.to))) return () => S.water.active === id ? waterNext(id) : null;
    if (S.lab.world.elapsed === 0 && inside($('#labPlay'))) return () => S.lab.world.elapsed === 0 ? { el: $('#labPlay'), g: 'tap', say: '点一下，让水流起来' } : null;
    return null;
  }
  const touched = e => {
    if (run && e.type !== 'scroll' && !(e.target.closest && e.target.closest('.coach-say'))) { run.touched = true; glide = null; }
    idleFrom = performance.now();
    if (e.type !== 'scroll') shown = 0;
    clearNudge();
  };
  ['pointerdown', 'keydown', 'wheel', 'scroll'].forEach(t => document.addEventListener(t, touched, { capture: true, passive: true }));
  if (!demo) setInterval(() => {
    if (run || nudge || S.page !== 'play' || document.hidden || !$('#layer').hidden || shown >= GAPS.length || performance.now() - idleFrom < GAPS[shown]) return;
    const now = nudgeTarget();
    if (!now) return;
    shown++; nudge = { now, until: performance.now() + 7000 };
    show();
  }, 500);
})();
