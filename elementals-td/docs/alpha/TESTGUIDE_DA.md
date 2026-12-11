# Testvejledning – den store alpha-opdatering (rc1)

Til: ejeren (KASStudio). Version: den commit, der står i Claudes besked.

**Vigtigt:**
- Den version, der ligger på Roblox nu (`91defea`), skal ikke røres, før du har testet og godkendt den nye.
- Del 1 og 2 sker kun i Studio på din pc. Intet bliver udgivet.
- Del 3 (udgivelse) gør du først, når du selv er tilfreds.

Afkryds hvert punkt. Skriv det ned eller tag et skærmbillede, hvis noget ser forkert ud, og send det til Claude.

---

## Del 0 – Hent og forbered (10 min)

1. Hent ZIP-filen fra linket i Claudes besked.
2. Pak den ud til `C:\ElementalsTD\repo4`.
3. Kopiér `rojo.exe` fra din gamle mappe (`repo2` eller `repo3`) ind i `C:\ElementalsTD\repo4\elementals-td`.

## Del 1 – Automatiske tests i Studio (10 min)

1. Åbn PowerShell i `C:\ElementalsTD\repo4\elementals-td`.
2. Kør: `.\rojo.exe build test.project.json -o Tests.rbxl`
3. Dobbeltklik på `Tests.rbxl`, så den åbner i Studio.
4. Tryk **Run (F8)**. Kig i **Output**.
5. Forventet: `[tests] 16 spec files, 161 passed, 0 failed`.

- [ ] 161 passed, 0 failed.

Hvis noget fejler, skal du kopiere de røde linjer og sende dem til Claude. Fortsæt ikke til del 3.

**Om advarslen `rbxassetid://203785492 … Asset type does not match requested type`:** id'et findes ikke i vores kode. Sådan finder du kilden:
1. Indsæt denne linje i **Command Bar** (View → Command Bar), og tryk Enter:
   `for _,d in game:GetDescendants() do for _,p in {"Texture","TextureId","SoundId","Image","MeshId","AnimationId","SkyboxBk","SkyboxFt","SkyboxUp","SkyboxDn","SkyboxLf","SkyboxRt"} do local ok,v=pcall(function() return d[p] end) if ok and type(v)=="string" and v:find("203785492") then print("FUNDET:",d:GetFullName(),p) end end end`
2. Står der en linje med "FUNDET:", så send den til Claude.
3. Står der ingenting, kommer advarslen fra Studio selv eller fra et plugin. Prøv at slå alle plugins undtagen Rojo fra (Plugins → Manage Plugins), og kør igen. Advarslen påvirker ikke spillet.

## Del 2 – Spil i Studio (30–45 min)

Byg spillet: `.\rojo.exe build default.project.json -o ElementalsTD_alpha.rbxl`. Åbn filen, og tryk **F5**.

**Lobby og verden**
- [ ] Lobbyen har plads, stier, lanterner, fire element-søjler og et titelskilt. Der er ingen røde fejl i Output.
- [ ] Du kan gå hen på en farvet plade og komme med i en boks. Det virker stadig, selvom pladerne nu vender ind mod midten.
- [ ] Profil-knappen (👤) åbner et panel. Det kan være tomt i Studio.

**Første kamp (vælg selv, fx Solo mod 1 Beginner)**
- [ ] Der kommer tips i højre side ("Tip"). "Got it" og "Skip tips" virker.
- [ ] Banen står på en stenterrasse. Indgangen har en bue med en grøn sten, og udgangen har røde stolper. Ingen felter er skjult.
- [ ] Byg alle fire elementer. Skuddene ser forskellige ud: ild er en flammebolt, vand en stråle med frostring, jord en sten i en bue, og luft er lyn, der hopper.
- [ ] Opgrader et tårn til niveau 5 og helst til niveau 10. Det skifter udseende, og bundpladen bliver sølv og senere guld.
- [ ] Tårnpanelet viser tal for "nu" og "næste niveau".
- [ ] Monstrene bevæger sig forskelligt, fx vralter, buzzer og tramper. Bosser (bølge 5 og 10) er store og har en ring og en skygge.
- [ ] Bosspillen tæller ned ("BOSS WAVE in 0:23").
- [ ] Angrebspanelet (👾): sendeknappen på hver række sender med ét klik. Monstre, du ikke har råd til, er nedtonede.
- [ ] Resultatskærmen viser "Victory!" eller "Place p of n", mærket UNRANKED og seks tal.
- [ ] Vælg et tårn og tryk Delete én gang: der står "Press Delete again to sell". Tryk igen inden for 2 sekunder: tårnet sælges.

**Indstillinger (tandhjulet)**
- [ ] Graphics: Auto, High, Medium og Low skifter tydeligt detaljeniveau.
- [ ] Lydstyrke og lyd fra/til for musik og effekter virker. De 3 lyde, du har uploadet, spiller. De 20 nye er stille, indtil de er uploadet.

**Mobil (Studio-emulator):** Test → Device → vælg en telefon, og tryk F5.
- [ ] Banen fylder det meste af skærmen.
- [ ] Ét tryk viser et "spøgelsestårn" og "Tap again to build". Andet tryk bygger.
- [ ] Hold fingeren (musen) nede på et tårn eller monster. Der vises info, og der bygges ikke.
- [ ] Knapper og skuffer overlapper ikke.

