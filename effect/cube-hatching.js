// LIGHT-REACTIVE HATCHING (cube)
// Each gray face of the cube is cross-hatched by hand-drawn stroke layers whose
// opacity follows how much the face turns away from the draggable yellow light.
(() => {
  const cubeEl = document.getElementById('cube');
  const slideEl = document.getElementById('slide');
  const sceneEl = cubeEl.parentElement;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  // --- hand-drawn stroke layers, drawn once to canvases ---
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
  const shadow = document.createElement('div');
  shadow.className = 'hatch-shadow';
  shadow.style.backgroundImage = `url(${LAYERS[0].url}), url(${LAYERS[1].url})`;
  sceneEl.before(shadow);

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
    // shadow falls away from the light, longer when the light is low
    const sx = -(px - cx) * 0.45, sy = 150 + Math.max(0, cy - py) * -0.05;
    const stretch = 1 + Math.min(1.2, Math.abs(px - cx) / 600);
    shadow.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) scaleX(${stretch.toFixed(3)})`;
    requestAnimationFrame(tick);
  }
  tick();
})();
