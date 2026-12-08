# 43 – App Store Connect: alt der skal udfyldes for 2.0.0

**Til:** ejeren. **Dato:** 8.12.2026. Del af [40](40-produktionspakke.md), trin G.
**Hvad:** alle felter for version 2.0.0 i App Store Connect (ASC). Teksterne til spillerne står på **engelsk**, klar til at kopiere. Under hver tekst står en kort dansk forklaring.
**Regel:** alt i ASC kan ændres frem til "Submit to App Review" (trin H). Udfyld gerne nu, men **indsend ikke**. Menunavnene i ASC er ikke kontrolleret i denne session (ASC er ikke åbnet). Følg betydningen, hvis en knap hedder lidt andet.
**Kilder:** `appstore-metadata.md`, `whats-new-2.0.0.md`, `screenshots-plan.md`, `review-notes.md`, `privacy-consent-check.md` §3.3, kode @ `1bbaaff`.

---

## 1. App Information

| Felt | Værdi | Status |
|---|---|---|
| Name | `Football Club Inc: Idle Tycoon` (30 tegn, grænsen er 30) | Godkendt 5.12. ☐ ejeren: står der noget andet i ASC, så ret det |
| Subtitle | `Youth Academy & Stadium Sim` (27) | Godkendt 5.12. |
| Primary category | Games → **Simulation** | Godkendt (BESLUTNINGSLOG nr. 22) |
| Game subcategory / Secondary | ☐ ejeren: **Strategy** (anbefalet) / ingen | Valgfrit |
| Content Rights | Indeholder ikke tredjepartsindhold | Fiktive klubber og spillere |
| Privacy Policy URL | `https://as-studio.dk/footballclubinc/privacy.html` | Skal være udgivet først (trin A). Samme URL som i appen (`game/contracts/privacy.ts`) |
| Age Rating | se §6 → **4+** | |

## 2. Promotional Text (≤ 170, kan ændres uden ny version)

```
Raise players from your youth teams to the senior side, grow your stadium and climb 20 divisions. Optional purchases give a head start – never the trophy.
```
154 tegn.
*Dansk:* den gamle tekst sagde "from kids to seniors". Ordet "kids" er fjernet (Guideline 2.3.8: ord, der antyder børn som målgruppe, må ikke bruges uden for Kids-kategorien; `privacy-consent-check.md` F-3, `appstore-metadata.md` l. 36).

## 3. Description (≤ 4000)

```
Start with one pitch and a small youth squad. Build a club with a stadium, a trophy room and a history that is yours alone – at your own pace.

Football Club Inc. is an idle football tycoon where every part of the club connects: your youth teams feed the senior side, the senior side fills the stadium, and the stadium pays for the next generation.

RAISE YOUR OWN PLAYERS
• Sign young talents and develop them through your Youth, Talent and Academy teams into your Senior side
• Train, promote and sell players as they grow
• Every youth team plays in its own youth league
• See your squad's age profile: who retires in the next 1, 3 and 5 seasons

BUILD THE CLUB
• Grow your ground from a grass pitch to a big stadium, stage by stage
• See your stadium's capacity, demand and what the next expansion brings
• Run the business side: tickets, matchday stalls, sponsors and facilities

CLIMB 20 DIVISIONS
• Promotion and relegation all the way to Division 1
• One club calendar shows the season, the next matchday and the youth rounds at a glance

KEEP YOUR CLUB'S HISTORY
• The History tab collects your Trophy Room, club records, Division 1 records and a season archive
• Badges mark the big moments along the way

PLAY AT YOUR OWN PACE
• Matches are only played while the app is open – nothing is decided behind your back
• While you are away, your club keeps earning for a limited time, and a short summary shows what changed

FAIR PLAY
• No loot boxes. No subscriptions.
• Optional purchases give a head start, never a shortcut to success. Every facility, league goal and milestone can be reached through free play
• Fictional clubs and players – your club, your name, your colours

Football Club Inc. is free to play with optional in-app purchases and ads. A one-time purchase removes the ads shown between matches. The game is available in English.
```
1.854 tegn.
*Dansk – hvad er ændret i forhold til udkastet i `appstore-metadata.md` §4:*
- **"kids" er fjernet** tre steder: l. 43 "a handful of kids" → "a small youth squad", l. 48 "Recruit kids … Children, Youth …" → "Sign young talents … Youth, Talent and Academy teams" (2.3.8).
- **D2-funktioner er fjernet**, fordi de ikke er i buildet: "straight from the squad list", "Select several players at once – and undo a sale" og "See what a decision does to your cash and wages before you commit" (flagene `squad.directActions`, `squad.multiSelectUndo` og `ui.consequences` er ikke i `production`).
- **"five visible stadium stages" → "stage by stage"**: koden har seks trin, og det sjette kan ikke nås i 2.0.0.
- **Tilføjet** (godkendt i TF-B 8.12.): aldersprofil (L3), stadionets kapacitet/efterspørgsel/næste udvidelse (L1), Division 1-rekorder (L2), badges (L4). "Milestones" → "Badges".
- Linjen om free play matcher appens egen tekst i Shop (`CashShop.tsx`: "Every facility, league goal and milestone remains available through free play").