**Ydelse**
- [ ] Spil til bølge 15–20. Tryk **Ctrl+Shift+F5**, så FPS vises. Notér FPS ved mange monstre.

## Del 2b – Skærmstørrelser og lobby (rc4, 30 min)

**Lobbyen:** den skal nu være varmere og mere farverig. Den skal have græs, sandsten, brosten, træ og fire farvede elementhaver, og den må stadig ikke være mørk.
- [ ] Lobbyen er ikke længere "for hvid", men stadig lys og indbydende.
- [ ] Neon-lysene (fakler, krystaller) gløder stadig. Hvis de ikke gør, så sæt **Lighting → Bloom → Threshold** til 1.8 og sig det til Claude.
- [ ] Plade 10 er nu sølv i stedet for grå. Er det i orden?

**Device Emulator:** brug Test → Device. Start en Solo-kamp på hver enhed, og tjek punkterne a–i nedenfor.
- [ ] **iPad** (vigtigst): bølge og nedtælling kan altid læses, også med menuerne åbne.
- [ ] Android-tablet (1280×800)
- [ ] iPhone SE: angrebsmenuen fylder hele højden og viser cirka 3 monstre.
- [ ] iPhone 14: intet ligger under notchen.
- [ ] Android-telefon (800×360)
- [ ] PC 1366×768 og 1920×1080

Punkterne a–i for hver enhed:
- a. **Toplinjen:** guld, indkomst, liv, bølge og nedtælling kan læses, og ingen knap dækker dem.
- b. **Paneler:** åbn Players, Next wave og Attack. Toplinjen og advarslerne skal stadig kunne ses.
- c. **Tårnpanel:** vælg et tårn. Panelet skal vises helt, og man skal kunne trykke på Upgrade og Sell.
- d. **Monsterkort:** tryk på et monster. Kortet skal vises helt og må ikke dække toplinjen.
- e. **Boss:** HP-linjen skal ligge under toplinjen og ikke under et panel.
- f. **Angrebsadvarsel:** den skal kunne ses, selvom angrebsmenuen er åben.
- g. **Tips:** de må aldrig dække toplinjen. På telefon må de godt vente lidt med at blive vist.
- h. **Indstillinger:** hele panellet og dets X skal være på skærmen.
- i. **Resultater:** alle tre knapper skal kunne ses.

Hvis et punkt fejler, så tag et skærmbillede og skriv, hvilken enhed det var. Den fulde engelske liste står i `docs/alpha/14_responsive_ui.md` afsnit 7.

**Ranglister (rc5):**
- [ ] 🏆-knappen i lobbyen åbner panelet med tre faner: Wins, Best wave og Matches. I Studio kan listerne være tomme, og de virker kun, hvis "Enable Studio Access to API Services" er slået til.
- [ ] Skiltet ved titlen viser top 5 i sejre, eller "ingen endnu".
- [ ] Roblox' spillerliste viser en Wins-kolonne i lobbyen.

## Del 3 – Læg den ind i det rigtige spil (kun når del 1 og 2 er godkendt)

Følg `docs/OPDATERING_VIA_ROJO_SYNC.md` med mappen `repo4`. Kort fortalt:
1. Start Rojo med `.\rojo.exe serve default.project.json`.
2. Åbn spillet via Creator Dashboard → **Edit in Studio**.
3. Klik Rojo → **Connect** → **Accept**.
4. Tjek `DataEnv = test`.
5. Klik **Disconnect**, og test med F5.
6. Udgiv med **File → Publish to Roblox**, altså ikke "Publish As".

**Nyt denne gang:** åbn **Lighting** i Explorer. Der må kun være ét af hver: `Sky`, `Atmosphere`, `ColorCorrection`, `Bloom`, `SunRays`. Ligger der andre lys-effekter med andre navne, fx `DepthOfField` eller en ekstra himmel, skal du tage et skærmbillede og spørge Claude, før du sletter noget.

## Del 4 – Med en ven på den private server (efter udgivelsen)

1. Tilføj vennen som tester.
2. Lav en 2-spiller-kamp uden bots, og spil mindst til bølge 5. Den skal stå som RANKED på resultatskærmen. (En kamp, der slutter før bølge 5, er UNRANKED – det er den nye regel.)
3. Prøv at lukke spillet midt i kampen og gå ind igen inden for 60 sekunder. Du skal komme tilbage i kampen.
4. Hvis I har tid, så følg den fulde liste B1–B11 i `docs/alpha/06_multiplayer.md`.

## Del 5 – Lyd (når du har tid)

1. Upload de 20 filer fra `assets/audio/` som KASStudio. Listen over hvilken fil der hører til hvilken lyd, står i `docs/alpha/08_audio.md`.
2. Send de 20 ID-numre til Claude. Claude sætter dem ind i koden.
3. Lyt i Studio, og giv besked, hvis noget er for højt, for lavt eller irriterende.

## Hvad du sender tilbage til Claude

- Resultatlinjen fra del 1.
- De punkter fra del 2, der ikke kunne krydses af, gerne med et skærmbillede.
- FPS-tallet.
- Dine svar på de beslutninger, Claude har spurgt om. Det haster ikke.
