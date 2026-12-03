"""Post-bake: PNG -> WebP. Sprites lossless (exact colour decomposition), ground (no club colour) lossy q90.
Run: python3 -I compress.py ../prototype/assets"""
import json, os, sys
from PIL import Image
root = sys.argv[1]
m = json.load(open(os.path.join(root, 'manifest.json')))
grounds = {l['ground'] for l in m['layouts']}
before = after = 0
def conv(rel, lossy):
    global before, after
    src = os.path.join(root, rel); dst = src[:-4] + '.webp'
    before += os.path.getsize(src)
    im = Image.open(src)
    if lossy: im.save(dst, 'WEBP', quality=90, method=6)
    else: im.save(dst, 'WEBP', lossless=True, quality=100, method=6)
    after += os.path.getsize(dst); os.remove(src)
    return rel[:-4] + '.webp'
for group in ('sprites', 'actors'):
    for k, sp in m[group].items():
        for fr in sp['frames']:
            for layer in list(fr):
                fr[layer] = conv(fr[layer], group == 'sprites' and k in grounds)
json.dump(m, open(os.path.join(root, 'manifest.json'), 'w'))
print(f'PNG {before/1048576:.2f} MB -> WebP {after/1048576:.2f} MB')
