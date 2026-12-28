/* 听见黄龙 · 山鸟图鉴：声纹栈道五只鸟之外，另外介绍七种（互动页第三本手册，和栈道手册、声景手册并存）。数据见 data/atlas.js。
   翻页引擎和拼贴零件在 features/handbook.js，页内排版沿用栈道手册：每只第一页是抠好的实拍，署名、拍摄地和时间写在下面；第二页是「它的生活」。周边插画用在封面拼贴（tools/atlas-cover.py）、碰一碰动画和收到的卡片上。
   鸟页右边是一排竖的书签，一种鸟一枚，点一下直接翻过去；目录每一行右端的页码签和书签同色、同高。

   周边芯片：每张卡片背后贴一枚芯片，网址是 …/?card=<鸟的 id>&via=nfc。碰一碰先播动画（features/tapintro.js），
   然后翻到这只鸟：图鉴里的七种翻图鉴，并把卡片收进那一页；另外四只（s1 / s3 / s4 / s5）翻栈道手册「它的生活」那一页。
   手里有卡片不等于到过现场，所以不打卡、不点亮生灵徽章，也不算贴进栈道手册。
   进度存在 S.sound：cards 收到的卡片和时间 / page3 翻到第几页。
   对外：HL.atlasRender()（互动页调用）、HL.openAtlas(id)、HL.cardArrive(id, via)、HL.cardFromUrl()、HL.cardList()（写芯片的工具页用，按两套周边分组）。 */
