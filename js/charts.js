/* Charts of the page, drawn as SVG with the page font. QuiltKV is blue, every baseline is gray and named at its line end. */
(function () {
  const NS = "http://www.w3.org/2000/svg", OURS = "#1F5AA6", REST = "#EE7733", INK = "#1F2430", G1 = "#5F6675", G2 = "#8A909D", GRID = "#E9EBEF";
  const el = (n, a, p, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; if (p) p.append(e); return e; };
  const h = (n, c, t) => { const e = document.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; return e; };
  const fmt = (v) => (Number.isInteger(v * 10) ? v.toFixed(1) : v.toFixed(2));

  function tip(box) {
    const t = h("div", "tip"); box.append(t);
    return { show(x, y, title, rows) {
      t.replaceChildren(h("div", null, title));
      for (const r of rows) { const d = h("div", "r"), k = h("i"); k.style.borderTopColor = r.color; k.style.borderTopStyle = r.dash ? "dashed" : "solid"; d.append(k, h("b", null, r.value), h("span", null, r.name)); t.append(d); }
      t.classList.add("on"); const w = t.offsetWidth; t.style.left = Math.max(0, Math.min(box.clientWidth - w, x - w / 2)) + "px"; t.style.top = y - t.offsetHeight - 12 + "px";
    }, hide() { t.classList.remove("on"); } };
  }
  function table(head, rows, ours) {
    const t = h("table"), hd = h("thead"), b = h("tbody"), r = h("tr"); head.forEach((x) => r.append(h("th", null, x))); hd.append(r); t.append(hd, b);
    for (const x of rows) { const tr = h("tr", x[0].startsWith(ours || "QuiltKV") ? "ours" : ""); x.forEach((v) => tr.append(h("td", null, typeof v === "number" ? fmt(v) : v))); b.append(tr); }
    return t;
  }
  function numbers(box, head, rows) { const d = h("details", "nums"), s = h("div", "scroll"); d.append(h("summary", null, "Show the numbers")); s.append(table(head, rows)); d.append(s); box.insertBefore(d, box.querySelector("figcaption")); }
  function spread(labels, gap, lo, hi) { labels.sort((a, b) => a.y - b.y); for (let k = 0; k < 40; k++) for (let i = 1; i < labels.length; i++) { const d = gap - (labels[i].y - labels[i - 1].y); if (d > 0) { labels[i - 1].y -= d / 2; labels[i].y += d / 2; } } labels.forEach((l) => (l.y = Math.max(lo, Math.min(hi, l.y)))); return labels; }

  /* draws fn(host, width) again when the width of the column changes, so the text keeps its size on a phone */
  function fit(box, fn, wide) {
    const host = h("div", "host"), cap = box.querySelector("figcaption"); box.insertBefore(host, cap); let last = 0;
    const go = () => { const w = Math.max(300, Math.min(wide || 540, Math.round(box.clientWidth))); if (w === last) return; last = w; host.replaceChildren(); fn(host, w); }; go(); new ResizeObserver(go).observe(box);
  }
  /* lines: series over positions xs, names at the right end, crosshair with every series */
  function lines(box, o) {
    const W = o.W, H = o.H || 330, L = 38, R = o.right, Tp = 16, B = o.bottom || 56, X = (i) => L + 14 + o.pos[i] * (W - L - R - 28), Y = (v) => Tp + (o.max - v) / (o.max - o.min) * (H - Tp - B);
    const s = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": o.label }); box.append(s);
    for (const v of o.ticks) { el("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: GRID }, s); el("text", { x: L - 8, y: Y(v) + 4, "text-anchor": "end" }, s, v); }
    el("line", { x1: L, x2: W - R, y1: Y(o.min), y2: Y(o.min), stroke: INK }, s);
    const tight = (i) => i + 1 < o.x.length && X(i + 1) - X(i) < 34;
    o.x.forEach((x, i) => el("text", { x: X(i) + (tight(i) ? 7 : 0), y: H - B + 19, "text-anchor": tight(i) ? "end" : "middle" }, s, x));
    if (o.budget) o.budget.forEach((b, i) => { const z = 20, x = X(i) - z / 2, y = H - B + 27; el("rect", { x, y, width: z, height: z, fill: "#fff", stroke: G2 }, s); const f = z * z * b / 100; const e = Math.sqrt(f); el("rect", { x, y: y + z - e, width: e, height: e, fill: INK }, s); });
    if (o.xname) el("text", { x: (L + W - R) / 2, y: H - 0, "text-anchor": "middle" }, s, o.xname);
    if (o.ref) { el("line", { x1: L, x2: W - R, y1: Y(o.ref.v), y2: Y(o.ref.v), stroke: INK, "stroke-dasharray": "5 4", "stroke-width": 1.3 }, s); }
    const cross = el("line", { y1: Tp, y2: Y(o.min), stroke: INK, opacity: 0 }, s), labels = [];
    const order = [...o.series].sort((a, b) => (a.ours ? 1 : 0) - (b.ours ? 1 : 0));
    for (const r of order) {
      const c = r.ours ? OURS : r.name.startsWith("RestoreKV+") ? REST : r.dash ? G2 : G1; r.color = c;
      el("polyline", { points: r.v.map((v, i) => `${X(i)},${Y(v)}`).join(" "), fill: "none", stroke: c, "stroke-width": r.ours ? 4 : 2.5, "stroke-dasharray": r.dash || "none", "stroke-linejoin": "round", "stroke-linecap": "round" }, s);
      r.v.forEach((v, i) => el("circle", { cx: X(i), cy: Y(v), r: r.ours ? 6 : 5, fill: c, stroke: "#fff", "stroke-width": 2 }, s));
      labels.push({ y: Y(r.v.at(-1)), y0: Y(r.v.at(-1)), r });
    }
    if (o.ref) labels.push({ y: Y(o.ref.v), y0: Y(o.ref.v), ref: o.ref });
    for (const l of spread(labels, 18, Tp, H - B)) {
      const n = l.ref ? l.ref.name : l.r.name, v = l.ref ? l.ref.v : l.r.v.at(-1), t = el("text", { x: W - R + 8, y: l.y + 4.5 }, s);
      const a = el("tspan", { style: `font-weight:600;fill:${l.r && l.r.ours ? OURS : INK}` }, t, fmt(v) + " "); el("tspan", { style: l.r && l.r.ours ? `font-weight:600;fill:${OURS}` : "" }, t, n);
      if (!l.ref && Math.abs(l.y - l.y0) > 5) el("line", { x1: X(o.x.length - 1) + 7, y1: l.y0, x2: W - R + 5, y2: l.y, stroke: "#C5C9D1" }, s);
    }
    const T = tip(box), hit = el("rect", { x: L, y: Tp, width: W - L - R, height: H - Tp - B, fill: "transparent", tabindex: 0, "aria-label": "Read values with the arrow keys" }, s); let cur = o.x.length - 1;
    const show = (i) => { cur = i; cross.setAttribute("x1", X(i)); cross.setAttribute("x2", X(i)); cross.setAttribute("opacity", 0.35); const k = s.clientWidth / W, r = [...o.series].sort((a, b) => b.v[i] - a.v[i]).map((q) => ({ name: q.name, value: fmt(q.v[i]), color: q.color, dash: q.dash }));
      if (o.ref) r.unshift({ name: o.ref.name, value: fmt(o.ref.v), color: INK, dash: 1 }); T.show(X(i) * k, s.offsetTop + s.getBoundingClientRect().top - box.getBoundingClientRect().top + Tp * k, o.tipx(i), r); };
    const hide = () => { cross.setAttribute("opacity", 0); T.hide(); };
    hit.addEventListener("pointermove", (e) => { const p = (e.clientX - s.getBoundingClientRect().left) / s.clientWidth * W; let b = 0; o.x.forEach((_, i) => { if (Math.abs(X(i) - p) < Math.abs(X(b) - p)) b = i; }); show(b); });
    hit.addEventListener("pointerleave", hide); hit.addEventListener("focus", () => show(cur)); hit.addEventListener("blur", hide);
    hit.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); show(Math.max(0, Math.min(o.x.length - 1, cur + d))); } });
  }

  function curve(box) {
    const c = PAGE.curve, lo = Math.log(12.5), hi = Math.log(3);
    fit(box, (host, W) => lines(host, { W, label: "RULER-4K average against kept fraction for QuiltKV, RestoreKV+ and KVzip+", min: 20, max: 100, ticks: [20, 40, 60, 80, 100], right: 138, bottom: 74, H: 380, x: c.kept.map((k) => k + "%"), budget: c.kept,
      pos: c.kept.map((k) => (Math.log(k) - lo) / (hi - lo)), xname: "KV pairs kept, log scale", ref: { v: c.full, name: "full cache" }, tipx: (i) => c.kept[i] + "% kept",
      series: [{ name: "QuiltKV", v: c.series.QuiltKV, ours: 1 }, { name: "RestoreKV+", v: c.series["RestoreKV+"] }, { name: "KVzip+", v: c.series["KVzip+"], dash: "6 4" }] }));
    numbers(box, ["Average, %", ...c.kept.map((k) => k + "% kept")], [["Full cache", ...c.kept.map(() => c.full)], ...["QuiltKV", "RestoreKV+", "KVzip+"].map((n) => [n, ...c.series[n]])]);
  }
  function reuse(box) {
    const q = PAGE.reuse, dash = { SnapKV: "2 4", "AdaKV-SnapKV": "8 3", "KVzip+": "6 4" };
    fit(box, (host, W) => lines(host, { W, label: "Accuracy on the first question and on questions 2 to 4 answered from the same compressed cache", min: 0, max: 100, ticks: [0, 20, 40, 60, 80, 100], right: 190, bottom: 74, H: 380, x: W < 420 ? ["1st", "2nd to 4th"] : ["Question 1", "Questions 2 to 4"], pos: W < 420 ? [0, 0.86] : [0.08, 0.9],
      tipx: (i) => ["Question 1", "Questions 2 to 4"][i], series: q.map((r) => ({ name: r.name + (r.kept === "100%" ? "" : ", " + r.kept), v: [r.first, r.later], ours: r.name === "QuiltKV", dash: dash[r.name] })) }));
    numbers(box, ["String match, %", "Kept", "Question 1", "Questions 2 to 4"], q.map((r) => [r.name, r.kept, r.first, r.later]));
  }
  function bars(box, items, o) {
    box.replaceChildren(); const W = Math.max(300, Math.min(540, box.clientWidth || 540)), rh = 40, H = items.length * rh + 26, L = 150, R = 62, max = o.max, X = (v) => L + v / max * (W - L - R);
    const s = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": o.label });
    items.forEach((it, i) => { const y = i * rh + 6, c = it.ours ? OURS : it.name === "RestoreKV+" ? REST : "#B4B9C5", w = Math.max(2, X(it.v) - L), r = Math.min(4, w / 2);
      el("text", { x: L - 10, y: y + 18.5, "text-anchor": "end", style: it.ours ? `font-weight:600;fill:${OURS}` : `fill:${INK}` }, s, it.name);
      const p = el("path", { d: `M${L},${y}h${w - r}a${r},${r} 0 0 1 ${r},${r}v${27 - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${-(w - r)}z`, fill: c }, s); el("title", {}, p, `${it.name}: ${it.label}`);
      el("text", { x: X(it.v) + 8, y: y + 18.5, class: "strong" }, s, it.label); });
    el("line", { x1: L, x2: L, y1: 0, y2: items.length * rh, stroke: INK }, s); box.append(s);
  }
  const lum = (m) => m.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  function heatTable(box, kept) {
    const R = PAGE.ruler, blk = R.blocks.find((b) => b.kept === kept), t = h("table"), hd = h("thead"), b = h("tbody"), tr = h("tr"); box.replaceChildren();
    ["Method", ...R.tasks, "Avg"].forEach((x) => { const c = h("th", null, x); if (x !== "Method" && x !== "Avg") c.style.textAlign = "center"; tr.append(c); }); hd.append(tr); t.append(hd, b);
    const row = (name, v, avg, ours) => { const r = h("tr", ours ? "ours" : ""); r.append(h("td", null, name));
      if (v) v.forEach((x) => { const c = h("td", "heat", Number.isInteger(x) ? x : x.toFixed(1)), a = x / 100; const k = Math.pow(a, 2.4) * 0.92, m = [31, 78, 137].map((z) => Math.round(255 + (z - 255) * k)); c.style.background = `rgb(${m})`; c.style.color = 1.05 / (lum(m) + 0.05) > 4.5 ? "#fff" : INK; r.append(c); });
      else { const c = h("td", null, "scores per task not reported"); c.colSpan = 13; c.style.textAlign = "center"; c.style.color = "#737A89"; r.append(c); }
      r.append(h("td", null, avg)); b.append(r); };
    const grp = (x) => { const r = h("tr", "grp"), c = h("td", null, x); c.colSpan = 15; r.append(c); b.append(r); };
    row("Full cache", R.full.slice(0, 13), R.full[13]);
    grp("Context plus generated questions (Attic) or gradients (KVgrad)"); blk.rows.filter((r) => r.group === "extra").forEach((r) => row(r.name, r.scores, r.avg));
    grp("Context only"); blk.rows.filter((r) => r.group === "context").forEach((r) => row(r.name, r.scores, r.avg, r.name === "QuiltKV"));
    box.append(t);
  }
  function lost(box, kept) { box.replaceChildren(); const i = kept === 5 ? 0 : 1; bars(box, PAGE.fidelity.map((r) => ({ name: r.name, v: +r.v[i], label: r.v[i] + "%", ours: r.name === "QuiltKV" })), { max: 80, label: `Share of rows the full cache answers and the compressed cache does not, ${kept}% kept` }); }
  function cost(box) {
    const pick = ["Full cache (prefill)", "KVzip+", "RestoreKV+", "QuiltKV", "KVgrad"], rows = pick.map((n) => PAGE.cost.find((r) => r.name === n));
    bars(box, rows.map((r) => ({ name: r.name === "Full cache (prefill)" ? "Prefill alone" : r.name + (r.name === "KVgrad" ? " *" : ""), v: +r.v[1], label: r.v[1] + " s", ours: r.name === "QuiltKV" })), { max: 38, label: "Seconds from the start of prefill to a compressed cache, 11.8K tokens" });
  }

  /* 36 x 8 heads: share of its pairs that each head keeps */
  function heads(canvas, info, key) {
    const D = PAGE.heads[key], dpr = Math.min(2, devicePixelRatio || 1), W = canvas.clientWidth, narrow = W < 620, gx = narrow ? 24 : 36, cw = (W - gx) / 36, ch = narrow ? 17 : 30, H = ch * 8 + 24; canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.height = H + "px";
    const c = canvas.getContext("2d"); c.scale(dpr, dpr); c.font = "13px 'IBM Plex Sans'"; c.fillStyle = "#4B5262"; c.textAlign = "center";
    for (let l = 0; l < 36; l++) { for (let k = 0; k < 8; k++) { const v = D.head[l][k] / 100, x = gx + l * cw, y = k * ch; c.fillStyle = "#E9ECF4"; c.fillRect(x + 1, y + 1, cw - 2, ch - 2); c.fillStyle = OURS; const hh = (ch - 2) * v; c.fillRect(x + 1, y + ch - 1 - hh, cw - 2, hh); }
      if ((l + 1) % (narrow ? 12 : 6) === 0 || l === 0) { c.fillStyle = "#4B5262"; c.textAlign = l === 35 ? "right" : "center"; c.fillText(l + 1, l === 35 ? W : gx + (l + 0.5) * cw, H - 6); c.textAlign = "center"; } }
    c.save(); c.translate(12, ch * 4); c.rotate(-Math.PI / 2); c.fillStyle = "#4B5262"; c.fillText("8 KV heads", 0, 0); c.restore();
    canvas._at = (px, py) => { const l = Math.floor((px - gx) / cw), k = Math.floor(py / ch); return l >= 0 && l < 36 && k >= 0 && k < 8 ? { l, k, v: D.head[l][k], x: gx + (l + 0.5) * cw, y: k * ch } : null; };
  }
  window.Charts = { curve, reuse, heatTable, lost, cost, heads, tip, table, fmt };
})();
