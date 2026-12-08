// LIGHT-REACTIVE HATCHING (cube)
// Each gray face of the cube is cross-hatched by hand-drawn stroke layers whose
// opacity follows how much the face turns away from the draggable yellow light.
(() => {
  const cubeEl = document.getElementById('cube');
  const slideEl = document.getElementById('slide');
  const sceneEl = cubeEl.parentElement;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  // --- hand-drawn stroke layers, drawn once to canvases ---
  const LAYER_CANVASES = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function layer(angleDeg, spacing, offset, size) {
    const c = document.createElement('canvas');
    c.width = c.height = size * DPR;
    const g = c.getContext('2d');
    g.scale(DPR, DPR);
    g.strokeStyle = 'rgba(22,22,24,0.92)';
    g.lineCap = 'round';
    g.translate(size / 2, size / 2);
    g.rotate(angleDeg * Math.PI / 180);
    const R = size * 0.75;
    for (let y = -R + offset * spacing; y < R; y += spacing) {
      let x = -R;
      while (x < R) {
        const len = 30 + rnd() * 90;
        const gap = rnd() < 0.25 ? 3 + rnd() * 7 : 0;
        const wob = (rnd() - 0.5) * spacing * 0.35;
        g.lineWidth = 1.2 + rnd() * 0.9;
        g.beginPath();
        g.moveTo(x, y + (rnd() - 0.5) * 1.2);
        g.quadraticCurveTo(x + len / 2, y + wob, x + len, y + (rnd() - 0.5) * 1.2);
        g.stroke();
        x += len + gap;
      }
    }
    LAYER_CANVASES.push(c);
    return c.toDataURL();
  }
  const SP = 11;
  const LAYERS = [
    { url: layer(35, SP, 0, 260),    from: 0.10, to: 0.30 },
    { url: layer(-45, SP, 0.3, 260), from: 0.32, to: 0.55 },
    { url: layer(35, SP, 0.5, 260),  from: 0.58, to: 0.78 },
    { url: layer(3, SP * 1.1, 0.2, 260), from: 0.74, to: 0.92 },
    { url: layer(-45, SP, 0.8, 260), from: 0.86, to: 1.00 },
  ];

  // --- inject the layers into every face (between the gray fill and the image) ---
  const ROT = { 'face-front': '', 'face-back': 'rotateY(180deg)', 'face-right': 'rotateY(90deg)',
                'face-left': 'rotateY(-90deg)', 'face-top': 'rotateX(90deg)', 'face-bottom': 'rotateX(-90deg)' };
  const faces = [...cubeEl.querySelectorAll('.face')].map((f) => {
    const cls = Object.keys(ROT).find((k) => f.classList.contains(k));
    const gray = f.querySelector('.gray');
    const hs = LAYERS.map((L) => {
      const h = document.createElement('div');
      h.className = 'hatch';
      h.style.backgroundImage = `url(${L.url})`;
      gray.after(h);
      return h;
    });
    return { el: f, rot: ROT[cls] || '', hs, img: f.querySelector('.img-layer') };
  });

  // --- hatched cast shadow under the cube ---
  // A real cast shadow: the cube's 8 corners are projected from the light onto a
  // floor at the cube's lowest corner, so the shadow always touches the cube.
  const shadow = document.createElement('canvas');
  shadow.className = 'hatch-shadow';
  sceneEl.before(shadow);
  const sg = shadow.getContext('2d');
  // seamless tiles: strokes along x-y=c, x+y=c and y=c, each drawn with 9 wrapped copies
  function tile(kind, T = 120, n = 11) {
    const c = document.createElement('canvas');
    c.width = c.height = T * DPR;
    const g = c.getContext('2d');
    g.scale(DPR, DPR);
    g.strokeStyle = 'rgba(22,22,24,0.9)';
    g.lineCap = 'round';
    const dirs = { a: [1, 1], b: [1, -1], h: [1, 0] }[kind];
    const L = kind === 'h' ? T : T * Math.SQRT2;
    const ux = dirs[0] / Math.hypot(...dirs), uy = dirs[1] / Math.hypot(...dirs);
    for (let i = 0; i < n; i++) {
      // start point of line i on the tile edge
      const sx = kind === 'h' ? 0 : (kind === 'a' ? (i * T) / n : (i * T) / n);
      const sy = kind === 'h' ? (i * T) / n + T / n / 2 : (kind === 'a' ? 0 : T);
      let d = rnd() * 20;
      while (d < L) {
        const len = Math.min(L - d, 25 + rnd() * 60);
        const wob = (rnd() - 0.5) * 2.2;
        g.lineWidth = 1.1 + rnd() * 0.8;
        for (const ox of [-T, 0, T]) for (const oy of [-T, 0, T]) {
          const x0 = sx + ux * d + ox, y0 = sy + uy * d + oy;
          g.beginPath();
          g.moveTo(x0, y0);
          g.quadraticCurveTo(x0 + ux * len / 2 - uy * wob, y0 + uy * len / 2 + ux * wob, x0 + ux * len, y0 + uy * len);
          g.stroke();
        }
        d += len + (rnd() < 0.3 ? 4 + rnd() * 6 : 1);
      }
    }
    return c;
  }
  const pats = [tile('a'), tile('b'), tile('a', 120, 22)].map((c) => {
    const pt = sg.createPattern(c, 'repeat');
    pt.setTransform(new DOMMatrix().scale(1 / DPR));
    return pt;
  });
  const HALF = 130, PERSP = 800;
  const CORNERS = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) CORNERS.push([x * HALF, y * HALF, z * HALF]);
  function hull(pts) {
    pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of pts.slice().reverse()) { while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function drawShadow(m, Lp, sr, cr) {
    const w = Math.round(sr.width * DPR), h = Math.round(sr.height * DPR);
    if (shadow.width !== w || shadow.height !== h) { shadow.width = w; shadow.height = h; }
    sg.setTransform(1, 0, 0, 1, 0, 0);
    sg.clearRect(0, 0, w, h);
    // cube corners in scene space (origin = cube centre, CSS axes: y down, z to viewer)
    const V = CORNERS.map(([x, y, z]) => { const p = m.transformPoint(new DOMPoint(x, y, z)); return [p.x, p.y, p.z]; });
    const G = Math.max(...V.map((v) => v[1]));            // floor at the lowest corner
    const P = [Lp[0], Math.min(Lp[1], G - 80), Lp[2]];     // light kept above the floor
    const S = V.map(([x, y, z]) => {
      const t = Math.min(8, (G - P[1]) / Math.max(1e-3, y - P[1]));
      return [P[0] + (x - P[0]) * t, P[2] + (z - P[2]) * t]; // (x, z) on the floor
    });
    // project floor points to the screen with the scene's CSS perspective
    const ox = cr.left - sr.left + cr.width / 2, oy = cr.top - sr.top + cr.height * 0.45;
    const cyOff = cr.height * 0.05; // cube centre sits 5% below the perspective origin
    const proj = (x, y, z) => { const k = PERSP / (PERSP - z); return [ox + x * k, oy + (y + cyOff) * k]; };
    const poly = hull(S).map(([x, z]) => proj(x, G, z));
    const foot = proj(0, G, 0);
    let reach = 1;
    for (const [x, y] of poly) reach = Math.max(reach, Math.hypot(x - foot[0], y - foot[1]));
    sg.scale(DPR, DPR);
    sg.beginPath();
    poly.forEach(([x, y], i) => (i ? sg.lineTo(x, y) : sg.moveTo(x, y)));
    sg.closePath();
    sg.save();
    sg.clip();
    // layers added from the shortest reach to the longest: crosshatch near the
    // contact point, single strokes further out, then nothing
    const fade = (r, a0) => {
      sg.globalCompositeOperation = 'destination-in';
      const g = sg.createRadialGradient(foot[0], foot[1], 0, foot[0], foot[1], Math.max(1, r));
      g.addColorStop(0, `rgba(0,0,0,${a0})`);
      g.addColorStop(0.45, `rgba(0,0,0,${a0 * 0.45})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      sg.fillStyle = g;
      sg.fillRect(0, 0, sr.width, sr.height);
      sg.globalCompositeOperation = 'source-over';
    };
    const R0 = Math.min(reach, 480); // a shadow fades over a fixed distance, however long it is
    sg.fillStyle = pats[2]; sg.fillRect(0, 0, sr.width, sr.height);
    fade(R0 * 0.4, 1);
    sg.fillStyle = pats[1]; sg.fillRect(0, 0, sr.width, sr.height);
    fade(R0 * 0.7, 1);
    sg.fillStyle = pats[0]; sg.fillRect(0, 0, sr.width, sr.height);
    fade(R0, 0.7);
    sg.restore();
    sg.globalCompositeOperation = 'source-over';
  }

  // --- the light (yellow dot), draggable ---
  const light = document.createElement('div');
  light.className = 'hatch-light';
  light.title = 'Drag the light';
  slideEl.appendChild(light);
  let lx = 0.40, ly = 0.15; // position as a fraction of the slide
  if (window.innerWidth < 600) { lx = 0.86; ly = 0.08; } // keep clear of the title on phones
  function placeLight() { light.style.left = lx * 100 + '%'; light.style.top = ly * 100 + '%'; }
  placeLight();
  ['mousedown', 'touchstart'].forEach((t) => light.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
  light.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); e.preventDefault();
    light.setPointerCapture(e.pointerId);
    light.classList.add('drag');
    const move = (ev) => {
      const r = slideEl.getBoundingClientRect();
      lx = Math.min(0.98, Math.max(0.02, (ev.clientX - r.left) / r.width));
      ly = Math.min(0.98, Math.max(0.02, (ev.clientY - r.top) / r.height));
      placeLight();
    };
    const up = () => {
      light.classList.remove('drag');
      light.removeEventListener('pointermove', move);
      light.removeEventListener('pointerup', up);
      light.removeEventListener('pointercancel', up);
    };
    light.addEventListener('pointermove', move);
    light.addEventListener('pointerup', up);
    light.addEventListener('pointercancel', up);
  });

  // --- per frame: shade each face from the light direction ---
  const ramp = (d, a, b) => Math.min(1, Math.max(0, (d - a) / (b - a)));
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function tick() {
    const sr = slideEl.getBoundingClientRect();
    const cr = sceneEl.getBoundingClientRect();
    const cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;
    const px = sr.left + lx * sr.width, py = sr.top + ly * sr.height;
    // CSS space: x right, y down, z towards the viewer
    let Lx = px - cx, Ly = py - cy, Lz = 320;
    const n = Math.hypot(Lx, Ly, Lz); Lx /= n; Ly /= n; Lz /= n;
    const base = cubeEl.style.transform || 'rotateX(15deg) rotateY(-25deg)';
    for (const f of faces) {
      const m = new DOMMatrix(base + ' ' + f.rot);
      const N = m.transformPoint(new DOMPoint(0, 0, 1, 0));
      const lit = Math.max(0, N.x * Lx + N.y * Ly + N.z * Lz);
      const dark = 1 - smooth(0.0, 0.8, lit);
      f.hs.forEach((h, i) => { h.style.opacity = ramp(dark, LAYERS[i].from, LAYERS[i].to).toFixed(3); });
      if (f.img) f.img.style.filter = `brightness(${(0.5 + 0.55 * lit).toFixed(3)})`;
    }
    drawShadow(new DOMMatrix(base), [px - cx, py - cy, 320], sr, cr);
    requestAnimationFrame(tick);
  }
  tick();
})();
