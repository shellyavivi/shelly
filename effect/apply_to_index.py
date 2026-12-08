"""Inlines the light-reactive cube hatching (cube-hatching.css / .js) into index.html.

Idempotent: re-running replaces the previously injected blocks.
Usage: python3 effect/apply_to_index.py
"""
import os, re

here = os.path.dirname(os.path.abspath(__file__))
path = os.path.join(here, "..", "index.html")
css = open(os.path.join(here, "cube-hatching.css")).read()
js = open(os.path.join(here, "cube-hatching.js")).read()

html = open(path, encoding="utf-8").read()
html = re.sub(r"\n  /\* HATCHING:BEGIN \*/.*?/\* HATCHING:END \*/\n", "\n", html, flags=re.S)
html = re.sub(r"\n<script>/\* HATCHING:BEGIN \*/.*?/\* HATCHING:END \*/</script>\n", "\n", html, flags=re.S)

style_end = html.index("</style>")
html = html[:style_end] + "\n  /* HATCHING:BEGIN */\n" + css + "  /* HATCHING:END */\n" + html[style_end:]

body_end = html.rindex("</body>")
html = html[:body_end] + "<script>/* HATCHING:BEGIN */\n" + js + "/* HATCHING:END */</script>\n" + html[body_end:]

open(path, "w", encoding="utf-8").write(html)
print("index.html updated")
