# Known issues and limitations (11 Dec 2026)

Source: independent review (`REVIEW.md`) plus the workstreams' own reports. Fixed items are listed at the bottom.

## Open – must be solved before public release
| ID | Issue | Plan |
|---|---|---|
| REVIEW M4 | Snapshot bandwidth: estimated worst case now ~39 KB/s per player (was ~78). Not measured. | Measure in Studio; proposed 7-byte monster record (-42 %) is ready to apply if needed – it must keep the hpCode byte (now 8 bytes) or the boss banner / info card fall back to percent. |
| REVIEW M6 | Balance: sends rarely decide games; 2-player mono-element imbalance (Air 78 % vs Water 22 %); AI order not monotone in 10-player FFA; Beginner AI likely too strong for new players. Based on 4–6 seeds. | Owner questions Q-ELEMENT-2P, Q-SENT, Q-PILEON; real playtest data. |
| — | Nothing has run in Studio; live teleport, MemoryStore, DataStore locking untested. | M1–M3 in PLAN.md. |
| — | No audio files yet: 11 music + 85 SFX must be produced by a composer/sound designer under a written rights contract and uploaded by AS Studio (AUDIO_PLAN.md §9). The system runs silently until then. | Owner commissions audio (O-5). |
| — | A reserved match server shuts down when its last human leaves: if every human disconnects (always the case in solo vs AI), the match is recorded as aborted and the 60 s reconnect cannot work. | Accepted for the alpha (D-SOLO-RECONNECT); revisit after the alpha. |
| — | If a match server crashes without a clean shutdown, results of players still in it are lost. | Periodic checkpoint to the inbox (post-alpha). |
| — | Element symbols are emoji and render differently per platform; ~340 level badges late game may be heavy on phones. | Replace with uploaded icons (needs artist); measure. |
| — | Balance retuning for O-1/O-2 in progress (baseline: Air 94 % vs Water 22 % in 2p; offensive play 0/66 FFA wins). | Track A. |
| — | Only one map; logo not designed. | Phase 4/7. |
| QA F-m2 | Splitter children ignore the 300 alive cap (up to ~900 per board); the client draws at most 300. | Design decision: cap/queue children (balance change) or raise the client cap (mobile cost). |
| QA F-M2 | Heal aura / chain / splash now use spatial buckets, but the worst case (hundreds of monsters inside one 5×5 area) is still quadratic. Not profiled. | Studio stress test with the MicroProfiler. |
| QA F-M1 | A rostered player who reaches the match server after the start (after the 30 s roster wait) is sent back to a lobby; they got an `aborted` result. | Accepted trade-off for a correct ranked flag. |
| — | 12 minor review items (edge panning dead code, juggle limit vs. legitimate mid-wave rebuilding, farmable solo wins, client-relayed teleport fallback, …). | See REVIEW.md "Minor". |

## Alpha update rc1 (11 Dec, static QA – see docs/alpha/QA_ALPHA.md)
0 Blocker, 0 Major. Nothing run in Studio. Fixed by the lead after QA: MN-A, MN-B, MN-C.

