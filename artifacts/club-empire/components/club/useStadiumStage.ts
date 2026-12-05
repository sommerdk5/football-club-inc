// WP15: stage of the current game for the screen, never lower than a stage already shown in this
// app session for THIS club (A-UX-43; keyed to identitySeed, so Reset / a new club starts at 1),
// plus the stage that should open the change sheet.
import { useEffect, useRef, useState } from 'react';
import type { Game } from '@/game/engine';
import { floorFor, raiseFloor, stadiumStage, stageRaised, type StadiumStageView, type StageFloor } from './stadiumStage';

let sessionFloor: StageFloor | null = null;

export function useStadiumStage(game: Game, enabled: boolean): { view: StadiumStageView | null; sheet: StadiumStageView | null; closeSheet: () => void } {
  const club = game.identitySeed;
  const view = enabled ? stadiumStage(game, undefined, floorFor(sessionFloor, club)) : null;
  const seen = useRef<{ club: number; stage: number } | null>(null);
  const [sheet, setSheet] = useState<StadiumStageView | null>(null);
  useEffect(() => {
    if (!view) return;
    const before = seen.current && seen.current.club === club ? seen.current.stage : null;
    if (stageRaised(before, view.stage)) setSheet(view);
    seen.current = { club, stage: view.stage };
    sessionFloor = raiseFloor(sessionFloor, club, view.stage);
  }, [view?.stage, club]); // eslint-disable-line react-hooks/exhaustive-deps
  return { view, sheet, closeSheet: () => setSheet(null) };
}