## 4. Keywords (≤ 100)

```
soccer,manager,team,league,division,promotion,incremental,clicker,coach,simulator,builder,owner
```
95 tegn. Uændret fra `appstore-metadata.md` §5 (ingen varemærker, ingen "kids").

## 5. What's New in This Version (≤ 4000)

```
Football Club Inc. 2.0 is a big tidy-up of the whole club.

SEASONS, EXPLAINED
"Season" now always means your senior team's season – the club year. Your youth tournaments run faster, so they keep their own count, shown next to it: "Season 8 · Youth season 13". After updating, the season number you see may be lower than before. Nothing is lost: every trophy, record and past season is still there.

NEW LOOK AND NAVIGATION
• Five tabs: Club, Squad, League, Business and History. Settings sit behind the gear.
• The same tidy top bar on every main screen, clearer text (never smaller than 12 pt) and a readable status bar.
• A new Club screen with your stadium front and centre, and a clear next goal at every step.
• See your stadium's capacity, demand and what the next expansion brings.

HISTORY
• A new History tab with a visual Trophy Room, club records, Division 1 records and a Season Archive.
• More badge tiers to earn.

SQUAD AND LEAGUE
• An age profile of your squad.
• A simpler League screen, and the Youth League box starts folded.
• Long club and player names are easier to read.
• A short, unobtrusive result banner after each matchday.

SHOP AND SETTINGS
• Tap your cash balance to open the Shop.
• A redesigned Shop with clearer packs and prices. Cash packs show roughly how many minutes of passive income they equal.
• Contact Support from Settings, with your app version filled in.
• Privacy policy link in Settings.

SMALLER IMPROVEMENTS
• Win chances are shown as clear tiers instead of percentages.
• A clearer season-end banner.
• Respects Reduce Motion and larger text sizes.
• Match counts are more accurate: walkovers no longer count as played.
• A player who leaves at season end now keeps credit for their last match.
```
1.746 tegn.
*Dansk:*
- **D5-linjen** (sæsontælling) står øverst: "Season" = seniorsæsonen, ungdomssæsonen vises ved siden af ("Season 8 · Youth season 13"), og tallet kan være lavere efter opdateringen. Den forudsætter flaget `calendar.youthSeasonLabel`, som **er** i `production` (nr. 22).
- Linjerne fra del 2 i `whats-new-2.0.0.md` (F1–F7, L1–L4, TF-A-01..06) er flyttet op, fordi de er bygget, testet i TF-B og endeligt godkendt af dig 8.12.2026. Hver linje svarer til et flag i `production`-listen ([41](41-produktion-build10-hjemme.md) §4).
- Ingen D2-funktioner nævnes (multivalg, fortryd, direkte handlinger, konsekvensvisning, save-eksport).
- **Vigtigt:** 1.1.0 blev aldrig udgivet offentligt (din beslutning 5.12.), så 2.0.0 er appens **første** App Store-version. ASC viser normalt **intet** "What's New"-felt for en første version. ☐ ejeren: findes feltet, så indsæt teksten. Findes det ikke, så brug teksten i TestFlight → build 10 → "What to Test" og gem den til næste opdatering. Ingen offentlige spillere har den gamle sæsontælling, så D5-forklaringen er kun relevant for testere.

## 6. Age Rating → 4+, Made for Kids: No

Svar i spørgeskemaet (fra `appstore-metadata.md` §8, verificeret i koden @ `1bbaaff`):

