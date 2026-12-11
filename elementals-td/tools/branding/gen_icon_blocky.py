"""Elementals TD icon, blocky 3D style (original, procedural, isometric cubes drawn with PIL).

A chunky tower blasts an angry blocky monster under a sunburst sky; element gems and coins.
Font: Inter (SIL OFL). Usage: python3 tools/branding/gen_icon_blocky.py [outdir]
"""
import math, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

S, OUT = 2048, 512
FONT = "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"
C30, S30 = math.cos(math.radians(30)), math.sin(math.radians(30))


def shade(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c[:3]) + (255,)


def iso(x, y, z, u, ox, oy):
    # world (x right-back, y left-back, z up) -> screen
    return (ox + (x - y) * C30 * u, oy + (x + y) * S30 * u - z * u)


def cube(d, x, y, z, sx, sy, sz, col, u, ox, oy, outline=(25, 20, 35, 255)):
    P = lambda a, b, c: iso(a, b, c, u, ox, oy)
    top = [P(x, y, z + sz), P(x + sx, y, z + sz), P(x + sx, y + sy, z + sz), P(x, y + sy, z + sz)]
    right = [P(x + sx, y, z), P(x + sx, y + sy, z), P(x + sx, y + sy, z + sz), P(x + sx, y, z + sz)]
    left = [P(x, y + sy, z), P(x + sx, y + sy, z), P(x + sx, y + sy, z + sz), P(x, y + sy, z + sz)]
    w = max(3, int(u * 0.06))
    d.polygon(left, fill=shade(col, 0.72), outline=outline, width=w)
    d.polygon(right, fill=shade(col, 0.88), outline=outline, width=w)
    d.polygon(top, fill=shade(col, 1.12), outline=outline, width=w)


def sky(c1, c2, rays):
    img = Image.new("RGBA", (S, S))
    d = ImageDraw.Draw(img)
    for yy in range(S):
        t = yy / S
        d.line([(0, yy), (S, yy)], fill=tuple(int(c1[i] * (1 - t) + c2[i] * t) for i in range(3)) + (255,))
    r = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    rd = ImageDraw.Draw(r)
    cx, cy = S * 0.62, S * 0.42
    for k in range(18):
        a0 = k * 2 * math.pi / 18
        a1 = a0 + math.pi / 18
        rd.polygon([(cx, cy), (cx + 3000 * math.cos(a0), cy + 3000 * math.sin(a0)), (cx + 3000 * math.cos(a1), cy + 3000 * math.sin(a1))], fill=rays)
    return Image.alpha_composite(img, r)


def text(img, s, y, size, fill, outline=(30, 15, 40)):
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(FONT, size)
    w = d.textlength(s, font=f)
    x = (S - w) / 2
    d.text((x + 16, y + 22), s, font=f, fill=(0, 0, 0, 170), stroke_width=int(size * 0.1), stroke_fill=(0, 0, 0, 170))
    d.text((x, y), s, font=f, fill=fill, stroke_width=int(size * 0.1), stroke_fill=outline)


