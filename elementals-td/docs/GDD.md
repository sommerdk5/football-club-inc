# Elementals TD – Game Design Document

**BUILD. DEFEND. ATTACK. SURVIVE.**
*Easy to learn. Hard to master. Only one survives.*

Version 1.0 (8 Dec 2026). The 75 approved decisions are binding; see `DECISIONS_75.md`. Numbers in this document are tested hypotheses, not final values; the authoritative values are always in `src/shared/Config/*.json`.

## 1. Pitch
A competitive free-for-all maze tower defense for 1–10 players on Roblox. Every player defends an identical 20×20 field against the same automatic waves, and decides every minute whether to **build** more towers, **upgrade** existing ones, or **attack** opponents by sending monsters — which also raises their income for the rest of the match. The last player standing wins.

## 2. Core loop (one match)
1. **Prepare (60 s).** 100 gold = 10 towers. Towers are the maze; there are no walls.
2. **Waves every 60 s.** All players get the identical wave. Waves never wait for each other.
3. **Earn.** Gold per kill; a wave-clear bonus when a wave is fully resolved; income paid at the start of each new wave.
4. **Decide.** Build / upgrade / sell (75 % back) / send monsters to one opponent or all.
5. **Survive.** Each leaked monster costs lives (1, beasts 2, bosses 5–10). 0 lives = eliminated → spectate or return to lobby.
6. **Endgame.** After 30 minutes waves get markedly harder; matches have no time limit.

## 3. The board
20×20 cells, entrance top-centre, exit bottom-centre. Monsters walk the shortest 4-directional path. A placement is refused if it would block the path, trap a monster, or sit where a monster stands. The predicted route is shown while placing.

## 4. The four elements
| | Fire | Water | Earth | Air |
|---|---|---|---|---|
| Identity | orange spire, flame | blue dome, drop | green/brown block, crystal | white ring, swirl |
| Role | area damage + burn | slow / control / support | heavy single target, armour pierce | fast attacks, long range, chain |
| Strong against | Air monsters | Fire monsters | Water monsters | Earth monsters |

Element cycle: Water › Fire › Air › Earth › Water (1.5× / reverse 0.75×). Neutral monsters take normal damage from all. Each element has its own strengths; none beats all (verified by test).
All towers cost the same at every level; ten linear levels; same model per level with brighter tint and level pips.

## 5. Monsters
20 types; 18 purchasable from the start, 2 bosses reserved for boss waves (Guardian every 5th wave, Titan every 10th). Each has HP, speed, armour, element, special (regeneration, healing aura, shield, splitting, berserk, slow/burn immunity), price, permanent income bonus, kill bounty and lives cost. Full table: `balance/MONSTERS.md`.

## 6. Attacking
Pick a monster, a quantity (1 / 5 / 10 / MAX) and a target (one opponent or all). Price is per copy per opponent. Income rises immediately by the monster's bonus per copy. Monsters arrive after 5 s; the target only sees "Incoming attack!". The attacker sees the defender's name, lives and income, never their gold.

## 7. Opponents and modes
* **Multiplayer:** 2–10 humans, all vs all, from a lobby box. The first player in a box is host and starts the match; the host role passes on if they leave.
* **Solo survival:** you vs waves; record = waves survived.
* **Solo vs AI:** 1–9 bots, six difficulties (Beginner, Easy, Normal, Hard, Expert, Legendary), building fixed maze templates and attacking on fixed intervals with the same economy rules as humans.

## 8. Controls
No builder avatar. Angled RTS camera with pan, zoom, opponent inspection and one-tap "My maze". Place single towers, repeat placement, or drag rows. PC (mouse + keyboard), phone and tablet (touch) are first-class; building and camera movement are separate gestures on touch.

## 9. After the match
A full analysis: placements, duration, waves, lives, kills, sends, towers built/upgraded, gold and income curves. Choose rematch, new match or lobby.

## 10. Long-term (post-alpha, kept in scope)
XP and levels, dynamic rating with three-month seasons and soft resets, statistics and leaderboards (global, friends, season, career), daily/weekly/monthly challenges, cosmetics earned or bought with Robux (titles, profiles, tower skins, board floors, attack effects, victory animations). Never sold: lives, gold, income, stronger towers/monsters, shorter transport, faster upgrades or any competitive advantage. Team modes (2v2 … 5v5), tournaments and new modes later.

## 11. Visual and audio direction
Bright, open, friendly stylised 3D on a large green landscape. No dark fantasy, no visual noise, no effects that hide cells; elements readable by colour **and** shape **and** symbol. Dynamic music that intensifies on boss waves and when lives are low; distinct sound per element; separate music/SFX volume. All assets original or with documented rights.
