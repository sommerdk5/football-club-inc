// WP15: stage of the current game for the screen, never lower than a stage already shown in this
// app session (A-UX-43), plus the stage that should open the change sheet.
import { useEffect, useRef, useState } from 'react';
import type { Game } from '@/game/engine';
import { stadiumStage, stageRaised, type StadiumStageView } from './stadiumStage';

let sessionFloor = 1;

export function useStadiumStage(game: Game, enabled: boolean): { view: StadiumStageView | null; sheet: StadiumStageView | null; closeSheet: () => void } {
  const view = enabled ? stadiumStage(game, undefined, sessionFloor) : null;
  const seen = useRef<number | null>(null);
  const [sheet, setSheet] = useState<StadiumStageView | null>(null);
  useEffect(() => {
    if (!view) return;
    if (stageRaised(seen.current, view.stage)) setSheet(view);
    seen.current = view.stage;
    sessionFloor = Math.max(sessionFloor, view.stage);
  }, [view?.stage]); // eslint-disable-line react-hooks/exhaustive-deps
  return { view, sheet, closeSheet: () => setSheet(null) };
}
