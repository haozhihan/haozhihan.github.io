#!/usr/bin/env python3
"""Compose the designed covers from the raw renders of the posts' animations.

One series, one device: the post's subject glows on its dark ground, as in the post's opening
picture, and a clean geometric sheet of paper lies over part of it. Under the paper the same
subject is printed in ink. The shape of the sheet belongs to the post:

    diatomics          a half-plane, cut between the two nuclei; a ruler runs through both
    makoxc             a grid of equal square cells, in which the points are aligned into a
                       regular matrix of dots; the cell that holds the molecule's red block is red
    compute-discover   a disc: what is known is on paper, as a clean spiral of dots; the red
                       points have left it

The raw renders come from bin/render_covers.js, which also runs this script:

    node bin/render_covers.js                    # render, then compose, into assets/img/blog/
    python3 bin/design_covers.py RAW_DIR OUT_DIR  # compose only; RAW_DIR holds <name>.png, the subject on black

Needs numpy and Pillow. To add a post, add its render to bin/render_covers.js and a function here.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1600, 1000
SS = 2  # masks and line-work are drawn at twice the size and scaled down, for clean edges
rng = np.random.default_rng(7)


def hexrgb(c):
    c = c.lstrip("#")
    return np.array([int(c[i : i + 2], 16) for i in (0, 2, 4)]) / 255


# ----------------------------------------------------------------------------- pieces
def place(path, scale, src, dst):
    """The raw render, scaled about its point `src` so that this point lands on `dst`."""
    img = Image.open(path).convert("RGB").resize((W, H), Image.LANCZOS)
    a, e = 1 / scale, 1 / scale
    img = img.transform((W, H), Image.AFFINE, (a, 0, src[0] - dst[0] * a, 0, e, src[1] - dst[1] * e), resample=Image.BICUBIC)
    return np.asarray(img).astype(np.float64) / 255


def analyse(a):
    mx, mn = a.max(axis=2), a.min(axis=2)
    d = mx - mn
    sat = d / (mx + 1e-6)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    hue = np.zeros_like(mx)
    m = d > 1e-6
    rm, gm, bm = (mx == r) & m, (mx == g) & m & (mx != r), (mx == b) & m & (mx != r) & (mx != g)
    hue[rm] = (60 * ((g - b) / (d + 1e-9)))[rm] % 360
    hue[gm] = (60 * ((b - r) / (d + 1e-9)) + 120)[gm]
    hue[bm] = (60 * ((r - g) / (d + 1e-9)) + 240)[bm]
    return mx, sat, hue


def hls(h, l, s):
    c = (1 - np.abs(2 * l - 1)) * s
    hp = h / 60
    x = c * (1 - np.abs(hp % 2 - 1))
    z = np.zeros_like(c)
    seg = np.floor(hp).astype(int) % 6
    rgb = np.select([seg[..., None] == i for i in range(6)], [np.stack(t, -1) for t in ((c, x, z), (x, c, z), (z, c, x), (z, x, c), (x, z, c), (c, z, x))])
    return rgb + (l - c / 2)[..., None]


def printed(a, paper, hues, sat=0.9, depth=0.7, gamma=0.8, floor=0.0):
    """The glowing picture as ink on paper: brightness becomes the amount of ink, and each
    point keeps the nearest of the picture's own hues. White marks print black."""
    mx, s, hue = analyse(a)
    best, dist = np.zeros_like(hue), np.full_like(hue, 1e9)
    for h in hues:
        dd = np.abs((hue - h + 180) % 360 - 180)
        best = np.where(dd < dist, h, best)
        dist = np.minimum(dist, dd)
    ink = np.clip((mx - floor) / (1 - floor), 0, 1) ** gamma  # below the floor nothing prints: halos stay off the paper
    colour = hls(best, 1 - depth * ink, np.full_like(ink, sat))  # on white
    grey = (1 - 0.92 * ink)[..., None] * np.ones(3)
    w = np.clip((s - 0.05) / 0.12, 0, 1)[..., None]
    on_white = np.clip(colour * w + grey * (1 - w), 0, 1)
    return on_white * paper  # multiplied onto the paper


def glowing(a, band, tint, centre, radii=(0.78, 0.78)):
    """The picture as in the post: light added to the band colour, which is washed with the
    post's colour behind the subject and darker towards the corners."""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
    r = np.hypot((xx - centre[0]) / (W * radii[0]), (yy - centre[1]) / (H * radii[1]))
    r = np.clip(r, 0, 1)[..., None]
    inner, mid, outer = band * 0.76 + tint * 0.24, band * 0.91 + tint * 0.09, band * 0.62
    ground = np.where(r < 0.48, inner + (mid - inner) * (r / 0.48), mid + (outer - mid) * ((r - 0.48) / 0.52))
    return 1 - (1 - ground) * (1 - np.clip(a, 0, 1))


