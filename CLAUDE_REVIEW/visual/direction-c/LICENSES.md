# Licences – Direction C prototype

| Component | Where | Licence | Size |
|---|---|---|---|
| three.js 0.170.0 (npm `three`) | bundled + minified into `prototype/dist/app.bundle.js` (tree-shaken) | MIT (text below) | bundle total ~587 KB raw / 159 KB gzip incl. prototype code |
| esbuild 0.24.0 | build tool only (devDependency, not shipped) | MIT | – |
| Playwright (preinstalled) | screenshot script only | Apache-2.0 | – |
| `prototype/src/timeline.js` | generated from `CLAUDE_REVIEW/visual/harness/timeline/state-*.json` (branch `claude/visual-research`) = output of this repo's own engine + autopilot; "Evergreen FC" is fictional | project-owned data | ~10 KB |
| Tiled canvas textures (brick, planks, tiles, panels, render, seams) added 2026-12-03 | procedural, `prototype/src/kit.js` | own work | 0 KB asset files |
| All geometry, textures (pitch, crest, signs, billboards), colours | procedural, written for this prototype (`prototype/src/*.js`) | own work for the project | 0 KB asset files |

No third-party 3D models, textures, fonts or images are included. No real club names or logos are used (club names/crests are fictional and drawn in code).

CC0 assets (Kenney, Quaternius, KayKit, Poly Pizza CC0, ambientCG) were **not** vendored: the sandbox network proxy blocks these hosts (HTTP 403 from the agent proxy for kenney.nl and opengameart.org). See README §CC0 for the recommended evaluation path. Re-checked 2026-12-03: opengameart.org now answers 200, kenney.nl still 403; the finishing pass (detail kit, tiled textures, timeline, close-ups) still uses only own procedural art, so no third-party licence applies.

## three.js MIT licence

```
The MIT License

Copyright © 2010-2024 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```