def make(theme):
    sky_c = {"day": ((90, 190, 255), (200, 240, 255), (255, 255, 255, 40)),
             "dusk": ((255, 140, 70), (255, 220, 120), (255, 255, 220, 45)),
             "night": ((40, 30, 110), (120, 70, 190), (200, 170, 255, 35))}[theme]
    img = sky(*sky_c)
    lay = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    u, ox, oy = 150, S * 0.5, S * 0.48
    # ground: grass blocks with a dirt path
    for gx in range(-1, 6):
        for gy in range(-1, 6):
            path = gy == 2 or (gx == 4 and gy >= 2)
            col = (150, 110, 75) if path else ((95, 200, 80) if (gx + gy) % 2 == 0 else (85, 185, 72))
            cube(d, gx, gy, -1, 1, 1, 1, col, u, ox, oy)
    # tower (left): stone base + red crystal
    for i, c in enumerate([(150, 150, 160), (170, 170, 180), (150, 150, 160)]):
        cube(d, 0.1, 3.1, i * 0.9, 1.8, 1.8, 0.9, c, u, ox, oy)
    cube(d, 0.55, 3.55, 2.7, 0.9, 0.9, 0.9, (255, 90, 40), u, ox, oy)
    tip = iso(1.0, 4.0, 4.1, u, ox, oy)
    # monster (right): big blocky purple brute on the path
    mx, my = 2.6, 1.6
    cube(d, mx + 0.2, my + 0.3, 0, 0.6, 0.6, 0.8, (110, 50, 150), u, ox, oy)
    cube(d, mx + 1.6, my + 0.3, 0, 0.6, 0.6, 0.8, (110, 50, 150), u, ox, oy)
    cube(d, mx - 0.1, my - 0.2, 0.7, 2.6, 1.4, 2.2, (160, 70, 210), u, ox, oy)
    cube(d, mx + 0.3, my, 2.9, 0.4, 0.4, 0.5, (240, 240, 220), u, ox, oy)
    cube(d, mx + 1.7, my, 2.9, 0.4, 0.4, 0.5, (240, 240, 220), u, ox, oy)
    lay = Image.alpha_composite(img, lay)
    d = ImageDraw.Draw(lay)
    # face on the left (front) face of the body: eyes + angry brows + mouth
    def fp(a, b):  # point on the front face (y = my-0.2+1.2 plane), a along x, b up
        return iso(mx - 0.1 + a * 1.37, my + 1.2, 0.7 + b * 1.3, u, ox, oy)
    for ex in (0.45, 1.3):
        c = fp(ex, 1.05)
        d.ellipse([c[0] - 70, c[1] - 70, c[0] + 70, c[1] + 70], fill=(255, 255, 255, 255), outline=(25, 20, 35, 255), width=10)
        d.ellipse([c[0] - 30, c[1] - 18, c[0] + 34, c[1] + 46], fill=(25, 20, 35, 255))
    d.line([fp(0.2, 1.45), fp(0.75, 1.25)], fill=(25, 20, 35, 255), width=26)
    d.line([fp(1.6, 1.45), fp(1.05, 1.25)], fill=(25, 20, 35, 255), width=26)
    m = [fp(0.4, 0.45), fp(1.45, 0.45), fp(1.35, 0.2), fp(0.5, 0.2)]
    d.polygon(m, fill=(60, 10, 40, 255), outline=(25, 20, 35, 255), width=8)
    for k in range(4):
        a = fp(0.5 + k * 0.25, 0.45)
        d.polygon([a, (a[0] + 40, a[1] + 12), (a[0] + 14, a[1] + 60)], fill=(255, 255, 255, 255))
    # fire blast from tower tip to monster
    target = fp(0.05, 1.55)
    beam = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    bd = ImageDraw.Draw(beam)
    bd.line([tip, target], fill=(255, 150, 40, 255), width=90)
    bd.line([tip, target], fill=(255, 240, 150, 255), width=36)
    bd.ellipse([target[0] - 95, target[1] - 95, target[0] + 95, target[1] + 95], fill=(255, 160, 40, 220))
    bd.ellipse([tip[0] - 110, tip[1] - 110, tip[0] + 110, tip[1] + 110], fill=(255, 120, 40, 220))
    beam = Image.alpha_composite(beam.filter(ImageFilter.GaussianBlur(28)), beam)
    lay = Image.alpha_composite(lay, beam)
    d = ImageDraw.Draw(lay)
    # floating element gems + coins
    for (gx, gy, col) in [(250, 700, (60, 160, 255)), (1810, 640, (120, 235, 255)), (1840, 1180, (110, 200, 80))]:
        d.polygon([(gx, gy - 90), (gx + 70, gy), (gx, gy + 90), (gx - 70, gy)], fill=col + (255,), outline=(25, 20, 35, 255), width=12)
    for (cx, cy) in [(1500, 880), (1620, 760), (1430, 700)]:
        d.ellipse([cx - 55, cy - 55, cx + 55, cy + 55], fill=(255, 205, 50, 255), outline=(150, 100, 10, 255), width=12)
        d.rectangle([cx - 12, cy - 30, cx + 12, cy + 30], fill=(255, 240, 150, 255))
    text(lay, "ELEMENTALS", 70, 260, (255, 215, 60, 255))
    text(lay, "TOWER DEFENSE", 1770, 170, (255, 255, 255, 255))
    return lay.convert("RGB").resize((OUT, OUT), Image.LANCZOS)


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "assets/branding"
    os.makedirs(out, exist_ok=True)
    for t in ("day", "dusk", "night"):
        make(t).save(os.path.join(out, f"etd_icon_blocky_{t}.png"))
    print("ok")
