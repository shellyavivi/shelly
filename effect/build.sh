#!/usr/bin/env bash
# Builds a single self-contained HTML file: inlines three.js as a data: URL in the import map.
# Usage: effect/build.sh path/to/three.module.min.js
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
python3 - "$here/src.html" "$here/../hatching.html" "${1:?path to three.module.min.js}" <<'PY'
import sys, base64
src, out, three = sys.argv[1:]
url = "data:text/javascript;base64," + base64.b64encode(open(three, "rb").read()).decode()
open(out, "w").write(open(src).read().replace("__THREE_URL__", url))
PY
echo "built hatching.html"
