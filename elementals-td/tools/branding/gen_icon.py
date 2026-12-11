"""Elementals TD game icon generator (original artwork, procedural).

Draws a 512x512 Roblox experience icon: a top-down maze board with a glowing path and the four
element gems (Fire diamond, Water drop, Earth crystal, Air ring) plus the title. Rendered at 4x and
downsampled. Font: Inter (SIL Open Font License, embedding in images allowed).
Usage: python3 tools/branding/gen_icon.py [outdir]
"""
import math, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

S = 2048
OUT = 512
FONT = "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"
FIRE, WATER, EARTH, AIR = (255, 96, 40), (50, 150, 255), (110, 200, 80), (120, 235, 255)
GOLD = (255, 205, 70)


def radial_bg(c_in, c_out):
    img = Image.new("RGB", (S, S), c_out)
    d = ImageDraw.Draw(img)
    for r in range(S, 0, -8):
        t = r / S
        col = tuple(int(c_in[i] * (1 - t) + c_out[i] * t) for i in range(3))
        d.ellipse([S / 2 - r * 0.75, S * 0.45 - r * 0.75, S / 2 + r * 0.75, S * 0.45 + r * 0.75], fill=col)
    return img


def glow(layer, radius):
    g = layer.filter(ImageFilter.GaussianBlur(radius))
    return Image.alpha_composite(g, layer)


def board(img, variant):
    lay = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    n, cell = 9, 132
    ox, oy = (S - n * cell) // 2, 470
    # serpentine maze path through explicit cells (orthogonal only)
    order = [(x, 0) for x in range(0, 8)] + [(7, 1)] + [(x, 2) for x in range(7, 0, -1)] + [(1, 3)] \
        + [(x, 4) for x in range(1, 8)] + [(7, 5)] + [(x, 6) for x in range(7, 0, -1)] + [(1, 7)] \
        + [(x, 8) for x in range(1, 9)]
    path = set(order)
    towers = {(2, 1): FIRE, (5, 1): WATER, (3, 3): EARTH, (6, 3): AIR, (2, 5): WATER, (4, 5): FIRE,
              (6, 7): EARTH, (3, 7): AIR}
    for y in range(n):
        for x in range(n):
            x0, y0 = ox + x * cell, oy + y * cell
            if (x, y) in path:
                d.rounded_rectangle([x0 + 6, y0 + 6, x0 + cell - 6, y0 + cell - 6], 18, fill=(58, 48, 84, 255))
            else:
                top = (238, 224, 198) if (x + y) % 2 == 0 else (226, 210, 182)
                d.rounded_rectangle([x0 + 8, y0 + 16, x0 + cell - 8, y0 + cell - 2], 20, fill=(120, 96, 70, 255))
                d.rounded_rectangle([x0 + 8, y0 + 4, x0 + cell - 8, y0 + cell - 12], 20, fill=top + (255,))
    gl = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(gl)
    pts = [(ox + x * cell + cell / 2, oy + y * cell + cell / 2) for x, y in order]
    gd.line(pts, fill=(255, 220, 120, 255), width=22, joint="curve")
    # monsters on the path
    for k in (3, 12, 22, 31, 40):
        mx, my = pts[k]
        gd.ellipse([mx - 34, my - 34, mx + 34, my + 34], fill=(200, 60, 200, 255), outline=(40, 10, 40, 255), width=8)
    # towers on wall tiles
    for (x, y), col in towers.items():
        cx, cy = ox + x * cell + cell / 2, oy + y * cell + cell / 2 - 6
        gd.ellipse([cx - 38, cy - 38, cx + 38, cy + 38], fill=col + (255,), outline=(255, 255, 255, 255), width=8)
    lay = Image.alpha_composite(lay, glow(gl, 24))
    fr = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(fr).rounded_rectangle([ox - 34, oy - 34, ox + n * cell + 34, oy + n * cell + 34], 60, fill=(30, 22, 52, 255), outline=GOLD + (255,), width=24)
    lay = Image.alpha_composite(fr, lay)
    return Image.alpha_composite(img.convert("RGBA"), lay)


