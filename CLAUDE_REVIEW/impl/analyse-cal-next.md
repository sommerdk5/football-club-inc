# Analyse: `ls.cal.next` ændres ved genindlæsning (league-fuzz, seed 15838)

| Felt | Værdi |
|---|---|
| Dato | 5.12.2026 |
| Udført af | Test (WP03). Kun analyse; ingen kodeændring i `game/league/**` eller engine |
| Fund | `LEAGUE_FUZZ=2000 LEAGUE_FUZZ_SEED=15838`, sekvens 1300 (`9f88976 5 seasons`): old-build > reload > old-build > tick > recruit > old-build > **tick** → "loading a save written by this build is a no-op" fejler |
| Findes i | Frosset RC 1.2.0 `390eac2` (koordinator), `claude/next-integration` `3c64be2` og batch 2-kandidaten. **Eksisterende fejl, ikke fra batch 1 eller 2** |
| Ejer | Ligasystemet (`game/league/hook.ts`, `game/league/migrate.ts`). En rettelse kræver separat ejergodkendelse |

## 1. Første afvigende felt

Genafspillet lokalt på `390eac2`. Kun ét felt afviger, efter skridt 7 (`tick`):

| | `activeSeconds` | Senior | `ls.cal` |
|---|---|---|---|
| I hukommelsen | 46258 | sæson 7, runde 3, `matchTimer` 58 (aktiv) | `{season:1, round:0, md:0, next:45955}` |
| Efter `parseSave(json(g))` | 46258 | samme | `next: 46558` (= 46258 + 300) |

## 2. Kodestien

- **Ved indlæsning:** `migrateLeagueOnLoad` → `syncCalendar` (`game/league/migrate.ts`, ca. l. 317):
  `if (ls.cal.next < now - period || ls.cal.next > now + 10 * period) ls.cal.next = now + period;`
  Formålet ifølge kommentaren: "an older build may have played on (activeSeconds moved, no youth matchdays)".
- **Live-stien:** `leagueStep` (`game/league/hook.ts`):
  - Mens seniorligaen er aktiv, sættes `cal.next = now + period` kun i et skridt, hvor der spilles en seniorkamp. Uden seniorkamp returneres `ls` uændret.
  - Når seniorligaen ikke er aktiv, indhenter løkken alle forfaldne deadlines: `for (…; now >= next; …) { play; next = due + period }`, op til `maxMatchdaysPerAdvance` = 2000.

**Hvorfor de to stier afviger.** Indlæsningen accepterer en deadline op til én periode i fortiden. Live-stien flytter ikke deadline, mens senioren er aktiv og der ikke spilles en seniorkamp. Forløbet i sekvensen:
1. Old-build (`9f88976`, uden ungdomsliga) spiller 593 s videre.
2. Load: `next` er 298 s bagud, altså inden for tolerancen, og beholdes.
3. Fem `tick` à 1 s i den nye build: `next` er nu 303 s bagud, mere end én periode.
4. Næste load nulstiller den. Indlæsningen er derfor ikke en no-op.

Selve tilstanden er gyldig; de to stier er bare uenige om den.

## 3. Synlig effekt for spilleren

Målt på tilstanden fra skridt 7: kopi A i hukommelsen, kopi B genindlæst, samme aktive tid.

| Situation | A (ingen genstart) | B (genstart) | Effekt |
|---|---|---|---|
| Senior aktiv: +1 / 250 / 600 / 3600 s | md 0 / 1 / 2 / 12 | md 0 / 1 / 2 / 12 | Ingen. Identisk fra næste seniorkamp (≤ én periode) |
| Senior stoppet (alle spillere solgt): +1 / 300 / 900 s | md 2 / 3 / 5 | md 0 / 1 / 3 | A spiller **2 ungdomskampdage på én gang** og ligger 2 foran B for altid |

