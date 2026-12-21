/* 线上入口。静态文件由 Cloudflare assets 直接返回，这里只处理没有对应文件的请求。

   腾讯地图 Key 用官方「代理服务转发」方案（https://lbs.qq.com/webApi/javascriptGL/glGuide/glKeyDelegate）：
   浏览器加载地图时不带 Key，JSAPI 把需要 Key 的请求发到 /_TMapService/…，由这里补上 Secret 里的 Key 再转给腾讯。
   Key 不在仓库、不在上传的文件里，也不会出现在浏览器的源码和网络请求中。设置方法：
     wrangler secret put TMAP_JS_KEY

   /src/config.local.js：本机开发时是不进仓库、写着 Key 的文件；线上由这里生成，只告诉页面地图和数字人的代理地址，不含 Key。 */

/* 只接受从这些网站发起的地图和数字人请求，防止别人借我们的域名消耗额度 */
const ALLOWED_HOSTS = ['huanglong.nyxal.site', 'huanglong-v3.itsmephrynx.workers.dev', 'localhost', '127.0.0.1']; // 后两个给 wrangler dev 本机调试

/* 与官方 Nginx 示例对应：[路径前缀, 转发目标, Key 参数名, 是否保留前缀之后的路径]
   官方示例里还有 /_TMapService/service → apis.map.qq.com/ws（WebService），这里故意不转发：
   页面没用到服务类库，而来源检查挡不住伪造 Referer 的脚本，开着会让人借域名消耗额度。
   以后要搜地点、查路线，另写带限流的服务端接口，不要把它加回来。 */
const TMAP_ROUTES = [
  ['/_TMapService/checkKey', 'https://apikey.map.qq.com/mkey/index.php/mkey/check', 'key', false],
  ['/_TMapService/oversea', 'https://overseactrl.map.qq.com', 'apikey', true],
];
const TMAP_PING = ['/_TMapService', 'https://pr.map.qq.com/pingd?appid=jsapi_v3', 'key', false];

function fromOurSite(request) {
  const src = request.headers.get('Origin') || request.headers.get('Referer');
  if (!src) return false;
  try { return ALLOWED_HOSTS.includes(new URL(src).hostname); } catch (e) { return false; }
}

async function proxyTmap(request, env, url) {
  const key = String(env.TMAP_JS_KEY || '').trim();
  if (!key) return new Response('map key not configured', { status: 503 });
  if (!fromOurSite(request)) return new Response('forbidden', { status: 403 });
  /* 只认这几条确切路径；/_TMapService/service 等其他子路径一律 404，不会落到统计接口上 */
  const route = url.pathname === TMAP_PING[0] ? TMAP_PING
    : TMAP_ROUTES.find(([prefix]) => url.pathname === prefix || url.pathname.startsWith(prefix + '/'));
  if (!route) return new Response('not found', { status: 404 });
  const [prefix, target, keyName, keepPath] = route;
  const out = new URL(target + (keepPath ? url.pathname.slice(prefix.length) : ''));
  url.searchParams.forEach((v, k) => { if (k !== 'key' && k !== 'apikey') out.searchParams.append(k, v); });
  out.searchParams.set(keyName, key);
  const upstream = await fetch(out.toString(), {
    method: request.method,
    headers: { 'Accept': request.headers.get('Accept') || '*/*', 'User-Agent': request.headers.get('User-Agent') || '' },
    body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
  });
  const headers = new Headers(upstream.headers);
  headers.set('Cache-Control', 'no-store');
  return new Response(upstream.body, { status: upstream.status, headers });
}

/* 数字人云端同源代理（方案来自「黄龙知识库接入_nyxal站点_部署包」）。
   WorkBuddy 云只放行应用登记的发布域名，huanglong.nyxal.site 不在名单里，平台放行前由这里转发：
   页面请求 /cloud/.cloud/…（同源，没有跨域），这里把 Origin 换成登记域名再转给云端。
   只放行页面真正用到的两个接口：知识库检索 kb_search 和大模型流式对话；其他路径一律 404，
   并且只接受从我们网站发起的请求，防止别人借域名调用对方的大模型额度。
   平台正式放行后：把 src/data/guide.js 的 proxy 删掉，再删掉这一段。 */
