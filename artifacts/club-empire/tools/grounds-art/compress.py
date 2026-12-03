"""PNG -> WebP lossless (exact K/P/S colour decomposition). Run: python3 -I compress.py <sprites dir>"""
import os, sys
from PIL import Image
root = sys.argv[1]
before = after = 0
for name in sorted(os.listdir(root)):
    if not name.endswith('.png'):
        continue
    src = os.path.join(root, name); dst = src[:-4] + '.webp'
    before += os.path.getsize(src)
    Image.open(src).save(dst, 'WEBP', lossless=True, quality=100, method=6)
    after += os.path.getsize(dst); os.remove(src)
print(f'PNG {before/1048576:.2f} MB -> WebP {after/1048576:.2f} MB')