| Spørgsmål | Svar | Bevis |
|---|---|---|
| Parental controls / age assurance | No | – |
| Unrestricted web access | No | Kun ét fast link (privatlivspolitikken) og mailto |
| User-generated content, messaging/chat, social media | No | Intet sendes til andre spillere |
| **Advertising** | **Yes** | AdMob. Tilladt på 4+ |
| Violence (alle typer), profanity, mature/suggestive, horror, sexual content, nudity | None | – |
| Alcohol, tobacco or drug use or references | **None** | "Beer" vises som **"Lemonade"** (`game/engine.ts:26`, i buildet) |
| Simulated gambling, real-money gambling, contests | None / No | – |
| **Loot boxes** | **No** | Alle 6 IAP'er har fast indhold, vist før Apples betalingsark |
| Medical/wellness | None | – |
| **Made for Kids** | **No** | AdMob `tagForChildDirectedTreatment: false`, `maxAdContentRating: G` (`components/ads.ts:50`) |

**Resultat: 4+.** Brug **ikke** "Override to Higher Age Rating". ☐ ejeren: bekræft, at ASC viser 4+.
*Dansk:* 4+ beskriver indholdet, ikke målgruppen. Politikkens §9 siger "general audience, not directed at children", og det stemmer med "Made for Kids: No" og den nye beskrivelse uden "kids".

## 7. App Privacy – udfyldningsark felt for felt

Kilde: `privacy-consent-check.md` §3.3. **Kontrollér Googles rækker mod Googles side "App Store data disclosure" samme dag** (siden kunne ikke hentes i vores sessioner).

**App Privacy → Privacy Policy URL:** `https://as-studio.dk/footballclubinc/privacy.html`

**Spørgsmål 1:** "Do you or your third-party partners collect data from this app?" → **Yes, we collect data from this app**

**Spørgsmål 2, for hver datatype:** "used for tracking?" → **No** (alle typer).

| ☐ | Kategori → datatype | Collected | Linked to the user | Used for tracking | Purposes (sæt flueben) |
|---|---|---|---|---|---|
| ☐ | Identifiers → **User ID** | Yes | **Yes** ⚑ | No | App Functionality |
| ☐ | Identifiers → **Device ID** | Yes | Yes | No | Third-Party Advertising, Analytics (+ App Functionality, hvis Googles side nævner svindelforebyggelse) |
| ☐ | Purchases → **Purchase History** | Yes | **Yes** ⚑ | No | App Functionality, Analytics |
| ☐ | Location → **Coarse Location** | Yes | Yes | No | Third-Party Advertising, Analytics |
| ☐ | Usage Data → **Product Interaction** | Yes | Yes | No | Third-Party Advertising, Analytics |
| ☐ | Usage Data → **Advertising Data** | Yes | Yes | No | Third-Party Advertising, Analytics |
| ☐ | Diagnostics → **Crash Data** | Yes | Yes | No | Analytics |
| ☐ | Diagnostics → **Performance Data** | Yes | Yes | No | Analytics |
| ☐ | Diagnostics → **Other Diagnostic Data** | Yes | Yes | No | Analytics |
| – | Contact Info (Email, Name, Phone, …) | **No** | – | – | Contact Support åbner kun din mail-app (mailto). Appen sender intet |
| – | User Content → Customer Support | **No** | – | – | som ovenfor |
| – | Alle andre typer (Financial Info, Health, Precise Location, Sensitive Info, Contacts, Browsing/Search History, Other Data) | **No** | – | – | – |

Tryk **Publish** til sidst.

⚑ **Ejerbeslutning:** den 5.12. var beslutningen "Not linked" for User ID og Purchase History. `privacy-consent-check.md` F-2 anbefaler **"Linked: Yes"**: købene gemmes under shop-ID'et, og politikken §10 tilbyder at finde dine poster via Apples order-ID. Den udgivne politik (v2) kalder nu ID'et "pseudonymous", og det passer med "Linked". ☐ ejeren: **Yes** (anbefalet) / No (så skal politik §10 ændres).

## 8. Pricing and Availability

| Felt | Værdi |
|---|---|
| Price | Free |
| Availability | ☐ ejeren: alle lande, eller dit udvalg |
| Pre-order | Nej |

## 9. In-App Purchases (6 stk., skal knyttes til versionen)

