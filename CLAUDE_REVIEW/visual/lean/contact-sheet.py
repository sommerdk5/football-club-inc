"""Contact sheet: python3 -I contact-sheet.py out.png "Title" "Row label=path/prefix" ... --cols "suffix:Column title,..." [--size 312x675] [--label 170]"""
import sys
from PIL import Image, ImageDraw, ImageFont
a = sys.argv; out, title = a[1], a[2]; ci = a.index('--cols')
rows = [x.split('=', 1) for x in a[3:ci]]
cols = [c.split(':', 1) for c in a[ci + 1].split(',')]
tw, th = (map(int, a[a.index('--size') + 1].split('x')) if '--size' in a else (312, 675))
lab = int(a[a.index('--label') + 1]) if '--label' in a else 170
top, gap = 74, 8
def font(sz):
    try: return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', sz)
    except Exception: return ImageFont.load_default()
W = lab + len(cols) * (tw + gap); H = top + len(rows) * (th + gap) + 10
im = Image.new('RGB', (W, H), '#F4F6F8'); d = ImageDraw.Draw(im)
d.text((12, 10), title, fill='#1D2744', font=font(20))
for j, (k, name) in enumerate(cols): d.text((lab + j * (tw + gap) + 6, 46), name, fill='#1D2744', font=font(15))
for i, (rl, pre) in enumerate(rows):
    y = top + i * (th + gap)
    for n, line in enumerate(rl.split('|')): d.text((10, y + th // 2 - 12 + n * 20), line, fill='#1D2744', font=font(15))
    for j, (k, name) in enumerate(cols):
        try: t = Image.open(f'{pre}{k}.png').convert('RGB'); t = t.resize((tw, th), Image.LANCZOS)
        except FileNotFoundError: t = Image.new('RGB', (tw, th), '#ddd')
        im.paste(t, (lab + j * (tw + gap), y))
im.save(out, optimize=True); print(out, im.size)
