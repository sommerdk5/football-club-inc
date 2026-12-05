# Keep every PNG <= 3 MB: quantize (256 colours, Floyd-Steinberg) only files above the limit.
import sys, os
from PIL import Image
LIM = 3_000_000
for f in sys.argv[1:]:
    if os.path.getsize(f) <= LIM: continue
    im = Image.open(f).convert('RGB')
    q = im.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG)
    q.save(f, optimize=True)
    if os.path.getsize(f) > LIM:
        w, h = im.size; im.resize((int(w*.85), int(h*.85)), Image.LANCZOS).quantize(colors=256).save(f, optimize=True)
    print(f, os.path.getsize(f))
