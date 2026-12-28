(() => {
  const $ = (id) => document.getElementById("di-" + id);
  const M = window.DIATOMICS.mols;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PSI = "#e0531f", CC = "#2f62d9", DFT = "#8590a0", INK = "#14171f", INK2 = "#434a57", INK3 = "#6a7280", LINE = "#dfe3e9";
  const ROWS = [
    ["Psiformer", "this work", PSI], ["CCSD(T)-F12a", "cc-pVTZ-F12", CC], ["CCSD(T)", "basis-set limit", CC],
    ["r²SCAN", "functional", DFT], ["B3LYP-D3(BJ)", "functional", DFT], ["ωB97M-V", "functional", DFT],
    ["PBE0-D3(BJ)", "functional", DFT], ["Skala-1.1", "machine-learned functional", DFT], ["PBE", "functional", DFT],
  ];
  const sub = (s) => s.replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]);
  const sgn = (v, n = 1) => { const s = Math.abs(v).toFixed(n); return (+s === 0 ? "" : v < 0 ? "−" : "+") + s; };
  const median = (a) => { a = [...a].sort((x, y) => x - y); const n = a.length; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; };
  const el = (p, tag, at = {}, text) => {
    const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in at) e.setAttribute(k, at[k]);
    if (text != null) e.textContent = text;
    p.appendChild(e); return e;
  };
  const text = (p, x, y, s, at = {}) => el(p, "text", { x, y, fill: INK2, "font-size": 14, ...at }, s);
  const setup = (svg, h) => { const w = Math.max(260, svg.clientWidth || svg.parentNode.clientWidth); svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${w} ${h}`); svg.setAttribute("height", h); return w; };
  const ring = (p, x, y, c, full = true, r = 6) => el(p, "circle", { cx: x, cy: y, r, fill: full ? c : "#fff", stroke: full ? "#fff" : c, "stroke-width": full ? 1.5 : 2 });

  /* ---------- Figure 1: every method, every molecule ---------- */
  const s1 = $("s1"), t1 = $("t1");
  let q = "dr", zoom = 0, dots = [], pick = -1, geo = null;
  const RANGE = { dr: [40, 10], dw: [21, 3] }, STEP = { dr: [20, 5], dw: [10, 1] };
  function swarm(xs, r, lim) {
    const y = xs.map(() => 0), put = [], order = xs.map((_, i) => i).sort((a, b) => Math.abs(xs[a]) - Math.abs(xs[b]));
    for (const i of order) {
      let best = 0, gap = -1;
      for (let k = 0; k <= lim; k += 1.5) for (const s of [k, -k]) {
        const g = put.length ? Math.min(...put.map((j) => Math.hypot(xs[i] - xs[j], s - y[j]))) : 99;
        if (g >= 2 * r) { if (gap < 2 * r) { best = s; gap = 99; } } else if (g > gap) { best = s; gap = g; }
      }
      y[i] = best; put.push(i);
    }
    return y;
  }
  function fig1(first) {
    const w0 = s1.clientWidth || 800, small = w0 < 600, rh = small ? 70 : 54, top = 34, H = top + rh * ROWS.length + 34;
    const L = small ? 6 : 186, R = small ? 6 : 104, r = small ? 5 : 6;
    const keep = !first && dots.length && geo && geo.w0 === w0;
    const lim = RANGE[q][zoom], step = STEP[q][zoom], w = keep ? geo.w : setup(s1, H), G = zoom ? 62 : 0, X = (v) => L + G + (w - L - R - 2 * G) * (v + lim) / (2 * lim);
    let g = s1.querySelector(".frame"); if (g) g.remove();
    g = el(s1, "g", { class: "frame" }); s1.prepend(g);
    for (let v = -Math.floor(lim / step) * step; v <= lim; v += step) {
      el(g, "line", { x1: X(v), x2: X(v), y1: top, y2: H - 30, stroke: v ? LINE : INK, "stroke-width": v ? 1 : 1.5 });
      text(g, X(v), H - 10, v ? sgn(v, 0) : "0", { "text-anchor": "middle", fill: INK3 });
    }
    text(g, X(0), 20, "experiment", { "text-anchor": "middle", fill: INK });
    const unit = q === "dr" ? "mÅ" : "%";
    if (!small) text(g, w, 20, "median error", { "text-anchor": "end", fill: INK3 });
    ROWS.forEach(([name, note, c], i) => {
      const y0 = top + i * rh, yc = y0 + (small ? 46 : rh / 2), med = median(M.map((m) => Math.abs(m[q][i])));
      const val = (med + 1e-9).toFixed(q === "dr" ? 1 : 2) + " " + unit;
      if (i === 1 || i === 3) el(g, "line", { x1: 0, x2: w, y1: y0, y2: y0, stroke: LINE });
      if (small) {
        const t = text(g, 0, y0 + 19, "", { fill: INK, "font-weight": 600 }); t.textContent = name;
        text(g, w, y0 + 19, val, { "text-anchor": "end", fill: INK, "font-weight": 600 });
      } else {
        text(g, 0, yc - 2, name, { fill: INK, "font-weight": 600, "font-size": 15.5 }); text(g, 0, yc + 15, note, { fill: INK3, "font-size": 13 });
        text(g, w, yc + 6, val, { "text-anchor": "end", fill: INK, "font-weight": i ? 500 : 700, "font-size": i ? 16 : 19 });
      }
      const xs = M.map((m) => X(m[q][i])), ys = swarm(xs, r, small ? 15 : 19);
      const lo = M.filter((m) => m[q][i] < -lim).length, hi = M.filter((m) => m[q][i] > lim).length;
      const off = { "font-size": 13, fill: INK3 };
      if (lo) text(g, L, yc + 5, `‹ ${lo} more`, off);
      if (hi) text(g, w - R, yc + 5, `${hi} more ›`, { ...off, "text-anchor": "end" });
      M.forEach((m, j) => {
        const id = i * M.length + j, out = Math.abs(m[q][i]) > lim, x = Math.max(L, Math.min(w - R, xs[j]));
        const d = keep ? dots[id] : { i, j, e: ring(s1, first && !calm ? X(0) : x, yc, c, !m.open, r) };
        d.x = x; d.y = yc + ys[j]; d.out = out; dots[id] = d;
        const go = () => { d.e.setAttribute("cx", d.x); d.e.setAttribute("cy", d.y); d.e.style.opacity = d.out ? 0 : ""; };
        first && !calm ? setTimeout(go, 60 + 30 * i) : go();
      });
    });
    if (!keep) dots.length = ROWS.length * M.length;
    geo = { w, w0, X, top, H };
    $("f1t").textContent = q === "dr" ? "Bond lengths: Psiformer is the tightest row" : "Frequencies: Psiformer joins coupled cluster, slightly behind";
    follow(-1);
  }
  function follow(j, near) {
    pick = j;
    s1.querySelectorAll(".path").forEach((e) => e.remove());
    for (const d of dots) { d.e.style.opacity = d.out ? 0 : j < 0 || d.j === j ? "" : 0.13; }
    t1.hidden = j < 0;
    if (j < 0) return;
    const mine = dots.filter((d) => d.j === j && !d.out), m = M[j];
    const p = el(s1, "polyline", { class: "path", points: mine.map((d) => d.x + "," + d.y).join(" "), fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-opacity": 0.5 });
    s1.insertBefore(p, dots[0].e);
    const d = near || dots[j], n = q === "dr" ? 1 : 2, unit = q === "dr" ? " mÅ" : "%";
    t1.replaceChildren();
    const b = document.createElement("b"); b.textContent = sub(m.m) + "  " + sgn(m[q][d.i], n) + unit;
    t1.append(b, document.createElement("br"), ROWS[d.i][0] + (d.i ? "" : `, ±${(q === "dr" ? m.er : m.ew).toFixed(n)}`));
    const box = s1.getBoundingClientRect(), par = $("f1").getBoundingClientRect(), k = box.width / geo.w;
    const x = box.left - par.left + d.x * k, y = box.top - par.top + d.y * k;
    t1.style.left = Math.max(6, Math.min(par.width - t1.offsetWidth - 6, x - t1.offsetWidth / 2)) + "px"; t1.style.top = y - t1.offsetHeight - 14 + "px";
  }
  const track = (ev) => {
    const b = s1.getBoundingClientRect(), k = geo.w / b.width, x = (ev.clientX - b.left) * k, y = (ev.clientY - b.top) * k;
    let best = null, bd = 26;
    for (const d of dots) { if (d.out) continue; const t = Math.hypot(d.x - x, d.y - y); if (t < bd) { bd = t; best = d; } }
    follow(best ? best.j : -1, best);
  };
  s1.addEventListener("pointermove", track); s1.addEventListener("pointerdown", track);
  s1.addEventListener("pointerleave", (ev) => { if (ev.pointerType === "mouse") follow(-1); });
  s1.addEventListener("blur", () => follow(-1));
  s1.addEventListener("keydown", (ev) => {
    const s = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (!s) return;
    ev.preventDefault(); follow((pick + s + M.length + (pick < 0 && s < 0 ? 1 : 0)) % M.length);
  });
  $("f1").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.q) q = b.dataset.q; else zoom = +b.dataset.z;
    b.parentNode.querySelectorAll("button").forEach((o) => o.setAttribute("aria-pressed", o === b));
    fig1();
  }));

  /* ---------- Figure 2: one molecule ---------- */
  let cur = M.findIndex((m) => m.m === "N2");
  const chips = $("chips"), order = [...M.keys()].sort((a, b) => M[a].open - M[b].open || M[a].x - M[b].x);
  for (const j of order) {
    const b = document.createElement("button"); b.type = "button"; b.textContent = sub(M[j].m); b.dataset.j = j;
    b.addEventListener("click", () => { cur = j; fig2(); }); chips.append(b);
  }
  const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v)); return [1, 2, 5, 10].map((k) => k * p).find((k) => k >= v); };
  function fig2() {
    const m = M[cur];
    chips.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.j === cur));
    { const s = $("s2"), H = 330, w = setup(s, H), L = 46, B = 40, T = 24;
      const top = Math.max(...m.pts.map((p) => p[1])) * 1.06, X = (r) => L + (w - L - 8) * (r - m.x + 0.175) / 0.35, Y = (e) => H - B - 12 - (H - B - T - 12) * e / top;
      const st = nice(top / 5);
      for (let e = 0; e <= top; e += st) { el(s, "line", { x1: L, x2: w, y1: Y(e), y2: Y(e), stroke: LINE }); text(s, L - 8, Y(e) + 5, e.toLocaleString("en-US"), { "text-anchor": "end", fill: INK3 }); }
      for (const d of [-0.16, -0.08, 0, 0.08, 0.16]) text(s, X(m.x + d), H - 18, (m.x + d).toFixed(2), { "text-anchor": "middle", fill: INK3 });
      text(s, w, H - 1, "bond length, Å", { "text-anchor": "end", fill: INK3, "font-size": 13 });
      el(s, "line", { x1: X(m.x), x2: X(m.x), y1: T, y2: H - B, stroke: INK2, "stroke-width": 1.5, "stroke-dasharray": "6 4" });
      text(s, X(m.x), 15, "experiment " + m.x.toFixed(4), { "text-anchor": "middle", fill: INK });
      el(s, "path", { d: "M" + m.line.filter((p) => p[1] <= top * 1.04).map((p) => X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join("L"), fill: "none", stroke: PSI, "stroke-width": 2, "stroke-linejoin": "round" });
      const pt = (p, full) => { const x = X(p[0]); el(s, "line", { x1: x, x2: x, y1: Y(p[1] - p[2]), y2: Y(p[1] + p[2]), stroke: PSI, "stroke-width": 2 }); ring(s, x, Y(p[1]), PSI, full, 5.5); };
      m.pts.forEach((p) => pt(p, true)); m.out.forEach((p) => pt(p, false));
    }
    { const s = $("s3"), H = 330, w = setup(s, H), L = 116, R = 52, T = 24, rh = (H - 40 - T) / ROWS.length;
      const lim = Math.max(...m.dr.map(Math.abs), Math.abs(m.dr[0]) + m.er) * 1.12, st = nice(lim / 2.01), X = (v) => L + (w - L - R) * (v + lim) / (2 * lim);
      for (let v = -Math.floor(lim / st) * st; v <= lim + 1e-9; v += st) { const z = Math.abs(v) < 1e-9; el(s, "line", { x1: X(v), x2: X(v), y1: T, y2: H - 40, stroke: z ? INK : LINE, "stroke-width": z ? 1.5 : 1 }); text(s, X(v), H - 18, z ? "0" : sgn(v, st < 1 ? 1 : 0), { "text-anchor": "middle", fill: INK3 }); }
      ROWS.forEach(([name, , c], i) => {
        const y = T + rh * (i + 0.5), v = m.dr[i];
        text(s, 0, y + 5, name, { fill: INK, "font-weight": i ? 400 : 700 });
        el(s, "line", { x1: X(0), x2: X(v), y1: y, y2: y, stroke: c, "stroke-width": 2, "stroke-opacity": 0.35 });
        if (!i) el(s, "line", { x1: X(v - m.er), x2: X(v + m.er), y1: y, y2: y, stroke: c, "stroke-width": 2 });
        ring(s, X(v), y, c, true, 6);
        text(s, w, y + 5, sgn(v), { "text-anchor": "end", fill: INK, "font-weight": i ? 400 : 700 });
      });
    }
    const rd = $("read"); rd.replaceChildren();
    const b = document.createElement("b"); b.textContent = sub(m.m) + " ";
    rd.append(b, `Bond length ${m.re.toFixed(4)} Å (experiment ${m.x.toFixed(4)}). Frequency ${m.we.toFixed(0)} cm⁻¹ (experiment ${m.wx.toFixed(0)}), ${sgn(m.dw[0])}%.`);
  }

  /* ---------- Figure 3: like for like ---------- */
  function fig3() {
    const s = $("s4"), Q = M.filter((m) => m.core).sort((a, b) => a.core[1] - b.core[1]), rh = 40, T = 12, H = T + rh * Q.length + 34, w = setup(s, H), L = 44, lim = 6.6;
    const X = (v) => L + (w - L - 8) * (v + lim) / (2 * lim);
    for (let v = -6; v <= 6; v += 2) { el(s, "line", { x1: X(v), x2: X(v), y1: T, y2: H - 30, stroke: v ? LINE : INK, "stroke-width": v ? 1 : 1.5 }); text(s, X(v), H - 9, v ? sgn(v, 0) : "0", { "text-anchor": "middle", fill: INK3 }); }
    Q.forEach((m, i) => {
      const y = T + rh * (i + 0.5), a = y + 7, b = y - 7;
      if (i) el(s, "line", { x1: 0, x2: w, y1: y - rh / 2, y2: y - rh / 2, stroke: LINE, "stroke-opacity": 0.6 });
      text(s, 0, y + 5, sub(m.m), { fill: INK, "font-weight": 600, "font-size": 15.5 });
      el(s, "line", { x1: X(m.core[0]), x2: X(m.core[1]), y1: a, y2: a, stroke: CC, "stroke-width": 2, "stroke-opacity": 0.4 });
      ring(s, X(m.core[0]), a, CC, false, 5); ring(s, X(m.core[1]), a, CC, true, 6);
      el(s, "line", { x1: X(m.dr[0] - m.er), x2: X(m.dr[0] + m.er), y1: b, y2: b, stroke: PSI, "stroke-width": 2 });
      ring(s, X(m.dr[0]), b, PSI, true, 6);
    });
  }

  /* ---------- table ---------- */
  { const t = $("tab"), add = (cells, tag) => { const r = t.insertRow(); cells.forEach((c) => { const d = document.createElement(tag); d.textContent = c; r.append(d); }); };
    add(["", "rₑ exp, Å", "Psiformer", "±", ...ROWS.slice(1).map((r) => r[0]), "ωₑ exp, cm⁻¹", "Psiformer, %", "±", "CCSD(T)-F12a, %"], "th");
    for (const j of order) { const m = M[j]; add([sub(m.m), m.x.toFixed(4), sgn(m.dr[0]), m.er.toFixed(1), ...m.dr.slice(1).map((v) => sgn(v)), m.wx.toFixed(1), sgn(m.dw[0]), m.ew.toFixed(1), sgn(m.dw[1])], "td"); }
  }

  /* ---------- hero: walkers around two protons, and the energies they stand for ---------- */
  const cv = $("hero"), cx = cv.getContext("2d"), h2 = M.find((m) => m.m === "H2"), N = 2600, A0 = 0.529177, ZETA = 1.19;
  const P = new Float32Array(3 * N), D = new Float32Array(N), slider = $("r"), play = $("play");
  let W = 0, Hh = 0, dpr = 1, R = h2.pts[0][0] / A0, goal = 0, seen = 1, on = !calm, hold = 0, spin = 0, vis = true, last = 0, done = false;
  const rho = (x, y, z) => { const s = y * y + z * z, a = Math.sqrt((x - R / 2) ** 2 + s), b = Math.sqrt((x + R / 2) ** 2 + s), f = Math.exp(-ZETA * a) + Math.exp(-ZETA * b); return f * f; };
  for (let i = 0; i < N; i++) { P[3 * i] = (Math.random() < 0.5 ? -1 : 1) * R / 2 + (Math.random() - 0.5); P[3 * i + 1] = Math.random() - 0.5; P[3 * i + 2] = Math.random() - 0.5; }
  function sample(n) {
    for (let i = 0; i < N; i++) D[i] = rho(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
    for (let k = 0; k < n; k++) for (let i = 0; i < N; i++) {
      const s = 0.55, x = P[3 * i] + s * (Math.random() - 0.5) * 2, y = P[3 * i + 1] + s * (Math.random() - 0.5) * 2, z = P[3 * i + 2] + s * (Math.random() - 0.5) * 2, d = rho(x, y, z);
      if (d > D[i] * Math.random()) { P[3 * i] = x; P[3 * i + 1] = y; P[3 * i + 2] = z; D[i] = d; }
    }
  }
  const glow = document.createElement("canvas"); glow.width = glow.height = 32;
  { const g = glow.getContext("2d"), a = g.createRadialGradient(16, 16, 0, 16, 16, 16); a.addColorStop(0, "rgba(255,170,120,1)"); a.addColorStop(0.25, "rgba(255,120,70,.55)"); a.addColorStop(1, "rgba(224,83,31,0)"); g.fillStyle = a; g.fillRect(0, 0, 32, 32); }
  function size() { const b = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = b.width; Hh = b.height; cv.width = W * dpr; cv.height = Hh * dpr; draw(); }
  function draw() {
    if (!W) return;
    const small = W < 640;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, Hh);
    const ox = small ? W / 2 : W * 0.29, oy = small ? 208 : 285, k = small ? Math.min(46, W / 8) : Math.min(62, W / 13), c = Math.cos(spin), s = Math.sin(spin);
    cx.save(); cx.beginPath(); cx.rect(0, small ? 100 : 118, small ? W : W * 0.58, small ? 232 : Hh - 196); cx.clip();
    cx.globalCompositeOperation = "lighter"; cx.globalAlpha = 0.5;
    for (let i = 0; i < N; i++) {
      const y = P[3 * i + 1] * c - P[3 * i + 2] * s, z = P[3 * i + 1] * s + P[3 * i + 2] * c, p = 1 + z * 0.07, r = 3.4 * p;
      cx.drawImage(glow, ox + P[3 * i] * k * p - r, oy + y * k * p - r, 2 * r, 2 * r);
    }
    cx.restore();
    for (const e of [-1, 1]) { cx.beginPath(); cx.arc(ox + e * R * k / 2, oy, 5, 0, 7); cx.fillStyle = "#fff"; cx.fill(); }
    /* energy curve */
    const x0 = small ? 34 : W * 0.6, x1 = W - (small ? 28 : 46), y0 = small ? 345 : 170, y1 = Hh - (small ? 88 : 104), top = 700;
    const X = (r) => x0 + (x1 - x0) * (r - h2.x + 0.17) / 0.34, Y = (e) => y1 - (y1 - y0) * e / top;
    cx.lineWidth = 1; cx.strokeStyle = "#2c3341"; cx.beginPath(); cx.moveTo(x0, y1 + 14); cx.lineTo(x1, y1 + 14); cx.stroke();
    cx.font = `400 14px ${getComputedStyle(cv).fontFamily}`; cx.fillStyle = "#97a1b2"; cx.textAlign = "left";
    if (!small) { cx.textAlign = "right"; cx.fillText("computed energy at nine bond lengths", x1, y0 - 2); }
    if (done) {
      cx.strokeStyle = "rgba(255,138,92,.75)"; cx.lineWidth = 2; cx.beginPath();
      h2.line.forEach((p, i) => (i ? cx.lineTo(X(p[0]), Y(p[1])) : cx.moveTo(X(p[0]), Y(p[1])))); cx.stroke();
      cx.setLineDash([5, 4]); cx.lineWidth = 1.5; cx.strokeStyle = "#c3cad6"; cx.beginPath(); cx.moveTo(X(h2.re), Y(0)); cx.lineTo(X(h2.re), Y(330)); cx.stroke(); cx.setLineDash([]);
      cx.textAlign = "center"; cx.fillStyle = "#fff"; cx.fillText(`minimum ${h2.re.toFixed(4)} Å`, X(h2.re), Y(330) - 28); cx.fillStyle = "#97a1b2"; cx.fillText(`experiment ${h2.x.toFixed(4)} Å`, X(h2.re), Y(330) - 9);
    }
    h2.pts.forEach((p, i) => {
      const lit = done || i < seen, now = i === goal;
      cx.beginPath(); cx.arc(X(p[0]), Y(p[1]), now ? 7 : 4.5, 0, 7);
      if (lit) { cx.fillStyle = now ? "#fff" : "#ff8a5c"; cx.fill(); } else { cx.strokeStyle = "#3a4252"; cx.lineWidth = 1.5; cx.stroke(); }
    });
  }
  function label() { slider.value = goal; $("rv").textContent = h2.pts[goal][0].toFixed(2) + " Å"; play.textContent = on ? "Pause" : "Play"; }
  function to(i) { goal = i; seen = Math.max(seen, i + 1); if (seen === 9) done = true; label(); }
  function step(t) {
    if (vis) {
      const dt = Math.min(50, t - last || 16);
      R += (h2.pts[goal][0] / A0 - R) * Math.min(1, dt / 160); spin += dt * 0.00035; sample(1); draw();
      if (on && (hold += dt) > (done && goal === 4 ? 5200 : 780)) { hold = 0; if (goal === 8) to(4); else if (done) { seen = 1; done = false; to(0); } else to(goal + 1); }
    }
    last = t; requestAnimationFrame(step);
  }
  slider.addEventListener("input", () => { on = false; to(+slider.value); if (calm) { R = h2.pts[goal][0] / A0; sample(40); draw(); } });
  play.addEventListener("click", () => { on = !on; hold = 0; label(); if (calm && on) requestAnimationFrame(step); });
  if (window.IntersectionObserver) new IntersectionObserver((e) => { vis = e[e.length - 1].isIntersecting; }).observe(cv);

  sample(120);
  if (calm) { seen = 9; done = true; goal = 4; R = h2.x / A0; sample(60); }
  label(); size(); if (!calm) requestAnimationFrame(step);
  fig1(true); fig2(); fig3();
  $("copy").addEventListener("click", async () => {
    const b = $("copy"), pre = $("bib"); let ok = false;
    try { await navigator.clipboard.writeText(pre.textContent); ok = true; } catch (e) {
      const s = getSelection(); s.removeAllRanges(); const r = document.createRange(); r.selectNodeContents(pre); s.addRange(r);
      try { ok = document.execCommand("copy"); } catch (e2) { /* the entry stays selected, ready for a manual copy */ }
    }
    b.textContent = ok ? "Copied" : "Selected"; setTimeout(() => { b.textContent = "Copy"; }, 1800);
  });
  let wide = innerWidth;
  addEventListener("resize", () => { if (innerWidth === wide) return; wide = innerWidth; size(); geo = null; dots = []; fig1(); fig2(); fig3(); });
})();