const CLOUD_UPSTREAM = 'https://huanglong-digital-human.app.workbuddy.host';
const CLOUD_ALLOWED = [
  /^\/\.cloud\/database\/rest\/(?:v1\/)?rpc\/kb_search$/, // SDK 实际请求不带 v1，部署包文档里带
  /^\/\.cloud\/llm\/(?:[\w-]+\/)*chat\/completions$/,
  /^\/api\/ask$/, // 数字人站点的问答接口（服务账号调大模型，带 ?sharecode），云端大模型改成要登录后改走它
];

async function proxyCloud(request, url) {
  if (!fromOurSite(request)) return new Response('forbidden', { status: 403 });
  const path = url.pathname.slice('/cloud'.length);
  if (request.method !== 'POST' || !CLOUD_ALLOWED.some(re => re.test(path))) return new Response('not found', { status: 404 });
  const headers = new Headers();
  ['Content-Type', 'Accept', 'Authorization', 'Prefer', 'X-Wb-Webapp-Access-Key'].forEach(h => {
    const v = request.headers.get(h); if (v) headers.set(h, v);
  });
  for (const [k, v] of request.headers) if (k.startsWith('x-wb-') || k.startsWith('accept-profile') || k.startsWith('content-profile')) headers.set(k, v);
  headers.set('Origin', CLOUD_UPSTREAM);
  headers.set('Accept-Encoding', 'identity'); // fetch 会自动解压，原样透传压缩头会让浏览器二次解码
  let upstream;
  try {
    upstream = await fetch(CLOUD_UPSTREAM + path + url.search, { method: 'POST', headers, body: request.body, redirect: 'manual', duplex: 'half' }); // duplex 给 Node 本地自测用，Workers 会忽略
  } catch (e) {
    return new Response(JSON.stringify({ error: { message: 'upstream_unreachable' } }), { status: 502, headers: { 'content-type': 'application/json' } });
  }
  const out = new Headers(upstream.headers);
  ['Access-Control-Allow-Origin', 'Access-Control-Allow-Credentials', 'Access-Control-Allow-Methods', 'Access-Control-Allow-Headers', 'Content-Encoding', 'Content-Length']
    .forEach(h => out.delete(h));
  out.set('Cache-Control', 'no-store');
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: out }); // 原样透传，保留流式回答
}

/* ---------- 匿名使用统计 ----------
   页面（src/features/track.js）把「哪一站打卡、哪枚生灵点亮」这类事件攒一批发到 POST /api/e。
   这里只按「北京时间的日期 + 事件 + 对象」累加计数，存进 D1（绑定名 DB），不存单条记录、不存 IP 和设备信息。
   看数据：打开 /stats，输入 Worker Secret 里的 STATS_TOKEN；接口 GET /api/stats?days=30 也要带这个口令。 */
const EVENTS = new Set(['open', 'arrive', 'page', 'visit', 'blocked', 'species', 'want', 'water', 'bird', 'record', 'discover', 'lab', 'guide', 'book', 'product', 'start', 'coach']);
let tableReady = false;
async function ensureTable(db) {
  if (tableReady) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS counts (day TEXT NOT NULL, ev TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, ev, k))').run();
  tableReady = true;
}
const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); // 北京时间

async function collect(request, env) {
  if (request.method !== 'POST') return new Response('method not allowed', { status: 405 });
  if (!fromOurSite(request)) return new Response('forbidden', { status: 403 });
  if (!env.DB) return new Response(null, { status: 204 }); // 还没绑数据库：照样收下，不报错
  let items;
  try { items = await request.json(); } catch (e) { return new Response('bad json', { status: 400 }); }
  if (!Array.isArray(items)) items = [items];
  const day = today(), tally = new Map();
  for (const it of items.slice(0, 50)) {
    const ev = it && String(it.ev || ''), k = it && String(it.k || '');
    if (!EVENTS.has(ev) || !/^[\w:.-]{0,48}$/.test(k)) continue;
    tally.set(ev + '\u0000' + k, (tally.get(ev + '\u0000' + k) || 0) + 1);
  }
  if (!tally.size) return new Response(null, { status: 204 });
  await ensureTable(env.DB);
  const stmt = env.DB.prepare('INSERT INTO counts (day, ev, k, n) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (day, ev, k) DO UPDATE SET n = n + excluded.n');
  await env.DB.batch([...tally].map(([key, n]) => { const [ev, k] = key.split('\u0000'); return stmt.bind(day, ev, k, n); }));
  return new Response(null, { status: 204 });
}

