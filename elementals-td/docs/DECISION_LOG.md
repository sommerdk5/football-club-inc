# Decision Log

Two kinds of entries:
* **D-xxx – Lead Architect decisions.** Reversible technical rules taken under brief §23 because they fill gaps without changing any of the 75 approved decisions. Each can be changed by editing config or one module.
* **Q-xxx – Open questions for the project owner.** These touch gameplay feel, business model or approved rules. Defaults are in place so work is not blocked, but they need a yes/no.

## Owner decisions – 9 Dec 2026 (binding, same status as the 75 decisions)

| ID | Decision | Consequence in the project |
|---|---|---|
| O-1 | No public alpha with the 78/22 element imbalance. All four elements competitive while keeping their identity. Same prices for all elements; balance only via damage, range, attack speed, specials and element strengths/weaknesses. Test elements vs each other, mixes, mazes, economic/offensive strategies, early/mid/late game, 2/4/6/8/10 players. ~45–55 % between comparable strategies is a first guide, not to be reached by making elements alike. | Track A; `tools/balance/run_matrix.py`; release gate. Replaces Q-ELEMENT-2P. |
| O-2 | Sent monsters follow the wave difficulty curve (approved rule change). Balance HP/traits, price, income bonus, tower growth, waves and match time together; avoid unstoppable attacks and irrelevant sends. | `Waves.sentHpMult(wave) = Waves.hpMult(wave) × Economy.sentHpWaveFactor` used by server, shop UI and sim. Replaces D-SENT-HP and Q-SENT. |
| O-3 | Keep attacking the weakest player as is: no protection, no comeback bonus, no limits by remaining lives, no penalty for repeated targeting. Observe in real playtests only. | No change. Closes Q-PILEON. |
| O-4 | Host may fill free box seats with AI, choosing count and each bot's difficulty (all six levels). Ranked only for all-human multiplayer; solo vs AI and multiplayer with AI are unranked; UI shows ranked/unranked before start. AI follows the same rules. Investigate stats/XP/achievements in AI matches without farming. | `Match.isRankedLineup`, `results.ranked`; remotes `LobbyConfigureBox`; Track B. Closes Q-MIXED. |
| O-5 | Original audio identity (no copying of Warcraft III or other games): bright, lively, adventurous strategic fantasy; music for lobby, prep, battle, hard waves, boss, victory/defeat; element sound identities (Fire flames/explosions, Water water/frost/ice, Earth heavy stone impacts, Air wind/fast/electric); listed SFX; separate adjustable and mutable music/SFX. Sound plan + system now; production briefs where files cannot be made here; rights documented before release. Internal Studio test may be silent; public alpha should have its own audio. | Track E; `docs/AUDIO_PLAN.md`. Closes Q-AUDIO. |
| O-6 | Owner: Roblox group **AS Studio** (if it can be created or already exists under the owner's control). AS Studio is the umbrella brand; Elementals TD keeps its own identity, data and code base. Nothing is published without explicit approval. | Release guide updated; no publishing from here. Closes Q-ROBLOX (pending group creation). |

## Lead Architect decisions (in effect)

| ID | Date | Decision | Rationale | Where |
|---|---|---|---|---|
| D-GRID | 08-12 | Entrance (10,1), exit (11,20); both unbuildable; 1-based cells. | Centred and 180° symmetric on an even-width grid. | Match.json |
| D-MOVE | 08-12 | 4-directional movement, step cost 1, BFS distance field from the exit. Tie-break: keep heading, else S, E, W, N. | Diagonals allow corner-cutting between towers and make routes harder to read. BFS on 400 cells is trivial and fully deterministic. | Grid.luau |
| D-TRAP | 08-12 | A tower cannot be placed on any monster's current or target cell, and every monster's target must still reach the exit. | Guarantees no trapping and no teleporting; route changes apply at the next cell boundary. | Placement.luau |
| D-ROW | 08-12 | Row placement: straight line along the dominant drag axis, ≤20 cells, cells tried in order against the evolving state, invalid cells skipped and not charged, stop at first unaffordable cell. Per-cell results returned. | "Never pay for an invalid placement" (brief §6) without punishing a whole row for one bad cell. | Board.placeRow |
| D-JUGGLE | 08-12 | A monster that has walked more than `pathLengthAtSpawn × 2.5 + 30` cells becomes "juggled": +50 % speed, no bounty. | Removes the payoff of sell/rebuild stalling while never trapping or teleporting. Combined with the 25 % sale loss. | Board.luau, Economy.json |
| D-SETTLE | 08-12 | Income for wave n−1 is paid when wave n starts, once, to every living player, keyed `income:<n-1>`. Wave-clear bonus `(5+2n) × killed/spawned` is paid when all of wave n's monsters on that board are resolved, keyed `waveClear:<n>`. | Unambiguous with overlapping waves (brief §7); ledger keys make double payouts impossible. | Match.luau, Board.luau |
| D-SEND-INCOME | 08-12 | The income bonus from sending is added at purchase and per copy (so "all opponents" gives bonus × opponents). | Decision 3 + 23: full price per opponent should earn full bonus per opponent. | Match.sendMonsters |
| D-CAP | 08-12 | MAX = affordable count, capped at 50 per purchase and at the target's free capacity (600 alive + queued + in transit). Fixed quantities that cannot be afforded are rejected (no partial buy). | Technical safety limit (Decision 22) without ever charging for undelivered monsters. | Economy.json |
| D-TRANSIT | 08-12 | If the target is eliminated during the 5 s transport, the monsters vanish; no refund; income already granted stays. | Simple, not exploitable (sending to a dying player gives exactly the same income as sending to anyone). | Match.deliverTransit |
| D-TIE | 08-12 | Same-tick eliminations: forfeits rank last, then more remaining lives (least overkill), then higher income, else shared placement. If everyone left falls together the best of them wins / ties share 1st. | Fair, deterministic, explainable (brief §14). | Match.luau |
| D-RECONNECT | 08-12 | Disconnected boards keep defending; after 60 s without return the player forfeits (eliminated, reason `disconnected`). "Back to lobby" while alive = immediate forfeit. | Brief §8 requires an explicit rule after the 60 s. Forfeit keeps matches moving and protects ranking. | Match.luau |
| D-END | 08-12 | A match ends when ≤1 player is alive, or when no human is alive. Solo survival ends when the player falls. | Humans never wait for bot-only endings. | Match.checkEnd |
| D-SENT-HP (superseded by O-2) | 08-12, tuned 09-12 | Sent monsters get `1 + 0.6 × (currentWave − 1)` HP at purchase time, and pay the defender 50 % of their normal bounty. | Simulations: with 0.06 sends never cost a single life; full bounty refunded most of the attacker's cost. Hypothesis – the balance agent recommends tying sent HP to the wave HP curve instead (Q-SENT). | Economy.json |
| D-SPAWN | 08-12 | Two spawn lanes per board: wave monsters every 0.6 s, sent monsters every 0.3 s; at most 300 alive per board. | A large attack must not delay the automatic wave, and the cap protects server performance. | Board.step |
| D-TOPOLOGY | 08-12 | One place; lobby servers + one reserved server per match; Studio runs matches in-process. | Isolation of matches (brief §8) with a single codebase; testable locally. | ARCHITECTURE §6 |
| D-RNG | 08-12 | Park–Miller RNG for wave generation instead of `Random.new`. | Identical sequence in Python lets golden vectors cross-check Luau. | Rng.luau |
| D-RATING | 08-12 | Rating = pairwise Elo across all placements, K/(n−1), provisional K for first 20 matches, repeat-opponent damping. | Dynamic, accounts for placement, opponent count and opponent rating (Decision 47). Post-alpha. | Rating.luau |
| D-TESTS | 08-12 | Own 150-line test kit instead of TestEZ. | No external dependency; trivially replaceable. | tests/TestKit.luau |
| D-SOLO-RECONNECT | 09-12 | Alpha: solo vs AI keeps running on its own reserved server. If the only human disconnects, the server closes and the match is recorded as aborted (no rating; solo is unranked anyway). Re-evaluate after the alpha (option: run solo matches on the lobby server). | Owner left the choice to the lead. Solo is unranked (O-4), so the loss is small, and keeping one match topology avoids new risk before 24 Dec. | MULTIPLAYER.md, KNOWN_ISSUES |
| D-MODELS | 09-12 | Owner: tower and monster models are built in code from Roblox parts (original, stylised, mobile-light) for the alpha. No Toolbox/third-party models. Sculpted 3D models by an artist are optional post-alpha. | Owner choice 9 Dec ("bygget i kode er fin nok"). Keeps all assets original and rights-clean (brief: no copied assets). | TowerModels.luau, Looks.luau, VISUAL_IDENTITY.md |
| D-OWNER-TEST | 09-12 | Owner: this private TEST experience is published under the personal account KASStudio. Owner of the FINAL release (KASStudio or a group such as AS Studio) is decided later (open question). Nothing public without explicit owner approval. | Owner clarification 9 Dec ("vi udgiver denne under KASSTUDIO og så må vi se med den endelige udgivelse"). Test experience and final experience may be separate; data from the test experience is not expected to carry over. | SETUP.md release section |

## Open questions for the project owner

| ID | Question | Current default |
|---|---|---|
| Q-MIXED | Multiplayer boxes: may the host add AI bots to fill a box? If yes, should such matches be ranked? | Not offered in multiplayer boxes for the alpha; AI only in solo. If added later, matches with bots are unranked. |
| Q-RANK | Decision 42 says *all* multiplayer matches affect rank. Safe anti-farming may need (a) a minimum of 3 humans for ranked, or (b) damping repeated groups (implemented), or (c) a minimum account age. Which may we use? | (b) only. Ranking is post-alpha. |
| Q-ALPHA-SCOPE | Brief §20 aims for all 20 monsters and 6 AI levels in the alpha. Both are in config/code now; if playtests show problems we may need to ship fewer. Approve a possible reduction if needed? | Ship all 20 and all 6 unless a test fails. |
| Q-BOSS-SEND | Guardian and Titan are reserved for boss waves (not purchasable). OK? | Yes, boss-only. 18 purchasable types. |
| Q-FORFEIT | After the 60 s reconnect window: forfeit (current) or keep the board running as an AI-less punching bag until it dies? | Forfeit. |
| Q-ROBLOX | Publishing needs: the Roblox group/account, a universe and place id, and explicit go-ahead. Who owns the universe? | Nothing has been published. |
| Q-CURRENCY | Name of the cosmetic currency, cosmetic prices, final rank names, final logo/slogan. | Placeholders only ("Elements"); post-alpha. |
| Q-ELEMENT-2P | Simulations: in 2-player games, mono-element builds win Air 78 %, Fire 58 %, Earth 42 %, Water 22 % (solo survival is even, within 7 %). Mixed builds are fine. Acceptable for the alpha, or should we keep tuning Water/Earth before release? | Ship; keep tuning with playtest data. |
| Q-SENT | Change the rule for sent-monster HP to follow the wave HP curve × a factor (better early *and* late game)? This is a rule change, so it needs your OK. | Linear rule (D-SENT-HP). |
| Q-PILEON | In 10-player games, whoever falls behind first gets attacked by everyone. That is genre-typical, but we could soften it (e.g. a cap on simultaneous incoming attacks). Keep as is? | Keep. |
| Q-AUDIO | There are no licensed audio or art assets. Commission originals, use Roblox-uploaded assets you own, or ship silent alpha? | Silent-capable audio system with empty asset slots. |
