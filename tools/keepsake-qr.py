# 生成声音纪念图上的网站二维码矩阵，写进 src/data/qr.js（features/keepsake.js 用它画成圆点二维码）。
# 用最高纠错等级 H：中间盖一块标志也能扫出来。改网址后重新运行：python tools/keepsake-qr.py
import json, pathlib, segno

URL = "https://huanglong.nyxal.site/?via=card"  # via=card：统计里记成「从纪念图扫码进来」
qr = segno.make(URL, error="h", boost_error=False)
rows = ["".join("1" if v else "0" for v in row) for row in qr.matrix]
out = pathlib.Path(__file__).resolve().parent.parent / "src" / "data" / "qr.js"
body = json.dumps({"url": URL, "version": qr.version, "error": qr.error, "rows": rows}, ensure_ascii=False, indent=2)
out.write_text(
    "/* 声音纪念图上的网站二维码：由 tools/keepsake-qr.py 生成，不要手改。\n"
    "   rows 每行一串 0/1，1 是深色模块；不含四周留白。 */\n"
    f"HL.data.qr = {body};\n",
    encoding="utf-8",
)
print(out, "version", qr.version, "error", qr.error, "size", len(rows))
