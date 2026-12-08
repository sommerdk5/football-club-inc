# Traceability matrix – the 75 approved decisions

Status legend: **Impl** = code written; **Test** = automated test written (Luau specs run in Studio – *not yet executed*; Python sims *executed*); **Manual** = needs a human in Studio/live; **Post-alpha** = scheduled after 24 Dec by plan.

| ID | Decision | Agent | Implementation | Test method / reference | Limitations |
|---|---|---|---|---|---|
| D01 | Auto waves + player-sent monsters | 02/05 | Match.startWave, Match.sendMonsters | Match.spec, Attack.spec |  |
| D02 | Send to one opponent or all | 02 | Match.sendMonsters target/ALL | Attack.spec 'all costs full price' |  |
| D03 | Sending raises permanent income | 04 | Match.sendMonsters income += | Attack.spec 'raises income' |  |
| D04 | Mazes built only from towers | 03 | Board.place; no wall entity exists | Placement.spec |  |
| D05 | Linear tower upgrades 1–10 | 02 | Board.upgrade, Towers.json | Economy.spec 'stop at level 10' |  |
| D06 | Income after each wave; overlap rule documented | 04 | Match.startWave (D-SETTLE) | Economy.spec 'paid exactly once' |  |
| D07 | Waves every 60 s | 02 | Waves.json intervalSeconds | Match.spec 'every 60 s' |  |
| D08 | Normal monster = 1 life, bosses more | 02 | Monsters.json lives; Board leak | Match.spec 'leaking costs lives' |  |
| D09 | Gold per kill + wave bonus | 04 | Board.killMonster, checkWaveClears | Match.spec 'wave-clear bonus once' |  |
| D10 | All purchasable monsters from start | 04 | no unlock gate in sendMonsters | Attack.spec 'from the start' |  |
| D11 | 50 lives | 02 | Match.json startLives | Match.spec |  |
| D12 | 60 s preparation | 02 | Waves.json prepSeconds | Match.spec |  |
| D13 | 20×20 build area | 03 | Match.json grid | Grid.spec |  |
| D14 | Sell refunds 75 % | 04 | Board.sell | Economy.spec |  |
| D15 | Identical prices across elements | 04 | Towers.json levelCosts | Economy.spec |  |
| D16 | Elements differ in dmg/range/speed/special | 04 | Towers.json specials | Combat.spec; balance sims |  |
| D17 | Monsters have traits + element strengths/weaknesses | 04 | Monsters.json, Elements.json | Combat.spec |  |
| D18 | Shortest available route | 03 | Grid BFS | Grid.spec |  |
| D19 | Build/sell/upgrade anytime unless trapping/blocking | 03 | Placement.check | Placement.spec, Juggle.spec |  |
| D20 | Target front-most monster automatically | 02 | Board.fireTower | Combat.spec 'front-most' |  |
| D21 | 20 monster types | 04 | Monsters.json | Attack.spec '20 types' | Balance unproven in play |
| D22 | Buy 1/5/10/MAX within safety limit | 04/12 | sendMonsters + D-CAP | Attack.spec |  |
| D23 | All opponents = full price each | 04 | sendMonsters | Attack.spec |  |
| D24 | 5 s transport | 02 | Economy.json transportSeconds | Attack.spec |  |
| D25 | Eliminated: spectate or lobby | 05/07 | MatchService, Results UI | Manual (Studio) | Needs Studio run |
| D26 | First in box is host and starts | 05 | LobbyService | Manual multi-client | Needs Studio run |
| D27 | Solo survival and 1–9 AI | 05/06 | LobbyStartSolo, AI | Python AI sims; manual | Needs Studio run |
| D28 | Free-for-all at launch | 02 | Match (no teams) | Match.spec |  |
| D29 | Inspect opponents, shortcut home | 07 | CameraController, OpponentPanel | Manual | Needs Studio run |
| D30 | No time limit; harder after 30 min | 04 | Waves.hardAfterWave | Match.spec 'harder after 30' |  |
| D31 | Start gold = 10 base towers | 04 | Economy.json | Economy.spec |  |
| D32 | Per-monster income bonus | 04 | Monsters.json income | Balance sims |  |
| D33 | Varied wave mixes, rising difficulty | 04 | Waves.generate | Match.spec, golden waves |  |
| D34 | Every 5th wave boss | 04 | Waves.isBossWave | Match.spec |  |
| D35 | Identical waves for all | 02 | Waves.generate(n, seed) | Match.spec 'identical waves' |  |
| D36 | No builder avatar | 07 | Client camera; avatar parked | Manual | Needs Studio run |
| D37 | Instant build/upgrade | 02 | Board.place/upgrade | Placement/Economy.spec |  |
| D38 | Single, repeat, row placement | 03/07 | Board.placeRow, InputController | Placement.spec; manual |  |
| D39 | Name/lives/income public, gold hidden | 05 | Match.publicState | Match.spec |  |
| D40 | Discreet attack warning | 05/07 | incomingAttack event | Attack.spec |  |
| D41 | XP | 10 | — | — | Post-alpha (phase 6) |
| D42 | All MP matches affect rank, anti-manipulation | 10/12 | Rating.luau (maths) | Misc.spec | Post-alpha; Q-RANK |
| D43 | Comprehensive statistics | 10 | Board.stats, ProfileService | Manual DataStore test | Alpha subset |
| D44 | Cosmetics earned | 11 | — | — | Post-alpha (phase 7) |
| D45 | Cosmetic categories | 11 | — | — | Post-alpha |
| D46 | Robux cosmetics only | 11 | No products created | — | Post-alpha |
| D47 | Dynamic rating | 10 | Rating.compute | Misc.spec | Post-alpha |
| D48 | 3-month seasons, soft reset | 10 | Rating.seasonReset | Misc.spec | Post-alpha |
| D49 | Daily/weekly/monthly challenges | 10 | — | — | Post-alpha |
| D50 | Leaderboards | 10 | — | — | Post-alpha |
| D51 | Modern open arena, 10 boxes | 08 | WorldBuilder | Manual | Needs Studio run |
| D52 | Square boards side by side on green landscape | 08 | Layout + WorldBuilder | Manual | Needs Studio run |
| D53 | Stylised 3D monsters, element colours | 08 | BoardRenderer (procedural) | Manual | Placeholder-level art |
| D54 | Same tower model, tint + level marker | 08 | BoardRenderer; Towers.json tint/pips | Manual |  |
| D55 | Dynamic music, element sounds | 09 | Audio controller hooks | Manual | No audio assets (Q-AUDIO) |
| D56 | Six AI difficulties | 06 | Logic/AI | Python AI sims | Luau port untested |
| D57 | AI uses fixed templates + fixed intervals | 06 | AITemplates.json | Python template validation |  |
| D58 | Short text tutorial in lobby | 07 | LobbyUI tutorial | Manual |  |
| D59 | No sandbox mode | 01 | Not built | — |  |
| D60 | No saved mazes | 01 | Not built | — |  |
| D61 | PC, mobile, tablet from start | 07 | Responsive UI, touch input | Manual + real devices | Needs devices |
| D62 | 60 s reconnect, towers keep defending | 05 | Match.setConnected, ReconnectService | Match.spec; live test | Teleport-back needs live test |
| D63 | Host leaves → next becomes host | 05 | LobbyService | Manual multi-client | Needs Studio run |
| D64 | Next-wave info | 07 | Waves.describe, NextWavePanel | Manual |  |
| D65 | Server authority, sanctions | 12 | SecurityService; Match.command | Manual exploit tests | Bans need owner policy |
| D66 | Several visually different maps, same rules | 08 | — | — | One map in alpha |
| D67 | Lost lives never regained | 02 | no heal path for lives | Match.spec |  |
| D68 | Leftover monsters stay; next wave on time | 02 | Match wave clock | Match.spec |  |
| D69 | Full match analysis | 02/07 | Match.buildResults, Results UI | Match.spec; manual |  |
| D70 | Rematch / new match / lobby | 05 | MatchPostChoice | Manual | Needs Studio run |
| D71 | English, multi-language ready | 07 | Locale | Manual |  |
| D72 | Logo | 08 | — | — | Not designed yet |
| D73 | Alpha = full core experience | 01 | All of the above | RELEASE_CHECKLIST | Gates open |
| D74 | Publish when alpha passes QA | 01 | — | RELEASE_CHECKLIST | Owner approval needed |
| D75 | Continuous development after launch | 01 | ROADMAP | — |  |
