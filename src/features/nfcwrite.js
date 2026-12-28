/* 写 NFC 芯片的工具页：网址带 ?nfc=write 时打开（不在页面上放入口，给布置现场的人用）。
   用安卓手机的 Chrome 打开线上网址，点某个点位的「写入」，把空白芯片贴到手机背面就写好了（Web NFC，只有安卓 Chrome 支持，必须是 https）。
   每个芯片写一条网址记录：…/?rec=采集点&via=nfc（声景手册）、…/?tag=s1&via=nfc（栈道手册，彩池动画）
   或 …/?tag=s1&via=nfc&fx=points（栈道手册，点云动画；另起一批芯片，两种并存）。
   周边卡片（小鸟套、书签套）写 …/?card=<鸟>&via=nfc，见 features/atlas.js。
   覆盖写过的芯片：安卓系统读到带网址的芯片会自己打开网址。只有网页正在扫描（NDEFReader.scan）时，芯片才归网页管，
   所以这一页开着就一直扫描（guard），关掉才放开：贴早了、写完没拿开，都不会跳走。write() 本来就是整片覆盖，不用先清空。
   iPhone 不能用网页写，只能读：可以复制网址，用 NFC Tools 之类的 App 写。这里不提供「锁定芯片」，锁定不可撤销，要锁请在 App 里做。 */
