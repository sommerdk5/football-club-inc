#!/usr/bin/env python3
"""Builds the timeline and close-up contact sheets from screenshots/ (needs Pillow). Usage: python3 contact-sheets.py <screenshots-dir> <B|C>"""
import sys, os, json
from PIL import Image, ImageDraw, ImageFont
D, tag = sys.argv[1], sys.argv[2]
ext = '.jpg' if os.path.exists(os.path.join(D, 'timeline', 'tl-10min-portrait.jpg')) else '.png'
def font(sz, bold=True):
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        if os.path.exists(f): return ImageFont.truetype(f, sz)
    return ImageFont.load_default()
BG, INK = (246, 239, 226), (58, 40, 28)
def sheet(out, title, sub, rows, tw):
    """rows: list of lists of (path, caption)."""
    pad, head = 16, 84
    cells = [[(Image.open(p).convert('RGB'), c) for p, c in r] for r in rows]
    heights = [max(int(tw * im.height / im.width) for im, _ in r) + 12 + 22 * max(c.count('\n') + 1 for _, c in r) for r in cells]
    W = max(len(r) for r in cells) * (tw + pad) + pad
    S = Image.new('RGB', (W, head + sum(heights) + pad * len(rows) + pad), BG); d = ImageDraw.Draw(S)
    d.text((pad, 14), title, fill=INK, font=font(30)); d.text((pad, 52), sub, fill=(110, 90, 70), font=font(17, False))
    y = head
    for r, h in zip(cells, heights):
        for i, (im, cap) in enumerate(r):
            x = pad + i * (tw + pad); th = int(tw * im.height / im.width)
            S.paste(im.resize((tw, th), Image.LANCZOS), (x, y)); d.multiline_text((x + 2, y + th + 6), cap, fill=INK, font=font(17), spacing=4)
        y += h + pad
    S.save(out, quality=86, optimize=True); print(out, S.size)
TL = ['10min', '1h', '10h', '100h']
lab = {'10min': '10 min', '1h': '1 h', '10h': '10 h', '100h': '100 h'}
facts = {'10min': 'stage 1 · div 20\n20 fans · 1 pitch', '1h': 'stage 2 · div 20\n20 fans · 5 pitches · academy', '10h': 'stage 2 · div 17\n317 fans · 7 pitches · first stands', '100h': 'stage 4 · div 1\n248,825 fans · 18 pitches'}
T = os.path.join(D, 'timeline')
sheet(os.path.join(T, 'contact-timeline' + '.jpg'), f'Direction {tag} – same club after 10 min / 1 h / 10 h / 100 h',
      'Evergreen FC, real engine + autopilot (seed 7, claude/visual-research timeline). Top: phone 390x844; bottom: landscape overview.',
      [[(os.path.join(T, f'tl-{k}-portrait{ext}'), f'{lab[k]}: {facts[k]}') for k in TL], [(os.path.join(T, f'tl-{k}-landscape{ext}'), lab[k]) for k in TL]], 420)
C = os.path.join(D, 'closeups')
groups = {'clubhouse': 'Clubhouse L1–L4', 'stadium': 'Stadium / main stand L1–L4', 'academy': 'Academy L1–L4', 'training': 'Training ground L1–L4', 'shop': 'Fan shop → megastore L1–L4', 'offices': 'Offices / HQ'}
for g, t in groups.items():
    if g == 'offices':
        files = [(os.path.join(C, f'hq-L{l}{ext}'), f'L{l}') for l in [1, 2, 3, 4] if os.path.exists(os.path.join(C, f'hq-L{l}{ext}'))]
        files = [(os.path.join(C, f'offices-L{l}{ext}'), f'offices L{l}') for l in [1, 2, 3, 4] if os.path.exists(os.path.join(C, f'offices-L{l}{ext}'))] + ([] if tag == 'C' else [(os.path.join(C, f'hq-L4{ext}'), 'HQ tower')]) + ([] if tag == 'B' else files)
    else:
        files = [(os.path.join(C, f'{g}-L{l}{ext}'), f'L{l}') for l in [1, 2, 3, 4]]
    sheet(os.path.join(C, f'contact-{g}.jpg'), f'Direction {tag} – {t}', 'Close-up, same art code as the map; daylight, no UI.', [files], 360)
