"""Builds cube-experiment.html: a light copy of index.html with the light-reactive
cube hatching (cube-hatching.css / .js) added. index.html itself is not changed.

Images are downscaled and the videos left out so the page fits as an artifact.
Usage: python3 effect/build_cube_experiment.py
"""
import base64, io, os, re
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
root = os.path.join(here, "..")
html = open(os.path.join(root, "index.html"), encoding="utf-8").read()
css = open(os.path.join(here, "cube-hatching.css")).read()
js = open(os.path.join(here, "cube-hatching.js")).read()

def shrink(m):
    mime, data = m.group(1), m.group(2)
    if mime.startswith("video/"):
        return ""  # videos are dropped: the face simply shows no clip
    im = Image.open(io.BytesIO(base64.b64decode(data)))
    keep_alpha = im.mode in ("RGBA", "LA", "P") and "transparency" in im.info or im.mode == "RGBA"
    im.thumbnail((900, 900))
    buf = io.BytesIO()
    if keep_alpha and mime == "image/png":
        im.save(buf, "PNG", optimize=True); out = "image/png"
    else:
        im.convert("RGB").save(buf, "JPEG", quality=82, optimize=True); out = "image/jpeg"
    return f"data:{out};base64," + base64.b64encode(buf.getvalue()).decode()

html = re.sub(r"data:([a-z]+/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)", shrink, html)
html = html.replace("<title>This Is How I Recharge My Home</title>",
    "<title>Hatched Cube Experiment</title>\n"
    '<meta name="claude:search" content="An experiment: a 3D image cube drawn with hand-drawn pen cross-hatching that reacts to a draggable yellow light, with a hatched cast shadow that fades with distance. Rotate the cube by dragging; hover a face to reveal its picture.">', 1)

i = html.index("</style>")
html = html[:i] + "\n" + css + html[i:]
i = html.rindex("</body>")
html = html[:i] + "<script>\n" + js + "</script>\n" + html[i:]

out = os.path.join(root, "cube-experiment.html")
open(out, "w", encoding="utf-8").write(html)
print(f"built cube-experiment.html ({os.path.getsize(out) // 1024} KB)")
