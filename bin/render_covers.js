#!/usr/bin/env node
/* Render the covers of the blog index from the posts' own opening animations.

   A cover is designed, not a screenshot. It shows the subject of the post's stage (the animation
   at the top of the post), drawn by the same code, glowing on the post's dark ground; over part
   of it lies a clean geometric sheet of paper, under which the same subject is printed in ink.
   The shape of the sheet belongs to the post. See bin/design_covers.py for the three designs.

   This script does the first half: it photographs each subject alone, on black, at 1600x1000.
   Each animation is laid out the way it is on a phone (a narrow canvas makes its points large
   for the size of the picture) and with reduced motion (it draws one settled picture and
   stops). No controls, no captions, no text. Then it runs bin/design_covers.py, which composes
   the covers into assets/img/blog/.

   Usage:
       bundle exec jekyll build        # into _site/, with the default baseurl
       node bin/render_covers.js       # all covers
       node bin/render_covers.js makoxc
       RAW_DIR=/tmp/raw node bin/render_covers.js   # keep the raw renders, to work on the designs

   Needs a Chromium-based browser (Edge or Chrome in /Applications is found by itself; otherwise
   set BROWSER to the executable), Playwright from this repo's node_modules, and python3 with
   numpy and Pillow.

   To add a post, add an entry to POSTS here and a design to bin/design_covers.py. */
const fs = require("fs");
const os = require("os");
const { spawnSync } = require("child_process");
const path = require("path");
const { chromium } = require("playwright-core");

const ROOT = path.join(__dirname, "..");
const SITE = path.join(ROOT, "_site");
const OUT = path.join(ROOT, "assets", "img", "blog");
// The raw renders go to a temporary folder, or to RAW_DIR if set (kept, for working on the designs).
const RAW = process.env.RAW_DIR || fs.mkdtempSync(path.join(os.tmpdir(), "covers-"));
fs.mkdirSync(RAW, { recursive: true });
const BROWSER =
  process.env.BROWSER ||
  ["/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) =>
    fs.existsSync(p)
  );

// The picture is W x H CSS pixels and comes out at 1600x1000.
const W = 440;
const H = 275;

// Every animation script: draw at the full resolution of the picture instead of at most 2x.
const SHARP = [/Math\.min\(2, devicePixelRatio \|\| 1\)/g, "Math.min(8, devicePixelRatio || 1)"];

const POSTS = [
  {
    name: "makoxc",
    slug: "makoxc",
    // The first step: the molecule and its lit blocks, the red one among them.
    css: `#makoxc .phases, #makoxc .hero-cap { display: none !important; }
          #makoxc .hero { width: 470px !important; height: 476px !important; margin: 0 !important; }`,
    scripts: {
      // Without the magnifier: at this size it would only be a box in the way.
      "/assets/makoxc/main.js": [SHARP, ["if (a0 > .005) magnifier(", "if (false) magnifier("]],
    },
    prepare: (page) => page.evaluate(() => document.querySelector('#makoxc .phases [data-ph="0"]').click()),
    box: "#makoxc .hero",
    at: { x: 29, y: 96 }, // the molecule sits at 53% of the width and 59% of the free height
  },
  {
    name: "diatomics",
    slug: "diatomics",
    // The electron cloud around the two nuclei, at the equilibrium distance.
    // On a narrow canvas the energy curve is drawn below the cloud; the canvas is faded out just above it.
    css: `#diatomics .scrub, #diatomics .blog-stage .note { display: none !important; }
          #diatomics .hero { width: ${W}px !important; height: ${H}px !important; margin: 0 !important; overflow: hidden !important; }
          #diatomics .hero canvas { top: -70px !important; height: 540px !important;
            -webkit-mask-image: linear-gradient(to bottom, #000 316px, transparent 332px) !important; mask-image: linear-gradient(to bottom, #000 316px, transparent 332px) !important; }`,
    scripts: {
      // The cloud is not cut off at the box it is kept in beside the energy curve.
      "/assets/diatomics/main.js": [SHARP, ["cx.clip();", ""]],
    },
    box: "#diatomics .hero",
    at: { x: 0, y: 0 },
  },
  {
    name: "compute-discover",
    slug: "starting-this-blog",
    // The last step: the disc of what is known, and the red points that have left it.
    css: `.blog-stage-steps, .blog-stage-note { display: none !important; }
          .blog-stage-canvas { --edge: 0px !important; width: ${W}px !important; height: ${H}px !important; margin: 0 !important; }`,
    scripts: {
      // Without the faint dust that drifts behind the animation: in a still it only looks like specks.
      "/assets/compute-discover/stage.js": [SHARP, ["{ length: narrow ? 90 : 220 }", "{ length: 0 }"]],
    },
    box: ".blog-stage-canvas",
    at: { x: 0, y: 0 },
  },
];

