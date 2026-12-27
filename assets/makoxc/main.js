/* All figures on the page. Data comes from data.js (tools/make_data.py); nothing here is hard-coded from the paper. */
(() => {
const M = window.MAKO, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const C = { ink: '#0a2540', ink2: '#40546a', ink3: '#66788b', line: '#dbe3ec', wash: '#e9eff7', blue: '#1f5fbf', slate: '#5b6b7e', slateL: '#a9b5c2', red: '#9b1b30' };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;
const un = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const NS = 'http://www.w3.org/2000/svg';
const el = (p, tag, a = {}, text) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; p.appendChild(e); return e; };
const txt = (p, x, y, s, a = {}) => el(p, 'text', { x, y, 'font-size': 14, fill: C.ink3, ...a }, s);
const div = (p, cls, text) => { const e = document.createElement('div'); if (cls) e.className = cls; if (text != null) e.textContent = text; p.appendChild(e); return e; };
function fit(cv, h) { const w = cv.clientWidth, d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.height = h + 'px'; const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); return [c, w, h]; }
const visible = new Set(), io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
const press = (bs, on) => bs.forEach(b => b.setAttribute('aria-pressed', b === on));
const redraw = []; let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => redraw.forEach(f => f()), 120); });
const rich = (node, str) => { node.replaceChildren(); String(str).split(/([\^_]\{[^}]*\})/).forEach(p => { if (/^[\^_]\{/.test(p)) { const e = document.createElement(p[0] === '^' ? 'sup' : 'sub'); e.textContent = p.slice(2, -1); node.append(e); } else node.append(p); }); return node; }, plain = t => t.replace(/[\^_]\{([^}]*)\}/g, '$1');
const sci = x => { const e = Math.floor(Math.log10(x)), m = x / 10 ** e; return `${m.toFixed(1)}×10^{${String(e).replace('-', '−')}}`; };
const tip = $('#tip');
function tipOn(node, lines) {
  const show = (x, y) => { tip.replaceChildren(); lines.forEach(([b, t]) => { const d = div(tip); const s = document.createElement('b'); s.textContent = b; const q = document.createElement('span'); d.append(s, ' ', rich(q, t)); }); tip.hidden = false; tip.style.left = clamp(x + 14, 8, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = clamp(y - tip.offsetHeight - 12, 8, innerHeight) + 'px'; };
  node.setAttribute('tabindex', 0); node.addEventListener('pointermove', e => show(e.clientX, e.clientY)); node.addEventListener('pointerleave', () => tip.hidden = true);
  node.addEventListener('focus', () => { const r = node.getBoundingClientRect(); show(r.left + r.width / 2, r.top); }); node.addEventListener('blur', () => tip.hidden = true);
}

/* ---- numbers used in the text ---- */
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, spd = (b, k = 'g4p') => mean(M.bench.filter(r => r.b === b && r[k]).map(r => r[k] / r.mako));
const rat = b => { const r = M.scf.find(q => q.b === b); return r ? Math.round(r.scf / r.scf_mako) : '?'; };
const num = { svp: spd('svp').toFixed(1), tzvp: spd('tzvp').toFixed(1), gsvp: spd('svp', 'gauxc').toFixed(1), gtzvp: spd('tzvp', 'gauxc').toFixed(1), qzvp: spd('qzvp').toFixed(1), gqzvp: spd('qzvp', 'gauxc').toFixed(1), scf0: M.scf.find(r => r.b === 'svp').scf.toFixed(2), scf1: M.scf.find(r => r.b === 'svp').scf_mako.toFixed(2), rs: rat('svp'), rt: rat('tzvp'), cs: M.crambin.svp.mako.toFixed(2), cq: M.crambin.qzvp.mako.toFixed(1),  tf: Math.round(mean(M.eff.map(r => r.tf))), pch: Math.round(mean(M.chain.map(r => r.pct))), pt: Math.round(mean(M.share.tzvp.map(r => r[1]))), ps: Math.round(mean(M.share.svp.map(r => r[1]))), tlo: Math.round(Math.min(...Object.values(M.grow).map(r => r.p.at(-1)[2] / r.p[0][2]))), thi: Math.round(Math.max(...Object.values(M.grow).map(r => r.p.at(-1)[2] / r.p[0][2]))), plo: Math.round(Math.min(...M.eff.map(r => r.pct))), phi: Math.round(Math.max(...M.eff.map(r => r.pct))), dense: Math.round(M.stat.sorted.dense / 10) * 10, sg: M.slope.g.toFixed(2), sw: M.slope.w.toFixed(2) };
$$('[data-num]').forEach(e => e.textContent = num[e.dataset.num]);
const rec = (b, m) => M.bench.find(r => r.b === b && r.m === m), nm = m => m[0] === 'w' ? `(H_{2}O)_{${m.slice(1)}}` : `(Gly)_{${m.slice(3)}}`;

/* ---- basis envelopes: monotone bound of max(|phi|, |grad phi|), as in the engine ---- */
const DR = .05, NE = 1000, env = M.types.map(({ l, e, c }) => {
  const f = new Float64Array(NE);
  for (let k = 0; k < NE; k++) { const r = k * DR; let R = 0, d = 0; for (let p = 0; p < e.length; p++) { const v = Math.abs(c[p]) * Math.exp(-e[p] * r * r); R += v; d += 2 * e[p] * v; } f[k] = Math.max(R * r ** l, d * r ** (l + 1) + (l ? Math.sqrt(l * (2 * l + 1)) * R * r ** (l - 1) : 0)); }
  for (let k = NE - 2; k >= 0; k--) f[k] = Math.max(f[k], f[k + 1]);
  return f;
});
const reach = eps => env.map(f => { let k = 0; while (k < NE && f[k] > eps) k++; return k * DR; });
const system = g => { const n = g.type.length, x = new Float64Array(3 * n), w = g.type.map(t => 2 * M.types[t].l + 1), off = [0]; for (let i = 0; i < n; i++) { for (let d = 0; d < 3; d++) x[3 * i + d] = g.xyz[3 * g.atom[i] + d]; off.push(off[i] + w[i]); } return { n, x, w, off, type: g.type, nao: g.nao }; };

/* ---- sampled cells of (Gly)30: which orbitals does each block of 128 points see? ---- */
const G = 128;
function seen(S, P, q, N, eps) {
  const rc = reach(eps), rows = []; let ex = 0, tl = 0, pk = 0, nn = 0, un_ = 0;
  for (let c = 0; c < N; c++) {
    const nz = new Int32Array(G), run = [];
    for (let s = 0; s < S.n; s++) {
      const X = S.x[3 * s], Y = S.x[3 * s + 1], Z = S.x[3 * s + 2], r2 = rc[S.type[s]] ** 2; let k = 0, m = 1e9;
      for (let g = 0, i = 3 * c * G; g < G; g++, i += 3) { const dx = P[i] * q - X, dy = P[i + 1] * q - Y, dz = P[i + 2] * q - Z, d = dx * dx + dy * dy + dz * dz; if (d < r2) { nz[g] += S.w[s]; k++; if (d < m) m = d; } }
      if (k) run.push({ a: S.off[s], w: S.w[s], f: k / G, v: env[S.type[s]][Math.floor(Math.sqrt(m) / DR)] });
    }
    const T = new Set(); run.forEach(r => { T.add(r.a >> 5); T.add((r.a + r.w - 1) >> 5); });
    [...run].sort((a, b) => b.v - a.v).reduce((o, r) => (r.o = o, o + r.w), 0);
    const n = run.reduce((o, r) => o + r.w, 0); nz.forEach(v => { ex += v * v; nn += v; }); un_ += n * G; tl += G * (T.size * 32) ** 2; pk += G * (Math.ceil(n / 32) * 32) ** 2; rows.push({ run, n, tiles: [...T].sort((a, b) => a - b) });
  }
  return { rows, dense: N * G * S.nao ** 2 / ex, tiled: tl / ex, packed: pk / ex, share: nn / (N * G * S.nao), fill: nn / un_, n: mean(rows.map(r => r.n)) };
}
/* ---- sampled cells of (Gly)30 ---- */
const S30 = system(M.gly[30]), NC = M.cells.n, raw = { 0: un(M.cells.raw, Int16Array), 1: un(M.cells.sorted, Int16Array) }, cache = {};
const blocks = (kind, eps) => cache[kind + '|' + eps] ??= seen(S30, raw[kind], M.cells.q, NC, eps);
const RED = 47;

/* ---- hero: real level-5 grid of chignolin; the lit blocks, their matrix rows and cells are computed from it ---- */
(() => {
  const H = M.hero, q = H.q, NR = H.nrow, cv = $('#hero'), box = $('.hero'), P = un(H.cells, Int16Array), BG = un(H.bg, Int16Array), Z = un(H.zoom, Int16Array), own = un(H.own, Uint8Array), nb = BG.length / 3, nz = Z.length / 3, red = H.red;
  const E = seen(system(H), P, q, NR, 1e-10), nf = n => n.toLocaleString('en');
  const rows = E.rows.map(r => { const cols = new Int32Array(r.n), seg = []; r.run.forEach(k => { for (let j = 0; j < k.w; j++) cols[k.o + j] = k.a + j; const c = Math.min(k.w, 32 - (k.o & 31)); seg.push([k.a, k.o, c, k.f]); if (c < k.w) seg.push([k.a + c, k.o + c, k.w - c, k.f]); }); return { n: r.n, k: Math.ceil(r.n / 32), byCol: [...cols].sort((a, b) => a - b), cols, seg }; });
  const maxT = Math.max(...rows.map(r => r.k)), cen = rows.map((_, r) => { const c = [0, 0, 0], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let g = 0; g < G; g++) for (let d = 0; d < 3; d++) { const v = P[3 * (r * G + g) + d] * q; c[d] += v / G; lo[d] = Math.min(lo[d], v); hi[d] = Math.max(hi[d], v); } return [...c, Math.hypot(...hi.map((h, d) => h - lo[d]))]; });
  const pal = ['#4f8ff0', '#7fb2ff', '#5aa0f5', '#9cc6ff', '#3f7fe6', '#b9d7ff'], hot = '#ff5f78', wide = `${NR} of them are lit. Red is the one we follow.`;
  const caps = [`Chignolin, 166 atoms. Its grid has ${(H.npt / 1e6).toFixed(1)} million points in ${nf(H.nblk)} blocks of 128. ${wide}`, `The same ${NR} blocks as rows of a matrix. Above 10^{−10}, each touches about ${Math.round(E.n / 10) * 10} of ${nf(H.nao)} orbitals.`, `Packed and cut into 128×32 cells. Within a block, ${Math.round(100 * E.fill)}% of the entries are significant.`];
  const DUR = [8, 6, 7], TR = 2.1; let ph = still ? 2 : 0, from = ph, t = 0, last = 0, play = !still, ang = .55, ctx, W, Hh;
  const btn = $$('.phases [data-ph]'), pause = $('#heroPause');
  const size = () => { [ctx, W, Hh] = fit(cv, box.clientHeight); }; size(); redraw.push(() => { size(); draw(); }); io.observe(cv);
  const go = k => { from = ph; ph = k; t = still ? TR : 0; btn.forEach((b, i) => b.setAttribute('aria-current', i === k)); rich($('#heroCap'), caps[k]); };
  btn.forEach((b, i) => b.onclick = () => { go(i); draw(); }); pause.onclick = () => { play = !play; pause.textContent = play ? 'Pause' : 'Play'; }; if (still) pause.textContent = 'Play';
  const dot = (x, y, s) => ctx.fillRect(x - s / 2, y - s / 2, s, s);
  function draw() {
    const nar = W < 560, x0 = innerWidth <= 820 ? 22 : 44, Wm = W - 2 * x0, y0 = nar ? 112 : 78, hM = Hh - y0 - (nar ? 158 : 160), rh = hM / NR, tw = Math.min(nar ? 40 : 74, Wm / maxT - 2), u = clamp(t / TR), same = from === ph;
    const a0 = same ? +(ph === 0) : ph === 0 ? ease(clamp(u * 1.5 - .5)) : from === 0 ? 1 - ease(clamp(u * 1.6)) : 0;
    const free = W - x0 - 312, sc = nar ? Math.min(W * .032, hM * .033) : Math.min(hM * .0365, free / 32), cx = nar ? W * .53 : Math.max(W * .665, W - free + 16 * sc), // beside the magnifier and its caption
      cy = y0 + hM * (nar ? .59 : .62), ca = Math.cos(ang), sa = Math.sin(ang);
    const prj = (x, y, z) => { const X = x * ca + z * sa, Zz = -x * sa + z * ca, f = 1 / (1 - Zz * .009); return [cx + X * sc * f, cy + y * sc * f, Zz, f]; };
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, Hh);
    if (a0 > .005) {
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#3d7ee0';
      for (let i = 0; i < nb; i++) { const p = prj(BG[3 * i] * q, BG[3 * i + 1] * q, BG[3 * i + 2] * q); ctx.globalAlpha = a0 * clamp(.56 + p[2] * .02, .16, .85); dot(p[0], p[1], 1.35 * p[3]); }
      ctx.strokeStyle = '#cfe0f7'; ctx.lineWidth = nar ? 1 : 1.5; ctx.lineCap = 'round';
      for (const [i, j] of H.bonds) { const A = prj(H.xyz[3 * i], H.xyz[3 * i + 1], H.xyz[3 * i + 2]), B = prj(H.xyz[3 * j], H.xyz[3 * j + 1], H.xyz[3 * j + 2]); ctx.globalAlpha = a0 * clamp(.34 + (A[2] + B[2]) * .012, .1, .62); ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); }
      cen.forEach((c, r) => { const p = prj(c[0], c[1], c[2]), R = clamp(c[3] * sc * .5 + (r === red ? 15 : 8), 6, 34), g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], R), k = r === red ? '255,80,110' : '90,160,255'; g.addColorStop(0, `rgba(${k},.75)`); g.addColorStop(1, `rgba(${k},0)`); ctx.globalAlpha = a0 * (r === red ? 1 : clamp(.6 + p[2] * .02, .2, .9)); ctx.fillStyle = g; ctx.fillRect(p[0] - R, p[1] - R, 2 * R, 2 * R); });
      ctx.globalCompositeOperation = 'source-over';
    }
    // matrix rows: every significant run of orbitals, at its column (matrix) or packed position (cells)
    const aR = same ? +(ph > 0) : ph === 0 ? 1 - clamp(u / .3) : from === 0 ? clamp((u - .6) / .4) : 1;
    if (aR > .005) rows.forEach((R, r) => {
      const v = ease(clamp(u * 1.5 - r / NR * .5)), k = same || ph === 0 || from === 0 ? +((ph || from) === 2) : lerp(from - 1, ph - 1, v), y = y0 + r * rh, h = Math.max(1, rh - 1.3); ctx.fillStyle = r === red ? hot : pal[r % 6];
      if (k > .5) { ctx.globalAlpha = aR * (k - .5) * 2 * .2; for (let j = 0; j < R.k; j++) ctx.fillRect(x0 + j * (tw + 2), y, tw, h); }
      for (const [a, o, w, f] of R.seg) { const xa = x0 + a / H.nao * Wm, xb = x0 + (o >> 5) * (tw + 2) + (o & 31) / 32 * tw; ctx.globalAlpha = aR * (.16 + .8 * f) * (r === red ? 1 : .9); ctx.fillRect(lerp(xa, xb, k), y, Math.max(.6, lerp(w / H.nao * Wm, w / 32 * tw + .3, k)), h); }
    });
    // the 56 x 128 grid points; between the molecule and the matrix each block's points spread over the orbitals it sees
    const aP = same ? +(ph === 0) : ph === 0 ? clamp(u / .25) : from === 0 ? 1 - clamp((u - .72) / .28) : 0;
    if (aP > .005) for (let r = 0; r < NR; r++) {
      const v = ease(clamp(u * 1.45 - r / NR * .45)), m = same ? 0 : ph === 0 ? 1 - v : v, R = rows[r], pk = (ph || from) === 2, isRed = r === red; ctx.fillStyle = isRed ? hot : pal[r % 6];
      for (let g = 0; g < G; g++) {
        const i = 3 * (r * G + g), p = prj(P[i] * q, P[i + 1] * q, P[i + 2] * q); let x = p[0], y = p[1], s = (isRed ? 1.9 : 1.6) * p[3];
        if (m > 0) { const j = Math.floor(g * R.n / G), o = pk ? j : 0, X = pk ? x0 + (o >> 5) * (tw + 2) + (o & 31) / 32 * tw : x0 + R.byCol[j] / H.nao * Wm; x = lerp(x, X, m); y = lerp(y, y0 + r * rh + (rh - 1.3) * ((g * 7 % 11) / 11), m); s = lerp(s, 1.9, m); }
        ctx.globalAlpha = aP * lerp(isRed ? 1 : clamp(.8 + p[2] * .02, .35, 1), .8, m); dot(x, y, s);
      }
    }
    if (a0 > .005) magnifier(a0, nar, x0, y0, hM, prj, ca, sa, sc);
    ctx.globalAlpha = 1; btn.forEach((b, i) => $('i', b).style.width = i === ph && play ? clamp(t / DUR[ph]) * 100 + '%' : i === ph ? '100%' : '0');
  }
  // the small square on the molecule covers exactly the region shown in the window
  function magnifier(al, nar, x0, y0, hM, prj, ca, sa, sc) {
    const s = nar ? 116 : Math.min(252, hM - 104), x = x0, y = nar ? y0 + hM - s + 6 : y0 + 14, half = H.zoomR / 1.24, k = s / 2 / half, c = cen[red], p = prj(c[0], c[1], c[2]), e = half * sc * p[3], zoom = `${Math.round(k / sc)}× zoom`, mx = x + s / 2, my = y + s / 2;
    ctx.globalAlpha = al * .9; ctx.strokeStyle = hot; ctx.lineWidth = 1.2; ctx.strokeRect(p[0] - e, p[1] - e, 2 * e, 2 * e);
    ctx.globalAlpha = al * .45; ctx.beginPath(); for (const [X, Y, U, V] of nar ? [[x, y, -e, e], [x + s, y, e, e]] : [[x + s, y, -e, -e], [x + s, y + s, -e, e]]) { ctx.moveTo(X, Y); ctx.lineTo(p[0] + U, p[1] + V); } ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, s, s, 14); ctx.globalAlpha = al; ctx.fillStyle = '#0a2341'; ctx.fill(); ctx.clip();
    for (const pass of [0, 1]) for (let i = 0; i < nz; i++) { const isRed = own[i] === 0; if (isRed !== !!pass) continue; const X = Z[3 * i] * q, Y = Z[3 * i + 1] * q, Q = Z[3 * i + 2] * q, d = (-X * sa + Q * ca) / H.zoomR; ctx.fillStyle = isRed ? hot : pal[own[i] % 6]; ctx.globalAlpha = al * (isRed ? clamp(.85 + d * .3, .6, 1) : clamp(.42 + d * .3, .12, .7)); dot(mx + (X * ca + Q * sa) * k, my + Y * k, (isRed ? 3.6 : 2) * (nar ? .62 : 1)); }
    ctx.restore(); ctx.globalAlpha = al * .8; ctx.strokeStyle = hot; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(x, y, s, s, 14); ctx.stroke();
    const bar = (nar ? .25 : .5) / .529177 * k; ctx.globalAlpha = al; ctx.fillStyle = '#fff'; ctx.fillRect(x + 14, y + s - 16, bar, 2); ctx.font = `500 ${nar ? 11 : 13}px "Avenir Next", Avenir, "Segoe UI", system-ui, sans-serif`; ctx.fillText(nar ? '0.25 Å' : '0.5 Å', x + 14, y + s - 22); const say = (t, x, y, w, c) => { ctx.font = `${w} ${nar ? 12 : 14.5}px "Avenir Next", Avenir, "Segoe UI", system-ui, sans-serif`; ctx.fillStyle = c; ctx.fillText(t, x, y); };
    if (nar) return say(zoom, x + 13, y + 20, 600, '#fff');
    say(zoom + ' of the red square', x, y + s + 25, 600, '#fff'); say(`Red: one block, 128 points within ${(cen[red][3] * .529177).toFixed(1)} Å`, x, y + s + 47, 500, '#ff9dab'); say('Blue: the blocks around it', x, y + s + 68, 500, '#a9ccff');
  }
  go(ph); from = ph; if (still) t = TR; draw();
  requestAnimationFrame(function f(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (visible.has(cv) && (play || t < TR)) { t += dt; if (t >= TR) from = ph; ang += dt * .13; if (play && t > DUR[ph]) go((ph + 1) % 3); draw(); } requestAnimationFrame(f); });
})();

