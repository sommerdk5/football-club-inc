# WP14a – History-basis (Dev-1)

Gren `claude/wp14a-history-basis` fra `d59662e`. Flag `history.hub` (WP04-registret, OFF).

**Ændringer.** `game/history/hub.ts`: rene view-modeller over eksisterende data. Trophy Room (trofælinjer fra `ls.arc.tro`, inkl. Senior; klubmål og badges; club firsts fra `ls.ms`; milestones fra `MILESTONES` + `g.claimed` med den eksisterende `claim`-handling), Records (`ls.rec`, `ls.arc.best`, Top Scorer: igangværende løb + vindere + regeltekst, præcis `topScorers(g)`), Season Archive (`g.league.history`, nyeste først; når ringen har tabt gamle sæsoner, siger visningen det, A-NAV-06). Tomme tilstande for nye klubber. `components/history/HistoryScreen.tsx`, `useHistoryFlag.ts`, ruten `app/history.tsx` (omdirigerer med flaget OFF). Indgang: `kontrakter/wp14a-entry.md`.

**Ingen ny lagring.** Ingen ændring af save, `ls` eller eksisterende skærme. Former Players/legender er udeladt (del B).

**Review-rettelser (REVIEW-wp14a-4685169).** R1 (beslutning): Records viser nu også sæsonens Top Scorer-løb og regelteksten (`races`, `rule`), kortet vises ved løb eller vindere; checken kræver `deepEqual` med `topScorers(g)` (slut- og midtsæson). Lows: sektion 3 fryser historikken og sammenligner JSON (in-place `sort` på ringen dræbes); mutations-regex fanger `.sort(`/`.reverse(` på `g.`/`ls.`-stier; en helt ny klub (`createGame`) har alle milestones `locked`, `ready = 0`.
