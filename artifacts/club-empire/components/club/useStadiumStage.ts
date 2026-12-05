// WP15: stage of the current game for the screen, never lower than a stage already shown in this
// app session for THIS club (A-UX-43; keyed to identitySeed, so Reset / a new club starts at 1),
// plus the stage that should open the change sheet. The transition itself is the pure
// nextStageState (stadiumStage.ts, tested in club-stages.check.ts).
import { useEffect, useRef, useState } from 'react';
import type { Game } from '@/game/engine';
import { floorFor, nextStageState, stadiumStage, type StadiumStageView, type StageFloor } from './stadiumStage';

let sessionFloor: StageFloor | null = null;

export function useStadiumStage(game: Game, enabled: boolean): { view: StadiumStageView | null; sheet: StadiumStageView | null; closeSheet: () => void } {
  const club = game.identitySeed;
  const view = enabled ? stadiumStage(game, undefined, floorFor(sessionFloor, club)) : null;
  const seen = useRef<StageFloor | null>(null);
  const [sheet, setSheet] = useState<StadiumStageView | null>(null);
  useEffect(() => {
    if (!view) return;
    const next = nextStageState({ seen: seen.current, floor: sessionFloor }, club, view.stage);
    if (next.sheet) setSheet(view);
    seen.current = next.seen;
    sessionFloor = next.floor;
  }, [view?.stage, club]); // eslint-disable-line react-hooks/exhaustive-deps
  return { view, sheet, closeSheet: () => setSheet(null) };
}