/* ---- small charts in the overview cards ---- */
/* ---- overview cards ---- */
/* small ball-and-stick models of the measured systems; they turn slowly while visible */
const RAD = { H: .3, C: .5, N: .5, O: .52, Mg: .62 }, mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('');
function model(cv, m, T, still0) {
  const n = m.s.length, X = m.x, bonds = [], R = Math.max(...m.s.map((_, i) => Math.hypot(X[3 * i], X[3 * i + 1], X[3 * i + 2]))) + .6;
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const d = Math.hypot(X[3 * i] - X[3 * j], X[3 * i + 1] - X[3 * j + 1], X[3 * i + 2] - X[3 * j + 2]), h = (m.s[i] === 'H') + (m.s[j] === 'H'); if (h < 2 && d < (h ? 1.25 : m.s[i] === 'Mg' || m.s[j] === 'Mg' ? 2.2 : 1.75)) bonds.push([i, j]); }
  let a = .5; const P = new Float32Array(3 * n), H = cv.dataset.h | 0, wet = m.s.every(e => e === 'H' || e === 'O') ? 1.6 : 1; // water is drawn fuller, it has no framework of bonds
  function draw() { const [c, w, h] = fit(cv, H), k = Math.min(w, h) / 2 / R, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(.42), sb = Math.sin(.42); c.clearRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { const x = X[3 * i] * ca + X[3 * i + 2] * sa, z = -X[3 * i] * sa + X[3 * i + 2] * ca, y = X[3 * i + 1]; P[3 * i] = w / 2 + x * k; P[3 * i + 1] = h / 2 + (y * cb - z * sb) * k; P[3 * i + 2] = (y * sb + z * cb) / R; }
    const items = [...bonds.map(b => [(P[3 * b[0] + 2] + P[3 * b[1] + 2]) / 2 - .02, b]), ...m.s.map((_, i) => [P[3 * i + 2], i])].sort((p, q) => p[0] - q[0]);
    items.forEach(([z, o]) => { const t = clamp((z + 1) / 2); if (Array.isArray(o)) { const [i, j] = o; c.strokeStyle = mix(T.far, T.bond, t); c.lineWidth = Math.max(1, .17 * k); c.beginPath(); c.moveTo(P[3 * i], P[3 * i + 1]); c.lineTo(P[3 * j], P[3 * j + 1]); c.stroke(); } else { const r = RAD[m.s[o]] * wet * k * (.9 + .16 * t), x = P[3 * o], y = P[3 * o + 1], q = T.atom[m.s[o]], g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, mix(T.far, q[0], .35 + .65 * t)); g.addColorStop(1, mix(T.far, q[1], .25 + .75 * t)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }); }
  draw(); redraw.push(draw); if (still || still0) return; io.observe(cv); let last = 0; (function loop(t) { requestAnimationFrame(loop); if (!visible.has(cv) || t - last < 40) return; a += Math.min(100, t - last) * .00022; last = t; draw(); })(0);
}
const LIGHT = { ink: C.ink, ink2: C.ink2, ink3: C.ink3, line: C.line, blue: C.blue, hi: '#4f8ff0', slate: '#8c9bab', dash: C.ink2, ring: '#fff', far: '#dfe8f3', bond: '#7d95b3', atom: { C: ['#7fb0ff', '#1b57b4'], H: ['#ffffff', '#a9bdd6'], N: ['#a9c8ff', '#3a6fc4'], O: ['#5f86c4', '#12325f'], Mg: ['#b9d6ff', '#4f8ae0'] } };
let gid = 0; const grad = (s, stops, a = { x1: 0, y1: 0, x2: 0, y2: 1 }) => { const id = 'gr' + gid++, g = el(el(s, 'defs'), 'linearGradient', { id, ...a }); stops.forEach(([o, c, p]) => el(g, 'stop', { offset: o, 'stop-color': c, 'stop-opacity': p ?? 1 })); return `url(#${id})`; };
const PK = 19.5, big = t => ({ fill: t.ink, 'font-weight': 600, 'font-size': 14.5 });
const DG = 'cuBLAS DGEMM, same matrix shapes', tips = e => [[e.tf.toFixed(1) + ' TFLOPS', 'MakoXC, ' + e.name + ', ' + e.basis], [e.dg.toFixed(1) + ' TFLOPS', DG], [e.pct.toFixed(1) + '%', 'of the A100 peak']];
function legend(host, t) { const r = div(host, 'lg'); [[t.blue, 'MakoXC'], [t.slate, 'cuBLAS DGEMM, same shapes']].forEach(([c, n]) => { const e = document.createElement('span'), i = document.createElement('i'); i.style.background = c; e.append(i, n); r.append(e); }); }
/* one pair of columns per system, the molecule stands below its pair */
function pairChart(host, t) {
  legend(host, t); const box = div(host, 'cols'), s = el(box, 'svg', { viewBox: '0 0 412 356' }), L = 28, R = 368, T = 24, B = 214, Y = v => B - v / PK * (B - T), st = (R - L) / 4, W = 27;
  [0, 5, 10, 15].forEach(v => txt(s, L - 7, Y(v) + 5, v, { 'text-anchor': 'end', fill: t.ink3, 'font-size': 13 })); [0, 25, 50, 75, 100].forEach(v => { v < 100 && el(s, 'path', { d: `M${L} ${Y(v / 100 * PK)}H${R}`, stroke: t.line }); txt(s, R + 7, Y(v / 100 * PK) + 5, v + '%', { fill: t.ink3, 'font-size': 13 }); });
  el(s, 'path', { d: `M${L} ${Y(PK)}H${R}`, stroke: t.dash, 'stroke-width': 1.2, 'stroke-dasharray': '2 5', 'stroke-linecap': 'round' }); { const e = txt(s, L, Y(PK) - 9, 'A100 Tensor Core GPU', { fill: t.ink, 'font-weight': 600, 'font-size': 13.5 }); el(e, 'tspan', { dx: 5, fill: t.ink3, 'font-weight': 400, 'font-size': 13 }, 'peak, 19.5 TFLOPS'); }
  const f = grad(s, [[0, t.hi], [1, t.blue]]), g2 = grad(s, [[0, t.slate, .75], [1, t.slate, .35]]), col = (g, x, v, fill) => el(g, 'path', { d: `M${x} ${B}V${Y(v) + 8}q0 -8 8 -8h${W - 16}q8 0 8 8V${B}z`, fill });
  M.eff.forEach((e, q) => { const x = L + st * (q + .5), g = el(s, 'g', { role: 'img', 'aria-label': tips(e).map(l => l.join(' ')).join(', ') }); col(g, x - W - 1.5, e.tf, f); col(g, x + 1.5, e.dg, g2); txt(g, x - W / 2 - 1.5, Y(e.tf) - 7, e.tf.toFixed(1), { ...big(t), 'text-anchor': 'middle', fill: t.blue, 'font-size': 14 }); txt(g, x + W / 2 + 1.5, Y(e.dg) - 7, e.dg.toFixed(1), { 'text-anchor': 'middle', fill: t.ink2, 'font-size': 13.5 }); el(g, 'rect', { x: x - st / 2, y: T, width: st, height: 320, fill: 'transparent' }); tipOn(g, tips(e));
    const cv = box.appendChild(document.createElement('canvas')); cv.dataset.h = 78; cv.style.left = (x - 39) / 4.12 + '%'; cv.style.width = 78 / 4.12 + '%'; cv.style.top = 226 / 3.56 + '%'; model(cv, M.mols[e.name], t); txt(s, x, 328, e.name, { 'text-anchor': 'middle', fill: t.ink2, 'font-size': 14 }); txt(s, x, 347, Math.round(e.pct) + '% of peak', { 'text-anchor': 'middle', fill: t.ink3, 'font-size': 12.5 }); });
}
/* time against atoms, one small panel per system with its own time axis; C60 (or the system pointed at) is drawn below at four sizes */
const ROW = M.grow, ROWCOL = { '(MgO)₃₂': '#12325f', 'C₆₀': '#1f5fbf', 'C₃₅H₃₆': '#3a7be0', '(H₂O)₂₀': '#64809f' };
function rowChart(host, t) {
  div(host, 'lg', 'Time for one XC build against atoms'); const box = div(host, 'cols'), W = 182, G = 24, PH = 58, L = 8, H = 41, B = 230, s = el(box, 'svg', { viewBox: `0 0 412 ${B + H * 4 + 2}` }), say = k => box.dispatchEvent(new CustomEvent('rowpick', { detail: k })), pick = (g, k) => g.addEventListener('pointerenter', () => say(k)); s.addEventListener('pointerleave', () => say('C₆₀'));
  Object.keys(ROWCOL).forEach((k, q) => { const x0 = L + (q % 2) * (W + G), y0 = 34 + (q >> 1) * (PH + 52), yb = y0 + PH, p = ROW[k].p, z = p.at(-1), c = ROWCOL[k], X = a => x0 + a / 600 * W, Y = v => yb - v / z[2] * (PH - 6), pts = p.map(r => X(r[1]) + ' ' + Y(r[2])).join('L'), [, a0, t0] = p[0], kt = a0 * Math.cbrt(z[2] * 1.06 / t0), N = [];
    const area = el(s, 'rect', { x: x0, y: y0 - 28, width: W, height: PH + 48, fill: 'transparent' }); pick(area, k);
    for (let a = 0; a < kt; a += 4) N.push(X(a) + ' ' + Y(t0 * (a / a0) ** 3)); el(s, 'path', { d: 'M' + N.join('L') + `L${X(kt)} ${Y(z[2] * 1.06)}`, fill: 'none', stroke: t.slate, 'stroke-width': 1.6, 'stroke-dasharray': '2 5', 'stroke-linecap': 'round' }); if (!q) txt(s, X(kt) + 5, y0 + 8, 'N³', { fill: t.ink3, 'font-size': 12 });
    el(s, 'path', { d: `M${X(0)} ${yb}L${pts}L${X(z[1])} ${yb}Z`, fill: grad(s, [[0, c, .22], [1, c, .02]]), 'pointer-events': 'none' }); el(s, 'path', { d: `M${x0} ${yb}H${x0 + W}`, stroke: t.line, 'stroke-width': 1.5 }); el(s, 'path', { d: 'M' + pts, fill: 'none', stroke: c, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    p.forEach(r => { const g = el(s, 'g', { role: 'img', 'aria-label': `${k} grown to ${r[1]} atoms: ${r[2].toFixed(2)} s` }), x = X(r[1]), y = Y(r[2]); el(g, 'circle', { cx: x, cy: y, r: 11, fill: 'transparent' }); el(g, 'circle', { cx: x, cy: y, r: 4.6, fill: t.ring, stroke: c, 'stroke-width': 2.6 }); tipOn(g, [[r[2].toFixed(2) + ' s', (ROW[k].g[r[0]] || { f: 'from ' + k }).f], [r[1], 'atoms'], [r[3].toFixed(0) + '%', 'of the A100 peak']]); pick(g, k); });
    const e = txt(s, x0, y0 - 14, k, { fill: c, 'font-weight': 600, 'font-size': 14 }); el(e, 'tspan', { dx: 5, 'font-weight': 500, fill: t.ink2 }, 'N'); el(e, 'tspan', { dy: -5, 'font-size': 11, 'font-weight': 600, fill: t.ink2 }, ROW[k].e.toFixed(2)); pick(e, k);
    txt(s, X(z[1]), yb + 15, z[1] + ' atoms', { fill: t.ink3, 'font-size': 12, 'text-anchor': 'end' }); });
  growRows(box, s, t, { L, R: 412, X: a => L + a / 600 * 320, y0: B, H });
}
function growRows(box, s, t, { L, R, X, y0, H }) {
  const vb = s.viewBox.baseVal, KS = [1, 2, 4, 8], cv = box.appendChild(document.createElement('canvas')), g = el(s, 'g', {}), CW = 412 - L, cache = {}; cv.className = 'rowcv'; cv.style.left = L / vb.width * 100 + '%'; cv.style.width = CW / vb.width * 100 + '%'; cv.style.top = y0 / vb.height * 100 + '%';
  let cur = 'C₆₀', a = .3;
  const data = k => cache[k] ??= (() => { const G = ROW[k].g, o = {}; KS.forEach(n => { const x = G[n].x, e = G[n].s, N = e.length, b = []; for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) { const dz = x[3 * i] - x[3 * j]; if (Math.abs(dz) > 24) continue; const d = Math.hypot(dz, x[3 * i + 1] - x[3 * j + 1], x[3 * i + 2] - x[3 * j + 2]); if (d < (e[i] === 'M' || e[j] === 'M' ? 23.5 : e[i] === 'H' || e[j] === 'H' ? 12.5 : 16.5) && !(e[i] === 'H' && e[j] === 'H')) b.push([i, j]); } o[n] = { x, e, b, len: Math.max(...e.split('').map((_, i) => x[3 * i])), rad: Math.max(...e.split('').map((_, i) => Math.hypot(x[3 * i + 1], x[3 * i + 2]))) }; }); return o; })();
  const px = k => { const o = data(k)[8], n = ROW[k].p.at(-1)[1]; return (X(n) - L) / (o.len + 16); }; // svg units per 0.1 angstrom: the longest one ends at its own tick
  const label = () => { g.replaceChildren(); KS.forEach((n, q) => { const x = L + (data(cur)[n].len + 16) * px(cur) + 8, y = y0 + H * (q + .5); txt(g, x, y + 5, ROW[cur].g[n].f, { fill: t.ink2, 'font-weight': 500, 'font-size': 14 }); }); };
  const EL = { C: 'C', H: 'H', N: 'N', O: 'O', M: 'Mg' };
  const draw = () => { const W = cv.clientWidth; if (!W) return; const [c, w, h] = fit(cv, Math.round(W * 4 * H / CW)), u = w / CW, k = px(cur) * u, ca = Math.cos(a), sa = Math.sin(a), D = Math.min(2, devicePixelRatio || 1), rh = h / 4, spr = {}; c.clearRect(0, 0, w, h);
    const sprite = (e, v) => spr[e + v] ??= (() => { const r = RAD[EL[e]] * 10 * k * (cur === '(H₂O)₂₀' ? 1.5 : e === 'C' ? .95 : 1.05), o = document.createElement('canvas'), z = Math.ceil(r + 1); o.width = o.height = 2 * z * D; const p = o.getContext('2d'), q = t.atom[EL[e]], f = v / 5; p.scale(D, D); const gr = p.createRadialGradient(z - r * .35, z - r * .4, r * .1, z, z, r); gr.addColorStop(0, mix(t.far, q[0], .3 + .7 * f)); gr.addColorStop(1, mix(t.far, q[1], .2 + .8 * f)); p.fillStyle = gr; p.beginPath(); p.arc(z, z, r, 0, 7); p.fill(); return [o, z]; })();
    KS.forEach((n, q) => { const { x, e, b, rad } = data(cur)[n], N = e.length, P = new Float32Array(3 * N), it = []; for (let i = 0; i < N; i++) { const y = x[3 * i + 1], z = x[3 * i + 2]; P[3 * i] = (x[3 * i] + 8) * k; P[3 * i + 1] = rh * (q + .5) + (y * ca - z * sa) * k; P[3 * i + 2] = (y * sa + z * ca) / rad; it.push([P[3 * i + 2], i]); }
      b.forEach(p => it.push([(P[3 * p[0] + 2] + P[3 * p[1] + 2]) / 2 - .02, p])); it.sort((p, r) => p[0] - r[0]);
      it.forEach(([z, o]) => { const v = clamp((z + 1) / 2); if (Array.isArray(o)) { c.strokeStyle = mix(t.far, t.bond, .15 + .85 * v); c.lineWidth = Math.max(.8, 2 * k); c.beginPath(); c.moveTo(P[3 * o[0]], P[3 * o[0] + 1]); c.lineTo(P[3 * o[1]], P[3 * o[1] + 1]); c.stroke(); } else { const [im, r] = sprite(e[o], Math.round(v * 5)); c.drawImage(im, P[3 * o] - r, P[3 * o + 1] - r, 2 * r, 2 * r); } }); }); };
  label(); draw(); redraw.push(draw); box.addEventListener('rowpick', e => { if (cur === e.detail) return; cur = e.detail; label(); draw(); });
  if (still) return; io.observe(cv); let last = 0; (function loop(now) { requestAnimationFrame(loop); if (!visible.has(cv) || now - last < 45) return; a += Math.min(100, now - last) * .00022; last = now; draw(); })(0);
}
{
  const host = $('#cards'), t = LIGHT, w = div(host, 'cards'), n = k => num[k], head = (title, href, b, u, p) => { const c = w.appendChild(document.createElement('a')); c.className = 'card'; c.href = href; c.innerHTML = `<h3>${title} <span aria-hidden="true">&rarr;</span></h3><div class="stat"><b>${b}</b><span>${u}</span></div><p>${p}</p>`; return c; };
  const e = head('Efficient', '#results', n('tf'), 'TFLOPS in FP64', `With the orbital values in GPU memory, an XC build is as fast as DGEMM on the same matrix shapes, at ${n('plo')} to ${n('phi')}% of the A100’s peak.`), q = head('Scalable', '#results', 'O(N)', 'as the molecules grow', `Every added atom takes almost the same extra time. Eight times the atoms take ${n('tlo')} to ${n('thi')} times as long. A dense N<sup>3</sup> method would take 512.`);
  pairChart(e, t); rowChart(q, t);
}

/* ---- figure 1 ---- */
function fig1() {
  const B = blocks(1, 1e-10), h = 170; let [c, w] = fit($('#d0'), h), rh = h / NC;
  c.fillStyle = '#dfe7f1'; c.fillRect(0, 0, w, h); B.rows.forEach((r, i) => { c.fillStyle = C.blue; r.run.forEach(u => { c.globalAlpha = .35 + .65 * u.f; c.fillRect(u.a / S30.nao * w, i * rh, Math.max(.8, u.w / S30.nao * w), rh + .3); }); }); c.globalAlpha = 1;
  [c, w] = fit($('#d1'), h); const R = blocks(0, 1e-10).rows; let x = 0, y = 0, hh = [9, 14, 7, 11, 16, 8, 12]; for (let i = 0, k = 0; y < h - 6; i++) { const r = R[(i * 37) % NC], ww = r.n * .17, bh = hh[(i * 5) % 7]; if (x + ww > w) { x = (++k * 13) % 9; y += 19; if (y > h - 16) break; } const yy = y + (i * 3) % 4; c.fillStyle = '#dfe7f1'; c.fillRect(x, yy, ww, bh); c.fillStyle = C.blue; r.run.forEach(u => { c.globalAlpha = u.f * .9; let o = 0; for (const z of r.run) { if (z === u) break; o += z.w; } c.fillRect(x + o * .17, yy, Math.max(.6, u.w * .17), bh); }); c.globalAlpha = 1; x += ww + 4 + (i * 7) % 9; }
  [c, w] = fit($('#d2'), h); const N = 14, ch = h / N, mt = Math.max(...B.rows.map(r => Math.ceil(r.n / 32))), cw = w / mt; for (let i = 0; i < N; i++) { const r = B.rows[i === 6 ? RED : Math.floor((i + .5) * NC / N)], y = i * ch; c.fillStyle = i === 6 ? '#f0d3d8' : '#dfe7f1'; for (let j = 0; j < Math.ceil(r.n / 32); j++) c.fillRect(j * cw, y, cw - 3, ch - 3); c.fillStyle = i === 6 ? C.red : C.blue; r.run.forEach(q => { for (let j = 0; j < q.w; j++) { const o = q.o + j; c.globalAlpha = .2 + .8 * q.f; c.fillRect((o >> 5) * cw + (o & 31) / 32 * (cw - 3), y, (cw - 3) / 32 + .3, ch - 3); } }); c.globalAlpha = 1; }
}
fig1(); redraw.push(fig1);

/* ---- figure 2 ---- */
(() => {
  const cv = $('#mac_cv'), bs = $$('#macSteps button'), EPS = 1e-10; let auto = !still, step = 0, prev = 0, u = 1, raf;
  const h = 404, rh = h / NC; let c, w; const size = () => [c, w] = fit(cv, h);
  // returns x and width of a run at a given step
  const place = (r, s, zoom) => s < 2 ? [r.a / S30.nao * w, r.w / S30.nao * w] : s === 2 ? [r.o / S30.nao * w, r.w / S30.nao * w] : [(r.o + (r.o >> 5) * .7) * zoom, r.w * zoom - .15];
  function draw() {
    const eps = EPS, k = step === 0 ? 0 : 1, B = blocks(k, eps), kp = prev === 0 ? 0 : 1, maxT = Math.max(...B.rows.map(r => Math.ceil(r.n / 32))), zoom = w / (maxT * 32.7), v = ease(u); c.clearRect(0, 0, w, h);
    if (step < 2) { c.fillStyle = '#f0f4f9'; c.fillRect(0, 0, w, h); }
    if (step === 3) B.rows.forEach((r, i) => { for (let j = 0; j < Math.ceil(r.n / 32); j++) { c.globalAlpha = v; c.fillStyle = i === RED ? '#f0d3d8' : '#dbe6f5'; c.fillRect(j * 32.7 * zoom, i * rh, 32 * zoom, rh - .7); } });
    const paint = (BB, s0, s1, vv, al) => BB.rows.forEach((r, i) => { c.fillStyle = i === RED ? C.red : C.blue; r.run.forEach(q => { let [x, ww] = place(q, s1, zoom); if (vv < 1) { const [xa, wa] = place(q, s0, zoom); x = lerp(xa, x, vv); ww = lerp(wa, ww, vv); } c.globalAlpha = al * (.25 + .75 * q.f); c.fillRect(x, i * rh, Math.max(.7, ww), rh - .7); }); });
    if (k !== kp && u < 1) { paint(blocks(kp, eps), prev, prev, 1, 1 - v); paint(B, step, step, 1, v); } else paint(B, prev, step, v, 1); c.globalAlpha = 1;
  }
  const say = B => [`128 consecutive grid points lie on a shell around one atom. Together they touch ${Math.round(B.n)} of ${S30.nao.toLocaleString('en')} orbitals.`, `Neighbouring points now share a block, and each block sees ${Math.round(B.n)} orbitals. They still sit in a few separate stretches of the row.`, `Each block keeps only its own orbitals, largest first. Just ${(100 * B.share).toFixed(1)}% of the full matrix was significant.`, `Zoomed in ${Math.round(w / (Math.max(...B.rows.map(r => Math.ceil(r.n / 32))) * 32.7) / (w / S30.nao))} times. Every block is now a row of identical 128×32 cells. Pale areas are the padding that remains.`][step];
  function axis() {
    const s = $('#macAxis'), W = cv.clientWidth, nar = W < 560, L = nar ? 12 : 16, R = W - 24, X = v => L + Math.log10(v) / 3 * (R - L); s.replaceChildren(); s.setAttribute('viewBox', `0 0 ${W} 104`); s.style.height = '104px';
    const a = blocks(0, EPS), b = blocks(1, EPS), pts = [['Packed cells', b.packed, step > 1], ['Tiles, sorted', b.tiled, step === 1], ['Tiles, grid order', a.tiled, step === 0], ['Dense', b.dense, false]];
    el(s, 'path', { d: `M${L} 62.5H${R}`, stroke: C.line }); [1, 10, 100, 1000].forEach(v => { el(s, 'path', { d: `M${X(v)} 58v9`, stroke: C.slateL }); txt(s, X(v), 84, v.toLocaleString('en') + '×', { 'text-anchor': v === 1 ? 'start' : v === 1000 ? 'end' : 'middle' }); }); txt(s, X(1), 101, 'exact', { 'font-size': 13 });
    pts.forEach(([n, v, on]) => { el(s, 'circle', { cx: X(v), cy: 62.5, r: on ? 8 : 5.5, fill: on ? C.blue : C.slateL, stroke: '#fff', 'stroke-width': 2 }); if (on || n === 'Dense') { txt(s, X(v), 24, n, { 'text-anchor': X(v) < 70 ? 'start' : 'middle', fill: on ? C.ink : C.ink3, 'font-weight': on ? 600 : 400, x: X(v) < 70 ? L : X(v) }); txt(s, X(v), 44, (v < 100 ? v.toFixed(1) : Math.round(v)) + '×', { 'text-anchor': X(v) < 70 ? 'start' : 'middle', fill: on ? C.ink : C.ink3, x: X(v) < 70 ? L : X(v) }); } });
  }
  function set(k) { prev = step; step = k; press(bs, bs[k]); $('#macSay').textContent = say(blocks(k ? 1 : 0, EPS)); axis(); cancelAnimationFrame(raf); u = still ? 1 : 0; let t0; const f = t => { t0 ??= t; u = clamp((t - t0) / 1100); draw(); if (u < 1) raf = requestAnimationFrame(f); }; still ? draw() : raf = requestAnimationFrame(f); }
  bs.forEach((b, i) => b.onclick = () => { auto = false; set(i); }); io.observe(cv); setInterval(() => { if (auto && visible.has(cv) && !document.hidden) set((step + 1) % 4); }, 4200); // the four steps play by themselves until a step is chosen
  size(); set(0); redraw.push(() => { size(); u = 1; draw(); axis(); });
})();

/* ---- figure 3, left: two orbitals ---- */
(() => {
  const s = $('#pairSvg'), sl = $('#pairR'), A = .13090183, bohr = .529177, X = x => 200 + x * 15.4, Y = y => 172 - y * 128;
  function draw() {
    const R = +sl.value, a = -R / 2, b = R / 2, g = c => x => Math.exp(-A * ((x - c) / bohr) ** 2), fa = g(a), fb = g(b), path = f => { let d = ''; for (let x = -12.6; x <= 12.6; x += .12) d += (d ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(f(x)).toFixed(1); return d; }; s.replaceChildren();
    const p = x => fa(x) * fb(x), m = p(0); el(s, 'path', { d: path(p) + `L${X(12.6)} ${Y(0)}L${X(-12.6)} ${Y(0)}Z`, fill: C.blue, opacity: .85 }); [[fa, a, 'A'], [fb, b, 'B']].forEach(([f, c, n]) => { el(s, 'path', { d: path(f), fill: 'none', stroke: C.slate, 'stroke-width': 2 }); el(s, 'circle', { cx: X(c), cy: Y(0), r: 5, fill: C.ink, stroke: '#fff', 'stroke-width': 2 }); if (R > 1.2) txt(s, X(c), 196, 'atom ' + n, { 'text-anchor': 'middle' }); }); el(s, 'path', { d: `M4 172.5H396`, stroke: C.line });
    const LX = v => 48 + v / 13 * 340, LY = e => 242 - e / 16 * 116; [0, -5, -10, -15].forEach(e => { if (e !== -10) el(s, 'path', { d: `M48 ${LY(e)}H388`, stroke: C.line }); const t = txt(s, 40, LY(e) + 5, e ? '10' : '1', { 'text-anchor': 'end' }); if (e) { t.setAttribute('x', 26); txt(s, 26, LY(e) - 1, '−' + -e, { 'font-size': 10.5 }); } }); [0, 5, 10].forEach(v => txt(s, LX(v), 384, v + (v === 10 ? ' Å' : ''), { 'text-anchor': 'middle' }));
    el(s, 'path', { d: `M48 ${LY(-10)}H388`, stroke: C.ink2, 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }); txt(s, 54, LY(-10) - 8, 'threshold', { fill: C.ink2 }); const lg = v => -A / 2 * (v / bohr) ** 2 / Math.LN10; let d = ''; for (let v = 0; v <= 13; v += .1) if (lg(v) > -16) d += (d ? 'L' : 'M') + LX(v).toFixed(1) + ' ' + LY(lg(v)).toFixed(1); el(s, 'path', { d, fill: 'none', stroke: C.blue, 'stroke-width': 2 }); if (lg(R) > -16) el(s, 'circle', { cx: LX(R), cy: LY(lg(R)), r: 6.5, fill: C.blue, stroke: '#fff', 'stroke-width': 2 }); txt(s, 48, 230, 'Largest value of the product, by distance', { fill: C.ink2 });
    $('#pairOut').textContent = R.toFixed(1) + ' Å'; rich($('#pairSay'), `Each orbital still peaks at 1. Their product never exceeds ${m > .01 ? m.toFixed(2) : sci(m)}. ` + (m > 1e-10 ? 'The density entry is kept.' : 'The density entry is never needed.'));
  }
  sl.oninput = draw; draw();
})();

/* ---- figure 3, right: footprint of the density matrix ---- */
(() => {
  const cv = $('#dm'), bs = $$('#dmN button'), pb = $('#dmPause'), masks = {}; let n = 30, it = 1, play = !still, last = 0;
  function mask(N) {
    if (masks[N]) return masks[N]; const S = system(M.gly[N]), nt = Math.ceil(S.nao / 32), K = env.length, rm = new Float64Array(K * K), a = new Uint8Array(nt * nt);
    for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) { let y = NE - 1, best = -1; for (let x = 0; x < NE; x++) { while (y >= 0 && env[i][x] * env[j][y] <= 1e-10) y--; if (y < 0) break; best = Math.max(best, x + y + 1); } rm[i * K + j] = best * DR; }
    for (let i = 0; i < S.n; i++) for (let j = 0; j <= i; j++) { const r = rm[S.type[i] * K + S.type[j]], dx = S.x[3 * i] - S.x[3 * j]; if (dx > r || dx < -r) continue; const dy = S.x[3 * i + 1] - S.x[3 * j + 1], dz = S.x[3 * i + 2] - S.x[3 * j + 2]; if (dx * dx + dy * dy + dz * dz > r * r) continue; for (const p of [S.off[i] >> 5, (S.off[i + 1] - 1) >> 5]) for (const q of [S.off[j] >> 5, (S.off[j + 1] - 1) >> 5]) a[p * nt + q] = a[q * nt + p] = 1; }
    let k = 0; a.forEach(v => k += v); return masks[N] = { a, nt, k };
  }
  const rnd = (i, j, s) => { const v = Math.sin((Math.min(i, j) * 127.1 + Math.max(i, j) * 311.7 + s * 74.7)) * 43758.5453; return v - Math.floor(v); };
  function draw() { const { a, nt } = mask(n), [c, w] = fit(cv, cv.clientWidth), z = w / nt, gap = z > 5 ? 1 : z > 3 ? .5 : 0; for (let i = 0; i < nt; i++) for (let j = 0; j < nt; j++) { const on = a[i * nt + j], v = rnd(i, j, it), hot = nt > 8 && i === j && i === Math.floor(nt / 3); c.fillStyle = hot ? C.red : on ? C.blue : '#c6d0db'; c.globalAlpha = hot ? 1 : on ? .45 + .55 * v : .16 + .38 * v; c.fillRect(j * z, i * z, z - gap, z - gap); } $('#dmIt').textContent = `SCF iteration ${it}`; }
  function set(N) { n = N; press(bs, bs.find(b => +b.dataset.n === N)); const m = mask(N); $('#dmSay').textContent = `${N} glycine units: ${m.k.toLocaleString('en')} of ${(m.nt ** 2).toLocaleString('en')} tiles are active (${(100 * m.k / m.nt ** 2).toFixed(1)}%), about ${Math.round(m.k / N)} per unit.`; draw(); }
  bs.forEach(b => b.onclick = () => set(+b.dataset.n)); pb.onclick = () => { play = !play; pb.textContent = play ? 'Pause' : 'Play'; }; if (!play) pb.textContent = 'Play'; io.observe(cv); set(30); redraw.push(draw);
  setInterval(() => { if (play && visible.has(cv)) { it = it % 12 + 1; draw(); } }, 850);
})();

/* ---- figure 4 ---- */
(() => {
  const s = $('#kfpSvg'), pb = $('#kfpPause'); let play = !still, t = still ? .62 : 0, last = 0;
  const lane = (y, name) => { txt(s, 0, y + 16, name, { fill: C.ink, 'font-weight': 600, 'font-size': 16 }); el(s, 'rect', { x: 0, y: y + 30, width: 860, height: 40, rx: 8, fill: '#dfe7f1' }); txt(s, 14, y + 55, 'GPU memory', { fill: C.ink2 }); };
  lane(0, 'Separate kernels'); lane(206, 'Fused kernel');
  const chip = (x, y, w, name) => { el(s, 'rect', { x, y, width: w, height: 60, rx: 10, fill: '#fff', stroke: C.slateL, 'stroke-width': 1.5 }); txt(s, x + 14, y + 36, name, { fill: C.ink }); };
  chip(150, 118, 250, 'Kernel 1: multiply'); chip(520, 118, 250, 'Kernel 2: dot'); chip(150, 324, 620, 'One kernel'); txt(s, 290, 360, 'multiply', { fill: C.ink3 }); txt(s, 560, 360, 'dot', { fill: C.ink3 });
  const line = (x, y0, y1) => el(s, 'path', { d: `M${x} ${y0}V${y1}`, stroke: C.line, 'stroke-width': 2 }); [[205, 70], [255, 70], [355, 70], [575, 70], [625, 70], [735, 70], [205, 276], [255, 276], [735, 276]].forEach(([x, y]) => line(x, y, y + 48));
  // token: label, colour, keyframes [time, x, y]
  const K = [['Φ', C.blue, [[0, 205, 50], [.12, 205, 50], [.2, 205, 94], [.27, 330, 146], [.31, 330, 146]]], ['D', C.slate, [[0, 255, 50], [.12, 255, 50], [.2, 255, 94], [.27, 362, 146], [.31, 362, 146]]], ['X', C.red, [[.31, 355, 146], [.36, 355, 146], [.45, 355, 50], [.53, 575, 50], [.62, 575, 94], [.69, 690, 146], [.74, 690, 146]]], ['Φ', C.blue, [[.45, 625, 50], [.53, 625, 50], [.62, 625, 94], [.69, 690, 140], [.74, 690, 140]]], ['ρ', C.ink, [[.74, 735, 146], [.79, 735, 146], [.88, 735, 50], [1, 735, 50]]],
    ['Φ', C.blue, [[0, 205, 256], [.12, 205, 256], [.2, 205, 300], [.27, 400, 352], [.31, 400, 352]]], ['D', C.slate, [[0, 255, 256], [.12, 255, 256], [.2, 255, 300], [.27, 432, 352], [.31, 432, 352]]], ['X', C.red, [[.31, 400, 352], [.35, 400, 352], [.44, 640, 352], [.48, 640, 352]]], ['Φ', C.blue, [[.31, 440, 352], [.35, 440, 352], [.44, 670, 352], [.48, 670, 352]]], ['ρ', C.ink, [[.48, 735, 352], [.52, 735, 352], [.6, 735, 256], [1, 735, 256]]]]
    .map(([n, c, k]) => { const g = el(s, 'g'); el(g, 'rect', { x: -14, y: -13, width: 28, height: 26, rx: 5, fill: c }); txt(g, 0, 6, n, { 'text-anchor': 'middle', fill: '#fff', 'font-size': 16, 'font-weight': 600 }); return { g, k }; });
  const note = [[.36, .72, 465, 92, 'X leaves the chip,'], [.36, .72, 465, 111, 'then comes back'], [.35, .7, 495, 312, 'X stays on the chip']].map(([a, b, x, y, m]) => ({ a, b, e: txt(s, x, y, m, { 'text-anchor': 'middle', fill: C.red, 'font-size': 15, 'font-weight': 600 }) }));
  function draw() { K.forEach(({ g, k }) => { const a = k[0][0], b = k[k.length - 1][0]; if (t < a || t > b) return g.setAttribute('opacity', 0); let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const v = ease(clamp((t - k[i][0]) / (k[i + 1][0] - k[i][0]))); g.setAttribute('transform', `translate(${lerp(k[i][1], k[i + 1][1], v)} ${lerp(k[i][2], k[i + 1][2], v)})`); g.setAttribute('opacity', clamp(Math.min((t - a) / .015 + (a === 0), (b - t) / .015 + (b === 1)))); }); note.forEach(n => n.e.setAttribute('opacity', still || (t > n.a && t < n.b) ? 1 : 0)); }
  pb.onclick = () => { play = !play; pb.textContent = play ? 'Pause' : 'Play'; }; if (!play) pb.textContent = 'Play'; io.observe(s); draw(); requestAnimationFrame(function f(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (play && visible.has(s)) { t = (t + dt / 9) % 1; draw(); } requestAnimationFrame(f); });
})();

/* ---- figure 5 ---- */
(() => {
  const h = $('#bench'), bs = $$('#benchB button');
  function set(b) { press(bs, bs.find(x => x.dataset.b === b)); h.replaceChildren(); const R = M.bench.filter(r => r.b === b).sort((p, q) => (p.m[0] < q.m[0] ? -1 : p.m[0] > q.m[0] ? 1 : p.natm - q.natm)), mx = Math.max(...R.flatMap(r => [r.g4p, r.gauxc || 0])), fits = R.filter(r => r.gauxc).length; $('#avg').replaceChildren(); [['g4p', 'faster than GPU4PySCF'], ['gauxc', 'faster than GauXC']].forEach(([k, n]) => { const d = div($('#avg')), x = document.createElement('b'), y = document.createElement('span'); x.textContent = spd(b, k).toFixed(1) + '×'; y.textContent = `${n}, average of ${k === 'gauxc' ? fits : R.length} systems`; d.append(x, y); }); R.forEach(r => { const g = div(h, 'bg'), s = rich(div(g, 'sys'), nm(r.m)); const sm = document.createElement('small'); sm.textContent = r.natm + ' atoms'; s.append(sm); const c = div(g); [['MakoXC', r.mako, 'var(--blue)', 'm'], ['GPU4PySCF 1.9.0', r.g4p, 'var(--slate)', ''], ['GauXC 1.0', r.gauxc, 'var(--slate-l)', '']].forEach(([n, v, col, k]) => { if (!v) { const e = div(c, 'bar'); e.append(Object.assign(document.createElement('span'), { textContent: n + ': out of memory' })); return; } const e = div(c, 'bar ' + k), i = document.createElement('i'); i.style.background = col; i.style.width = `calc((100% - 112px) * ${v / mx})`; const q = document.createElement('span'); if (k) q.textContent = v.toFixed(2) + ' s'; else { const x = document.createElement('b'); x.textContent = (v / r.mako).toFixed(1) + '×'; q.append(x, ' ' + v.toFixed(2) + ' s'); } e.append(i, q); e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${n}, ${plain(nm(r.m))}: ${v.toFixed(3)} seconds` + (k ? '' : `, ${(v / r.mako).toFixed(1)} times MakoXC`)); tipOn(e, [[v.toFixed(3) + ' s', n], k ? [r.nao.toLocaleString('en'), 'orbitals'] : [(v / r.mako).toFixed(1) + '×', 'the time of MakoXC']]); }); }); }
  bs.forEach(b => b.onclick = () => set(b.dataset.b)); set('svp');
  const t = $('#fullTable'), row = (cells, th) => { const r = t.insertRow(); cells.forEach(c => { const d = document.createElement(th ? 'th' : 'td'); rich(d, c); r.append(d); }); }; row(['System', 'Basis', 'Atoms', 'Orbitals', 'MakoXC (s)', 'GPU4PySCF (s)', 'GauXC (s)', 'ΔE_{xc} (E_{h})', 'max ΔV', 'Active D'], 1); M.bench.forEach(r => row([nm(r.m), 'def2-' + r.b.toUpperCase(), r.natm, r.nao.toLocaleString('en'), r.mako.toFixed(3), r.g4p.toFixed(3), r.gauxc ? r.gauxc.toFixed(3) : 'out of memory', sci(r.dexc), sci(r.dv), (100 * r.tiles).toFixed(1) + '%']));
})();

/* ---- appendix: Skala ---- */
(() => {
  const S = M.skala || [], h = $('#sk'), bs = $$('#skB button');
  if (!S.length) { $('#skala').hidden = $('#skToc').hidden = true; return; } // no measurements, no section
  const NET = 'repeating-linear-gradient(135deg, #b9c8d9 0 2px, #e2e9f1 2px 5px)', gx = S.some(r => r.gauxc);
  [['MakoXC', 'var(--blue)'], ['Skala’s own GPU4PySCF integration', 'var(--slate)'], ...(gx ? [['GauXC, skala branch', 'var(--slate-l)']] : []), ['Neural network', NET]].forEach(([n, c]) => { const s = document.createElement('span'), i = document.createElement('i'); i.style.background = c; s.append(i, n); $('#skLegend').append(s); });
  function bar(c, r, n, v, col, net, k) {
    const e = div(c, 'bar st' + (k ? '' : ' m')), q = document.createElement('span');
    if (!v) { q.textContent = n.split(',')[0] + ': out of memory'; e.append(q); return; }
    [[v - net, col], [net, NET]].forEach(([w, bg]) => { if (!w) return; const i = document.createElement('i'); i.style.background = bg; i.style.width = `calc((100% - 116px) * ${w / r.mx})`; e.append(i); });
    if (k) { const x = document.createElement('b'); x.textContent = (v / r.mako).toFixed(1) + '×'; q.append(x, ' '); } q.append(v.toFixed(2) + ' s'); e.append(q);
    e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${n}, ${plain(nm(r.m))}: ${v.toFixed(3)} seconds` + (net ? `, of which the network ${net.toFixed(3)}` : ''));
    tipOn(e, [[v.toFixed(3) + ' s', n], ...(net ? [[(v - net).toFixed(3) + ' s', 'density and potential'], [net.toFixed(3) + ' s', 'neural network']] : [])]);
  }
  function set(b) {
    press(bs, bs.find(x => x.dataset.b === b)); h.replaceChildren(); const R = S.filter(r => r.b === b), mx = Math.max(...R.flatMap(r => [r.native, r.gauxc || 0])), F = R.filter(r => r.gauxc);
    $('#skAvg').replaceChildren();
    [[R.map(r => r.native / r.mako), 'faster than Skala’s own integration'], [F.map(r => r.gauxc / r.mako), `faster than GauXC, on the ${F.length} systems it can run`], [R.map(r => (r.native - r.net) / (r.mako - r.net)), 'faster on density and potential alone, without the network']].forEach(([v, n]) => {
      if (!v.length) return; const d = div($('#skAvg')), x = document.createElement('b'), y = document.createElement('span'); x.textContent = mean(v).toFixed(1) + '×'; y.textContent = n; d.append(x, y);
    });
    R.forEach(q => {
      const r = { ...q, mx }, g = div(h, 'bg'), s = rich(div(g, 'sys'), nm(r.m)), sm = document.createElement('small'), c = div(g); sm.textContent = r.natm + ' atoms'; s.append(sm);
      bar(c, r, 'MakoXC', r.mako, 'var(--blue)', r.net, 0); bar(c, r, 'Skala’s own integration', r.native, 'var(--slate)', r.net, 1); if (gx) bar(c, r, 'GauXC, skala branch', r.gauxc, 'var(--slate-l)', 0, 2);
    });
  }
  bs.forEach(b => b.onclick = () => set(b.dataset.b)); set('tzvp');
  const of = (b, f) => S.filter(r => r.b === b).map(f).filter(x => x), lo = a => Math.min(...a), hi = a => Math.max(...a), rest = S.map(r => (r.native - r.net) / (r.mako - r.net)), share = S.map(r => 100 * r.net / r.mako);
  const own = b => mean(of(b, r => r.native / r.mako)).toFixed(1), gau = b => mean(of(b, r => r.gauxc && r.gauxc / r.mako)).toFixed(1), fits = S.filter(r => r.gauxc).length;
  rich($('#skSay'), `On average MakoXC is ${own('svp')}× (def2-SVP) and ${own('tzvp')}× (def2-TZVP) faster than Skala’s own integration` + (gx ? `, and ${gau('svp')}× and ${gau('tzvp')}× faster than GauXC` + (fits < S.length ? ' on the systems that fit in its memory' : '') : '') + `. The part that MakoXC replaces, from orbitals to density and from derivatives to potential, is ${Math.round(lo(rest))} to ${Math.round(hi(rest))} times faster than in Skala’s own integration. What remains is the network itself: ${Math.round(lo(share))}–${Math.round(hi(share))}% of the time. The energies agree to within a few 10^{−8} E_{h}.`);
  const cap = $('#skCap'), fig = document.createElement('b'); fig.textContent = 'Figure A1.';
  cap.append(fig, ' Time in seconds for closed-shell systems, and as a multiple of MakoXC’s time. Shorter is better. All codes use the same level-3 grid and the same initial-guess density. The network time is measured inside MakoXC; Skala’s own integration runs the same network code. The large numbers are arithmetic means.' + (gx ? ' GauXC so far evaluates Skala only with two spins, so a closed shell costs it about twice the work, and it sends all grid points through the network at once.' : ''));
})();

/* ---- page controls ---- */
const toc = $('#toc'); $$('a', toc).forEach(a => a.onclick = () => { toc.open = false; }); addEventListener('click', e => { if (!toc.contains(e.target)) toc.open = false; }); addEventListener('keydown', e => { if (e.key === 'Escape') { toc.open = false; tip.hidden = true; } });
$('#copyBib').onclick = async e => { const b = e.target; try { await navigator.clipboard.writeText($('#bib').innerText); b.textContent = 'Copied'; } catch { const r = document.createRange(); r.selectNodeContents($('#bib')); getSelection().removeAllRanges(); getSelection().addRange(r); b.textContent = 'Selected, press ⌘C'; } setTimeout(() => b.textContent = 'Copy', 2000); };
})();
