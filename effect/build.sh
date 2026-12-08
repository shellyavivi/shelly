#!/usr/bin/env bash
# Builds a single self-contained HTML file with three.js inlined into the page's own
# script (no data: URLs or CDNs, so it runs under strict CSPs such as claude.ai artifacts).
# Usage: effect/build.sh path/to/three.module.min.js
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
python3 - "$here/src.html" "$here/../hatching.html" "${1:?path to three.module.min.js}" <<'PY'
import sys, re
src, out, three_path = sys.argv[1:]
code = open(three_path).read()
i = code.rindex("export{")
body, exp = code[:i], code[i + len("export{"):code.rindex("}")]
pairs = [p.split(" as ") for p in exp.split(",")]
obj = ",".join(f"{b.strip()}:{a.strip()}" for a, b in pairs)
lib = f"const THREE=(()=>{{{body}\nreturn {{{obj}}};}})();\n"
assert "</script" not in lib.lower()
html = open(src).read()
html = html.replace("import * as THREE from 'three';", lib, 1)
html = re.sub(r'<script type="importmap">.*?</script>\n', "", html, flags=re.S)
open(out, "w").write(html)
PY
echo "built hatching.html"
