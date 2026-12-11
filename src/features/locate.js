/* 真实定位：到站打卡要核对手机定位，地图上显示「我的位置」。
   浏览器给的是 WGS-84，景点坐标是 GCJ-02（腾讯地图用的），这里先换算再算距离。
   只在游客点「开启定位」「到站打卡」「我的位置」时才向浏览器要定位权限；授权过的下次打开自动接着定位。位置只在手机上算距离，不上传。
   打卡规则：离景点 RADIUS 米以内（再加上定位精度，最多加 ACC_CAP 米）才算到站。撤回打卡不受限制。
   地址带 ?demo（汇报页嵌入的演示存档）时不核验，方便在会议室里演示。
   对外：HL.loc = { state, pos, acc, at, start(), near(), distTo(id), gate(id), want(id, run) }，状态变了会调 HL.locChanged()。 */
(() => {
  'use strict';
  const { S, idx, data: D } = HL;
  const RADIUS = 200, ACC_CAP = 150, FRESH = 2 * 60 * 1000; // 米、米、毫秒：两分钟内的定位才算数
  const KEY = 'huanglong.v3.loc';
  const DEMO = new URLSearchParams(location.search).has('demo');
  const CHECK = false; // 到站打卡是否核对定位。试用期暂时关闭，任何地方都能打卡；改回 true 即恢复

  /* ---------- WGS-84 → GCJ-02（国测局坐标，公开的通用近似算法） ---------- */
  const A = 6378245, EE = 0.00669342162296594323;
  const tLat = (x, y) => -100 + 2 * x + 3 * y + .2 * y * y + .1 * x * y + .2 * Math.sqrt(Math.abs(x)) + (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3
    + (20 * Math.sin(y * Math.PI) + 40 * Math.sin(y / 3 * Math.PI)) * 2 / 3 + (160 * Math.sin(y / 12 * Math.PI) + 320 * Math.sin(y * Math.PI / 30)) * 2 / 3;
  const tLng = (x, y) => 300 + x + 2 * y + .1 * x * x + .1 * x * y + .1 * Math.sqrt(Math.abs(x)) + (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3
    + (20 * Math.sin(x * Math.PI) + 40 * Math.sin(x / 3 * Math.PI)) * 2 / 3 + (150 * Math.sin(x / 12 * Math.PI) + 300 * Math.sin(x / 30 * Math.PI)) * 2 / 3;
  function toGcj(lng, lat) {
    let dLat = tLat(lng - 105, lat - 35), dLng = tLng(lng - 105, lat - 35);
    const r = lat / 180 * Math.PI, m = 1 - EE * Math.sin(r) ** 2, s = Math.sqrt(m);
    dLat = dLat * 180 / ((A * (1 - EE)) / (m * s) * Math.PI); dLng = dLng * 180 / (A / s * Math.cos(r) * Math.PI);
    return [lng + dLng, lat + dLat];
  }
  /* 两点距离（米），坐标 [经度, 纬度] */
  const meters = (a, b) => {
    const R = 6371000, r = Math.PI / 180, dLat = (b[1] - a[1]) * r, dLng = (b[0] - a[0]) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };

  const L = HL.loc = { state: 'off', pos: null, acc: 0, at: 0, demo: DEMO, RADIUS, CHECK };
  let watch = null, pending = null;
  const changed = () => { if (HL.locChanged) HL.locChanged(); };
  const fresh = () => !!L.pos && Date.now() - L.at < FRESH;

  L.start = () => {
    if (watch !== null || !navigator.geolocation) { if (!navigator.geolocation) { L.state = 'error'; changed(); } return; }
    L.state = 'asking'; changed();
    watch = navigator.geolocation.watchPosition(p => {
      L.pos = toGcj(p.coords.longitude, p.coords.latitude); L.acc = Math.round(p.coords.accuracy || 0); L.at = Date.now(); L.state = 'on';
      try { localStorage.setItem(KEY, 'on'); } catch (e) { /* 存不了就下次再问 */ }
      if (HL.realMap && HL.realMap.setMe) HL.realMap.setMe(L.pos, L.acc);
      changed();
      if (pending) { const p2 = pending; pending = null; p2(); }
    }, err => {
      L.state = err.code === 1 ? 'denied' : 'error'; changed();
      if (err.code === 1) { navigator.geolocation.clearWatch(watch); watch = null; try { localStorage.removeItem(KEY); } catch (e) { /* 忽略 */ } }
      if (pending) { pending = null; L.explain({ ok: false, reason: L.state }); }
    }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });
  };

  L.distTo = id => (L.pos ? Math.round(meters(L.pos, idx.station[id].loc)) : null);
  /* 离得最近的景点 */
  L.near = () => {
    if (!L.pos) return null;
    let best = null;
    for (const s of D.stations) { const d = meters(L.pos, s.loc); if (!best || d < best.d) best = { s, d: Math.round(d) }; }
    return best;
  };
  const allow = () => RADIUS + Math.min(L.acc || 0, ACC_CAP);
  /* 能不能在这一站打卡 */
  L.gate = id => {
    if (DEMO || !CHECK) return { ok: true };
    if (L.state === 'denied') return { ok: false, reason: 'denied' };
    if (!fresh()) return { ok: false, reason: 'nopos' };
    const d = L.distTo(id);
    return d <= allow() ? { ok: true, d } : { ok: false, reason: 'far', d, id };
  };
  L.explain = (g, id) => {
    if (HL.track) HL.track('blocked', g.reason + (id ? ':' + id : '')); // 打卡被拦下的次数，用来调到站范围
    const name = id ? idx.station[id].name : '这一站';
    if (g.reason === 'far') HL.toast(`你离「${name}」还有约 ${g.d >= 1000 ? (g.d / 1000).toFixed(1) + ' 公里' : g.d + ' 米'}，走到附近再打卡`, { label: '看位置', fn: () => HL.ping(L.pos) });
    else if (g.reason === 'denied') HL.toast('没有定位权限，打卡要核对位置：请在浏览器或系统设置里允许这个网页使用定位');
    else HL.toast('还没拿到定位，请到开阔处再试一次；手机的定位服务要打开');
  };
  /* 打卡前调用：通过就执行 run；还没定位就先定位，拿到位置后自动再判断一次 */
  L.want = (id, run) => {
    const g = L.gate(id);
    if (g.ok) { run(); return; }
    if (g.reason === 'nopos' && L.state !== 'denied') {
      pending = () => { const g2 = L.gate(id); if (g2.ok) run(); else L.explain(g2, id); };
      HL.toast('正在定位，确认你在这一站附近…');
      L.start();
      return;
    }
    L.explain(g, id);
  };

  HL.act('loc-start', () => { L.start(); if (L.pos) HL.ping(L.pos); });
  HL.act('loc-me', () => { if (L.pos) HL.ping(L.pos); else { pending = () => HL.ping(L.pos); L.start(); } });
  HL.act('loc-go', () => { const n = L.near(); if (n) HL.selectStation(n.s.id); });

  /* 游览页面板里的一行定位状态，放在打卡按钮上面 */
  HL.locLine = s => {
    if (DEMO || !CHECK) return '';
    const d = L.distTo(s.id), n = L.near();
    if (L.state === 'off') return `<div class="loc-line"><span>到站打卡会核对手机定位</span><button class="btn btn-ghost btn-sm" type="button" data-act="loc-start">${HL.icon('pin')}开启定位</button></div>`;
    if (L.state === 'asking' && !L.pos) return '<div class="loc-line is-wait"><span>正在定位…</span></div>';
    if (L.state === 'denied') return '<div class="loc-line is-bad"><span>没有定位权限，打卡前请在浏览器设置里允许定位</span></div>';
    if (!L.pos) return `<div class="loc-line is-bad"><span>暂时拿不到定位，到开阔处再试</span><button class="btn btn-ghost btn-sm" type="button" data-act="loc-start">重试</button></div>`;
    const ok = d <= allow(), far = d >= 1000 ? (d / 1000).toFixed(1) + ' 公里' : d + ' 米';
    const other = !ok && n && n.s.id !== s.id && n.d <= allow() ? `<button class="btn btn-ghost btn-sm" type="button" data-act="loc-go">你在「${HL.esc(n.s.name)}」附近</button>` : '';
    return `<div class="loc-line ${ok ? 'is-ok' : 'is-far'}"><span>${ok ? `你就在这一站附近（约 ${far}），可以打卡` : `离这一站约 ${far}，走到附近才能打卡`}</span>${other}</div>`;
  };

  /* 授权过的，打开页面就接着定位（不会再弹窗） */
  try {
    if (!DEMO && localStorage.getItem(KEY) === 'on' && navigator.permissions) navigator.permissions.query({ name: 'geolocation' }).then(p => { if (p.state === 'granted') L.start(); }).catch(() => {});
  } catch (e) { /* 忽略 */ }
})();
