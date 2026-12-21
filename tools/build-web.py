"""生成线上版：把 index.html 里的几十个脚本和样式各合并成一个文件，再设好浏览器缓存。只需要 Python 3。

运行：python tools/build-web.py     （wrangler 部署时会自动运行，见 wrangler.jsonc 的 build）
输出：dist/web/ —— 部署上传的就是这个文件夹。平时开发仍然直接打开 index.html，不用运行它。

为什么合并：手机弱网下 70 个小文件要反复往返、每次打开都重新核对，合并后首屏约快一倍。
"""
import hashlib, json, os, re, shutil, subprocess, sys
from html import escape

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
OUT = os.path.join(ROOT, "dist", "web")
COPY = ["index.html", "src", "assets", "vendor", "present", "journey"]  # 只公开这些；其余（文档、工具、本机口令）一律不上传
MAX = 25 * 1024 * 1024  # Cloudflare 单个静态文件上限


def skip(name, path):
    return ".local." in name or name == "config.example.js" or name.endswith(".splat") or os.path.getsize(path) > MAX


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as fh:
        return fh.read()


def read_out(rel):
    with open(os.path.join(OUT, rel), encoding="utf-8") as fh:
        return fh.read()


def write(rel, text):
    with open(os.path.join(OUT, rel), "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)


shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(OUT, exist_ok=True)
for item in COPY:
    src = os.path.join(ROOT, item)
    if os.path.isfile(src):
        shutil.copy2(src, os.path.join(OUT, item))
        continue
    for d, _, files in os.walk(src):
        for fn in files:
            p = os.path.join(d, fn)
            if skip(fn, p):
                continue
            q = os.path.join(OUT, os.path.relpath(p, ROOT))
            os.makedirs(os.path.dirname(q), exist_ok=True)
            shutil.copy2(p, q)

html = read("index.html")


def bundle(pattern, ext, sep):
    """按 index.html 里的顺序合并；文件名带内容指纹，内容一变名字就变，可以放心长期缓存。"""
    files = re.findall(pattern, html)
    if not files:
        sys.exit("index.html 里没有找到 %s 文件，没有生成线上版。" % ext)
    text = "".join("/* %s */\n%s%s" % (f, read(f), sep) for f in files)
    name = "src/app.%s.%s" % (hashlib.sha256(text.encode("utf-8")).hexdigest()[:10], ext)
    write(name, text)
    return files, name


CSS, JS = r'<link rel="stylesheet" href="([^"]+)">', r'<script src="([^"]+)"></script>'
css_files, css = bundle(CSS, "css", "\n")
js_files, js = bundle(JS, "js", "\n;\n")
if re.search(r"url\((?!['\"]?(data:|#))|@import", read_out(css)):
    sys.exit("样式里出现了相对路径的 url() 或 @import，合并后路径会错，请改用页面里的图片或 CSS 变量。")
if shutil.which("node") and subprocess.run(["node", "--check", os.path.join(OUT, js)]).returncode:
    sys.exit("合并后的脚本有语法错误，没有生成线上版。")


def replace_all(text, pattern, tag):
    """第一处换成合并后的文件，其余删掉。"""
    first = [tag]
    return re.sub(pattern + r"\n?", lambda m: first.pop() + "\n" if first else "", text)


html = replace_all(html, CSS, '<link rel="stylesheet" href="%s">' % css)
html = replace_all(html, JS, '<script src="%s"></script>' % js)
# 首屏先行：主脚本约 600 KB，弱网下要等几秒。把主图和标题直接写进页面，脚本到了再由 pages/home.js 原样重画一遍。
# 只在「会停在首页」时这么做：碰芯片、扫采集点进来的，或上次停在别的页面的，不加载这张图。
meta = json.loads(re.search(r"HL\.data\.meta\s*=\s*(.*?);?\s*$", read("src/data/meta.js"), re.S).group(1))
hero, esc = meta["hero"], lambda t: escape(str(t), quote=True)
shell = ('<header class="hero"><img src="%s" alt="%s" fetchpriority="high"><p class="hero-credit">%s</p>'
         '<div class="hero-title"><h1>%s</h1><span>%s</span></div><div class="hero-body"><p>%s</p><small>&nbsp;</small>'
         '<div class="hero-actions" style="visibility:hidden"><button class="btn btn-light" type="button" disabled>开始游览</button></div></div></header>'
         ) % tuple(esc(hero[k]) for k in ("src", "alt", "credit", "title", "tagline", "lead"))
html = html.replace('<link rel="stylesheet"', """<script>
var HERO=(function(){var q=location.search,p;if(/[?&](tag|rec|nfc|flock|splat)=/.test(q))return false;
try{p=(JSON.parse(localStorage.getItem(/[?&]demo\\b/.test(q)?'huanglong.v3.demo':'huanglong.v3.1'))||{}).page}catch(e){}return !p||p==='home'})();
if(HERO){var l=document.createElement('link');l.rel='preload';l.as='image';l.href='%s';l.fetchPriority='high';document.head.appendChild(l)}
</script>
<link rel="stylesheet\"""" % hero["src"], 1)
if "'huanglong.v3.1'" not in read("src/core/state.js"):
    sys.exit("src/core/state.js 的存档 KEY 改了，请同步改 tools/build-web.py 里的首屏判断。")
home = re.search(r'<(\w+)[^>]*id="p-home"[^>]*></\1>', html)
if not home:
    sys.exit('index.html 里没有找到空的 #p-home，首屏主图没法写入。')
html = html.replace(home.group(0), home.group(0) + "\n<script>if(HERO)document.getElementById('p-home').innerHTML=%s</script>" % json.dumps(shell, ensure_ascii=False).replace("</", "<\\/"), 1)
write("index.html", html)
write("_headers", """# 由 tools/build-web.py 生成
# 合并文件名带指纹，可以存一年；图片、声音、三维库存一天，过期后先用旧的、后台再换新的
/src/app.*
  Cache-Control: public, max-age=31536000, immutable
/assets/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800
/vendor/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800
""")
kb = lambda p: os.path.getsize(os.path.join(OUT, p)) / 1024
print("已生成 dist/web：%d 个脚本合成 %s（%.0f KB），%d 个样式合成 %s（%.0f KB）" % (len(js_files), js, kb(js), len(css_files), css, kb(css)))