const authed = (request, env) => {
  const token = String(env.STATS_TOKEN || '');
  const auth = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  return !!token && auth === token;
};
const denied = () => new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: { 'content-type': 'application/json' } });
const sinceOf = url => {
  const days = Math.min(365, Math.max(1, parseInt(url.searchParams.get('days') || '30', 10) || 30));
  return [days, new Date(Date.now() + 8 * 3600e3 - (days - 1) * 86400e3).toISOString().slice(0, 10)];
};

async function stats(request, env, url) {
  if (!authed(request, env)) return denied();
  if (!env.DB) return Response.json({ error: 'no database bound' }, { status: 503 });
  await ensureTable(env.DB);
  const [days, since] = sinceOf(url);
  const totals = (await env.DB.prepare('SELECT ev, k, SUM(n) AS n FROM counts WHERE day >= ?1 GROUP BY ev, k ORDER BY ev, n DESC').bind(since).all()).results;
  const daily = (await env.DB.prepare('SELECT day, ev, SUM(n) AS n FROM counts WHERE day >= ?1 GROUP BY day, ev ORDER BY day').bind(since).all()).results;
  return Response.json({ since, days, totals, daily }, { headers: { 'cache-control': 'no-store' } });
}

/* ---------- 游客反馈 ----------
   页面（src/features/feedback.js）提交 POST /api/fb：{ m 模块, r 星级 0-5, t 文字 ≤500, v 打卡站数, pg 所在页 }。
   存进 D1 的 feedback 表，一条一行；不存 IP 和设备信息。GET /api/fb?days=30 带 STATS_TOKEN 读出（/stats 页面里显示）。
   每天最多收 FB_DAILY 条，防止被刷。 */
const FB_MODS = new Set(['all', 'tour', 'map', 'water', 'lab', 'sound', 'discover', 'species', 'guide', 'shop']);
const FB_PAGES = new Set(['home', 'tour', 'play', 'services']);
const FB_DAILY = 3000;
let fbReady = false;
async function ensureFb(db) {
  if (fbReady) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS feedback (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, day TEXT NOT NULL, m TEXT NOT NULL, r INTEGER NOT NULL, t TEXT NOT NULL, v INTEGER NOT NULL, pg TEXT NOT NULL)').run();
  fbReady = true;
}
async function feedback(request, env, url) {
  if (request.method === 'GET') {
    if (!authed(request, env)) return denied();
    if (!env.DB) return Response.json({ error: 'no database bound' }, { status: 503 });
    await ensureFb(env.DB);
    const [days, since] = sinceOf(url);
    const rows = (await env.DB.prepare('SELECT id, at, m, r, t, v, pg FROM feedback WHERE day >= ?1 ORDER BY id DESC LIMIT 500').bind(since).all()).results;
    const mods = (await env.DB.prepare('SELECT m, COUNT(*) AS n, SUM(CASE WHEN r > 0 THEN 1 ELSE 0 END) AS rn, AVG(CASE WHEN r > 0 THEN r END) AS avg FROM feedback WHERE day >= ?1 GROUP BY m ORDER BY n DESC').bind(since).all()).results;
    return Response.json({ since, days, mods, rows }, { headers: { 'cache-control': 'no-store' } });
  }
  if (request.method !== 'POST') return new Response('method not allowed', { status: 405 });
  if (!fromOurSite(request)) return new Response('forbidden', { status: 403 });
  if (!env.DB) return Response.json({ error: 'no database bound' }, { status: 503 });
  let b;
  try { b = await request.json(); } catch (e) { return new Response('bad json', { status: 400 }); }
  const m = FB_MODS.has(b && b.m) ? b.m : 'all';
  const r = Math.max(0, Math.min(5, parseInt(b && b.r, 10) || 0));
  const t = String((b && b.t) || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, 500);
  const v = Math.max(0, Math.min(99, parseInt(b && b.v, 10) || 0));
  const pg = FB_PAGES.has(b && b.pg) ? b.pg : '';
  if (!r && !t) return new Response('empty', { status: 400 });
  await ensureFb(env.DB);
  const day = today();
  const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM feedback WHERE day = ?1').bind(day).first()).n;
  if (n >= FB_DAILY) return new Response('too many', { status: 429 });
  const at = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
  await env.DB.prepare('INSERT INTO feedback (at, day, m, r, t, v, pg) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)').bind(at, day, m, r, t, v, pg).run();
  return new Response(null, { status: 204 });
}