| ID | Issue | Status |
|---|---|---|
| ASSET-203785492 | Studio output: `ContentId rbxassetid://203785492 failed due to: Asset type does not match requested type`, also in the test place. The id appears nowhere in the repo, the project files or git history; our code only uses rbxasset:// particle textures and the 3 uploaded sound ids. Most likely from Studio itself, a plugin, or an object saved in the place. Harmless warning (no game logic depends on it). | Owner check: run the command-bar scan in TESTGUIDE_DA (Del 1) to see if an object in the place uses it; else disable plugins except Rojo and rerun. |
| UI-AUDIT M1 | Phones: tutorial tips wait hidden in build mode / with boss banner + pills (nothing covered, timer paused). | Accept for alpha; fix idea in UI_DEVICE_AUDIT.md. |
| UI-AUDIT M2 | Android 800x360: tower panel shrunk to 0.97 with banner + pills up. | Accept. |
| UI-AUDIT L | Toasts can overlap a tall tower panel/build bar on phones; settings window covers the boss banner while open. | Accept. |
| UI-TABLET-CHAT | On tablets an opened Roblox chat can overlap the left of the status bar until closed; iPad with mouse/keyboard counts as desktop. | Device test. |
| UI-MODEL | All UI layout results are modelled from code (58 px top bar, chat 430x260, estimated text widths), not seen on devices. | Owner Device Emulator pass (TESTGUIDE_DA Del 2b). |
| LB-ERASURE | Right-to-erasure must also `RemoveAsync(userId)` on the three ETD_LB_* stores (test and prod). | Add to the erasure procedure before public release. |
| QA MN-D | Settings (incl. `matchTipsSeen`) are saved by autosave / on leave only; a server crash can lose them. | Accepted for alpha (settings only, never results). |
| QA MN-E | Safe-area inset may be counted twice on notched phones (tap offset). | Needs a device test; one-line fix (drop `+ inset` in `guiOrigin`). |
| QA MN-F | Camera does not re-fit when the phone drawer opens/closes. | Fixed in rc4 (re-fit on Hud.onFreeRectChanged unless the player moved the camera). |
| QA MN-G | Welded monster rigs may jitter when posed (old MN-2). | Check in Studio. |
| QA MN-H | Attack effects still drawn while the own board is off screen. | Minor perf. |
| QA MN-I | Reconnect recheck can bounce a player once into a dead solo match. | Minor; post-test. |
| T5 | Balance still outside 45–55 %: all-four mix 73 %, Air 37 % vs all builds; Water 28 % in offence mirrors; offence weak in 4–10 FFA. | Values only this round; logic proposals await the owner. |
| T7 | Adjacent AI levels win 94–100 % against each other; Normal→Hard may feel steep. | Playtest. |
| T8 | 20 audio files not uploaded: those slots are silent. Mix not heard by anyone. | Owner upload + listening pass. |
| T9 | After v3 has written prod data, prod must not be rolled back to a v2 build (it would load read-only). | Rollout rule. |

## Playtest 2 (10 Dec, owner, Studio, version 0af5cb3)
91/91 tests passed. Walkable lobby, pad join toast and new in-match visuals confirmed working by the owner.

| Issue | Status |
|---|---|
| Lobby toolbar/section glyphs (☰ ▾ ▸ ⤢ ⤡ ★) render as empty boxes in the game font. | Fixed in code, not re-tested – all client UI and Locale text checked. Symbols without an emoji form are now ASCII or Frame-built: Menu/Hide plain text, accordion chevrons, size (window) icon, settings gear and boss crown built from Frames; ✕ → X, − → -, → → ->, ≈ → ~, ★/♛/●/» dropped. BMP symbols that only *may* render as emoji (⚙ ❤ ♥ ⏱ ⚔ ⚠ ❄ 🛡) replaced by Frames or default-presentation emoji (💖 🕒 👾 🚨) or dropped. Kept: emoji U+1F300+ (💰 📈 🌊 👥 🏠 🔥 💧 💎 🌀 🤖 🔇 🔊) and Latin-1 · ×. Remaining: level pips "●" on the 3D tower SurfaceGui (`TowerModels`, model file, not changed) – check in Studio. |
| Lobby toolbar (Hide/⤢/?/⚙) overlaps the Roblox top-right player list. | Fixed in code, not re-tested – new `Ui.layout.playerListW`: on wide (non-compact) screens a 250 real-px column at the right edge is kept free for the player list (0 on phones, where it is an on-demand overlay, and when the PlayerList core GUI is disabled; re-laid out on `StarterGui.CoreGuiChangedSignal`). Lobby toolbar, side panel, full-view solo panel, settings panel, HUD top bar (its right-hand buttons) and the HUD shop dock end left of it. ScreenGuis keep `CoreUISafeInsets` (below the Roblox top bar); `Ui.layout.width/height` are now the inset area measured with an empty probe ScreenGui (was the full viewport, so bottom-anchored offsets such as the side panel ran ~58 px under the screen edge). Unverified: real player-list width (constant `PLAYER_LIST_RESERVE` in `Ui.luau`), probe `AbsoluteSize` semantics; a closed player list still leaves the column empty. Touch targets unchanged (≥ `Ui.TAP`). |