(() => {
  'use strict';
  const { $, esc, icon, S } = HL;
  const D = HL.data.atlas, B = HL.data.birds;
  const save = () => HL.store.save();
  const bird = id => D.birds.find(b => b.id === id), stop = id => B.stops.find(s => s.id === id);
  const { tape, strip, forest } = HL.pc;

  /* 一张卡片：图鉴里的鸟和栈道手册里的鸟统一成同一种格式 */
  const card = id => {
    const b = bird(id), s = stop(id);
    return b ? { id, name: b.name, latin: b.latin, photo: b.photo.img, img: b.img, focus: b.focus || [.5, .5, .7] }
      : s && D.art[id] ? { id, name: s.bird, latin: s.latin, photo: `assets/sound/bird-${id}.webp`, img: D.art[id].img, focus: [.5, .5, .7], guide: true } : null;
  };
  HL.cardList = () => D.sets.map(st => ({ ...st, cards: st.cards.map(card) }));
  const N = D.birds.length, gotN = () => D.birds.filter(b => S.sound.cards[b.id]).length;
  const pageOf = id => 2 + D.birds.findIndex(b => b.id === id) * 2; // 封面、目录之后，每只两页

  /* ---------- 页 ---------- */
  const CHAPTERS = [['list', '目录'], ['birds', '七种山鸟'], ['src', '出处']];
  function pages() {
    const P = [], n = gotN();
    const add = (ch, cls, html) => P.push({ ch, cls, html });
    const run = t => `<header class="hb-run"><span>${esc(t)}</span><span class="hb-pn"></span></header>`;

    /* 右边一排书签：now 是正翻着的那只 */
    const marks = now => `<nav class="at-marks" aria-label="翻到哪种鸟">${D.birds.map(b => `<button type="button" data-act="atlas-go" data-id="${esc(b.id)}" style="--c:${b.tone}"${b.id === now ? ' aria-current="page"' : ''}><span>${esc(b.name)}</span></button>`).join('')}</nav>`;

    add('', 'hb-cover is-atlas', `
      <img class="at-cover" src="assets/atlas/cover.webp" alt="剪纸拼贴：金雕、红腹锦鸡、蓝马鸡、黑冠山雀、绿尾虹雉、灰头鸫和黑颈鹤，背景是撕纸的雪山、林石和湿地" draggable="false">
      <div class="at-title"><small>BIRDS OF HUANGLONG</small><h3>山鸟图鉴</h3><p>${n ? `七种山鸟，收到 ${n} 张卡片` : '栈道之外，再认识七种'}</p></div>
      <span class="hb-hint">从右边往左拖，翻开 ←</span>`);

    add('list', 'at-toc', `${run('目录')}
      <h4>林间到雪线，七种山鸟</h4>
      <div class="at-list">${D.birds.map(b => `<button type="button" data-act="atlas-go" data-id="${esc(b.id)}" style="--c:${b.tone}">
        <span class="at-th"><img src="${esc(b.photo.img)}" alt="" loading="lazy" draggable="false"></span>
        <span class="at-nm"><b>${esc(b.name)}</b><small>${esc(b.zone)}</small></span>
        ${S.sound.cards[b.id] ? '<i>收下</i>' : ''}<em>${pageOf(b.id)}</em></button>`).join('')}</div>`);

    for (const b of D.birds) {
      const got = S.sound.cards[b.id];
      add('birds', 'at-bird has-marks', `${run(b.name)}${marks(b.id)}
        <div class="bd-stage at-stage" style="--c:${b.tone}"><img class="pc-cut" src="${esc(b.photo.img)}" alt="${esc(b.name)}实拍" draggable="false"><i class="bd-blob"></i>
          ${got ? `<span class="at-card" title="收到的卡片">${tape()}<img src="${esc(b.img)}" alt="收到的${esc(b.name)}卡片" draggable="false"><i>收下</i></span>` : ''}</div>
        <a class="at-credit" href="${esc(HL.safeUrl(b.photo.page))}" target="_blank" rel="noopener noreferrer">${esc(b.photo.date)}摄于${esc(b.photo.place)} · ${esc(b.photo.author)} · ${esc(b.photo.license)}</a>
        <div class="bd-name"><small>${esc(b.pinyin)}</small><h4>${esc(b.name)}</h4><i>${esc(b.latin)} · ${esc(b.en)}</i>${b.protect ? strip(b.protect, 'is-red bd-protect') : ''}</div>
        <p class="hb-quote at-line">${esc(b.line)}</p>
        <div class="at-where"><b>栖息与活动</b><p>${esc(b.range)}</p></div>
        <p class="hb-small at-tip">${icon('zoom')}<span>${esc(b.tip)}</span></p>`);
      add('birds', 'hb-life at-life has-marks', `${run(b.name)}${marks(b.id)}
        <div class="lf-head"><img class="pc-cut lf-cut" src="${esc(b.photo.img)}" alt="" draggable="false"><div><h4>它的生活</h4><div class="swatch">${b.colors.map(c => `<span style="background:${c}"></span>`).join('')}</div></div></div>
        <p class="hb-p">${esc(b.look)}</p>
        ${b.alt ? `<div class="alt" role="img" aria-label="常见海拔 ${b.alt[0]} 到 ${b.alt[1]} 米，声纹栈道在 ${B.trail.altitude} 米"><i class="alt-band" style="left:${b.alt[0] / 55}%;width:${(b.alt[1] - b.alt[0]) / 55}%"></i><i class="alt-here" style="left:${B.trail.altitude / 55}%"></i>
          <span class="at-lo" style="left:${b.alt[0] / 55}%">${b.alt[0]} 米</span><span class="at-hi" style="left:${b.alt[1] / 55}%">${b.alt[1]} 米</span><span class="alt-t" style="left:${B.trail.altitude / 55}%">栈道</span></div>` : ''}
        <dl class="lf">
          <dt>量</dt><dd>${b.size.map(([k, v]) => `${esc(k)} ${esc(v)}`).join('<br>')}</dd>
          <dt>住</dt><dd>${esc(b.habitat)}</dd><dt>吃</dt><dd>${esc(b.food)}</dd><dt>行</dt><dd>${esc(b.habit)}</dd>
          ${b.breed ? `<dt>育</dt><dd>${esc(b.breed)}</dd>` : ''}</dl>
        <p class="hb-small at-fam">${esc(b.family)}</p>
        ${b.species ? `<button class="hb-link" type="button" data-act="species" data-id="${esc(b.species)}">${icon('stamp')}看它的生灵徽章</button>` : ''}`);
    }

    add('src', 'at-src', `${run('出处')}<h4>这些内容从哪来</h4>
      <p class="hb-p">${esc(D.credit)}</p>
      <ul>${D.birds.map(b => `<li><b>${esc(b.name)}</b>${[...b.sources, ['照片原页', b.photo.page]].map(([t, u]) => `<a href="${esc(HL.safeUrl(u))}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`).join('、')}</li>`).join('')}</ul>
      <p class="hb-small">遇见野生动物，站住别追，不投喂，不用叫声去引它。</p>`);
    add('', 'hb-back is-atlas', `<span>黄龙伴游 · 山鸟图鉴</span>${forest()}`);
    return P;
  }

  const book = HL.Handbook.create({
    name: 'atlas', label: '山鸟图鉴', chapters: CHAPTERS, pages,
    getPage: () => S.sound.page3, setPage: i => { S.sound.page3 = i; save(); },
  });
  HL.atlasRender = () => {
    const host = $('#sound-book'); if (!host) return;
    book.render(host);
    const cnt = $('#play-sound-count'); if (cnt) cnt.textContent = gotN() ? `收到 ${gotN()} / ${N} 张卡片` : `${N} 种鸟`;
  };
  /* 翻开图鉴；给了 id 就直接停在那只鸟 */
  HL.openAtlas = id => {
    if (id && bird(id)) { S.sound.page3 = pageOf(id); save(); }
    HL.openBook('atlas');
  };
  HL.act('atlas-go', el => {
    const id = el.dataset.id;
    if (bird(id)) book.goTo(pageOf(id)); else HL.openGuideBird(id);
  });

  /* ---------- 周边芯片 ---------- */
  HL.cardArrive = async (id, via) => {
    const c = card(id); if (!c) return;
    HL.closeSheet();
    const first = !S.sound.cards[id];
    if (first) { S.sound.cards[id] = new Date().toISOString(); save(); }
    if (c.guide) HL.openGuideBird(id, true); else HL.openAtlas(id); // 先把下面那一页翻好，动画退场时直接露出来
    const b = bird(id);
    await HL.tapIntro({ via, book: c.guide ? '栈道手册' : '山鸟图鉴', title: c.name, latin: c.latin, place: b ? b.zone : '', art: c.img, focus: c.focus, collage: id, seal: '收下', ...(b ? { no: gotN(), total: N } : {}) });
    if (first && b) HL.toast(gotN() === N ? '七张山鸟卡片收齐了' : `「${c.name}」收进山鸟图鉴，${gotN()} / ${N} 张`, { label: '看目录', fn: () => { S.sound.page3 = 1; HL.openAtlas(); } });
  };
  HL.cardFromUrl = () => {
    const params = new URLSearchParams(location.search), id = params.get('card'), via = params.get('via');
    if (!id || !card(id)) return;
    params.delete('card'); params.delete('via');
    history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '') + location.hash);
    HL.cardArrive(id, via);
  };
})();