def mask(draw_fn):
    """A paper shape as an antialiased mask."""
    img = Image.new("L", (W * SS, H * SS), 0)
    draw_fn(ImageDraw.Draw(img), SS)
    return np.asarray(img.resize((W, H), Image.LANCZOS)).astype(np.float64) / 255


def paper_texture(m):
    """Fibre and a faint mottle, so the sheet reads as paper and not as a flat fill."""
    fine = rng.normal(0, 1, (H, W))
    coarse = np.asarray(Image.fromarray((rng.random((H // 40, W // 40)) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)) / 255 - 0.5
    return (1 + 0.014 * fine + 0.03 * coarse)[..., None]


def shadow(m, dy=14, blur=22, strength=0.55):
    """The sheet lies on the picture: a soft shadow below and around it."""
    img = Image.fromarray((m * 255).astype(np.uint8))
    img = img.transform((W, H), Image.AFFINE, (1, 0, 0, 0, 1, -dy)).filter(ImageFilter.GaussianBlur(blur))
    return (np.asarray(img).astype(np.float64) / 255 * strength * (1 - m))[..., None]


def lines(draw_fn):
    """Line-work as an RGBA layer."""
    img = Image.new("RGBA", (W * SS, H * SS), (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(img), SS)
    out = np.asarray(img.resize((W, H), Image.LANCZOS)).astype(np.float64) / 255
    return out[..., :3], out[..., 3:]


def over(base, layer):
    rgb, alpha = layer
    return base * (1 - alpha) + rgb * alpha


def compose(dark, sheet, m, extra_shadow=1.0):
    dark = dark * (1 - shadow(m) * extra_shadow)
    edge = shadow(1 - m, dy=-3, blur=5, strength=0.10)  # the sheet's own edge catches a little shade
    sheet = sheet * paper_texture(m) * (1 - edge)
    m3 = m[..., None]
    return np.clip(dark * (1 - m3) + sheet * m3, 0, 1)


def save(arr, path):
    Image.fromarray((np.clip(arr, 0, 1) * 255).round().astype(np.uint8)).save(path, quality=90)
    print(f"{os.path.getsize(path) / 1024:6.0f} KB  {path}")


# ----------------------------------------------------------------------------- the three covers
def diatomics(raw, out):
    # The cloud at the size it was rendered: enlarging it only blurs the points.
    a = place(raw, 1.0, (800, 502), (800, 500))
    band, tint, paper = hexrgb("#0d1017"), hexrgb("#e0531f"), hexrgb("#efe6d3")
    lean = 62  # the cut leans: this far right of the centre at the top, as far left at the bottom
    m = mask(lambda d, s: d.polygon([((800 + lean) * s, 0), (W * s, 0), (W * s, H * s), ((800 - lean) * s, H * s)], fill=255))
    dark = glowing(a, band, tint, (700, 500))
    sheet = printed(a, paper, [18], sat=0.95, depth=0.6, gamma=1.25, floor=0.06)

    def ruler(colour):
        def draw(d, s):
            y = 500 * s
            d.line([(110 * s, y), (1490 * s, y)], fill=colour, width=5 * s)
            for i, x in enumerate(range(116, 1490, 19)):
                long = 52 if i % 10 == 0 else 32 if i % 5 == 0 else 17
                d.line([(x * s, y - long * s), (x * s, y)], fill=colour, width=4 * s)
        return lines(draw)

    dark = over(dark, ruler((255, 255, 255, 185)))
    sheet = over(sheet, ruler((40, 30, 24, 215)))
    img = compose(dark, sheet, m)
    # Where the two halves meet on the ruler: the midpoint of the bond.
    dot = lines(lambda d, s: d.ellipse([(800 - 23) * s, (500 - 23) * s, (800 + 23) * s, (500 + 23) * s], fill=(226, 44, 40, 255)))
    save(over(img, dot), out)


def makoxc(raw, out):
    # The grid lies over the dense part of the molecule; its left side glows on beside it. The
    # cell that holds the molecule's red block is the red one.
    scale, centre = 1.1, (780, 470)  # where the molecule goes; in the raw render it is centred on (800, 500)
    red_block = (centre[0] + scale * (972 - 800), centre[1] + scale * (374 - 500))  # at (972, 374) in the raw render
    cell, gap, n = 224, 22, 14  # each cell holds n x n dots
    side = 3 * cell + 2 * gap
    x0, y0 = 900 - side // 2, 500 - side // 2
    a = place(raw, scale, (800, 500), centre)
    band, tint = hexrgb("#071b31"), hexrgb("#3d7ee0")
    paper, red = hexrgb("#eaeff5"), hexrgb("#d8363f")
    boxes = [(x0 + i * (cell + gap), y0 + j * (cell + gap)) for j in range(3) for i in range(3)]
    red_cell = next(k for k, (x, y) in enumerate(boxes) if x <= red_block[0] < x + cell and y <= red_block[1] < y + cell)

    def cells(which):
        def draw(d, s):
            for k, (x, y) in enumerate(boxes):
                if which(k):
                    d.rounded_rectangle([x * s, y * s, (x + cell) * s, (y + cell) * s], radius=14 * s, fill=255)
        return draw

    m_all, m_red = mask(cells(lambda k: True)), mask(cells(lambda k: k == red_cell))
    dark = glowing(a, band, tint, centre)
    r3 = m_red[..., None]
    sheet = np.ones((H, W, 3)) * paper * (1 - r3) + red * r3

    # Under the paper the irregular cloud of points is aligned: every cell prints it as the same
    # regular matrix of dots, and only the size of a dot says how much was there.
    light = analyse(a)[0]
    pitch = cell / n

    def matrix(d, s):
        for k, (x, y) in enumerate(boxes):
            ink = (255, 240, 228, 255) if k == red_cell else (24, 78, 178, 255)
            for j in range(n):
                for i in range(n):
                    px, py = x + i * pitch, y + j * pitch
                    amount = light[int(py) : int(py + pitch), int(px) : int(px + pitch)].mean()
                    r = 0.5 * pitch * 0.94 * min(1.0, amount / 0.6) ** 0.72
                    if r < 1.4:
                        continue
                    cx, cy = px + pitch / 2, py + pitch / 2
                    d.ellipse([(cx - r) * s, (cy - r) * s, (cx + r) * s, (cy + r) * s], fill=ink)

    sheet = over(sheet, lines(matrix))
    save(compose(dark, sheet, m_all), out)


def compute_discover(raw, out):
    scale, n = 1.2, 840  # the disc in the raw render: n points within 250px of (800, 470)
    c, r = (770, 500), 250 * scale
    a = place(raw, scale, (800, 470), c)
    band, tint, paper = hexrgb("#12151f"), hexrgb("#f0b060"), hexrgb("#f1e8d4")
    edge = r + 30  # the sheet reaches a little beyond the outermost points
    m = mask(lambda d, s: d.ellipse([(c[0] - edge) * s, (c[1] - edge) * s, (c[0] + edge) * s, (c[1] + edge) * s], fill=255))
    dark = glowing(a, band, tint, c)

    # On the paper only the lines of the points that left are printed, where they cross its rim...
    mx, sat, hue = analyse(a)
    near_red = np.abs((hue - 4 + 180) % 360 - 180)
    k = (np.clip((20 - near_red) / 8, 0, 1) * np.clip((sat - 0.35) / 0.15, 0, 1) * np.clip(mx / 0.5, 0, 1))[..., None]
    sheet = np.ones((H, W, 3)) * paper * (1 - k) + hexrgb("#cf3a32") * k

    # ...and what is known: every point of the disc in its place on the same spiral, as a clean
    # dot of ink, darker towards the centre.
    def spiral(d, s):
        for p in range(n):
            t = np.sqrt((p + 0.5) / n)
            ang = p * 2.39996323
            x, y = c[0] + np.cos(ang) * t * r, c[1] + np.sin(ang) * t * r
            size = 7.4 - 1.8 * t
            ink = tuple(int(u + (v - u) * t) for u, v in zip((158, 88, 8), (224, 160, 46))) + (255,)
            d.ellipse([(x - size) * s, (y - size) * s, (x + size) * s, (y + size) * s], fill=ink)

    sheet = over(sheet, lines(spiral))
    save(compose(dark, sheet, m), out)


if __name__ == "__main__":
    raw_dir, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    for name, fn in (("diatomics", diatomics), ("makoxc", makoxc), ("compute-discover", compute_discover)):
        if len(sys.argv) > 3 and name not in sys.argv[3:]:
            continue
        fn(os.path.join(raw_dir, name + ".png"), os.path.join(out_dir, name + ".jpg"))
