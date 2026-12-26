/* One recorded cache. Rows are the 288 heads, columns the tokens of the document, a colored point is a KV pair that is kept.
   Colors name the seven regions that the local restore tokens cover. */
(function () {
  const REG = ["#B45A69", "#7A7A29", "#117733", "#3A9082", "#882255", "#B26A12", "#4477AA"], GLOBAL = "#332288", BG = [246, 246, 244];
  const D = window.DEMO, T = D.T, cache = new Map(), hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const RGB = REG.map(hex), regionOf = (t) => { let r = 0; while (r < 6 && t >= D.regions[r + 1]) r++; return r; };
  const run = (m, k) => (k === "100" ? null : (D.runs[m] || {})[k]);

  function paint(bits) {
    const c = document.createElement("canvas"); c.width = T; c.height = 288; const g = c.getContext("2d"), im = g.createImageData(T, 288), d = im.data;
    for (let t = 0; t < T; t++) { const col = RGB[regionOf(t)]; for (let r = 0; r < 288; r++) { const i = (r * T + t) * 4, v = bits ? (bits[r * T + t] ? col : BG) : col; d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255; } }
    g.putImageData(im, 0, 0);
    const head = new Float32Array(288), tk = new Float32Array(T);
    for (let r = 0; r < 288; r++) for (let t = 0; t < T; t++) if (!bits || bits[r * T + t]) { head[r]++; tk[t]++; }
    return { bits, canvas: c, head: head.map((v) => v / T), token: tk.map((v) => v / 288) };
  }
  function load(m, k) {
    const key = k === "100" ? "full" : m + k; if (cache.has(key)) return cache.get(key);
    const p = k === "100" ? Promise.resolve(paint(null)) : new Promise((ok, bad) => {
      const im = new Image(); im.onerror = bad; im.onload = () => { const c = document.createElement("canvas"); c.width = T; c.height = 288; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, T, 288).data, b = new Uint8Array(T * 288); for (let i = 0; i < b.length; i++) b[i] = d[i * 4] > 127 ? 1 : 0; ok(paint(b)); }; im.src = run(m, k).mask; });
    cache.set(key, p); return p;
  }
  /* draws picture a, blended into b by t, inside x, y, w, h. Returns the width of the token part. */
  function draw(ctx, x, y, w, h, a, b, t, o) {
    const n = o.restore || 0, slot = o.slot, tw = w - slot; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.globalAlpha = 1; ctx.drawImage(a.canvas, x, y, tw, h); if (b && t > 0) { ctx.globalAlpha = t; ctx.drawImage(b.canvas, x, y, tw, h); } ctx.globalAlpha = 1;
    ctx.fillStyle = "#fff"; ctx.fillRect(x + tw, y, slot, h);
    if (n) { const g = slot * 0.16, cw = (slot - g) / 16; ctx.globalAlpha = o.ralpha == null ? 1 : o.ralpha;
      for (let i = 0; i < n; i++) { ctx.fillStyle = n === 16 && i < 14 ? REG[i >> 1] : GLOBAL; ctx.fillRect(x + tw + g + i * cw, y, Math.max(1, cw - (cw > 3 ? 1 : 0.4)), h); } ctx.globalAlpha = 1; }
    return tw;
  }
  window.XRay = { load, draw, run, regionOf, REG, GLOBAL };
})();
