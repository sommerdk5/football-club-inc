# First Roblox Studio test – step-by-step guide for Windows

For: someone who has never used Roblox Studio. Do **one step at a time** and check the "you should see" line before moving on. If something looks different, stop and send a screenshot or the text.

**Test version:** the fixed prototype `91defead8a5f3daec7de1fda2db8caa039d24ab7` (9 Dec 2026). Development continues on the branch, but this commit never changes, so the test is stable.

---

## Part 1 – Get the project (no Git needed)

**Step 1.1** – In your browser, log in to github.com as the account that owns `sommerdk5/football-club-inc` (the repository is private, so you must be logged in).

**Step 1.2** – Open this address (it downloads the exact test version as a ZIP file):
`https://github.com/sommerdk5/football-club-inc/archive/91defead8a5f3daec7de1fda2db8caa039d24ab7.zip`
You should see: a file `football-club-inc-91defead….zip` in your Downloads folder.

**Step 1.3** – Create the folder `C:\ElementalsTD`. In File Explorer: open `C:\`, right-click → New → Folder → name it `ElementalsTD`.

**Step 1.4** – Right-click the ZIP → **Extract All…** → choose `C:\ElementalsTD` → Extract.
You should see: `C:\ElementalsTD\football-club-inc-91defead…\elementals-td\` containing `default.project.json`, `src`, `tests`, `docs`.

**Step 1.5** – Rename the long folder `football-club-inc-91defead…` to `repo`, so the project is at `C:\ElementalsTD\repo\elementals-td`.

## Part 2 – Install the tools

**Step 2.1 – Roblox Studio.** Go to https://create.roblox.com → **Start Creating** / download Studio → run the installer → log in with your Roblox account.
You should see: Roblox Studio's start page.

**Step 2.2 – Rojo** (turns the source folder into a place file Studio can open). Download
`https://github.com/rojo-rbx/rojo/releases/download/v7.4.4/rojo-7.4.4-windows-x86_64.zip`
Extract it, and copy `rojo.exe` into `C:\ElementalsTD\repo\elementals-td\` (next to `default.project.json`).
If Windows SmartScreen warns later: "More info" → "Run anyway" (Rojo is the standard open-source Roblox tool; this is the official release).

**Step 2.3 – Open PowerShell in the project folder.** In File Explorer open `C:\ElementalsTD\repo\elementals-td`, click the address bar, type `powershell`, press Enter.
You should see: a blue/black window ending in `PS C:\ElementalsTD\repo\elementals-td>`.

**Step 2.4 – Check Rojo works.** Type and press Enter:
```powershell
.\rojo.exe --version
```
You should see: `Rojo 7.4.4`.

## Part 3 – Build and open the game

**Step 3.1** – Build the game place file:
```powershell
.\rojo.exe build default.project.json -o ElementalsTD.rbxl
```
You should see: a message like `Built project to ElementalsTD.rbxl` and a new file `ElementalsTD.rbxl` in the folder.

**Step 3.2** – Build the test place file:
```powershell
.\rojo.exe build test.project.json -o Tests.rbxl
```

**Step 3.3** – Double-click `Tests.rbxl`. Roblox Studio opens it.

## Part 4 – Run the 76 automated tests

**Step 4.1** – In Studio: top menu **View** → click **Output**. A panel named *Output* appears (usually at the bottom).

**Step 4.2** – Top menu **Test** (Home/Test tab) → click the small arrow under **Play** and choose **Run** (or press **F8**). "Run" starts the server scripts without a player.

**Step 4.3** – Wait until the Output shows a line like
`[tests] 10 spec files, 76 passed, 0 failed`
This can take up to a few minutes (the AI test plays a full 10-bot match). Red lines starting with `[tests] FAIL` are failing tests.

**Step 4.4** – Press **Stop** (red square, or Shift+F5).

## Part 5 – Copy error messages

**Step 5.1** – Click inside the Output panel, press **Ctrl+A** (select all), then **Ctrl+C** (copy).
**Step 5.2** – Paste (**Ctrl+V**) into the chat with Claude, or into Notepad and save as a .txt and attach it.
Tip: errors are red, warnings orange. Always send the whole Output, not only the red lines – the lines before an error often explain it.
Screenshots: **Windows + Shift + S** selects an area to capture; paste it into the chat.

## Part 6 – First match against AI

**Step 6.1** – Close `Tests.rbxl` (File → Close Place; don't save). Double-click `ElementalsTD.rbxl`.

**Step 6.2** – Check one setting once: in the **Explorer** panel (View → Explorer) click **Workspace**; in the **Properties** panel (View → Properties) find **StreamingEnabled** and make sure it is **unticked**.

**Step 6.3** – Press **Play** (F5). Your avatar appears in the lobby arena, and the lobby menu shows the match boxes and a **Solo** panel.

**Step 6.4** – In Solo: choose **1 AI opponent**, difficulty **Beginner**, click **Play solo**.
You should see: the camera moves above your 20×20 board; the top bar shows Gold 100, Lives 50 and a 60-second countdown.

**Step 6.5** – Click an element button (e.g. **FIRE**) and click a cell on your board to build. Try a few towers before the first wave, then let waves come. Try upgrading/selling a tower (click it), and the **Attack** shop (send 1 Grunt to the AI).

**Step 6.6** – Press **Stop** when done and copy the Output (Part 5) – also when there were no red lines.

## Part 7 – Multiplayer test on one PC

**Step 7.1** – With `ElementalsTD.rbxl` open: **Test** tab → in the *Clients and Servers* section choose **2 Players** (or 3–4) → click **Start**.
Studio opens one server window and one window per player.

**Step 7.2** – In player 1's window: join **Box 1**. In player 2's window: join **Box 1**. Player 1 is host and gets a **Start match** button. Start.

**Step 7.3** – Things to try: build in both windows; send monsters from player 1 to player 2 (player 2 should only see "Incoming attack!"); inspect the other board via the players panel and return with **My maze**; let one player lose; close one player window during a match (its board must keep defending, the other sees a 60-second notice).

**Step 7.4** – Click **Cleanup** (Test tab) to close all windows. Copy the Output from the **server** window and each player window.

## Part 8 – Phone and tablet view

**Step 8.1** – Press **Play**. On the **Test** tab click **Device** (the device emulator). A device picker appears at the top of the game view.

**Step 8.2** – Pick a phone (e.g. iPhone 14 or a small Android phone), landscape. Check: are all buttons readable and tappable, nothing overlaps, can you build with a click (= tap) and move the camera?

**Step 8.3** – Repeat with a tablet (e.g. iPad). Take screenshots of anything that looks wrong.

The emulator only shows layout. **Real phones and tablets** are tested later from a private published test place (this needs your go-ahead and is a release requirement).

---

## What to send back after the test
1. The Output from the test run (Part 4).
2. The Output from the solo match (Part 6) plus a few sentences: what worked, what felt wrong.
3. The Output from the multiplayer test (server + players).
4. Screenshots from the phone and tablet views.
