# Setup, testing and release guide

Everything here is written for the project owner's own machine. **None of these steps has been run yet**: the authoring environment had no Roblox Studio, no Luau runtime and no Rojo binary (running downloaded tools was blocked). Expect to fix small issues on the first Studio run; report them and they get fixed.

## 1. Install tools (once)

1. Install **Roblox Studio** (create.roblox.com).
2. Install **Rokit** (toolchain manager): https://github.com/rojo-rbx/rokit — then in `elementals-td/` run:

```bash
rokit install
```

   This installs the pinned versions from `rokit.toml`: Rojo, Luau CLI, Selene, StyLua.
3. In Studio install the **Rojo plugin** (Plugins → Manage Plugins, or `rojo plugin install`).

## 2. Open the game in Studio

```bash
cd elementals-td
```

```bash
rojo serve default.project.json
```

In Studio: create a new Baseplate, delete the Baseplate part, open the Rojo plugin, click **Connect**. The code syncs live. Save as `ElementalsTD.rbxl` if you want a standalone file (`*.rbxl` is git-ignored on purpose; the source of truth is the folder).

To build a place file without Studio:

```bash
rojo build default.project.json -o ElementalsTD.rbxl
```

## 3. Run the automated tests

```bash
rojo build test.project.json -o Tests.rbxl
```

Open `Tests.rbxl` in Studio and press **Run** (F8). The Output window prints `[tests] N spec files, X passed, Y failed`, and `workspace` gets attributes `TestsPassed` / `TestsFailed`. All specs are in `tests/specs/*.spec.luau`.

Balance simulations and golden vectors (Python 3, no packages):

```bash
python3 tools/balance/gen_golden.py
```

```bash
python3 tools/balance/run_strategies.py --only solo --seeds 3
```

Note: simulation scripts overwrite `docs/balance/results/*.json`; restore with `git checkout docs/balance/results` if you only wanted a quick check. See `tools/balance/README.md` for every script and its run time.

Optional static checks:

```bash
selene src tests
```

## 4. Local play test (one player)
Press **Play** in Studio. The lobby appears; use the Solo panel for survival or 1–9 AI opponents. In Studio, matches run in the same server (no teleport).

## 5. Multiplayer test in Studio
Test tab → Clients and Servers → choose 2–4 players → **Start**. Each client window is a player. Join the same box, let the host start. Check: host transfer when the host leaves the box, simultaneous joins, sends between players, inspecting boards, elimination → spectate, results screen, rematch.
Disconnect test: close one client window during a match; its board must keep defending; the other clients see the 60 s notice; after 60 s it forfeits.

## 6. Mobile/tablet test
Studio: Test → Device emulator (phone and tablet presets) for layout. **Real devices are required** before release (release gate 7): publish to a private test place, open on a phone and a tablet with the Roblox app.

## 7. Real multiplayer test (reserved servers)
Teleports and reserved servers only work in a published game:
1. Create a private experience in Creator Hub; enable Studio API access (Game Settings → Security) for DataStores.
2. Publish this place to it (File → Publish to Roblox) as a **private** place.
3. `default.project.json` sets the Workspace attribute `DataEnv = "test"` automatically (since 10 Dec), so test data never mixes with production. Check it in Studio: Workspace → Properties → Attributes.
4. Play with 2–10 real accounts. Check the items in §5 plus reconnect (leave and rejoin within 60 s → back in the match).

## 8. Release procedure (only with the owner's explicit approval)
Owner (decision O-6, amended by D-OWNER-TEST): the private TEST experience is under the owner's account KASStudio; the owner of the final release (KASStudio or a group) is still open. Audio/visual assets are uploaded by the group, so rights stay with the group. Elementals TD keeps its own universe, DataStores and code base.

1. All release gates in `RELEASE_CHECKLIST.md` green, Independent Review signed off.
2. Tag the commit (`git tag alpha-0.1.0`).
3. Production place: change the `DataEnv` attribute in `default.project.json` (or a separate prod project file) to `"prod"`. Publish. Make public only after a final smoke test with 2+ accounts.
4. **Rollback:** Creator Hub → place → Version History → revert to the previous version; DataStore schema changes are versioned and migrations are backwards tolerant (newer fields ignored by older code), so a rollback never needs a data wipe. Keep the previous tag buildable.
