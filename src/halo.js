// Particle halo for the hero: a dense ring of drifting points around a dark
// core, with a sparse starfield behind it. Plain Canvas 2D, no dependencies.

export function startHalo(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w = 0, h = 0, dpr = 1, cx = 0, cy = 0, R = 0;
  let ring = [], stars = [];
  let mx = 0, my = 0, tmx = 0, tmy = 0;
  let raf = 0, visible = true, t0 = performance.now();

  const gauss = () => {
    let u = 0, v = 0;
    while (!u) u = Math.random();
    while (!v) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = w * 0.5; cy = h * 1.02;
    R = Math.min(Math.max(w * 0.42, h * 0.36), h * 0.66);
    const area = w * h;
    const n = Math.min(14000, Math.round(area / 70));
    ring = new Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.PI + Math.random() * Math.PI;           // upper half circle
      const spread = Math.abs(gauss()) * R * 0.11 * (0.5 + Math.random());
      const inward = Math.random() < 0.12;
      ring[i] = {
        a,
        r: R + (inward ? -spread * 0.35 : spread),
        s: Math.random() < 0.06 ? 1.6 : Math.random() < 0.4 ? 1.1 : 0.7,
        b: 0.35 + Math.random() * 0.65,
        tw: Math.random() * Math.PI * 2,
        sp: (Math.random() * 0.5 + 0.5) * (Math.random() < 0.5 ? 1 : -1) * 0.00004,
        blue: Math.random() < 0.28,
        z: Math.random(),
      };
    }
    const ns = Math.round(area / 2600);
    stars = new Array(ns);
    for (let i = 0; i < ns; i++) stars[i] = { x: Math.random() * w, y: Math.random() * h, b: Math.random() * 0.5, tw: Math.random() * 6.28 };
  }

  function frame(now) {
    const t = now - t0;
    mx += (tmx - mx) * 0.04; my += (tmy - my) * 0.04;
    ctx.fillStyle = "#05070c";
    ctx.fillRect(0, 0, w, h);

    for (const s of stars) {
      const a = s.b * (0.6 + 0.4 * Math.sin(t * 0.0012 + s.tw));
      ctx.fillStyle = `rgba(200,210,230,${a})`;
      ctx.fillRect(s.x, s.y, 1, 1);
    }

    // soft core glow
    const g = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.35);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.62, "rgba(47,123,255,0.0)");
    g.addColorStop(0.8, "rgba(47,123,255,0.10)");
    g.addColorStop(0.92, "rgba(47,123,255,0.03)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (const p of ring) {
      const a = p.a + t * p.sp;
      const px = cx + Math.cos(a) * p.r + mx * (p.z * 18);
      const py = cy + Math.sin(a) * p.r * 0.92 + my * (p.z * 12);
      if (py < -4 || py > h + 4 || px < -4 || px > w + 4) continue;
      const alpha = p.b * (0.55 + 0.45 * Math.sin(t * 0.002 + p.tw));
      ctx.fillStyle = p.blue ? `rgba(110,160,255,${alpha})` : `rgba(235,240,250,${alpha})`;
      ctx.fillRect(px, py, p.s, p.s);
    }

    // central beacon
    const pulse = 0.6 + 0.4 * Math.sin(t * 0.002);
    ctx.fillStyle = `rgba(255,255,255,${0.7 * pulse})`;
    ctx.beginPath(); ctx.arc(cx + mx * 4, cy - R * 0.55 + my * 3, 2.2, 0, Math.PI * 2); ctx.fill();

    if (!reduce && visible) raf = requestAnimationFrame(frame);
  }

  function onMove(e) {
    tmx = (e.clientX / w - 0.5) * 2;
    tmy = (e.clientY / h - 0.5) * 2;
  }

  build();
  frame(performance.now());
  if (!reduce) {
    window.addEventListener("pointermove", onMove, { passive: true });
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(frame);
    }).observe(canvas);
  }
  let rt;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => { build(); if (reduce) frame(performance.now()); }, 150);
  });
}