(() => {
  'use strict';
  const { $, esc, icon } = HL;
  /* 三星浏览器有 NDEFReader，也会说扫描成功，实际收不到芯片，一贴就被系统打开，所以不算能写 */
  const samsung = /SamsungBrowser/i.test(navigator.userAgent), can = 'NDEFReader' in window && !samsung;
  /* 用 Chrome 重新打开这一页（安卓的 intent 链接；没装 Chrome 就去应用商店） */
  const inChrome = () => `intent://${location.host}${location.pathname}?nfc=write#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent('https://play.google.com/store/apps/details?id=com.android.chrome')};end`;
  const base = () => location.origin + location.pathname;
  const urlFor = (key, id, fx) => `${base()}?${key}=${id}&via=nfc${fx ? `&fx=${fx}` : ''}`;

  function points() {
    const TG = HL.data.sounds.targets, K = HL.data.sounds.kinds, ST = HL.data.birds.stops;
    const place = t => t.place || HL.idx.station[t.station].name;
    return [
      { group: '声景手册 · 采集点', items: TG.map((t, i) => ({ key: 'rec', id: t.id, no: i + 1, title: t.title, place: place(t), color: K.find(k => k.id === t.kind).color })) },
      { group: '栈道手册 · 声音驿站（彩池动画）', items: ST.map(s => ({ key: 'tag', id: s.id, no: s.no, title: s.bird, place: s.place, color: '#2e5d4b' })) },
      { group: '栈道手册 · 声音驿站（点云动画）', items: ST.map(s => ({ key: 'tag', id: s.id, fx: 'points', no: s.no, title: s.bird, place: s.place, color: '#12161a' })) },
      ...HL.cardList().map(st => ({ group: `周边 · ${st.name}`, items: st.cards.map((c, i) => ({ key: 'card', id: c.id, no: i + 1, title: c.name, place: c.latin, color: '#b43a2a' })) })),
    ];
  }

  let ctrl = null;                 // 正在进行的一次写入
  const stop = () => { if (ctrl) { ctrl.abort(); ctrl = null; } };

  /* 一直占着 NFC：贴上来的芯片只交给这一页，系统不会去打开里面的网址 */
  let guard = null, heard = false, left = false, wrote = null;  // heard：真的读到过芯片；left：页面被切走过
  // wrote：刚写好的 { 网址, 那一条的提示 }，下次读到同样的网址就算核对过
  const release = () => { if (guard) { guard.abort(); guard = null; } wrote = null; heard = false; };
  const tell = (ok, html) => { const s = $('#nfcGuard'); if (s) { s.className = 'nfc-state ' + (ok ? 'is-ok' : 'is-no'); s.innerHTML = `${icon(ok ? 'check' : 'info')}<span>${html}</span>`; } };
  const ready = () => { heard = true; tell(true, '准备好了，这台手机的芯片归这一页管。写过的芯片直接点「写入」就能覆盖。'); };
  const OTHER = '改用 NFC Tools 这个 App：点下面的「复制」，在 App 里选「写」→「添加记录」→「网址」，粘贴后写入，会直接覆盖。';
  function parse(message) {
    const rec = message.records.find(x => x.recordType === 'url' || x.recordType === 'absolute-url');
    const url = rec ? new TextDecoder().decode(rec.data) : '';
    let q = new URLSearchParams(); try { q = new URL(url).searchParams; } catch (e) { /* 空的或不是网址 */ }
    const key = ['rec', 'tag', 'card'].find(k => q.has(k)), id = key && q.get(key), fx = q.get('fx') || undefined;
    return { url, p: points().flatMap(g => g.items).find(x => x.key === key && x.id === id && x.fx === fx) };
  }
  async function hold() {
    if (guard) return true;
    const g = guard = new AbortController();
    try {
      const reader = new NDEFReader();
      reader.onreading = e => {
        if (!heard) ready();
        if (ctrl) return; // 正在写，这次读到的是旧内容，不用显示
        const msg = $('#nfcRead'); if (!msg) return;
        const { url, p } = parse(e.message), same = wrote && url === wrote.url;
        if (wrote) wrote.msg.textContent = same ? '已写入，核对无误' : '已写入（刚贴的是另一张芯片）';
        msg.className = 'nfc-msg ' + (p ? 'is-ok' : 'is-err');
        msg.textContent = !url ? '这张芯片是空的，或者里面没有网址，可以直接写。' : `${same ? '核对无误，' : ''}这张芯片现在是：${p ? `${p.title}（${p.place}）${p.fx ? '，点云动画' : ''}` : url}`;
      };
      await reader.scan({ signal: g.signal });
      if (!heard) tell(false, '先拿一张芯片贴一下试读。下面显示出内容，才算准备好；要是手机跳走了，说明这个浏览器管不住芯片。');
      return true;
    } catch (e) {
      if (guard === g) guard = null;
      if (e.name !== 'AbortError') tell(false, e.name === 'NotAllowedError' ? '没有 NFC 权限。点地址栏左边的图标，把 NFC 改成允许，再刷新这一页。' : '手机的 NFC 没打开，或者这台手机不支持。打开 NFC 后刷新这一页。');
      return false;
    }
  }

  function open() {
    const prod = location.protocol === 'https:';
    HL.openSheet({
      title: '写入 NFC 芯片', cls: 'nfc-sheet',
      body: `
        <p class="nfc-state ${can ? 'is-ok' : 'is-no'}">${icon(can ? 'check' : 'info')}${can
          ? '这台手机可以直接写。先点「写入」，再把芯片贴到手机背面摄像头下方，看到「已写入」再拿开。'
          : samsung ? '现在用的是三星浏览器，它写不了芯片，一贴上去手机就会打开旧网址。换成 Chrome 就可以写。'
          : '这个浏览器不能写芯片。请用安卓手机的 Chrome 打开这个网址；也可以点「复制」，用 NFC Tools 之类的 App 写入。'}</p>
        ${samsung ? `<a class="btn btn-primary nfc-read" href="${esc(inChrome())}">用 Chrome 打开这一页</a>` : ''}
        ${prod ? '' : `<p class="nfc-state is-no">${icon('info')}现在是本地地址（${esc(location.host)}），写进去的网址别人打不开。正式布置请在线上网址打开本页。</p>`}
        <p class="nfc-base">写入的网址前缀：<code>${esc(base())}</code></p>
        ${can ? `<p class="nfc-state is-no" id="nfcGuard">${icon('info')}<span>先别贴芯片。点一下下面的「准备好 NFC」，否则写过的芯片一贴上来，手机会直接打开里面的网址。</span></p>
          <button class="btn btn-ghost nfc-read" type="button" data-act="nfc-read">${icon('zoom')}准备好 NFC，贴一张看看写了什么</button><p class="nfc-msg" id="nfcRead" role="status"></p>` : ''}
        ${points().map(g => `<h3 class="nfc-h">${esc(g.group)}</h3>
          <ul class="nfc-list">${g.items.map(p => `<li style="--k:${p.color}">
            <i class="nfc-no">${p.no}</i>
            <div class="nfc-t"><b>${esc(p.title)}</b><small>${esc(p.place)}</small><code>?${p.key}=${p.id}&amp;via=nfc${p.fx ? `&amp;fx=${p.fx}` : ''}</code><span class="nfc-msg" id="nfc-${p.key}-${p.id}${p.fx ? '-' + p.fx : ''}" role="status"></span></div>
            <div class="nfc-b">
              ${can ? `<button class="btn btn-primary btn-sm" type="button" data-act="nfc-write" data-key="${p.key}" data-id="${p.id}" data-fx="${p.fx || ''}">写入</button>` : ''}
              <button class="btn btn-ghost btn-sm" type="button" data-act="nfc-copy" data-key="${p.key}" data-id="${p.id}" data-fx="${p.fx || ''}">复制</button>
              <button class="btn btn-ghost btn-sm" type="button" data-act="nfc-try" data-key="${p.key}" data-id="${p.id}" data-fx="${p.fx || ''}">预览</button>
            </div></li>`).join('')}</ul>`).join('')}
        <p class="note">一个芯片写一个点位。写之前先把芯片贴在要放的位置旁边编好号，写完拿开再贴一次，会显示「核对无误」，对了再固定。全部写完再关掉这一页。</p>`,
    });
    /* 以前允许过 NFC 的，打开这一页就直接占住，不用再点 */
    if (can && navigator.permissions) navigator.permissions.query({ name: 'nfc' }).then(p => { if (p.state === 'granted' && $('#nfcGuard')) hold(); }).catch(() => { /* 查不了就等用户点 */ });
  }

  HL.act('nfc-write', async el => {
    stop(); wrote = null;
    const { key, id, fx } = el.dataset, msg = $('#nfc-' + key + '-' + id + (fx ? '-' + fx : '')), url = urlFor(key, id, fx);
    document.querySelectorAll('.nfc-list .nfc-msg.is-wait').forEach(m => { m.textContent = ''; m.className = 'nfc-msg'; });
    const say = (t, k) => { msg.textContent = t; msg.className = 'nfc-msg ' + k; };
    say('正在准备 NFC，先别贴…', 'is-wait');
    const me = ctrl = new AbortController(); // 先登记，准备期间读到的旧内容就不显示
    if (!await hold()) { if (ctrl === me) ctrl = null; say('NFC 没准备好，看上面的提示。', 'is-err'); return; }
    if (me.signal.aborted) return;
    const timer = setTimeout(() => me.abort(), 30000);
    say('把芯片贴到手机背面，写过的会直接覆盖…', 'is-wait');
    try {
      for (;;) {
        try { await new NDEFReader().write({ records: [{ recordType: 'url', data: url }] }, { signal: me.signal, overwrite: true }); break; }
        catch (e) { // 没贴稳：接着等，不用重新点
          if (me.signal.aborted || !['NetworkError', 'NotReadableError'].includes(e.name)) throw e;
          say('没贴稳，拿开再贴一次，贴上后别动', 'is-wait'); await new Promise(ok => setTimeout(ok, 350));
        }
      }
      if (!heard) ready();
      wrote = { url, msg }; say('已写入，可以拿开了', 'is-ok');
      try { navigator.vibrate && navigator.vibrate(30); } catch (e) { /* 不支持 */ }
    } catch (e) {
      if (ctrl !== me && me.signal.aborted) return; // 点了别的点位，这次作废
      say(me.signal.aborted ? '超时了，没有碰到芯片。再点一次写入。'
        : e.name === 'NotAllowedError' ? '没有 NFC 权限，或者手机的 NFC 没打开。'
        : e.name === 'NotSupportedError' ? '写不进去：芯片可能被锁定了，锁定的芯片不能改，换一张。'
        : `写入失败：${e.message || e.name}`, 'is-err');
    } finally { clearTimeout(timer); if (ctrl === me) ctrl = null; }
  });

  HL.act('nfc-read', async () => {
    stop(); wrote = null;
    const msg = $('#nfcRead');
    msg.textContent = '正在准备…'; msg.className = 'nfc-msg is-wait';
    if (await hold()) { if (msg.classList.contains('is-wait')) msg.textContent = '把芯片贴到手机背面，这里会显示它写的是什么'; }
    else msg.textContent = '';
  });

  HL.act('nfc-copy', async el => {
    const url = urlFor(el.dataset.key, el.dataset.id, el.dataset.fx);
    try { await navigator.clipboard.writeText(url); HL.toast('已复制网址'); } catch (e) { HL.toast(url); }
  });

  /* 预览：不用芯片，直接播一遍碰一碰的动画 */
  HL.act('nfc-try', el => {
    HL.closeSheet();
    if (el.dataset.key === 'rec') HL.bankArrive(el.dataset.id, 'nfc'); else if (el.dataset.key === 'card') HL.cardArrive(el.dataset.id, 'nfc'); else HL.soundArrive(el.dataset.id, 'nfc', el.dataset.fx);
  });

  /* 正等着芯片，页面却被切走、又从没读到过：多半是系统把芯片抢去打开了，回来时直接给出换法 */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { left = !!guard && !heard; return; }
    if (left && !heard && $('#nfcGuard')) { stop(); tell(false, `刚才是不是贴上芯片就跳走了？这说明手机没把芯片交给这一页，再试也一样。${OTHER}`); }
    left = false;
  });

  const close = HL.closeSheet;
  HL.closeSheet = () => { stop(); release(); close(); };

  HL.nfcFromUrl = () => {
    const params = new URLSearchParams(location.search);
    if (params.get('nfc') !== 'write') return;
    params.delete('nfc');
    history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash);
    open();
  };
  HL.openNfcWriter = open;
})();