// For every post: nothing but the subject, on black, and the canvas is not faded out at its edges.
const BARE = `
  #navbar, footer, .blog-mast, .progress-container, #back-to-top { display: none !important; }
  body { padding: 0 !important; }
  .blog-stage canvas { -webkit-mask-image: none !important; mask-image: none !important; }
  .blog-stage::before { left: -3000px !important; top: -3000px !important; width: 8000px !important; height: 8000px !important; bottom: auto !important; background: #000 !important; }
`;

// The built site is served to the browser straight from _site/, without a web server. The
// animation scripts come from the repository instead, with the changes a cover needs.
async function serveSite(context, scripts) {
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname !== "site.test") return route.abort();
    const edits = scripts[url.pathname];
    if (edits) {
      let source = fs.readFileSync(path.join(ROOT, url.pathname), "utf8");
      for (const [find, replace] of edits) {
        const changed = source.replace(find, replace);
        if (changed === source) throw new Error(`${url.pathname}: nothing matches ${find}`);
        source = changed;
      }
      return route.fulfill({ body: source, contentType: "text/javascript; charset=utf-8" });
    }
    let file = path.join(SITE, decodeURIComponent(url.pathname));
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort();
  });
}

(async () => {
  if (!BROWSER) throw new Error("No Chromium-based browser found. Set BROWSER to its executable.");
  if (!fs.existsSync(path.join(SITE, "blog", "index.html"))) throw new Error("Build the site first: bundle exec jekyll build");
  const only = process.argv.slice(2);
  const browser = await chromium.launch({ executablePath: BROWSER, headless: true });
  for (const post of POSTS) {
    if (only.length && !only.includes(post.name)) continue;
    const context = await browser.newContext({ viewport: { width: 1500, height: 1100 }, deviceScaleFactor: 1600 / W, reducedMotion: "reduce" });
    await serveSite(context, post.scripts);
    // No text is drawn into the pictures: labels inside a canvas would be unreadable at card size.
    await context.addInitScript(() => {
      CanvasRenderingContext2D.prototype.fillText = function () {};
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => {
      if (!/addBackToTop/.test(error.message)) console.warn(`${post.name}: ${error.message}`);
    });
    await page.goto(`http://site.test/blog/2026/${post.slug}/`, { waitUntil: "load" });
    await page.addStyleTag({ content: BARE + post.css });
    // The animations lay themselves out again when the width of the window changes.
    await page.setViewportSize({ width: 1501, height: 1100 });
    await page.waitForTimeout(500);
    if (post.prepare) await post.prepare(page);
    await page.waitForTimeout(700);

    const box = await page.locator(post.box).boundingBox();
    const clip = { x: box.x + post.at.x, y: box.y + post.at.y, width: W, height: H };
    const file = path.join(RAW, post.name + ".png");
    await page.screenshot({ path: file, type: "png", clip });
    await context.close();
  }
  await browser.close();
  // The second half: compose the covers from the raw renders.
  const design = spawnSync("python3", [path.join(__dirname, "design_covers.py"), RAW, OUT, ...only], { stdio: "inherit" });
  if (!process.env.RAW_DIR) fs.rmSync(RAW, { recursive: true, force: true });
  if (design.status !== 0) throw new Error("bin/design_covers.py failed");
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
