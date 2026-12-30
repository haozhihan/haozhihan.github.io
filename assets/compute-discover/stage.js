/* Opening animation of the post "Compute What Is Known, Discover What Isn't".

   An illustration, not data. The same glowing points take three shapes, one per word of the post:
     Compute   a regular grid; every row is worked through from left to right, at its own pace
     Learn     a smooth surface drawn through the points
     Discover  the disc of what is known; one after another, a few red points leave it
   The canvas is transparent: it sits on the dark band of the post's masthead
   (_layouts/blogpost.liquid, class blog-stage). */
(() => {
  const cv = document.getElementById("cd-stage");
  if (!cv) return;
  const stage = cv.closest(".blog-stage");
  const steps = [...stage.querySelectorAll("[data-step]")];
  const pause = stage.querySelector(".blog-stage-pause");
  const note = stage.querySelector(".blog-stage-note");
  const cx = cv.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const NOTES = [
    "Compute. A grid of questions we already know how to ask, answered point by point.",
    "Learn. A model drawn through the answers stands in for the expensive part.",
    "Discover. A few points leave the map of what is known.",
  ];
  const DUR = [7.5, 7, 9.5]; // seconds per step, the move into it included
  const MOVE = 2.2; // seconds the points take to change shape
  const LEAVE = MOVE * 0.85; // in Discover: seconds before the first red point sets off
  const TRIP = 1.6; // seconds a red point takes to get where it is going
  const GOLD = "255,214,150";
  const CORAL = "255,111,97";

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = (k) => k * k * (3 - 2 * k);

  // One soft dot, drawn once and stamped for every point.
  const sprite = (stops) => {
    const c = document.createElement("canvas");
    c.width = c.height = 48;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    stops.forEach(([at, colour]) => grad.addColorStop(at, colour));
    g.fillStyle = grad;
    g.fillRect(0, 0, 48, 48);
    return c;
  };
  const WARM = sprite([
    [0, "rgba(255,250,236,1)"],
    [0.22, `rgba(${GOLD},.7)`],
    [0.55, "rgba(245,170,90,.16)"],
    [1, "rgba(240,150,70,0)"],
  ]);
  const RED = sprite([
    [0, "rgba(255,214,204,1)"],
    [0.22, `rgba(${CORAL},.75)`],
    [0.55, "rgba(230,60,56,.18)"],
    [1, "rgba(214,48,48,0)"],
  ]);

  let W = 0;
  let H = 0;
  let dpr = 1;
  let narrow = false;
  let PAD = 24; // the canvas is this much wider than the text column on each side (--edge in the layout)
  let cols = 0;
  let rows = 0;
  let dots = [];
  let pace = []; // per row of the grid: how far behind the fastest row it runs, 0 to 1
  let dust = [];
  let px = new Float32Array(0);
  let py = new Float32Array(0);
  let disc = { x: 0, y: 0, r: 0 };
  let rings = [];

  let step = still ? 2 : 0; // the shape being shown, or moved into
  let from = step; // the shape being left; equal to `step` once the move is over
  let t = 0; // seconds since `step` began
  let lead = 0.2; // seconds into a step before the grid starts to light up
  let clock = 0; // seconds of animation in all; drives the slow motion within a shape
  let playing = !still;
  let visible = true;
  let last = 0;

  // The same layout on every load and after every resize.
  const random = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };

  function build() {
    const box = cv.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    W = box.width;
    H = box.height;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    narrow = W < 560;
    PAD = parseFloat(getComputedStyle(cv).getPropertyValue("--edge")) || 24;

    cols = narrow ? 30 : 56;
    rows = narrow ? 28 : 25;
    const n = cols * rows;
    const rnd = random(20261227);
    px = new Float32Array(n);
    py = new Float32Array(n);
    pace = Array.from({ length: rows }, () => rnd());
    dust = Array.from({ length: narrow ? 90 : 220 }, () => ({
      x: rnd(),
      y: rnd(),
      size: 0.9 + rnd() * 0.9,
      beat: rnd() * 6.283,
      glow: 0.06 + rnd() * 0.2,
    }));

    disc = narrow ? { x: W / 2, y: H * 0.47, r: Math.min(W * 0.27, H * 0.25) } : { x: PAD + (W - 2 * PAD) * 0.27, y: H * 0.5, r: H * 0.36 };

    // Each grid point gets a place in the disc. The places are filled from the centre outwards
    // along a sunflower spiral, and handed out at random so the two shapes mix on the way.
    const place = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [place[i], place[j]] = [place[j], place[i]];
    }
    dots = [];
    for (let k = 0; k < n; k++) {
      const p = place[k];
      const row = Math.floor(k / cols);
      dots.push({
        u: (k % cols) / (cols - 1),
        v: row / (rows - 1),
        row,
        rad: Math.sqrt((p + 0.5) / n),
        ang: p * 2.39996323,
        lag: rnd(),
        jit: rnd(),
        out: null,
      });
    }

    // The points that leave: some of those on the rim of the disc. On a wide canvas they head
    // right, into the empty part of the picture; on a narrow one, in every direction.
    const want = narrow ? 26 : 44;
    const rim = dots.filter((d) => d.rad > 0.9 && (narrow || Math.cos(d.ang) > 0.62));
    rim.sort((a, b) => a.jit - b.jit);
    rim.slice(0, want).forEach((d) => {
      // Each one moves straight out from the centre, a random share of the way to the edge of the picture.
      const ang = d.ang + (rnd() - 0.5) * 0.12;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const edge = Math.min(
        cos > 0 ? (W - PAD - 8 - disc.x) / cos : cos < 0 ? (PAD + 8 - disc.x) / cos : Infinity,
        sin > 0 ? (H - 14 - disc.y) / sin : sin < 0 ? (14 - disc.y) / sin : Infinity
      );
      const far = lerp(disc.r * 1.22, Math.max(disc.r * 1.3, edge), 0.12 + 0.88 * Math.pow(rnd(), 1.25));
      d.out = { cos, sin, x: disc.x + cos * far, y: disc.y + sin * far, wait: rnd() * 3.4, beat: rnd() * 6.283 };
    });

    rings = [];
    for (let r = disc.r * 1.24; r < Math.hypot(W, H); r += disc.r * (narrow ? 0.34 : 0.3)) rings.push(r);
    draw();
  }

  // Point d in shape `s`: x, y, size, brightness, and how red it is (0 to 1).
  function at(s, d) {
    if (s === 0) {
      // Every row is worked through from left to right, some rows ahead of others. The point
      // being computed flares; once done, each point keeps its own brightness, its answer.
      const done = step === 0 ? clamp((t - lead) / (DUR[0] - lead - 1.2)) : 1.3;
      const gap = done * 1.5 - pace[d.row] * 0.42 - d.u; // above zero once this point is done
      const lit = ease(clamp(gap / 0.025 + 0.5));
      const head = Math.exp(-((gap / 0.035) ** 2)) + (gap > 0 ? 0.55 * Math.exp(-gap / 0.1) : 0);
      return [PAD + d.u * (W - 2 * PAD), H * 0.09 + d.v * H * 0.8, 1.2 + 0.6 * Math.min(1, head), 0.11 + (0.4 + 0.42 * d.jit) * lit + 1.1 * head, 0];
    }
    if (s === 1) {
      // The grid as a surface seen from above its near edge, moving slowly. Crests are brighter.
      const near = lerp(0.72, 1.07, d.v);
      const z = 0.55 * Math.sin(6.283 * (1.1 * d.u + 0.35 * d.v) + 0.7 * clock) + 0.45 * Math.sin(6.283 * (0.6 * d.u - 1.25 * d.v) - 0.45 * clock);
      return [W / 2 + (d.u - 0.5) * (W - 2 * PAD) * 0.93 * near, H * 0.21 + d.v * H * 0.6 - z * H * 0.085 * near, 1.25 * near, 0.6 + 0.4 * z, 0];
    }
    if (d.out) {
      // A point that leaves waits on the rim for its turn, then travels straight out and turns red.
      const o = d.out;
      const gone = step === 2 ? ease(clamp((t - LEAVE - o.wait) / TRIP)) : 1;
      const rimX = disc.x + o.cos * d.rad * disc.r;
      const rimY = disc.y + o.sin * d.rad * disc.r;
      return [
        lerp(rimX, o.x + 2.2 * Math.cos(clock * 0.6 + o.beat), gone),
        lerp(rimY, o.y + 2.2 * Math.sin(clock * 0.5 + o.beat), gone),
        lerp(1.5, 1.8, gone),
        lerp(0.5, 1, gone),
        gone,
      ];
    }
    const ang = d.ang + clock * 0.02;
    return [disc.x + Math.cos(ang) * d.rad * disc.r, disc.y + Math.sin(ang) * d.rad * disc.r, 1.55, 0.82 - 0.36 * d.rad, 0];
  }

  function draw() {
    if (!W) return;
    const u = from === step ? 1 : clamp(t / MOVE);
    const known = step === 2 ? (from === 2 ? 1 : ease(u)) : from === 2 ? 1 - ease(u) : 0;
    const mesh = step === 1 ? (from === 1 ? 1 : ease(clamp((u - 0.7) / 0.3))) : from === 1 ? 1 - ease(clamp(u / 0.25)) : 0;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.globalAlpha = 1;
    cx.globalCompositeOperation = "source-over";
    cx.clearRect(0, 0, W, H);

    // What lies beyond the disc: thin rings, as on the post's cover.
    if (known > 0.005) {
      cx.lineWidth = 1;
      cx.strokeStyle = `rgba(255,255,255,${0.1 * known})`;
      for (const r of rings) {
        cx.beginPath();
        cx.arc(disc.x, disc.y, r, 0, 6.2832);
        cx.stroke();
      }
    }

    cx.globalCompositeOperation = "lighter";

    // Faint dust behind everything, drifting slowly.
    cx.fillStyle = `rgb(${GOLD})`;
    for (const p of dust) {
      cx.globalAlpha = p.glow * (0.65 + 0.35 * Math.sin(clock * 0.8 + p.beat));
      cx.fillRect(((p.x + clock * 0.004) % 1) * W, p.y * H, p.size, p.size);
    }

    // The disc glows as a whole.
    if (known > 0.005) {
      const glow = cx.createRadialGradient(disc.x, disc.y, 0, disc.x, disc.y, disc.r * 1.55);
      glow.addColorStop(0, `rgba(${GOLD},${0.2 * known})`);
      glow.addColorStop(0.62, `rgba(${GOLD},${0.07 * known})`);
      glow.addColorStop(1, `rgba(${GOLD},0)`);
      cx.globalAlpha = 1;
      cx.fillStyle = glow;
      cx.fillRect(disc.x - disc.r * 1.6, disc.y - disc.r * 1.6, disc.r * 3.2, disc.r * 3.2);
    }

    const size = narrow ? 2.9 : 3.3;
    dots.forEach((d, i) => {
      const k = from === step ? 1 : ease(clamp(u * 1.5 - d.lag * 0.5));
      const a = at(from, d);
      const b = from === step ? a : at(step, d);
      const x = (px[i] = lerp(a[0], b[0], k));
      const y = (py[i] = lerp(a[1], b[1], k));
      const r = size * lerp(a[2], b[2], k);
      const light = lerp(a[3], b[3], k);
      const red = lerp(a[4], b[4], k);
      if (red < 0.995) {
        cx.globalAlpha = clamp(light) * (1 - red);
        cx.drawImage(WARM, x - r, y - r, 2 * r, 2 * r);
      }
      if (red > 0.005) {
        // A red point, and the line back to where it left the disc.
        cx.globalAlpha = 0.26 * red;
        cx.strokeStyle = `rgb(${CORAL})`;
        cx.lineWidth = 1;
        cx.beginPath();
        cx.moveTo(disc.x + d.out.cos * disc.r, disc.y + d.out.sin * disc.r);
        cx.lineTo(x, y);
        cx.stroke();
        cx.globalAlpha = red;
        cx.drawImage(RED, x - r * 1.3, y - r * 1.3, 2.6 * r, 2.6 * r);
        // A ripple where it arrives.
        const age = step === 2 ? (t - LEAVE - d.out.wait - TRIP * 0.9) / 1.3 : 2;
        if (age > 0 && age < 1) {
          cx.globalAlpha = 0.55 * (1 - age);
          cx.lineWidth = 1.2;
          cx.beginPath();
          cx.arc(d.out.x, d.out.y, 5 + 30 * ease(age), 0, 6.2832);
          cx.stroke();
        }
      }
    });

    // In Learn, the model: a line through every row of points.
    if (mesh > 0.005) {
      cx.globalAlpha = 0.2 * mesh;
      cx.strokeStyle = `rgb(${GOLD})`;
      cx.lineWidth = 1;
      for (let row = 0; row < rows; row++) {
        cx.beginPath();
        for (let col = 0; col < cols; col++) {
          const i = row * cols + col;
          if (col) cx.lineTo(px[i], py[i]);
          else cx.moveTo(px[i], py[i]);
        }
        cx.stroke();
      }
    }
    cx.globalAlpha = 1;

    steps.forEach((b, i) => {
      b.firstElementChild.style.width = i !== step ? "0" : playing ? clamp(t / DUR[step]) * 100 + "%" : "100%";
    });
  }

  function go(k, settled) {
    from = settled ? k : step;
    lead = from === k ? 0.2 : MOVE * 0.75;
    step = k;
    t = settled ? DUR[k] : 0;
    steps.forEach((b, i) => b.setAttribute("aria-current", i === k));
    note.textContent = NOTES[k];
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (playing && visible) {
      t += dt;
      clock += dt;
      if (from !== step && t >= MOVE) from = step;
      if (t >= DUR[step]) go((step + 1) % 3);
      draw();
    }
    requestAnimationFrame(frame);
  }

  steps.forEach((b, i) => {
    b.addEventListener("click", () => {
      go(i, !playing);
      draw();
    });
  });
  pause.addEventListener("click", () => {
    playing = !playing;
    pause.textContent = playing ? "Pause" : "Play";
    if (playing && t >= DUR[step]) t = MOVE;
    draw();
  });
  if (window.IntersectionObserver) new IntersectionObserver((e) => (visible = e[e.length - 1].isIntersecting)).observe(cv);

  let wide = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === wide) return;
    wide = innerWidth;
    build();
  });

  go(step, still);
  if (still) pause.textContent = "Play";
  build();
  requestAnimationFrame(frame);
})();
