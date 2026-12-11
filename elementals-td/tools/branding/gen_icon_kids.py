"""Elementals TD icon, playful kid-friendly blocky style (original, procedural).

Four colourful element towers zap a parade of cute googly-eyed block monsters on a bright
sunburst; sparkles and coins. Font: Inter (SIL OFL). Usage: python3 tools/branding/gen_icon_kids.py
"""
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
sys.path.insert(0, os.path.dirname(__file__))
from gen_icon_blocky import S, OUT, FONT, iso, cube, sky, text

INK = (25, 20, 35, 255)


def googly(d, c, r, look=(0.3, 0.2)):
    d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], fill=(255, 255, 255, 255), outline=INK, width=max(6, r // 7))
    pr = r * 0.5
    px, py = c[0] + look[0] * r * 0.45, c[1] + look[1] * r * 0.45
    d.ellipse([px - pr, py - pr, px + pr, py + pr], fill=INK)
    d.ellipse([px - pr * 0.2 - pr * 0.45, py - pr * 0.55, px - pr * 0.2 + pr * 0.05, py - pr * 0.05], fill=(255, 255, 255, 255))


def monster(lay, d, x, y, size, col, u, ox, oy, mood):
    cube(d, x, y, 0, size, size * 0.8, size, col, u, ox, oy)
    fp = lambda a, b: iso(x + a * size, y + size * 0.8, b * size, u, ox, oy)
    r = int(size * u * 0.2)
    googly(d, fp(0.3, 0.68), r, (0.5, -0.2))
    googly(d, fp(0.72, 0.68), int(r * 1.15), (-0.3, 0.1))
    if mood == "oh":
        c = fp(0.5, 0.3)
        d.ellipse([c[0] - r * 0.55, c[1] - r * 0.7, c[0] + r * 0.55, c[1] + r * 0.6], fill=(70, 15, 45, 255), outline=INK, width=8)
        d.ellipse([c[0] - r * 0.3, c[1] + r * 0.05, c[0] + r * 0.3, c[1] + r * 0.5], fill=(255, 110, 140, 255))
    else:
        a, b = fp(0.25, 0.38), fp(0.78, 0.38)
        d.arc([a[0], a[1] - r * 0.9, b[0], b[1] + r * 0.6], 20, 160, fill=INK, width=max(8, r // 5))
        t = fp(0.58, 0.2)
        d.ellipse([t[0] - r * 0.3, t[1] - r * 0.3, t[0] + r * 0.3, t[1] + r * 0.4], fill=(255, 110, 140, 255), outline=INK, width=6)


def tower(d, x, y, col, u, ox, oy):
    cube(d, x, y, 0, 0.9, 0.9, 0.7, (185, 185, 200), u, ox, oy)
    cube(d, x + 0.1, y + 0.1, 0.7, 0.7, 0.7, 0.6, (205, 205, 220), u, ox, oy)
    cube(d, x + 0.2, y + 0.2, 1.3, 0.5, 0.5, 0.5, col, u, ox, oy)
    return iso(x + 0.45, y + 0.45, 2.0, u, ox, oy)


def zap(lay, a, b, col, kind):
    beam = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    bd = ImageDraw.Draw(beam)
    if kind == "bolt":
        pts = [a]
        for k in range(1, 5):
            t = k / 5
            pts.append((a[0] + (b[0] - a[0]) * t + (40 if k % 2 else -40), a[1] + (b[1] - a[1]) * t))
        pts.append(b)
        bd.line(pts, fill=col + (255,), width=34, joint="curve")
        bd.line(pts, fill=(255, 255, 255, 255), width=12)
    else:
        bd.line([a, b], fill=col + (255,), width=46)
        bd.line([a, b], fill=(255, 255, 230, 255), width=16)
    for p, r in ((a, 55), (b, 80)):
        bd.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=col + (230,))
    return Image.alpha_composite(lay, Image.alpha_composite(beam.filter(ImageFilter.GaussianBlur(22)), beam))


def sparkle(d, x, y, r, col):
    d.polygon([(x, y - r), (x + r * 0.25, y - r * 0.25), (x + r, y), (x + r * 0.25, y + r * 0.25), (x, y + r),
               (x - r * 0.25, y + r * 0.25), (x - r, y), (x - r * 0.25, y - r * 0.25)], fill=col)


def make(theme):
    skies = {"sun": ((70, 200, 255), (170, 255, 210), (255, 255, 255, 55)),
             "candy": ((255, 120, 200), (255, 210, 120), (255, 255, 255, 55)),
             "grape": ((120, 90, 255), (90, 220, 255), (255, 255, 255, 45))}
    lay = sky(*skies[theme])
    d = ImageDraw.Draw(lay)
    u, ox, oy = 205, S * 0.5, S * 0.30
    for gx in range(0, 6):
        for gy in range(0, 6):
            path = gy == 3
            col = (245, 205, 120) if path else ((110, 220, 90) if (gx + gy) % 2 == 0 else (95, 205, 80))
            cube(d, gx, gy, -0.6, 1, 1, 0.6, col, u, ox, oy)
    tips = [
        (tower(d, 0.1, 1.2, (255, 90, 40), u, ox, oy), (255, 130, 40), "beam"),
        (tower(d, 1.55, 1.2, (60, 160, 255), u, ox, oy), (80, 190, 255), "beam"),
        (tower(d, 3.0, 1.2, (120, 210, 80), u, ox, oy), (140, 230, 90), "beam"),
        (tower(d, 4.5, 1.7, (130, 240, 255), u, ox, oy), (150, 250, 255), "bolt"),
    ]
    mons = [(0.05, 3.05, 1.25, (255, 120, 190), "oh"), (1.5, 3.1, 1.0, (255, 200, 40), "smile"),
            (2.65, 3.0, 1.45, (150, 90, 255), "oh"), (4.2, 3.1, 0.95, (80, 220, 170), "smile")]
    centres = []
    for (mx, my, sz, col, mood) in mons:
        monster(lay, d, mx, my, sz, col, u, ox, oy, mood)
        centres.append(iso(mx + sz * 0.5, my + sz * 0.8, sz * 1.05, u, ox, oy))
    for (tip, col, kind), tgt in zip(tips, [centres[0], centres[1], centres[2], centres[3]]):
        lay = zap(lay, tip, (tgt[0], tgt[1] - 40), col, kind)
    d = ImageDraw.Draw(lay)
    rnd = random.Random(7)
    for _ in range(14):
        sparkle(d, rnd.randint(150, 1900), rnd.randint(380, 900), rnd.randint(25, 55), (255, 255, 255, 230))
    for (cx, cy) in [(1640, 470), (1780, 560), (300, 470)]:
        d.ellipse([cx - 60, cy - 60, cx + 60, cy + 60], fill=(255, 210, 50, 255), outline=(170, 110, 10, 255), width=12)
        d.rectangle([cx - 13, cy - 32, cx + 13, cy + 32], fill=(255, 245, 160, 255))
    text(lay, "ELEMENTALS", 60, 270, (255, 225, 60, 255), outline=(120, 30, 120))
    d = ImageDraw.Draw(lay)
    f = ImageFont.truetype(FONT, 190)
    w = d.textlength("TD!", font=f)
    d.rounded_rectangle([S / 2 - w / 2 - 70, 1760, S / 2 + w / 2 + 70, 2000], 80, fill=(255, 80, 120, 255), outline=INK, width=16)
    d.text((S / 2 - w / 2, 1770), "TD!", font=f, fill=(255, 255, 255, 255), stroke_width=12, stroke_fill=INK)
    return lay.convert("RGB").resize((OUT, OUT), Image.LANCZOS)


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "assets/branding"
    os.makedirs(out, exist_ok=True)
    for t in ("sun", "candy", "grape"):
        make(t).save(os.path.join(out, f"etd_icon_kids_{t}.png"))
    print("ok")
