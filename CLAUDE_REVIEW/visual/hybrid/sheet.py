"""Contact sheet with explicit files: python3 -I sheet.py out.png "Title" --cols "L1,L2,..." --row "Label=f1,f2,..." ... [--size 312x416]
Images are cropped to the tile's aspect (centre) then scaled; missing files are grey."""
import sys
from PIL import Image, ImageDraw, ImageFont
a = sys.argv; out, title = a[1], a[2]
cols = a[a.index('--cols') + 1].split(',')
rows = [a[i + 1].split('=', 1) for i in range(len(a)) if a[i] == '--row']
tw, th = map(int, a[a.index('--size') + 1].split('x')) if '--size' in a else (312, 416)
lab, top, gap = 150, 74, 8
def font(sz):
    try: return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', sz)
    except Exception: return ImageFont.load_default()
W = lab + len(cols) * (tw + gap); H = top + len(rows) * (th + gap) + 10
im = Image.new('RGB', (W, H), '#F4F6F8'); d = ImageDraw.Draw(im)
d.text((12, 10), title, fill='#1D2744', font=font(19))
for j, name in enumerate(cols): d.text((lab + j * (tw + gap) + 6, 46), name, fill='#1D2744', font=font(15))
for i, (rl, files) in enumerate(rows):
    y = top + i * (th + gap)
    for n, line in enumerate(rl.split('|')): d.text((10, y + th // 2 - 12 + n * 20), line, fill='#1D2744', font=font(14))
    for j, f in enumerate(files.split(',')):
        try:
            t = Image.open(f).convert('RGB'); r = tw / th
            if t.width / t.height > r: nw = int(t.height * r); t = t.crop(((t.width - nw) // 2, 0, (t.width - nw) // 2 + nw, t.height))
            else: nh = int(t.width / r); t = t.crop((0, (t.height - nh) // 2, t.width, (t.height - nh) // 2 + nh))
            t = t.resize((tw, th), Image.LANCZOS)
        except (FileNotFoundError, ValueError): t = Image.new('RGB', (tw, th), '#ddd')
        im.paste(t, (lab + j * (tw + gap), y))
im.save(out, optimize=True); print(out, im.size)
