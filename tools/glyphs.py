"""Контуры букв для рамки урока: берутся из fonts/iqra-quran.woff, чтобы буква
всегда стояла по центру рамки независимо от браузера. Запуск: python3 tools/glyphs.py"""
import json, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
font = TTFont(os.path.join(ROOT, "fonts", "iqra-quran.woff"))
cmap, gs = font.getBestCmap(), font.getGlyphSet()
LETTERS = "ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي ء ة ٱ أ إ آ ى ؤ ئ"
out = {}
for ch in LETTERS.split():
    g = cmap.get(ord(ch))
    if not g:
        continue
    bp = BoundsPen(gs); gs[g].draw(bp)
    if not bp.bounds:
        continue
    sp = SVGPathPen(gs, ntos=lambda v: ("%.0f" % v)); gs[g].draw(sp)
    x0, y0, x1, y1 = bp.bounds
    out[ch] = [round(x0), round(y0), round(x1), round(y1), sp.getCommands()]
with open(os.path.join(ROOT, "data", "glyphs.json"), "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
print(len(out), "glyphs,", os.path.getsize(os.path.join(ROOT, "data", "glyphs.json")), "bytes")
