# WP16-lite – rapport (Dev-1)

Gren `claude/wp16-lite-squad` fra `d59662e`. Flag `squad.directActions`, `squad.multiSelectUndo` (WP04, OFF); vindue TUNING `ui.undoWindowSeconds` = 5.

**Design.** Undo er en ventekø i hukommelsen: grupper af eksisterende handlinger (`sell`/`upgrade`/`promote`) stages og sendes først til motoren ved vinduets udløb, kampdag/sæsonskifte, fokus-tab/afmontering eller baggrund. Undo dropper gruppen (atomisk); ingen økonomisk transaktion vendes. Staging valideres mod forhåndsvisningen, så dobbeltsalg/dobbeltforbrug afvises. Direkte række-handlinger og samlede handlinger med konsekvens (Δkasse, Δløn/min, Δkapacitet fra providers). Indgang: `kontrakter/wp16-entry.md`.

**Ingen ny save-data.** Køen gemmes aldrig. **Dræbes appen før commit, udføres de stagede handlinger ikke.**

**Rettelser (koordinator).** (1) Kampdag: `applySquadPreTick` kaldes af GameContext før `advance` og committer køen på tilstanden før kampdagen; check: stage → kampdag = direkte handlinger → samme kampdag (30 seeds). (2) Baggrund: `flushSquadQueue` + straks `save()`; kaldene er specificeret i `wp16-entry.md`, UI-tekst: Undo-bar synlig = ikke udført endnu.