Produkt-ID'er er verificeret i `components/revenueCatProducts.ts`. Priserne er din beslutning (BESLUTNINGSLOG "Priser fastlagt").

| ☐ | Product ID | Type | DKK | Display name | Description (≤ 45) |
|---|---|---|---:|---|---|
| ☐ | `club_empire_cash_small_v1` | Consumable | 9 | Small Investment | `Club cash worth about 12 minutes of income.` |
| ☐ | `club_empire_cash_club_v1` | Consumable | 19 | Club Investment | `Club cash worth about 30 minutes of income.` |
| ☐ | `club_empire_cash_major_v1` | Consumable | 39 | Major Investment | `Club cash worth about 70 minutes of income.` |
| ☐ | `club_empire_cash_elite_v1` | Consumable | 79 | Elite Investment | `Club cash worth about 150 minutes of income.` |
| ☐ | `club_empire_cash_empire_v1` | Consumable | 179 | Empire Investment | `Club cash worth about 340 minutes of income.` |
| ☐ | `dk.asstudio.footballclubinc.remove_ads` | Non-consumable | 39 | Remove Ads | `Removes the ads shown between matches.` |

Hver IAP skal have **status "Ready to Submit"** og et review-screenshot (Shop-skærmen fra TF-B eller build 10; sandbox-mærkerne er fine her). ☐ ejeren: står eksisterende tekster i ASC, som du allerede har godkendt, så behold dem.
**Business → Agreements:** ☐ ejeren: "Paid Apps" er **Active**, og skat og bank er udfyldt (ellers kan IAP'er ikke indsendes).

## 10. Versionssiden 2.0.0

| ☐ | Felt | Værdi |
|---|---|---|
| ☐ | Version | **2.0.0**. Står der en gammel, aldrig udgivet version (fx 1.1.0) under "Prepare for Submission", så ret nummeret til 2.0.0. Ellers "+" → 2.0.0 |
| ☐ | Screenshots | §11 |
| ☐ | Promotional Text / Description / Keywords | §2 / §3 / §4 |
| ☐ | **Support URL** | `https://as-studio.dk/footballclubinc/` (supportsiden fra trin A) |
| ☐ | Marketing URL (valgfri) | ☐ ejeren: tom, eller `https://as-studio.dk` |
| ☐ | **Copyright** | `© 2026 AS Studio` (din beslutning 5.12.) |
| ☐ | Build | **2.0.0 (10)**, først efter røgtesten [42](42-build10-smoke.md) er GO |
| ☐ | In-App Purchases and Subscriptions | "+" → vælg **alle 6**. Første IAP'er bliver kun reviewet sammen med en version |
| ☐ | App Review Information | Sign-in required: **fra**. Kontakt: ☐ ejeren: navn, telefon, e-mail (kun i ASC-felterne, ikke i Notes). Notes: §12 |
| ☐ | **Version Release** | **"Manually release this version"** (se [40](40-produktionspakke.md) trin H) |
| ☐ | Phased Release | Nej (første version, ingen eksisterende brugere at fase) |

## 11. Screenshots – plan (opdateret til buildet)

Specifikationer: `screenshots-plan.md` §1. **Krævet:** iPhone med Dynamic Island, medium (6,3", **1206 × 2622** eller 1179 × 2556). **Anbefalet:** large (6,9", **1320 × 2868**). Ingen iPad (`supportsTablet: false`). PNG/JPEG uden alfakanal, stående, 1–10 pr. størrelse.

**Hvor du tager dem:** TF-B 2.0.0 (9) har samme kode og flag (undtagen privatlivslinket) og "Load test save", så du kan hente klubber i forskellige stadier. Vis **aldrig** Settings (der står "Load test save") eller Shop-kort med "Apple Sandbox" eller "Test Ad".

| # | Overskrift (overlay, engelsk) | Skærm | Ændring i forhold til `screenshots-plan.md` |
|---|---|---|---|
| 1 | **From one pitch to a packed stadium** | Club: stadionkort på et højt trin, HUD | – |
| 2 | **Raise players from youth to seniors** | Squad: afdelinger, én række åben (Train / Sell) | "kids" → "youth" (2.3.8) |
| 3 | **Plan your next expansion** | Club: stadionmål-kortet (kapacitet, efterspørgsel, næste udvidelse) | **Erstatter** "Train, promote and sell in a tap" (multivalg/Undo er fjernet i D2) |
| 4 | **Climb 20 divisions** | League: seniortabellen midt i sæsonen | – |
| 5 | **Every youth team has its own league** | League eller Squad: en ungdomsligatabel | – |
| 6 | **Know your squad's future** | Squad: aldersprofil | **Erstatter** "One calendar for the whole club" (valgfrit, kalenderen kan beholdes) |
| 7 | **Your history, trophy by trophy** | History: visuelt Trophy Room | – |
| 8 | **Play at your own pace** | "Since you left"-kortet med "No matches or seasons run offline" | – |

☐ ejeren: 8 × 1320 × 2868 ☐ 8 × 1206 × 2622 ☐ intet "Test", "Sandbox", "Load test save" eller "kids" synligt ☐ fiktivt klubnavn, ingen rigtige klubber eller personnavne.

## 12. App Review Information → Notes (klar til at indsætte)

```
Thank you for reviewing Football Club Inc.

NO LOGIN
The game needs no account and no sign-in. Progress is saved on the device. A demo account is not required.

WHERE TO FIND IN-APP PURCHASES
Tap the cash balance at the top of the screen, or open the Business tab and choose "Club shop". The shop offers:
- 5 consumable cash packs: Small, Club, Major, Elite and Empire Investment
- 1 non-consumable: Remove optional ads
Tap "Review" on a pack. A confirmation dialog shows the exact amount of in-game club cash and the App Store price before the Apple payment sheet opens. After the purchase, our server verifies the transaction with RevenueCat and the cash is added to the club, usually within seconds. If verification takes longer, the shop shows "Check secure receipt".

SANDBOX LABELS
The app reads the StoreKit environment. In the review/TestFlight sandbox the shop is labelled "Apple Sandbox" and the confirm button reads "Confirm test purchase". Sandbox purchases are kept in a separate test wallet. App Store customers see "Confirm purchase".

RESTORE PURCHASES
Same shop screen, card "Remove optional ads", button "Restore purchases". Restore applies to Remove Ads (non-consumable). Cash packs are consumables and cannot be restored; the app says so next to the button.

ADS
Ads are served by Google AdMob, non-personalised only. In the EEA/UK, Google's consent form (UMP) is shown before any ad is requested. The app does not track users and does not show the App Tracking Transparency prompt.
- An interstitial can appear at most once after every second senior league match, only at a natural pause (never during a purchase). Senior league matches start only after the club has built a full senior team, so it may not occur during a short review session.
- An optional rewarded "Sponsor message" (shop, card "Sponsor message") gives a small cash bonus once every 24 hours.
In the sandbox environment the app uses Google's test ad units, so ads are labelled "Test Ad". Live ads are used only on App Store installs.
Remove Ads stops the interstitials, and the sponsor bonus can then be collected without watching an ad.

OFFLINE
No matches are played while the app is closed. When you return, the club receives up to 2 hours of income minus running costs, shown in a short summary.

PRIVACY AND SUPPORT
Settings (gear icon) > Privacy policy. Settings also has a Support card with "Contact Support", which opens the device's own mail app. Ad privacy choices are available in the shop's Sponsor message section when Google requires them.
```
2.543 tegn (grænsen er 4.000).
*Dansk – ændret i forhold til `review-notes.md` §1:* kassebeløbet er nu den første vej til Shop (`nav.shopFromBalance` er i buildet). Sponsor message beskrives som et kort i stedet for "bottom card". Afsnittet om privatliv nævner Contact Support. Linjen "Contact during review: <…>" er fjernet: kontaktoplysninger skrives kun i ASC-felterne. Alle etiketter ("Club shop", "Review", "Remove optional ads", "Restore purchases", "Check secure receipt", "Apple Sandbox", "Confirm test purchase", "Sponsor message", "Privacy policy", "Contact Support") er kontrolleret i koden @ `1bbaaff`.

**Eksportkontrol:** buildet har `usesNonExemptEncryption: false`, så ASC bør ikke spørge. Spørger den alligevel: "None of the algorithms mentioned above" (`review-notes.md` §4).

**STOP – kræver ejerens særskilte godkendelse** af teksterne i §2–§5 og §12, App Privacy-svarene i §7 (inkl. ⚑ Linked) og screenshots i §11, før trin H (Submit).
