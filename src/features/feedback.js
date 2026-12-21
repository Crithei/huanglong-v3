/* 游客反馈：选一块功能、打星、写几句，提交到 POST /api/fb（worker/index.js 存进 D1 的 feedback 表，/stats 里看原文）。
   入口：服务页「意见反馈」卡片（cards.js 里 go: feedback）、互动页末尾、我的路线末尾。
   主动问一次：第 3 站打卡后、彩池生长游戏四章走完、整条路线打完；每种只问一次，交过一次反馈就不再主动问。记在本机。
   不收联系方式，表单里提醒别写手机号；只附带「打卡了几站、在哪一页」两项，方便看反馈出自哪个阶段。
   汇报演示（?demo）和本机文件打开时不真的发送。 */
(() => {
  'use strict';
  const { $, $$, esc, icon, S } = HL;
  const MODS = [['all', '整体体验'], ['tour', '游览打卡'], ['map', '地图与定位'], ['water', '彩池生长游戏'], ['lab', '彩池实验室'],
    ['sound', '听见黄龙'], ['discover', '发现手记'], ['species', '生灵收集'], ['guide', '数字人导游'], ['shop', '文创']];
  const STARS = ['很不满意', '不太满意', '一般', '满意', '很满意'];
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z"/></svg>';
  const OFF = new URLSearchParams(location.search).has('demo') || location.protocol === 'file:';
  const KEY = 'huanglong.v3.fb';
  let mem = {};
  try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* 存不了就每次都可能问 */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* 忽略 */ } };
  let draft = { m: 'all', r: 0 }, sending = false;

  HL.openFeedback = m => {
    draft = { m: MODS.some(x => x[0] === m) ? m : 'all', r: 0 };
    HL.openSheet({
      title: '说说你的感受', cls: 'fb-sheet',
      body: `<p class="lead">哪里好用、哪里卡住、哪里看不懂，都想听。每一条都会有人看。</p>
        <div class="fb-block"><h3>评价哪一块</h3>
          <div class="fb-chips">${MODS.map(([k, t]) => `<button type="button" class="fb-chip" data-act="fb-mod" data-v="${k}" aria-pressed="${k === draft.m}">${t}</button>`).join('')}</div></div>
        <div class="fb-block"><h3>打个分</h3>
          <div class="fb-stars" role="radiogroup" aria-label="评分">${STARS.map((t, i) => `<button type="button" role="radio" aria-checked="false" aria-label="${i + 1} 星，${t}" data-act="fb-star" data-v="${i + 1}">${STAR}</button>`).join('')}
            <span class="fb-star-t" id="fb-star-t">点星星打分</span></div></div>
        <label class="fb-block fb-text"><h3>想说的话 <small>选填</small></h3>
          <textarea id="fb-t" maxlength="500" rows="4" placeholder="比如：哪一站定位不准、哪个按钮找不到、哪个互动最好玩"></textarea>
          <small class="fb-n" id="fb-n">0 / 500</small></label>
        <p class="note">反馈匿名发给项目团队，只附带你打卡了几站，不带位置和设备信息。请不要写手机号、姓名。现场需要帮助请找景区工作人员。</p>`,
      foot: `<div class="sheet-foot"><button class="btn btn-primary" type="button" data-act="fb-send" id="fb-send" disabled>${icon('send')}提交反馈</button></div>`,
    });
    const ta = $('#fb-t');
    ta.addEventListener('input', () => { $('#fb-n').textContent = `${ta.value.length} / 500`; ready(); });
  };
  const ready = () => { const b = $('#fb-send'), ta = $('#fb-t'); if (b && ta) b.disabled = sending || !(draft.r || ta.value.trim()); };

  HL.act('fb-open', el => HL.openFeedback(el.dataset.m));
  HL.act('fb-mod', el => {
    draft.m = el.dataset.v;
    $$('.fb-chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === draft.m)));
  });
  HL.act('fb-star', el => {
    draft.r = Number(el.dataset.v);
    $$('.fb-stars [data-act="fb-star"]').forEach((b, i) => { b.classList.toggle('is-on', i < draft.r); b.setAttribute('aria-checked', String(i + 1 === draft.r)); });
    $('#fb-star-t').textContent = STARS[draft.r - 1];
    ready();
  });
  HL.act('fb-send', async () => {
    const t = ($('#fb-t').value || '').trim().slice(0, 500);
    if (!draft.r && !t) return;
    const body = { m: draft.m, r: draft.r, t, v: S.visited.length, pg: S.page };
    if (OFF) { HL.closeSheet(); HL.toast('演示模式：反馈没有真的发送'); return; }
    sending = true; ready();
    try {
      const r = await fetch('/api/fb', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error(r.status);
      mem.sent = (mem.sent || 0) + 1; keep();
      HL.closeSheet(); HL.toast('收到了，谢谢你的反馈');
    } catch (e) {
      HL.toast('没发出去，可能是信号不好，稍后再点一次提交');
    } finally { sending = false; ready(); }
  });

  /* 页面里的反馈入口：一行说明加一个按钮 */
  HL.fbCta = (m, q) => `<div class="fb-cta"><span>${esc(q)}</span><button class="btn btn-ghost btn-sm" type="button" data-act="fb-open" data-m="${m}">${icon('chat')}打个分</button></div>`;

  /* 主动问：每种时机只问一次，交过反馈就不问 */
  const nudge = (why, m, msg) => {
    mem.asked = mem.asked || {};
    if (mem.sent || mem.asked[why]) return;
    mem.asked[why] = Date.now(); keep();
    setTimeout(() => HL.toast(msg, { label: '说两句', fn: () => HL.openFeedback(m) }), 3200); // 等打卡、完成的提示先播完
  };
  const snap = () => ({ v: S.visited.length, done: HL.active().every(s => S.visited.includes(s.id)) && HL.active().length > 0,
    water: HL.waterDone ? HL.waterDone() : 0 });
  let last = snap();
  const save = HL.store.save;
  HL.store.save = (...a) => {
    const r = save(...a), now = snap();
    if (now.done && !last.done) nudge('done', 'all', '整条路线都打卡了！花一分钟说说这一路的体验？');
    else if (now.v >= 3 && last.v < 3) nudge('v3', 'tour', '已经走了三站，用起来顺手吗？');
    if (now.water >= 4 && last.water < 4) nudge('water', 'water', '彩池生长游戏走完了，觉得怎么样？');
    last = now;
    return r;
  };
})();