- **Hvor langt:** `next` rykker ved load med `now + period − next`, her 603 s.
  - En burst sker kun, hvis seniorligaen holder op med at være aktiv, før næste seniorkamp nulstiller deadline.
  - Burstens størrelse er `floor((now − next)/period) + 1`. Load tolererer højst én periode bagud, og den nye build kører højst cirka én periode mere med aktiv senior før næste seniorkamp. Derfor er der **højst cirka 2–3 kampdage** i én burst.
  - Uden den forudgående load, fx med en ældre build helt uden ligaen i hukommelsen, kan forsinkelsen i princippet nå `maxMatchdaysPerAdvance` (2000). Det sker dog ikke i appen, fordi et save fra en anden build altid går gennem `parseSave`.
- **Spillet mens appen er lukket?** Nej. `leagueStep` kører kun på aktiv tid (`leagueActive = !offline && …`), og offline-tid spiller aldrig kampe.
- **Gentaget?** Nej. Hver kampdag spilles én gang, og `md` vokser monotont.
- **Sprunget over?** Afhænger af, om appen genstartes: med genstart spilles kampdagene "til tiden" (B), uden spilles de i en burst (A). Den fortolkning, kommentaren i `syncCalendar` lægger op til, er B: tid fra en build uden ungdomsliga giver ingen ungdomskampdage. Så A **opfinder** kampdage for tid, hvor ingen ungdomsliga kørte.
- **Hvornår i praksis:** kun efter et save fra en build, der ikke vedligeholder `ls` (før-liga-builds som 1.0.x, eller en downgrade dertil og tilbage). Derefter skal senioren stoppe (fx under minimumstrup) inden for ≤ cirka 5 min. Det er sjældent, men giver ikke-deterministisk ungdomsliga (±2 kampdage afhængigt af en genstart).

## 4. Forslag til minimal rettelse (kræver ejergodkendelse)

1. **Én fælles regel.** Flyt `syncCalendar`'s nedre grænse ud i én funktion, fx `staleDeadline(ls, now, period)` i `game/league/hook.ts`. Den bruges begge steder: ved load som i dag, og i `leagueSyncSlots` sidst i `advance()`/`act()`. Hvis `cal.next < activeSeconds − period`, returneres en ny `ls` med `next = activeSeconds + period`; ellers samme objekt. Så er tilstanden efter hvert skridt altid en, som load lader være, og load er igen en no-op.
2. **Ingen burst for "død" tid.** I `leagueStep` (gren uden aktiv senior) anvendes samme regel før løkken: er deadline mere end én periode gammel, nulstilles den i stedet for at indhente. Det følger hensigten i `syncCalendar`.
3. **Ingen ændring** af perioden, af `maxMatchdaysPerAdvance`, af matchday-rækkefølgen eller af kampe, der spilles mens senioren er aktiv. RC-saves forbliver gyldige.

**Konsekvens for league-fuzz:** dens invariant "`ls` ændres kun på kampdage eller ved holdændringer" (ved `tick`/`advance`) skal udvides med "eller deadline var mere end én periode gammel". Det er den eneste nye grund til, at `ls` ændres. Checken må ikke svækkes på anden vis.

## 5. Foreslåede tests

1. **Regression:** sekvens 1300 med seed 15838 som fast fixture. Ved reload efter `tick` skal `json(parseSave(json(g)).ls) === json(g.ls)`.
2. **Enhedstest i hook:** senior aktiv, `next = now − period − 1`, `advance(g, 1)`.
   - Ny `next = now + 1 + period`.
   - Load derefter er en no-op.
   - `md` uændret, så der spilles ingen kampdag.
3. **Ingen burst:** samme tilstand, senior stoppet.
   - Første `advance(1)` spiller 0 kampdage (i dag spilles 2).
   - Efter 300 s spilles 1 kampdag, identisk med den genindlæste kopi.
4. **Old-build i 3 dage:** load giver `next = now + period` og ingen indhentede kampdage (uændret adfærd; dækker `syncCalendar`).
5. **Seed-sweep:** `LEAGUE_FUZZ=2000` for de 20 T2-seeds (`seed × 7919`) skal være grøn.
