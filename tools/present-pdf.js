// 导出汇报 PDF：用本机 Edge 打印 present/deck.html。
// 用法：node tools/present-pdf.js <网址，如 http://localhost:4191/present/deck.html> <输出.pdf>；第二个参数写成文件夹就只存每页的 PNG，用来审阅。
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const [, , url, out] = process.argv, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync), port = 9850 + Math.floor(process.pid % 40), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-'));
  const br = spawn(edge, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + prof, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  let v; for (let i = 0; i < 60 && !v; i++) { await sleep(250); try { v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { /* 还没起来 */ } }
  const ws = new WebSocket(v.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; }); let n = 0; const w = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) w[d.id](d.result || d.error); };
  const send = (method, params = {}, sessionId) => new Promise(r => { w[++n] = r; ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
  const ev = async x => (await send('Runtime.evaluate', { expression: `(async()=>{${x}})()`, awaitPromise: true, returnByValue: true }, s)).result.value;
  await send('Page.enable', {}, s); await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false }, s); await send('Page.navigate', { url }, s);
  for (let i = 0; i < 80; i++) { await sleep(250); if (await ev(`return document.readyState==='complete'&&document.querySelectorAll('.pg').length>0`)) break; }
  /* 图坏了、字溢出、标题压到别的东西，都在这里报出来 */
  console.log(await ev(`await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));const bad=[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src);const over=[...document.querySelectorAll('.pg')].flatMap((p,i)=>{const r=p.getBoundingClientRect(),f=p.querySelector('.ft').getBoundingClientRect().top;return [...p.querySelectorAll('.txt > *,.shots > *,.row,.data,.rights,.cr')].filter(e=>{const b=e.getBoundingClientRect();return b.height&&(b.right>r.right-20||b.left<r.left||b.top<r.top+16||(!e.classList.contains('cr')&&b.bottom>f-6)||b.bottom>r.bottom)}).map(e=>(i+1)+':'+(e.className||e.tagName))});return JSON.stringify({页数:document.querySelectorAll('.pg').length,坏图:bad,溢出:over})`));
  if (/\.pdf$/i.test(out)) {
    /* 打印走 Edge 的命令行：用调试接口打印会卡住（Edge 159） */
    const to = path.resolve(out); fs.rmSync(to, { force: true });
    await new Promise(r => spawn(edge, ['--headless=new', '--user-data-dir=' + prof + '-p', '--no-first-run', '--no-pdf-header-footer', '--virtual-time-budget=15000', '--print-to-pdf=' + to, url], { stdio: 'ignore' }).on('exit', r));
    for (let i = 0; i < 80 && !fs.existsSync(to); i++) await sleep(500);
    console.log(to, fs.existsSync(to) ? (fs.statSync(to).size / 1e6).toFixed(1) + ' MB' : '没有生成'); fs.rmSync(prof + '-p', { recursive: true, force: true });
  } else {
    fs.mkdirSync(out, { recursive: true }); const N = await ev(`return document.querySelectorAll('.pg').length`);
    for (let i = 0; i < N; i++) { const b = JSON.parse(await ev(`const r=document.querySelectorAll('.pg')[${i}].getBoundingClientRect();return JSON.stringify([r.left+scrollX,r.top+scrollY])`)), p = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: b[0], y: b[1], width: 1600, height: 900, scale: 1 } }, s); fs.writeFileSync(path.join(out, String(i + 1).padStart(2, '0') + '.png'), Buffer.from(p.data, 'base64')); }
  }
  send('Browser.close'); await sleep(500); br.kill(); try { fs.rmSync(prof, { recursive: true, force: true }); } catch { /* 下次再清 */ } process.exit(0);
})();
