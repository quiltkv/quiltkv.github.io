(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, dpr = () => Math.min(2.5, devicePixelRatio || 1);
  const el = (n, c, t) => { const e = document.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; return e; };
  const press = (box, b) => $$("button", box).forEach((x) => x.setAttribute("aria-pressed", x === b));
  const inView = (e, f, m) => { const o = new IntersectionObserver((r) => { if (r[0].isIntersecting) { o.disconnect(); f(); } }, { rootMargin: m || "0px" }); o.observe(e); };
  function animate(ms, step, done) { if (still) { step(1); if (done) done(); return () => {}; } let id, t0; const f = (t) => { t0 = t0 || t; const k = Math.min(1, (t - t0) / ms); step(k); if (k < 1) id = requestAnimationFrame(f); else if (done) done(); }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }
  const D = window.DEMO, G = window.PAGE;

  /* memory drawn to scale */
  (function () {
    const cv = $("#quilt"), box = cv.parentElement, T = Charts.tip(box), full = G.systems[0], ours = G.systems.find((r) => r.name === "QuiltKV"); let t = 1, stop = () => {}, hover = null;
    function draw() { const W = box.clientWidth, H = W * Quilt.ROWS / Quilt.COLS, k = dpr(); if (cv.width !== Math.round(W * k)) { cv.width = Math.round(W * k); cv.height = Math.round(H * k); }
      const c = cv.getContext("2d"); c.setTransform(k, 0, 0, k, 0, 0); const r = Quilt.draw(c, 0, 0, W, t, hover), s = t < 0.5 ? full : ours;
      $("#q-docs").textContent = r.documents; $("#q-gb").textContent = s.gb; $("#q-tps").textContent = s.tps.toLocaleString("en-US");
      $("#q-full").setAttribute("aria-pressed", t < 0.5); $("#q-ours").setAttribute("aria-pressed", t >= 0.5); }
    const go = (a, b, ms) => { stop(); hover = null; T.hide(); stop = animate(ms, (k) => { t = a + (b - a) * k; draw(); }); };
    const play = () => go(0, 1, 5200);
    $("#q-full").onclick = () => { stop(); t = 0; draw(); }; $("#q-ours").onclick = () => { stop(); t = 1; draw(); }; $("#q-play").onclick = play;
    cv.addEventListener("pointermove", (e) => { if (t > 0 && t < 1) return; const r = cv.getBoundingClientRect(), s = r.width / Quilt.COLS, c = Math.min(31, Math.floor((e.clientX - r.left) / s)), w = Math.min(11, Math.floor((e.clientY - r.top) / s)); hover = { c, r: w }; draw();
      const n = t ? w * 32 + c + 1 : Math.floor(w / 4) * 8 + Math.floor(c / 4) + 1; T.show((t ? c + 0.5 : Math.floor(c / 4) * 4 + 2) * s, (t ? w : Math.floor(w / 4) * 4) * s, `Document ${n} of ${t ? 384 : 24}`, [{ name: t ? "5% kept" : "full cache", value: t ? ours.gb : full.gb, color: "#1F2430" }]); });
    cv.addEventListener("pointerleave", () => { hover = null; T.hide(); draw(); });
    new ResizeObserver(draw).observe(box); draw(); if (!still) inView(cv, play, "-25% 0px");
  })();

  Charts.curve($("#c-curve")); Charts.reuse($("#c-reuse"));

  /* a figure of arch.js that redraws at the width of its box */
  const cache = document.createElement("canvas");
  function paint(cv, fn) { const st = getComputedStyle(cv.parentElement), W = Math.floor(cv.parentElement.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight)), k = dpr(), H = Math.ceil(fn(cache.getContext("2d"), W)); if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) { cv.width = Math.round(W * k); cv.height = Math.round(H * k); cv.style.height = H + "px"; } const c = cv.getContext("2d"); c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); fn(c, W, 1); return W; }
  const watch = (cv, f) => { let w = 0; new ResizeObserver(() => { const n = cv.parentElement.clientWidth; if (n !== w) { w = n; f(); } }).observe(cv.parentElement); document.fonts.ready.then(f); };
  const fonts = Promise.all(["400", "500", "600", "700", "italic 400"].map((w) => document.fonts.load(`${w} 20px "IBM Plex Sans"`)));

  /* the overview figure plays once and then rests on the complete state */
  (function () {
    const box = $("#live"), cv = $("#a-infer"), B = $$(".tabs button", box), txt = $("#a-text"), pb = $("#a-play"), S = Arch.STEPS, ghost = document.createElement("canvas");
    const SAY = ["Qwen3-8B processes the document once and writes one KV pair per token in each of its 288 heads.", "Two passes without a question measure how much attention every pair receives. The Selector turns both values into one score, and only the pairs above a single threshold stay.", "Before the other pairs are deleted, learned restore tokens attend to the full cache. Local tokens cover one region each, global tokens cover the whole document, and all of them write new KV pairs.", "The question arrives after compression. From the kept pairs and the restore pairs, the unchanged model answers it and every later question."];
    let t = Arch.END, id = 0, stop = 0, gw = 0, step = -1;
    const at = () => { let i = 0; while (i < 3 && t >= S[i + 1][0]) i++; return i; };
    function draw() { paint(cv, (c, W, real) => { if (!real) return Arch.infer(c, W, Arch.END); if (t < Arch.END) { const k = dpr(), H = cv.height / k; if (gw !== cv.width) { gw = cv.width; ghost.width = cv.width; ghost.height = cv.height; const g = ghost.getContext("2d"); g.scale(k, k); Arch.infer(g, W, Arch.END); } c.save(); c.globalAlpha = 0.13; c.drawImage(ghost, 0, 0, W, H); c.restore(); } return Arch.infer(c, W, t); });
      const n = at(); if (n !== step) { step = n; txt.textContent = SAY[n]; B.forEach((b, i) => (i === n ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"))); }
      B.forEach((b, i) => b.style.setProperty("--p", i < n ? 1 : i > n ? 0 : (t - S[i][0]) / (S[i][1] - S[i][0]))); }
    const label = () => (pb.textContent = id ? "Pause" : t >= Arch.END ? "Replay" : "Play"), halt = () => { cancelAnimationFrame(id); id = 0; label(); };
    function run(a, b) { halt(); if (still) { t = b; draw(); return label(); } t = a; stop = b; let last = 0; const f = (n) => { if (last) t = Math.min(stop, t + Math.min(0.1, (n - last) / 1000)); last = n; draw(); if (t < stop) id = requestAnimationFrame(f); else halt(); }; id = requestAnimationFrame(f); label(); }
    const go = (i) => { i = Math.max(0, Math.min(3, i)); run(S[i][0], i === 3 ? Arch.END : S[i][1] - 0.02); };
    pb.onclick = () => (id ? halt() : run(t >= Arch.END ? 0 : t, Arch.END)); B.forEach((b, i) => (b.onclick = () => go(i)));
    box.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go(at() + d); } });
    watch(cv, () => { gw = 0; draw(); }); label(); window.LIVE = { set: (v) => { halt(); t = v; draw(); label(); } };
    fonts.then(() => { gw = 0; draw(); if (!still && !/[?&]still/.test(location.search)) inView(cv, () => setTimeout(() => { if (!id && t >= Arch.END) run(0, Arch.END); }, 700), "-15% 0px"); });
  })();

  /* the figures of the architecture section */
  (function () {
    for (const im of $$(".eq img")) { const f = () => (im.style.width = im.naturalWidth * 1.7 + "px"); im.complete && im.naturalWidth ? f() : (im.onload = f); }
    const sc = $("#a-scores"), ds = () => paint(sc, Arch.scores); watch(sc, ds); fonts.then(ds);
    const mk = $("#a-mask"), row = $("#a-row"); let hot = null; const dm = () => { paint(mk, (c, W) => Arch.mask(c, W, hot)); const r = (hot >> 1) + 1;
      row.textContent = hot == null ? "A local token attends to all kept pairs, to the evicted pairs of its own region and to the local tokens of that region up to itself. A global token attends to the whole document and to all restore tokens up to itself." : hot < 14 ? `Restore token ${hot + 1} is a local token of region ${r}. It attends to all kept pairs, to the evicted pairs of region ${r} and to the local tokens of region ${r} up to itself.` : `Restore token ${hot + 1} is a global token. It attends to the whole document and to all restore tokens up to itself.`; };
    watch(mk, dm); fonts.then(dm); const set = (v) => { if (v !== hot) { hot = v; dm(); } };
    mk.addEventListener("pointermove", (e) => set(Arch.mask.row(e.clientY - mk.getBoundingClientRect().top))); mk.addEventListener("pointerleave", () => set(null));
    mk.addEventListener("keydown", (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); set(hot == null ? (d > 0 ? 0 : 15) : Math.max(0, Math.min(15, hot + d))); } else if (e.key === "Escape") set(null); });
    const ce = $("#a-cells"); XRay.load("QuiltKV", "5").then((p) => { const n = p.head.map((v) => Math.round(v * D.T)); let g = 0; const mean = 60; for (let i = 0; i < 288; i++) if (Math.abs(n[i] - mean) < Math.abs(n[g] - mean)) g = i; const f = () => { paint(ce, (c, W) => Arch.cells(c, W, p.bits, g)); $("#a-n").textContent = Arch.cells.kept; }; ce.dataset.head = g; watch(ce, f); fonts.then(f); });
    const tr = $("#a-train"); let t = Arch.TEND; const dt = () => paint(tr, (c, W, real) => Arch.train(c, W, real ? t : 0)); watch(tr, dt); fonts.then(dt); if (!still) inView(tr, () => animate(6200, (k) => { t = k * Arch.TEND; dt(); }), "-25% 0px");
  })();

  /* recorded cache */
  (function () {
    const M = ["QuiltKV", "RestoreKV+", "KVzip+"], cv = $("#x-strip"), box = cv.parentElement, tip = Charts.tip(box); let m = M[0], k = "5", q = 0, pic = null, old = null, t = 1, stop = () => {}, mark = null, timer = null;
    const ks = ["100", ...["12.5", "5", "3"].filter((b) => D.runs.QuiltKV[b])], mb = $("#x-method"), kb = $("#x-kept"), SP = [];
    M.forEach((n) => { const b = el("button", null, n); b.type = "button"; b.onclick = () => { halt(); set(n, k); }; mb.append(b); });
    ks.forEach((n) => { const b = el("button", null, n === "100" ? "Full cache" : n + "%"); b.type = "button"; b.dataset.k = n; b.onclick = () => { halt(); set(m, n); }; kb.append(b); });
    const doc = $("#x-doc"); for (let i = D.doc[0]; i < D.doc[1]; i++) { const s = el("span", null, D.tokens[i]); s.dataset.i = i; SP[i] = s; doc.append(s); }
    const H = () => (box.clientWidth < 620 ? 240 : 400), slot = () => (box.clientWidth < 620 ? 44 : 84), nres = () => (k === "100" ? 0 : XRay.run(m, k).restore), top = 14;
    function draw() { if (!pic) return; const W = box.clientWidth, h = H(), r = dpr(); cv.width = W * r; cv.height = (h + top) * r; cv.style.height = h + top + "px"; const c = cv.getContext("2d"); c.scale(r, r);
      const tw = XRay.draw(c, 0, top, W, h, old || pic, old ? pic : null, t, { slot: slot(), restore: nres(), ralpha: t }), e = D.questions[q].ev; c.fillStyle = "#1F2430";
      if (e) { const x = e[0] / D.T * tw, w = Math.max(5, (e[1] - e[0]) / D.T * tw); c.fillRect(x, 5, w, 5); c.globalAlpha = 0.5; c.fillRect(x - 1, top, 1, h); c.fillRect(x + w, top, 1, h); c.globalAlpha = 1; }
      if (mark != null) { c.globalAlpha = 0.8; c.fillRect((mark + 0.5) / D.T * tw - 0.75, 0, 1.5, h + top); c.globalAlpha = 1; } }
    async function set(nm, nk) { if (nk !== "100" && !XRay.run(nm, nk)) return; m = nm; k = nk; const p = await XRay.load(m, k); if (m !== nm || k !== nk) return; stop(); old = pic; pic = p; stop = animate(old ? 700 : 1, (v) => { t = v; draw(); }, () => { old = null; draw(); });
      $$("button", mb).forEach((b) => { b.setAttribute("aria-pressed", b.textContent === m && k !== "100"); b.disabled = false; }); $$("button", kb).forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === k));
      const mx = Math.max(...p.token.slice(12)); SP.forEach((s, i) => { s.style.background = `rgba(68,119,170,${k === "100" ? 0.3 : Math.min(1, p.token[i] / mx) * 0.62})`; });
      const R = k === "100" ? null : XRay.run(m, k); $("#x-fact").textContent = k === "100" ? `${(D.T * 288).toLocaleString("en-US")} pairs` : `${(R.pairs + R.restore * 288).toLocaleString("en-US")} of ${(D.T * 288).toLocaleString("en-US")} pairs`;
      $("#x-tint").textContent = k === "100" ? "Every head keeps every token." : `Darker words stay in more heads, up to ${Math.round(mx * 100)}% of the 288 heads here.`; list(); }
    const ansOf = (n) => (n === "full" ? D.full : ((D.runs[n] || {})[k === "100" ? "5" : k] || {}).answers), mark9 = (z) => { const miss = z.ok == null && /not (mentioned|provided)/.test(z.a); return el("span", "mark " + (z.ok || miss ? "y" : "n"), z.ok == null ? (miss ? "says it is missing" : "wrong code") : z.ok ? "right" : "wrong"); };
    function list() { const b = $("#x-qs"), a = k === "100" ? D.full : ansOf(m), who = k === "100" ? "The full cache" : `${m} at ${k}% kept`; b.replaceChildren();
      $("#x-score").textContent = `${who} answers ${a.filter((x) => x.ok).length} of 8 correctly. The ninth has no answer in the logbook.`;
      D.questions.forEach((x, i) => { const r = el("button"); r.type = "button"; r.setAttribute("aria-pressed", i === q); const s = mark9(a[i]); r.append(el("span", null, x.q), s); r.onclick = () => { q = i; list(); draw(); evid(true); }; b.append(r); });
      const o = $("#x-ans"); o.replaceChildren(); const kk = k === "100" ? "5" : k; for (const [n, l] of [["full", "Full cache"], ...M.map((v) => [v, `${v}, ${kk}%`])]) { const z = ansOf(n); if (!z) continue; const r = el("div", "row" + (n === "QuiltKV" ? " ours" : "")); r.append(el("div", "m", l)); const d = el("div"); d.append(mark9(z[q])); d.append(document.createTextNode(z[q].a)); r.append(d); o.append(r); } evid(false); }
    function evid(scroll) { SP.forEach((s) => s.classList.remove("ev")); const e = D.questions[q].ev; if (!e) return; for (let i = e[0]; i < e[1]; i++) SP[i].classList.add("ev"); if (scroll) doc.scrollTo({ top: SP[e[0]].offsetTop - 120, behavior: still ? "auto" : "smooth" }); }
    const at = (i) => { if (mark != null && SP[mark]) SP[mark].classList.remove("hot"); mark = i; if (i != null && SP[i]) SP[i].classList.add("hot"); draw(); };
    doc.addEventListener("pointerover", (e) => { const i = e.target.dataset.i; at(i ? +i : null); }); doc.addEventListener("pointerleave", () => at(null));
    cv.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(), tw = r.width - slot(), i = Math.floor((e.clientX - r.left) / tw * D.T), g = Math.floor((e.clientY - r.top - top) / H() * 288); if (i < 0 || i >= D.T || g < 0 || g > 287) { at(null); return tip.hide(); } at(i); tip.show(e.clientX - r.left, e.clientY - r.top, `Layer ${Math.floor(g / 8) + 1}, head ${g % 8 + 1}`, [{ name: "of its pairs stay", value: (pic.head[g] * 100).toFixed(1) + "%", color: "#1F2430" }, { name: `of the heads keep “${(D.tokens[i] || "").trim()}”`.replace(/[“”]/g, '"'), value: (pic.token[i] * 100).toFixed(1) + "%", color: "#1F2430" }]); });
    cv.addEventListener("click", () => { if (mark != null && SP[mark]) doc.scrollTo({ top: SP[mark].offsetTop - 160, behavior: still ? "auto" : "smooth" }); }); cv.addEventListener("pointerleave", () => { at(null); tip.hide(); });
    const pb = $("#x-play"), halt = () => { clearInterval(timer); timer = null; pb.textContent = "Play"; };
    pb.onclick = () => { if (timer) return halt(); let i = 0; pb.textContent = "Stop"; set(m, ks[0]); timer = setInterval(() => { i++; if (i >= ks.length) return halt(); set(m, ks[i]); }, 1700); };
    new ResizeObserver(draw).observe(box); set(m, k).then(() => evid(true));
  })();

  /* results */
  const T = $("#r-table"), kept = (v) => { Charts.heatTable(T, v); Charts.lost($("#r-lost"), v); $("#r-lost-c").textContent = `Qwen3-8B at ${v}% kept, 650 RULER-4K test rows.`; };
  $$("#r-kept button").forEach((b) => (b.onclick = () => { press($("#r-kept"), b); kept(+b.dataset.k); })); let kv = 5; $$("#r-kept button").forEach((b) => b.addEventListener("click", () => (kv = +b.dataset.k))); kept(5); let lw = 0; new ResizeObserver(() => { const w = $("#r-lost").clientWidth; if (w === lw) return; lw = w; Charts.lost($("#r-lost"), kv); Charts.cost($("#r-cost")); }).observe($("#r-lost"));
  (function () { const cv = $("#heads"), box = $("#h-box"), tip = Charts.tip(box), info = (key) => { const h = G.heads[key], b = { "0.875": "12.5%", "0.95": "5%", "0.97": "3%" }[key]; $("#h-cap").textContent = `The filled part of a cell is the share of its pairs that a head keeps. At ${b} kept the shares run from ${h.min}% to ${h.max}%. Qwen3-8B, mean over ${h.n} RULER-4K development contexts, layers from left to right.`; Charts.heads(cv, null, key); }; let key = "0.95";
    $$("#h-kept button").forEach((b) => (b.onclick = () => { press($("#h-kept"), b); key = b.dataset.k; info(key); })); new ResizeObserver(() => info(key)).observe(box); document.fonts.ready.then(() => info(key));
    cv.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(), a = cv._at(e.clientX - r.left, e.clientY - r.top); if (!a) return tip.hide(); tip.show(a.x, a.y, `Layer ${a.l + 1}, head ${a.k + 1}`, [{ name: "of its pairs stay", value: (a.v * 100).toFixed(1) + "%", color: "#1F5AA6" }]); }); cv.addEventListener("pointerleave", () => tip.hide()); })();
  $("#r-beyond").append(Charts.table(["Method", ...G.beyondHead], G.beyond.map((r) => [r.name.replace(", ours", ", our run"), ...r.v.map((x) => (x === "--" ? "not reported" : x))])));
  $("#r-systems").append(Charts.table(["Cache", "Kept", "Memory per document", "Largest batch", "Output tokens per second", "RULER-4K, %"], G.systems.map((r) => [r.name + (r.note ? ", " + r.note : ""), r.kept, r.gb, String(r.batch), r.tps.toLocaleString("en-US"), r.ruler === "--" ? "" : r.ruler])));

  $("#copy").onclick = async () => { const b = $("#copy"); try { await navigator.clipboard.writeText($("#bib").textContent); b.textContent = "Copied"; } catch (e) { const s = getSelection(), r = document.createRange(); r.selectNodeContents($("#bib")); s.removeAllRanges(); s.addRange(r); b.textContent = "Selected"; } setTimeout(() => (b.textContent = "Copy"), 1600); };
  if (window.TRANSCRIPT) window.TRANSCRIPT.forEach((x) => $("#transcript").append(el("p", null, x)));
  const links = $$("nav.toc a"), secs = links.map((a) => $(a.getAttribute("href"))), f = () => { let c = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < 160) c = i; }); links.forEach((a, i) => a.classList.toggle("here", i === c)); }; addEventListener("scroll", f, { passive: true }); f();
})();
