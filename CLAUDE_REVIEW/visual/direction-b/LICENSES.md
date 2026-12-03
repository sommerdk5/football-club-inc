# Licenses – Direction B

| Files | Source | Licence | Notes |
|---|---|---|---|
| `prototype/*` (all art, code, textures) | Written for this project (procedural canvas drawing) | Project-owned | No third-party images, fonts or models. Club name/crest "Kestrel Bay FC" is fictional. |
| `pipeline/bake.html`, `pipeline/run-bake.js`, models built in code | Written for this project | Project-owned | Procedural geometry + CanvasTextures, no downloaded assets. |
| `pipeline/out/*` | Rendered output of the above | Project-owned | |
| `pipeline/vendor/three.module.min.js` | three.js r170, npm package `three@0.170.0` (https://github.com/mrdoob/three.js) | MIT – see `pipeline/vendor/three-LICENSE.txt` | Used only by the offline bake demo, not by the app. |

| `prototype/timeline.js` | Generated from `CLAUDE_REVIEW/visual/harness/timeline/state-*.json` (branch `claude/visual-research`), i.e. output of this repo's own game engine + autopilot | Project-owned | Data only. "Evergreen FC" is a fictional club. |
| `screenshots/**` incl. contact sheets | Rendered from the prototype with Playwright/Pillow | Project-owned | |

No CC0 model/texture libraries (Kenney, Quaternius, KayKit, Poly Pizza, ambientCG) are included: those sites were not reachable from this environment (proxy 403), so their licence pages could not be verified. Update 2026-12-03: the finishing pass (detail kit v2, timeline, close-ups) again uses only procedural own art – no third-party asset was added. Network check the same day: opengameart.org answered 200, kenney.nl still 403 via the proxy; since no third-party asset is used, no licence page needed verifying. Any future third-party asset must be CC0, with source URL + licence + file list added here.