## Playtest 1 feedback (9 Dec, owner, Studio) – addressed in code, not yet re-tested
| Item | Change | Still open / unverified |
|---|---|---|
| Boss HP hard to read | Boss HP banner, always-on boss bars, monster info card (tap/click) | Not seen in Studio. Current HP is quantised to 1/255 of max (~0.4 %), so the absolute number is approximate (max HP is exact). Monsters with hpCode 0 (wave > 127, or a server running older code) show percent only. |
| Roblox chat overlaps HUD top bar and lobby match list | HUD bar/left dock and lobby header/list placed right of / below the chat window on wide screens | Chat window rect read via `ChatWindowConfiguration.AbsolutePosition/AbsoluteSize` (pcall, fallback 430×260 px) – property availability and inset semantics unverified. On compact/phone layouts nothing is reserved (chat is an on-demand overlay there). |
| HUD numbers without labels | Icon + caption on every chip, also on compact screens | Emoji icons render per platform. |
| Camera off-centre at match start | Board centred in the HUD-free area; edge-pan arming; Scriptable re-asserted | Root cause not confirmed; most likely edge panning from a cursor resting at the Studio window edge. |
| Lobby panel over 3D signboards (resolved in code) | Title on a backdrop panel; default lobby view is now a slim right side panel (Matches / Solo accordion) with the arena, pads and signs visible in the centre; Menu/Hide toggle (button + key M) and a full menu on demand; walk-in hint, "You are in Box n" bar, join/leave toasts, own-pad highlight | Not seen in Studio or on a phone: side-panel width on small phones, `Highlight` on the pad, glyphs ☰ ⤢ ⤡ ★ in GothamBold, hint/toast position vs. the mobile thumbstick/jump button. Walking off a pad deliberately does not leave the box (see CHANGELOG "walkable lobby"). |
| Sender could not see where attacks go | "arrives in 5s" toast + Watch button | No marker on sent monsters in 3D (deferred: attacker id is not in the snapshot, and an extra part per sent monster costs too much); the info card says "Sent by an opponent". |
| Effects (slow/burn/shield) not visible | Particles/bubble/tints from snapshot flags | Slow percentage is not in the snapshot (card shows "Slowed" only); particle textures are built-in `rbxasset://textures/particles/*` paths – check on devices. |

## Fixed on 9 Dec (QA track F, see QA_TRACK_F.md "Resolution")
* **F-M1** – teleport no-shows are left out of the match and recorded `aborted` (unranked); ranked is decided from the humans actually present.
* **F-M2** – heal aura, Air chain search and Fire splash de-duplication no longer scan every monster (behaviour-preserving).
* **F-M3** – an error in the tick that ends a match can no longer lose results; the hand-off is retried and also covered by abort and shutdown.
* **F-m1, F-m10, F-m16, F-m17, F-m19** – spawn burst after the alive cap; ranked flag when bots fail to load; results kept on lock loss; loading profiles released at shutdown; no silent `dev` data environment on live servers.

## Fixed on 9 Dec (tracks B–E)
* **M1** – results of early leavers: per-user results inbox, merged by the profile-lock owner; exactly once via match ids (MULTIPLAYER.md).
* **M5** – full tower models only for own + inspected board, one-part proxies elsewhere, pooled and rate-limited switching; adaptive low-quality mode.
* Settings and tutorial flag saved in the profile; mute toggles.
* "New match" auto-joins a free waiting box; client teleport data no longer trusted for rosters; lobby races (leave/configure during start, stuck teleports, restarted reserved servers).
* Edge panning works (m1).

## Fixed after the review
* **C1** – rejoin lost all towers: server now sends a flat tower list with `owner` (`MatchService.initPayload`).
* **M2** – boards might not stream to clients: avatars are parked under the board field and `Workspace.StreamingEnabled` is off in the project. If you sync with `rojo serve` into an existing place, set Workspace → StreamingEnabled = false by hand (Rojo's plugin cannot change that property live).
* **M3** – test run could hit Roblox's script timeout: tests yield between cases and inside long simulations.
* **M4 (partly)** – the inspected opponent board is sent at 5 Hz instead of 10 Hz.
* Earlier integration fixes: chunked snapshot frames (no flicker), lobby box status field, six AI difficulty names, missing UI strings.
