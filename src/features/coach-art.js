/* 玩法示意图：每种互动一张会循环的小动画，用在互动页「从这里开始」的卡片、「怎么玩」弹层和彩池生长游戏每章的玩法条。
   HL.coachArt(id) 返回 SVG 字符串；HL.coachHand 是共用的手指（指尖在原点），教程引擎 features/coach.js 也用它。
   动画写在 src/styles/coach.css（.dg-*）；系统开了「减少动态效果」时停在属性里写的初始画面，虚线箭头仍能看懂。 */
(() => {
  'use strict';
  const HAND = '<path d="M9 5.1a2.6 2.6 0 0 1 5.2 0v10.2a2.5 2.5 0 0 1 4.5.6 2.5 2.5 0 0 1 4.1 1.1 2.5 2.5 0 0 1 4.2 1.9v6.3c0 5.6-3.7 9.6-9.2 9.6-4.3 0-6.8-1.7-8.8-5L4.2 22.4c-.9-1.5-.4-3.1.8-3.7 1.2-.6 2.4-.2 3.2.9l.8 1.1z" fill="#fffdf6" stroke="#17332d" stroke-width="1.7" stroke-linejoin="round"/><path d="M14.2 15.3v3.6M18.7 16v3.2M22.8 17.4v2.4" stroke="#17332d" stroke-width="1.5" stroke-linecap="round" fill="none"/>';
  HL.coachHand = HAND;
  const hand = (x, y) => `<g class="dg-hand" transform="translate(${x} ${y})"><circle class="dg-tap" r="9"/><g transform="translate(-9.8 -2) scale(.86)">${HAND}</g></g>`;
  const arrow = d => `<path class="dg-arrow" d="${d}"/>`;
  const drop = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-19C-5-9-13-1-13 8a13 13 0 0 0 26 0C13-1 5-9 0-19Z" fill="#62c9ca"/><path d="M-8 9a8 8 0 0 0 5 7" fill="none" stroke="#e8fbf8" stroke-width="2" stroke-linecap="round"/><circle cx="-4" cy="5" r="1.5" fill="#2c5555"/><circle cx="4" cy="5" r="1.5" fill="#2c5555"/></g>`;

  /* 落叶：和棋盘同一套叶形 */
  const LEAF = [
    ['#65783d', 'M8 26C4 10 17 5 29 4c1 14-4 26-17 26Z'],
    ['#b47843', 'm18 3 4 9 8-2-3 8 6 5-11 2-4 8-4-8-11-2 6-5-3-8 8 2Z'],
    ['#a79a42', 'M18 3C6 12 5 23 18 31 31 23 30 12 18 3Z'],
  ];
  const X = c => 22 + c * 30, Y = r => 10 + r * 30;
  const tile = (c, r, k, cls = '') => `<g class="${cls}"><rect x="${X(c)}" y="${Y(r)}" width="26" height="26" rx="6" fill="#f3e8cb" stroke="#d9cba3"/><path transform="translate(${X(c) + 3.5} ${Y(r) + 3.5}) scale(.53)" d="${LEAF[k][1]}" fill="${LEAF[k][0]}" stroke="#fff8dd" stroke-width="1.4"/></g>`;

  const ART = {
    flow: () => `<g class="dg-loop">
        ${[[0, 0, 2], [1, 0, 0], [2, 0, 1], [3, 0, 2], [0, 1, 0], [1, 1, 0], [3, 1, 2], [0, 2, 1], [1, 2, 2], [3, 2, 1]].map(a => tile(...a)).join('')}
        ${tile(2, 2, 0, 'f-up')}${tile(2, 1, 1, 'f-down')}
        <g class="f-wet" opacity="0">${[0, 1, 2].map(c => `<rect x="${X(c)}" y="${Y(1)}" width="26" height="26" rx="6" fill="#7fc9c4"/><path d="M${X(c) + 5} ${Y(1) + 11}q4-4 8 0t8 0M${X(c) + 5} ${Y(1) + 17}q4-4 8 0t8 0" fill="none" stroke="#eafaf7" stroke-width="2" stroke-linecap="round"/>`).join('')}</g>
        ${arrow('M117 58q11 13 0 26m0 0 1-7m-1 7 7-2')}${hand(95, 55)}</g>`,

    dissolution: () => `<g class="dg-loop">
        <path d="M0 70 22 62l26 6 24-9 30 8 26-7 32 8v44H0Z" fill="#d9cdb0"/><path d="M0 84q40-9 80 0t80 0M0 98q40-8 80 0t80 0" fill="none" stroke="#c0b18c" stroke-width="2"/>
        <g class="d-gold" opacity="0" fill="#d2a23c"><circle cx="38" cy="72" r="2.6"/><circle cx="54" cy="78" r="2.2"/><circle cx="66" cy="70" r="2.8"/><circle cx="46" cy="84" r="2"/></g>
        ${drop(52, 46, 1.15)}<g class="d-bub" opacity="0" fill="#f2fffb"><circle cx="46" cy="60" r="2"/><circle cx="57" cy="62" r="1.6"/><circle cx="52" cy="40" r="1.5"/></g>
        ${arrow('M104 26Q86 14 72 32m0 0 1-8m-1 8 8-2')}
        <g class="d-gas"><path d="M112 46c-9-1-9-13 0-14 0-11 14-13 19-5 8-5 18 2 15 10 9 5 3 16-5 14-7 3-21 2-29-5Z" fill="#cfe2d6" stroke="#9dbcab"/><text x="128" y="44" text-anchor="middle" font-size="11" font-weight="700" fill="#3c5a50">CO₂</text></g>
        ${hand(126, 50)}</g>`,

    emergence: () => `<g class="dg-loop">
        ${[10, 57, 104].map(x => `<rect x="${x}" y="30" width="46" height="46" rx="8" fill="#e6dbbd" stroke="#cdbf98"/><path d="M${x + 6} 40h34M${x + 6} 66h34" stroke="#d3c6a2" stroke-width="2" fill="none"/>`).join('')}
        <g fill="none" stroke="#7a6c4d" stroke-width="10" stroke-linecap="butt"><path d="M10 53h46M104 53h46"/><g class="e-mid" transform="rotate(90 80 53)"><path d="M57 53h46"/></g></g>
        <path class="e-flow" d="M2 53h154" fill="none" stroke="#4cc3c2" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="160" stroke-dashoffset="112"/>
        <g class="e-out" opacity="0">${drop(147, 92, .7)}</g>
        ${arrow('M66 22q14-12 28 0m0 0-1-8m1 8-8-1')}${hand(80, 56)}</g>`,

    deposition: () => `<g class="dg-loop">
        <path d="M0 30q30-8 60 2 22 10 40 22t60 14v44H0Z" fill="#e3ead6"/>
        <ellipse cx="44" cy="46" rx="36" ry="15" fill="#efe2bd"/><ellipse cx="44" cy="45" rx="29" ry="10.5" fill="#62c9ca"/>
        <ellipse class="p-ring" cx="112" cy="84" rx="38" ry="16" fill="none" stroke="#12666d" stroke-width="1.8" stroke-dasharray="5 5"/>
        <g class="p-new" opacity="0"><ellipse cx="112" cy="84" rx="38" ry="16" fill="#efe2bd"/><ellipse cx="112" cy="83" rx="31" ry="11.5" fill="#62c9ca"/><path d="M98 82q7-4 14 0t14 0" fill="none" stroke="#eafaf7" stroke-width="2" stroke-linecap="round"/></g>
        ${arrow('M64 28Q98 30 108 58m0 0-7-5m7 5 2-9')}
        <g class="p-drop">${drop(44, 32, .95)}</g>${hand(46, 36)}</g>`,

    lab: () => `<g class="dg-loop">
        <path d="M70 0q4 8-2 16h22q-6-8-2-16Z" fill="#8fd6d3"/>
        <ellipse cx="80" cy="36" rx="58" ry="21" fill="#efe2bd" stroke="#dccb9b"/><ellipse cx="80" cy="36" rx="50" ry="16" fill="#e2d3a5"/>
        <g class="l-water"><ellipse cx="80" cy="36" rx="50" ry="16" fill="#4cbcbf"/><path d="M52 33q8-4 16 0t16 0M72 42q8-4 16 0t16 0" fill="none" stroke="#d8f5f1" stroke-width="2" stroke-linecap="round"/></g>
        <text x="20" y="80" font-size="10.5" font-weight="600" fill="#17332d">来水</text>
        <rect x="46" y="74" width="94" height="6" rx="3" fill="#cfdad3"/><rect class="l-fill" x="46" y="74" width="80" height="6" rx="3" fill="#12666d"/>
        ${arrow('M112 66H74m0 0 6-5m-6 5 6 5')}
        <circle class="l-knob" cx="126" cy="77" r="8" fill="#fff" stroke="#12666d" stroke-width="2.4"/>${hand(126, 79)}</g>`,

    bank: () => `<g class="dg-loop">
        <g class="b-wave" fill="none" stroke="#4cc3c2" stroke-width="3" stroke-linecap="round"><path d="M42 36q-7 11 0 22M32 29q-12 18 0 36M118 36q7 11 0 22M128 29q12 18 0 36"/></g>
        <rect x="52" y="5" width="56" height="102" rx="10" fill="#17332d"/><rect x="56" y="11" width="48" height="90" rx="6" fill="#f6f1e2"/>
        <circle cx="80" cy="42" r="17" fill="none" stroke="#d8cfb4" stroke-width="6"/><circle class="b-ring" cx="80" cy="42" r="17" fill="none" stroke="#12666d" stroke-width="6" stroke-dasharray="107" stroke-dashoffset="70" transform="rotate(-90 80 42)"/>
        <path d="M80 35v14M75 39v6M85 39v6" stroke="#12666d" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="80" cy="82" r="11" fill="#fff" stroke="#b4553f" stroke-width="2.4"/><circle class="b-dot" cx="80" cy="82" r="6" fill="#b4553f"/>${hand(81, 84)}</g>`,

    discover: () => `<g class="dg-loop">
        <path d="M14 18h132v82H14Z" fill="#8a6a45"/><path d="M18 14h62v82H18Z" fill="#f8f2df"/><path d="M80 14h62v82H80Z" fill="#fbf6e6"/>
        <path d="M26 28h36M26 38h44M26 48h40M26 58h44M26 68h30" stroke="#cfc4a4" stroke-width="3" stroke-linecap="round"/>
        <rect x="88" y="24" width="46" height="36" rx="2" fill="#a9d5cf"/><path d="m88 60 14-17 9 9 8-12 15 20Z" fill="#4d7a68"/>
        <g class="k-pin" opacity="0"><path d="M119 41 108 73" stroke="#b4553f" stroke-width="2"/><circle cx="119" cy="41" r="4" fill="#b4553f" stroke="#fff" stroke-width="1.5"/><rect x="90" y="70" width="42" height="15" rx="3" fill="#17332d"/><text x="111" y="81" text-anchor="middle" font-size="9.5" fill="#fff6d9">看线索</text></g>
        <g class="k-leaf"><path d="M80 14h62v82H80Z" fill="#f4ebcf" stroke="#dccfaa"/><path d="M92 34h38M92 46h30M92 58h36" stroke="#cfc4a4" stroke-width="3" stroke-linecap="round"/></g>
        <path d="M80 14v82" stroke="#d8cba8" stroke-width="1.5"/>
        ${arrow('M126 106H54m0 0 6-4m-6 4 6 4')}${hand(130, 78)}</g>`,

    species: () => `<g class="dg-loop">
        ${arrow('M47 52h12m0 0-4-4m4 4-4 4M99 52h12m0 0-4-4m4 4-4 4')}
        <g class="s-1"><circle cx="26" cy="52" r="18" fill="#f6efd9" stroke="#b4553f" stroke-width="2.4"/><circle cx="26" cy="52" r="14" fill="none" stroke="#b4553f"/><path d="m16 58 7-11 4 5 3-4 6 10Z" fill="#b4553f"/></g>
        <g class="s-2"><circle cx="79" cy="52" r="18" fill="#e3ead6"/><path d="M79 37c8 4 10 10 10 16 0 7-5 12-10 14-5-2-10-7-10-14 0-6 2-12 10-16Z" fill="#8a6038"/><path d="M71 49q8 6 16 0M69 56q10 6 20 0M73 43q6 4 12 0M73 62q6 4 12 0" fill="none" stroke="#e7c893" stroke-width="1.6"/></g>
        <g><path d="M134 32 151 42V62L134 72 117 62V42Z" fill="#c3ccc6" stroke="#9aa8a0" stroke-width="2"/><g class="s-on" opacity="0"><path d="M134 32 151 42V62L134 72 117 62V42Z" fill="#12666d" stroke="#d7ae52" stroke-width="3"/></g>
          <path d="M124 57c3-9 8-12 13-12 2-4 7-4 8 0l3 2-3 1c0 8-6 12-12 12l-6 5Z" fill="#fbf6e6"/></g>
        <g class="s-star" opacity="0" fill="#e2b34b"><path d="m113 30 2 4 4 2-4 2-2 4-2-4-4-2 4-2ZM152 24l1.500 3 3 1.500-3 1.500-1.500 3-1.500-3-3-1.500 3-1.500Z"/></g>
        <g font-size="10" font-weight="600" fill="#4a625b" text-anchor="middle"><text x="26" y="88">打卡</text><text x="79" y="88">找线索</text><text x="134" y="88">点亮</text></g>${hand(134, 58)}</g>`,
  };
  HL.coachArt = (id, cls = '') => `<svg class="dg dg-${id} ${cls}" viewBox="0 0 160 112" aria-hidden="true">${ART[id] ? ART[id]() : ''}</svg>`;
})();
