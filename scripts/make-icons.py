"""Render the Life OS flower mark to PNG icons (any + maskable). Run: python3 scripts/make-icons.py"""
import math
from PIL import Image, ImageDraw

COLS = ["#d9583b", "#e3a72f", "#6f8f3a", "#3e6b4f", "#2f7a72", "#d17a8c", "#8e7bb5", "#4f8dbf", "#a8744f"]
LEN = [20, 18, 17, 22, 19, 22, 18, 17, 20]
MOSS = "#2d3a22"


def quad(p0, p1, p2, n=24):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / n for i in range(n + 1))]


def render(size, scale, rounded):
    ss = 4
    S = size * ss
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=S * 0.22, fill=MOSS)
    else:
        d.rectangle([0, 0, S, S], fill=MOSS)
    c = S / 2
    unit = S / 64 * scale
    for i, col in enumerate(COLS):
        a = -math.pi / 2 + i * 2 * math.pi / 9
        r = LEN[i] * unit
        pol = lambda ang, rr: (c + math.cos(ang) * rr, c + math.sin(ang) * rr)
        tip, c1, c2 = pol(a, r), pol(a - .36, r * .74), pol(a + .36, r * .74)
        pts = quad((c, c), c1, tip) + quad(tip, c2, (c, c))
        d.polygon(pts, fill=col)
    d.ellipse([c - 4 * unit, c - 4 * unit, c + 4 * unit, c + 4 * unit], fill="#eef2e3")
    return img.resize((size, size), Image.LANCZOS)


out = "public/icons/"
render(192, 1.0, True).save(out + "icon-192.png")
render(512, 1.0, True).save(out + "icon-512.png")
render(512, 0.72, False).save(out + "maskable-512.png")  # flower inside the maskable safe zone
render(180, 0.9, False).save(out + "apple-touch-icon.png")
render(32, 1.1, True).save("src/app/icon.png")
print("icons written")
