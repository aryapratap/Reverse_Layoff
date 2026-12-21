/* Minimal space background: drifting stars, a small planet and an orbiting satellite. */
/* ---------- Space background: stars, a small planet and an orbiting satellite ---------- */
(function space() {
  const canvas = document.getElementById('space');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI * 2;
  let w = 0, h = 0, stars = [], col = {}, P = {}, last = performance.now(), t = 0;

  const rgba = (c, a) => 'rgba(' + c + ',' + Math.max(0, a).toFixed(3) + ')';

  function readColours() {
    const cs = getComputedStyle(document.documentElement);
    col = {
      star: cs.getPropertyValue('--star-rgb').trim(),
      accent: cs.getPropertyValue('--accent-rgb').trim(),
      planet: cs.getPropertyValue('--planet-rgb').trim()
    };
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (w >= 900) {
      // Wide screens: whole planet in the empty space beside the heading
      const R = Math.min(120, w * 0.085);
      const right = Math.min(w, (w + 1080) / 2);             // right edge of the content column
      P = { R, cx: right - R * 1.75, cy: 250, a: R * 1.75, b: R * 0.44, tilt: -0.32 };
    } else {
      // Phones: small planet tucked into the top-right corner, faint so text stays readable
      const R = 70;
      P = { R, cx: w - 18, cy: 96, a: R * 1.8, b: R * 0.45, tilt: -0.32, faint: true };
    }

    const n = Math.min(240, Math.round(w * h / 5200));
    stars = Array.from({ length: n }, () => {
      const z = Math.random() * 0.8 + 0.2;
      return { x: Math.random() * w, y: Math.random() * h, z, r: z * 1.1, p: Math.random() * TAU };
    });
    if (reduce.matches) draw(0);
  }

  // Point on the tilted orbit ellipse; sin(phi) < 0 is the far side
  function orbitPoint(phi) {
    const x = P.a * Math.cos(phi), y = P.b * Math.sin(phi);
    const c = Math.cos(P.tilt), s = Math.sin(P.tilt);
    return { x: P.cx + x * c - y * s, y: P.cy + x * s + y * c, back: Math.sin(phi) < 0 };
  }

  function orbitPath(from, to) {
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const p = orbitPoint(from + (to - from) * i / 64);
      i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y);
    }
    ctx.stroke();
  }

  const hidden = (p) => p.back && Math.hypot(p.x - P.cx, p.y - P.cy) < P.R;

  function drawSatellite(p, phi, k) {
    if (hidden(p)) return;
    // Trail
    for (let i = 1; i <= 22; i++) {
      const q = orbitPoint(phi - i * 0.012);
      if (hidden(q)) continue;
      ctx.fillStyle = rgba(col.accent, (1 - i / 22) * 0.4 * k);
      ctx.fillRect(q.x - 0.75, q.y - 0.75, 1.5, 1.5);
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.y - P.cy, p.x - P.cx) + Math.PI / 2);
    ctx.globalAlpha = k;
    ctx.fillStyle = rgba(col.star, 0.95); ctx.fillRect(-1.5, -1.5, 3, 3);
    ctx.fillStyle = rgba(col.accent, 0.9);
    ctx.fillRect(-8, -0.75, 5, 1.5); ctx.fillRect(3, -0.75, 5, 1.5);
    ctx.restore();
  }

  // Sensor footprint and radar-style pulse, only while the satellite is on the near side
  function drawSensing(p, k) {
    if (p.back) return;
    const dx = p.x - P.cx, dy = p.y - P.cy, d = Math.hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d;
    const inside = d < P.R;
    const g = inside ? { x: p.x, y: p.y + 4 } : { x: P.cx + ux * P.R * 0.97, y: P.cy + uy * P.R * 0.97 };
    if (!inside) {
      const half = P.R * 0.09, px = -uy * half, py = ux * half;
      const grad = ctx.createLinearGradient(p.x, p.y, g.x, g.y);
      grad.addColorStop(0, rgba(col.accent, 0.3 * k));
      grad.addColorStop(1, rgba(col.accent, 0));
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(g.x + px, g.y + py); ctx.lineTo(g.x - px, g.y - py); ctx.closePath(); ctx.fill();
    }
    if (!reduce.matches) {
      const f = (t % 3200) / 3200;
      ctx.strokeStyle = rgba(col.accent, (1 - f) * 0.5 * k);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(g.x, g.y, 2 + f * P.R * 0.22, 0, TAU); ctx.stroke();
    }
  }

  function draw(dt) {
    t += dt;
    ctx.clearRect(0, 0, w, h);
    const k = P.faint ? 0.5 : 1;

    // Stars: slow parallax drift and gentle twinkle
    for (const s of stars) {
      s.x -= s.z * dt * 0.006;
      if (s.x < -2) { s.x = w + 2; s.y = Math.random() * h; }
      ctx.fillStyle = rgba(col.star, 0.25 + 0.55 * s.z * (0.75 + 0.25 * Math.sin(t * 0.0012 + s.p)));
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
    }

    const phi = reduce.matches ? 0.9 : (t / 26000) * TAU;   // one orbit every 26 s
    const sat = orbitPoint(phi);

    // Far half of the orbit (behind the planet)
    ctx.setLineDash([2, 5]); ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(col.star, 0.16 * k);
    orbitPath(Math.PI, TAU);
    ctx.setLineDash([]);
    if (sat.back) drawSatellite(sat, phi, k);

    // Atmosphere glow
    const glow = ctx.createRadialGradient(P.cx, P.cy, P.R * 0.95, P.cx, P.cy, P.R * 1.35);
    glow.addColorStop(0, rgba(col.accent, 0.16 * k));
    glow.addColorStop(1, rgba(col.accent, 0));
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(P.cx, P.cy, P.R * 1.35, 0, TAU); ctx.fill();

    // Planet body with a soft terminator
    const body = ctx.createRadialGradient(P.cx - P.R * 0.45, P.cy - P.R * 0.5, P.R * 0.1, P.cx, P.cy, P.R);
    body.addColorStop(0, rgba(col.accent, 0.10 * k));
    body.addColorStop(1, rgba(col.accent, 0));
    ctx.fillStyle = 'rgb(' + col.planet + ')';
    ctx.beginPath(); ctx.arc(P.cx, P.cy, P.R, 0, TAU); ctx.fill();
    ctx.fillStyle = body; ctx.fill();

    // Faint latitude lines, rotating slowly
    ctx.save();
    ctx.beginPath(); ctx.arc(P.cx, P.cy, P.R, 0, TAU); ctx.clip();
    ctx.strokeStyle = rgba(col.star, 0.07 * k);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.ellipse(P.cx, P.cy + i * P.R * 0.36, P.R * Math.sqrt(1 - Math.pow(i * 0.36, 2)), P.R * 0.08, 0, 0, TAU); ctx.stroke();
    }
    const spin = reduce.matches ? 0 : (t / 60000) * TAU;
    for (let j = 0; j < 3; j++) {
      const rx = Math.abs(Math.cos(spin + j * Math.PI / 3)) * P.R;
      ctx.beginPath(); ctx.ellipse(P.cx, P.cy, rx, P.R, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();

    // Lit limb on the upper-left
    ctx.strokeStyle = rgba(col.accent, 0.6 * k); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(P.cx, P.cy, P.R, Math.PI * 0.85, Math.PI * 1.75); ctx.stroke();
    ctx.strokeStyle = rgba(col.accent, 0.18 * k); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(P.cx, P.cy, P.R, 0, TAU); ctx.stroke();

    // Near half of the orbit, sensing and satellite in front
    ctx.setLineDash([2, 5]);
    ctx.strokeStyle = rgba(col.star, 0.22 * k);
    orbitPath(0, Math.PI);
    ctx.setLineDash([]);
    if (!sat.back) { drawSensing(sat, k); drawSatellite(sat, phi, k); }
  }

  function frame(now) {
    const dt = Math.min(now - last, 50);
    last = now;
    draw(dt);
    if (!reduce.matches) requestAnimationFrame(frame);
  }

  readColours(); resize();
  window.addEventListener('resize', resize);
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { readColours(); if (reduce.matches) draw(0); });
  reduce.addEventListener('change', () => { last = performance.now(); if (reduce.matches) draw(0); else requestAnimationFrame(frame); });
  if (!reduce.matches) requestAnimationFrame(frame);
})();
