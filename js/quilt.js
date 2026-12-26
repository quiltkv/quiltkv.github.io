/* The quilt: 24 full caches and 384 compressed caches fill the same area.
   One full cache is 4 x 4 patches, one patch is one compressed cache, so 24 x 16 = 384 (2.17 GB against 0.13 GB).
   Quilt.draw(ctx, x, y, w, t) draws the state t in [0, 1]: 0 = full caches, 1 = compressed caches. */
(function () {
  const COLS = 32, ROWS = 12, BIG = 4, CELLS = 16;
  // front, light, dark, stroke, from the overview figure of the paper, with deeper triangles
  const rgb = (h) => [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
  const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const PAL = [["A39CC9", "332288"], ["CFA7BB", "882255"], ["EBC2C9", "B45A69"], ["D6D6AB", "7A7A29"], ["A0CCAE", "117733"], ["B4DDD6", "3A9082"]]
    .map(([f, st]) => [mix(f, st, 0.12), mix(f, "FFFFFF", 0.35), mix(f, st, 0.78), st]);
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
  const phase = (t, a, b) => ease((t - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  function rng(seed) { let s = seed; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // color ring of a patch: concentric diamonds around the center of the quilt
  function ring(c, r) {
    const dx = Math.abs(c - (COLS - 1) / 2), dy = Math.abs(r - (ROWS - 1) / 2);
    return Math.floor((dx + dy + 0.01) / 1.5) % PAL.length;
  }
  // which 16 of the 256 cells of one full cache survive, one choice per cache
  const KEPT = [];
  for (let k = 0; k < 24; k++) {
    const R = rng(100 + k), ids = Array.from({ length: CELLS * CELLS }, (_, i) => i);
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    KEPT.push(ids.slice(0, 16).sort((a, b) => a - b));
  }

  function patch(ctx, x, y, s, k, up, stitch) {
    const [front, , , stroke] = PAL[k].map((h) => "#" + h), g = Math.max(0.4, s * 0.02), e = s - 2 * g;
    ctx.fillStyle = front; ctx.fillRect(x + g, y + g, e, e);
    ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(0.8, s * 0.045); ctx.strokeRect(x + g, y + g, e, e);
    if (stitch > 0) { ctx.save(); ctx.globalAlpha *= stitch; ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(0.8, s * 0.05); ctx.setLineDash([s * 0.11, s * 0.08]); const i = s * 0.18; ctx.strokeRect(x + i, y + i, s - 2 * i, s - 2 * i); ctx.restore(); }
  }
  const isUp = (c, r) => (c < COLS / 2) === (r < ROWS / 2);

  function draw(ctx, X, Y, W, t, hover) {
    const s = W / COLS, H = s * ROWS, q = s * BIG, cell = q / CELLS;
    const fade = phase(t, 0.06, 0.26), color = phase(t, 0.02, 0.16), fly = phase(t, 0.24, 0.5), sew = phase(t, 0.46, 0.56);
    ctx.save();
    ctx.fillStyle = "#2B303C"; ctx.fillRect(X, Y, W, H);
    for (let k = 0; k < 24; k++) {
      const C = k % 8, R = Math.floor(k / 8), bx = X + C * q, by = Y + R * q;
      // the patch of this cache lands in the cell of its tile closest to the center of the quilt
      const pc = C * BIG + (C < 4 ? 3 : 0), pr = R * BIG + (R === 0 ? 3 : R === 1 ? 1 : 0), kind = ring(pc, pr);
      const px = X + pc * s, py = Y + pr * s, keep = KEPT[k];
      if (fade < 1) {
        ctx.globalAlpha = 1 - fade; ctx.fillStyle = "#C9CCD3"; const i = q * 0.02, u = (q - 2 * i) / CELLS, z = u * 0.8;
        for (let n = 0; n < CELLS * CELLS; n++) ctx.fillRect(bx + i + (n % CELLS) * u, by + i + Math.floor(n / CELLS) * u, z, z);
        ctx.strokeStyle = "#6B7280"; ctx.lineWidth = Math.max(1, s * 0.035); ctx.strokeRect(bx + i * 0.5, by + i * 0.5, q - i, q - i);
      }
      if (sew < 1 && color > 0) {
        ctx.globalAlpha = color; const i = q * 0.02, u = (q - 2 * i) / CELLS;
        for (let n = 0; n < 16; n++) {
          const id = keep[n], x0 = bx + i + (id % CELLS) * u, y0 = by + i + Math.floor(id / CELLS) * u, d = s / 4;
          const x1 = px + (n % 4) * d, y1 = py + Math.floor(n / 4) * d, z = lerp(u * 0.8, d * 0.94, fly);
          ctx.fillStyle = "#" + PAL[kind][fly < 0.5 ? 3 : 0];
          ctx.fillRect(lerp(x0, x1, fly), lerp(y0, y1, fly), z, z);
        }
      }
      if (sew > 0) { ctx.globalAlpha = sew; patch(ctx, px, py, s, kind, isUp(pc, pr), sew); }
    }
    // the other 360 caches, from the center outwards
    let shown = 24;
    if (t > 0.5) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const C = Math.floor(c / BIG), R = Math.floor(r / BIG);
      if (c === C * BIG + (C < 4 ? 3 : 0) && r === R * BIG + (R === 0 ? 3 : R === 1 ? 1 : 0)) continue;
      const d = Math.hypot((c - 15.5) / 16, (r - 5.5) / 9), a = 0.55 + d * 0.3, v = phase(t, a, a + 0.08);
      if (v <= 0) continue;
      shown += 1; ctx.globalAlpha = v; const z = s * lerp(0.55, 1, v), o = (s - z) / 2;
      patch(ctx, X + c * s + o, Y + r * s + o, z, ring(c, r), isUp(c, r), v);
    }
    ctx.globalAlpha = 1;
    if (hover) {
      ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(3, s * 0.12);
      if (t >= 1) ctx.strokeRect(X + hover.c * s, Y + hover.r * s, s, s);
      else if (t <= 0) ctx.strokeRect(X + Math.floor(hover.c / 4) * q, Y + Math.floor(hover.r / 4) * q, q, q);
    }
    ctx.restore();
    return { documents: t < 0.5 ? 24 : shown, height: H };
  }
  window.Quilt = { draw, patch, ring, isUp, PAL, COLS, ROWS, ease, phase, lerp, clamp, rng };
})();
