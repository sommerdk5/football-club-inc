# tools/grounds-art – A + C grounds sprite catalog (build-time only)

Nothing in this folder is imported by the app. It bakes `assets/grounds-v2/` and renders review sheets.

| File | What |
|---|---|
| `src-a/engine.js`, `src-a/art.js` | Direction A's drawing code, verbatim (own art) |
| `hybrid.js` | C-style surfaces on A's primitives. Micro-textures (plaster speckle, panel joints, fine cladding ribs, roof gravel) are off; brick bond, roof tiles, boards, window frames/mullions/sills, roof units stay |
| `catalog.js` | 105 entries at the GAME's plot sizes × `TIER_STEPS` tiers, C's extra geometry, and the 30+ new sprites (VIP, SoMe, WC, stewards, marketing stand, 11 offices, lots) |
| `bake.js`, `bake.html`, `run-bake.mjs`, `compress.py` | K/P/S bake (exact recolour), vector interception (crest, all text, flags), WebP lossless, `sprite-manifest.json`, `components/grounds-v2/spriteSources.ts` |
| `view/sheets.mjs`, `view/overview.mjs`, `view/dump-layouts.ts` | Contact sheets and stage 1–4 overviews from the real timeline saves (same `buildLayout()` as the spike) |

```sh
cd artifacts/club-empire
node tools/grounds-art/run-bake.mjs                                   # ~1 min bake + ~5 min WebP method 6
node tools/grounds-art/view/sheets.mjs ../../CLAUDE_REVIEW/visual-grounds/sheets
(cd ../.. && npx tsx --tsconfig artifacts/club-empire/tsconfig.json artifacts/club-empire/tools/grounds-art/view/dump-layouts.ts /tmp/layouts.json)
node tools/grounds-art/view/overview.mjs /tmp/layouts.json ../../CLAUDE_REVIEW/visual-grounds/oversigt
# web build of the V0 spike (screenshots only; canvaskit.wasm is copied into the export, never committed)
EXPO_PUBLIC_GROUNDS_SPIKE=1 npx expo export -p web --output-dir /tmp/dist-web
cp ../../node_modules/.pnpm/canvaskit-wasm@0.41.0/node_modules/canvaskit-wasm/bin/full/canvaskit.wasm /tmp/dist-web/
npx http-server /tmp/dist-web -p 8765   # open http://localhost:8765/dev/grounds-skia?fx=100h&md=1
```
Needs Playwright + Google Chrome and Python 3 with Pillow.
