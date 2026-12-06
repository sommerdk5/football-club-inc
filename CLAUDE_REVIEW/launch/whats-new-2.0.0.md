# What's New, version 2.0.0 (udkast)

Status: **Beslutning godkendt** (D5: What's New-forklaring af sæsontallet). Teksten er et udkast, og ejeren har ikke godkendt den endeligt.

## Forklaring til ejeren (dansk)

- **Hvad det er.** Teksten nedenfor er beregnet til feltet "What's New in This Version" i App Store Connect for 2.0.0. Feltet tillader højst 4.000 tegn, og vi bruger ca. 900.
- **Del 1** beskriver kun det, der allerede er i TF-B-kandidaten (flaglisten i `eas.json`), og som er verificeret med automatiske tests. Den er kort og ærlig og lover intet, der ikke er i buildet.
- **Sæsonforklaringen** står højt, fordi den er det, spillerne vil undre sig over. Efter opdateringen kan "Season 13" blive vist som "Season 8". Intet er tabt: tallet betyder nu seniorsæsonen. Ungdomssæsonen vises separat i League ("Season 8 · Youth season 13").
- **De 4 funktioner, der blev fjernet i D2,** nævnes ikke. Det gælder direkte handlinger på spillerrækken, multivalg/fortryd, konsekvensvisningen og intern save-eksport.
- **Del 2** er runde 3-funktionerne. De bygges stadig af de andre spor og står derfor som **planlagt, afventer TF-B-test**. En linje flyttes først op i del 1, når funktionen er i buildet og er testet i TF-B. Er den ikke klar, slettes linjen.
- **Tone:** engelsk, kort, uden superlativer, uden priser og uden tidspres.

## Del 1: tekst til App Store (engelsk, klar til indsættelse)

```
Football Club Inc. 2.0 is a big tidy-up of the whole club.

SEASONS, EXPLAINED
"Season" now always means your senior team's season – the club year. Your youth tournaments run faster, so they keep their own count, shown next to it: "Season 8 · Youth season 13". After updating, the season number you see may be lower than before. Nothing is lost: every trophy, record and past season is still there.

NEW LOOK AND NAVIGATION
• Five tabs: Club, Squad, League, Business and History. Settings sit behind the gear.
• A cleaner top bar, clearer text (never smaller than 12 pt) and better contrast.
• A new Club screen with your stadium front and centre.

HISTORY
• A new History tab with your Trophy Room, club records and a Season Archive.

SMALLER IMPROVEMENTS
• Tap your cash balance to open the Shop.
• Cash packs show roughly how many minutes of passive income they equal.
• Win chances are shown as clear tiers instead of percentages.
• A clearer season-end banner.
• Respects Reduce Motion and larger text sizes.
• Match counts are more accurate: walkovers no longer count as played.
• A player who leaves at season end now keeps credit for their last match.
• Privacy policy link in Settings.
```

## Del 2: planlagt, afventer TF-B-test (endnu IKKE i teksten)

Linjerne er på engelsk og klar til at blive flyttet op, når funktionen er bygget og testet i TF-B. Indtil da er hver linje **planned, pending TF-B test**.

| Beslutning | Udkast til linje (engelsk) | Status |
|---|---|---|
| F1 | "New clubs get a clear Road to League with a next goal at every step." | planned, pending TF-B test |
| F2 | "A short, unobtrusive result banner after each matchday." | planned, pending TF-B test |
| F3 | "The same tidy top area on every main screen." | planned, pending TF-B test |
| F4 | "A simpler League screen." | planned, pending TF-B test |
| F5 | "A redesigned Shop with clearer packs and prices." | planned, pending TF-B test |
| F6 | "A visual Trophy Room." | planned, pending TF-B test |
| F7 | "Contact Support from Settings, with your app version filled in." | planned, pending TF-B test (supportmailen skal først oprettes og godkendes af ejeren) |
| L1 | "See your stadium's capacity, demand and what the next expansion brings." | planned, pending TF-B test |
| L2 | "Division 1 records in History." | planned, pending TF-B test |
| L3 | "An age profile of your squad." | planned, pending TF-B test |
| L4 | "More badge tiers to earn." | planned, pending TF-B test |
| TF-A-01..06 | "Many layout fixes: collapsible Youth League box, readable status bar, long names, stadium map." | planned, pending TF-B test |

## Kontrol før indsendelse

- Hver linje i del 1 svarer til et flag i produktionslisten (`CLAUDE_REVIEW/impl/runde3/flag-effekt.md`).
- `settings.privacyPolicy` er kun ON i produktion. Linjen om privatlivspolitikken gælder altså App Store-buildet og ikke TF-B.
- Sæsonlinjen "Season 8 · Youth season 13" forudsætter `calendar.youthSeasonLabel` i produktionslisten. Fjernes flaget, skal sætningen om ungdomssæsonen også fjernes.
- Ingen af følgende nævnes: direkte handlinger på spillerrækken, multivalg/fortryd, konsekvensvisning eller save-eksport (D2).