def gem(cx, cy, r, kind):
    lay = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    if kind == "fire":
        d.polygon([(cx, cy - r * 1.25), (cx + r * 0.8, cy), (cx, cy + r * 1.1), (cx - r * 0.8, cy)], fill=FIRE + (255,))
        d.polygon([(cx, cy - r * 0.8), (cx + r * 0.4, cy), (cx, cy + r * 0.6), (cx - r * 0.4, cy)], fill=(255, 210, 90, 255))
        col = FIRE
    elif kind == "water":
        d.ellipse([cx - r * 0.8, cy - r * 0.3, cx + r * 0.8, cy + r * 1.1], fill=WATER + (255,))
        d.polygon([(cx, cy - r * 1.2), (cx + r * 0.72, cy + r * 0.2), (cx - r * 0.72, cy + r * 0.2)], fill=WATER + (255,))
        d.ellipse([cx - r * 0.35, cy + r * 0.05, cx - r * 0.05, cy + r * 0.45], fill=(210, 240, 255, 255))
        col = WATER
    elif kind == "earth":
        d.polygon([(cx - r * 0.9, cy + r * 0.9), (cx - r * 0.5, cy - r * 0.5), (cx, cy - r * 1.2), (cx + r * 0.5, cy - r * 0.5), (cx + r * 0.9, cy + r * 0.9)], fill=EARTH + (255,))
        d.polygon([(cx, cy - r * 1.2), (cx + r * 0.5, cy - r * 0.5), (cx, cy + r * 0.9)], fill=(70, 150, 60, 255))
        col = EARTH
    else:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=AIR + (255,), width=int(r * 0.28))
        d.ellipse([cx - r * 0.3, cy - r * 0.3, cx + r * 0.3, cy + r * 0.3], fill=(235, 255, 255, 255))
        col = AIR
    halo = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(halo).ellipse([cx - r * 1.7, cy - r * 1.7, cx + r * 1.7, cy + r * 1.7], fill=col + (150,))
    halo = halo.filter(ImageFilter.GaussianBlur(r * 0.6))
    return Image.alpha_composite(halo, lay)


def title(img, text, y, size, fill, stroke=(30, 20, 50)):
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(FONT, size)
    w = d.textlength(text, font=f)
    d.text(((S - w) / 2 + 10, y + 14), text, font=f, fill=(0, 0, 0, 160))
    d.text(((S - w) / 2, y), text, font=f, fill=fill, stroke_width=int(size * 0.07), stroke_fill=stroke)


def make(variant):
    bg = {"a": ((70, 60, 150), (20, 16, 48)), "b": ((40, 120, 120), (10, 30, 45)), "c": ((150, 70, 60), (35, 15, 30))}[variant]
    img = radial_bg(*bg)
    img = board(img, variant)
    for (cx, cy, k) in [(210, 520, "fire"), (1838, 520, "water"), (210, 1640, "earth"), (1838, 1640, "air")]:
        img = Image.alpha_composite(img, gem(cx, cy, 130, k))
    title(img, "ELEMENTALS", 120, 250, GOLD + (255,))
    # TD badge
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([S / 2 - 210, 1800, S / 2 + 210, 2010], 60, fill=(30, 20, 50, 255), outline=GOLD + (255,), width=18)
    f = ImageFont.truetype(FONT, 170)
    w = d.textlength("TD", font=f)
    d.text(((S - w) / 2, 1805), "TD", font=f, fill=(255, 255, 255, 255))
    return img.convert("RGB").resize((OUT, OUT), Image.LANCZOS)


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "assets/branding"
    os.makedirs(out, exist_ok=True)
    for v in "abc":
        make(v).save(os.path.join(out, f"etd_icon_{v}.png"))
    print("wrote", out)