/* 看板页：输入口令后拉 /api/stats；景点、生灵、文创的中文名借用网站自己的数据文件 */
const STATS_PAGE = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>黄龙伴游 · 使用统计</title><style>
body{margin:0;font:14px/1.6 "PingFang SC","Microsoft YaHei",system-ui,sans-serif;color:#17332d;background:#edf3ef}main{max-width:960px;margin:0 auto;padding:24px 16px 60px}
h1{font-size:22px;margin:0 0 4px}p.s{margin:0 0 18px;color:#4a625b;font-size:13px}form{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px}
input,select,button{font:inherit;padding:8px 12px;border-radius:10px;border:1px solid #c9d6cf}button{background:#17332d;color:#fff;border:0;cursor:pointer}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}section{background:#fafcfa;border-radius:14px;padding:14px 16px;box-shadow:0 0 0 1px rgba(23,51,45,.1)}
h2{font-size:15px;margin:0 0 8px}table{width:100%;border-collapse:collapse;font-size:13px}td{padding:4px 0;border-top:1px solid rgba(23,51,45,.08)}td:last-child{text-align:right;font-variant-numeric:tabular-nums;font-weight:600}
.bar{height:6px;border-radius:3px;background:#4cc3c2;margin-top:2px}.kpis{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px}.kpi{background:#fafcfa;border-radius:14px;padding:10px 16px;box-shadow:0 0 0 1px rgba(23,51,45,.1)}.kpi b{display:block;font-size:22px}
.err{color:#a3402a}#fb{margin-top:18px}#fb .mods{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:12px}.fbi{padding:10px 0;border-top:1px solid rgba(23,51,45,.08)}.fbi .h{font-size:12px;color:#4a625b}.fbi .st{color:#c9962a;letter-spacing:1px}.fbi p{margin:4px 0 0;white-space:pre-wrap;word-break:break-word}</style></head><body><main>
<h1>黄龙伴游 · 使用统计</h1><p class="s">匿名计数，按北京时间每天累加；不含位置、设备和个人信息。打卡被拦下多，说明到站范围可能偏小。</p>
<form id="f"><input id="t" type="password" placeholder="统计口令" autocomplete="current-password"><select id="d"><option value="1">今天</option><option value="7">近 7 天</option><option value="30" selected>近 30 天</option><option value="365">近一年</option></select><button>查看</button></form>
<p id="msg"></p><div class="kpis" id="kpis"></div><div class="grid" id="out"></div><section id="fb" hidden></section></main>
<script>window.HL={data:{}};</script><script src="/src/data/stations.js"></script><script src="/src/data/badges.js"></script><script src="/src/data/cards.js"></script><script src="/src/data/birds.js"></script><script src="/src/data/sounds.js"></script>
<script>
const T={open:'打开网站（进站方式）',arrive:'碰一碰 / 扫码进站',page:'底栏页面浏览',visit:'到站打卡',blocked:'打卡被定位拦下',species:'点亮生灵',coach:'手把手教程',start:'动手玩了（每个互动第一次有进展）',water:'彩池生长游戏完成章节',bird:'栈道手册贴上的鸟',record:'声景手册录音',discover:'发现手记「在现场看过」',book:'翻开手册',lab:'彩池实验室贴纸',guide:'问导游（按导游）',product:'查看文创',want:'文创「想要」'};
const D=HL.data,N={};(D.stations||[]).forEach(s=>N[s.id]=s.name);((D.badges||{}).species||[]).forEach(s=>N[s.id]=s.name);((D.cards||{}).products||[]).forEach(p=>N[p.id]=p.title);((D.birds||{}).stops||[]).forEach(s=>N[s.id]=s.bird);((D.sounds||{}).targets||[]).forEach(t=>N[t.id]=t.title);
Object.assign(N,{start:'开始',done:'走完',skip:'中途关掉',lab:'彩池实验室',fx:'发现手记',bank:'录声音',discover:'发现手记',species:'点亮生灵',direct:'直接打开',nfc:'NFC 芯片',qr:'二维码',link:'链接',home:'首页',tour:'游览',play:'互动',services:'服务',far:'离得太远',nopos:'没拿到定位',denied:'没给定位权限',guide:'栈道手册',collect:'声景手册',flow:'水流',dissolution:'溶解',emergence:'出露',deposition:'沉积',huaxi:'华汐',huayu:'华屿',lanhui:'兰蕙',qiyu:'朗嘎'});
const name=k=>k.split(':').map(x=>N[x]||x).join(' · ')||'（无）',esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const t=document.getElementById('t');try{t.value=sessionStorage.getItem('hl-stats')||''}catch(e){}
document.getElementById('f').onsubmit=async e=>{e.preventDefault();const msg=document.getElementById('msg');msg.textContent='读取中…';msg.className='';
 try{sessionStorage.setItem('hl-stats',t.value)}catch(e){}
 const r=await fetch('/api/stats?days='+document.getElementById('d').value,{headers:{Authorization:'Bearer '+t.value}});const j=await r.json().catch(()=>({}));
 if(!r.ok){msg.textContent=r.status===401?'口令不对':'读取失败：'+(j.error||r.status);msg.className='err';return}
 msg.textContent='从 '+j.since+' 起';const by={};j.totals.forEach(x=>(by[x.ev]=by[x.ev]||[]).push(x));
 const sum=ev=>(by[ev]||[]).reduce((a,x)=>a+x.n,0);
 document.getElementById('kpis').innerHTML=[['打开网站',sum('open')],['到站打卡',sum('visit')],['打卡被拦下',sum('blocked')],['点亮生灵',sum('species')],['问导游',sum('guide')],['文创想要',sum('want')]].map(([a,b])=>'<div class="kpi">'+a+'<b>'+b+'</b></div>').join('');
 document.getElementById('out').innerHTML=Object.keys(T).filter(ev=>by[ev]).map(ev=>{const rows=by[ev],max=Math.max(...rows.map(x=>x.n));return '<section><h2>'+T[ev]+'</h2><table>'+rows.slice(0,20).map(x=>'<tr><td>'+esc(name(x.k))+'<div class="bar" style="width:'+(x.n/max*100).toFixed(0)+'%"></div></td><td>'+x.n+'</td></tr>').join('')+'</table></section>'}).join('')||'<p>这段时间还没有数据。</p>';
 loadFb();
};
const FM={all:'整体体验',tour:'游览打卡',map:'地图与定位',water:'彩池生长游戏',lab:'彩池实验室',sound:'听见黄龙',discover:'发现手记',species:'生灵收集',guide:'数字人导游',shop:'文创'},PG={home:'首页',tour:'游览',play:'互动',services:'服务'};
async function loadFb(){const box=document.getElementById('fb');const r=await fetch('/api/fb?days='+document.getElementById('d').value,{headers:{Authorization:'Bearer '+t.value}});const j=await r.json().catch(()=>null);
 if(!r.ok||!j){box.hidden=false;box.innerHTML='<h2>游客反馈</h2><p class="err">反馈读取失败</p>';return}box.hidden=false;
 const stars=n=>n?'★'.repeat(n)+'☆'.repeat(5-n):'未打分';
 box.innerHTML='<h2>游客反馈（'+j.rows.length+' 条）</h2>'+(j.mods.length?'<div class="mods">'+j.mods.map(x=>'<div class="kpi">'+esc(FM[x.m]||x.m)+'<b>'+(x.avg?(+x.avg).toFixed(1)+' 分':'—')+'</b><small>'+x.n+' 条，'+x.rn+' 条打了分</small></div>').join('')+'</div>':'')
  +(j.rows.map(x=>'<div class="fbi"><div class="h">'+esc(x.at)+' · '+esc(FM[x.m]||x.m)+' · 已打卡 '+x.v+' 站'+(x.pg?' · 在「'+esc(PG[x.pg]||x.pg)+'」页':'')+' <span class="st">'+stars(x.r)+'</span></div>'+(x.t?'<p>'+esc(x.t)+'</p>':'')+'</div>').join('')||'<p>这段时间还没有反馈。</p>');
}
if(t.value)document.getElementById('f').requestSubmit();
</script></body></html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/e') return collect(request, env);
    if (url.pathname === '/api/stats') return stats(request, env, url);
    if (url.pathname === '/api/fb') return feedback(request, env, url);
    if (url.pathname === '/stats') return new Response(STATS_PAGE, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
    if (url.pathname.startsWith('/cloud/')) return proxyCloud(request, url);
    if (url.pathname === '/_TMapService' || url.pathname.startsWith('/_TMapService/')) {
      return proxyTmap(request, env, url);
    }
    if (url.pathname === '/src/config.local.js') {
      const on = Boolean(String(env.TMAP_JS_KEY || '').trim());
      const body = (on ? 'HL.config.tmapProxy = location.origin + "/_TMapService";\n' : '')
        + 'HL.config.cloudProxy = location.origin + "/cloud";\n';
      return new Response(body, {
        headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
